// Serie A1 e Champions League (v1.46): calendari, punti senza pareggi, serie dei play-off, gironi dei quarti, Final Four e posti finali.
// Uso: node tests/competizioni-club.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
const hook=registerHooks({load(url,context,next){
  if(/\/src\/dati\/(squadre|club)\.json$/.test(url))
    return {format:'module',source:`export default ${readFileSync(new URL(url),'utf8')}`,shortCircuit:true};
  return next(url,context);
}});
const { COMPETIZIONI,SERIE,creaTorneo,prossimaPartita,registraPartita,classificaGirone }=await import('../src/tornei.js');
hook.deregister();
const CLUB=JSON.parse(readFileSync(new URL('../src/dati/club.json',import.meta.url),'utf8')).club;

// ---------- Serie A1 ----------
assert.equal(COMPETIZIONI.a1.codici.length,14,'A1: 14 squadre');
const a1=creaTorneo('a1','PRO',7);
const reg=a1.partite.filter(p=>p.fase==='campionato');
assert.equal(reg.length,182,'A1: 14 × 13 = 182 gare di stagione regolare');
for(let g=1;g<=26;g++){ const P=reg.filter(p=>p.turno===g), s=new Set(P.flatMap(p=>[p.casa,p.ospite])); assert.ok(P.length===7&&s.size===14,`A1: giornata ${g} con tutte le squadre una volta`); }
for(const k of COMPETIZIONI.a1.codici){
  assert.equal(reg.filter(p=>p.casa===k).length,13,`A1: ${k} gioca 13 gare in casa`);
  for(const h of COMPETIZIONI.a1.codici) if(h!==k) assert.equal(reg.filter(p=>p.casa===k&&p.ospite===h).length,1,`A1: ${k}–${h} una volta in casa`);
}
assert.deepEqual(creaTorneo('a1','PRO',7).partite.map(p=>p.id+p.casa+p.ospite),a1.partite.map(p=>p.id+p.casa+p.ospite),'A1: stesso seme, stesso calendario');
// prima gara pareggiata e vinta ai rigori: 2 punti a chi vince, 1 a chi perde
let m=prossimaPartita(a1); const casa=m.casa===a1.nazionale;
registraPartita(a1,m.id,{golCasa:10,golOspite:10,rigoriCasa:casa?4:3,rigoriOspite:casa?3:4});
const riga=c=>classificaGirone(a1,'A1').find(r=>r.codice===c);
assert.equal(riga('PRO').punti,2,'A1: vittoria ai rigori = 2 punti');
assert.equal(riga(casa?m.ospite:m.casa).punti,1,'A1: sconfitta ai rigori = 1 punto');
// Recco vince tutte le altre: prima in stagione regolare, poi play-off e scudetto
let gare=1;
for(m=prossimaPartita(a1);m;m=prossimaPartita(a1)){ const c=m.casa===a1.nazionale; registraPartita(a1,m.id,{golCasa:c?13:8,golOspite:c?8:13}); gare++; }
assert.equal(a1.stato,'campione','A1: chi vince tutto è campione d’Italia');
assert.equal(a1.classificaRegolare[0],'PRO','A1: prima in stagione regolare');
assert.equal(gare,26+2+2+3,'A1: 26 giornate, quarti e semifinali in due gare, finale in tre');
for(const s of a1.serie){ const v=SERIE[s.fase].vince, n=s.partite.length; assert.ok(n>=v&&n<=2*v-1,`A1: serie ${s.id} di ${n} gare`); }
const quarti=a1.serie.filter(s=>s.fase==='playoff_quarti').map(s=>[a1.classificaRegolare.indexOf(s.a)+1,a1.classificaRegolare.indexOf(s.b)+1]);
assert.deepEqual(quarti,[[1,8],[4,5],[2,7],[3,6]],'A1: quarti 1-8, 4-5, 2-7, 3-6');
const g1=a1.partite.find(p=>p.id===a1.serie.find(s=>s.fase==='playoff_quarti').partite[0]);
assert.equal(g1.casa,a1.classificaRegolare[7],'A1: gara 1 dei quarti in casa della peggio classificata');
assert.deepEqual(Object.values(a1.piazzamenti).sort((a,b)=>a-b),Array.from({length:14},(_,i)=>i+1),'A1: posti da 1 a 14 tutti assegnati');
// chi perde tutto resta fuori dai play-off e il campionato si chiude senza altre gare sue
const ultimo=creaTorneo('a1','LAZ',11); let mie=0;
for(m=prossimaPartita(ultimo);m;m=prossimaPartita(ultimo)){ const c=m.casa===ultimo.nazionale; registraPartita(ultimo,m.id,{golCasa:c?5:12,golOspite:c?12:5}); mie++; }
assert.ok(mie===26&&ultimo.stato==='eliminato'&&ultimo.piazzamento===14&&ultimo.campione,'A1: ultima fuori dai play-off, torneo concluso con un campione');

// ---------- Champions League ----------
const gironi=COMPETIZIONI.champions.gironi;
assert.deepEqual(Object.fromEntries(Object.entries(gironi).map(([g,q])=>[g,[...q].sort()])),
  { A:['HAN','JAD','OLY','SAB'], B:['BRE','ORA','PRO','RAD'], C:['BAR','MLA','NOV','SPL'], D:['FTC','MAR','PAN','STE'] },'Champions: i quattro gironi veri del 2026-27');
const cl=creaTorneo('champions','BRE',5);
assert.equal(cl.partite.filter(p=>p.fase==='gironi').length,48,'Champions: 4 gironi × 12 gare (andata e ritorno)');
gare=0;
for(m=prossimaPartita(cl);m;m=prossimaPartita(cl)){ const c=m.casa===cl.nazionale; registraPartita(cl,m.id,{golCasa:c?14:9,golOspite:c?9:14}); gare++; }
assert.equal(gare,6+6+2,'Champions: 6 gare nel girone, 6 nei quarti, semifinale e finale');
assert.equal(cl.stato,'campione','Champions: Brescia vince tutto');
for(const g of ['E','F']){
  const q=cl.gruppi[g], origine=q.map(k=>Object.entries(gironi).find(([,v])=>v.includes(k))[0]);
  assert.equal(new Set(origine).size,4,`Champions: girone ${g} senza due squadre dello stesso girone`);
}
assert.deepEqual(Object.values(cl.piazzamenti).sort((a,b)=>a-b),Array.from({length:16},(_,i)=>i+1),'Champions: posti da 1 a 16');
assert.ok(cl.partite.some(p=>p.fase==='bronzo'),'Champions: finale per il terzo posto');
// club: ogni codice ha forza, colori e una rosa con almeno due portieri
for(const c of CLUB){ assert.ok(c.forza>=55&&c.forza<=95&&c.colori.length===2&&c.giocatori.filter(g=>g.ruolo===0||g.db).length>=2,`club ${c.codice} completo`); }
console.log('PASS competizioni dei club: A1 (182 gare, rigori 2-1, play-off 1-8/4-5/2-7/3-6 al meglio di 3 e finale al meglio di 5), Champions (gironi veri, quarti a gironi senza incroci, Final Four), 28 club');
