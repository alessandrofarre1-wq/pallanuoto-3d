// Sonda (v1.19, punto 09 della consegna: «il rischio del passaggio deve usare la velocità vera»): in partite vere computer contro
// computer, per ogni passaggio confronta il rischio stimato dal gioco (passLaneRisk) con quello calcolato alla velocità vera della
// palla, e con come finisce (preso, intercettato, in acqua). Dice anche quanti passaggi vanno alla boa e di che tipo.
// Uso: node strumenti/sonda-rischio-passaggi.mjs [--dist=dist] [--porta=4482] [--secondi=480] [--partite=2] [--seme=33]
import { chromium } from 'playwright';
import { preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const dist=arg('dist')||'dist', porta=+(arg('porta')||4482), secondi=+(arg('secondi')||480), partite=+(arg('partite')||2), seme=+(arg('seme')||33);
const server=await preview({root,logLevel:'warn',build:{outDir:dist},preview:{port:porta,host:'127.0.0.1',strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const tutti=[];
for(let k=0;k<partite;k++){
  const pg=await browser.newPage({viewport:{width:844,height:390}});
  await pg.addInitScript(s0=>{
    let s=s0; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; };
    window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },seme+k*101);
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(({secondi})=>{
    const H=window.__pallanuoto; H.scegliSquadre('ITA','HUN'); H.imposta('len','480'); document.getElementById('goBtn').click();
    H.game.autoplay=true; for(const t of H.teams) t.human=false;
    H.renderer.render=()=>{};
    const B=H.ball, other=t=>H.teams[0]===t?H.teams[1]:H.teams[0];
    // stessa formula di passLaneRisk con la velocità come parametro
    const rischio=(p,m,speed)=>{
      const dx=m.x-p.x,dz=m.z-p.z,L2=dx*dx+dz*dz,L=Math.sqrt(L2); if(L<0.1) return 1; let risk=0;
      for(const o of other(p.team).players){
        if(o.excluded||H.game.time<o.stunUntil) continue;
        const u=((o.x-p.x)*dx+(o.z-p.z)*dz)/L2; if(u<0.06||u>0.96) continue;
        const time=u*L/speed,anticipa=Math.min(time,0.35)*0.65;
        const ox=o.x+(o.vx||0)*anticipa,oz=o.z+(o.vz||0)*anticipa;
        const clearance=Math.hypot(ox-p.x-u*dx,oz-p.z-u*dz), reach=0.52+Math.min(0.55,time*1.4);
        risk=Math.max(risk,Math.min(1,Math.max(0,(reach-clearance)/reach)));
      }
      return risk;
    };
    let cur=null; const fine=[];
    for(let k=0;k<60*secondi;k++){
      const st0=B.state, kind0=B.kind;
      window.__passo();
      if(H.game.state!=='play'){ cur=null; continue; }
      if(B.state==='flight'&&B.kind==='pass'&&!cur&&B.flightT<0.05&&B.target&&B.shooter){
        const p=B.shooter, m=B.target, vh=Math.hypot(B.vx,B.vz), d=Math.hypot(m.x-p.x,m.z-p.z);
        const boa=H.prova.centroAttacco(p.team)===m;
        cur={ tg:m, team:p.team, tipo:B.tipoPassaggio, boa, d, vh, pas:p.st?.pas||0.7,
          vecchio:H.prova.passLaneRisk(p,m), vero:rischio(p,m,vh), dg:Math.hypot((p.team.dir>0?12.5:-12.5)-m.x,m.z), sup:p.team.players.filter(q=>!q.excluded).length>other(p.team).players.filter(q=>!q.excluded).length };
      }
      if(cur&&st0==='flight'&&kind0==='pass'&&!(B.state==='flight'&&B.kind==='pass')){
        cur.esito=B.holder===cur.tg?'preso':B.holder&&B.holder.team!==cur.team?'intercettato':B.holder?'altro':'acqua';
        delete cur.tg; delete cur.team; fine.push(cur); cur=null;
      }
    }
    return fine;
  },{secondi});
  tutti.push(...r); await pg.close();
}
await browser.close(); await server.close();
const f=(x,n=2)=>x.toFixed(n), pc=(a,b)=>b?Math.round(100*a/b)+'%':'-';
console.log(`passaggi ${tutti.length} in ${partite} partite da ${secondi} s`);
for(const tipo of ['teso','morbido']){
  const q=tutti.filter(x=>x.tipo===tipo); if(!q.length) continue;
  const v=q.map(x=>x.vh).sort((a,b)=>a-b);
  console.log(`${tipo}: ${q.length}, velocità vera ${f(v[0],1)}-${f(v[v.length-1],1)} m/s (mediana ${f(v[v.length>>1],1)}), stimata ${f(8.5+3.5*0.7,1)} con Passaggio 0,7; intercettati ${pc(q.filter(x=>x.esito==='intercettato').length,q.length)}, in acqua ${pc(q.filter(x=>x.esito==='acqua').length,q.length)}`);
}
const boa=tutti.filter(x=>x.boa); console.log(`alla boa: ${boa.length} (${pc(boa.length,tutti.length)}), intercettati ${pc(boa.filter(x=>x.esito==='intercettato').length,boa.length)}`);
// calibrazione: per fasce di rischio, quanti intercettati
const fasce=[0,0.05,0.12,0.2,0.3,0.5,1.01];
for(const chiave of ['vecchio','vero']){
  const righe=[];
  for(let i=0;i<fasce.length-1;i++){ const q=tutti.filter(x=>x[chiave]>=fasce[i]&&x[chiave]<fasce[i+1]); righe.push(`${fasce[i]}-${fasce[i+1]}: ${q.length} (${pc(q.filter(x=>x.esito==='intercettato').length,q.length)})`); }
  // AUC: probabilità che un passaggio intercettato abbia rischio più alto di uno preso
  const pos=tutti.filter(x=>x.esito==='intercettato'), neg=tutti.filter(x=>x.esito==='preso'); let auc=0;
  for(const a of pos) for(const b of neg) auc+=a[chiave]>b[chiave]?1:a[chiave]===b[chiave]?0.5:0;
  console.log(`rischio ${chiave}: ${righe.join(' | ')}; AUC ${pos.length&&neg.length?f(auc/pos.length/neg.length):'-'}`);
}
const salva=arg('salva'); if(salva){ (await import('node:fs')).writeFileSync(salva,JSON.stringify(tutti)); console.log('salvato',salva); }
