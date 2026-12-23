// Sonda (v1.60): le posizioni in acqua, misurate come nei fotogrammi di Serbia–Italia, Europei 2026 (docs/riferimenti/fotogrammi-serbia-italia-2026.md).
// Ogni mezzo secondo ad attacco schierato: quanto è fuori il portiere secondo dov'è la palla, a che distanza e da che parte sta il
// difensore di ogni attaccante (0° = esattamente fra lui e la porta), da che parte sta chi marca il centroboa, quanto è raccolta la
// difesa con l'uomo in meno; per ogni tiro distanza e lato.
// Uso: node strumenti/sonda-posizioni.mjs [--dist=dist] [--porta=4561] [--partite=3] [--tempo=300]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const dist=arg('dist')||'dist', porta=+(arg('porta')||4561), partite=+(arg('partite')||3), tempo=arg('tempo')||'300';
const server=await preview({root,logLevel:'warn',build:{outDir:dist},preview:{port:porta,host:'127.0.0.1',strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function partita(k){
  const pg=await browser.newPage({viewport:{width:844,height:390}});pg.setDefaultTimeout(600000);
  await pg.addInitScript(seme=>{
    let s=seme; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; };
    window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },33+k*7);
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(tempo=>{
    const H=window.__pallanuoto,B=H.ball,G=H.game;
    H.scegliSquadre('ITA','HUN'); H.imposta('len',tempo); document.getElementById('goBtn').click();
    G.autoplay=true; for(const t of H.teams) t.human=false; H.renderer.render=()=>{}; H.senzaCorpi=true; H.senzaDisegno=true;
    const portiere=[], coppie=[], boa=[], meno=[], tiri=[]; let frame=0, vola=false;
    const permuta=(A,D)=>{ let best=[1e9]; const usati=new Set(), f=(i,c,l)=>{ if(c>=best[0])return; if(i===A.length){best=[c,l.slice()];return;}
      for(let d=0;d<D.length;d++){ if(usati.has(d))continue; usati.add(d);l.push(d);f(i+1,c+Math.hypot(A[i].x-D[d].x,A[i].z-D[d].z),l);l.pop();usati.delete(d);} }; f(0,0,[]); return best[1]; };
    while(G.state!=='over'&&frame<60*60*60){
      window.__passo(); frame++;
      const ora=B.state==='flight'&&B.kind==='shot'&&B.daTiro&&B.shooter;
      if(ora&&!vola&&!B.rigore){ const gx=12.5*B.shooter.team.dir; tiri.push([Math.abs(gx-B.x),B.z*B.shooter.team.dir]); }
      vola=!!ora;
      const h=B.holder; if(frame%30||G.state!=='play'||G.penalty||!h||h.isGK||B.state!=='held')continue;
      const A=h.team, D=H.teams.find(o=>o!==A), gx=12.5*A.dir, m=p=>({x:Math.abs(gx-p.x),z:p.z*A.dir}), hh=m(h);
      if(hh.x>9.5||G.time-G.possT<6)continue;
      const att=A.players.filter(p=>!p.isGK&&!p.excluded&&!p.uscendo), dif=D.players.filter(p=>!p.isGK&&!p.excluded&&!p.uscendo), gk=D.players[0], fuori=Math.abs(gx-gk.x);
      if(att.length===6&&dif.length===6&&att.every(p=>m(p).x<11)){
        portiere.push([hh.x<3.2&&Math.abs(hh.z)>3?'ala':Math.abs(hh.z)<3.5?'centro':'lato',fuori]);
        const a=att.map(m), d=dif.map(m), pd=permuta(a,d);
        a.forEach((p,i)=>{ const q=d[pd[i]], vx=q.x-p.x, vz=q.z-p.z, l=Math.hypot(vx,vz)||.01, g=Math.hypot(p.x,p.z)||.01, ang=Math.acos(Math.max(-1,Math.min(1,(-vx*p.x-vz*p.z)/(l*g))))*180/Math.PI;
          const centro=att[i].i===6||p.x<4.6&&Math.abs(p.z)<1.7;
          if(centro){ const bx=hh.x-p.x,bz=hh.z-p.z,bl=Math.hypot(bx,bz)||.01; boa.push([l,ang,Math.acos((vx*bx+vz*bz)/(l*bl))*180/Math.PI]); }
          else coppie.push([l,ang,att[i]===h?1:0,dif[pd[i]].stamina]); });
      }
      if(att.length===6&&dif.length===5){ const d=dif.map(m); meno.push([Math.max(...d.map(p=>p.x)),Math.max(...d.map(p=>p.z))-Math.min(...d.map(p=>p.z)),fuori]); }
    }
    return { portiere, coppie, boa, meno, tiri };
  },tempo);
  await pg.close(); return r;
}
const R=await Promise.all(Array.from({length:partite},(_,k)=>partita(k)));
await browser.close(); await server.httpServer.close();
const tutti=k=>R.flatMap(x=>x[k]), med=a=>a.length?a.slice().sort((x,y)=>x-y)[a.length>>1]:NaN, q9=a=>a.length?a.slice().sort((x,y)=>x-y)[Math.floor(a.length*.9)]:NaN, pc=(a,b)=>b?(100*a/b).toFixed(0)+'%':'—';
const P=tutti('portiere'), C=tutti('coppie'), O=tutti('boa'), M=tutti('meno'), T=tutti('tiri');
for(const z of ['ala','lato','centro']){ const a=P.filter(p=>p[0]===z).map(p=>p[1]); console.log(`portiere con palla ${z}: ${med(a).toFixed(2)} m fuori (mediana, ${a.length} istanti)`); }
console.log(`difensori sul perimetro: distanza mediana ${med(C.map(c=>c[0])).toFixed(1)} m, 90° ${q9(C.map(c=>c[0])).toFixed(1)}; fra l'uomo e la porta (entro 45°) ${pc(C.filter(c=>c[1]<45).length,C.length)}, di fianco 45-90° ${pc(C.filter(c=>c[1]>=45&&c[1]<90).length,C.length)}, superati ${pc(C.filter(c=>c[1]>=90).length,C.length)}`);
for(const [n,f] of [['freschi (energia oltre 60%)',c=>c[3]>.6],['stanchi (sotto 40%)',c=>c[3]<.4]]){ const a=C.filter(f); console.log(`  ${n}: ${a.length}, entro 45° ${pc(a.filter(c=>c[1]<45).length,a.length)}, superati ${pc(a.filter(c=>c[1]>=90).length,a.length)}, distanza ${med(a.map(c=>c[0])).toFixed(1)} m`); }
console.log(`chi marca il centroboa: distanza ${med(O.map(o=>o[0])).toFixed(1)} m; dalla parte della porta (entro 60°) ${pc(O.filter(o=>o[1]<60).length,O.length)}, dalla parte della palla (entro 60°) ${pc(O.filter(o=>o[2]<60).length,O.length)}`);
console.log(`uomo in meno: il difensore più avanti a ${med(M.map(m=>m[0])).toFixed(1)} m dalla porta, larghezza ${med(M.map(m=>m[1])).toFixed(1)} m, portiere ${med(M.map(m=>m[2])).toFixed(2)} m fuori (${M.length} istanti)`);
console.log(`tiri ${T.length}: distanza dalla linea mediana ${med(T.map(t=>t[0])).toFixed(1)} m, entro 2,5 m dal centro ${pc(T.filter(t=>Math.abs(t[1])<2.5).length,T.length)}; oltre 5 m ${T.filter(t=>t[0]>5).length}, di questi entro 2,5 m dal centro ${pc(T.filter(t=>t[0]>5&&Math.abs(t[1])<2.5).length,T.filter(t=>t[0]>5).length)}`);
