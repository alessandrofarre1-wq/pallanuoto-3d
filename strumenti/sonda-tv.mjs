// Quanto la visuale TV segue davvero l'azione (v1.64): legge la camera disegnata, non il suo calcolo, durante partite intere sullo schermo
// di un iPhone in orizzontale. Per ogni cambio di possesso: dopo quanto si muove, dopo quanto inquadra la porta d'attacco, quanta acqua
// si vede davanti alla palla. Per tutta la partita: palla fuori dal quadro o sul bordo, velocità della camera, tempo da ferma.
// Uso: node strumenti/sonda-tv.mjs [--dist=dist] [--semi=31,32,33] [--porta=4561] [--minuti=4] [--salva=file.json]
import fs from 'node:fs';
import { chromium } from 'playwright';
import { preview } from 'vite';
const arg=(k,d)=>process.argv.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3)??d;
const semi=arg('semi','31,32,33').split(',').map(Number),minuti=+arg('minuti',4);
const server=await preview({logLevel:'warn',build:{outDir:arg('dist','dist')},preview:{host:'127.0.0.1',port:+arg('porta',4561)}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const righe=arg('leggi')?JSON.parse(fs.readFileSync(arg('leggi'),'utf8')):(await Promise.all(semi.map(async seme=>{
  const contesto=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),page=await contesto.newPage();page.setDefaultTimeout(600000);
  await page.addInitScript(s=>{window.__rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
    let ora=0;performance.now=()=>ora;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{ora+=1000/60;window.__raf(ora);};},seme);
  await page.goto(server.resolvedUrls.local[0]);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{timeout:120000,polling:100});
  const r=await page.evaluate(minuti=>{
    const H=window.__pallanuoto,G=H.game,B=H.ball,C=H.camera;H.senzaCorpi=true;H.senzaDisegno=true;H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();G.autoplay=true;for(const t of H.teams)t.human=false;
    const V=C.position.constructor,v=new V(),n=(x,y,z)=>{v.set(x,y,z).project(C);return [+v.x.toFixed(3),+v.y.toFixed(3)];},out=[];
    let chiave=null;
    for(let i=0;i<60*60*minuti&&G.state!=='over';i++){
      window.__passo();if(G.state==='paused')G.state=G.prevState;G.menuTempi=null;
      if(H.replay.attivo?.()||H.highlights.attivi?.()){chiave=null;continue;}
      const t=G.possTeam;C.getWorldDirection(v);const cx=C.position.x+v.x/-v.y*C.position.y;
      out.push([+G.time.toFixed(3),G.state,t?t.dir:0,+G.possT.toFixed(2),+B.x.toFixed(2),+B.z.toFixed(2),B.state==='held'?1:0,G.scattando?1:0,+cx.toFixed(3),...n(B.x,B.y,B.z),t?n(t.dir*12.5,.45,0)[0]*t.dir:0,G.rimessaLaterale?1:0,B.holder?.isGK?1:0,B.holder&&t&&B.holder.team===t?1:0,t?t.players.filter(p=>!p.isGK&&!p.excluded&&Math.abs(n(p.x,.4,p.z)[0])<.97).length:0]);
    }
    return out;},minuti);
  await contesto.close();return r;
}))).map(r=>r);
await browser.close();await new Promise(r=>server.httpServer.close(r));
if(arg('salva'))fs.writeFileSync(arg('salva'),JSON.stringify(righe));
const quota=(a,k)=>a.length?a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*k))]:NaN,pc=(a,b)=>(100*a/Math.max(1,b)).toFixed(1)+'%';
// posto di levetta e tasti sullo schermo di un iPhone (misurato su una foto di Ale), in coordinate da -1 a 1
const sottoComandi=(x,y)=>x<-.54&&x>-.83&&y<-.22&&y>-.83||x>.67&&x<.83&&y<-.17||x>.36&&x<.83&&y<-.5;
const R={coperta:0,sue:0,ripensa:0,n:0,fuori:0,bordo:0,avanti:[],visti:[],muove:[],porta:[],ferma:0,schierato:0,vel:[],acc:0};
for(const T of righe){
  let ex=null,poss=null,segno=0,quando=-9;
  for(let i=0;i<T.length;i++){
    const [time,stato,dir,possT,x,,,scatto,cx,nx,ny,portaX,,,sua,visti]=T[i];
    if(stato!=='play'||scatto||!dir){ex=null;poss=null;continue;}
    R.n++;if(Math.abs(nx)>1||Math.abs(ny)>1)R.fuori++;else if(Math.abs(nx)>.9)R.bordo++;
    const v=ex===null?0:(cx-ex)*60;if(ex!==null)R.vel.push(Math.abs(v));ex=cx;
    // un ripensamento: parte da una parte e meno di 1,5 s dopo torna dall'altra
    if(Math.abs(v)>1.5){const w=Math.sign(v);if(segno&&w!==segno&&time-quando<1.5)R.ripensa++;segno=w;quando=time;}
    if(sua){R.sue++;if(sottoComandi(nx,ny))R.coperta++;}
    // un cambio di possesso lontano dalla nuova porta: comincia una transizione
    if(poss?.t!==possT){poss={t:possT,da:time,x0:cx,mosso:x*dir>0,porta:x*dir>0};}
    const d=time-poss.da;
    if(!poss.mosso&&(cx-poss.x0)*dir>.5){poss.mosso=true;R.muove.push(d);}
    if(!poss.porta&&portaX<.97){poss.porta=true;R.porta.push(d);}
    if(sua&&x*dir<2&&d>.3){R.avanti.push((1-nx*dir)/2);R.visti.push(visti);}
    if(x*dir>3&&d>4){R.schierato++;if(Math.abs(v)<.15)R.ferma++;}
  }
}
const m=a=>`${quota(a,.5).toFixed(2)} (nove volte su dieci entro ${quota(a,.9).toFixed(2)})`;
console.log(`VISUALE TV, ${righe.length} partite da ${minuti} minuti, schermo 844 × 390`);
console.log(`palla fuori dal quadro ${pc(R.fuori,R.n)} del tempo, sul bordo ${pc(R.bordo,R.n)}`);
console.log(`cambio di possesso: comincia a muoversi dopo ${m(R.muove)} s; porta d'attacco nel quadro dopo ${m(R.porta)} s; ${R.porta.length} transizioni`);
console.log(`ripartenza: davanti alla palla resta ${(100*quota(R.avanti,.5)).toFixed(0)}% dello schermo, una volta su dieci meno del ${(100*quota(R.avanti,.1)).toFixed(0)}%; compagni nel quadro ${(R.visti.reduce((a,b)=>a+b,0)/R.visti.length).toFixed(1)} su 6, meno di quattro ${pc(R.visti.filter(v=>v<4).length,R.visti.length)} del tempo`);
console.log(`palla in mano sotto levetta e tasti ${pc(R.coperta,R.sue)} del tempo; camera che torna subito indietro ${R.ripensa} volte`);
console.log(`velocità della camera: massima ${quota(R.vel,1).toFixed(1)} m/s, 99° percentile ${quota(R.vel,.99).toFixed(1)}; attacco schierato ferma ${pc(R.ferma,R.schierato)} del tempo`);
