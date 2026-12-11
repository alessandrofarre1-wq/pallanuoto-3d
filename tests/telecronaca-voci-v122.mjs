// Integrità dei file effettivi: nessun browser, ffmpeg, rete o generazione.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, realpath, stat } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PHRASE_FIELDS } from '../strumenti/assembla-telecronaca-v122.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async file => {
  const bytes = await readFile(resolve(ROOT, file));
  return { bytes, value: JSON.parse(bytes) };
};
const files = [
  'src/telecronaca/dati/audio-v121.json', 'src/telecronaca/dati/audio-v122.json',
  'src/telecronaca/dati/frasi-audio-v121.json', 'src/telecronaca/dati/frasi-audio-v122.json',
  'src/telecronaca/dati/nomi-audio-v121.json', 'docs/telecronaca/piano-audio-v122.json',
  'docs/telecronaca/copertura-v122-base.json',
];
const inputs = await Promise.all(files.map(read));
const [baseAudio, audio, baseCatalog, catalog, names, plan, audit] = inputs.map(i => i.value);
const added = audio.clips.slice(90), all = [...audio.clips, ...names.clips];
const historicalById = new Map(baseAudio.clips.map(c => [c.id, c]));
const voices = { play_by_play: 'Algieba', analyst: 'Orus' };
const sha = value => assert.match(value, /^[a-f0-9]{64}$/);
const unique = (values, message) => assert.equal(new Set(values).size, values.length, message);
const positive = value => assert.ok(Number.isFinite(value) && value > 0);
let cases = 0;
async function check(name, run) { await run(); cases++; console.log(`PASS ${name}`); }

await check('390 frasi, 477 nomi e 867 asset distinti', () => {
  assert.equal(audio.clips.length, 390); assert.equal(catalog.phrases.length, 390);
  assert.equal(names.clips.length, 477); assert.equal(all.length, 867);
  unique(all.map(c => c.id), 'ID audio distinti'); unique(all.map(c => c.phraseId), 'ID frase distinti');
  unique(all.map(c => c.url), 'file distinti');
  unique(all.map(c => JSON.stringify([c.speaker, c.text])), 'enunciati distinti');
  assert.equal(audio.clips.filter(c => c.speaker === 'play_by_play').length, 300);
  assert.equal(audio.clips.filter(c => c.speaker === 'analyst').length, 90);
  assert.equal(audio.model, 'google/gemini-3.8-flash-tts'); assert.equal(audio.language, 'it');
  assert.deepEqual(audio.format, { codec: 'mp3', sampleRate: 24000, channels: 1, bitrateKbps: 96 });
});

await check('90 frasi e clip precedenti intatte, piano e consenso del lotto nuovo espliciti', async () => {
  assert.deepEqual(audio.clips.slice(0, 90), baseAudio.clips);
  assert.deepEqual(catalog.phrases.slice(0, 90), baseCatalog.phrases);
  assert.equal(audio.preservedClips, 90); assert.equal(audio.newClips, 300);
  assert.equal(audio.preservedManifestSha256, hash(inputs[0].bytes));
  assert.equal(catalog.baseSha256, hash(inputs[2].bytes));
  assert.equal(audio.planSha256, hash(inputs[5].bytes)); assert.equal(catalog.planSha256, audio.planSha256);
  assert.equal(plan.generation.approvedForGeneration, true);
  assert.ok(plan.generation.approvalFile); await readFile(resolve(ROOT, plan.generation.approvalFile));
  assert.equal(plan.clips.length, 300); assert.equal(added.length, 300);
  sha(audio.importedManifestSha256);
});

await check('tutte le 300 nuove clip corrispondono al piano e al catalogo, senza istruzioni TTS nel runtime', () => {
  const planned = new Map(plan.clips.map(c => [c.id, c]));
  const phrases = new Map(catalog.phrases.map(p => [p.id, p]));
  for (const clip of added) {
    const p = planned.get(clip.phraseId), phrase = phrases.get(clip.phraseId);
    assert.ok(p && phrase, clip.id); assert.equal(clip.id, p.id);
    for (const key of ['phraseId', 'event', 'speaker', 'voice', 'text']) assert.equal(clip[key], p[key], `${clip.id}: ${key}`);
    const expected = Object.fromEntries(PHRASE_FIELDS.filter(key => Object.hasOwn(p, key)).map(key => [key, p[key]]));
    if (p.speaker === 'analyst' && p.event === 'replay') {
      expected.relevance = p.requiredFacts.some(fact => !['replay.confirmedGoalAction', 'goal.confirmed'].includes(fact)) ? 2 : 0;
    }
    assert.deepEqual(phrase, expected, clip.id);
    assert.equal(Object.hasOwn(phrase, 'generationInput'), false);
    assert.equal(Object.hasOwn(phrase, 'voice'), false);
    assert.ok(typeof phrase.semanticGroup === 'string' && phrase.semanticGroup);
    assert.ok(typeof phrase.intent === 'string' && phrase.intent);
    assert.ok(Array.isArray(phrase.requiredFacts));
  }
  assert.equal(added.filter(c => c.speaker === 'play_by_play').length, 239);
  assert.equal(added.filter(c => c.speaker === 'analyst').length, 61);
  const newAnalyses = catalog.phrases.slice(90).filter(p => p.speaker === 'analyst' && p.event === 'replay');
  assert.ok(newAnalyses.some(p => p.requiredFacts.includes('player_hat_trick') && p.relevance === 2));
  assert.ok(newAnalyses.some(p => p.requiredFacts.includes('history.currentMarginIsNewMaximumForTeam') && p.relevance === 2));
  assert.ok(newAnalyses.some(p => p.requiredFacts.includes('shot.gesture.beduina') && p.relevance === 2));
  assert.ok(newAnalyses.some(p => p.requiredFacts.length === 2 && p.relevance === 0));
});

await check('33 tipi reali con audio proprio, senza nuovi tipi inventati', () => {
  const emitted = new Set(audit.events.map(e => e.event)); assert.equal(emitted.size, 33);
  const audioEvents = new Set(audio.clips.map(c => c.event));
  const phraseEvents = new Set(catalog.phrases.map(p => p.event));
  assert.deepEqual(audioEvents, emitted); assert.deepEqual(phraseEvents, emitted);
  assert.ok(audit.events.filter(e => e.audioExact === 0).every(e => added.some(c => c.event === e.event)));
});

await check('867 file pubblici reali hanno byte, SHA e voce corrispondenti, senza placeholder', async () => {
  const publicRoot = await realpath(resolve(ROOT, 'public'));
  // Letture piccole in parallelo; non si aprono decoder o browser.
  await Promise.all(all.map(async clip => {
    assert.match(clip.url, /^\.\/audio\/telecronaca\/[a-z0-9-]+\/lotti\/[a-f0-9]{20}\/clips\/[a-z][a-z0-9_]*\.mp3$/);
    assert.ok(typeof clip.text === 'string' && clip.text.trim() === clip.text && clip.text);
    assert.ok(!/[{}]/.test(clip.text)); assert.equal(clip.voice, voices[clip.speaker]);
    const path = await realpath(resolve(publicRoot, clip.url.slice(2)));
    assert.ok(path.startsWith(`${publicRoot}${sep}`));
    const [bytes, info] = await Promise.all([readFile(path), stat(path)]);
    assert.ok(info.isFile()); assert.ok(Number.isInteger(clip.bytes) && clip.bytes > 0);
    assert.equal(bytes.length, clip.bytes, clip.id); sha(clip.sha256); assert.equal(hash(bytes), clip.sha256, clip.id);
  }));
});

await check('formato, durate e normalizzazione misurati preservano ogni enunciato intero', () => {
  for (const clip of all) {
    assert.equal(clip.codec, 'mp3'); assert.equal(clip.channels, 1); assert.equal(clip.sampleRate, 24000);
    positive(clip.duration); assert.ok(clip.duration < 15, clip.id);
    positive(clip.source?.duration); positive(clip.source?.bytes); sha(clip.source?.sha256);
    assert.equal(clip.source.codec, 'pcm_s16le'); assert.equal(clip.source.channels, 1); assert.equal(clip.source.sampleRate, 24000);
    assert.ok(Math.abs(clip.duration - clip.source.duration) <= Math.max(.25, clip.source.duration * .02), clip.id);
    positive(clip.receipt?.bytes); sha(clip.receipt?.sha256);
    const n = clip.normalization;
    assert.equal(n.method, 'ffmpeg loudnorm two-pass'); assert.equal(n.integratedLufs, -18);
    assert.equal(n.truePeakDbtp, -1.5); assert.equal(n.loudnessRange, 11);
    if (clip.source.duration < .5) {
      const historical = historicalById.get(clip.id);
      if (historical && !Object.hasOwn(n, 'measurementScope')) {
        // Questi metadati precedono la misura su finestra estesa della v1.21.
        // Non attribuire loro una normalizzazione nuova o riscrivere gli asset.
        assert.deepEqual(clip, historical, `${clip.id}: clip storica breve intatta`);
      } else {
        assert.equal(n.measurementScope, 'zero-padded-analysis-window'); assert.equal(n.analysisWindowSeconds, .5);
        assert.equal(n.sourceDurationSeconds, clip.source.duration); assert.equal(n.trimmedToSourceDuration, true);
        assert.equal(n.inputIntegratedLufs, null); assert.equal(n.outputIntegratedLufs, null);
        assert.equal(n.assetIntegratedLufs, null); assert.equal(n.assetLoudnessMeaningful, false);
        assert.ok(Number.isFinite(n.analysisInputIntegratedLufs)); assert.ok(Number.isFinite(n.analysisOutputIntegratedLufs));
      }
    } else {
      assert.ok(Number.isFinite(n.inputIntegratedLufs)); assert.ok(Number.isFinite(n.outputIntegratedLufs));
    }
  }
});

await check('JSON v0.15 originale invariato e i 477 nomi rimangono legati alle 482 identità', async () => {
  const original = await readFile(resolve(ROOT, 'dati-sorgente/telecronaca/waterpolo7_telecronaca_v015.json'));
  assert.equal(hash(original), 'bdf4519542bde9bbb6a0d415e74db9323c7855a238e2d27728a66fcf3f7944f3');
  const identities = names.clips.flatMap(c => c.subjectIds);
  assert.equal(identities.length, 482); unique(identities, 'identità nominali distinte');
  for (const clip of names.clips) {
    assert.equal(clip.kind, 'player_name'); assert.equal(clip.event, 'player_name');
    assert.equal(clip.speaker, 'play_by_play'); assert.equal(clip.text, `${clip.spokenName}.`);
    assert.ok(clip.subjectIds.every(id => /^[A-Z]{3}:[^\s:]+$/.test(id)));
  }
});

console.log(`Telecronaca voci v1.22: ${cases} gruppi PASS, 867 asset reali verificati senza browser o decodifica.`);
