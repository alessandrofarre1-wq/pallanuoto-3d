// ZONA A M (v1.61, come la spiega Ale il 22/12/2026; ZONA_EMME in taratura.js). «L'obiettivo della M è dare supporto al marcatore di boa
// quando la boa passa davanti.» I compiti seguono il posto dell'attaccante marcato, non il numero del difensore:
// - chi marca la boa sta dietro, fra lei e la porta, e copre il tiro incrociato (centroboa.js anticipoTarget);
// - chi marca il 3 arretra e si mette davanti alla boa: è il raddoppio, e il 3 è l'uomo lasciato;
// - chi marca 2 e 4 sta in mezzo fra il suo uomo e il 3, proprio sulla linea del passaggio (disegno di Ale, 23/12, v1.62: nella v1.61
//   era più di un metro verso la porta), e fa la spola: quando la palla arriva al suo uomo gli va incontro e copre il tiro;
// - chi marca 1 e 5 sta vicino al suo uomo; se quello è lontano dalla porta e dalla palla, aiuta sul palo.
// Figura mandata da Ale il 23/12 (v1.62): su un'entrata o uno scivolamento chi marca accompagna l'uomo fino a scaricarlo al compagno più
// vicino, a catena (scaricaEmme); intanto uno dei più vicini a chi ha la palla lo aggredisce per impedirgli il passaggio (aggressore).
// Prima ognuno si abbassava sul proprio uomo: chi marcava 2 e 4 non stava mai in mezzo e due difensori finivano davanti alla boa.
import { GW, clamp, dist } from './costanti.js';
import { centroAttacco, postoAttacco } from './entrate.js';
import { numeroPosizione } from './schemi.js';
import { manUp, uomoDi } from './ia.js';
import { doppio } from './lettura-difesa.js';
import { ball, ctrl, game, goalX, other, ownGoalX } from './stato.js';
import { ZONA_EMME as Z } from './taratura.js';

const presente=p=>p&&!p.isGK&&!p.excluded&&!p.uscendo;
export const numeroInAttacco=p=>numeroPosizione(postoAttacco(p));
export function uomoAlTre(att){
  if(doppio(att))return null;      // v1.83: con il doppio centroboa al 3 non c'è più nessuno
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
export function entra(u,ogx,dir){ return !!u.cut||-(u.vx||0)*dir>Z.entra&&Math.abs(u.x-ogx)<Z.fuori; }

// Con la palla al 3, che la M lascia libero, un'entrata fa uscire su di lui il più vicino dei due che stanno in mezzo. Resta lo stesso
// finché la palla è lì e per un attimo dopo la fine dell'entrata: niente andirivieni.
function aggressore(t,att,tre,ogx,dir){
  const s=t.emmeSu,vale=d=>{const u=d&&uomoDi(d),n=u&&numeroInAttacco(u);return presente(d)&&d!==ctrl&&(n===2||n===4)&&!entra(u,ogx,dir);};
  const entrata=att.players.some(q=>presente(q)&&q!==tre&&entra(q,ogx,dir));
  if(s&&s.su===tre&&s.possT===game.possT&&vale(s.p)&&(entrata||game.time<s.fino)&&game.time>=s.da){if(entrata)s.fino=game.time+Z.aggredisce.tiene;return s;}
  t.emmeSu=null;
  if(!entrata)return null;
  const p=t.players.filter(d=>vale(d)&&dist(d,tre)<=Z.aggredisce.raggio).sort((a,b)=>dist(a,tre)-dist(b,tre))[0];
  return p?t.emmeSu={p,su:tre,possT:game.possT,da:game.time,fino:game.time+Z.aggredisce.tiene}:null;
}
// Metri fra il difensore d e il posto che avrebbe sull'uomo u; chi è rimasto dietro a chi entra paga di più.
export function costoEmme(d,u,h){
  const t=d.team,ogx=ownGoalX(t),posto=postoEmme(d,u,h);
  if(posto)return dist(d,posto);
  const dx=ogx-u.x,dz=-u.z,l=Math.hypot(dx,dz)||1,m=Math.min(1,l*.5);
  return Math.hypot(d.x-u.x-dx/l*m,d.z-u.z-dz/l*m)+Z.catena.dietro*Math.max(0,(d.x-u.x)*t.dir);
}
// SCARICO A CATENA: chi accompagna un uomo che si muove lo lascia al compagno che ormai gli è più vicino, dalla parte della porta, e ne
// prende l'uomo. Una consegna alla volta: se anche il nuovo uomo sta salendo, la consegna dopo fa l'anello seguente della catena.
export function scaricaEmme(t,h,libero){
  const att=other(t),ogx=ownGoalX(t),dir=t.dir,boa=centroAttacco(att),tre=uomoAlTre(att),C=Z.catena;
  let scelta=null,migliore=C.guadagno;
  for(const a of t.players){
    const q=libero(a)?uomoDi(a):null;
    if(!presente(q)||q===boa||q===h)continue;
    if(!entra(q,ogx,dir)&&costoEmme(a,q,h)<C.lontano)continue;
    for(const b of t.players){
      const u=b!==a&&libero(b)?uomoDi(b):null;
      if(!presente(u)||u===boa||u===q||u===h&&u!==tre&&dist(a,u)>C.prende||dist(b,q)>C.prende||(b.x-q.x)*dir>C.davanti)continue;
      // Chi raddoppia davanti alla boa può prendere chi le arriva accanto (figura 11a): il cedente, che lo seguiva da dietro, resta al suo
      // posto davanti alla boa. Qui conta di più avere qualcuno fra chi entra e la porta.
      const g=(u===tre?C.boa:1)*(costoEmme(a,q,h)-costoEmme(b,q,h))+costoEmme(b,u,h)-costoEmme(a,u,h);
      if(g>migliore){migliore=g;scelta={a,b,q,u};}
    }
  }
  return scelta;
}

// Posto del difensore p sul suo uomo u con la palla h (chi l'ha o chi sta per riceverla). null = si marca come a uomo.
export function postoEmme(p,u,h){
  const t=p.team,att=other(t),ogx=ownGoalX(t),dir=t.dir,boa=centroAttacco(att);
  if(!presente(u)||u===boa||entra(u,ogx,dir))return null;
  const prof=q=>(q.x-ogx)*dir,punto=(d,z)=>({x:ogx+dir*d,z}),n=numeroInAttacco(u);
  const px=h?h.x:ball.x,pz=h?h.z:ball.z,palla={x:px,z:pz};
  // v1.83, doppio centroboa: nessuno da lasciare libero. Chi marca i due esterni esce sul suo uomo se ha la palla, altrimenti si abbassa
  // davanti a quello dei due al centro che gli è più vicino, sulla linea del passaggio.
  const coppia=doppio(att);
  if(coppia&&n!==1&&n!==5){
    if(u===h||u===coppia.dentro||prof(u)<Z.basso)return null;
    const c=[boa,coppia.dentro].filter(presente).sort((a,b)=>dist(a,u)-dist(b,u))[0];if(!c||c===h)return null;
    const dx=palla.x-c.x,dz=palla.z-c.z,l=Math.hypot(dx,dz)||1,r=Math.min(Z.davanti,l*.5);
    return {...punto(clamp(prof(c)+dx*dir/l*r,1.4,6),c.z+dz/l*r),emme:'davanti',guarda:true};
  }
  if(n===3){
    if(!presente(boa)||prof(boa)>Z.boaFuori||Math.abs(boa.z)>3.2||prof(u)<Z.fuori)return null;
    // Davanti alla boa, sulla linea del passaggio, sempre con gli occhi sulla palla (Ale: «in modo da intercettare l'eventuale passaggio»). Il compagno che la marca è dall'altra parte.
    const dx=palla.x-boa.x,dz=palla.z-boa.z,l=Math.hypot(dx,dz)||1,r=Math.min(Z.davanti,l*.5);
    return {...punto(clamp(prof(boa)+dx*dir/l*r,1.4,6),boa.z+dz/l*r),emme:'davanti',guarda:true};
  }
  if(n===2||n===4){
    const tre=uomoAlTre(att);
    if(!tre||prof(u)<Z.basso)return null;
    // Quota di strada dal suo uomo al 3, sulla linea fra i due: metà con la palla al 3 o dall'altra parte, più vicino al suo uomo con
    // la palla all'ala del suo lato (il passaggio dopo è per lui). Solo con la palla al suo uomo scende fra lui e la porta.
    const suo=u===h,lato=Math.sign(u.z)||1,sulTre=h===tre;
    const g=sulTre?aggressore(t,att,tre,ogx,dir):null;
    if(g?.p===p){
      // Gli va incontro dalla parte della porta, sulla linea verso chi entra.
      const e=att.players.filter(q=>presente(q)&&q!==tre&&entra(q,ogx,dir)).sort((a,b)=>dist(a,p)-dist(b,p))[0],ex=(e?.x??ogx)-tre.x,ez=(e?.z??0)-tre.z,el=Math.hypot(ex,ez)||1;
      return {x:tre.x+ex/el*Z.aggredisce.davanti,z:tre.z+ez/el*Z.aggredisce.davanti,sprint:true,emme:'aggredisce'};
    }
    const k=suo?Z.spola[0]:sulTre?Z.spola[2]:pz*lato>1.5?Z.spola[1]:Z.spola[3];
    const x=u.x+(tre.x-u.x)*k,z=u.z+(tre.z-u.z)*k,gx=ogx-x,gz=-z,l=Math.hypot(gx,gz)||1;
    const giu=suo?Math.min(Z.giu,Math.max(0,l-Z.basso)):0;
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
