// Sonda (v2.33): che cosa succede dopo un controfallo e i passaggi indietro al portiere. Partite computer contro computer: chi batte, quanto
// dura la ripresa, di quanto si spostano intanto le due squadre verso la porta che attaccano o difendono, come finisce l'azione che nasce.
// Uso: node strumenti/sonda-controfallo.mjs [--partite=4] [--tempo=240] [--seme=71] [--radice=<copia del progetto>]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const arg=(k,d)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const root=path.resolve(arg('radice',path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'))),partite=+arg('partite',4),tempo=arg('tempo','240'),seme=+arg('seme',71);
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const falli=[],ritorni=[],errori=[],punteggi=[];let prossima=0;
async function gioca(){ while(prossima<partite){ const k=prossima++,page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(600000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(s=>{ let n=s;window.__rnd=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return(n+.5)/4294967296;};let ora=0;performance.now=()=>ora;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{ora+=1000/60;window.__raf(ora);}; },seme+k*97);
  await page.goto(server.resolvedUrls.local[0]);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(tempo=>{ const H=window.__pallanuoto,G=H.game,B=H.ball;H.senzaDisegno=true;H.senzaCorpi=true;H.renderer.render=()=>{};H.scegliSquadre('ITA','HUN');G.autoplay=true;for(const t of H.teams)t.human=false;H.imposta('len',tempo);
    document.getElementById('goBtn').click();
    const falli=[],ritorni=[];let c=null,dopo=null,passo=null,gol=H.teams.map(t=>t.score),tiro=null;const campo=t=>t.players.filter(p=>!p.isGK&&!p.excluded&&!p.uscendo),media=v=>v.reduce((a,b)=>a+b,0)/(v.length||1);
    for(let i=0;i<60*60*90&&G.state!=='over';i++){ window.__passo();
      const r=G.state==='stop'&&G.rimessaLaterale?.tipo==='controfallo'?G.rimessaLaterale:null;
      if(r&&!c)c={r,f:0,x:new Map([...campo(H.teams[0]),...campo(H.teams[1])].map(p=>[p,p.x]))};
      if(c&&r)c.f++;
      if(c&&!r){ const t=c.r.squadra,avanti=s=>media(campo(s).filter(p=>c.x.has(p)&&p!==c.r.battitore).map(p=>(p.x-c.x.get(p))*t.dir));
        dopo={secondi:+(c.f/60).toFixed(2),portiere:c.r.battitore.isGK,attacco:+avanti(t).toFixed(2),difesa:+avanti(H.teams[1-t.idx]).toFixed(2),t0:G.time,squadra:t,esito:'',meta:null};falli.push(dopo);c=null; }
      if(dopo&&!dopo.esito){ if(dopo.meta===null&&B.x*dopo.squadra.dir>0)dopo.meta=+(G.time-dopo.t0).toFixed(1);
        if(H.teams[dopo.squadra.idx].score>gol[dopo.squadra.idx])dopo.esito='gol';else if(B.kind==='shot'&&B.shooter?.team===dopo.squadra)dopo.tiro=true;
        if(!dopo.esito&&(G.possTeam&&G.possTeam!==dopo.squadra||G.time-dopo.t0>30))dopo.esito=dopo.tiro?'tiro':'persa'; }
      if(B.state==='flight'&&B.kind==='pass'&&B.target?.isGK&&B.shooter?.team===B.target.team&&!B.shooter.isGK){ if(passo?.v!==B.target||!passo)passo={v:B.target,t:G.time,da:B.shooter}; }
      else if(passo){ const k=passo.v;ritorni.push({ok:B.holder===k,d:+Math.hypot(passo.da.x-k.x,passo.da.z-k.z).toFixed(1),t:+passo.t.toFixed(1)});passo=null; }
      gol=H.teams.map(t=>t.score); }
    return {falli:falli.map(({squadra,t0,...f})=>f),ritorni,punti:gol.join('-')}; },tempo);
  falli.push(...r.falli);ritorni.push(...r.ritorni);punteggi.push(r.punti);if(process.argv.includes("--passi"))console.log(k,r.punti,r.falli.length,r.ritorni.length);await page.close(); } }
await Promise.all([0,1].map(gioca));await browser.close();await server.close();
const m=(l,f)=>l.length?(l.reduce((s,x)=>s+f(x),0)/l.length).toFixed(2):'-',quanti=f=>`${falli.filter(f).length}/${falli.length}`;
console.log(`partite ${partite}  punteggi ${punteggi.join(' ')}`);
console.log(`controfalli ${(falli.length/partite).toFixed(1)} a partita, al portiere ${quanti(x=>x.portiere)}, ripresa in ${m(falli,x=>x.secondi)} s; intanto chi attacca avanza di ${m(falli,x=>x.attacco)} m, chi difende torna di ${m(falli,x=>x.difesa)} m`);
console.log(`dopo: metà campo in ${m(falli.filter(x=>x.meta!==null),x=>x.meta)} s, gol ${quanti(x=>x.esito==='gol')}, tiro ${quanti(x=>x.esito==='tiro')}, persa ${quanti(x=>x.esito==='persa')}`);
console.log(`retropassaggi al portiere ${(ritorni.length/partite).toFixed(1)} a partita, ricevuti ${ritorni.filter(x=>x.ok).length}/${ritorni.length}, lunghi ${m(ritorni,x=>x.d)} m`);
if(errori.length){console.log('ERRORI',[...new Set(errori)].slice(0,3));process.exitCode=1;}
