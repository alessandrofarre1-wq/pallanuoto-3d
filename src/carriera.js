// CARRIERA DEL GIOCATORE (v1.44, Ale 20/12: «se volessi progettare un percorso di carriera nel gioco ... cominciamo a mettere su una
// versione base e poi ci costruiamo sopra»; scelte: carriera da giocatore, l'atleta da creare, il voto della partita, la crescita delle
// statistiche e gli obiettivi). v1.48, Ale: «chi fa la carriera sceglie un club e fa il campionato, la champions league e il mondiale o
// gli europei o le olimpiadi (queste ultime 3 dipende dall'anno)». La stagione va da settembre all'estate dell'anno dopo: Serie A1 con il
// club, Champions League se il club è qualificato, poi con la nazionale gli Europei a gennaio degli anni pari, i Mondiali d'estate negli
// anni dispari e le Olimpiadi nel 2028 e ogni quattro anni. Ogni competizione è un torneo di tornei.js; le gare si giocano o si simulano
// nell'ordine del calendario (settimana()). Lo stato contiene solo dati JSON e si salva come i tornei; le altre partite si simulano con
// il caso di ciascun torneo, mai con quello della partita. I numeri sono in CARRIERA (stime per il gioco, senza fonte numerica).
import dati from './dati/squadre.json';
import { profiloVisivo } from './aspetto.js';
import { LIMITI_ATLETA, campiModificabili, caratteristicheAtleta, interoAtleta } from './atleta-carriera.js';
import { CHIAVE, ovr } from './dati/rose.js';
import { COMPETIZIONI, OSPITI_OLIMPIADI, classificaGirone, creaTorneo, prossimaPartita as prossimaTorneo, registraPartita, simulaProssima } from './tornei.js';
import { votoPartita } from './voto.js';

export const CARRIERA=Object.freeze({
  annoInizio:2026,           // prima stagione 2026-27: le rose dei club sono di quella stagione (dati/club.json)
  eta:18,                    // età del primo anno
  // statistiche di partenza: le tre chiave del ruolo (CHIAVE in dati/rose.js) più alte, le altre basse (valutazione circa 56)
  partenza:Object.freeze({ chiave:62, resistenza:58, disciplina:60, altre:50 }),
  livello:500,               // punti esperienza per salire di livello (v1.48: 100 con 5 gare a stagione, ora una stagione ne ha 30-55)
  crescita:2,                // punti statistica a ogni livello, sulle statistiche chiave del ruolo a turno
  massimo:99,
  // esperienza: dal voto (sopra il 5), dai gol o dalle parate, dalla vittoria; bonus per ogni obiettivo raggiunto e per ogni trofeo
  esperienza:Object.freeze({ voto:25, gol:8, parata:2, vittoria:10, obiettivo:150, trofeo:200 }),
  champions:2,               // posti italiani in Champions dalla seconda stagione: le prime due della A1 appena finita
  obiettivi:Object.freeze({ gol:12, golCentro:10, parate:90, voto:6.5, postoA1:4 }),
});
// ordine delle competizioni nella stagione e chi gioca (club o nazionale)
export const COMPETIZIONI_CARRIERA=Object.freeze(['a1','champions','europei','mondiali','olimpiadi']);
const DEL_CLUB=new Set(['a1','champions']);
export const CLUB_CARRIERA=Object.freeze([...COMPETIZIONI.a1.codici]);

const STAT=['vel','res','pot','pre','pas','vis','dif','dis','frz','rif','pos','usc','rig'];
const forza=Object.fromEntries(dati.squadre.map(s=>[s.codice,s.forza]));
const hash=s=>{ let h=2166136261; for(const c of String(s)){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; };
const completata=p=>Number.isInteger(p.golCasa)&&Number.isInteger(p.golOspite);
export const stagioneTesto=anno=>`${anno}-${String((anno+1)%100).padStart(2,'0')}`;
export const squadraDi=(c,tipo)=>DEL_CLUB.has(tipo)?c.club:c.nazionale;

export function statistichePartenza(ruolo){
  const P=CARRIERA.partenza, s=Object.fromEntries(STAT.map(k=>[k,P.altre]));
  s.res=P.resistenza; s.dis=P.disciplina;
  for(const k of CHIAVE[ruolo]) s[k]=P.chiave;
  return s;
}

/** Impegni con la nazionale nella stagione che comincia a settembre di «anno»: Europei a gennaio dell'anno dopo se è pari (solo per
 *  le nazionali europee), d'estate Olimpiadi negli anni multipli di 4 e Mondiali negli anni dispari. */
export function impegniStagione(anno,nazionale){
  const fine=anno+1;
  return { europei:fine%2===0&&COMPETIZIONI.europei.codici.includes(nazionale), estate:fine%4===0?'olimpiadi':fine%2===1?'mondiali':null };
}
// Calendario della stagione in settimane da settembre: A1 giornate 1-13 (autunno), pausa per gli Europei (settimane 14-18), giornate
// 14-26, poi i play-off; Champions fra una giornata e l'altra, Final Four a fine stagione; Mondiali e Olimpiadi d'estate.
const ORDINE_FASI={ gironi:0, spareggi:1, seconda_fase:1, quarti:2, semifinali:3, finale:4, bronzo:4 };
export function settimana(tipo,p){
  if(tipo==='a1') return p.fase==='campionato'?(p.turno<=13?p.turno:p.turno+5):({playoff_quarti:32,playoff_semifinali:34,playoff_finale:36}[p.fase]??36)+(p.turno-1)*0.4;
  if(tipo==='champions') return p.fase==='gironi'?0.5+2*p.turno:p.fase==='quarti_gironi'?18.5+2*p.turno:p.fase==='semifinali'?38:38.5;
  return (tipo==='europei'?14:41)+(ORDINE_FASI[p.fase]??0)+(p.turno||1)*0.1;
}

function obiettivi(c){
  const r=c.atleta.ruolo, O=CARRIERA.obiettivi, gol=r===1?O.golCentro:O.gol;
  return [
    r===0 ? { id:'parate', testo:`Fai almeno ${O.parate} parate`, soglia:O.parate } : { id:'gol', testo:`Segna almeno ${gol} gol`, soglia:gol },
    { id:'voto', testo:'Chiudi con un voto medio di almeno 6,5', soglia:O.voto },
    { id:'posto', testo:`Arriva tra le prime ${O.postoA1} della Serie A1`, soglia:O.postoA1 },
  ];
}
// Champions dalla seconda stagione: i 16 club veri con i due posti italiani alle prime due della A1 appena finita
function partecipantiChampions(qualificate){
  const italiane=COMPETIZIONI.champions.codici.filter(k=>COMPETIZIONI.a1.codici.includes(k));
  const altre=COMPETIZIONI.champions.codici.filter(k=>!italiane.includes(k));
  return [...altre,...qualificate.slice(0,CARRIERA.champions)];
}
function apriStagione(c){
  const seme=k=>hash(`${c.seed}:${c.anno}:${k}`), imp=impegniStagione(c.anno,c.nazionale);
  const comp={ a1:creaTorneo('a1',c.club,seme('a1')) };
  const partecipanti=c.qualificateChampions?.length?partecipantiChampions(c.qualificateChampions):null;
  if((partecipanti||COMPETIZIONI.champions.codici).includes(c.club))
    comp.champions=creaTorneo('champions',c.club,seme('champions'),partecipanti?{partecipanti}:{});
  if(imp.europei) comp.europei=creaTorneo('europei',c.nazionale,seme('europei'));
  if(imp.estate) comp[imp.estate]=creaTorneo(imp.estate,c.nazionale,seme(imp.estate),imp.estate==='olimpiadi'?{ ospite:OSPITI_OLIMPIADI[c.anno+1]??null }:{});
  c.competizioni=comp; c.obiettivi=obiettivi(c); c.statoStagione='in_corso'; c.esitoStagione=null;
}

const semeCarriera=seme=>Number.isFinite(seme)?seme>>>0:hash(seme);

/** La bozza è indipendente dal salvataggio: chi chiude l'editor non modifica l'atleta. */
export function bozzaAtleta(c=null,seme=Date.now()){
  const seed=c?.seed??semeCarriera(seme);
  const a=c?.atleta??{ id:`carriera-${seed.toString(36)}`, nome:'', cognome:'', ruolo:4, mano:'D', num:9, eta:CARRIERA.eta };
  const nazionale=c?.nazionale??'ITA';
  return { seed, id:a.id, nome:a.nome, cognome:a.cognome, ruolo:a.ruolo, mano:a.mano, numero:a.num,
    eta:a.eta, nazionale, club:c?.club??'PRO', ...(a.s?{s:{...a.s}}:{}), ...caratteristicheAtleta({...a,nazione:nazionale,carriera:true},!!c&&a.altezza==null&&a.peso==null) };
}

function atletaDaBozza(b,seed){
  const ruolo=interoAtleta(b.ruolo,[0,6],0);
  const base=bozzaAtleta(null,seed);
  base.numero=ruolo===0?13:9;
  return { id:base.id, ...campiModificabili(b,base), ruolo, eta:interoAtleta(b.eta,LIMITI_ATLETA.eta,CARRIERA.eta),
    s:statistichePartenza(ruolo), xp:0, livello:1 };
}

/** Genera il modello dalla stessa scheda di una gara, senza creare o simulare i tornei per ogni cambio. */
export function schedaAnteprimaAtleta(b){
  const a=atletaDaBozza(b,semeCarriera(b.seed));
  a.id=b.id??a.id;
  if(b.s){ a.s={...b.s}; a.eta=b.eta; }
  return schedaAtleta({atleta:a,nazionale:b.nazionale});
}

/** Crea la carriera con club e nazionale scelti indipendentemente. */
export function creaCarriera(b,seme=b.seed??Date.now()){
  const {nazionale,club}=b;
  if(forza[nazionale]==null) throw new Error('Nazionale sconosciuta');
  if(!CLUB_CARRIERA.includes(club)) throw new Error('Club sconosciuto');
  const seed=semeCarriera(seme);
  const c={ versione:2, seed, nazionale, club, anno:CARRIERA.annoInizio, stagione:1,
    atleta:atletaDaBozza(b,seed), storico:[], bacheca:[], qualificateChampions:null };
  apriStagione(c);
  return c;
}

/** Mantiene storico, esperienza, ruolo, tornei e squadre della stagione in corso. */
export function aggiornaAtleta(c,b){
  Object.assign(c.atleta,campiModificabili(b,bozzaAtleta(c)));
  return c;
}
/** Una carriera della v1.44 (solo nazionale) continua nel club scelto: atleta, livello e stagioni passate restano. */
export function convertiCarriera(vecchia,club,seme=vecchia?.seed??Date.now()){
  if(!CLUB_CARRIERA.includes(club)) throw new Error('Club sconosciuto');
  const c={ versione:2, seed:(seme>>>0)||1, nazionale:vecchia.nazionale, club, anno:CARRIERA.annoInizio, stagione:(vecchia.stagione|0)+(vecchia.statoStagione==='finita'?1:0)||1,
    atleta:{ ...vecchia.atleta, eta:vecchia.atleta.eta+(vecchia.statoStagione==='finita'?1:0), s:{ ...vecchia.atleta.s } }, storico:(vecchia.storico||[]).map(s=>({ ...s, soloNazionale:true })), bacheca:[], qualificateChampions:null };
  apriStagione(c);
  return c;
}

export const valutazione=c=>ovr(c.atleta.s,c.atleta.ruolo);

/** La scheda dell'atleta nel formato delle rose (dati/rose.js), per metterlo nella lista del club o della nazionale. */
export function schedaAtleta(c){
  const a=c.atleta;
  const g={ id:a.id, num:a.num, numDb:a.num, nazione:c.nazionale, eta:a.eta, nome:a.cognome, nomeIntero:`${a.nome} ${a.cognome}`, nomeCompleto:`${a.cognome.toUpperCase()} ${a.nome}`,
    ruolo:a.ruolo, ruoli:[a.ruolo], mano:a.mano, s:{...a.s}, ovr:valutazione(c), carriera:true, inRosa13:true, convocazioni:['wc2026_finals'] };
  if(a.altezza!=null) g.altezza=a.altezza;
  if(a.peso!=null) g.peso=a.peso;
  if(a.aspetto){
    g.aspetto={...a.aspetto};
    if(a.aspetto.tatuaggi) g.aspetto.tatuaggi={...a.aspetto.tatuaggi};
    if(a.aspetto.morfologiaOrigine) g.aspetto.morfologiaOrigine={...a.aspetto.morfologiaOrigine};
  }
  g.profilo=profiloVisivo(g,c.nazionale);
  return g;
}

/** Prossima gara dell'atleta, la prima nel calendario fra le competizioni ancora aperte: { tipo, partita, settimana, squadra }. */
export function prossimaPartita(c){
  if(c.statoStagione!=='in_corso') return null;
  let migliore=null;
  for(const tipo of COMPETIZIONI_CARRIERA){
    const t=c.competizioni[tipo]; if(!t) continue;
    const p=prossimaTorneo(t); if(!p) continue;
    const s=settimana(tipo,p);
    if(!migliore||s<migliore.settimana) migliore={ tipo, partita:p, settimana:s, squadra:squadraDi(c,tipo) };
  }
  return migliore;
}
/** Tutte le gare dell'atleta già in calendario (giocate, simulate o da giocare), in ordine di settimana. */
export function gareStagione(c){
  const tutte=[];
  for(const tipo of COMPETIZIONI_CARRIERA){
    const t=c.competizioni[tipo]; if(!t) continue;
    const k=squadraDi(c,tipo);
    for(const p of t.partite) if((p.casa===k||p.ospite===k)&&p.fase!=='piazzamenti') tutte.push({ tipo, partita:p, settimana:settimana(tipo,p) });
  }
  return tutte.sort((a,b)=>a.settimana-b.settimana);
}
export const classificaA1=c=>classificaGirone(c.competizioni.a1,'A1');

function cresci(c,punti,crescite){
  const a=c.atleta, chiave=CHIAVE[a.ruolo];
  for(let i=0;i<punti;i++){
    const k=chiave[(a.giroCrescita=(a.giroCrescita||0)+1)%chiave.length];
    if(a.s[k]>=CARRIERA.massimo) continue;
    const prima=a.s[k]; a.s[k]++;
    const g=crescite.find(x=>x.stat===k); if(g) g.a=a.s[k]; else crescite.push({ stat:k, da:prima, a:a.s[k] });
  }
}
function guadagna(c,xp,crescite){
  const a=c.atleta; a.xp+=xp;
  while(a.xp>=CARRIERA.livello){ a.xp-=CARRIERA.livello; a.livello++; cresci(c,CARRIERA.crescita,crescite); }
}
export function totaliStagione(c){
  const mie=gareStagione(c).map(g=>g.partita).filter(completata);
  const somma=k=>mie.reduce((s,p)=>s+(p.prestazione?.[k]||0),0), voti=mie.filter(p=>p.voto!=null).map(p=>p.voto);
  return { partite:mie.length, giocate:voti.length, simulate:mie.filter(p=>p.simulata).length, gol:somma('gol'), tiri:somma('tiri'), parate:somma('parate'),
    voto:voti.length?voti.reduce((x,y)=>x+y,0)/voti.length:null };
}
// posto in A1: quello finale a stagione conclusa, altrimenti quello attuale della stagione regolare
const postoA1=c=>c.competizioni.a1.piazzamenti?.[c.club]??(classificaA1(c).findIndex(r=>r.codice===c.club)+1);
export function progressoObiettivo(c,o){
  const T=totaliStagione(c);
  if(o.id==='gol') return { valore:T.gol, ok:T.gol>=o.soglia };
  if(o.id==='parate') return { valore:T.parate, ok:T.parate>=o.soglia };
  if(o.id==='voto') return { valore:T.voto, ok:T.voto!=null&&T.voto>=o.soglia };
  const posto=postoA1(c);
  return { valore:posto, ok:c.competizioni.a1.faseAttiva==='concluso'&&posto<=o.soglia };
}
/** Com'è andata ogni competizione della stagione per la squadra dell'atleta: posto, medaglia, titolo. */
export function esitiCompetizioni(c){
  return COMPETIZIONI_CARRIERA.filter(k=>c.competizioni[k]).map(tipo=>{
    const t=c.competizioni[tipo], k=squadraDi(c,tipo), posto=t.piazzamenti?.[k]??null;
    return { tipo, nome:COMPETIZIONI[tipo].nome, squadra:k, concluso:t.faseAttiva==='concluso', posto, medaglia:DEL_CLUB.has(tipo)?null:t.medaglia,
      titolo:posto===1?(tipo==='a1'?'Scudetto':DEL_CLUB.has(tipo)?COMPETIZIONI[tipo].nome:`Oro · ${COMPETIZIONI[tipo].nome}`):null, fase:t.fase };
  });
}
// a stagione finita: obiettivi e trofei danno esperienza, la stagione va nello storico e i trofei in bacheca
function controllaFine(c,crescite){
  if(prossimaPartita(c)) return null;
  c.statoStagione='finita';
  const E=CARRIERA.esperienza, esiti=esitiCompetizioni(c), raggiunti=c.obiettivi.filter(o=>progressoObiettivo(c,o).ok).map(o=>o.id);
  const trofei=esiti.filter(e=>e.titolo||e.medaglia).map(e=>({ anno:c.anno, stagione:stagioneTesto(c.anno), tipo:e.tipo, squadra:e.squadra, titolo:e.titolo||`Medaglia di ${e.medaglia} · ${e.nome}`, medaglia:e.medaglia||'oro' }));
  const bonus=raggiunti.length*E.obiettivo+trofei.filter(x=>x.medaglia==='oro').length*E.trofeo;
  guadagna(c,bonus,crescite);
  const T=totaliStagione(c), a1=c.competizioni.a1;
  c.qualificateChampions=Object.entries(a1.piazzamenti||{}).sort((x,y)=>x[1]-y[1]).slice(0,CARRIERA.champions).map(([k])=>k);
  c.esitoStagione={ esiti, raggiunti, bonus, trofei };
  c.bacheca.push(...trofei);
  c.storico.push({ stagione:c.stagione, anno:c.anno, eta:c.atleta.eta, club:c.club, nazionale:c.nazionale,
    esiti:esiti.map(e=>({ tipo:e.tipo, posto:e.posto, medaglia:e.medaglia })), partite:T.partite, giocate:T.giocate, gol:T.gol, parate:T.parate, voto:T.voto,
    raggiunti:raggiunti.length, obiettivi:c.obiettivi.length, valutazione:valutazione(c) });
  return c.esitoStagione;
}
function garaDisponibile(c,tipo,id){
  const m=prossimaPartita(c);
  if(!m||m.tipo!==tipo||m.partita.id!==id) throw new Error('Partita non disponibile');
  return m;
}

// quello che conta nel voto (voto.js), dal tabellino personale (pagelle.js, v1.67)
const VOCI=['gol','tiri','falli','parate','subiti','assist','recuperi','muri','conquistate','perse','falliAttacco'];
/** Registra la gara giocata: risultato (rigori se pari) e prestazione dell'atleta (gol, tiri, falli, minuti, parate, subiti, assist...).
 *  Restituisce il resoconto: voto, esperienza, statistiche cresciute e, all'ultima gara, l'esito della stagione. */
export function registraGara(c,{tipo,id},{golCasa,golOspite,rigoriCasa=null,rigoriOspite=null,prestazione}){
  const m=garaDisponibile(c,tipo,id), p=m.partita, t=c.competizioni[tipo], k=m.squadra;
  registraPartita(t,id,{ golCasa,golOspite,rigoriCasa,rigoriOspite });
  const inCasa=p.casa===k, nostri=inCasa?golCasa:golOspite, loro=inCasa?golOspite:golCasa;
  const esito=Math.sign(nostri-loro)||Math.sign((inCasa?rigoriCasa-rigoriOspite:rigoriOspite-rigoriCasa)||0);
  const pr={ minuti:+(prestazione?.minuti||0), durata:prestazione?.durata|0 };
  for(const v of VOCI) pr[v]=prestazione?.[v]|0;
  p.prestazione=pr; p.voto=votoPartita(pr,esito,c.atleta.ruolo);
  const E=CARRIERA.esperienza, crescite=[];
  const xp=p.voto==null?0:Math.max(0,Math.round((p.voto-5)*E.voto))+(c.atleta.ruolo===0?E.parata*pr.parate:E.gol*pr.gol)+(esito>0?E.vittoria:0);
  p.xp=xp; guadagna(c,xp,crescite);
  const stagione=controllaFine(c,crescite);
  return { voto:p.voto, xp, crescite, livello:c.atleta.livello, stagione };
}
/** Simula la prossima gara (l'atleta resta senza voto e senza esperienza); a stagione finita restituisce anche l'esito. */
export function simulaGara(c){
  const m=prossimaPartita(c); if(!m) return null;
  simulaProssima(c.competizioni[m.tipo]); m.partita.voto=null;
  const crescite=[], stagione=controllaFine(c,crescite);
  return { tipo:m.tipo, partita:m.partita, crescite, stagione };
}

/** Passa alla stagione successiva (solo a stagione finita): un anno in più, nuovi calendari; con {club} l'atleta cambia squadra. */
export function nuovaStagione(c,{club=c.club}={}){
  if(c.statoStagione!=='finita') throw new Error('La stagione non è finita');
  if(!CLUB_CARRIERA.includes(club)) throw new Error('Club sconosciuto');
  // Prima che il nuovo calendario sostituisca quello concluso conserviamo i
  // referti del club e della nazionale. Vale anche per una vecchia carriera
  // salvata a stagione finita che ha ancora il calendario sul dispositivo.
  const stagione = c.storico.find(s => s.anno === c.anno && s.stagione === c.stagione);
  if (stagione) {
    stagione.incontri = gareStagione(c).filter(g => completata(g.partita)).map(({ tipo, partita }) => {
      const { id, casa, ospite, golCasa, golOspite, rigoriCasa, rigoriOspite } = partita;
      return { tipo, id, casa, ospite, golCasa, golOspite, ...(rigoriCasa != null ? { rigoriCasa, rigoriOspite } : {}) };
    });
  }
  c.club=club; c.anno++; c.stagione++; c.atleta.eta++; apriStagione(c);
  return c;
}
