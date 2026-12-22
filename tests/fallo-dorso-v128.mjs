// v1.28 (Ale: «quando un giocatore fa un fallo sistematicamente si gira a stile per allontanarsi da chi ha subito il fallo. Un
// giocatore vero si allontana in dorso seduto, anche perché non deve staccare gli occhi dalla palla»). Il marcatore di chi ha la palla
// commette il fallo: nel fischio e alla ripresa arretra verso il metro di distanza (come prima) guardando la palla, senza distendersi a stile libero, con il
// corpo disegnato nel dorso di attesa; non viene espulso per interferenza e chi ha subito il fallo batte.
// Uso: node tests/fallo-dorso-v128.mjs [--no-build] [--dist=cartella]
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = process.argv.find(a => a.startsWith('--dist='))?.slice(7);
if (!process.argv.includes('--no-build') && !DIST) await build({ root: ROOT, logLevel: 'warn' });
const server = await preview({ root: ROOT, logLevel: 'warn', build: { outDir: path.resolve(ROOT, DIST || 'dist') }, preview: { port: 0, host: '127.0.0.1' } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const pg = await browser.newPage({ viewport: { width: 844, height: 390 } });
  const errori = []; pg.on('pageerror', e => errori.push(e.message));
  await pg.addInitScript(() => {
    window.__ritmo=1; // v1.56: qui un fotogramma vale 1/60 di secondo di gioco; il ritmo vero lo misura `npm run ritmo`
    let a = 23; window.__rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
    window.__salta = n => { const R = window.__pallanuoto.renderer; const d = R.render; R.render = () => {}; for (let i = 0; i < n; i++) { now += 1000 / 60; window.__raf(now); } R.render = d; };
  });
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 60000, polling: 100 });
  await pg.evaluate(() => { const H = window.__pallanuoto; H.scegliSquadre('ITA', 'HUN'); H.imposta('len', '480'); document.getElementById('goBtn').click(); window.__salta(200); });
  const casi = [];
  for (const dir of [1, -1]) for (const [d0, z0] of [[7, 0], [6, 3.5]]) for (const comandato of [false, true]) {
    const r = await pg.evaluate(({ dir, d0, z0, comandato }) => {
      const H = window.__pallanuoto, g = H.game, B = H.ball, [noi, loro] = H.teams;
      H.replay?.interrompiReplay?.();
      noi.dir = dir; loro.dir = -dir;
      // attacca il computer (loro), difendiamo noi: il difensore che fa fallo è nostro, comandato o no
      for (const t of H.teams) { t.human = t === noi; t.cambio = null; t.coda = []; t.prossimoControllo = g.time + 99; }
      Object.assign(g, { autoplay: false, state: 'play', after: null, penalty: null, shot: 28, possTeam: loro, possT: g.time - 8 }); H.fight.active = false;
      const gx = 12.5 * loro.dir;      // porta che attacca il computer
      for (const q of H.allPlayers) Object.assign(q, { act: null, excluded: false, uscendo: false, charging: false, chargeT: 0, pressatoUntil: 0, freeThrow: false,
        vx: 0, vz: 0, stunUntil: 0, tackleCD: 99, colpi: [], oriz: 0, cut: null, falloDa: null, allontanaFallo: null, lunge: 0, scivolaAI: false });
      for (const q of loro.players) if (!q.isGK) { q.x = gx - loro.dir * (5 + q.i); q.z = (q.i - 3.5) * 2.2; }
      for (const q of noi.players) if (!q.isGK) { q.x = gx - loro.dir * (4 + q.i); q.z = (q.i - 3.5) * 2.2 + 0.6; }
      const c = loro.players[3], d = noi.players[3];
      c.x = gx - loro.dir * d0; c.z = z0; c.fx = loro.dir; c.fz = 0;
      // il marcatore addosso, tra lui e la porta, con il viso verso di lui
      d.x = c.x + loro.dir * 0.6; d.z = z0 * 0.92; d.fx = -loro.dir; d.fz = 0;
      H.regole.giveBall(c); B.x = c.x; B.z = c.z;
      H.__setCtrl(comandato ? d : noi.players[5]);
      window.__salta(2);
      H.regole.foul(d, c);
      const traccia = [];
      for (let i = 0; i < 90; i++) {
        window.__salta(1);
        const dx = d.x - c.x, dz = d.z - c.z, L = Math.hypot(dx, dz) || 1;
        const bx = B.x - d.x, bz = B.z - d.z, bl = Math.hypot(bx, bz) || 1;
        traccia.push({ L, guarda: (d.fx * bx + d.fz * bz) / bl, oriz: d.oriz || 0, via: ((d.vx || 0) * dx + (d.vz || 0) * dz) / L, dorso: d.dorsoVista || 0, stato: g.state });
      }
      return { L0: 0.6, L: traccia.at(-1).L, minGuarda: Math.min(...traccia.filter(x => x.via > 0.1).map(x => x.guarda)),
        maxOriz: Math.max(...traccia.map(x => x.oriz)), dorso: Math.max(...traccia.map(x => x.dorso)),
        arretra: traccia.filter(x => x.via > 0.1).length, espulso: d.excluded, batte: c.freeThrow || B.holder === c && g.state === 'play' };
    }, { dir, d0, z0, comandato });
    casi.push({ dir, d0, z0, comandato, ...r });
  }
  console.log(JSON.stringify(casi.map(c => ({ ...c, L: +c.L.toFixed(2), minGuarda: +c.minGuarda.toFixed(2), maxOriz: +c.maxOriz.toFixed(2), dorso: +c.dorso.toFixed(2) }))));
  for (const c of casi) {
    const chi = `verso ${c.dir}, da ${c.d0} m${c.comandato ? ', difensore di Ale senza levetta' : ''}`;
    assert.ok(c.arretra >= 20 && c.L >= 0.85, `${chi}: chi ha fatto fallo arretra verso il metro di distanza (a ${c.L.toFixed(2)} m dopo 1,5 s)`);
    assert.ok(c.minGuarda > 0.7, `${chi}: mentre arretra guarda la palla (coseno minimo ${c.minGuarda.toFixed(2)})`);
    assert.ok(c.maxOriz < 0.25, `${chi}: non si distende a stile libero (assetto massimo ${c.maxOriz.toFixed(2)})`);
    assert.ok(c.dorso > 0.8, `${chi}: il corpo disegnato va nel dorso seduto (${c.dorso.toFixed(2)})`);
    assert.ok(!c.espulso, `${chi}: nessuna espulsione per interferenza`);
  }
  assert.deepEqual(errori, []);
  console.log(`PASS fallo e dorso v1.28: ${casi.length} falli del marcatore, arretramento guardando la palla in dorso seduto (prima di spalle alla palla in 6 casi su 8), entrambi i versi`);
} finally { await browser.close(); await server.close(); }
