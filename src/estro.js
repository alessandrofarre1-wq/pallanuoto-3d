// ESTRO (v2.25, Ale: «Secondo me ci sono giocatori che hanno più estro: quindi fanno dribbling o tiri più creativi»). Una qualità dell'atleta da 0 a 1,
// ricavata dalle statistiche e dai gol veri del database (ESTRO in taratura.js): nessun voto messo a mano. Decide chi ha la girata di schiena da fuori
// (girata-tiro.js) e quanto spesso il computer salta l'uomo (gesti-acqua.js) e tira di torsione (ia.js).
import { ESTRO as E } from './taratura.js';
const quota=x=>Math.max(0,Math.min(1,(x-E.da)/(E.a-E.da)));
const noti=new WeakMap();
export function estro(g){
  if(!g?.s) return 0;
  let e=noti.get(g); if(e!==undefined) return e;
  const P=E.pesi, d=g.dati, gare=d?.partite||0; let voto=0, peso=0;
  for(const k of ['pre','vis','vel']){ voto+=P[k]*quota(g.s[k]??E.da); peso+=P[k]; }
  if(gare){ voto+=P.gol*Math.min(1,(d.gol||0)/(gare+E.poche)/E.gol); peso+=P.gol; }
  noti.set(g,e=voto/peso); return e;
}
// ALZA E TIRA (v2.78, Ale: il movimento del rigore «è uguale a quello dell'alza e tira normale (non quello di Mandic che è particolarmente difficile
// da effettuare)»). Il gesto difficile, con il corpo che cade attorno al difensore, lo fanno solo i campioni con estro, gli stessi della girata di schiena
// (ESTRO.girata); tutti gli altri alzano la palla e tirano con il movimento del rigore (grafica/rigore-vista.js).
export const alzaDaCampione=p=>!!p&&!p.isGK&&estro(p.scheda)>=E.girata;
export const vivacita=p=>E.vivace[0]+E.vivace[1]*estro(p.scheda);
