// Audio della telecronaca: soltanto frasi intere già prodotte e asset locali.
// La factory non apre contesti, non scarica file e non installa listener o timer.
const MAX_DECODED_BYTES=24*1024*1024;
const MAX_ENCODED_BYTES=12*1024*1024;
const keyOf=u=>JSON.stringify([u?.speaker,u?.text]);
const audioError=(reason,name='Error')=>Object.assign(new Error(reason),{name});
const level=v=>Number.isFinite(Number(v))?Math.max(0,Math.min(1,Number(v))):0.8;

function localAsset(path,baseURL){
  if(typeof path!=='string'||!path||path!==path.trim()||/[\\\u0000-\u0020]/.test(path)) throw audioError('unsafe-url');
  let decoded;
  try{ decoded=decodeURIComponent(path); }catch(e){ throw audioError('unsafe-url'); }
  if(/^[a-z][a-z0-9+.-]*:|^\/\//i.test(decoded)||decoded.includes('\\')||decoded.split(/[?#]/)[0].split('/').includes('..')) throw audioError('unsafe-url');
  const base=new URL(baseURL),url=new URL(path,base);
  if(!['http:','https:'].includes(url.protocol)||url.origin!==base.origin||url.username||url.password||url.hash||!/\.(mp3|wav|ogg|m4a|aac|opus|webm)$/i.test(url.pathname)) throw audioError('unsafe-url');
  return url;
}

/**
 * utterance: {text, speaker}; ricerca esatta, senza concatenazioni o fallback TTS.
 * duck(active) attenua soltanto gli effetti decorativi. Non deve cambiare la voce.
 * prepare({signal}?) è l'unico percorso di rete/decodifica; l'UI lo chiama dopo
 * initAudio() nel gesto esplicito. Non tenta autonomamente resume()/unlock.
 */
export function createCommentaryAudio({
  getContext=()=>null,manifest={version:1,clips:[]},volume=0.8,onDebug,
  fetcher=(...args)=>globalThis.fetch(...args),duck=()=>{},
  maxDecodedBytes=MAX_DECODED_BYTES,prepareTimeoutMs=10000,
  rotatingCache=false,maxEncodedBytes=MAX_ENCODED_BYTES,
  baseURL=globalThis.document?.baseURI||globalThis.location?.href||'http://localhost/',
}={}){
  const clips=new Map(),cache=new Map(),failures=new Map(),encoded=new Map(),warming=new Map();
  for(const entry of manifest.clips||[]){
    if(entry&&typeof entry.text==='string'&&entry.text&&typeof entry.speaker==='string'&&entry.speaker&&!clips.has(keyOf(entry))) clips.set(keyOf(entry),Object.freeze({...entry}));
  }
  const budget=Math.min(MAX_DECODED_BYTES,Number.isFinite(maxDecodedBytes)?Math.max(0,maxDecodedBytes):MAX_DECODED_BYTES);
  const encodedBudget=Math.min(MAX_ENCODED_BYTES,Number.isFinite(maxEncodedBytes)?Math.max(0,maxEncodedBytes):MAX_ENCODED_BYTES);
  const timeout=Number.isFinite(prepareTimeoutMs)?Math.max(1,prepareTimeoutMs):10000;
  const counts={downloads:0,cacheHits:0,played:0,stopped:0,errors:0,skipped:0,decodes:0,evictions:0};
  let gainLevel=level(volume),decodedBytes=0,prepared=false,disposed=false;
  let encodedBytes=0,largestEncodedBytes=0,decodeInputBytes=0,reservedDecodedBytes=0;
  let peakDecodedBytes=0,peakReservedDecodedBytes=0,peakEncodedBytes=0,cacheEpoch=0;
  let decodeQueue=[],processingQueue=false;
  let decoder=null;
  let active=null,voiceGain=null,gainContext=null,preparing=null,preparation=null,playGeneration=0;
  const debug=(type,details={})=>{ try{ onDebug?.({type,...details}); }catch(e){ /* diagnostica senza conseguenze sul gioco */ } };
  const callback=(f,value)=>{ try{ f?.(value); }catch(e){ debug('callback-error',{message:e.message}); } };
  const getMetrics=()=>({...counts,prepared,preparing:!!preparing,disposed,volume:gainLevel,decodedBytes,maxDecodedBytes:budget,
    peakDecodedBytes,peakReservedDecodedBytes,reservedDecodedBytes,
    rotatingCache:!!rotatingCache,encodedBytes,maxEncodedBytes:encodedBudget,decodeInputBytes,peakEncodedBytes,
    availableClips:rotatingCache?encoded.size:cache.size,warming:warming.size,
    cachedClips:cache.size,manifestClips:clips.size,decodeSampleRate:decoder?.sampleRate??null,activeSources:active?1:0});
  function context(){ try{ return getContext(); }catch(e){ return null; } }
  function touch(key){
    if(!cache.has(key))return;
    const buffer=cache.get(key);cache.delete(key);cache.set(key,buffer);
  }
  function observeDecoded(){
    peakDecodedBytes=Math.max(peakDecodedBytes,decodedBytes);
    peakReservedDecodedBytes=Math.max(peakReservedDecodedBytes,decodedBytes+reservedDecodedBytes);
  }
  function reserveDecoded(size){
    if(!Number.isFinite(size)||size<=0||size>budget)return false;
    const activeKey=active?keyOf(active.clip):null;
    for(const [key,buffer] of cache){
      if(decodedBytes+size<=budget)break;
      if(key===activeKey)continue;
      cache.delete(key);decodedBytes-=buffer.length*buffer.numberOfChannels*4;counts.evictions++;
    }
    return decodedBytes+size<=budget;
  }
  function settleWarm(job,value){
    if(job.closed)return;
    job.closed=true;
    if(warming.get(job.key)===job)warming.delete(job.key);
    job.resolve(value);
  }
  function clearRotating(reason){
    cacheEpoch++;
    for(const job of warming.values())settleWarm(job,false);
    decodeQueue=[];encoded.clear();encodedBytes=0;largestEncodedBytes=0;
    cache.clear();decodedBytes=0;prepared=false;
    debug('cache-cleared',{reason});
  }
  function discardEncoded(key){
    const bytes=encoded.get(key);
    if(bytes){encoded.delete(key);encodedBytes-=bytes.byteLength;}
  }
  async function decodeWarm(job){
    const check=()=>!disposed&&job.epoch===cacheEpoch&&!job.closed;
    if(!check())return false;
    if(cache.has(job.key)){touch(job.key);return true;}
    const bytes=encoded.get(job.key),clip=clips.get(job.key),decoding=decoder;
    if(!bytes||!clip||!decoding)return false;
    const rate=Number.isFinite(decoding.sampleRate)?decoding.sampleRate:48000;
    const channels=Number.isFinite(manifest.format?.channels)?manifest.format.channels:1;
    // Il manifest importato misura la durata. Il margine include padding MP3 e
    // arrotondamenti: si libera la capacità PRIMA di chiedere il nuovo buffer.
    const reservation=Math.ceil((clip.duration+0.12)*rate)*channels*4;
    if(!Number.isFinite(clip.duration)||clip.duration<=0||!Number.isFinite(reservation)||reservation>budget){
      failures.set(job.key,'cache-budget');discardEncoded(job.key);counts.errors++;
      debug('warm-error',{clipId:clip.id,reason:'cache-budget'});return false;
    }
    if(!reserveDecoded(reservation)){debug('cache-busy',{clipId:clip.id});return false;}
    reservedDecodedBytes=reservation;observeDecoded();
    decodeInputBytes=bytes.byteLength;peakEncodedBytes=Math.max(peakEncodedBytes,encodedBytes+decodeInputBytes);
    try{
      counts.decodes++;
      // decodeAudioData può consumare il suo ArrayBuffer: l'originale resta
      // compresso per tutti i successivi ricambi offline.
      const buffer=await decoding.decodeAudioData(bytes.slice(0));
      if(!check())return false;
      const size=buffer.length*buffer.numberOfChannels*4;
      if(!Number.isFinite(size)||size<=0)throw audioError('invalid-buffer');
      if(size>reservation||size>budget-decodedBytes)throw audioError('decode-size-mismatch');
      reservedDecodedBytes=0;
      cache.set(job.key,buffer);decodedBytes+=size;failures.delete(job.key);observeDecoded();
      debug('clip-ready',{clipId:clip.id,decodedBytes:size,duration:buffer.duration});
      return true;
    }catch(error){
      if(check()){
        failures.set(job.key,error.message);counts.errors++;
        discardEncoded(job.key);
        debug('warm-error',{clipId:clip.id,reason:error.message});
      }
      return false;
    }finally{reservedDecodedBytes=0;decodeInputBytes=0;}
  }
  async function processWarmQueue(){
    if(processingQueue)return;
    processingQueue=true;
    try{
      while(decodeQueue.length&&!disposed){
        decodeQueue.sort((a,b)=>b.priority-a.priority||a.order-b.order);
        const job=decodeQueue.shift();
        if(job.closed)continue;
        settleWarm(job,await decodeWarm(job));
      }
    }finally{processingQueue=false;}
  }
  let warmOrder=0;
  function warm(utterance){
    const key=keyOf(utterance);
    if(disposed||!rotatingCache||!encoded.has(key)||failures.has(key))return Promise.resolve(false);
    if(cache.has(key)){touch(key);return Promise.resolve(true);}
    const priority=Number.isFinite(utterance?.priority)?utterance.priority:0;
    if(warming.has(key)){
      const pending=warming.get(key);pending.priority=Math.max(pending.priority,priority);return pending.promise;
    }
    let resolve;
    const promise=new Promise(done=>{resolve=done;});
    const job={key,priority,order:++warmOrder,epoch:cacheEpoch,promise,resolve,closed:false};
    warming.set(key,job);decodeQueue.push(job);
    queueMicrotask(processWarmQueue);
    return promise;
  }
  function canPlay(utterance){
    if(disposed) return 'disposed';
    if(gainLevel===0) return 'muted';
    const key=keyOf(utterance);
    if(!clips.has(key)) return 'missing-clip';
    const ctx=context();
    if(!ctx) return 'no-context';
    if(ctx.state!=='running') return 'context-not-running';
    if(!cache.has(key)) return failures.get(key)||(rotatingCache&&encoded.has(key)?'clip-not-ready':'not-ready');
    return true;
  }
  function finish(record,reason,error){
    if(!record||record.closed) return;
    record.closed=true;
    if(active===record) active=null;
    if(record.source){
      record.source.onended=null;
      if(reason!=='ended') try{ record.source.stop(); }catch(e){ /* già terminata o avvio fallito */ }
      try{ record.source.disconnect(); }catch(e){ /* ripulita comunque */ }
      try{ record.source.buffer=null; }catch(e){ /* alcune implementazioni conservano il buffer fino al rilascio del nodo */ }
    }
    if(record.ducked){ record.ducked=false; try{ duck(false); }catch(e){ debug('duck-error',{active:false}); } }
    if(error){ counts.errors++; debug('play-error',{clipId:record.clip.id,reason:error.message}); callback(record.onError,error); }
    else if(record.started){
      if(reason!=='ended') counts.stopped++;
      debug('play-end',{clipId:record.clip.id,reason}); callback(record.onEnd,{reason,clipId:record.clip.id});
    }
  }
  function stop(reason='stopped'){
    playGeneration++;
    finish(active,reason);
  }
  function play(utterance,{onEnd,onError}={}){
    const allowed=canPlay(utterance);
    if(allowed!==true){ counts.skipped++; debug('play-skipped',{reason:allowed}); callback(onError,audioError(allowed)); return {stop(){}}; }
    const generation=++playGeneration,ctx=context(),clip=clips.get(keyOf(utterance));
    finish(active,'replaced');
    // Un callback può avviare una nuova richiesta: vince l'ultima chiamata.
    if(generation!==playGeneration){ callback(onError,audioError('superseded')); return {stop(){}}; }
    const record={clip,onEnd,onError,source:null,started:false,closed:false,ducked:false};
    try{
      if(!ctx||ctx.state!=='running') throw audioError('context-not-running');
      if(gainContext!==ctx){
        if(voiceGain) voiceGain.disconnect();
        voiceGain=ctx.createGain(); gainContext=ctx;
        voiceGain.gain.value=gainLevel; voiceGain.connect(ctx.destination);
      }
      record.source=ctx.createBufferSource(); record.source.buffer=cache.get(keyOf(utterance));touch(keyOf(utterance));
      record.source.connect(voiceGain); record.source.onended=()=>finish(record,'ended');
      active=record;
      record.ducked=true; duck(true);
      record.started=true;
      try{ record.source.start(); }catch(e){ record.started=false; throw e; }
      counts.played++; counts.cacheHits++; debug('play-start',{clipId:clip.id,speaker:clip.speaker});
    }catch(e){ finish(record,'error',e); }
    return {stop:()=>finish(record,'stopped')};
  }
  function setVolume(value){
    gainLevel=level(value);
    if(voiceGain){
      try{ voiceGain.gain.setValueAtTime(gainLevel,gainContext.currentTime); }catch(e){ voiceGain.gain.value=gainLevel; }
    }
    if(gainLevel===0) stop('muted');
  }
  function prepare({signal}={}){
    if(disposed) return Promise.reject(audioError('disposed'));
    if(signal?.aborted) return Promise.reject(audioError('prepare-aborted','AbortError'));
    if(preparing) return preparing;
    if(prepared) return Promise.resolve(getMetrics());
    const ctx=context();
    if(!ctx?.decodeAudioData) return Promise.reject(audioError('no-context'));
    // I file sono mono24kHz: decodificarli al rate della scheda (anche96kHz)
    // spreca memoria senza aggiungere dettaglio. Un decoder offline non apre
    // un'altra uscita audio; la riproduzione resta sul contesto condiviso.
    if(!decoder){
      const Offline=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext;
      try{ decoder=Offline?new Offline(1,1,24000):ctx; }catch{ decoder=ctx; }
    }
    const controller=new AbortController(); preparation=controller;
    const abortError=()=>controller.signal.reason instanceof Error?controller.signal.reason:audioError('prepare-aborted','AbortError');
    const check=()=>{ if(controller.signal.aborted) throw abortError(); if(disposed) throw audioError('disposed','AbortError'); };
    const externalAbort=()=>controller.abort(audioError('prepare-aborted','AbortError'));
    signal?.addEventListener('abort',externalAbort,{once:true});
    const timer=setTimeout(()=>controller.abort(audioError('prepare-timeout','TimeoutError')),timeout);
    let rejectAbort;
    const cancellation=new Promise((resolve,reject)=>{ rejectAbort=()=>reject(abortError()); controller.signal.addEventListener('abort',rejectAbort,{once:true}); });
    const load=async([key,clip])=>{
        check();
        if(rotatingCache?encoded.has(key):cache.has(key))return;
        try{
          const url=localAsset(clip.url,baseURL);
          if(!rotatingCache&&decodedBytes>=budget) throw audioError('cache-budget');
          if(rotatingCache&&budget<=0)throw audioError('cache-budget');
          if(rotatingCache&&Number.isFinite(clip.bytes)&&clip.bytes>encodedBudget)throw audioError('encoded-budget');
          counts.downloads++;
          const response=await fetcher(url.href,{signal:controller.signal,credentials:'same-origin',mode:'same-origin',redirect:'error',cache:'force-cache'});
          check();
          if(!response?.ok) throw audioError('http-error');
          if(response.redirected||(response.url&&new URL(response.url,url).origin!==url.origin)) throw audioError('unsafe-redirect');
          const bytes=await response.arrayBuffer(); check();
          if(rotatingCache){
            // Una copia del file più grande è riservata al decoder: il limite
            // include sia gli originali compressi sia il suo input temporaneo.
            if(!(bytes instanceof ArrayBuffer)||bytes.byteLength===0)throw audioError('invalid-encoded-buffer');
            const largest=Math.max(largestEncodedBytes,bytes.byteLength);
            if(encodedBytes+bytes.byteLength+largest>encodedBudget)throw audioError('encoded-budget');
            encoded.set(key,bytes);encodedBytes+=bytes.byteLength;largestEncodedBytes=largest;
            peakEncodedBytes=Math.max(peakEncodedBytes,encodedBytes);failures.delete(key);
            return;
          }
          // La memoria compressa viene liberata dopo ogni singolo decode.
          if(bytes.byteLength>MAX_DECODED_BYTES) throw audioError('encoded-budget');
          counts.decodes++;
          const buffer=await decoder.decodeAudioData(bytes); check();
          const size=buffer.length*buffer.numberOfChannels*4;
          if(!Number.isFinite(size)||size<=0) throw audioError('invalid-buffer');
          if(size>budget-decodedBytes) throw audioError('cache-budget');
          cache.set(key,buffer); decodedBytes+=size; failures.delete(key);observeDecoded();
          debug('clip-ready',{clipId:clip.id,decodedBytes:size,duration:buffer.duration});
        }catch(e){
          check(); failures.set(key,e.message); counts.errors++;
          debug('prepare-clip-error',{clipId:clip.id,reason:e.message});
        }
    };
    const work=async()=>{
      if(rotatingCache){
        const entries=[...clips];let cursor=0;
        await Promise.all(Array.from({length:Math.min(4,entries.length)},async()=>{
          while(cursor<entries.length){const entry=entries[cursor++];await load(entry);}
        }));
        check();
        const groups=new Map(),initial=[];
        for(const [key,clip] of clips){
          if(!encoded.has(key))continue;
          const family=JSON.stringify([clip.event||'unknown',clip.speaker]);
          const size=groups.get(family)||0;
          if(size<2){groups.set(family,size+1);initial.push(clip);}
        }
        const priority=clip=>/goal|equalizer|lead_change|maximum_lead|scoring_run|deficit_reduced|match_end|shootout_win/.test(clip.event||'')?100
          :clip.event==='penalty_awarded'?90:/exclusion|personal_foul/.test(clip.event||'')?80:/save/.test(clip.event||'')?60:10;
        // Le chiamate urgenti sono scaldate per ultime, così restano pronte
        // anche quando il campione iniziale supera una cache di prova piccola.
        initial.sort((a,b)=>priority(a)-priority(b));
        for(const clip of initial){check();await warm({...clip,priority:priority(clip)});}
      }else for(const entry of clips)await load(entry);
      check(); prepared=true;
    };
    // Il timeout conclude anche se un fetch/decode iniettato ignora AbortSignal.
    preparing=Promise.race([work(),cancellation]).then(()=>getMetrics()).catch(error=>{
      if(rotatingCache){stop('prepare-aborted');clearRotating(error.message);}
      throw error;
    }).finally(()=>{
      clearTimeout(timer); signal?.removeEventListener('abort',externalAbort);
      controller.signal.removeEventListener('abort',rejectAbort);
      if(preparation===controller){ preparation=null; preparing=null; }
    });
    return preparing;
  }
  function dispose(){
    if(disposed) return;
    disposed=true; stop('disposed');
    preparation?.abort(audioError('disposed','AbortError'));
    if(rotatingCache)clearRotating('disposed');
    cache.clear(); decodedBytes=0; decoder=null;
    if(voiceGain) try{ voiceGain.disconnect(); }catch(e){ /* già disconnessa */ }
    voiceGain=null; gainContext=null;
  }
  return {canPlay,play,prepare,warm,setVolume,stop,dispose,getMetrics};
}
