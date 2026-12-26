// v2.05: la palla tenuta in mano non «finta» da sola. Ale, dal video del 26/12: «a volte i giocatori fintano a metà campo senza motivo»;
// «a 40 secondi dalla partenza del video un giocatore finta portando la palla davanti alla testa ma non ha alcun senso».
// Non erano finte del gioco: era il disegno di chi avanza con la palla in mano (grafica/palla-video.js, movimento «avanza» della v1.92), che
// fa andare e venire la palla di 30-50 cm ogni mezzo secondo, all'altezza del viso, ovunque e anche con un avversario a un braccio.
// Ora il braccio della palla fa quel movimento solo dove una finta avrebbe un motivo (finta-motivo.js): altrove la palla resta tenuta o
// protetta, mentre gambe, busto e mano libera avanzano come nel video.
// 1. Libero a 6,5 m dalla porta: la palla va e viene come nel video (v1.92, resta).
// 2. A metà campo (11 m) e fino a poco più di 8 m: la palla resta alta e ferma, le gambe fanno la forbice del video.
// 3. Con un difensore a 1 m alle spalle (il caso del secondo 40) o davanti: palla ferma, alta, dalla parte opposta a lui.
// 4. Passando la linea degli 8 m il braccio cambia senza scatti.
// 5. Chi è comandato dal giocatore finta ancora dove vuole, anche a metà campo.
// Uso: node tests/avanza-palla-v205.mjs [--no-build] [--dist=<build>]
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = k => process.argv.find(x => x.startsWith('--' + k + '='))?.slice(k.length + 3);
const dist = arg('dist');
if (!dist && !process.argv.includes('--no-build')) await build({ root: ROOT, logLevel: 'warn' });
const server = await preview({ root: ROOT, logLevel: 'warn', build: dist ? { outDir: path.resolve(ROOT, dist) } : {}, preview: { port: 0, host: '127.0.0.1' } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errori = [];
try {
  const pg = await browser.newPage({ viewport: { width: 844, height: 390 } });
  pg.on('pageerror', e => errori.push(e.message));
  await pg.addInitScript(() => {
    let a = 203; window.__rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
    window.__salta = n => { const R = window.__pallanuoto.renderer, d = R.render; R.render = () => {}; for (let i = 0; i < n; i++) { now += 1000 / 60; window.__raf(now); } R.render = d; };
  });
  await pg.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 60000, polling: 100 });
  await pg.evaluate(() => { const H = window.__pallanuoto; H.scegliSquadre('ITA', 'HUN'); H.imposta('len', '480'); document.getElementById('goBtn').click(); H.game.autoplay = true; for (const t of H.teams) t.human = false; window.__salta(240); });

  // Chi ha la palla a «d» m dalla porta, di fronte, che avanza a «va» m/s dal fotogramma 40 (è il giocatore comandato, senza tasti premuti, così
  // resta dove lo mette la prova: il disegno è lo stesso per tutti); gli altri lontani; il difensore, se c'è, resta a «dif» = [avanti verso la
  // porta, di fianco] m da lui. Misure dal fotogramma 100: palla disegnata rispetto alla testa disegnata.
  const caso = c => pg.evaluate(c => {
    const H = window.__pallanuoto, g = H.game, A = H.teams[0], D = H.teams[1], B = H.ball, d = A.dir, gx = 12.5 * d;
    const p = A.players[4], m = D.players[1], O = p.mesh.corpo.ossa, V3 = O.testa.position.constructor, pos = o => o.getWorldPosition(new V3());
    H.replay?.interrompiReplay?.(); g.autoplay = false; A.human = true; D.human = false;
    Object.assign(g, { state: 'play', after: null, penalty: null, shot: 20, possTeam: A, possT: g.time }); H.fight.active = false; A.contro = D.contro = null;
    for (const q of H.allPlayers) Object.assign(q, { act: null, charging: false, chargeT: 0, girata: null, scarto: null, cut: null, stunUntil: 0, excluded: false, uscendo: false, vx: 0, vz: 0, oriz: 0, sta: 1, ricevutoPassaggio: null, fakeCount: 0, fintaPronto: 0, pressatoUntil: 0, freeThrow: false, tackleCD: 99, colpi: [] });
    const X = gx - d * c.d, Z = 0; p.mano = 'D';
    const via = f => { let i = 0;
      for (const q of H.allPlayers) if (q !== p && q !== m) { q.x = -d * (4 + (i % 6) * 1.4); q.z = i < 6 ? -8.6 : 8.6; q.vx = q.vz = 0; q.act = null; q.decideT = 9; i++; }
      Object.assign(p, { x: X + d * c.va * Math.max(0, f - 40) / 60, z: Z, vx: f >= 40 ? c.va * d : 0, vz: 0, fx: d, fz: 0, decideT: 9, reazioneT: 9, oriz: 0 });
      const ax = gx - p.x, az = -p.z, l = Math.hypot(ax, az);
      if (c.dif) Object.assign(m, { x: p.x + (ax / l) * c.dif[0] - (az / l) * c.dif[1], z: p.z + (az / l) * c.dif[0] + (ax / l) * c.dif[1], vx: 0, vz: 0, decideT: 9, tackleCD: 99, colpi: [], act: null, stunUntil: g.time + 9 });
      else Object.assign(m, { x: X + d * 9, z: -8, vx: 0, vz: 0, decideT: 9 }); };
    via(0); H.regole.giveBall(p); H.__setCtrl(p);
    const av = [], su = [], oltre = [], piede = [[], [], []]; let salto = 0, prima = null, avanti = 0, gesti = 0, persa = false;
    for (let f = 0; f < (c.fotogrammi || 220); f++) {
      via(f); g.shot = 20; if (g.state !== 'play') g.state = 'play'; H.__setCtrl(p);
      window.__salta(1); H.replay?.interrompiReplay?.();
      if (B.holder !== p) { persa = true; break; }
      if (p.act) gesti++;
      if (f < 100) continue;
      p.mesh.g.updateWorldMatrix(true, true);
      const t = pos(O.testa), w = p.ballVistaW, s = p.mesh.corpo.pallaVideo, b = pos(O.bacino), gira = p.mesh.g.getWorldQuaternion(new p.mesh.g.quaternion.constructor()).invert();
      av.push((w[0] - t.x) * p.fx + (w[2] - t.z) * p.fz); su.push(w[1] - t.y); avanti = Math.max(avanti, s.avanti);
      if (c.dif) oltre.push(Math.hypot(w[0] - m.x, w[2] - m.z) - Math.hypot(t.x - m.x, t.z - m.z));
      const mano = pos(O.manoD).sub(b).applyQuaternion(gira), pd = pos(O.piedeD).sub(b).applyQuaternion(gira); piede[0].push(pd.x); piede[1].push(pd.y); piede[2].push(pd.z);
      if (prima) salto = Math.max(salto, mano.distanceTo(prima)); prima = mano;
    }
    // culmini: la palla va avanti di almeno 8 cm e torna
    let culmini = 0; { let minimo = av[0], sale = false, cima = 0;
      for (let i = 1; i < av.length; i++) { if (!sale) { if (av[i] < minimo) minimo = av[i]; if (av[i] > minimo + 0.08) { sale = true; cima = av[i]; } } else { if (av[i] > cima) cima = av[i]; if (av[i] < cima - 0.08) { culmini++; sale = false; minimo = av[i]; } } } }
    const min = a => Math.min(...a), max = a => Math.max(...a);
    A.human = false; g.autoplay = true;
    return { nome: c.nome, corsa: max(av) - min(av), culmini, bassa: min(su), avanti, salto, gesti, persa, oltre: oltre.length ? min(oltre) : null, gambe: max(piede.map(a => max(a) - min(a))), fine: Math.hypot(12.5 - Math.abs(p.x), p.z) };
  }, c);
  const cm = x => (x * 100).toFixed(0);
  const righe = [];
  for (const c of [
    { nome: 'libero a 6,5 m dalla porta', d: 6.5, va: 0.55, dif: null, libera: true },
    { nome: 'libero a metà campo (11 m)', d: 11, va: 0.55, dif: null },
    { nome: 'libero fra 10 e 8,4 m', d: 10, va: 0.55, dif: null },
    { nome: 'difensore a 1 m alle spalle (secondo 40 del video)', d: 6.5, va: 0.55, dif: [-1, 0] },
    { nome: 'difensore a 1 m davanti', d: 6.5, va: 0.55, dif: [1, 0] },
    { nome: 'da 9,2 m passa la linea degli 8 m', d: 9.2, va: 0.55, dif: null, fotogrammi: 330, passa: true },
  ]) {
    const r = await caso(c); righe.push(r);
    console.log(`${r.nome}: la palla va e viene ${r.culmini} volte, corsa ${cm(r.corsa)} cm, mai sotto ${cm(r.bassa)} cm sopra la testa${r.oltre !== null ? `, ${cm(r.oltre)} cm più lontana dal difensore della testa` : ''}; gambe ${cm(r.gambe)} cm, mano al massimo ${cm(r.salto)} cm in un fotogramma`);
    assert.ok(!r.persa && r.gesti === 0, r.nome + ': tiene la palla senza gesti (non è una finta del gioco)');
    assert.equal(r.avanti, 1, r.nome + ': il movimento di chi avanza arriva tutto');
    assert.ok(r.gambe > 0.25, r.nome + ': le gambe fanno la forbice del video');
    assert.ok(r.salto < 0.18, r.nome + ': niente scatti della mano');
    if (c.libera) assert.ok(r.culmini >= 2 && r.corsa > 0.2, r.nome + ': dove una finta ha un motivo la palla va e viene come nel video (v1.92)');
    else if (c.passa) { assert.ok(r.fine < 8 && r.culmini >= 1, r.nome + `: arrivato a ${r.fine.toFixed(1)} m la palla ricomincia ad andare e venire`); }
    else {
      assert.equal(r.culmini, 0, r.nome + ': la palla non va e viene');
      assert.ok(r.corsa < 0.1, r.nome + ': la palla resta ferma rispetto alla testa');
      assert.ok(r.bassa > 0.3, r.nome + ': la palla resta alta, non scende davanti al viso');
      if (c.dif) assert.ok(r.oltre > 0.25, r.nome + ': la palla sta dalla parte opposta al difensore');
    }
  }

  // 5. chi è comandato dal giocatore finta dove vuole: a metà campo, TIRO tenuto
  const umano = await pg.evaluate(() => {
    const H = window.__pallanuoto, g = H.game, A = H.teams[0], D = H.teams[1], d = A.dir, p = A.players[4];
    H.replay?.interrompiReplay?.(); Object.assign(g, { state: 'play', after: null, autoplay: false, penalty: null, shot: 26, clock: 150 }); H.fight.active = false; A.human = true; D.human = false;
    let k = 0; for (const q of H.allPlayers) Object.assign(q, { act: null, excluded: false, uscendo: false, charging: false, chargeT: 0, stunUntil: g.time + 99, vx: 0, vz: 0, oriz: 0, freeThrow: false, pressatoUntil: 0, fakeCount: 0, fintaPronto: 0 });
    for (const q of H.allPlayers) if (!q.isGK) { q.x = -d * (2 + 0.8 * k); q.z = (k++ % 2 ? 1 : -1) * 6; }
    Object.assign(p, { x: 1.5 * d, z: 0, fx: d, fz: 0, stunUntil: 0 }); H.regole.giveBall(p); H.__setCtrl(p); H.ball.holdTime = 1; g.possT = g.time - 9; window.__salta(20);
    const tasto = (tipo, code) => dispatchEvent(new KeyboardEvent(tipo, { code, bubbles: true }));
    let i = 0; tasto('keydown', 'Space'); while (p.act?.kind !== 'fake' && i++ < 90) window.__salta(1);
    const out = { finta: p.act?.kind === 'fake', dopo: i / 60, porta: 12.5 - Math.abs(p.x) }; tasto('keyup', 'Space'); window.__salta(60); A.human = false; g.autoplay = true; return out;
  });
  console.log(`comandato dal giocatore a ${umano.porta.toFixed(1)} m dalla porta, TIRO tenuto: ${umano.finta ? `finta dopo ${umano.dopo.toFixed(2)} s` : 'nessuna finta'}`);
  assert.ok(umano.finta, 'chi è comandato dal giocatore finta anche a metà campo: la regola vale solo per il computer');
} finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
assert.deepEqual(errori, []);
console.log('PASS la palla tenuta non finta da sola');
