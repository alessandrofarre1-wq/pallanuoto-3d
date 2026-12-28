// Stress dell'archivio v1.23 intero: MP3 registrati, non una rosa di partita.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:4399,strictPort:true}});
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
  const preparation=await page.evaluate(async()=>{
    const [{createCommentaryAudio},{createCommentaryAudioStore},phrases,names]=await Promise.all([
      import('/src/telecronaca/audio.js'),import('/src/telecronaca/audio-store.js'),
      import('/src/telecronaca/dati/audio-v123.json'),import('/src/telecronaca/dati/nomi-audio-v121.json'),
    ]);
    const manifest={...phrases.default,clips:[...phrases.default.clips,...names.default.clips]};
    const databaseName='waterpolo7-commentary-audio-v123-browser-test';
    const deleteDatabase=()=>new Promise((resolve,reject)=>{
      const request=indexedDB.deleteDatabase(databaseName);
      request.onsuccess=()=>resolve();request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(Error('test database cleanup blocked'));
    });
    await deleteDatabase();
    const playback=new AudioContext(),sources=[],debug=[];
    const originalCreate=playback.createBufferSource.bind(playback);
    playback.createBufferSource=()=>{const source=originalCreate();sources.push(source);return source;};
    await playback.resume();
    const store=createCommentaryAudioStore({databaseName});let fetches=0;
    const audio=createCommentaryAudio({manifest,getContext:()=>playback,rotatingCache:true,encodedStore:store,
      fetcher:(...args)=>{fetches++;return fetch(...args);},onDebug:event=>debug.push(event)});
    const start=Date.now(),metrics=await audio.prepare();
    audio.dispose();store.close();
    window.__archiveBrowserTest={createCommentaryAudio,createCommentaryAudioStore,manifest,databaseName,
      playback,sources,debug,deleteDatabase,firstFetches:fetches};
    return {metrics,elapsedMs:Date.now()-start,clipCount:manifest.clips.length,
      phraseCount:phrases.default.clips.length,nameCount:names.default.clips.length,
      encodedSourceBytes:manifest.clips.reduce((sum,clip)=>sum+clip.bytes,0),fetches};
  });
  assert.ok(preparation.phraseCount>0);assert.ok(preparation.nameCount>0);
  assert.equal(preparation.clipCount,preparation.phraseCount+preparation.nameCount);
  assert.ok(preparation.encodedSourceBytes>12*1024*1024);
  assert.equal(preparation.metrics.maxEncodedBytes,12*1024*1024);
  assert.equal(preparation.metrics.maxDecodedBytes,24*1024*1024);
  assert.equal(preparation.metrics.maxPersistentBytes,192*1024*1024);
  assert.equal(preparation.metrics.complete,true);assert.equal(preparation.metrics.availableClips,preparation.clipCount);
  assert.equal(preparation.metrics.persistentClips,preparation.clipCount);
  assert.equal(preparation.metrics.persistentBytes,preparation.encodedSourceBytes);
  assert.equal(preparation.metrics.storeStatus,'available');assert.equal(preparation.metrics.errors,0);
  assert.ok(preparation.metrics.encodedEvictions>0);assert.equal(preparation.fetches,preparation.clipCount);
  const cambioRosa=await page.evaluate(async()=>{
    const {createCommentaryAudio,createCommentaryAudioStore,manifest,playback}=window.__archiveBrowserTest;
    const [prima,comune,nuova]=manifest.clips;
    const maxBytes=comune.bytes+Math.max(prima.bytes,nuova.bytes);
    const databaseName='waterpolo7-roster-eviction';
    const preparaRosa=async(clips,online)=>{
      const store=createCommentaryAudioStore({databaseName,maxBytes});let download=0;
      const audio=createCommentaryAudio({manifest:{...manifest,clips},getContext:()=>playback,rotatingCache:true,encodedStore:store,
        fetcher:(...args)=>{if(!online)throw Error('download offline durante il cambio rosa');download++;return fetch(...args);}});
      try{return {metriche:await audio.prepare(),download};}
      finally{audio.dispose();store.close();}
    };
    try{
      const esordio=await preparaRosa([prima,comune],true);
      const cambio=await preparaRosa([comune,nuova],true);
      const riaperta=await preparaRosa([comune,nuova],false);
      return {download:[esordio.download,cambio.download,riaperta.download],stato:cambio.metriche.storeStatus,
        complete:riaperta.metriche.complete,persistenti:riaperta.metriche.persistentClips,
        byte:riaperta.metriche.persistentBytes,attesi:comune.bytes+nuova.bytes};
    }finally{
      await new Promise((resolve,reject)=>{const req=indexedDB.deleteDatabase(databaseName);
        req.onsuccess=resolve;req.onerror=()=>reject(req.error);});
    }
  });
  assert.deepEqual(cambioRosa.download,[2,1,0],'il file comune resta disponibile per la nuova rosa');
  assert.equal(cambioRosa.stato,'available');assert.equal(cambioRosa.complete,true);
  assert.equal(cambioRosa.persistenti,2);assert.equal(cambioRosa.byte,cambioRosa.attesi);
  const beforeOffline=requests.length;
  await context.setOffline(true);
  const rotation=await page.evaluate(async()=>{
    const {createCommentaryAudio,createCommentaryAudioStore,manifest,databaseName,playback,sources,debug,deleteDatabase}=window.__archiveBrowserTest;
    const clipCount=manifest.clips.length,sourceBytes=manifest.clips.reduce((sum,clip)=>sum+clip.bytes,0);
    const store=createCommentaryAudioStore({databaseName});let attemptedFetches=0;
    const audio=createCommentaryAudio({manifest,getContext:()=>playback,rotatingCache:true,encodedStore:store,
      fetcher:()=>{attemptedFetches++;throw Error('HTTP vietato nella seconda istanza offline');},onDebug:event=>debug.push(event)});
    const ensure=(condition,message)=>{if(!condition)throw Error(message);};
    const bounded=metrics=>{
      ensure(metrics.decodedBytes<=24*1024*1024,'PCM oltre 24 MiB');
      ensure(metrics.peakDecodedBytes<=24*1024*1024,'picco PCM oltre 24 MiB');
      ensure(metrics.peakReservedDecodedBytes<=24*1024*1024,'picco PCM con riserva oltre 24 MiB');
      ensure(metrics.encodedBytes+metrics.decodeInputBytes+metrics.encodedInputBytes<=12*1024*1024,'compressi e input oltre 12 MiB');
      ensure(metrics.peakEncodedBytes<=12*1024*1024,'picco compressi oltre 12 MiB');
      ensure(metrics.maxPersistentBytes===192*1024*1024&&metrics.persistentBytes<=192*1024*1024,'archivio persistente oltre 192 MiB');
    };
    const report={method:`${clipCount} MP3 originali, IndexedDB e WebAudio reali; seconda istanza offline, nessuna partita/FPS iPhone.`,
      reused:null,firstPass:null,activePass:null,error:null,final:null};
    try{
      const start=Date.now();report.reused={metrics:await audio.prepare(),elapsedMs:Date.now()-start};
      ensure(report.reused.metrics.complete,'archivio riusato incompleto');
      ensure(report.reused.metrics.persistentClips===clipCount,'clip non riusate dal disco');
      ensure(report.reused.metrics.persistentBytes===sourceBytes,'byte persistenti diversi dai MP3 originali');
      ensure(attemptedFetches===0,'tentativo HTTP nel riuso');bounded(report.reused.metrics);
      const beforePure=audio.getMetrics();
      const cold=manifest.clips.find(clip=>audio.canPlay(clip)==='clip-not-ready');
      ensure(cold,'nessuna clip fredda per verificare la durata del manifest');
      ensure(audio.durationMs(cold)===cold.duration*1000,'durata fredda diversa dal manifest');
      // Il manifest MP3 e il PCM possono differire per il padding del codec.
      // La lettura sceglie il PCM quando presente e resta stabile senza I/O.
      const durations=new Map(manifest.clips.map(clip=>[clip.id,audio.durationMs(clip)]));
      for(let n=0;n<20;n++)for(const clip of manifest.clips){
        ensure(audio.durationMs(clip)===durations.get(clip.id)&&durations.get(clip.id)>0,'lettura della durata incoerente');audio.canPlay(clip);
      }
      const afterPure=audio.getMetrics();
      ensure(afterPure.localReads===beforePure.localReads&&afterPure.decodes===beforePure.decodes
        &&afterPure.downloads===beforePure.downloads&&attemptedFetches===0,'lettura pura ha avviato I/O');
      report.durationReads={stableReads:20*manifest.clips.length,
        cold:{id:cold.id,manifestMs:cold.duration*1000,measuredMs:audio.durationMs(cold)},
        localReadsBefore:beforePure.localReads,localReadsAfter:afterPure.localReads,
        decodesBefore:beforePure.decodes,decodesAfter:afterPure.decodes,attemptedFetches};
      const firstBefore=audio.getMetrics(),firstStart=Date.now();
      for(const clip of manifest.clips){
        ensure(await audio.warm(clip),`warm offline fallito: ${clip.id}`);
        ensure(audio.canPlay(clip)===true,`clip non pronta: ${clip.id}`);bounded(audio.getMetrics());
      }
      const firstAfter=audio.getMetrics();
      ensure(firstAfter.evictions>firstBefore.evictions,'nessun ricambio PCM');
      ensure(firstAfter.encodedEvictions>firstBefore.encodedEvictions,'nessun ricambio compresso');
      ensure(firstAfter.localReads>firstBefore.localReads,'nessuna lettura locale dopo espulsione');
      report.firstPass={clipsWarmed:clipCount,elapsedMs:Date.now()-firstStart,before:firstBefore,after:firstAfter};
      const longest=manifest.clips.reduce((best,clip)=>clip.duration>best.duration?clip:best,manifest.clips[0]);
      ensure(await audio.warm(longest),'voce da proteggere non pronta');
      let ends=0;audio.play(longest,{onEnd(){ends++;}});await playback.suspend();
      const source=sources.at(-1),heldBuffer=source?.buffer;
      ensure(heldBuffer&&audio.getMetrics().activeSources===1,'voce da proteggere non attiva');
      ensure(audio.durationMs(longest)===heldBuffer.duration*1000,'durata pronta diversa dal buffer riprodotto');
      report.durationReads.active={id:longest.id,pcmMs:heldBuffer.duration*1000,measuredMs:audio.durationMs(longest)};
      const activeBefore=audio.getMetrics(),activeStart=Date.now();
      for(const clip of manifest.clips){
        ensure(await audio.warm(clip),`warm con voce attiva fallito: ${clip.id}`);
        const metrics=audio.getMetrics();bounded(metrics);
        ensure(metrics.activeSources===1&&source.buffer===heldBuffer,'voce attiva espulsa o interrotta');
      }
      const beforeProtected=audio.getMetrics().decodes;
      ensure(await audio.warm(longest),'buffer attivo espulso');
      ensure(audio.getMetrics().decodes===beforeProtected,'voce attiva ridecodificata');
      report.activePass={clipsWarmed:clipCount,elapsedMs:Date.now()-activeStart,before:activeBefore,after:audio.getMetrics(),
        protectedClip:{id:longest.id,duration:longest.duration,sampleRate:heldBuffer.sampleRate,
          decodedBytes:heldBuffer.length*heldBuffer.numberOfChannels*4},activeBufferUnchanged:true};
      await playback.resume();audio.stop('test-finished');ensure(ends===1,'callback finale non unica');
      ensure(attemptedFetches===0,'tentativo HTTP durante warm/play');
      report.attemptedFetches=attemptedFetches;report.warmErrors=debug.filter(event=>event.type==='warm-error');
      ensure(report.warmErrors.length===0,'errore di warm reale');
    }catch(error){report.error=String(error.stack||error);report.lastDebug=debug.slice(-12);}
    finally{
      audio.dispose();store.close();await playback.close();
      report.final={...audio.getMetrics(),playbackState:playback.state};
      await deleteDatabase();delete window.__archiveBrowserTest;
    }
    return report;
  });
  const result={preparation,rotation,requestsBeforeOffline:beforeOffline,requestsAfterOffline:requests.length,
    pageErrors:errors,externalRequests};
  const save=process.argv.find(arg=>arg.startsWith('--salva='))?.slice(8);
  if(save)await writeFile(save,JSON.stringify(result,null,2)+'\n');
  assert.equal(rotation.error,null,rotation.error||'');assert.equal(requests.length,beforeOffline);
  assert.deepEqual(errors,[]);assert.deepEqual(externalRequests,[]);
  assert.equal(rotation.final.disposed,true);assert.equal(rotation.final.decodedBytes,0);
  assert.equal(rotation.final.encodedBytes,0);assert.equal(rotation.final.activeSources,0);
  assert.equal(rotation.final.playbackState,'closed');
  console.log('PASS archivio browser reale:',JSON.stringify({clips:preparation.clipCount,compressedBytes:preparation.encodedSourceBytes,
    reusedDownloads:rotation.reused.metrics.downloads,offlineRequests:requests.length-beforeOffline,
    warmPasses:[rotation.firstPass.clipsWarmed,rotation.activePass.clipsWarmed],
    encodedEvictions:rotation.activePass.after.encodedEvictions,pcmEvictions:rotation.activePass.after.evictions,
    peakDecodedBytes:rotation.activePass.after.peakDecodedBytes,peakReservedDecodedBytes:rotation.activePass.after.peakReservedDecodedBytes,
    peakEncodedBytes:rotation.activePass.after.peakEncodedBytes,activeBufferUnchanged:rotation.activePass.activeBufferUnchanged}));
}finally{await context.close();await browser.close();await server.close();}
