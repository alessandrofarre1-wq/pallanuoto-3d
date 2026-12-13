#!/usr/bin/env node
// Assembla solo registrazioni locali già importate. Nessuna API o generazione.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { probeAudio, validatePlan } from './importa-audio-telecronaca.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_MANIFEST = '/workspace/telecronaca-v123-generazione/audio-nuove.json';
const DEFAULT_SOURCES = '/workspace/telecronaca-v123-generazione/wav';
export const PATHS = Object.freeze({
  plan: 'docs/telecronaca/piano-audio-v123.json',
  baseAudio: 'src/telecronaca/dati/audio-v122.json',
  baseCatalog: 'src/telecronaca/dati/frasi-audio-v122.json',
  names: 'src/telecronaca/dati/nomi-audio-v121.json',
  audio: 'src/telecronaca/dati/audio-v123.json',
  catalog: 'src/telecronaca/dati/frasi-audio-v123.json',
});
export const PRESERVED_SHA256 = Object.freeze({
  [PATHS.baseAudio]: '905aa31896f71f4386191cea001266fbc8d03940672260ed4b0f4d0321e07073',
  [PATHS.baseCatalog]: '102dd039a45ea6ed7bb1bd4bd61e6c0847d9bfb4886a3ce336d0853b71e75ac5',
  [PATHS.names]: '93163c4a1de780cc6752723125a597c2fdaf64e8c02b61881828a33896c0d357',
});
export const PHRASE_FIELDS = Object.freeze([
  'id', 'event', 'speaker', 'intensity', 'text', 'variables', 'family',
  'requiredFacts', 'bindings', 'mode', 'cooldownMs', 'semanticGroup', 'intent', 'relevance',
]);
const VOICES = Object.freeze({ play_by_play: 'Algieba', analyst: 'Orus' });
const MP3_FORMAT = Object.freeze({ codec: 'mp3', sampleRate: 24000, channels: 1, bitrateKbps: 96 });
const SHA256 = /^[a-f0-9]{64}$/;
const PUBLIC_URL = /^\.\/audio\/telecronaca\/[a-z0-9-]+\/lotti\/[a-f0-9]{20}\/clips\/[a-z][a-z0-9_]*\.mp3$/;
const V123_URL = /^\.\/audio\/telecronaca\/v123\/lotti\/[a-f0-9]{20}\/clips\/[a-z][a-z0-9_]*\.mp3$/;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const encoded = value => JSON.stringify(value, null, 2) + '\n';
const identity = p => JSON.stringify([p.phraseId || p.id, p.event, p.speaker, p.text]);
const normalizedText = text => text.normalize('NFKC').toLocaleLowerCase('it-IT').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const inside = (parent, child) => {
  const path = relative(parent, child);
  return path !== '' && !isAbsolute(path) && path !== '..' && !path.startsWith(`..${sep}`);
};
function unique(values, message) { assert.equal(new Set(values).size, values.length, message); }
function positive(value, label) { assert.ok(Number.isFinite(value) && value > 0, label); }
function fileMetadata(value, label) {
  assert.ok(value && Number.isInteger(value.bytes) && value.bytes > 0, `${label}: byte misurati`);
  assert.match(value.sha256, SHA256, `${label}: SHA256 misurato`);
  positive(value.duration, `${label}: durata misurata`);
}
async function load(path) {
  const bytes = await readFile(path);
  return { bytes, value: JSON.parse(bytes.toString('utf8')) };
}
async function optionalDirectory(path, required) {
  if (path === null) return null;
  try {
    const result = await realpath(path);
    assert.ok((await stat(result)).isDirectory(), `${path}: cartella sorgenti richiesta`);
    return result;
  } catch (error) {
    if (!required && error.code === 'ENOENT') return null;
    throw error;
  }
}

// Non ricava fatti, argomenti o relevance dal testo: conserva i campi del piano.
export function runtimePhrase(phrase) {
  return Object.fromEntries(PHRASE_FIELDS.filter(key => Object.hasOwn(phrase, key)).map(key => [key, phrase[key]]));
}

async function mapLimited(items, run, concurrency = 8) {
  let next = 0, failure = null;
  const results = new Array(items.length);
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (!failure && next < items.length) {
      const index = next++;
      try { results[index] = await run(items[index]); }
      catch (error) { failure ||= error; }
    }
  }));
  if (failure) throw failure;
  return results;
}

async function verifyFile(path, metadata, label) {
  const [bytes, info, measured] = await Promise.all([readFile(path), stat(path), probeAudio(path)]);
  assert.ok(info.isFile(), `${label}: file regolare`);
  assert.equal(bytes.length, metadata.bytes, `${label}: byte del file reale`);
  assert.equal(hash(bytes), metadata.sha256, `${label}: SHA256 del file reale`);
  assert.ok(Math.abs(measured.duration - metadata.duration) <= .001, `${label}: durata ffprobe diversa dal manifest`);
  for (const key of ['codec', 'sampleRate', 'channels']) assert.equal(measured[key], metadata[key], `${label}: ${key} reale`);
}

/** Controlla MP3 effettivi: anche un manifest formalmente valido non sostituisce i file. */
export async function verifyPublicClips(clips, { publicRoot = resolve(ROOT, 'public') } = {}) {
  const canonicalRoot = await realpath(publicRoot);
  await mapLimited(clips, async clip => {
    assert.match(clip.url, PUBLIC_URL, `${clip.id}: URL audio locale`);
    fileMetadata(clip, clip.id);
    assert.equal(clip.codec, 'mp3', `${clip.id}: MP3`);
    assert.equal(clip.sampleRate, 24000, `${clip.id}: 24 kHz`);
    assert.equal(clip.channels, 1, `${clip.id}: mono`);
    assert.equal(clip.voice, VOICES[clip.speaker], `${clip.id}: voce`);
    const path = await realpath(resolve(canonicalRoot, clip.url.slice(2)));
    assert.ok(inside(canonicalRoot, path), `${clip.id}: file fuori da public`);
    await verifyFile(path, clip, clip.id);
  });
}

/** Core riusabile con piccoli campioni; l'assemblaggio dell'edizione esige sempre 1.910 clip. */
export async function validateImportedClips({ plan, planSha256, imported, publicRoot, sourceRoot = null }) {
  validatePlan(plan);
  assert.match(planSha256, SHA256, 'SHA256 del piano richiesto');
  assert.equal(imported.planSha256, planSha256, 'Il manifest appartiene al piano esatto');
  assert.equal(imported.model, plan.model, 'Modello del lotto');
  assert.equal(imported.language, 'it', 'Lingua del lotto');
  assert.deepEqual(imported.format, MP3_FORMAT, 'Formato MP3 mono 24 kHz / 96 kbit/s');
  assert.equal(imported.clips?.length, plan.clips.length, 'Ogni frase del piano richiede una clip importata');
  unique(imported.clips.map(c => c.id), 'ID importati distinti');
  unique(imported.clips.map(c => c.phraseId), 'ID frase importati distinti');
  unique(imported.clips.map(c => c.url), 'File importati distinti');
  const byPhrase = new Map(imported.clips.map(c => [c.phraseId, c]));
  const added = plan.clips.map(p => {
    assert.equal(p.id, p.phraseId, `${p.id}: ID del piano coerente`);
    const clip = byPhrase.get(p.id);
    assert.ok(clip, `${p.id}: registrazione mancante`);
    for (const key of ['id', 'phraseId', 'event', 'speaker', 'voice', 'text']) assert.equal(clip[key], p[key], `${p.id}: ${key}`);
    assert.match(clip.url, V123_URL, `${p.id}: asset pubblico dell'edizione v123`);
    assert.equal(basename(clip.url), `${p.id}.mp3`, `${p.id}: nome del file pubblico`);
    fileMetadata(clip, p.id);
    fileMetadata(clip.source, `${p.id}: sorgente`);
    assert.ok(clip.duration < 15 && clip.source.duration < 15, `${p.id}: durata anomala oltre 15 secondi, richiede verifica senza rigenerazione automatica`);
    assert.ok(['pcm_s16le', 'mp3'].includes(clip.source.codec), `${p.id}: codec sorgente`);
    assert.equal(clip.source.sampleRate, 24000, `${p.id}: sorgente 24 kHz`);
    assert.equal(clip.source.channels, 1, `${p.id}: sorgente mono`);
    assert.equal(clip.source.name, basename(p.sourceFile || `${p.id}.wav`), `${p.id}: nome sorgente`);
    assert.ok(Math.abs(clip.duration - clip.source.duration) <= Math.max(.25, clip.source.duration * .02), `${p.id}: enunciato intero`);
    return clip;
  });
  await verifyPublicClips(added, { publicRoot });
  if (sourceRoot !== null) {
    const canonicalSources = await realpath(sourceRoot);
    await mapLimited(added, async clip => {
      const source = clip.source;
      const path = await realpath(resolve(canonicalSources, source.name));
      assert.ok(inside(canonicalSources, path), `${clip.id}: sorgente fuori dalla cartella indicata`);
      await verifyFile(path, source, `${clip.id}: sorgente`);
    });
  }
  return added;
}

async function planInputs() {
  const [baseAudioInput, baseCatalogInput, namesInput, planInput] = await Promise.all([
    load(resolve(ROOT, PATHS.baseAudio)), load(resolve(ROOT, PATHS.baseCatalog)),
    load(resolve(ROOT, PATHS.names)), load(resolve(ROOT, PATHS.plan)),
  ]);
  for (const [path, input] of [[PATHS.baseAudio, baseAudioInput], [PATHS.baseCatalog, baseCatalogInput], [PATHS.names, namesInput]]) {
    assert.equal(hash(input.bytes), PRESERVED_SHA256[path], `${path}: originale immutato`);
  }
  const { value: plan } = planInput;
  validatePlan(plan);
  assert.equal(plan.version, 'v123');
  assert.equal(plan.language, 'it');
  assert.equal(plan.clips.length, 1910, 'Edizione completa: 1.910 registrazioni nuove');
  assert.equal(plan.generation?.approvedForGeneration, true, 'Il nuovo lotto deve essere autorizzato');
  assert.equal(plan.baseCatalog, PATHS.baseCatalog, 'Catalogo base esatto');
  assert.equal(plan.baseCatalogSha256, hash(baseCatalogInput.bytes), 'SHA256 del catalogo base');
  assert.ok(typeof plan.generation.approvalFile === 'string' && plan.generation.approvalFile, 'Consenso specifico collegato al piano');
  const approvalPath = resolve(ROOT, plan.generation.approvalFile);
  assert.ok(inside(ROOT, approvalPath), 'Consenso locale al progetto');
  const { value: approval } = await load(approvalPath);
  assert.equal(approval.maximumClips, 1910, 'Consenso per questo lotto esatto');
  assert.equal(approval.scope?.newPhrases, 1910, 'Consenso per 1.910 frasi');
  assert.equal(approval.scope?.newNames, 0, 'Nessuna nuova produzione nominale');
  assert.equal(approval.model, plan.model);
  assert.deepEqual(approval.voices, VOICES);
  assert.equal(approval.phrasesSha256, hash(Buffer.from(JSON.stringify(plan.clips))), 'Consenso sugli oggetti esatti del piano');
  assert.ok(Array.isArray(plan.sources) && plan.sources.length === 3, 'Tre fonti editoriali del lotto');
  let sourcePhrases = 0;
  for (const source of plan.sources) {
    assert.match(source.sha256, SHA256, `${source.path}: hash della fonte`);
    const path = resolve(ROOT, source.path);
    assert.ok(inside(ROOT, path), 'Fonte editoriale locale');
    const input = await load(path);
    assert.equal(hash(input.bytes), source.sha256, `${source.path}: fonte immutata`);
    const amount = input.value.groups.reduce((n, group) => n + group.variants.length, 0);
    assert.equal(amount, source.phrases, `${source.path}: numero di frasi`);
    sourcePhrases += amount;
  }
  assert.equal(sourcePhrases, 1910);
  assert.equal(baseAudioInput.value.clips.length, 390);
  assert.equal(baseCatalogInput.value.phrases.length, 390);
  assert.equal(namesInput.value.clips.length, 477);
  return { baseAudioInput, baseCatalogInput, namesInput, planInput };
}

/** Nessun file viene scritto da questa funzione, neppure con sorgenti mancanti. */
export async function prepareCatalog({ manifestPath = DEFAULT_MANIFEST, sourceRoot, checkExisting = false } = {}) {
  // La creazione normale richiede il manifest privato; --check può usare il lotto pubblico già assemblato in CI.
  let importedInput, importedManifestSha256;
  try {
    importedInput = await load(resolve(manifestPath));
    importedManifestSha256 = hash(importedInput.bytes);
  } catch (error) {
    if (!checkExisting || error.code !== 'ENOENT') throw error;
    const { value: existing } = await load(resolve(ROOT, PATHS.audio));
    assert.equal(existing.edition, 'v123');
    assert.equal(existing.clips.length, 2300);
    assert.equal(existing.preservedClips, 390);
    assert.equal(existing.newClips, 1910);
    importedManifestSha256 = existing.importedManifestSha256;
    assert.match(importedManifestSha256, SHA256, 'Hash del manifest importato conservato');
    importedInput = { value: { model: existing.model, language: existing.language, format: existing.format,
      planSha256: existing.planSha256, clips: existing.clips.slice(390) } };
  }
  const { baseAudioInput, baseCatalogInput, namesInput, planInput } = await planInputs();
  const { value: baseAudio } = baseAudioInput, { value: baseCatalog } = baseCatalogInput;
  const { value: names } = namesInput, { value: plan } = planInput;
  // --check verifica l'archivio pubblico riproducibile anche in CI; i WAV sono
  // ricontrollati durante la creazione, oppure su richiesta esplicita --sources.
  const defaultSources = checkExisting ? null : DEFAULT_SOURCES;
  const sources = await optionalDirectory(sourceRoot === undefined ? defaultSources : sourceRoot, sourceRoot !== undefined);
  const planSha256 = hash(planInput.bytes);
  const added = await validateImportedClips({ plan, planSha256, imported: importedInput.value,
    publicRoot: resolve(ROOT, 'public'), sourceRoot: sources });
  // Le 390 vecchie registrazioni e i 477 nomi restano gli stessi file, non solo gli stessi ID.
  await verifyPublicClips([...baseAudio.clips, ...names.clips]);
  const newPhrases = plan.clips.map(runtimePhrase);
  const allClips = [...baseAudio.clips, ...added], allPhrases = [...baseCatalog.phrases, ...newPhrases];
  assert.equal(allClips.length, 2300);
  assert.equal(allPhrases.length, 2300);
  unique(allClips.map(c => c.id), 'ID delle 2.300 registrazioni distinti');
  unique(allClips.map(c => c.url), 'File delle 2.300 registrazioni distinti');
  unique(allPhrases.map(p => p.id), 'ID dei 2.300 testi distinti');
  unique(allPhrases.map(p => normalizedText(p.text)), '2.300 enunciati distinti anche fra le due voci');
  assert.deepEqual(allClips.map(identity), allPhrases.map(identity), 'Ogni testo ha la propria clip esatta');
  assert.deepEqual(allClips.slice(0, 390), baseAudio.clips, '390 clip precedenti intatte');
  assert.deepEqual(allPhrases.slice(0, 390), baseCatalog.phrases, '390 frasi precedenti intatte');
  const audio = {
    ...baseAudio, version: 5, edition: 'v123', status: 'local-recordings-awaiting-long-session-listening',
    planSha256, clips: allClips, preservedManifest: 'audio-v122.json',
    preservedManifestSha256: hash(baseAudioInput.bytes), importedManifestSha256,
    preservedClips: 390, newClips: 1910,
    preservedNamesManifest: PATHS.names, preservedNamesManifestSha256: hash(namesInput.bytes), preservedNames: 477,
  };
  const catalog = {
    ...baseCatalog, version: 'v1.23',
    purpose: '2.300 enunciati interi registrati: 390 precedenti preservati e 1.910 nuove varianti Algieba/Orus. I 477 cognomi restano separati. Nessuna generazione in partita.',
    phrases: allPhrases, baseCatalog: PATHS.baseCatalog, baseSha256: hash(baseCatalogInput.bytes),
    audioPlan: PATHS.plan, planSha256, newTextSha256: hash(Buffer.from(encoded(newPhrases))),
    provenance: { ...baseCatalog.provenance, ...Object.fromEntries(plan.clips.map(p => [p.id, {
      type: 'v123-authorized-editorial', path: PATHS.plan, phraseId: p.id,
      ...(p.editorialGroup ? { editorialGroup: p.editorialGroup } : {}),
    }])) },
  };
  return new Map([[PATHS.audio, encoded(audio)], [PATHS.catalog, encoded(catalog)]]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  assert.ok(args.every(a => a === '--check' || a.startsWith('--manifest=') || a.startsWith('--sources=')),
    'Uso: [--manifest=percorso] [--sources=cartella] [--check]');
  const checkExisting = args.includes('--check');
  const options = { checkExisting };
  for (const [option, key] of [['--manifest=', 'manifestPath'], ['--sources=', 'sourceRoot']]) {
    const matches = args.filter(a => a.startsWith(option));
    assert.ok(matches.length <= 1 && (!matches.length || matches[0].length > option.length), `${option}: valore unico non vuoto`);
    if (matches.length) options[key] = matches[0].slice(option.length);
  }
  const outputs = await prepareCatalog(options);
  if (checkExisting) {
    for (const [path, content] of outputs) assert.equal(await readFile(resolve(ROOT, path), 'utf8'), content, path);
  } else {
    const pending = [];
    try {
      for (const [path, content] of outputs) {
        const target = resolve(ROOT, path), temp = `${target}.tmp-${process.pid}`;
        pending.push([temp, target]); await writeFile(temp, content, { flag: 'wx' });
      }
      for (const [temp, target] of pending) await rename(temp, target);
    } finally { await Promise.all(pending.map(([temp]) => rm(temp, { force: true }))); }
  }
  console.log('PASS assemblaggio v1.23: 2.300 frasi/clip reali, 390 precedenti e 477 nomi intatti, nessuna generazione');
}
