// Archivio compresso preparato esplicitamente: nessuna apertura alla factory.
// Il limite è condiviso da tutte le istanze che usano lo stesso database.
export const MAX_PERSISTENT_AUDIO_BYTES=192*1024*1024;
const ENTRIES='clips',META='meta',TOTALS='totals';
const storeError=(reason,name='Error')=>Object.assign(new Error(reason),{name});

export function createCommentaryAudioStore({
  indexedDB=globalThis.indexedDB,maxBytes=MAX_PERSISTENT_AUDIO_BYTES,
  databaseName='waterpolo7-commentary-audio-v1',
}={}){
  const budget=Math.min(MAX_PERSISTENT_AUDIO_BYTES,Number.isFinite(maxBytes)?Math.max(0,Math.floor(maxBytes)):MAX_PERSISTENT_AUDIO_BYTES);
  const transactions=new Set();
  let database=null,opening=null,closed=false;
  const check=()=>{if(closed)throw storeError('audio-store-closed','AbortError');};
  const validKey=key=>{if(typeof key!=='string'||!key)throw storeError('invalid-audio-store-key');};
  function totals(record){
    if(!record||!Number.isSafeInteger(record.bytes)||record.bytes<0||!Number.isSafeInteger(record.clips)||record.clips<0)
      throw storeError('audio-store-corrupt');
    return {bytes:record.bytes,clips:record.clips,maxBytes:budget};
  }
  function validRecord(record){
    if(!(record?.bytes instanceof ArrayBuffer)||record.bytes.byteLength<=0||record.size!==record.bytes.byteLength)
      throw storeError('audio-store-corrupt');
    return record;
  }
  function connect(){
    try{check();}catch(error){return Promise.reject(error);}
    if(database)return Promise.resolve(database);
    if(opening)return opening;
    opening=new Promise((resolve,reject)=>{
      if(!indexedDB?.open){reject(storeError('indexeddb-unavailable','NotSupportedError'));return;}
      let request,settled=false;
      const fail=error=>{if(!settled){settled=true;reject(error);}};
      try{request=indexedDB.open(databaseName,1);}catch(error){fail(error);return;}
      request.onupgradeneeded=()=>{
        if(closed){request.transaction.abort();return;}
        const db=request.result;
        db.createObjectStore(ENTRIES,{keyPath:'key'});
        const meta=db.createObjectStore(META,{keyPath:'key'});
        meta.put({key:TOTALS,bytes:0,clips:0});
      };
      request.onerror=()=>fail(request.error||storeError('audio-store-open-failed'));
      request.onblocked=()=>fail(storeError('audio-store-blocked'));
      request.onsuccess=()=>{
        const db=request.result;
        if(settled||closed){db.close();fail(storeError('audio-store-closed','AbortError'));return;}
        database=db;db.onversionchange=close;settled=true;resolve(db);
      };
    });
    return opening;
  }
  async function transaction(mode,run){
    const db=await connect();check();
    return new Promise((resolve,reject)=>{
      let tx,result,failure;
      try{tx=db.transaction([ENTRIES,META],mode);}catch(error){reject(error);return;}
      transactions.add(tx);
      const finish=()=>transactions.delete(tx);
      tx.oncomplete=()=>{finish();resolve(result);};
      tx.onerror=()=>{failure||=tx.error;};
      tx.onabort=()=>{finish();reject(failure||tx.error||storeError('audio-store-aborted','AbortError'));};
      try{
        run(tx,value=>{result=value;},error=>{failure=error;tx.abort();});
      }catch(error){failure=error;try{tx.abort();}catch{finish();reject(error);}}
    });
  }
  async function stats(){
    return transaction('readonly',(tx,setResult,abort)=>{
      const request=tx.objectStore(META).get(TOTALS);
      request.onsuccess=()=>{try{setResult(totals(request.result));}catch(error){abort(error);}};
    });
  }
  async function open(){await connect();return stats();}
  async function get(identity){
    validKey(identity);
    return transaction('readonly',(tx,setResult,abort)=>{
      const request=tx.objectStore(ENTRIES).get(identity);
      request.onsuccess=()=>{
        try{setResult(request.result===undefined?null:validRecord(request.result).bytes);}catch(error){abort(error);}
      };
    });
  }
  async function put(identity,bytes,protectedKeys){
    check();
    validKey(identity);
    if(!(bytes instanceof ArrayBuffer)||bytes.byteLength<=0)throw storeError('invalid-audio-store-buffer');
    if(bytes.byteLength>budget)return false;
    const salva=(quotaBrowser=false)=>transaction('readwrite',(tx,setResult,abort)=>{
      const entries=tx.objectStore(ENTRIES),meta=tx.objectStore(META);
      const existing=entries.get(identity),current=meta.get(TOTALS);
      let gotEntry=false,gotTotals=false;
      const save=()=>{
        if(!gotEntry||!gotTotals)return;
        try{
          const used=totals(current.result),record=existing.result;
          if(record!==undefined){
            // Identità immutabile: un secondo prepare può solo riusarla.
            if(validRecord(record).size!==bytes.byteLength)throw storeError('audio-store-key-conflict');
            setResult(true);return;
          }
          const write=()=>{
            entries.put({key:identity,bytes,size:bytes.byteLength});
            meta.put({key:TOTALS,bytes:used.bytes+bytes.byteLength,clips:used.clips+1});
            setResult(true);
          };
          if(!quotaBrowser&&used.bytes+bytes.byteLength<=budget){write();return;}
          if(!protectedKeys){setResult(false);return;}
          const retain=protectedKeys();
          const keys=entries.getAllKeys();
          keys.onsuccess=()=>{
            const obsolete=keys.result.filter(key=>!retain.has(key));
            if(!obsolete.length){setResult(false);return;}
            // Si leggono i valori vecchi uno per volta: nessuna copia in RAM
            // dell'archivio audio. Corpi e totali cambiano nella stessa transazione.
            const reserve=Math.min(budget,Math.max(bytes.byteLength,4*1024*1024));
            let index=0,freed=0;
            function removeNext(){
              if(index>=obsolete.length || freed>=reserve){
                if(used.bytes+bytes.byteLength<=budget)write();
                else {meta.put({key:TOTALS,bytes:used.bytes,clips:used.clips});setResult(false);}
                return;
              }
              const key=obsolete[index++],read=entries.get(key);
              read.onsuccess=()=>{
                try{
                  const size=validRecord(read.result).size;
                  entries.delete(key);used.bytes-=size;used.clips--;freed+=size;
                  removeNext();
                }catch(error){abort(error);}
              };
            }
            removeNext();
          };
        }catch(error){abort(error);}
      };
      existing.onsuccess=()=>{gotEntry=true;save();};
      current.onsuccess=()=>{gotTotals=true;save();};
    });
    try{return await salva();}
    catch(error){
      if(error.name!=='QuotaExceededError'||!protectedKeys)throw error;
      // La quota reale del browser può essere inferiore al nostro limite.
      // Se possibile si sostituiscono le voci inattive nella stessa transazione.
      if(await salva(true))return true;
      throw error;
    }
  }
  function close(){
    if(closed)return;
    closed=true;
    for(const tx of transactions)try{tx.abort();}catch{ /* già conclusa */ }
    database?.close();database=null;
  }
  return {open,get,put,stats,close};
}
