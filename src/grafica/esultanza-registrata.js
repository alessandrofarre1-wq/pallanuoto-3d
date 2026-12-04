// Esultanze del pacchetto v12 di Ale (v1.03) sul modello del gioco. Solo disegno.
// Ale: «è un nuovo modello che ha anche delle esultanze». Il modello resta quello del gioco; delle sette esultanze del marcatore
// (strumenti/estrai-esultanze-v12.mjs) si prende la posa completa delle 52 ossa, con lo stesso metodo del tiro registrato
// (tiro-plask-vista.js): ogni osso segue la sua direzione anatomica nella clip, quindi ossa, pesi e maglia non cambiano.
// Dopo il gol il marcatore esulta con una delle sette (sempre la stessa per lo stesso gol, mai rndGrafica) finché la regia rimette
// le squadre a metà campo: la rete in diretta, poi il primo piano (esultanza-vista.js), poi il replay. Il corpo sale come nella
// clip, con le spalle che restano dove le mette il gioco in orizzontale; bacino, ginocchia e piedi sempre sott'acqua. Il viso
// resta quello delle espressioni del gioco (espressioni.js). Le giunture del gioco (p.J, p.ballW) non cambiano.
import * as THREE from 'three';
import dati from './dati/esultanze-v12.js';
const bytes=Uint8Array.from(atob(dati.packed),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer);
const valori=new Float32Array(bytes.length/2);for(let i=0;i<valori.length;i++)valori[i]=view.getInt16(i*2,true)/32767;
const N=dati.bones.length,STRIDE=N*4;
// ritardo: reazione al gol; ingresso: dalla posa in acqua alla clip; uscita: se il gol smette di valere per il marcatore (cambio,
// nuotata); giro: raccordo quando una clip più corta dell'esultanza ricomincia; bacino/ginocchio/piede: quote massime (m) nel mondo,
// come il tiro da fuori (bacino a 16 cm sotto il pelo dell'acqua); schiaffo: velocità (m/s) con cui una mano che entra in acqua
// fa lo schizzo dello schiaffo, dal più piccolo al pieno (pose.js, evento 'schiaffo' di acqua-eventi.js)
export const ESULTANZA_REGISTRATA=Object.freeze({ ritardo:0.06, ingresso:0.3, uscita:0.15, giro:0.3, bacino:-0.16, ginocchio:-0.10, piede:-0.12, schiaffo:[1.0,3.0] });
export const ESULTANZE=Object.freeze(dati.clips.map(c=>c.name));
// punti dei polsi per l'inquadratura: due per fotogramma della clip (30 al secondo) per i 1,8 s del primo piano, più il raccordo
export const MAX_PUNTI=160;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),qc=new THREE.Quaternion(),qd=new THREE.Quaternion(),qe=new THREE.Quaternion(),qp=new THREE.Quaternion(),qg=new THREE.Quaternion();
const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),matrix=new THREE.Matrix4();
const opposite=n=>n.replace(/left|right|_l$|_r$/g,s=>({left:'right',right:'left',_l:'_r',_r:'_l'})[s]);
const hash=str=>{let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};

// Quale esultanza: un numero fisso dal giocatore (id del database, altrimenti nome e numero) e dal gol della partita, così lo stesso
// gol rivisto è sempre uguale e due gol dello stesso giocatore di solito sono diversi. window.__esultanza (prove e strumenti):
// nome o indice della clip.
export function sceltaEsultanza(p,gol){
  const forzata=typeof window!=='undefined'?window.__esultanza:null;
  if(forzata!=null){const i=typeof forzata==='number'?forzata:ESULTANZE.indexOf(forzata);if(i>=0&&i<ESULTANZE.length)return i;}
  const g=p.scheda,chi=g?.id!=null?'id|'+g.id:String(p.name||'')+'|'+p.num;
  return hash(chi+'|gol|'+gol)%ESULTANZE.length;
}
function fotogramma(clip,t,out){
  const f=Math.max(0,Math.min(clip.frames-1,t*dati.fps)),i=Math.min(clip.frames-2,Math.floor(f)),u=f-i,base=(clip.offset+i)*STRIDE;
  for(let j=0;j<N;j++){const k=base+j*4;qa.fromArray(valori,k).normalize();qb.fromArray(valori,k+STRIDE).normalize();out[j].copy(qa.slerp(qb,u));}
}
// valore di una traccia per fotogramma (passo voci per fotogramma, a partire da i0) al tempo t della clip
function traccia(lista,passo,i0,clip,t){
  const f=Math.max(0,Math.min(clip.frames-1,t*dati.fps)),i=Math.min(clip.frames-2,Math.floor(f)),u=f-i,a=lista[i*passo+i0];
  return a+(lista[(i+1)*passo+i0]-a)*u;
}
// Una clip più corta dell'esultanza («celebrate», 1,6 s) ricomincia ogni P secondi: la ripetizione g≥1 parte mentre la precedente
// finisce i suoi ultimi `giro` secondi e le due si raccordano, senza salti. u: tempo nella clip; prima: tempo nella ripetizione
// precedente durante il raccordo (altrimenti null); k: peso di u.
function tempoClip(clip,t){
  const X=ESULTANZA_REGISTRATA.giro,P=clip.duration-X,g=Math.floor(Math.max(0,t)/P),u=Math.max(0,t)-g*P;
  return g>=1&&u<X?{u,prima:u+P,k:ease(u/X)}:{u,prima:null,k:1};
}
// Posa (nel sistema del giocatore) e salita in millimetri della clip al tempo t
export function campionaEsultanza(indice,t,out,altra){
  const clip=dati.clips[indice],{u,prima,k}=tempoClip(clip,t);
  fotogramma(clip,u,out);
  if(prima===null)return traccia(clip.salitaMm,1,0,clip,u);
  fotogramma(clip,prima,altra);
  for(let j=0;j<N;j++)out[j].copy(altra[j].slerp(out[j],k));
  return traccia(clip.salitaMm,1,0,clip,prima)*(1-k)+traccia(clip.salitaMm,1,0,clip,u)*k;
}
// Dove staranno i polsi tra i tempi da e a della clip, un punto per fotogramma e per mano, rispetto al punto tra le spalle nel
// sistema del giocatore (millimetri della clip; mancino allo specchio). Restituisce quanti punti ha scritto in out (x, y, z).
function puntiMani(clip,da,a,manoS,out){
  const passi=Math.max(1,Math.ceil((a-da)*dati.fps));let n=0;
  for(let i=0;i<=passi;i++){
    const t=tempoClip(clip,da+(a-da)*i/passi);
    for(const u of t.prima===null?[t.u]:[t.u,t.prima])for(let m=0;m<2&&n<MAX_PUNTI;m++,n++)for(let k=0;k<3;k++)
      // il polso destro del mancino è quello sinistro della clip visto allo specchio
      out[n*3+k]=traccia(clip.maniMm,6,(manoS?1-m:m)*3+k,clip,u)*(manoS&&k===2?-1:1);
  }
  return n;
}
function frame(axis,reference){
  a.copy(axis).normalize();b.copy(reference).addScaledVector(a,-reference.dot(a));
  if(b.lengthSq()<1e-5)b.copy(up).addScaledVector(a,-a.y);
  b.normalize();c.crossVectors(a,b).normalize();return new THREE.Quaternion().setFromRotationMatrix(matrix.makeBasis(a,b,c));
}
// Con il modello in posa di riposo (corpo.js, subito dopo il tiro registrato): per ogni osso la coda dal sistema anatomico alla sua
// rotazione, il lato opposto per i mancini e la lunghezza del busto per portare la salita della clip sul modello del gioco.
export function preparaEsultanzaRegistrata(R,C){
  R.g.updateWorldMatrix(true,true);R.g.getWorldQuaternion(qg).invert();
  const punto=o=>R.g.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
  const right=punto(C.ossa.bracD).sub(punto(C.ossa.bracS)).normalize(),front=new THREE.Vector3().crossVectors(up,right).normalize();
  const nodi=dati.bones.map((desc,index)=>{
    const osso=C.radice.getObjectByName(desc.target);if(!osso)throw new Error('Osso richiesto dalle esultanze mancante: '+desc.target);
    const pos=punto(osso),vicino=C.radice.getObjectByName(desc.child||desc.parent);
    if(!vicino)throw new Error('Riferimento anatomico mancante: '+desc.target);
    const axis=desc.child?punto(vicino).sub(pos):pos.sub(punto(vicino));
    const f=frame(axis,desc.reference==='up'?up:front),bind=osso.getWorldQuaternion(new THREE.Quaternion()).premultiply(qg);
    const mirror=dati.bones.findIndex(x=>x.target===opposite(desc.target));
    return {osso,index,mirror:mirror<0?index:mirror,tail:f.invert().multiply(bind),obiettivo:new THREE.Quaternion()};
  });
  // le rotazioni passano dal mondo all'osso dal padre al figlio: il padre deve venire prima
  nodi.forEach((n,i)=>{const padre=nodi.findIndex(x=>x.osso===n.osso.parent);if(padre>i)throw new Error('Ordine delle ossa inatteso: '+n.osso.name);});
  const spalle=punto(C.ossa.bracD).add(punto(C.ossa.bracS)).multiplyScalar(0.5);
  return {nodi,pose:nodi.map(()=>new THREE.Quaternion()),altra:nodi.map(()=>new THREE.Quaternion()),
    salita:spalle.distanceTo(punto(C.ossa.bacino))/dati.torsoMm,      // unità del gruppo del giocatore per millimetro della clip
    peso:0,daPeso:0,eta:0,attivo:false,tempo:0,clip:-1,gol:null,uid:null,numero:null,scheda:null,manoS:false,mani:new Float32Array(MAX_PUNTI*3),nMani:0,chiave:'',
    footD:new THREE.Quaternion(),toeD:new THREE.Quaternion(),footS:new THREE.Quaternion(),toeS:new THREE.Quaternion()};
}
function mondo(osso,q){osso.parent.getWorldQuaternion(qp).invert();osso.quaternion.copy(qe.copy(qp).multiply(q)).normalize();}
function abbassaEstremo(osso,figlio,y){
  osso.getWorldPosition(a);figlio.getWorldPosition(b);if(b.y<=y)return false;
  const L=a.distanceTo(b),old=b.sub(a).normalize(),dy=Math.max(-1,Math.min(1,(y-a.y)/L)),h=Math.hypot(old.x,old.z);
  if(h<1e-6)c.set(0,-1,0);else c.set(old.x*Math.sqrt(1-dy*dy)/h,dy,old.z*Math.sqrt(1-dy*dy)/h);
  qd.setFromUnitVectors(old,c);osso.getWorldQuaternion(qc).premultiply(qd);mondo(osso,qc);return true;
}
const visuali={hip:'bacino',head:'testa',sR:'bracD',sL:'bracS',eR:'avamD',eL:'avamS',hR:'manoD',hL:'manoS',kR:'gambaD',kL:'gambaS',fR:'piedeD',fL:'piedeS'};

// esulta: { tempo: secondi dal gol se p è il marcatore che esulta, altrimenti null; gol: quanti gol nella partita }.
// J: le giunture disegnate (Jv), aggiornate dal modello come nel tiro registrato. true se la posa è stata applicata.
export function applicaEsultanzaRegistrata(R,p,T,J,esulta,dt){
  const C=R.corpo,s=C?.esultanzaRegistrata;if(!s)return false;
  if(s.uid!==p.uid||s.numero!==p.num||s.scheda!==p.scheda){s.peso=s.daPeso=s.eta=0;s.attivo=false;s.clip=-1;s.gol=null;}
  s.uid=p.uid;s.numero=p.num;s.scheda=p.scheda;
  const E=ESULTANZA_REGISTRATA,attivo=Number.isFinite(esulta?.tempo);
  if(attivo){
    if(!s.attivo||s.gol!==esulta.gol){s.clip=sceltaEsultanza(p,esulta.gol);s.gol=esulta.gol;}
    s.tempo=Math.max(0,esulta.tempo-E.ritardo);s.peso=s.daPeso=ease(s.tempo/E.ingresso);s.eta=0;
  }else{s.eta+=Math.max(0,dt);s.peso=s.daPeso*(1-ease(s.eta/E.uscita));}
  s.attivo=attivo;
  const peso=s.peso*(1-ease(T.oriz||0));
  if(peso<1e-6||s.clip<0)return false;
  const su=campionaEsultanza(s.clip,s.tempo,s.pose,s.altra)*s.salita*peso,manoS=s.manoS=p.mano==='S';
  R.g.getWorldQuaternion(qg);
  for(const n of s.nodi){
    // mancino: la clip del lato opposto vista allo specchio (come il tiro registrato)
    qa.copy(s.pose[manoS?n.mirror:n.index]);if(manoS)qa.set(-qa.x,-qa.y,qa.z,qa.w);
    n.obiettivo.copy(qa.multiply(n.tail).premultiply(qg));
  }
  for(const n of s.nodi){n.osso.parent.getWorldQuaternion(qp).invert();qa.copy(n.obiettivo).premultiply(qp).normalize();n.osso.quaternion.slerp(qa,peso);}
  // spalle dove le mette il gioco, più la salita della clip in proporzione al busto; il bacino non sale oltre E.bacino
  const O=C.ossa,pv=O.bacino.position;pv.set(0,0,0);
  O.bracD.getWorldPosition(a);O.bracS.getWorldPosition(b);a.add(b).multiplyScalar(.5);C.radice.worldToLocal(a);
  pv.set(-(J.sL[2]+J.sR[2])/2/C.scala-a.x,((J.sL[1]+J.sR[1])/2+su)/C.scala-a.y,(J.sL[0]+J.sR[0])/2/C.scala-a.z);
  O.bacino.getWorldPosition(a);
  if(a.y>E.bacino){a.y=E.bacino;O.bacino.parent.worldToLocal(a);pv.copy(a);}
  for(const [thigh,knee,foot,toe,fq,tq]of [[O.cosciaD,O.gambaD,O.piedeD,O.puntaD,s.footD,s.toeD],[O.cosciaS,O.gambaS,O.piedeS,O.puntaS,s.footS,s.toeS]]){
    foot.getWorldQuaternion(fq);toe.getWorldQuaternion(tq);
    const c1=abbassaEstremo(thigh,knee,E.ginocchio),c2=abbassaEstremo(knee,foot,E.piede);
    if(c1||c2){mondo(foot,fq);mondo(toe,tq);}
  }
  // indicatori, scie e acqua seguono il modello disegnato
  for(const [key,osso]of Object.entries(visuali)){O[osso].getWorldPosition(a);R.g.worldToLocal(a);J[key][0]=a.x;J[key][1]=a.y;J[key][2]=a.z;}
  C.schiena.at(-1).getWorldPosition(a);R.g.worldToLocal(a);J.chest[0]=a.x;J.chest[1]=a.y;J.chest[2]=a.z;
  return true;
}

// INQUADRATURA del primo piano (esultanza-vista.js): dove staranno i due polsi per tutta l'esultanza vista da vicino (da e a:
// secondi dal gol), nel mondo, attorno alle spalle di adesso. La camera inquadra fin dall'inizio lo spazio che le braccia useranno,
// invece di allontanarsi e avvicinarsi a ogni gesto (nello «schiaffo all'acqua» fino a 23 cm in un fotogramma). Scrive in out fino
// a MAX_PUNTI punti (x, y, z) e ne restituisce il numero; 0 se il marcatore non sta esultando con una clip.
const _spalle=new THREE.Vector3(),_punto=new THREE.Vector3();
export function inviluppoEsultanza(R,da,a,out){
  const s=R?.corpo?.esultanzaRegistrata;
  if(!s||s.clip<0||s.peso<0.5)return 0;
  const E=ESULTANZA_REGISTRATA,chiave=s.clip+'|'+s.manoS+'|'+da+'|'+a;
  if(s.chiave!==chiave){s.nMani=puntiMani(dati.clips[s.clip],Math.max(0,da-E.ritardo),Math.max(0,a-E.ritardo),s.manoS,s.mani);s.chiave=chiave;}
  const O=R.corpo.ossa;
  O.bracD.getWorldPosition(_spalle);O.bracS.getWorldPosition(_punto);_spalle.add(_punto).multiplyScalar(0.5);R.g.worldToLocal(_spalle);
  for(let i=0;i<s.nMani;i++){_punto.fromArray(s.mani,i*3).multiplyScalar(s.salita).add(_spalle);R.g.localToWorld(_punto).toArray(out,i*3);}
  return s.nMani;
}
