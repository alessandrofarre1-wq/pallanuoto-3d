// IL VALORE DEI GIOCATORI (v2.68, Ale 30/12: «Scriviti un algoritmo per calcolare il valore che abbia diverse variabili: età, statistiche,
// voto delle partite e tutto quello che per te ha senso»). La pallanuoto non ha un listino pubblico: si parte da cifre vere trovate online
// (stipendi, un trasferimento pagato, uno richiesto) e dalla valutazione che quei giocatori hanno, o avrebbero, nel gioco. Da lì esce la curva
// di base (minimi quadrati sui logaritmi, npm run mercato); tutto il resto la moltiplica. Gli altri giocatori si calcolano con la stessa formula.
// Le cifre vengono dai riassunti dei risultati di ricerca, non dagli articoli interi: sono ordini di grandezza, non contratti.
export const CIFRE_VERE=Object.freeze([
  { chi:'Filip Filipović, da Partizan a Pro Recco: indennizzo pagato, allora un record', ovr:85, euro:100000, fonte:'waterpoloplanet.com/HTML_Srdjan_pages/sm04_European_Polo.html' },
  { chi:'Nikola Jakšić, capitano della Serbia: indennizzo chiesto dal Novi Beograd nel 2023', ovr:84, euro:150000, fonte:'danas.rs, intervista a Danilo Ikodinović sulla sospensione di Jakšić' },
  { chi:'Pro Recco, i più pagati: stipendio a stagione', ovr:85, euro:150000, fonte:'sport.888casino.it/blog/stipendi-pro-recco' },
  { chi:'Pro Recco, fascia media: stipendio a stagione', ovr:75, euro:100000, fonte:'sport.888casino.it/blog/stipendi-pro-recco' },
  { chi:'Pro Recco, giovani al debutto: stipendio a stagione', ovr:62, euro:20000, fonte:'sport.888casino.it/blog/stipendi-pro-recco' },
  { chi:'Pro Recco dopo l’uscita del finanziatore: stipendio più alto previsto', ovr:85, euro:120000, fonte:'total-waterpolo.com/who-could-leave-recco-and-where-could-they-go' },
  { chi:'Giocatori liberati dalla Pro Recco nel 2024: stipendio a stagione (100-150.000)', ovr:80, euro:125000, fonte:'ilbollettino.eu/2024/07/28/quanto-vale-business-pallanuoto' },
  { chi:'I migliori serbi, circa 2015: stipendio a stagione (150-200.000)', ovr:85, euro:175000, fonte:'telegraf.rs/sport/1697681' },
  { chi:'I migliori in Ungheria, circa 2013: stipendio a stagione, al massimo', ovr:85, euro:100000, fonte:'vesti-online.com/Sport/Vaterpolo/548114' },
  { chi:'Ferencváros 2023, i più pagati: 1-1,5 milioni di fiorini al mese', ovr:81, euro:39000, fonte:'penzcentrum.hu/karrier/20231031' },
  { chi:'Squadre in fondo alla Serie A1: 150.000 euro in tutto, circa 6.500 a giocatore', ovr:61, euro:6500, fonte:'ilbollettino.eu/2022/07/01/pallanuoto-il-gap-delle-sponsorizzazioni-affonda-le-societa' },
]);
export const VALORE=Object.freeze({
  base:Object.freeze({ a75:49000, passo:0.0995 }),        // euro a 75 di valutazione; ogni punto vale il 10% in più
  // età: chi è giovane ha tutta la carriera davanti, dai 29 in poi il valore scende. Il portiere dura due anni di più.
  eta:Object.freeze([[16,1.7],[18,1.65],[20,1.5],[22,1.35],[24,1.18],[26,1.05],[28,1],[30,.82],[32,.6],[34,.4],[36,.25],[38,.15],[41,.08]]),
  portiere:2,
  // stagione: ogni punto di voto sopra o sotto il 6,5 vale il 22%, per intero dopo una quindicina di gare giocate
  voto:Object.freeze({ neutro:6.5, peso:.22, gare:8, min:.6, max:1.5 }),
  // produzione: gol a gara (o parate) rispetto a quelli attesi nel ruolo, fino al 12%
  produzione:Object.freeze({ attesi:Object.freeze([9,1.2,1.2,1.2,1.4,1.4,.7]), peso:.12 }),
  presenze:Object.freeze({ min:.88, max:1.08 }),          // chi non gioca perde valore, chi gioca sempre ne guadagna un po'
  nazionale:Object.freeze({ chiamato:1.15, medaglia:.05, massimo:1.35 }),
  titoli:Object.freeze({ peso:.03, massimo:1.15 }),
  mancino:1.1,                                            // in acqua servono, e ce ne sono pochi
  contratto:Object.freeze([.7,.85,1,1.12,1.2]),           // anni che restano: chi è in scadenza costa meno
  infortuni:Object.freeze({ settimana:.02, massimo:.2 }),
});
const tra=(v,a,b)=>Math.max(a,Math.min(b,v));
export const valoreBase=ovr=>VALORE.base.a75*Math.exp(VALORE.base.passo*(ovr-75));
export function fattoreEta(eta,ruolo){
  if(eta==null) return 1;
  const T=VALORE.eta, x=ruolo===0&&eta>27?Math.max(27,eta-VALORE.portiere):eta;
  if(x<=T[0][0]) return T[0][1]; if(x>=T.at(-1)[0]) return T.at(-1)[1];
  const i=T.findIndex(([e])=>e>=x), [a,va]=T[i-1], [b,vb]=T[i];
  return va+(vb-va)*(x-a)/(b-a);
}
/** Arrotonda come si parla: 6.500, 38.000, 145.000. */
export const euroTondi=n=>{ const p=n<10000?500:n<100000?1000:5000; return Math.max(1000,Math.round(n/p)*p); };

/** Le voci che fanno il valore di un giocatore. Tutto è facoltativo tranne valutazione e ruolo: chi non ha un dato resta neutro. */
export function vociValore({ ovr, ruolo, eta=null, mano='D', voto=null, giocate=0, convocabili=0, produzione=null, nazionale=false, medaglie=0, titoli=0, contratto=2, settimaneFermo=0 }){
  const V=VALORE, peso=giocate/(giocate+V.voto.gare), voci=[];
  const voce=(id,nome,per)=>{ if(Math.abs(per-1)>.004) voci.push({ id, nome, per }); };
  voce('eta','Età',fattoreEta(eta,ruolo));
  if(voto!=null) voce('voto','Voti',tra(1+(voto-V.voto.neutro)*V.voto.peso*peso*1.5,V.voto.min,V.voto.max));
  if(produzione!=null&&giocate) voce('produzione',ruolo===0?'Parate':'Gol',1+V.produzione.peso*tra(produzione/giocate/V.produzione.attesi[ruolo]-1,-1,1)*peso);
  if(convocabili>=5) voce('presenze','Presenze',V.presenze.min+(V.presenze.max-V.presenze.min)*tra(giocate/convocabili,0,1));
  if(nazionale||medaglie) voce('nazionale','Nazionale',Math.min(V.nazionale.massimo,(nazionale?V.nazionale.chiamato:1)+medaglie*V.nazionale.medaglia));
  if(titoli) voce('titoli','Titoli',Math.min(V.titoli.massimo,1+titoli*V.titoli.peso));
  if(ruolo!==0&&mano==='S') voce('mancino','Mancino',V.mancino);
  voce('contratto','Contratto',V.contratto[tra(Math.round(contratto),0,V.contratto.length-1)]);
  if(settimaneFermo) voce('infortuni','Infortuni',1-Math.min(V.infortuni.massimo,settimaneFermo*V.infortuni.settimana));
  return { base:valoreBase(ovr), voci };
}
export function valoreGiocatore(dati){
  const { base, voci }=vociValore(dati);
  return euroTondi(voci.reduce((v,x)=>v*x.per,base));
}
/** Il valore di un giocatore vero della rosa: la valutazione, l'età se si conosce, la mano e la nazionale. */
export function valoreInRosa(g,data='2026-09-01'){
  const eta=g.nascita?Math.floor((Date.parse(data)-Date.parse(g.nascita))/(365.25*864e5)):g.eta??null;
  return valoreGiocatore({ ovr:g.ovr, ruolo:g.ruolo, eta, mano:g.mano, nazionale:!!g.convocazioni?.length&&!g.carriera });
}
