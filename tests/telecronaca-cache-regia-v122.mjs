import assert from 'node:assert/strict';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';

const phrase = (id, event = 'pass', speaker = 'play_by_play') => ({ id, event, speaker, text: `Testo ${id}.`, requiredFacts: [], family: event, cooldownMs: 0 });
const context = { matchId: 'cache-test', phase: 'live', state: 'play', score: [0, 0], period: 1, possession: 0 };
const tick = async () => { await Promise.resolve(); await Promise.resolve(); };
function fixture(phrases, config = {}) {
  let time = 0;
  const ready = new Set(), pending = new Map(), warmed = [], played = [];
  const output = {
    canPlay: u => ready.has(u.phraseId) ? true : 'clip-not-ready',
    warm(u) {
      assert.equal(pending.has(u.phraseId), false, 'il candidato si scalda una volta');
      warmed.push(u.phraseId);
      return new Promise(resolve => pending.set(u.phraseId, ok => { if (ok) ready.add(u.phraseId); resolve(ok); }));
    },
    play(u, callbacks) { played.push(u); return { stop() { callbacks.onEnd(); } }; },
  };
  const engine = createCommentaryEngine({ phrases, output, clock: () => time,
    config: { autoPump: false, minGapMs: 0, analystGapMs: 0, familyCooldownMs: 0, analystRatio: 0, ...config } });
  engine.setContext(context);
  return { engine, ready, pending, warmed, played, time: value => { time = value; },
    emit(type = 'pass', id = '1', extra = {}) { engine.push({ type, id, facts: [], ...extra }); },
    async finish(ok = true, id = warmed.at(-1)) { pending.get(id)(ok); pending.delete(id); await tick(); },
  };
}
let cases = 0;
async function check(name, run) { await run(); cases++; console.log('PASS', name); }

await check('la clip fredda resta scelta mentre il decode è pendente', async () => {
  const f = fixture([phrase('a'), phrase('b'), phrase('c')]);
  try {
    f.emit(); assert.equal(f.engine.pump(), null);
    for (let n = 0; n < 8; n++) { f.time(n * 10); assert.equal(f.engine.pump(), null); }
    assert.equal(f.warmed.length, 1); const id = f.warmed[0];
    assert.equal(f.engine.getDebug().queue[0].warmingPhraseId, id);
    await f.finish(); f.engine.pump();
    assert.equal(f.played[0].phraseId, id); assert.equal(f.engine.getMemory().history.length, 1);
    assert.equal(f.engine.getDebug().log.filter(e => e.reason === 'clip-warming').length, 1);
  } finally { f.engine.dispose(); }
});

await check('un gol freddo precede la voce ordinaria già pronta', async () => {
  const f = fixture([phrase('pass'), phrase('goal', 'goal')]); f.ready.add('pass');
  try {
    f.emit('pass', '1'); f.emit('goal', '2'); assert.equal(f.engine.pump(), null);
    assert.equal(f.played.length, 0); assert.deepEqual(f.warmed, ['goal']);
    await f.finish(); f.engine.pump(); assert.equal(f.played[0].phraseId, 'goal');
  } finally { f.engine.dispose(); }
});

await check('una clip espulsa dalla cache prima del pump si riscalda senza cambiare scelta', async () => {
  const f = fixture([phrase('a'), phrase('b')]);
  try {
    f.emit(); f.engine.pump(); const id = f.warmed[0]; await f.finish();
    f.ready.delete(id); f.engine.pump();
    assert.deepEqual(f.warmed, [id, id]); assert.equal(f.played.length, 0);
    await f.finish(); f.engine.pump(); assert.equal(f.played[0].phraseId, id);
  } finally { f.engine.dispose(); }
});

await check('la decodifica non rinnova scadenza né autorizza un tiro vecchio', async () => {
  const f = fixture([phrase('shot', 'shot')]);
  try {
    f.emit('shot', '1', { ttl: 100 }); f.engine.pump();
    f.time(100); await f.finish(); assert.equal(f.engine.pump(), null);
    assert.equal(f.played.length, 0); assert.equal(f.engine.getMemory().history.length, 0);
    assert.ok(f.engine.getDebug().log.some(e => e.reason === 'expired'));
  } finally { f.engine.dispose(); }
});

await check('il contesto superato scarta la clip prima del successivo pump', async () => {
  const f = fixture([phrase('a')]);
  try {
    f.emit(); f.engine.pump(); f.engine.setContext({ ...context, possession: 1 });
    await f.finish(); assert.equal(f.engine.pump(), null); assert.equal(f.played.length, 0);
  } finally { f.engine.dispose(); }
});

await check('un errore di warm permette una diversa variante valida', async () => {
  const f = fixture([phrase('a'), phrase('b')]);
  try {
    f.emit(); f.engine.pump(); const failed = f.warmed[0];
    await f.finish(false); f.ready.add(failed === 'a' ? 'b' : 'a'); f.engine.pump();
    assert.equal(f.played.length, 1); assert.notEqual(f.played[0].phraseId, failed);
    assert.ok(f.engine.getDebug().log.some(e => e.reason === 'clip-warm-failed'));
  } finally { f.engine.dispose(); }
});

await check('reset, pausa e dispose non fanno parlare callback tardive', async () => {
  for (const action of ['pause', 'reset', 'dispose']) {
    const f = fixture([phrase('a')]);
    f.emit(); f.engine.pump();
    if (action === 'pause') f.engine.setPaused(true);
    else if (action === 'reset') f.engine.reset('new-match');
    else f.engine.dispose();
    await f.finish(); assert.equal(f.engine.pump(), null); assert.equal(f.played.length, 0); f.engine.dispose();
  }
});

await check('Orus freddo nel replay conserva la scelta tecnica', async () => {
  const f = fixture([phrase('goal', 'goal'), phrase('tech', 'replay', 'analyst')], { analystRatio: 1 });
  try {
    f.ready.add('goal'); f.emit('goal', '1', { chainId: 'chain' }); f.engine.pump();
    f.engine.setPaused(true); f.engine.setPaused(false);
    f.engine.setContext({ ...context, phase: 'replay', replay: { id: 1, phase: 'replay' } });
    f.emit('replay', '2', { chainId: 'chain', replayId: 1 }); f.engine.pump();
    assert.deepEqual(f.warmed, ['tech']); await f.finish(); f.engine.pump();
    assert.equal(f.played.at(-1).phraseId, 'tech'); assert.equal(f.played.at(-1).speaker, 'analyst');
  } finally { f.engine.dispose(); }
});

console.log(`PASS regia cache: ${cases} gruppi`);
