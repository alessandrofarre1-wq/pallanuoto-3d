// Impianti: sei tipi e otto ambientazioni italiane, piscina di casa per ogni club, Final Four ed Europei nella grande arena, Mondiali e Olimpiadi nello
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
assert.deepEqual(id,['mare','sera','palazzetto','arena','stadio','storica','foro-italico','stadio-roma','bianchi','monumentale','scandone','sciorba','sella','su-siccu'],'ordine del catalogo della partita veloce');
assert.equal(new Set(IMPIANTI.map(i=>i.nome)).size,id.length,'nomi riconoscibili e distinti');
assert.match(IMPIANTI.find(i=>i.id==='sella').descrizione,/fantasia/);
assert.equal(IMPIANTO_PREDEFINITO,'mare','senza scelta si gioca nella piscina di sempre');
for(const i of IMPIANTI){
  assert.ok(i.nome&&i.descrizione,`${i.id}: nome e descrizione`);
  assert.ok(impiantoValido(i.id),`${i.id}: valido`);
  assert.equal(nomeImpianto(i.id),i.nome,`${i.id}: nome`);
}
assert.equal(impiantoValido('wembley'),false,'un impianto sconosciuto non vale');
// Il menu riempie la tendina dal catalogo all’avvio. L’ordine delle option viene verificato in partita.
assert.match(html,/<select id="selPiscina">/, 'tendina Piscina nelle impostazioni');

// ---------- club ----------
const codici=CLUB.map(c=>c.codice);
assert.equal(codici.length,28,'28 club');
assert.deepEqual(Object.keys(IMPIANTO_CLUB).sort(),[...codici].sort(),'ogni club ha la sua piscina di casa, nessun codice in più');
for(const c of codici) assert.ok(impiantoValido(IMPIANTO_CLUB[c]),`${c}: tipo valido`);
const usati=new Set(Object.values(IMPIANTO_CLUB));
assert.ok(usati.has('bianchi')&&usati.has('scandone'),'i club giocano anche negli impianti italiani');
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
