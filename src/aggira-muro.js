// ATTORNO AL BRACCIO DEL DIFENSORE (v2.27). Dal quinto video di partite vere mandato da Ale, «serie di finte e tiro a rimbalzo»: chi tira ha davanti un
// uomo con il braccio alto; dopo le finte non passa sopra, il braccio si allarga di lato e basso, la palla esce accanto a quel braccio e rimbalza
// sull'acqua davanti al portiere. Vale da solo, per chi gioca e per il computer, quando prima si è fintato e davanti c'è qualcuno da aggirare.
// Qui: quando succede e da dove parte la palla (tiri.js). Numeri: AGGIRA in taratura.js; il disegno è AGGIRA_VISTA in grafica/tiro-plask-vista.js.
import { AGGIRA as A } from './taratura.js';
import { game, goalX, other } from './stato.js';
export function aggiraMuro(p){
  if(!(p.fakeCount>0)||game.time-(p.ultimaFintaT??-9)>A.entro) return false;
  const gx=goalX(p.team), dx=gx-p.x, dz=-p.z, l=Math.hypot(dx,dz)||1;
  if(l<A.da||l>A.a) return false;
  const v=p.mano==='S'?-1:1; let davanti=false;
  for(const q of other(p.team).players){
    if(q.isGK||q.excluded||q.uscendo) continue;
    const x=q.x-p.x, z=q.z-p.z, avanti=(x*dx+z*dz)/l, fuori=(z*dx-x*dz)/l*v;      // fuori: metri dalla parte del braccio che tira
    if(avanti<-0.3||avanti>A.davanti[1]) continue;
    if(fuori>A.lato[1]&&fuori<A.libero) return false;      // da quella parte c'è già qualcuno: la palla gli finirebbe addosso
    if(avanti>=A.davanti[0]&&fuori>=A.lato[0]&&fuori<=A.lato[1]&&!(q.stunUntil>game.time)) davanti=true;
  }
  return davanti;
}
export function staccoAggira(p){
  const G=A.stacco, dx=goalX(p.team)-p.x, l=Math.hypot(dx,p.z)||1, fx=dx/l, fz=-p.z/l, v=p.mano==='S'?-1:1;
  return [p.x+fx*G.avanti-fz*v*G.fuori,G.su,p.z+fz*G.avanti+fx*v*G.fuori];
}
// Il palo da mirare, quando non lo sceglie chi gioca: accanto al braccio, dalla parte del palo vicino; in diagonale su quello lontano se la palla passa lo
// stesso di lato al difensore e il portiere sta più verso il vicino
export function paloAggira(p){
  const W=staccoAggira(p), gx=goalX(p.team), z=(p.mano==='S'?-1:1)*p.team.dir, avversari=other(p.team).players, gk=avversari[0];
  if(gk?.isGK&&!gk.excluded&&gk.z*z<=0) return z;
  const passa=avversari.every(q=>{
    if(q.isGK||q.excluded||q.uscendo) return true;
    const u=(q.x-W[0])/((gx-W[0])||1); if(u<0||u*Math.abs(gx-W[0])>A.davanti[1]) return true;
    return Math.abs(W[2]+(-z-W[2])*u-q.z)>=A.braccio;
  });
  return passa?-z:z;
}
