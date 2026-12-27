import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const archivio = nome => JSON.parse(readFileSync(new URL('../src/telecronaca/dati/'+nome+'.json',import.meta.url)));
const originali = archivio('nomi-e-azioni').clips;
const rosa = delivery => new Map(originali.filter(c=>c.delivery===delivery).map(c=>[
  c.spokenName, [...c.subjectIds].sort().join('|'),
]));
const giocatori=rosa('rete_nominale'), portieri=rosa('parata_nominale');
assert.ok(giocatori.size >= 854);
assert.ok(portieri.size >= 113);
const coperture = {
  'esclusioni-con-nome': { esclusione_nominale:giocatori },
  'esiti-del-tiratore': { fuori_nominale:giocatori, legno_nominale:giocatori },
  'portieri-in-diretta': { presa_nominale:portieri, respinta_nominale:portieri, rigore_parato_nominale:portieri, serie_parata_nominale:portieri },
};
const ids=new Set(), ricevute=new Set(), contenuti=new Set(), testi=new Set();
for (const [nome,tipi] of Object.entries(coperture)) {
  const presenti=new Map(Object.keys(tipi).map(tipo=>[tipo,new Set()]));
  for (const clip of archivio(nome).clips) {
    assert.equal(clip.speaker,'play_by_play',clip.id);
    assert.equal(clip.voice,'Algieba',clip.id);
    assert.equal(clip.event,'player_name',clip.id);
    assert.equal(clip.phraseId,clip.id);
    assert.ok(clip.text.includes(clip.spokenName),clip.id);
    assert.ok(Object.hasOwn(tipi,clip.delivery),clip.id);
    assert.ok(tipi[clip.delivery].has(clip.spokenName),clip.id);
    assert.equal([...clip.subjectIds].sort().join('|'),tipi[clip.delivery].get(clip.spokenName),clip.id);
    const nomi=presenti.get(clip.delivery);
    assert.ok(!nomi.has(clip.spokenName),clip.id);
    nomi.add(clip.spokenName);
    assert.equal(clip.source?.provider,'fal.ai',clip.id);
    const testo=clip.text.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
    for (const [indice,valore] of [[ids,clip.id],[ricevute,clip.source.requestId],[contenuti,clip.sha256],[testi,testo]]) {
      assert.ok(valore && !indice.has(valore),clip.id);
      indice.add(valore);
    }
  }
  for(const [tipo,nomi] of presenti) {
    if (tipo === 'fuori_nominale') assert.ok(nomi.size >= 822, tipo);
    else if (tipo === 'legno_nominale') assert.ok(nomi.size >= 586, tipo);
    else assert.equal(nomi.size,tipi[tipo].size,nome+' '+tipo);
  }
}
assert.ok(ids.size >= 2714);
console.log('PASS '+ids.size+' registrazioni nominali uniche, voci, esiti e identità delle rose.');
