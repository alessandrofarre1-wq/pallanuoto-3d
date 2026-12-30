// CONVOCAZIONI DELLA CARRIERA (v2.66, Ale 29/12: «gestione della convocazione sia nella squadra che in nazionale»). Prima l'atleta creato
// giocava sempre da titolare e la nazionale lo chiamava sempre. Ora l'allenatore lo confronta con chi ha davvero nella rosa: titolare se è
// il migliore nel suo ruolo, in panchina se entra nella lista della gara (entra al 2° o al 3° tempo), altrimenti non è convocato.
// Il giudizio è la valutazione, più la forma (gli ultimi voti), più qualcosa per i giovani. Solo conti: lo stato è in carriera.js.
import { listaPartita, ovr, tutti } from './dati/rose.js';

export const CONVOCAZIONE=Object.freeze({
  gare:5,                                          // voti che fanno la forma
  forma:Object.freeze({ neutro:6.5, peso:3, massimo:5 }),      // un punto di voto sopra il 6,5 vale 3 punti di valutazione
  giovane:Object.freeze({ massimo:4, eta:19 }),    // +4 fino a 19 anni, poi un punto in meno all'anno
  // quanto il club aspetta chi è sotto il più debole della lista: 12 punti fino a 20 anni, 4 dai 26 in poi. In nazionale nessuna attesa.
  attesa:Object.freeze({ giovane:12, adulto:4, da:20, a:26 }),
  occasione:4,                                     // dopo 4 gare di fila fuori dalla lista del club arriva una gara in panchina
  vicino:5,                                        // riserva a meno di 5 punti dal titolare: entra al 2° tempo, altrimenti al 3°
});
const tra=(v,a,b)=>Math.max(a,Math.min(b,v));

/** Forma da -5 a +5 dagli ultimi voti (i più recenti in fondo); chi non è convocato torna piano verso lo zero. */
export function forma(voti){
  const C=CONVOCAZIONE, V=voti.slice(-C.gare);
  if(!V.length) return 0;
  const media=V.reduce((s,v)=>s+(v??C.forma.neutro),0)/V.length;
  return Math.round(tra((media-C.forma.neutro)*C.forma.peso,-C.forma.massimo,C.forma.massimo));
}
export const premioGiovane=eta=>{ const G=CONVOCAZIONE.giovane; return tra(G.massimo-(eta-G.eta),0,G.massimo); };
const attesaClub=eta=>{ const A=CONVOCAZIONE.attesa; return A.giovane+(A.adulto-A.giovane)*tra((eta-A.da)/(A.a-A.da),0,1); };

/** Il posto dell'atleta in una squadra vera: presenza ('titolare', 'panchina' o 'fuori'), tempo in cui entra, giudizio dell'allenatore e
 *  confronto con chi fa lo stesso ruolo. garantito: almeno in panchina (chi aveva già una carriera finisce la stagione com'era). */
export function postoInSquadra({ codice, id, ruolo, valutazione, eta, voti=[], club=true, garantito=false }){
  const C=CONVOCAZIONE, f=forma(voti), giovane=premioGiovane(eta), giudizio=valutazione+f+giovane;
  const compagni=tutti(codice).filter(g=>g.id!==id), lista=listaPartita(compagni);
  const titolare=lista[ruolo], valeTitolare=ovr(titolare.s,ruolo);
  const reparto=lista.slice(7).filter(g=>(g.ruolo===0)===(ruolo===0)), debole=reparto.length?Math.min(...reparto.map(g=>g.ovr)):0;
  const dentro=garantito||giudizio>=debole-(club?attesaClub(eta):0);
  const presenza=giudizio>=valeTitolare?'titolare':dentro?'panchina':'fuori';
  const rivali=[titolare,...compagni.filter(g=>g!==titolare&&g.ruolo===ruolo&&lista.includes(g))]
    .map(g=>({ nome:g.nome, vale:ovr(g.s,ruolo) })).sort((a,b)=>b.vale-a.vale).slice(0,3);
  const confronto=[...rivali,{ tu:true, vale:giudizio }].sort((a,b)=>b.vale-a.vale||Number(!!b.tu)-Number(!!a.tu));
  return { presenza, tempo:presenza==='titolare'?1:presenza==='panchina'?(giudizio>=valeTitolare-C.vicino?2:3):0, giudizio, forma:f, giovane, confronto };
}
/** Lista e formazione della gara con l'atleta (rosa vera, senza di lui): prende il posto del più debole del suo reparto in panchina. */
export function listaConAtleta(compagni,g,presenza){
  const L=listaPartita(compagni), sette=L.slice(0,7).map(x=>x.id);
  if(presenza==='titolare') sette[g.ruolo]=g.id;
  const debole=L.slice(7).filter(x=>(x.ruolo===0)===(g.ruolo===0)).sort((a,b)=>a.ovr-b.ovr)[0];
  return { lista:L.map(x=>x===debole?g.id:x.id), formazione:sette };
}
