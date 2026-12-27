import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [metadati, cartella = '.'] = process.argv.slice(2);
assert.ok(metadati, 'Indicare il JSON dei file convertiti.');
const repo = resolve(cartella);
const { measureMp3Frames } = await import(pathToFileURL(join(repo, 'strumenti/assembla-telecronaca-v123.mjs')));
const { clips: prese, model } = JSON.parse(readFileSync(metadati));
const squadre = new Set(prese.map(c => c.teamCode));
assert.equal(squadre.size, 57);
assert.equal(prese.length, 912);
for (const campo of ['id', 'text', 'sha256']) assert.equal(new Set(prese.map(c => c[campo])).size, 912, campo);
assert.equal(new Set(prese.map(c => c.source.requestId)).size, 912);
const frasi = [], clips = [];
const energiche = new Set(['goal', 'equalizer', 'lead_change', 'penalty_awarded']);
for (const c of prese) {
  const { teamCode, subjectRole, requiredFacts, semanticGroup, ...audio } = c;
  const { id, event, speaker, text } = audio;
  assert.ok(id.startsWith('squadra223_') && requiredFacts.length && subjectRole && teamCode && text);
  const bytes = readFileSync(join(repo, 'public', c.url));
  assert.equal(bytes.length, c.bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), c.sha256);
  const { duration, sampleRate, channels } = measureMp3Frames(bytes, id);
  assert.ok(duration > 0 && channels === 1 && sampleRate === 24000);
  clips.push({ ...audio, teamCode, duration, sampleRate, channels });
  frasi.push({ id, event, speaker, text, teamCode, requiredFacts, semanticGroup,
    intensity: energiche.has(event) ? 'high' : 'medium', family: 'squadra:' + event,
    variables: [], bindings: {}, mode: 'guarded', cooldownMs: 45000,
    subject: { role: subjectRole, id: 'team:' + teamCode },
    curazione: { matchEligible: true, editorialTier: 'preferred', editorialValue: 9,
      editorialKind: 'action', editorialReason: 'squadra-e-fatto-verificati' } });
}
const riga = elenco => '[\n' + elenco.map(f => '    ' + JSON.stringify(f)).join(',\n') + '\n  ]';
const dest = join(repo, 'src/telecronaca/dati/squadre-in-diretta.json');
writeFileSync(dest + '.tmp', '{\n  "model": ' + JSON.stringify(model) + ',\n  "phrases": ' + riga(frasi) + ',\n  "clips": ' + riga(clips) + '\n}\n');
renameSync(dest + '.tmp', dest);
console.log(clips.length + ' MP3 distinti per ' + squadre.size + ' squadre, ' + Math.round(clips.reduce((s,c) => s+c.duration,0)) + ' s di cronaca.');
