// Sonda (v1.61): chi difende sta fra il suo uomo e la porta? (Ale, 22/12: «alcuni giocatori in difesa, soprattutto quando sono stanchi, non
// guadagnano la posizione»; zona a M spiegata da Ale in docs/proposte/lista-completa.md). Ogni 10 fotogrammi ad attacco schierato in
// parità, per ogni difensore: angolo fra la direzione uomo-porta e la direzione uomo-difensore (0° = fra lui e la porta), distanza,
// fiato, che cosa sta facendo; quanto dura ogni volta che è fuori posto e come era cominciata. Con --difesa=3 tutte e due le squadre
// difendono a M e si misura dove sta ognuno dei cinque ruoli.
// Uso: node strumenti/sonda-marcature.mjs [--dist=dist] [--porta=4571] [--partite=3] [--tempo=300] [--difesa=2|3]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const dist=arg('dist')||'dist', porta=+(arg('porta')||4571), partite=+(arg('partite')||3), tempo=arg('tempo')||'300', difesa=+(arg('difesa')||0);
const server=await preview({root,logLevel:'warn',build:{outDir:dist},preview:{port:porta,host:'127.0.0.1',strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function partita(k){
  const pg=await browser.newPage({viewport:{width:844,height:390}});pg.setDefaultTimeout(900000);
  await pg.addInitScript(seme=>{
    window.__ritmo=1; let s=seme; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; };
    window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },51+k*7);
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(([tempo,difesa])=>{
    const H=window.__pallanuoto,B=H.ball,G=H.game,uomoDi=H.v046.uomoDi,centro=H.prova.centroAttacco,posto=H.prova.postoAttacco;
    H.scegliSquadre('ITA','HUN'); H.imposta('len',tempo); document.getElementById('goBtn').click();
    window.__logTiri=[]; G.autoplay=true; for(const t of H.teams) t.human=false; H.renderer.render=()=>{}; H.senzaCorpi=true; H.senzaDisegno=true;
    const righe=[], episodi=[], emme=[], tiri=[], aperti=new Map(); let frame=0, volo=null, gol=0;
    while(G.state!=='over'&&frame<60*60*60){
      if(difesa)for(const t of H.teams)if(G.possTeam&&G.possTeam!==t&&t.defPlay!==difesa)t.defPlay=difesa;
      window.__passo(); frame++;
      // tiri ad attacco schierato in parità: chi tira (posto), perché, contro quale difesa, com'è finita
      if(B.state==='flight'&&B.kind==='shot'&&B.shooter&&B.shooter!==volo?.p){ const p=B.shooter,t=p.team,D=H.teams.find(o=>o!==t);
        volo={p,gol0:H.teams.map(q=>q.score).join()}; const v=q=>q.players.filter(x=>!x.isGK&&!x.excluded&&!x.uscendo).length;
        if(!G.penalty&&v(t)===6&&v(D)===6&&!t.contro&&G.time-G.possT>=6) tiri.push(volo.r={d:D.defPlay,n:p===centro(t)?6:H.prova.numeroPosizione(posto(p)),motivo:window.__logTiri.at(-1)?.m||'—',shot:G.shot,m:Math.hypot(12.5*t.dir-p.x,p.z),gol:false}); }
      else if(volo&&!(B.state==='flight'&&B.kind==='shot')){ if(volo.r&&H.teams.map(q=>q.score).join()!==volo.gol0){ volo.r.gol=true; gol++; } if(G.state!=='goal'||volo.r?.gol)volo=null; }
      if(frame%10)continue;
      const h=B.holder, A=h?h.team:B.state==='flight'&&B.kind==='pass'&&B.shooter?B.shooter.team:null;
      if(G.state!=='play'||G.penalty||!A||G.possTeam!==A||h?.isGK){ aperti.clear(); continue; }
      const D=H.teams.find(o=>o!==A), gx=12.5*A.dir, prof=p=>Math.abs(gx-p.x), vivi=t=>t.players.filter(p=>!p.isGK&&!p.excluded&&!p.uscendo);
      const att=vivi(A), dif=vivi(D);
      if(att.length!==6||dif.length!==6||G.time-G.possT<6||Math.abs(gx-B.x)>9.5||A.contro){ aperti.clear(); continue; }
      const boa=centro(A), m=p=>({x:prof(p),z:p.z*A.dir});
      for(const d of dif){
        const u=uomoDi(d); if(!u||u.excluded||u.isGK||prof(u)>9)continue;
        const ux=gx-u.x,uz=-u.z,ul=Math.hypot(ux,uz)||1,dx=d.x-u.x,dz=d.z-u.z,dl=Math.hypot(dx,dz)||.01,ang=Math.acos(Math.max(-1,Math.min(1,(dx*ux+dz*uz)/dl/ul)))*180/Math.PI;
        const verso=((u.vx||0)*ux+(u.vz||0)*uz)/ul, aiuta=D.aiutoStato?.p===d;
        const bx=B.x-u.x,bz=B.z-u.z,bl=Math.hypot(bx,bz)||1, palla=Math.acos(Math.max(-1,Math.min(1,(dx*bx+dz*bz)/dl/bl)))*180/Math.PI;
        const riga={boa:u===boa,d:D.defPlay,ang,l:dl,palla,fiato:d.stamina,ha:u===h,verso,vu:Math.hypot(u.vx||0,u.vz||0),taglia:!!u.cut,aiuta,scivola:!!d.scivolaAI,storto:G.time<d.stunUntil,scambio:G.time<(d.scambiatoFino||0),posto:H.prova.numeroPosizione?.(posto(u))??posto(u),vd:Math.hypot(d.vx||0,d.vz||0),profU:prof(u),lasc:u===D.lasciato};
        righe.push(riga);
        if(u===boa||aiuta)continue;
        const fuori=dl>.5&&(ang>60), e=aperti.get(d);
        if(fuori&&(!e||e.u!==u))aperti.set(d,{u,t0:G.time,...riga}); else if(!fuori&&e){ episodi.push({...e,u:null,dur:G.time-e.t0}); aperti.delete(d); }
      }
      if(D.defPlay===3){ const per=n=>att.find(q=>(H.prova.numeroPosizione?.(posto(q))??posto(q))===n), chi=q=>dif.find(d=>uomoDi(d)===q);
        const r={palla:m(B),boa:boa&&m(boa),n:{}}; for(let n=1;n<=6;n++){ const q=per(n),d=q&&chi(q); r.n[n]=q&&d?{a:m(q),d:m(d),aiuta:D.aiutoStato?.p===d,ha:q===h}:null; } emme.push(r); }
    }
    return {righe,episodi,emme,tiri};
  },[tempo,difesa]);
  await pg.close(); return r;
}
const R=await Promise.all(Array.from({length:partite},(_,k)=>partita(k)));
await browser.close(); await server.httpServer.close();
const tutti=k=>R.flatMap(x=>x[k]), med=a=>a.length?a.slice().sort((x,y)=>x-y)[a.length>>1]:NaN, q9=a=>a.length?a.slice().sort((x,y)=>x-y)[Math.floor(a.length*.9)]:NaN, pc=(a,b)=>b?(100*a/b).toFixed(1)+'%':'—';
const T=tutti('righe'), E=tutti('episodi'), M=tutti('emme'), nome={0:'uomo',1:'zona',2:'pressing',3:'M'};
const riga=(n,a)=>console.log(`  ${n.padEnd(34)} ${String(a.length).padStart(6)}  fra uomo e porta (45°) ${pc(a.filter(x=>x.ang<45).length,a.length)}, fuori posto (oltre 60°) ${pc(a.filter(x=>x.ang>60).length,a.length)}, superati (oltre 90°) ${pc(a.filter(x=>x.ang>90).length,a.length)}, distanza ${med(a.map(x=>x.l)).toFixed(2)} (90° ${q9(a.map(x=>x.l)).toFixed(2)})`);
for(const d of [2,1,3]){ const a=T.filter(x=>x.d===d&&!x.boa); if(!a.length)continue; console.log(nome[d]+', marcatori sul perimetro');
  riga('tutti',a); riga('freschi (oltre 0,6)',a.filter(x=>x.fiato>.6)); riga('medi (0,4-0,6)',a.filter(x=>x.fiato>.4&&x.fiato<=.6)); riga('stanchi (sotto 0,4)',a.filter(x=>x.fiato<=.4));
  riga('uomo con la palla',a.filter(x=>x.ha)); riga('uomo fermo (sotto 0,3 m/s)',a.filter(x=>x.vu<.3)); riga('uomo che nuota verso la porta',a.filter(x=>x.verso>.6)); riga('uomo che si muove di lato',a.filter(x=>x.vu>.6&&Math.abs(x.verso)<.4)); riga('in aiuto',a.filter(x=>x.aiuta)); riga('uomo appena scambiato',a.filter(x=>x.scambio));
  const f=a.filter(x=>x.ang>60&&!x.aiuta); console.log(`  fuori posto senza aiutare: ${f.length}; scivola ${pc(f.filter(x=>x.scivola).length,f.length)}, fermo (sotto 0,3 m/s) ${pc(f.filter(x=>x.vd<.3).length,f.length)}, stordito ${pc(f.filter(x=>x.storto).length,f.length)}, uomo fermo ${pc(f.filter(x=>x.vu<.3).length,f.length)}, taglio ${pc(f.filter(x=>x.taglia).length,f.length)}, scambiato ${pc(f.filter(x=>x.scambio).length,f.length)}, uomo lasciato ${pc(f.filter(x=>x.lasc).length,f.length)}, vicinissimo (sotto 0,8 m) ${pc(f.filter(x=>x.l<.8).length,f.length)}`);
  console.log('  per posto dell’uomo: '+[1,2,3,4,5].map(n=>{const b=a.filter(x=>x.posto===n);return n+': '+pc(b.filter(x=>x.ang>60).length,b.length);}).join(', ')); }
{ const f=E.filter(e=>e.d===2), v=(n,a)=>console.log(`  ${n}: ${a.length} volte, durata mediana ${med(a.map(x=>x.dur)).toFixed(2)} s, 90° ${q9(a.map(x=>x.dur)).toFixed(2)}, oltre 1,5 s ${a.filter(x=>x.dur>1.5).length}`);
  if(f.length){console.log('volte in cui un marcatore in pressing perde la posizione'); v('tutte',f); v('freschi',f.filter(e=>e.fiato>.6)); v('stanchi',f.filter(e=>e.fiato<=.4)); v('uomo con la palla',f.filter(e=>e.ha)); v('uomo in taglio',f.filter(e=>e.taglia)); v('uomo quasi fermo',f.filter(e=>e.vu<.3)); } }
for(const d of [2,1,3]){ const a=T.filter(x=>x.d===d&&x.boa); if(a.length)console.log(`${nome[d]}, chi marca il centroboa: ${a.length}; dalla parte della porta (60°) ${pc(a.filter(x=>x.ang<60).length,a.length)}, dalla parte della palla (60°) ${pc(a.filter(x=>x.palla<60).length,a.length)}, di fianco ${pc(a.filter(x=>x.ang>=60&&x.palla>=60).length,a.length)}; distanza ${med(a.map(x=>x.l)).toFixed(2)}`); }
if(M.length){ console.log(`zona a M, ${M.length} istanti (metri dalla porta, metri dal centro; + = destra dell'attacco)`);
  const zone=[['palla a destra',r=>r.palla.z>2.5],['palla al centro',r=>Math.abs(r.palla.z)<=2.5],['palla a sinistra',r=>r.palla.z<-2.5]];
  for(const [n,f] of zone){ const a=M.filter(f); console.log(`  ${n} (${a.length})`);
    for(let k=1;k<=6;k++){ const b=a.map(r=>r.n[k]).filter(Boolean); if(b.length)console.log(`    ${k}: attaccante ${med(b.map(x=>x.a.x)).toFixed(1)}, ${med(b.map(x=>x.a.z)).toFixed(1)} · difensore ${med(b.map(x=>x.d.x)).toFixed(1)}, ${med(b.map(x=>x.d.z)).toFixed(1)} · distanza ${med(b.map(x=>Math.hypot(x.a.x-x.d.x,x.a.z-x.d.z))).toFixed(1)} · in aiuto ${pc(b.filter(x=>x.aiuta).length,b.length)}`); } } 
  const con=M.filter(r=>r.n[3]&&r.boa), davanti=con.filter(r=>r.n[3].d.x>r.boa.x+.4&&Math.hypot(r.n[3].d.x-r.boa.x,r.n[3].d.z-r.boa.z)<2.2);
  console.log(`  il difensore del 3 davanti al centroboa (entro 2,2 m): ${pc(davanti.length,con.length)}; quando il 3 ha la palla ${pc(davanti.filter(r=>r.n[3].ha).length,con.filter(r=>r.n[3].ha).length)}`);
  for(const [k,j] of [[2,3],[4,3]]){ const b=M.filter(r=>r.n[k]&&r.n[j]).map(r=>{const p=r.n[k],q=r.n[j].a,vx=q.x-p.a.x,vz=q.z-p.a.z,u=((p.d.x-p.a.x)*vx+(p.d.z-p.a.z)*vz)/(vx*vx+vz*vz||1);return [u,Math.sign(r.palla.z)];}); console.log(`  difensore del ${k} fra ${k} e ${j}: a ${(100*med(b.map(x=>x[0]))).toFixed(0)}% della strada (0 = sul suo uomo, 100 = sul ${j}); palla a destra ${(100*med(b.filter(x=>x[1]>0).map(x=>x[0]))).toFixed(0)}%, a sinistra ${(100*med(b.filter(x=>x[1]<0).map(x=>x[0]))).toFixed(0)}%`); } }
for(const [d,nome] of [[2,'pressing'],[1,'zona'],[3,'M']]){
  const t=tutti('tiri').filter(x=>x.d===d); if(!t.length)continue;
  console.log(`${nome}, tiri in parità ad attacco schierato: ${t.length}, gol ${pc(t.filter(x=>x.gol).length,t.length)}; per posto `+[1,2,3,4,5,6].map(n=>{const q=t.filter(x=>x.n===n);return `${n}: ${q.length} (gol ${q.filter(x=>x.gol).length})`;}).join(', '));
  const tre=t.filter(x=>x.n===3), perche={}; for(const x of tre){ const k=`${x.motivo}${x.m<5.5?' da dentro i 5,5 m':''}${x.shot<=4.5?' a fine azione':''}`; perche[k]=(perche[k]||0)+1; }
  console.log(`  il 3: ${JSON.stringify(perche)}`);
}
