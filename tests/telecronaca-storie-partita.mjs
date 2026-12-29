// La regia e l'orologio avanzano normalmente. Si esclude solo il disegno 3D e
// si osserva il vero AudioBufferSourceNode usato per la voce nel mixer.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const seed = Number(process.env.SEME_PARTITA ?? 41);
assert.ok(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff, 'SEME_PARTITA deve essere un intero senza segno a 32 bit');
const attesaMs = Number(process.env.ATTESA_RACCONTO_MS ?? 180000);
assert.ok(Number.isInteger(attesaMs) && attesaMs > 0, 'ATTESA_RACCONTO_MS deve essere un timeout positivo');
const idRacconto = process.env.ID_RACCONTO;
const idIntervista = process.env.ID_INTERVISTA;
const leggi=async nome=>JSON.parse(await readFile(new URL(`../src/telecronaca/dati/${nome}.json`,import.meta.url)));
const [schede,archivio]=await Promise.all([leggi('schede-storiche'),leggi('audio-storico')]);
const storie = idRacconto
  ? schede.schede.filter(s => s.id === idRacconto && s.squadre.length === 2)
  : schede.schede.filter(s => s.genere === 'intervista' && ['PRO','OLY'].every(c => s.squadre.includes(c))
    && (!idIntervista || s.id === idIntervista));
assert.ok(storie.length, 'Nessun racconto riferito a un incontro tra due squadre');
const [casa,ospite] = idRacconto ? storie[0].squadre : ['PRO','OLY'];
const sezione = !idRacconto ? 'champions' : storie[0].ambito === 'nazionale' ? 'nazionali' : storie[0].ambito === 'leggenda' ? 'leggende'
  : storie[0].competizione === 'champions' ? 'champions' : 'a1';
const ammesse = storie.map(s => s.id);
const campioni = await Promise.all(ammesse.map(async id => {
  const clip = archivio.clips.find(c => c.id === id);
  assert.ok(clip?.url, id);
  const bytes = await readFile(new URL('../public/' + clip.url,import.meta.url));
  return {id, audio:bytes.toString('base64')};
}));
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}});
let browser;
try {
  await server.listen();
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  const page=await browser.newPage({viewport:{width:844,height:390}});
  const ricevuti=new Set();
  page.on('console',m=>{if(m.text().startsWith('Regia in partita '))console.log(m.text());});
  page.on('response',r=>{if(r.ok()&&r.url().includes('/audio/telecronaca/storico/'))ricevuti.add(r.url());});
  await page.addInitScript(semeIniziale=>{
    localStorage.setItem('waterpolo7-telecronaca-v1',JSON.stringify({enabled:true,volume:.85,frequency:'normale'}));
    let seme=semeIniziale;
    window.__rnd=()=>{seme=seme+0x6d2b79f5|0;let t=Math.imul(seme^seme>>>15,1|seme);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  },seed);
  await page.goto(server.resolvedUrls.local[0],{waitUntil:'commit',timeout:120000});
  await page.waitForFunction(()=>window.__pallanuoto?.renderer,null,{timeout:120000,polling:150});
  // Evita la rasterizzazione software anche durante il caricamento iniziale e la scelta delle rose.
  await page.evaluate(()=>{const h=window.__pallanuoto;h.senzaDisegno=true;h.senzaCorpi=true;h.renderer.render=()=>{};});
  await page.waitForFunction(()=>window.__pallanuoto.modelloPronto&&window.__pallanuoto.telecronaca.getDebug().engine,null,{timeout:120000,polling:150});
  await page.locator('#vHome [data-va=squadre]').click();
  await page.locator(`#sezioniSq [data-sezione=${sezione}]`).click();
  await page.locator(`#elencoSq [data-sq=${casa}]`).click();
  await page.locator('.card-sq[data-lato="1"]').click();
  await page.locator(`#elencoSq [data-sq=${ospite}]`).click();
  await page.locator('#vSquadre .m-cta').click();
  await page.evaluate(async ({registra,campioni,includiEffetti})=>{
    const h=window.__pallanuoto;
    const mixer=await import('/src/audio.js');
    if (!includiEffetti) mixer.abilitaEffetti(false);
    const decoder=new OfflineAudioContext(1,1,24000),riferimenti=new Map();
    for(const {id,audio} of campioni){
      const bytes=Uint8Array.from(atob(audio),c=>c.charCodeAt(0));
      const buffer=await decoder.decodeAudioData(bytes.buffer);
      riferimenti.set(id,buffer.getChannelData(0));
    }
    const ctx=mixer.getAudioContext(),uscita=mixer.uscitaAudio(),analisi=ctx.createAnalyser();
    uscita.connect(analisi);
    const onda=new Float32Array(analisi.fftSize),linea=registra?ctx.createMediaStreamDestination():null;
    if(linea)uscita.connect(linea);
    window.risultatiStorie=[];
    window.osservazione={finestre:{},motivi:{},giocate:[],ultima:0};
    const viste=new Set();
    window.leggiRegia=()=>{
      const d=h.telecronaca.getDebug().engine,c=d.context,o=window.osservazione;
      if(c.historyWindow)o.finestre[c.historyWindow]=(o.finestre[c.historyWindow]||0)+1;
      for(const l of d.log){
        if(!l.eventId?.includes(':storia:'))continue;
        const k=[l.time,l.eventId,l.reason,l.phraseId].join('|');
        if(viste.has(k))continue;
        viste.add(k);o.motivi[l.reason]=(o.motivi[l.reason]||0)+1;
        if(l.reason==='played')o.giocate.push([l.phraseId,l.text]);
      }
      if(performance.now()-o.ultima>30000){
        o.ultima=performance.now();console.log('Regia in partita '+JSON.stringify({periodo:c.period,tempo:c.clock,squadre:c.teams?.map(t=>t.code),finestre:o.finestre,motivi:o.motivi,giocate:o.giocate}));
      }
    };
    const avvia=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      const sorgente=this,inizio=ctx.currentTime;
      avvia.apply(sorgente,args);
      queueMicrotask(()=>{
        const debug=h.telecronaca.getDebug(),d=debug.engine?.active;
        if(d?.eventType!=='historical_note'||!riferimenti.has(d.phraseId)||!sorgente.buffer)return;
        // Gli effetti della vasca passano sullo stesso mixer e possono iniziare mentre il cronista parla.
        const voce=riferimenti.get(d.phraseId),pcm=sorgente.buffer.getChannelData(0);
        if(pcm.length!==voce.length||!pcm.every((x,i)=>x===voce[i]))return;
        const eventiPrecedenti=new Set(debug.events.map(evento=>evento.id));
        const e=d.sourceEvent,c=e.context;
        const risultato={id:d.phraseId,evento:e.id,frase:d.text,fatti:e.facts,tipo:e.type,finestra:c.historyWindow,stato:c.state,
          portatore:c.ball?.holder?.identity,squadre:c.teams.map(t=>t.code||t.codice),periodo:c.period,tempo:c.clock,minutiGiocati:c.playedSeconds/60,
          punteggio:c.score,iniziato:inizio,durata:sorgente.buffer.duration,picco:0};
        window.risultatiStorie.push(risultato);
        const stop=sorgente.stop;
        sorgente.stop=function(...argomenti){
          const secondo=Math.max(ctx.currentTime,argomenti[0]??0)-inizio;
          if(secondo<risultato.durata-.08)risultato.tagliataA=secondo;
          return stop.apply(this,argomenti);
        };
        const misura=setInterval(()=>{
          analisi.getFloatTimeDomainData(onda);
          for(const valore of onda)risultato.picco=Math.max(risultato.picco,Math.abs(valore));
        },20);
        if(registra){
          const registratore=new MediaRecorder(linea.stream,{mimeType:'audio/webm;codecs=opus'}),pezzi=[];
          registratore.ondataavailable=ev=>pezzi.push(ev.data);
          registratore.onstop=async()=>{risultato.estratto=Array.from(new Uint8Array(await new Blob(pezzi).arrayBuffer()));};
          registratore.start();
          // Il MediaRecorder comprime a blocchi. Lascia defluire anche il blocco che contiene l'ultima sillaba.
          sorgente.addEventListener('ended',()=>setTimeout(()=>registratore.stop(),200),{once:true});
        }
        sorgente.addEventListener('ended',()=>{
          clearInterval(misura);risultato.ascoltati=ctx.currentTime-inizio;
          risultato.azioniDurante=h.telecronaca.getDebug().events.filter(evento=>!eventiPrecedenti.has(evento.id)).map(evento=>evento.type);
          risultato.integra=risultato.tagliataA===undefined&&risultato.ascoltati>=risultato.durata-.08;
          console.log('Regia in partita '+JSON.stringify({id:risultato.id,ascoltati:risultato.ascoltati,durata:risultato.durata,tagliataA:risultato.tagliataA,azioniDurante:risultato.azioniDurante}));
        },{once:true});
      });
    };
  },{registra:!!process.env.ESTRATTO_PARTITA,campioni,includiEffetti:!!idRacconto});
  await page.locator('#goBtn').click();
  await page.evaluate(()=>{for(const t of window.__pallanuoto.teams)t.human=false;});
  const salta=page.getByRole('button',{name:'Salta il prepartita'});
  if(await salta.isVisible())await salta.click();
  let letta;
  try {
    await page.waitForFunction(({registra,ids})=>{
      const h=window.__pallanuoto;
      window.leggiRegia();
      if(h.game.state==='paused')document.getElementById('riprendiIntervallo')?.click();
      return window.risultatiStorie.some(s=>ids.includes(s.id)&&s.integra&&(!registra||s.estratto));
    },{registra:!!process.env.ESTRATTO_PARTITA,ids:ammesse},{timeout:attesaMs,polling:160});
    letta=await page.evaluate(ids=>window.risultatiStorie.find(s=>ids.includes(s.id)&&s.integra),ammesse);
  } catch(error) {
    console.error('Diagnostica diretta',await page.evaluate(()=>{
      const h=window.__pallanuoto,d=h.telecronaca.getDebug(),c=d.engine.context;
      return {stato:c.state,tempo:c.clock,periodo:c.period,regia:window.osservazione,storie:window.risultatiStorie.map(({estratto,...s})=>s),recenti:d.engine.log.slice(-12).map(e=>[e.reason,e.phraseId]),errori:d.errors};
    }));throw error;
  }
  const card=schede.schede.find(s=>s.id===letta.id),clip=archivio.clips.find(c=>c.id===letta.id);
  assert.ok(card);
  if (!idRacconto) assert.equal(card.genere,'intervista');
  if (card.giocatore) assert.equal(letta.portatore,card.giocatore);
  assert.equal(card.testo,letta.frase);assert.equal(clip.text,card.testo);
  assert.equal(letta.tipo,'historical_note');assert.ok(letta.fatti.includes('history.card:'+card.id));
  assert.deepEqual(letta.squadre,[casa,ospite]);assert.deepEqual([...card.squadre].sort(),[...letta.squadre].sort());
  assert.ok(['quiet','restart'].includes(letta.finestra));assert.ok(['play','stop'].includes(letta.stato));
  assert.ok(letta.picco>.005);assert.ok(Math.abs(letta.durata-clip.duration)<.15);
  assert.ok([...ricevuti].some(url=>url.endsWith(clip.url.slice(1))));
  if(process.env.ESTRATTO_PARTITA){
    const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-i','pipe:0','-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','96k','-y',process.env.ESTRATTO_PARTITA],{input:Buffer.from(letta.estratto)});
    assert.equal(r.status,0,r.stderr?.toString());
  }
  delete letta.estratto;console.log(idRacconto ? 'Racconto ascoltato in partita IA' : 'Intervista ascoltata in partita IA',JSON.stringify({seed,...letta}));
}finally{await browser?.close();await server.close();}
