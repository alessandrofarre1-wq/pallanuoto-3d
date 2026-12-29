// v2.14, le gambe lavorano mentre si finta (video di Ale delle finte fatte spostandosi nelle quattro direzioni: corpo dritto e alto, gambe che girano sempre,
// più svelte mentre si finta). Prima, tenendo TIRO, le gambe restavano ferme nella posa registrata del tiro: 2 cm di movimento in più di un secondo, da fermi
// e spostandosi. Qui, sul corpo disegnato nel gioco vero: da fermo e spostandosi avanti, indietro e di lato le ginocchia e i piedi si muovono, restano sempre
// sott'acqua come nelle altre pose del tiro, non fanno scatti né quando si comincia a tenere TIRO né al rilascio, e il tiro parte lo stesso. Che la
// partita sia identica (solo disegno) lo dice `npm run aspetto` con --confronta.
// Uso: npm run gambe-carica (legge src: non serve la build)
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
    for (let i = 0; i < 240; i++) window.__passo();
    const St = await import('/src/stato.js'), In = await import('/src/input.js');
    const [A] = H.teams, d = A.dir, gx = 12.5 * d, c = A.players[4], out = {};
    // in acqua solo lui e i portieri
    const via = () => { let i = 0; for (const p of H.allPlayers) if (p !== c && !p.isGK) { p.x = -d * (4 + (i % 6) * 1.4); p.z = i < 6 ? -8.6 : 8.6; p.vx = p.vz = 0; p.act = null; p.cut = null; i++; } };
    const passo = () => { via(); G.shot = 25; window.__passo(); H.replay.interrompiReplay(); };
    const scene = { fermo: {}, avanti: { tasto: d > 0 ? 'ArrowRight' : 'ArrowLeft' }, indietro: { tasto: d > 0 ? 'ArrowLeft' : 'ArrowRight' }, lato: { tasto: 'ArrowUp' }, braccio: { tasto: d > 0 ? 'ArrowDown' : 'ArrowUp' }, mancinoIndietro: { tasto: d > 0 ? 'ArrowLeft' : 'ArrowRight', mano: 'S' }, mancino: { tasto: 'ArrowDown', mano: 'S' }, rilascio: { rilascia: 66 } };
    for (const [nome, S] of Object.entries(scene)) {
      for (const k of Object.keys(In.keys)) In.keys[k] = false;
      Object.assign(G, { penalty: null, after: null, state: 'play', possTeam: A, shot: 25, clock: 200, sfida: null }); H.fight.active = false;
      Object.assign(c, { x: gx - d * 7, z: 0, fx: d, fz: 0, vx: 0, vz: 0, oriz: 0, act: null, cut: null, charging: false, chargeT: 0, target: null, mano: S.mano || 'D' }); R.giveBall(c); St.setCtrl(c);
      for (let i = 0; i < 50; i++) { if (G.state !== 'play') G.state = 'play'; passo(); }
      const O = c.mesh.corpo.ossa, V = O.bacino.position.constructor, w = o => o.getWorldPosition(new V()), x0 = c.x, z0 = c.z;
      const m = out[nome] = { ginocchio: [0, 0], piede: [0, 0], ginY: -9, pieY: -9, ginInizio: -9, pieInizio: -9, ginTiro: -9, pieTiro: -9, piedeV: 0, piedeVRilascio: 0, finte: 0, volo: -1, dietro: [], lunga: [], fianco: [] };
      const corsa = { D: [9, -9, 9, -9], S: [9, -9, 9, -9] }; let prec = null, atto = null;
      In.keys.KeyK = true; if (S.tasto) In.keys[S.tasto] = true;
      for (let f = 0; f <= 110; f++) {
        if (f === S.rilascia) In.keys.KeyK = false;
        if (G.state !== 'play' && m.volo < 0) G.state = 'play';
        passo();
        if (m.volo < 0 && B.state === 'flight' && B.shooter === c) m.volo = f;
        if (c.act && c.act !== atto && c.act.kind === 'fake') m.finte++; atto = c.act;
        c.mesh.g.updateWorldMatrix(true, true);
        const ba = w(O.bacino), q = { D: [w(O.gambaD), w(O.piedeD)], S: [w(O.gambaS), w(O.piedeS)] };
        for (const l of ['D', 'S']) {
          const [gi, pi] = q[l];
          // nel primo terzo di secondo le gambe sono ancora quelle di chi tiene la palla (dove erano già); poi valgono i limiti delle pose del tiro
          if (f < 20) { m.ginInizio = Math.max(m.ginInizio, gi.y); m.pieInizio = Math.max(m.pieInizio, pi.y); } else if (S.rilascia !== undefined && f >= S.rilascia) { m.ginTiro = Math.max(m.ginTiro, gi.y); m.pieTiro = Math.max(m.pieTiro, pi.y); } else { m.ginY = Math.max(m.ginY, gi.y); m.pieY = Math.max(m.pieY, pi.y); }
          // quanto lavorano: da quando la posa della carica è entrata (0,5 s) a quando parte il tiro
          if (f >= 30 && (S.rilascia === undefined || f < S.rilascia)) { const k = corsa[l]; k[0] = Math.min(k[0], gi.y - ba.y); k[1] = Math.max(k[1], gi.y - ba.y); k[2] = Math.min(k[2], pi.y - ba.y); k[3] = Math.max(k[3], pi.y - ba.y); }
          // velocità del piede rispetto al bacino (il corpo intanto si sposta e sale e scende con le finte)
          if (prec) { const v = Math.hypot(pi.x - ba.x - prec[l].x, pi.y - ba.y - prec[l].y, pi.z - ba.z - prec[l].z) * 60; if (S.rilascia !== undefined && f >= S.rilascia) m.piedeVRilascio = Math.max(m.piedeVRilascio, v); else m.piedeV = Math.max(m.piedeV, v); }
        }
        // v2.48: la gamba dalla parte del braccio che tira (dietro): di quanti gradi va indietro e quanto è lunga; i due piedi, di quanto stanno da quella parte
        if (f >= 40 && (S.rilascia === undefined || f < S.rilascia)) {
          const l = S.mano || 'D', k = l === 'S' ? -1 : 1, anca = w(O['coscia' + l]), g = q[l][1].clone().sub(anca);
          m.dietro.push(Math.atan2(-g.x * d, -g.y) * 57.3); m.lunga.push(g.length()); m.fianco.push(((q.D[1].z + q.S[1].z) / 2 - ba.z) * d * k);
        }
        prec = { D: q.D[1].clone().sub(ba), S: q.S[1].clone().sub(ba) };
        if (m.volo >= 0 && f > m.volo + 30) break;
      }
      m.ginocchio = [corsa.D[1] - corsa.D[0], corsa.S[1] - corsa.S[0]]; m.piede = [corsa.D[3] - corsa.D[2], corsa.S[3] - corsa.S[2]];
      m.spostato = Math.hypot(c.x - x0, c.z - z0);
    }
    return out;
  });
  assert.deepEqual(errori, [], 'nessun errore nella pagina');
  await page.close();
} finally { await browser.close(); await server.close(); }

const n = (v, c = 2) => Number(v).toFixed(c), media = v => v.reduce((a, b) => a + b, 0) / v.length;
for (const [nome, m] of Object.entries(misure)) {
  console.log(`${nome}: ginocchia ${m.ginocchio.map(v => n(v)).join(' e ')} m, piedi ${m.piede.map(v => n(v)).join(' e ')} m di corsa in alto; ginocchio più alto ${n(m.ginY)} m, piede ${n(m.pieY)} m (all’inizio ${n(m.ginInizio)} e ${n(m.pieInizio)}); piede più veloce ${n(m.piedeV, 1)} m/s${m.volo >= 0 ? ` (al rilascio ${n(m.piedeVRilascio, 1)})` : ''}; finte ${m.finte}; spostato ${n(m.spostato)} m${m.volo >= 0 ? `; nel tiro ginocchio ${n(m.ginTiro)} m e piede ${n(m.pieTiro)} m` : ''}`);
  console.log(`   gamba dietro ${n(media(m.dietro), 0)}° indietro, lunga ${n(media(m.lunga))} m; piedi ${n(media(m.fianco) * 100, 0)} cm dalla parte del braccio che tira`);
  if (nome !== 'rilascio') {
    // prima della v2.14: 0,00-0,02 m per ginocchia e piedi
    assert.ok(Math.min(...m.ginocchio) > 0.05 && Math.min(...m.piede) > 0.10, nome + ': le gambe lavorano mentre tiene TIRO');
    assert.ok(m.finte >= 2, nome + ': intanto fa le finte');
    assert.equal(m.volo, -1, nome + ': finché tiene TIRO non tira');
  }
  assert.ok(m.ginY < -0.30 && m.pieY < -0.50, nome + ': ginocchia e piedi sott’acqua come nelle altre pose del tiro');
  assert.ok(m.ginInizio < -0.25 && m.pieInizio < -0.40, nome + ': ginocchia e piedi sott’acqua anche mentre comincia');
  assert.ok(m.piedeV < 4.5, nome + ': nessuno scatto delle gambe mentre tiene TIRO');
}
assert.ok(misure.avanti.spostato > 0.3 && misure.indietro.spostato > 0.2 && misure.lato.spostato > 0.2 && misure.fermo.spostato < 0.05, 'si sposta con la levetta mentre finta, da fermo resta fermo');
// v2.48 (stesso video): andando indietro la gamba dietro è lunga e indietro e fa da appoggio (prima 18° e 0,43 m, uguale a chi sta fermo); andando dalla parte del
// braccio che tira le gambe vanno un po' da quella parte
for (const nome of ['indietro', 'mancinoIndietro']) assert.ok(Math.min(...misure[nome].dietro) > 15 && media(misure[nome].dietro) > 25 && media(misure[nome].lunga) > media(misure.fermo.lunga) + 0.05, nome + ': la gamba dietro è lunga, in basso e indietro');
assert.ok(media(misure.braccio.fianco) > media(misure.fermo.fianco) + 0.03, 'dalla parte del braccio che tira le gambe vanno da quella parte');
assert.ok(media(misure.avanti.dietro) > media(misure.fermo.dietro) + 5, 'andando avanti la gamba dietro spinge più indietro, a forbice');
assert.ok(misure.rilascio.volo > 66 && misure.rilascio.volo < 90, 'al rilascio il tiro parte come prima');
// il tiro del computer, che non passa dalla tenuta, muove i piedi fino a 7 m/s nella gambata
assert.ok(misure.rilascio.piedeVRilascio < 8, 'al rilascio le gambe tornano alla gambata del tiro senza scatti');
assert.ok(misure.rilascio.ginTiro < -0.30 && misure.rilascio.pieTiro < -0.50, 'nel tiro ginocchia e piedi restano sott’acqua come prima');
console.log('gambe nella carica v2.14: tutto a posto');
