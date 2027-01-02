// Carriera nel club (v1.48; atleta, voto e crescita dalla v1.44): club di A1 e nazionale, stagione da settembre all'estate con Serie A1,
// Champions League se il club è qualificato, Europei a gennaio degli anni pari, Mondiali negli anni dispari e Olimpiadi nel 2028;
// gare in ordine di calendario, giocate o simulate; fine stagione con trofei, bacheca e posti in Champions; cambio di club; carriere
// della v1.44 che continuano nel club. Logica pura (src/carriera.js e src/tornei.js), senza disegno né partita.
import { valoriDisegno } from '../src/aspetto.js';
import { OPZIONI_ATLETA } from '../src/atleta-carriera.js';
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode();
const { CARRIERA, puntiDisponibili, assegnaPunti, completaCarriera, CLUB_CARRIERA, bozzaAtleta, schedaAnteprimaAtleta, aggiornaAtleta, creaCarriera, convertiCarriera, prossimaPartita, registraGara, simulaGara, gareStagione, classificaA1, valutazione,
  schedaAtleta, progressoObiettivo, nuovaStagione, totaliStagione, impegniStagione, settimana, esitiCompetizioni, stagioneTesto }=await import('../src/carriera.js');
const { votoPartita }=await import('../src/voto.js');
const { COMPETIZIONI, classificaGirone, creaTorneo, prossimaPartita:prossimaTorneo, simulaProssima }=await import('../src/tornei.js');
const { RUOLI, aggiungiAtleta, numeriLista, togliAtleta }=await import('../src/dati/rose.js');
const CLUB=(await import('../src/dati/club.json')).default.club, nazioneClub=Object.fromEntries(CLUB.map(c=>[c.codice,c.nazione]));

// ---------- creazione ----------
assert.deepEqual([...CLUB_CARRIERA].sort(),[...COMPETIZIONI.a1.codici].sort(),'si sceglie fra i 14 club della Serie A1');
const atleta={ nome:'Mario', cognome:'Rossi', ruolo:4, mano:'S', numero:7, nazionale:'ITA', club:'BRE' };
const c=creaCarriera(atleta,42);
assert.equal(c.versione,2); assert.equal(c.anno,2026); assert.equal(stagioneTesto(c.anno),'2026-27');
assert.deepEqual(Object.keys(c.competizioni),['a1','champions','mondiali'],'2026-27 con il Brescia: A1, Champions (girone vero) e Mondiali 2027');
assert.equal(c.competizioni.a1.nazionale,'BRE'); assert.equal(c.competizioni.champions.nazionale,'BRE'); assert.equal(c.competizioni.mondiali.nazionale,'ITA');
assert.deepEqual(Object.keys(creaCarriera({ ...atleta, club:'SAV' },42).competizioni),['a1','mondiali'],'un club fuori dalla Champions gioca solo la A1');
assert.throws(()=>creaCarriera({ ...atleta, club:'FTC' }),/Club sconosciuto/,'solo club di A1');
assert.throws(()=>creaCarriera({ ...atleta, nazionale:'XYZ' }),/Nazionale sconosciuta/);
assert.deepEqual(JSON.stringify(creaCarriera(atleta,42).competizioni),JSON.stringify(c.competizioni),'stessi calendari dallo stesso seme');
const v0=valutazione(c);
assert.ok(v0>=50&&v0<=62,`atleta giovane con valutazione bassa (${v0})`);
const sc=schedaAtleta(c);
assert.ok(sc.id.startsWith('carriera-')&&sc.nome==='Rossi'&&sc.num===7&&sc.mano==='S'&&sc.ruolo===4,'scheda nel formato delle rose');
const nelClub=aggiungiAtleta(c.club,schedaAtleta(c)), inNazionale=aggiungiAtleta(c.nazionale,schedaAtleta(c));
assert.deepEqual(nelClub.profilo,inNazionale.profilo,'aspetto stabile nelle gare del club e della nazionale');
togliAtleta(c.club,sc.id); togliAtleta(c.nazionale,sc.id);

// ---------- l'anteprima diventa il giocatore del club e della nazionale ----------
const bozza={ ...bozzaAtleta(null,641), nome:"Nicolò", cognome:"D'Angelo", nazionale:'CAN', club:'BRE',
  numero:7, mano:'S', ruolo:1, eta:29, altezza:204, peso:119, definizione:-57, pelle:'ambrata', occhi:'verdi',
  capelli:'rosso', sopracciglia:'biondo', taglio:'lungo_mosso', barba:'pizzetto', peluria:'arti',
  tatuaggi:{braccio_destro:'fasce',schiena:'ancora'}, tatuaggio:'bussola', posizioneTatuaggio:'petto_sinistro' };
const anteprima=schedaAnteprimaAtleta(bozza), creata=creaCarriera(bozza);
assert.equal(anteprima.eta,29); assert.equal(anteprima.altezza,204); assert.equal(anteprima.peso,119);
assert.equal(creata.competizioni.a1.nazionale,'BRE'); assert.equal(creata.competizioni.mondiali.nazionale,'CAN');
const caricata=JSON.parse(JSON.stringify(creata));
for(const codice of [caricata.club,caricata.nazionale]){
  const inGara=aggiungiAtleta(codice,schedaAtleta(caricata));
  assert.deepEqual(inGara,anteprima,'anteprima e scheda effettiva coincidono dopo il caricamento');
  const v=valoriDisegno(inGara.profilo);
  assert.equal(inGara.profilo.skinTone,4); assert.equal(inGara.profilo.eyeColor,'verdi'); assert.equal(inGara.profilo.hairColor,'rosso');
  assert.equal(v.ciocche,2); assert.equal(v.barba,5); assert.equal(inGara.profilo.bodyHair,'arti');
  assert.equal(v.fisico[2],-.57); assert.equal(v.tatuaggio,'bussola'); assert.equal(v.posizioneTatuaggio,'petto_sinistro');
  assert.deepEqual(v.tatuaggi,{braccio_destro:'fasce',petto_sinistro:'bussola',schiena:'ancora'});
  assert.deepEqual(numeriLista([{num:7,numDb:7,inRosa13:true,convocazioni:['wc2026_finals']},inGara]).map(g=>g.num),[2,7]);
  togliAtleta(codice,inGara.id);
}
const primaGara=prossimaPartita(caricata);
registraGara(caricata,{tipo:primaGara.tipo,id:primaGara.partita.id},{golCasa:10,golOspite:8,prestazione:{gol:3,minuti:20}});
const precedente=structuredClone(caricata);
aggiornaAtleta(caricata,{ ...bozzaAtleta(caricata), seed:0, id:'altro', nazionale:'USA', club:'SAV', ruolo:0, eta:16,
  nome:'Matteo', mano:'D', numero:4, peso:104, definizione:100, sopracciglia:'nero', tatuaggio:'onda', posizioneTatuaggio:'schiena' });
for(const chiave of ['id','ruolo','eta','s','xp','livello']) assert.deepEqual(caricata.atleta[chiave],precedente.atleta[chiave]);
for(const chiave of ['seed','nazionale','club','competizioni','obiettivi','storico','bacheca']) assert.deepEqual(caricata[chiave],precedente[chiave]);
const modificata=bozzaAtleta(caricata);
assert.equal(modificata.nome,'Matteo'); assert.equal(modificata.numero,4); assert.equal(modificata.peso,104); assert.equal(modificata.mano,'D');
assert.deepEqual(schedaAnteprimaAtleta(modificata),schedaAtleta(caricata));
const visivo=valoriDisegno(schedaAtleta(caricata).profilo);
assert.notDeepEqual(visivo.tintaSopracciglia,valoriDisegno(anteprima.profilo).tintaSopracciglia);
assert.equal(visivo.fisico[2],1); assert.equal(visivo.tatuaggio,'onda'); assert.equal(visivo.posizioneTatuaggio,'schiena');
assert.deepEqual(visivo.tatuaggi,{braccio_destro:'fasce',petto_sinistro:'bussola',schiena:'onda'});
assert.equal(schedaAnteprimaAtleta({...modificata,tatuaggio:'inesistente'}).profilo.tatuaggio,'onda','un input non valido conserva il motivo valido in quella zona');
assert.deepEqual(schedaAnteprimaAtleta({...modificata,tatuaggio:'nessuno',posizioneTatuaggio:'braccio_destro'}).profilo.tatuaggi,
  {petto_sinistro:'bussola',schiena:'onda'},'si può liberare un braccio senza rimuovere i disegni su petto e schiena');
const singolo=structuredClone(creata);
delete singolo.atleta.aspetto.tatuaggi;
assert.deepEqual(schedaAtleta(singolo).profilo.tatuaggi,{petto_sinistro:'bussola'},'salvataggio con una sola sede prima della mappa');
const copie=schedaAtleta(creata);
copie.aspetto.tatuaggi.schiena='montagna';
assert.equal(creata.atleta.aspetto.tatuaggi.schiena,'ancora','la scheda gara possiede una propria copia dei tatuaggi');
assert.deepEqual(new Set(OPZIONI_ATLETA.taglio.map(taglio=>valoriDisegno(schedaAnteprimaAtleta({...bozza,taglio}).profilo).ciocche)),new Set([0,1,2]));
// Salvataggio v2 anteriore all'editor: si può giocare, aprire la scheda, annullare, poi salvare l'aspetto.
const legacy=structuredClone(caricata);
delete legacy.atleta.altezza; delete legacy.atleta.peso; delete legacy.atleta.aspetto;
legacy.atleta.eta=47;
const intatta=JSON.stringify(legacy), primaDelCambio=schedaAtleta(legacy), daLegacy=bozzaAtleta(legacy);
assert.equal(JSON.stringify(legacy),intatta);
assert.equal(daLegacy.occhi,primaDelCambio.profilo.eyeColor); assert.equal(daLegacy.barba,primaDelCambio.profilo.beardStyle);
assert.equal(schedaAnteprimaAtleta(daLegacy).eta,47);
assert.deepEqual(valoriDisegno(schedaAnteprimaAtleta(daLegacy).profilo),valoriDisegno(primaDelCambio.profilo),'aprire una carriera vecchia conserva esattamente il modello');
const soloNome=structuredClone(legacy);
aggiornaAtleta(soloNome,{nome:'Davide'});
assert.deepEqual(valoriDisegno(schedaAtleta(soloNome).profilo),valoriDisegno(primaDelCambio.profilo),'rinominare un atleta non cambia proporzioni o definizione');
const unChiloInPiu=schedaAnteprimaAtleta({...daLegacy,peso:daLegacy.peso+1});
assert.ok(unChiloInPiu.profilo.forma[3]>primaDelCambio.profilo.forma[3] && unChiloInPiu.profilo.forma[3]-primaDelCambio.profilo.forma[3]<.07,
  'il primo kg modifica gradualmente le spalle dalla forma già in partita');
aggiornaAtleta(legacy,{...daLegacy,tatuaggio:'ancora'});
assert.equal(legacy.atleta.eta,47); assert.equal(legacy.atleta.aspetto.tatuaggio,'ancora');
while(legacy.statoStagione!=='finita') simulaGara(legacy);
nuovaStagione(legacy,{club:'PRO'});
assert.equal(legacy.atleta.eta,48); assert.equal(schedaAtleta(legacy).eta,48); assert.equal(legacy.nazionale,'CAN');
assert.equal(schedaAtleta(legacy).profilo.tatuaggio,'ancora');
const limiti=creaCarriera({...bozza,altezza:300,peso:0,eta:12,definizione:Infinity});
assert.equal(limiti.atleta.altezza,220); assert.equal(limiti.atleta.peso,60); assert.equal(limiti.atleta.eta,16);
assert.ok(Number.isFinite(limiti.atleta.aspetto.definizione));
for(const altezza of [160,163,192,218,220]){
  assert.equal(valoriDisegno(schedaAnteprimaAtleta({...bozza,altezza}).profilo).scala,altezza/192);
}
for(const ruolo of [0,1,2,6]){
  let scorso;
  for(let peso=60;peso<=145;peso++){
    const p=schedaAnteprimaAtleta({...bozza,ruolo,altezza:192,peso}).profilo;
    assert.ok([p.forma[3],...p.fisico].every(k=>Math.abs(k)<=1),'estremi entro i limiti morfologici');
    if(scorso){
      assert.ok(p.forma[3]>scorso.forma[3] && p.fisico[0]>scorso.fisico[0] && p.fisico[1]>scorso.fisico[1],
        `un kg in più cambia spalle, vita e muscoli a ${peso} kg nel ruolo ${ruolo}`);
    }
    scorso=p;
  }
}

// ---------- calendario degli anni ----------
assert.deepEqual(impegniStagione(2026,'ITA'),{ europei:false, estate:'mondiali' },'2026-27: Mondiali 2027');
assert.deepEqual(impegniStagione(2027,'ITA'),{ europei:true, estate:'olimpiadi' },'2027-28: Europei a gennaio 2028 e Olimpiadi 2028');
assert.deepEqual(impegniStagione(2027,'USA'),{ europei:false, estate:'olimpiadi' },'gli Europei solo per le nazionali europee');
assert.deepEqual(impegniStagione(2028,'ITA'),{ europei:false, estate:'mondiali' },'2028-29: Mondiali 2029');
assert.deepEqual(impegniStagione(2029,'ITA'),{ europei:true, estate:null },'2029-30: Europei 2030, estate libera');
assert.deepEqual(impegniStagione(2031,'HUN'),{ europei:true, estate:'olimpiadi' },'2031-32: Europei e Olimpiadi 2032');
const sett=(tipo,fase,turno)=>settimana(tipo,{fase,turno});
assert.ok(sett('a1','campionato',2)<sett('champions','gironi',1)&&sett('champions','gironi',1)<sett('a1','campionato',3)&&sett('champions','gironi',6)<sett('a1','campionato',13),'la Champions fra due giornate di A1');
assert.ok(sett('a1','campionato',13)<sett('europei','gironi',1)&&sett('europei','finale',1)<sett('a1','campionato',14),'gli Europei nella pausa di gennaio');
assert.ok(sett('champions','quarti_gironi',6)<sett('a1','playoff_quarti',1)&&sett('a1','playoff_finale',5)<sett('champions','semifinali',1),'play-off e poi la Final Four');
assert.ok(sett('champions','finale',1)<sett('mondiali','gironi',1)&&sett('champions','finale',1)<sett('olimpiadi','gironi',1),'Mondiali e Olimpiadi d’estate');

// ---------- voto ----------
assert.equal(votoPartita({minuti:0},1,4),null,'senza minuti in acqua niente voto');
assert.equal(votoPartita({minuti:20,gol:0,tiri:0},0,4),6,'partita senza nulla: 6');
assert.equal(votoPartita({minuti:20,gol:3,tiri:4},1,4),8.5,'tripletta e vittoria: 8,5');
assert.equal(votoPartita({minuti:20,gol:0,tiri:6,falli:3},-1,4),4,'tre falli gravi, tiri sbagliati e sconfitta: 4');
// v1.67: un gol subito pesa meno e una parata di più (prima un portiere nella media stava sempre sotto il 6): 12 parate su 18 valgono 8,5
assert.equal(votoPartita({minuti:32,parate:12,subiti:6},1,0),8.5,'portiere: parate e gol subiti');
assert.equal(votoPartita({minuti:32,parate:5,subiti:7},0,0),6,'portiere nella media');

// ---------- stagione 2026-27 giocata tutta, vincendo sempre ----------
// v2.66: la nazionale non è più garantita (tests/convocazioni.mjs); qui l'atleta è già stato chiamato per i Mondiali
c.chiamate.mondiali='si';
let m=prossimaPartita(c), ultima=-1, prima=null; const per={}, resoconti=[];
assert.equal(m.tipo,'a1'); assert.equal(m.partita.turno,1,'si comincia dalla prima giornata di A1');
while(m){
  assert.ok(m.settimana>=ultima,`calendario in ordine (${m.tipo} ${m.partita.fase} ${m.settimana})`); ultima=m.settimana;
  const k=m.squadra, p=m.partita; assert.ok(p.casa===k||p.ospite===k,'la prossima è della squadra dell’atleta');
  assert.equal(k,m.tipo==='mondiali'?'ITA':'BRE','club nelle coppe dei club, nazionale ai Mondiali');
  per[m.tipo]=(per[m.tipo]||0)+1; prima??=m;
  const casa=p.casa===k, pari=!resoconti.length; // la prima gara finisce pari e si vince ai rigori
  if(pari) assert.throws(()=>registraGara(c,{ tipo:m.tipo, id:p.id },{ golCasa:8, golOspite:8, prestazione:{} }),/rigori/i,'sul pareggio servono i rigori');
  resoconti.push(registraGara(c,{ tipo:m.tipo, id:p.id },pari?{ golCasa:8, golOspite:8, rigoriCasa:casa?5:4, rigoriOspite:casa?4:5, prestazione:{ gol:2, tiri:4, falli:1, minuti:24 } }
    :{ golCasa:casa?10:7, golOspite:casa?7:10, prestazione:{ gol:2, tiri:4, falli:1, minuti:24 } }));
  assert.throws(()=>registraGara(c,{ tipo:m.tipo, id:p.id },{ golCasa:1, golOspite:0 }),/non disponibile/,'una gara registrata non si rigioca');
  m=prossimaPartita(c);
}
assert.deepEqual(per,{ a1:33, champions:14, mondiali:6 },'26 giornate e 7 gare di play-off, 14 di Champions, 6 ai Mondiali');
assert.ok(resoconti.slice(0,-1).every(r=>r.voto===7&&r.stagione===null),'voto 7 a ogni gara (2 gol, 2 tiri sbagliati, un fallo grave, vittoria anche ai rigori)');
assert.equal(classificaA1(c).find(r=>r.codice==='BRE').punti,2+25*3,'vittoria ai rigori: 2 punti');
assert.equal(c.statoStagione,'finita');
assert.ok(gareStagione(c).every(g=>Number.isInteger(g.partita.golCasa)),'tutte le gare dell’atleta giocate');
assert.equal(classificaA1(c)[0].codice,'BRE','primi in stagione regolare');
const fine=resoconti.at(-1).stagione;
assert.deepEqual(fine.trofei.map(t=>t.titolo),['Scudetto','Champions League','Oro · Mondiali'],'scudetto, Champions e oro mondiale');
assert.deepEqual(esitiCompetizioni(c).map(e=>[e.tipo,e.posto]),[['a1',1],['champions',1],['mondiali',1]]);
assert.ok(c.obiettivi.every(o=>progressoObiettivo(c,o).ok),'tre obiettivi raggiunti');
assert.equal(fine.bonus,3*CARRIERA.esperienza.obiettivo+3*CARRIERA.esperienza.trofeo,'bonus di obiettivi e trofei');
const T=totaliStagione(c); assert.equal(T.partite,53); assert.equal(T.gol,106); assert.equal(T.voto,7); assert.equal(T.simulate,0);
assert.equal(c.bacheca.length,3); assert.equal(c.storico.length,1); assert.equal(c.storico[0].club,'BRE');
assert.equal(c.qualificateChampions[0],'BRE','i campioni d’Italia in Champions');
assert.equal(valutazione(c),v0,'i livelli conquistati lasciano le caratteristiche in attesa della scelta');
const guadagnati = (c.atleta.livello - 1) * CARRIERA.crescita;
assert.ok(guadagnati >= 4);
assert.equal(puntiDisponibili(c),guadagnati);
assert.equal(resoconti.reduce((n,r)=>n+r.puntiGuadagnati,0),guadagnati,'punti delle partite e dei bonus di fine stagione');
assert.ok(resoconti.at(-1).puntiGuadagnati >= 4,'più livelli nello stesso resoconto estivo');
const iniziali = {...c.atleta.s};
for(const tentativo of [{}, {pas:0}, {pas:0.5}, {pas:1,vis:-1}, {vel:1,rif:1}, {pot:guadagnati+1}, {pas:Infinity}]) {
  assert.equal(assegnaPunti(c,tentativo),false);
  assert.deepEqual(c.atleta.s,iniziali);
  assert.equal(puntiDisponibili(c),guadagnati);
}
assert.ok(assegnaPunti(c,{pot:2}),'due punti sulla stessa caratteristica');
assert.equal(c.atleta.s.pot,iniziali.pot+2);
assert.ok(assegnaPunti(c,{pre:1,vis:1}),'due scelte diverse');
assert.equal(schedaAtleta(c).s.pre,iniziali.pre+1,'la scheda gara usa lo sviluppo confermato');
assert.equal(schedaAtleta(c).s.vis,iniziali.vis+1);
assert.ok(valutazione(c)>v0,`la valutazione sale dopo la conferma (${v0} → ${valutazione(c)})`);
assert.equal(puntiDisponibili(completaCarriera(JSON.parse(JSON.stringify(c)))),guadagnati-4);
const alTetto = structuredClone(c);
alTetto.atleta.s.pot = 98;
assert.equal(assegnaPunti(alTetto,{pre:1,pot:2}),false);
assert.equal(alTetto.atleta.s.pre,c.atleta.s.pre,'nessuna spesa parziale sopra il tetto');
assert.ok(assegnaPunti(alTetto,{pot:1}));
assert.equal(alTetto.atleta.s.pot,99);
assert.equal(assegnaPunti(alTetto,{pot:1}),false);
const primaDeiPunti = structuredClone(c);
delete primaDeiPunti.atleta.puntiCrescita;
assert.equal(puntiDisponibili(completaCarriera(primaDeiPunti)),0,'vecchi livelli già investiti');
assert.deepEqual(primaDeiPunti.atleta.s,c.atleta.s);
assert.throws(()=>registraGara(c,{ tipo:'a1', id:prima.partita.id },{ golCasa:1, golOspite:0 }),/non disponibile/);

// ---------- 2027-28: cambio di club, Champions ridisegnata, Europei e Olimpiadi ----------
const seconda=c.qualificateChampions[1];
const incontriConclusi = gareStagione(c).map(({tipo,partita:p}) => ({
  tipo,id:p.id,casa:p.casa,ospite:p.ospite,golCasa:p.golCasa,golOspite:p.golOspite,
  ...(p.rigoriCasa != null ? { rigoriCasa:p.rigoriCasa, rigoriOspite:p.rigoriOspite } : {})
}));
nuovaStagione(c,{ club:seconda });
assert.equal(puntiDisponibili(c),guadagnati-4,'il saldo non speso resta anche cambiando club e stagione');
assert.deepEqual(c.storico[0].incontri, incontriConclusi);
const ritornoBrescia = c.competizioni.a1.partite.find(p => [p.casa,p.ospite].includes('BRE') && [p.casa,p.ospite].includes(seconda));
const { creaScalettaPregara } = await import('../src/telecronaca/pregara.js');
const datiPregara = {teams:[{codice:'BRE'},{codice:seconda}], carriera:JSON.parse(JSON.stringify(c)),
  competizione:'a1', partita:ritornoBrescia, settimana};
const daiSalvataggi = dati => creaScalettaPregara(dati).fatti.filter(f => f.tipo==='risultato' && f.fonte==='carriera' && f.stagione==='2026-27');
const reali = creaScalettaPregara(datiPregara).fatti.filter(f => f.tipo === 'risultato' && Array.isArray(f.fonte));
assert.ok(reali.every(f => f.data < '2026-09-01'), 'La stagione già giocata in carriera ha i propri risultati');
const ricordi = daiSalvataggi(datiPregara);
assert.ok(ricordi.length >= 2 && ricordi.every(f => [f.casa,f.ospite].includes('BRE') && [f.casa,f.ospite].includes(seconda)));
delete datiPregara.carriera.storico[0].incontri;
assert.deepEqual(daiSalvataggi(datiPregara), [], 'Un vecchio riepilogo senza referti non permette di ricostruire risultati');
assert.equal(c.anno,2027); assert.equal(c.stagione,2); assert.equal(c.atleta.eta,CARRIERA.eta+1); assert.equal(c.club,seconda);
assert.deepEqual(Object.keys(c.competizioni),['a1','champions','europei','olimpiadi'],'2027-28: A1, Champions, Europei e Olimpiadi');
const cl=c.competizioni.champions;
assert.equal(cl.partecipanti.length,16); assert.ok(c.qualificateChampions.every(k=>cl.partecipanti.includes(k)),'in Champions le prime due della A1');
assert.equal(cl.partecipanti.filter(k=>COMPETIZIONI.a1.codici.includes(k)).length,2,'due posti italiani');
for(const g of ['A','B','C','D']){ const q=cl.gruppi[g]; assert.equal(new Set(q.map(k=>nazioneClub[k])).size,4,`girone ${g}: club di nazioni diverse`); }
const gare=gareStagione(c), iEuropei=gare.findIndex(g=>g.tipo==='europei');
assert.ok(iEuropei>0&&gare.slice(0,iEuropei).some(g=>g.tipo==='a1'&&g.partita.turno===13)&&!gare.slice(0,iEuropei).some(g=>g.tipo==='a1'&&g.partita.turno===14),'Europei fra la 13ª e la 14ª giornata');
assert.ok(gare.findIndex(g=>g.tipo==='olimpiadi')>gare.findLastIndex(g=>g.tipo==='a1'||g.tipo==='champions'),'Olimpiadi dopo la stagione dei club');
// la stagione simulata: nessun voto e nessuna esperienza dalle gare
const xp=[c.atleta.livello,c.atleta.xp]; let simulate=0, esito=null;
while(prossimaPartita(c)){ const r=simulaGara(c); simulate++; assert.equal(r.partita.voto,null); esito=r.stagione||esito; }
assert.ok(esito&&c.statoStagione==='finita','stagione finita simulando');
assert.equal(totaliStagione(c).giocate,0); assert.equal(totaliStagione(c).simulate,simulate);
assert.ok(c.atleta.livello>xp[0]||c.atleta.xp>=xp[1],'l’esperienza non scende');
assert.equal(c.storico.length,2);
assert.ok(JSON.parse(JSON.stringify(c)).competizioni.a1.partite.length===c.competizioni.a1.partite.length,'lo stato è JSON');

// ---------- Olimpiadi ----------
const o=creaTorneo('olimpiadi','JPN',5), ospitata=creaTorneo('olimpiadi','ISR',5,{ ospite:'MLT' });
assert.ok(ospitata.partecipanti.length===12&&ospitata.partecipanti.includes('MLT')&&ospitata.partecipanti.includes('ISR'),'l’ospitante dell’anno entra sempre');
assert.ok(c.competizioni.olimpiadi.partecipanti.includes('USA'),'Los Angeles 2028: ospitano gli Stati Uniti');
assert.equal(o.partecipanti.length,12); assert.ok(o.partecipanti.includes('USA')&&o.partecipanti.includes('JPN'),'ospitante e nazionale dell’atleta');
assert.deepEqual(Object.values(o.gruppi).map(q=>q.length),[6,6],'due gironi da 6');
assert.equal(o.partite.filter(p=>p.fase==='gironi').length,30,'15 gare per girone');
let fasi=new Set(); while(prossimaTorneo(o)){ fasi.add(prossimaTorneo(o).fase); simulaProssima(o); }
assert.equal(o.faseAttiva,'concluso'); assert.equal(Object.keys(o.piazzamenti).length,12,'posti dal 1° al 12°');
assert.equal(classificaGirone(o,'A').length,6);

// ---------- carriera della v1.44 che continua nel club ----------
const vecchia={ versione:1, seed:9, nazionale:'HUN', stagione:2, statoStagione:'finita',
  atleta:{ id:'carriera-9', nome:'Gigi', cognome:'Porta', ruolo:0, mano:'D', num:1, eta:19, s:{ ...schedaAtleta(c).s }, xp:30, livello:4 },
  storico:[{ stagione:1, eta:18, nazionale:'HUN', posto:2, partite:5, gol:0, parate:40, voto:6.5, raggiunti:2, obiettivi:3, valutazione:58 }] };
const conv=convertiCarriera(vecchia,'PRO');
assert.equal(puntiDisponibili(conv),0,'nessun nuovo punto alla conversione v1');
conv.atleta.xp = CARRIERA.livello - 1;
const garaPortiere = prossimaPartita(conv);
const esitoPortiere = registraGara(conv, {tipo:garaPortiere.tipo, id:garaPortiere.partita.id}, {golCasa:9, golOspite:6, prestazione:{minuti:22, parate:7, subiti:3}});
assert.equal(esitoPortiere.puntiGuadagnati,2);
assert.equal(assegnaPunti(conv,{pre:1}),false,'il portiere ha le proprie caratteristiche');
assert.ok(assegnaPunti(conv,{rif:1,usc:1}));
assert.equal(puntiDisponibili(conv),0);
assert.equal(assegnaPunti(conv,{rif:1}),false);
assert.equal(conv.atleta.eta,20,'dopo una stagione v1 conclusa la conversione apre un anno nuovo');
assert.equal(convertiCarriera({...vecchia,statoStagione:'in_corso'},'PRO').atleta.eta,19);
assert.equal(conv.versione,2); assert.equal(conv.club,'PRO'); assert.equal(conv.stagione,3,'la numerazione delle stagioni continua');
assert.equal(conv.atleta.livello,vecchia.atleta.livello+1); assert.equal(conv.storico[0].soloNazionale,true); assert.equal(conv.obiettivi[0].id,'parate','portiere: obiettivo di parate');
assert.ok(prossimaPartita(conv),'si riparte con la A1');

console.log(`PASS carriera: ${RUOLI[4]} ${v0} → ${valutazione(c)}, 2026-27 con ${per.a1} gare di A1, ${per.champions} di Champions e ${per.mondiali} ai Mondiali (tre titoli), 2027-28 con ${seconda}, Europei e Olimpiadi simulati, conversione v1.44`);
