import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { compileCatalog, loadInputs, serializeCatalog, PATHS, SOURCE_SHA256 } from '../strumenti/prepara-telecronaca.mjs';
import { resolvePhrase } from '../src/telecronaca/selettore.js';

const input = await loadInputs();
const source = JSON.parse(input.sourceBytes.toString('utf8'));
const catalog = compileCatalog(input);
const sourceHash = bytes => createHash('sha256').update(bytes).digest('hex');
const clone = () => ({ ...structuredClone(input), sourceBytes: Buffer.from(input.sourceBytes) });
let count = 0;
function test(name, fn) { fn(); count++; console.log(`PASS ${name}`); }
function bad(change, pattern) { const altered = clone(); change(altered); assert.throws(() => compileCatalog(altered), pattern); }
const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}{}]+/gu, ' ').trim();

test('originale byte esatto e conteggi dichiarati verificati sui dati', () => {
  assert.equal(SOURCE_SHA256, 'bdf4519542bde9bbb6a0d415e74db9323c7855a238e2d27728a66fcf3f7944f3');
  assert.equal(sourceHash(input.sourceBytes), SOURCE_SHA256);
  assert.equal(source.entries.length, 798);
  assert.equal(new Set(source.entries.map(e => e.id)).size, 798);
  assert.equal(new Set(source.entries.map(e => e.event)).size, 174);
  assert.equal(source.entries.filter(e => e.speaker === 'play_by_play').length, 574);
  assert.equal(source.entries.filter(e => e.speaker === 'analyst').length, 224);
  assert.equal(source.sources.length, 15);
});
test('mapping completo e disgiunto, nessuna categoria inventata o persa', () => {
  const events = input.mapping.events;
  assert.deepEqual([...new Set(events.map(e => e.event))].sort(), [...new Set(source.entries.map(e => e.event))].sort());
  assert.deepEqual(Object.fromEntries(['supported', 'derived', 'instrumentation', 'unavailable'].map(status => [status, events.filter(e => e.status === status).length])),
    { supported: 18, derived: 79, instrumentation: 61, unavailable: 16 });
  for (const row of events) { assert.ok(row.evidence.length); assert.ok(row.explanation); assert.ok(Array.isArray(row.guards)); if (row.status !== 'unavailable') assert.ok(row.guards.length); }
});
test('eligibilità esatta dei 798 ID, ontologia chiusa e originale conservato nel catalogo', () => {
  assert.deepEqual(Object.keys(input.eligibility.perId).sort(), source.entries.map(e => e.id).sort());
  assert.equal(input.eligibility.factOntology.closed, true);
  assert.equal(input.eligibility.factOntology.unknownFactValue, false);
  assert.equal(input.eligibility.factOntology.absentFactValue, false);
  for (const e of source.entries) {
    const compiled = catalog.phrases.find(p => p.id === e.id);
    assert.equal(compiled.text, e.text);
    assert.equal(compiled.event, e.event);
    assert.deepEqual(compiled.variables, e.variables);
    assert.deepEqual(compiled.requiredFacts, input.eligibility.perId[e.id].requiredFacts);
  }
  assert.deepEqual(catalog.counts.originalModes, { allow: 73, guarded: 666, disabled: 59 });
});
test('213 nuove frasi curate, voci 149/64 e nessun riempitivo identico normalizzato', () => {
  const additions = input.expansion.entries;
  assert.equal(additions.length, 213);
  assert.equal(additions.filter(e => e.speaker === 'play_by_play').length, 149);
  assert.equal(additions.filter(e => e.speaker === 'analyst').length, 64);
  const originalTexts = new Set(source.entries.map(e => normalize(e.text)));
  const newTexts = new Set();
  for (const entry of additions) {
    const text = normalize(entry.text);
    assert.ok(!originalTexts.has(text), `${entry.id}: duplicato originale`);
    assert.ok(!newTexts.has(text), `${entry.id}: duplicato incremento`);
    newTexts.add(text);
  }
  assert.equal(catalog.phrases.length, 1011);
  assert.equal(new Set(catalog.phrases.map(e => e.id)).size, 1011);
});
test('nelle nuove parate il tiratore nominato è distinto dal portiere attore', () => {
  const expected = new Map([
    ['w7v101_save_066', 'Il tiro di Tiratore A trova la parata di Portiere B.'],
    ['w7v101_save_069', 'Da vicino tira Tiratore A, ma arriva la parata di Portiere B!'],
    ['w7v101_save_070', 'Il pallonetto di Tiratore A viene parato da Portiere B.'],
  ]);
  const phrases = catalog.phrases.filter(p => p.id.startsWith('w7v101_') && p.event === 'save' && p.variables.includes('player'));
  assert.deepEqual(phrases.map(p => p.id).sort(), [...expected.keys()].sort());
  for (const phrase of phrases) {
    assert.equal(phrase.bindings.player, 'shooter');
    const resolved = resolvePhrase(phrase, { type: 'save', facts: phrase.requiredFacts,
      roles: { actor: 'Portiere B', shooter: 'Tiratore A', goalkeeper: 'Portiere B' }, variables: {} });
    assert.equal(resolved.ok, true);
    assert.equal(resolved.text, expected.get(phrase.id));
  }
});
test('tutti i segnaposto hanno un binding risolvibile, senza concatenazioni o valori inventati', () => {
  const variables = { player: 'Di Fulvio', team: 'Italia', receiver: 'Cannella', goalkeeper: 'Del Lungo', assister: 'Condemi', score: '9 a 8',
    period: 4, margin: 1, run: 3, save_count: 7, goal_margin: 1, power_play_goals: 3, power_play_attempts: 5, power_play_pct: 60,
    shot_clock: 8, shots: 6, goals: 3, run_goals: 3, winner: 'Italia', loser: 'Ungheria', score_winner: 9, score_loser: 8,
    elapsed_minutes: 2, shooting_percentage: 50, failed_power_plays: 2, seconds_left: 12, aggregate_score: '18 a 16', opponent: 'Ungheria', years_since_title: 4 };
  const roles = { actor: 'Di Fulvio', shooter: 'Di Fulvio', goalkeeper: 'Del Lungo', receiver: 'Cannella', incoming: 'Condemi', outgoing: 'Cannella' };
  for (const phrase of catalog.phrases) {
    const result = resolvePhrase(phrase, { type: phrase.event, roles, variables, facts: phrase.requiredFacts });
    if (phrase.mode === 'disabled') assert.equal(result.ok, false, phrase.id);
    else { assert.equal(result.ok, true, `${phrase.id}: ${result.reason}`); assert.ok(!/[{}]|undefined|NaN/.test(result.text), phrase.id); }
  }
});
test('player nella parata distingue tiratore e portiere; cambio distingue uscente ed entrante', () => {
  const roles = { actor: 'Del Lungo', shooter: 'Varga', incoming: 'Condemi', outgoing: 'Cannella' };
  for (const id of ['save_466', 'save_700']) {
    const phrase = catalog.phrases.find(p => p.id === id);
    assert.equal(phrase.bindings.player, 'shooter');
    assert.match(resolvePhrase(phrase, { type: 'save', roles, facts: phrase.requiredFacts }).text, /Varga/);
  }
  for (const id of ['save_656', 'save_738']) {
    const phrase = catalog.phrases.find(p => p.id === id);
    assert.equal(phrase.bindings.player, 'actor');
    assert.match(resolvePhrase(phrase, { type: 'save', roles, facts: phrase.requiredFacts }).text, /Del Lungo/);
  }
  const original = catalog.phrases.find(p => p.id === 'substitution_062');
  const expanded = catalog.phrases.find(p => p.id === 'w7v101_substitution_196');
  assert.equal(original.bindings.player, 'incoming');
  assert.equal(expanded.bindings.player, 'outgoing');
  assert.equal(expanded.bindings.receiver, 'incoming');
  assert.match(resolvePhrase(expanded, { type: 'substitution', roles, variables: { team: 'Italia' }, facts: [] }).text, /esce Cannella, entra Condemi/);
});
test('frasi allow non aggirano guardie dell’esito e una guardia mancante esclude la frase', () => {
  const phrase = catalog.phrases.find(p => p.id === 'save_466');
  const event = { type: 'save', roles: { shooter: 'Varga' }, facts: phrase.requiredFacts.filter(f => f !== 'shot.finalOutcomeNoGoal') };
  assert.equal(phrase.mode, 'allow');
  assert.equal(resolvePhrase(phrase, event).ok, false);
  assert.equal(resolvePhrase(phrase, { ...event, facts: phrase.requiredFacts }).ok, true);
});
test('compilazione ripetibile e non mutante', () => {
  const before = serializeCatalog(compileCatalog(input));
  assert.equal(serializeCatalog(compileCatalog(input)), before);
  assert.equal(sourceHash(input.sourceBytes), SOURCE_SHA256);
});
test('rifiuta byte sorgente alterati anche quando il JSON resta valido', () => bad(i => { i.sourceBytes = Buffer.concat([i.sourceBytes, Buffer.from('\n')]); }, /SHA256 originale inatteso/));
test('rifiuta mapping incompleto o duplicato', () => {
  bad(i => i.mapping.events.pop(), /174 eventi/);
  bad(i => { i.mapping.events[1].event = i.mapping.events[0].event; }, /Eventi duplicati/);
});
test('rifiuta ID aggiunti duplicati e categoria senza mapping', () => {
  bad(i => { i.expansion.entries[0].id = i.expansion.entries[1].id; }, /ID duplicato/);
  bad(i => { i.expansion.entries[0].event = 'inventato'; }, /evento senza mapping/);
});
test('rifiuta fatti sconosciuti o deduzioni testuali autorizzate per errore', () => {
  bad(i => { i.expansion.entries[0].requiredFacts.push('fatto_inventato'); }, /ontologia chiusa/);
  bad(i => { i.eligibility.perId[source.entries[0].id].requiredFacts.push('future.fact'); }, /ontologia chiusa/);
  bad(i => { i.eligibility.factOntology.automaticInferenceFromTextAllowed = true; }, /Ontologia deve essere chiusa/);
});
test('rifiuta segnaposto non dichiarati, inutilizzati o malformati', () => {
  bad(i => { i.expansion.entries[0].text += ' {opponent}'; }, /placeholder non dichiarati/);
  bad(i => { i.expansion.entries[0].variables.push('shots'); }, /placeholder non dichiarati/);
  bad(i => { i.expansion.entries[0].text += ' {giocatore'; }, /Placeholder malformato/);
});
test('rifiuta bindings incompleti e ruoli inventati', () => {
  const entry = source.entries.find(e => e.variables.length);
  bad(i => { delete i.eligibility.perId[entry.id].bindings[entry.variables[0]]; }, /bindings incompleti/);
  bad(i => { i.eligibility.perId[entry.id].bindings[entry.variables[0]] = 'allKnowingNarrator'; }, /binding sconosciuto/);
});
const actual = await readFile(PATHS.output, 'utf8');
test('catalogo versionato aggiornato esattamente al compilatore', () => assert.equal(actual, serializeCatalog(catalog)));
console.log(`PASS telecronaca dati: ${count} gruppi, ${catalog.counts.total} frasi, ${catalog.counts.events} eventi, SHA sorgente invariato`);
