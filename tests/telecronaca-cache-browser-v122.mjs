// Solo pagina d'ascolto e asset veri: niente scena 3D, partita o costruzione.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const database=JSON.parse(await readFile(new URL('../src/dati/rose-db.json',import.meta.url),'utf8'));
// Fixture esplicita di 28 identità reali: non pretende di simulare le scelte
// della rosa dell'allenatore o il corpo riutilizzato da una sostituzione.
const teams=['ITA','HUN'].map(codice=>({codice,rosa:database.tutti[codice].slice(0,14).map(({id,nome})=>({id,nome}))}));
assert.ok(teams.every(t=>t.rosa.length===14));
const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:4398,strictPort:true}});
await server.listen();
const browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const context=await browser.newContext({viewport:{width:844,height:390}});
const page=await context.newPage(),errors=[],requests=[],externalRequests=[];
const origin=new URL(server.resolvedUrls.local[0]).origin;
page.on('pageerror',error=>errors.push(error.message));
page.on('request',request=>{
  const url=new URL(request.url());
  if(/^https?:$/.test(url.protocol)&&url.origin!==origin)externalRequests.push(url.href);
  if(url.pathname.includes('/audio/telecronaca/'))requests.push(url.href);
});
try{
  await page.goto(server.resolvedUrls.local[0]+'telecronaca-demo.html');
  const preparation=await page.evaluate(async teams=>{
    const [{createCommentaryAudio},{catalogoPartita},catalog,manifest,nomi]=await Promise.all([
      import('/src/telecronaca/audio.js'),import('/src/telecronaca/catalogo-partita.js'),
      import('/src/telecronaca/dati/frasi-audio-v122.json'),import('/src/telecronaca/dati/audio-v122.json'),
      import('/src/telecronaca/dati/nomi-audio-v121.json'),
    ]);
    const selected=catalogoPartita({catalog:catalog.default,manifest:manifest.default,nomi:nomi.default,teams});
    const clips=[...new Map(selected.manifest.clips.map(c=>[JSON.stringify([c.speaker,c.text]),c])).values()];
    const playback=new AudioContext(),sources=[],debug=[];
    const originalCreate=playback.createBufferSource.bind(playback);
    playback.createBufferSource=()=>{const source=originalCreate();sources.push(source);return source;};
    await playback.resume();
    let fetches=0;
    const audio=createCommentaryAudio({manifest:selected.manifest,getContext:()=>playback,rotatingCache:true,prepareTimeoutMs:45000,
      fetcher:(...args)=>{fetches++;return fetch(...args);},onDebug:event=>debug.push(event)});
    const start=Date.now();
    const metrics=await audio.prepare();
    window.__cacheBrowserTest={audio,playback,clips,sources,debug,fetches:()=>fetches};
    return {metrics,elapsedMs:Date.now()-start,clipCount:clips.length,
      fixture:teams.map(team=>({code:team.codice,identities:team.rosa.map(p=>`${team.codice}:${p.id}`)})),
      playbackSampleRate:playback.sampleRate};
  },teams);
  assert.equal(preparation.clipCount,418,'390 frasi e 28 chiamate nominali reali');
  assert.equal(preparation.metrics.availableClips,418);
  assert.ok(preparation.metrics.cachedClips<418,'il pacchetto completo non resta decodificato');
  assert.equal(preparation.metrics.errors,0);
  const beforeOffline=requests.length;
  await context.setOffline(true);
  const rotation=await page.evaluate(async()=>{
    const {audio,playback,clips,sources,debug,fetches}=window.__cacheBrowserTest;
    const report={method:'Asset MP3 reali, WebAudio reale, pagina demo senza partita; browser offline dopo prepare. Nessuna misura FPS iPhone.',
      fetchesBefore:fetches(),firstPass:null,activePass:null,error:null,final:null};
    const ensure=(condition,message)=>{if(!condition)throw Error(message);};
    const bounded=metrics=>{
      ensure(metrics.decodedBytes<=24*1024*1024,'decodedBytes oltre 24 MiB');
      ensure(metrics.peakDecodedBytes<=24*1024*1024,'picco PCM oltre 24 MiB');
      ensure(metrics.peakReservedDecodedBytes<=24*1024*1024,'picco PCM con riserva oltre 24 MiB');
      ensure(metrics.encodedBytes+metrics.decodeInputBytes<=12*1024*1024,'compressi più input decoder oltre 12 MiB');
      ensure(metrics.peakEncodedBytes<=12*1024*1024,'picco compressi oltre 12 MiB');
    };
    try{
      const firstStart=Date.now(),firstBefore=audio.getMetrics();
      for(const clip of clips){
        ensure(await audio.warm(clip),`warm offline fallito: ${clip.id}`);
        ensure(audio.canPlay(clip)===true,`clip reale non pronta: ${clip.id}`);
        bounded(audio.getMetrics());
      }
      const firstAfter=audio.getMetrics();
      ensure(firstAfter.evictions>firstBefore.evictions,'nessun ricambio reale dopo 418 clip');
      report.firstPass={clipsWarmed:clips.length,elapsedMs:Date.now()-firstStart,before:firstBefore,after:firstAfter};
      const longest=clips.reduce((current,clip)=>clip.duration>current.duration?clip:current,clips[0]);
      ensure(await audio.warm(longest),'clip da proteggere non pronta');
      let ends=0;
      audio.play(longest,{onEnd(){ends++;}});
      await playback.suspend();
      ensure(playback.state==='suspended','contesto di riproduzione non sospeso');
      const source=sources.at(-1),heldBuffer=source?.buffer;
      ensure(heldBuffer&&audio.getMetrics().activeSources===1,'voce da proteggere non attiva');
      const activeBefore=audio.getMetrics(),activeStart=Date.now();
      for(const clip of clips){
        ensure(await audio.warm(clip),`warm con voce attiva fallito: ${clip.id}`);
        const metrics=audio.getMetrics();bounded(metrics);
        ensure(metrics.activeSources===1,'voce attiva interrotta dal ricambio');
        ensure(source.buffer===heldBuffer,'buffer attivo sostituito o liberato');
      }
      const decodesBefore=audio.getMetrics().decodes;
      ensure(await audio.warm(longest),'buffer attivo evinto');
      ensure(audio.getMetrics().decodes===decodesBefore,'warm della voce attiva ha richiesto una nuova decodifica');
      const activeAfter=audio.getMetrics();
      ensure(activeAfter.evictions>activeBefore.evictions,'nessun ricambio mentre la voce è protetta');
      report.activePass={clipsWarmed:clips.length,elapsedMs:Date.now()-activeStart,
        protectedClip:{id:longest.id,text:longest.text,duration:longest.duration,sampleRate:heldBuffer.sampleRate,
          decodedBytes:heldBuffer.length*heldBuffer.numberOfChannels*4},
        before:activeBefore,after:activeAfter,activeBufferUnchanged:true,redecodedProtectedClip:false};
      await playback.resume();audio.stop('test-finished');
      ensure(audio.getMetrics().activeSources===0,'voce non fermata alla fine');
      ensure(ends===1,'callback di fine non unica');
      ensure(fetches()===report.fetchesBefore,'fetch dopo il passaggio offline');
      report.fetchesAfter=fetches();report.warmErrors=debug.filter(e=>e.type==='warm-error');
      ensure(report.warmErrors.length===0,'errore di decode durante il ricambio');
    }catch(error){report.error=String(error.stack||error);report.lastDebug=debug.slice(-12);}
    finally{
      audio.dispose();await playback.close();
      report.final={...audio.getMetrics(),playbackState:playback.state};
      delete window.__cacheBrowserTest;
    }
    return report;
  });
  const result={preparation,rotation,requestsBeforeOffline:beforeOffline,requestsAfterOffline:requests.length,
    pageErrors:errors,externalRequests};
  const save=process.argv.find(a=>a.startsWith('--salva='))?.slice(8);
  if(save)await writeFile(save,JSON.stringify(result,null,2)+'\n');
  assert.equal(rotation.error,null,rotation.error||'');
  assert.equal(requests.length,beforeOffline,'nessuna nuova richiesta audio dopo offline');
  assert.deepEqual(errors,[]);assert.deepEqual(externalRequests,[]);
  assert.equal(rotation.final.disposed,true);assert.equal(rotation.final.decodedBytes,0);
  assert.equal(rotation.final.encodedBytes,0);assert.equal(rotation.final.activeSources,0);
  assert.equal(rotation.final.playbackState,'closed');
  console.log('PASS cache browser reale:',JSON.stringify({clips:preparation.clipCount,
    preloadPcm:preparation.metrics.cachedClips,offlineRequests:requests.length-beforeOffline,
    warmPasses:[rotation.firstPass.clipsWarmed,rotation.activePass.clipsWarmed],
    evictions:rotation.activePass.after.evictions,peakDecodedBytes:rotation.activePass.after.peakDecodedBytes,
    peakReservedDecodedBytes:rotation.activePass.after.peakReservedDecodedBytes,
    peakEncodedBytes:rotation.activePass.after.peakEncodedBytes,
    activeBufferUnchanged:rotation.activePass.activeBufferUnchanged,disposed:rotation.final.disposed}));
}finally{await context.close();await browser.close();await server.close();}
