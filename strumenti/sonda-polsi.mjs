// SONDA DEI POLSI (v0.99): in partita computer contro computer, quante volte un avambraccio ruota di più di 90° tra due fotogrammi (salto), per tutte
// le braccia di tutti i giocatori in acqua. Rotazione misurata come in sequenza.mjs (palmo attorno all'avambraccio, rispetto al gomito).
import { chromium } from 'playwright';
import { preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const dist=arg('dist'), porta=+(arg('porta')||4640), secondi=+(arg('secondi')||90), seme=+(arg('seme')||401);
const server=await preview({root:ROOT,logLevel:'warn',build:{outDir:dist},preview:{port:porta,host:'127.0.0.1',strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await browser.newPage({viewport:{width:640,height:360}});
await pg.addInitScript((s0)=>{ let s=s0; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let q=Math.imul(s^s>>>15,1|s); q=q+Math.imul(q^q>>>7,61|q)^q; return ((q^q>>>14)>>>0)/4294967296; };
  let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; }; window.__passo=()=>{ now+=1000/60; window.__raf(now); }; },seme);
await pg.goto(server.resolvedUrls.local[0]);
await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
const r=await pg.evaluate((secondi)=>{
  const H=window.__pallanuoto, g=H.game, C=H.camera, V3=C.position.constructor, Q=C.quaternion.constructor;
  H.scegliSquadre('ITA','HUN'); H.imposta('len','480'); document.getElementById('goBtn').click(); g.autoplay=true; for(const t of H.teams) t.human=false;
  for(let i=0;i<240;i++) window.__passo();
  const prec=new Map(); let salti=0, campioni=0; const perGesto={}, perStato={};
  const w=o=>o.getWorldPosition(new V3());
  for(let f=0;f<secondi*60;f++){
    window.__passo(); if(H.replay?.statoReplay?.()?.fase) { prec.clear(); continue; }
    for(const p of H.allPlayers){ const K=p.mesh?.corpo; if(!K||p.excluded) continue;
      for(const [L,sg] of [['D',1],['S',-1]]){ const O=K.ossa, B=K.bracci[sg].mano;
        const S=w(O['brac'+L]), E=w(O['avam'+L]), W=w(O['mano'+L]); const br=E.clone().sub(S).normalize(), av=W.clone().sub(E).normalize();
        const pal=B.r.clone().applyQuaternion(O['mano'+L].getWorldQuaternion(new Q())).normalize(); const car=new V3().crossVectors(br,av);
        if(car.length()<0.08) continue; car.normalize(); const pp=pal.clone().addScaledVector(av,-pal.dot(av)).normalize();
        const rot=Math.atan2(new V3().crossVectors(car,pp).dot(av),car.dot(pp))*180/Math.PI;
        const k=p.uid+L, q=prec.get(k); prec.set(k,rot); if(q==null) continue; campioni++;
        const d=Math.abs(((rot-q+540)%360)-180);
        if(d>90){ salti++; const ge=p.act?.kind||(H.ball.holder===p?'palla':'senza palla'); perGesto[ge]=(perGesto[ge]||0)+1; perStato[g.state]=(perStato[g.state]||0)+1; } } } }
  return { salti, campioni, perGesto, perStato };
},secondi);
console.log(`${secondi} s di gioco: ${r.salti} salti dell'avambraccio oltre 90° in un fotogramma su ${r.campioni} misure (${(r.salti/secondi*60).toFixed(1)} al minuto)`);
console.log('per gesto:',JSON.stringify(r.perGesto),'· per stato:',JSON.stringify(r.perStato));
await browser.close(); server.httpServer.close();
