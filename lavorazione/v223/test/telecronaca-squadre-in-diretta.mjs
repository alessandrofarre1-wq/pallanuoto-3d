import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogoVociSquadre, identitaSquadreEvento } from '../src/telecronaca/squadre-in-diretta.js';
import { resolvePhrase } from '../src/telecronaca/selettore.js';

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
console.log('57 rose, 912 chiamate complete. Identità e fatti controllati per entrambi i lati della vasca.');
