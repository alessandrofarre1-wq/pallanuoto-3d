// Sequenza della lotta al centro in partita (v1.19, Ale: «non si vede una vera e propria lotta… sono praticamente immobili»): partita
// computer contro computer ITA–HUN; a ogni lotta vera (fight.active, i due a meno di 1,3 m, gioco vivo, nessun gesto) si fotografa la
// coppia di lato ogni 0,2 s per 1,6 s (8 fotogrammi), fino a --lotte lotte, una riga per lotta. Solo foto: la partita non cambia.
// Uso: node strumenti/lotta-sequenza.mjs [uscita.png] [--dist=<build>] [--porta=4631] [--lotte=3] [--seme=7] [--colonne=8]
import { chromium } from 'playwright';
import { preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=(k,d)=>{ const a=process.argv.find(x=>x.startsWith('--'+k+'=')); return a?a.split('=')[1]:d; };
const USCITA=process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:path.join(ROOT,'docs/immagini/v119-lotta-sequenza.png');
const dist=arg('dist','dist'), lotte=+arg('lotte',3), seme=+arg('seme',7), colonne=+arg('colonne',8);
const server=await preview({root:ROOT,logLevel:'warn',build:{outDir:dist},preview:{port:+arg('porta',4631),host:'127.0.0.1',strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await browser.newPage({viewport:{width:480,height:330}});
const errori=[]; pg.on('pageerror',e=>errori.push(e.message));
await pg.addInitScript(s0=>{
  let a=s0; window.__rnd=()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; };
  window.__salta=n=>{ const R=window.__pallanuoto.renderer; if(!window.__dis) window.__dis=R.render; R.render=()=>{}; for(let i=0;i<n;i++){ now+=1000/60; window.__raf(now); } R.render=window.__dis; };
},seme);
await pg.goto(server.resolvedUrls.local[0]);
await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:60000,polling:100});
await pg.evaluate(()=>{ const H=window.__pallanuoto; H.scegliSquadre('ITA','HUN'); H.game.autoplay=true; for(const t of H.teams) t.human=false; H.imposta('len','480');
  document.getElementById('goBtn').click(); window.__salta(120); document.body.classList.add('foto'); });
await pg.addStyleTag({content:'body.foto #hud, body.foto #touch, body.foto #player, body.foto #schemi, body.foto #cronaca, body.foto #qte, body.foto #tLog, body.foto #pauseBtn, body.foto .tb, body.foto #fps, body.foto #fight, body.foto #tattIn, body.foto .tatt { display:none !important }'});
const righe=[];
for(let n=0;n<lotte;n++){
  // la prossima lotta vera, ad almeno 6 s dalla precedente
  const trovata=await pg.evaluate(()=>{
    const H=window.__pallanuoto, F=H.fight, g=H.game;
    for(let i=0;i<60*240;i++){
      window.__salta(1);
      if(g.state==='over') return null;
      const ok=g.state==='play'&&F.active&&F.boa&&F.def&&!F.boa.excluded&&!F.def.excluded&&Math.hypot(F.boa.x-F.def.x,F.boa.z-F.def.z)<1.3&&
        !(F.boa.act&&!F.boa.act.done)&&!F.boa.charging&&(window.__ultima==null||g.time-window.__ultima>6);
      if(ok){ window.__ultima=g.time; window.__coppia=[F.boa,F.def]; return { palla:H.ball.holder===F.boa, t:+g.time.toFixed(1), d:+Math.hypot(F.boa.x-F.def.x,F.boa.z-F.def.z).toFixed(2), tipo:F.stato }; }
    }
    return null;
  });
  if(!trovata) break;
  const foto=[];
  for(let k=0;k<8;k++){
    await pg.evaluate(k=>{
      const H=window.__pallanuoto, [b,d]=window.__coppia; if(k) window.__salta(12);
      const mx=(b.x+d.x)/2, mz=(b.z+d.z)/2, ux=d.x-b.x, uz=d.z-b.z, l=Math.hypot(ux,uz)||1, vx=-uz/l, vz=ux/l;
      // di lato rispetto alla linea dei due, dalla parte della telecamera di gioco
      const s=Math.sign((H.camera.position.x-mx)*vx+(H.camera.position.z-mz)*vz)||1;
      H.vista={pos:[mx+vx*3.2*s,1.15,mz+vz*3.2*s],look:[mx,0.2,mz],fov:38}; window.__salta(1); H.__ridisegna(); H.vista=null;
    },k);
    foto.push((await pg.locator('canvas').first().screenshot()).toString('base64'));
  }
  righe.push({titolo:`lotta ${n+1} (${trovata.palla?'boa con la palla':'senza palla'}, ${trovata.tipo}, a ${trovata.d} m, minuto ${(trovata.t/60).toFixed(1)})`,foto});
}
const pf=await browser.newPage({viewport:{width:1920,height:300}});
await pf.setContent(`<body style="margin:0;background:#111;color:#fff;font:600 14px system-ui">${righe.map(r=>`<div style="padding:4px 8px">${r.titolo} · un fotogramma ogni 0,2 s</div><div style="display:grid;grid-template-columns:repeat(${colonne},1fr);gap:2px">${r.foto.map(f=>`<img style="width:100%;display:block" src="data:image/png;base64,${f}">`).join('')}</div>`).join('')}</body>`);
await pf.screenshot({path:USCITA,fullPage:true});
if(errori.length) console.log('errori: '+errori.slice(0,2).join(' | '));
await browser.close(); await new Promise(r=>server.httpServer.close(r));
console.log(`foglio: ${USCITA} (${righe.length} lotte)`);
