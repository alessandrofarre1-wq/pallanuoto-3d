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

const golConNome = clip('rete_nominale', it, 'È gol di Bruni!');
const parataConNome = clip('parata_nominale', it, 'Bruni ci mette la mano!');
const raccoltaEsiti = catalogoPartita({ teams, nomiConAzione: { clips: [golConNome, parataConNome] } });
const esitiNominati = applicaCurazione(raccoltaEsiti.phrases);
assert.equal(esitiNominati.length, 2);
for (const p of esitiNominati) {
  assert.equal(p.kind, 'azione_con_nome');
  assert.equal(p.editorialTier, 'preferred');
  const evento = { type: p.event, facts: p.requiredFacts, subjectIds: { [p.subject.role]: clubId } };
  assert.ok(resolvePhrase(p, evento).ok);
  assert.equal(raccoltaEsiti.manifest.clips.find(c => c.audioId === p.audioId).text, p.text);
  assert.equal(resolvePhrase(p, { ...evento, subjectIds: { [p.subject.role]: diversa } }).ok, false);
  for (const fatto of p.requiredFacts) assert.equal(resolvePhrase(p, { ...evento, facts: p.requiredFacts.filter(f => f !== fatto) }).ok, false);
}
assert.deepEqual(esitiNominati.map(p => p.semanticGroup), ['goal:marcatore', 'save:portiere']);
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
  // A banda limitata ogni convocato arriva entro tre download per nome.
  // Le due letture intermedie restano disponibili per gli eventi della partita.
  const base = leggi('src/telecronaca/dati/audio-v123.json');
  const diretta = leggi('src/telecronaca/dati/diretta207.json');
  const passaggiDiretta = new Set(diretta.clips.filter(c => c.event === 'pass').map(c => c.id));
  for (const coppia of [['ITA','HUN'], ['PRO','BRE']]) {
    const squadre = coppia.map(codice => {
      const rosa = tutti(codice).filter(p => !p.senzaNome).slice(0, 14);
      return { codice, rosa, players: rosa.slice(-7).map(scheda => ({ scheda })) };
    });
    const esiti = squadre.flatMap(t => t.rosa.flatMap(p => {
      const id = t.codice + ':' + p.id;
      const goal = clip('rete_nominale', id, 'Gol di ' + p.nome + '!');
      return p.ruolo === 0 ? [goal, clip('parata_nominale', id, 'Para ' + p.nome + '!')] : [goal];
    }));
    const raccolta = catalogoPartita({ teams: squadre, nomi: originali, nomiInterpretati: incisi, manifest: base, diretta,
      nomiConAzione: { clips: esiti } });
    const prime = raccolta.manifest.clips.slice(0, 3 * squadre.reduce((n, t) => n + t.rosa.length, 0));
    const letture = raccolta.phrases.filter(p => p.kind === 'player_name' && p.event === 'pass' && (!p.delivery || p.delivery === 'ricezione'));
    function scaricato(id, n) {
      const ids = new Set(letture.filter(p => p.subject.id === id).map(p => p.clipId));
      return prime.slice(0, n).some(c => ids.has(c.phraseId || c.id));
    }
    for (const team of squadre) {
      for (const p of team.players) assert.ok(scaricato(team.codice + ':' + p.scheda.id, 42), 'titolare a cache fredda');
      for (const p of team.rosa) assert.ok(scaricato(team.codice + ':' + p.id, prime.length), 'convocato a cache fredda');
    }
    for (const esito of ['goal', 'save', 'shot']) assert.ok(prime.slice(0, 8).some(c => c.event === esito), esito);
    assert.ok(prime.slice(0, 30).some(c => c.phraseId === 'w7v104_crossbar_hit_play_by_play_001'),
      '«Traversa!» deve arrivare fra le prime 30 registrazioni anche a cache vuota');
    const primoPassaggioDiretta = prime.slice(0, 40).find(c => passaggiDiretta.has(c.id));
    assert.ok(primoPassaggioDiretta, 'anche il repertorio di passaggi in diretta arriva nelle prime 40 risorse');
    assert.doesNotMatch(primoPassaggioDiretta.text, /\bcompagn[oi]\b/i, 'il primo passaggio in diretta è utilizzabile con ricevitore noto');
    const inizio = new Set(raccolta.manifest.clips.slice(0, 120).map(c => c.phraseId || c.id));
    assert.ok(esiti.every(c => inizio.has(c.id)), 'entro 120 registrazioni sono arrivati anche gli annunci nominali');
  }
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
