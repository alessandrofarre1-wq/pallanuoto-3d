// v2.15, il rilancio del portiere (video del portiere di Ale, fra 32,3 e 33,5 s: chi rilancia lungo esce dall'acqua fino al costume, porta la palla indietro a
// braccio quasi teso, lancia nel punto più alto e ridiscende piano). Prima il portiere passava restando basso, con il bacino a 42 cm sotto il pelo dell'acqua
// e la palla sopra la testa. Qui, sul corpo disegnato nel gioco vero: nel passaggio lungo il corpo sale e arriva in alto al lancio, la palla va più indietro
// e resta sopra la spalla, ginocchia e piedi restano sott'acqua, niente salti né salendo né scendendo né se il gesto viene interrotto; nel passaggio corto
// resta basso come prima; la palla parte nello stesso istante in tutti i casi (il gesto del gioco non cambia). Che la partita sia identica (solo disegno) lo
// dice `npm run aspetto` con --confronta.
// Uso: npm run rilancio-portiere (legge src: non serve la build)
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = await createServer({ root, logLevel: 'warn', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let misure;
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 400 } }); page.setDefaultTimeout(500000);
  const errori = []; page.on('pageerror', e => errori.push(e.message));
  await page.addInitScript(() => {
    let seed = 21; window.__rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed + .5) / 4294967296; };
    window.__ritmo = 1; let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; }; window.__passo = () => { now += 1000 / 60; window.__raf(now); };
  });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(() => window.__pallanuoto?.modelloPronto && window.__raf, null, { polling: 100, timeout: 60000 });
  misure = await page.evaluate(async () => {
    const H = window.__pallanuoto, G = H.game, B = H.ball, R = H.regole; H.renderer.render = () => {};
    H.scegliSquadre('ITA', 'HUN'); H.imposta('len', '480'); document.getElementById('goBtn').click();
    for (let i = 0; i < 300; i++) window.__passo();
    const Tiri = await import('/src/tiri.js'), out = {};
    const scene = { lungo: { metri: 13 }, medio: { metri: 8 }, corto: { metri: 5 }, mancino: { metri: 13, mano: 'S' }, umano: { metri: 12, squadra: 0 }, interrotto: { metri: 13, ferma: 8, squadra: 0 } };      // il portiere di chi gioca non passa da solo: interrotto il gesto, la palla gli resta in mano
    for (const [nome, S] of Object.entries(scene)) {
      const T = H.teams[S.squadra ?? 1], k = T.players.find(p => p.isGK), m = T.players.find(p => !p.isGK && !p.excluded), mano = k.mano;
      Object.assign(G, { penalty: null, after: null, state: 'play', possTeam: T, shot: 25, clock: 200, sfida: null }); H.fight.active = false;
      k.mano = S.mano || 'D'; k.act = null; B.state = 'held'; R.giveBall(k);
      // fermo con la palla in mano
      for (let f = 0; f < 45; f++) { if (G.state !== 'play') G.state = 'play'; if (B.holder !== k) { B.state = 'held'; R.giveBall(k); } k.act = null; G.shot = 25; window.__passo(); H.replay.interrompiReplay(); }
      m.x = k.x + T.dir * S.metri * 0.94; m.z = k.z + S.metri * 0.34; m.vx = m.vz = 0;
      const ux = (m.x - k.x) / S.metri, uz = (m.z - k.z) / S.metri;
      Tiri.startAct(k, 'pass', 0.15, () => Tiri.doPass(k, m), [m.x, m.z]);
      const O = k.mesh.corpo.ossa, V = O.bacino.position.constructor, w = o => o.getWorldPosition(new V()), s = k.mano === 'S' ? 'S' : 'D', righe = [];
      let via = -1;
      for (let f = 0; f < 80; f++) {
        if (G.state !== 'play') G.state = 'play';
        if (S.ferma === f) k.act = null;
        G.shot = 25; window.__passo(); H.replay.interrompiReplay();
        if (via < 0 && B.holder !== k) via = f;
        k.mesh.g.updateWorldMatrix(true, true);
        const ba = w(O.bacino), sp = w(O['brac' + s]), ma = w(O['mano' + s]), te = w(O.testa);
        righe.push({ gesto: k.act?.kind === 'pass', quota: k.rilancioVista?.v || 0, bacino: ba.y, testa: te.y, spalla: sp.y, mano: ma.y, indietro: (ma.x - sp.x) * ux + (ma.z - sp.z) * uz, braccio: ma.distanceTo(sp),
          ginocchio: Math.max(w(O.gambaD).y, w(O.gambaS).y), piede: Math.max(w(O.piedeD).y, w(O.piedeS).y) });
      }
      out[nome] = { righe, via, velocita: via >= 0 ? Math.hypot(B.vx, B.vy, B.vz) : 0 };
      k.mano = mano;
      for (let i = 0; i < 90; i++) { window.__passo(); H.replay.interrompiReplay(); }
    }
    return out;
  });
  assert.deepEqual(errori, [], 'nessun errore in pagina');
} finally { await browser.close(); await server.close(); }

const max = (r, k, da = 0, a = 1e9) => Math.max(...r.filter((_, i) => i >= da && i <= a).map(x => x[k])), min = (r, k, da = 0, a = 1e9) => Math.min(...r.filter((_, i) => i >= da && i <= a).map(x => x[k]));
const passo = (r, k) => Math.max(...r.slice(1).map((x, i) => Math.abs(x[k] - r[i][k])));
const n = v => v.toFixed(2);
for (const [nome, { righe: r, via }] of Object.entries(misure))
  console.log(`${nome}: palla via al fotogramma ${via}; bacino da ${n(r[0].bacino)} a ${n(max(r, 'bacino', 0, 30))} m, testa +${n(max(r, 'testa', 0, 30) - r[0].testa)} m; mano più indietro ${n(min(r, 'indietro', 0, 12))} m, braccio fino a ${n(max(r, 'braccio', 0, 12))} m; ginocchio ${n(max(r, 'ginocchio', 0, 45))}, piede ${n(max(r, 'piede', 0, 45))}; passo del bacino ${(passo(r.slice(0, 46), 'bacino') * 60).toFixed(1)} m/s`);

const { lungo, medio, corto, mancino, umano, interrotto } = misure;
// il gesto del gioco è lo stesso: la palla parte nello stesso istante, con o senza salita
for (const [nome, S] of Object.entries({ lungo, medio, corto, mancino, umano })) assert.equal(S.via, corto.via, `${nome}: la palla parte nello stesso istante del passaggio corto`);
assert.ok(corto.via >= 12 && corto.via <= 16, `la palla parte dopo circa un quarto di secondo (${corto.via})`);
for (const [nome, S] of Object.entries({ lungo, mancino, umano })) {
  const r = S.righe, v = S.via;
  assert.ok(r[0].bacino < -0.36, `${nome}: prima del lancio il portiere è basso (${n(r[0].bacino)})`);
  assert.ok(max(r, 'bacino', 0, 30) > -0.27 && max(r, 'bacino', 0, 30) < -0.08, `${nome}: il portiere esce dall'acqua fino al costume (${n(max(r, 'bacino', 0, 30))})`);
  assert.ok(max(r, 'testa', 0, 30) - r[0].testa > 0.15, `${nome}: la testa sale con il corpo (${n(max(r, 'testa', 0, 30) - r[0].testa)})`);
  assert.ok(r[v].quota > 0.97, `${nome}: al lancio è nel punto più alto (${n(r[v].quota)})`);
  assert.ok(max(r, 'bacino', 0, 30) - r[v].bacino < 0.04, `${nome}: il bacino al lancio è al massimo (${n(r[v].bacino)})`);
  assert.ok(min(r, 'indietro', 0, 12) < min(corto.righe, 'indietro', 0, 12) - 0.03, `${nome}: la palla va più indietro che nel passaggio corto (${n(min(r, 'indietro', 0, 12))} contro ${n(min(corto.righe, 'indietro', 0, 12))})`);
  assert.ok(max(r, 'braccio', 3, 9) > max(corto.righe, 'braccio', 3, 9) + 0.02, `${nome}: il braccio si distende indietro (${n(max(r, 'braccio', 3, 9))} contro ${n(max(corto.righe, 'braccio', 3, 9))})`);
  for (let f = 0; f <= v; f++) assert.ok(r[f].mano - r[f].spalla > 0.08, `${nome}: fino al lancio la mano con la palla resta sopra la spalla (fotogramma ${f}: ${n(r[f].mano - r[f].spalla)})`);
  assert.ok(r[v + 45].quota === 0, `${nome}: tre quarti di secondo dopo il lancio è tornato giù`);
  for (let f = v + 3; f < v + 40; f++) assert.ok(r[f].quota <= r[f - 1].quota + 1e-9, `${nome}: dopo il lancio scende soltanto`);
}
// quota secondo la lunghezza del passaggio
assert.ok(corto.righe.every(x => x.quota === 0) && max(corto.righe, 'bacino', 0, 30) < -0.36, `passaggio corto: il portiere resta basso (${n(max(corto.righe, 'bacino', 0, 30))})`);
assert.ok(max(medio.righe, 'quota') > 0.3 && max(medio.righe, 'quota') < 0.7, `passaggio medio: sale a metà (${n(max(medio.righe, 'quota'))})`);
// niente salti e gambe sempre sott'acqua, in tutti i casi
for (const [nome, S] of Object.entries(misure)) {
  const r = S.righe.slice(0, 46);
  assert.ok(passo(r, 'bacino') < 0.04, `${nome}: il bacino non fa salti (${(passo(r, 'bacino') * 60).toFixed(1)} m/s)`);
  assert.ok(passo(r, 'testa') < 0.045, `${nome}: la testa non fa salti (${(passo(r, 'testa') * 60).toFixed(1)} m/s)`);
  assert.ok(max(r, 'ginocchio') < -0.30 && max(r, 'piede') < -0.50, `${nome}: ginocchia e piedi restano sott'acqua (${n(max(r, 'ginocchio'))}, ${n(max(r, 'piede'))})`);
}
// gesto interrotto: la palla non parte e si scende da dove si è
{ const r = interrotto.righe;
  assert.equal(interrotto.via, -1, 'gesto interrotto: la palla resta in mano');
  assert.ok(r[8].quota > 0.3, `gesto interrotto: stava salendo (${n(r[8].quota)})`);
  for (let f = 10; f < 60; f++) assert.ok(r[f].quota <= r[f - 1].quota + 1e-9, 'gesto interrotto: da lì scende soltanto');
  assert.ok(r[55].quota === 0, 'gesto interrotto: torna giù'); }
console.log('✓ il portiere che rilancia lungo esce dall\'acqua fino al costume, porta la palla indietro, lancia in alto e ridiscende senza salti; corto resta basso');
