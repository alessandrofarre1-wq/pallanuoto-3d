// Audio della telecronaca: soltanto frasi intere già prodotte e asset locali.
// La factory non apre contesti, non scarica file e non installa listener o timer.
import { PRECEDENZA, fineRegistrazione } from './chiusura.js';
import { pausaFraIncisioni, rispostaAllaDomanda } from './regia.js';
import { createCommentaryAudioStore, MAX_PERSISTENT_AUDIO_BYTES } from './audio-store.js';
const MAX_DECODED_BYTES=24*1024*1024;
const MAX_ENCODED_BYTES=12*1024*1024;
// Due letture recitate della stessa parola devono puntare a registrazioni distinte.
const keyOf=u=>JSON.stringify(u?.audioId ? [u.speaker,u.text,u.audioId] : [u?.speaker,u?.text]);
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
 * Ogni parte è una registrazione esatta del manifest nella voce richiesta.
 * duck(active) attenua soltanto gli effetti decorativi. Non deve cambiare la voce.
 * prepare() e preparaClip() caricano i file dopo
 * initAudio() nel gesto esplicito. Non tenta autonomamente resume()/unlock.
 */
export function createCommentaryAudio({
  getContext=()=>null,getOutput=ctx=>ctx.destination,manifest={version:1,clips:[]},volume=0.8,onDebug,
  fetcher=(...args)=>globalThis.fetch(...args),duck=()=>{},
  maxDecodedBytes=MAX_DECODED_BYTES,prepareTimeoutMs=45000,
  rotatingCache=false,differitiPerPunteggio,maxEncodedBytes=MAX_ENCODED_BYTES,encodedStore,
  baseURL=globalThis.document?.baseURI||globalThis.location?.href||'http://localhost/',
}={}){
  const clips=new Map(),cache=new Map(),failures=new Map(),encoded=new Map(),warming=new Map(),localKeys=new Set();
  const differiti=new Set(), richiesti=new Set();
  const ownsStore=encodedStore===undefined;
  const store=rotatingCache?(ownsStore?createCommentaryAudioStore():encodedStore):null;
  for(const entry of manifest.clips||[]){
    if(entry&&typeof entry.text==='string'&&entry.text&&typeof entry.speaker==='string'&&entry.speaker&&!clips.has(keyOf(entry))){
      const key=keyOf(entry); clips.set(key,Object.freeze({...entry}));
      if(rotatingCache&&differitiPerPunteggio?.has(entry.id))differiti.add(key);
    }
  }
  const budget=Math.min(MAX_DECODED_BYTES,Number.isFinite(maxDecodedBytes)?Math.max(0,maxDecodedBytes):MAX_DECODED_BYTES);
  const encodedBudget=Math.min(MAX_ENCODED_BYTES,Number.isFinite(maxEncodedBytes)?Math.max(0,maxEncodedBytes):MAX_ENCODED_BYTES);
  const timeout=Number.isFinite(prepareTimeoutMs)?Math.max(1,prepareTimeoutMs):45000;
  const counts={downloads:0,cacheHits:0,played:0,stopped:0,errors:0,skipped:0,decodes:0,evictions:0,
    encodedEvictions:0,localReads:0,persistentErrors:0,fullBoundaryEnds:0,silenceBoundaryEnds:0,urgentFades:0};
  let gainLevel=level(volume),decodedBytes=0,prepared=false,disposed=false;
  let encodedBytes=0,largestEncodedBytes=0,decodeInputBytes=0,reservedDecodedBytes=0;
  let peakDecodedBytes=0,peakReservedDecodedBytes=0,peakEncodedBytes=0,cacheEpoch=0;
  let encodedInputBytes=0,encodedIO=Promise.resolve(),protectedEncodedKey=null;
  let storeStatus=store?'idle':'unavailable',storeReady=false,storeWritable=false,persistentBytes=0,persistentStoredClips=0;
  let persistentBudget=MAX_PERSISTENT_AUDIO_BYTES;
  let decodeQueue=[],processingQueue=false;
  let decoder=null;
  let active=null,voiceGain=null,gainContext=null,preparing=null,preparation=null,playGeneration=0;
  const debug=(type,details={})=>{ try{ onDebug?.({type,...details}); }catch(e){ /* diagnostica senza conseguenze sul gioco */ } };
  const callback=(f,value)=>{ try{ f?.(value); }catch(e){ debug('callback-error',{message:e.message}); } };
  function getMetrics(){
    let availableClips=cache.size;
    if(rotatingCache){
      availableClips=localKeys.size;
      for(const key of encoded.keys())if(!localKeys.has(key))availableClips++;
      for(const key of cache.keys())if(!localKeys.has(key)&&!encoded.has(key))availableClips++;
    }
    const scheduledClips=clips.size-differiti.size+richiesti.size;
    return {...counts,scheduledClips,deferredClips:differiti.size,prepared,preparing:!!preparing,disposed,volume:gainLevel,decodedBytes,maxDecodedBytes:budget,
      peakDecodedBytes,peakReservedDecodedBytes,reservedDecodedBytes,
      rotatingCache:!!rotatingCache,encodedBytes,maxEncodedBytes:encodedBudget,decodeInputBytes,encodedInputBytes,peakEncodedBytes,
      availableClips,warming:warming.size,persistentClips:localKeys.size,persistentBytes,persistentStoredClips,
      maxPersistentBytes:persistentBudget,storeStatus,complete:prepared&&failures.size===0&&availableClips===scheduledClips,
      cachedClips:cache.size,manifestClips:clips.size,decodeSampleRate:decoder?.sampleRate??null,activeSources:active?1:0};
  }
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
    for(const [key,buffer] of cache){
      if(decodedBytes+size<=budget)break;
      if(active?.keys.includes(key))continue;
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
    decodeQueue=[];richiesti.clear();encoded.clear();encodedBytes=0;largestEncodedBytes=0;localKeys.clear();
    cache.clear();decodedBytes=0;prepared=false;
    debug('cache-cleared',{reason});
  }
  function discardEncoded(key){
    const bytes=encoded.get(key);
    if(bytes){encoded.delete(key);encodedBytes-=bytes.byteLength;}
  }
  const available=key=>encoded.has(key)||localKeys.has(key)||cache.has(key);
  const identity=clip=>JSON.stringify([clip.id||'',localAsset(clip.url,baseURL).href,clip.sha256||'',clip.bytes||0]);
  function observeEncoded(){peakEncodedBytes=Math.max(peakEncodedBytes,encodedBytes+encodedInputBytes+decodeInputBytes);}
  function touchEncoded(key){
    const bytes=encoded.get(key);
    if(bytes){encoded.delete(key);encoded.set(key,bytes);}
    return bytes;
  }
  // Normalmente escono dalla RAM solo i compressi verificati sul disco. Una
  // lettura locale può liberare anche il ripiego volatile dopo un errore quota.
  function reserveEncoded(size,copySize=largestEncodedBytes,evictVolatile=false){
    for(const key of encoded.keys()){
      if(encodedBytes+encodedInputBytes+decodeInputBytes+size+copySize<=encodedBudget)break;
      if(key===protectedEncodedKey||(!localKeys.has(key)&&!evictVolatile))continue;
      discardEncoded(key);counts.encodedEvictions++;
    }
    return encodedBytes+encodedInputBytes+decodeInputBytes+size+copySize<=encodedBudget;
  }
  function storeError(error){
    counts.persistentErrors++;
    storeStatus=error?.name==='QuotaExceededError'?'quota':'error';
    debug('persistent-error',{reason:error?.message||storeStatus});
  }
  function storeCall(run){
    let timer;
    const deadline=new Promise((resolve,reject)=>{
      timer=setTimeout(()=>reject(audioError('persistent-timeout','TimeoutError')),timeout);
    });
    return Promise.race([Promise.resolve().then(run),deadline]).finally(()=>clearTimeout(timer));
  }
  let aperturaArchivio;
  async function openStore(check){
    if(!store||storeReady||storeStatus==='unavailable')return;
    try{
      aperturaArchivio??=storeCall(()=>store.open());
      const info=await aperturaArchivio;check();
      if(storeReady)return;
      persistentBytes=Number.isFinite(info?.bytes)?info.bytes:0;
      persistentStoredClips=Number.isFinite(info?.clips)?info.clips:0;
      persistentBudget=Math.min(MAX_PERSISTENT_AUDIO_BYTES,Number.isFinite(info?.maxBytes)?info.maxBytes:MAX_PERSISTENT_AUDIO_BYTES);
      storeReady=true;storeWritable=true;storeStatus='available';
    }catch(error){check();if(storeStatus!=='unavailable'){storeStatus='unavailable';counts.persistentErrors++;debug('persistent-unavailable',{reason:error.message});}}
  }
  // La lettura dei corpi fetch/IndexedDB è seriale. Le quattro richieste HTTP
  // restano parallele, ma non creano quattro nuovi ArrayBuffer nella RAM.
  function encodedInput(clip,check,read,accept,evictVolatile=false){
    const run=async()=>{
      check();
      const key=keyOf(clip);
      if(encoded.has(key)){touchEncoded(key);return true;}
      const expected=Number.isFinite(clip.bytes)&&clip.bytes>0?clip.bytes:encodedBudget/2;
      const copy=Math.max(largestEncodedBytes,expected);
      if(expected*2>encodedBudget||!reserveEncoded(expected,copy,evictVolatile))throw audioError('encoded-budget');
      encodedInputBytes=expected;observeEncoded();
      try{
        const bytes=await read();check();
        if(bytes===null)return false;
        if(!(bytes instanceof ArrayBuffer)||bytes.byteLength===0)throw audioError('invalid-encoded-buffer');
        encodedInputBytes=bytes.byteLength;observeEncoded();
        if(Number.isFinite(clip.bytes)&&clip.bytes>0&&bytes.byteLength!==clip.bytes)throw audioError('encoded-size-mismatch');
        if(!reserveEncoded(0,Math.max(largestEncodedBytes,bytes.byteLength),evictVolatile))throw audioError('encoded-budget');
        observeEncoded();
        await accept(bytes);check();
        encodedInputBytes=0;
        encoded.set(key,bytes);encodedBytes+=bytes.byteLength;
        largestEncodedBytes=Math.max(largestEncodedBytes,bytes.byteLength);observeEncoded();
        return true;
      }finally{encodedInputBytes=0;}
    };
    const result=encodedIO.then(run,run);
    encodedIO=result.catch(()=>{});
    return result;
  }
  async function readLocal(key,clip,check){
    if(!storeReady)return false;
    return encodedInput(clip,check,async()=>{
      counts.localReads++;
      return storeCall(()=>store.get(identity(clip)));
    },()=>{localKeys.add(key);},localKeys.has(key));
  }
  async function writeLocal(key,clip,bytes,check){
    if(!storeWritable)return;
    try{
      let riordino=false;
      const conserva=()=>{
        riordino=true;
        const protette=new Set();
        for(const [id,file] of clips)if(!differiti.has(id)||richiesti.has(id)||localKeys.has(id))protette.add(identity(file));
        return protette;
      };
      const saved=await storeCall(()=>store.put(identity(clip),bytes,conserva));check();
      if(saved){localKeys.add(key);persistentBytes+=bytes.byteLength;persistentStoredClips++;}
      else{storeWritable=false;storeStatus='capacity';debug('persistent-capacity',{clipId:clip.id});}
      if(riordino){
        const info=await storeCall(()=>store.stats());check();
        persistentBytes=info.bytes;persistentStoredClips=info.clips;
      }
    }catch(error){check();storeWritable=false;storeError(error);}
  }
  async function decodeWarm(job){
    const check=()=>!disposed&&job.epoch===cacheEpoch&&!job.closed;
    if(!check())return false;
    if(cache.has(job.key)){touch(job.key);return true;}
    const clip=clips.get(job.key),decoding=decoder;
    if(!clip||!decoding)return false;
    let bytes=touchEncoded(job.key);
    if(!bytes&&localKeys.has(job.key)){
      try{
        const found=await readLocal(job.key,clip,()=>{if(!check())throw audioError('warm-cancelled','AbortError');});
        if(!check())return false;
        if(!found)throw audioError('local-clip-missing');
        bytes=touchEncoded(job.key);
      }catch(error){
        if(check()){
          if(error.message==='encoded-budget'){debug('cache-busy',{clipId:clip.id});return false;}
          localKeys.delete(job.key);failures.set(job.key,'local-read-failed');counts.errors++;storeError(error);
          debug('warm-error',{clipId:clip.id,reason:'local-read-failed'});
        }
        return false;
      }
    }
    if(!bytes||!check())return false;
    const rate=Number.isFinite(decoding.sampleRate)?decoding.sampleRate:48000;
    const channels=Number.isFinite(manifest.format?.channels)?manifest.format.channels:1;
    // Il manifest importato misura la durata. Il margine include padding MP3 e
    // arrotondamenti: si libera la capacità PRIMA di chiedere il nuovo buffer.
    const reservation=Math.ceil((clip.duration+0.12)*rate)*channels*4;
    if(!Number.isFinite(clip.duration)||clip.duration<=0||!Number.isFinite(reservation)||reservation>budget){
      failures.set(job.key,'cache-budget');discardEncoded(job.key);localKeys.delete(job.key);counts.errors++;
      debug('warm-error',{clipId:clip.id,reason:'cache-budget'});return false;
    }
    if(!reserveDecoded(reservation)){debug('cache-busy',{clipId:clip.id});return false;}
    protectedEncodedKey=job.key;
    if(!reserveEncoded(bytes.byteLength,0)){protectedEncodedKey=null;debug('cache-busy',{clipId:clip.id});return false;}
    reservedDecodedBytes=reservation;observeDecoded();
    decodeInputBytes=bytes.byteLength;observeEncoded();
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
        discardEncoded(job.key);localKeys.delete(job.key);
        debug('warm-error',{clipId:clip.id,reason:error.message});
      }
      return false;
    }finally{reservedDecodedBytes=0;decodeInputBytes=0;protectedEncodedKey=null;}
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
  function warmOne(utterance){
    const key=keyOf(utterance);
    if(disposed||!rotatingCache||!available(key)||failures.has(key))return Promise.resolve(false);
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
  // Anche con IndexedDB freddo tutti i componenti passano per la stessa
  // coda seriale e per gli stessi limiti RAM delle chiamate singole.
  function warm(utterance){
    const first=utterance?.parts?.[0];
    return warmOne(first?{...first,priority:utterance.priority}:utterance);
  }
  function canPlay(utterance){
    if(!utterance?.parts) return canPlayOne(utterance);
    if(utterance.parts.length!==2)return 'invalid-composition';
    const [prima,dopo]=utterance.parts;
    // La domanda ha una sola risposta ammessa. Entrambe devono essere pronte:
    // active.keys ne protegge i buffer finché ha finito anche la seconda voce.
    if(rispostaAllaDomanda(prima) && rispostaAllaDomanda(prima)===dopo.id && dopo.event==='historical_note'
        && prima.speaker==='play_by_play' && dopo.speaker==='analyst'){
      const risposta=canPlayOne(dopo);
      return risposta===true ? canPlayOne(prima) : risposta;
    }
    if(utterance.parts.some(part=>part.speaker!==utterance.speaker))return 'invalid-composition';
    const tail=canPlayOne(utterance.parts[1]);
    return tail===true||tail==='clip-not-ready'?canPlayOne(utterance.parts[0]):tail;
  }
  function canPlayOne(utterance){
    if(disposed) return 'disposed';
    if(gainLevel===0) return 'muted';
    const key=keyOf(utterance);
    if(!clips.has(key)) return 'missing-clip';
    const ctx=context();
    if(!ctx) return 'no-context';
    if(ctx.state!=='running') return 'context-not-running';
    if(!cache.has(key)) return failures.get(key)||(rotatingCache&&available(key)?'clip-not-ready':'not-ready');
    return true;
  }
  function releaseSource(record,stopSource){
    if(record.source){
      record.source.onended=null;
      if(stopSource) try{ record.source.stop(); }catch(e){ /* già terminata o avvio fallito */ }
      try{ record.source.disconnect(); }catch(e){ /* ripulita comunque */ }
      try{ record.source.buffer=null; }catch(e){ /* alcune implementazioni conservano il buffer fino al rilascio del nodo */ }
      record.source=null;
      record.envelope?.disconnect(); record.envelope=null;
    }
  }
  function finish(record,reason,error){
    if(!record||record.closed) return;
    record.closed=true;
    if(active===record) active=null;
    clearTimeout(record.timer);
    releaseSource(record,reason!=='ended');
    if(record.ducked){ record.ducked=false; try{ duck(false); }catch(e){ debug('duck-error',{active:false}); } }
    if(error){ counts.errors++; debug('play-error',{clipId:record.clip.id,reason:error.message}); callback(record.onError,error); }
    else if(record.started){
      if(reason==='cesura' || reason==='ended' && record.endingMode==='intera')counts.fullBoundaryEnds++;
      if(reason==='ended' && record.endingMode==='pausa')counts.silenceBoundaryEnds++;
      if(reason==='ended' && record.endingMode==='sfumata')counts.urgentFades++;
      if(reason!=='ended') counts.stopped++;
      debug('play-end',{clipId:record.clip.id,reason}); callback(record.onEnd,{reason,clipId:record.clip.id});
    }
  }
  // La durata viene dal buffer realmente avviato. Uno stallo dei fotogrammi
  // non può far scadere la voce in anticipo rispetto al clock di WebAudio.
  function inOnda(record){
    if(!record?.started || active!==record || !gainLevel)return false;
    const ctx=context();
    return ctx?.state==='running' && ctx.currentTime<record.fineIncisione+.75;
  }
  function catturaVoceInOnda(){
    const record=active;
    return inOnda(record)?()=>inOnda(record):null;
  }
  function voceHighlightInOnda(id){
    return active?.utterance.sourceEvent?.highlight===id && inOnda(active);
  }
  function stop(reason='stopped'){
    playGeneration++;
    finish(active,reason);
  }
  function play(utterance,{onEnd,onError,onPart,allowPart}={}){
    const allowed=canPlay(utterance);
    if(allowed!==true){ counts.skipped++; debug('play-skipped',{reason:allowed}); callback(onError,audioError(allowed)); return {stop(){}}; }
    const generation=++playGeneration,ctx=context();
    const keys=(utterance.parts??[utterance]).map(keyOf);
    finish(active,'replaced');
    // Un callback può avviare una nuova richiesta: vince l'ultima chiamata.
    if(generation!==playGeneration){ callback(onError,audioError('superseded')); return {stop(){}}; }
    const record={clip:clips.get(keys[0]),keys,utterance,onEnd,onError,source:null,timer:null,started:false,closed:false,ducked:false,
      envelope:null,partAt:0,closing:null,stopAt:Infinity};
    function finishAtBoundary(precedenza='fine'){
      if(record.closed||record.closing&&PRECEDENZA[record.closing]>=PRECEDENZA[precedenza])return;
      record.closing=precedenza;
      if(!record.source){finish(record,'cesura');return;}
      const time=ctx.currentTime,buffer=record.source.buffer;
      const {modo,posizione}=fineRegistrazione(buffer,Math.max(0,time-record.partAt),precedenza);
      const stopAt=record.partAt+posizione;
      if(stopAt>=record.stopAt)return;
      record.stopAt=stopAt;record.endingMode=modo;
      debug('finish-planned',{clipId:record.clip.id,mode:modo,positionMs:Math.round(posizione*1000),
        delayMs:Math.max(0,Math.round((stopAt-time)*1000))});
      if(modo==='intera')return;
      const gain=record.envelope.gain;
      const from=Math.max(time,stopAt-(modo==='sfumata'?.035:.008));
      gain.cancelScheduledValues(time);
      gain.setValueAtTime(1,from);gain.linearRampToValueAtTime(0,Math.max(from,stopAt));
      record.source.stop(stopAt);
    }
    function startPart(index){
      if(record.closed)return;
      const key=keys[index],clip=clips.get(key);
      try{
        if(ctx.state!=='running')throw audioError('context-not-running');
        if(index>0&&(allowPart?.(index)===false||!cache.has(key))){
          finish(record,'tail-skipped');return;
        }
        const buffer=cache.get(key);
        if(!buffer)throw audioError('clip-not-ready');
        record.clip=clip;
        const source=ctx.createBufferSource();
        record.source=source;
        source.buffer=buffer;touch(key);
        record.envelope=ctx.createGain();
        source.connect(record.envelope);record.envelope.connect(voiceGain);
        source.onended=()=>{
          if(record.closed||record.source!==source)return;
          if(record.closing||index+1===keys.length){finish(record,'ended');return;}
          releaseSource(record,false);
          record.timer=setTimeout(()=>startPart(index+1),pausaFraIncisioni(utterance.parts[index],utterance.parts[index+1]));
        };
        record.partAt=ctx.currentTime;record.fineIncisione=record.partAt+buffer.duration;source.start();
        record.started=true;counts.played++;counts.cacheHits++;
        if(index>0)callback(onPart,index);
        debug('play-start',{clipId:clip.id,speaker:clip.speaker});
      }catch(error){finish(record,'error',error);}
    }
    try{
      if(!ctx||ctx.state!=='running') throw audioError('context-not-running');
      if(gainContext!==ctx){
        if(voiceGain) voiceGain.disconnect();
        voiceGain=ctx.createGain(); gainContext=ctx;
        voiceGain.gain.value=gainLevel; voiceGain.connect(getOutput(ctx));
      }
      active=record;
      record.ducked=true; duck(true);
      startPart(0);
      // Il secondo decode corre durante la prima frase. Un archivio freddo
      // non ritarda l'annuncio del gol, né interrompe un tiro per attendere I/O.
      if(!record.closed&&keys.length>1&&!cache.has(keys[1])){
        void warmOne({...utterance.parts[1],priority:utterance.priority});
      }
    }catch(e){ finish(record,'error',e); }
    return {stop:()=>finish(record,'stopped'),finishAtBoundary};
  }
  function setVolume(value){
    gainLevel=level(value);
    if(voiceGain){
      try{ voiceGain.gain.setValueAtTime(gainLevel,gainContext.currentTime); }catch(e){ voiceGain.gain.value=gainLevel; }
    }
    if(gainLevel===0) stop('muted');
  }
  // L’introduzione può chiedere alcune registrazioni locali aggiuntive, nella
  // stessa coda di decodifica della diretta e dentro lo stesso limite di 24 MiB.
  async function preparaClip(clip,{signal,soloLocale=false,decodifica=true,pregara=false}={}){
    if(disposed||signal?.aborted)return false;
    if(!rotatingCache||!clip?.id||!clip?.speaker||!clip?.text||!(clip.duration>0)||!(clip.bytes>0))return false;
    const url=localAsset(clip.url,baseURL),key=keyOf(clip),known=clips.get(key);
    if(known&&identity(known)!==identity(clip))return false;
    if(!known)clips.set(key,Object.freeze({...clip}));
    if(!decoder){void prepare().catch(()=>{});}
    const controller=new AbortController(),abort=()=>controller.abort();
    const check=()=>{if(disposed||controller.signal.aborted)throw audioError('prepare-aborted','AbortError');};
    signal?.addEventListener('abort',abort,{once:true});
    // Al tap serve una risposta immediata. Le voci preparate per il prepartita
    // e i punteggi possono attendere IndexedDB e la coda di decodifica.
    const timer=setTimeout(abort,decodifica&&!pregara?Math.min(timeout,3500):timeout);
    try{
      if(differiti.has(key) && !soloLocale)richiesti.add(key);
      if(!available(key)){
        if(!storeReady && (soloLocale || !decodifica))await openStore(check);
        let present=false;
        try{present=await readLocal(key,clip,check);}catch(error){check();storeError(error);}
        check();
        if(!present){
          if(soloLocale)return false;
          counts.downloads++;
          const response=await fetcher(url.href,{signal:controller.signal,credentials:'same-origin',mode:'same-origin',redirect:'error',cache:'force-cache',...(pregara?{priority:'high'}:{})});
          check();
          if(!response?.ok||response.redirected||(response.url&&new URL(response.url,url).origin!==url.origin))return false;
          await encodedInput(clip,check,()=>response.arrayBuffer(),bytes=>writeLocal(key,clip,bytes,check),true);
        }
      }
      check();failures.delete(key);
      if(differiti.has(key))richiesti.add(key);
      return decodifica?warmOne({...clip,priority:110}):true;
    }catch(error){if(!signal?.aborted&&!disposed)debug('prepare-clip-error',{clipId:clip.id,reason:error.message});return false;}
    finally{
      if(differiti.has(key)&&!available(key))richiesti.delete(key);
      clearTimeout(timer);signal?.removeEventListener('abort',abort);
    }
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
    const expire=()=>controller.abort(audioError('prepare-timeout','TimeoutError'));
    // Un archivio di migliaia di clip non ha un limite complessivo di 45 s:
    // ogni richiesta ha il proprio timeout, oltre all'abort esplicito dell'UI.
    const timer=rotatingCache?null:setTimeout(expire,timeout);
    let rejectAbort;
    const cancellation=new Promise((resolve,reject)=>{ rejectAbort=()=>reject(abortError()); controller.signal.addEventListener('abort',rejectAbort,{once:true}); });
    const load=async([key,clip])=>{
        check();
        if(rotatingCache?available(key):cache.has(key))return;
        let requestTimer=null;
        try{
          const url=localAsset(clip.url,baseURL);
          if(!rotatingCache&&decodedBytes>=budget) throw audioError('cache-budget');
          if(rotatingCache&&budget<=0)throw audioError('cache-budget');
          if(rotatingCache&&Number.isFinite(clip.bytes)&&clip.bytes*2>encodedBudget)throw audioError('encoded-budget');
          if(rotatingCache)requestTimer=setTimeout(expire,timeout);
          if(rotatingCache&&storeReady){
            try{if(await readLocal(key,clip,check)){failures.delete(key);return;}}
            catch(error){check();if(error.message!=='encoded-budget')storeError(error);}
          }
          counts.downloads++;
          const response=await fetcher(url.href,{signal:controller.signal,credentials:'same-origin',mode:'same-origin',redirect:'error',cache:'force-cache'});
          check();
          if(!response?.ok) throw audioError('http-error');
          if(response.redirected||(response.url&&new URL(response.url,url).origin!==url.origin)) throw audioError('unsafe-redirect');
          if(rotatingCache){
            await encodedInput(clip,check,()=>response.arrayBuffer(),bytes=>writeLocal(key,clip,bytes,check));
            failures.delete(key);
            return;
          }
          const bytes=await response.arrayBuffer(); check();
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
        }finally{clearTimeout(requestTimer);}
    };
    const work=async()=>{
      if(rotatingCache){
        const openTimer=setTimeout(expire,timeout);
        try{await openStore(check);}finally{clearTimeout(openTimer);}
        check();
        // L'audio richiesto al tap può essere già partito mentre IndexedDB apriva.
        // Conserva quegli MP3 prima dei ricambi della cache e dei download ordinari.
        if(storeWritable){
          const trasferimento=encodedIO.then(async()=>{
            for(const [key,bytes] of encoded){
              check();
              if(!storeWritable)break;
              if(!localKeys.has(key))await writeLocal(key,clips.get(key),bytes,check);
            }
          });
          encodedIO=trasferimento.catch(()=>{});
          await trasferimento;
        }
        const entries=[...clips].filter(([key])=>!differiti.has(key));let cursor=0;
        await Promise.all(Array.from({length:Math.min(4,entries.length)},async()=>{
          while(cursor<entries.length){const entry=entries[cursor++];await load(entry);}
        }));
        check();
        const groups=new Map(),initial=[];
        for(const [key,clip] of clips){
          if(!available(key))continue;
          const family=JSON.stringify([clip.event||'unknown',clip.speaker]);
          const size=groups.get(family)||0;
          if(size<2){groups.set(family,size+1);initial.push(clip);}
        }
        const priority=clip=>/goal|equalizer|lead_change|maximum_lead|scoring_run|deficit_reduced|match_end|shootout_win/.test(clip.event||'')?100
          :clip.event==='penalty_awarded'?90:/exclusion|personal_foul/.test(clip.event||'')?80:/save/.test(clip.event||'')?60:10;
        // Le chiamate urgenti sono scaldate per ultime, così restano pronte
        // anche quando il campione iniziale supera una cache di prova piccola.
        initial.sort((a,b)=>priority(a)-priority(b));
        for(const clip of initial){
          check();const decodeTimer=setTimeout(expire,timeout);
          try{await warm({...clip,priority:priority(clip)});}finally{clearTimeout(decodeTimer);}
        }
        if(storeReady&&typeof store.stats==='function'){
          const statsTimer=setTimeout(expire,timeout);
          try{const info=await storeCall(()=>store.stats());check();persistentBytes=info.bytes;persistentStoredClips=info.clips;}
          catch(error){check();storeError(error);}
          finally{clearTimeout(statsTimer);}
        }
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
    if(ownsStore)store?.close();
    cache.clear(); decodedBytes=0; decoder=null;
    if(voiceGain) try{ voiceGain.disconnect(); }catch(e){ /* già disconnessa */ }
    voiceGain=null; gainContext=null;
  }
  // Lettura pura: serve alla regia per non iniziare una frase che il replay
  // interromperebbe. Il manifest misura già anche le clip ancora compresse.
  function durationMs(utterance){
    if(utterance?.parts){
      const durations=utterance.parts.map(durationMs);
      return durations.every(Number.isFinite)?durations.reduce((sum,value,i)=>sum+value+(i?pausaFraIncisioni(utterance.parts[i-1],utterance.parts[i]):0),0):null;
    }
    const key=keyOf(utterance),seconds=cache.get(key)?.duration??clips.get(key)?.duration;
    return Number.isFinite(seconds)&&seconds>0?seconds*1000:null;
  }
  return {supportsCompositions:true,canPlay,play,prepare,preparaClip,warm,setVolume,stop,dispose,getMetrics,durationMs,catturaVoceInOnda,voceHighlightInOnda};
}
