// Convocazioni e infortuni della carriera (v2.66): chi gioca, chi parte dalla panchina e chi resta fuori nel club e in nazionale, la forma
// dagli ultimi voti, l'entrata al 2° o al 3° tempo nel gioco vero, infortuni rari e quasi sempre brevi come nei dati veri, rientro
// anticipato con ricaduta, carriere salvate prima della v2.66. Logica pura e motore del gioco, senza disegno.
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode();
const { CONVOCAZIONE, forma, listaConAtleta, postoInSquadra, premioGiovane }=await import('../src/convocazione.js');
const { INFORTUNI, casoDa, infortunioDopoGara, rischioGara, settimaneMancanti }=await import('../src/infortuni.js');
const C=await import('../src/carriera.js');
const { aggiungiAtleta, liste, togliAtleta, tutti }=await import('../src/dati/rose.js');
const { applicaSquadre, formazioni, nonAncora, riservaPer }=await import('../src/giocatori.js');
const { chiediCambio, entraDallaPanchina }=await import('../src/panchina.js');
const { game, teams }=await import('../src/stato.js');
const atleta={ nome:'Mario', cognome:'Rossi', ruolo:4, mano:'D', numero:7, nazionale:'ITA', club:'LAZ', eta:18 };

// ---------- forma e giudizio ----------
assert.equal(forma([]),0); assert.equal(forma([6.5,6.5]),0); assert.equal(forma([8,8,8,8,8]),5,'la forma non supera +5'); assert.equal(forma([4,4]),-5);
assert.equal(forma([7.5]),3,'un punto di voto sopra il 6,5 vale 3 punti'); assert.equal(forma([10,7.5,null,null,null,null]),1,'contano le ultime cinque; chi non gioca torna verso lo zero');
assert.deepEqual([17,19,21,23,30].map(premioGiovane),[4,4,2,0,0]);
const base={ id:'x', ruolo:4, eta:18, valutazione:60 };
const posti=Object.fromEntries(['PRO','LAZ'].map(k=>[k,postoInSquadra({ ...base, codice:k })]));
assert.equal(posti.LAZ.presenza,'titolare','a Lazio un esordiente gioca subito'); assert.notEqual(posti.PRO.presenza,'titolare','a Recco no');
assert.equal(postoInSquadra({ ...base, codice:'PRO', valutazione:95 }).presenza,'titolare');
assert.equal(postoInSquadra({ ...base, codice:'PRO', valutazione:50, eta:28 }).presenza,'fuori');
assert.equal(postoInSquadra({ ...base, codice:'PRO', valutazione:50, eta:28, garantito:true }).presenza,'panchina');
assert.equal(postoInSquadra({ ...base, codice:'ITA', club:false }).presenza,'fuori','la nazionale italiana non aspetta un esordiente');
for(const p of Object.values(posti)){ assert.ok(p.confronto.filter(r=>r.tu).length===1&&p.confronto.length<=4); assert.ok(p.confronto.every((r,i,A)=>!i||A[i-1].vale>=r.vale),'dal più forte'); }
// più voti alti, più vicino al posto: dalla panchina si entra prima
const lontano=postoInSquadra({ ...base, codice:'BRE', valutazione:70 }), titolareBre=lontano.confronto.find(r=>!r.tu).vale;
const vicino=postoInSquadra({ ...base, codice:'BRE', valutazione:titolareBre-3-4 });
assert.equal(vicino.presenza,'panchina'); assert.equal(vicino.tempo,2,'a pochi punti dal titolare si entra nel 2° tempo');
assert.equal(postoInSquadra({ ...base, codice:'BRE', valutazione:titolareBre-3-4, voti:[8,8,8] }).presenza,'titolare','con voti alti si prende il posto');

// ---------- la lista della gara ----------
const g={ id:'nuovo', ruolo:4, ovr:60 }, lista=listaConAtleta(tutti('LAZ'),g,'panchina');
assert.equal(lista.lista.length,14); assert.ok(lista.lista.includes('nuovo')); assert.ok(!lista.formazione.includes('nuovo'));
assert.equal(listaConAtleta(tutti('LAZ'),g,'titolare').formazione[4],'nuovo'); assert.equal(new Set(lista.lista).size,14);

// ---------- stagioni ----------
const gioca=(c,m,voto=2)=>C.registraGara(c,{ tipo:m.tipo, id:m.partita.id },{ golCasa:10, golOspite:8, prestazione:{ gol:voto, tiri:voto+1, minuti:20 } });
const laz=C.creaCarriera(atleta,5), pro=C.creaCarriera({ ...atleta, club:'PRO', eta:28 },5);
assert.equal(C.statoGara(laz).presenza,'titolare');
// fuori dal club: allenamento, e ogni tanto una gara in panchina
pro.atleta.s=Object.fromEntries(Object.keys(pro.atleta.s).map(k=>[k,45])); const presenze=[];
for(let i=0;i<10;i++){ const m=C.prossimaPartita(pro), s=C.statoGara(pro,m); presenze.push(s.presenza[0]); if(C.inGara(s)) gioca(pro,m); else C.simulaGara(pro); }
assert.equal(presenze.join(''),'ffffpffffp',`una gara in panchina dopo ${CONVOCAZIONE.occasione} fuori`);
assert.ok(pro.atleta.xp>=8*C.CARRIERA.esperienza.allenamento,'chi resta fuori si allena');
const salto=C.saltaAlRientro(pro); assert.equal(salto.gare,4,'un tasto solo fino alla prossima convocazione'); assert.ok(C.inGara(C.statoGara(pro)));
// nazionale: si decide alla prima gara del torneo e vale per tutto il torneo; chi non c'è non prende medaglie
const fuori=C.creaCarriera(atleta,8), dentro=C.creaCarriera(atleta,8);
for(const c of [fuori,dentro]) while(C.prossimaPartita(c)?.tipo!=='mondiali') C.simulaGara(c);
fuori.infortunio=dentro.infortunio=null;
assert.equal(C.statoGara(fuori).presenza,'fuori'); C.simulaGara(fuori); assert.equal(fuori.chiamate.mondiali,'no');
fuori.atleta.s=Object.fromEntries(Object.keys(fuori.atleta.s).map(k=>[k,95])); assert.equal(C.statoGara(fuori).presenza,'fuori','a torneo iniziato non si rientra');
dentro.atleta.s={ ...fuori.atleta.s }; assert.equal(C.statoGara(dentro).presenza,'titolare'); gioca(dentro,C.prossimaPartita(dentro)); assert.equal(dentro.chiamate.mondiali,'si');
C.saltaAlRientro(fuori); assert.equal(fuori.statoStagione,'finita');
assert.ok(C.esitiCompetizioni(fuori).find(e=>e.tipo==='mondiali').escluso); assert.ok(!fuori.esitoStagione.trofei.some(t=>t.tipo==='mondiali'));

// ---------- infortuni ----------
assert.equal(casoDa('a')(),casoDa('a')(),'la stessa gara dà sempre lo stesso esito: ricaricare non serve');
let n=0, lunghi=0; const gare=60000, parti={};
for(let i=0;i<gare;i++){ const inf=infortunioDopoGara(casoDa('gara'+i),{ eta:24, settimana:3 }); if(!inf) continue; n++; if(inf.settimane>=3) lunghi++; parti[inf.parte]=(parti[inf.parte]||0)+1; assert.equal(inf.fino,3+inf.settimane); }
assert.ok(Math.abs(n/gare-INFORTUNI.gara)<.003,`${(100*n/gare).toFixed(2)} infortuni ogni 100 gare`);
assert.ok(lunghi/n>.07&&lunghi/n<.16,`di tre settimane o più: ${(100*lunghi/n).toFixed(0)}% (reale 11%)`);
assert.ok(parti.spalla>parti.testa*.8&&parti.testa>parti.ginocchio&&parti.mano>parti.ginocchio,'spalla, testa e mano per prime');
assert.ok(rischioGara(36)>rischioGara(24)*1.3&&rischioGara(20)===INFORTUNI.gara);
assert.deepEqual([4,5,6,6.5].map(s=>settimaneMancanti({ fino:6 },s)),[3,2,1,0]);
// fermo, poi rientro anticipato e ricaduta
const inf=()=>({ tipo:'dita', nome:'Distorsione alle dita', parte:'mano', lato:'D', da:0, settimane:2, fino:2 });
const c=C.creaCarriera(atleta,5); c.infortunio=inf();
assert.equal(C.statoGara(c).presenza,'infortunato'); assert.equal(C.puoRientrare(c),false,'si può rientrare solo nell’ultima settimana');
const xp=c.atleta.xp; C.simulaGara(c); assert.equal(c.competizioni.a1.partite.find(p=>p.presenza)?.presenza,'infortunato'); assert.equal(c.atleta.xp,xp,'chi è fermo non si allena');
assert.ok(C.rientraSubito(c)); assert.equal(C.statoGara(c).presenza,'titolare'); assert.equal(c.infortunio,null);
let ricadute=0; for(let i=0;i<4000;i++) if(infortunioDopoGara(casoDa('r'+i),{ eta:20, settimana:2, prima:inf() })?.ricaduta) ricadute++;
assert.ok(Math.abs(ricadute/4000-INFORTUNI.ricaduta)<.03,`ricadute ${(ricadute/40).toFixed(0)}%`);
const d=C.creaCarriera(atleta,5); d.infortunio=inf(); const riposo=C.saltaAlRientro(d); assert.equal(riposo.gare,2,'due settimane, due gare');
assert.equal(C.statoGara(d).presenza,'titolare'); gioca(d,C.prossimaPartita(d)); assert.equal(d.infortuni.length>0,!!d.infortunio);

// ---------- carriere salvate prima della v2.66 ----------
const vecchia=C.creaCarriera({ ...atleta, club:'PRO', eta:28 },5); for(const k of ['chiamate','infortunio','infortuni','rientroAnticipato']) delete vecchia[k];
vecchia.atleta.s=Object.fromEntries(Object.keys(vecchia.atleta.s).map(k=>[k,45]));
C.completaCarriera(vecchia); assert.equal(C.statoGara(vecchia).presenza,'panchina','chi aveva già una carriera finisce la stagione in squadra');
while(C.prossimaPartita(vecchia)) C.simulaGara(vecchia); C.nuovaStagione(vecchia); assert.equal(C.statoGara(vecchia).presenza,'fuori','dalla stagione dopo vale per tutti');

// ---------- nel gioco: dalla panchina si entra al tempo deciso ----------
const scheda=C.schedaAtleta(C.creaCarriera({ ...atleta, club:'BRE' },5)), scelta=listaConAtleta(tutti('BRE'),scheda,'panchina'); scheda.dalTempo=3;
aggiungiAtleta('BRE',scheda); liste.BRE=scelta.lista; formazioni.BRE=scelta.formazione; applicaSquadre('BRE','LAZ');
const t=teams[0], mio=()=>t.players.find(p=>p.scheda.id===scheda.id), rosa=t.rosa.find(x=>x.id===scheda.id), posto=t.players[4];
game.period=1; assert.ok(rosa&&!mio()&&nonAncora(rosa)); assert.equal(chiediCambio(t,posto,rosa),false,'prima del suo tempo non può entrare');
assert.ok(t.players.every(p=>riservaPer(p)?.id!==scheda.id));
game.period=2; entraDallaPanchina(); assert.ok(!mio()); game.period=3; entraDallaPanchina(); assert.equal(mio(),posto,'al 3° tempo prende il suo posto');
assert.equal(chiediCambio(t,posto,t.rosa.find(x=>!x.inAcqua&&x.ruolo!==0)),true,'poi si può cambiare come gli altri');
t.cambio=null; t.coda=[]; applicaSquadre('BRE','LAZ'); assert.equal(t.rosa.find(x=>x.id===scheda.id).entrato,false,'gara da capo: riparte dalla panchina');
togliAtleta('BRE',scheda.id); delete liste.BRE; delete formazioni.BRE;
console.log(`PASS convocazioni: esordiente titolare alla Lazio e no a Recco, forma dai voti, nazionale decisa alla prima gara, entrata al 3° tempo; ${(100*n/gare).toFixed(1)} infortuni ogni 100 gare, ${(100*lunghi/n).toFixed(0)}% di tre settimane o più, ricadute ${(ricadute/40).toFixed(0)}%`);
