// Impianti (v1.47): sei tipi, piscina di casa per ogni club, Final Four ed Europei nella grande arena, Mondiali e Olimpiadi nello
// stadio del nuoto, altre gare con una nazionale di casa sempre nello stesso tipo, partita veloce dalla tendina (la carriera v1.48 usa le competizioni).
// Uso: node tests/impianti-dati.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { IMPIANTI, IMPIANTO_CLUB, IMPIANTO_PREDEFINITO, impiantoPartita, impiantoValido, nomeImpianto } from '../src/dati/impianti.js';

const CLUB=JSON.parse(readFileSync(new URL('../src/dati/club.json',import.meta.url),'utf8')).club;
const NAZ=JSON.parse(readFileSync(new URL('../src/dati/squadre.json',import.meta.url),'utf8')).squadre;
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');

// ---------- elenco ----------
const id=IMPIANTI.map(i=>i.id);
assert.deepEqual(id,['mare','sera','palazzetto','arena','stadio','storica'],'sei impianti nell’ordine della tendina');
assert.equal(IMPIANTO_PREDEFINITO,'mare','senza scelta si gioca nella piscina di sempre');
for(const i of IMPIANTI){
  assert.ok(i.nome&&i.descrizione,`${i.id}: nome e descrizione`);
  assert.ok(impiantoValido(i.id),`${i.id}: valido`);
  assert.equal(nomeImpianto(i.id),i.nome,`${i.id}: nome`);
}
assert.equal(impiantoValido('wembley'),false,'un impianto sconosciuto non vale');
// niente nomi di città o di piscine vere (regola v1.14): solo tipi
for(const i of IMPIANTI) assert.ok(!/recco|napoli|genova|roma|budapest|belgrado|atene|pireo|barcellona|spalato|savona/i.test(i.nome+i.descrizione),`${i.id}: nessun nome di città`);

// ---------- la tendina della partita veloce ----------
const tendina=html.match(/<select id="selPiscina">([\s\S]*?)<\/select>/);
assert.ok(tendina,'tendina Piscina nelle impostazioni');
const opzioni=[...tendina[1].matchAll(/<option value="([^"]+)"[^>]*>([^<]+)</g)].map(m=>[m[1],m[2]]);
assert.deepEqual(opzioni,IMPIANTI.map(i=>[i.id,i.nome]),'la tendina elenca i sei impianti con i loro nomi');

// ---------- club ----------
const codici=CLUB.map(c=>c.codice);
assert.equal(codici.length,28,'28 club');
assert.deepEqual(Object.keys(IMPIANTO_CLUB).sort(),[...codici].sort(),'ogni club ha la sua piscina di casa, nessun codice in più');
for(const c of codici) assert.ok(impiantoValido(IMPIANTO_CLUB[c]),`${c}: tipo valido`);
const usati=new Set(Object.values(IMPIANTO_CLUB));
assert.equal(usati.size,6,'nei club si vedono tutti e sei gli impianti');
assert.equal(IMPIANTO_CLUB.PRO,'mare','la Pro Recco resta nella piscina di sempre');

// ---------- competizioni ----------
for(const fase of ['campionato','playoff_quarti','playoff_semifinali','playoff_finale'])
  assert.equal(impiantoPartita({tipo:'a1',fase,casa:'BRE'}),IMPIANTO_CLUB.BRE,`A1 ${fase}: si gioca in casa`);
for(const fase of ['gironi','quarti_gironi'])
  assert.equal(impiantoPartita({tipo:'champions',fase,casa:'FTC'}),IMPIANTO_CLUB.FTC,`Champions ${fase}: si gioca in casa`);
for(const fase of ['semifinali','finale','bronzo'])
  assert.equal(impiantoPartita({tipo:'champions',fase,casa:'FTC'}),'arena',`Final Four ${fase}: grande arena`);
for(const fase of ['gironi','quarti','semifinali','finale'])
  assert.equal(impiantoPartita({tipo:'mondiali',fase,casa:'ITA'}),'stadio',`Mondiali ${fase}: stadio del nuoto`);
assert.equal(impiantoPartita({tipo:'olimpiadi',fase:'finale',casa:'SRB'}),'stadio','Olimpiadi: stadio del nuoto');
assert.equal(impiantoPartita({tipo:'europei',fase:'gironi',casa:'HUN'}),'arena','Europei: grande arena');

// ---------- altra gara con una nazionale di casa (la carriera della v1.47; dalla v1.48 la carriera passa la competizione vera) ----------
const codNaz=NAZ.map(n=>n.codice);
for(const c of codNaz){
  const a=impiantoPartita({tipo:'carriera',casa:c});
  assert.ok(impiantoValido(a),`carriera ${c}: tipo valido`);
  assert.equal(impiantoPartita({tipo:'carriera',casa:c}),a,`carriera ${c}: sempre lo stesso impianto`);
}
assert.ok(new Set(codNaz.map(c=>impiantoPartita({tipo:'carriera',casa:c}))).size>=4,'la carriera gira fra almeno quattro impianti');

// ---------- partita veloce ----------
assert.equal(impiantoPartita(),'mare','senza niente: sul mare');
assert.equal(impiantoPartita({scelta:'storica'}),'storica','partita veloce: la scelta della tendina');
assert.equal(impiantoPartita({scelta:'boh'}),'mare','scelta non valida: sul mare');
assert.equal(impiantoPartita({casa:'BRE',scelta:'stadio'}),'stadio','senza competizione la squadra di casa non conta');

console.log(`impianti-dati: ok (${IMPIANTI.length} impianti, ${codici.length} club, ${codNaz.length} nazionali)`);
