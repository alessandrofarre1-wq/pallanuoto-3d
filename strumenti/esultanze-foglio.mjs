// Foglio delle esultanze (v1.03): per ognuna delle sette esultanze del pacchetto v12 (esultanza-registrata.js) un gol vero da
// fuori, poi il primo piano dal vivo fotografato in sei momenti, con le misure di ogni fotogramma dell'esultanza: quota di bacino,
// ginocchia e piedi (sempre sott'acqua), salti delle ossa tra due fotogrammi (braccia, mani, dita), passo e giro della camera.
// Uso: node strumenti/esultanze-foglio.mjs [--uscita=tests/screenshot/esultanze] [--mancino] [--clip=0,3] [--dir=-1]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = n => process.argv.find(a => a.startsWith('--' + n + '='))?.slice(n.length + 3);
const uscita = path.resolve(ROOT, arg('uscita') || 'tests/screenshot/esultanze'), mancino = process.argv.includes('--mancino');
const dir = +(arg('dir') || 1), solo = arg('clip')?.split(',').map(Number), MOMENTI = [0.7, 1.0, 1.3, 1.6, 1.9, 2.25];
fs.mkdirSync(uscita, { recursive: true });
const server = await createServer({ root: ROOT, logLevel: 'warn', server: { host: '127.0.0.1', port: 0, strictPort: true } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5 });
  const page = await context.newPage(), errori = [];
  page.setDefaultTimeout(180000); page.on('pageerror', e => errori.push(e.message));
  await page.addInitScript(() => {
    let seed = 71, calls = 0; window.__setSeed = n => { seed = n; calls = 0; };
    window.__rnd = () => { calls++; seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed + .5) / 4294967296; };
    window.__now = 0; performance.now = () => window.__now;
    window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
  });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(() => window.__pallanuoto?.modelloPronto && window.__raf, null, { polling: 100, timeout: 60000 });
  const clips = await page.evaluate(async () => {
    const [S, T, F, P, R, M, V, W, Q, I, E] = await Promise.all(['stato', 'tiri', 'fisica', 'partita', 'regole', 'menu', 'grafica/render', 'grafica/scena', 'replay', 'input', 'grafica/esultanza-registrata'].map(n => import('/src/' + n + '.js')));
    const G = S.game, B = S.ball, dt = 1 / 60, real = W.renderer.render;
    const D = window.__esultanze = { S, T, F, P, R, M, V, W, Q, I, E, G, B, gpu: false };
    W.renderer.render = function (...args) { const r = D.gpu ? real.apply(this, args) : undefined; D.sonda?.(); return r; };
    window.__pallanuoto.replay.forzaRegistrazione = true;
    D.paint = (dd = dt) => { window.__now += dd * 1000; W.scene.updateMatrixWorld(true); V.render(dd, window.__now); };
    D.step = (n = 1) => {
      for (let i = 0; i < n; i++) {
        const dd = G.state === 'stop' ? Math.min(dt, Math.max(G.timer, 1e-12)) : dt;
        Q.avanzaTempoReplay(dd); Q.eseguiSaltoReplay(P.update);
        if (Q.trattieniMondoReplay()) { /* replay: mondo fermo */ }
        else if (G.state === 'stop' || G.state === 'paused') P.update(dd);
        else if (G.state === 'play') { G.time += dd; F.movePlayer(D.p, 0, 0, false, dd); T.updateActs(dd); F.updateBall(dd); }
        D.paint(dd);
      }
    };
    return E.ESULTANZE;
  });
  const risultati = [];
  for (const [indice, nome] of clips.entries()) {
    if (solo && !solo.includes(indice)) continue;
    const r = await page.evaluate(({ indice, mancino, dir, MOMENTI }) => {
      const D = window.__esultanze, { S, T, R, M, I, G, B, W, Q } = D;
      window.__esultanza = indice;
      window.__setSeed(71); M.newMatch(); I.resetInput(); G.state = 'play'; G.time = 100; G.possT = 100; G.clock = 180; G.shot = 28; G.autoplay = false; G.after = null; S.fight.active = false;
      for (const t of S.teams) { t.human = true; t.prossimoControllo = Infinity; t.coda = []; t.cambio = null; }
      S.teams[0].dir = dir; S.teams[1].dir = -dir;
      for (const p of S.allPlayers) Object.assign(p, { x: -dir * 8, z: -9 + p.i * 0.9 + p.team.idx * 6, vx: 0, vz: 0, fx: p.team.dir, fz: 0, oriz: 0, act: null, charging: false, excluded: false, uscendo: false, stamina: 1, freeThrow: false, pressatoUntil: 0, stunUntil: 0, pf: 0, J: null, palmi: null, spina: null });
      const p = D.p = S.teams[0].players[4];
      Object.assign(p, { x: dir * 6, z: 0.8, fx: dir, fz: 0, mano: mancino ? 'S' : 'D', s: { ...p.s, pre: 99, pot: 95 }, st: { ...p.st, sht: 1 } });
      const gk = S.teams[1].players[0];
      R.giveBall(p); S.setCtrl(p); D.step(140);
      Object.assign(gk, { x: dir * 12, z: -2.4, vx: 0, vz: 0 });
      T.startAct(p, 'shot', .3, () => T.doShoot(p, .85, false, 0));
      for (let i = 0; i < 240 && S.teams[0].score === 0; i++) D.step();
      if (!B.inRete) return { errore: 'niente gol ' + JSON.stringify({ x: B.x, y: B.y, z: B.z, stato: B.state }) };
      const O = p.mesh.corpo.ossa, v = new W.camera.position.constructor(), q0 = new W.camera.quaternion.constructor();
      const ossa = { braccio: [O.bracD, O.bracS, O.avamD, O.avamS], mano: [O.manoD, O.manoS], dita: [] };
      p.mesh.corpo.radice.traverse(o => { if (/Hand(Thumb|Index|Middle|Ring|Pinky)\d$/.test(o.name)) ossa.dita.push(o); });
      const prima = new Map(), m = { fuori: 0, n: 0, bacino: -Infinity, ginocchio: -Infinity, piede: -Infinity, salto: { braccio: 0, mano: 0, dita: 0 }, passo: 0, giro: 0, testaPx: Infinity, clip: null, ultima: null, maniY: null, schiaffi: [] };
      const foto = [];
      D.sonda = () => {
        const st = Q.statoReplay();
        if (st?.fase !== 'diretta' || !st.esultanza) return;
        m.n++; const s = p.mesh.corpo.esultanzaRegistrata; m.clip = s.clip;
        // i polsi veri restano vicini ai punti che la camera inquadra in anticipo (millimetri della clip)?
        if (s.chiave) {
          const sp = O.bracD.getWorldPosition(v.clone()).add(O.bracS.getWorldPosition(v.clone())).multiplyScalar(0.5); p.mesh.g.worldToLocal(sp);
          for (const o of [O.manoD, O.manoS]) {
            const w = p.mesh.g.worldToLocal(o.getWorldPosition(v.clone())).sub(sp).divideScalar(s.salita);
            let d = Infinity; for (let i = 0; i < s.nMani; i++) d = Math.min(d, Math.hypot(s.mani[i * 3] - w.x, s.mani[i * 3 + 1] - w.y, s.mani[i * 3 + 2] - w.z));
            m.fuori = Math.max(m.fuori, d);
          }
        }
        // mani che entrano in acqua: istante e velocità verso il basso (m/s); da 1 m/s in su fanno lo schizzo dello schiaffo
        const yMani = [O.manoD.getWorldPosition(v).y, O.manoS.getWorldPosition(v).y];
        if (m.maniY) yMani.forEach((y, k) => { if (m.maniY[k] > 0.04 && y <= 0.04) m.schiaffi.push([+(2.6 - G.timer).toFixed(2), +((m.maniY[k] - y) * 60).toFixed(2)]); });
        m.maniY = yMani;
        m.bacino = Math.max(m.bacino, O.bacino.getWorldPosition(v).y);
        m.ginocchio = Math.max(m.ginocchio, O.gambaD.getWorldPosition(v).y, O.gambaS.getWorldPosition(v).y);
        m.piede = Math.max(m.piede, O.piedeD.getWorldPosition(v).y, O.piedeS.getWorldPosition(v).y);
        for (const [g, lista] of Object.entries(ossa)) for (const o of lista) {
          const q = o.getWorldQuaternion(q0.clone()), a = prima.get(o);
          if (a) m.salto[g] = Math.max(m.salto[g], a.angleTo(q) * 180 / Math.PI);
          prima.set(o, q);
        }
        const c = W.camera;
        if (m.ultima) {
          const d = c.position.distanceTo(m.ultima.p);
          if (d > m.passo) m.passoA = +(2.6 - G.timer).toFixed(3);
          m.passo = Math.max(m.passo, d); m.giro = Math.max(m.giro, c.quaternion.angleTo(m.ultima.q));
        }
        m.ultima = { p: c.position.clone(), q: c.quaternion.clone() };
      };
      let k = 0;
      while (G.state === 'stop' && !Q.trattieniMondoReplay() && k < 400) {
        const te = 2.6 - G.timer;
        if (foto.length < MOMENTI.length && te >= MOMENTI[foto.length] - 1e-6) {
          D.gpu = true; D.paint(0);
          foto.push({ te: +te.toFixed(2), img: W.renderer.domElement.toDataURL('image/jpeg', 0.9), calls: W.renderer.info.render.calls, tri: W.renderer.info.render.triangles });
          D.gpu = false;
        } else { D.step(); k++; }
      }
      D.sonda = null;
      const r2 = x => +x.toFixed(3);
      return { foto, misure: { fotogrammi: m.n, clip: m.clip, bacinoMax: r2(m.bacino), ginocchioMax: r2(m.ginocchio), piedeMax: r2(m.piede), saltiGradi: Object.fromEntries(Object.entries(m.salto).map(([g, x]) => [g, +x.toFixed(1)])), polsiLontaniMm: Math.round(m.fuori), cameraPasso: r2(m.passo), cameraPassoA: m.passoA, cameraGiro: +m.giro.toFixed(4), maniInAcqua: m.schiaffi } };
    }, { indice, mancino, dir, MOMENTI });
    if (r.errore) { console.log(nome, r.errore); continue; }
    r.foto.forEach((f, i) => fs.writeFileSync(path.join(uscita, `${indice}-${nome}${mancino ? '-mancino' : ''}${dir < 0 ? '-sinistra' : ''}-${i}.jpg`), Buffer.from(f.img.split(',')[1], 'base64')));
    risultati.push({ indice, nome, ...r.misure, budget: r.foto.map(f => [f.calls, f.tri]) });
    console.log(JSON.stringify(risultati.at(-1)));
    risultati.at(-1).foto = r.foto.map(f => ({ te: f.te, img: f.img }));
  }
  // foglio: una riga per esultanza, sei momenti del primo piano
  const p2 = await context.newPage();
  await p2.setViewportSize({ width: 1500, height: 400 });
  await p2.setContent(`<body style="margin:0;background:#222;color:#fd8;font:14px sans-serif">${risultati.map(r => `<div style="padding:4px 6px">${r.indice} · ${r.nome}${mancino ? ' · mancino' : ''} · bacino ${r.bacinoMax} m, ginocchia ${r.ginocchioMax}, piedi ${r.piedeMax} · salti ${JSON.stringify(r.saltiGradi)} · camera ${r.cameraPasso} m/${r.cameraGiro} rad</div><div style="display:flex">${r.foto.map(f => `<div style="position:relative"><img src="${f.img}" style="width:250px;display:block"><span style="position:absolute;left:4px;top:2px;background:#0008;padding:1px 4px">${f.te} s</span></div>`).join('')}</div>`).join('')}</body>`);
  const file = path.join(uscita, `v103-esultanze${mancino ? '-mancino' : ''}${dir < 0 ? '-sinistra' : ''}.jpg`);
  await p2.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 85 });
  fs.writeFileSync(file.replace(/\.jpg$/, '.json'), JSON.stringify(risultati.map(({ foto, ...r }) => r), null, 1));
  console.log('foglio: ' + path.relative(ROOT, file) + (errori.length ? ' · errori: ' + errori.join(' | ') : ''));
} finally {
  await browser?.close(); await server.close();
}
