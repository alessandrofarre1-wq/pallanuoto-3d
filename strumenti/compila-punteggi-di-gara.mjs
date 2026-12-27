// Converte il verbale della codifica WAV -> MP3 nel catalogo usato dalla regia.
// Uso: node strumenti/compila-punteggi-di-gara.mjs catalogo-codificato.json public destinazione.json
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { measureMp3Frames } from './assembla-telecronaca-v123.mjs';

const [verbale, pubblico, destinazione] = process.argv.slice(2);
assert.ok(verbale && pubblico && destinazione, 'Servono il verbale, la directory public e il percorso di uscita');
const codificate = JSON.parse(readFileSync(verbale, 'utf8')).clips;
const phrases = [], clips = [];
for (const r of codificate) {
  const match = /^tab223_(\d{2})_(\d{2})_[1-5]$/.exec(r.id);
  assert.ok(match, r.id);
  const reti = Number(match[1]), avversarie = Number(match[2]);
  assert.ok(reti > 0 && r.requiredFacts.includes('goal.confirmed') &&
    r.requiredFacts.includes('score.afterForScorer.' + reti + '-' + avversarie), r.id);
  assert.ok(['goal', 'equalizer', 'lead_change', 'deficit_reduced', 'penalty_goal'].includes(r.event), r.id);
  assert.equal(r.speaker, 'play_by_play', r.id);
  assert.equal(r.voice, 'Algieba', r.id);
  assert.equal(r.semanticGroup, 'gol:punteggio:' + r.group, r.id);
  assert.equal(r.url, './audio/telecronaca/punteggi-di-gara/' + r.id + '.mp3');
  assert.ok(r.source?.requestId && r.source?.sha256 && r.source.provider === 'fal.ai', r.id);
  const audio = readFileSync(resolve(pubblico, r.url));
  const formato = measureMp3Frames(audio, r.id);
  assert.equal(audio.length, r.bytes, r.id);
  assert.equal(createHash('sha256').update(audio).digest('hex'), r.sha256, r.id);
  assert.equal(formato.sampleRate, 24000, r.id);
  assert.equal(formato.channels, 1, r.id);
  phrases.push({
    id:r.id, event:r.event, speaker:r.speaker, intensity:'high', text:r.text, variables:[],
    family:'diretta:gol:punteggio', requiredFacts:r.requiredFacts, bindings:{}, mode:'guarded',
    cooldownMs:45000, semanticGroup:r.semanticGroup,
    curazione:{matchEligible:true, editorialTier:'preferred', editorialValue:9, editorialKind:'action', editorialReason:'risultato-verificato'},
  });
  clips.push({id:r.id,phraseId:r.id,event:r.event,speaker:r.speaker,voice:r.voice,text:r.text,url:r.url,
    duration:formato.duration,bytes:r.bytes,sha256:r.sha256,channels:formato.channels,sampleRate:formato.sampleRate,codec:'mp3',source:r.source});
}
for (const k of ['id','text','sha256','url']) assert.equal(new Set(clips.map(c => c[k])).size, clips.length, k);
assert.equal(new Set(clips.map(c => c.source.requestId)).size, clips.length);
assert.equal(clips.length, 1210);
const lista = arr => '[\n' + arr.map(r => '    ' + JSON.stringify(r)).join(',\n') + '\n  ]';
writeFileSync(destinazione, '{\n  "model": "google/gemini-3.8-flash-tts",\n  "phrases": ' + lista(phrases) + ',\n  "clips": ' + lista(clips) + '\n}\n');
console.log(clips.length + ' battute distinte, punteggi e file MP3 verificati.');
