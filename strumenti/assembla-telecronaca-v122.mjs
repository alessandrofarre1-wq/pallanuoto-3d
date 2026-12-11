// Unisce soltanto manifest locali già importati: nessuna rete o generazione.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validatePlan } from './importa-audio-telecronaca.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_MANIFEST = '/workspace/telecronaca-v122-generazione/audio-nuove.json';
const PATHS = Object.freeze({
  plan: 'docs/telecronaca/piano-audio-v122.json',
  baseAudio: 'src/telecronaca/dati/audio-v121.json',
  baseCatalog: 'src/telecronaca/dati/frasi-audio-v121.json',
  audio: 'src/telecronaca/dati/audio-v122.json',
  catalog: 'src/telecronaca/dati/frasi-audio-v122.json',
});
export const PHRASE_FIELDS = Object.freeze([
  'id', 'event', 'speaker', 'intensity', 'text', 'variables', 'family',
  'requiredFacts', 'bindings', 'mode', 'cooldownMs', 'semanticGroup', 'intent', 'relevance',
]);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const encoded = value => JSON.stringify(value, null, 2) + '\n';
const identity = p => JSON.stringify([p.phraseId || p.id, p.speaker, p.text]);
const REPLAY_BASE_FACTS = new Set(['replay.confirmedGoalAction', 'goal.confirmed']);

function runtimePhrase(phrase) {
  const result = Object.fromEntries(PHRASE_FIELDS.filter(key => Object.hasOwn(phrase, key)).map(key => [key, phrase[key]]));
  // Decisione editoriale v1.22: anche analisi di conteggi/parziali osservati,
  // oltre a shot.*, competono con le vecchie analisi tecniche di relevance 2.
  // I principi generali del replay rimangono a 0; il piano TTS resta congelato.
  if (phrase.speaker === 'analyst' && phrase.event === 'replay') {
    result.relevance = phrase.requiredFacts.some(fact => !REPLAY_BASE_FACTS.has(fact)) ? 2 : 0;
  }
  return result;
}

async function load(path) {
  const bytes = await readFile(path);
  return { bytes, value: JSON.parse(bytes.toString('utf8')) };
}
function unique(values, message) { assert.equal(new Set(values).size, values.length, message); }

/** Controlla l'edizione autorizzata prima di scrivere entrambi i sidecar. */
export async function prepareCatalog({ manifestPath = DEFAULT_MANIFEST } = {}) {
  const [baseAudioInput, baseCatalogInput, planInput, importedInput] = await Promise.all([
    load(resolve(ROOT, PATHS.baseAudio)), load(resolve(ROOT, PATHS.baseCatalog)),
    load(resolve(ROOT, PATHS.plan)), load(resolve(manifestPath)),
  ]);
  const { value: baseAudio } = baseAudioInput, { value: baseCatalog } = baseCatalogInput;
  const { value: plan } = planInput, { value: imported } = importedInput;
  validatePlan(plan);
  assert.equal(plan.generation?.approvedForGeneration, true, 'Il lotto nuovo deve essere autorizzato');
  assert.ok(typeof plan.generation.approvalFile === 'string' && plan.generation.approvalFile,
    'Il consenso specifico deve essere collegato al piano');
  await readFile(resolve(ROOT, plan.generation.approvalFile));
  assert.equal(baseAudio.clips.length, 90); assert.equal(baseCatalog.phrases.length, 90);
  assert.equal(plan.clips.length, 300); assert.equal(imported.clips?.length, 300);
  assert.equal(imported.model, plan.model); assert.equal(imported.language, 'it');
  assert.deepEqual(imported.format, baseAudio.format, 'Formato nuovo compatibile con le 90 registrazioni precedenti');
  assert.equal(imported.planSha256, hash(planInput.bytes), 'Il manifest importato appartiene a questo piano esatto');
  unique(imported.clips.map(c => c.id), 'ID importati distinti');
  unique(imported.clips.map(c => c.phraseId), 'ID frase importati distinti');
  const clipsByPhrase = new Map(imported.clips.map(c => [c.phraseId, c]));
  const added = plan.clips.map(p => {
    assert.equal(p.phraseId, p.id, `${p.id}: ID editoriale coerente`);
    const clip = clipsByPhrase.get(p.id);
    assert.ok(clip, `${p.id}: registrazione mancante`);
    for (const key of ['event', 'speaker', 'text', 'voice']) assert.equal(clip[key], p[key], `${p.id}: ${key}`);
    assert.ok(Number.isInteger(clip.bytes) && clip.bytes > 0, `${p.id}: byte misurati`);
    assert.match(clip.sha256, /^[a-f0-9]{64}$/, `${p.id}: SHA misurato`);
    assert.ok(Number.isFinite(clip.duration) && clip.duration > 0, `${p.id}: durata misurata`);
    assert.match(clip.url, /^\.\/audio\/telecronaca\/v122\/lotti\/[a-f0-9]{20}\/clips\/[a-z][a-z0-9_]*\.mp3$/,
      `${p.id}: asset pubblico dell'edizione v122`);
    return clip;
  });
  const newPhrases = plan.clips.map(runtimePhrase);
  const allClips = [...baseAudio.clips, ...added], allPhrases = [...baseCatalog.phrases, ...newPhrases];
  unique(allClips.map(c => c.id), 'ID delle 390 registrazioni distinti');
  unique(allClips.map(c => c.url), 'File delle 390 registrazioni distinti');
  unique(allPhrases.map(p => p.id), 'ID dei 390 testi distinti');
  unique(allClips.map(c => JSON.stringify([c.speaker, c.text])), 'Enunciati registrati distinti');
  assert.deepEqual(allClips.map(identity), allPhrases.map(identity), 'Ogni testo ha la propria clip esatta');
  const audio = {
    ...baseAudio, version: 4, edition: 'v122',
    status: 'local-recordings-awaiting-long-session-listening', planSha256: hash(planInput.bytes),
    clips: allClips, preservedManifest: 'audio-v121.json',
    preservedManifestSha256: hash(baseAudioInput.bytes), importedManifestSha256: hash(importedInput.bytes),
    preservedClips: 90, newClips: 300,
  };
  const catalog = {
    ...baseCatalog, version: 'v1.22',
    purpose: '390 enunciati interi registrati: 90 precedenti preservati e 300 nuove varianti contestuali Algieba/Orus. Nessuna generazione in partita.',
    phrases: allPhrases, baseCatalog: PATHS.baseCatalog, baseSha256: hash(baseCatalogInput.bytes),
    audioPlan: PATHS.plan, planSha256: hash(planInput.bytes),
    newTextSha256: hash(Buffer.from(encoded(newPhrases))),
    provenance: { ...baseCatalog.provenance, ...Object.fromEntries(newPhrases.map(p => [p.id, {
      type: 'v122-authorized-editorial', path: PATHS.plan, phraseId: p.id,
    }])) },
  };
  return new Map([[PATHS.audio, encoded(audio)], [PATHS.catalog, encoded(catalog)]]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  assert.ok(args.every(a => a === '--check' || a.startsWith('--manifest=')), 'Uso: [--manifest=percorso] [--check]');
  const manifestPath = args.find(a => a.startsWith('--manifest='))?.slice(11) || DEFAULT_MANIFEST;
  const outputs = await prepareCatalog({ manifestPath });
  if (args.includes('--check')) {
    for (const [path, content] of outputs) assert.equal(await readFile(resolve(ROOT, path), 'utf8'), content, path);
  } else {
    const pending = [];
    try {
      // I due file sono preparati completamente prima di sostituire i sidecar.
      for (const [path, content] of outputs) {
        const target = resolve(ROOT, path), temp = `${target}.tmp-${process.pid}`;
        pending.push([temp, target]); await writeFile(temp, content);
      }
      for (const [temp, target] of pending) await rename(temp, target);
    } finally { await Promise.all(pending.map(([temp]) => rm(temp, { force: true }))); }
  }
  console.log('PASS assemblaggio v1.22: 390 frasi/clip, 90 precedenti intatte, nessuna generazione');
}
