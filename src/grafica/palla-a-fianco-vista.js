// v1.76, dirottamento e levarpalla (palla-a-fianco.js) nel disegno: chi nuota a fianco entra con il braccio teso, quello dalla parte della
// palla, fra le braccia dell'avversario. Nel dirottamento il palmo sposta la palla verso di sé; nel levarpalla la mano passa sotto, con il
// palmo al cielo, e le dita la fanno saltare. Solo disegno: la palla la muove il gioco.
import { VIS, clamp } from '../costanti.js';
import { ball, game } from '../stato.js';
import { FIANCO } from '../taratura.js';
const morbida=k=>k*k*(3-2*k);
export const GESTO_FIANCO=Object.freeze({ durata:.5, arriva:.24, resta:.52, braccio:.56, slancio:.24 });      // slancio: di quanto la spalla può sporgersi per arrivare sulla palla
/** Quanto pesa il gesto adesso (0-1) e a che punto è; null se non c'è. */
export function gestoFianco(p,tempo=game.time){
  const g=p.manoFianco; if(!g) return null;
  const u=(tempo-g.t)/GESTO_FIANCO.durata; if(u<0||u>=1) return null;
  const G=GESTO_FIANCO; return { u, peso:u<G.arriva?morbida(u/G.arriva):u<G.resta?1:1-morbida((u-G.resta)/(1-G.resta)), sotto:g.sotto, preso:g.preso, da:g.a };
}
export function posaManoFianco(p,V,T,braccio){
  if(p.excluded||p.isGK||ball.holder===p) return false;
  const g=gestoFianco(p); if(!g) return false;
  // la palla di chi viene affiancato; appena si stacca, la palla vera, finché il braccio ci arriva
  const c=g.da, P=ball.holder===c||ball.state!=='free'?{x:c.x+c.fx*FIANCO.palla,z:c.z+c.fz*FIANCO.palla,y:.1}:ball;
  const dx=P.x-p.x, dz=P.z-p.z, av=(dx*p.fx+dz*p.fz)/VIS, la=(-dx*p.fz+dz*p.fx)/VIS, l=Math.hypot(av,la)||1, s=la>=0?1:-1;
  // il corpo si allunga verso la palla: tutto quello che manca al braccio teso, la spalla più del petto, il bacino quasi niente
  const sp=V[s>0?'sR':'sL'], manca=clamp(Math.hypot(av-sp[0],la-sp[2])-GESTO_FIANCO.braccio,.05,GESTO_FIANCO.slancio)*g.peso;
  for(const [key,k] of [['chest',.7],['head',.7],['hip',.25],[s>0?'sR':'sL',1],[s>0?'sL':'sR',.45]]){ V[key][0]+=k*manca*av/l; V[key][2]+=k*manca*la/l; }
  T.testaGiro=clamp(-Math.atan2(la,av),-.8,.8)*g.peso;
  const spalla=V[s>0?'sR':'sL'], scatto=clamp((g.u-GESTO_FIANCO.arriva)/.2,0,1);
  const y=g.sotto?-.13+.24*morbida(scatto)*(g.preso?1:.4):.07, mano=[av,y,la+(g.sotto?0:-s*.10*(g.preso?morbida(scatto):0))];
  // il braccio resta teso: se la palla è più vicina la mano la passa di poco
  const v=[mano[0]-spalla[0],mano[1]-spalla[1],mano[2]-spalla[2]], m=Math.hypot(...v)||1, k=clamp(.53/m,1,1.25);
  braccio(s,[spalla[0]+v[0]*k,mano[1],spalla[2]+v[2]*k],[-.2,.7,s*.7],g.sotto?[.15,1,-.1*s]:[.15,-.35,-s],g.sotto?-.25+.5*scatto:.12,g.peso);
  return true;
}
