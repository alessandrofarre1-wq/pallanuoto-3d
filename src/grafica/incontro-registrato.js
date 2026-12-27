// Tracce ottiche CMU nel bind del pallanuotista. Le due persone conservano
// lo stesso orologio e lo stesso punto di contatto, anche se la regia cambia.
import { Quaternion, Vector3 } from 'three';
import dati from './dati/incontri-cmu.js';

const ossa=dati.ossa, preparati=new WeakMap(), letture=new WeakMap();
const meta=s=>({durata:s.durata,contatto:s.contatto,distanza:s.distanza,attori:s.attori.map(a=>a.id)});
export const INCONTRI_REGISTRATI={alto:meta(dati.incontri.alto),basso:meta(dati.incontri.basso)};
export const CAMMINI_REGISTRATI=dati.cammini.map(meta);

function decodifica(b64) {
  const b=atob(b64),d=new Int16Array(b.length/2);
  for(let i=0;i<d.length;i++)d[i]=b.charCodeAt(2*i) | (b.charCodeAt(2*i+1)<<8);
  return d;
}
function tracce(attore) {
  let a=letture.get(attore);
  if(!a){
    a={pos:decodifica(attore.posizioni),dir:decodifica(attore.direzioni),rot:decodifica(attore.rotazioni),
      palmi:attore.palmi?decodifica(attore.palmi):null,dy:(attore.correzioneQuota||0)/1000};
    letture.set(attore,a);
  }
  return a;
}
function campiona(clip,n,t) {
  const a=tracce(clip.attori[n]),tempo=Math.max(0,Math.min(clip.durata,t));
  const indice=Math.min(clip.frames-2,Math.floor(tempo*clip.hz));
  const t0=indice/clip.hz,t1=Math.min((indice+1)/clip.hz,clip.durata),u=Math.min(1,(tempo-t0)/(t1-t0));
  const interp=(array,stride,j)=>(array[indice*stride+j]+(array[(indice+1)*stride+j]-array[indice*stride+j])*u)/1000;
  return {tipo:clip.tipo,attore:n,tempo,indice,u,a,x:interp(a.pos,3,0),y:interp(a.pos,3,1),z:interp(a.pos,3,2),
    fx:interp(a.dir,2,0),fz:interp(a.dir,2,1),mano:a.palmi?[interp(a.palmi,3,0),interp(a.palmi,3,1),interp(a.palmi,3,2)]:null};
}
export function campionaIncontro(tipo,attore,tempoS){
  return campiona(dati.incontri[tipo],attore,tempoS);
}
// Anello completo tallone→stesso tallone. La traslazione x accumula i metri
// dei passi già completati, così il piede di appoggio continua la sua traiettoria.
export function campionaCammino(variante,tempoS){
  const clip=dati.cammini[variante],giro=Math.floor(tempoS/clip.durata);
  const s=campiona(clip,0,tempoS-giro*clip.durata);
  s.x+=giro*clip.distanza;
  return s;
}
const v=()=>new Vector3(),q=()=>new Quaternion();
const qa=q(),qb=q(),qmano=q(),qp=q(), asse=v(),perp=v(),sp=v(),gom=v(),polso=v(),dest=v(),ap=v(),dv=v(),prima=v(),dopo=v(),su=v().set(0,1,0);
function ruotaSegmento(osso,origine,da,a){
  prima.copy(da).sub(origine).normalize();dopo.copy(a).sub(origine).normalize();
  osso.getWorldQuaternion(qa);qb.setFromUnitVectors(prima,dopo).multiply(qa);
  osso.parent.getWorldQuaternion(qp);osso.quaternion.copy(qp.invert().multiply(qb));osso.updateWorldMatrix(false,true);
}
function conservaContatto(R,p,s,yaw){
  const meta=INCONTRI_REGISTRATI[s.tipo],d=Math.abs(s.tempo-meta.contatto);
  if(d>=.14)return;
  // Raccordo breve per le differenze di statura e di lunghezza della mano
  // tra gli interpreti ripresi e gli atleti in vasca. La rotazione del palmo
  // e il piano della piega del gomito restano quelli acquisiti.
  const blend=Math.min(1,(.14-d)/.10),peso=blend*blend*(3-2*blend);
  const C=R.corpo,O=C.ossa;
  O.bracD.getWorldPosition(sp);O.avamD.getWorldPosition(gom);O.manoD.getWorldPosition(polso);
  O.manoD.getWorldQuaternion(qmano);C.prese.D.getWorldPosition(ap);
  dest.fromArray(s.mano).applyAxisAngle(su,yaw);
  dest.x+=p.x;dest.y+=(p.quota??.31)+s.y+s.a.dy;dest.z+=p.z;
  dest.sub(ap).multiplyScalar(peso).add(polso);
  const L=sp.distanceTo(gom),M=gom.distanceTo(polso);
  asse.copy(dest).sub(sp);
  const r=Math.max(Math.abs(L-M)+.0001,Math.min(L+M-.0001,asse.length()));
  asse.normalize();perp.copy(gom).sub(sp);perp.addScaledVector(asse,-perp.dot(asse));
  if(perp.lengthSq()<1e-8)return;
  const along=(L*L-M*M+r*r)/(2*r),h=Math.sqrt(Math.max(0,L*L-along*along));
  dv.copy(sp).addScaledVector(asse,along).addScaledVector(perp.normalize(),h);
  ruotaSegmento(O.bracD,sp,gom,dv);
  O.avamD.getWorldPosition(gom);O.manoD.getWorldPosition(polso);
  ruotaSegmento(O.avamD,gom,polso,dest);
  O.manoD.parent.getWorldQuaternion(qp);
  O.manoD.quaternion.copy(qp.invert().multiply(qmano));
}
const qPasso=q(), qVerso=q();
const colloRegistrato=ossa.indexOf('neck_01'), testaRegistrata=ossa.indexOf('head');
const braccioDestro=new Set(['clavicle_r','upperarm_r','lowerarm_r','hand_r']);

function rotazioneCampione(s,indice,out) {
  const passo=ossa.length*4, o=s.indice*passo+indice*4;
  out.fromArray(s.a.rot,o).normalize();
  return out.slerp(qb.fromArray(s.a.rot,o+passo).normalize(),s.u);
}

function guardaCompagno(collo,testa,sguardo) {
  testa.getWorldQuaternion(qa);
  prima.set(0,0,1).applyQuaternion(qa);
  const angolo=Math.atan2(prima.z*sguardo.x-prima.x*sguardo.z,prima.x*sguardo.x+prima.z*sguardo.z);
  const correzione=Math.max(-.60,Math.min(.60,angolo))*sguardo.peso;
  // La torsione segue il compagno senza trascinare il busto o la mano.
  for(const osso of [collo,testa]){
    osso.getWorldQuaternion(qa);
    qa.premultiply(qVerso.setFromAxisAngle(su,correzione*(osso===collo?.45:.55)));
    osso.parent.getWorldQuaternion(qp);
    osso.quaternion.copy(qp.invert().multiply(qa));
    osso.updateWorldMatrix(false,false);
  }
}
export function applicaIncontro(R,p,s) {
  const C=R.corpo;if(!C)return false;
  let scheletro=preparati.get(C);
  if(!scheletro){scheletro=ossa.map(n=>C.radice.getObjectByName(n));preparati.set(C,scheletro);}
  const yaw=p.rotazioneIncontro||0, rapporto=R.g.scale.x*C.radice.scale.x/dati.scalaGioco;
  R.g.position.set(p.x,(p.quota??.31)+s.y*rapporto,p.z);R.g.rotation.set(0,yaw,0);
  C.ossa.bacino.position.set(0,0,0);
  for(let i=0;i<scheletro.length;i++){
    const posa=scheletro[i].quaternion;
    const presa=s.braccioPronto&&braccioDestro.has(ossa[i]) ? s.braccioPronto : s;
    rotazioneCampione(presa,i,posa);
    if(s.cammino){
      rotazioneCampione(s.cammino,i,qPasso);
      if(i===0&&s.yawCammino)qPasso.premultiply(qVerso.setFromAxisAngle(su,s.yawCammino));
      posa.slerp(qPasso,s.pesoCammino);
    }
  }
  // Il sistema ottico non ha misurato trenta falangi individuali. Si usa
  // la forma della mano del modello insieme alla rotazione acquisita del polso.
  for(const mano of C.mani||[])for(const dito of mano.dita)for(let i=0;i<3;i++)dito.ossa[i].quaternion.copy(dito.riposo[i]);
  R.g.updateWorldMatrix(true,true);
  if(s.sguardo)guardaCompagno(scheletro[colloRegistrato],scheletro[testaRegistrata],s.sguardo);
  if(s.mano){conservaContatto(R,p,s,yaw);R.g.updateWorldMatrix(true,true);}
  return true;
}
