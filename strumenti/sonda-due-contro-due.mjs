// Sonda (v1.82): il 2 contro 2 in ripartenza. Situazioni preparate uguali: due che attaccano, ognuno con il suo difensore fra lui e la porta, palla
// ai 9-11 m, tutti gli altri almeno 3 m più indietro (il terzo attaccante e il terzo difensore alla pari). Computer contro computer.
// Dice come finisce ognuna (gol, tiro, espulsione, palla persa, niente entro 9 s), da dove si tira e dopo quanto.
// Uso: node strumenti/sonda-due-contro-due.mjs [--scene=90] [--paralleli=3] [--seme=31] [--radice=<copia del progetto>] [--traccia=N]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const arg=(k,d)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const root=path.resolve(arg('radice',path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')));
const scene=+arg('scene',90), paralleli=+arg('paralleli',3), seme=+arg('seme',31), traccia=+arg('traccia',-1);
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}}); await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function gruppo(k){
  const pg=await browser.newPage({viewport:{width:300,height:200}}); pg.setDefaultTimeout(300000); pg.on('pageerror',e=>console.log('ERRORE',e.message));
  await pg.addInitScript(s0=>{
    window.__ritmo=1; let s=s0; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; }; window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },seme+k*7);
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(async([n,traccia])=>{
    const H=window.__pallanuoto,B=H.ball,G=H.game,{setCtrl}=await import('/src/stato.js'), righe=[], esiti=[];
    H.scegliSquadre('ITA','HUN'); H.imposta('len','480'); document.getElementById('goBtn').click();
    G.autoplay=true; setCtrl(null); for(const t of H.teams) t.human=false; H.renderer.render=()=>{}; H.senzaCorpi=H.senzaDisegno=true;
    for(let i=0;i<120;i++) window.__passo();
    const caso=()=>window.__rnd()-.5;
    for(let k=0;k<n;k++){
      const A=H.teams[k%2], D=H.teams[1-k%2], g=12.5*A.dir;
      H.replay?.interrompiReplay?.(); G.state='play'; G.after=null; G.penalty=null; H.fight.active=false; H.fight.boa=H.fight.def=null; G.period=2; G.clock=400; G.time+=10;
      for(const t of H.teams){ Object.assign(t,{cambio:null,coda:[],prossimoControllo:G.time+60,contro:null,occupantiAttacco:null,defPlay:2,blocco:null,copertura:null,schemaStato:null,apre:null,dueDue:null}); }
      for(const q of H.allPlayers) Object.assign(q,{act:null,charging:false,tackleCD:.5,colpi:[],excluded:false,uscendo:false,cut:null,fintaPronto:0,fakeUsed:false,fakeCount:0,shootNext:false,stunUntil:0,vx:0,vz:0,freeThrow:false,pressatoUntil:0,stamina:.85,decideT:.2,ricevutoT:-9,ricevutoPassaggio:false,alVolo:false,noCatch:0});
      const metti=(q,d,z,nuota=1)=>{ q.x=g-A.dir*d; q.z=z*A.dir; q.lagX=q.x; q.lagZ=q.z; q.vx=A.dir*1.6*nuota; };
      const marca=[0,6,3,2,5,4,1], giro=[4,5,2,3,6,1], h=giro[k%6], m=giro[(k%6+1+Math.floor(k/6)%4)%6], altri=[1,2,3,4,5,6].filter(i=>i!==h&&i!==m);
      const dh=10+caso()*2, lato=k%4<2?1:-1, zh=lato*(.8+3*window.__rnd()), dm=dh-1.5+caso()*3, zm=Math.abs(caso())<.35?-lato*(1+3*window.__rnd()):zh-lato*3;
      const difende=(i,d,z,s)=>metti(D.players[marca[i]],d-s,z*.88);
      metti(A.players[h],dh,zh); difende(h,dh,zh,1.5+caso()*.6); metti(A.players[m],dm,zm); difende(m,dm,zm,1.3+caso()*.6);
      altri.forEach((i,j)=>{ const d=Math.min(24,Math.max(dh,dm)+3.4+j*1.7+caso()), z=[-4,3.5,0,5][j]+caso(); metti(A.players[i],d,z); metti(D.players[marca[i]],d-.3,z*.8); });
      metti(A.players[0],24.3,0,0); metti(D.players[0],.7,0,0);
      const p=A.players[h]; Object.assign(B,{x:p.x,y:.15,z:p.z,vx:0,vz:0}); G.possTeam=D; H.regole.giveBall(p); G.possT=G.time-3;
      A.contro={t0:G.time,fino:G.time+9,schema:'base'};
      const e={esito:'niente',due:false}, s0=A.score, esp0=D.players.filter(q=>q.excluded).length, t0=G.time; let tiro=0, motivo='';
      for(let f=0;f<60*11;f++){ window.__passo(); if(A.dueDue) e.due=true; if(B.holder?.motivoTiro) motivo=B.holder.motivoTiro;
        if(k===traccia&&f%20===0){ const s=q=>`${((g-q.x)*A.dir).toFixed(1)}/${(q.z*A.dir).toFixed(1)}`; righe.push(`${(G.time-t0).toFixed(1)} ${G.state} palla ${B.state} ${s(B)} di ${B.holder?.num??'-'} ${B.holder?.act?.kind||''} | att ${[h,m].map(i=>A.players[i].num+':'+s(A.players[i])).join(' ')} | dif ${[h,m].map(i=>s(D.players[marca[i]])).join(' ')} | por ${s(D.players[0])}`); }
        if(A.score>s0){ e.esito='gol'; break; }
        if(B.state==='flight'&&B.kind==='shot'&&B.shooter?.team===A&&!tiro){ tiro=G.time; e.da=Math.hypot(g-B.shooter.x,B.shooter.z); e.dopo=G.time-t0; e.motivo=motivo||B.shooter.motivoTiro; e.esito='tiro'; }
        if(D.players.filter(q=>q.excluded).length>esp0){ e.esito='espulsione'; break; } if(G.penalty){ e.esito='rigore'; break; }
        if(tiro&&(G.time-tiro>2.5||G.state!=='play'&&G.state!=='goal')){ break; }
        if(!tiro&&G.possTeam===D){ e.esito='persa'; break; }
        if(!tiro&&G.time-t0>9) break; }
      esiti.push(e);
    }
    return {esiti,righe};
  },[Math.ceil(scene/paralleli),k===0?traccia:-1]);
  await pg.close(); return r;
}
const gruppi=await Promise.all(Array.from({length:paralleli},(_,k)=>gruppo(k))), tutte=gruppi.flatMap(g=>g.esiti); await browser.close(); server.httpServer.close();
for(const r of gruppi[0].righe) console.log(r);
const n=tutte.length, pc=x=>(100*x/n).toFixed(0)+'%', c=e=>tutte.filter(x=>x.esito===e).length, tiri=tutte.filter(x=>x.da), media=k=>tiri.length?(tiri.reduce((s,x)=>s+x[k],0)/tiri.length).toFixed(1):'—';
console.log(`${n} due contro due · gol ${pc(c('gol'))} · tiro senza gol ${pc(c('tiro'))} · espulsione ${pc(c('espulsione'))} · rigore ${pc(c('rigore'))} · palla persa ${pc(c('persa'))} · niente entro 9 s ${pc(c('niente'))}`);
console.log(`tiri ${tiri.length}: da ${media('da')} m, dopo ${media('dopo')} s; riconosciuto ${pc(tutte.filter(x=>x.due).length)}; motivi ${JSON.stringify(tiri.reduce((o,x)=>(o[x.motivo||'—']=(o[x.motivo||'—']||0)+1,o),{}))}`);
process.exit(0);
