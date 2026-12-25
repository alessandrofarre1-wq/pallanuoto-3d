// USCITA DEL PORTIERE A COMANDO (v1.91). Ale: «Forse ha senso prevedere un tasto per far uscire il portiere nel caso di passaggio in acqua in
// controfuga». Il tasto compare solo in quel momento: un avversario è scappato e chi ha la palla può mettergliela sull'acqua davanti, oppure
// l'ha già lanciata. Il portiere va sulla palla: se arriva primo è sua, se arriva tardi la porta è scoperta. Un tocco troppo presto lo vede
// chi passa, che cambia idea. Numeri in taratura.js (USCITA_COMANDO).
// Senza il tasto (computer, simulazioni) il portiere decide da solo come prima (anticipaInAcqua in passaggio-acqua.js).
import { ball, game, ownGoalX } from './stato.js';
import { chiLanciareInAcqua, portiereAComando, puntoInCorsa, puntoPresaAcqua, scatto } from './passaggio-acqua.js';
import { ACQUA, PRESA, USCITA_COMANDO as U } from './taratura.js';

const stato={ t:null, possT:-1, m:null, fino:-1, lancio:null, lungo:false };

// l'avversario scappato a cui la palla sull'acqua sta arrivando o può arrivare
function fuga(t){
  if(!portiereAComando(t)||game.state!=='play'||game.penalty||!game.possTeam||game.possTeam===t) return null;
  if(ball.state==='flight') return ball.kind==='pass'&&ball.sullAcqua?.modo==='corsa'&&ball.target?.team!==t&&Math.abs(ownGoalX(t)-ball.tx)<U.fuori ? ball.target : null;
  const h=ball.holder; if(ball.state!=='held'||!h||h.team===t||game.time-(game.possT||0)>=U.eta) return null;
  const m=chiLanciareInAcqua(h), q=m&&puntoInCorsa(h,m);        // solo se la palla può arrivare vicino alla porta: più in là non è affare suo
  return q&&Math.abs(ownGoalX(t)-q.x)<U.fuori ? m : null;
}
// a ogni fotogramma di gioco, per la squadra di Ale (sola lettura: niente rnd)
export function aggiornaUscita(t){
  const u=t.uscita;
  if(u&&(game.possTeam===t||game.state!=='play'||game.possT!==u.possT)) t.uscita=null;
  if(stato.t!==t||stato.possT!==game.possT) Object.assign(stato,{t,possT:game.possT,m:null,fino:-1});
  const m=t.uscita?null:fuga(t);
  if(m&&ball.state==='flight'&&stato.lancio!==ball.sullAcqua){ stato.lancio=ball.sullAcqua; stato.lungo=lancioLungo(); }
  if(m){ stato.m=m; stato.fino=game.time+U.resta; }
  else if(stato.m&&(t.uscita||game.time>stato.fino||ball.holder===stato.m||!portiereAComando(t)||game.state!=='play')) stato.m=null;
}
// il tasto si vede adesso?
export const uscitaOfferta=t=>stato.t===t&&stato.possT===game.possT&&!!stato.m&&!t.uscita&&game.state==='play';
// Lancio lungo o corto? Si decide quando la palla parte. Se chi è scappato è già lì quando tocca l'acqua, la prende lui; se è ancora indietro la palla
// scivola verso la porta e la può prendere il portiere.
function lancioLungo(){
  const m=ball.target; return Math.hypot(m.x-ball.tx,m.z-ball.tz)-scatto(m)*Math.max(0,ball.sullAcqua.volo-ball.flightT)>=U.portata;
}
// il momento giusto: lancio lungo, e il portiere uscendo adesso ci arriva prima di chi è scappato (il tasto diventa oro)
export function uscitaGiusta(t){
  if(!uscitaOfferta(t)||!stato.lungo||ball.state!=='flight'||ball.sullAcqua!==stato.lancio) return false;
  const p=t.players.find(q=>q.isGK&&!q.excluded&&!q.assente), q=puntoPresaAcqua(); if(!p||!ball.target) return false;
  if(!ball.sullAcqua.toccata){ const v=Math.hypot(ball.vx,ball.vz)||1; q.x+=ball.vx/v*ACQUA.corsa.scivola; q.z+=ball.vz/v*ACQUA.corsa.scivola; }
  const via=(o,braccio)=>Math.max(0,Math.hypot(o.x-q.x,o.z-q.z)-braccio)/scatto(o);
  return via(p,PRESA.portiere)<via(ball.target,PRESA.raggio+.1);
}
export function comandaUscita(t){
  if(!uscitaOfferta(t)) return false;
  const p=t.players.find(q=>q.isGK&&!q.excluded&&!q.assente); if(!p) return false;
  t.uscita={ p, m:stato.m, t0:game.time, possT:game.possT }; stato.m=null; return true;
}
// dove va il portiere mandato fuori; null = torna a fare il portiere
export function targetUscita(p){
  const u=p.team.uscita; if(!u||u.p!==p) return null;
  const linea=ownGoalX(p.team), dir=p.team.dir, vai=(x,z)=>({ x:linea+dir*Math.min(U.fuori,Math.max(.5,(x-linea)*dir)), z, sprint:true, deciso:true, uscita:true });
  if(ball.state==='flight'){
    if(ball.kind==='pass'&&ball.sullAcqua?.modo==='corsa'){ u.lanciata=true; const q=puntoPresaAcqua(); return vai(q.x,q.z); }
    p.team.uscita=null; return null;                       // tiro, o passaggio alla mano: torna fra i pali
  }
  // la palla non è ancora partita: va incontro a chi è scappato, sulla linea fra lui e la porta
  if(ball.state==='held'&&ball.holder.team!==p.team&&ball.holder!==u.m&&!u.lanciata&&game.time-u.t0<U.attesa&&!u.m.excluded){
    const dx=u.m.x-linea, dz=u.m.z, d=Math.hypot(dx,dz)||1, k=Math.min(U.incontro,Math.max(0,d-1.5))/d; return vai(linea+dx*k,dz*k);
  }
  p.team.uscita=null; return null;
}
