import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {leggiPreferenze} from '../src/telecronaca/avvio.js';
import {creaPrestazioni,frasiPrestazioni,refertoInAcqua,prestazioneAttuale} from '../src/telecronaca/prestazioni.js';
import {creaFrasiNomi} from '../src/telecronaca/nomi.js';

const dati=async file=>JSON.parse(await readFile(new URL('../src/telecronaca/dati/'+file,import.meta.url),'utf8'));
const [archivio,nomi]=await Promise.all([dati('prestazioni.json'),dati('nomi-audio-v121.json')]);
const protagonisti=['Bruni.','Del Lungo.','Di Fulvio.'].map(text=>nomi.clips.find(c=>c.text===text));
const rosa=protagonisti.map(c=>({id:c.subjectIds.find(id=>id.startsWith('ITA:')).split(':')[1],nome:c.text.slice(0,-1)}));
const nomiGara=creaFrasiNomi({manifest:{clips:protagonisti},teams:[{codice:'ITA',rosa}]});
const selezione=creaPrestazioni(archivio.clips,nomiGara);
const atleta={identity:'ITA:'+rosa[0].id,referto:{gol:2}},c={phase:'live',state:'play',matchId:'gara1',playedSeconds:20,quietAnalysisAllowed:true,teams:[{players:[atleta]}]};
const primo=selezione.proponi(c,100);
assert.deepEqual([primo.campo,primo.numero],['gol',2]);
assert.ok(prestazioneAttuale(primo,c));
assert.equal(prestazioneAttuale(primo,{...c,teams:[{players:[]}]}),false);
assert.equal(prestazioneAttuale(primo,{...c,phase:'replay'}),false);
selezione.ascoltata(primo,300);
assert.equal(selezione.proponi({...c,playedSeconds:80},90000),null,'dato ascoltato una sola volta nella gara');
assert.ok(selezione.proponi({...c,matchId:'gara2'},91000));
assert.equal(refertoInAcqua({scheda:{inAcqua:false,gol:5}}),null);
assert.equal(refertoInAcqua({excluded:true,scheda:{inAcqua:true,gol:5}}),null);
assert.equal(refertoInAcqua({uscendo:true,scheda:{inAcqua:true,gol:5}}),null);
assert.equal(refertoInAcqua({scheda:{inAcqua:true,gol:3,tiriP:5}}).perfetto,0);
assert.equal(frasiPrestazioni(archivio.clips).length,16);

// Stesso avvio, adapter, catalogo, mixer e Web Audio del gioco; solo la scena
// 3D è superflua. Il referto passa dalle funzioni effettive di gara all'altoparlante.
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  const page=await browser.newPage({viewport:{width:920,height:500}});
  const pagina=(await readFile(new URL('../index.html',import.meta.url),'utf8')).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
  await page.route('**/banco-voce',r=>r.fulfill({contentType:'text/html',body:pagina}));
  await page.goto(new URL('banco-voce',server.resolvedUrls.local[0]).href);
  await page.evaluate(async({rosa,preferenze,registra})=>{
    const [{installaTelecronaca},mixer,stat]=await Promise.all([import('/src/telecronaca/avvio.js'),import('/src/audio.js'),import('/src/statistiche.js')]);
    localStorage.setItem('waterpolo7-telecronaca-v1',JSON.stringify({...preferenze,enabled:true}));
    const it={idx:0,codice:'ITA',short:'ITA',name:'Italia',dir:1,score:2,rosa},avv={idx:1,codice:'HUN',short:'HUN',name:'Ungheria',dir:-1,score:0,rosa:[]};
    it.players=rosa.map((g,i)=>({scheda:Object.assign(g,{inAcqua:true,gol:0}),name:g.nome,uid:i+1,num:i+1,team:it,isGK:i===1,x:-5-i,z:i}));
    avv.players=[{uid:10,num:1,team:avv,isGK:true,x:10,z:0}];
    const game={state:'menu',period:1,clock:150,time:30,shot:22,possTeam:it};
    const ball={holder:it.players[0],state:'held',x:-5,z:0};
    const stato={game,ball,teams:[it,avv],generation:1,halfLength:12.5,halfWidth:8,periodLength:180,stat:stat.stat};
    // Memorizza il segnale effettivo in uscita, senza suoni della vasca sul banco.
    mixer.initAudio();const ctx=mixer.getAudioContext();await ctx.resume();
    const livello=ctx.createAnalyser();mixer.uscitaAudio().connect(livello);
    if(registra){
      const destinazione=ctx.createMediaStreamDestination();mixer.uscitaAudio().connect(destinazione);
      const recorder=new MediaRecorder(destinazione.stream,{mimeType:'audio/webm;codecs=opus'}),pezzi=[];
      recorder.ondataavailable=e=>pezzi.push(e.data);
      const file=new Promise(resolve=>{recorder.onstop=async()=>resolve(Array.from(new Uint8Array(await new Blob(pezzi).arrayBuffer())));});
      window.chiudiEstratto=()=>{recorder.stop();return file;};
      window.avviaEstratto=()=>recorder.start();
    }
    const onda=new Float32Array(livello.fftSize);window.picco=0;
    window.campiona=setInterval(()=>{livello.getFloatTimeDomainData(onda);for(const n of onda)window.picco=Math.max(window.picco,Math.abs(n));},25);
    let scarto=0;
    window.voci=installaTelecronaca({readState:()=>stato,subscribeAnnouncements:()=>()=>{},clock:()=>performance.now()+scarto});
    window.prossimo=tipo=>{
      scarto+=45000;game.clock-=20;game.time+=20;game.state='play';window.picco=0;
      if(tipo==='gol'){window.avviaEstratto?.();it.players[0].scheda.gol=2;}
      if(tipo==='parate')for(let i=0;i<4;i++)stat.registraParata(avv,it.players[1]);
      if(tipo==='recuperi')for(let i=0;i<3;i++)stat.registraPallaRubata(it.players[2],avv.players[0]);
      window.voci.poll();
    };
  },{rosa,preferenze:leggiPreferenze(),registra:!!process.env.ESTRATTO_PRESTAZIONI});
  await page.waitForFunction(()=>window.voci.getDebug().engine,null,{timeout:60000});
  for(const [campo,nome] of [['gol','Bruni.'],['parate','Del Lungo.'],['recuperi','Di Fulvio.']]){
    await page.evaluate(campo=>window.prossimo(campo),campo);
    try{
      await page.waitForFunction(campo=>window.voci.getDebug().engine.log.some(e=>e.reason==='part-played'&&e.phraseId?.startsWith('prestazione_'+campo+'_')),campo,{timeout:25000,polling:50});
    }catch(error){console.error(await page.evaluate(()=>({errori:window.voci.getDebug().errors,coda:window.voci.getDebug().engine.log.slice(-12)})));throw error;}
    await page.waitForFunction(()=>window.picco>.005&&!window.voci.getDebug().engine.active,null,{timeout:14000,polling:50});
    const esito=await page.evaluate(campo=>{
      const log=window.voci.getDebug().engine.log;
      const fatto=log.filter(e=>e.reason==='part-played'&&e.phraseId.startsWith('prestazione_'+campo+'_')).at(-1);
      return {nome:log.find(e=>e.reason==='played'&&e.eventId===fatto.eventId)?.text,fatto:fatto.text,picco:window.picco};
    },campo);
    assert.equal(esito.nome,nome);assert.ok(esito.picco>.005);
    console.log(nome,esito.fatto,'· picco PCM',esito.picco.toFixed(3));
  }
  if(process.env.ESTRATTO_PRESTAZIONI){
    const dati=await page.evaluate(()=>window.chiudiEstratto());
    const conversione=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-i','pipe:0','-af',
      'silenceremove=start_periods=1:start_duration=0.01:start_threshold=-52dB:start_silence=0.05:stop_periods=-1:stop_duration=1.3:stop_threshold=-52dB:stop_silence=0.40',
      '-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','96k','-y',process.env.ESTRATTO_PRESTAZIONI],{input:Buffer.from(dati)});
    assert.equal(conversione.status,0,conversione.stderr?.toString());
  }
  await page.evaluate(()=>{clearInterval(window.campiona);window.voci.dispose();});
}finally{await browser?.close();await server.close();}
