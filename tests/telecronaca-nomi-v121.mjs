import assert from 'node:assert/strict';
import { creaFrasiNomi, convocatiNomi } from '../src/telecronaca/nomi.js';
import { snapshotPlayer } from '../src/telecronaca/contesto.js';
import { resolvePhrase } from '../src/telecronaca/selettore.js';
import { createMemory } from '../src/telecronaca/memoria.js';

let cases = 0;
function check(name, run) { run(); cases++; console.log('PASS', name); }
const profile = (id, nome) => ({ id, nome });
const teams = [
  { codice: 'ITA', rosa: [profile('a', 'Di Fulvio'), profile('b', 'Del Lungo'), profile('c', 'Taylor')] },
  { codice: 'HUN', rosa: [profile('a', 'Nagy Akos'), profile('b', 'Nagy Adam'), profile('c', 'Taylor')] },
];
const clip = (subjectId, extra = {}) => ({
  id: 'name_di_fulvio', speaker: 'play_by_play', text: 'Di Fulvio!',
  url: './audio/nomi/di-fulvio.mp3', event: 'player_name', subjectId, ...extra,
});
const create = clips => creaFrasiNomi({ manifest: { clips }, teams });
const facts = {
  pass: ['pass.receptionConfirmed', 'pass.sameSequenceIdentity'],
  shot: ['shot.actualRelease', 'shot.shooterSnapshot'],
  save: ['shot.goalkeeperContactConfirmed', 'contact.playerIsGoalkeeper', 'shot.finalOutcomeResolved', 'shot.finalOutcomeNoGoal'],
};
const boundTo = (phrases, event) => phrases.filter(phrase => resolvePhrase(phrase, { facts: facts[event.type], ...event }).ok);

check('cognomi composti e disambiguanti del database restano interi', () => {
  const names = convocatiNomi(teams);
  assert.deepEqual(names.map(player => player.name), ['Di Fulvio', 'Del Lungo', 'Taylor', 'Nagy Akos', 'Nagy Adam', 'Taylor']);
  assert.equal(names.length, 6);
  teams[0].rosa[0].nome = 'Mutato';
  assert.equal(names[0].name, 'Di Fulvio');
  teams[0].rosa[0].nome = 'Di Fulvio';
  assert.ok(Object.isFrozen(names) && Object.isFrozen(names[0]));
});

check('una sola registrazione produce tre chiamate intere con ruoli e fatti espliciti', () => {
  const phrases = create([clip('ITA:a')]);
  assert.deepEqual(phrases.map(phrase => [phrase.event, phrase.subject.role]), [
    ['pass', 'receiver'], ['shot', 'shooter'], ['save', 'goalkeeper'],
  ]);
  assert.equal(new Set(phrases.map(phrase => phrase.id)).size, 3);
  for (const phrase of phrases) {
    assert.equal(phrase.text, 'Di Fulvio!');
    assert.equal(phrase.kind, 'player_name');
    assert.equal(phrase.subject.id, 'ITA:a');
    assert.ok(Object.isFrozen(phrase) && Object.isFrozen(phrase.subject) && Object.isFrozen(phrase.requiredFacts));
  }
  assert.ok(phrases[0].requiredFacts.includes('pass.receptionConfirmed'));
  assert.ok(phrases[1].requiredFacts.includes('shot.actualRelease'));
  assert.ok(phrases[2].requiredFacts.includes('shot.finalOutcomeNoGoal'));
});

check('fuori rosa, clip mancanti, placeholder e voce sbagliata danno silenzio', () => {
  assert.deepEqual(create([clip('ITA:non-convocato'), clip('USA:a'), clip('ITA:a', { url: '' }),
    clip('ITA:a', { text: '{player}!' }), clip('ITA:a', { speaker: 'analyst' })]), []);
  assert.deepEqual(creaFrasiNomi(), []);
  assert.deepEqual(creaFrasiNomi({ manifest: { clips: [clip('ITA:a')] }, teams: [{ codice: 'ITA', players: teams[0].rosa }] }), []);
});

check('omonimi condividono la clip solo con mapping esplicito, mai tramite cognome', () => {
  const input = clip(undefined, { id: 'taylor', text: 'Taylor!', subjectIds: ['ITA:c', 'HUN:c', 'ITA:c'] });
  const phrases = create([input, input]);
  assert.equal(phrases.length, 6);
  assert.equal(new Set(phrases.map(phrase => phrase.id)).size, 6);
  assert.equal(boundTo(phrases, { type: 'shot', subjectIds: { shooter: 'ITA:c' } }).length, 1);
  assert.equal(boundTo(phrases, { type: 'shot', subjectIds: { shooter: 'HUN:c' } }).length, 1);
  assert.equal(boundTo(phrases, { type: 'shot', roles: { shooter: 'Taylor' } }).length, 0);
  assert.equal(boundTo(phrases, { type: 'pass', subjectIds: { actor: 'ITA:c', receiver: 'HUN:a' } }).length, 0);
});

check('il selettore reale rifiuta identità assente, ruolo scambiato e sola etichetta', () => {
  const phrase = create([clip('ITA:a')]).find(candidate => candidate.event === 'shot');
  const event = { type: 'shot', facts: facts.shot };
  for (const extra of [{}, { subjectIds: { shooter: null } }, { subjectIds: { actor: 'ITA:a' } },
    { subjectIds: { shooter: 'HUN:a' }, roles: { shooter: 'Di Fulvio' } }]) {
    assert.deepEqual(resolvePhrase(phrase, { ...event, ...extra }), { ok: false, reason: 'subject-mismatch' });
  }
  assert.deepEqual(resolvePhrase(phrase, { ...event, subjectIds: { shooter: 'ITA:a' } }), { ok: true, text: 'Di Fulvio!' });
  assert.equal(resolvePhrase(phrase, { ...event, facts: [], subjectIds: { shooter: 'ITA:a' } }).ok, false);
});

check('il cognome ha una pausa trasversale fra ricezione, tiro e parata', () => {
  const phrases = create([clip('ITA:a'), clip('HUN:a', { id: 'nagy', text: 'Nagy Akos!' })]);
  const pass = phrases.find(phrase => phrase.event === 'pass' && phrase.subject.id === 'ITA:a');
  const shot = phrases.find(phrase => phrase.event === 'shot' && phrase.subject.id === 'ITA:a');
  const other = phrases.find(phrase => phrase.event === 'shot' && phrase.subject.id === 'HUN:a');
  const memory = createMemory();
  memory.record({ phraseId: pass.id, family: pass.family, kind: pass.kind, subjectId: pass.subject.id }, 0);
  assert.equal(memory.canUse(shot, 11999, { familyCooldownMs: 0 }).reason, 'name-cooldown');
  assert.equal(memory.canUse(shot, 12000, { familyCooldownMs: 0 }).ok, true);
  assert.equal(memory.canUse(pass, 12000, { phraseCooldownMs: 120000, familyCooldownMs: 0 }).ok, true,
    'il medesimo cognome non eredita i due minuti delle frasi generiche');
  assert.equal(memory.canUse(other, 1000, { familyCooldownMs: 0 }).ok, true);
});

check('panchina e cambi conservano la chiamata del rilascio, non quella del corpo riciclato', () => {
  const team = { ...teams[0], idx: 0 };
  const body = { uid: 3, team, name: 'Di Fulvio', scheda: team.rosa[0] };
  const released = snapshotPlayer(body);
  body.scheda = team.rosa[1]; body.name = 'Del Lungo';
  const phrases = create([clip('ITA:a'), clip('ITA:b', { id: 'del_lungo', text: 'Del Lungo!' })]);
  const oldShot = boundTo(phrases, { type: 'shot', subjectIds: { shooter: released.identity } });
  const newPass = boundTo(phrases, { type: 'pass', subjectIds: { receiver: snapshotPlayer(body).identity } });
  assert.equal(oldShot[0].text, 'Di Fulvio!');
  assert.equal(newPass[0].text, 'Del Lungo!');
  assert.equal(released.bodyId, snapshotPlayer(body).bodyId);
  const nextTeams = [{ codice: 'ITA', rosa: [team.rosa[1]] }, teams[1]];
  const next = creaFrasiNomi({ manifest: { clips: [clip('ITA:a'), clip('ITA:b')] }, teams: nextTeams });
  assert.ok(next.every(phrase => phrase.subject.id === 'ITA:b'));
});

check('snapshot completo della rosa e manifest per evento restano compatibili', () => {
  const snapshotTeams = [{ code: 'ITA', roster: [{ identity: 'ITA:a', name: 'Di Fulvio' }] }];
  const phrases = creaFrasiNomi({ manifest: { clips: [clip('ITA:a', { event: 'shot', subjectRole: 'shooter' })] }, teams: snapshotTeams });
  assert.equal(phrases.length, 1);
  assert.equal(phrases[0].event, 'shot');
  assert.equal(create([clip('ITA:a', { event: 'pass', subjectRole: 'actor' })]).length, 0);
  assert.equal(create([clip('ITA:a', { event: 'goal' })]).length, 0);
  assert.equal(create([clip('ITA:a', { event: undefined })]).length, 3);
});

console.log(`Telecronaca nomi: ${cases} prove superate.`);
