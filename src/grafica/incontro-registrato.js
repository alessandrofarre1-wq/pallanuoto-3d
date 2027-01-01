// Tracce ottiche CMU nel bind del pallanuotista. Le due persone conservano
// lo stesso orologio e lo stesso punto di contatto, anche se la regia cambia.
import { Matrix4, Quaternion, Vector3 } from 'three';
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
const qa=q(),qb=q(),qp=q(), asse=v(),perp=v(),gom=v(),polso=v(),dest=v(),ap=v(),dv=v(),prima=v(),dopo=v(),su=v().set(0,1,0);
function ruotaSegmento(osso,origine,da,a){
  prima.copy(da).sub(origine).normalize();dopo.copy(a).sub(origine).normalize();
  osso.getWorldQuaternion(qa);qb.setFromUnitVectors(prima,dopo).multiply(qa);
  osso.parent.getWorldQuaternion(qp);osso.quaternion.copy(qp.invert().multiply(qb));osso.updateWorldMatrix(false,true);
}
// Piega l'arto nel piano della posa registrata per portare il polso o la
// caviglia a destinazione, conservando l'orientamento della mano o del piede.
const origineArto=v(),snodoArto=v(),fineArto=v(),orientamentoEstremo=q();
function portaEstremo(primo,secondo,estremo,bersaglio){
  primo.getWorldPosition(origineArto);secondo.getWorldPosition(snodoArto);estremo.getWorldPosition(fineArto);
  estremo.getWorldQuaternion(orientamentoEstremo);
  const L=origineArto.distanceTo(snodoArto),M=snodoArto.distanceTo(fineArto);
  asse.copy(bersaglio).sub(origineArto);
  const r=Math.max(Math.abs(L-M)+.0001,Math.min(L+M-.0001,asse.length()));
  asse.normalize();perp.copy(snodoArto).sub(origineArto);perp.addScaledVector(asse,-perp.dot(asse));
  if(perp.lengthSq()<1e-8)return;
  const lungo=(L*L-M*M+r*r)/(2*r),h=Math.sqrt(Math.max(0,L*L-lungo*lungo));
  dv.copy(origineArto).addScaledVector(asse,lungo).addScaledVector(perp.normalize(),h);
  ruotaSegmento(primo,origineArto,snodoArto,dv);
  secondo.getWorldPosition(snodoArto);estremo.getWorldPosition(fineArto);
  ruotaSegmento(secondo,snodoArto,fineArto,bersaglio);
  estremo.parent.getWorldQuaternion(qp);
  estremo.quaternion.copy(qp.invert().multiply(orientamentoEstremo));
}
function conservaContatto(R,p,s,yaw){
  const meta=INCONTRI_REGISTRATI[s.tipo],d=Math.abs(s.tempo-meta.contatto);
  if(d>=.14)return;
  // Raccordo breve per le differenze di statura e di lunghezza della mano
  // tra gli interpreti ripresi e gli atleti in vasca. La rotazione del palmo
  // e il piano della piega del gomito restano quelli acquisiti.
  const blend=Math.min(1,(.14-d)/.10),peso=blend*blend*(3-2*blend);
  const C=R.corpo,O=C.ossa;
  O.manoD.getWorldPosition(polso);C.prese.D.getWorldPosition(ap);
  dest.fromArray(s.mano).applyAxisAngle(su,yaw);
  dest.x+=p.x;dest.y+=(p.quota??.31)+s.y+s.a.dy;dest.z+=p.z;
  dest.sub(ap).multiplyScalar(peso).add(polso);
  portaEstremo(O.bracD,O.avamD,O.manoD,dest);
}
const qPasso=q(), qVerso=q();
const colloRegistrato=ossa.indexOf('neck_01'), testaRegistrata=ossa.indexOf('head');
const braccioDestro=new Set(['clavicle_r','upperarm_r','lowerarm_r','hand_r']);

function rotazioneCampione(s,indice,out) {
  const passo=ossa.length*4, o=s.indice*passo+indice*4;
  out.fromArray(s.a.rot,o).normalize();
  return out.slerp(qb.fromArray(s.a.rot,o+passo).normalize(),s.u);
}

const indiciMani=[['D','r',-1],['S','l',1]].map(([lato,sigla,segno])=>({
  lato,segno,avambraccio:ossa.indexOf('lowerarm_'+sigla),polso:ossa.indexOf('hand_'+sigla),
}));
const falangiCammino={
  Thumb:[.14,.20,.12], Index:[.18,.37,.19], Middle:[.26,.46,.23],
  Ring:[.32,.53,.27], Pinky:[.37,.57,.30],
};
const xMano=v(),yMano=v(),zMano=v(),interno=v(),asseAvam=v(),normaleAvam=v(),incrocio=v();
const matriceMano=new Matrix4(),origineMano=q(),arrivoMano=q(),torsione=q(),asseFalange=v().set(1,0,0),asseOpposizione=v().set(0,0,1);
const dolce=t=>{const a=Math.max(0,Math.min(1,t));return a*a*(3-2*a);};

function maniInCammino(C,scheletro,p,s){
  const canale=INCONTRI_REGISTRATI[s.tipo];
  const distacco=canale?s.tempo-canale.contatto:0;
  const offerta=canale?dolce((distacco+.64)/.36)*(1-dolce((distacco-.06)/.38)):0;
  // La traccia CMU ha già il pendolo opposto alla gamba. I marker del
  // polso non descrivono il piano del palmo né la flessione delle dita.
  const fx=p.fx??s.fx,fz=p.fz??s.fz;
  for(const {lato,segno,avambraccio,polso:polsoIndice} of indiciMani){
    const apre=lato==='D'?offerta:0,rilassa=1-apre;
    const avam=scheletro[avambraccio],mano=scheletro[polsoIndice];
    if(rilassa>0){
      asseAvam.subVectors(mano.getWorldPosition(polso),avam.getWorldPosition(gom)).normalize();
      mano.getWorldQuaternion(origineMano);
      xMano.copy(asseAvam).lerp(dv.set(0,-1,0),.09).normalize().multiplyScalar(segno);
      interno.set(-segno*fz,0,segno*fx).normalize();
      zMano.copy(interno).addScaledVector(xMano,-interno.dot(xMano)).normalize();
      yMano.crossVectors(zMano,xMano);
      arrivoMano.setFromRotationMatrix(matriceMano.makeBasis(xMano,yMano,zMano));
      // La pronazione è sull'avambraccio. Il polso conserva solo la minima
      // flessione fra la direzione del pendolo e le prime nocche.
      avam.getWorldQuaternion(qa);
      normaleAvam.set(0,0,1).applyQuaternion(qa);
      normaleAvam.addScaledVector(asseAvam,-normaleAvam.dot(asseAvam)).normalize();
      const gira=Math.atan2(asseAvam.dot(incrocio.crossVectors(normaleAvam,zMano)),normaleAvam.dot(zMano));
      torsione.setFromAxisAngle(asseAvam,gira*rilassa);
      avam.parent.getWorldQuaternion(qp);
      avam.quaternion.copy(qp.invert().multiply(torsione.multiply(qa)));
      avam.getWorldQuaternion(qp);
      mano.quaternion.copy(qp.invert().multiply(origineMano.slerp(arrivoMano,rilassa)));
    }
    const dita=C.mani?.find(m=>m.lato===lato)?.dita;
    if(!dita)continue;
    for(const dito of dita){
      const curva=falangiCammino[dito.nome];
      for(let i=0;i<3;i++){
        const a=.016+(curva[i]-.016)*rilassa;
        dito.angoli[i]=a;
        dito.ossa[i].quaternion.copy(dito.riposo[i]).multiply(torsione.setFromAxisAngle(asseFalange,a));
      }
      if(dito.nome==='Thumb'){
        dito.opposizione=-segno*.075*rilassa;
        dito.ossa[0].quaternion.multiply(torsione.setFromAxisAngle(asseOpposizione,dito.opposizione));
      }
    }
  }
}

const primaDelPolso=q(),dopoIlPolso=q(),mediaPolso=q(),correzionePolso=q(),ancorePolso=new WeakMap();
function filtraPolso(s,indice,out){
  rotazioneCampione(campionaIncontro(s.tipo,s.attore,s.tempo-.055),indice,primaDelPolso);
  rotazioneCampione(campionaIncontro(s.tipo,s.attore,s.tempo+.055),indice,dopoIlPolso);
  rotazioneCampione(s,indice,out);
  return out.slerp(primaDelPolso.slerp(dopoIlPolso,.50),.74);
}
function accompagnaPolso(s,indice,posa){
  const contatto=INCONTRI_REGISTRATI[s.tipo].contatto,distanza=Math.abs(s.tempo-contatto);
  if(distanza>=.48)return;
  // Il filtro riduce il rumore dei marker sul polso immediatamente dopo
  // lo schiaffo. Si fissa l'intero arco al quaternione acquisito al contatto:
  // posizione, normale e velocità della mano restano continue attraverso il cinque.
  let ancora=ancorePolso.get(s.a);
  if(!ancora){
    const c=campionaIncontro(s.tipo,s.attore,contatto);
    ancora=rotazioneCampione(c,indice,q()).multiply(filtraPolso(c,indice,mediaPolso).invert());
    ancorePolso.set(s.a,ancora);
  }
  filtraPolso(s,indice,mediaPolso);
  correzionePolso.identity().slerp(ancora,1-dolce((distanza-.04)/.25));
  posa.slerp(mediaPolso.premultiply(correzionePolso),1-dolce((distanza-.30)/.18));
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
const gambe=['r','l'].map(lato=>['thigh_','calf_','foot_'].map(nome=>ossa.indexOf(nome+lato)));
function conservaAppoggi(scheletro,abbassamento){
  for(const [a,b,c] of gambe){
    const anca=scheletro[a],ginocchio=scheletro[b],caviglia=scheletro[c];
    caviglia.getWorldPosition(dest);dest.y+=abbassamento;
    portaEstremo(anca,ginocchio,caviglia,dest);
  }
}
export function applicaIncontro(R,p,s) {
  const C=R.corpo;if(!C)return false;
  let scheletro=preparati.get(C);
  if(!scheletro){scheletro=ossa.map(n=>C.radice.getObjectByName(n));preparati.set(C,scheletro);}
  const yaw=p.rotazioneIncontro||0, rapporto=R.g.scale.x*C.radice.scale.x/dati.scalaGioco;
  // Nelle file il bacino assorbiva ogni correzione verticale dei marker dei
  // piedi. Lasciane una parte come nel passo normale, il resto lo assorbono
  // le ginocchia. Posizione e orientamento di ciascun piede restano quelli
  // acquisiti, anche durante il trasferimento del peso.
  const abbassamento=s.saluto ? Math.max(0,s.y-.946)*.70*rapporto : 0;
  R.g.position.set(p.x,(p.quota??.31)+s.y*rapporto-abbassamento,p.z);R.g.rotation.set(0,yaw,0);
  C.ossa.bacino.position.set(0,0,0);
  for(let i=0;i<scheletro.length;i++){
    const posa=scheletro[i].quaternion;
    const presa=s.braccioPronto&&braccioDestro.has(ossa[i]) ? s.braccioPronto : s;
    rotazioneCampione(presa,i,posa);
    if(s.mano&&i===indiciMani[0].polso)accompagnaPolso(presa,i,posa);
    if(s.cammino){
      rotazioneCampione(s.cammino,i,qPasso);
      if(i===0&&s.yawCammino)qPasso.premultiply(qVerso.setFromAxisAngle(su,s.yawCammino));
      posa.slerp(qPasso,s.pesoCammino);
    }
  }
  R.g.updateWorldMatrix(true,true);
  if(abbassamento>0)conservaAppoggi(scheletro,abbassamento);
  maniInCammino(C,scheletro,p,s);
  if(s.sguardo)guardaCompagno(scheletro[colloRegistrato],scheletro[testaRegistrata],s.sguardo);
  if(s.mano){conservaContatto(R,p,s,yaw);R.g.updateWorldMatrix(true,true);}
  return true;
}
