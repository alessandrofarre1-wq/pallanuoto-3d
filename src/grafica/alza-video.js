// SI ALZA DAL NUOTO, copiato dal quarto video (v1.93). È il movimento più frequente della partita: più di due volte al secondo qualcuno smette di
// nuotare e si mette dritto. Prima il corpo ruotava tutto insieme in 0,2 s e i piedi passavano da dietro a sotto in un lampo. Nel video una gamba resta
// dietro, l'altra passa piegata sotto il corpo con il ginocchio avanti e si stende verso il fondo, e il busto si raddrizza dietro alle gambe.
// Solo disegno: assetto, velocità, braccia e palla restano quelli del gioco. Il busto si muove sotto alle spalle, che non si spostano.
import * as THREE from 'three';
import { aMeta } from './clip-video.js';
// ritmo: secondi di video per secondo di gioco (nel video si alza con calma, in 0,8 s); entra: secondi in cui dalla posa in cui stava nuotando si passa
// a quella del video. Chi si ferma di solito si gira anche verso la palla, di 85 gradi in mezzo secondo: le gambe partono da dove sono nell'acqua e
// raggiungono il corpo già sotto, invece di girargli dietro distese come una pala. Prima girano le spalle, poi il bacino con le gambe (segue: secondi di
// ritardo; torce: quanto al massimo, rad; bacino: la sua parte), e resta dietro la gamba dalla parte in cui si gira; esce: per passare a quello che fa dopo, fine: da quanto prima; gira: rad in un fotogramma oltre i quali si sta girando; via: se comincia un gesto; nuota: assetto oltre il quale stava nuotando.
export const ALZA_VIDEO=Object.freeze({ ritmo:1.5, entra:0.34, esce:0.3, fine:0.12, segue:0.15, torce:1.3, bacino:0.65, gira:0.03, via:0.18, nuota:0.85 });
const TRONCO={pelvis:0,spine_01:.33,spine_02:.66,spine_03:1};      // quanto ogni osso segue il giro del petto deciso dal gioco
const SOTTO=[['bacino',-.17],['gambaD',-.24],['gambaS',-.24],['piedeD',-.22],['piedeS',-.22]];      // m dal pelo dell'acqua
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);},verso=(v,meta,passo)=>v+Math.max(-passo,Math.min(passo,meta-v));
const qa=new THREE.Quaternion(),qp=new THREE.Quaternion(),qt=new THREE.Quaternion(),qi=new THREE.Quaternion(),qg=new THREE.Quaternion(),qd=new THREE.Quaternion(),braccia=[new THREE.Quaternion(),new THREE.Quaternion()],FERMO=new THREE.Quaternion(),SU=new THREE.Vector3(0,1,0);
const a=new THREE.Vector3(),b=new THREE.Vector3(),prima=new THREE.Vector3();
export function preparaAlza(nodi){
  const usati=nodi.filter(n=>n.gamba||n.nome in TRONCO);
  return {nodi:usati,petto:nodi.find(n=>n.nome==='spine_03'),pose:nodi.map(()=>new THREE.Quaternion()),adesso:usati.map(()=>new THREE.Quaternion()),da:usati.map(()=>new THREE.Quaternion()),vista:usati.map(()=>new THREE.Quaternion()),mix:1,ritardo:0,verso:null,strada:usati.map(()=>new THREE.Quaternion(0,0,0,0)),strada2:usati.map(()=>new THREE.Quaternion(0,0,0,0)),base:new THREE.Quaternion(),orma:new Float32Array(6),f:0,peso:0,attiva:false,specchio:false,nuotava:false,assetto:0};
}
// Va avanti il movimento e dice quanto conta adesso (0-1). puo: il gioco non sta facendo un gesto suo.
export function tempoAlza(s,assetto,puo,dt,clip,campiona,fps){
  const A=ALZA_VIDEO,scende=assetto<s.assetto-1e-4,risale=assetto>s.assetto+1e-4;s.assetto=assetto;
  // di quanto è girata la figura da un fotogramma all'altro
  a.set(1,0,0).applyQuaternion(s.base);const ora=Math.atan2(-a.z,a.x),gira=s.verso===null?0:Math.atan2(Math.sin(ora-s.verso),Math.cos(ora-s.verso));s.verso=ora;
  if(assetto>A.nuota)s.nuotava=true;
  if(s.nuotava&&scende&&puo){
    s.nuotava=false;
    if(!s.attiva){
      s.attiva=true;s.f=s.mix=0;
      s.da.forEach((q,i)=>s.peso===0?s.nodi[i].osso.getWorldQuaternion(q):q.copy(s.vista[i]));for(const q of s.strada)q.set(0,0,0,0);
      if(s.peso===0){
        s.ritardo=0;for(const q of s.strada2)q.set(0,0,0,0);
        if(Math.abs(gira)>A.gira)s.specchio=gira>0;      // si gira a sinistra: resta dietro la sinistra
        else{      // va dritto: resta dietro la gamba che è già più indietro
          const punti=[false,true].map(sp=>{campiona('alza',0,s.pose,s.orma,sp);let v=0;for(const n of s.nodi)if(n.gamba){n.osso.getWorldQuaternion(qa);v+=Math.abs(qi.copy(s.base).multiply(s.pose[n.index]).multiply(n.riposo).dot(qa));}return v;});
          s.specchio=punti[1]>punti[0];
        }
      }
    }
  }
  s.ritardo=Math.max(-A.torce,Math.min(A.torce,s.ritardo-gira))*Math.exp(-dt/A.segue);
  if(s.attiva&&(!puo||risale)){s.attiva=false;s.svelta=!puo;}
  if(s.attiva||s.peso>0)s.f=Math.min(clip.frames-1,s.f+dt*fps*A.ritmo);
  if(s.attiva&&s.f>=clip.frames-1-A.fine*fps*A.ritmo){s.attiva=false;s.svelta=false;}
  s.mix=Math.min(1,s.mix+dt/A.entra);
  s.peso=s.attiva?1:verso(s.peso,0,dt/(s.svelta?A.via:A.esce));
  return ease(s.peso);
}
// Mette busto e gambe del video sotto alle spalle già disegnate. s.base: il verso della figura nel mondo.
export function applicaAlza(R,C,s,peso,campiona){
  const O=C.ossa,A=ALZA_VIDEO,base=s.base;campiona('alza',s.f,s.pose,s.orma,s.specchio);
  O.bracD.getWorldQuaternion(braccia[0]);O.bracS.getWorldQuaternion(braccia[1]);O.testa.getWorldQuaternion(qt);
  O.bracD.getWorldPosition(a);O.bracS.getWorldPosition(b);prima.copy(a).add(b).multiplyScalar(.5);
  // il giro del petto già disegnato: solo quello intorno alla verticale
  s.petto.osso.getWorldQuaternion(qg).multiply(qp.copy(s.petto.riposo).invert()).premultiply(qp.copy(base).invert());
  const l=Math.hypot(qg.y,qg.w);qg.set(0,l>1e-4?qg.y/l:0,0,l>1e-4?qg.w/l:1);if(qg.w<0)qg.set(0,-qg.y,0,-qg.w);
  s.nodi.forEach((n,i)=>n.osso.getWorldQuaternion(s.adesso[i]));
  for(const [i,n] of s.nodi.entries()){
    const petto=TRONCO[n.nome]||0;qa.copy(base).multiply(qd.setFromAxisAngle(SU,s.ritardo*(n.gamba?1:A.bacino*(1-petto))));if(petto)qa.multiply(qd.copy(FERMO).slerp(qg,petto));
    qa.multiply(s.pose[n.index]).multiply(n.riposo);
    if(s.mix<1)qa.copy(aMeta(s.strada[i],qi.copy(s.da[i]),qa,ease(s.mix)));      // la partenza sta ferma nell'acqua
    aMeta(s.strada2[i],qi.copy(s.adesso[i]),qa,peso);s.vista[i].copy(qi);n.osso.parent.getWorldQuaternion(qp).invert();n.osso.quaternion.copy(qp.multiply(qi)).normalize();
  }
  // braccia e testa restano rivolte come prima, le spalle dove erano
  for(const [osso,q] of [[O.bracD,braccia[0]],[O.bracS,braccia[1]],[O.testa,qt]]){osso.parent.getWorldQuaternion(qp).invert();osso.quaternion.copy(qp.multiply(q)).normalize();}
  R.g.updateWorldMatrix(true,true);O.bracD.getWorldPosition(a);O.bracS.getWorldPosition(b);a.add(b).multiplyScalar(.5);
  const padre=O.bacino.parent;padre.worldToLocal(a);padre.worldToLocal(prima);O.bacino.position.add(prima.sub(a));
  O.puntaD?.quaternion.slerp(C.riposo.puntaD,peso);O.puntaS?.quaternion.slerp(C.riposo.puntaS,peso);
  R.g.updateWorldMatrix(true,true);
  // bacino, ginocchia e piedi restano sotto il pelo dell'acqua: se serve il corpo scende di quel poco
  let sopra=0;for(const [osso,y] of SOTTO)sopra=Math.max(sopra,O[osso].getWorldPosition(a).y-y);
  if(sopra>0){O.bacino.getWorldPosition(a);a.y-=sopra*peso;O.bacino.position.copy(padre.worldToLocal(a));R.g.updateWorldMatrix(true,true);}
}
