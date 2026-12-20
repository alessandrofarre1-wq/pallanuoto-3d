// Carriera del giocatore (v1.44): atleta, stagione con calendario e classifica, voto, crescita, obiettivi, stagione successiva.
// Logica pura (src/carriera.js), senza disegno né partita: le gare della propria nazionale si registrano con risultati scelti qui.
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode();
const { CARRIERA, creaCarriera, prossimaPartita, registraGara, classifica, votoPartita, valutazione, schedaAtleta, progressoObiettivo, nuovaStagione, totaliStagione }=await import('../src/carriera.js');
const { RUOLI }=await import('../src/dati/rose.js');

const c=creaCarriera({ nome:'Mario', cognome:'Rossi', ruolo:4, mano:'S', numero:7, nazionale:'ITA' },42);
assert.equal(c.squadre.length,CARRIERA.squadre,'sei squadre nella stagione');
assert.ok(c.squadre[0]==='ITA'&&new Set(c.squadre).size===6,'la propria nazionale e cinque avversarie diverse');
assert.equal(c.partite.length,15,'girone di sola andata: 15 partite');
for(const k of c.squadre) assert.equal(c.partite.filter(p=>p.casa===k||p.ospite===k).length,5,`${k} gioca 5 partite`);
for(let g=1;g<=5;g++){ const P=c.partite.filter(p=>p.giornata===g); assert.equal(new Set(P.flatMap(p=>[p.casa,p.ospite])).size,6,`giornata ${g}: tutte in campo una volta`); }
const v0=valutazione(c);
assert.ok(v0>=50&&v0<=62,`atleta giovane con valutazione bassa (${v0})`);
const sc=schedaAtleta(c);
assert.ok(sc.id.startsWith('carriera-')&&sc.nome==='Rossi'&&sc.num===7&&sc.mano==='S'&&sc.ruolo===4,'scheda nel formato delle rose');
// stessa carriera dallo stesso seme
assert.deepEqual(creaCarriera({ nome:'Mario', cognome:'Rossi', ruolo:4, mano:'S', numero:7, nazionale:'ITA' },42).partite,c.partite,'calendario riproducibile');

// voto
assert.equal(votoPartita({minuti:0},1,4),null,'senza minuti in acqua niente voto');
assert.equal(votoPartita({minuti:20,gol:0,tiri:0},0,4),6,'partita senza nulla: 6');
assert.equal(votoPartita({minuti:20,gol:3,tiri:4},1,4),8.5,'tripletta e vittoria: 8,5');
assert.equal(votoPartita({minuti:20,gol:0,tiri:6,falli:3},-1,4),4,'tre falli gravi, tiri sbagliati e sconfitta: 4');
assert.equal(votoPartita({minuti:32,parate:12,subiti:6},1,0),7,'portiere: parate e gol subiti');

// stagione completa: la prima giornata simula le altre partite della giornata, mai le proprie
let m=prossimaPartita(c), resoconti=[], giornata=0;
while(m){
  assert.ok(m.casa==='ITA'||m.ospite==='ITA','la prossima è della propria nazionale');
  assert.ok(m.giornata>giornata,'giornate in ordine'); giornata=m.giornata;
  assert.ok(c.partite.filter(p=>p.giornata<m.giornata).every(p=>p.golCasa!=null||p.casa==='ITA'||p.ospite==='ITA'),'giornate precedenti completate');
  const casa=m.casa==='ITA';
  resoconti.push(registraGara(c,m.id,{ golCasa:casa?10:7, golOspite:casa?7:10, prestazione:{ gol:2, tiri:4, falli:1, minuti:24 } }));
  assert.throws(()=>registraGara(c,m.id,{golCasa:1,golOspite:0}),/non disponibile/,'una gara registrata non si rigioca');
  m=prossimaPartita(c);
}
assert.equal(resoconti.length,5,'cinque gare');
assert.ok(resoconti.slice(0,4).every(r=>r.voto===7&&r.stagione===null),'voto 7 a ogni gara (2 gol, 2 tiri sbagliati, un fallo grave, vittoria)');
assert.equal(c.statoStagione,'finita','stagione finita dopo la quinta');
assert.ok(c.partite.every(p=>p.golCasa!=null),'tutte le partite giocate o simulate');
const T=classifica(c); assert.equal(T[0].codice,'ITA','cinque vittorie: primi'); assert.equal(T[0].punti,15,'15 punti');
const tot=totaliStagione(c); assert.equal(tot.gol,10); assert.equal(tot.voto,7);
assert.ok(c.obiettivi.every(o=>progressoObiettivo(c,o).ok),'tre obiettivi raggiunti');
const fine=resoconti.at(-1).stagione; assert.equal(fine.posto,1); assert.equal(fine.bonus,3*CARRIERA.esperienza.obiettivo);
// esperienza e crescita: 5 × (50 dal voto + 16 dai gol + 10 dalla vittoria) + 120 di bonus = 500 → 5 livelli, 10 punti sulle chiave
assert.equal(c.atleta.livello,6,'cinque livelli guadagnati'); assert.equal(c.atleta.xp,0);
assert.ok(resoconti.flatMap(r=>r.crescite).length>0,'le statistiche crescono');
assert.ok(valutazione(c)>v0,`la valutazione sale (${v0} → ${valutazione(c)})`);
assert.equal(c.storico.length,1); assert.equal(c.storico[0].raggiunti,3);
// stagione successiva
assert.throws(()=>registraGara(c,c.partite[0].id,{golCasa:1,golOspite:0}),/non disponibile/);
nuovaStagione(c);
assert.equal(c.stagione,2); assert.equal(c.atleta.eta,CARRIERA.eta+1); assert.equal(c.statoStagione,'in_corso');
assert.ok(c.partite.every(p=>p.golCasa==null)&&prossimaPartita(c),'nuovo calendario da giocare');
assert.ok(JSON.parse(JSON.stringify(c)).atleta.s.pas===c.atleta.s.pas,'lo stato è JSON');
// portiere
const g=creaCarriera({ nome:'Gigi', cognome:'Porta', ruolo:0, mano:'D', numero:1, nazionale:'HUN' },7);
assert.equal(g.obiettivi[0].id,'parate'); assert.ok(schedaAtleta(g).ruolo===0);
console.log(`PASS carriera: ${RUOLI[4]} ${v0} → ${valutazione(c)} in una stagione, classifica, voti, obiettivi, seconda stagione, portiere`);
