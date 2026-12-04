import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import { leggiPreferenze, disponibileTelecronaca } from '../src/telecronaca/avvio.js';

assert.equal(disponibileTelecronaca('', ''), true);
assert.equal(disponibileTelecronaca('?telecronaca=1', ''), true);
assert.equal(disponibileTelecronaca('', '1'), true);
assert.equal(disponibileTelecronaca('?telecronaca=0', ''), false);
assert.equal(disponibileTelecronaca('', '0'), false);
assert.equal(disponibileTelecronaca('?telecronaca=0', '1'), false);
assert.equal(disponibileTelecronaca('?telecronaca=1', '0'), false);
assert.deepEqual(leggiPreferenze({ getItem: () => '{oops' }), { enabled: false, volume: .8, frequency: 'normale' });
assert.deepEqual(leggiPreferenze({ getItem: () => '{"enabled":true,"volume":9,"frequency":"wrong"}' }), { enabled: true, volume: 1, frequency: 'normale' });
const manifest = JSON.parse(fs.readFileSync(new URL('../src/telecronaca/dati/audio-v104.json', import.meta.url), 'utf8'));
const phrases = JSON.parse(fs.readFileSync(new URL('../src/telecronaca/dati/frasi-audio-v104.json', import.meta.url), 'utf8')).phrases;
assert.equal(manifest.clips.length, phrases.length, 'ogni frase runtime ha la propria registrazione');
const clipCount = manifest.clips.length;
const phraseIds = (event, speaker) => new Set(manifest.clips.filter(c => c.event === event && c.speaker === speaker).map(c => c.phraseId));
const playedFor = (debug, event, speaker) => debug.engine.log.findLast(entry => entry.reason === 'played'
  && entry.speaker === speaker && phraseIds(event, speaker).has(entry.phraseId));
if (!process.argv.includes('--no-build')) await build({ logLevel: 'warn' });
assert.ok(fs.existsSync(new URL('../dist/index.html', import.meta.url)),
  'Build dist assente: eseguire npm run build prima del test con --no-build.');
const server = await preview({ logLevel: 'warn', preview: { host: '127.0.0.1', port: 4391 } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const results = {};
async function open(enabled, search) {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  const page = await context.newPage(), errors = [], audioRequests = [], externalRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    const url = new URL(request.url());
    if (/^https?:$/.test(url.protocol) && url.origin !== new URL(server.resolvedUrls.local[0]).origin) externalRequests.push(url.href);
    if (/audio\/telecronaca/.test(url.href)) audioRequests.push(url.href);
  });
  await page.addInitScript(enabled => {
    // Conserva il timer reale solo per la misura della prova; il clock della
    // partita e della telecronaca resta quello deterministico dei fotogrammi.
    const nativeNow = performance.now.bind(performance);
    window.__commentaryPollMs = [];
    let seed = 41; window.__randomCalls = 0;
    window.__setSeed = () => { seed = 41; window.__randomCalls = 0; window.__commentaryPollMs = []; };
    window.__rnd = () => { window.__randomCalls++; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    window.__frame = 0; performance.now = () => window.__frame * 1000 / 60;
    window.requestAnimationFrame = callback => { window.__raf = callback; return 1; };
    window.__step = n => {
      const H = window.__pallanuoto, draw = H.renderer.render; H.renderer.render = () => {};
      try {
        for (let i = 0; i < n; i++) {
          window.__raf(++window.__frame * 1000 / 60);
          if (i % 15 === 0 && H.telecronaca) {
            const startedAt = enabled ? nativeNow() : 0;
            try { H.telecronaca.poll(); }
            finally { if (enabled) window.__commentaryPollMs.push(nativeNow() - startedAt); }
          }
        }
      }
      finally { H.renderer.render = draw; }
    };
    localStorage.setItem('waterpolo7-telecronaca-v1', JSON.stringify({ enabled, volume: .8, frequency: 'normale' }));
  }, enabled);
  await page.goto(server.resolvedUrls.local[0] + search);
  await page.waitForFunction(() => window.__pallanuoto?.modelloPronto && window.__raf, null, { timeout: 60000, polling: 100 });
  if (enabled) await page.evaluate(() => window.__pallanuoto.telecronaca?.ready());
  return { page, context, errors, audioRequests, externalRequests };
}
try {
  for (const mode of ['unavailable', 'default', 'active']) {
    const enabled = mode === 'active';
    const search = mode === 'unavailable' ? '?telecronaca=0' : enabled ? '?debugTelecronaca=1' : '';
    const { page, context, errors, audioRequests, externalRequests } = await open(mode !== 'default', search);
    if (mode === 'default') {
      await page.evaluate(() => document.querySelector('#vHome [data-va="opzioni"]').click());
      await page.locator('#vOpzioni.on').waitFor({ state: 'visible' });
      assert.equal(await page.locator('#telecronacaOpzioni').isVisible(), true, 'Opzioni visibili dall’URL normale');
      assert.equal(await page.locator('#tcAttiva').isChecked(), false, 'la voce resta una scelta esplicita');
      const save = process.argv.find(a => a.startsWith('--foto='))?.slice(7);
      if (save) await page.screenshot({ path: save.replace(/\.png$/, '-senza-parametri.png'), animations: 'disabled' });
    }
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
        debug: H.telecronaca ? { ...H.telecronaca.getDebug(), nativePollMs: window.__commentaryPollMs.slice() } : null };
    });
    assert.equal(snapshot.players.length, 14, 'i corpi dei giocatori restano14');
    assert.ok(snapshot.gpu.calls < 100 && snapshot.gpu.triangles < 150000, 'budget iPhone nella sequenza di gioco');
    if (mode === 'unavailable') {
      assert.equal(snapshot.debug, null); assert.equal(audioRequests.length, 0, 'flag spento: nessun audio scaricato');
      assert.equal(await page.locator('#telecronacaOpzioni').count(), 0);
      results.baseline = snapshot;
    } else if (mode === 'default') {
      assert.equal(audioRequests.length, 0, 'pannello disponibile, voce spenta: nessun file vocale');
      assert.equal(snapshot.debug.preferences.enabled, false);
      assert.equal(snapshot.debug.engine, undefined);
      assert.equal(snapshot.debug.audio, undefined);
      assert.equal(snapshot.debug.performance.polls, 0, 'nessun timer del commento prima dell’attivazione');
      const baseline = { ...results.baseline }, inactive = { ...snapshot }; delete baseline.debug; delete inactive.debug;
      assert.deepEqual(inactive, baseline, 'pannello disponibile e voce spenta non cambiano la partita');
      await page.evaluate(() => {
        const H = window.__pallanuoto;
        H.replay.interrompiReplay(); window.__step(1);
        if (H.game.state !== 'paused') H.pausa();
        document.querySelector('#vPausa [data-va="opzioni"]').click();
        document.getElementById('tcAttiva').click();
      });
      await page.evaluate(() => window.__pallanuoto.telecronaca.ready());
      await page.waitForFunction(() => window.__pallanuoto.telecronaca.getDebug().audio?.prepared,
        null, { timeout: 20000, polling: 100 });
      const activated = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug());
      assert.equal(activated.audio.cachedClips, clipCount, 'il pulsante dalle Opzioni normali prepara tutte le voci');
      assert.equal(activated.preferences.enabled, true);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('waterpolo7-telecronaca-v1')).enabled), true);
      await page.evaluate(() => document.getElementById('tcAttiva').click());
      const stopped = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug());
      assert.equal(stopped.engine, undefined); assert.equal(stopped.audio, undefined);
      assert.equal(stopped.preferences.enabled, false);
      results.defaultOptions = { visibleWithoutQuery: true, initiallyOff: true, downloadsBeforeOptIn: 0,
        simulationUnchanged: true, optInPreparesClips: activated.audio.cachedClips, optOutDisposesRuntime: true };
    } else {
      const baseline = { ...results.baseline }, active = { ...snapshot }; delete baseline.debug; delete active.debug;
      assert.deepEqual(active, baseline, '30 secondi reali, RNG, statistiche, palla e14corpi identici con telecronaca attiva');
      const samplesMs = snapshot.debug.nativePollMs, sortedMs = samplesMs.slice().sort((a, b) => a - b);
      assert.equal(samplesMs.length, 120, 'misura reale dei120poll separati durante i30s confrontati');
      assert.ok(samplesMs.every(value => Number.isFinite(value) && value >= 0));
      const pollTiming = { clock: 'native-performance.now', scope: 'synchronous-commentary-poll', samples: samplesMs.length, samplesMs,
        p95Ms: sortedMs[Math.ceil(sortedMs.length * .95) - 1], maxMs: sortedMs.at(-1), totalMs: samplesMs.reduce((sum, value) => sum + value, 0) };
      await page.waitForFunction(() => window.__pallanuoto.telecronaca.getDebug().audio?.prepared, null, { timeout: 20000, polling: 100 });
      const prepared = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug().audio);
      assert.equal(prepared.manifestClips, clipCount); assert.equal(prepared.cachedClips, clipCount);
      assert.equal(audioRequests.length, clipCount, 'prepare scarica soltanto le clip del nuovo pacchetto');
      assert.ok(audioRequests.every(url => /\/audio\/telecronaca\/v10[24]\//.test(url)), 'nessun fallback alle vecchie voci');
      assert.ok((await page.locator('#telecronacaOpzioni').innerText()).includes('Algieba e Orus'));
      assert.ok((await page.locator('#telecronacaOpzioni').innerText()).includes('Azioni, passaggi e commento tecnico'));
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
      const goalEvent = goal.events.findLast(event => event.facts.includes('goal.confirmed'));
      assert.ok(goalEvent, 'annuncio nativo del gol tradotto');
      const goalPlayed = playedFor(goal, 'goal', 'play_by_play');
      assert.ok(goalPlayed && goalPlayed.eventId === goalEvent.id, 'gol reale passa a una variante Algieba registrata');
      assert.equal(audioRequests.length, beforeNetwork, 'nessun download per commentare il gol');
      await page.waitForFunction(() => window.__pallanuoto.telecronaca.getDebug().audio.activeSources === 0, null, { timeout: 10000, polling: 100 });
      await page.evaluate(() => { window.__step(350); window.__pallanuoto.telecronaca.poll(); });
      const replay = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug());
      const replayPlayed = playedFor(replay, 'replay', 'analyst');
      if (!replayPlayed) console.log('DIAGNOSI replay', JSON.stringify({ phase: replay.engine.context.phase, events: replay.events.map(e => [e.id,e.type,e.context.phase]), log: replay.engine.log.slice(-15), memory: replay.memory, audio: replay.audio }));
      assert.ok(replayPlayed, 'Orus risponde durante il replay con una registrazione locale');
      assert.equal(replayPlayed.eventId, replay.events.findLast(event => event.type === 'replay')?.id, 'risponde al replay attuale');
      assert.equal(replayPlayed.chainId, goalPlayed.chainId, 'la risposta resta collegata alla stessa azione del gol');
      const paused = await page.evaluate(() => {
        const H = window.__pallanuoto; H.pausa(); H.telecronaca.poll(); return H.telecronaca.getDebug();
      });
      assert.equal(paused.engine.active, null); assert.equal(paused.audio.activeSources, 0, 'pausa ferma la sorgente');
      // I casi aggiuntivi usano le funzioni reali delle regole. Il solo clock
      // della prova avanza tra una clip e l'altra, senza abbassare i silenzi.
      await page.evaluate(() => window.__pallanuoto.pausa());
      const nativePlayed = [];
      for (const type of ['timeout', 'ordinary_foul', 'exclusion']) {
        const debug = await page.evaluate(type => {
          const H = window.__pallanuoto, t = H.teams[0], c = t.players[1], d = H.teams[1].players[1];
          window.__frame += 15 * 60;
          H.replay.interrompiReplay(); Object.assign(H.game, { state: 'play', after: null, penalty: null, shot: 20 });
          c.x = -t.dir * 5; c.z = 0; d.pf = 0; d.excluded = false;
          H.regole.giveBall(c); H.telecronaca.poll();
          if (type === 'timeout') { t.timeouts = 2; H.regole.timeout(t); }
          else if (type === 'ordinary_foul') H.regole.foul(d, c);
          else H.regole.exclude(d, c, 'trattenuta');
          H.telecronaca.poll(); return H.telecronaca.getDebug();
        }, type);
        const event = debug.events.findLast(event => event.type === type), played = playedFor(debug, type, 'play_by_play');
        assert.ok(event, `evento nativo ${type} osservato`);
        assert.ok(played && played.eventId === event.id, `${type} riproduce la registrazione Algieba del fatto corrente`);
        nativePlayed.push(played);
        await page.waitForFunction(() => window.__pallanuoto.telecronaca.getDebug().audio.activeSources === 0, null, { timeout: 10000, polling: 100 });
      }
      assert.equal(audioRequests.length, beforeNetwork, 'gol, replay, time-out, fallo ed espulsione funzionano senza nuovi download');
      await context.setOffline(false);
      await page.evaluate(() => window.__pallanuoto.telecronaca.setEnabled(false));
      const disabled = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug());
      assert.equal(disabled.engine, undefined, 'disattivazione rimuove motore e osservatori');
      await page.evaluate(() => window.__pallanuoto.telecronaca.setEnabled(true));
      await page.evaluate(() => window.__pallanuoto.telecronaca.ready());
      assert.equal((await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug())).errors.length, 0);
      results.active = { gpu: snapshot.gpu, rngCalls: snapshot.rngCalls, eventCount: snapshot.debug.events.length,
        observedTypes: [...new Set(snapshot.debug.events.map(e => e.type))], audio: goal.audio,
        selected: [goalPlayed, replayPlayed, ...nativePlayed], pauseStopped: true, offlinePlayback: true, noGameplayDifference: true,
        externalRequests: externalRequests.length, preparedClips: prepared.cachedClips, pollTiming };
      const save = process.argv.find(a => a.startsWith('--foto='))?.slice(7);
      if (save) {
        await page.evaluate(() => {
          const H = window.__pallanuoto;
          H.replay.interrompiReplay(); window.__step(1);
          if (H.game.state !== 'paused') H.pausa();
          document.querySelector('#vPausa [data-va="opzioni"]').click();
          H.telecronaca.poll();
          document.getElementById('telecronacaOpzioni').scrollIntoView({ block: 'center', behavior: 'instant' });
        });
        await page.locator('#vOpzioni.on').waitFor({ state: 'visible' });
        assert.equal(await page.evaluate(() => document.body.classList.contains('replay')), false, 'la foto mostra le Opzioni senza replay');
        await page.screenshot({ path: save, animations: 'disabled' });
      }
    }
    assert.deepEqual(errors, [], 'nessun errore browser');
    assert.deepEqual(externalRequests, [], 'nessuna richiesta a servizi esterni');
    await context.close();
  }
  const output = { checked: '2026-12-04', defaultOptions: results.defaultOptions, ...results.active };
  const path = process.argv.find(a => a.startsWith('--salva='))?.slice(8);
  if (path) fs.writeFileSync(path, JSON.stringify(output, null, 2) + '\n');
  console.log(`PASS integrazione telecronaca:${clipCount}clip locali,30s identici, gol/replay e3eventi nativi offline, pausa, on/off`, JSON.stringify(output));
} finally { await browser.close(); await server.httpServer.close(); }
