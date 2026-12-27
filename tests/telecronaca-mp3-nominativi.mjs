import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { measureMp3Frames } from '../strumenti/assembla-telecronaca-v123.mjs';

const dati = nome => JSON.parse(readFileSync(new URL('../src/telecronaca/dati/' + nome + '.json', import.meta.url))).clips;
const nominative = dati('nomi-e-azioni');
const copione = new Map(dati('nomi-interpretati').filter(c => c.delivery === 'gol').map(c => [c.spokenName, c.subjectIds]));
const gol = nominative.filter(c => c.delivery === 'rete_nominale');
const parate = nominative.filter(c => c.delivery === 'parata_nominale');
assert.deepEqual(new Set(gol.map(c => c.spokenName)), new Set(copione.keys()));
assert.equal(gol.length, copione.size);
assert.ok(parate.length > 0);
assert.equal(nominative.length, gol.length + parate.length);
for (const c of nominative) {
  assert.ok(c.text.includes(c.spokenName), c.id);
  assert.equal(c.voice, 'Algieba');
  const corretti = copione.get(c.spokenName);
  assert.ok(c.subjectIds.length && c.subjectIds.every(id => corretti.includes(id)), c.id);
  if (c.delivery === 'rete_nominale') assert.deepEqual(c.subjectIds, corretti);
}
const referti = dati('audio-pregara').filter(c => c.id.startsWith('pregara221_'));
assert.deepEqual(new Set(referti.map(c => c.variant)), new Set(['incrocio','incrocioRigori','recente','altraGara','serie']));
const registrazioni = [...nominative, ...referti];
assert.equal(new Set(registrazioni.map(c => c.source.requestId)).size, registrazioni.length);
assert.equal(new Set(registrazioni.map(c => c.sha256)).size, registrazioni.length);
for (const c of registrazioni) {
  const b = readFileSync(new URL('../public/' + c.url.slice(2), import.meta.url));
  assert.equal(b.length, c.bytes, c.id);
  assert.equal(createHash('sha256').update(b).digest('hex'), c.sha256, c.id);
  const dettagli = measureMp3Frames(b, c.id);
  assert.equal(dettagli.channels, 1, c.id);
  assert.equal(dettagli.sampleRate, 24000, c.id);
  assert.equal(dettagli.duration, c.duration, c.id);
  assert.ok(c.duration > .4 && c.duration < 10, c.id);
}
console.log(gol.length + ' gol e ' + parate.length + ' parate con cognome in una sola registrazione. ' + referti.length + ' letture di referto verificate sui file pubblici.');
