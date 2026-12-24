// FOGLIO DEI GESTI IN ACQUA (v1.84): dribbling, sforbiciata, passaggio rovesciato, passaggio al compagno più indietro, stacco sul dorso e mezza rotazione del centroboa messi in
// scena nel gioco vero, con chi serve e basta, e fotografati da due lati in otto momenti. Solo per guardare.
// Uso: node strumenti/gesti-acqua-foglio.mjs --uscita=<cartella> [--solo=dribbling,stacco] [--porta=4590] [--radice=<copia del progetto>]
import { chromium } from 'playwright';
import { createServer } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const arg = k => process.argv.find(x => x.startsWith('--' + k + '='))?.slice(k.length + 3);
const ROOT = path.resolve(arg('radice') || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const uscita = path.resolve(arg('uscita') || 'docs/immagini'), GESTI = ['dribbling', 'sforbiciata', 'rovesciato', 'indietro', 'stacco', 'mezza', 'dorso'];
fs.mkdirSync(uscita, { recursive: true });
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: +(arg('porta') || 4590), host: '127.0.0.1', strictPort: true, hmr: false, watch: null } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await browser.newPage({ viewport: { width: 560, height: 380 } });
pg.on('pageerror', e => console.log('errore', e.message));
await pg.addInitScript(() => {
  let s = 61; window.__rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
  window.__passo = () => { now += 1000 / 60; window.__raf(now); };
});
await pg.goto(server.resolvedUrls.local[0]);
await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 120000, polling: 100 });
await pg.evaluate(async () => {
  const H = window.__pallanuoto; H.scegliSquadre('ITA', 'HUN'); H.imposta('len', '480'); document.getElementById('goBtn').click();
  for (const t of H.teams) t.human = false; H.game.autoplay = true; for (let i = 0; i < 240; i++) window.__passo();
  window.__G = await import('/src/gesti-acqua.js'); window.__C = await import('/src/centroboa.js');
});
const p2 = await browser.newPage({ viewport: { width: 2240, height: 400 } });
for (const gesto of arg('solo')?.split(',') || GESTI) {
  const foto = await pg.evaluate(gesto => {
    const H = window.__pallanuoto, G = window.__G, A = H.teams[0], D = H.teams[1], B = H.ball, P = H.prova, R = H.regole, C = H.camera, g = H.game, gx = 12.5 * A.dir, d = A.dir;
    H.replay.interrompiReplay(); g.penalty = null; g.after = null; g.state = 'play'; H.fight.active = false; A.stacco = D.stacco = A.smarca = null; A.entrataAzione = D.entrataAzione = null; A.contro = D.contro = null; g.possTeam = A; g.possT = g.time;
    const c = A.players[4], q = D.players[6], m = A.players[5], boa = A.players[1], def = D.players[6], scena = new Set([D.players[0]]);
    for (const p of H.allPlayers) { Object.assign(p, { act: null, charging: false, girata: null, scarto: null, cut: null, turnedUntil: 0, stunUntil: 0, tackleCD: 9, colpi: [], excluded: false, pressatoUntil: 0, dorsoVista: 0, dorsoK: 0, oriz: 0, vx: 0, vz: 0, perno: false, mezzaBracciata: 0, stamina: 1 }); p.J = null; p.giuntiVista = null; }
    const metti = (p, x, z, fx, fz, oriz = 0, v = 0) => { scena.add(p); Object.assign(p, { x, z, fx, fz, oriz, vx: fx * v, vz: fz * v, target: null }); };
    const via = () => { let i = 0; for (const p of H.allPlayers) if (!scena.has(p)) { p.x = -d * (4 + (i % 6) * 1.4); p.z = i < 6 ? -8.6 : 8.6; p.vx = p.vz = 0; p.act = null; p.cut = null; i++; } };
    let chi = c, momenti = [], guida = null, cam = [[2.6, 2.2, 1.1], [-.4, 3.2, 1.3]], n = 80;
    const vai = (p, x, z, sprint = true) => P.movePlayer ? P.movePlayer(p, x, z, sprint, 1 / 60) : null;
    if (gesto === 'dribbling') { metti(c, gx - d * 9, .5, d, 0, 1, 2.2); metti(q, gx - d * 7.35, .5, -d, 0); R.giveBall(c); c.scarto = null; guida = f => { if (f === 1) { c.scarto = null; let i = 0; while (!(G.scartoInCorso(c)?.riesce) && i++ < 30) { c.scarto = null; G.iniziaScarto(c, d * .8, .6); } } }; momenti = [0, 6, 12, 18, 26, 34, 42, 54]; }
    if (gesto === 'sforbiciata') { metti(c, gx - d * 10, .5, d, 0, 1, 2.2); metti(q, gx - d * 11.3, .6, d, 0, 1, 2.2); R.giveBall(c); guida = f => { if (f === 1) G.iniziaScarto(c, d, 0); }; momenti = [0, 4, 8, 12, 16, 22, 28, 36]; }
    if (gesto === 'rovesciato') { metti(c, gx - d * 8, .5, d, 0, 1, 2); metti(q, gx - d * 6.9, .4, -d, 0); metti(m, gx - d * 12, 2.2, d, 0); R.giveBall(c); A.contro = { t0: g.time, fino: g.time + 9, schema: 'base' }; A.rovesciatoT = undefined; guida = f => { if (f === 2) P.startAct(c, 'pass', .1, () => P.doPass(c, m), [m.x, m.z]); }; momenti = [0, 7, 12, 17, 22, 27, 33, 42]; }
    if (gesto === 'indietro') { metti(c, gx - d * 2.6, 5.2 * d, d, -1); metti(q, gx - d * 2.1, 4.2 * d, -d, d); metti(m, gx - d * 5.8, 3.8 * d, d, 0); R.giveBall(c); cam = [[-1.9, 3.1 * d, 1.5], [2.2, 2.6 * d, 1.5]]; guida = f => { if (f === 12) P.startAct(c, 'pass', .1, () => P.doPass(c, m), [m.x, m.z]); }; momenti = [0, 13, 17, 21, 25, 29, 34, 42]; }
    if (gesto === 'stacco') { metti(boa, gx - d * 3, .2, -d, 0); metti(def, gx - d * 3.9, .2, -d, 0); metti(m, gx - d * 7.5, 1.5, d, 0); R.giveBall(m); chi = boa; cam = [[1.6, 3, 1.5], [-3, .4, 1.6]]; guida = f => { if (f === 2) { A.stacco = { p: boa, def, lato: 1, x: gx - d * 3.1, z: -1.7, x0: boa.x, z0: boa.z, t0: g.time, possT: g.possT, fine: false, reagisce: g.time + .4 }; } if (f === 34) P.startAct(m, 'pass', .1, () => P.doPass(m, boa), [boa.x, boa.z]); }; momenti = [0, 10, 18, 26, 34, 48, 60, 74]; n = 130; }
    if (gesto === 'mezza') { metti(boa, gx - d * 2.6, 0, -d, 0); metti(def, gx - d * 2.75, -.92, 0, 1); R.giveBall(boa); chi = boa; cam = [[1.4, 3, 1.5], [-3, .4, 1.6]]; momenti = [0, 8, 14, 20, 26, 32, 40, 50]; guida = f => { if (f === 1) { H.fight.active = true; H.fight.boa = boa; H.fight.def = def; H.fight.forza = 1; boa.mezzaRipensa = 0; for (let i = 0; i < 20 && !boa.girata; i++) { boa.mezzaRipensa = 0; window.__C.avviaGirata(boa, def); } } }; }
    if (gesto === 'dorso') { metti(c, gx - d * 6, -2, d, 0); metti(q, gx - d * 4.9, -1.8, -d, 0); metti(m, gx - d * 8, 2.5, d, 0); R.giveBall(m); momenti = [0, 12, 30, 46, 56, 66, 76, 86]; n = 90; guida = f => { if (f === 1) A.smarca = { p: c, h: m, ricevuta: m.ricevutoT, possT: g.possT, t0: g.time, x: c.x, z: c.z, fine: false }; if (A.smarca && g.time - A.smarca.t0 < 1.5) A.smarca.fine = false; }; }
    via(); const out = [];
    for (let f = 0; f <= n; f++) {
      if (momenti.includes(f)) { const x = chi.x, z = chi.z; out.push({ f, info: `${chi.act?.kind || ''}${chi.act?.rovesciato ? ' rov' : ''} oriz ${(chi.oriz || 0).toFixed(2)} v ${Math.hypot(chi.vx, chi.vz).toFixed(1)} dorso ${(chi.dorsoVista || 0).toFixed(2)} palla ${B.state === "held" ? (B.holder === chi ? "sua" : "altri") : B.state} porta ${((chi.fx * (gx - chi.x) - chi.fz * chi.z) / Math.hypot(gx - chi.x, chi.z)).toFixed(1)}${chi.girata ? " gira" : ""}`,
        img: cam.map(([a, b, y]) => { for (const p of H.allPlayers) if (p.mesh.spr) p.mesh.spr.visible = false; C.position.set(x + d * a, y, z + b); C.fov = 44; C.updateProjectionMatrix(); C.lookAt(x, .25, z); C.updateMatrixWorld(true); H.__ridisegna(); return H.renderer.domElement.toDataURL('image/jpeg', .85); }) }); }
      guida?.(f); via(); g.shot = 25; if (g.state !== 'play') { g.state = 'play'; }
      for (const p of scena) { p.decideT = 9; p.reazioneT = 9; p.tackleCD = 9; p.colpi = []; }
      window.__passo(); H.replay.interrompiReplay();
    }
    return out;
  }, gesto);
  await p2.setContent(`<body style="margin:0;background:#0b1b29;font:600 15px system-ui;color:#fff"><div style="padding:6px 10px;font-size:20px">${gesto}</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px">${foto.map(x => `<div><div>${x.f} · ${x.info}</div><div style="display:flex">${x.img.map(i => `<img src="${i}" style="width:50%">`).join('')}</div></div>`).join('')}</div></body>`);
  await p2.waitForTimeout(200); await p2.screenshot({ path: path.join(uscita, `gesti-acqua-${gesto}.jpg`), fullPage: true, type: 'jpeg', quality: 84 }); console.log(gesto, foto.map(x => x.f + " " + x.info).join("\n   "));
}
await browser.close(); await server.close(); process.exit(0);
