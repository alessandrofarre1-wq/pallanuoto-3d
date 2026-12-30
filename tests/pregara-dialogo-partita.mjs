// Dal menu della partita al mixer: identifica le due incisioni confrontando
// il PCM della sorgente effettiva con i rispettivi MP3 decodificati a parte.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { rispostaAllaDomanda } from '../src/telecronaca/regia.js';

const [casa = 'PRO', ospite = 'BRE', sezione = 'a1'] = process.argv.slice(2);
const dati = async nome => JSON.parse(await readFile(new URL('../src/telecronaca/dati/'+nome+'.json',import.meta.url)));
const [pregara,storico,schede] = await Promise.all(['audio-pregara','audio-storico','schede-storiche'].map(dati));
const attese = new Set(schede.schede.filter(s => [casa,ospite].every(c => s.squadre.includes(c))).map(s => s.id));
const domande = pregara.clips.filter(c => attese.has(rispostaAllaDomanda(c)));
assert.ok(domande.length, 'Serve almeno un dialogo registrato per '+casa+'–'+ospite);
const risposte = new Set(domande.map(rispostaAllaDomanda));
const elenco = [...domande,...storico.clips.filter(c => risposte.has(c.id))];
const campioni = await Promise.all(elenco.map(async c => ({id:c.id, domandaPer:rispostaAllaDomanda(c),
  bytes:(await readFile(new URL('../public/'+c.url,import.meta.url))).toString('base64')})));
const server = await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  const page = await browser.newPage({viewport:{width:844,height:390}});
  page.setDefaultTimeout(45000);
  await page.addInitScript(() => {
    localStorage.setItem('waterpolo7-telecronaca-v1',JSON.stringify({enabled:true,volume:.85,frequency:'normale'}));
    localStorage.setItem('waterpolo7-avviso-installazione','chiuso');
  });
  await page.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded',timeout:120000});
  if(await page.locator('#aperturaSalta').isVisible()) await page.locator('#aperturaSalta').click();
  await page.waitForFunction(()=>window.__pallanuoto?.renderer,null,{polling:100,timeout:120000});
  // Il rendering software non influisce sull'orologio o sulla selezione delle voci.
  await page.evaluate(()=>{const h=window.__pallanuoto;h.senzaCorpi=true;h.senzaDisegno=true;h.renderer.render=()=>{};});
  await page.waitForFunction(()=>window.__pallanuoto.modelloPronto,null,{polling:100,timeout:120000});
  await page.locator('#vHome [data-va=squadre]').click();
  await page.locator(`#sezioniSq [data-sezione=${sezione}]`).click();
  await page.locator(`#elencoSq [data-sq=${casa}]`).click();
  await page.locator('.card-sq[data-lato="1"]').click();
  await page.locator(`#elencoSq [data-sq=${ospite}]`).click();
  await page.locator('#vSquadre .m-cta').click();
  await page.evaluate(async ({campioni, registra}) => {
    const mixer = await import('/src/audio.js'), ctx = mixer.getAudioContext();
    const decoder = new OfflineAudioContext(1,1,window.__pallanuoto.telecronaca.getDebug().audio?.decodeSampleRate || 24000);
    const riferimenti = await Promise.all(campioni.map(async c => {
      const bytes = Uint8Array.from(atob(c.bytes),v=>v.charCodeAt(0));
      const buffer = await decoder.decodeAudioData(bytes.buffer);
      return {id:c.id,domandaPer:c.domandaPer,onda:buffer.getChannelData(0)};
    }));
    const condivisa = (a,b) => a.length === b.length && a.every((v,i)=>v===b[i]);
    window.dialoghiUditi = [];
    const uscita = registra ? ctx.createMediaStreamDestination() : null;
    if (uscita) mixer.uscitaAudio().connect(uscita);
    let registratore;
    const avvia = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      avvia.apply(this,args);
      if(!this.buffer || window.__pallanuoto.game.state!=='pregara')return;
      const c=riferimenti.find(c=>condivisa(c.onda,this.buffer.getChannelData(0)));
      if(!c)return;
      const r={id:c.id,domandaPer:c.domandaPer,inizio:ctx.currentTime,durata:this.buffer.duration,picco:0};
      window.dialoghiUditi.push(r);
      if (uscita && c.domandaPer && !registratore) {
        registratore = new MediaRecorder(uscita.stream,{mimeType:'audio/webm;codecs=opus'});
        const pezzi = [];
        registratore.ondataavailable = e => pezzi.push(e.data);
        registratore.onstop = async () => {
          window.ascoltoPregara = Array.from(new Uint8Array(await new Blob(pezzi).arrayBuffer()));
        };
        registratore.start();
      }
      const analisi=ctx.createAnalyser(),onda=new Float32Array(analisi.fftSize);this.connect(analisi);
      const misura=setInterval(()=>{
        analisi.getFloatTimeDomainData(onda);
        for(const v of onda)r.picco=Math.max(r.picco,Math.abs(v));
      },20);
      this.addEventListener('ended',()=>{
        clearInterval(misura);analisi.disconnect();r.fine=ctx.currentTime;
        if (registratore?.state === 'recording' && !c.domandaPer) setTimeout(()=>registratore.stop(),250);
      },{once:true});
    };
  },{campioni,registra:!!process.env.ESTRATTO_PREGARA});
  await page.locator('#giocaConPregara').click();
  try {
    await page.waitForFunction(()=>window.dialoghiUditi.some(r=>r.fine && !r.domandaPer),null,{polling:150,timeout:125000});
  } catch(error) {
    console.error(await page.evaluate(()=>({stato:window.__pallanuoto.game.state,regia:window.__pallanuoto.telecronaca.getDebug().pregara,emesse:window.dialoghiUditi})));throw error;
  }
  const voci=await page.evaluate(()=>window.dialoghiUditi);
  const risposta=voci.find(r=>r.fine && !r.domandaPer), domanda=voci[voci.indexOf(risposta)-1];
  assert.equal(domanda?.domandaPer,risposta.id,'La battuta di Algieba introduce il fatto che Orus racconta davvero');
  for(const voce of [domanda,risposta]){
    assert.ok(voce.picco>.005 && voce.fine-voce.inizio>=voce.durata-.08, 'Voce integra e udibile: '+voce.id);
  }
  assert.ok(risposta.inizio>=domanda.fine-.01 && risposta.inizio-domanda.fine<1.5,'La risposta segue la domanda senza sovrapporsi');
  if (process.env.ESTRATTO_PREGARA) {
    await page.waitForFunction(()=>window.ascoltoPregara?.length,null,{timeout:10000});
    await writeFile(process.env.ESTRATTO_PREGARA,Buffer.from(await page.evaluate(()=>window.ascoltoPregara)));
  }
  console.log('Dialogo ascoltato in prepartita',casa,ospite,JSON.stringify([domanda,risposta]));
} finally { await browser?.close(); await server.close(); }
