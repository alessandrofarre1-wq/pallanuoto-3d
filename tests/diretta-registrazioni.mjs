import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';
import { resolvePhrase } from '../src/telecronaca/selettore.js';

const diretta = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/diretta207.json', import.meta.url), 'utf8'));
const bordovasca = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/bordovasca.json', import.meta.url), 'utf8'));
const {phrases, manifest} = catalogoPartita({diretta,bordovasca});
const abilitate = applicaCurazione(phrases);
assert.equal(abilitate.length, diretta.clips.length + bordovasca.clips.length);
assert.equal(new Set(abilitate.map(p=>p.id)).size, abilitate.length);
assert.equal(new Set(abilitate.map(p=>p.text.toLocaleLowerCase('it'))).size, abilitate.length);
for(const p of abilitate) {
  const c = manifest.clips.find(c=>c.id===p.id);
  assert.equal(c.voice, p.speaker==='play_by_play' ? 'Algieba' : 'Orus');
  assert.equal(c.text, p.text);
  assert.equal(p.editorialTier, 'preferred');
  const bytes = readFileSync(new URL('../public/'+c.url.slice(2), import.meta.url));
  assert.equal(bytes.length,c.bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),c.sha256);
  assert.ok(c.duration>.4 && c.duration<10 && p.requiredFacts.length);
  const event = { type:p.event, facts:p.requiredFacts };
  assert.ok(resolvePhrase(p,event).ok);
  for(const f of p.requiredFacts)assert.ok(!resolvePhrase(p,{...event,facts:p.requiredFacts.filter(x=>x!==f)}).ok);
}
const prova = {...diretta, clips:diretta.clips.slice(1)};
assert.ok(!catalogoPartita({diretta:prova}).phrases.some(p=>p.id===diretta.clips[0].id));
console.log(abilitate.length+' incisioni controllate su testo, voce, file locale e fatti necessari in partita.');
