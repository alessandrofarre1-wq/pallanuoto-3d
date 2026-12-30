// PARATA A DUE MANI (v2.31, Ale: «una vera e propria umiliazione per chi subisce e una goduria per chi para»). Il portiere che l'ha presa con tutte e due
// le mani non la lascia: i palmi restano ai lati della palla, se la porta davanti al petto e la tiene lì finché non la rimette in gioco.
// Nella serie dei rigori e nella sfida «In porta» il gioco è fermo e la palla è sua: la alza sopra la testa, ed è la sua esultanza.
// Presa con una mano (v2.62, sesto video del portiere del 29/12): la mano che l'ha presa le passa sopra, la porta giù in acqua davanti a lui e l'altra la
// raggiunge; resta lì finché non la rilancia o non nuota. Prima in un ottavo di secondo la palla saltava all'altra mano passando davanti alla faccia.
// Solo disegno: posto, possesso e p.ballW (da dove parte il rilancio) non cambiano. Braccia e polsi sono quelli della parata (portiere-video.js).
import * as THREE from 'three';
import { allPlayers, ball, game } from '../stato.js';
import { trattieneDueMani } from '../decisione-parata.js';
import { portaPalmo } from './portiere-video.js';
import { aggiornaGiunture, giraMondo } from './palla-video.js';
import { quotaGalleggiamentoVistaPalla, raggioVistaPalla } from './dimensioni-palla.js';

// porta: s per portarla al petto; lascia: s per tornare alla mano che rilancia; davanti e sotto: dove sta rispetto alle spalle (unità del corpo);
// alza: nella serie, dopo quanti secondi la alza, in quanto tempo e dove, passando «arco» più avanti del viso;
// dietro: quanto i palmi stanno dietro la palla, non di fianco; sulla: dove appoggia il palmo (parte del raggio); gira: giro massimo dell'avambraccio (rad)
// una: la presa con una mano. giu: s dalla presa all'acqua (nel video 8 fotogrammi, 0,30 s); lato: quanto resta al massimo dalla parte dov'era prima di venire al centro;
// centra: quando comincia e quanto ci mette; davanti: distanza dalle spalle; arco: quanto passa più avanti del viso; altra: quando parte e quanto ci mette l'altra
// mano; braccia: s in cui le braccia passano dalla posa della parata a quella con la palla; gomiti: s in cui scende il gomito della mano che l'ha presa; incrocia: parte di «lato» per il braccio opposto; nuota: da quanto è disteso la lascia (riparte a nuoto)
const UNA=Object.freeze({ giu:0.3, lato:0.26, centra:Object.freeze([0.22,0.45]), davanti:0.36, arco:0.16, altra:Object.freeze([0.12,0.5]), lascia:0.24, braccia:0.6, gomiti:0.4, incrocia:0.2, nuota:0.2 });
export const DUE_MANI_VISTA=Object.freeze({ porta:0.45, lascia:0.2, davanti:0.31, sotto:0.05, dietro:0.35, sulla:0.98, gira:1.4,
  alza:Object.freeze({ da:0.6, dura:0.4, davanti:0.16, su:0.6, arco:0.14 }),
  una:UNA });
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const palla=new THREE.Vector3(),petto=new THREE.Vector3(),palmo=new THREE.Vector3(),arriva=new THREE.Vector3(),fianco=new THREE.Vector3(),fronte=new THREE.Vector3(),asse=new THREE.Vector3(),
  normale=new THREE.Vector3(),verso=new THREE.Vector3(),gomito=new THREE.Vector3(),polso=new THREE.Vector3(),sopra=new THREE.Vector3(),q=new THREE.Quaternion();

const BRACCIO=['brac','avam','mano'];
const bloccata=p=>{const c=ball.contattoPortiere;return !!c?.dueMani&&!!c.presa&&c.chi===p.uid&&game.time>=c.t&&!p.excluded;};
// dopo la parata nella serie la palla non è più in gioco: resta disegnata fra le sue mani finché si prepara il rigore dopo
const inSerie=p=>!!game.rigoriFinali&&game.rigoriFinali.fase==='attesa'&&ball.state==='dead'&&bloccata(p);
// vero mentre la tiene con due mani e non la sta ancora rimettendo in gioco
export const tieneDueMani=p=>p.isGK&&(inSerie(p)||!p.act&&!p.charging&&!p.excluded&&trattieneDueMani(p,ball,game.time));
// vero mentre la controlla in acqua dopo una presa con una mano sola
export const controllaInAcqua=p=>{const c=ball.contattoPortiere;return p.isGK&&!!c?.presa&&!c.dueMani&&!!c.latoMano&&c.chi===p.uid&&ball.state==='held'&&ball.holder===p&&!p.act&&!p.charging&&!p.excluded&&(p.oriz||0)<UNA.nuota;};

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
  const C=R.corpo,V=DUE_MANI_VISTA;let s=C?.dueMani;const una=controllaInAcqua(p)&&s?.lasciata!==ball.contattoPortiere,ora=una||tieneDueMani(p);
  if(!C?.prese||!ora&&!(s?.peso>0))return null;
  s=C.dueMani||(C.dueMani={peso:0,contatto:null,t:0,da:new THREE.Vector3(),chi:null,punto:[0,0,0],una:0,lato:0,con:new THREE.Vector3(),lasciata:null,mani:{D:new THREE.Vector3(),S:new THREE.Vector3()},braccia:{D:BRACCIO.map(()=>new THREE.Quaternion()),S:BRACCIO.map(()=>new THREE.Quaternion())}});
  if(!ora&&(s.chi!==p.uid+'|'+p.num||ball.holder!==p)){s.peso=0;return null;}
  if(ora&&s.contatto!==ball.contattoPortiere){ s.contatto=ball.contattoPortiere;s.chi=p.uid+'|'+p.num;s.t=0;s.peso=1;s.da.fromArray(s.contatto.punto);s.una=0;s.lasciata=null;
    // la mano è quella che si vede sulla palla: nel tuffo alto è il braccio che passa sopra la testa, non quello dalla parte della palla
    if(una){ R.g.updateWorldMatrix(true,true);const vicina=x=>C.prese[x].getWorldPosition(s.mani[x]).distanceTo(s.da);s.una=vicina('D')<=vicina('S')?1:-1;
      for(const x of ['D','S']){R.g.worldToLocal(s.mani[x]);BRACCIO.forEach((o,i)=>s.braccia[x][i].copy(C.ossa[o+x].quaternion));}R.g.worldToLocal(s.con.copy(s.da));s.lato=Math.max(-UNA.lato,Math.min(UNA.lato,s.con.z));if(s.una*s.con.z<0)s.lato*=UNA.incrocia;
      const g=s.una>0?J.sR:J.sL;s.con.x-=g[0];s.con.y-=g[1];s.con.z-=g[2]; } }      // il braccio che ha passato davanti al corpo torna subito al centro
  else s.t+=dt;
  if(!ora){ s.peso=Math.max(0,s.peso-dt/(s.una?UNA.lascia:V.lascia));s.lasciata=s.contatto; }
  const peso=ease(s.peso);if(peso<=0)return null;
  petto.set((J.sL[0]+J.sR[0])/2+V.davanti,(J.sL[1]+J.sR[1])/2-V.sotto,(J.sL[2]+J.sR[2])/2);
  if(inSerie(p)){ const k=ease((s.t-V.alza.da)/V.alza.dura);petto.x+=(V.alza.davanti-V.davanti)*k+V.alza.arco*Math.sin(Math.PI*k);petto.y+=(V.alza.su+V.sotto)*k; }
  if(s.una){ petto.x+=UNA.davanti-V.davanti;petto.z+=s.lato*(1-ease((s.t-UNA.centra[0])/UNA.centra[1])); }
  R.g.updateWorldMatrix(true,true);R.g.localToWorld(petto);if(s.una)petto.y=quotaGalleggiamentoVistaPalla;
  if(s.una){ const g=s.una>0?J.sR:J.sL;R.g.localToWorld(s.da.set(g[0]+s.con.x,g[1]+s.con.y,g[2]+s.con.z)); }      // il portiere si sta ancora spostando e raddrizzando: la palla va con la sua spalla, se no gli resta davanti al viso
  palla.copy(s.da).lerp(petto,ease(s.t/(s.una?UNA.giu:V.porta)));
  fianco.set(0,0,1).transformDirection(R.g.matrixWorld);fronte.set(1,0,0).transformDirection(R.g.matrixWorld);
  const giu=s.una?ease(s.t/UNA.giu):0,insieme=s.una?ease((s.t-UNA.centra[0])/UNA.centra[1]):1,altra=s.una?ease((s.t-UNA.altra[0])/UNA.altra[1]):1;
  if(s.una)palla.addScaledVector(fronte,UNA.arco*Math.sin(Math.PI*giu));
  for(const lato of [1,-1]){
    const x=lato===1?'D':'S';
    // il palmo va dal posto che avrebbe da solo a quello sulla palla secondo il peso; girandolo si sposta un poco, e torna dov'era
    palmo.copy(fianco).multiplyScalar(lato).addScaledVector(fronte,-V.dietro);palmo.y-=.12;palmo.normalize();
    if(lato===s.una){      // la mano che l'ha presa: da dov'era sulla palla le passa sopra, poi scende al suo fianco
      R.g.localToWorld(sopra.copy(s.mani[x])).sub(s.da).normalize();polso.set(0,1,0).addScaledVector(fronte,-.35).normalize();
      sopra.lerp(polso,ease(giu*1.3)).lerp(palmo,insieme);palmo.copy(sopra).normalize();
    }
    palmo.multiplyScalar(raggioVistaPalla*V.sulla).add(palla);
    if(s.una&&lato!==s.una)palmo.copy(R.g.localToWorld(sopra.copy(s.mani[x])).lerp(palmo,altra));
    arriva.copy(C.prese[x].getWorldPosition(arriva)).lerp(palmo,peso);
    // il braccio parte da com'era nella parata: partendo dalla posa del rilancio (braccio alto) si torceva fino a 60 gradi oltre il possibile
    if(s.una){ const m=Math.max(ease(s.t/UNA.braccia),1-peso);BRACCIO.forEach((o,i)=>{const b=C.ossa[o+x];b.quaternion.copy(q.copy(s.braccia[x][i]).slerp(b.quaternion,m));});C.ossa['brac'+x].updateWorldMatrix(true,true); }
    const gira=peso*(s.una&&lato!==s.una?altra:1);const gomiti=lato===s.una?ease(s.t/UNA.gomiti):1;portaPalmo(R,lato,arriva,1,gomiti);giraPalmo(C,x,gira);portaPalmo(R,lato,arriva,1,gomiti);
  }
  R.g.updateWorldMatrix(true,true);aggiornaGiunture(R,C,J);palla.toArray(s.punto);
  return {peso,punto:s.punto};
}
