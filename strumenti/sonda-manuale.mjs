// Sonda (v1.73): il gioco confrontato con «Dentro la pallanuoto» (FIN, manuale mandato da Ale), capitolo per capitolo. Partite computer
// contro computer; ogni 10 fotogrammi, in parità ad attacco schierato, dove stanno attaccanti, centroboa e marcatore e da che parte guardano;
// a ogni passaggio e a ogni tiro del perimetro, com'è girato il corpo; in ripartenza, chi c'è sulle due linee, quanto sono larghi e chi copre.
// Uso: node strumenti/sonda-manuale.mjs [--partite=3] [--tempo=240] [--difesa=1|2|3] [--seme=51] [--salva=file.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=(k,d)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const partite=+arg('partite',3), tempo=arg('tempo','240'), difesa=+arg('difesa',0), seme=+arg('seme',51), salva=arg('salva','');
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
  const r=await pg.evaluate(async([tempo,difesa])=>{
    const H=window.__pallanuoto,B=H.ball,G=H.game,uomoDi=H.v046.uomoDi,{centroAttacco:centro,postoAttacco:posto,numeroPosizione:numero}=H.prova;
    const {leggiCentro}=await import('/src/centroboa.js');
    H.scegliSquadre('ITA','HUN'); H.imposta('len',tempo); document.getElementById('goBtn').click();
    G.autoplay=true; for(const t of H.teams) t.human=false; H.renderer.render=()=>{}; H.senzaCorpi=H.senzaDisegno=true;
    const posti=[], boa=[], passaggi=[], fughe=[], tiri=[]; let volo=null, fuga=null, frame=0;
    const ang=(ax,az,bx,bz)=>Math.acos(Math.max(-1,Math.min(1,(ax*bx+az*bz)/((Math.hypot(ax,az)||1)*(Math.hypot(bx,bz)||1)))))*180/Math.PI;
    const vivi=t=>t.players.filter(p=>!p.isGK&&!p.excluded&&!p.uscendo);
    while(G.state!=='over'&&frame<60*60*60){
      if(difesa)for(const t of H.teams)if(G.possTeam&&G.possTeam!==t&&t.defPlay!==difesa)t.defPlay=difesa;
      window.__passo(); frame++;
      const A=G.possTeam; if(!A||G.state!=='play'||G.penalty){ volo=null; if(G.state!=='play')fuga=null; continue; }
      const D=H.teams.find(o=>o!==A), gx=12.5*A.dir, prof=p=>(gx-p.x)*A.dir, porta=p=>[gx-p.x,-p.z], h=B.holder, att=vivi(A), dif=vivi(D), pari=att.length===6&&dif.length===6;
      const schierato=pari&&!A.contro&&G.time-G.possT>6&&prof(B)<9.5&&prof(B)>0;
      // passaggi e tiri del perimetro
      if(B.state==='flight'&&B.shooter?.team===A&&(B.kind==='pass'||B.kind==='shot')){
        if(volo?.da!==B.shooter||volo.tipo!==B.kind){ const p=B.shooter,q=B.target; volo={da:p,tipo:B.kind,a:q,schierato};
          if(B.kind==='pass'&&schierato&&!p.isGK&&q&&p!==centro(A)) passaggi.push(volo.r={porta:ang(p.fx,p.fz,...porta(p)),compagno:ang(p.fx,p.fz,q.x-p.x,q.z-p.z),apertura:ang(...porta(p),q.x-p.x,q.z-p.z),boa:q===centro(A),ric:null});
          if(B.kind==='shot'){ const c=!!A.contro||fuga&&G.time-fuga.fine<2.5, m=att.filter(x=>x!==p); tiri.push({contro:!!c,prof:prof(p),z:Math.abs(p.z),coperti:m.filter(x=>prof(x)>5).length,tornano:m.filter(x=>x.vx*A.dir<-.3).length,schierato}); } } }
      else if(B.state==='held'&&volo){ if(volo.r&&h===volo.a) volo.r.ric=ang(h.fx,h.fz,...porta(h)); volo=null; }
      // ripartenza: dal cambio di possesso a quando la palla è a 7 m
      if(A.contro&&(!fuga||fuga.t!==A||fuga.possT!==G.possT)&&prof(B)>13) fuga={t:A,possT:G.possT,inizio:G.time,primo:null,fine:-9};
      if(fuga&&fuga.t===A&&fuga.fine<0){
        if(h&&!h.isGK&&fuga.primo===null) fuga.primo={z:Math.abs(h.z),dopo:G.time-fuga.inizio,prof:prof(h)};
        if(G.time-fuga.inizio>14) fuga=null;
        else if(prof(B)<7&&h&&!h.isGK){ fuga.fine=G.time; const pp=att.map(p=>({m:prof(p),z:p.z*A.dir,palla:p===h})).sort((a,b)=>a.m-b.m); let vicini=9;
          for(let i=0;i<pp.length;i++)for(let j=i+1;j<pp.length;j++)if(pp[i].m<9&&pp[j].m<9)vicini=Math.min(vicini,Math.hypot(pp[i].m-pp[j].m,pp[i].z-pp[j].z));
          fughe.push({t:G.time-fuga.inizio,primo:fuga.primo,prima:pp.filter(p=>p.m<3.2).length,seconda:pp.filter(p=>p.m>=3.2&&p.m<6.5).length,dietro:pp.filter(p=>p.m>=9).length,difDietro:dif.filter(d=>prof(d)>prof(B)).length,palla:Math.abs(B.z),larga:Math.max(...pp.filter(p=>p.m<9).map(p=>p.z))-Math.min(...pp.filter(p=>p.m<9).map(p=>p.z)),vicini,n:att.length,d:dif.length}); } }
      if(frame%10||!schierato||!h||h.team!==A||h.isGK||B.state!=='held')continue;
      const b=centro(A);
      for(const p of att){ const n=p===b?6:numero(posto(p)), d=dif.find(x=>uomoDi(x)===p); posti.push({n,m:prof(p),z:p.z*A.dir,taglia:!!p.cut,palla:p===h,vel:Math.hypot(p.vx,p.vz),fronte:ang(p.fx,p.fz,...porta(p)),
        d:d&&{l:Math.hypot(d.x-p.x,d.z-p.z),palla:ang(d.fx,d.fz,B.x-d.x,B.z-d.z),oriz:d.oriz||0},dif:D.defPlay}); }
      const d=dif.find(x=>uomoDi(x)===b);
      if(b&&d&&!b.cut&&prof(b)<5.5&&Math.abs(b.z)<3.5&&h!==b){ const L=leggiCentro(b,d,B),l=Math.hypot(d.x-b.x,d.z-b.z), lato=Math.sign((d.z-b.z)*A.dir);
        boa.push({dif:D.defPlay,tipo:L.tipo,ric:L.ricevibile,m:prof(b),z:b.z*A.dir,l,porta:ang(d.x-b.x,d.z-b.z,...porta(b)),palla:ang(d.x-b.x,d.z-b.z,B.x-b.x,B.z-b.z),spalle:ang(b.fx,b.fz,...porta(b)),opposta:lato&&b.z*A.dir*lato<0,oriz:d.oriz||0,guarda:ang(d.fx,d.fz,B.x-d.x,B.z-d.z),
          fresca:G.time-(b.__inBoa||(b.__inBoa=G.time)),chi:numero(posto(h)),v:L.vantaggio}); }
    }
    return {posti,boa,passaggi,fughe,tiri,gol:H.teams.map(t=>t.score)};
  },[tempo,difesa]);
  await pg.close(); return r;
}
const R=await Promise.all(Array.from({length:partite},(_,k)=>partita(k))); await browser.close(); await server.close();
if(salva)fs.writeFileSync(salva,JSON.stringify(R));
const tutti=k=>R.flatMap(r=>r[k]), med=a=>a.length?a.slice().sort((x,y)=>x-y)[a.length>>1]:NaN, q=(a,f)=>a.length?a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*f)]:NaN;
const pc=(a,f)=>a.length?(100*a.filter(f).length/a.length).toFixed(0)+'%':'—', n1=x=>x.toFixed(1), nomi={1:'zona',2:'pressing',3:'M'};
const P=tutti('posti'),O=tutti('boa'),X=tutti('passaggi'),F=tutti('fughe'),T=tutti('tiri');
console.log(`${partite} partite da ${4*tempo/60} minuti, gol ${R.map(r=>r.gol.join('-')).join(' ')}`);
console.log('1. ATTACCO SCHIERATO (metri dalla porta e dal centro: mediana, 10°-90°; senza chi sta entrando)');
for(const n of [1,2,3,4,5,6]){ const a=P.filter(p=>p.n===n&&!p.taglia); console.log(`  ${n}: ${n1(med(a.map(p=>p.m)))} (${n1(q(a.map(p=>p.m),.1))}-${n1(q(a.map(p=>p.m),.9))}), di lato ${n1(med(a.map(p=>p.z)))} (${n1(q(a.map(p=>p.z),.1))} ${n1(q(a.map(p=>p.z),.9))}); sta entrando ${pc(P.filter(p=>p.n===n),p=>p.taglia)}; fronte alla porta (45°) ${pc(a,p=>p.fronte<45)}, con la palla ${pc(a.filter(p=>p.palla),p=>p.fronte<45)}; il suo difensore guarda la palla (45°) ${pc(a.filter(p=>p.d),p=>p.d.palla<45)}`); }
console.log('2. CENTROBOA senza palla, secondo dov’è il marcatore');
for(const t of ['dietro','lato','anticipo','libero']){ const a=O.filter(o=>o.tipo===t); console.log(`  marcatore ${t}: ${pc(O,o=>o.tipo===t)} del tempo; a ${n1(med(a.map(o=>o.m)))} m (${n1(q(a.map(o=>o.m),.1))}-${n1(q(a.map(o=>o.m),.9))}), a ${n1(med(a.map(o=>Math.abs(o.z))))} m dal centro, dal lato opposto al marcatore ${pc(a,o=>o.opposta)}; servibile ${pc(a,o=>o.ric)}; spalle alla porta (oltre 120°) ${pc(a,o=>o.spalle>120)}`); }
console.log('3. MARCATORE DEL CENTROBOA');
for(const k of [2,1,3]){ const a=O.filter(o=>o.dif===k); if(!a.length)continue; console.log(`  ${nomi[k]} (${a.length}): dalla parte della palla (60°) ${pc(a,o=>o.palla<60)}, dalla parte della porta (60°) ${pc(a,o=>o.porta<60)}, né l’una né l’altra ${pc(a,o=>o.palla>=60&&o.porta>=60)}; distanza ${n1(med(a.map(o=>o.l)))}; il centroboa è servibile ${pc(a,o=>o.ric)}; guarda la palla (45°) ${pc(a,o=>o.guarda<45)}; disteso od obliquo (oltre 0,3) ${pc(a,o=>o.oriz>.3)}, mediana ${med(a.map(o=>o.oriz)).toFixed(2)}`);
  console.log('    con la palla a: '+[1,2,3,4,5].map(c=>{ const s=a.filter(o=>o.chi===c); return `${c} ${pc(s,o=>o.palla<60)} davanti, servibile ${pc(s,o=>o.ric)} (${s.length})`; }).join('; ')); }
console.log(`4. PASSAGGI DEL PERIMETRO (${X.length}): chi passa è fronte porta (45°) ${pc(X,x=>x.porta<45)}, (60°) ${pc(X,x=>x.porta<60)}, girato sul compagno (25°) ${pc(X,x=>x.compagno<25)}; quando il compagno è di lato (oltre 60° dalla porta) fronte porta ${pc(X.filter(x=>x.apertura>60),x=>x.porta<45)}; chi riceve è fronte porta (45°) ${pc(X.filter(x=>x.ric!==null&&!x.boa),x=>x.ric<45)}, (60°) ${pc(X.filter(x=>x.ric!==null&&!x.boa),x=>x.ric<60)}`);
console.log(`5. RIPARTENZE arrivate ai 7 m (${F.length}), in ${n1(med(F.map(f=>f.t)))} s: prima apertura a ${n1(med(F.filter(f=>f.primo).map(f=>f.primo.z)))} m dal centro dopo ${n1(med(F.filter(f=>f.primo).map(f=>f.primo.dopo)))} s`);
{ const v=F.filter(f=>f.difDietro>=1); for(const [n,a] of [['tutte',F],['con almeno un difensore saltato',v]]) console.log(`  ${n} (${a.length}): in prima linea (sotto 3,2 m) ${n1(a.reduce((s,f)=>s+f.prima,0)/a.length)}, in seconda (3,2-6,5 m) ${n1(a.reduce((s,f)=>s+f.seconda,0)/a.length)}, ancora oltre i 9 m ${n1(a.reduce((s,f)=>s+f.dietro,0)/a.length)}; larghezza ${n1(med(a.map(f=>f.larga)))} m; due compagni a meno di 2 m ${pc(a,f=>f.vicini<2)}; palla a ${n1(med(a.map(f=>f.palla)))} m dal centro`); }
{ const c=T.filter(t=>t.contro), s=T.filter(t=>t.schierato); for(const [n,a] of [['in ripartenza',c],['ad attacco schierato',s]]) console.log(`  tiri ${n} (${a.length}): da ${n1(med(a.map(t=>t.prof)))} m; compagni oltre i 5 m pronti a coprire ${n1(a.reduce((x,t)=>x+t.coperti,0)/a.length)}, che già tornano ${n1(a.reduce((x,t)=>x+t.tornano,0)/a.length)}`); }
