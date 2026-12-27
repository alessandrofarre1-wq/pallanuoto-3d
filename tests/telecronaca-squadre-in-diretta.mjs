import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogoVociSquadre, identitaSquadreEvento, preparaVociDelleSquadre } from '../src/telecronaca/squadre-in-diretta.js';
import { resolvePhrase } from '../src/telecronaca/selettore.js';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';
import { createCommentaryAdapter } from '../src/telecronaca/adapter.js';
import { snapshotMatch } from '../src/telecronaca/contesto.js';

const manifest = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/squadre-in-diretta.json', import.meta.url), 'utf8'));
const perSquadra = Map.groupBy(manifest.phrases, p => p.teamCode);
assert.equal(perSquadra.size, 57);
assert.equal(manifest.clips.length, 912);
assert.equal(new Set(manifest.clips.map(c => c.sha256)).size, 912);
assert.equal(new Set(manifest.phrases.map(p => p.text)).size, 912);

for (const [codice, frasi] of perSquadra) {
  assert.equal(frasi.length, 16, codice);
  const squadra = { codice, idx: 0 };
  const avversaria = { codice: codice === 'ITA' ? 'HUN' : 'ITA', idx: 1 };
  const convocati = catalogoVociSquadre(manifest, [squadra, avversaria]);
  assert.equal(convocati.clips.length, 32);
  assert.equal(convocati.phrases.length, 32);
  for (const p of frasi) {
    const beneficiaria = p.subject.role === 'advantagedTeam';
    const eventi = (chi, altra, facts) => ({
      type: p.event, facts, subjectIds: identitaSquadreEvento(p.event, chi, altra, facts),
    });
    const [diretta, altra] = beneficiaria ? [avversaria, squadra] : [squadra, avversaria];
    assert.equal(resolvePhrase(p, eventi(diretta, altra, p.requiredFacts)).ok, true, p.id);
    assert.equal(resolvePhrase(p, eventi(altra, diretta, p.requiredFacts)).ok, false, p.id + ' con le squadre invertite');
    for (const mancante of p.requiredFacts) {
      const parziale = p.requiredFacts.filter(f => f !== mancante);
      assert.equal(resolvePhrase(p, eventi(diretta, altra, parziale)).ok, false, p.id + ' senza ' + mancante);
    }
    const c = convocati.clips.find(c => (c.phraseId || c.id) === p.id);
    assert.equal(c.text, p.text);
    assert.equal(c.teamCode, codice);
  }
}
assert.deepEqual(catalogoVociSquadre(manifest, []).clips, []);
const pro = catalogoVociSquadre(manifest, [{ code: 'PRO' }, { code: 'BRE' }]);
assert.ok(pro.clips.every(c => c.teamCode === 'PRO' || c.teamCode === 'BRE'));
assert.ok(!pro.clips.some(c => c.teamCode === 'PR07'));
const prime = Array.from({length:600}, (_,i) => ({ id:'azione-'+i }));
const scaricabili = [...prime, ...pro.clips];
const prefetch = preparaVociDelleSquadre(scaricabili,pro.clips);
assert.deepEqual(prefetch.slice(0,120), prime.slice(0,120));
assert.equal(new Set(prefetch).size, scaricabili.length);
assert.equal(prefetch[120].teamCode,'PRO');
assert.equal(prefetch[132].teamCode,'BRE');
assert.ok(pro.clips.every(c => prefetch.indexOf(c) < 510));
const facts = ['sanction.exclusionConfirmed', 'sanction.playerIdentityConfirmed', 'sanction.sixAgainstFive'];
const it = { code: 'ITA', idx: 0 }, hu = { code: 'HUN', idx: 1 };
assert.deepEqual(identitaSquadreEvento('second_personal_foul', it, hu, facts),
  { sanctionedTeam: 'team:ITA', advantagedTeam: 'team:HUN' });
for (const opposta of [null, it, { code: 'HUN', idx: 0 }]) {
  assert.equal(identitaSquadreEvento('exclusion', it, opposta, facts).advantagedTeam, undefined);
}
assert.equal(identitaSquadreEvento('exclusion', it, hu, facts.slice(0, 2)).advantagedTeam, undefined);
assert.deepEqual(identitaSquadreEvento('replay', it, hu, ['goal.confirmed']), {});
assert.deepEqual(identitaSquadreEvento('penalty_saved', it, hu, ['shot.goalkeeperContactConfirmed', 'contact.playerIsGoalkeeper']), {});
// Verifica il medesimo passaggio usato dalla partita. Un helper regolare non basta
// se il catalogo o l'osservatore non inviano queste frasi al lettore.
const teams = [it, hu].map(t => ({ idx: t.idx, codice: t.code, short: t.code, name: t.code, score: 0, players: [] }));
const inPartita = catalogoPartita({ teams, vociSquadre: manifest });
assert.equal(inPartita.manifest.clips.length, 32);
assert.equal(inPartita.phrases.filter(p => p.teamCode).length, 32);
for (const team of teams) {
  team.players = Array.from({length:7}, (_,i) => ({
    team, uid:team.codice+'-'+i, scheda:{id:'atleta-'+i}, name:'Giocatore '+i, num:i+1,
    isGK:i===0, excluded:false, pf:0, x:1, z:1,
  }));
}
const game = { state:'play', period:1, clock:180, shot:28, time:2, possTeam:teams[0] };
const ball = { state:'free', revisioneTiro:1 };
let annuncia;
const eventi = [];
const adapter = createCommentaryAdapter({
  now: () => 1000,
  readState: () => snapshotMatch({game,ball,teams,stat:{squadre:[]},generation:1}),
  subscribeAnnouncements: f => { annuncia=f; return () => { annuncia=null; }; },
  onEvent: e => eventi.push(e),
});
try {
  annuncia('timeout','Time-out',{titolo:'Time-out',squadra:teams[1]});
  const chiamata = eventi.at(-1);
  assert.equal(chiamata.subjectIds.requestingTeam,'team:HUN');
  const opzioni = inPartita.phrases.filter(p => p.teamCode && resolvePhrase(p,chiamata).ok);
  assert.deepEqual(opzioni.map(p=>p.id),['squadra223_hun_timeout']);
  const difensore = teams[1].players[3];
  difensore.excluded = true;
  difensore.pf = 1;
  annuncia('espulsione','Espulsione',{titolo:'Espulsione',p:difensore});
  const seiControCinque = eventi.at(-1);
  assert.equal(seiControCinque.subjectIds.sanctionedTeam,'team:HUN');
  assert.equal(seiControCinque.subjectIds.advantagedTeam,'team:ITA');
  const esiti = inPartita.phrases.filter(p => p.teamCode && resolvePhrase(p,seiControCinque).ok).map(p=>p.id).sort();
  assert.deepEqual(esiti,['squadra223_hun_esclusione','squadra223_ita_superiorita']);
  annuncia('fallo','Controfallo',{titolo:'Controfallo',p:teams[0].players[2],extra:{palla:teams[1],breve:'spinta'}});
  const controfallo = eventi.at(-1);
  assert.equal(controfallo.subjectIds.sanctionedTeam,'team:ITA');
  annuncia('rigore','Rigore per ITA',{titolo:'Rigore per ITA',p:teams[0].players[1]});
  assert.equal(eventi.at(-1).subjectIds.attackingTeam,'team:ITA');
} finally { adapter.dispose(); }

console.log('57 rose, 912 chiamate complete. Identità e fatti controllati per entrambi i lati della vasca.');
