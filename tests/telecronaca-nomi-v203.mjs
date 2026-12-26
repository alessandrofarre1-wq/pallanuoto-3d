import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { LEGGENDE } from '../src/dati/leggende.js';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';
import { createMemory } from '../src/telecronaca/memoria.js';
import { FREQUENZE, FAMIGLIE, REGIA } from '../src/telecronaca/avvio.js';
import { resolvePhrase } from '../src/telecronaca/selettore.js';

const it = 'ITA:p_bruni', diversa = 'USA:p_altro';
const clubId = 'PRO:p_bruni', legendId = 'RN09:RN09-mattesini';
const prove = ['ricezione', 'pericolo', 'tiro', 'gol'];
function clip(delivery, identity = it, text = 'Bruni.') {
  const id = `${identity}-${delivery}`;
  return { id, phraseId: id, speaker: 'play_by_play', event: 'player_name', delivery, subjectIds: [identity],
    text, duration: 0.6, url: `./audio/${encodeURIComponent(id)}.mp3` };
}
const goal = { id: 'rete', text: 'È gol!', mode: 'guarded', family: 'rete',
  event: 'goal', speaker: 'play_by_play', requiredFacts: ['goal.confirmed'] };
const nomiInterpretati = { clips: [
  ...prove.map(delivery => clip(delivery)), clip('gol', diversa), clip('gol', legendId, 'Mattesini.'),
] };
const teams = [
  { codice: 'PRO', rosa: [{ id: 'p_bruni', nome: 'Bruni', nazione: 'ITA', club: 'PRO' }] },
  { codice: 'RN09', rosa: [{ id: 'RN09-mattesini', nome: 'Mattesini' }] },
];
const selected = catalogoPartita({ catalog: { phrases: [goal] }, manifest: { clips: [{ ...goal, phraseId: goal.id }] },
  nomiInterpretati, teams });
const names = selected.phrases.filter(p => p.kind === 'player_name');
assert.deepEqual(new Set(names.map(p => p.subject.id)), new Set([clubId, legendId]));
assert.equal(selected.manifest.clips.filter(c => c.text === 'Bruni.').length, 4, 'quattro performance intere, una persona convocata');
assert.ok(!selected.manifest.clips.some(c => c.subjectIds?.includes(diversa)), 'omonimo di un’altra squadra escluso');
assert.equal(resolvePhrase(names.find(p => p.delivery === 'gol'), { type: 'goal', subjectIds: { shooter: clubId },
  facts: ['goal.confirmed'] }).ok, false, 'un punteggio da solo non identifica il marcatore');

// Al centro lo stesso giocatore può essere richiamato dopo un appoggio,
// con una lettura differente. Anche fra due nomi resta il tempo di un respiro.
const memory = createMemory(), wait = { ...REGIA, ...FREQUENZE.normale, familyCooldownMs: FAMIGLIE };
const appoggio = names.find(p => p.delivery === 'ricezione'), minaccia = names.find(p => p.delivery === 'pericolo');
memory.record({ ...appoggio, eventType: 'pass', phraseId: appoggio.id, subjectId: clubId }, 0);
assert.equal(memory.canUse(minaccia, 2500, wait).ok, false);
assert.equal(memory.canUse(minaccia, 5150, wait).ok, true);
assert.equal(memory.canUse({ ...minaccia, subject: { ...minaccia.subject, id: diversa } }, 2500, wait).ok, false);

function diretta(type, facts, subjectIds, expected, alternativeTypes = [], assente) {
  let cb, utterance, time = 0;
  const output = { supportsCompositions: true, durationMs: u => u.parts ? 1280 : 600, canPlay: u => assente && (u.parts || [u]).some(p => p.audioId === assente) ? 'missing-clip' : true,
    play(u, callbacks) { utterance = u; cb = callbacks; return { stop() {} }; } };
  const engine = createCommentaryEngine({ phrases: applicaCurazione(selected.phrases), output, clock: () => time,
    config: { ...REGIA, seed: 8, autoPump: false } });
  engine.setContext({ phase: 'live', state: 'play', matchId: 'gara' });
  engine.push({ id: type, type, alternativeTypes, priority: type === 'lead_change' ? 100 : 50, facts, subjectIds });
  engine.pump();
  assert.ok(utterance, type);
  if (utterance.parts) {
    assert.equal(utterance.parts[0].text, goal.text, 'l’esito precede il nome');
    time = 680;
    assert.equal(cb.allowPart(1), true);
    cb.onPart(1);
  }
  const last = engine.getMemory().history.at(-1), heard = last.parts?.at(-1) || last;
  assert.equal(heard.audioId, expected);
  assert.equal(heard.subjectId, subjectIds.shooter ?? subjectIds.receiver);
  cb.onEnd(); engine.dispose();
}

const pass = ['pass.receptionConfirmed', 'pass.sameSequenceIdentity'];
diretta('pass', pass, { receiver: clubId }, clip('ricezione').id);
diretta('pass', [...pass, 'pass.centerReception'], { receiver: clubId }, clip('pericolo').id);
diretta('pass', [...pass, 'pass.centerReception'], { receiver: clubId }, clip('ricezione').id, [], clip('pericolo').id);
diretta('shot', ['shot.actualRelease','shot.shooterSnapshot'], { shooter: clubId }, clip('tiro').id);
const rete = ['goal.confirmed', 'goal.correctScoringTeamAndScorer'];
diretta('lead_change', rete, { shooter: clubId }, clip('gol').id, ['goal']);
diretta('goal', rete, { shooter: legendId }, clip('gol', legendId).id);
// Il provino e le integrazioni di release usano questi stessi file locali.
const leggi = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url)));
const originali = leggi('src/telecronaca/dati/nomi-audio-v121.json');
const incisi = leggi('src/telecronaca/dati/nomi-interpretati.json');
const nazione = leggi('src/dati/rose-db.json').tutti;
const rari = LEGGENDE.find(t => t.codice === 'RN09');
const ungherese = nazione.HUN.find(p => p.id === 'p_c43d17308ec9eeac');
const rosa = [{ codice: 'RN09', rosa: rari.giocatori }, { codice: 'HUN', rosa: [ungherese] }];
const archivio = catalogoPartita({ nomi: originali, nomiInterpretati: incisi, teams: rosa });
// Tutti gli MP3 e ogni atleta disponibile (anche fuori dal sette o dai
// convocati automatici): perdere una lettura in qualunque club deve fallire.
for (const c of [...originali.clips, ...incisi.clips]) {
  const bytes = readFileSync(new URL('../public/' + c.url.slice(2), import.meta.url));
  assert.equal(bytes.length, c.bytes, c.id);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), c.sha256, c.id);
  if (c.delivery === 'tiro' || c.delivery === 'pericolo') {
    assert.ok(c.duration > 0 && c.duration <= 1.4, 'fuori dalla finestra breve: ' + c.id);
  }
}
const server = await createServer({ root: fileURLToPath(new URL('../', import.meta.url)),
  server: { middlewareMode: true }, logLevel: 'error' });
try {
  const { tutti, club } = await server.ssrLoadModule('/src/dati/rose.js');
  const codici = [...Object.keys(nazione), ...club.map(c => c.codice), ...LEGGENDE.map(t => t.codice)];
  for (const codice of codici) {
    const lista = tutti(codice), squadra = { codice, rosa: lista };
    const catalogo = catalogoPartita({ nomi: originali, nomiInterpretati: incisi, teams: [squadra] });
    for (const giocatore of lista) {
      const id = codice + ':' + giocatore.id;
      const letture = catalogo.phrases.filter(p => p.subject.id === id);
      if (giocatore.senzaNome) { assert.equal(letture.length, 0, id); continue; }
      for (const [tono, event, who, fatti] of [
        ['ricezione', 'pass', 'receiver', pass],
        ['pericolo', 'pass', 'receiver', [...pass, 'pass.centerReception']],
        ['tiro', 'shot', 'shooter', ['shot.actualRelease','shot.shooterSnapshot']],
        ['gol', 'goal', 'shooter', rete],
      ]) {
        assert.ok(letture.some(p => (p.delivery || 'ricezione') === tono
          && resolvePhrase(p, { type: event, subjectIds: { [who]: id }, facts: fatti }).ok), id + ' / ' + tono);
      }
    }
  }
} finally { await server.close(); }
for (const identity of ['HUN:p_c43d17308ec9eeac', 'RN09:RN09-andrea-mattesini', 'RN09:RN09-andrea-diana', 'RN09:RN09-luca-diana']) {
  const letture = archivio.phrases.filter(p => p.subject?.id === identity && (p.delivery || p.event === 'pass'));
  assert.deepEqual(new Set(letture.map(p => p.delivery || 'ricezione')), new Set(prove));
  for (const p of letture) {
    const registrazione = archivio.manifest.clips.find(c => c.id === p.clipId);
    if (identity.includes('diana')) assert.match(registrazione.spokenName, identity.includes('andrea-') ? /^Andrea Diana$/ : /^Luca Diana$/);
  }
}
console.log('PASS nomi recitati: quattro fatti, identità club e Leggenda, esito prima del nome e omonimo escluso.');
