// ZONA A M (v1.61, come la spiega Ale il 22/12/2026; ZONA_EMME in taratura.js). «L'obiettivo della M è dare supporto al marcatore di boa
// quando la boa passa davanti.» I compiti seguono il posto dell'attaccante marcato, non il numero del difensore:
// - chi marca la boa sta dietro, fra lei e la porta, e copre il tiro incrociato (centroboa.js anticipoTarget);
// - chi marca il 3 arretra e si mette davanti alla boa: è il raddoppio, e il 3 è l'uomo lasciato;
// - chi marca 2 e 4 sta in mezzo, fra il suo uomo e il 3, e fa la spola seguendo il giro palla;
// - chi marca 1 e 5 sta vicino al suo uomo; se quello è lontano dalla porta e dalla palla, aiuta sul palo.
// Prima ognuno si abbassava sul proprio uomo: chi marcava 2 e 4 non stava mai in mezzo e due difensori finivano davanti alla boa.
import { GW, clamp } from './costanti.js';
import { centroAttacco, postoAttacco } from './entrate.js';
import { numeroPosizione } from './schemi.js';
import { manUp } from './ia.js';
import { ball, ctrl, game, goalX, other, ownGoalX } from './stato.js';
import { ZONA_EMME as Z } from './taratura.js';

const presente=p=>p&&!p.isGK&&!p.excluded&&!p.uscendo;
export const numeroInAttacco=p=>numeroPosizione(postoAttacco(p));
export function uomoAlTre(att){
  const boa=centroAttacco(att);
  return att.players.find(p=>presente(p)&&p!==boa&&numeroInAttacco(p)===3)||null;
}
// Ale: «chi attacca la zona M non dovrebbe mai tirare con il 3 perché se sbaglia prende quasi sicuramente contropiede». Vale per il
// computer, da fuori. Se il tempo di gioco finisce prima dell'azione il contropiede non c'è: lì si può tirare.
export function treNonTira(p){
  const t=p.team;
  if(p===ctrl&&!game.autoplay||p.isGK||other(t).defPlay!==3||manUp(t)||t.contro||game.clock<=game.shot)return false;
  return Math.hypot(goalX(t)-p.x,p.z)>Z.fuori&&game.shot>Z.sirena&&uomoAlTre(t)===p;
}
// Un attaccante che taglia o porta palla verso la porta si marca: la zona riprende quando si ferma.
function entra(u,ogx,dir){ return !!u.cut||-(u.vx||0)*dir>Z.entra&&Math.abs(u.x-ogx)<Z.fuori; }

// Posto del difensore p sul suo uomo u con la palla h (chi l'ha o chi sta per riceverla). null = si marca come a uomo.
export function postoEmme(p,u,h){
  const t=p.team,att=other(t),ogx=ownGoalX(t),dir=t.dir,boa=centroAttacco(att);
  if(!presente(u)||u===boa||entra(u,ogx,dir))return null;
  const prof=q=>(q.x-ogx)*dir,punto=(d,z)=>({x:ogx+dir*d,z}),n=numeroInAttacco(u);
  const px=h?h.x:ball.x,pz=h?h.z:ball.z,palla={x:px,z:pz};
  if(n===3){
    if(!presente(boa)||prof(boa)>Z.boaFuori||Math.abs(boa.z)>3.2||prof(u)<Z.fuori)return null;
    // Davanti alla boa, sulla linea del passaggio. Il compagno che la marca è dall'altra parte.
    const dx=palla.x-boa.x,dz=palla.z-boa.z,l=Math.hypot(dx,dz)||1,r=Math.min(Z.davanti,l*.5);
    return {...punto(clamp(prof(boa)+dx*dir/l*r,1.4,6),boa.z+dz/l*r),emme:'davanti'};
  }
  if(n===2||n===4){
    const tre=uomoAlTre(att);
    if(!tre||prof(u)<Z.basso)return null;
    // Quota di strada dal suo uomo al 3: poca con la palla sul suo lato, metà con la palla al 3, un po' di più sul lato opposto.
    const suo=u===h,lato=Math.sign(u.z)||1,sulTre=h===tre;
    const k=suo?Z.spola[0]:sulTre?Z.spola[2]:pz*lato>1.5?Z.spola[1]:Z.spola[3];
    const x=u.x+(tre.x-u.x)*k,z=u.z+(tre.z-u.z)*k,gx=ogx-x,gz=-z,l=Math.hypot(gx,gz)||1;
    const giu=Math.min(suo?Z.giu[0]:sulTre?Z.giu[1]:Z.giu[2],Math.max(0,l-Z.basso));
    return {x:x+gx/l*giu,z:z+gz/l*giu,emme:'spola'};
  }
  if(n===1||n===5){
    if(u===h)return null;      // il tiratore dall'ala si marca, con il braccio sul palo
    const lato=Math.sign(u.z)||1,dg=Math.hypot(prof(u),u.z),lontana=pz*lato<-1;
    const dx=ogx-u.x,dz=lato*GW*.5-u.z,l=Math.hypot(dx,dz)||1;
    // Vicino al suo uomo; più quello è lontano dalla porta (e la palla dall'altra parte), più si scende sul palo.
    const largo=clamp((dg-Z.ala.vicina)/(Z.ala.lontana-Z.ala.vicina),0,1),gap=Math.min(Z.ala.stretto+(lontana?Z.ala.debole:0)+Z.ala.palo*largo,l*.6);
    return {x:u.x+dx/l*gap,z:u.z+dz/l*gap,emme:'ala'};
  }
  return null;
}
