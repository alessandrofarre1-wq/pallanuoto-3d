// Verifica editoriale pura: non finge di ascoltare asset ancora da registrare.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolvePhrase, selectPhrase } from '../src/telecronaca/selettore.js';
import { createMemory } from '../src/telecronaca/memoria.js';
import { prepareRepertoire } from '../strumenti/prepara-repertorio-telecronaca.mjs';

const root = new URL('../', import.meta.url);
const load = async path => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const [repertoire, base, archive, audit] = await Promise.all([
  load('docs/telecronaca/repertorio-v122.json'), load('src/telecronaca/dati/frasi-audio-v121.json'),
  load('src/telecronaca/dati/catalogo-v101.json'), load('docs/telecronaca/copertura-v122-base.json'),
]);
const outputs = await prepareRepertoire();
const plan = JSON.parse(outputs.get('docs/telecronaca/piano-audio-v122.json'));
const coverage = JSON.parse(outputs.get('docs/telecronaca/copertura-v122-proposta.json'));
const normalize = text => text.normalize('NFKC').toLocaleLowerCase('it-IT').match(/[\p{L}\p{N}]+/gu)?.join(' ') || '';
let cases = 0;
function check(name, run) { run(); cases++; console.log('PASS', name); }

check('300 nuovi testi, 390 previsti; i 477 nomi restano fuori dal lotto', () => {
  assert.equal(repertoire.phrases.length, 300); assert.equal(plan.clips.length, 300);
  assert.equal(base.phrases.length, 90); assert.equal(coverage.afterAudioApprovalAndIntegration.phrases, 390);
  assert.equal(coverage.afterAudioApprovalAndIntegration.nameClips, 477);
  assert.ok(plan.clips.every(c => c.event !== 'player_name'));
  assert.equal(plan.generation.approvedForGeneration, true);
  assert.equal(plan.generation.approvalFile, 'docs/telecronaca/approvazione-v122.json');
  assert.equal(plan.generation.previous509ApprovalApplies, false);
  assert.equal(plan.generation.providerRequestsByThisTool, 0);
});

check('ID e testi distinti, senza duplicare archivio o registrazioni', () => {
  const seen = new Set([...archive.phrases, ...base.phrases].map(p => normalize(p.text)));
  const ids = new Set();
  for (const p of plan.clips) {
    assert.ok(!ids.has(p.id)); ids.add(p.id);
    assert.ok(!seen.has(normalize(p.text)), p.id); seen.add(normalize(p.text));
    assert.equal(p.generationInput.prompt, p.text);
    assert.equal(p.generationInput.voice, { play_by_play: 'Algieba', analyst: 'Orus' }[p.speaker]);
    assert.ok(!/[{}]/.test(p.text)); assert.ok(p.intent.trim()); assert.ok(p.requiredFacts);
    assert.ok((p.text.match(/[\p{L}\p{N}]+(?:[’'][\p{L}\p{N}]+)*/gu)?.length || 0) <= (p.speaker === 'analyst' ? 16 : 12), p.id);
  }
});

check('tutti i 33 tipi reali hanno copertura proposta, senza inventare altri eventi', () => {
  const emitted = new Set(audit.events.map(e => e.event));
  assert.equal(emitted.size, 33);
  assert.ok(plan.clips.every(p => emitted.has(p.event)));
  assert.ok(coverage.events.every(e => e.afterImport > 0));
  assert.equal(coverage.events.filter(e => e.recorded === 0 && e.proposed > 0).length, 12);
});

check('ogni frase resta subordinata a tutte le proprie guardie', () => {
  for (const phrase of plan.clips) {
    const event = { type: phrase.event, facts: phrase.requiredFacts, variables: {}, roles: {} };
    assert.equal(resolvePhrase(phrase, event).ok, true, phrase.id);
    for (const missing of phrase.requiredFacts) {
      assert.equal(resolvePhrase(phrase, { ...event, facts: event.facts.filter(f => f !== missing) }).ok, false, `${phrase.id}: ${missing}`);
    }
    assert.equal(resolvePhrase(phrase, { ...event, type: 'evento_inesistente' }).ok, false);
  }
});

check('le alternative dello stesso gruppo sono intercambiabili nello stesso contesto', () => {
  const groups = Map.groupBy(plan.clips, p => p.semanticGroup);
  for (const phrases of groups.values()) {
    const first = phrases[0];
    for (const p of phrases) {
      assert.equal(p.event, first.event); assert.equal(p.speaker, first.speaker);
      assert.deepEqual([...p.requiredFacts].sort(), [...first.requiredFacts].sort());
    }
  }
  for (const name of ['pass:generico', 'shot:generico', 'goal:generico', 'save:generica']) assert.ok(groups.get(name).length >= 6);
});

check('il selettore reale ruota tutte le alternative generiche prima del riuso', () => {
  const phrases = plan.clips.filter(p => p.semanticGroup === 'pass:generico');
  const memory = createMemory({ seed: 'editoriale-v122' }), used = [];
  for (let n = 0; n < phrases.length; n++) {
    const event = { type: 'pass', facts: phrases[0].requiredFacts, id: `pass-${n}` };
    const selected = selectPhrase({ phrases, event, memory, now: n * 10000,
      config: { familyCooldownMs: 0 }, speaker: 'play_by_play' });
    assert.ok(selected); used.push(selected.phrase.id);
    memory.record({ ...selected.phrase, phraseId: selected.phrase.id, text: selected.text, eventId: event.id }, n * 10000);
  }
  assert.equal(new Set(used).size, phrases.length);
});

check('il nuovo consenso non elimina i limiti di memoria e l’integrazione necessaria', () => {
  assert.equal(coverage.capacity.decodedLimitBytes, 24 * 1024 * 1024);
  assert.equal(coverage.capacity.preloadAllAllowed, false);
  assert.ok(coverage.capacity.estimatedAdditionalDecodedBytes > coverage.capacity.decodedLimitBytes);
  assert.ok(plan.generation.activationBlockedUntil.length >= 3);
  assert.equal(plan.metrics.providerEstimate.totalUsd, null);
});

for (const [path, content] of outputs) assert.equal(await readFile(new URL(path, root), 'utf8'), content, path);
assert.equal(createHash('sha256').update(await readFile(new URL(repertoire.sourceCatalog, root))).digest('hex'), repertoire.sourceSha256);
console.log(`PASS repertorio proposto: ${cases} gruppi, nessuna generazione o riproduzione audio`);
