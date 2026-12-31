import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { measureMp3Frames } from '../strumenti/assembla-telecronaca-v123.mjs';

const dati = nome => JSON.parse(readFileSync(new URL('../src/telecronaca/dati/' + nome + '.json', import.meta.url)));
const pacchetti = ['audio-v123', 'diretta207', 'bordovasca', 'azioni-live218', 'diretta-estesa218',
  'raccordi218', 'azioni-decisive', 'sequenze-in-acqua', 'nomi-audio-v121', 'nomi-interpretati', 'nomi-e-azioni',
  'gol-in-diretta', 'tiri-e-parate', 'falli-e-superiorita', 'fischi-archiviati', 'punteggi-di-gara',
  'esclusioni-con-nome', 'esiti-del-tiratore', 'portieri-in-diretta', 'squadre-in-diretta', 'audio-storico', 'audio-pregara'];
const fileDistinti = new Set();

for (const pacchetto of pacchetti) {
  const archivio = dati(pacchetto);
  const perId = new Map(archivio.clips.map(c => [c.phraseId, c]));
  const copione = pacchetto === 'audio-v123' ? dati('frasi-audio-v123').phrases : archivio.phrases || [];
  for (const frase of copione.filter(p => p.mode !== 'disabled')) {
    const registrazione = perId.get(frase.id);
    assert.equal(registrazione?.text, frase.text, frase.id);
    assert.equal(registrazione.speaker, frase.speaker, frase.id);
  }
  if (pacchetto === 'audio-storico') {
    for (const scheda of dati('schede-storiche').schede) {
      assert.equal(perId.get(scheda.id)?.text, scheda.testo, scheda.id);
    }
  }
  for (const clip of archivio.clips) {
    const b = readFileSync(new URL('../public/' + clip.url.slice(2), import.meta.url));
    assert.equal(b.length, clip.bytes, clip.id);
    assert.equal(createHash('sha256').update(b).digest('hex'), clip.sha256, clip.id);
    // I primi archivi usano la durata decodificata, i più recenti sommano i frame MPEG.
    const mp3 = measureMp3Frames(b, clip.id);
    assert.ok(mp3.duration > 0 && Math.abs(mp3.duration - clip.duration) < .08, clip.id);
    fileDistinti.add(clip.url);
  }
}

console.log(fileDistinti.size + ' MP3 distinti nei cataloghi della diretta e del prepartita verificati sui file distribuiti.');
