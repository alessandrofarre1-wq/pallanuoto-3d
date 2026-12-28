// PARATA A DUE MANI (v2.31, Ale: «una vera e propria umiliazione per chi subisce e una goduria per chi para»). Il portiere che l'ha presa con tutte e due
// le mani non la lascia: i palmi restano ai lati della palla, se la porta davanti al petto e la tiene lì finché non la rimette in gioco.
// Nella serie dei rigori e nella sfida «In porta» il gioco è fermo e la palla è sua: la alza sopra la testa, ed è la sua esultanza.
// Solo disegno: posto, possesso e p.ballW (da dove parte il rilancio) non cambiano. Braccia e polsi sono quelli della parata (portiere-video.js).
import * as THREE from 'three';
import { allPlayers, ball, game } from '../stato.js';
import { trattieneDueMani } from '../decisione-parata.js';
import { portaPalmo } from './portiere-video.js';
import { aggiornaGiunture, giraMondo } from './palla-video.js';
import { raggioVistaPalla } from './dimensioni-palla.js';

// porta: s per portarla al petto; lascia: s per tornare alla mano che rilancia; davanti e sotto: dove sta rispetto alle spalle (unità del corpo);
// alza: nella serie, dopo quanti secondi la alza, in quanto tempo e dove, passando «arco» più avanti del viso;
// dietro: quanto i palmi stanno dietro la palla, non di fianco; sulla: dove appoggia il palmo (parte del raggio); gira: giro massimo dell'avambraccio (rad)
export const DUE_MANI_VISTA=Object.freeze({ porta:0.45, lascia:0.2, davanti:0.31, sotto:0.05, dietro:0.35, sulla:0.98, gira:1.4,
  alza:Object.freeze({ da:0.6, dura:0.4, davanti:0.16, su:0.6, arco:0.14 }) });
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const palla=new THREE.Vector3(),petto=new THREE.Vector3(),palmo=new THREE.Vector3(),arriva=new THREE.Vector3(),fianco=new THREE.Vector3(),fronte=new THREE.Vector3(),asse=new THREE.Vector3(),
  normale=new THREE.Vector3(),verso=new THREE.Vector3(),gomito=new THREE.Vector3(),polso=new THREE.Vector3(),q=new THREE.Quaternion();

const bloccata=p=>{const c=ball.contattoPortiere;return !!c?.dueMani&&!!c.presa&&c.chi===p.uid&&game.time>=c.t&&!p.excluded;};
// dopo la parata nella serie la palla non è più in gioco: resta disegnata fra le sue mani finché si prepara il rigore dopo
const inSerie=p=>!!game.rigoriFinali&&game.rigoriFinali.fase==='attesa'&&ball.state==='dead'&&bloccata(p);
// vero mentre la tiene con due mani e non la sta ancora rimettendo in gioco
export const tieneDueMani=p=>p.isGK&&(inSerie(p)||!p.act&&!p.charging&&!p.excluded&&trattieneDueMani(p,ball,game.time));

// dove disegnare la palla bloccata nella serie (render.js), o null
export function pallaBloccataInSerie(){ if(!game.rigoriFinali||ball.state!=='dead') return null; const p=allPlayers.find(q=>q.isGK&&inSerie(q)),s=p?.mesh?.corpo?.dueMani; return s?.peso>0&&s.contatto===ball.contattoPortiere?s.punto:null; }

// il palmo guarda la palla: gira l'avambraccio, metà lui e metà la mano
function giraPalmo(C,x,peso){
  const presa=C.prese[x],n=C.normaliPrese?.[x];if(!n)return;
  C.ossa['avam'+x].getWorldPosition(gomito);C.ossa['mano'+x].getWorldPosition(polso);asse.subVectors(polso,gomito).normalize();
  normale.copy(n).applyQuaternion(presa.getWorldQuaternion(q));verso.subVectors(palla,presa.getWorldPosition(palmo));
  normale.addScaledVector(asse,-normale.dot(asse));verso.addScaledVector(asse,-verso.dot(asse));if(normale.lengthSq()<1e-6||verso.lengthSq()<1e-6)return;
  const giro=Math.max(-DUE_MANI_VISTA.gira,Math.min(DUE_MANI_VISTA.gira,Math.atan2(gomito.crossVectors(normale,verso).dot(asse),normale.dot(verso))))*peso/2;
  giraMondo(C.ossa['avam'+x],q.setFromAxisAngle(asse,giro));giraMondo(C.ossa['mano'+x],q.setFromAxisAngle(asse,giro));
}
// Restituisce { peso, punto } della palla fra le mani (mondo), o null
export function applicaDueMani(R,p,J,dt){
  const C=R.corpo,V=DUE_MANI_VISTA,ora=tieneDueMani(p);let s=C?.dueMani;
  if(!C?.prese||!ora&&!(s?.peso>0))return null;
  s=C.dueMani||(C.dueMani={peso:0,contatto:null,t:0,da:new THREE.Vector3(),chi:null,punto:[0,0,0]});
  if(!ora&&(s.chi!==p.uid+'|'+p.num||ball.holder!==p)){s.peso=0;return null;}
  if(ora&&s.contatto!==ball.contattoPortiere){ s.contatto=ball.contattoPortiere;s.chi=p.uid+'|'+p.num;s.t=0;s.peso=1;s.da.fromArray(s.contatto.punto); }
  else s.t+=dt;
  if(!ora)s.peso=Math.max(0,s.peso-dt/V.lascia);
  const peso=ease(s.peso);if(peso<=0)return null;
  petto.set((J.sL[0]+J.sR[0])/2+V.davanti,(J.sL[1]+J.sR[1])/2-V.sotto,(J.sL[2]+J.sR[2])/2);
  if(inSerie(p)){ const k=ease((s.t-V.alza.da)/V.alza.dura);petto.x+=(V.alza.davanti-V.davanti)*k+V.alza.arco*Math.sin(Math.PI*k);petto.y+=(V.alza.su+V.sotto)*k; }
  R.g.updateWorldMatrix(true,true);R.g.localToWorld(petto);
  palla.copy(s.da).lerp(petto,ease(s.t/V.porta));
  fianco.set(0,0,1).transformDirection(R.g.matrixWorld);fronte.set(1,0,0).transformDirection(R.g.matrixWorld);
  for(const lato of [1,-1]){
    const x=lato===1?'D':'S';
    // il palmo va dal posto che avrebbe da solo a quello sulla palla secondo il peso; girandolo si sposta un poco, e torna dov'era
    palmo.copy(fianco).multiplyScalar(lato).addScaledVector(fronte,-V.dietro);palmo.y-=.12;palmo.normalize().multiplyScalar(raggioVistaPalla*V.sulla).add(palla);
    arriva.copy(C.prese[x].getWorldPosition(arriva)).lerp(palmo,peso);
    portaPalmo(R,lato,arriva,1);giraPalmo(C,x,peso);portaPalmo(R,lato,arriva,1);
  }
  R.g.updateWorldMatrix(true,true);aggiornaGiunture(R,C,J);palla.toArray(s.punto);
  return {peso,punto:s.punto};
}
