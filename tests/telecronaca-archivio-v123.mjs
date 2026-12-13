// Archivio persistente iniettato: vere copie compresse, WebAudio controllato.
import assert from 'node:assert/strict';
import { createCommentaryAudio } from '../src/telecronaca/audio.js';
import { createCommentaryAudioStore, MAX_PERSISTENT_AUDIO_BYTES } from '../src/telecronaca/audio-store.js';

const MiB=1024*1024;
const tick=async()=>{for(let n=0;n<8;n++)await Promise.resolve();};
const gate=()=>{let resolve;const promise=new Promise(done=>{resolve=done;});return {promise,resolve};};
let cases=0;
async function check(name,run){await run();cases++;console.log('PASS',name);}

function memoryStore(options={}){
  const records=new Map(),log={opens:0,reads:0,writes:0};
  const maxBytes=options.maxBytes??MAX_PERSISTENT_AUDIO_BYTES;
  let bytes=0;
  const info=()=>({bytes,clips:records.size,maxBytes});
  return {options,records,log,
    async open(){log.opens++;if(options.openError)throw options.openError;return info();},
    async stats(){return info();},
    async get(key){log.reads++;await options.readHook?.(key);return records.has(key)?records.get(key).slice(0):null;},
    async put(key,value){
      log.writes++;
      if(options.quota)throw Object.assign(Error('quota-full'),{name:'QuotaExceededError'});
      if(records.has(key))return true;
      if(bytes+value.byteLength>maxBytes)return false;
      records.set(key,value.slice(0));bytes+=value.byteLength;
      await options.writeHook?.(key);
      return true;
    },
  };
}
function fixture(options={}){
  const sourceBytes=options.sourceBytes??512*1024,rate=options.rate??1000,duration=options.duration??1;
  const store=options.store===undefined?memoryStore():options.store;
  const clips=Array.from({length:options.number??40},(_,id)=>({id:`recorded_${id}`,phraseId:`phrase_${id}`,
    text:`Registrazione completa ${id}.`,speaker:id>=2300?'name':'play_by_play',event:'shot',
    url:`./audio/library/${id}.mp3`,sha256:`frozen_${id}`,bytes:sourceBytes,duration}));
  const log={fetches:0,activeFetches:0,peakFetches:0,decodes:0,activeDecodes:0,peakDecodes:0,sources:[],debug:[]};
  let offline=false;
  const context={state:'running',sampleRate:rate,currentTime:0,destination:{},
    createGain(){return {gain:{value:1,setValueAtTime(){}},connect(){},disconnect(){}};},
    createBufferSource(){
      const source={buffer:null,running:false,onended:null,connect(){},disconnect(){},
        start(){this.running=true;},stop(){this.running=false;this.onended?.();}};
      log.sources.push(source);return source;
    },
    async decodeAudioData(bytes){
      const id=new DataView(bytes).getUint32(0);log.decodes++;log.activeDecodes++;
      log.peakDecodes=Math.max(log.peakDecodes,log.activeDecodes);
      structuredClone(bytes,{transfer:[bytes]});
      try{
        await options.decodeHook?.(id);
        if(options.failId===id)throw Error('decode-failed');
        return {length:rate*duration,numberOfChannels:1,sampleRate:rate,duration};
      }finally{log.activeDecodes--;}
    },
  };
  const audio=createCommentaryAudio({manifest:{format:{channels:1},clips},getContext:()=>context,
    rotatingCache:true,encodedStore:store,maxEncodedBytes:options.encodedBudget??12*MiB,
    maxDecodedBytes:options.decodedBudget??10000,prepareTimeoutMs:options.timeout??45000,
    baseURL:'https://waterpolo.test/game/',onDebug:event=>log.debug.push(event),
    fetcher:async(url,settings)=>{
      assert.equal(offline,false,'nessun HTTP dopo prepare');
      assert.equal(settings.mode,'same-origin');assert.equal(settings.redirect,'error');
      log.fetches++;log.activeFetches++;log.peakFetches=Math.max(log.peakFetches,log.activeFetches);
      await options.fetchHook?.();
      const id=Number(url.match(/\/(\d+)\.mp3$/)[1]);
      return {ok:!options.httpFailure,url,arrayBuffer:async()=>{
        try{
          const bytes=new ArrayBuffer(sourceBytes);new DataView(bytes).setUint32(0,id);return bytes;
        }finally{log.activeFetches--;}
      }};
    },
  });
  return {audio,clips,store,log,options,setOffline(){offline=true;}};
}
const bounded=audio=>{
  const m=audio.getMetrics();
  assert.ok(m.peakEncodedBytes<=m.maxEncodedBytes,JSON.stringify(m));
  assert.ok(m.peakDecodedBytes<=m.maxDecodedBytes);
  assert.ok(m.peakReservedDecodedBytes<=m.maxDecodedBytes);
  return m;
};

await check('factory e letture pure; oltre 12 MiB conservati sul disco e riscaldati offline',async()=>{
  const f=fixture();try{
    assert.equal(f.store.log.opens,0);assert.equal(f.log.fetches,0);
    const result=await f.audio.prepare();f.setOffline();
    assert.equal(result.complete,true);assert.equal(result.persistentClips,40);
    assert.equal(result.persistentBytes,20*MiB);assert.equal(result.availableClips,40);
    assert.ok(result.encodedEvictions>0);assert.ok(result.encodedBytes<12*MiB);
    const cold=f.clips[5],reads=f.store.log.reads,decodes=f.log.decodes;
    for(let n=0;n<10;n++){
      assert.equal(f.audio.canPlay(cold),'clip-not-ready');
      assert.equal(f.audio.durationMs(cold),1000);
      f.audio.play(cold).stop();
    }
    assert.equal(f.store.log.reads,reads);assert.equal(f.log.decodes,decodes);
    assert.equal(await f.audio.warm(cold),true);assert.equal(f.store.log.reads,reads+1);
    for(const clip of f.clips){assert.equal(await f.audio.warm(clip),true);f.audio.play(clip).stop();}
    assert.equal(f.log.fetches,40);assert.ok(f.log.peakFetches<=4);assert.equal(f.log.peakDecodes,1);
    bounded(f.audio);
  }finally{f.audio.dispose();}
});

await check('2300 frasi e 28 nomi: 54,56 MiB riusati da una nuova istanza senza HTTP',async()=>{
  const store=memoryStore(),number=2328,sourceBytes=24*1024;
  const first=fixture({store,number,sourceBytes});
  try{
    await first.audio.prepare();const m=bounded(first.audio);
    assert.equal(m.availableClips,2328);assert.equal(m.persistentBytes,number*sourceBytes);
    assert.equal(m.persistentBytes,57212928);assert.equal(m.maxPersistentBytes,128*MiB);
    assert.equal(first.log.fetches,number);assert.equal(m.complete,true);
  }finally{first.audio.dispose();}
  const next=fixture({store,number,sourceBytes});next.setOffline();
  try{
    await next.audio.prepare();assert.equal(next.log.fetches,0);
    assert.equal(next.audio.getMetrics().persistentClips,number);
    for(let pass=0;pass<2;pass++)for(const clip of next.clips)assert.equal(await next.audio.warm(clip),true);
    const m=bounded(next.audio);
    assert.ok(m.encodedEvictions>2300);assert.ok(m.evictions>2300);
    assert.equal(m.availableClips,number);assert.equal(m.complete,true);
    console.log(JSON.stringify({assets:number,compressedBytes:m.persistentBytes,peakEncodedBytes:m.peakEncodedBytes,
      peakPCMBytes:m.peakDecodedBytes,peakPCMWithReservation:m.peakReservedDecodedBytes,
      encodedEvictions:m.encodedEvictions,pcmEvictions:m.evictions,localReads:m.localReads,downloads:next.log.fetches}));
  }finally{next.audio.dispose();}
});

await check('capacità e quota: sottoinsieme dichiarato, clip persistenti ancora leggibili',async()=>{
  for(const options of [{maxBytes:2*MiB},{quota:true}]){
    const f=fixture({store:memoryStore(options),number:12,encodedBudget:2*MiB});try{
      const m=await f.audio.prepare();f.setOffline();
      assert.equal(m.complete,false);assert.ok(m.availableClips<12);assert.ok(m.errors>0);
      assert.equal(m.storeStatus,options.quota?'quota':'capacity');
      assert.ok(m.persistentBytes<=2*MiB);
      if(!options.quota){
        // Le clip RAM senza copia sul disco non possono bloccare quelle locali.
        assert.equal(await f.audio.warm(f.clips[2]),true);
        assert.equal(await f.audio.warm(f.clips[3]),true);
      }
      bounded(f.audio);
    }finally{f.audio.dispose();}
  }
});

await check('IndexedDB indisponibile usa solo la RAM e non dichiara l’archivio intero',async()=>{
  const f=fixture({store:memoryStore({openError:Error('private-mode')}),number:8,encodedBudget:2*MiB});
  try{
    const m=await f.audio.prepare();f.setOffline();
    assert.equal(m.storeStatus,'unavailable');assert.equal(m.persistentClips,0);
    assert.equal(m.availableClips,3);assert.equal(m.complete,false);
    assert.equal(await f.audio.warm(f.clips[7]),false);assert.equal(f.log.fetches,8);bounded(f.audio);
  }finally{f.audio.dispose();}
});

await check('errore o sparizione locale scartano la clip senza tentare HTTP',async()=>{
  for(const missing of [false,true]){
    const f=fixture();try{
      await f.audio.prepare();f.setOffline();
      if(missing)f.store.records.delete([...f.store.records.keys()].find(key=>JSON.parse(key)[0]===f.clips[5].id));
      else f.store.options.readHook=()=>{throw Error('local-read-error');};
      assert.equal(await f.audio.warm(f.clips[5]),false);
      assert.equal(f.audio.canPlay(f.clips[5]),'local-read-failed');
      assert.equal(f.audio.getMetrics().complete,false);assert.equal(f.log.fetches,40);bounded(f.audio);
    }finally{f.audio.dispose();}
  }
});

await check('dispose durante lettura locale risolve warm e invalida il risultato tardivo',async()=>{
  const f=fixture(),pending=gate();try{
    await f.audio.prepare();f.setOffline();
    f.store.options.readHook=()=>pending.promise;
    const work=f.audio.warm(f.clips[5]);await tick();
    assert.equal(f.audio.getMetrics().warming,1);const before=f.log.decodes;
    f.audio.dispose();assert.equal(await work,false);
    pending.resolve();await tick();await tick();
    const m=f.audio.getMetrics();assert.equal(m.encodedBytes,0);assert.equal(m.decodedBytes,0);
    assert.equal(m.availableClips,0);assert.equal(f.log.decodes,before);assert.equal(f.log.fetches,40);
  }finally{pending.resolve();f.audio.dispose();}
});

await check('lettura locale bloccata scade e libera la coda senza pubblicare il risultato tardivo',async()=>{
  const f=fixture({sourceBytes:128,encodedBudget:2048,timeout:30}),pending=gate();
  try{
    await f.audio.prepare();f.setOffline();
    f.store.options.readHook=key=>JSON.parse(key)[0]===f.clips[5].id?pending.promise:undefined;
    assert.equal(await f.audio.warm(f.clips[5]),false);
    assert.equal(f.audio.canPlay(f.clips[5]),'local-read-failed');
    assert.equal(await f.audio.warm(f.clips[6]),true);
    pending.resolve();await tick();
    assert.equal(f.audio.canPlay(f.clips[5]),'local-read-failed');assert.equal(f.log.fetches,40);bounded(f.audio);
  }finally{pending.resolve();f.audio.dispose();}
});

await check('abort e timeout durante apertura o riuso locale non lasciano clip tardive',async()=>{
  for(const phase of ['open','read','stats']){
    const pending=gate(),store=memoryStore();
    const f=fixture({store,number:4,sourceBytes:128,timeout:20});
    if(phase==='open')store.open=()=>pending.promise;
    else if(phase==='read')store.options.readHook=()=>pending.promise;
    else store.stats=()=>pending.promise;
    try{
      await assert.rejects(f.audio.prepare(),error=>error.name==='TimeoutError');
      assert.equal(f.audio.getMetrics().availableClips,0);assert.equal(f.audio.getMetrics().complete,false);
      pending.resolve({bytes:0,clips:0,maxBytes:128*MiB});await tick();await tick();
      assert.equal(f.audio.getMetrics().encodedBytes,0);assert.equal(f.audio.getMetrics().cachedClips,0);
    }finally{pending.resolve({bytes:0,clips:0,maxBytes:128*MiB});f.audio.dispose();}
  }
});

await check('voce attiva protetta mentre altre clip passano dal disco alle due cache',async()=>{
  const f=fixture();try{
    await f.audio.prepare();f.setOffline();f.audio.play(f.clips[1]);
    const active=f.log.sources.at(-1),buffer=active.buffer;
    for(const id of [5,6,7,8,9,10,11,12])assert.equal(await f.audio.warm(f.clips[id]),true);
    assert.equal(active.buffer,buffer);assert.equal(active.running,true);
    assert.equal(f.audio.canPlay(f.clips[1]),true);assert.equal(f.audio.getMetrics().activeSources,1);
    bounded(f.audio);f.audio.stop();assert.equal(active.buffer,null);
  }finally{f.audio.dispose();}
});

await check('warm concorrente con la pubblicazione persistente non conta due volte lo stesso compresso',async()=>{
  const pending=gate(),store=memoryStore({writeHook:()=>pending.promise});
  const f=fixture({store,number:1,sourceBytes:128});
  try{
    const preparation=f.audio.prepare();
    while(!store.log.writes)await Promise.resolve();pending.resolve();
    let raced=false,warm;
    for(let n=0;n<100;n++){
      await Promise.resolve();const m=f.audio.getMetrics();
      if(m.persistentClips===1&&m.encodedBytes===0){raced=true;warm=f.audio.warm(f.clips[0]);break;}
    }
    assert.equal(raced,true,'il warm parte dopo il commit locale e prima della pubblicazione RAM');
    assert.equal(await warm,true);await preparation;
    assert.equal(f.audio.getMetrics().encodedBytes,128);assert.equal(f.log.fetches,1);
    assert.equal(store.log.reads,1,'la lettura già in coda riusa il compresso pubblicato');bounded(f.audio);
  }finally{pending.resolve();f.audio.dispose();}
});

await check('timeout per richiesta: l’archivio può richiedere più del singolo limite',async()=>{
  const f=fixture({number:12,sourceBytes:128,timeout:80,fetchHook:()=>new Promise(resolve=>setTimeout(resolve,35))});
  try{
    const start=performance.now(),m=await f.audio.prepare();
    assert.ok(performance.now()-start>80);assert.equal(m.complete,true);
    assert.equal(f.log.peakFetches,4);assert.equal(f.log.fetches,12);bounded(f.audio);
  }finally{f.audio.dispose();}
});

await check('errore HTTP e decode persistente restano espliciti e non attivano recuperi in partita',async()=>{
  for(const options of [{httpFailure:true},{failId:0}]){
    const f=fixture({number:4,sourceBytes:128,...options});try{
      const m=await f.audio.prepare();f.setOffline();assert.equal(m.complete,false);assert.ok(m.errors>0);
      const fetches=f.log.fetches;assert.equal(await f.audio.warm(f.clips[0]),false);
      assert.equal(f.log.fetches,fetches);bounded(f.audio);
    }finally{f.audio.dispose();}
  }
});

await check('store browser pigro: limiti assoluti, indisponibilità e chiusura senza aprire IndexedDB',async()=>{
  let opens=0;
  const store=createCommentaryAudioStore({indexedDB:{open(){opens++;throw Error('idb-blocked');}},maxBytes:256*MiB});
  assert.equal(opens,0);await assert.rejects(store.open(),/idb-blocked/);assert.equal(opens,1);
  store.close();await assert.rejects(store.get('clip'),error=>error.name==='AbortError');
  const missing=createCommentaryAudioStore({indexedDB:null});
  await assert.rejects(missing.open(),error=>error.name==='NotSupportedError');missing.close();
  const closed=createCommentaryAudioStore({indexedDB:null});closed.close();
  await assert.rejects(closed.put('clip',new ArrayBuffer(16)),error=>error.name==='AbortError');
});

console.log(`PASS archivio persistente: ${cases} gruppi, nessun browser/TTS`);
