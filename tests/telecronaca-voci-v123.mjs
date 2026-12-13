// Coerenza dell'edizione registrata. I file MP3 reali (byte, SHA, ffprobe)
// sono già verificati da assembla-telecronaca-v123 --check: qui solo i JSON.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { PHRASE_FIELDS, PRESERVED_SHA256 } from '../strumenti/assembla-telecronaca-v123.mjs';
import { resolvePhrase } from '../src/telecronaca/selettore.js';

const root = new URL('../', import.meta.url);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => {
  const bytes = await readFile(new URL(path, root));
  return { bytes, value: JSON.parse(bytes) };
};
const paths = [
  'src/telecronaca/dati/audio-v122.json', 'src/telecronaca/dati/audio-v123.json',
  'src/telecronaca/dati/frasi-audio-v122.json', 'src/telecronaca/dati/frasi-audio-v123.json',
  'src/telecronaca/dati/nomi-audio-v121.json', 'docs/telecronaca/piano-audio-v123.json',
  'docs/telecronaca/copertura-v123.json',
];
const inputs = await Promise.all(paths.map(read));
const [baseAudio, audio, baseCatalog, catalog, names, plan, coverage] = inputs.map(input => input.value);
const added = audio.clips.slice(390), newPhrases = catalog.phrases.slice(390);
const voices = { play_by_play: 'Algieba', analyst: 'Orus' };
const normalized = text => text.normalize('NFKC').toLocaleLowerCase('it-IT').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const unique = (values, message) => assert.equal(new Set(values).size, values.length, message);
const sha = value => assert.match(value, /^[a-f0-9]{64}$/);
const positive = value => assert.ok(Number.isFinite(value) && value > 0);
const sumBytes = clips => clips.reduce((sum, clip) => sum + clip.bytes, 0);
const identity = item => [item.phraseId || item.id, item.event, item.speaker, item.text];
let cases = 0;
async function check(name, run) { await run(); cases++; console.log(`PASS ${name}`); }

await check('2300 enunciati registrati con ruoli 1610 Algieba / 690 Orus, nomi separati', () => {
  assert.equal(audio.edition, 'v123'); assert.equal(catalog.version, 'v1.23');
  assert.equal(audio.clips.length, 2300); assert.equal(catalog.phrases.length, 2300);
  assert.equal(added.length, 1910); assert.equal(newPhrases.length, 1910);
  assert.equal(names.clips.length, 477); assert.equal(audio.clips.length + names.clips.length, 2777);
  for (const [speaker, total, amount] of [['play_by_play', 1610, 1310], ['analyst', 690, 600]]) {
    assert.equal(audio.clips.filter(clip => clip.speaker === speaker).length, total);
    assert.equal(catalog.phrases.filter(phrase => phrase.speaker === speaker).length, total);
    assert.equal(added.filter(clip => clip.speaker === speaker).length, amount);
  }
  assert.equal(audio.model, 'google/gemini-3.8-flash-tts'); assert.equal(audio.language, 'it');
  assert.deepEqual(audio.format, { codec: 'mp3', sampleRate: 24000, channels: 1, bitrateKbps: 96 });
  assert.ok(catalog.phrases.every(phrase => phrase.event !== 'player_name' && phrase.kind !== 'player_name'));
  unique(audio.clips.map(clip => clip.id), 'ID audio distinti');
  unique(catalog.phrases.map(phrase => phrase.id), 'ID frase distinti');
  unique(audio.clips.map(clip => clip.url), 'URL delle 2300 registrazioni distinti');
  unique(catalog.phrases.map(phrase => normalized(phrase.text)), '2300 testi distinti anche fra le due voci');
});

await check('390 frasi e clip precedenti intatte, insieme al manifest dei 477 nomi', () => {
  for (const [path, expected] of Object.entries(PRESERVED_SHA256)) {
    assert.equal(hash(inputs[paths.indexOf(path)].bytes), expected, path);
  }
  assert.deepEqual(audio.clips.slice(0, 390), baseAudio.clips);
  assert.deepEqual(catalog.phrases.slice(0, 390), baseCatalog.phrases);
  assert.equal(audio.preservedClips, 390); assert.equal(audio.newClips, 1910);
  assert.equal(audio.preservedManifestSha256, hash(inputs[0].bytes));
  assert.equal(catalog.baseSha256, hash(inputs[2].bytes));
  assert.equal(audio.preservedNames, 477);
  assert.equal(audio.preservedNamesManifest, paths[4]);
  assert.equal(audio.preservedNamesManifestSha256, hash(inputs[4].bytes));
  assert.equal(audio.planSha256, hash(inputs[5].bytes));
  assert.equal(catalog.planSha256, audio.planSha256); sha(audio.importedManifestSha256);
});

await check('ordine, testo, voce e metadati runtime corrispondono al piano autorizzato', () => {
  assert.equal(plan.generation.approvedForGeneration, true); assert.equal(plan.status, 'authorized');
  assert.equal(plan.clips.length, 1910);
  assert.equal(hash(JSON.stringify(plan.clips)), plan.generation.phrasesSha256);
  assert.deepEqual(audio.clips.map(identity), catalog.phrases.map(identity));
  assert.deepEqual(added.map(identity), plan.clips.map(identity));
  for (let index = 0; index < plan.clips.length; index++) {
    const planned = plan.clips[index], clip = added[index], phrase = newPhrases[index];
    const expected = Object.fromEntries(PHRASE_FIELDS.filter(key => Object.hasOwn(planned, key)).map(key => [key, planned[key]]));
    assert.deepEqual(phrase, expected, planned.id);
    for (const key of ['id', 'phraseId', 'event', 'speaker', 'voice', 'text']) assert.equal(clip[key], planned[key], `${planned.id}: ${key}`);
    assert.equal(clip.voice, voices[phrase.speaker]);
    assert.equal(clip.text, planned.generationInput.prompt);
    assert.equal(Object.hasOwn(phrase, 'generationInput'), false);
    assert.equal(Object.hasOwn(phrase, 'voice'), false);
    assert.equal(Object.hasOwn(phrase, 'editorialGroup'), false);
    assert.equal(phrase.mode, 'guarded'); assert.deepEqual(phrase.variables, []); assert.deepEqual(phrase.bindings, {});
    assert.ok(phrase.semanticGroup && phrase.intent);
  }
  assert.equal(catalog.newTextSha256, hash(JSON.stringify(newPhrases, null, 2) + '\n'));
});

await check('tutte le varianti delle tre fonti hanno clip, evento e guardie esatti', async () => {
  const groups = new Map(), expectedOrder = [];
  assert.equal(plan.sources.length, 3); assert.deepEqual(plan.sources, coverage.sources);
  for (const source of plan.sources) {
    const input = await read(source.path); assert.equal(hash(input.bytes), source.sha256, source.path);
    let amount = 0;
    for (const group of input.value.groups) {
      assert.ok(!groups.has(group.id), group.id);
      groups.set(group.id, { ...group, speaker: input.value.speaker });
      for (const text of group.variants) expectedOrder.push([group.event, input.value.speaker, text, group.requiredFacts]);
      amount += group.variants.length;
    }
    assert.equal(amount, source.phrases, source.path);
  }
  assert.deepEqual(plan.clips.map(phrase => [phrase.event, phrase.speaker, phrase.text, phrase.requiredFacts]), expectedOrder);
  const byGroup = new Map();
  for (const planned of plan.clips) {
    const group = groups.get(planned.editorialGroup); assert.ok(group, planned.id);
    const actual = byGroup.get(planned.editorialGroup) || []; actual.push(planned); byGroup.set(planned.editorialGroup, actual);
  }
  assert.equal(byGroup.size, groups.size);
  for (const [id, group] of groups) {
    const actual = byGroup.get(id);
    assert.deepEqual(actual.map(phrase => phrase.text), group.variants, id);
    for (const phrase of actual) {
      assert.equal(phrase.event, group.event); assert.equal(phrase.speaker, group.speaker);
      assert.deepEqual(phrase.requiredFacts, group.requiredFacts);
    }
  }
});

await check('47 eventi realmente registrati, conteggi A/B e fatti mancanti rispettati nel catalogo finale', () => {
  const emitted = new Set(coverage.events.map(event => event.event)); assert.equal(emitted.size, 47);
  assert.deepEqual(new Set(audio.clips.map(clip => clip.event)), emitted);
  assert.deepEqual(new Set(catalog.phrases.map(phrase => phrase.event)), emitted);
  for (const event of coverage.events) {
    const clips = added.filter(clip => clip.event === event.event);
    assert.equal(clips.filter(clip => clip.speaker === 'play_by_play').length, event.newPlayByPlay, event.event);
    assert.equal(clips.filter(clip => clip.speaker === 'analyst').length, event.newAnalyst, event.event);
    assert.equal(baseAudio.clips.filter(clip => clip.event === event.event).length, event.existing, event.event);
  }
  for (const phrase of newPhrases) {
    assert.ok(phrase.requiredFacts.length > 0, phrase.id);
    const event = { type: phrase.event, facts: phrase.requiredFacts, variables: {}, roles: {} };
    assert.equal(resolvePhrase(phrase, event).ok, true, phrase.id);
    for (const missing of phrase.requiredFacts) {
      assert.equal(resolvePhrase(phrase, { ...event, facts: phrase.requiredFacts.filter(fact => fact !== missing) }).ok, false, `${phrase.id}: ${missing}`);
    }
    assert.equal(resolvePhrase(phrase, { ...event, type: 'evento_inesistente' }).ok, false, phrase.id);
  }
});

await check('metadati misurati del lotto intero: byte, durate, formato, voce e sorgente senza placeholder', () => {
  const all = [...audio.clips, ...names.clips];
  unique(all.map(clip => clip.id), 'ID distinti fra frasi e nomi');
  unique(all.map(clip => clip.phraseId), 'ID frase distinti fra frasi e nomi');
  unique(all.map(clip => clip.url), 'file distinti fra frasi e nomi');
  for (const clip of all) {
    assert.match(clip.url, /^\.\/audio\/telecronaca\/[a-z0-9-]+\/lotti\/[a-f0-9]{20}\/clips\/[a-z][a-z0-9_]*\.mp3$/);
    assert.equal(clip.voice, voices[clip.speaker], clip.id);
    assert.equal(clip.codec, 'mp3'); assert.equal(clip.sampleRate, 24000); assert.equal(clip.channels, 1);
    assert.ok(Number.isSafeInteger(clip.bytes) && clip.bytes > 0); sha(clip.sha256);
    assert.equal(clip.text.trim(), clip.text); assert.ok(clip.text && !/[{}]/.test(clip.text));
    positive(clip.duration); assert.ok(clip.duration < 15, clip.id);
    positive(clip.source?.bytes); positive(clip.source?.duration); sha(clip.source?.sha256);
    assert.equal(clip.source.sampleRate, 24000); assert.equal(clip.source.channels, 1);
    assert.ok(['pcm_s16le', 'mp3'].includes(clip.source.codec));
    assert.ok(Math.abs(clip.duration - clip.source.duration) <= Math.max(.25, clip.source.duration * .02), clip.id);
  }
  for (let index = 0; index < added.length; index++) {
    const clip = added[index], phrase = plan.clips[index];
    assert.match(clip.url, /^\.\/audio\/telecronaca\/v123\//);
    assert.equal(clip.source.name, `${phrase.id}.wav`, clip.id);
  }
  assert.ok(Number.isSafeInteger(sumBytes(all)) && sumBytes(all) > sumBytes(baseAudio.clips) + sumBytes(names.clips));
  assert.equal(sumBytes(all), sumBytes(baseAudio.clips) + sumBytes(added) + sumBytes(names.clips));
});

await check('477 cognomi conservano le 482 identità e il solo ruolo Algieba', () => {
  const identities = names.clips.flatMap(clip => clip.subjectIds);
  assert.equal(identities.length, 482); unique(identities, 'identità nominali distinte');
  for (const clip of names.clips) {
    assert.equal(clip.kind, 'player_name'); assert.equal(clip.event, 'player_name');
    assert.equal(clip.speaker, 'play_by_play'); assert.equal(clip.voice, 'Algieba');
    assert.equal(clip.text, `${clip.spokenName}.`);
    assert.ok(clip.subjectIds.every(id => /^[A-Z]{3}:[^\s:]+$/.test(id)));
  }
});

console.log(`Telecronaca voci v1.23: ${cases} gruppi PASS, 2300 frasi / 477 nomi / ${sumBytes([...audio.clips, ...names.clips])} byte nel manifest. Integrità fisica affidata al check dell'assembler.`);
