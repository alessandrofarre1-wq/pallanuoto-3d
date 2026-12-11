// Audio della telecronaca: soltanto frasi intere già prodotte e asset locali.
// La factory non apre contesti, non scarica file e non installa listener o timer.
const MAX_DECODED_BYTES=24*1024*1024;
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
  baseURL=globalThis.document?.baseURI||globalThis.location?.href||'http://localhost/',
}={}){
  const clips=new Map(),cache=new Map(),failures=new Map();
  for(const entry of manifest.clips||[]){
    if(entry&&typeof entry.text==='string'&&entry.text&&typeof entry.speaker==='string'&&entry.speaker&&!clips.has(keyOf(entry))) clips.set(keyOf(entry),Object.freeze({...entry}));
  }
  const budget=Math.min(MAX_DECODED_BYTES,Number.isFinite(maxDecodedBytes)?Math.max(0,maxDecodedBytes):MAX_DECODED_BYTES);
  const timeout=Number.isFinite(prepareTimeoutMs)?Math.max(1,prepareTimeoutMs):10000;
  const counts={downloads:0,cacheHits:0,played:0,stopped:0,errors:0,skipped:0};
  let gainLevel=level(volume),decodedBytes=0,prepared=false,disposed=false;
  let decoder=null;
  let active=null,voiceGain=null,gainContext=null,preparing=null,preparation=null,playGeneration=0;
  const debug=(type,details={})=>{ try{ onDebug?.({type,...details}); }catch(e){ /* diagnostica senza conseguenze sul gioco */ } };
  const callback=(f,value)=>{ try{ f?.(value); }catch(e){ debug('callback-error',{message:e.message}); } };
  const getMetrics=()=>({...counts,prepared,preparing:!!preparing,disposed,volume:gainLevel,decodedBytes,maxDecodedBytes:budget,cachedClips:cache.size,manifestClips:clips.size,decodeSampleRate:decoder?.sampleRate??null,activeSources:active?1:0});
  function context(){ try{ return getContext(); }catch(e){ return null; } }
  function canPlay(utterance){
    if(disposed) return 'disposed';
    if(gainLevel===0) return 'muted';
    const key=keyOf(utterance);
    if(!clips.has(key)) return 'missing-clip';
    const ctx=context();
    if(!ctx) return 'no-context';
    if(ctx.state!=='running') return 'context-not-running';
    if(!cache.has(key)) return failures.get(key)||'not-ready';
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
      record.source=ctx.createBufferSource(); record.source.buffer=cache.get(keyOf(utterance));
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
    const work=async()=>{
      for(const [key,clip] of clips){
        check();
        if(cache.has(key)) continue;
        try{
          const url=localAsset(clip.url,baseURL);
          if(decodedBytes>=budget) throw audioError('cache-budget');
          counts.downloads++;
          const response=await fetcher(url.href,{signal:controller.signal,credentials:'same-origin',mode:'same-origin',redirect:'error',cache:'force-cache'});
          check();
          if(!response?.ok) throw audioError('http-error');
          if(response.redirected||(response.url&&new URL(response.url,url).origin!==url.origin)) throw audioError('unsafe-redirect');
          const bytes=await response.arrayBuffer(); check();
          // La memoria compressa viene liberata dopo ogni singolo decode.
          if(bytes.byteLength>MAX_DECODED_BYTES) throw audioError('encoded-budget');
          const buffer=await decoder.decodeAudioData(bytes); check();
          const size=buffer.length*buffer.numberOfChannels*4;
          if(!Number.isFinite(size)||size<=0) throw audioError('invalid-buffer');
          if(size>budget-decodedBytes) throw audioError('cache-budget');
          cache.set(key,buffer); decodedBytes+=size; failures.delete(key);
          debug('clip-ready',{clipId:clip.id,decodedBytes:size,duration:buffer.duration});
        }catch(e){
          check(); failures.set(key,e.message); counts.errors++;
          debug('prepare-clip-error',{clipId:clip.id,reason:e.message});
        }
      }
      check(); prepared=true;
    };
    // Il timeout conclude anche se un fetch/decode iniettato ignora AbortSignal.
    preparing=Promise.race([work(),cancellation]).then(()=>getMetrics()).finally(()=>{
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
    cache.clear(); decodedBytes=0; decoder=null;
    if(voiceGain) try{ voiceGain.disconnect(); }catch(e){ /* già disconnessa */ }
    voiceGain=null; gainContext=null;
  }
  return {canPlay,play,prepare,setVolume,stop,dispose,getMetrics};
}
