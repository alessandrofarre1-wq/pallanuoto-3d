// SCIVOLAMENTO ALL'INDIETRO CON LA PALLA PROTETTA (v2.11, dai video di Ale del 26/12; Ale: «questo movimento viene utilizzato per smarcarsi per
// effettuare un passaggio senza il pressing dell'avversario, in modo da avere più visuale»). Chi ha la palla sul perimetro e chi lo marca davanti,
// a un braccio: invece di restare lì a proteggerla scivola via da lui, la palla tenuta dalla parte lontana e il braccio libero in mezzo, poi torna
// dritto sopra le anche e passa (al centroboa se la linea è libera). Chi marca lo segue subito: nessuna regola nuova per lui, il vantaggio è
// l'acqua che resta in mezzo finché non è tornato sotto. Con un avversario a un braccio il computer non finta (v2.07, finta-motivo.js): protegge
// la palla, passa oppure fa questo. Lo fa solo il computer: chi è comandato da Ale si muove come sempre.
// Il gioco decide quando, di quanto ci si sposta e quando si può passare (p.scivoloDietro); il disegno è in grafica/indietro-vista.js.
import { HW, dist, rnd } from './costanti.js';
import { ball, ctrl, fight, game, goalX, other } from './stato.js';
import { centroAttacco } from './entrate.js';
import { paritaPiena } from './ia.js';
import { azioneAperta } from './statistiche.js';
import { giroDopo } from './giro-ricezione.js';
import { frontePassaggio, scartoInCorso } from './gesti-acqua.js';
import { FINE_AZIONE, INDIETRO as I } from './taratura.js';

// Chi lo marca davanti: l'avversario più vicino, se è a un braccio, dalla parte della porta e davanti al suo petto (chi si è già girato di spalle
// a chi lo pressa la palla la protegge con il corpo: non scivola).
export function marcatoDavanti(p){
  const t=p.team, ax=goalX(t)-p.x, az=-p.z, al=Math.hypot(ax,az)||1; let o=null, od=I.vicino;
  for(const q of other(t).players){ if(q.isGK||q.excluded||q.uscendo) continue; const d=dist(q,p); if(d<od){ od=d; o=q; } }
  if(!o||od<I.addosso) return null;
  const dx=o.x-p.x, dz=o.z-p.z;
  return (dx*ax+dz*az)/(od*al)>=I.davanti&&(dx*p.fx+dz*p.fz)/od>=I.davanti?o:null;
}
// Può scivolare adesso? Dà chi ha davanti e il verso (dritto via da lui), oppure null. Non tira a sorte e non cambia niente: la usano anche le sonde.
export function puoScivolare(p){
  const t=p.team;
  if(ball.holder!==p||game.state!=='play'||game.penalty||game.sfida||p===ctrl||p.isGK||p.excluded||p.uscendo||p.freeThrow||p.girata||p.charging||p.act&&!p.act.done) return null;
  if((p.oriz||0)>=I.dritto||p.stunUntil>game.time||scartoInCorso(p)||giroDopo(p)) return null;
  if(centroAttacco(t)===p||fight.active&&fight.boa===p) return null;                         // il centroboa ha girata, beduina, sciarpa e stacco sul dorso
  if(!paritaPiena(t)||t.contro||azioneAperta()?.tipo==='controfuga') return null;            // a uomini pari, ad attacco schierato
  if(Math.min(game.shot,game.clock)<=FINE_AZIONE.secondi+I.durata+I.torna) return null;      // con l'azione agli sgoccioli si tira o si passa
  const gx=goalX(t), prof=(gx-p.x)*t.dir; if(prof<I.porta[0]||prof>I.porta[1]) return null;
  const o=marcatoDavanti(p); if(!o) return null;
  // acqua libera dietro: il punto d'arrivo dentro il campo, senza altri avversari né compagni
  const d=dist(o,p), ux=(p.x-o.x)/d, uz=(p.z-o.z)/d, x=p.x+ux*I.metri, z=p.z+uz*I.metri;
  if(Math.abs(z)>HW-I.bordo||(gx-x)*t.dir>I.porta[1]+I.metri) return null;
  if(other(t).players.some(q=>q!==o&&!q.isGK&&!q.excluded&&Math.hypot(q.x-x,q.z-z)<I.acqua)) return null;
  if(t.players.some(q=>q!==p&&!q.excluded&&Math.hypot(q.x-x,q.z-z)<I.compagni)) return null;
  return { da:o, ux, uz };
}
// Lo scivolamento di p, finché è suo: 'scivola' (si sposta), 'torna' (dritto sopra le anche, la palla risale), 'passa' (cerca il passaggio); null se non c'è.
export function scivoloDietro(p){
  const s=p.scivoloDietro; return s&&!s.finito&&s.possT===game.possT&&ball.holder===p?s:null;
}
export function faseScivolo(p){
  const s=scivoloDietro(p); if(!s) return null;
  return s.fineT===null?'scivola':game.time<s.fineT+I.torna?'torna':'passa';
}
// Il computer prova una volta sola per ogni volta che ha la palla in mano, dopo «attesa» s senza un passaggio: «computer» volte su uno scivola.
// Chi non scivola resta segnato (s.no): è il confronto delle sonde, stessi momenti senza il movimento.
export function provaScivolo(p){
  const inizio=game.time-ball.holdTime, s=p.scivoloDietro;
  if(s&&s.possT===game.possT&&(Math.abs(s.inizio-inizio)<0.05||game.time-s.t0<I.pausa)) return null;      // già deciso per questa palla, o ha appena scivolato
  if(ball.holdTime<I.attesa) return null;
  const q=puoScivolare(p); if(!q) return null;
  if(rnd()>=I.computer){ p.scivoloDietro={ no:true, finito:true, possT:game.possT, inizio, t0:-99, da:q.da }; return null; }
  p.stamina=Math.max(0,p.stamina-I.fiato);
  return p.scivoloDietro={ possT:game.possT, inizio, t0:game.time, da:q.da, ux:q.ux, uz:q.uz, x0:p.x, z0:p.z, fineT:null, metri:0, finito:false };
}
// A ogni passo del gioco (fisica.js): quando ha fatto la sua strada torna dritto; finisce se la palla non è più sua, al fischio, se cambia l'azione
// o se parte un gesto. Dà la spinta rispetto allo scivolamento in verticale (1 = nessuna).
export function passoScivolo(p){
  const s=p.scivoloDietro; if(!s||s.finito) return 1;
  if(s.possT!==game.possT||ball.holder!==p||game.state!=='play'||p.excluded||p.charging||p.act&&!p.act.done){ s.finito=true; return 1; }
  if(s.fineT!==null){ if(game.time>=s.fineT+I.torna+I.passa) s.finito=true; return 1; }
  const fatto=(p.x-s.x0)*s.ux+(p.z-s.z0)*s.uz;
  if(fatto>=I.metri||game.time-s.t0>=I.durata+I.oltre){ s.fineT=game.time; s.metri=fatto; return 1; }
  // parte forte (la gamba vicina all'avversario spinge, poi una sforbiciata) e rallenta nell'ultimo tratto, mentre le gambe tornano sotto
  const k=fatto/I.metri;
  return I.spinta*(k<I.frena?1:1-(1-I.arriva)*(k-I.frena)/(1-I.frena));
}
// Dove guarda (fisica.js). Finché scivola, chi lo marca: non si gira di spalle (è andato via da lui per vedere) e non si volta dove va. Mentre torna dritto
// guarda già il compagno a cui pensa di passare, come fa chi passa (frontePassaggio): il passaggio parte a corpo già girato, senza strappo.
export function guardaScivolo(p,m){
  const s=scivoloDietro(p); if(s&&s.fineT!==null&&m&&(!s.guarda||s.guarda.excluded)) s.guarda=m;
}
export function fronteScivolo(p,s){
  const m=s.fineT!==null&&s.guarda&&!s.guarda.excluded?s.guarda:null;
  return m?frontePassaggio(p,[m.x,m.z]):[s.da.x-p.x,s.da.z-p.z];
}
// Dove va chi sta scivolando (bersaglio per muoviVerso): un punto sempre a meno di un metro, dritto via da chi lo marca; tornando dritto resta dov'è.
export function bersaglioScivolo(p){
  const s=scivoloDietro(p); if(!s) return null;
  return s.fineT===null?{ x:p.x+s.ux*I.carota, z:p.z+s.uz*I.carota, sprint:false }:{ x:p.x, z:p.z, sprint:false };
}
