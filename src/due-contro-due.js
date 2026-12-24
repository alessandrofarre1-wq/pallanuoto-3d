// DUE CONTRO DUE IN RIPARTENZA (v1.82, scelta da Ale il 24/12). Due che attaccano, davanti a loro due difensori e tutti gli altri ancora indietro.
// Prima nessuno lo giocava: i due andavano ai posti dell'attacco schierato, spesso dalla stessa parte, e la palla tornava indietro.
// Adesso: 1) si allargano, uno per parte, e chi ha la palla punta la porta; 2) si incrociano davanti ai difensori, che si intralciano e per
// un momento ne lasciano uno; 3) tira chi vede la porta: chi ha la palla, oppure il compagno, che la riceve e conclude. Se in «durata» s non
// nasce niente, o gli altri sono arrivati, si torna alla ripartenza normale. Numeri in taratura.js (DUE_CONTRO_DUE), misure con
// strumenti/sonda-due-contro-due.mjs.
import { GW, clamp, dist } from './costanti.js';
import { paritaPiena } from './ia.js';
import { ball, game, goalX, other } from './stato.js';
import { DUE_CONTRO_DUE as N } from './taratura.js';
import { laneClear, openness, passLaneRisk } from './tiri.js';

const segno=x=>x<0?-1:1;
// chi c'è fra la palla e la porta: i due che attaccano e i due che difendono, se gli altri sono abbastanza indietro. null = non è un due contro due
function situazione(t,h){
  const gx=goalX(t), bd=Math.abs(gx-h.x), vivi=s=>s.players.filter(q=>!q.isGK&&!q.excluded&&!q.uscendo), dietro=q=>Math.abs(gx-q.x)-bd;
  if(bd>N.da||bd<N.fino) return null;
  const att=vivi(t).filter(q=>q!==h).sort((a,b)=>dietro(a)-dietro(b)), dif=vivi(other(t)).sort((a,b)=>dietro(a)-dietro(b));
  if(!att[0]||dietro(att[0])>1||att[1]&&dietro(att[1])<N.terzo||dif.length<2||dietro(dif[1])>1||dif[2]&&dietro(dif[2])<N.terzoDifende) return null;
  return { h, m:att[0], dif:[dif[0],dif[1]] };
}
// la giocata in corso della squadra t (o null). Si apre da sola, si chiude quando finisce il tempo, si perde palla o rientrano gli altri
export function dueControDue(t){
  if(t.dueDue&&t.dueDue.calc===game.time) return t.dueDue.viva?t.dueDue:null;
  const h=ball.holder, a=t.dueDue;
  if(a?.viva){
    a.calc=game.time;
    const gx=goalX(t), rientrati=other(t).players.filter(o=>!o.isGK&&!o.excluded&&!a.dif.includes(o)&&Math.hypot(gx-o.x,o.z)<Math.hypot(gx-a.due[0].x,a.due[0].z)+.3&&Math.hypot(gx-o.x,o.z)<Math.hypot(gx-a.due[1].x,a.due[1].z)+.3).length;
    if(game.possTeam!==t||game.time>a.fino||rientrati||a.due.some(q=>q.excluded||q.uscendo)||h&&!a.due.includes(h)||game.penalty) a.viva=false;
    return a.viva?a:null;
  }
  if(!t.contro||!h||h.team!==t||h.isGK||h.freeThrow||game.possTeam!==t||game.time-(game.possT||0)>N.eta||a?.possT===game.possT||!paritaPiena(t)) return null;
  const s=situazione(t,h); if(!s) return null;
  // il lato di chi ha la palla: quello dove è già, se è chiaro; il compagno va dall'altra parte
  const lato=Math.abs(h.z)>.5||Math.abs(s.m.z)<.5?segno(h.z):-segno(s.m.z);
  t.dueDue={ viva:true, calc:game.time, possT:game.possT, t0:game.time, fino:game.time+N.durata, due:[h,s.m], dif:s.dif, lato:new Map([[h,lato],[s.m,-lato]]), incrocio:0 };
  return t.dueDue;
}
// quanto vale un tiro da qui: 0 se il corpo di un difensore copre la porta, poi angolo, distanza e spazio
export function valoreTiro(q){
  const t=q.team, gx=goalX(t), d=Math.hypot(gx-q.x,q.z); if(d>N.tiro) return 0;
  const libera=[-1,1].filter(l=>laneClear(q,gx,l*GW*.7,t,N.corridoio)).length; if(!libera) return 0;
  return (libera===2?1:.75)*(Math.abs(gx-q.x)/Math.max(.1,d))*(1-d/11)+.12*Math.min(openness(q),2);
}
// dove nuota ognuno dei due
export function postoDue(p,a){
  const t=p.team, gx=goalX(t), h=ball.holder, porta=h===p||!h&&ball.shooter===p, dp=Math.abs(gx-p.x);
  // l'incrocio parte quando la palla è vicina alla porta: i due si scambiano il lato, chi è senza palla passa davanti
  if(!a.incrocio&&h&&Math.abs(gx-h.x)<N.incrocia){ a.incrocio=game.time; for(const [q,l] of a.lato) a.lato.set(q,-l); }
  const l=a.lato.get(p);
  if(porta){ const d=a.incrocio?N.conclude:Math.max(N.conclude,dp-4); return { x:gx-t.dir*d, z:l*(a.incrocio?N.stretto:N.largo*.8), sprint:dp>N.conclude+.8 }; }
  const d=a.incrocio?N.sottoPorta:clamp(dp-3,N.sottoPorta,6);
  return { x:gx-t.dir*d, z:l*(a.incrocio?N.palo:N.largo), sprint:Math.hypot(gx-t.dir*d-p.x,l*N.largo-p.z)>.8, deciso:true };
}
// che cosa fa chi ha la palla adesso: 'tiro', 'passa' (al compagno) o null (continua a nuotare)
export function sceltaDue(p,a){
  const m=a.due.find(q=>q!==p), io=p.pressatoUntil>game.time?0:valoreTiro(p), lui=valoreTiro(m), fine=a.fino-game.time<N.ultimo;
  // chi ha superato il suo uomo la riceve anche se l'altro gli è vicino: ce l'ha alle spalle
  const gx=goalX(p.team), dm=Math.hypot(gx-m.x,m.z), superato=a.dif.every(o=>Math.hypot(gx-o.x,o.z)>dm+N.superato);
  const passa=lui>0&&openness(m)>(superato?N.riceveSuperato:N.riceve)&&dist(p,m)>1.8&&laneClear(p,m.x,m.z,p.team,.45)&&passLaneRisk(p,m)<N.rischio;
  if(passa&&lui>io+N.meglio) return 'passa';
  return io>(fine?N.bastaFine:N.basta)?'tiro':null;
}
