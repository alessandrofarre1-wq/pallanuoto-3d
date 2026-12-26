// Movimento del portiere davanti alla porta (v1.60, PORTIERE_FELINO in taratura.js).
// Ale: «esce dai pali e poi torna indietro a nuoto … lui sì che può essere scattoso, quasi come un gatto». Vicino ai pali il portiere
// resta sempre in verticale, rivolto alla palla, e si sposta di gambe in ogni direzione: parte forte e frena in poco spazio.
// Prima lo spostamento di lato era a velocità costante e quello avanti e indietro passava dal nuoto, che lo distendeva e lo girava.
import { movePlayer } from './fisica.js';
import { pos01, rif01, setteControSei } from './ia.js';
import { ball, ownGoalX } from './stato.js';
import { PORTIERE_FELINO as F } from './taratura.js';

const avvicina=(v,meta,passo)=>v+Math.max(-passo,Math.min(passo,meta-v));

// v2.05: il portiere lontano dal suo posto ci torna a stile libero. Comincia oltre «nuota» metri e, una volta disteso, continua fino ad «arriva»:
// la memoria è il corpo stesso (p.oriz), così non resta niente da azzerare. Mai con la palla in mano, su un tiro o con il portiere di movimento.
export const portiereANuoto=(p,tg,d)=>!tg.tiro&&!tg.tuffo&&!tg.palombella&&ball.holder!==p&&!setteControSei(p.team)&&(d>F.nuota||d>F.arriva&&(p.oriz||0)>0.5);
// Vero se il movimento è stato fatto qui; falso se il portiere è lontano dai pali e torna a nuoto.
export function muoviPortiere(p,tg,dt){
  const linea=ownGoalX(p.team),dentro=(x,z)=>Math.abs(x-linea)<F.porta&&Math.abs(z)<F.lato;
  if(!dentro(p.x,p.z)||!dentro(tg.x,tg.z)||setteControSei(p.team)||ball.holder===p){p.stradaX=p.stradaZ=0;return false;}
  const fresco=.75+.25*p.stamina,tuffo=!!tg.tuffo;
  const massima=(tuffo?F.tuffo[0]+F.tuffo[1]*rif01(p):1.1+1.3*pos01(p))*fresco;
  // Nel tuffo la spinta è tutta di lato: la profondità resta quella dell'uscita già presa, salvo un passo avanti o la palombella.
  const dx=tg.x-p.x,dz=tg.z-p.z,d=Math.hypot(dx,dz);
  p.stradaX=dx;p.stradaZ=dz;      // quanto gli resta da fare: serve solo al disegno (grafica/portiere-video.js)
  // Appena la palla parte si pianta sulle gambe: lo spostamento che stava facendo non lo porta via dal tiro.
  const svelto=tuffo||tg.tiro,spinta=svelto?F.spintaTuffo:F.spinta,frena=svelto?F.frenaTuffo:F.frena;
  const v=d>.004?Math.min(massima,Math.sqrt(2*frena*d)):0;
  let mx=d>0?dx/d*v:0,mz=d>0?dz/d*v:0;
  // v1.77: sulla palombella arretra e si sposta con due passi diversi, guardando la palla (prima tornava sulla linea alla velocità del tuffo).
  if(tg.palombella){const {indietro,lato}=tg.palombella;mx=Math.sign(dx)*Math.min(indietro,Math.sqrt(2*frena*Math.abs(dx)));mz=Math.sign(dz)*Math.min(lato,Math.sqrt(2*frena*Math.abs(dz)));}
  let vx=avvicina(p.vx||0,mx,spinta*dt),vz=avvicina(p.vz||0,mz,spinta*dt);
  // Mai oltre il punto scelto per effetto del passo di calcolo.
  if(Math.abs(vx*dt)>Math.abs(dx)&&vx*dx>0)vx=dx/dt;
  if(Math.abs(vz*dt)>Math.abs(dz)&&vz*dz>0)vz=dz/dt;
  p.x+=vx*dt;p.z+=vz*dt;
  // Fronte, assetto verticale, fiato e limiti del campo restano quelli comuni, senza una seconda spinta.
  p.vx=0;p.vz=0;movePlayer(p,0,0,false,dt);p.vx=vx;p.vz=vz;
  return true;
}
