// IL MERCATO DELLA CARRIERA (v2.68, Ale 29/12: «per adesso il trade del giocatore in carriera può essere fatto solo con un'altra squadra del
// campionato italiano di A1»). Fra società italiane si cambia solo d'estate: chi ha già gareggiato in stagione non può passare a un'altra
// (circolare normativa FIN 2026-27, 2.7 e 2.12) e il vincolo dura quanto il contratto. A fine stagione arrivano le offerte dei club di A1 a cui
// l'atleta serve, con il posto che avrebbe oggi, gli anni e lo stipendio; se il contratto non è finito il club nuovo paga il suo valore.
// Budget: Pro Recco oltre 2 milioni a stagione, squadre in fondo circa 150.000 euro (ilbollettino.eu, 1/7/2022); gli altri in mezzo, secondo la forza.
import { tutti, ratingSquadra, squadra } from './dati/rose.js';
import { postoInSquadra } from './convocazione.js';
import { casoDa } from './infortuni.js';
import { euroTondi, valoreBase, valoreGiocatore, valoreInRosa, vociValore } from './valore.js';

export const MERCATO=Object.freeze({
  offerte:4,
  budget:Object.freeze({ minimo:150000, massimo:2000000 }),
  ricchezza:0.4,                 // lo stipendio cresce meno del budget: a Recco 1,8 volte la base, in fondo 0,6
  posto:Object.freeze({ titolare:1.1, panchina:.9 }),
  tetto:.12,                     // uno stipendio non supera il 12% del budget
  cartellino:.25,                // il club paga il valore dell'atleta se sta in un quarto del budget
  anni:Object.freeze({ giovane:3, adulto:2, veterano:1, finoA:23, da:33 }),
});
const forza=k=>squadra(k)?.forza??ratingSquadra(tutti(k));
/** Budget a stagione di un club di A1, dalla sua forza fra la più debole e la più forte del campionato. */
export function budgetClub(k,clubA1){
  const F=clubA1.map(forza), a=Math.min(...F), b=Math.max(...F), B=MERCATO.budget;
  return B.minimo*(B.massimo/B.minimo)**((forza(k)-a)/(b-a||1));
}
export function stipendio(ovr,presenza,k,clubA1){
  const M=MERCATO, budget=budgetClub(k,clubA1), medio=Math.sqrt(M.budget.minimo*M.budget.massimo);
  return euroTondi(Math.min(budget*M.tetto,valoreBase(ovr)*(budget/medio)**M.ricchezza*(M.posto[presenza]||M.posto.panchina)));
}
const anniOfferti=eta=>{ const A=MERCATO.anni; return eta<=A.finoA?A.giovane:eta>=A.da?A.veterano:A.adulto; };

/** Le offerte dell'estate. a: { id, ruolo, eta (quella della prossima stagione), ovr, valore, anniRimasti, club }.
 *  resta: il proprio club (contratto ancora valido o rinnovo; null se non rinnova). offerte: gli altri, dal più ricco. */
export function offerteEstate(a,clubA1,seme){
  const M=MERCATO, posto=k=>postoInSquadra({ codice:k, id:a.id, ruolo:a.ruolo, valutazione:a.ovr, eta:a.eta }).presenza;
  const proposta=(k,presenza)=>({ club:k, presenza, anni:anniOfferti(a.eta), stipendio:stipendio(a.ovr,presenza,k,clubA1), cartellino:0 });
  const mio=posto(a.club), altri=[];
  for(const k of clubA1){
    if(k===a.club) continue;
    const presenza=posto(k), cartellino=a.anniRimasti>0?a.valore:0;
    if(presenza==='fuori'||cartellino>budgetClub(k,clubA1)*M.cartellino) continue;
    const o={ ...proposta(k,presenza), cartellino };
    altri.push({ o, voglia:o.stipendio*(presenza==='titolare'?1.3:.8)*(.6+.8*casoDa(`${seme}:${k}`)()) });
  }
  altri.sort((x,y)=>y.voglia-x.voglia);
  const scelte=altri.slice(0,M.offerte), gioca=altri.find(x=>x.o.presenza==='titolare');
  if(gioca&&!scelte.includes(gioca)) scelte[scelte.length-1]=gioca;      // almeno una squadra in cui si gioca dall'inizio, se c'è
  const resta=a.anniRimasti>0?{ club:a.club, presenza:mio, anni:a.anniRimasti, contratto:true, cartellino:0 }:mio==='fuori'?null:{ ...proposta(a.club,mio), rinnovo:true };
  let offerte=scelte.map(x=>x.o).sort((x,y)=>y.stipendio-x.stipendio);
  if(!resta&&!offerte.length){      // nessuno lo cerca: la squadra più debole gli dà un anno
    const k=clubA1.filter(q=>q!==a.club).sort((x,y)=>forza(x)-forza(y))[0]; offerte=[{ ...proposta(k,'panchina'), presenza:posto(k), anni:1 }];
  }
  return { resta, offerte };
}
/** I giocatori di A1 che valgono di più, con l'atleta al suo posto: [{ posto, nome, club, valore, tu }]. */
export function piuPreziosi(clubA1,atleta,quanti=5){
  const L=clubA1.flatMap(k=>tutti(k).filter(g=>!g.carriera).map(g=>({ nome:g.nome, club:k, valore:valoreInRosa(g) })));
  L.push({ ...atleta, tu:true }); L.sort((x,y)=>y.valore-x.valore||Number(!!y.tu)-Number(!!x.tu));
  const righe=L.map((r,i)=>({ ...r, posto:i+1 }));
  return [...righe.slice(0,quanti),...righe.slice(quanti).filter(r=>r.tu)];
}
export { valoreGiocatore, vociValore };
