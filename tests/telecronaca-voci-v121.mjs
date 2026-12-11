// Integrità dei file già misurati: nessun browser, ffmpeg, rete o generazione.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, realpath, stat } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const files = [
  'src/telecronaca/dati/audio-v104.json', 'src/telecronaca/dati/audio-v121.json',
  'src/telecronaca/dati/nomi-audio-v121.json',
  'src/telecronaca/dati/frasi-audio-v104.json', 'src/telecronaca/dati/frasi-audio-v121.json',
  'docs/telecronaca/piano-audio-v121.json', 'docs/telecronaca/piano-nomi-v121.json',
  'src/dati/rose-db.json', 'src/dati/squadre.json',
];
const inputs = await Promise.all(files.map(async file => {
  const bytes = await readFile(resolve(ROOT, file));
  return { bytes, value: JSON.parse(bytes) };
}));
const [base, audio, names, baseCatalog, catalog, audioPlan, namesPlan, database, teams] = inputs.map(input => input.value);
const added = audio.clips.slice(58);
const all = [...audio.clips, ...names.clips];
const voices = { play_by_play: 'Algieba', analyst: 'Orus' };
let cases = 0;
async function check(name, run) {
  await run(); cases++; console.log(`PASS ${name}`);
}
function unique(values, name) { assert.equal(new Set(values).size, values.length, name); }
function positive(value, name) { assert.ok(Number.isFinite(value) && value > 0, name); }
function sha(value) { assert.match(value, /^[a-f0-9]{64}$/); }

await check('90 frasi e 477 nomi: ID, testi e file univoci', () => {
  assert.equal(audio.clips.length, 90); assert.equal(names.clips.length, 477);
  assert.equal(catalog.phrases.length, 90); assert.equal(audioPlan.clips.length, 32);
  assert.equal(namesPlan.clips.length, 477);
  unique(all.map(clip => clip.id), 'ID audio distinti');
  unique(all.map(clip => clip.phraseId), 'ID frase distinti');
  unique(all.map(clip => JSON.stringify([clip.speaker, clip.text])), 'enunciati distinti');
  unique(all.map(clip => clip.url), 'asset distinti');
  for (const manifest of [audio, names]) {
    assert.equal(manifest.model, 'google/gemini-3.8-flash-tts');
    assert.equal(manifest.language, 'it');
    assert.deepEqual(manifest.format, { codec: 'mp3', sampleRate: 24000, channels: 1, bitrateKbps: 96 });
  }
});

await check('le 58 clip e frasi v104 restano identiche; le 32 nuove corrispondono esattamente', () => {
  assert.equal(base.clips.length, 58);
  assert.deepEqual(audio.clips.slice(0, 58), base.clips);
  assert.deepEqual(catalog.phrases.slice(0, 58), baseCatalog.phrases);
  assert.equal(added.length, 32);
  assert.equal(audio.preservedClips, 58); assert.equal(audio.newClips, 32);
  assert.equal(audio.planSha256, hash(inputs[5].bytes));
  assert.equal(names.planSha256, hash(inputs[6].bytes));
  const planned = new Map(audioPlan.clips.map(clip => [clip.id, clip]));
  const phrases = new Map(catalog.phrases.map(phrase => [phrase.id, phrase]));
  for (const clip of added) {
    const plan = planned.get(clip.id), phrase = phrases.get(clip.phraseId);
    assert.ok(plan && phrase, clip.id);
    assert.equal(clip.phraseId, plan.phraseId);
    for (const key of ['event', 'speaker', 'text']) assert.equal(clip[key], phrase[key], `${clip.id}: ${key}`);
    for (const key of ['event', 'speaker', 'voice', 'text']) assert.equal(clip[key], plan[key], `${clip.id}: piano ${key}`);
    for (const key of ['requiredFacts', 'family', 'mode', 'cooldownMs', 'relevance']) assert.deepEqual(phrase[key], plan[key], `${clip.id}: guardia ${key}`);
  }
  assert.equal(added.filter(clip => clip.speaker === 'play_by_play').length, 16);
  assert.equal(added.filter(clip => clip.speaker === 'analyst').length, 16);
});

await check('477 chiamate autonome coprono precisamente le 482 identità delle 24 nazionali', () => {
  const codes = teams.squadre.map(team => team.codice);
  assert.equal(codes.length, 24);
  const roster = new Map(codes.flatMap(code => database.tutti[code].map(player => [`${code}:${player.id}`, player])));
  assert.equal(roster.size, 482);
  const planned = new Map(namesPlan.clips.map(clip => [clip.id, clip]));
  const bound = [];
  for (const clip of names.clips) {
    const plan = planned.get(clip.id);
    assert.ok(plan, clip.id);
    for (const key of ['phraseId', 'event', 'speaker', 'voice', 'text', 'label', 'spokenName', 'subjectIds']) assert.deepEqual(clip[key], plan[key], `${clip.id}: ${key}`);
    assert.equal(clip.kind, 'player_name'); assert.equal(clip.event, 'player_name');
    assert.equal(clip.speaker, 'play_by_play'); assert.equal(clip.text, `${clip.spokenName}.`);
    assert.ok(Array.isArray(clip.subjectIds) && clip.subjectIds.length > 0);
    for (const identity of clip.subjectIds) {
      assert.match(identity, /^[A-Z]{3}:[^\s:]+$/);
      const player = roster.get(identity);
      assert.ok(player, `identità reale: ${identity}`);
      assert.equal(player.nome, clip.label);
      assert.equal(clip.spokenName, /\b\p{L}\.$/u.test(player.nome) ? player.nomeIntero : player.nome);
      bound.push(identity);
    }
  }
  assert.equal(bound.length, 482); unique(bound, 'ogni identità associata una volta');
  assert.deepEqual(new Set(bound), new Set(roster.keys()));
  assert.equal(namesPlan.clips.filter(clip => clip.spokenNameSource === 'nomeIntero').length, 47);
});

await check('567 asset pubblici locali: byte e SHA256 coincidono con i manifest', async () => {
  const publicRoot = await realpath(resolve(ROOT, 'public'));
  await Promise.all(all.map(async clip => {
    assert.match(clip.url, /^\.\/audio\/telecronaca\/[a-z0-9-]+\/lotti\/[a-f0-9]{20}\/clips\/[a-z][a-z0-9_]*\.mp3$/);
    assert.ok(typeof clip.text === 'string' && clip.text.trim() === clip.text && clip.text.length > 0);
    assert.ok(!/[{}]/.test(clip.text), `${clip.id}: nessun placeholder`);
    assert.equal(clip.voice, voices[clip.speaker]);
    const path = await realpath(resolve(publicRoot, clip.url.slice(2)));
    assert.ok(path.startsWith(`${publicRoot}${sep}`), 'asset confinato in public');
    const [bytes, info] = await Promise.all([readFile(path), stat(path)]);
    assert.ok(info.isFile()); assert.ok(Number.isInteger(clip.bytes) && clip.bytes > 0);
    assert.equal(bytes.length, clip.bytes, clip.id); sha(clip.sha256);
    assert.equal(hash(bytes), clip.sha256, clip.id);
  }));
});

await check('formato e durate misurati conservano l’enunciato intero', () => {
  for (const clip of all) {
    assert.equal(clip.codec, 'mp3'); assert.equal(clip.channels, 1); assert.equal(clip.sampleRate, 24000);
    positive(clip.duration, `${clip.id}: durata MP3`); assert.ok(clip.duration < 15);
    positive(clip.source?.duration, `${clip.id}: durata sorgente`);
    positive(clip.source.bytes, `${clip.id}: byte sorgente`); sha(clip.source.sha256);
    assert.equal(clip.source.codec, 'pcm_s16le'); assert.equal(clip.source.channels, 1); assert.equal(clip.source.sampleRate, 24000);
    assert.ok(Math.abs(clip.duration - clip.source.duration) <= Math.max(.25, clip.source.duration * .02), `${clip.id}: durata conservata`);
    assert.ok(clip.receipt?.name && clip.receipt.bytes > 0); sha(clip.receipt.sha256);
    const n = clip.normalization;
    assert.equal(n.method, 'ffmpeg loudnorm two-pass'); assert.equal(n.integratedLufs, -18);
    assert.equal(n.truePeakDbtp, -1.5); assert.equal(n.loudnessRange, 11);
  }
});

await check('le 25 clip brevi dichiarano la finestra estesa senza attribuire LUFS all’asset', () => {
  const short = names.clips.filter(clip => clip.source.duration < .5);
  assert.equal(short.length, 25);
  assert.equal(all.filter(clip => clip.normalization.measurementScope === 'zero-padded-analysis-window').length, 25);
  for (const clip of short) {
    const n = clip.normalization;
    assert.equal(n.measurementScope, 'zero-padded-analysis-window'); assert.equal(n.analysisWindowSeconds, .5);
    assert.equal(n.sourceDurationSeconds, clip.source.duration); assert.equal(n.trimmedToSourceDuration, true);
    assert.ok(Number.isFinite(n.analysisInputIntegratedLufs)); assert.ok(Number.isFinite(n.analysisOutputIntegratedLufs));
    assert.equal(n.inputIntegratedLufs, null); assert.equal(n.outputIntegratedLufs, null);
    assert.equal(n.assetIntegratedLufs, null); assert.equal(n.assetLoudnessMeaningful, false);
  }
  for (const clip of all.filter(clip => clip.source.duration >= .5)) {
    assert.ok(Number.isFinite(clip.normalization.inputIntegratedLufs));
    assert.ok(Number.isFinite(clip.normalization.outputIntegratedLufs));
  }
});

console.log(`Telecronaca voci v1.21: ${cases} gruppi PASS, 567 asset verificati senza browser o decodifiche audio.`);
