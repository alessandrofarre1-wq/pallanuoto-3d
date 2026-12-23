// Sonda (v1.77, Ale: «un gol di palomba. Tiro parabilissimo e il portiere non para anche se sta sul palo corretto»). Palombelle da punti
// diversi con il portiere più o meno fuori dalla porta: quante entrano, e quante passano a portata del portiere (di lato e in alto) senza
// che la pari. Uso: node strumenti/sonda-palombella-portiere.mjs [--radice=cartella] [--volte=6] [--seme=3] [--dettagli]
import { chromium } from 'playwright';
import { createServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const arg=(k,d)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)||d;
const root=path.resolve(arg('radice',path.join(path.dirname(fileURLToPath(import.meta.url)),'..'))),volte=+arg('volte',6),seme=+arg('seme',3);
const server=await createServer({root,logLevel:'silent',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}}); await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await browser.newPage();
await pg.addInitScript(s0=>{ let a=s0; window.__rnd=()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; }; window.__ritmo=1; window.__passo=()=>{ now+=1000/60; window.__raf(now); }; },seme);
await pg.goto(`http://127.0.0.1:${server.httpServer.address().port}/?telecronaca=0`);
await pg.waitForFunction('window.__pallanuoto?.modelloPronto && window.__raf',null,{timeout:120000,polling:100});
const R=await pg.evaluate(async volte=>{
  const T=await import('/src/tiri.js'),H=window.__pallanuoto,g=H.game,b=H.ball,out=[];
  H.senzaDisegno=true; H.senzaCorpi=true; H.renderer.render=()=>{}; H.scegliSquadre('ITA','HUN'); H.imposta('len','480'); document.getElementById('goBtn').click(); for(let i=0;i<200;i++)window.__passo();
  const it=H.teams[0],hu=H.teams[1],gx=12.5*it.dir,gk=hu.players[0],p=it.players[4]; let esito=null;
  H.cronaca.ascoltatori.push((tipo,testo)=>{ if(esito)return; if(tipo==='gol')esito='gol'; else if(tipo==='parata')esito='parata'; else if(tipo==='legno')esito='legno'; else if(/fuori/i.test(testo))esito='fuori'; });
  for(let n=0;n<volte;n++)for(const d of [4.5,6.5,8.5])for(const z of [-2.5,0,2.5])for(const fuori of [1,1.6,2.2,3])for(const gz of [0,.7]){
    H.replay?.interrompiReplay?.(); for(const t of H.teams)t.human=t===it;
    Object.assign(g,{autoplay:false,state:'play',after:null,penalty:null,shot:28}); H.fight.active=false;
    for(const q of H.allPlayers)Object.assign(q,{act:null,excluded:false,charging:false,chargeT:0,pressatoUntil:0,freeThrow:false,vx:0,vz:0,fakeCount:0,fakedUntil:0,biteUntil:0,abboccaT:0,stunUntil:g.time+99,tackleCD:99,colpi:[],decideT:99,reazioneT:99,oriz:0});
    for(const q of H.allPlayers)if(!q.isGK){ q.x=-gx*.6; q.z=(q.i-3)*2; }
    // verso la palla: chi è fuori sta sulla linea fra palla e porta, più o meno spostato
    Object.assign(gk,{x:gx-it.dir*fuori,z:z*fuori/d+(z<0?-1:1)*gz*.5,stamina:1,stunUntil:0,fx:-it.dir,fz:0,tentativoPortiere:null});
    Object.assign(p,{x:gx-it.dir*Math.sqrt(d*d-z*z),z,fx:it.dir,fz:0,stamina:1,stunUntil:0,mano:'D'}); p.s={...p.s,pre:82};
    H.regole.giveBall(p); H.__setCtrl(p); g.possTeam=it; g.possT=g.time-20; window.__passo(); esito=null;
    p.act=null; T.doShoot(p,.55,true,null); let r=null,y=null,lz=null,dist=99,t0=0;
    for(let i=0;i<150&&!esito;i++){ const px=b.x,py=b.y,pz=b.z; window.__passo(); if(!t0&&b.state==='flight')t0=1;
      // quando la palla supera il portiere: di quanto passa di lato e a che altezza
      if(r===null&&b.state==='flight'&&(b.x-gk.x)*it.dir>=0){ const u=(gk.x-px)/((b.x-px)||1); y=py+(b.y-py)*u; lz=Math.abs(pz+(b.z-pz)*u-gk.z); r=i/60; }
      if(b.state==='flight')dist=Math.min(dist,Math.hypot(b.x-gk.x,b.z-gk.z)); }
    const t=gk.tentativoPortiere; out.push({d,z,fuori,gz,esito:esito||'altro',y,lz,r,prob:t?.probabilita??-1,riuscita:t?.riuscita,gesto:t?.gesto});
    for(let i=0;i<20;i++)window.__passo();
  }
  return out;
},volte);
await browser.close(); await server.close();
const pc=(a,n)=>n?(100*a/n).toFixed(0)+'%':'—',riga=(n,l)=>console.log(`${n.padEnd(26)} ${String(l.length).padStart(4)} · gol ${pc(l.filter(x=>x.esito==='gol').length,l.length)} · parate ${pc(l.filter(x=>x.esito==='parata').length,l.length)} · fuori o legno ${pc(l.filter(x=>/fuori|legno/.test(x.esito)).length,l.length)}`);
riga('tutte',R); for(const f of [1,1.6,2.2,3])riga(`portiere a ${f} m`,R.filter(x=>x.fuori===f)); for(const d of [4.5,6.5,8.5])riga(`da ${d} m`,R.filter(x=>x.d===d));
console.log('nello specchio, gol per distanza del tiro (righe) e portiere a 1, 1.6, 2.2, 3 m dalla linea (colonne):');
for(const d of [4.5,6.5,8.5])console.log(`  da ${d} m  `+[1,1.6,2.2,3].map(f=>{ const l=R.filter(x=>x.d===d&&x.fuori===f&&/gol|parata/.test(x.esito)); return `${pc(l.filter(x=>x.esito==='gol').length,l.length)} (${l.length})`.padStart(10); }).join(' '));
const porta=R.filter(x=>x.y!=null&&/gol|parata/.test(x.esito)); for(const [n,f] of [['a portata (<0,9 e <1,5)',x=>x.lz<.9&&x.y<1.5],['alta sopra di lui (>=1,5)',x=>x.lz<.9&&x.y>=1.5],['di lato (>=0,9)',x=>x.lz>=.9]])riga(n,porta.filter(f));
const facili=porta.filter(x=>x.lz<.9&&x.y<1.5&&x.esito==='gol'); console.log(`gol passati a portata del portiere: ${facili.length} su ${R.filter(x=>x.esito==='gol').length}`);
if(process.argv.includes('--dettagli'))for(const x of facili.slice(0,20))console.log(JSON.stringify(x));
