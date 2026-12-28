// Contratto IndexedDB controllato: transazioni in serie e rollback, nessun browser.
import assert from 'node:assert/strict';
import { createCommentaryAudioStore, MAX_PERSISTENT_AUDIO_BYTES } from '../src/telecronaca/audio-store.js';

const tick=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve();};
let cases=0;
async function check(name,run){await run();cases++;console.log('PASS',name);}

// Riproduce soltanto la superficie IDB usata dall'archivio. I dati delle
// transazioni sono privati fino al commit e tutte le operazioni clonano i byte.
function indexedFixture(){
  const stores=new Map(),queue=[];
  let running=false,opens=0,closes=0,failWrite=false,paused=false;
  function advance(){
    if(running||!queue.length||paused)return;
    running=true;const tx=queue[0];
    const snapshot=new Map([...stores].map(([name,data])=>[name,new Map(data)]));
    function finish(aborted){
      if(tx.finished)return;
      tx.finished=true;
      if(!aborted)for(const [name,data] of snapshot)stores.set(name,data);
      queue.shift();running=false;
      queueMicrotask(()=>{if(aborted)tx.onabort?.();else tx.oncomplete?.();advance();});
    }
    tx.run=()=>{
      while(tx.operations.length&&!tx.finished){
        const {request,run}=tx.operations.shift();
        try{request.result=run(snapshot);request.onsuccess?.();}
        catch(error){tx.error=error;request.error=error;request.onerror?.();tx.onerror?.();finish(true);}
      }
      if(!tx.finished)finish(false);
    };
    tx.cancel=()=>finish(true);
    queueMicrotask(()=>{if(!paused)tx.run();});
  }
  const indexedDB={open(){
    opens++;const request={};
    queueMicrotask(()=>{
      const db={
        close(){closes++;},
        createObjectStore(name){
          stores.set(name,new Map());
          return {put:record=>stores.get(name).set(record.key,structuredClone(record))};
        },
        transaction(names,mode){
          const tx={operations:[],error:null,finished:false,
            objectStore(name){
              assert.ok(names.includes(name));
              return {
                get(key){
                  const req={};tx.operations.push({request:req,run:data=>structuredClone(data.get(name).get(key))});return req;
                },
                getAllKeys(){
                  const req={};tx.operations.push({request:req,run:data=>[...data.get(name).keys()]});return req;
                },
                delete(key){
                  assert.equal(mode,'readwrite');
                  const req={};tx.operations.push({request:req,run:data=>data.get(name).delete(key)});return req;
                },
                put(record){
                  assert.equal(mode,'readwrite');
                  const req={};tx.operations.push({request:req,run:data=>{
                    if(failWrite){failWrite=false;throw new DOMException('quota-test','QuotaExceededError');}
                    data.get(name).set(record.key,structuredClone(record));return record.key;
                  }});return req;
                },
              };
            },
            abort(){
              if(tx.finished)return;
              tx.error||=new DOMException('transaction-aborted','AbortError');
              if(tx.cancel)tx.cancel();
              else{tx.finished=true;const index=queue.indexOf(tx);if(index>=0)queue.splice(index,1);queueMicrotask(()=>tx.onabort?.());}
            },
          };
          queue.push(tx);queueMicrotask(advance);return tx;
        },
      };
      request.result=db;
      if(!stores.size)request.onupgradeneeded?.();
      request.onsuccess?.();
    });
    return request;
  }};
  return {indexedDB,stores,get opens(){return opens;},get closes(){return closes;},
    failNextWrite(){failWrite=true;},pause(){paused=true;},
    resume(){paused=false;if(running)queueMicrotask(()=>queue[0]?.run());else advance();},
  };
}

await check('factory lazy, archivio riusato e copie indipendenti',async()=>{
  const f=indexedFixture(),a=createCommentaryAudioStore({indexedDB:f.indexedDB,maxBytes:16});
  assert.equal(f.opens,0);assert.deepEqual(await a.open(),{bytes:0,clips:0,maxBytes:16});
  const original=new Uint8Array([1,2,3,4]).buffer;
  assert.equal(await a.put('immutable-a',original),true);new Uint8Array(original)[0]=9;
  const first=await a.get('immutable-a');assert.equal(new Uint8Array(first)[0],1);
  structuredClone(first,{transfer:[first]});
  assert.equal((await a.get('immutable-a')).byteLength,4);
  const b=createCommentaryAudioStore({indexedDB:f.indexedDB,maxBytes:16});
  assert.deepEqual(await b.open(),{bytes:4,clips:1,maxBytes:16});
  assert.equal(await b.put('immutable-a',new ArrayBuffer(4)),true);
  assert.deepEqual(await a.stats(),{bytes:4,clips:1,maxBytes:16});
  await assert.rejects(b.put('immutable-a',new ArrayBuffer(3)),/key-conflict/);
  assert.equal(await b.get('missing'),null);a.close();b.close();assert.equal(f.closes,2);
});

await check('put concorrenti condividono il tetto e non sovrascrivono i conteggi',async()=>{
  const f=indexedFixture(),a=createCommentaryAudioStore({indexedDB:f.indexedDB,maxBytes:10}),
    b=createCommentaryAudioStore({indexedDB:f.indexedDB,maxBytes:10});
  await Promise.all([a.open(),b.open()]);
  assert.deepEqual(await Promise.all([a.put('a',new ArrayBuffer(4)),b.put('b',new ArrayBuffer(4)),a.put('c',new ArrayBuffer(4))]),[true,true,false]);
  assert.deepEqual(await b.stats(),{bytes:8,clips:2,maxBytes:10});assert.equal(await a.get('c'),null);
  a.close();b.close();
});

await check('cambio rosa recupera spazio solo dai file precedenti e conserva i comuni',async()=>{
  const f=indexedFixture(),store=createCommentaryAudioStore({indexedDB:f.indexedDB,maxBytes:12});
  for(const key of ['comune','vecchio','storico'])assert.equal(await store.put(key,new ArrayBuffer(4)),true);
  const conserva=()=>new Set(['comune','nuovo']);
  f.failNextWrite(); // il tetto fisico interrompe il primo tentativo, il secondo è atomico.
  assert.equal(await store.put('nuovo',new ArrayBuffer(5),conserva),true);
  assert.deepEqual(await store.stats(),{bytes:9,clips:2,maxBytes:12});
  assert.equal((await store.get('comune')).byteLength,4);assert.equal((await store.get('nuovo')).byteLength,5);
  assert.equal(await store.get('vecchio'),null);assert.equal(await store.get('storico'),null);
  assert.equal(await store.put('altro',new ArrayBuffer(5),conserva),false,'la rosa attiva resta intatta');
  store.close();
});

await check('una quota browser inferiore al budget libera soltanto i file inattivi',async()=>{
  const f=indexedFixture(),store=createCommentaryAudioStore({indexedDB:f.indexedDB,maxBytes:64});
  await store.put('precedente',new ArrayBuffer(6));await store.put('in-campo',new ArrayBuffer(4));
  f.failNextWrite();
  const proteggi=()=>new Set(['in-campo','punteggio']);
  assert.equal(await store.put('punteggio',new ArrayBuffer(2),proteggi),true);
  assert.deepEqual(await store.stats(),{bytes:6,clips:2,maxBytes:64});
  assert.equal(await store.get('precedente'),null);assert.equal((await store.get('in-campo')).byteLength,4);
  f.failNextWrite();
  await assert.rejects(store.put('altro',new ArrayBuffer(8),proteggi),{name:'QuotaExceededError'});
  assert.deepEqual(await store.stats(),{bytes:6,clips:2,maxBytes:64});store.close();
});

await check('quota abortisce insieme corpo e metadati, poi si può riprovare',async()=>{
  const f=indexedFixture(),store=createCommentaryAudioStore({indexedDB:f.indexedDB,maxBytes:10});
  await store.open();f.failNextWrite();
  await assert.rejects(store.put('a',new ArrayBuffer(4)),{name:'QuotaExceededError'});
  assert.deepEqual(await store.stats(),{bytes:0,clips:0,maxBytes:10});assert.equal(await store.get('a'),null);
  assert.equal(await store.put('a',new ArrayBuffer(4)),true);store.close();
});

await check('record danneggiato escluso e close invalida le letture pendenti',async()=>{
  const f=indexedFixture(),store=createCommentaryAudioStore({indexedDB:f.indexedDB,maxBytes:10});
  await store.open();await store.put('a',new ArrayBuffer(4));
  f.stores.get('clips').set('a',{key:'a',bytes:new ArrayBuffer(4),size:5});
  await assert.rejects(store.get('a'),/audio-store-corrupt/);
  f.pause();const pending=store.get('a');await tick();store.close();
  await assert.rejects(pending,{name:'AbortError'});f.resume();
  await assert.rejects(store.open(),{name:'AbortError'});
  await assert.rejects(store.put('b',new ArrayBuffer(11)),{name:'AbortError'});
});

await check('assenza IDB, apertura tardiva chiusa e limite assoluto',async()=>{
  await assert.rejects(createCommentaryAudioStore({indexedDB:null}).open(),{name:'NotSupportedError'});
  let request,closed=0;
  const late=createCommentaryAudioStore({indexedDB:{open(){return request={};}}});
  const pending=late.open();late.close();request.result={close(){closed++;}};request.onsuccess();
  await assert.rejects(pending,{name:'AbortError'});assert.equal(closed,1);
  const f=indexedFixture(),store=createCommentaryAudioStore({indexedDB:f.indexedDB,maxBytes:256*1024*1024});
  assert.equal((await store.open()).maxBytes,MAX_PERSISTENT_AUDIO_BYTES);store.close();
});

console.log(`PASS archivio IndexedDB: ${cases} gruppi, contratto transazionale simulato`);
