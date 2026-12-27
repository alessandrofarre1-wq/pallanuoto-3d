// Registra le chiamate Web Audio di una partita CPU. Il tempo delle sorgenti e
// quello del gioco avanzano insieme. Con --mix si possono ascoltare quei minuti.
// Uso: node strumenti/sonda-suoni.mjs [--dist=dist] [--seme=31] [--minuti=3] [--porta=4571] [--mix=file.mp3]
// --finale=30 parte sul 7-7 a 30 secondi dalla fine; --impianto=bianchi --cambio=sella@10 prova il cambio al secondo 10.
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { preview } from 'vite';

const arg=(k,d)=>process.argv.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3)??d;
const minuti=Number(arg('minuti',3)),dist=arg('dist','dist');
const cambio=arg('cambio','').match(/^([\w-]+)@([\d.]+)$/);
if(!(minuti>0&&Number.isFinite(minuti))||arg('cambio')&&(!cambio||!Number.isFinite(Number(cambio[2]))))throw Error('Controlla --minuti e --cambio=impianto@secondi');
const server=await preview({logLevel:'warn',build:{outDir:dist},preview:{host:'127.0.0.1',port:Number(arg('porta',4571))}});
let browser,risultato;
try{
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  const page=await browser.newPage({viewport:{width:844,height:390}}),errori=[];
  page.on('pageerror',e=>errori.push(e.message));
  page.on('console',m=>{if(/Effetto sonoro non caricato/.test(m.text()))errori.push(m.text());});
  await page.addInitScript(s=>{
    window.__rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
    const log=[],richiesti=new Set(),pronti=new Set(),falliti=[],attivi=new Map();
    const nomi=new WeakMap(),vicino=new WeakMap(),salite=new WeakMap(),sfumature=new WeakMap();
    let ora=0;
    performance.now=()=>ora*1000;
    window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__sonda={log,richiesti,pronti,falliti,passo(){
      ora+=1/60;
      for(const [nodo,fine] of attivi)if(ora>=fine){attivi.delete(nodo);nodo.dispatchEvent(new Event('ended'));}
      window.__raf(ora*1000);
    }};
    // L'orologio reale del dispositivo non può tenere il passo della partita
    // accelerata. Conserviamo il decode nativo e misuriamo start/stop sul clock simulato.
    Object.defineProperty(AudioContext.prototype,'currentTime',{configurable:true,get:()=>ora});
    const vero=window.fetch.bind(window);
    window.fetch=async(u,o)=>{
      const url=new URL(u?.url||u,document.baseURI);
      const n=/\/audio\/effetti\/([^/]+)\.mp3$/i.exec(url.pathname)?.[1];
      if(!n)return vero(u,o);
      richiesti.add(n);
      try{
        const r=await vero(u,o);
        if(!r.ok)falliti.push(n+' '+r.status);
        const leggi=r.arrayBuffer.bind(r);
        r.arrayBuffer=async()=>{
          try{const b=await leggi();nomi.set(b,n);return b;}
          catch(e){falliti.push(n+' '+e.message);throw e;}
        };
        return r;
      }catch(e){falliti.push(n+' '+e.message);throw e;}
    };
    const decodifica=BaseAudioContext.prototype.decodeAudioData;
    BaseAudioContext.prototype.decodeAudioData=async function(b,...a){
      const n=nomi.get(b);
      try{const r=await decodifica.call(this,b,...a);if(n){nomi.set(r,n);pronti.add(n);}return r;}
      catch(e){if(n)falliti.push(n+' '+e.message);throw e;}
    };
    const collega=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(d,...a){vicino.set(this,d);return collega.call(this,d,...a);};
    const sale=AudioParam.prototype.linearRampToValueAtTime;
    AudioParam.prototype.linearRampToValueAtTime=function(v,t){salite.set(this,{volume:v,fine:t});return sale.call(this,v,t);};
    const sfuma=AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime=function(v,t,tau){if(v===0)sfumature.set(this,{t,tau});return sfuma.call(this,v,t,tau);};
    const parti=AudioBufferSourceNode.prototype.start,registrazioni=new WeakMap();
    AudioBufferSourceNode.prototype.start=function(quando=0,da=0,durata){
      const n=nomi.get(this.buffer);
      if(!n)return parti.apply(this,arguments);
      const livello=vicino.get(this),gain=livello?.gain,salita=salite.get(gain),pan=vicino.get(livello)?.pan?.value??0;
      const t=Math.max(quando,ora),tono=this.playbackRate.value;
      const naturale=t+(durata??(this.loop?Infinity:this.buffer.duration-da))/tono;
      const voce={n,t,da,volume:salita?.volume??gain?.value??1,salita:Math.max(0,(salita?.fine??t)-t),pan,tono,
        canali:this.buffer.numberOfChannels,loop:this.loop,durata:this.buffer.duration,fine:naturale};
      log.push(voce);registrazioni.set(this,voce);attivi.set(this,naturale);
    };
    const ferma=AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.stop=function(quando=0){
      const voce=registrazioni.get(this);
      if(!voce)return ferma.call(this,quando);
      if(!attivi.has(this))return;
      voce.fine=Math.min(voce.fine,Math.max(ora,quando));
      voce.sfumatura=sfumature.get(vicino.get(this)?.gain);
      attivi.set(this,voce.fine);
    };
    const oscilla=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...a){falliti.push('oscillatore senza campione');return oscilla.apply(this,a);};
  },+arg('seme',31));
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:120000,polling:100});
  await page.evaluate(impianto=>{
    const H=window.__pallanuoto;
    // Gli ingressi delle mani sono eventi delle pose reali.
    H.senzaDisegno=false;H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();
    if(impianto)H.impianti.imposta(impianto);
    H.game.autoplay=true;for(const t of H.teams)t.human=false;
  },arg('impianto',''));
  await page.waitForFunction(()=>{
    const {pronti,richiesti,falliti}=window.__sonda;
    return falliti.length||richiesti.size>0&&pronti.size===richiesti.size;
  },null,{timeout:60000,polling:100});
  risultato=await page.evaluate(({minuti,finale,cambio})=>{
    const H=window.__pallanuoto,G=H.game,S=window.__sonda;
    if(S.falliti.length)throw Error(S.falliti.join(', '));
    if(finale){for(let i=0;i<900;i++)S.passo();G.period=4;G.clock=finale;for(const t of H.teams)t.score=7;}
    const da=performance.now()/1000;
    for(let i=0;i<3600*minuti&&G.state!=='over';i++){
      if(cambio&&i===Math.round(cambio.secondo*60))H.impianti.imposta(cambio.id);
      S.passo();
      if(G.state==='paused')G.state=G.prevState;
      G.menuTempi=null;
    }
    if(finale)for(let i=0;i<300;i++)S.passo();
    const fine=performance.now()/1000;
    const suoni=S.log.filter(v=>v.t<fine&&v.fine>Math.max(da,v.t)).map(v=>({...v,t:v.t-da,
      fine:Math.min(fine,v.fine)-da,sfumatura:v.sfumatura?{...v.sfumatura,t:v.sfumatura.t-da}:null}));
    if(S.falliti.length)throw Error(S.falliti.join(', '));
    return {suoni,secondi:fine-da,file:S.pronti.size};
  },{minuti,finale:Number(arg('finale',0)),cambio:cambio?{id:cambio[1],secondo:Number(cambio[2])}:null});
  if(errori.length)throw Error(errori.join('\n'));
}finally{
  await browser?.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
}
const {suoni,secondi,file}=risultato,conta=new Map();
console.log(`${file} registrazioni pronte, ${suoni.length} sorgenti in ${secondi.toFixed(1)} secondi di partita`);
for(const s of suoni){
  if(!conta.has(s.n))conta.set(s.n,[]);
  conta.get(s.n).push(s);
  if(s.loop)console.log(`  fondo ${s.n}: ${Math.max(0,s.t).toFixed(1)}–${s.fine.toFixed(1)} s`);
  if(arg('finale')&&/gol|esultanza|applauso/.test(s.n))console.log(`  ${s.t.toFixed(1)} s  ${s.n} ${s.volume.toFixed(2)}`);
}
for(const [n,v] of [...conta].sort((a,b)=>b[1].length-a[1].length)){
  const livelli=v.map(s=>s.volume);
  console.log(`  ${n.padEnd(14)} ${(v.length*60/secondi).toFixed(1).padStart(5)} al minuto, volume ${Math.min(...livelli).toFixed(2)}–${Math.max(...livelli).toFixed(2)}`);
}

if(arg('mix')&&suoni.length){
  // Decodifica ogni MP3 una volta. Si mixa a blocchi: anche centinaia di
  // bracciate non richiedono centinaia di tracce di silenzio in memoria.
  const rate=44100,campioni=new Map(),quanti=Math.ceil(secondi*rate);
  for(const [n,v] of conta){
    const dati=execFileSync('ffmpeg',['-v','error','-i',`${dist}/audio/effetti/${n}.mp3`,'-ac',String(v[0].canali),
      '-ar',String(rate),'-f','f32le','pipe:1'],{maxBuffer:64*1024*1024});
    campioni.set(n,new Float32Array(dati.buffer,dati.byteOffset,dati.length/4));
  }
  const encoder=spawn('ffmpeg',['-v','error','-y','-f','f32le','-ar',String(rate),'-ac','2','-i','pipe:0',
    '-c:a','libmp3lame','-b:a','96k',arg('mix')],{stdio:['pipe','ignore','inherit']});
  const chiuso=once(encoder,'close');
  for(let base=0;base<quanti;base+=8192){
    const fine=Math.min(quanti,base+8192),out=new Float32Array((fine-base)*2);
    for(const s of suoni){
      const da=Math.max(base,Math.ceil(s.t*rate),0),a=Math.min(fine,Math.ceil(s.fine*rate));
      if(a<=da)continue;
      const pcm=campioni.get(s.n),canali=s.canali,num=pcm.length/canali;
      // Senza panner il downmix Web Audio ripete un mono sui due canali.
      const sinistra=s.pan?Math.cos((s.pan+1)*Math.PI/4):1,destra=s.pan?Math.sin((s.pan+1)*Math.PI/4):1;
      for(let i=da;i<a;i++){
        const t=i/rate,passati=t-s.t;
        let pos=(s.da+passati*s.tono)*rate;
        if(s.loop)pos%=num;
        if(pos>=num)break;
        const primo=Math.floor(pos),d=pos-primo,prossimo=primo+1<num?primo+1:s.loop?0:primo;
        let gain=s.volume;
        if(s.salita)gain*=Math.min(1,passati/s.salita);
        if(s.sfumatura&&t>s.sfumatura.t)gain*=Math.exp(-(t-s.sfumatura.t)/s.sfumatura.tau);
        const l=pcm[primo*canali]*(1-d)+pcm[prossimo*canali]*d;
        const r=canali===1?l:pcm[primo*canali+1]*(1-d)+pcm[prossimo*canali+1]*d;
        out[2*(i-base)]+=gain*l*sinistra;
        out[2*(i-base)+1]+=gain*r*destra;
      }
    }
    if(!encoder.stdin.write(Buffer.from(out.buffer)))await once(encoder.stdin,'drain');
  }
  encoder.stdin.end();
  const [code]=await chiuso;if(code!==0)throw Error('ffmpeg non ha completato il mix');
  console.log('Colonna sonora:',arg('mix'));
}
