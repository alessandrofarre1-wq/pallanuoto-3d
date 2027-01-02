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
import { CONVOCAZIONE, postoInSquadra } from './convocazione.js';
import { casoDa, infortunioDopoGara, settimaneMancanti } from './infortuni.js';
import { offerteEstate, piuPreziosi, stipendio, valoreGiocatore, vociValore } from './mercato.js';
import { COMPETIZIONI, OSPITI_OLIMPIADI, classificaGirone, creaTorneo, prossimaPartita as prossimaTorneo, registraPartita, simulaProssima } from './tornei.js';
import { votoPartita } from './voto.js';

export const CARRIERA=Object.freeze({
  annoInizio:2026,           // prima stagione 2026-27: le rose dei club sono di quella stagione (dati/club.json)
  eta:18,                    // età del primo anno
  // statistiche di partenza: le tre chiave del ruolo (CHIAVE in dati/rose.js) più alte, le altre basse (valutazione circa 56)
  partenza:Object.freeze({ chiave:62, resistenza:58, disciplina:60, altre:50 }),
  // chi comincia più grande parte più forte: fino a +10 a 26 anni, e dai 33 perde qualcosa ogni anno (v2.66)
  partenzaEta:Object.freeze({ da:18, anno:1.25, massimo:10, calo:33, caloAnno:0.8 }),
  livello:500,               // punti esperienza per salire di livello (v1.48: 100 con 5 gare a stagione, ora una stagione ne ha 30-55)
  crescita:2,                // punti da assegnare alle caratteristiche del proprio ruolo per ogni livello guadagnato
  massimo:99,
  // esperienza: dal voto (sopra il 5), dai gol o dalle parate, dalla vittoria; bonus per ogni obiettivo raggiunto e per ogni trofeo
  esperienza:Object.freeze({ voto:25, gol:8, parata:2, vittoria:10, obiettivo:150, trofeo:200, allenamento:20 }),      // allenamento: gara vista da fuori (v2.66)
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

export function statistichePartenza(ruolo,eta=CARRIERA.eta){
  const P=CARRIERA.partenza, E=CARRIERA.partenzaEta, s=Object.fromEntries(STAT.map(k=>[k,P.altre]));
  s.res=P.resistenza; s.dis=P.disciplina;
  for(const k of CHIAVE[ruolo]) s[k]=P.chiave;
  const piu=Math.round(Math.min(E.massimo,Math.max(0,eta-E.da)*E.anno)-Math.max(0,eta-E.calo)*E.caloAnno);
  for(const k of STAT) s[k]=Math.max(40,s[k]+piu);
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
  c.chiamate={}; c.infortunio=null; c.infortuni=[]; c.rientroAnticipato=null; c.notizieDa=0;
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
  const eta=interoAtleta(b.eta,LIMITI_ATLETA.eta,CARRIERA.eta);
  return { id:base.id, ...campiModificabili(b,base), ruolo, eta, s:statistichePartenza(ruolo,eta), xp:0, livello:1, puntiCrescita:0 };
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
  apriStagione(c); c.contratto=contrattoNuovo(c); c.trasferimenti=[];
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
  apriStagione(c); c.contratto=contrattoNuovo(c); c.trasferimenti=[];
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
// ---------- convocazioni e infortuni (v2.66) ----------
/** Una carriera salvata prima della v2.66 finisce la stagione com'era: almeno in panchina nel club e sempre in nazionale. */
export function completaCarriera(c){
  if(c?.atleta && c.atleta.puntiCrescita == null) c.atleta.puntiCrescita = 0;
  if(c?.versione===2&&!c.chiamate) Object.assign(c,{ chiamate:{}, infortunio:null, infortuni:[], rientroAnticipato:null, garantito:c.anno });
  if(c?.versione===2&&!c.contratto) Object.assign(c,{ contratto:contrattoNuovo(c,1), trasferimenti:[] });      // v2.68: chi c'era già è in scadenza d'estate
  return c;
}
// gli ultimi voti per la forma: chi non è convocato o è fermo conta come un 6,5, le gare simulate per scelta non contano
export const votiRecenti=c=>gareStagione(c).filter(g=>completata(g.partita)&&(g.partita.voto!=null||['fuori','infortunato'].includes(g.partita.presenza))).map(g=>g.partita.voto);
/** Il posto nel club (o nella nazionale) indipendente dalla gara: serve anche per scegliere il club. */
export function postoIn(c,codice,{ club=true, garantito=false }={}){
  return postoInSquadra({ codice, id:c.atleta.id, ruolo:c.atleta.ruolo, valutazione:valutazione(c), eta:c.atleta.eta, voti:c.competizioni?votiRecenti(c):[], club, garantito });
}
function fuoriDiFila(c){
  const G=gareStagione(c).filter(g=>DEL_CLUB.has(g.tipo)&&completata(g.partita)); let n=0;
  while(n<G.length&&G[G.length-1-n].partita.presenza==='fuori') n++;
  return n;
}
/** Come arriva l'atleta alla gara: titolare, panchina (entra al 2° o 3° tempo), fuori o infortunato. In nazionale si decide alla prima
 *  gara del torneo e vale fino alla fine. */
export function statoGara(c,m=prossimaPartita(c)){
  if(!m) return null;
  const nazionale=!DEL_CLUB.has(m.tipo), garantito=c.garantito===c.anno, mancano=settimaneMancanti(c.infortunio,m.settimana), scelta=c.chiamate[m.tipo];
  const posto=postoIn(c,m.squadra,{ club:!nazionale, garantito:garantito||scelta==='si'||!nazionale&&fuoriDiFila(c)>=CONVOCAZIONE.occasione });
  if(nazionale&&scelta!=='si'&&(scelta==='no'||posto.presenza==='fuori'||mancano>1)) return { ...posto, presenza:'fuori', tempo:0, mancano };
  return mancano?{ ...posto, presenza:'infortunato', tempo:0, mancano }:{ ...posto, mancano:0 };
}
export const inGara=stato=>stato?.presenza==='titolare'||stato?.presenza==='panchina';
function segnaPresenza(c,m){
  const stato=statoGara(c,m); m.partita.presenza=stato.presenza;
  if(!DEL_CLUB.has(m.tipo)&&!c.chiamate[m.tipo]) c.chiamate[m.tipo]=stato.presenza==='fuori'?'no':'si';
  if(c.infortunio&&!stato.mancano) c.infortunio=null;
  return stato;
}
function controllaInfortunio(c,m){
  const inf=infortunioDopoGara(casoDa(`${c.seed}:${c.anno}:${m.tipo}:${m.partita.id}:infortunio`),{ eta:c.atleta.eta, settimana:m.settimana, prima:c.rientroAnticipato });
  c.rientroAnticipato=null; if(!inf) return null;
  c.infortunio=inf; c.infortuni.push({ nome:inf.nome, settimane:inf.settimane, da:inf.da, ...(inf.ricaduta?{ ricaduta:true }:{}) }); m.partita.infortunio=inf.tipo;
  return inf;
}
/** Nell'ultima settimana di stop si può rientrare subito, con il rischio di una ricaduta. */
export function puoRientrare(c,m=prossimaPartita(c)){ return !!(m&&c.infortunio&&c.infortunio.settimane>1&&!c.infortunio.ricaduta&&settimaneMancanti(c.infortunio,m.settimana)===1&&statoGara(c,m).presenza==='infortunato'); }
export function rientraSubito(c){ if(!puoRientrare(c)) return false; c.rientroAnticipato=c.infortunio; c.infortunio=null; return true; }
/** Simula le gare senza l'atleta fino alla prima in cui può giocare (o alla fine della stagione). */
export function saltaAlRientro(c){
  let gare=0, ultima=null; const da=prossimaPartita(c)?.settimana, saldo=puntiDisponibili(c);
  while(prossimaPartita(c)&&!inGara(statoGara(c))){ ultima=simulaGara(c); gare++; }
  if(gare) c.notizieDa=da;      // le notizie di tutte le gare saltate arrivano insieme (v2.79)
  return gare?{ ...ultima, gare, puntiGuadagnati:puntiDisponibili(c)-saldo }:null;
}
// ---------- valore e contratto (v2.68) ----------
/** Contratto: stipendio a stagione e anno dell'estate in cui finisce. */
function contrattoNuovo(c,anni=2){ return { stipendio:stipendio(valutazione(c),postoIn(c,c.club).presenza,c.club,CLUB_CARRIERA), fino:c.anno+anni }; }
/** Anni di contratto che restano: durante la stagione conta anche quella in corso. */
export const anniContratto=c=>Math.max(0,c.contratto.fino-c.anno-(c.statoStagione==='finita'?1:0));
/** I dati dell'atleta per la formula del valore (valore.js): la stagione in corso, più metà di quella passata finché le gare sono poche. */
export function datiValore(c){
  const a=c.atleta, finita=c.statoStagione==='finita', T=totaliStagione(c), passata=c.storico.at(finita?-2:-1), giocate=T.giocate, peso=passata?.giocate?passata.giocate*.5:0;
  const prod=x=>a.ruolo===0?x.parate:x.gol, voto=giocate+peso?((T.voto||0)*giocate+(passata?.voto||0)*peso)/(giocate+peso):null;
  const mie=gareStagione(c).map(g=>g.partita).filter(completata), convocabili=mie.filter(p=>p.voto!=null||p.presenza==='fuori').length;
  return { ovr:valutazione(c), ruolo:a.ruolo, eta:a.eta, mano:a.mano, voto, giocate:giocate+peso, produzione:giocate+peso?(prod(T)||0)+(peso?(prod(passata)||0)*.5:0):null, convocabili:convocabili+peso,
    nazionale:Object.values(c.chiamate).includes('si')||!!passata?.nazionaleSi, medaglie:c.bacheca.filter(t=>t.tipo!=='a1'&&t.tipo!=='champions').length, titoli:c.bacheca.filter(t=>t.tipo==='a1'||t.tipo==='champions').length,
    contratto:anniContratto(c), settimaneFermo:c.infortuni.reduce((s,i)=>s+i.settimane,0) };
}
export const valoreAtleta=c=>valoreGiocatore(datiValore(c));
export const vociAtleta=c=>vociValore(datiValore(c));
export const listaPreziosi=(c,quanti)=>piuPreziosi(CLUB_CARRIERA,{ nome:c.atleta.cognome, club:c.club, valore:valoreAtleta(c) },quanti);
/** Mercato d'estate: le offerte dipendono solo dalla carriera, ricaricare non le cambia. */
export function offerteMercato(c){
  if(c.statoStagione!=='finita') return null;
  return offerteEstate({ id:c.atleta.id, ruolo:c.atleta.ruolo, eta:c.atleta.eta+1, ovr:valutazione(c), valore:valoreAtleta(c), anniRimasti:anniContratto(c), club:c.club },CLUB_CARRIERA,`${c.seed}:${c.anno}:mercato`);
}
/** Firma (o resta) e comincia la stagione nuova. */
export function firma(c,k){
  const M=offerteMercato(c), o=M?.resta?.club===k?M.resta:M?.offerte.find(x=>x.club===k);
  if(!o) throw new Error('Offerta non disponibile');
  return nuovaStagione(c,{ club:k, contratto:o.contratto?c.contratto:{ stipendio:o.stipendio, fino:c.anno+1+o.anni }, cartellino:o.cartellino });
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

const gruppiMovimento = { Tecnica:['pas','pre','pot'], Fisico:['vel','res','frz'], Tattica:['vis','dif','dis'] };
const gruppiPortiere = { Porta:['rif','pos','usc','rig'], Gioco:['pas','vis','dis'], Fisico:['res','frz'] };
export const gruppiCrescita = ruolo => ruolo === 0 ? gruppiPortiere : gruppiMovimento;

// I vecchi livelli hanno già aumentato le statistiche nel salvataggio.
export const puntiDisponibili = c => c.atleta.puntiCrescita ?? 0;

/** Conferma l'intera scelta oppure conserva sia il saldo sia tutte le caratteristiche. */
export function assegnaPunti(c, scelta) {
  if (!scelta || typeof scelta !== 'object' || Array.isArray(scelta)) return false;
  const atleta = c.atleta;
  const consentite = Object.values(gruppiCrescita(atleta.ruolo)).flat();
  const voci = Object.entries(scelta);
  let spesa = 0;
  for (const [stat, n] of voci) {
    if (!consentite.includes(stat) || !Number.isSafeInteger(n) || n <= 0 ||
        !Number.isInteger(atleta.s[stat]) || atleta.s[stat] + n > CARRIERA.massimo) return false;
    spesa += n;
  }
  const saldo = puntiDisponibili(c);
  if (!spesa || spesa > saldo) return false;
  for (const [stat, n] of voci) atleta.s[stat] += n;
  atleta.puntiCrescita = saldo - spesa;
  atleta.ultimaCrescita = Object.fromEntries(voci);
  return true;
}

function guadagna(c, xp) {
  const a = c.atleta;
  a.xp += xp;
  const livelli = Math.floor(a.xp / CARRIERA.livello);
  if (!livelli) return;
  a.xp -= livelli * CARRIERA.livello;
  a.livello += livelli;
  a.puntiCrescita = puntiDisponibili(c) + livelli * CARRIERA.crescita;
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
    return { tipo, nome:COMPETIZIONI[tipo].nome, squadra:k, escluso:c.chiamate?.[tipo]==='no', concluso:t.faseAttiva==='concluso', posto, medaglia:DEL_CLUB.has(tipo)?null:t.medaglia,
      titolo:posto===1?(tipo==='a1'?'Scudetto':DEL_CLUB.has(tipo)?COMPETIZIONI[tipo].nome:`Oro · ${COMPETIZIONI[tipo].nome}`):null, fase:t.fase };
  });
}
// a stagione finita: obiettivi e trofei danno esperienza, la stagione va nello storico e i trofei in bacheca
function controllaFine(c){
  if(prossimaPartita(c)) return null;
  c.statoStagione='finita';
  const E=CARRIERA.esperienza, esiti=esitiCompetizioni(c), raggiunti=c.obiettivi.filter(o=>progressoObiettivo(c,o).ok).map(o=>o.id);
  const trofei=esiti.filter(e=>!e.escluso&&(e.titolo||e.medaglia)).map(e=>({ anno:c.anno, stagione:stagioneTesto(c.anno), tipo:e.tipo, squadra:e.squadra, titolo:e.titolo||`Medaglia di ${e.medaglia} · ${e.nome}`, medaglia:e.medaglia||'oro' }));
  const bonus=raggiunti.length*E.obiettivo+trofei.filter(x=>x.medaglia==='oro').length*E.trofeo;
  guadagna(c,bonus);
  const T=totaliStagione(c), a1=c.competizioni.a1;
  c.qualificateChampions=Object.entries(a1.piazzamenti||{}).sort((x,y)=>x[1]-y[1]).slice(0,CARRIERA.champions).map(([k])=>k);
  c.esitoStagione={ esiti, raggiunti, bonus, trofei };
  c.bacheca.push(...trofei);
  c.storico.push({ stagione:c.stagione, anno:c.anno, eta:c.atleta.eta, club:c.club, nazionale:c.nazionale,
    esiti:esiti.map(e=>({ tipo:e.tipo, posto:e.posto, medaglia:e.medaglia })), partite:T.partite, giocate:T.giocate, gol:T.gol, parate:T.parate, voto:T.voto,
    raggiunti:raggiunti.length, obiettivi:c.obiettivi.length, valutazione:valutazione(c), nazionaleSi:Object.values(c.chiamate).includes('si') });
  c.storico.at(-1).valore=valoreAtleta(c);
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
 *  Restituisce il resoconto: voto, esperienza, punti da assegnare e, all'ultima gara, l'esito della stagione. */
export function registraGara(c,{tipo,id},{golCasa,golOspite,rigoriCasa=null,rigoriOspite=null,prestazione}){
  const m=garaDisponibile(c,tipo,id), p=m.partita, t=c.competizioni[tipo], k=m.squadra;
  c.notizieDa=m.settimana; segnaPresenza(c,m);      // notizieDa: da qui le notizie sono nuove (notizie-carriera.js, v2.79)
  registraPartita(t,id,{ golCasa,golOspite,rigoriCasa,rigoriOspite });
  const inCasa=p.casa===k, nostri=inCasa?golCasa:golOspite, loro=inCasa?golOspite:golCasa;
  const esito=Math.sign(nostri-loro)||Math.sign((inCasa?rigoriCasa-rigoriOspite:rigoriOspite-rigoriCasa)||0);
  const pr={ minuti:+(prestazione?.minuti||0), durata:prestazione?.durata|0 };
  for(const v of VOCI) pr[v]=prestazione?.[v]|0;
  p.prestazione=pr; p.voto=votoPartita(pr,esito,c.atleta.ruolo);
  const E=CARRIERA.esperienza, saldo=puntiDisponibili(c);
  const xp=p.voto==null?0:Math.max(0,Math.round((p.voto-5)*E.voto))+(c.atleta.ruolo===0?E.parata*pr.parate:E.gol*pr.gol)+(esito>0?E.vittoria:0);
  p.xp=xp; guadagna(c,xp);
  const infortunio=controllaInfortunio(c,m), stagione=controllaFine(c);
  return { voto:p.voto, xp, crescite:[], puntiGuadagnati:puntiDisponibili(c)-saldo, livello:c.atleta.livello, stagione, infortunio };
}
/** Simula la prossima gara (l'atleta resta senza voto; se non è convocato dal club si allena); a stagione finita restituisce anche l'esito. */
export function simulaGara(c){
  const m=prossimaPartita(c); if(!m) return null;
  c.notizieDa=m.settimana;
  const stato=segnaPresenza(c,m), saldo=puntiDisponibili(c);
  simulaProssima(c.competizioni[m.tipo]); m.partita.voto=null;
  if(stato.presenza==='fuori'&&DEL_CLUB.has(m.tipo)) guadagna(c,CARRIERA.esperienza.allenamento);
  const infortunio=inGara(stato)?controllaInfortunio(c,m):null, stagione=controllaFine(c);
  return { tipo:m.tipo, partita:m.partita, crescite:[], puntiGuadagnati:puntiDisponibili(c)-saldo, stagione, infortunio };
}

/** Passa alla stagione successiva (solo a stagione finita): un anno in più, nuovi calendari; con {club} l'atleta cambia squadra. */
export function nuovaStagione(c,{club=c.club,contratto=null,cartellino=0}={}){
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
  const da=c.club; c.club=club; c.anno++; c.stagione++; c.atleta.eta++; apriStagione(c);
  if(contratto) c.contratto=contratto; else if(club!==da||c.contratto.fino<=c.anno) c.contratto=contrattoNuovo(c);
  if(club!==da) c.trasferimenti.push({ anno:c.anno, da, a:club, cartellino });
  return c;
}
