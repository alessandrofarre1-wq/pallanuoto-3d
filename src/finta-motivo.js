// LA FINTA HA UN MOTIVO (v2.07, FINTA_MOTIVO in taratura.js). Ale, dal video del 26/12: «a volte i giocatori fintano a metà campo senza
// motivo». La finta è la minaccia di un tiro: il computer la comincia solo se il tiro è credibile (distanza di tiro, corpo verso la porta,
// braccio libero) e se c'è qualcuno da spostare (il portiere, con una linea libera verso la porta, oppure un difensore davanti a distanza
// da muro). Con un avversario a un braccio la palla si protegge o si passa. Qui passano tutte le finte del computer (ia.js); chi è
// comandato da Ale finta quando vuole lui (controllo.js).
import { FINTA_MOTIVO } from './taratura.js';
import { clamp, dist } from './costanti.js';
import { game, goalX, other } from './stato.js';
import { laneClear } from './tiri.js';

// Chi sposterebbe la finta: 'muro' (un difensore davanti entro muroAvanti × muroLato), 'portiere' (una linea libera verso il centro della
// porta o verso un palo) oppure null.
export function chiSpostaLaFinta(p, F=FINTA_MOTIVO){
  const t=p.team, gx=goalX(t), ax=gx-p.x, az=-p.z, l=Math.hypot(ax,az)||1, avversari=other(t).players;
  for(const q of avversari){
    if(q.isGK||q.excluded||q.uscendo) continue;
    const dx=q.x-p.x, dz=q.z-p.z, avanti=(dx*ax+dz*az)/l, lato=Math.abs(dx*az-dz*ax)/l;
    if(avanti>0&&avanti<F.muroAvanti&&lato<F.muroLato) return 'muro';
  }
  if(!avversari.some(q=>q.isGK&&!q.excluded)) return null;      // porta vuota: si tira, non si finta
  for(const z of [0,-F.palo,F.palo]) if(laneClear(p,gx,z,t,F.corridoio)) return 'portiere';
  return null;
}
// Perché NON si finta: 'lontano', 'pressato' (sotto contrasto), 'addosso' (un avversario a un braccio), 'girato', 'nessuno' (nessuno da
// spostare); con «vista» (la finta che non viene da una scelta di tiro: prima dello scarico) anche 'angolo'. null = la finta ha un motivo.
export function fintaSenzaMotivo(p, { vista=false }={}, F=FINTA_MOTIVO){
  const t=p.team, gx=goalX(t), ax=gx-p.x, az=-p.z, dGoal=Math.hypot(ax,az)||1;
  if(dGoal>F.lontano) return 'lontano';
  if(p.pressatoUntil>game.time) return 'pressato';
  for(const o of other(t).players) if(!o.excluded&&!o.isGK&&dist(o,p)<F.spazio) return 'addosso';
  if(Math.acos(clamp((p.fx*ax+p.fz*az)/dGoal,-1,1))>F.giro) return 'girato';
  if(vista&&Math.abs(ax)/dGoal<F.angolo) return 'angolo';
  return chiSpostaLaFinta(p,F)?null:'nessuno';
}
export const fintaHaMotivo=(p,opzioni)=>!p.isGK&&fintaSenzaMotivo(p,opzioni)===null;
