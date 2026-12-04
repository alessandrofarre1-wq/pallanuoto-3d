import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import { leggiPreferenze, disponibileTelecronaca } from '../src/telecronaca/avvio.js';

assert.equal(disponibileTelecronaca('', ''), false);
assert.equal(disponibileTelecronaca('?telecronaca=1', ''), true);
assert.equal(disponibileTelecronaca('', '1'), true);
assert.deepEqual(leggiPreferenze({ getItem: () => '{oops' }), { enabled: false, volume: .8, frequency: 'normale' });
assert.deepEqual(leggiPreferenze({ getItem: () => '{"enabled":true,"volume":9,"frequency":"wrong"}' }), { enabled: true, volume: 1, frequency: 'normale' });
if (!process.argv.includes('--no-build')) await build({ logLevel: 'warn' });
assert.ok(fs.existsSync(new URL('../dist/index.html', import.meta.url)),
  'Build dist assente: eseguire npm run build prima del test con --no-build.');
const server = await preview({ logLevel: 'warn', preview: { host: '127.0.0.1', port: 4391 } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const results = {};
async function open(enabled) {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  const page = await context.newPage(), errors = [], audioRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/audio\/telecronaca/.test(request.url())) audioRequests.push(request.url()); });
  await page.addInitScript(enabled => {
    let seed = 41; window.__randomCalls = 0;
    window.__setSeed = () => { seed = 41; window.__randomCalls = 0; };
    window.__rnd = () => { window.__randomCalls++; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    window.__frame = 0; performance.now = () => window.__frame * 1000 / 60;
    window.requestAnimationFrame = callback => { window.__raf = callback; return 1; };
    window.__step = n => {
      const H = window.__pallanuoto, draw = H.renderer.render; H.renderer.render = () => {};
      try { for (let i = 0; i < n; i++) { window.__raf(++window.__frame * 1000 / 60); if (i % 15 === 0) H.telecronaca?.poll(); } }
      finally { H.renderer.render = draw; }
    };
    localStorage.setItem('waterpolo7-telecronaca-v1', JSON.stringify({ enabled, volume: .8, frequency: 'normale' }));
  }, enabled);
  await page.goto(server.resolvedUrls.local[0] + (enabled ? '?telecronaca=1&debugTelecronaca=1' : ''));
  await page.waitForFunction(() => window.__pallanuoto?.modelloPronto && window.__raf, null, { timeout: 60000, polling: 100 });
  if (enabled) await page.evaluate(() => window.__pallanuoto.telecronaca.ready());
  return { page, context, errors, audioRequests };
}
try {
  for (const enabled of [false, true]) {
    const { page, context, errors, audioRequests } = await open(enabled);
    const snapshot = await page.evaluate(() => {
      const H = window.__pallanuoto;
      H.scegliSquadre('ITA', 'HUN'); H.game.autoplay = true; H.teams.forEach(t => { t.human = false; });
      window.__setSeed(); document.getElementById('goBtn').click(); H.telecronaca?.poll();
      window.__step(1800); H.telecronaca?.poll();
      H.__ridisegna();
      return { rngCalls: window.__randomCalls, state: H.game.state, clock: H.game.clock, period: H.game.period,
        score: H.teams.map(t => t.score), stats: H.statistiche,
        ball: ['x', 'y', 'z', 'vx', 'vy', 'vz', 'state', 'kind'].map(k => H.ball[k]),
        players: H.allPlayers.map(p => [p.x, p.z, p.fx, p.fz, p.stamina, p.pf, p.excluded, p.scheda.id]),
        gpu: { calls: H.renderer.info.render.calls, triangles: H.renderer.info.render.triangles },
        debug: H.telecronaca?.getDebug() || null };
    });
    assert.ok(snapshot.gpu.calls < 100 && snapshot.gpu.triangles < 150000, 'budget iPhone nella sequenza di gioco');
    if (!enabled) {
      assert.equal(snapshot.debug, null); assert.equal(audioRequests.length, 0, 'flag spento: nessun audio scaricato');
      assert.equal(await page.locator('#telecronacaOpzioni').count(), 0);
      results.baseline = snapshot;
    } else {
      const baseline = { ...results.baseline }, active = { ...snapshot }; delete baseline.debug; delete active.debug;
      assert.deepEqual(active, baseline, '30 secondi reali, RNG, statistiche, palla e14corpi identici con telecronaca attiva');
      await page.waitForFunction(() => window.__pallanuoto.telecronaca.getDebug().audio?.prepared, null, { timeout: 20000, polling: 100 });
      const beforeNetwork = audioRequests.length;
      await context.setOffline(true);
      const goal = await page.evaluate(() => {
        const H = window.__pallanuoto, p = H.teams[0].players[1];
        H.replay.interrompiReplay(); H.game.state = 'play'; H.game.penalty = null;
        H.replay.forzaRegistrazione = true;
        H.regole.giveBall(p); window.__step(30); H.prova.doShoot(p, 1); window.__step(6);
        H.regole.goalScored(p.team); H.telecronaca.poll();
        return H.telecronaca.getDebug();
      });
      assert.ok(goal.events.some(e => e.type === 'goal' || e.type === 'lead_change' || e.type === 'equalizer' || e.type === 'deficit_reduced'), 'annuncio nativo del gol tradotto');
      assert.ok(goal.engine.log.some(e => e.reason === 'played' && e.phraseId === 'goal_471'), 'gol reale passa alla clip locale');
      assert.equal(audioRequests.length, beforeNetwork, 'nessun download per commentare il gol');
      await page.waitForFunction(() => window.__pallanuoto.telecronaca.getDebug().audio.activeSources === 0, null, { timeout: 10000, polling: 100 });
      await page.evaluate(() => { window.__step(350); window.__pallanuoto.telecronaca.poll(); });
      const replay = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug());
      if (!replay.engine.log.some(e => e.reason === 'played' && e.phraseId === 'w7v101_replay_182')) console.log('DIAGNOSI replay', JSON.stringify({ phase: replay.engine.context.phase, events: replay.events.map(e => [e.id,e.type,e.context.phase]), log: replay.engine.log.slice(-15), memory: replay.memory, audio: replay.audio }));
      assert.ok(replay.engine.log.some(e => e.reason === 'played' && e.phraseId === 'w7v101_replay_182'), 'voceB risponde durante il replay alla stessa azione');
      const paused = await page.evaluate(() => {
        const H = window.__pallanuoto; H.pausa(); H.telecronaca.poll(); return H.telecronaca.getDebug();
      });
      assert.equal(paused.engine.active, null); assert.equal(paused.audio.activeSources, 0, 'pausa ferma la sorgente');
      await context.setOffline(false);
      await page.evaluate(() => window.__pallanuoto.telecronaca.setEnabled(false));
      const disabled = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug());
      assert.equal(disabled.engine, undefined, 'disattivazione rimuove motore e osservatori');
      await page.evaluate(() => window.__pallanuoto.telecronaca.setEnabled(true));
      await page.evaluate(() => window.__pallanuoto.telecronaca.ready());
      assert.equal((await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug())).errors.length, 0);
      results.active = { gpu: snapshot.gpu, rngCalls: snapshot.rngCalls, eventCount: snapshot.debug.events.length,
        observedTypes: [...new Set(snapshot.debug.events.map(e => e.type))], audio: goal.audio,
        selected: replay.engine.log.filter(e => e.reason === 'played'), pauseStopped: true, offlinePlayback: true, noGameplayDifference: true };
      await page.evaluate(() => {
        document.querySelectorAll('#menu .vista').forEach(el => { el.style.display = el.id === 'vOpzioni' ? 'block' : 'none'; });
        document.getElementById('menu').style.display = 'flex';
      });
      const save = process.argv.find(a => a.startsWith('--foto='))?.slice(7);
      if (save) await page.screenshot({ path: save });
    }
    assert.deepEqual(errors, [], 'nessun errore browser');
    await context.close();
  }
  const output = { checked: '2026-12-03', ...results.active };
  const path = process.argv.find(a => a.startsWith('--salva='))?.slice(8);
  if (path) fs.writeFileSync(path, JSON.stringify(output, null, 2) + '\n');
  console.log('PASS integrazione telecronaca: flag, caricamento locale,30s identici, gol nativo, pausa, on/off', JSON.stringify(output));
} finally { await browser.close(); await server.httpServer.close(); }
