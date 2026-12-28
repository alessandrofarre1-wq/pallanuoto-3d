// Audio senza browser: rete solo nel pre-caricamento, clip intere e ciclo WebAudio.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import { createCommentaryAudio } from '../src/telecronaca/audio.js';

const BASE='https://waterpolo.test/game/';
const frase={text:'Di Fulvio serve Cannella.',speaker:'play_by_play'};
const seconda={text:'Serve muovere la difesa.',speaker:'analyst'};
const clip=(id='a',u=frase,url=`./audio/${id}.mp3`)=>({id,phraseId:`phrase_${id}`,...u,url,duration:4});
const manifest=(...clips)=>({version:1,clips});
let casi=0;
async function prova(nome,fn){
  try{await fn();casi++;}
  catch(e){e.message=`${nome}: ${e.message}`;throw e;}
}
const nonPronta=(audio,u=frase)=>assert.equal(typeof audio.canPlay(u),'string','il rifiuto espone una motivazione');
const buffer=(length=100,channels=1)=>({length,numberOfChannels:channels,sampleRate:25,duration:length/25});
function ambiente(options={}){
  const log={contextCalls:0,fetches:[],decodes:0,gains:[],sources:[],active:0,peak:0,duck:[],debug:[]};
  const context={state:'running',currentTime:3,destination:{kind:'destination'},
    createGain(){
      const gain={value:1,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;},cancelScheduledValues(){}};
      const g={gain,connections:[],connect(n){this.connections.push(n);},disconnect(){this.connections=[];}};
      log.gains.push(g);return g;
    },
    createBufferSource(){
      const s={buffer:null,onended:null,started:false,stopped:0,connections:[],
        connect(n){this.connections.push(n);},disconnect(){this.connections=[];},
        start(){
          if(options.startError)throw new Error('device start failed');
          this.started=true;log.active++;log.peak=Math.max(log.peak,log.active);
        },
        stop(){this.stopped++;if(this.started){this.started=false;log.active--;}this.onended?.();},
        finish(){if(this.started){this.started=false;log.active--;}this.onended?.();}
      };
      log.sources.push(s);return s;
    },
    async decodeAudioData(data){
      log.decodes++;
      if(options.decodeError)throw new Error('invalid audio');
      return options.decode?options.decode(data):buffer();
    }
  };
  const fetcher=async(url,settings={})=>{
    log.fetches.push({url,settings});
    if(options.fetchError)throw new Error('offline');
    return {ok:options.httpOk!==false,status:options.httpOk===false?404:200,url:options.responseURL||url,
      headers:{get:()=>null},arrayBuffer:async()=>new ArrayBuffer(4)};
  };
  const audio=createCommentaryAudio({
    getContext:()=>{log.contextCalls++;return options.noContext?null:context;},
    manifest:options.manifest||manifest(clip()),fetcher:options.fetcher||fetcher,
    duck:v=>log.duck.push(v),onDebug:v=>log.debug.push(v),baseURL:BASE,
    ...options.engine
  });
  return {audio,context,log};
}

await prova('feature spenta: costruzione priva di contesto, fetch e timer',()=>{
  const original=globalThis.setTimeout;let timers=0;
  globalThis.setTimeout=(...args)=>{timers++;return original(...args);};
  let a;
  try{a=ambiente();assert.equal(a.log.contextCalls,0);assert.equal(a.log.fetches.length,0);assert.equal(a.log.gains.length,0);assert.equal(timers,0);}
  finally{globalThis.setTimeout=original;a?.audio.dispose();}
});

await prova('prepare una volta; testo intero e speaker devono coincidere esattamente',async()=>{
  const {audio,log}=ambiente();
  nonPronta(audio);
  await audio.prepare();
  assert.equal(audio.canPlay(frase),true);
  for(const u of [{...frase,text:'Di Fulvio'}, {...frase,text:'Di Fulvio serve Cannella. '}, {...frase,speaker:'analyst'}, {...frase,text:'{player} serve Cannella.'}])nonPronta(audio,u);
  assert.equal(log.fetches.length,1);assert.equal(log.decodes,1);
  await audio.prepare();assert.equal(log.fetches.length,1,'non riscarica un pacchetto già pronto');
  const n=log.fetches.length;audio.play(frase).stop();
  assert.equal(log.fetches.length,n,'play non scarica o genera audio');
  assert.equal(audio.getMetrics().decodedBytes,400);
  assert.equal(audio.getMetrics().cachedClips,1);
  audio.dispose();
});

await prova('sospensione AudioContext e mute impediscono il playback',async()=>{
  const {audio,context,log}=ambiente();await audio.prepare();
  context.state='suspended';nonPronta(audio);let error;
  audio.play(frase,{onError:e=>{error=e;}});assert.ok(error);assert.equal(log.sources.length,0);
  context.state='running';assert.equal(audio.canPlay(frase),true);
  audio.setVolume(0);nonPronta(audio);assert.equal(audio.getMetrics().volume,0);
  audio.setVolume(0.35);assert.equal(audio.canPlay(frase),true);audio.dispose();
});

await prova('natural end: callback unica e ducking ripristinato',async()=>{
  const {audio,log}=ambiente();await audio.prepare();let ends=0;
  audio.play(frase,{onEnd:()=>ends++});
  assert.equal(log.active,1);assert.equal(audio.getMetrics().activeSources,1);
  assert.equal(log.duck.at(-1),true);
  const s=log.sources.at(-1),ended=s.onended;s.finish();ended?.();
  assert.equal(ends,1);assert.equal(log.active,0);assert.equal(audio.getMetrics().activeSources,0);
  assert.equal(log.duck.at(-1),false);audio.dispose();
});

await prova('stop/onended sincroni e handle vecchio non terminano la nuova clip',async()=>{
  const {audio,log}=ambiente({manifest:manifest(clip(),clip('b',seconda))});await audio.prepare();
  let a=0,b=0;const first=audio.play(frase,{onEnd:()=>a++});
  const oldEnded=log.sources[0].onended;
  const next=audio.play(seconda,{onEnd:()=>b++});
  assert.equal(a,1);assert.equal(b,0);assert.equal(log.peak,1,'due voci mai sovrapposte');
  first.stop();oldEnded?.();assert.equal(b,0);assert.equal(log.active,1);
  next.stop();next.stop();assert.equal(b,1);assert.equal(log.active,0);assert.equal(log.duck.at(-1),false);
  audio.dispose();
});

await prova('mute/stop/dispose ripristinano il ducking e liberano le sorgenti',async()=>{
  for(const action of ['mute','stop','dispose']){
    const {audio,log}=ambiente();await audio.prepare();let ends=0;
    audio.play(frase,{onEnd:()=>ends++});
    if(action==='mute')audio.setVolume(0);else audio[action]();
    assert.equal(ends,1,action);assert.equal(log.active,0,action);assert.equal(log.duck.at(-1),false,action);
    assert.equal(audio.getMetrics().activeSources,0,action);
    audio.dispose();assert.equal(ends,1,'dispose ripetuto non ripete onEnd');
    nonPronta(audio);assert.equal(audio.getMetrics().decodedBytes,0);
  }
});

await prova('errore start non lascia sorgenti o ducking e chiama soltanto onError',async()=>{
  const {audio,log}=ambiente({startError:true});await audio.prepare();let ends=0,errors=0;
  const handle=audio.play(frase,{onEnd:()=>ends++,onError:()=>errors++});
  assert.equal(typeof handle.stop,'function');assert.equal(errors,1);assert.equal(ends,0);
  assert.equal(log.active,0);assert.notEqual(log.duck.at(-1),true);
  handle.stop();audio.dispose();assert.equal(errors,1);assert.equal(ends,0);
});

await prova('URL remoti, traversal e protocolli non diventano download',async()=>{
  for(const url of ['https://elsewhere.test/a.mp3','https://waterpolo.test/game/a.mp3','//elsewhere.test/a.mp3','data:audio/mp3;base64,AAAA','blob:https://waterpolo.test/id','../audio/a.mp3','./audio/../../a.mp3','./audio/%2e%2e/a.mp3']){
    const {audio,log}=ambiente({manifest:manifest(clip('a',frase,url))});
    await audio.prepare();nonPronta(audio);assert.equal(log.fetches.length,0,url);assert.equal(log.decodes,0,url);audio.dispose();
  }
});

await prova('redirect verso origine remota non entra in cache',async()=>{
  const {audio,log}=ambiente({responseURL:'https://elsewhere.test/a.mp3'});await audio.prepare();
  nonPronta(audio);assert.equal(log.decodes,0);assert.equal(audio.getMetrics().decodedBytes,0);audio.dispose();
});

await prova('budget applicato ai byte decodificati reali, non alla durata dichiarata',async()=>{
  const {audio}=ambiente({manifest:manifest(clip(),clip('b',seconda)),engine:{maxDecodedBytes:500}});
  await audio.prepare();
  assert.ok(audio.getMetrics().decodedBytes<=500);assert.ok(audio.getMetrics().cachedClips<=1);
  assert.equal([frase,seconda].filter(u=>audio.canPlay(u)===true).length,1);
  audio.dispose();
  const huge=ambiente({decode:()=>buffer(100,2),engine:{maxDecodedBytes:500}});
  await huge.audio.prepare();nonPronta(huge.audio);assert.equal(huge.audio.getMetrics().decodedBytes,0);huge.audio.dispose();
});

await prova('HTTP, rete e decodifica falliti non fanno partire audio',async()=>{
  for(const options of [{httpOk:false},{fetchError:true},{decodeError:true}]){
    const {audio,log}=ambiente(options);await audio.prepare();nonPronta(audio);
    assert.equal(audio.getMetrics().cachedClips,0);assert.equal(log.sources.length,0);audio.dispose();
  }
});

await prova('una clip HTTP mancante non impedisce di preparare la successiva',async()=>{
  let requests=0;
  const {audio}=ambiente({manifest:manifest(clip(),clip('b',seconda)),fetcher:async url=>({
    ok:++requests>1,status:requests===1?404:200,url,arrayBuffer:async()=>new ArrayBuffer(4)
  })});
  await audio.prepare();nonPronta(audio);assert.equal(audio.canPlay(seconda),true);
  assert.equal(audio.getMetrics().cachedClips,1);audio.dispose();
});

await prova('prepare concorrenti condividono il pre-caricamento',async()=>{
  const {audio,log}=ambiente();await Promise.all([audio.prepare(),audio.prepare(),audio.prepare()]);
  assert.equal(log.fetches.length,1);assert.equal(log.decodes,1);audio.dispose();
});

async function entro(promise,ms=500){
  let timer;
  try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('prepare non termina')),ms);})]);}
  finally{clearTimeout(timer);}
}
await prova('abort esterno termina anche con fetcher che ignora il segnale',async()=>{
  const control=new AbortController();let sawSignal,started;
  const fetching=new Promise(resolve=>{started=resolve;});
  const {audio}=ambiente({fetcher:(_url,{signal}={})=>{sawSignal=signal;started();return new Promise(()=>{});}});
  const preparing=audio.prepare({signal:control.signal});await fetching;control.abort();
  await assert.rejects(entro(preparing),e=>e.name==='AbortError');assert.ok(sawSignal?.aborted);
  assert.equal(audio.getMetrics().preparing,false);assert.equal(audio.getMetrics().decodedBytes,0);audio.dispose();
});
await prova('timeout termina anche con fetcher che ignora AbortSignal',async()=>{
  const {audio}=ambiente({fetcher:()=>new Promise(()=>{}),engine:{prepareTimeoutMs:12}});
  await assert.rejects(entro(audio.prepare()),e=>e.name==='TimeoutError');
  assert.equal(audio.getMetrics().preparing,false);nonPronta(audio);audio.dispose();
});
await prova('dispose annulla un pre-caricamento e impedisce risurrezioni tardive',async()=>{
  let resolveFetch,started;
  const fetching=new Promise(resolve=>{started=resolve;});
  const {audio}=ambiente({fetcher:()=>new Promise(resolve=>{resolveFetch=resolve;started();})});
  const preparing=audio.prepare();await fetching;audio.dispose();
  await assert.rejects(entro(preparing),e=>e.name==='AbortError');
  resolveFetch?.({ok:true,url:new URL('./audio/a.mp3',BASE).href,arrayBuffer:async()=>new ArrayBuffer(4)});
  await Promise.resolve();await Promise.resolve();
  assert.equal(audio.getMetrics().decodedBytes,0);assert.equal(audio.getMetrics().activeSources,0);nonPronta(audio);
});

const campioniEffetti=['fischio-corto','fischio','fischio-lungo','tabellone','acqua','rimbalzo','tuffo','montante','parata','presa','presa-2','bracciata-1','bracciata-2','bracciata-3','bracciata-4','bracciata-5','pubblico-fondo','gol','esultanza','applauso','tensione','incitamento'];
await prova('mixer reale: campioni locali, segnali ufficiali diretti, effetti decorativi attenuabili',async()=>{
  const precedente=globalThis.window, fetchVero=globalThis.fetch, gains=[], suoni=[], richieste=[], destination={kind:'destination'};
  let contexts=0;
  class AudioContext{
    constructor(){contexts++;this.currentTime=0;this.destination=destination;this.state='running';}
    resume(){}
    createMediaStreamDestination(){
      const traccia={pronta:true,stop(){this.pronta=false;}};
      return {stream:{getAudioTracks:()=>[traccia]}};
    }
    createStereoPanner(){
      return {pan:{value:0},connect(node){this.output=node;},disconnect(){this.output=null;}};
    }
    createGain(){
      const rampe=[],gain={value:1,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v,t){this.value=v;rampe.push({valore:v,quando:t});},
        exponentialRampToValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;},cancelScheduledValues(){}};
      const node={gain,rampe,connections:[],connect(n){this.connections.push(n);},disconnect(n){this.connections=n?this.connections.filter(node=>node!==n):[];}};
      gains.push(node);return node;
    }
    // niente createOscillator né createBuffer: un suono costruito dal programma qui farebbe fallire la prova
    async decodeAudioData(bytes){
      const data=new Float32Array(4410).fill(.5,882);      // 20 ms di silenzio in testa, come un MP3
      return {nome:new TextDecoder().decode(bytes),duration:.1,sampleRate:44100,getChannelData:()=>data};
    }
    createBufferSource(){
      const source={playbackRate:{value:1},connect(g){this.gainNode=g;},disconnect(){this.gainNode=null;},
        start(quando,da){this.quando=quando;this.da=da;suoni.push(this);},stop(t){this.stopTime=t;}};
      return source;
    }
  }
  globalThis.fetch=async url=>{
    richieste.push(url);const nome=url.split('/').at(-1).replace('.mp3','');
    return {ok:true,arrayBuffer:async()=>new TextEncoder().encode(nome).buffer};
  };
  globalThis.window={AudioContext};
  try{
    const mixer=await import('../src/audio.js');
    assert.equal(mixer.getAudioContext(),null);mixer.duckDecorative(false);
    assert.equal(contexts,0,'telecronaca disattivata non apre un contesto');
    mixer.initAudio();assert.equal(contexts,1);assert.equal(gains.length,0);
    // v1.66: gli effetti sono registrazioni; prima che arrivino c'è silenzio, mai un suono costruito
    mixer.whistle();mixer.urtoAcqua(15,false);assert.equal(suoni.length,0,'file non ancora caricati: silenzio');
    await mixer.caricaEffetti();
    assert.equal(richieste.length,campioniEffetti.length);assert.equal(new Set(richieste).size,campioniEffetti.length,'ogni file si scarica una volta');
    assert.ok(richieste.every(u=>/^\.\/audio\/effetti\/[a-z0-9-]+\.mp3$/.test(u)));
    const suono=f=>{const n=suoni.length;f();return suoni.slice(n);},file=s=>s.buffer.nome;
    const [prima]=suono(()=>mixer.urtoLegno()),bus=prima.gainNode.connections[0];
    assert.notEqual(bus,destination,'anche un effetto già in corso segue la voce');
    mixer.duckDecorative(true);
    const master=mixer.uscitaAudio();
    assert.deepEqual(master.connections,[destination]);assert.deepEqual(bus.connections,[master]);assert.equal(bus.gain.value,.48);
    const tvA=mixer.apriAudioTV(),tvB=mixer.apriAudioTV();
    assert.equal(contexts,1);assert.equal(master.connections.length,2);
    assert.ok(!master.connections.includes(destination),'con la TV il telefono resta silenzioso');
    tvA.chiudi();tvA.chiudi();
    assert.ok(!tvA.traccia.pronta&&tvB.traccia.pronta);assert.equal(master.connections.length,1);
    tvB.chiudi();assert.ok(!tvB.traccia.pronta);
    assert.deepEqual(master.connections,[destination],'dopo l’ultima TV si torna agli altoparlanti del gioco');
    assert.deepEqual([.18,.35,.6].map(l=>file(suono(()=>mixer.whistle(l))[0])),['fischio-corto','fischio','fischio-lungo']);
    const contro=suono(()=>mixer.fischioControfallo());
    assert.deepEqual(contro.map(file),['fischio-corto','fischio'],'controfallo: due fischi');
    assert.ok(contro[1].quando-contro[0].quando>=.3,'il secondo fischio parte dopo il primo');
    for(const s of [...contro,...suono(()=>mixer.sirena())])
      assert.equal(s.gainNode.connections[0],master,'fischi e sirena non passano dal ducking');
    assert.equal(suono(()=>mixer.urtoAcqua(1,false)).length,0,'la palla lenta non genera un colpo');
    const urti=suono(()=>{mixer.urtoAcqua(7,false);mixer.urtoAcqua(16,true);mixer.urtoPortiere(12,'mano');mixer.urtoPortiere(12,'torace');mixer.presaPalla(12);mixer.urtoLegno(20,'traversa');});
    const [acqua,rimbalzo,mano,corpo,presa,legno]=urti;
    assert.deepEqual(urti.map(file),['acqua','rimbalzo','parata','parata','presa','montante']);
    assert.ok(acqua.gainNode.gain.value<rimbalzo.gainNode.gain.value,'intensità dall’urto reale');
    assert.ok(corpo.playbackRate.value<mano.playbackRate.value);
    assert.ok(presa.gainNode.gain.value<mano.gainNode.gain.value,'la presa è più piano della parata');
    assert.ok(legno.gainNode.gain.value>.4);
    for(const s of urti){
      assert.ok(Math.abs(s.da-.018)<.001,'si salta il silenzio in testa all’MP3');
      const g=s.gainNode;assert.equal(g.connections[0],bus);
      s.onended();assert.equal(s.gainNode,null);assert.equal(g.connections.length,0);
    }
    assert.equal(file(suono(()=>mixer.presaPalla(13))[0]),'presa-2','seconda presa distinta');
    const [attesa]=suono(()=>{mixer.apriAttesaTribuna();mixer.apriAttesaTribuna();});
    assert.equal(file(attesa),'tensione');const ambiente=attesa.gainNode.connections[0];assert.notEqual(ambiente,bus);
    assert.equal(ambiente.gain.value,.15,'anche il pubblico avviato a frase in corso arretra di oltre 16 dB');
    assert.equal(suono(()=>mixer.apriAttesaTribuna()).length,0,'un solo battimani alla volta');
    mixer.chiudiAttesaTribuna();assert.equal(attesa.gainNode.gain.value,0);assert.ok(attesa.stopTime<=.3);
    attesa.onended();assert.equal(attesa.gainNode,null);
    const [boato]=suono(()=>mixer.boatoGol()),boatoNormale=boato.gainNode.gain.value;assert.equal(file(boato),'gol');
    assert.equal(suono(()=>{mixer.applauso();mixer.apriAttesaTribuna();}).length,0,'le reazioni non si sommano al boato');
    boato.onended();const [bravo]=suono(()=>mixer.applauso(.75));assert.equal(file(bravo),'applauso');
    assert.equal(suono(()=>mixer.ondataTribuna(.7)).length,0,'la pressione del finale non si somma alla parata');
    bravo.onended();
    const [onda]=suono(()=>mixer.ondataTribuna(.75));assert.equal(file(onda),'incitamento');
    assert.ok(onda.gainNode.rampe[0].quando>=.6,'cresce, non parte di colpo');
    assert.equal(suono(()=>{mixer.ondataTribuna(.5);mixer.apriAttesaTribuna();}).length,0,'un solo crescendo');
    const [gol]=suono(()=>mixer.boatoGol(1.3));assert.ok(gol.gainNode.gain.value>boatoNormale);
    assert.equal(onda.gainNode.gain.value,0,'al gol il crescendo si spegne');
    for(const s of [onda,gol])s.onended();

    const camera=[1,0,0,0,0,1,0,0,0], palla={x:1,z:0};
    const scena=(stato,id='bianchi')=>mixer.aggiornaScenaSonora(stato,id,palla,camera);
    const [fondo]=suono(()=>{scena('play');scena('play');});assert.equal(file(fondo),'pubblico-fondo');
    assert.equal(fondo.loop,true);assert.equal(fondo.da,0);assert.equal(fondo.gainNode.connections[0],ambiente);
    const colpi=suono(()=>{
      mixer.bracciataInAcqua(8,0,1);mixer.bracciataInAcqua(1,0,.7);mixer.bracciataInAcqua(1,0,.8);
      scena('play');
    });
    assert.deepEqual(colpi.map(file),['bracciata-1'],'un solo contatto vicino per fotogramma');
    mixer.getAudioContext().currentTime=.4;
    const [laterale]=suono(()=>{
      mixer.bracciataInAcqua(-1,0,.5);mixer.bracciataInAcqua(2,0,1);
      scena('play');
    });
    assert.equal(file(laterale),'bracciata-4','la mano più vicina e forte arriva al microfono');
    const pan=laterale.gainNode.connections[0];assert.ok(pan.pan.value>0);assert.equal(pan.output,ambiente);
    laterale.onended();assert.equal(pan.output,null);
    mixer.getAudioContext().currentTime=.75;
    mixer.bracciataInAcqua(1,0,1);
    assert.equal(suono(()=>scena('stop')).length,0);
    mixer.getAudioContext().currentTime=1;
    assert.equal(suono(()=>mixer.bracciataInAcqua(1,0,1)).length,0,'il nuoto tace durante le interruzioni');
    assert.equal(suono(()=>scena('play','sella')).length,0,'in mare resta il brusio di tribuna');
    scena(false);assert.ok(fondo.stopTime<=1.1);assert.equal(suono(()=>mixer.bracciataInAcqua(1,0,1)).length,0);
    scena('pregara');
    const [tuffo]=suono(()=>mixer.acquaInquadrata('tuffo',.74,0));
    assert.equal(file(tuffo),'tuffo');assert.equal(tuffo.gainNode.connections[0],ambiente);
    mixer.acquaInquadrata('nuoto',.22,.15);
    assert.deepEqual(suono(()=>scena('play')).map(file),[],'la prima bracciata del gioco non eredita contatti del prepartita');
    const [bis]=suono(()=>mixer.applauso(.75));
    const [finale]=suono(()=>mixer.ondataTribuna(1,true));
    assert.equal(file(finale),'incitamento');assert.ok(finale.quando>mixer.getAudioContext().currentTime+.5);
    scena('over');assert.equal(finale.stopTime,undefined,'le gradinate finiscono di reagire al fischio finale');
    const primaMuto=gains.length;
    mixer.abilitaEffetti(false);assert.equal(bis.gainNode.gain.value,0,'spegnendo gli effetti la tribuna tace');bis.onended();
    mixer.whistle();mixer.sirena();mixer.boatoGol();mixer.applauso();mixer.urtoLegno();mixer.apriAttesaTribuna();mixer.urtoAcqua(15,false);mixer.urtoPortiere(15,'mano');mixer.presaPalla(15);
    assert.equal(gains.length,primaMuto,'effetti spenti senza disattivare il contesto delle voci');
    mixer.abilitaEffetti(true);mixer.getAudioContext().state='suspended';
    assert.equal(suono(()=>mixer.urtoAcqua(15,true)).length,0,'un contatto in sospensione non rimane in coda');
    mixer.getAudioContext().state='running';
    await mixer.caricaEffetti();assert.equal(richieste.length,campioniEffetti.length,'nessun nuovo scaricamento');
    mixer.duckDecorative(false);assert.equal(bus.gain.value,1,'guadagno originale ripristinato');assert.equal(ambiente.gain.value,1);
    assert.equal(contexts,1,'condivide il contesto sbloccato dal gioco');
  }finally{globalThis.fetch=fetchVero;if(precedente===undefined)delete globalThis.window;else globalThis.window=precedente;}
});

await prova('effetti: tutti i campioni nel gioco, con provenienza e peso',async()=>{
  const sorgente=await readFile(new URL('../src/audio.js',import.meta.url),'utf8');
  assert.ok(!/createOscillator|createBuffer\(/.test(sorgente),'nessun suono costruito dal programma');
  const licenza=await readFile(new URL('../public/audio/effetti/LICENZA.txt',import.meta.url),'utf8');
  let totale=0;
  for(const nome of campioniEffetti){
    const bytes=await readFile(new URL(`../public/audio/effetti/${nome}.mp3`,import.meta.url));
    assert.ok(bytes[0]===0xff&&(bytes[1]&0xe0)===0xe0||bytes.toString('latin1',0,3)==='ID3',`${nome}: MP3, che iPhone sa leggere`);
    assert.ok(licenza.includes(`${nome}.mp3`),`${nome}: fonte dichiarata`);totale+=bytes.length;
  }
  assert.ok(totale<600000,`effetti leggeri: ${totale} byte`);
});

await prova('pacchetto reale: quattro enunciati interi corrispondono al catalogo e ai byte originali',async()=>{
  const pack=JSON.parse(await readFile(new URL('../src/telecronaca/dati/audio-v101.json',import.meta.url),'utf8'));
  const catalog=JSON.parse(await readFile(new URL('../src/telecronaca/dati/catalogo-v101.json',import.meta.url),'utf8'));
  assert.equal(pack.clips.length,4,'copertura sperimentale dichiarata e finita');
  assert.deepEqual(new Set(pack.clips.map(c=>c.speaker)),new Set(['play_by_play','analyst']));
  for(const entry of pack.clips){
    const phrase=catalog.phrases.find(p=>p.id===entry.phraseId);
    assert.ok(phrase,entry.id);assert.equal(entry.text,phrase.text);assert.equal(entry.speaker,phrase.speaker);
    assert.ok(!/[{}]/.test(entry.text),'nessun placeholder in audio');
    assert.match(entry.url,/^\.\/audio\/telecronaca\/v101\/clips\/[a-z0-9_]+\.mp3$/);
    const bytes=await readFile(new URL('../public/'+entry.url.slice(2),import.meta.url));
    assert.equal(bytes.length,entry.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
    assert.ok(entry.duration>0&&entry.duration<15,'durata del piccolo pacchetto misurata');
  }
});

await prova('sul clock del device un gol sfuma per 35 ms sul parlato oppure per 8 ms nella pausa', async () => {
  for (const [mode, amplitude, fadeMs] of [['sfumata', .2, 35], ['pausa', 0, 8]]) {
    const samples = new Float32Array(2000).fill(amplitude);
    const decoded = { duration: 2, sampleRate: 1000, length: 2000, numberOfChannels: 1, getChannelData: () => samples };
    const { audio, context, log } = ambiente({ decode: () => decoded });
    await audio.prepare();
    const handle = audio.play(frase), source = log.sources.at(-1);
    const envelope = source.connections[0].gain, ramps = [];
    envelope.setValueAtTime = (value, time) => ramps.push({ value, time });
    envelope.linearRampToValueAtTime = (value, time) => ramps.push({ value, time });
    let deviceStop;
    source.stop = at => { deviceStop = at; };
    context.currentTime += .11;
    handle.finishAtBoundary('gol');
    const plan = log.debug.findLast(entry => entry.type === 'finish-planned');
    assert.equal(plan.mode, mode);
    assert.ok(deviceStop > context.currentTime);
    assert.ok(deviceStop - context.currentTime <= (mode === 'sfumata' ? .39 : .48));
    assert.deepEqual(ramps.map(r => r.value), [1, 0]);
    assert.equal(Math.round((ramps[1].time - ramps[0].time) * 1000), fadeMs);
    assert.equal(ramps[1].time, deviceStop, 'lo zero e lo stop avvengono sullo stesso campione');
    source.finish(); audio.dispose();
  }
});

await prova('stessa grafia, quattro registrazioni effettive e quattro buffer distinti', async () => {
  const tones = ['ricezione', 'pericolo', 'tiro', 'gol'].map((delivery, i) =>
    clip(delivery, { text: 'Bruni.', speaker: 'play_by_play', audioId: delivery }, `./audio/nome-${i}.mp3`));
  let i = 0;
  const { audio, log } = ambiente({ manifest: manifest(...tones), decode: () => buffer(25 * ++i) });
  await audio.prepare();
  assert.equal(log.fetches.length, 4);
  for (const [index, take] of tones.entries()) {
    assert.equal(audio.durationMs(take), (index + 1) * 1000);
    audio.play(take);
    assert.equal(log.sources.at(-1).buffer.duration, index + 1);
    log.sources.at(-1).finish();
  }
  nonPronta(audio, { ...tones[0], audioId: 'altra-voce' });
  assert.equal(log.peak, 1); audio.dispose();
});

console.log(`PASS telecronaca audio v1.01: ${casi} casi mock, clip intere/offline, mixer, race, budget e abort; nessun browser`);
