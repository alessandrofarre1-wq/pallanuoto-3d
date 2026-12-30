// La levetta indica la direzione di rientro. Se una spalla ostruisce quel
// tratto, il difensore nuota lungo la tangente, alla propria velocità.
// v2.72 (Ale 30/12: «a volte non riesco a ripassare tra l'uomo e la porta in difesa ma ci rimango a fianco»): chi è di fianco o dietro al suo avversario e
// spinge verso la porta non perde più quasi metà della velocità per il contatto (RECUPERO_LEVETTA.contatto, fisica.js) e, appena gli è avanti con la
// spalla, chiude la strada davanti a lui. Misurato di fianco a chi nuota verso la porta a 1 m/s, puntando il posto davanti a lui: riesce 24 volte su 24
// (prima 14), partendo proprio di fianco in 1,3 s invece di 3,5.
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
// Con la strada libera la levetta porta davanti all'avversario: il punto fra lui e la porta, un po' più avanti se sta nuotando. Mai oltre 60° dal comando.
function chiudeDavanti(p,a,ux,uz,m,out){
  const L=RECUPERO_LEVETTA,gx=ownGoalX(p.team)-a.x,gz=-a.z,g=Math.hypot(gx,gz)||1,nx=gx/g,nz=gz/g;
  const avanti=Math.min(g*.6,L.davanti+L.legge*Math.max(0,(a.vx||0)*nx+(a.vz||0)*nz));
  const dx=a.x+nx*avanti-p.x,dz=a.z+nz*avanti-p.z,d=Math.hypot(dx,dz);if(d<.12)return true;
  const c=(dx*ux+dz*uz)/d;if(c<.5)return true;
  // il corpo dell'avversario non è una scorciatoia: finché gli si è di fianco si va dritti
  const k=((p.x-a.x)*dx+(p.z-a.z)*dz)/(d*d),passa=k<0&&k>-1?Math.hypot(p.x-a.x-k*dx,p.z-a.z-k*dz):raggio;
  if(passa<raggio-.02)return true;
  const x=ux*(1-L.guida)+dx/d*L.guida,z=uz*(1-L.guida)+dz/d*L.guida,l=Math.hypot(x,z)||1;
  out[0]=m*x/l;out[1]=m*z/l;return true;
}
export function guidaRecupero(p,ix,iz,m,out){
  if(p!==ctrl||p.isGK||p.excluded||p.uscendo||game.state!=='play'||game.penalty||
    game.scattando||game.possTeam!==other(p.team)||ball.state==='free')return false;
  const ux=ix/m,uz=iz/m, gx=ownGoalX(p.team)-p.x,gz=-p.z, distanzaPorta=Math.hypot(gx,gz);
  if(distanzaPorta<.2||(ux*gx+uz*gz)<.50*distanzaPorta)return false;
  let att=null,dist=0,primoContatto=Infinity,vicino=null,dv=Infinity;
  for(const a of other(p.team).players){
    if(a.isGK||a.excluded||a.uscendo)continue;
    const dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz);
    if(d>=RECUPERO_LEVETTA.vicino||d<.001)continue;
    // Da lato porta il difensore controlla già lo spazio. A fianco conserva
    // il proprio comando, anche quando il portatore entra nel cono di mira.
    const avanti=dx*ux+dz*uz;
    // v2.72: finché non è davvero davanti all'uomo (entro circa 35° dalla sua strada verso la porta) sta ancora riprendendo la posizione
    if(dx*gx+dz*gz>-RECUPERO_LEVETTA.davvero*d*distanzaPorta&&(d<dv||a===ball.holder)){vicino=a;dv=a===ball.holder?0:d;}
    if(dx*gx+dz*gz<-.18*d*distanzaPorta||avanti<-.06)continue;
    const scarto=Math.abs(dx*uz-dz*ux);
    if(avanti<=0||scarto>=raggio)continue;
    const ingresso=avanti-Math.sqrt(raggio*raggio-scarto*scarto);
    if(ingresso<primoContatto){att=a;dist=d;primoContatto=ingresso;}
  }
  if(vicino)p.riprende=game.time+RECUPERO_LEVETTA.tiene;
  if(!att)return !!vicino&&chiudeDavanti(p,vicino,ux,uz,m,out);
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
