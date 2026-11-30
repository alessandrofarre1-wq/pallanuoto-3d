import assert from 'node:assert/strict';
import * as THREE from 'three';
import {aggiornaLimitiGiocatori, stimacostoScena} from '../src/grafica/limiti-disegno.js';

const EPS=1e-6;
const materiale=new THREE.MeshBasicMaterial();
const punto=new THREE.Vector3();
function camera(){
  const c=new THREE.OrthographicCamera(-5,5,5,-5,.1,100);
  c.position.set(0,0,10);c.lookAt(0,0,0);c.updateMatrixWorld(true);
  return c;
}
function frustum(c){
  return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
}
function corpo(x=0){
  const g=new THREE.Group();g.position.set(x,0,0);g.rotation.y=.7;g.scale.setScalar(1.1);
  const radice=new THREE.Group();radice.rotation.y=Math.PI/2;radice.scale.setScalar(1.025);g.add(radice);
  const pos=[],indici=[],pesi=[];
  const centri=[[0,-.8,0],[0,.4,0],[.8,.9,0],[1,.9,0]];
  for(let osso=0;osso<centri.length;osso++){
    const [x,y,z]=centri[osso];
    for(const d of [[-.08,-.04,0],[.08,-.04,0],[0,.07,.04]]){
      pos.push(x+d[0],y+d[1],z+d[2]);indici.push(osso,0,0,0);pesi.push(1,0,0,0);
    }
  }
  const geometria=new THREE.BufferGeometry();
  geometria.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometria.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indici,4));
  geometria.setAttribute('skinWeight',new THREE.Float32BufferAttribute(pesi,4));
  const mesh=new THREE.SkinnedMesh(geometria,materiale);mesh.frustumCulled=false;radice.add(mesh);
  const ossa=centri.map(()=>new THREE.Bone());
  ossa[0].position.fromArray(centri[0]);
  for(let i=1;i<ossa.length;i++){
    ossa[i].position.fromArray(centri[i]).sub(new THREE.Vector3(...centri[i-1]));ossa[i-1].add(ossa[i]);
  }
  mesh.add(ossa[0]);g.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(ossa));
  const p={x,z:0,mesh:{g,corpo:{radice,scala:1,ossa:{bacino:ossa[0],manoD:ossa[3]}}}};
  return {p,g,radice,mesh,ossa};
}
function sferaMondo(mesh){return mesh.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);}
function contieneVertici(o){
  o.g.updateMatrixWorld(true);o.mesh.skeleton.update();
  const s=sferaMondo(o.mesh);
  assert.ok(Number.isFinite(s.radius)&&s.radius>0,'limite finito e positivo');
  for(let i=0;i<o.mesh.geometry.attributes.position.count;i++){
    o.mesh.getVertexPosition(i,punto).applyMatrix4(o.mesh.matrixWorld);
    assert.ok(s.center.distanceTo(punto)<=s.radius+EPS,`vertice animato ${i} dentro la sfera`);
  }
}
function aggiornaSenzaScansioneVertici(giocatori,comparse=[]){
  const originali=[];
  for(const p of [...giocatori,...comparse])p.mesh.g.traverse(o=>{
    if(o.isSkinnedMesh){originali.push([o,o.computeBoundingSphere,o.getVertexPosition]);
      o.computeBoundingSphere=()=>{throw new Error('Scansione completa della pelle durante il fotogramma');};
      o.getVertexPosition=()=>{throw new Error('Lettura dei vertici durante il fotogramma');};}
  });
  try{aggiornaLimitiGiocatori(giocatori,comparse);}
  finally{for(const [o,calcola,vertice] of originali){o.computeBoundingSphere=calcola;o.getVertexPosition=vertice;}}
}

const vicino=corpo(),lontano=corpo(24),comparsa=corpo(-24);
const originaleGeometria=vicino.mesh.geometry,originaleScheletro=vicino.mesh.skeleton;
const indiciOriginali=vicino.mesh.geometry.attributes.skinIndex.array.slice();
const pesiOriginali=vicino.mesh.geometry.attributes.skinWeight.array.slice();
comparsa.g.visible=false;
aggiornaSenzaScansioneVertici([vicino.p,lontano.p],[comparsa.p]);
for(const o of [vicino,lontano,comparsa]){assert.equal(o.mesh.frustumCulled,true);contieneVertici(o);}
assert.equal(vicino.g.visible,true);assert.equal(comparsa.g.visible,false,'la visibilità di un cambio resta quella del gioco');
assert.equal(vicino.mesh.geometry,originaleGeometria);assert.equal(vicino.mesh.skeleton,originaleScheletro);
assert.deepEqual(vicino.mesh.geometry.attributes.skinIndex.array,indiciOriginali);
assert.deepEqual(vicino.mesh.geometry.attributes.skinWeight.array,pesiOriginali);
assert.notEqual(vicino.mesh.boundingSphere,lontano.mesh.boundingSphere,'ogni atleta ha limiti propri');
const vista=frustum(camera());
assert.equal(vista.intersectsObject(vicino.mesh),true,'nessuna esclusione del corpo al centro');
assert.equal(vista.intersectsObject(lontano.mesh),false,'un atleta fuori campo non invia la pelle alla GPU');
const visitaGruppo=vicino.g.traverse,visitaModello=vicino.radice.traverse;
vicino.g.traverse=vicino.radice.traverse=()=>{throw new Error('Visita dello scheletro già memorizzato in cache');};
try{aggiornaLimitiGiocatori([vicino.p]);}
finally{vicino.g.traverse=visitaGruppo;vicino.radice.traverse=visitaModello;}

// Posizione subacquea, scatto orizzontale e mano alta: si verificano i vertici
// deformati, dopo le trasformazioni del gruppo e del modello, non solo i joint.
for(const posa of [
  {bacino:[0,-1,0],giro:0,mano:[.8,.5,0],scala:[1.025,1.025,1.025]},
  {bacino:[-.7,-.3,.2],giro:-Math.PI/2,mano:[.9,.5,.2],scala:[1.05,1.05,1.05]},
  {bacino:[0,-.8,0],giro:.4,mano:[2.6,1.2,.3],scala:[.96,1.08,1.02]},
]){
  vicino.ossa[0].position.fromArray(posa.bacino);vicino.ossa[1].rotation.z=posa.giro;
  vicino.ossa[2].position.fromArray(posa.mano);vicino.radice.scale.fromArray(posa.scala);
  vicino.g.rotation.y+=.6;vicino.g.updateMatrixWorld(true);
  aggiornaSenzaScansioneVertici([vicino.p]);contieneVertici(vicino);
  assert.equal(vista.intersectsObject(vicino.mesh),true);
}
vicino.g.scale.set(0,1.1,1.1);vicino.g.updateMatrixWorld(true);
aggiornaSenzaScansioneVertici([vicino.p]);
assert.equal(vicino.mesh.frustumCulled,false,'una matrice non invertibile deve lasciare il corpo disegnabile');
vicino.g.scale.setScalar(1.1);vicino.g.updateMatrixWorld(true);
aggiornaSenzaScansioneVertici([vicino.p]);assert.equal(vicino.mesh.frustumCulled,true,'il culling riprende dopo una scala valida');
vicino.g.scale.x=NaN;vicino.g.updateMatrixWorld(true);aggiornaSenzaScansioneVertici([vicino.p]);
assert.equal(vicino.mesh.frustumCulled,false,'dati non finiti lasciano il corpo disegnabile');
vicino.g.scale.setScalar(1.1);vicino.g.updateMatrixWorld(true);aggiornaSenzaScansioneVertici([vicino.p]);

function corpoPesiMisti(geometriaCondivisa){
  const g=new THREE.Group(),radice=new THREE.Group();g.add(radice);
  const geo=geometriaCondivisa||new THREE.BufferGeometry();
  if(!geometriaCondivisa){
    // Un vertice lontano dai joint rende necessaria la distanza nel bind:
    // una sfera basata sui soli centri delle ossa non può contenerlo.
    geo.setAttribute('position',new THREE.Float32BufferAttribute([-.1,0,0, 2.7,2.7,.2, .2,.5,-.1, -.1,1,0, .2,1,0, 0,1.3,.1],3));
    geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(Array.from({length:6},()=>[0,1,0,0]).flat(),4));
    geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(Array.from({length:6},(_,i)=>i%2?[.6,.4,0,0]:[.25,.75,0,0]).flat(),4));
  }
  const mesh=new THREE.SkinnedMesh(geo,materiale);radice.add(mesh);
  const base=new THREE.Bone(),braccio=new THREE.Bone();braccio.position.y=1;base.add(braccio);mesh.add(base);
  g.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton([base,braccio]));
  const p={x:0,z:0,mesh:{g,corpo:{radice,scala:1,ossa:{bacino:base,manoD:braccio}}}};
  return {p,g,radice,mesh,ossa:[base,braccio]};
}
function senzaLetturaAttributi(geo,azione){
  const originali=[];
  for(const nome of ['position','skinIndex','skinWeight']){
    const a=geo.getAttribute(nome);originali.push([a,Object.getOwnPropertyDescriptor(a,'array')]);
    Object.defineProperty(a,'array',{configurable:true,get(){throw new Error(`Attributo ${nome} riletto dopo il precomputo`);}});
  }
  try{azione();}finally{for(const [a,d] of originali)Object.defineProperty(a,'array',d);}
}
const misto=corpoPesiMisti();
const geoMista=misto.mesh.geometry;
const statoGeometria=Object.fromEntries(['position','skinIndex','skinWeight'].map(k=>[k,geoMista.getAttribute(k).array.slice()]));
aggiornaSenzaScansioneVertici([misto.p]);contieneVertici(misto);
const cloneMisto=corpoPesiMisti(geoMista);cloneMisto.g.position.x=12;cloneMisto.p.x=12;
senzaLetturaAttributi(geoMista,()=>aggiornaSenzaScansioneVertici([cloneMisto.p]));
assert.equal(cloneMisto.mesh.geometry,geoMista,'i cloni mantengono la geometria originale condivisa');
assert.notEqual(cloneMisto.mesh.boundingSphere,misto.mesh.boundingSphere);contieneVertici(cloneMisto);
for(const posa of [
  ()=>{misto.ossa[0].position.set(.4,-.5,.2);misto.ossa[0].rotation.set(.3,.2,-.4);misto.ossa[1].rotation.set(.7,-.3,1.1);},
  ()=>{misto.g.scale.set(1.6,.7,1.2);misto.ossa[1].scale.set(.8,1.7,.6);misto.ossa[1].position.set(-.3,1.4,.2);},
  ()=>{misto.g.matrixAutoUpdate=false;misto.g.matrix.makeShear(.8,-.3,1.2,.5,.4,-.2).setPosition(.3,-.2,.1);},
  ()=>{misto.ossa[1].matrixAutoUpdate=false;misto.ossa[1].matrix.makeShear(-.7,.4,.9,-.2,.3,.5).setPosition(-.2,1.5,.4);},
]){
  posa();misto.g.updateMatrixWorld(true);
  senzaLetturaAttributi(geoMista,()=>aggiornaSenzaScansioneVertici([misto.p,cloneMisto.p]));
  assert.equal(misto.mesh.frustumCulled,true);contieneVertici(misto);contieneVertici(cloneMisto);
}
for(const nome of Object.keys(statoGeometria))assert.deepEqual(geoMista.getAttribute(nome).array,statoGeometria[nome],'nessuna modifica ai dati del GLB');
assert.equal(geoMista.boundingSphere,null,'nessun limite animato scritto sulla geometria condivisa');
for(const pesi of [[-.25,1.25,0,0],[.1,.1,0,0],[NaN,1,0,0]]){
  const malformato=corpoPesiMisti();malformato.mesh.geometry.getAttribute('skinWeight').setXYZW(0,...pesi);
  aggiornaSenzaScansioneVertici([malformato.p]);
  assert.equal(malformato.mesh.frustumCulled,false,'pesi non validi richiedono fail-open');
}
misto.ossa[1].matrix.elements[0]=Infinity;misto.g.updateMatrixWorld(true);
senzaLetturaAttributi(geoMista,()=>aggiornaSenzaScansioneVertici([misto.p]));
assert.equal(misto.mesh.frustumCulled,false,'anche una matrice ossea non finita richiede fail-open');

const separato=corpoPesiMisti(geoMista),controlloOssa=new THREE.Group(),scenaSeparata=new THREE.Scene();
scenaSeparata.add(separato.g,controlloOssa);controlloOssa.add(separato.ossa[0]);
separato.mesh.bindMode=THREE.DetachedBindMode;
// Il rig esterno e la maglia si muovono indipendentemente dopo lo stesso bind.
separato.g.position.set(7,-2,4);separato.g.rotation.set(.2,.9,-.3);separato.g.scale.set(.8,1.1,1.3);
controlloOssa.position.set(-1,.3,2);controlloOssa.rotation.set(-.2,.4,-.4);
controlloOssa.scale.set(1.2,.7,1.1);separato.ossa[1].rotation.set(.3,-.6,.8);
scenaSeparata.updateMatrixWorld(true);
senzaLetturaAttributi(geoMista,()=>aggiornaSenzaScansioneVertici([separato.p]));
assert.equal(separato.mesh.frustumCulled,true,'anche il bind detached usa il limite analitico');contieneVertici(separato);

function geometria(triangoli){
  const a=[];for(let i=0;i<triangoli;i++)a.push(-.1,-.1,0,.1,-.1,0,0,.1,0);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));return g;
}
function costo(scene,c=camera(),opzioni){scene.updateMatrixWorld(true);return stimacostoScena(scene,c,opzioni);}
function verificaCosto(scene,triangoli,chiamate,opzioni){
  const c=costo(scene,camera(),opzioni);assert.equal(c.triangoli,triangoli);assert.equal(c.chiamate,chiamate);
}
const scene=new THREE.Scene();
const base=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),materiale);scene.add(base);
verificaCosto(scene,12,1);
scene.background=new THREE.Texture();verificaCosto(scene,14,2);
scene.background=new THREE.Color(0x6699aa);verificaCosto(scene,12,1);
scene.background=null;
base.position.x=30;verificaCosto(scene,0,0);
base.frustumCulled=false;verificaCosto(scene,12,1);
base.position.x=0;base.frustumCulled=true;
const nascosto=new THREE.Group();nascosto.visible=false;nascosto.add(new THREE.Mesh(geometria(7),materiale));scene.add(nascosto);
const livello=new THREE.Mesh(geometria(9),materiale);livello.layers.set(1);scene.add(livello);
const folla=new THREE.Group();folla.userData.pubblico3D=true;folla.add(new THREE.Mesh(geometria(11),materiale));scene.add(folla);
verificaCosto(scene,12,1);
verificaCosto(scene,0,0,{escludi:new Set([base])});
const escluso=new THREE.Group();escluso.add(new THREE.Mesh(geometria(13),materiale));scene.add(escluso);
verificaCosto(scene,12,1,{escludi:new Set([escluso])});
scene.remove(escluso);

const geoGruppi=geometria(18);geoGruppi.setIndex(Array.from({length:54},(_,i)=>i));
geoGruppi.addGroup(0,18,0);geoGruppi.addGroup(18,18,1);geoGruppi.addGroup(36,18,2);geoGruppi.setDrawRange(6,33);
const doppio=new THREE.MeshBasicMaterial({transparent:true,side:THREE.DoubleSide,forceSinglePass:false});
const invisibile=new THREE.MeshBasicMaterial({visible:false});
const gruppi=new THREE.Mesh(geoGruppi,[materiale,doppio,invisibile]);
const gruppiScene=new THREE.Scene();gruppiScene.add(gruppi);
verificaCosto(gruppiScene,16,3);
doppio.forceSinglePass=true;verificaCosto(gruppiScene,10,2);
gruppi.material=materiale;verificaCosto(gruppiScene,11,1);

const istanze=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),materiale,8);
istanze.count=4;istanze.frustumCulled=false;
const istanzeScene=new THREE.Scene();istanzeScene.add(istanze);verificaCosto(istanzeScene,48,1);
istanze.count=0;verificaCosto(istanzeScene,0,0);
istanze.count=3;istanze.material=doppio;doppio.forceSinglePass=false;verificaCosto(istanzeScene,72,2);
doppio.forceSinglePass=true;verificaCosto(istanzeScene,36,1);

// Non viene introdotta una prova di occlusione: il muro non deve nascondere
// arti o atleti che intersecano il volume della telecamera.
const occlusione=new THREE.Scene();
const muro=new THREE.Mesh(new THREE.PlaneGeometry(9,9),materiale);muro.position.z=3;occlusione.add(muro);
occlusione.add(new THREE.Mesh(geometria(4),materiale));verificaCosto(occlusione,6,2);
console.log('PASS limiti disegno v097: skinning con pesi misti, shear e cache condivisa; fail-open, frustum, gruppi, drawRange, istanze e materiali.');
