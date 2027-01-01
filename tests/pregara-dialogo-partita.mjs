// Dal menu della partita al mixer: identifica il servizio o lo scambio confrontando
// il PCM della sorgente effettiva con i rispettivi MP3 decodificati a parte.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { rispostaAllaDomanda } from '../src/telecronaca/regia.js';

const [casa = 'PRO', ospite = 'BRE', sezione = 'a1'] = process.argv.slice(2);
const dati = async nome => JSON.parse(await readFile(new URL('../src/telecronaca/dati/'+nome+'.json',import.meta.url)));
const [pregara,storico,schede] = await Promise.all(['audio-pregara','audio-storico','schede-storiche'].map(dati));
const scontri = schede.schede.filter(s => [casa,ospite].every(c => s.squadre.includes(c)));
const chiaveFonte = (s,f) => [s.episodio,s.competizione,s.data,f].join('|');
const fontiDirette = new Set(scontri.flatMap(s=>s.fonti.map(f=>chiaveFonte(s,f))));
const attese = new Set(scontri.map(s=>s.id));
for (const s of schede.schede) {
  if (s.squadre.length===1 && [casa,ospite].includes(s.squadre[0]) && s.episodio
    && s.fonti.some(f=>fontiDirette.has(chiaveFonte(s,f)))) attese.add(s.id);
}
const domande = pregara.clips.filter(c => attese.has(rispostaAllaDomanda(c)));
const servizi = pregara.clips.filter(c => c.phase === 'servizio' && c.squadre.includes(casa) && c.squadre.includes(ospite));
assert.ok(domande.length || servizi.length, 'Serve almeno un dialogo registrato per '+casa+'–'+ospite);
const autonome = new Set(schede.schede.filter(s=>attese.has(s.id) && !s.soloInDialogo).map(s=>s.id));
const elenco = process.env.SOLO_SERVIZIO_INTERO ? servizi : [...servizi,...storico.clips.filter(c => autonome.has(c.id))];
const campioni = await Promise.all(elenco.map(async c => ({id:c.id, servizio:c.phase==='servizio',
  bytes:(await readFile(new URL('../public/'+c.url,import.meta.url))).toString('base64')})));
const server = await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  const page = await browser.newPage({viewport:{width:844,height:390},reducedMotion:'reduce'});
  page.setDefaultTimeout(45000);
  page.on('console', m => { if (m.type()==='error') console.error(m.text()); });
  page.on('pageerror', e => console.error('Eccezione della pagina',e.message));
  page.on('response', r => { if (r.status()>=400) console.error('Errore HTTP',r.status(),r.url()); });
  let salvataggio;
  if (process.env.PREGARA_CARRIERA) {
    const {creaCarriera,bozzaAtleta,prossimaPartita,simulaGara,statoGara,inGara}=await server.ssrLoadModule('/src/carriera.js');
    for(let seme=1;seme<=20 && !salvataggio;seme++) {
      const carriera=creaCarriera({...bozzaAtleta(null,seme),club:casa,nome:'Andrea',cognome:'Prova'},seme);
      for(let m=prossimaPartita(carriera);m;m=prossimaPartita(carriera)) {
        if(m.tipo===sezione && [m.partita.casa,m.partita.ospite].includes(ospite) && inGara(statoGara(carriera,m))) {
          salvataggio=carriera;break;
        }
        simulaGara(carriera);
      }
    }
    assert.ok(salvataggio,'Serve la coppia richiesta nel calendario della carriera');
    await page.addInitScript(c=>localStorage.setItem('pallanuoto-carriera',JSON.stringify(c)),salvataggio);
  }
  if (process.env.PREGARA_RIVINCITA_DOPO) {
    const precedente=servizi.find(c=>c.id===process.env.PREGARA_RIVINCITA_DOPO);
    assert.ok(precedente,'Il servizio precedente deve appartenere a questa coppia');
    await page.addInitScript(({coppia,id})=>{
      localStorage.setItem('waterpolo7-telecronaca-ultimo-dialogo',JSON.stringify({[coppia]:id}));
    },{coppia:[casa,ospite].sort().join('|'),id:precedente.id});
  }
  await page.addInitScript(() => {
    localStorage.setItem('waterpolo7-telecronaca-v1',JSON.stringify({enabled:true,volume:.85,frequency:'normale'}));
    localStorage.setItem('waterpolo7-avviso-installazione','chiuso');
    localStorage.setItem('pallanuoto-qualita','fluida');
    // La misura ascolta il mixer. Evita che il primo disegno blocchi la GPU
    // software di Chromium mentre il gioco sta ancora caricando i modelli.
    Object.defineProperty(window,'__pallanuoto',{configurable:true,set(h) {
      Object.defineProperty(window,'__pallanuoto',{configurable:true,writable:true,value:h});
      h.senzaCorpi=true; h.senzaDisegno=true; h.renderer.render=()=>{};
    }});
  });
  await page.goto(server.resolvedUrls.local[0]+'?pelle=semplice',{waitUntil:'domcontentloaded',timeout:120000});
  await page.evaluate(()=>document.querySelector('#aperturaFilm[open] #aperturaSalta')?.click());
  await page.waitForFunction(()=>window.__pallanuoto?.renderer,null,{polling:100,timeout:120000});
  await page.waitForFunction(()=>window.__pallanuoto.modelloPronto,null,{polling:100,timeout:120000});
  if (salvataggio) {
    await page.locator('#vHome [data-va=carriera]').click();
    await page.locator('#carrieraGioca').click();
  } else {
    await page.locator('#vHome [data-va=squadre]').click();
    await page.locator(`#sezioniSq [data-sezione=${sezione}]`).click();
    await page.locator(`#elencoSq [data-sq=${casa}]`).click();
    await page.locator('.card-sq[data-lato="1"]').click();
    await page.locator(`#elencoSq [data-sq=${ospite}]`).click();
    await page.locator('#vSquadre .m-cta').click();
  }
  await page.evaluate(async ({campioni, registra}) => {
    const mixer = await import('/src/audio.js'), ctx = mixer.getAudioContext();
    const decoder = new OfflineAudioContext(1,1,window.__pallanuoto.telecronaca.getDebug().audio?.decodeSampleRate || 24000);
    const riferimenti = await Promise.all(campioni.map(async c => {
      const bytes = Uint8Array.from(atob(c.bytes),v=>v.charCodeAt(0));
      const buffer = await decoder.decodeAudioData(bytes.buffer);
      return {id:c.id,servizio:c.servizio,onda:buffer.getChannelData(0)};
    }));
    const condivisa = (a,b) => a.length === b.length && a.every((v,i)=>v===b[i]);
    window.dialoghiUditi = [];
    const tv = document.getElementById('pregaraTV');
    const osservatore = new MutationObserver(() => {
      if (!tv.hidden) window.inizioFilmPregara = ctx.currentTime;
      else if (window.inizioFilmPregara !== undefined) {
        window.fineFilmPregara = ctx.currentTime;
        osservatore.disconnect();
      }
    });
    osservatore.observe(tv,{attributes:true,attributeFilter:['hidden']});
    const uscita = registra ? ctx.createMediaStreamDestination() : null;
    if (uscita) mixer.uscitaAudio().connect(uscita);
    let registratore;
    const avvia = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      if(!this.buffer || window.__pallanuoto.game.state!=='pregara')return avvia.apply(this,args);
      if (uscita && !registratore) {
        registratore = new MediaRecorder(uscita.stream,{mimeType:'audio/webm;codecs=opus'});
        const pezzi = [];
        registratore.ondataavailable = e => pezzi.push(e.data);
        registratore.onstop = async () => {
          window.ascoltoPregara = Array.from(new Uint8Array(await new Blob(pezzi).arrayBuffer()));
        };
        registratore.start();
      }
      const c=riferimenti.find(c=>condivisa(c.onda,this.buffer.getChannelData(0)));
      if(!c)return avvia.apply(this,args);
      const r={id:c.id,servizio:c.servizio,durata:this.buffer.duration,picco:0,terzi:[0,0,0],fasi:[]};
      window.dialoghiUditi.push(r);
      const analisi=ctx.createAnalyser(),onda=new Float32Array(analisi.fftSize);this.connect(analisi);
      const misura=setInterval(()=>{
        const fase=window.__pallanuoto.pregara.stato()?.fase;
        analisi.getFloatTimeDomainData(onda);
        let picco=0;
        for(const v of onda)picco=Math.max(picco,Math.abs(v));
        const terzo=Math.min(2,Math.floor(3*(ctx.currentTime-r.inizio)/r.durata));
        r.terzi[terzo]=Math.max(r.terzi[terzo],picco);
        r.picco=Math.max(r.picco,picco);
        if(picco>.005 && fase && !r.fasi.includes(fase))r.fasi.push(fase);
      },20);
      this.addEventListener('ended',()=>{
        clearInterval(misura);analisi.disconnect();r.fine=ctx.currentTime;
        if (registratore?.state === 'recording') setTimeout(()=>registratore.stop(),250);
      },{once:true});
      // La ricerca nel PCM può impiegare più di un quanto audio su un telefono.
      // L'orologio parte al vero start(), dopo aver collegato misuratore e mixer.
      r.inizio=Math.max(ctx.currentTime,args[0] || 0);
      return avvia.apply(this,args);
    };
  },{campioni,registra:!!process.env.ESTRATTO_PREGARA});
  const soleRepliche = new Set(schede.schede.filter(s=>s.soloInDialogo).map(s=>s.id));
  const studio = new Map([...pregara.clips.filter(c=>rispostaAllaDomanda(c) || c.phase==='servizio'),...storico.clips.filter(c=>soleRepliche.has(c.id))]
    .map(c=>[new URL(c.url,server.resolvedUrls.local[0]).pathname,c]));
  const dirette = new Set(schede.schede.filter(s=>s.squadre.length===2).map(s=>s.id));
  const storichePerUrl = new Map(storico.clips.filter(c=>dirette.has(c.id)).map(c=>[new URL(c.url,server.resolvedUrls.local[0]).pathname,c]));
  const richieste = new Set(), altriPrecedenti = new Set();
  page.on('request',req=>{
    const url=new URL(req.url()).pathname;
    const clip=studio.get(url);
    if(clip)richieste.add(clip);
    const storia=storichePerUrl.get(url);
    if(storia && !attese.has(storia.id))altriPrecedenti.add(storia.id);
  });
  await page.locator('#giocaConPregara').click();
  try {
    await page.waitForFunction(()=>window.dialoghiUditi.some(r=>r.fine),null,{polling:150,timeout:125000});
  } catch(error) {
    console.error('Richieste di studio', [...richieste].map(c=>c.id));
    console.error(await page.evaluate(()=>{
      const {pregara,errors,audio}=window.__pallanuoto.telecronaca.getDebug();
      return {stato:window.__pallanuoto.game.state,regia:pregara,emesse:window.dialoghiUditi,errors,
        download:audio?.downloads,decodifiche:audio?.decodes,falliti:audio?.errors};
    }));throw error;
  }
  const voci=await page.evaluate(()=>window.dialoghiUditi);
  const partitaVerificata=await page.evaluate(()=>{
    const h=window.__pallanuoto;
    return {carriera:!!h.game.torneoMatch?.carriera,al:h.game.archivioAl,codici:h.teams.map(t=>t.codice)};
  });
  assert.equal(partitaVerificata.carriera,!!salvataggio);
  assert.deepEqual(partitaVerificata.codici.sort(),[casa,ospite].sort());
  if (salvataggio) assert.equal(partitaVerificata.al,salvataggio.anno+'-09-01');
  const [risposta] = voci;
  await page.waitForFunction(()=>window.fineFilmPregara!==undefined,null,{polling:50,timeout:6000});
  const tempi=await page.evaluate(()=>({inizio:window.inizioFilmPregara,fine:window.fineFilmPregara}));
  const coda = tempi.fine-risposta.fine;
  assert.ok(coda>=-.04 && coda<1, 'Tra la fine reale del servizio e il countdown: '+coda+' s');
  console.log('Film dall’apertura al countdown', (tempi.fine-tempi.inizio).toFixed(2), 's, coda dopo la voce', coda.toFixed(2), 's');
  assert.equal(voci.length,1,'Un solo MP3 arriva al mixer per tutta la conversazione');
  assert.ok(risposta.servizio ? servizi.some(c=>c.id===risposta.id) : autonome.has(risposta.id));
  if (process.env.SOLO_SERVIZIO_INTERO) assert.ok(risposta.servizio,'Serve la registrazione continua nella partita vera');
  if (process.env.ID_SERVIZIO_ATTESO) assert.equal(risposta.id,process.env.ID_SERVIZIO_ATTESO);
  assert.ok(risposta.terzi.every(n=>n>.005),'Resta parlato udibile in tutte le parti del servizio');
  assert.ok(risposta.fine-risposta.inizio>=risposta.durata-.08,'Voce integra: '+JSON.stringify(risposta));
  if(risposta.servizio) assert.ok(risposta.fasi.length>=2,'La conversazione supera almeno un cambio di camera');
  if (process.env.ESTRATTO_PREGARA) {
    await page.waitForFunction(()=>window.ascoltoPregara?.length,null,{timeout:10000});
    await writeFile(process.env.ESTRATTO_PREGARA,Buffer.from(await page.evaluate(()=>window.ascoltoPregara)));
  }
  const coppia=[casa,ospite].sort().join('|');
  const ricordato = await page.evaluate(coppia=>({
    episodio:JSON.parse(localStorage.getItem('waterpolo7-telecronaca-ultimo-dialogo') || '{}')[coppia],
    saluto:JSON.parse(localStorage.getItem('waterpolo7-telecronaca-ultimo-saluto') || '{}')[coppia],
  }),coppia);
  assert.equal(ricordato.episodio,risposta.id,'La rivincita ricorderà la risposta passata davvero dal mixer');
  const saluto=pregara.clips.find(c=>c.id===ricordato.saluto);
  assert.ok(saluto && (saluto.phase==='incontroIntero' ? saluto.variant===coppia
    : saluto.phase==='saluto' || saluto.variant==='benvenuto'),'Memoria per la prossima apertura');
  const fileStudio=[...richieste];
  assert.deepEqual([...altriPrecedenti],[],'Nessun precedente di altre squadre arriva al prepartita');
  const scaricate=new Set(fileStudio.map(c=>c.id));
  if (risposta.servizio) assert.ok(scaricate.has(risposta.id),'La prima incisione selezionata arriva dal server del gioco');
  assert.ok(fileStudio.every(c=>risposta.id===c.id),'Solo gli MP3 dello scambio selezionato devono essere richiesti');
  console.log('Download di studio',fileStudio.map(c=>c.id),fileStudio.reduce((n,c)=>n+c.bytes,0),'byte');
  console.log('Dialogo ascoltato in prepartita',partitaVerificata,JSON.stringify(risposta));
} finally { await browser?.close(); await server.close(); }
