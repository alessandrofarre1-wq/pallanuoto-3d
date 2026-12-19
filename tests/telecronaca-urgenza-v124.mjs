import assert from 'node:assert/strict';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';

let cases = 0;
async function test(name, fn) { await fn(); cases++; console.log(`PASS ${name}`); }
const phrase = (id, event) => ({ id, event, speaker: 'play_by_play', text: id, requiredFacts: [], family: event });
const base = { matchId: 'live', phase: 'live', score: [0, 0], period: 1, possession: 0 };
function fixture(phrases, output = {}) {
  let time = 0, wakeCount = 0;
  const calls = [];
  const engine = createCommentaryEngine({ phrases, clock: () => time, onWake: () => wakeCount++,
    output: { canPlay: () => true, durationMs: () => 600,
      play(u, callbacks) { const call = { u, time, stopped: false, end: callbacks.onEnd }; calls.push(call);
        return { stop() { call.stopped = true; } }; }, ...output },
    config: { naturalEditorial: true, autoPump: false, minGapMs: 750, urgentGapMs: 0,
      analystRatio: 0, familyCooldownMs: 0, maxPerMinute: 0 } });
  engine.setContext(base);
  return { engine, calls, setTime(t) { time = t; }, get wakes() { return wakeCount; },
    push(id, type, extra = {}) { engine.push({ id, type, time, ttl: 1100, context: base, ...extra }); } };
}
await test('espulsione 160ms dopo un passaggio: esito immediato senza sovrapposizione', () => {
  const f = fixture([phrase('passa', 'pass'), phrase('esce', 'exclusion')]);
  f.push('p', 'pass'); f.engine.pump(); f.setTime(160); f.push('e', 'exclusion');
  assert.equal(f.calls[0].stopped, true); assert.equal(f.wakes, 1);
  f.engine.pump(); assert.equal(f.calls[1].u.phraseId, 'esce'); assert.equal(f.calls[1].time, 160);
});
await test('tiro in volo350ms: usa la breve pronta, senza attendere la clip fredda', () => {
  let warm = 0;
  const f = fixture([phrase('lunga-fredda', 'shot'), phrase('tira', 'shot')], {
    canPlay: u => u.phraseId === 'tira' ? true : 'clip-not-ready', warm: () => { warm++; return Promise.resolve(true); },
  });
  const context = { ...base, ball: { state: 'flight', kind: 'shot', shot: { revision: 1 } } };
  f.engine.setContext(context); f.push('s', 'shot', { context }); f.engine.pump();
  assert.equal(f.calls[0].u.phraseId, 'tira'); assert.equal(warm, 0);
  f.setTime(350); f.calls[0].end(); f.engine.setContext({ ...base, ball: { state: 'held' } });
  assert.equal(f.engine.getDebug().queue.length, 0);
});
await test('ricezione davanti alla porta: frase breve già registrata e precedenza al vero tiro', () => {
  const brevi = { ...phrase('centro', 'pass'), requiredFacts: ['pass.centerReception'] };
  const f = fixture([phrase('appoggio', 'pass'), brevi, { ...brevi, id: 'lunga' }, phrase('tira', 'shot')], {
    durationMs: u => u.phraseId === 'lunga' ? 2050 : 1056,
  });
  const held = { ...base, state: 'play', ball: { state: 'held', holder: { identity: 'ITA:6', x:10, z:.2, team:0 } } };
  f.engine.setContext(held); f.push('c','pass',{context:held,facts:['pass.centerReception']}); f.engine.pump();
  assert.equal(f.calls[0].u.phraseId,'centro');assert.equal(f.calls[0].u.priority,30);
  f.setTime(720);
  const flight = { ...base, ball: { state:'flight', kind:'shot', shot:{ revision:8 } } };
  f.engine.setContext(flight);f.push('s','shot',{context:flight});f.engine.pump();
  assert.equal(f.calls[0].stopped,true);assert.equal(f.calls[1].u.phraseId,'tira');
});
await test('presa centrale prima di fallo, arretramento o passaggio: scade anche a pari possesso', () => {
  const held = { ...base, state:'play', teams:[{idx:0,goalX:12.5}],
    ball:{ state:'held', holder:{ identity:'ITA:6', x:10, z:.2, team:0 } } };
  for (const updated of [
    {...held,phase:'pause',state:'stop'}, {...held,ball:{...held.ball,freeThrow:true}},
    {...held,ball:{...held.ball,holder:{...held.ball.holder,x:5}}},
    {...held,ball:{state:'flight',kind:'pass'}},
  ]){
    const f=fixture([phrase('riceve','pass')]);f.engine.setContext(held);
    f.push('c','pass',{context:held,facts:['pass.centerReception']});f.setTime(120);
    f.engine.setContext(updated);f.engine.pump();assert.equal(f.calls.length,0);
    assert.ok(f.engine.getDebug().log.some(e=>e.reason==='stale-pass'));
  }
});
await test('fine warm prima dell’esito: sveglia il controller, non aspetta il tick250ms', async () => {
  let ready = false, finish;
  const f = fixture([phrase('tira', 'shot')], { canPlay: () => ready || 'clip-not-ready',
    warm: () => new Promise(resolve => { finish = () => { ready = true; resolve(true); }; }) });
  const context = { ...base, ball: { state: 'flight', kind: 'shot', shot: { revision: 1 } } };
  f.engine.setContext(context); f.push('s', 'shot', { context }); f.engine.pump();
  f.setTime(30); finish(); await Promise.resolve();
  assert.equal(f.wakes, 2); f.engine.pump(); assert.equal(f.calls[0].time, 30);
});
await test('esito già deciso durante warm: non racconta il tiro in ritardo', async () => {
  let ready = false, finish;
  const f = fixture([phrase('tira', 'shot')], { canPlay: () => ready || 'clip-not-ready',
    warm: () => new Promise(resolve => { finish = () => { ready = true; resolve(true); }; }) });
  const context = { ...base, ball: { state: 'flight', kind: 'shot', shot: { revision: 1 } } };
  f.engine.setContext(context); f.push('s', 'shot', { context }); f.engine.pump();
  f.setTime(200); f.engine.setContext({ ...base, ball: { state: 'held' } }); finish(); await Promise.resolve(); f.engine.pump();
  assert.equal(f.calls.length, 0); assert.ok(f.engine.getDebug().log.some(e => e.reason === 'stale-shot'));
});
await test('stessa attesa mantiene il candidato ordinario e il suo TTL', async () => {
  let ready = false, finish;
  const f = fixture([phrase('passa', 'pass')], { canPlay: () => ready || 'clip-not-ready',
    warm: () => new Promise(resolve => { finish = () => { ready = true; resolve(true); }; }) });
  f.push('p', 'pass'); f.engine.pump(); const expires = f.engine.getDebug().queue[0].event.expiresAt;
  f.setTime(40); finish(); await Promise.resolve(); f.engine.pump();
  assert.equal(f.calls[0].u.phraseId, 'passa'); assert.equal(f.calls[0].u.expiresAt, expires);
});
await test('il gol interrompe comunque la chiamata del tiro e passa davanti', () => {
  const f = fixture([phrase('tira', 'shot'), phrase('gol', 'goal')]);
  f.push('s', 'shot'); f.engine.pump(); f.setTime(150); f.push('g', 'goal'); f.engine.pump();
  assert.equal(f.calls[0].stopped, true); assert.equal(f.calls[1].u.phraseId, 'gol');
});
await test('non spezza l’ultima sillaba di Tira: gol dopo la coda breve, entro220ms', () => {
  const f = fixture([phrase('tira', 'shot'), phrase('gol', 'goal')]);
  f.push('s', 'shot'); f.engine.pump(); f.setTime(400);
  const goal = { ...base, score: [1, 0], phase: 'pause', state: 'goal' };
  f.engine.setContext(goal); f.push('g', 'goal', { context: goal, ttl: 9000 }); f.engine.pump();
  assert.equal(f.calls[0].stopped, false); assert.equal(f.calls.length, 1);
  const wakes = f.wakes; f.setTime(600); f.calls[0].end(); assert.equal(f.wakes, wakes + 1);
  f.engine.pump(); assert.equal(f.calls[1].u.phraseId, 'gol'); assert.equal(f.calls[1].time, 600);
});
await test('un fallo ordinario coperto da una voce non viene annunciato dopo la ripresa', () => {
  const f = fixture([phrase('passa', 'pass'), phrase('fallo', 'ordinary_foul')]);
  f.push('p', 'pass'); f.engine.pump(); f.setTime(160); f.push('f', 'ordinary_foul', { ttl: 3500 });
  f.setTime(1600); f.calls[0].end(); f.engine.pump();
  assert.equal(f.calls.length, 1); assert.ok(f.engine.getDebug().log.some(e => e.eventId === 'f' && e.reason === 'expired'));
});
await test('il replay lascia spazio a B anziché raccontare un cambio ordinario', () => {
  const f = fixture([phrase('gol', 'goal'), phrase('cambio', 'substitution_completed'),
    { ...phrase('analisi', 'replay'), speaker: 'analyst' }]);
  const context = { ...base, phase: 'pause', state: 'goal' };
  f.engine.setContext(context); f.push('g', 'goal', { context, chainId: 'goal-chain', ttl: 9000 }); f.engine.pump(); f.calls[0].end();
  f.setTime(1000); f.push('c', 'substitution_completed', { context }); f.engine.pump(); assert.equal(f.calls[1].u.phraseId, 'cambio');
  f.setTime(1100); const replay = { ...context, phase: 'replay', replay: { id: 1, phase: 'replay', remainingMs: 7000 } };
  f.engine.configure({ replayAnalystChance: 1, analystRatio: 1, analystGapMs: 0 }); f.engine.setContext(replay);
  f.push('r', 'replay', { context: replay, chainId: 'goal-chain' }); f.engine.pump();
  assert.equal(f.calls[1].stopped, true); assert.equal(f.calls[2].u.phraseId, 'analisi');
  assert.ok(f.engine.getDebug().log.some(e => e.reason === 'replay-focus'));
});
console.log(`PASS urgenza v124: ${cases} gruppi, output controllato, nessuna valutazione acustica`);
