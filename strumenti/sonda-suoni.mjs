// Che cosa si sente davvero in partita (v1.66): registra ogni effetto che il gioco fa partire in un browser vero, con il suo momento,
// il volume e il tono. Stampa quante volte al minuto suona ciascuno; con --mix ricostruisce la colonna sonora di quei minuti (ffmpeg),
// da ascoltare senza giocare. Uso: node strumenti/sonda-suoni.mjs [--dist=dist] [--seme=31] [--minuti=3] [--porta=4571] [--mix=file.mp3]
// v1.68: --finale=30 salta agli ultimi 30 secondi del quarto tempo sul 7-7, fino al fischio finale (il finale punto a punto)
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { preview } from 'vite';
const arg=(k,d)=>process.argv.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3)??d;
const minuti=+arg('minuti',3),dist=arg('dist','dist');
const server=await preview({logLevel:'warn',build:{outDir:dist},preview:{host:'127.0.0.1',port:+arg('porta',4571)}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const page=await browser.newPage({viewport:{width:844,height:390}});page.setDefaultTimeout(600000);
const errori=[];page.on('pageerror',e=>errori.push(e.message));page.on('console',m=>{if(/Effetto sonoro/.test(m.text()))errori.push(m.text());});
await page.addInitScript(s=>{
  window.__rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  let ora=0;performance.now=()=>ora;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{ora+=1000/60;finisci();window.__raf(ora);};
  // qui il gioco corre molto più veloce del suono: la fine di ogni registrazione segue il cronometro della prova, non quello vero
  const inCorso=[];function finisci(){for(let i=inCorso.length;i--;)if(ora>=inCorso[i].fine){const {nodo}=inCorso.splice(i,1)[0],f=nodo.onended;nodo.onended=null;f?.call(nodo);}}
  // chi è chi: il nome del file segue i byte fino al suono decodificato
  const nomi=new WeakMap(),suoni=window.__suoni=[],vero=window.fetch.bind(window);window.__pronti=0;
  window.fetch=async(u,o)=>{const r=await vero(u,o),n=/audio\/effetti\/([a-z-]+)\.mp3/.exec(String(u?.url||u))?.[1];
    if(n){const leggi=r.arrayBuffer.bind(r);r.arrayBuffer=async()=>{const b=await leggi();nomi.set(b,n);return b;};}return r;};
  const decodifica=BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData=async function(b,...a){const n=nomi.get(b),r=await decodifica.call(this,b,...a);if(n){nomi.set(r,n);window.__pronti++;}return r;};
  const collega=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...a){if(this instanceof AudioBufferSourceNode)this.__livello=d;return collega.call(this,d,...a);};
  const sale=AudioParam.prototype.linearRampToValueAtTime;AudioParam.prototype.linearRampToValueAtTime=function(v,t){this.__sale=[v,t];return sale.call(this,v,t);};
  const parti=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(quando=0,da=0,...a){const n=nomi.get(this.buffer);
    if(n)suoni.push(this.__s={n,t:ora/1000+Math.max(0,quando-this.context.currentTime),da,volume:this.__livello.gain.__sale?.[0]??this.__livello.gain.value,salita:this.__livello.gain.__sale?this.__livello.gain.__sale[1]-this.context.currentTime:0,tono:this.playbackRate.value,durata:this.buffer.duration});
    if(n)inCorso.push({nodo:this,fine:ora+(Math.max(0,quando-this.context.currentTime)+(this.buffer.duration-da)/this.playbackRate.value)*1000});
    return parti.call(this,quando,da,...a);};
  const ferma=AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.stop=function(...a){if(this.__s){this.__s.fine??=ora/1000;const v=inCorso.find(x=>x.nodo===this);if(v)v.fine=Math.min(v.fine,ora+500);}return ferma.apply(this,a);};
  const oscilla=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){suoni.push({n:'COSTRUITO',t:ora/1000});return oscilla.apply(this,a);};
},+arg('seme',31));
await page.goto(server.resolvedUrls.local[0]);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:120000,polling:100});
await page.evaluate(()=>{const H=window.__pallanuoto;H.senzaCorpi=true;H.senzaDisegno=true;H.renderer.render=()=>{};
  H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();H.game.autoplay=true;for(const t of H.teams)t.human=false;});
await page.waitForFunction(()=>window.__pronti===9,null,{timeout:60000,polling:100});
const finale=+arg('finale',0);
const suoni=await page.evaluate(([minuti,finale])=>{const H=window.__pallanuoto,G=H.game;
  if(finale){for(let i=0;i<900;i++)window.__passo();G.period=4;G.clock=finale;for(const t of H.teams)t.score=7;}
  const da=performance.now()/1000;window.__suoni.length=0;
  for(let i=0;i<60*60*minuti&&G.state!=='over';i++){window.__passo();if(G.state==='paused')G.state=G.prevState;G.menuTempi=null;}
  if(finale)for(let i=0;i<300;i++)window.__passo();
  return window.__suoni.map(s=>({...s,t:s.t-da,fine:s.fine&&s.fine-da}));},[minuti,finale]);
await browser.close();await new Promise(r=>server.httpServer.close(r));
const durata=finale&&suoni.length?Math.max(1/60,suoni.at(-1).t/60):minuti,conta={};for(const s of suoni)(conta[s.n]??=[]).push(s.volume);
if(finale)for(const s of suoni)if(/esultanza|applauso/.test(s.n))console.log(`  ${s.t.toFixed(1)} s  ${s.n} ${s.volume.toFixed(2)}${s.salita?' in crescita':''}`);
console.log(`EFFETTI in ${durata.toFixed(1)} minuti veri di partita: ${suoni.length}, ${(suoni.length/durata).toFixed(1)} al minuto`);
for(const [n,v] of Object.entries(conta).sort((a,b)=>b[1].length-a[1].length))console.log(`  ${n.padEnd(14)} ${(v.length/durata).toFixed(1).padStart(5)} al minuto, volume ${Math.min(...v)?.toFixed?.(2)}-${Math.max(...v)?.toFixed?.(2)}`);
if(errori.length)console.log('ERRORI',errori);
if(arg('mix')&&suoni.length){
  const filtri=suoni.map((s,i)=>{const lungo=(s.fine?Math.min(s.durata,(s.fine-s.t+.25)*s.tono):s.durata)-s.da;
    return `[${i}:a]atrim=start=${s.da.toFixed(3)}:duration=${Math.max(.05,lungo).toFixed(3)},asetpts=N/SR/TB,asetrate=${Math.round(44100*s.tono)},aresample=44100,volume=${s.volume.toFixed(3)}${s.salita?`,afade=t=in:d=${s.salita.toFixed(2)}`:''}${s.fine?`,afade=t=out:st=${Math.max(0,s.fine-s.t).toFixed(3)}:d=0.2`:''},adelay=${Math.round(s.t*1000)}[s${i}]`;});
  execFileSync('ffmpeg',['-v','error','-y',...suoni.flatMap(s=>['-i',`${dist}/audio/effetti/${s.n}.mp3`]),'-filter_complex',
    `${filtri.join(';')};${suoni.map((_,i)=>`[s${i}]`).join('')}amix=inputs=${suoni.length}:normalize=0:duration=longest`,'-c:a','libmp3lame','-b:a','96k',arg('mix')]);
  console.log('colonna sonora:',arg('mix'));
}
