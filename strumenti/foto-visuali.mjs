// Le quattro miniature delle visuali nella schermata Opzioni (v1.81): foto vere della partita, uguali per momento, prese dal gioco.
// Da rifare se cambia una visuale: npm run build, poi node strumenti/foto-visuali.mjs [--fotogramma=1500] [--uscita=src/immagini]
import { chromium } from 'playwright';
import { preview } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
const arg=(n,v)=>process.argv.find(a=>a.startsWith(`--${n}=`))?.slice(n.length+3)||v;
const uscita=path.resolve(arg('uscita','src/immagini')), fine=+arg('fotogramma','1500'); await mkdir(uscita,{recursive:true});
const server=await preview({logLevel:'silent',preview:{host:'127.0.0.1',port:0}});
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const modo of ['tv','arena','porta','regia']){
  const pg=await b.newPage({viewport:{width:640,height:296}});
  await pg.addInitScript(()=>{
    let s=12345,t=0; const f=()=>{ s=(s+0x6D2B79F5)|0; let q=Math.imul(s^(s>>>15),1|s); q=(q+Math.imul(q^(q>>>7),61|q))^q; return ((q^(q>>>14))>>>0)/4294967296; };
    window.__rnd=f; window.__rndGrafica=f; performance.now=()=>t; window.requestAnimationFrame=c=>{ window.__raf=c; return 1; }; window.__passo=()=>{ t+=1000/60; window.__raf(t); };
  });
  await pg.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await pg.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:90000,polling:100});
  const dati=await pg.evaluate(async([modo,fine])=>{
    const H=window.__pallanuoto,R=H.renderer,vero=R.render; H.imposta('visuale',modo); H.scegliSquadre('ITA','HUN'); H.game.autoplay=true; document.getElementById('goBtn').click();
    R.render=()=>{}; for(let i=0;i<fine;i++) window.__passo(); R.render=vero; window.__passo(); window.__passo(); window.__ridisegna?.();
    const o=R.domElement,c=document.createElement('canvas'); c.width=320; c.height=148; c.getContext('2d').drawImage(o,0,0,320,148); return c.toDataURL('image/webp',.8);
  },[modo,fine]);
  const dove=path.join(uscita,`visuale-${modo}.webp`); await writeFile(dove,Buffer.from(dati.split(',')[1],'base64')); console.log(dove); await pg.close();
}
await b.close(); await new Promise(r=>server.httpServer.close(r)); process.exit(0);
