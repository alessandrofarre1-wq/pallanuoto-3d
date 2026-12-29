// Partita avviata dai menu veri. Giocano entrambe le IA. Fermiamo i passi
// della simulazione in una finestra di diretta per ascoltare il mixer in tempo reale.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {readFile} from 'node:fs/promises';

const catalogo=JSON.parse(await readFile(new URL('../src/telecronaca/dati/prestazioni.json',import.meta.url)));
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  const page=await browser.newPage({viewport:{width:844,height:390}});
  const mp3Ricevuti=new Set();
  page.on('response',r=>{if(r.ok()&&r.url().includes('/audio/telecronaca/'))mp3Ricevuti.add(r.url());});
  await page.addInitScript(()=>{
    localStorage.setItem('waterpolo7-telecronaca-v1',JSON.stringify({enabled:true,volume:.85,frequency:'normale'}));
    let seme=41;
    window.__rnd=()=>{seme=seme+0x6d2b79f5|0;let t=Math.imul(seme^seme>>>15,1|seme);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
    window.__ritmo=1;
    const nativa=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>{
      if(window.passiGuidati&&cb.name==='loop'){window.framePartita=cb;return 0;}
      return nativa(cb);
    };
  });
  await page.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__pallanuoto?.renderer,null,{timeout:120000,polling:150});
  // La verifica ascolta il mixer. Evita il rendering software già nel menu.
  await page.evaluate(()=>{
    const h=window.__pallanuoto;
    h.senzaDisegno=true;h.senzaCorpi=true;h.renderer.render=()=>{};
  });
  await page.waitForFunction(()=>window.__pallanuoto.modelloPronto&&window.__pallanuoto.telecronaca.getDebug().engine,null,{timeout:120000,polling:150});
  await page.locator('#vHome [data-va=squadre]').click();
  await page.locator('#vSquadre .m-cta').click();
  await page.locator('#goBtn').click();
  await page.evaluate(()=>{
    const h=window.__pallanuoto;
    for(const t of h.teams)t.human=false;
    window.passiGuidati=true;
  });
  await page.waitForFunction(()=>!!window.framePartita,null,{polling:100});
  await page.evaluate(async({registra,misure})=>{
    const mixer=await import('/src/audio.js'),h=window.__pallanuoto;
    mixer.abilitaEffetti(false);
    const ctx=mixer.getAudioContext(),uscita=mixer.uscitaAudio(),analisi=ctx.createAnalyser();
    uscita.connect(analisi);
    const onda=new Float32Array(analisi.fftSize);window.picco=0;
    window.timerMisura=setInterval(()=>{
      if(!window.inAscolto)return;
      analisi.getFloatTimeDomainData(onda);
      for(const v of onda)window.picco=Math.max(window.picco,Math.abs(v));
    },25);
    if(registra){
      const linea=ctx.createMediaStreamDestination();uscita.connect(linea);
      window.iniziaEstratto=()=>{
        const registratore=new MediaRecorder(linea.stream,{mimeType:'audio/webm;codecs=opus'}),pezzi=[];
        registratore.ondataavailable=e=>pezzi.push(e.data);
        const file=new Promise(resolve=>{registratore.onstop=async()=>resolve(Array.from(new Uint8Array(await new Blob(pezzi).arrayBuffer())));});
        registratore.start();window.finisciEstratto=()=>{registratore.stop();return file;};
      };
    }
    let istante=performance.now();
    window.avanza=()=>{
      for(let i=0;i<120;i++){
        window.framePartita(istante+=1000/60);
        if(i%15)continue;
        if(h.game.state==='paused')document.getElementById('riprendiIntervallo')?.click();
        h.telecronaca.poll();
        const debug=h.telecronaca.getDebug(),c=debug.engine.context;
        if(c.phase!=='live'||c.state!=='play'||c.tightFinish||c.shootout||c.replay||
          !(c.quietAnalysisAllowed||c.quietKeeperOutlet||c.historyWindow==='quiet'))continue;
        const ammessi=c.teams.flatMap(t=>t.players).filter(p=>p.referto&&debug.nameSubjectIds.includes(p.identity));
        const soglie=ammessi.flatMap(p=>misure.filter(([campo,n])=>p.referto[campo]===n).map(([campo,numero])=>({id:p.identity,nome:p.name,campo,numero})));
        if(soglie.length)return {soglie,periodo:c.period,tempo:c.clock,punteggio:c.score};
      }
      return null;
    };
  },{registra:!!process.env.ESTRATTO_PARTITA,misure:catalogo.clips.map(c=>[c.campo,c.numero])});

  let situazione,letta,tentativi=0;
  for(let giro=0;giro<320&&tentativi<3&&!letta;giro++){
    situazione=await page.evaluate(()=>window.avanza());
    if(!situazione){
      if(giro&&giro%40===0)console.log('Avanzamento partita IA',await page.evaluate(()=>{
        const d=window.__pallanuoto.telecronaca.getDebug(),c=d.engine.context;
        return {stato:c.state,periodo:c.period,tempo:c.clock,punteggio:c.score,inAcqua:c.teams.flatMap(t=>t.players).filter(p=>p.referto).length,nomi:d.nameSubjectIds.length};
      }));
      continue;
    }
    tentativi++;
    await page.evaluate(()=>{window.inAscolto=true;window.picco=0;window.iniziaEstratto?.();});
    try{
      await page.waitForFunction(()=>window.__pallanuoto.telecronaca.getDebug().engine.active?.eventType==='player_performance',null,{timeout:16000,polling:30});
      letta=await page.evaluate(()=>{
        const h=window.__pallanuoto,d=h.telecronaca.getDebug().engine.active,e=d.sourceEvent;
        const p=h.teams.flatMap(t=>t.players).find(p=>p.team.codice+':'+p.scheda.id===e.protagonista);
        const valore=e.campo==='gol'?p.scheda.gol:e.campo==='perfetto'?(p.scheda.gol===p.scheda.tiriP?p.scheda.gol:0):p.scheda.tab[e.campo];
        return {id:e.id,persona:e.protagonista,nome:p.name,inAcqua:p.scheda.inAcqua&&!p.excluded,numero:e.numero,valore,campo:e.campo,
          nomeClip:d.parts[0].phraseId,fraseId:d.parts[1].phraseId,testo:d.text};
      });
    }catch(error){
      if(error?.name==='TimeoutError'){
        if(process.env.ESTRATTO_PARTITA)await page.evaluate(()=>window.finisciEstratto().then(()=>true));
        await page.evaluate(()=>{window.inAscolto=false;});
        if(tentativi<3)continue;
      }
      throw error;
    }
  }
  assert.ok(letta,'nessuna prestazione nominativa ascoltata nella partita AI');
  assert.equal(letta.inAcqua,true);assert.equal(letta.numero,letta.valore);
  assert.ok(situazione.soglie.some(s=>s.id===letta.persona&&s.campo===letta.campo&&s.numero===letta.valore));
  await page.waitForFunction(({id,fraseId})=>window.__pallanuoto.telecronaca.getDebug().engine.log.some(e=>e.reason==='part-played'&&e.eventId===id&&e.phraseId===fraseId),letta,{timeout:10000,polling:40});
  await page.waitForFunction(id=>window.__pallanuoto.telecronaca.getDebug().engine.active?.eventId!==id,letta.id,{timeout:10000,polling:50});
  const picco=await page.evaluate(()=>window.picco);
  assert.ok(picco>.005);
  const clip=catalogo.clips.find(c=>c.id===letta.fraseId);
  assert.ok([...mp3Ricevuti].some(url=>url.endsWith(clip.url.slice(1))),'MP3 della prestazione ricevuto dal gioco');
  if(process.env.ESTRATTO_PARTITA){
    const dati=await page.evaluate(()=>window.finisciEstratto());
    const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-i','pipe:0','-af','silenceremove=start_periods=1:start_duration=0.01:start_threshold=-52dB:start_silence=0.05','-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','96k','-y',process.env.ESTRATTO_PARTITA],{input:Buffer.from(dati)});
    assert.equal(r.status,0,r.stderr?.toString());
  }
  console.log('Partita IA dal menu',JSON.stringify({periodo:situazione.periodo,tempo:situazione.tempo,punteggio:situazione.punteggio,...letta,picco}));
  await page.evaluate(()=>{clearInterval(window.timerMisura);window.__pallanuoto.telecronaca.dispose();});
}finally{await browser?.close();await server.close();}
