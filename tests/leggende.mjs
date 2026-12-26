// Copre gli stessi percorsi del gioco per formazione predefinita e personalizzata.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { LEGGENDE } from '../src/dati/leggende.js';
const loader=registerHooks({ load(url,context,next){
  if(url.endsWith('.json')) return {format:'module',source:'export default '+readFileSync(new URL(url),'utf8'),shortCircuit:true};
  return next(url,context);
}});
const {club,leggenda,listaValida,liste,ratingSquadra,rosa,squadra,squadre,tutti}=await import('../src/dati/rose.js');
loader.deregister();

const attuali=new Set([...club,...squadre].map(x=>x.codice));
const id=new Set();
for(const c of LEGGENDE){
  assert.equal(leggenda(c.codice),c);
  assert.equal(squadra(c.codice).nome,c.nome);
  assert.ok(!attuali.has(c.codice));
  assert.ok(c.nome.includes(c.stagione));
  const titolari=rosa(c.codice);
  assert.equal(titolari.length,13);
  assert.ok(listaValida(titolari));
  assert.equal(new Set(titolari.map(g=>g.num)).size,13);
  assert.equal(titolari[0].ruolo,0);
  assert.ok(titolari.slice(1,7).every(g=>g.ruolo!==0));
  assert.ok(Number.isFinite(ratingSquadra(c.codice)));
  for(const g of tutti(c.codice)){
    assert.ok(!id.has(g.id)); id.add(g.id);
    assert.ok(g.nomeIntero && g.ruoli.includes(g.ruolo));
    assert.ok(g.statisticheStimate && g.ovr>=40 && g.ovr<=99);
    assert.equal(Object.keys(g.s).length,13);
    assert.ok(Object.values(g.s).every(s=>Number.isInteger(s)&&s>=40&&s<=99));
  }
}
assert.match(leggenda('PE88').palmares,/Coppa dei Campioni/);
assert.deepEqual(tutti('PE88').filter(g=>g.ruolo===0).map(g=>g.nome),['Ballerini','Mundula']);
assert.equal(tutti('PS05').find(g=>g.nome==='Agrillo').ruolo,0);
assert.deepEqual(tutti('PR07').filter(g=>g.ruolo===0).map(g=>g.nome),['Tempesti']);
assert.deepEqual(tutti('PB11').filter(g=>g.ruolo===0).map(g=>g.nome),['Soro','Živojinović']);

// La scheda e i voti appartengono alla stagione, ma il viso e le proporzioni sono della persona.
for(const [nome,prima,dopo] of [['Maurizio Felugo','PS05','PR07'],['Vladimir Vujasinović','PR07','PB11']]){
  const edizioni=[prima,dopo].map(c=>tutti(c).find(g=>g.nomeIntero===nome));
  assert.notEqual(edizioni[0].id,edizioni[1].id);
  const tratti=edizioni.map(g=>{
    const {playerId,...profilo}=g.profilo;
    assert.equal(playerId,g.id);
    return profilo;
  });
  assert.deepEqual(tratti[0],tratti[1],nome+' deve mantenere la stessa identità visiva');
}

const cagliari=leggenda('RN09'), disponibili=tutti('RN09'), base=rosa('RN09');
assert.equal(cagliari.allenatore,'Curreli');
assert.equal(cagliari.impianto,'su-siccu');
assert.match(cagliari.palmares,/Serie A2/);
assert.deepEqual(base.slice(0,7).map(g=>g.num),cagliari.formazione);
assert.deepEqual(base.map(g=>g.num).sort((a,b)=>a-b),Array.from({length:13},(_,i)=>i+1));
assert.equal(base.find(g=>g.num===4).altezza,205);
assert.equal(base.find(g=>g.num===2).mano,'S');
assert.equal(base.find(g=>g.num===11).nomeIntero,'Nenci');
assert.deepEqual(disponibili.filter(g=>g.numDb===2).map(g=>g.nome),['A. Diana','Dore','Loi']);
assert.equal(base.find(g=>g.num===2).nome,'A. Diana');
for(const cognome of ['Panico','Guidi','Curgiolu','Del Giudice','Stevelli']){
  assert.ok(!disponibili.some(g=>g.nome===cognome));
  assert.match(cagliari.archivio.join(' '),new RegExp(cognome));
}
const scelta=[...base.filter(g=>g.num!==7&&g.num!==8),...disponibili.filter(g=>!g.inRosa13)];
liste.RN09=scelta.map(g=>g.id);
const partita=rosa('RN09');
assert.equal(partita.length,13);
assert.equal(new Set(partita.map(g=>g.num)).size,13);
assert.equal(partita.find(g=>g.nome==='A. Diana').num,2);
assert.ok(partita.some(g=>g.nome==='Loi')&&partita.some(g=>g.nome==='Dore'));
delete liste.RN09;
assert.deepEqual(rosa('RN09').map(g=>g.id),base.map(g=>g.id));
console.log('PASS Leggende: quattro campioni d’Europa, Cagliari A2, statistiche e convocazioni di partita.');
