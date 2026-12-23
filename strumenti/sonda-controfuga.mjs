// Sonda (v1.74): la controfuga come la descrive il manuale FIN «Dentro la pallanuoto» (capitolo sulla controfuga), con le regole del 2026.
// Partite computer contro computer; ogni ripartenza (recupero con la palla a più di 13 m dalla porta da attaccare) si segue fino ai 7 m,
// divisa fra «superiorità» (più attaccanti che difensori fra palla e porta) e «pari»: quando arriva, chi è già sulla prima linea (2 m) e
// sulla seconda (4-6 m), quanto sono lontani fra loro, da chi nasce il vantaggio, come finisce, chi copre al tiro e che cosa succede
// dopo un tiro sbagliato (controfuga subita).
// Con --scene=N, invece delle partite, N recuperi preparati per pagina: la squadra che difende è in pressing sui suoi uomini, chi marca il
// centroboa gli sta davanti (v1.73) e la palla la riprende il portiere (parata) oppure un difensore dei mezzi (rubata), a metà e metà.
// Uso: node strumenti/sonda-controfuga.mjs [--partite=4] [--tempo=240] [--scene=0] [--seme=51] [--radice=<copia del progetto>] [--salva=file.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const arg=(k,d)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const root=path.resolve(arg('radice',path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')));
const partite=+arg('partite',4), tempo=arg('tempo','240'), seme=+arg('seme',51), salva=arg('salva',''), scene=+arg('scene',0), traccia=+arg('traccia',0);
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}}); await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function partita(k){
  const pg=await browser.newPage({viewport:{width:844,height:390}}); pg.setDefaultTimeout(600000);
  await pg.addInitScript(s0=>{
    window.__ritmo=1; let s=s0; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; }; window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },seme+k*7);
  await pg.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(async([tempo,scene,traccia])=>{
    const H=window.__pallanuoto,B=H.ball,G=H.game,uomoDi=H.v046.uomoDi,{centroAttacco:centro,postoAttacco:posto,numeroPosizione:numero}=H.prova;
    const {superioritaRipartenza}=await import('/src/ia.js'), {setCtrl}=await import('/src/stato.js');
    H.scegliSquadre('ITA','HUN'); H.imposta('len',tempo); document.getElementById('goBtn').click();
    G.autoplay=true; setCtrl(null); for(const t of H.teams) t.human=false; H.renderer.render=()=>{}; H.senzaCorpi=H.senzaDisegno=true;
    const fughe=[], tiri=[], righe=[]; let f=null, tiro=null, frame=0, marcatore={};
    const vivi=t=>t.players.filter(p=>!p.isGK&&!p.excluded&&!p.uscendo);
    let fatte=0, scena0=-99, tipo='';
    const prepara=()=>{ const {giveBall}=H.regole, A=H.teams[fatte%4<2?0:1], D=H.teams.find(t=>t!==A), g=12.5*A.dir, n=()=>(window.__rnd()-.5)*.8; tipo=fatte%2?'rubata':'parata'; fatte++;
      H.replay?.interrompiReplay?.(); G.state='play'; G.after=null; G.penalty=null; H.fight.active=false; H.fight.boa=H.fight.def=null; G.period=2; G.clock=400;
      for(const t of H.teams){ t.cambio=null; t.coda=[]; t.prossimoControllo=G.time+60; t.contro=null; t.occupantiAttacco=null; t.defPlay=2; t.blocco=null; t.copertura=null; t.schemaStato=null; }
      for(const q of H.allPlayers) Object.assign(q,{act:null,charging:false,tackleCD:.5,colpi:[],excluded:false,uscendo:false,cut:null,fintaPronto:0,fakeUsed:false,fakeCount:0,shootNext:false,stunUntil:0,vx:0,vz:0,freeThrow:false,pressatoUntil:0,stamina:.85,pf:0,alPozzetto:false,rientro:null,targetOrdine:null});
      const metti=(q,d,z)=>{ q.x=g-A.dir*d; q.z=z*A.dir; q.lagX=q.x; q.lagZ=q.z; };
      // metri dalla porta da attaccare; i numeri sono gli indici degli atleti (1 centroboa, 2 e 3 ali, 4 e 5 mezzi, 6 punto)
      const at={1:[22.4,0],2:[22.8,-6],3:[22.8,6],4:[19.5,-3.4],5:[19.5,3.4],6:[18,0]}, marca=[0,6,3,2,5,4,1];
      for(const i of [1,2,3,4,5,6]){ const [d,z]=at[i], q=D.players[i], m=A.players[marca[i]]; metti(q,d+n(),z+n());
        const dq=(g-q.x)*A.dir, zq=q.z*A.dir, dv=25-dq, l=Math.hypot(dv,zq)||1;
        if(i===1) metti(m,dq-.95,zq+n()*.5); else metti(m,dq+dv/l*1.05,zq-zq/l*1.05); }
      metti(A.players[0],24.3,0); metti(D.players[0],.7,0);
      const r=tipo==='parata'?A.players[0]:A.players[window.__rnd()<.5?4:5]; Object.assign(B,{x:r.x,y:.15,z:r.z,vx:0,vz:0}); G.possTeam=D; giveBall(r); f=null; tiro=null; scena0=G.time; };
    while(scene?fatte<=scene&&frame<60*60*30:G.state!=='over'&&frame<60*60*60){
      if(scene&&(G.time-scena0>20||f===null&&scena0>0&&G.time-scena0>1&&!tiro||!['play','stop'].includes(G.state))){ if(fatte===scene||traccia&&fatte===traccia)break; if(f&&f.v7&&!f.r.esito&&f.t.score>f.score)f.r.esito='gol'; prepara(); }
      window.__passo(); frame++;
      // --traccia=N: ogni mezzo secondo della scena N, metri dalla porta e di lato di ognuno (numeri dei posti, * = palla, «saltato» = centroboa avversario)
      if(traccia&&fatte===traccia&&frame%30===0){ const A=H.teams[(fatte-1)%4<2?0:1], D=H.teams.find(t=>t!==A), g=12.5*A.dir, m=q=>`${((g-q.x)*A.dir).toFixed(1)}/${(q.z*A.dir).toFixed(1)}`;
        const h0=p=>p?` [${p.act&&!p.act.done?p.act.kind:'-'}${p.pressatoUntil>G.time?' pressato':''}${p.freeThrow?' libero':''}${G.state!=='play'?' '+G.state:''}]`:''; righe.push(`${(G.time-scena0).toFixed(1)} ${tipo} ${A.contro?.schema||'-'} ${A===G.possTeam?'':'PERSA '}sup ${superioritaRipartenza(A)} palla ${m(B)}${B.state==='flight'?' in volo '+B.kind:''}${h0(B.holder)} | ${A.players.filter(q=>!q.isGK).map(q=>[numero(posto(q)),q]).sort((a,b)=>a[0]-b[0]).map(([n,q])=>`${n}${q===B.holder?'*':''} ${m(q)} v${Math.hypot(q.vx,q.vz).toFixed(1)}`).join('  ')} | dif ${D.players.filter(q=>!q.isGK).map(q=>(q===centro(D)?'boa ':'')+m(q)+' v'+Math.hypot(q.vx,q.vz).toFixed(1)).join('  ')}`); }
      if(f&&f.t.score>f.score){ f.r.esito='gol'; f=null; }
      const A=G.possTeam; if(!A){ continue; }
      const D=H.teams.find(o=>o!==A), gx=12.5*A.dir, prof=p=>(gx-p.x)*A.dir, h=B.holder, att=vivi(A), dif=vivi(D);
      // chi marcava il centroboa avversario prima del recupero
      for(const d of dif) if(uomoDi(d)===centro(A)) marcatore[H.teams.indexOf(D)]=d;
      if(tiro){ const T=tiro; if(G.time-T.t>T.tornaA&&T.r.dopo1===undefined&&G.state==='play'){ const g=12.5*T.A.dir; T.r.dopo1=vivi(T.A).filter(x=>(g-x.x)*T.A.dir>6&&x!==T.chi).length; }
        if(A!==T.A&&G.state==='play'){ if(A.contro&&T.r.subita===undefined){ T.r.subita=0; T.fino=G.time+7; T.r.ripresa=1; } if(T.r.subita!==undefined){ const s=superioritaRipartenza(A); if(prof(B)<12&&prof(B)>2&&s>0) T.r.subita=Math.max(T.r.subita,s); if(G.time>T.fino) tiro=null; } else tiro=G.time-T.t>4?null:T; }
        else if(G.time-T.t>6) tiro=null; }
      if(G.state!=='play'||G.penalty) continue;
      if(B.state==='flight'&&B.shooter?.team===A&&(B.kind==='shot'||B.kind==='lob')&&tiro?.rev!==B.revisioneTiro&&B.daTiro){
        const p=B.shooter, m=att.filter(x=>x!==p), fuga=f&&f.t===A&&!f.chiusa&&G.time-f.inizio<14;
        const r={fuga:!!fuga,sup:!!f?.sup7&&fuga,prof:prof(p),coperti:m.filter(x=>prof(x)>5).length,dietro:m.filter(x=>prof(x)>Math.max(6,prof(p)+1)).length,tornano:m.filter(x=>x.vx*A.dir<-.3).length};
        tiri.push(r); tiro={A,chi:p,t:G.time,rev:B.revisioneTiro,r,tornaA:1}; if(fuga&&f.v7) f.tiro=true; }
      if(A.contro&&(!scene||G.time-scena0<.2)&&(!f||f.t!==A||f.possT!==G.possT)&&prof(B)>13){ f={t:A,possT:G.possT,inizio:G.time,score:A.score,schema:A.contro.schema,gk:!!h?.isGK,supMax:-9,supT:0,n:0,marc:marcatore[H.teams.indexOf(A)],lunghi:0};
        f.r={tipo,schema:f.schema,gk:f.gk,portaRec:prof(B)}; fughe.push(f.r); }
      if(!f||f.t!==A&&!f.v7) { continue; }
      if(f.t!==A){ if(!f.r.esito) f.r.esito=f.tiro?'tiro':'persa'; f=null; continue; }
      const s=superioritaRipartenza(A);
      if(prof(B)>7&&prof(B)<20){ f.n++; if(s>0){ f.supT++; if(s>f.supMax){ f.supMax=s; } } }
      if(!f.v7&&h&&!h.isGK&&f.r.primaZ===undefined&&G.time-f.inizio>.2){ f.r.primaZ=Math.abs(h.z); f.r.primaT=G.time-f.inizio; f.r.primaProf=prof(h); f.r.primaChi=numero(posto(h)); }
      if(!f.v7&&prof(B)<7&&h&&!h.isGK){ f.v7=true; f.r.t7=G.time-f.inizio; f.sup7=s>0||f.supT>30&&A.contro===null; f.r.sup=s; f.r.supT=f.supT/60; f.r.inSup=!!A.contro?.supFissa||s>0;
        const pp=att.map(p=>({p,m:prof(p),z:p.z*A.dir,n:numero(posto(p))}));
        f.r.pos=pp.map(q=>[q.n,+q.m.toFixed(2),+q.z.toFixed(2),q.p===h?1:0,q.p===f.marc?1:0]); f.r.dif=dif.map(d=>[+prof(d).toFixed(2),+(d.z*A.dir).toFixed(2)]); f.fine=G.time; }
      if(f.v7&&!f.r.esito){ if(D.players.some(q=>q.excluded)&&!f.r.esp) f.r.esp=true;
        if(G.time-f.fine>7){ f.r.esito=f.tiro?'tiro':'schierata'; } }
      if(!f.v7&&G.time-f.inizio>15){ f.r.esito='lenta'; f=null; }
    }
    return {fughe,tiri,righe,gol:H.teams.map(t=>t.score)};
  },[scene?'480':tempo,scene,traccia]);
  await pg.close(); return r;
}
const R=await Promise.all(Array.from({length:partite},(_,k)=>partita(k))); await browser.close(); await server.close();
if(traccia){ console.log(R[0].righe.join('\n')); process.exit(0); }
if(salva)fs.writeFileSync(salva,JSON.stringify(R));
const F=R.flatMap(r=>r.fughe), T=R.flatMap(r=>r.tiri), n1=x=>Number.isFinite(x)?x.toFixed(1):'—', somma=(a,f)=>a.reduce((s,x)=>s+f(x),0), media=(a,f)=>somma(a,f)/a.length, med=a=>a.length?a.slice().sort((x,y)=>x-y)[a.length>>1]:NaN, pc=(a,f)=>a.length?(100*a.filter(f).length/a.length).toFixed(0)+'%':'—';
const minuti=scene?0:partite*4*tempo/60;
console.log(scene?`${F.length} recuperi preparati, arrivati ai 7 m ${F.filter(f=>f.pos).length}; gol ${pc(F,f=>f.esito==='gol')}, tiri senza gol ${pc(F,f=>f.esito==='tiro')}, palla persa ${pc(F,f=>f.esito==='persa')}, superiorità ${pc(F,f=>f.inSup)} (parata ${pc(F.filter(f=>f.tipo==='parata'),f=>f.inSup)}, rubata ${pc(F.filter(f=>f.tipo==='rubata'),f=>f.inSup)})`:`${partite} partite da ${4*tempo/60} minuti, gol ${R.map(r=>r.gol.join('-')).join(' ')}; ripartenze ${F.length}, arrivate ai 7 m ${F.filter(f=>f.pos).length}`);
const linea=(q,a,b)=>q.pos.filter(p=>p[1]>=a&&p[1]<b).length;
for(const [n,a] of [['superiorità',F.filter(f=>f.pos&&f.inSup)],['pari',F.filter(f=>f.pos&&!f.inSup)]]){
  console.log(`${n}: ${a.length} ${minuti?` (${n1(a.length/minuti*32/2)} a squadra in 32 minuti)`:''}; ai 7 m dopo ${n1(med(a.map(f=>f.t7)))} s, vantaggio ${n1(media(a,f=>f.sup))}`);
  if(!a.length)continue;
  console.log(`  con la palla ai 7 m: sulla prima linea (sotto 3,2 m) ${n1(media(a,f=>linea(f,-9,3.2)))}, seconda (3,2-6,5 m, senza chi ha la palla) ${n1(media(a,f=>f.pos.filter(p=>!p[3]&&p[1]>=3.2&&p[1]<6.5).length))}, dietro oltre i 9 m ${n1(media(a,f=>linea(f,9,99)))}; larghezza ${n1(med(a.map(f=>{ const v=f.pos.filter(p=>p[1]<9).map(p=>p[2]); return Math.max(...v)-Math.min(...v); })))} m`);
  console.log(`  distanza dalla porta: ${[1,6,5,2,4,3].map(k=>`${k} ${n1(med(a.flatMap(f=>f.pos.filter(p=>p[0]===k&&!p[3]).map(p=>p[1]))))}`).join(', ')}; lato: ${[1,6,5,2,4,3].map(k=>`${k} ${n1(med(a.flatMap(f=>f.pos.filter(p=>p[0]===k&&!p[3]).map(p=>p[2]))))}`).join(', ')}`);
  let coppie=0; for(const f of a){ const v=f.pos.filter(p=>p[1]<8); if(v.some((p,i)=>v.some((q,j)=>j>i&&Math.hypot(p[1]-q[1],p[2]-q[2])<2.4)))coppie++; }
  console.log(`  due compagni a meno di 2,4 m (uno li marca tutti e due) ${(100*coppie/a.length).toFixed(0)}%; chi marcava il centroboa è ${minuti?'':'(il 3) '}a ${n1(med(a.flatMap(f=>f.pos.filter(p=>p[4]).map(p=>p[1]))))} m e ha la palla ${pc(a,f=>f.pos.some(p=>p[4]&&p[3]))}; porta palla: ${[1,2,3,4,5,6].map(k=>`${k} ${pc(a,f=>f.pos.some(p=>p[0]===k&&p[3]))}`).join(' ')}`);
  console.log(`  entro 7 s: ${['gol','tiro','persa','schierata'].map(e=>`${e} ${pc(a,f=>f.esito===e)}`).join(', ')}; espulsione ${pc(a,f=>f.esp)}`);
}
{ const a=F.filter(f=>f.primaZ!==undefined); console.log(`prima palla a un giocatore di movimento: a ${n1(med(a.map(f=>f.primaZ)))} m dal centro, ${n1(med(a.map(f=>f.primaT)))} s dopo; partite dal portiere ${pc(F,f=>f.gk)}`); }
for(const [n,a] of [['in controfuga con superiorità',T.filter(t=>t.fuga&&t.sup)],['in ripartenza alla pari',T.filter(t=>t.fuga&&!t.sup)],['altri',T.filter(t=>!t.fuga)]]) if(a.length) console.log(`tiri ${n} (${a.length}): da ${n1(med(a.map(t=>t.prof)))} m; coprono (più indietro di chi tira e oltre i 6 m) ${n1(media(a,t=>t.dietro))}, già tornano ${n1(media(a,t=>t.tornano))}, un secondo dopo oltre i 6 m ${n1(media(a.filter(t=>t.dopo1!==undefined),t=>t.dopo1))}; ripresi dagli avversari ${a.filter(t=>t.ripresa).length}, con controfuga subita in superiorità ${pc(a.filter(t=>t.ripresa),t=>t.subita>0)}`);
