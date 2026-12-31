// Cache offline su WebAudio controllato: numeri PCM simulati, nessun browser/TTS.
import assert from 'node:assert/strict';
import { createCommentaryAudio } from '../src/telecronaca/audio.js';

const MiB=1024*1024;
const gate=()=>{let resolve;const promise=new Promise(done=>{resolve=done;});return {promise,resolve};};
const tick=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve();};
let cases=0;
async function check(name,run){await run();cases++;console.log('PASS',name);}

function fixture(options={}){
  const rate=options.rate||1000,duration=options.duration||1,sourceBytes=options.sourceBytes||128;
  const clips=Array.from({length:options.number||12},(_,i)=>({
    id:`clip_${i}`,phraseId:`phrase_${i}`,text:`Frase intera ${i}.`,speaker:options.speakers?.[i]||'play_by_play',
    event:options.events?.[i]||'shot',url:`./audio/${i}.mp3`,duration,bytes:sourceBytes,
  }));
  const log={fetches:0,decodes:[],activeDecodes:0,peakDecodes:0,sources:[],debug:[]};
  let offline=false;
  const context={state:'running',sampleRate:rate,currentTime:0,destination:{},
    createGain(){return {gain:{value:1,setValueAtTime(value){this.value=value;}},connect(){},disconnect(){}};},
    createBufferSource(){
      const source={buffer:null,onended:null,running:false,connect(){},disconnect(){},start(){this.running=true;},
        stop(){this.running=false;this.onended?.();},end(){this.running=false;this.onended?.();}};
      log.sources.push(source);return source;
    },
    async decodeAudioData(bytes){
      const id=new Uint8Array(bytes)[0];log.decodes.push(id);log.activeDecodes++;
      log.peakDecodes=Math.max(log.peakDecodes,log.activeDecodes);
      // Simula un decoder che consuma l'input. I prossimi warm devono usare
      // una nuova copia degli originali, non un ArrayBuffer già staccato.
      structuredClone(bytes,{transfer:[bytes]});
      try{
        await options.decodeHook?.(id);
        if(options.failIds?.has(id))throw Error('decode-failed');
        return {length:options.actualLength??Math.round(rate*duration),numberOfChannels:1,sampleRate:rate,duration};
      }finally{log.activeDecodes--;}
    },
  };
  const audio=createCommentaryAudio({manifest:{format:{channels:1},clips},getContext:()=>context,
    rotatingCache:true,encodedStore:options.encodedStore,maxDecodedBytes:options.budget??10000,maxEncodedBytes:options.encodedBudget??65536,
    prepareTimeoutMs:options.timeout??10000,baseURL:'https://waterpolo.test/game/',
    onDebug:item=>log.debug.push(item),
    fetcher:async(url,settings)=>{
      assert.equal(offline,false,'warm/play non devono chiedere rete');log.fetches++;
      assert.equal(settings.mode,'same-origin');assert.equal(settings.redirect,'error');
      await options.fetchHook?.();
      const id=Number(url.match(/\/(\d+)\.mp3$/)[1]);
      return {ok:true,url,arrayBuffer:async()=>{const bytes=new ArrayBuffer(sourceBytes);new Uint8Array(bytes)[0]=id;return bytes;}};
    },
  });
  return {audio,clips,log,context,options,setOffline(){offline=true;}};
}

await check('archivio oltre il PCM disponibile: tutti i compressi restano offline',async()=>{
  const f=fixture();try{
    assert.equal(f.log.fetches,0);assert.equal(f.log.decodes.length,0);
    await f.audio.prepare();f.setOffline();
    assert.equal(f.audio.getMetrics().availableClips,12);assert.equal(f.audio.getMetrics().cachedClips,2);
    assert.equal(f.audio.canPlay(f.clips[3]),'clip-not-ready');
    const calls=f.log.decodes.length;
    for(let i=0;i<20;i++)assert.equal(f.audio.canPlay(f.clips[3]),'clip-not-ready');
    assert.equal(f.log.decodes.length,calls,'canPlay resta puro');
    for(const clip of f.clips){assert.equal(await f.audio.warm(clip),true);f.audio.play(clip).stop();}
    assert.equal(f.log.fetches,12);assert.equal(f.log.peakDecodes,1);
    const m=f.audio.getMetrics();assert.ok(m.evictions>0);assert.ok(m.peakDecodedBytes<=10000);
    assert.ok(m.peakReservedDecodedBytes<=10000);assert.ok(m.peakEncodedBytes<=m.maxEncodedBytes);
    assert.equal(await f.audio.warm(f.clips[0]),true,'riuso dei compressi dopo eviction e detachment');
  }finally{f.audio.dispose();}
});

await check('le prime incisioni suonano al tap e passano su disco appena apre IndexedDB',async()=>{
  const apertura=gate(),salvate=new Map();
  const archivio={
    async open(){await apertura.promise;return {clips:0,bytes:0};},
    async get(k){return salvate.get(k)?.slice(0)??null;},
    async put(k,dati){salvate.set(k,dati.slice(0));return true;},
  };
  const f=fixture({number:12,encodedBudget:512,budget:10000,encodedStore:archivio});
  try{
    const iniziali=f.clips.slice(-2);
    assert.deepEqual(await Promise.all(iniziali.map(c=>f.audio.preparaClip(c))),[true,true]);
    assert(iniziali.every(c=>f.audio.canPlay(c)===true),'le prime voci non aspettano il disco');
    assert.equal(salvate.size,0);
    apertura.resolve();await f.audio.prepare();f.setOffline();
    assert.equal(salvate.size,f.clips.length,'anche gli MP3 incisi già in RAM devono entrare nell’archivio');
    assert.equal(f.audio.getMetrics().complete,true);assert.equal(f.log.fetches,f.clips.length);
    for(const c of f.clips)assert(await f.audio.warm(c),c.id);
  }finally{apertura.resolve();f.audio.dispose();}
});

await check('warm deduplicato e priorità al gol prima di lavori in coda',async()=>{
  const f=fixture();try{
    await f.audio.prepare();f.setOffline();const before=f.log.decodes.length;
    const low=f.audio.warm({...f.clips[3],priority:10});
    const high=f.audio.warm({...f.clips[4],priority:100});
    assert.equal(low,f.audio.warm({...f.clips[3],priority:10}));
    assert.deepEqual(await Promise.all([low,high]),[true,true]);
    assert.deepEqual(f.log.decodes.slice(before),[4,3]);assert.equal(f.log.peakDecodes,1);
  }finally{f.audio.dispose();}
});

await check('il buffer della voce attiva resta nel budget e non viene evinto',async()=>{
  const f=fixture();try{
    await f.audio.prepare();f.setOffline();const playing=f.clips[1];f.audio.play(playing);
    const source=f.log.sources.at(-1),buffer=source.buffer;
    await f.audio.warm(f.clips[5]);await f.audio.warm(f.clips[6]);
    assert.equal(f.audio.canPlay(playing),true);assert.equal(source.buffer,buffer);assert.equal(source.running,true);
    assert.equal(f.audio.getMetrics().activeSources,1);assert.ok(f.audio.getMetrics().decodedBytes<=10000);
    f.audio.stop();assert.equal(source.buffer,null,'il nodo terminato non trattiene PCM fuori dalla cache');
  }finally{f.audio.dispose();}
});

await check('se resta solo la voce attiva si attende senza superare il limite',async()=>{
  const f=fixture({budget:7000});try{
    await f.audio.prepare();f.setOffline();f.audio.play(f.clips[1]);
    const before=f.log.decodes.length;assert.equal(await f.audio.warm(f.clips[3]),false);
    assert.equal(f.log.decodes.length,before);assert.equal(f.audio.canPlay(f.clips[3]),'clip-not-ready');
    assert.equal(f.audio.canPlay(f.clips[1]),true);f.audio.stop();
    assert.equal(await f.audio.warm(f.clips[3]),true);assert.ok(f.audio.getMetrics().peakReservedDecodedBytes<=7000);
  }finally{f.audio.dispose();}
});

await check('campione iniziale bilanciato per evento e voce, con urgenze conservate',async()=>{
  const f=fixture({number:9,budget:30000,events:['pass','pass','pass','goal','goal','goal','replay','replay','replay'],
    speakers:['play_by_play','play_by_play','play_by_play','play_by_play','play_by_play','play_by_play','analyst','analyst','analyst']});
  try{
    await f.audio.prepare();assert.equal(f.audio.getMetrics().availableClips,9);assert.equal(f.audio.getMetrics().cachedClips,6);
    for(const id of [0,1,3,4,6,7])assert.equal(f.audio.canPlay(f.clips[id]),true);
    for(const id of [2,5,8])assert.equal(f.audio.canPlay(f.clips[id]),'clip-not-ready');
    assert.deepEqual(f.log.decodes.slice(-2),[3,4]);
  }finally{f.audio.dispose();}
});

await check('limite compresso include una copia di decode, anche con richiesta di tetto maggiore',async()=>{
  const f=fixture({number:3,sourceBytes:4*MiB,encodedBudget:64*MiB});try{
    await f.audio.prepare();const m=f.audio.getMetrics();
    assert.equal(m.maxEncodedBytes,12*MiB);assert.equal(m.availableClips,2);
    assert.equal(m.encodedBytes,8*MiB);assert.ok(m.peakEncodedBytes<=12*MiB);
    assert.equal(f.audio.canPlay(f.clips[2]),'encoded-budget');
  }finally{f.audio.dispose();}
});

await check('fallback 48/96 kHz e tetto PCM assoluto: riserva e misura concordano',async()=>{
  for(const rate of [48000,96000]){
    const f=fixture({number:8,rate,duration:12,budget:64*MiB});try{
      await f.audio.prepare();f.setOffline();
      for(const clip of f.clips)assert.equal(await f.audio.warm(clip),true);
      const m=f.audio.getMetrics();assert.equal(m.maxDecodedBytes,24*MiB);
      assert.ok(m.peakDecodedBytes<=24*MiB);assert.ok(m.peakReservedDecodedBytes<=24*MiB);
      assert.equal(m.decodeSampleRate,rate);assert.equal(f.log.peakDecodes,1);
    }finally{f.audio.dispose();}
  }
});

await check('errore di decode e durata incoerente escludono la clip, senza fetch tardivi',async()=>{
  for(const options of [{failIds:new Set([0])},{actualLength:2000}]){
    const f=fixture(options);try{
      await f.audio.prepare();f.setOffline();const before=f.log.decodes.length;
      assert.equal(await f.audio.warm(f.clips[0]),false);assert.equal(f.log.decodes.length,before);
      assert.notEqual(f.audio.canPlay(f.clips[0]),true);assert.ok(f.audio.getMetrics().errors>0);
      assert.ok(f.audio.getMetrics().peakDecodedBytes<=10000);
    }finally{f.audio.dispose();}
  }
});

await check('dispose durante decode risolve l’attesa e vieta pubblicazioni tardive',async()=>{
  const f=fixture(),pending=gate();try{
    await f.audio.prepare();f.setOffline();f.options.decodeHook=()=>pending.promise;
    const work=f.audio.warm(f.clips[4]);await tick();assert.equal(f.audio.getMetrics().warming,1);
    f.audio.dispose();assert.equal(await work,false);
    assert.equal(f.audio.getMetrics().availableClips,0);assert.equal(f.audio.getMetrics().decodedBytes,0);
    pending.resolve();await tick();await tick();
    assert.equal(f.audio.getMetrics().cachedClips,0);assert.equal(f.audio.getMetrics().encodedBytes,0);
    assert.equal(f.audio.canPlay(f.clips[4]),'disposed');assert.equal(f.log.sources.length,0);
  }finally{pending.resolve();f.audio.dispose();}
});

await check('abort e timeout puliscono i compressi e nessun fetch tardivo popola la cache',async()=>{
  for(const timeout of [false,true]){
    const f=fixture({timeout:timeout?10:10000}),pending=gate(),controller=new AbortController();
    f.options.fetchHook=()=>pending.promise;
    try{
      const work=f.audio.prepare({signal:controller.signal});await tick();
      if(!timeout)controller.abort();
      await assert.rejects(work,error=>error.name===(timeout?'TimeoutError':'AbortError'));
      assert.equal(f.audio.getMetrics().availableClips,0);assert.equal(f.audio.getMetrics().encodedBytes,0);
      pending.resolve();await tick();await tick();assert.equal(f.audio.getMetrics().cachedClips,0);
    }finally{pending.resolve();f.audio.dispose();}
  }
});

console.log(`PASS cache rotante: ${cases} gruppi, PCM e input compressi simulati entro i limiti`);
