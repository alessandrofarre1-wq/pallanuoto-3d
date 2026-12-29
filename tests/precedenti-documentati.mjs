import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {precedentiDocumentati, prestazioniDocumentate, identitaDaReferto} from '../src/telecronaca/precedenti-documentati.js';

const archivio = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/precedenti-documentati.json',import.meta.url)));
const cerca = (a,b,al) => precedentiDocumentati([a,b],al);
assert.equal(new Set(archivio.map(g => g.id)).size, archivio.length);
const competizioni = new Set();
for (const g of archivio) {
  competizioni.add(g.competizione);
  assert.notEqual(g.casa,g.ospite);
  assert.ok(g.fonti.length && g.fonti.every(f => new URL(f).protocol === 'https:'));
  assert.ok(g.stagione && g.data === new Date(g.data).toISOString().slice(0,10));
  for (const n of [g.golCasa,g.golOspite]) assert.ok(Number.isInteger(n) && n >= 0);
  if (g.rigoriCasa != null || g.rigoriOspite != null) {
    assert.equal(g.golCasa,g.golOspite);
    assert.ok([g.rigoriCasa,g.rigoriOspite].every(n => Number.isInteger(n) && n >= 0));
    assert.notEqual(g.rigoriCasa,g.rigoriOspite);
  }
  for (const lato of ['Casa','Ospite']) {
    const squadra = g[lato.toLowerCase()];
    const reti = (g.marcatori || []).filter(p => p.squadra === squadra);
    assert.ok(reti.reduce((totale,p) => totale+p.gol,0) <= g['gol'+lato],g.id);
  }
  for (const p of g.marcatori || []) assert.ok([g.casa,g.ospite].includes(p.squadra) && p.nome && p.gol>0);
  for (const p of g.portieri || []) assert.ok([g.casa,g.ospite].includes(p.squadra) && p.parate>0 && p.tiriInPorta>=p.parate);
}
assert.deepEqual([...competizioni].sort(),['a1','champions','europei','mondiali']);
const fin = cerca('DEA','ORT','2026-10-04');
assert.deepEqual(fin,cerca('ORT','DEA','2026-10-04'));
assert.deepEqual([fin[0].id,fin[0].golCasa,fin[0].golOspite],['fin-65653',14,12]);
assert.ok(fin.every(g => [g.casa,g.ospite].sort().join() === 'DEA,ORT' && g.data<'2026-10-04'));
assert.ok(!cerca('ORT','DEA','2026-10-03').some(r => r.id==='fin-65653'));
assert.deepEqual(cerca('ORT','ORT','2026-10-04'),[]);
assert.deepEqual(cerca('ORT','DEA','2026-02-31'),[]);
assert.deepEqual(cerca('RN09','DEA','2026-12-28'),[]);

const atleta = 'p_4fd0e5ad402bf04b';
const campione = prestazioniDocumentate('DEA',atleta,'2026–27','2026-10-04','ORT');
assert.equal(campione.golDocumentati,3);
assert.deepEqual(campione.referti.map(r=>r.id),['fin-65653']);
assert.equal(prestazioniDocumentate('ORT',atleta,'2026–27','2026-10-04','DEA').referti.length,0);
const torrisi = fin[0].marcatori.find(p => p.nome === 'Riccardo Torrisi');
assert.equal(identitaDaReferto({id:torrisi.id,nomeIntero:'RICCARDO  TORRISI'},torrisi),true);
assert.equal(identitaDaReferto({identity:torrisi.id,nomeIntero:'Lorenzo Bianchi'},torrisi),false);
assert.equal(identitaDaReferto({identity:torrisi.id},torrisi),false);
assert.equal(identitaDaReferto({identity:'altro-id',nomeIntero:torrisi.nome},torrisi),false);
assert.equal(prestazioniDocumentate('ORT',torrisi.id,'2026–27','2026-10-04','DEA','Riccardo Torrisi').golDocumentati,5);
assert.equal(prestazioniDocumentate('ORT',torrisi.id,'2026–27','2026-10-04','DEA','Lorenzo Bianchi').referti.length,0);
const brescia = cerca('ORA','BRE','2026-12-18');
assert.ok(brescia.find(r=>r.id==='cl-2026-12-16-BRE-ORA')?.marcatori.some(p=>p.nome==='Stefano Guerrato' && p.gol===4));
const bar = cerca('FTC','BAR','2026-06-12').find(r=>r.data==='2026-06-11');
assert.deepEqual([bar.golCasa,bar.golOspite,bar.rigoriCasa,bar.rigoriOspite],[9,9,4,2]);
const spagna = cerca('ESP','HUN','2025-07-25').find(r=>r.data==='2025-07-24');
assert.ok(spagna.portieri.some(p=>p.nome==='Unai Aguirre' && p.parate===12 && p.tiriInPorta===23));
assert.ok(spagna.marcatori.some(p=>p.id==='p_cc9d61fbf3373b0d' && p.gol===5));
// Il rigore di Presciutti nella serie di Doha resta separato dai suoi gol in gara.
const doha = cerca('CRO','ITA','2024-02-18').find(r => r.data === '2024-02-17');
assert.deepEqual([doha.golCasa,doha.golOspite,doha.rigoriCasa,doha.rigoriOspite],[11,11,2,4]);
assert.equal(doha.marcatori.find(p => p.nome === 'Nicholas Presciutti').gol,2);
assert.ok(doha.portieri.some(p => p.nome === 'Marco Del Lungo' && p.parate === 7 && p.tiriInPorta === 18));
assert.ok(!cerca('CRO','ITA',doha.data).some(r => r.id === doha.id));
console.log(archivio.length+' precedenti verificati con date, coppie esatte, rigori e identità individuali.');
