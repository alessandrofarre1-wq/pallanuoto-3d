// Effetti d'acqua e visibilità del gioco: 10 scene di una partita vera (computer contro computer), fotografate con la telecamera
// di gioco su iPhone in orizzontale. Per ogni scena: screenshot, numero di gocce e schiuma attive, oggetti disegnati e quanta parte
// della palla e della testa del giocatore più vicino resta visibile (stesso fotogramma disegnato con e senza effetti d'acqua).
// Soglie (rapporto https://claude.ai/artifact/1k9M3FJbkdVyGzd7ihFWLz): palla visibile ≥ 90%, testa ≥ 80%, gocce ≤ 96.
// Uso: node tests/acqua-effetti.mjs [cartella] [--no-build] [--dist=build] [--porta=4320]
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const USCITA = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(ROOT, 'tests/screenshot/acqua-effetti');
const DIST = arg('dist', '');
fs.mkdirSync(USCITA, { recursive: true });
if (!DIST && !process.argv.includes('--no-build')) await build({ root: ROOT, logLevel: 'warn' });
const server = await preview({ root: ROOT, logLevel: 'warn', build: DIST ? { outDir: DIST } : {}, preview: { port: +arg('porta', 4320), host: '127.0.0.1' } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await (await browser.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage();
const errori = []; pg.on('pageerror', e => errori.push(e.message));
pg.on('console', m => { if(m.type()==='error'&&/WebGLProgram|shader error/i.test(m.text()))errori.push(m.text()); });
await pg.addInitScript(() => {
  let a = 77; window.__rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
  window.__salta = n => { const R = window.__pallanuoto.renderer; if (!window.__dis) window.__dis = R.render; R.render = () => {}; for (let i = 0; i < n; i++) { now += 1000 / 60; window.__raf(now); } R.render = window.__dis; };
  window.__vai = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; window.__raf(now); } };
});
await pg.goto(server.resolvedUrls.local[0]);
await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 60000, polling: 100 });
await pg.addStyleTag({ content: '#fps{display:none!important}' });
await pg.evaluate(() => { const H = window.__pallanuoto; H.scegliSquadre('ITA', 'USA'); H.game.autoplay = true; for (const t of H.teams) t.human = false; H.imposta('len', '300'); document.getElementById('goBtn').click(); window.__salta(200); });

// condizioni delle 10 scene (si cerca la prima volta che succedono, poi si avanzano pochi fotogrammi perché l'effetto si veda)
const SCENE = [
  ['1-fermo', 'p => !p.isGK && Math.hypot(p.vx,p.vz)<0.15 && (p.oriz||0)<0.05 && !p.act', 4],
  ['2-nuoto-lento', 'p => (p.oriz||0)>0.85 && Math.hypot(p.vx,p.vz)>0.5 && Math.hypot(p.vx,p.vz)<1.2', 4],
  ['3-sprint', 'p => (p.oriz||0)>0.85 && Math.hypot(p.vx,p.vz)>1.9', 4],
  ['4-cambio-direzione', 'p => (p.oriz||0)>0.6 && Math.abs(p.curva||0)>0.5', 4],
  ['5-elevazione', 'p => p.act && p.act.kind==="shot" && p.act.t>p.act.wind*0.6 && p.act.t<p.act.wind', 2],
  ['6-ricaduta', 'p => p.act && p.act.kind==="shot" && p.act.t>p.act.wind+p.act.frusta+0.12', 3],
  ['7-parata', 'p => p.isGK && p.parataFatta', 2],
  ['8-contrasto', 'p => window.__pallanuoto.fight.active && p===window.__pallanuoto.fight.boa', 6],
  ['9-tiro-a-schizzo', 'p => window.__pallanuoto.ball.skipped && window.__pallanuoto.ball.state==="flight" && p===window.__pallanuoto.ball.shooter', 2],
  ['10-affollata', 'p => Math.abs(window.__pallanuoto.ball.x)>9 && window.__pallanuoto.allPlayers.filter(q=>Math.hypot(q.x-window.__pallanuoto.ball.x,q.z-window.__pallanuoto.ball.z)<3).length>=5 && p===window.__pallanuoto.allPlayers.reduce((a,b)=>Math.hypot(b.x-window.__pallanuoto.ball.x,b.z-window.__pallanuoto.ball.z)<Math.hypot(a.x-window.__pallanuoto.ball.x,a.z-window.__pallanuoto.ball.z)?b:a)', 1],
];
const report = [];
let ok = true;
for (const [nome, cond, dopo] of SCENE) {
  const trovato = await pg.evaluate(({ cond, dopo }) => {
    const H = window.__pallanuoto, f = new Function('return ' + cond)();
    for (let i = 0; i < 60 * 60 * 6; i++) {
      window.__salta(1);
      if (H.game.state === 'over') break;
      const p = H.allPlayers.find(q => !q.excluded && f(q));
      if (p) { window.__salta(dopo); window.__chi = p; return true; }
    }
    return false;
  }, { cond, dopo });
  if (!trovato) { console.log(`${nome}: non trovata nella partita`); report.push({ nome, trovato: false }); continue; }
  // Disegni di controllo nello stesso istante e nella stessa camera. La
  // maschera deriva dai pixel che scompaiono togliendo il soggetto senza effetti:
  // una scia davanti all'acqua vicina non ha coperto il pallone o la calottina.
  const dati = await pg.evaluate(() => {
    const H=window.__pallanuoto,E=H.effetti,p=window.__chi;
    window.__vai(1);
    const oggetti=H.renderer.info.render.calls,triangoli=H.renderer.info.render.triangles;
    const gl=H.renderer.getContext(), W=gl.drawingBufferWidth,Hh=gl.drawingBufferHeight,cam=H.camera;
    const cerchio=mesh=>{
      const g=mesh.geometry;if(!g.boundingSphere)g.computeBoundingSphere();
      const centro=mesh.localToWorld(g.boundingSphere.center.clone());
      const bordo=cam.position.clone().setFromMatrixColumn(cam.matrixWorld,0)
        .multiplyScalar(g.boundingSphere.radius*mesh.getWorldScale(cam.position.clone()).x).add(centro);
      bordo.project(cam);centro.project(cam);
      return {x:(1+centro.x)*W/2,y:(1+centro.y)*Hh/2,r:Math.abs(bordo.x-centro.x)*W/2};
    };
    const numeroCalottina=p.mesh.corpo.ossa.testa.children.find(o=>o.isMesh);
    const regioni=[cerchio(H.ball3d),cerchio(numeroCalottina)];
    const leggi=()=>regioni.map(({x,y,r})=>{
      const sx=Math.max(0,Math.floor(x-r-1)),sy=Math.max(0,Math.floor(y-r-1));
      const w=Math.max(0,Math.min(W,Math.ceil(x+r+1))-sx),h=Math.max(0,Math.min(Hh,Math.ceil(y+r+1))-sy);
      const area=new Uint8Array(w*h*4);
      if(w&&h)gl.readPixels(sx,sy,w,h,gl.RGBA,gl.UNSIGNED_BYTE,area);
      return area;
    });
    const cattura=()=>{H.__ridisegna();return leggi();};
    const effetti=[E.gocce,E.schiuma,E.contatti],visibili=effetti.map(o=>o.visible);
    const corpo=p.mesh.g,conPalla=H.ball3d.visible,conCorpo=corpo.visible;
    let con,senza,senzaPalla,senzaCorpo,controllo;
    try{
      con=leggi(); // Il primo campione è il fotogramma realmente presentato dal gioco.
      for(const m of effetti)m.visible=false;
      senza=cattura();
      H.ball3d.visible=false;senzaPalla=cattura()[0];H.ball3d.visible=conPalla;
      corpo.visible=false;senzaCorpo=cattura()[1];
    }finally{
      H.ball3d.visible=conPalla;corpo.visible=conCorpo;
      effetti.forEach((m,i)=>{m.visible=visibili[i];});
      controllo=cattura();
    }
    const distanza=(a,b,i)=>Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
    const misura=(indice,senzaSoggetto)=>{
      const a=con[indice],b=senza[indice],c=controllo[indice];let visibili=0,pixel=0,instabili=0;
      for(let i=0;i<a.length;i+=4){
        if(distanza(a,c,i)!==0)instabili++;
        if(distanza(b,senzaSoggetto,i)===0)continue;
        pixel++;if(distanza(a,b,i)<60)visibili++;
      }
      return {frazione:pixel?visibili/pixel:null,pixel,instabili};
    };
    return {palla:misura(0,senzaPalla),testa:misura(1,senzaCorpo),gocce:E.gocceAttive(),oggetti,triangoli};
  });
  await pg.screenshot({path:path.join(USCITA,nome+'.png')});
  const vis={palla:dati.palla.frazione,testa:dati.testa.frazione};
  const r={nome,trovato:true,pallaVisibile:vis.palla,testaVisibile:vis.testa,pixelPalla:dati.palla.pixel,pixelTesta:dati.testa.pixel,
    pixelInstabili:dati.palla.instabili+dati.testa.instabili,gocce:dati.gocce,oggetti:dati.oggetti,triangoli:dati.triangoli};
  report.push(r);
  const bene = vis.palla >= 0.9 && vis.testa >= 0.8 && r.pixelInstabili===0 && dati.gocce <= 96;
  if (!bene) ok = false;
  console.log(`${bene ? 'OK ' : 'NO '} ${nome.padEnd(20)} palla ${r.pixelPalla?(100*vis.palla).toFixed(0)+'%':'non visibile senza effetti'} · testa ${r.pixelTesta?(100*vis.testa).toFixed(0)+'%':'non visibile senza effetti'} · ${r.pixelInstabili} pixel instabili · gocce ${dati.gocce} · ${dati.oggetti} oggetti, ${Math.round(dati.triangoli / 1000)} mila triangoli`);
}
fs.writeFileSync(path.join(USCITA, 'misure.json'), JSON.stringify(report, null, 1));
if (errori.length) { ok = false; console.log('errori:', errori.slice(0, 2).join(' | ')); }
await browser.close(); await new Promise(r => server.httpServer.close(r));
console.log(ok ? '\nTutto a posto.' : '\nCi sono problemi.');
process.exit(ok ? 0 : 1);
