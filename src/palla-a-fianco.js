// PALLA RUBATA NUOTANDO A FIANCO (v1.76). Dai fondamentali di Majoni (65 «dirottamento», 67 «levarpalla»): chi affianca l'avversario che
// nuota con la palla entra con il braccio teso fra le sue braccia, sulla bracciata, e tocca la palla. Con il 2026 si può: la mano va sulla
// palla. Chi nuota con la palla non la «tiene» (art. 2.18), quindi ostacolare il suo corpo resta espulsione (10.1.4.1): vedi tackle.
//  - dirottamento: la palla va di lato, dalla parte di chi difende, e resta vagante: la prende chi arriva prima;
//  - levarpalla: chi è un po' più avanti mette la mano sotto, la palla salta e gli ricade davanti al viso.
// Il momento giusto è quando il braccio di chi porta palla, dalla parte del difensore, è indietro: davanti la palla resta scoperta.
// Nel momento sbagliato la mano trova il braccio: solo disturbo, e chi ci prova perde mezza bracciata.
import { DIFF, clamp, dist, rnd } from './costanti.js';
import { fight, game, ball, ctrl } from './stato.js';
import { annuncia } from './cronaca.js';
import { registraPallaRubata } from './statistiche.js';
import { FIANCO, pesata } from './taratura.js';

const puntoPalla=c=>({x:c.x+c.fx*FIANCO.palla,z:c.z+c.fz*FIANCO.palla});
// Chi difende nuota a fianco di chi porta palla ed è alla sua altezza? {lato: +1 a destra di chi porta palla, −1 a sinistra; mano: metri
// fra il difensore e la palla}; null se no. Da dietro la mano non ci arriva; davanti non si nuota insieme.
export function affiancato(d,c){
  if(!d||!c||ball.holder!==c||game.state!=='play'||game.penalty||c.freeThrow||d.isGK||c.isGK||d.excluded||d.uscendo||d.team===c.team) return null;
  if((c.oriz||0)<=.5||(d.oriz||0)<=.4||c.charging||c.act&&!c.act.done||fight.active&&fight.boa===c) return null;
  if(Math.hypot(c.vx,c.vz)<FIANCO.nuota||d.fx*c.fx+d.fz*c.fz<FIANCO.paralleli||dist(d,c)>FIANCO.fianco) return null;
  const P=puntoPalla(c), mano=Math.hypot(P.x-d.x,P.z-d.z); if(mano>FIANCO.mano) return null;
  return { lato:Math.sign(-(d.x-c.x)*c.fz+(d.z-c.z)*c.fx)||1, mano };
}
// La bracciata è quella che si vede (p.phase, pose.js): il braccio dalla parte del difensore è davanti con coseno 1, indietro con −1.
export const braccioVicino=(c,lato)=>Math.cos((c.phase||0)+(lato>0?0:Math.PI));
export const pallaScoperta=(c,a)=>braccioVicino(c,a.lato)<FIANCO.scoperta;
// Per chi gioca (anello e bordo oro): il segnale parte un attimo prima, il tempo di vederlo e toccare.
export function momentoFianco(d,c){
  const a=affiancato(d,c); if(!a||d.tackleCD>.1||(d.colpi||[]).filter(t=>game.time-t<1.4).length>1) return false;      // il terzo tocco sarebbe fallo
  const passo=3.2+Math.hypot(c.vx,c.vz)*1.9;
  return Math.cos((c.phase||0)+(a.lato>0?0:Math.PI)+passo*FIANCO.anticipo)<FIANCO.scoperta;
}
export function pallaDirottata(d,c,lato,sotto){
  const P=c.ballW?{x:c.ballW[0],y:c.ballW[1],z:c.ballW[2]}:{...puntoPalla(c),y:.1};
  // di lato rispetto a chi porta palla, verso il difensore
  const lx=-c.fz*lato, lz=c.fx*lato, F=FIANCO;
  ball.holder=null; ball.state='free'; ball.kind=null; ball.target=null; ball.shooter=null; ball.daTiro=false; ball.afterShot=false;
  ball.toccoDifesa=null; ball.toccoPortiere=false; ball.inRete=false; ball.inUscita=false; ball.ignora=c; ball.lastTeam=d.team; ball.flightT=0;
  ball.x=P.x; ball.y=Math.max(.12,P.y); ball.z=P.z; ball.wx=ball.wy=ball.wz=0;
  if(sotto){      // levarpalla: ricade davanti al viso di chi l'ha presa, che intanto continua a nuotare
    const t=F.salto.tempo, tx=d.x+d.vx*t+d.fx*F.salto.davanti, tz=d.z+d.vz*t+d.fz*F.salto.davanti;
    ball.vx=(tx-ball.x)/t; ball.vz=(tz-ball.z)/t; ball.vy=F.salto.su; ball.pickupCD=t*.75;
  } else {
    ball.vx=c.vx*F.spinta.avanti+lx*F.spinta.lato; ball.vz=c.vz*F.spinta.avanti+lz*F.spinta.lato; ball.vy=F.spinta.su; ball.pickupCD=.18;
  }
  ball.scappata={ p:c, fino:game.time+(sotto?F.salto.tempo+.25:F.spinta.sorpreso) };
  ball.dirottata={ da:d, a:c, t:game.time, sotto };
  for(const q of d.team.players) q.colpi=[];
}
// La mano entra davvero: esiti 'levata', 'dirottata', 'disturbo'; null se non è un affiancamento (allora vale il contrasto di sempre).
export function provaFianco(d,c){
  const a=affiancato(d,c); if(!a) return null;
  if(d.tackleCD>0) return 'disturbo';
  d.tackleCD=d===ctrl?FIANCO.pausa:FIANCO.pausaComputer;
  const scoperta=pallaScoperta(c,a);
  // difesa contro la capacità di proteggere la palla (Forza e Passaggio), come in tackle
  const diff=(pesata(d.s.dif)-pesata((c.s.frz+c.s.pas)/2))/59*(d.team.human?1:DIFF());
  const riesce=scoperta&&rnd()<clamp(FIANCO.riesce*clamp(1+FIANCO.bravura*diff,.45,1.6),.05,.9), sotto=riesce&&a.mano<FIANCO.sotto;
  d.manoFianco={ t:game.time, a:c, sotto:a.mano<FIANCO.sotto, preso:riesce };      // il gesto (solo disegno)
  if(!riesce){ d.mezzaBracciata=game.time+(scoperta?FIANCO.perde*.6:FIANCO.perde); return 'disturbo'; }
  pallaDirottata(d,c,a.lato,sotto);
  if(d===ctrl&&!sotto) annuncia('avviso','Dirottamento: prendi la palla',{durata:1});
  return sotto?'levata':'dirottata';
}
// La palla dirottata è di nuovo in mano a qualcuno (giveBall): se la prende chi difende è una palla rubata, e il merito è di chi ci ha
// messo la mano. Restituisce true se c'è da annunciarla.
export function chiudiDirottata(p){
  const r=ball.dirottata; ball.dirottata=null; ball.scappata=null;
  if(!r||ball.state!=='free'||game.time-r.t>FIANCO.dura||p.team!==r.da.team) return false;
  registraPallaRubata(r.da,r.a); return true;
}
export const nonLaRiprende=p=>ball.scappata?.p===p&&game.time<ball.scappata.fino;
