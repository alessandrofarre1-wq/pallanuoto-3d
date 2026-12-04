import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';
import { createMemory } from '../src/telecronaca/memoria.js';
import { resolvePhrase } from '../src/telecronaca/selettore.js';
import { createScheduler } from '../src/telecronaca/scheduler.js';

let cases = 0;
function test(name, fn) { fn(); cases++; console.log(`PASS ${name}`); }
const p = (id, event = 'shot', extra = {}) => ({ id, event, speaker: 'play_by_play', intensity: 'medium',
  text: 'Tira {player}.', variables: ['player'], family: id, requiredFacts: [], bindings: { player: 'actor' }, mode: 'allow', ...extra });
const base = { matchId: 'gara-1', phase: 'live', state: 'play', score: [0, 0], period: 1, clock: 150, shotClock: 20, possession: 0 };
function fixture(phrases = [p('tiro')], config = {}, outputOverrides = {}) {
  let time = 0, current = 0, max = 0;
  const calls = [];
  const output = {
    canPlay: () => true,
    play(utterance, callbacks) {
      current++; max = Math.max(max, current);
      let closed = false;
      const call = { utterance, callbacks, stopped: false, end() { if (closed) return; closed = true; current--; callbacks.onEnd(); } };
      calls.push(call);
      return { stop() { if (closed) return; call.stopped = true; closed = true; current--; callbacks.onEnd(); } };
    }, ...outputOverrides,
  };
  const engine = createCommentaryEngine({ phrases, clock: () => time, output,
    config: { minGapMs: 0, analystGapMs: 0, maxPerMinute: 0, analystRatio: 0, ...config } });
  engine.reset(base.matchId); engine.setContext(base);
  return { engine, calls, setTime(t) { time = t; }, get max() { return max; },
    event(id, type = 'shot', extra = {}) { return { id, type, time, context: base, roles: { actor: 'Di Fulvio' }, facts: [], ...extra }; },
    get current() { return current; } };
}

test('una sola voce; seconda frase attende la fine della prima', () => {
  const f = fixture([p('a'), p('b')], { phraseCooldownMs: 0, familyCooldownMs: 0 });
  f.engine.push(f.event('e1')); f.engine.push(f.event('e2')); f.engine.pump();
  assert.equal(f.calls.length, 1); assert.equal(f.current, 1);
  f.calls[0].end(); f.engine.pump();
  assert.equal(f.calls.length, 2); assert.equal(f.max, 1);
  assert.equal(f.engine.getMemory().history[0].text, 'Tira Di Fulvio.');
  assert.equal(f.engine.getDebug().log.find(x => x.reason === 'played').priority, 40);
});
test('callback osservativo accoda soltanto; selezione e voce attendono il pump indipendente', () => {
  const f = fixture([p('a')], { autoPump: false });
  f.engine.push(f.event('e1'));
  assert.equal(f.calls.length, 0, 'un evento del motore non avvia la selezione dentro il game loop');
  assert.equal(f.engine.getDebug().queue.length, 1);
  f.engine.pump();
  assert.equal(f.calls.length, 1);
  f.calls[0].end(); f.engine.push(f.event('e2')); f.engine.setPaused(true); f.engine.pump();
  assert.equal(f.calls.length, 1, 'pausa precedente al tick elimina la battuta ancora da avviare');
});
test('presa o nuovo lancio rendono obsoleto il tiro in coda anche senza cambio possesso', () => {
  const f = fixture([p('a')], { autoPump: false });
  const flight = { ...base, ball: { state: 'flight', kind: 'shot', shot: { revision: 1 } } };
  f.engine.setContext(flight); f.engine.push(f.event('e1', 'shot', { context: flight, ttl: 5000 }));
  f.setTime(300); f.engine.setContext({ ...flight, ball: { state: 'held', kind: 'shot', shot: { revision: 1 } } });
  f.engine.pump(); assert.equal(f.calls.length, 0);
  assert.ok(f.engine.getDebug().log.some(x => x.reason === 'stale-shot'));
  f.engine.setContext(flight); f.engine.push(f.event('e2', 'shot', { context: flight, ttl: 5000 }));
  f.engine.setContext({ ...flight, ball: { state: 'flight', kind: 'shot', shot: { revision: 2 } } });
  f.engine.pump(); assert.equal(f.calls.length, 0);
});
test('gol interrompe analisi, elimina vecchio tiro e ignora callback tardiva', () => {
  const phrases = [p('gol', 'goal', { text: 'Gol!', variables: [], bindings: {} }),
    p('analisi', 'goal', { speaker: 'analyst', text: 'Terza rete personale.', variables: [], bindings: {}, requiredFacts: ['player_hat_trick'] }), p('tiro')];
  const f = fixture(phrases, { analystRatio: 1, phraseCooldownMs: 0, familyCooldownMs: 0 });
  const replay = { ...base, phase: 'replay' };
  f.engine.setContext(replay);
  f.engine.push(f.event('g1', 'goal', { context: replay, facts: ['player_hat_trick'] }));
  assert.equal(f.calls[0].utterance.speaker, 'play_by_play');
  f.calls[0].end(); f.engine.pump();
  assert.equal(f.calls[1].utterance.speaker, 'analyst');
  f.engine.push(f.event('tiro-in-coda', 'shot', { context: replay }));
  const late = f.calls[1].callbacks.onEnd;
  f.engine.push(f.event('g2', 'goal', { context: replay }));
  assert.equal(f.calls[1].stopped, true); assert.equal(f.calls.at(-1).utterance.eventId, 'g2');
  late(); f.engine.pump();
  assert.equal(f.engine.getDebug().active.eventId, 'g2');
  assert.ok(!f.engine.getDebug().queue.some(x => x.event.id === 'tiro-in-coda'));
  assert.equal(f.max, 1);
});
test('TTL elimina intervento in coda, non tronca una frase già iniziata', () => {
  const f = fixture([p('a'), p('b')], { phraseCooldownMs: 0, familyCooldownMs: 0 });
  f.engine.push(f.event('primo', 'shot', { ttl: 30 }));
  f.engine.push(f.event('scaduto', 'shot', { ttl: 20 }));
  f.setTime(40); f.engine.pump();
  assert.equal(f.calls[0].stopped, false); f.calls[0].end(); f.engine.pump();
  assert.equal(f.calls.length, 1);
  assert.ok(f.engine.getDebug().log.some(x => x.reason === 'expired' && x.eventId === 'scaduto'));
});
test('tutti i fatti richiesti devono essere espliciti, anche in modalità allow', () => {
  const f = fixture([p('condizionata', 'shot', { mode: 'allow', requiredFacts: ['shot.actualRelease', 'mano.sinistra'] })]);
  f.engine.push(f.event('parziale', 'shot', { facts: ['shot.actualRelease'] })); assert.equal(f.calls.length, 0);
  f.engine.push(f.event('completo', 'shot', { facts: ['shot.actualRelease', 'mano.sinistra'] })); assert.equal(f.calls.length, 1);
});
test('nessun placeholder sconosciuto o dato non finito raggiunge la voce', () => {
  const phrase = p('variabili', 'shot', { text: '{player}, {score}, {shots}', variables: ['player', 'score', 'shots'], bindings: { player: 'shooter', score: 'score', shots: 'shots' } });
  const event = { type: 'shot', roles: { actor: 'Portiere', shooter: 'Varga' }, variables: { score: '4 a 3', shots: 0 } };
  assert.equal(resolvePhrase(phrase, event).text, 'Varga, 4 a 3, 0');
  assert.equal(resolvePhrase(phrase, { ...event, variables: { score: '{inventato}', shots: 1 } }).ok, false);
  assert.equal(resolvePhrase(phrase, { ...event, variables: { score: '4 a 3', shots: NaN } }).ok, false);
  assert.equal(resolvePhrase(phrase, { ...event, roles: {} }).ok, false);
  assert.equal(resolvePhrase({ ...phrase, mode: 'disabled' }, event).ok, false);
});
test('snapshot di punteggio e identità restano coerenti; una nuova rete rende vecchia la frase', () => {
  const f = fixture([p('gol', 'goal', { text: '{player}: {score}', variables: ['player', 'score'], bindings: { player: 'actor', score: 'score' } })]);
  const ctx = { ...base, score: [1, 0] }, roles = { actor: 'Cannella' }, variables = { score: '1 a 0' };
  f.engine.setContext(ctx); f.engine.push(f.event('g', 'goal', { context: ctx, roles, variables }));
  roles.actor = 'Sostituto'; variables.score = '99 a 0'; ctx.score[0] = 99;
  assert.equal(f.calls[0].utterance.text, 'Cannella: 1 a 0');
  assert.deepEqual(f.calls[0].utterance.context.score, [1, 0]);
  f.engine.setContext({ score: [2, 0] }); assert.equal(f.calls[0].stopped, true);
});
test('cooldown di frase e famiglia; una diversa famiglia rimane disponibile', () => {
  const f = fixture([p('a', 'shot', { family: 'stesso-significato' }), p('b', 'shot', { family: 'stesso-significato' })]);
  f.engine.push(f.event('uno')); f.calls[0].end(); f.setTime(1000); f.engine.push(f.event('due'));
  assert.equal(f.calls.length, 1);
  assert.ok(f.engine.getDebug().log.some(x => x.reason === 'family-cooldown'));
  f.setTime(11000); f.engine.push(f.event('tre')); assert.equal(f.calls.length, 2);
  assert.notEqual(f.calls[0].utterance.phraseId, f.calls[1].utterance.phraseId);
  const memory = createMemory(); memory.record({ phraseId: 'a', family: 'f', speaker: 'play_by_play' }, 0);
  assert.equal(memory.canUse({ id: 'a', family: 'g' }, 119999).reason, 'phrase-cooldown');
  assert.equal(memory.canUse({ id: 'a', family: 'g' }, 120000).ok, true);
});
test('silenzio misurato dalla fine reale del clip; urgenza gol può interromperlo', () => {
  const f = fixture([p('tiro'), p('gol', 'goal', { text: 'Rete!', variables: [], bindings: {} })], { minGapMs: 1200, phraseCooldownMs: 0, familyCooldownMs: 0 });
  f.engine.push(f.event('s1')); f.setTime(5000); f.calls[0].end();
  f.engine.push(f.event('s2')); assert.equal(f.calls.length, 1);
  f.setTime(6199); f.engine.pump(); assert.equal(f.calls.length, 1);
  f.setTime(6200); f.engine.pump(); assert.equal(f.calls.length, 2);
  f.calls[1].end(); f.engine.push(f.event('g1', 'goal')); assert.equal(f.calls.length, 3);
});
test('B risponde soltanto alla stessa catena in pausa/replay, mai prima della chiamata A', () => {
  const f = fixture([p('a', 'goal'), p('b', 'goal', { speaker: 'analyst' })], { analystRatio: 1, analystGapMs: 3000 });
  f.engine.push(f.event('g', 'goal')); assert.equal(f.calls[0].utterance.speaker, 'play_by_play');
  f.calls[0].end(); f.engine.pump(); assert.equal(f.calls.length, 1, 'diretta concitata: B tace');
  f.engine.setContext({ phase: 'replay' }); f.setTime(2999); f.engine.pump(); assert.equal(f.calls.length, 1);
  f.setTime(3000); f.engine.pump(); assert.equal(f.calls.length, 2); assert.equal(f.calls[1].utterance.speaker, 'analyst');
});
test('pausa tecnica, disabilitazione, menu, reset e dispose fermano voce e coda', () => {
  for (const action of ['pause', 'disable', 'menu', 'reset', 'dispose']) {
    const f = fixture([p('a')], { phraseCooldownMs: 0, familyCooldownMs: 0 });
    f.engine.push(f.event('primo')); f.engine.push(f.event('secondo'));
    const end = f.calls[0].callbacks.onEnd;
    if (action === 'pause') f.engine.setPaused(true);
    if (action === 'disable') f.engine.setEnabled(false);
    if (action === 'menu') f.engine.setContext({ phase: 'menu' });
    if (action === 'reset') f.engine.reset('gara-2');
    if (action === 'dispose') f.engine.dispose();
    assert.equal(f.calls[0].stopped, true); assert.equal(f.engine.getDebug().queue.length, 0);
    end(); f.engine.pump(); assert.equal(f.calls.length, 1);
    if (action === 'pause') { f.engine.setPaused(false); f.engine.push(f.event('nuovo')); assert.equal(f.calls.length, 2); }
  }
});
test('cambio possesso/tempo/partita elimina tiro obsoleto; gol tollera ripresa breve', () => {
  for (const change of [{ possession: 1 }, { period: 2 }, { matchId: 'altra' }, { phase: 'ended' }]) {
    const f = fixture(); f.engine.push(f.event('tiro')); f.engine.setContext(change); assert.equal(f.calls[0].stopped, true);
  }
  const f = fixture([p('gol', 'goal')]); f.engine.push(f.event('g', 'goal')); f.engine.setContext({ possession: 1, phase: 'replay' });
  assert.equal(f.calls[0].stopped, false);
});
test('fine partita usa il risultato definitivo e non riparte dopo dispose', () => {
  const f = fixture([p('fine', 'match_end', { text: 'Vince {winner} per {score_winner} a {score_loser}.', variables: ['winner', 'score_winner', 'score_loser'], bindings: { winner: 'winner', score_winner: 'score_winner', score_loser: 'score_loser' } })]);
  const context = { ...base, phase: 'ended', state: 'over', score: [9, 8], period: 4, clock: 0 };
  f.engine.setContext(context); f.engine.push(f.event('fine', 'match_end', { context, variables: { winner: 'Italia', score_winner: 9, score_loser: 8 } }));
  assert.equal(f.calls[0].utterance.text, 'Vince Italia per 9 a 8.');
  f.engine.dispose(); assert.equal(f.engine.push(f.event('bis')), false);
});
test('asset assente: tenta una variante intera compatibile; assenza totale resta silenziosa', () => {
  const f = fixture([p('a'), p('b')], {}, { canPlay: u => u.phraseId === 'b' ? true : 'missing-clip' });
  f.engine.push(f.event('uno')); assert.equal(f.calls[0].utterance.phraseId, 'b');
  const empty = fixture([p('a')], {}, { canPlay: () => 'missing-clip' });
  empty.engine.push(empty.event('uno')); assert.equal(empty.calls.length, 0); assert.equal(empty.engine.getMemory().stats.total, 0);
  assert.ok(empty.engine.getDebug().log.some(x => x.reason === 'missing-clip'));
});
test('errore sincrono di output non registra un intervento pronunciato', () => {
  let stop = 0;
  const f = fixture([p('a')], {}, { play(u, cb) { cb.onError(new Error('decode fallita')); return { stop() { stop++; } }; } });
  f.engine.push(f.event('errore')); assert.equal(f.engine.getMemory().stats.total, 0); assert.ok(stop > 0);
  assert.equal(f.engine.getDebug().active, null);
});
test('scheduler regge callback di fine sincrona e reset rientrante senza sorgenti orfane', () => {
  let stopped = 0, scheduler;
  scheduler = createScheduler({ clock: () => 0, output: { canPlay: () => true, play(u, cb) { cb.onEnd(); return { stop() { stopped++; } }; } } });
  assert.equal(scheduler.start({ id: 'uno' }).ok, true); assert.equal(scheduler.getActive(), null);
  scheduler = createScheduler({ clock: () => 0, output: { canPlay: () => true, play() { scheduler.stop('reset'); return { stop() { stopped++; } }; } } });
  scheduler.start({ id: 'due' }); assert.equal(scheduler.getActive(), null); assert.equal(stopped, 1);
});
test('code, memoria e debug sono limitati; lo stesso evento non viene detto due volte', () => {
  const f = fixture([p('a')], { phraseCooldownMs: 0, familyCooldownMs: 0, queueLimit: 3, historyLimit: 8, debugLimit: 10 });
  const event = f.event('dup'); f.engine.push(event); assert.equal(f.engine.push(event), false);
  for (let i = 0; i < 80; i++) f.engine.push(f.event(`coda-${i}`));
  assert.ok(f.engine.getDebug().queue.length <= 3); assert.ok(f.engine.getDebug().log.length <= 10);
  f.calls[0].end(); f.engine.reset(base.matchId); f.engine.setContext(base);
  for (let i = 0; i < 80; i++) { f.engine.push(f.event(`storia-${i}`)); f.calls.at(-1).end(); }
  assert.equal(f.engine.getMemory().history.length, 8);
});
test('sequenza deterministica privata; nessun consumo del caso del gioco', () => {
  const run = () => {
    const f = fixture([p('a'), p('b'), p('c')], { phraseCooldownMs: 0, familyCooldownMs: 0, seed: 'commento' });
    for (let i = 0; i < 25; i++) { f.engine.push(f.event(`s-${i}`)); f.calls.at(-1).end(); }
    return f.calls.map(c => c.utterance.phraseId);
  };
  const previous = Math.random; Math.random = () => { throw new Error('caso globale usato'); };
  try { assert.deepEqual(run(), run()); } finally { Math.random = previous; }
});

test('frequenza limita le chiamate ordinarie ma non sopprime un gol', () => {
  const f = fixture([p('a'), p('gol', 'goal')], { maxPerMinute: 2, phraseCooldownMs: 0, familyCooldownMs: 0 });
  f.engine.push(f.event('s1')); f.calls.at(-1).end();
  f.setTime(3000); f.engine.push(f.event('s2')); f.calls.at(-1).end();
  f.setTime(6000); f.engine.push(f.event('s3')); assert.equal(f.calls.length, 2);
  assert.ok(f.engine.getDebug().log.some(x => x.reason === 'frequency-limit'));
  f.engine.push(f.event('g', 'goal')); assert.equal(f.calls.length, 3);
});
test('la quota B converge senza imporre voce tecnica alle azioni concitate', () => {
  const f = fixture([p('a', 'goal'), p('b', 'goal', { speaker: 'analyst' })], {
    analystRatio: .3, phraseCooldownMs: 0, familyCooldownMs: 0,
  });
  f.engine.setContext({ phase: 'replay' });
  for (let i = 0; i < 300; i++) {
    f.setTime(i * 10000);
    f.engine.push(f.event(`goal-${i}`, 'goal', { context: { ...base, phase: 'replay' } }));
    f.calls.at(-1).end(); f.engine.pump();
    if (f.engine.getDebug().active) f.calls.at(-1).end();
  }
  const a = f.calls.filter(c => c.utterance.speaker === 'play_by_play').length;
  const b = f.calls.filter(c => c.utterance.speaker === 'analyst').length;
  assert.equal(a, 300);
  assert.ok(b / (a + b) > .25 && b / (a + b) < .35, `quota B ${b / (a + b)}`);
  assert.equal(f.max, 1);
});

test('replay con nuovo ID: B risponde al gol della stessa catena usando il pacchetto reale', () => {
  const realCatalog = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/catalogo-v101.json', import.meta.url))).phrases;
  const pack = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/audio-v101.json', import.meta.url))).clips;
  const f = fixture(realCatalog, { analystRatio: .3, analystGapMs: 2800 }, {
    canPlay: u => pack.some(c => c.text === u.text && c.speaker === u.speaker) ? true : 'missing-clip',
  });
  f.engine.push(f.event('goal-a', 'goal', { chainId: 'tiro-1', facts: ['goal.confirmed', 'goal.correctScoringTeamAndScorer'] }));
  assert.equal(f.calls[0].utterance.phraseId, 'goal_471');
  f.setTime(2400); f.engine.setContext({ phase: 'replay' });
  f.engine.push(f.event('replay-b', 'replay', { chainId: 'tiro-1', context: { ...base, phase: 'replay' }, ttl: 5000 }));
  assert.equal(f.calls.length, 1);
  f.setTime(2500); f.calls[0].end(); f.engine.pump(); assert.equal(f.calls.length, 1);
  f.setTime(5300); f.engine.pump();
  assert.equal(f.calls.at(-1).utterance.phraseId, 'w7v101_replay_182');
  assert.equal(f.calls.at(-1).utterance.speaker, 'analyst');
  assert.equal(f.max, 1);
  const disconnected = fixture(realCatalog, { analystRatio: .3 }, { canPlay: u => pack.some(c => c.text === u.text && c.speaker === u.speaker) ? true : 'missing-clip' });
  disconnected.engine.setContext({ phase: 'replay' });
  disconnected.engine.push(disconnected.event('senza-gol', 'replay', { chainId: 'altra', context: { ...base, phase: 'replay' } }));
  assert.equal(disconnected.calls.length, 0, 'B non interviene senza una chiamata A collegata');
});

test('un nuovo rigore finale risolto rende obsoleti punteggio e tentativo, anche a reti regolari ferme', () => {
  const phrases = [p('gol-serie', 'shootout_goal', { text: 'Gol: {score}.', variables: ['score'], bindings: { score: 'score' } }),
    p('parata-serie', 'shootout_save', { text: 'Rigore parato.', variables: [], bindings: {} })];
  const first = { ...base, score: [7, 7], shootout: { score: [1, 0], attempts: [{ squadra: 0, gol: true }] } };
  const f = fixture(phrases, { phraseCooldownMs: 0, familyCooldownMs: 0 });
  f.engine.setContext(first);
  f.engine.push(f.event('goal-primo', 'shootout_goal', { context: first, variables: { score: '1 a 0' } }));
  f.engine.push(f.event('parata-vecchia-in-coda', 'shootout_save', { context: first }));
  const second = { ...first, shootout: { score: [1, 1], attempts: [...first.shootout.attempts, { squadra: 1, gol: true }] } };
  f.engine.setContext(second); f.engine.pump();
  assert.equal(f.calls[0].stopped, true); assert.equal(f.calls.length, 1);
  assert.deepEqual(f.engine.getDebug().context.score, [7, 7]);
  assert.ok(f.engine.getDebug().log.some(x => x.reason === 'stale-shootout-score'));
  assert.equal(f.engine.getDebug().queue.length, 0);
  const saved = fixture(phrases, { phraseCooldownMs: 0, familyCooldownMs: 0 });
  saved.engine.setContext(second);
  saved.engine.push(saved.event('parata-attiva', 'shootout_save', { context: second }));
  saved.engine.push(saved.event('parata-in-coda', 'shootout_save', { context: second }));
  const third = { ...second, shootout: { score: [1, 1], attempts: [...second.shootout.attempts, { squadra: 0, gol: false }] } };
  saved.engine.setContext(third); saved.engine.pump();
  assert.equal(saved.calls[0].stopped, true); assert.equal(saved.calls.length, 1);
  assert.equal(saved.engine.getDebug().queue.length, 0);
  assert.ok(saved.engine.getDebug().log.some(x => x.reason === 'stale-shootout-attempt'));
});

test('rigore urgente interrompe B; una chiamata ordinaria attende senza tagliare l’analisi', () => {
  const phrases = [p('a', 'goal'), p('b', 'goal', { speaker: 'analyst' }),
    p('rigore', 'penalty_awarded'), p('ordinario', 'shot')];
  const f = fixture(phrases, { analystRatio: 1 });
  const context = { ...base, phase: 'replay' };
  f.engine.setContext(context);
  f.engine.push(f.event('goal', 'goal', { context })); f.calls[0].end(); f.engine.pump();
  assert.equal(f.calls[1].utterance.speaker, 'analyst');
  assert.ok(f.calls[1].utterance.priority < 75, 'l’analisi del gol non eredita la sua urgenza');
  f.engine.push(f.event('shot', 'shot', { context }));
  assert.equal(f.calls[1].stopped, false); assert.equal(f.calls.length, 2);
  f.engine.push(f.event('penalty', 'penalty_awarded', { context }));
  assert.equal(f.calls[1].stopped, true); assert.equal(f.calls[2].utterance.phraseId, 'rigore');
  assert.ok(f.engine.getDebug().log.some(x => x.reason === 'priority-interrupt'));
  assert.equal(f.max, 1);
  const queued = fixture(phrases, { analystRatio: 1 });
  queued.engine.setContext(context);
  queued.engine.push(queued.event('goal', 'goal', { context }));
  queued.engine.push(queued.event('penalty', 'penalty_awarded', { context }));
  queued.calls[0].end(); queued.engine.pump();
  assert.equal(queued.calls[1].utterance.phraseId, 'rigore', 'il rigore supera anche l’analisi B ancora in coda');
});

// Misura isolata su tutti i 1011 record: non è una misura FPS del dispositivo.
const catalog = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/catalogo-v101.json', import.meta.url))).phrases;
const elapsed = [], bench = fixture(catalog, {}, { canPlay: () => 'missing-clip' });
for (let i = 0; i < 150; i++) {
  bench.setTime(i * 5000); const start = performance.now();
  bench.engine.push(bench.event(`bench-${i}`, ['goal', 'shot', 'pass', 'save', 'timeout'][i % 5]));
  elapsed.push(performance.now() - start);
}
elapsed.sort((a, b) => a - b);
console.log(JSON.stringify({ cases, benchmark: { events: elapsed.length, p50Ms: +elapsed[Math.floor(elapsed.length * .5)].toFixed(3), p95Ms: +elapsed[Math.floor(elapsed.length * .95)].toFixed(3), maxMs: +elapsed.at(-1).toFixed(3) }, bounded: { queue: bench.engine.getDebug().queue.length, debug: bench.engine.getDebug().log.length, memory: bench.engine.getMemory().history.length } }));
