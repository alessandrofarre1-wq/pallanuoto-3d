// Due MP3 di una ricezione reale del catalogo. Il browser decodifica e suona
// le registrazioni offline; il clock degli eventi resta riproducibile.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';
import { creaFrasiNomi } from '../src/telecronaca/nomi.js';

const read = async file => JSON.parse(await readFile(new URL('../src/telecronaca/dati/' + file, import.meta.url)));
const catalog = await read('frasi-audio-v123.json'), manifest = await read('audio-v123.json');
const nomi = await read('nomi-audio-v121.json');
const lancio = catalog.phrases.find(p => p.id === 'w7v123_v123_azione_pass_cambio_lato_13');
const bruni = nomi.clips.find(p => p.text === 'Bruni.'), identity = bruni.subjectIds[0];
const nome = creaFrasiNomi({ manifest: { clips: [bruni] }, teams: [{ codice: 'ITA', rosa: [{ nome: 'Bruni', identity }] }] })
  .find(p => p.event === 'pass');
const generica = catalog.phrases.find(p => p.text === 'Cambio di lato, il compagno riceve.');
const ids = [lancio.id, nome.id], phrases = applicaCurazione([lancio, nome, generica]);
const target = [manifest.clips.find(c => c.phraseId === lancio.id), bruni];
// Due riempitivi per famiglia: nessuno dei due MP3 della prova è già decodificato.
const prewarmed = [manifest.clips.find(c => c.phraseId === generica.id),
  manifest.clips.find(c => c.event === 'pass' && c.speaker === 'play_by_play' && ![lancio.id, generica.id].includes(c.phraseId)),
  ...nomi.clips.filter(c => c.id !== bruni.id).slice(0, 2)];
const fileCount = prewarmed.length + target.length;
assert.equal(phrases.length, 3);
assert.equal(target.length, 2);
const server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const session = await browser.newContext(), page = await session.newPage(), requests = [], errors = [];
  page.on('request', request => { if (request.url().includes('/audio/telecronaca/')) requests.push(request.url()); });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(server.resolvedUrls.local[0] + 'telecronaca-demo.html');
  await page.evaluate(async ({ phrases, manifest, identity }) => {
    const [{ createCommentaryAudio }, { createCommentaryEngine }, { REGIA, FAMIGLIE, FREQUENZE }] = await Promise.all([
      import('/src/telecronaca/audio.js'), import('/src/telecronaca/engine.js'), import('/src/telecronaca/avvio.js'),
    ]);
    const ctx = new AudioContext();
    await ctx.resume();
    const log = [], attenuation = [], stats = { active: 0, peak: 0 };
    const source = ctx.createBufferSource.bind(ctx);
    ctx.createBufferSource = () => {
      const node = source();
      const start = node.start.bind(node);
      node.start = (...args) => { start(...args); stats.peak = Math.max(stats.peak, ++stats.active); };
      node.addEventListener('ended', () => {
        stats.active--;
        if (window.test?.atJoint) { const act = window.test.atJoint; window.test.atJoint = null; act(); }
      });
      return node;
    };
    const audio = createCommentaryAudio({ manifest, getContext: () => ctx, rotatingCache: true, duck: v => attenuation.push(v),
      onDebug: entry => log.push({ ...entry, at: performance.now() }) });
    await audio.prepare();
    let skew = 0;
    const clock = () => performance.now() + skew, facts = [...new Set(phrases.flatMap(p => p.requiredFacts))];
    const engine = createCommentaryEngine({ phrases, output: audio, clock,
      config: { ...REGIA, ...FREQUENZE.normale, familyCooldownMs: FAMIGLIE, passNameShare: 0, seed: 47, analystRatio: 0, autoPump: false },
      onWake: () => queueMicrotask(() => engine.pump()) });
    function start(id) {
      engine.reset(id);
      engine.setPaused(false);
      engine.setContext({ matchId: id, phase: 'live', state: 'play', possession: 0, score: [0, 0],
        ball: { holder: { identity } } });
      engine.push({ type: 'pass', id: 'ricevuto', facts, subjectIds: { receiver: identity }, ttl: 1600 });
      engine.pump();
    }
    function passTo(id, receiver) {
      engine.setContext({ ball: { holder: { identity: receiver } } });
      engine.push({ type: 'pass', id, facts, subjectIds: { receiver }, ttl: 1600 });
    }
    window.test = { audio, engine, ctx, start, stats, log, attenuation, identity, passTo, ritarda: ms => { skew += ms; } };
  }, { phrases, identity, manifest: { format: manifest.format, clips: [...prewarmed, ...target] } });
  assert.equal(requests.length, fileCount);
  await session.setOffline(true);
  await page.evaluate(() => window.test.start('sequenza-completa'));
  await page.waitForFunction(() => window.test.engine.getMemory().history[0]?.parts?.length === 2, null, { timeout: 8000 });
  await page.waitForFunction(() => !window.test.engine.getDebug().active);
  const completed = await page.evaluate(() => {
    const { audio, engine, log, attenuation, stats } = window.test;
    return { memory: engine.getMemory(), starts: log.filter(e => e.type === 'play-start'), stats,
      attenuation, metrics: audio.getMetrics() };
  });
  assert.deepEqual(completed.memory.history[0].parts.map(p => p.phraseId), ids);
  assert.equal(completed.memory.history[0].text, lancio.text + ' Bruni.');
  assert.equal(completed.memory.stats.playByPlay, 1, 'una sola chiamata nella cadenza al minuto');
  assert.equal(completed.stats.peak, 1);
  assert.deepEqual(completed.attenuation, [true, false]);
  assert.equal(completed.starts.length, 2);
  assert.equal(completed.metrics.decodes, fileCount, 'due clip fredde dopo il preriscaldamento');
  assert.ok(completed.starts[1].at - completed.starts[0].at > 1600, 'Bruni ha ancora palla dopo il TTL di avvio');
  for (const action of ['pause', 'holder', 'freeThrow', 'return', 'late']) {
    await page.evaluate(action => {
      const t = window.test;
      t.atJoint = () => {
        if (action === 'return') {
          t.passTo('secondo-passaggio', 'altro-ricevitore');
          t.passTo('terzo-passaggio', t.identity);
        } else if (action === 'freeThrow') {
          t.engine.setContext({ ball: { holder: { identity: t.identity }, freeThrow: true } });
          t.engine.push({ type: 'ordinary_foul', id: 'fallo', ttl: 1200 });
        } else if (action === 'pause') t.engine.setPaused(true);
        else if (action === 'late') t.ritarda(1200); // Restano meno di 550 ms per il nome.
        else t.engine.setContext({ ball: { holder: { identity: 'altro-ricevitore' } } });
      };
      t.start('interruzione-' + action);
    }, action);
    await page.waitForFunction(() => window.test.engine.getMemory().history.length === 1 && !window.test.engine.getDebug().active);
    const sizes = await page.evaluate(async () => {
      await new Promise(resolve => setTimeout(resolve, 150));
      return window.test.engine.getMemory().history[0].parts.map(part => part.phraseId);
    });
    assert.deepEqual(sizes, [ids[0]], 'durante la cesura il seguito rimane inedito');
  }
  assert.equal(requests.length, fileCount, 'nessuna rete dopo prepare');
  assert.deepEqual(errors, []);
  await page.evaluate(async () => {
    const { engine, audio, ctx } = window.test;
    engine.dispose(); audio.dispose(); await ctx.close();
  });
  console.log('PASS due MP3 reali su Web Audio, cache fredda offline, una voce, ricevitore stabile oltre il TTL, ritorno al primo ricevitore, fallo sul portatore, pausa e timer in ritardo');
} finally {
  await browser?.close();
  await server.close();
}
