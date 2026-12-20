// Gesti del cambio, nel sistema del giocatore (x avanti, y alto). La
// comparsa attraversa realmente il bordo: qui cambia soltanto la sua posa.
import { Vector3 } from 'three';
import { PANCA } from './riserve-panchina.js';

function dolce(t,a,b){
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
}
const verso=(a,l)=>[l*Math.sin(a),l*Math.cos(a)];
const piede=new Vector3();

export function posaTuffoCambio(u,J,T){
  if(!Number.isFinite(u))return;
  const peso=1-dolce(u,.72,1);
  if(peso<=0)return;
  // Raccoglie le ginocchia, spinge con le gambe, si allunga sulle mani,
  // entra inclinato e torna orizzontale sotto la superficie.
  const spinta=dolce(u,.13,.48), arco=dolce(u,.33,.67);
  const a=.27+.35*dolce(u,0,.14)+.84*spinta+.50*arco-.34*dolce(u,.67,.91);
  const gambe=.41+.28*dolce(u,0,.14);
  const [cosciaX,cosciaY]=verso(-gambe+(a+gambe)*spinta,-.36);
  const [gambaX,gambaY]=verso(gambe+(a-gambe)*spinta,-.44);
  const torso=verso(a,.48), sep=.18, anca=[-torso[0],-.08-torso[1]], petto=[0,-.08];
  const braccia=dolce(u,.03,.35);
  function punto(nome,x,y,z){
    const p=J[nome];p[0]+=(x-p[0])*peso;p[1]+=(y-p[1])*peso;p[2]+=(z-p[2])*peso;
  }
  punto('hip',...anca,0);punto('chest',...petto,0);
  punto('head',.22*Math.sin(a),petto[1]+.22*Math.cos(a),0);
  for(const [s,n] of [[1,'R'],[-1,'L']]){
    const gin=[anca[0]+cosciaX,anca[1]+cosciaY],h=.24+.29*braccia;
    punto('k'+n,...gin,s*.10);punto('f'+n,gin[0]+gambaX,gin[1]+gambaY,s*.08);
    punto('s'+n,...petto,s*sep);
    punto('e'+n,.10+.16*Math.sin(a)*braccia,petto[1]-.12+.38*Math.cos(a)*braccia,s*(sep-.06*braccia));
    punto('h'+n,.22*(1-braccia)+h*Math.sin(a)*braccia,petto[1]-.21*(1-braccia)+h*Math.cos(a)*braccia,s*(sep-.13*braccia));
  }
  T.oriz+=(1-T.oriz)*peso;T.angoloTuffo=a*peso;
  T.nR=T.nL=[0,-1,0];
}

// La quota deriva dalla vera pianta dei piedi dell'atleta. Resta sul bordo
// nella compressione e nell'arco iniziale; le braccia attraversano per prime
// il pelo dell'acqua. Alla riemersione subentra la quota della nuotata.
export function altezzaTuffoCambio(u,R){
  const peso=1-dolce(u,.73,1);
  if(peso<=0)return;
  const O=R.corpo.ossa;
  let minima=Infinity;
  for(const o of [O.piedeD,O.puntaD,O.piedeS,O.puntaS]) minima=Math.min(minima,o.getWorldPosition(piede).y);
  const volo=Math.min(1,Math.max(0,(u-.17)/.68));
  const quota=PANCA.suolo+.028+.65*4*volo*(1-volo)-.60*volo*volo;
  R.g.position.y+=peso*(quota-minima);
  R.g.updateWorldMatrix(true,false);
}

export const pesoCinque=u=>dolce(u,0,.49)*(1-dolce(u,.70,1));
