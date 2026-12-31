// Notizie della carriera (v2.79, Ale: «news durante la stagione»): solo fatti che la carriera salvata contiene già. Qui si gioca una
// stagione intera e a ogni gara si controlla che le notizie non anticipino niente, non spariscano e non cambino ricaricando; a stagione
// finita ogni riga si confronta con i dati (classifica rifatta a mano, serie di vittorie, gol e voti, convocazioni, posti finali, chi ha
// vinto), poi infortuni, ricadute, mercato, «nuova» dopo una gara e dopo più gare saltate, carriere salvate prima. Logica pura.
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode();
const C=await import('../src/carriera.js'), N=await import('../src/notizie-carriera.js'), T=await import('../src/tornei.js');
const { INFORTUNI }=await import('../src/infortuni.js');
const { squadra }=await import('../src/dati/rose.js');
const { notizieCarriera, notizieInVista, NOTIZIE }=N;

const atleta={ nome:'Mario', cognome:'Rossi', ruolo:4, mano:'D', numero:7, nazionale:'ITA', club:'LAZ', eta:18 };
const completata=p=>Number.isInteger(p.golCasa)&&Number.isInteger(p.golOspite);
const vince=p=>p.golCasa===p.golOspite?(p.rigoriCasa>p.rigoriOspite?p.casa:p.ospite):(p.golCasa>p.golOspite?p.casa:p.ospite);
const chiave=n=>[n.settimana.toFixed(2),n.sopra,n.partita?.id??'',n.squadra??'',n.da??'',n.a??'',n.testo??'',n.destra??''].join('|');
// una gara giocata: risultati e gol che cambiano di gara in gara, rigori sul pareggio
function gioca(c,m,i){
  const a=10+(i%3), b=8+(i%5), port=c.atleta.ruolo===0;
  return C.registraGara(c,{ tipo:m.tipo, id:m.partita.id },{ golCasa:a, golOspite:b, ...(a===b?{ rigoriCasa:4, rigoriOspite:3 }:{}),
    prestazione:port?{ parate:3+(i%11), subiti:b, minuti:32 }:{ gol:i%4, tiri:5, minuti:20 } });
}

// ---------- prima della prima gara ----------
const c=C.creaCarriera(atleta,5);
assert.equal(c.notizieDa,0); assert.deepEqual(notizieCarriera(c),[],'carriera appena creata: nessuna notizia');
assert.deepEqual(notizieInVista([]),[]);

// ---------- una stagione, gara per gara ----------
let viste=new Set(), gare=0, massimoNuove=0;
for(let m;(m=C.prossimaPartita(c));gare++){
  const settimanaGara=m.settimana;
  if(C.inGara(C.statoGara(c,m))) gioca(c,m,gare); else C.simulaGara(c);
  assert.equal(c.notizieDa,settimanaGara,'da questa gara le notizie sono nuove');
  const L=notizieCarriera(c), fino=C.prossimaPartita(c)?.settimana??Infinity, K=new Set(L.map(chiave));
  assert.ok(L.every(n=>n.settimana<fino),'nessuna notizia di gare ancora da giocare');
  assert.ok(L.every((n,i)=>!i||L[i-1].settimana>=n.settimana),'dalla più recente');
  assert.equal(K.size,L.length,'nessuna riga doppia');
  for(const k of viste) assert.ok(K.has(k),`una notizia non sparisce: ${k}`);
  viste=K;
  assert.ok(L.every(n=>n.nuova===(n.settimana>=settimanaGara-.05)),'nuove solo quelle arrivate con l’ultima gara');
  assert.deepEqual(notizieCarriera(c),L,'chiedendole due volte sono le stesse');
  assert.deepEqual(notizieCarriera(JSON.parse(JSON.stringify(c))).map(chiave),L.map(chiave),'ricaricando la carriera sono le stesse');
  const V=notizieInVista(L), nuove=L.filter(n=>n.nuova).length;
  assert.deepEqual(V,L.slice(0,V.length)); assert.ok(V.length>=Math.min(L.length,NOTIZIE.inVista)&&V.length<=Math.max(NOTIZIE.nuove,NOTIZIE.inVista));
  assert.ok(V.length>=Math.min(nuove,NOTIZIE.nuove),'le nuove restano in vista');
  massimoNuove=Math.max(massimoNuove,nuove);
}
assert.equal(c.statoStagione,'finita');
const L=notizieCarriera(c), a1=c.competizioni.a1;
assert.ok(L.length>=20&&L.length<=120,`una stagione: ${L.length} notizie`);

// ---------- nessun nome inventato ----------
const codici=new Set(Object.values(c.competizioni).flatMap(t=>t.partecipanti)), testi=new Set([...INFORTUNI.tipi.map(t=>t.nome),...c.obiettivi.map(o=>o.testo)]);
for(const n of L){
  const squadre=[n.squadra,n.da,n.a,n.partita?.casa,n.partita?.ospite].filter(Boolean);
  assert.ok(squadre.every(k=>codici.has(k)&&squadra(k)?.nome),`solo squadre delle competizioni: ${chiave(n)}`);
  assert.ok(n.testo==null||testi.has(n.testo),`solo testi già nel gioco: ${n.testo}`);
  assert.ok([n.partita,n.squadra,n.da,n.testo].filter(x=>x!=null).length===1,`una cosa sola per riga: ${chiave(n)}`);
  assert.ok(typeof n.sopra==='string'&&n.sopra.length>3&&n.sopra.length<60);
}

// ---------- Serie A1: la classifica rifatta a mano ----------
const giornate=a1.partite.filter(p=>p.fase==='campionato'), club=[...new Set(giornate.flatMap(p=>[p.casa,p.ospite]))];
const punti=g=>{ const P=Object.fromEntries(club.map(k=>[k,0]));
  for(const p of giornate) if(p.turno<=g){ const v=vince(p), s=v===p.casa?p.ospite:p.casa, rig=p.golCasa===p.golOspite; P[v]+=rig?2:3; P[s]+=rig?1:0; }
  return P; };
const giornataDi=n=>Number(n.sopra.match(/^Serie A1 · giornata (\d+)/)?.[1])||0;
const primi=L.filter(n=>giornataDi(n)&&n.destra==='1° posto'), scontri=L.filter(n=>n.sopra.endsWith('prima contro seconda')), cadute=L.filter(n=>n.sopra.endsWith('perde la prima'));
assert.ok(primi.length>=1&&primi.at(-1).sopra===`Serie A1 · giornata ${NOTIZIE.daGiornata}`,'la prima in classifica si dice dalla quarta giornata');
let ultimaPrima=null;
for(const n of [...primi].reverse()){
  const g=giornataDi(n), P=punti(g);
  assert.equal(P[n.squadra],Math.max(...Object.values(P)),`giornata ${g}: ${n.squadra} ha più punti di tutti`);
  assert.notEqual(n.squadra,ultimaPrima,'solo quando la prima cambia'); ultimaPrima=n.squadra;
}
for(const n of scontri){
  const P=punti(giornataDi(n)-1), ordine=Object.values(P).sort((x,y)=>y-x);
  assert.ok(P[n.partita.casa]>=ordine[1]&&P[n.partita.ospite]>=ordine[1],`prima contro seconda: ${chiave(n)}`); assert.equal(n.destra,undefined,'si legge il risultato');
}
for(const n of cadute){
  const P=punti(giornataDi(n)-1), perde=vince(n.partita)===n.partita.casa?n.partita.ospite:n.partita.casa;
  assert.equal(P[perde],Math.max(...Object.values(P)),`perde la prima: ${chiave(n)}`);
}
const classifica=g=>T.classificaGirone({ ...a1, partite:giornate.filter(p=>p.turno<=g) },'A1').map(r=>r.codice);
const mie=L.filter(n=>giornataDi(n)&&n.squadra==='LAZ'&&/° posto$/.test(n.destra));
assert.ok(mie.length>=1,'il posto del club dell’atleta');
for(const n of mie){
  const g=giornataDi(n), posto=classifica(g).indexOf('LAZ')+1, prima=classifica(g-1).indexOf('LAZ')+1, fascia=p=>NOTIZIE.fasce.filter(s=>p>s).length;
  assert.equal(Number(n.destra.match(/(\d+)° posto/)[1]),posto);
  if(g>NOTIZIE.daGiornata){ assert.notEqual(fascia(posto),fascia(prima),'solo quando cambia fascia'); assert.equal(n.destra[0],posto<prima?'▲':'▼'); }
}

// ---------- il club: vittorie e sconfitte di fila ----------
const delClub=C.gareStagione(c).filter(g=>['a1','champions'].includes(g.tipo)&&completata(g.partita));
const attese=[]; let segno=0, fila=0;
for(const g of delClub){ const s=vince(g.partita)==='LAZ'?1:-1; fila=s===segno?fila+1:1; segno=s; if(NOTIZIE.diFila.includes(fila)) attese.push(`${g.partita.id}|${fila} ${s>0?'vittorie':'sconfitte'} di fila`); }
// la riga porta la squadra, non la partita: la gara si ritrova dalla settimana
const serie=L.filter(n=>/ di fila$/.test(n.destra||'')).map(n=>`${delClub.find(g=>g.settimana===n.settimana).partita.id}|${n.destra}`).reverse();
assert.deepEqual(serie,attese,'le serie del club'); assert.ok(attese.length>=1);

// ---------- l'atleta ----------
const giocate=C.gareStagione(c).filter(g=>g.partita.voto!=null), riga=(p,testo)=>L.some(n=>n.partita?.id===p.id&&n.destra===testo);
let somma=0, primoGol=null;
for(const g of giocate){
  const p=g.partita, gol=p.prestazione.gol, fatti=[gol>=NOTIZIE.gol?`${gol} gol`:'',p.voto>=NOTIZIE.voto?`voto ${String(p.voto).replace('.',',')}`:''].filter(Boolean).join(' · ');
  if(fatti) assert.ok(riga(p,fatti),`${p.id}: ${fatti}`);
  assert.equal(L.filter(n=>n.partita?.id===p.id&&/^\d+ gol( ·|$)|^voto /.test(n.destra||'')).length,fatti?1:0,`${p.id}: la gara fa notizia solo con ${NOTIZIE.gol} gol o un ${NOTIZIE.voto}`);
  if(!primoGol&&gol) primoGol=p;
  for(const t of NOTIZIE.traguardi.gol) assert.equal(riga(p,`${t} gol in stagione`),somma<t&&somma+gol>=t);
  somma+=gol;
}
assert.ok(giocate.length>=20&&somma>=NOTIZIE.traguardi.gol[0],'la stagione di prova ha gol e traguardi');
assert.ok(riga(primoGol,'Primo gol in carriera')); assert.equal(L.filter(n=>n.destra==='Primo gol in carriera').length,1);
const obiettivo=c.obiettivi.find(o=>o.id==='gol');
assert.equal(L.filter(n=>n.sopra==='Obiettivo raggiunto'&&n.testo===obiettivo.testo).length,somma>=obiettivo.soglia?1:0);
// il posto in squadra: una riga ogni volta che cambia
const POSTO={ titolare:'Titolare', panchina:'In panchina', fuori:'Non convocato' }, cambi=[]; let ultimo=null;
for(const g of delClub){ const pr=g.partita.presenza; if(pr==='infortunato'||pr===ultimo) continue; ultimo=pr; cambi.push(`${g.partita.id}|${POSTO[pr]}`); }
assert.deepEqual(L.filter(n=>n.partita&&Object.values(POSTO).includes(n.destra)).map(n=>`${n.partita.id}|${n.destra}`).reverse(),cambi,'il posto in squadra quando cambia');
assert.ok(cambi.length>=1&&cambi[0].startsWith(delClub[0].partita.id),'alla prima gara si sa dove si comincia');

// ---------- il cammino nelle competizioni, il posto finale, chi ha vinto ----------
for(const tipo of Object.keys(c.competizioni)){
  const t=c.competizioni[tipo], k=C.squadraDi(c,tipo), nome=T.COMPETIZIONI[tipo].nome, del=L.filter(n=>n.sopra===nome||n.sopra.startsWith(`${nome} · `));
  assert.equal(t.faseAttiva,'concluso');
  const posto=t.piazzamenti[k], finale=del.filter(n=>n.squadra===k&&n.sopra===nome&&!['Convocato','Non convocato'].includes(n.destra));
  assert.equal(finale.length,1,`${nome}: il posto finale una volta sola`);
  assert.equal(finale[0].destra,posto===1?(tipo==='a1'?'Scudetto':tipo==='champions'?'Campione d’Europa':'Oro'):['a1','champions'].includes(tipo)||posto>3?`${posto}° posto`:posto===2?'Argento':'Bronzo');
  const vincitrice=del.filter(n=>n.sopra===nome&&n.squadra===t.campione&&n.squadra!==k);
  assert.equal(vincitrice.length,t.campione===k?0:1,`${nome}: chi ha vinto`);
  // le fasi raggiunte: una riga per fase dopo la prima, con l'avversaria se la fase è a eliminazione
  const fasi=[...new Set(t.partite.filter(p=>(p.casa===k||p.ospite===k)&&p.fase!=='piazzamenti').map(p=>p.fase))].slice(1);
  for(const f of fasi){
    const r=del.filter(n=>n.sopra===`${nome} · ${T.nomeFase(f)}`&&n.destra==='');
    assert.equal(r.length,1,`${nome}: ${f}`);
    if(r[0].partita) assert.ok(r[0].partita.fase===f&&[r[0].partita.casa,r[0].partita.ospite].includes(k)); else assert.equal(r[0].squadra,k);
  }
  if(!['a1','champions'].includes(tipo)) assert.equal(del.filter(n=>n.squadra===k&&n.destra===(c.chiamate[tipo]==='si'?'Convocato':'Non convocato')).length,1,`${nome}: la chiamata`);
}
assert.ok(L.some(n=>n.destra==='Scudetto'&&n.squadra===a1.campione));

// ---------- mercato: il passaggio a un altro club apre la stagione nuova ----------
const M=C.offerteMercato(c), offerta=M.offerte[0]; assert.ok(offerta,'c’è un’offerta');
const resta=JSON.parse(JSON.stringify(c)); if(M.resta){ C.firma(resta,M.resta.club); assert.deepEqual(notizieCarriera(resta),[],'chi resta non fa notizia'); }
C.firma(c,offerta.club);
const dopo=notizieCarriera(c), passaggio=c.trasferimenti.at(-1);
assert.equal(dopo.length,1); assert.deepEqual({ ...dopo[0] },{ settimana:0, sopra:'Mercato', da:'LAZ', a:offerta.club, cartellino:passaggio.cartellino||0, nuova:true });
gioca(c,C.prossimaPartita(c),0);
assert.ok(notizieCarriera(c).some(n=>n.sopra==='Mercato'&&!n.nuova),'dopo la prima gara il passaggio non è più nuovo');
assert.ok(!notizieCarriera(c).some(n=>n.destra==='Primo gol in carriera'),'il primo gol è della stagione prima');

// ---------- infortuni: lo stop, il rientro dopo le gare saltate, la ricaduta ----------
const f=C.creaCarriera({ ...atleta, club:'LAZ' },5);
gioca(f,C.prossimaPartita(f),1);
const stop={ tipo:'dita', nome:'Distorsione alle dita', parte:'mano', lato:'D', da:1, settimane:2, fino:3 };
f.infortunio=stop; f.infortuni.push({ nome:stop.nome, settimane:2, da:1 });
const prima=C.prossimaPartita(f).settimana, salto=C.saltaAlRientro(f);
assert.ok(salto.gare>=2,'due settimane ferme'); assert.equal(f.notizieDa,prima,'dopo più gare saltate sono nuove le notizie di tutte');
let Lf=notizieCarriera(f);
assert.ok(Lf.some(n=>n.sopra==='Infortunio'&&n.testo===stop.nome&&n.destra==='2 settimane'&&!n.nuova),'lo stop, già letto');
assert.ok(!Lf.some(n=>n.destra==='Rientro'),'il rientro solo quando torna in gara');
const rientro=C.prossimaPartita(f); gioca(f,rientro,1); Lf=notizieCarriera(f);
assert.ok(Lf.some(n=>n.destra==='Rientro'&&n.partita.id===rientro.partita.id&&n.nuova),'il rientro');
f.infortuni.push({ nome:stop.nome, settimane:2, da:rientro.settimana, ricaduta:true });
assert.ok(notizieCarriera(f).some(n=>n.sopra==='Ricaduta'&&n.testo===stop.nome),'la ricaduta si chiama così');
// la carriera scrive «ricaduta» solo quando lo è: chi rientra una settimana prima ricade 3 volte su 10
let ricadute=0, sane=0;
for(let seme=1;seme<=40;seme++){
  const r=C.creaCarriera(atleta,seme); gioca(r,C.prossimaPartita(r),1);
  r.infortunio={ ...stop, da:C.prossimaPartita(r).settimana-2, fino:C.prossimaPartita(r).settimana };
  if(!C.rientraSubito(r)) continue;
  gioca(r,C.prossimaPartita(r),1);
  for(const i of r.infortuni){ if(i.ricaduta){ ricadute++; assert.equal(i.ricaduta,true); assert.ok(notizieCarriera(r).some(n=>n.sopra==='Ricaduta')); } else { sane++; assert.ok(!('ricaduta' in i)); } }
}
assert.ok(ricadute>=3,`ricadute nelle carriere di prova: ${ricadute}, altri infortuni ${sane}`);

// ---------- carriere salvate prima ----------
const vecchia=C.creaCarriera(atleta,5); for(let i=0;i<6;i++){ const m=C.prossimaPartita(vecchia); if(C.inGara(C.statoGara(vecchia,m))) gioca(vecchia,m,i); else C.simulaGara(vecchia); }
delete vecchia.notizieDa; for(const g of C.gareStagione(vecchia)) delete g.partita.presenza;      // prima della v2.66 le gare non dicevano il posto
const Lv=notizieCarriera(vecchia);
assert.ok(Lv.length>=1&&Lv.every(n=>!n.nuova),'senza l’ultima gara segnata nessuna è nuova');
assert.ok(!Lv.some(n=>['Titolare','In panchina','Non convocato'].includes(n.destra)),'senza il posto scritto non lo si inventa');
const m=C.prossimaPartita(vecchia); gioca(vecchia,m,2);
assert.ok(notizieCarriera(vecchia).every(n=>n.nuova===(n.settimana>=m.settimana-.05)),'dalla gara dopo tornano le nuove');
assert.deepEqual(notizieCarriera(null),[]); assert.deepEqual(notizieCarriera({ versione:1, atleta:{} }),[],'la carriera della v1.44 non ha competizioni');

// ---------- il portiere: parate al posto dei gol ----------
const p=C.creaCarriera({ ...atleta, ruolo:0, numero:1, club:'LAZ', eta:27 },9);
for(let i=0,m;(m=C.prossimaPartita(p));i++){ if(C.inGara(C.statoGara(p,m))) gioca(p,m,i); else C.simulaGara(p); }
const Lp=notizieCarriera(p), parate=C.totaliStagione(p).parate;
assert.ok(!Lp.some(n=>/ gol( |$)/.test(n.destra||'')||n.destra==='Primo gol in carriera'),'niente gol per il portiere');
assert.ok(Lp.some(n=>new RegExp(`^(${NOTIZIE.parate}|1[3-9]) parate`).test(n.destra||'')),'la gara con tante parate');
for(const t of NOTIZIE.traguardi.parate) assert.equal(Lp.filter(n=>n.destra===`${t} parate in stagione`).length,parate>=t?1:0);

console.log(`PASS notizie della carriera: ${L.length} in una stagione di ${gare} gare (al massimo ${massimoNuove} nuove dopo una gara), ${primi.length} cambi in testa, ${scontri.length} prima contro seconda, ${cadute.length} cadute della prima, ${attese.length} serie del club, ${cambi.length} cambi di posto; portiere ${Lp.length} notizie con ${parate} parate; ${ricadute} ricadute riconosciute`);
