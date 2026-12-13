import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { topicForPhrase, topicCooldownFor } from '../src/telecronaca/argomenti.js';
import { createMemory } from '../src/telecronaca/memoria.js';
import { selectPhrase } from '../src/telecronaca/selettore.js';

const catalog = JSON.parse(await readFile(new URL('../src/telecronaca/dati/frasi-audio-v122.json', import.meta.url), 'utf8'));
const byId = new Map(catalog.phrases.map(p => [p.id, p]));
const baseFacts = ['replay.confirmedGoalAction', 'goal.confirmed'];
const polso = 'shot.gesture.polso', lontano = 'shot.distanceAtReleaseAboveConfiguredLongRangeThreshold';
const options = { familyCooldownMs: 0, phraseCooldownMs: 0, topicCooldownMs: { analyst: 45000, play_by_play: 8000 } };
let cases = 0;
function check(name, run) { run(); cases++; console.log('PASS', name); }
function analyst(id, extra = [], { relevance = extra.length ? 2 : 0, semanticGroup } = {}) {
  return { id, event: 'replay', speaker: 'analyst', text: `Commento ${id}.`,
    requiredFacts: [...baseFacts, ...extra], cooldownMs: 0, family: 'analysis', relevance, semanticGroup };
}
function remember(memory, phrase, time, overrides = {}) {
  memory.record({ ...phrase, phraseId: phrase.id, topic: topicForPhrase(phrase),
    subjectId: phrase.subject?.id, ...overrides }, time);
}
function choose(phrases, memory, now, facts = [polso, lontano], config = options, speaker = 'analyst') {
  return selectPhrase({ phrases, memory, now, config, speaker,
    event: { type: 'replay', id: 'real-replay', facts: [...baseFacts, ...facts] } });
}

check('vecchie e nuove frasi condividono il tema senza cambiare cataloghi', () => {
  const pairs = [
    ['w7v121_replay_polso', 'w7v122_replay_polso_01'],
    ['w7v121_replay_distance', 'w7v122_replay_lontano_01'],
    ['w7v121_replay_keeper_position', 'w7v122_replay_posizione_01'],
    ['w7v121_replay_release', 'w7v122_replay_principio_01'],
    ['w7v104_pass_play_by_play_003', 'w7v122_pass_circolazione_01'],
    ['w7v121_pass_long_center', 'w7v122_pass_centro_01'],
    ['w7v102_goal_level_analysis_001', 'w7v122_goal_pareggio_01'],
  ];
  for (const [oldId, newId] of pairs) {
    assert.ok(byId.has(oldId), oldId); assert.ok(byId.has(newId), newId);
    assert.equal(topicForPhrase(byId.get(oldId)), topicForPhrase(byId.get(newId)), `${oldId} / ${newId}`);
  }
  assert.ok(catalog.phrases.every(p => typeof topicForPhrase(p) === 'string'));
});

check('la classificazione non legge il testo né inventa un tema tecnico dalle parole', () => {
  const metadataOnly = { event: 'replay', requiredFacts: [...baseFacts, polso],
    get text() { throw Error('Il testo non deve essere letto'); } };
  assert.equal(topicForPhrase(metadataOnly), 'replay:polso');
  assert.equal(topicForPhrase({ event: 'replay', requiredFacts: baseFacts, text: 'Una beduina fantastica.' }), 'replay:principio');
  assert.equal(topicForPhrase({ event: 'replay', requiredFacts: ['replay.actualPlaybackActive'] }), 'replay:generico');
  assert.equal(topicForPhrase({ kind: 'player_name', event: 'shot', semanticGroup: 'shot:polso' }), null);
  assert.equal(topicForPhrase({ text: 'Tiro di polso!' }), null);
});

check('il tema fresco precede il sinonimo tecnico, con specificità fra i temi freschi', () => {
  const memory = createMemory({ seed: 1 });
  const first = analyst('polso-old', [polso]), synonym = analyst('polso-new', [polso], { semanticGroup: 'replay:polso' });
  const distance = analyst('distance', [lontano]), principle = analyst('principle');
  remember(memory, first, 1000);
  assert.equal(choose([synonym, distance, principle], memory, 2000).phrase.id, 'distance');
  remember(memory, distance, 2000);
  assert.equal(choose([synonym, distance, principle], memory, 3000).phrase.id, 'principle');
});

check('conteggio individuale fresco è utilizzabile solo quando il fatto è confermato', () => {
  const memory = createMemory({ seed: 3 });
  const technical = analyst('polso', [polso]), milestone = analyst('three', ['player_hat_trick'], { semanticGroup: 'replay_tre_gol' });
  remember(memory, technical, 1000);
  assert.equal(choose([technical, milestone], memory, 2000, [polso, 'player_hat_trick']).phrase.id, 'three');
  assert.equal(choose([technical, milestone], memory, 2000, [polso]).phrase.id, 'polso');
  assert.equal(topicForPhrase({ ...milestone, semanticGroup: 'replay_cinque_gol' }), topicForPhrase(milestone));
});

check('se tutti i temi sono recenti il fallback sceglie il meno recente e varia il testo', () => {
  const memory = createMemory({ seed: 1 });
  const first = analyst('old-polso', [polso]), second = analyst('new-polso', [polso]);
  const distance = analyst('distance', [lontano]), principle = analyst('principle');
  remember(memory, first, 10000); remember(memory, distance, 20000); remember(memory, principle, 30000);
  const result = choose([first, second, distance, principle], memory, 31000);
  assert.equal(result.phrase.id, 'new-polso');
  assert.equal(topicForPhrase(result.phrase), 'replay:polso');
});

check('i cognomi non sono un unico argomento e conservano la pausa per identità', () => {
  const memory = createMemory({ seed: 4 });
  const name = id => ({ id, event: 'pass', speaker: 'play_by_play', text: `${id}.`, kind: 'player_name',
    family: 'name', cooldownMs: 0, requiredFacts: [], subject: { role: 'receiver', id } });
  const first = name('ITA:first'), second = name('ITA:second');
  remember(memory, first, 0);
  const event = identity => ({ type: 'pass', id: 'pass', facts: [], subjectIds: { receiver: identity } });
  const result = selectPhrase({ phrases: [first, second], memory, now: 1000, speaker: 'play_by_play', config: options, event: event(second.id) });
  assert.equal(result.phrase.id, second.id); assert.equal(topicForPhrase(second), null);
  assert.equal(selectPhrase({ phrases: [first], memory, now: 1000, config: options, event: event(first.id) }), null);
  assert.equal(memory.canUse(first, 1000, options).reason, 'name-cooldown');
});

check('preferenze semantiche non aggirano guardie, cooldown della frase o famiglia', () => {
  const memory = createMemory({ seed: 2 });
  const protectedPhrase = { ...analyst('protected', [polso]), cooldownMs: 45000 };
  remember(memory, protectedPhrase, 0);
  assert.equal(choose([protectedPhrase], memory, 1000), null);
  const freshButFalse = analyst('unverified', ['shot.goalkeeperTouchObserved']);
  assert.equal(choose([freshButFalse], memory, 1000), null);
  const freshSameFamily = analyst('fresh', [lontano]);
  assert.equal(choose([freshSameFamily], memory, 1000, [lontano], { ...options, familyCooldownMs: 10000 }), null);
});

check('disattivato conserva rilevanza e sequenza privata, senza draw casuali aggiunti', () => {
  const phrases = [analyst('polso', [polso]), analyst('distance', [lontano]), analyst('principle')];
  const without = createMemory({ seed: 'same-sequence' }), disabled = createMemory({ seed: 'same-sequence' });
  for (let n = 0; n < 20; n++) {
    const config = { familyCooldownMs: 0, phraseCooldownMs: 0 };
    const first = choose(phrases, without, n * 10000, [polso, lontano], config);
    const second = choose(phrases, disabled, n * 10000, [polso, lontano], { ...config, topicCooldownMs: 0 });
    assert.equal(first.phrase.id, second.phrase.id); assert.notEqual(first.phrase.id, 'principle');
    remember(without, first.phrase, n * 10000); remember(disabled, second.phrase, n * 10000);
  }
});

check('intervalli per voce e reset non lasciano una memoria semantica della gara precedente', () => {
  assert.equal(topicCooldownFor(options, 'analyst'), 45000);
  assert.equal(topicCooldownFor(options, 'play_by_play'), 8000);
  assert.equal(topicCooldownFor({}, 'analyst'), 0);
  assert.equal(topicCooldownFor({ topicCooldownMs: 2000 }, 'analyst'), 2000);
  const memory = createMemory({ seed: 1 }), phrase = analyst('polso', [polso]);
  remember(memory, phrase, 500); assert.equal(memory.getHistory()[0].topic, 'replay:polso');
  memory.reset(); assert.deepEqual(memory.getHistory(), []);
});

check('replay: gesto confermato prima di un dato generico, alternanza e guardie intatte', () => {
  const technical = analyst('polso', [polso]);
  const statistical = analyst('massimo', ['history.currentMarginIsNewMaximumForTeam']);
  const memory = createMemory({ seed: 1 });
  const config = { ...options, preferTechnicalReplay: true };
  const facts = [polso, 'history.currentMarginIsNewMaximumForTeam'];
  assert.equal(choose([statistical, technical], memory, 1000, facts, config).phrase.id, 'polso');
  remember(memory, technical, 1000);
  assert.equal(choose([statistical, technical], memory, 5000, facts, config).phrase.id, 'massimo');
  assert.equal(choose([statistical, technical], memory, 50000, facts.slice(1), config).phrase.id, 'massimo');
});

console.log(`PASS argomenti telecronaca: ${cases} gruppi`);
