// Prova l'importazione con dieci MP3 storici copiati in una fixture isolata.
// Non genera voci e non scrive i sidecar o gli asset pubblici dell'edizione v123.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PATHS, PHRASE_FIELDS, PRESERVED_SHA256, measureMp3Frames, prepareCatalog, runtimePhrase, validateImportedClips,
} from '../strumenti/assembla-telecronaca-v123.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = path => readFile(resolve(ROOT, path));
const load = async path => JSON.parse(await read(path));
const [baseAudio, baseCatalog, names, actualPlan] = await Promise.all([
  load(PATHS.baseAudio), load(PATHS.baseCatalog), load(PATHS.names), load(PATHS.plan),
]);
const temporary = await mkdtemp(join(tmpdir(), 'waterpolo7-assembla-v123-'));
const publicRoot = join(temporary, 'public'), sourceRoot = join(temporary, 'private');
const lot = '0123456789abcdef0123';
const plan = { model: actualPlan.model, language: 'it', clips: [] };
const imported = { model: actualPlan.model, language: 'it', format: baseAudio.format, clips: [] };
let cases = 0;
async function check(name, run) { await run(); cases++; console.log('PASS', name); }
const validate = (changes = {}) => validateImportedClips({ plan, planSha256: imported.planSha256,
  imported, publicRoot, sourceRoot, ...changes });
const changed = mutate => { const result = structuredClone(imported); mutate(result); return result; };

try {
  await mkdir(sourceRoot);
  for (const [index, original] of baseAudio.clips.slice(0, 10).entries()) {
    const id = `fixture_v123_${String(index + 1).padStart(2, '0')}`;
    const url = `./audio/telecronaca/v123/lotti/${lot}/clips/${id}.mp3`;
    const destination = resolve(publicRoot, url.slice(2));
    await mkdir(dirname(destination), { recursive: true });
    const recorded = resolve(ROOT, 'public', original.url.slice(2));
    await copyFile(recorded, destination);
    await copyFile(recorded, join(sourceRoot, `${id}.mp3`));
    plan.clips.push({ id, phraseId: id, event: original.event, speaker: original.speaker,
      voice: original.voice, text: original.text, sourceFile: `${id}.mp3` });
    imported.clips.push({ ...structuredClone(original), id, phraseId: id, url,
      source: { name: `${id}.mp3`, duration: original.duration, codec: original.codec,
        sampleRate: original.sampleRate, channels: original.channels, bytes: original.bytes, sha256: original.sha256 } });
  }
  imported.planSha256 = hash(Buffer.from(JSON.stringify(plan)));

  await check('390 frasi e clip storiche e 477 nomi sono gli originali immutati', async () => {
    for (const [path, expected] of Object.entries(PRESERVED_SHA256)) assert.equal(hash(await read(path)), expected, path);
    assert.equal(baseAudio.clips.length, 390);
    assert.equal(baseCatalog.phrases.length, 390);
    assert.equal(names.clips.length, 477);
    assert.equal(names.clips.flatMap(c => c.subjectIds).length, 482);
  });

  await check('il catalogo conserva guardie, argomento e relevance esatti del piano, senza istruzioni TTS', () => {
    assert.equal(actualPlan.clips.length, 1910);
    assert.equal(actualPlan.generation.approvedForGeneration, true);
    for (const phrase of actualPlan.clips) {
      const projected = runtimePhrase(phrase);
      assert.deepEqual(Object.keys(projected), PHRASE_FIELDS.filter(key => Object.hasOwn(phrase, key)));
      assert.deepEqual(projected.requiredFacts, phrase.requiredFacts);
      assert.equal(projected.semanticGroup, phrase.semanticGroup);
      assert.equal(projected.relevance, phrase.relevance);
      assert.ok(!Object.hasOwn(projected, 'generationInput'));
      assert.ok(!Object.hasOwn(projected, 'editorialGroup'));
      assert.ok(!Object.hasOwn(projected, 'voice'));
    }
    const frozen = { ...actualPlan.clips.find(p => Object.hasOwn(p, 'relevance')), relevance: 7, semanticGroup: 'argomento:congelato' };
    assert.equal(runtimePhrase(frozen).relevance, 7, 'Nessun ricalcolo della relevance');
    assert.equal(runtimePhrase(frozen).semanticGroup, 'argomento:congelato', 'Nessun ricalcolo dell’argomento');
  });

  await check('la durata canonica esclude il frame Info e coincide con tutti i 2777 manifest attivi', async () => {
    const active = await load(PATHS.audio);
    const all = [...active.clips, ...names.clips];
    assert.equal(all.length, 2777);
    for (let offset = 0; offset < all.length; offset += 8) {
      await Promise.all(all.slice(offset, offset + 8).map(async clip => {
        const bytes = await readFile(resolve(ROOT, 'public', clip.url.slice(2)));
        assert.equal(bytes.length, clip.bytes, `${clip.id}: byte reali`);
        assert.equal(hash(bytes), clip.sha256, `${clip.id}: SHA256 reale`);
        const measured = measureMp3Frames(bytes, clip.id);
        assert.ok(Math.abs(measured.duration - clip.duration) <= .001, clip.id);
        assert.equal(measured.sampleRate, clip.sampleRate, clip.id);
        assert.equal(measured.channels, clip.channels, clip.id);
        assert.equal(measured.metadataFrames, 1, `${clip.id}: Info/Xing presente`);
      }));
    }
    const clip = imported.clips[1];
    const measured = measureMp3Frames(await readFile(resolve(publicRoot, clip.url.slice(2))));
    assert.equal(measured.physicalFrames, 81);
    assert.equal(measured.audioFrames, 80);
    assert.equal(measured.duration, 1.920);
    assert.equal(measured.physicalFrames * 576 / measured.sampleRate, 1.944, 'Includere Info aggiunge un frame, non una durata audio');
  });

  await check('il parser accetta ID3v1 e rifiuta tag, frame e conteggi MPEG malformati', async () => {
    const original = await readFile(resolve(publicRoot, imported.clips[1].url.slice(2)));
    const canonical = measureMp3Frames(original);
    const id3Size = 10 + [...original.subarray(6, 10)].reduce((n, value) => n * 128 + value, 0);
    assert.equal(measureMp3Frames(original.subarray(id3Size)).duration, canonical.duration, 'ID3v2 opzionale');
    const id3v1 = Buffer.alloc(128); id3v1.write('TAG');
    assert.equal(measureMp3Frames(Buffer.concat([original, id3v1])).duration, canonical.duration, 'ID3v1 non è audio');
    const mutate = change => { const result = Buffer.from(original); change(result); return result; };
    assert.throws(() => measureMp3Frames(Buffer.from('ID3')), /header ID3 troncato/);
    assert.throws(() => measureMp3Frames(mutate(b => b[6] |= 128)), /non synchsafe/);
    assert.throws(() => measureMp3Frames(mutate(b => b.fill(127, 6, 10))), /tag ID3 troncato/);
    assert.throws(() => measureMp3Frames(original.subarray(0, -1)), /frame MPEG troncato/);
    assert.throws(() => measureMp3Frames(mutate(b => b[id3Size] = 0)), /sincronismo MPEG/);
    assert.throws(() => measureMp3Frames(mutate(b => b[id3Size + 1] &= ~6)), /Layer III/);
    assert.throws(() => measureMp3Frames(mutate(b => b[id3Size + 2] |= 0xf0)), /bitrate MPEG riservato/);
    const info = original.indexOf('Info', id3Size);
    assert.ok(info > id3Size);
    assert.throws(() => measureMp3Frames(mutate(b => b.writeUInt32BE(canonical.audioFrames + 1, info + 8))), /conteggio Info\/Xing diverso/);
    assert.throws(() => measureMp3Frames(mutate(b => b.writeUInt32BE(0, info + 4))), /conteggio frame Info\/Xing assente/);
    assert.throws(() => measureMp3Frames(original.subarray(0, id3Size + 288)), /nessun frame audio MPEG/);
  });

  await check('dieci MP3 locali reali superano misure, hash e verifica delle sorgenti', async () => {
    const reversed = { ...imported, clips: [...imported.clips].reverse() };
    const clips = await validate({ imported: reversed });
    assert.deepEqual(clips.map(c => c.id), plan.clips.map(c => c.id), 'Ordine del piano conservato');
    assert.equal(clips.length, 10, 'È una fixture, non il lotto di produzione');
  });

  await check('il controllo pubblico funziona senza WAV o cartelle private in CI', async () => {
    const clips = await validate({ sourceRoot: null });
    assert.equal(clips.length, 10);
  });

  await check('nessuna clip mancante, doppia o di un piano diverso viene accettata', async () => {
    await assert.rejects(validate({ imported: changed(m => m.clips.pop()) }), /Ogni frase/);
    await assert.rejects(validate({ imported: changed(m => m.clips[1].id = m.clips[0].id) }), /ID importati distinti/);
    await assert.rejects(validate({ imported: changed(m => m.clips[1].phraseId = m.clips[0].phraseId) }), /ID frase importati distinti/);
    await assert.rejects(validate({ imported: changed(m => m.planSha256 = 'f'.repeat(64)) }), /piano esatto/);
    await assert.rejects(validate({ imported: changed(m => m.model = 'modello_diverso') }), /Modello/);
  });

  await check('ID, frase, voce, evento e testo devono corrispondere esattamente', async () => {
    for (const [key, value] of [['id', 'fixture_wrong'], ['event', 'save'], ['speaker', 'analyst'],
      ['voice', 'Orus'], ['text', 'Questo testo non è quello registrato.']]) {
      await assert.rejects(validate({ imported: changed(m => m.clips[0][key] = value) }), new RegExp(key));
    }
    await assert.rejects(validate({ imported: changed(m => m.clips[0].phraseId = 'fixture_missing') }), /registrazione mancante/);
  });

  await check('il lotto richiede prefisso v123 e nome del file associato allo stesso ID', async () => {
    await assert.rejects(validate({ imported: changed(m => m.clips[0].url = m.clips[0].url.replace('/v123/', '/v122/')) }), /edizione v123/);
    await assert.rejects(validate({ imported: changed(m => m.clips[0].url = m.clips[0].url.replace('fixture_v123_01.mp3', 'altro_file.mp3')) }), /nome del file/);
    await assert.rejects(validate({ imported: changed(m => m.clips[0].url = 'https://example.invalid/fixture.mp3') }), /edizione v123/);
    await assert.rejects(validate({ imported: changed(m => m.clips[1].url = m.clips[0].url) }), /File importati distinti/);
  });

  await check('durate dichiarate e hash plausibili non sostituiscono le misure effettive', async () => {
    await assert.rejects(validate({ imported: changed(m => { m.clips[0].duration = 16; m.clips[0].source.duration = 16; }) }), /durata anomala/);
    await assert.rejects(validate({ imported: changed(m => m.clips[0].duration += .2) }), /durata.*diversa dal manifest/);
    await assert.rejects(validate({ imported: changed(m => m.clips[0].duration += .024) }), /durata.*diversa dal manifest/);
    await assert.rejects(validate({ imported: changed(m => m.clips[0].bytes += 1) }), /byte del file reale/);
    await assert.rejects(validate({ imported: changed(m => m.clips[0].sha256 = 'f'.repeat(64)) }), /SHA256 del file reale/);
    await assert.rejects(validate({ imported: changed(m => m.clips[0].source.sha256 = 'f'.repeat(64)) }), /sorgente: SHA256 del file reale/);
    await assert.rejects(validate({ imported: changed(m => m.clips[0].source.duration += 1) }), /enunciato intero/);
  });

  await check('file assenti, contenuto modificato e collegamenti fuori da public vengono rifiutati', async () => {
    const clip = imported.clips[0], path = resolve(publicRoot, clip.url.slice(2));
    const original = await readFile(path);
    try {
      await rm(path);
      await assert.rejects(validate(), /ENOENT/);
      await symlink(join(sourceRoot, clip.source.name), path);
      await assert.rejects(validate(), /fuori da public/);
      await rm(path);
      const corrupted = Buffer.from(original);
      corrupted[corrupted.length - 1] ^= 1;
      await writeFile(path, corrupted);
      await assert.rejects(validate(), /SHA256 del file reale/);
    } finally {
      await rm(path, { force: true });
      await writeFile(path, original);
    }
  });

  await check('senza manifest completo l’assemblaggio normale si ferma prima di scrivere sidecar', async () => {
    const before = new Map();
    for (const path of [PATHS.audio, PATHS.catalog]) {
      try { before.set(path, await read(path)); }
      catch (error) { if (error.code !== 'ENOENT') throw error; before.set(path, null); }
    }
    await assert.rejects(prepareCatalog({ manifestPath: join(temporary, 'manifest-inesistente.json') }), /ENOENT/);
    for (const [path, value] of before) {
      if (value === null) await assert.rejects(read(path), /ENOENT/);
      else assert.deepEqual(await read(path), value, `${path}: sidecar invariato`);
    }
    for (const [path, expected] of Object.entries(PRESERVED_SHA256)) assert.equal(hash(await read(path)), expected, path);
  });
} finally {
  await rm(temporary, { recursive: true, force: true });
}
console.log(`PASS assemblaggio v123: ${cases} verifiche; fixture di 10 MP3 esistenti, nessuna nuova registrazione o scrittura dei sidecar`);
