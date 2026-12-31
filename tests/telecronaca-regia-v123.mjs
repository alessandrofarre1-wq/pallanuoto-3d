import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';

let cases = 0;
const test = async (name, fn) => { await fn(); cases++; console.log(`PASS ${name}`); };
const base = { matchId: 'regia', phase: 'pause', state: 'goal', score: [1, 0], period: 1, clock: 100, possession: 0 };
const phrase = (id, event, speaker = 'play_by_play', extra = {}) => ({ id, event, speaker, text: id,
  variables: [], bindings: {}, mode: 'guarded', requiredFacts: [], family: event, ...extra });
function fixture(phrases, config = {}, overrides = {}) {
  let time = 0;
  const calls = [];
  const output = { canPlay: () => true, durationMs: () => 1800,
    play(utterance, cb) { const call = { utterance, end: () => cb.onEnd() }; calls.push(call); return { stop: call.end }; }, ...overrides };
  const engine = createCommentaryEngine({ phrases, clock: () => time, output,
    config: { minGapMs: 0, analystGapMs: 0, maxPerMinute: 0, analystRatio: 1,
      protectCriticalEvents: true, preferReplayAnalysis: true, maxAnalysesPerChain: 1,
      fitReplayWindow: true, replayMarginMs: 220, phraseCooldownMs: 45000, familyCooldownMs: 10000,
      replayAnalystChance: 1, ...config } });
  engine.reset(base.matchId); engine.setContext(base);
  return { engine, calls, setTime(t) { time = t; }, event(id, type, extra = {}) {
    return { id, type, chainId: 'tiro-1', context: base, time, ttl: 9000, ...extra };
  }, replay(remainingMs = 7000) {
    const context = { ...base, phase: 'replay', replay: { id: 1, phase: 'replay', remainingMs }, replayChainId: 'tiro-1' };
    engine.setContext(context); return context;
  } };
}
const catalog = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/frasi-audio-v122.json', import.meta.url))).phrases;
await test('due gol reali distinti a sei secondi: due chiamate, senza riusare la frase', () => {
  const goals = catalog.filter(p => p.event === 'goal' && p.speaker === 'play_by_play' && p.requiredFacts.length === 1 && p.requiredFacts[0] === 'goal.confirmed');
  assert.ok(goals.length >= 2);
  const f = fixture(goals);
  f.engine.push(f.event('g1', 'goal', { facts: ['goal.confirmed'] })); f.calls[0].end(); f.setTime(6000);
  const context = { ...base, score: [2, 0] }; f.engine.setContext(context);
  f.engine.push(f.event('g2', 'goal', { context, chainId: 'tiro-2', facts: ['goal.confirmed'] }));
  assert.equal(f.calls.length, 2); assert.notEqual(f.calls[0].utterance.phraseId, f.calls[1].utterance.phraseId);
  assert.equal(f.calls[1].utterance.eventId, 'g2');
});
await test('la protezione del gol conserva il cooldown degli eventi ordinari', () => {
  const f = fixture([phrase('p1', 'pass'), phrase('p2', 'pass')], { analystRatio: 0 });
  f.engine.push(f.event('p1', 'pass')); f.calls[0].end(); f.setTime(6000);
  f.engine.push(f.event('p2', 'pass'));
  assert.equal(f.calls.length, 1);
  assert.ok(f.engine.getDebug().log.some(e => e.reason === 'family-cooldown'));
});
await test('B attende il replay nativo e risponde alla stessa catena una sola volta', () => {
  const f = fixture([phrase('gol', 'goal'), phrase('analisi-gol', 'goal', 'analyst'),
    phrase('introduzione', 'replay'), phrase('analisi-replay', 'replay', 'analyst')]);
  f.engine.push(f.event('g', 'goal')); f.calls[0].end(); f.setTime(1000); f.engine.pump();
  assert.equal(f.calls.length, 1, 'nessuna analisi nella breve esultanza prima del filmato');
  const context = f.replay(); f.engine.push(f.event('r1', 'replay', { context, replayId: 1 }));
  assert.equal(f.calls.length, 2); assert.equal(f.calls[1].utterance.speaker, 'analyst');
  f.calls[1].end(); f.engine.push(f.event('r2', 'replay', { context, replayId: 1 }));
  assert.equal(f.calls.length, 2, 'niente secondo commento o introduzione tardiva sullo stesso tiro');
  assert.ok(f.engine.getDebug().log.some(e => e.reason === 'analysis-already-covered'));
});
await test('il limite di analisi si azzera nella partita nuova', () => {
  const f = fixture([phrase('gol', 'goal'), phrase('analisi', 'replay', 'analyst')]);
  for (let i = 0; i < 2; i++) {
    if (i) { f.engine.reset('regia'); f.engine.setContext(base); }
    f.engine.push(f.event(`g${i}`, 'goal')); f.calls.at(-1).end();
    const context = f.replay(); f.engine.push(f.event(`r${i}`, 'replay', { context, replayId: 1 }));
    assert.equal(f.calls.at(-1).utterance.speaker, 'analyst'); f.calls.at(-1).end();
  }
  assert.equal(f.calls.length, 4);
});
await test('seleziona una clip che può finire nel tempo effettivo del replay', () => {
  const f = fixture([phrase('gol', 'goal'), phrase('lunga', 'replay', 'analyst'), phrase('breve', 'replay', 'analyst')], {},
    { durationMs: u => u.phraseId === 'lunga' ? 6000 : 1400 });
  f.engine.push(f.event('g', 'goal')); f.calls[0].end();
  const context = f.replay(2000); f.engine.push(f.event('r', 'replay', { context, replayId: 1 }));
  assert.equal(f.calls.at(-1).utterance.phraseId, 'breve');
});
await test('sottrae il tempo trascorso dall’ultima osservazione prima di avviare B', () => {
  const f = fixture([phrase('gol', 'goal'), phrase('analisi', 'replay', 'analyst')], { autoPump: false });
  f.engine.push(f.event('g', 'goal')); f.engine.pump(); f.calls[0].end();
  const context = f.replay(2200); f.engine.push(f.event('r', 'replay', { context, replayId: 1 }));
  f.setTime(300); f.engine.pump();
  assert.equal(f.calls.length, 1);
  assert.ok(f.engine.getDebug().log.some(e => e.reason === 'replay-window-too-short' && e.remainingMs === 1900));
});
await test('nessuna stima fittizia quando durata o finestra non sono note', () => {
  for (const [remaining, duration] of [[null, 1000], [3000, null], [NaN, 1000]]) {
    const f = fixture([phrase('gol', 'goal'), phrase('analisi', 'replay', 'analyst')], {}, { durationMs: () => duration });
    f.engine.push(f.event('g', 'goal')); f.calls[0].end();
    const context = f.replay(remaining); f.engine.push(f.event('r', 'replay', { context, replayId: 1 }));
    assert.equal(f.calls.length, 1); assert.ok(f.engine.getDebug().log.some(e => e.reason === 'replay-window-unknown'));
  }
});
await test('il riscaldamento non prolunga finestra e TTL, né avvia una clip ormai troppo lunga', async () => {
  let ready = false, finishWarm;
  const f = fixture([phrase('gol', 'goal'), phrase('analisi', 'replay', 'analyst')], {}, {
    canPlay: u => u.phraseId === 'gol' || ready ? true : 'clip-not-ready',
    warm: () => new Promise(resolve => { finishWarm = () => { ready = true; resolve(true); }; }),
  });
  f.engine.push(f.event('g', 'goal')); f.calls[0].end();
  const context = f.replay(2200); f.engine.push(f.event('r', 'replay', { context, replayId: 1, ttl: 3000 }));
  assert.equal(f.engine.getDebug().queue[0].event.expiresAt, 3000);
  f.setTime(500); finishWarm(); await Promise.resolve(); f.engine.pump();
  assert.equal(f.calls.length, 1);
  assert.ok(f.engine.getDebug().log.some(e => e.reason === 'replay-window-too-short'));
});
await test('una chiamata gol urgente non viene scartata dal limite delle analisi', () => {
  const f = fixture([phrase('gol', 'goal')], {}, { durationMs: () => 4000 });
  const context = f.replay(200); f.engine.push(f.event('g', 'goal', { context }));
  assert.equal(f.calls.length, 1); assert.equal(f.calls[0].utterance.phraseId, 'gol');
});
for(const seguito of ['spazio','senza lettura','nuovo ricevente','fallo','tiro','periodo','palla avversaria','silenzio tecnico']){
  await test('risposta tecnica dopo una chiamata realmente udita · '+seguito,()=>{
    const tattica='tactics.pressureToSpace',presa='pass.receptionConfirmed';
    const f=fixture([
      phrase('apertura','pass','play_by_play',{requiredFacts:[presa]}),
      phrase('lettura','pass','analyst',{family:'tattica',requiredFacts:[presa,tattica],editorialKind:'analysis'}),
    ],{naturalEditorial:true,analystRatio:seguito==='silenzio tecnico'?0:.3,analystGapMs:1350});
    const campo={...base,phase:'live',state:'play',quietAnalysisAllowed:true,
      ball:{state:'held',holder:{identity:'b'}}};
    f.engine.setContext(campo);
    f.engine.push(f.event('scambio','pass',{context:campo,subjectIds:{receiver:'b'},
      facts:seguito==='senza lettura'?[presa]:[presa,tattica]}));
    assert.deepEqual(f.calls.map(c=>c.utterance.phraseId),['apertura']);
    f.setTime(300);f.calls[0].end();f.setTime(320);f.engine.pump();
    assert.equal(f.calls.length,1,'le voci respirano tra una battuta e l’altra');
    if(seguito==='nuovo ricevente'){
      const nuovo={...campo,ball:{state:'held',holder:{identity:'c'}}};
      f.engine.setContext(nuovo);f.engine.push(f.event('successivo','pass',{context:nuovo,chainId:'scambio-due',facts:[presa]}));
    }else if(seguito==='fallo'){
      f.engine.setContext({...campo,phase:'pause',state:'stop',ball:{freeThrow:true}});
    }else if(seguito==='tiro'){
      f.engine.setContext({...campo,quietAnalysisAllowed:false,ball:{state:'flight',kind:'shot'}});
    }else if(seguito==='periodo')f.engine.setContext({...campo,period:campo.period+1});
    else if(seguito==='palla avversaria')f.engine.setContext({...campo,possession:1});
    f.setTime(1000);f.engine.pump();
    assert.equal(f.calls.some(c=>c.utterance.phraseId==='lettura'),seguito==='spazio');
  });
}
console.log(`PASS regia v123: ${cases} gruppi; output controllato, non prova di ascolto o partita reale`);
