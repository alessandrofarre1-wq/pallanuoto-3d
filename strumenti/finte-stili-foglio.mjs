// Foglio degli stili di finta di Ale (v1.10, Ale: «chi finta in modo lento e con movimenti larghi e da sinistra verso destra con il
// braccio teso o chi fa movimenti veloci e stretti con il braccio piegato, chi mischia i due movimenti, chi utilizza dei movimenti
// portando la palla dietro la testa e poi avanti (quasi bloccando la palla prima del tiro per far "saltare il portiere"), chi finta
// solo di polso con il braccio teso»).
// Riga 1-2: la finta nella carica del computer con la palla dietro la testa (FINTA_CARICA, FINTA_DIETRO), da vicino e con il portiere
// che salta, negli stessi sei momenti. Riga 3: la finta di solo polso da vicino. Riga 4: mista (larga a braccio teso, poi stretta a
// braccio piegato), larga (da sinistra a destra, braccio teso) e a raffica (braccio piegato) al culmine dell'accenno.
// Uso: node strumenti/finte-stili-foglio.mjs [uscita.jpg] [--no-build] [--dist=<build>] [--porta=4403]
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const USCITA = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(ROOT, 'docs/immagini/v110-stili-finta.jpg');
if (!process.argv.includes('--no-build') && !arg('dist', '')) await build({ root: ROOT, logLevel: 'warn' });
const server = await preview({ root: ROOT, logLevel: 'warn', build: arg('dist', '') ? { outDir: arg('dist', '') } : {}, preview: { port: +arg('porta', 4403), host: '127.0.0.1', strictPort: true } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await browser.newPage({ viewport: { width: 400, height: 260 } });
const errori = []; pg.on('pageerror', e => errori.push(e.message));
await pg.addInitScript(() => {
  // caso del gioco ripetibile; window.__rndFisso lo fissa (quota della finta nella carica, portiere che abbocca)
  let a = 5; const seme = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.__rnd = () => window.__rndFisso ?? seme();
  let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
  window.__salta = n => { const R = window.__pallanuoto.renderer; if (!window.__dis) window.__dis = R.render; R.render = () => {}; for (let i = 0; i < n; i++) { now += 1000 / 60; window.__raf(now); } R.render = window.__dis; };
});
await pg.goto(server.resolvedUrls.local[0]);
await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 60000, polling: 100 });
await pg.evaluate(() => { const H = window.__pallanuoto; H.scegliSquadre('ITA', 'HUN'); H.game.autoplay = true; for (const t of H.teams) t.human = false; H.imposta('len', '480'); document.getElementById('goBtn').click(); window.__salta(420); });
await pg.addStyleTag({ content: 'body #hud, body #touch, body #player, body #schemi, body #cronaca, body #qte, body #tLog, body #pauseBtn, body .tb, body #fps { display:none !important }' });

// scena comune: il tiratore (squadra 0, computer) fermo e dritto a 6,5 m davanti alla porta, gli altri lontani e fermi
const prepara = stile => pg.evaluate(stile => {
  const H = window.__pallanuoto, g = H.game, A = H.teams[0], D = H.teams[1];
  H.replay?.interrompiReplay?.();
  Object.assign(g, { state: 'play', after: null, penalty: null, shot: 20 }); H.fight.active = false;
  for (const q of H.allPlayers) Object.assign(q, { act: null, excluded: false, uscendo: false, charging: false, chargeT: 0, decideT: 99, reazioneT: 99, stunUntil: g.time + 99, tackleCD: 99, colpi: [],
    cut: null, pressatoUntil: 0, freeThrow: false, oriz: 0, fakeCount: 0, ultimoLatoFinta: 0, fintaLatoGesto: 0, fintaLatoVoluto: 0, fintaLato: null, fintaPronto: 0, fakedUntil: 0, saltoFinta: -9, fintaParata: undefined });
  const gx = 12.5 * A.dir, p = A.players[4], gk = D.players[0], m = D.players[1];
  for (const q of D.players) if (!q.isGK) { q.x = -gx * 0.5; q.z = (q.i - 3) * 2.5; q.vx = q.vz = 0; }
  for (const q of A.players) if (!q.isGK && q !== p) { q.x = gx - A.dir * 10; q.z = (q.i - 3) * 2.4; q.vx = q.vz = 0; }
  gk.x = gx - A.dir * 0.7; gk.z = 0; gk.vx = gk.vz = 0; gk.stunUntil = 0;
  p.scheda = { ...p.scheda, finta: stile }; p.mano = 'D'; p.stunUntil = 0;
  // un difensore 3 m davanti, di fianco alla linea del tiro (oltre gli 1,5 m di FINTA_CARICA.spazio): il tiratore non è libero verso la
  // porta, così il portiere resta tra i pali (USCITA_PORTIERE) e il computer non lancia la palombella. Il portiere non si tiene.
  // Un cambio della panchina può mettere un altro giocatore al posto 4: lo stile resta quello del foglio
  window.__tieni = () => { if (p.scheda.finta !== stile) p.scheda = { ...p.scheda, finta: stile };
    p.x = gx - A.dir * 6.5; p.z = 0.6; p.fx = A.dir; p.fz = 0; p.vx = p.vz = 0; p.oriz = 0; p.decideT = 99;
    m.x = gx - A.dir * 3.6; m.z = -0.5; m.fx = -A.dir; m.fz = 0;
    for (const q of D.players) if (!q.isGK) { q.vx = q.vz = 0; } if (H.ball.holder !== p && H.ball.state !== 'flight') H.regole.giveBall(p); };
  window.__tieni(); for (let i = 0; i < 150; i++) { window.__tieni(); window.__salta(1); }
  Object.assign(H.ball, { kind: null, shooter: null, afterShot: false, inRete: false });
}, stile);
// una foto dalla tela con la camera data (pos, look, fov in coordinate del tiratore: avanti = verso la porta, fianco = verso la camera)
const foto = cam => pg.evaluate(cam => {
  const H = window.__pallanuoto, A = H.teams[0], p = A.players[4], d = A.dir, gx = 12.5 * d;
  const mondo = ([av, y, fi], base) => [base[0] + d * av, y, base[2] + fi];
  const gk = H.teams[1].players[0], base = cam.portiere ? [gk.x, 0, gk.z] : [p.x, 0, p.z];
  // la camera si aggiorna nel fotogramma (render.js): un fotogramma in più, con il tiratore tenuto fermo
  H.vista = { pos: mondo(cam.pos, base), look: mondo(cam.look, base), fov: cam.fov }; window.__tieni(); window.__salta(1);
  // i dischi con il numero sopra le teste coprirebbero la mano e la palla da vicino: spenti solo per la foto, come nel replay
  const numeri = H.allPlayers.map(q => q.mesh?.spr?.visible); for (const q of H.allPlayers) if (q.mesh?.spr) q.mesh.spr.visible = false;
  H.__ridisegna(); const url = H.renderer.domElement.toDataURL('image/jpeg', 0.9); H.vista = null;
  H.allPlayers.forEach((q, i) => { if (q.mesh?.spr) q.mesh.spr.visible = numeri[i]; });
  window.__testaPortiere = +(gk.giuntiVista.head[1] * 1.1).toFixed(3); window.__saltoPortiere = gk.saltoFinta > -9 ? +(H.game.time - gk.saltoFinta).toFixed(2) : null;
  return url.split(',')[1];
}, cam);
const VICINO = { pos: [-0.55, 1.1, 3.1], look: [0.1, 0.62, 0], fov: 38 };
const LARGO = { portiere: true, pos: [-3.6, 1.15, 2.6], look: [0, 0.55, 0], fov: 40 };      // il portiere, dal lato del tiratore
const MANO = { pos: [0.1, 1.0, 1.9], look: [-0.05, 0.85, 0], fov: 40 };
const DIETRO = { pos: [-2.1, 1.2, 0.25], look: [0.4, 0.8, 0], fov: 34 };
const righe = [];

// 1-2. dietro la testa: finta nella carica del computer, sei momenti della stessa azione
{
  await prepara('dietro');
  const momenti = ['inizio', 'braccio carico', 'palla avanti', 'palla quasi ferma', 'carica del tiro', 'rilascio'];
  const vicino = [], largo = [];
  const ok = await pg.evaluate(() => {
    const H = window.__pallanuoto, p = H.teams[0].players[4];
    p.motivoTiro = 'pazienza'; window.__rndFisso = 0.01; H.prova.aiShoot(p, 0.8, false);      // quota della finta e portiere che abbocca
    const a = window.__combo = p.act; return a?.kind === 'fake' && a.combo ? true : 'nessuna finta nella carica';
  });
  if (ok !== true) { console.log(ok); process.exit(1); }
  for (let k = 0; k < momenti.length; k++) {
    await pg.evaluate(k => {
      const H = window.__pallanuoto, p = H.teams[0].players[4], a = window.__combo;
      const fine = [0.03, a.wind, a.wind + a.frusta, a.wind + a.frusta + a.ferma * 0.9];
      for (let i = 0; i < 200; i++) {
        if (k < 4 && p.act === a && a.t >= fine[k] - 1e-6) break;
        if (k === 4 && p.act && p.act !== a && p.act.t >= p.act.wind * 0.6) break;
        if (k === 5 && H.ball.state === 'flight') break;
        window.__tieni(); if (a.done) window.__rndFisso = undefined;
        window.__salta(1);
      }
    }, k);
    vicino.push(await foto(VICINO)); largo.push(await foto(LARGO));
    console.log(`${momenti[k]}: testa del portiere ${await pg.evaluate(() => window.__testaPortiere)} m, dal salto ${await pg.evaluate(() => window.__saltoPortiere)} s`);
  }
  await pg.evaluate(() => { window.__rndFisso = undefined; });
  righe.push({ titolo: 'Dietro la testa: finta nella carica del computer', nomi: momenti, foto: vicino });
  righe.push({ titolo: 'Dietro la testa: il portiere abbocca e salta, il tiro parte mentre ricade', nomi: momenti, foto: largo });
}
// 3. solo polso: braccio teso, gira il polso
{
  const momenti = ['braccio carico', 'polso avanti', 'palmo in giù', 'ritorno', 'palmo al cielo', 'fine'];
  const fotoM = [];
  for (let k = 0; k < momenti.length; k++) {
    await prepara('polsoTeso');
    await pg.evaluate(k => {
      const H = window.__pallanuoto, p = H.teams[0].players[4];
      H.prova.startAct(p, 'fake', 0.16, () => {}); p.fintaLatoGesto = 0; const a = p.act;
      const quando = [a.wind, a.wind + a.frusta * 0.5, a.wind + a.frusta, a.wind + a.frusta + a.recupero * 0.35, a.wind + a.frusta + a.recupero * 0.7, a.wind + a.frusta + a.recupero - 0.02][k];
      for (let i = 0; i < 120 && a.t < quando - 1e-6; i++) { window.__tieni(); p.act = a; window.__salta(1); }
    }, k);
    fotoM.push(await foto(MANO));
  }
  righe.push({ titolo: 'Solo polso: braccio teso, si muove solo il polso', nomi: momenti, foto: fotoM });
}
// 4. mista (due finte di fila), larga, a raffica: culmine dell'accenno
{
  const casi = [['mista', 0, 'mista, prima: larga, braccio teso', DIETRO], ['mista', 1, 'mista, dopo: stretta, braccio piegato', DIETRO], ['mista', 0, 'mista, prima (di lato)', VICINO], ['mista', 1, 'mista, dopo (di lato)', VICINO],
    ['larga', 0, 'larga: da sinistra a destra, teso', DIETRO], ['raffica', 0, 'a raffica: stretta, braccio piegato', VICINO]];
  const fotoM = [];
  for (const [stile, n, , cam] of casi) {
    await prepara(stile);
    await pg.evaluate(n => {
      const H = window.__pallanuoto, p = H.teams[0].players[4];
      p.fakeCount = 1; p.mistaLarga = false;      // mista: la prima del foglio è la larga (nel gioco la prima del possesso è a caso)
      for (let k = 0; k <= n; k++) {
        H.prova.startAct(p, 'fake', 0.16, () => {}); const a = p.act;
        if (k < n) { p.fakeCount = (p.fakeCount || 0) + 1; for (let i = 0; i < 120 && p.act === a; i++) { window.__tieni(); window.__salta(1); } p.act = null; continue; }
        for (let i = 0; i < 120 && a.t < a.wind + a.frusta - 1e-6; i++) { window.__tieni(); p.act = a; window.__salta(1); }
      }
    }, n);
    fotoM.push(await foto(cam));
  }
  righe.push({ titolo: 'Mista, larga e a raffica al culmine dell\'accenno', nomi: casi.map(c => c[2]), foto: fotoM });
}

const pf = await browser.newPage({ viewport: { width: 1500, height: 400 } });
await pf.setContent(`<body style="margin:0;background:#111;color:#fff;font:600 13px system-ui">${righe.map(r => `<div style="padding:6px 6px 3px;font-size:15px">${r.titolo}</div>
  <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:3px">${r.foto.map((s, i) => `<div style="position:relative"><img style="width:100%;display:block" src="data:image/jpeg;base64,${s}"><b style="position:absolute;left:5px;top:4px;text-shadow:0 1px 3px #000">${r.nomi[i]}</b></div>`).join('')}</div>`).join('')}</body>`);
await pf.screenshot({ path: USCITA, fullPage: true, type: 'jpeg', quality: 82 });
if (errori.length) console.log('errori: ' + errori.slice(0, 2).join(' | '));
await browser.close(); await new Promise(r => server.httpServer.close(r));
console.log('foglio: ' + USCITA);
