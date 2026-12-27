import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { Group, Vector3, Quaternion, SkinnedMesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { CAMMINI_REGISTRATI, INCONTRI_REGISTRATI, applicaIncontro, campionaCammino, campionaIncontro } from '../src/grafica/incontro-registrato.js';
import { VIS } from '../src/scala-grafica.js';
import { DURATA_SALUTI, passoDelSaluto } from '../src/grafica/pregara-cinque.js';

// Usiamo geometria, inverse bind, pesi, vertebre e mani originali. Nel test
// Node basta togliere i materiali dal documento GLB, senza decodificare PNG.
globalThis.ProgressEvent??=class ProgressEvent extends Event {};
async function leggiModello(path) {
  const input=readFileSync(new URL(path,import.meta.url));
  const fine=20+input.readUInt32LE(12),doc=JSON.parse(input.subarray(20,fine).toString());
  delete doc.textures;delete doc.images;delete doc.materials;delete doc.samplers;
  for(const mesh of doc.meshes)for(const p of mesh.primitives)delete p.material;
  doc.buffers[0].uri='data:application/octet-stream;base64,'+input.subarray(fine+8).toString('base64');
  return (await new GLTFLoader().parseAsync(JSON.stringify(doc),'')).scene;
}
const sorgente=await leggiModello('../src/grafica/modelli/pallanuotista.glb');
const stoffa=(await leggiModello('../public/modelli/accappatoio-pregara.glb')).getObjectByName('veste_vicina');
const vett=()=>new Vector3();
function crea(scala){
  const g=new Group(),radice=clone(sorgente);g.scale.setScalar(VIS);g.add(radice);
  const bind=(n)=>radice.getObjectByName(n);
  const bracD=bind('upperarm_r'),bracS=bind('upperarm_l'),d=bracD.getWorldPosition(vett()).distanceTo(bracS.getWorldPosition(vett()));
  radice.scale.setScalar(.4*VIS*scala/d);radice.rotation.y=Math.PI/2;
  const ossa={bacino:bind('pelvis'),bracD,bracS,avamD:bind('lowerarm_r'),manoD:bind('hand_r')};
  const R={g,corpo:{ossa,radice,prese:{D:bind('palmo_r')}}};
  let mesh;radice.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});
  const piedi=[];
  for(let i=0;i<mesh.geometry.attributes.position.count;i++){
    const p=vett().fromBufferAttribute(mesh.geometry.attributes.position,i);
    if(p.y<.14)piedi.push(i);
  }
  const veste=new SkinnedMesh(stoffa.geometry,stoffa.material);
  veste.bind(mesh.skeleton,mesh.bindMatrix);mesh.parent.add(veste);
  const anelli=[[],[]];
  for(let i=0;i<veste.geometry.attributes.position.count;i++){
    const x=veste.geometry.attributes.position.getX(i);
    if(Math.abs(x)>.65)anelli[x<0?0:1].push(i);
  }
  return {R,mesh,piedi,bind,veste,anelli};

}
const quota=.31;
function posa(att,s){
  applicaIncontro(att.R,{x:s.x,z:s.z,quota},s);att.R.g.updateMatrixWorld(true);
}
function suola(att){
  let y=Infinity;
  for(const i of att.piedi)y=Math.min(y,att.mesh.localToWorld(att.mesh.getVertexPosition(i,vett())).y);
  return y-quota;
}
function limitePolsinoNelBind(att,lato){
  // In qualunque posa la proiezione più lontana di un vertice comandato
  // dalla mano non può superarne la distanza dal polso. Per il braccio
  // superiore il centro è il gomito, che dista una lunghezza d'avambraccio.
  const n=lato===0?'r':'l',geo=att.veste.geometry;
  const w=geo.attributes.skinWeight,j=geo.attributes.skinIndex,P=geo.attributes.position;
  const inversaBind=att.mesh.skeleton.boneInverses;
  const mondoBind=(nome)=>{
    const i=att.mesh.skeleton.bones.findIndex(b=>b.name===nome);
    return vett().setFromMatrixPosition(inversaBind[i].clone().invert());
  };
  const polso=mondoBind('hand_'+n),gomito=mondoBind('lowerarm_'+n);
  const asse=polso.clone().sub(gomito),lunghezza=asse.length();asse.normalize();
  let limite=-Infinity;
  for(const i of att.anelli[lato]){
    const p=vett().fromBufferAttribute(P,i);let h=0;
    for(let k=0;k<4;k++){
      const peso=w.getComponent(i,k);if(!peso)continue;
      const osso=att.mesh.skeleton.bones[j.getComponent(i,k)].name;
      if(osso==='lowerarm_'+n)h+=peso*p.clone().sub(polso).dot(asse);
      else if(osso==='hand_'+n)h+=peso*p.distanceTo(polso);
      else if(osso==='upperarm_'+n)h+=peso*(p.distanceTo(gomito)-lunghezza);
      else throw Error('Peso esterno sul risvolto '+osso);
    }
    limite=Math.max(limite,h*VIS*att.R.corpo.radice.scale.x);
  }
  return limite;
}
function polsino(att,lato){
  const n=lato===0?'r':'l',polso=att.bind('hand_'+n).getWorldPosition(vett());
  const asse=polso.clone().sub(att.bind('lowerarm_'+n).getWorldPosition(vett())).normalize();
  let fine=-Infinity;
  for(const i of att.anelli[lato]){
    const p=att.veste.localToWorld(att.veste.getVertexPosition(i,vett()));
    fine=Math.max(fine,p.sub(polso).dot(asse));
  }
  return fine;
}
const incontri={},cammini=[],garanzia=crea(.98);
const limiteTeoricoPolsiniCm=[0,1].map(l=>100*limitePolsinoNelBind(garanzia,l));
assert.ok(limiteTeoricoPolsiniCm.every(v=>v<0));
for(const [tipo,clip] of Object.entries(INCONTRI_REGISTRATI)){
  const due=[crea(.98),crea(1.025)],alContatto=[];let normali=0,polsiniAlContatto=[],polsinoMassimo=-Infinity;
  let min=Infinity,altezzaMax=-Infinity,velocita=0,ultimo=null;
  for(let frame=0;frame<=Math.round(clip.durata*120);frame++){
    const t=frame/120;
    const c=due.map((r,j)=>{const s=campionaIncontro(tipo,j,t);posa(r,s);return r.R.corpo.prese.D.getWorldPosition(vett());});
    const d=c[0].distanceTo(c[1]);
    if(Math.abs(t-clip.contatto)<.00001){
      alContatto.push(d);
      const n=due.map(r=>vett().set(0,0,1).applyQuaternion(r.bind('hand_r').getWorldQuaternion(new Quaternion())));
      normali=n[0].dot(n[1]);polsiniAlContatto=due.map(r=>100*polsino(r,0));
    }
    for(const r of due){const y=suola(r);min=Math.min(min,y);altezzaMax=Math.max(altezzaMax,y);polsinoMassimo=Math.max(polsinoMassimo,polsino(r,0),polsino(r,1));}
    if(ultimo)velocita=Math.max(velocita,Math.max(...c.map((p,j)=>p.distanceTo(ultimo[j])))*120);
    ultimo=c;
  }
  incontri[tipo]={fonti:clip.attori,durata:clip.durata,contatto:clip.contatto,distanzaPalmiCentimetri:100*alContatto[0],minimaSuolaCm:100*min,massimaSuolaCm:100*altezzaMax,massimaVelocitaPalmo:velocita,cosenoNormaliPalmi:normali,polsiniOltrePolsoCm:polsiniAlContatto,massimoPolsinoOltrePolsoCm:100*polsinoMassimo};
  assert.ok(alContatto[0]<.015,'contatto '+tipo+' '+JSON.stringify(incontri[tipo]));
  assert.ok(normali<-.85,'Al contatto i due palmi devono fronteggiarsi');
  assert.ok(min>-.01&&altezzaMax<.01,'La suola deve poggiare sul bordo '+JSON.stringify([tipo,min,altezzaMax]));
  assert.ok(polsinoMassimo<-.01,'La manica lascia libera la mano per tutto lo scambio');
}
for(const [i,c] of CAMMINI_REGISTRATI.entries()){
  const a=crea(1),pos0=[],pos1=[];
  for(const [t,pos] of [[0,pos0],[c.durata,pos1]]){
    const s=campionaCammino(i,t);posa(a,s);
    for(const n of ['head','hand_r','ball_l','ball_r'])pos.push(a.bind(n).getWorldPosition(vett()));
  }
  let scarto=0;
  for(let j=0;j<pos0.length;j++)scarto=Math.max(scarto,pos0[j].clone().add(vett().set(c.distanza,0,0)).distanceTo(pos1[j]));
  assert.ok(scarto<1e-8);
  let min=Infinity,max=-Infinity,polsinoMax=-Infinity;
  for(let f=0;f<=Math.round(c.durata*120);f++){
    posa(a,campionaCammino(i,f/120));const y=suola(a);
    min=Math.min(min,y);max=Math.max(max,y);polsinoMax=Math.max(polsinoMax,polsino(a,0),polsino(a,1));
  }
  assert.ok(min>-.01&&max<.01,'Nel ciclo di marcia almeno un piede deve sostenere il corpo');
  cammini.push({fonte:c.attori[0],durata:c.durata,falcataMetri:c.distanza,scartoRaccordoM:scarto,suolaCm:[100*min,100*max],massimoPolsinoOltrePolsoCm:100*polsinoMax});
}
// Le due acquisizioni vengono innestate sulla marcia a bordo vasca.
const file=[crea(.98),crea(1.025)];
for(const indice of [2,3]){
  let sguardoVerificato=false,contattoVerificato=false;
  for(let f=0;f<=DURATA_SALUTI*60;f++){
    const attivi=file.map((atleta,j)=>{
      const p={i:indice,team:{idx:j,dir:j?-1:1},quota};
      passoDelSaluto(p,f/(DURATA_SALUTI*60));applicaIncontro(atleta.R,p,p.registrazione);
      atleta.R.g.updateMatrixWorld(true);
      if(p.registrazione.cammino)assert.ok(Math.abs(suola(atleta))<.015,'Il raccordo delle falcate mantiene un piede sulla sponda');
      return p.registrazione;
    });
    const s=attivi[0],clip=INCONTRI_REGISTRATI[s.tipo];
    if(!clip)continue;
    if(Math.abs(s.tempo-clip.contatto+.45)<1/120){
      for(const [j,atleta] of file.entries()){
        const testa=atleta.bind('head'),rivale=file[1-j].bind('head');
        const avanti=vett().set(0,0,1).applyQuaternion(testa.getWorldQuaternion(new Quaternion())).setY(0).normalize();
        const guarda=rivale.getWorldPosition(vett()).sub(testa.getWorldPosition(vett())).setY(0).normalize();
        assert.ok(avanti.dot(guarda)>.99,'Le due teste si orientano verso il compagno prima del contatto');
      }
      sguardoVerificato=true;
    }
    if(Math.abs(s.tempo-clip.contatto)<1/120){
      const palmi=file.map(a=>a.bind('palmo_r').getWorldPosition(vett()));
      assert.ok(palmi[0].distanceTo(palmi[1])<.015,'L’attesa della mano mantiene il contatto fra le due superfici');
      contattoVerificato=true;
    }
  }
  assert.ok(sguardoVerificato&&contattoVerificato);
}
const report={metodo:'GLB e skin originali, entrambi gli interpreti campionati a 120 Hz, statura 98% e 102,5%. Pianta e polsini misurati sui vertici deformati a ogni campione, compresi entrambi i lati in entrambe le camminate. Nelle cifre dei polsini, un valore negativo indica una distanza prima del polso. Il limite teorico usa i pesi dello skin del polsino in qualsiasi orientamento articolare. Valori destro/sinistro del modello al 98% della statura base.',limiteTeoricoPolsiniCm,incontri,cammini};
console.log(JSON.stringify(report,null,2));
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');
