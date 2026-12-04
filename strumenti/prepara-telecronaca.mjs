#!/usr/bin/env node
// Compila soltanto dati: nessun import dal motore, sorteggio, rete o sintesi vocale.
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SOURCE_SHA256 = 'bdf4519542bde9bbb6a0d415e74db9323c7855a238e2d27728a66fcf3f7944f3';
export const PATHS = Object.freeze({
  source: path.join(ROOT, 'dati-sorgente/telecronaca/waterpolo7_telecronaca_v015.json'),
  eligibility: path.join(ROOT, 'docs/telecronaca/eligibilita-v015.json'),
  expansion: path.join(ROOT, 'src/telecronaca/dati/espansione-v101.json'),
  mapping: path.join(ROOT, 'docs/telecronaca/mapping-eventi.json'),
  output: path.join(ROOT, 'src/telecronaca/dati/catalogo-v101.json'),
});
export const EXPANSION_FACTS = Object.freeze([
  'back_to_goal', 'beduina', 'close_range', 'final_period', 'full_history',
  'high_shot_conversion', 'late_game', 'lead_extended', 'lob', 'long_range',
  'low_shot_conversion', 'one_goal_gap', 'player_five_goals', 'player_four_goals',
  'player_hat_trick', 'player_tired', 'power_play_goal', 'skip', 'team_leading',
  'three_goal_run', 'two_goal_gap',
]);
const VARIABLES = new Set([
  'team', 'player', 'receiver', 'goalkeeper', 'assister', 'score', 'period',
  'margin', 'run', 'save_count', 'goal_margin', 'power_play_goals',
  'power_play_attempts', 'power_play_pct', 'shot_clock', 'shots', 'goals',
  'run_goals', 'winner', 'loser', 'score_winner', 'score_loser', 'elapsed_minutes',
  'shooting_percentage', 'failed_power_plays', 'seconds_left', 'aggregate_score',
  'opponent', 'years_since_title',
]);
const BINDING_FIELDS = new Set([...VARIABLES, 'actor', 'shooter', 'incoming', 'outgoing']);
const MODES = new Set(['allow', 'guarded', 'disabled']);
const SPEAKERS = new Set(['play_by_play', 'analyst']);
const INTENSITIES = new Set(['low', 'medium', 'high']);
const hash = data => createHash('sha256').update(data).digest('hex');
const sorted = xs => [...xs].sort();
const unique = xs => [...new Set(xs)];
const sameSet = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
function requireCondition(condition, message) { if (!condition) throw new Error(message); }
function requireUniqueStrings(values, label) {
  requireCondition(Array.isArray(values) && values.every(v => typeof v === 'string' && v.length > 0), `${label}: atteso elenco di stringhe non vuote`);
  requireCondition(values.length === new Set(values).size, `${label}: valori duplicati`);
}
function placeholders(text) {
  const found = [...text.matchAll(/\{([a-z][a-z0-9_]*)\}/g)].map(m => m[1]);
  requireCondition(!/[{}]/.test(text.replace(/\{[a-z][a-z0-9_]*\}/g, '')), 'Placeholder malformato');
  return unique(found);
}
function validateEntry(e, events, ids) {
  requireCondition(e && typeof e === 'object' && !Array.isArray(e), 'Entry non valida');
  requireCondition(typeof e.id === 'string' && /^[a-z][a-z0-9_]*$/.test(e.id), 'ID non valido');
  requireCondition(!ids.has(e.id), `ID duplicato: ${e.id}`); ids.add(e.id);
  requireCondition(events.has(e.event), `${e.id}: evento senza mapping: ${e.event}`);
  requireCondition(SPEAKERS.has(e.speaker), `${e.id}: speaker sconosciuto`);
  requireCondition(INTENSITIES.has(e.intensity), `${e.id}: intensità sconosciuta`);
  requireCondition(typeof e.text === 'string' && e.text.trim().length > 0, `${e.id}: testo vuoto`);
  requireUniqueStrings(e.variables, `${e.id}.variables`);
  const used = placeholders(e.text);
  requireCondition(sameSet(e.variables, used), `${e.id}: placeholder non dichiarati o variabili non usate`);
  requireCondition(e.variables.every(v => VARIABLES.has(v)), `${e.id}: variabile sconosciuta`);
}
function validateFacts(facts, known, label) {
  requireUniqueStrings(facts, label);
  for (const fact of facts) requireCondition(known.has(fact), `${label}: fatto fuori dall’ontologia chiusa: ${fact}`);
}
function validateBindings(bindings, variables, label) {
  requireCondition(bindings && typeof bindings === 'object' && !Array.isArray(bindings), `${label}: bindings assenti`);
  requireCondition(sameSet(Object.keys(bindings), variables), `${label}: bindings incompleti o estranei ai placeholder`);
  for (const v of variables) requireCondition(BINDING_FIELDS.has(bindings[v]), `${label}: binding sconosciuto per ${v}`);
}

// Raggruppamento conservativo per SOLO cooldown: mai per dimostrare un requiredFact.
// Stesso evento e stesso contratto semantico (ignorando i nomi delle variabili) => famiglia comune.
// Anche frasi molto simili dello stesso evento condividono il cooldown; le guardie rimangono distinte.
// Le frasi isolate ricadono in event:general, quindi non si crea una famiglia artificiale per ID.
const STOP = new Set('a ad al alla alle allo agli ai da dal dalla dalle dallo dei degli del della delle dello di e ed il la le lo gli i in nel nella nelle nello con su sul sulla un una uno per che si non ha sono piu ma poi anche ancora ora questa questo queste questi quel quella suo sua ne var'.split(' '));
const SYNONYMS = { gol: 'rete', segna: 'rete', segno: 'rete', segnare: 'rete', insacca: 'rete', pallone: 'palla', conclusione: 'tiro', conclude: 'tiro', concludere: 'tiro', risponde: 'parata', risposta: 'parata', oppone: 'parata', riceve: 'ricezione', trasforma: 'realizza', trasformato: 'realizza', realizzato: 'realizza', superiorita: 'vantaggionumerico', pareggio: 'parita', equilibrio: 'parita', perimetro: 'esterno', esterni: 'esterno' };
function contentWords(text) {
  const t = text.replace(/\{[^}]+\}/g, ' ').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  return new Set((t.match(/[a-z0-9]+/g) || []).filter(w => !STOP.has(w)).map(w => SYNONYMS[w] || w));
}
function similar(a, b) {
  if (Math.min(a.size, b.size) < 2) return false;
  const overlap = [...a].filter(v => b.has(v)).length;
  return overlap >= 2 && overlap / (a.size + b.size - overlap) >= 0.6;
}
export function originalFamilies(entries, perId) {
  const result = {};
  const byEvent = new Map();
  for (const e of entries) {
    if (!byEvent.has(e.event)) byEvent.set(e.event, []);
    byEvent.get(e.event).push(e);
  }
  for (const [event, group] of byEvent) {
    const parents = group.map((_, i) => i);
    const find = i => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
    const join = (i, j) => { const a = find(i), b = find(j); if (a !== b) parents[Math.max(a, b)] = Math.min(a, b); };
    const lexicon = group.map(e => contentWords(e.text));
    const signature = group.map(e => sorted(perId[e.id].requiredFacts.filter(f => !f.startsWith('variable.'))).join('|'));
    for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) {
      if (signature[i] === signature[j] || similar(lexicon[i], lexicon[j])) join(i, j);
    }
    const clusters = new Map();
    for (let i = 0; i < group.length; i++) { const key = find(i); if (!clusters.has(key)) clusters.set(key, []); clusters.get(key).push(group[i].id); }
    for (const ids of clusters.values()) {
      const family = ids.length > 1 ? `v015:${event}:${hash(sorted(ids).join('|')).slice(0, 10)}` : `v015:${event}:general`;
      for (const id of ids) result[id] = family;
    }
  }
  return result;
}
function countsByMode(phrases) { return Object.fromEntries([...MODES].map(mode => [mode, phrases.filter(e => e.mode === mode).length])); }
function expansionBindings(e) {
  // Nell'evento save l'attore è il portiere; nelle tre nuove frasi che
  // nominano chi ha tirato, player indica invece lo shooter congelato.
  return Object.fromEntries(e.variables.map(v => [v,
    e.event === 'save' && v === 'player' ? 'shooter' :
    e.event === 'substitution' && v === 'player' ? 'outgoing' :
    e.event === 'substitution' && v === 'receiver' ? 'incoming' : v === 'player' ? 'actor' : v]));
}
export async function loadInputs() {
  const [sourceBytes, eligibilityBytes, expansionBytes, mappingBytes] = await Promise.all([
    readFile(PATHS.source), readFile(PATHS.eligibility), readFile(PATHS.expansion), readFile(PATHS.mapping),
  ]);
  return { sourceBytes, eligibility: JSON.parse(eligibilityBytes), expansion: JSON.parse(expansionBytes), mapping: JSON.parse(mappingBytes) };
}
export function compileCatalog({ sourceBytes, eligibility, expansion, mapping }) {
  const sha = hash(sourceBytes);
  requireCondition(sha === SOURCE_SHA256, `SHA256 originale inatteso: ${sha}`);
  const source = JSON.parse(sourceBytes.toString('utf8'));
  requireCondition(Array.isArray(source.entries) && source.entries.length === 798, 'Attese 798 frasi originali');
  requireCondition(Array.isArray(expansion?.entries) && expansion.entries.length === 213, 'Attese 213 nuove frasi curate');
  requireCondition(Array.isArray(mapping?.events) && mapping.events.length === 174, 'Attesi 174 eventi nel mapping');
  const events = new Set(mapping.events.map(e => e.event));
  requireCondition(events.size === 174, 'Eventi duplicati nel mapping');
  requireCondition(sameSet(events, new Set(source.entries.map(e => e.event))), 'Mapping diverso dai 174 eventi originali');
  requireCondition(mapping.source?.sha256 === sha && mapping.source.entries === 798 && mapping.source.events === 174, 'Identità originale/mapping incoerente');
  requireCondition(eligibility?.sourceSha256 === sha && eligibility.schemaVersion === 1, 'Eligibilità riferita a fonte o schema diverso');
  requireCondition(eligibility.factOntology?.closed === true && eligibility.factOntology.unknownFactValue === false && eligibility.factOntology.absentFactValue === false && eligibility.factOntology.lexicalCueFlagsAreEvidence === false && eligibility.factOntology.automaticInferenceFromTextAllowed === false, 'Ontologia deve essere chiusa: dati mancanti/sconosciuti valgono false, senza inferenza lessicale');
  requireUniqueStrings(eligibility.factOntology.names, 'factOntology.names');
  const originalFacts = new Set(eligibility.factOntology.names);
  const newFacts = new Set(EXPANSION_FACTS);
  requireCondition(sameSet(Object.keys(eligibility.perId || {}), source.entries.map(e => e.id)), 'Eligibilità non copre esattamente i 798 ID originali');
  const ids = new Set();
  for (const e of source.entries) {
    validateEntry(e, events, ids);
    const policy = eligibility.perId[e.id];
    requireCondition(MODES.has(policy.mode), `${e.id}: modalità sconosciuta`);
    requireCondition(typeof policy.reason === 'string' && policy.reason.length > 0, `${e.id}: motivazione assente`);
    validateFacts(policy.requiredFacts, originalFacts, `${e.id}.requiredFacts`);
    validateBindings(policy.bindings, e.variables, `${e.id}.bindings`);
  }
  for (const e of expansion.entries) {
    validateEntry(e, events, ids);
    requireCondition(typeof e.family === 'string' && /^[a-z][a-z0-9_]*$/.test(e.family), `${e.id}: famiglia editoriale mancante/non valida`);
    validateFacts(e.requiredFacts, newFacts, `${e.id}.requiredFacts`);
  }
  const families = originalFamilies(source.entries, eligibility.perId);
  const originals = source.entries.map(e => {
    const p = eligibility.perId[e.id];
    return { id: e.id, event: e.event, speaker: e.speaker, intensity: e.intensity, text: e.text, variables: [...e.variables], family: families[e.id], requiredFacts: [...p.requiredFacts], bindings: { ...p.bindings }, mode: p.mode, ...(p.mode === 'disabled' ? { reason: p.reason } : {}) };
  });
  const additions = expansion.entries.map(e => ({ id: e.id, event: e.event, speaker: e.speaker, intensity: e.intensity, text: e.text, variables: [...e.variables], family: e.family, requiredFacts: [...e.requiredFacts], bindings: expansionBindings(e), mode: e.requiredFacts.length ? 'guarded' : 'allow' }));
  const phrases = [...originals, ...additions];
  for (const e of additions) validateBindings(e.bindings, e.variables, `${e.id}.bindings`);
  requireCondition(phrases.length === 1011 && ids.size === 1011, 'Totale atteso: 798 + 213 = 1011 ID unici');
  return {
    schemaVersion: 1,
    sourceSha256: sha,
    phrases,
    counts: {
      original: originals.length, expansion: additions.length, total: phrases.length,
      included: phrases.length, omittedDisabled: 0, events: events.size,
      originalModes: countsByMode(originals), expansionModes: countsByMode(additions), modes: countsByMode(phrases),
      originalFamilies: new Set(originals.map(e => e.family)).size,
      expansionFamilies: new Set(additions.map(e => e.family)).size,
      families: new Set(phrases.map(e => e.family)).size,
      knownFacts: new Set([...originalFacts, ...newFacts]).size,
    },
  };
}
export function serializeCatalog(catalog) { return JSON.stringify(catalog, null, 2) + '\n'; }
export async function main(args = process.argv.slice(2)) {
  requireCondition(args.length <= 1 && (!args.length || ['--check', '--write', '--help'].includes(args[0])), 'Uso: node strumenti/prepara-telecronaca.mjs [--check | --write]');
  if (args[0] === '--help') {
    console.log('Uso: node strumenti/prepara-telecronaca.mjs [--check | --write]\nPredefinito --check: nessuna scrittura. --write rigenera soltanto il catalogo runtime.');
    return;
  }
  const catalog = compileCatalog(await loadInputs());
  const expected = serializeCatalog(catalog);
  if (args[0] === '--write') {
    await mkdir(path.dirname(PATHS.output), { recursive: true });
    await writeFile(PATHS.output, expected, 'utf8');
    console.log(`WRITE catalogo telecronaca: ${catalog.counts.total} frasi, ${catalog.counts.families} famiglie, ${Buffer.byteLength(expected)} byte`);
  } else {
    let actual;
    try { actual = await readFile(PATHS.output, 'utf8'); } catch (error) {
      if (error.code === 'ENOENT') throw new Error('Catalogo runtime assente; eseguire node strumenti/prepara-telecronaca.mjs --write');
      throw error;
    }
    requireCondition(actual === expected, 'Catalogo runtime non aggiornato; eseguire node strumenti/prepara-telecronaca.mjs --write');
    console.log(`PASS catalogo telecronaca: SHA originale, 174 eventi, 798 + 213 = ${catalog.counts.total} frasi, ${catalog.counts.families} famiglie, fatti chiusi e bindings completi`);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
