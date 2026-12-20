// La levetta indica la direzione di rientro. Se una spalla ostruisce quel
// tratto, il difensore nuota lungo la tangente, alla propria velocità.
import {HL,HW} from './costanti.js';
import {allPlayers,ball,ctrl,game,other,ownGoalX} from './stato.js';
import {DISTANZA_CORPI,RECUPERO_LEVETTA} from './taratura.js';

const raggio=DISTANZA_CORPI.avversari+RECUPERO_LEVETTA.spazioBracciata;
function spazioSpalla(p,att,x,z){
  let libero=Math.min(.60,HL-Math.abs(x)-.25,HW-Math.abs(z)-.25);
  for(const a of allPlayers){
    if(a===p||a===att||a.excluded||a.uscendo)continue;
    const ingombro=a.team===p.team?DISTANZA_CORPI.compagni:DISTANZA_CORPI.avversari;
    libero=Math.min(libero,Math.hypot(a.x-x,a.z-z)-ingombro);
  }
  return libero;
}
export function guidaRecupero(p,ix,iz,m,out){
  if(p!==ctrl||p.isGK||p.excluded||p.uscendo||game.state!=='play'||game.penalty||
    game.scattando||game.possTeam!==other(p.team)||ball.state==='free')return false;
  const ux=ix/m,uz=iz/m, gx=ownGoalX(p.team)-p.x,gz=-p.z, distanzaPorta=Math.hypot(gx,gz);
  if(distanzaPorta<.2||(ux*gx+uz*gz)<.50*distanzaPorta)return false;
  let att=null,dist=0,primoContatto=Infinity,vicino=false;
  for(const a of other(p.team).players){
    if(a.isGK||a.excluded||a.uscendo)continue;
    const dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz);
    if(d>=RECUPERO_LEVETTA.vicino||d<.001)continue;
    // Da lato porta il difensore controlla già lo spazio. A fianco conserva
    // il proprio comando, anche quando il portatore entra nel cono di mira.
    const avanti=dx*ux+dz*uz;
    if(dx*gx+dz*gz<-.18*d*distanzaPorta||avanti<-.06)continue;
    vicino=true;
    const scarto=Math.abs(dx*uz-dz*ux);
    if(avanti<=0||scarto>=raggio)continue;
    const ingresso=avanti-Math.sqrt(raggio*raggio-scarto*scarto);
    if(ingresso<primoContatto){att=a;dist=d;primoContatto=ingresso;}
  }
  if(!att)return vicino;
  const nx=(p.x-att.x)/dist,nz=(p.z-att.z)/dist, tx=-nz,tz=nx;
  const laterale=ux*tx+uz*tz;
  // Sceglie fra le due spalle solo quando la levetta punta quasi nel
  // centro del corpo. La preferenza laterale esplicita resta del giocatore.
  const spalla=segno=>spazioSpalla(p,att,p.x+tx*segno*.71,p.z+tz*segno*.71);
  let lato=Math.sign(laterale);
  if(Math.abs(laterale)<.22){
    const piu=spalla(1),meno=spalla(-1);
    if(Math.abs(piu-meno)>.12)lato=piu>meno?1:-1;
    else if(!lato)lato=p.team.dir;
  }
  if(spalla(lato)<-.05)return true;
  const tangent=Math.min(1,raggio/dist);
  const normale=dist<raggio?Math.min(.22,(raggio-dist)*2):-Math.sqrt(1-tangent*tangent);
  const lunghezza=Math.hypot(tangent,normale);
  out[0]=m*(normale*nx+tangent*lato*tx)/lunghezza;
  out[1]=m*(normale*nz+tangent*lato*tz)/lunghezza;
  return true;
}
