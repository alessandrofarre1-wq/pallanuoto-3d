// Corpo originale e LOD sullo stesso arbitro: verifica Node con dati reali,
// senza browser. L'archivio viene letto esclusivamente come asset GLB.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
import {NodeIO} from '@gltf-transform/core';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {creaArbitro} from '../src/grafica/arbitro.js';

const directory=new URL('../public/modelli/',import.meta.url);
const [lodBytes,bodyBytes,auditText]=await Promise.all([
  fs.readFile(new URL('arbitro.glb',directory)),fs.readFile(new URL('arbitro-corpo-originale.glb',directory)),fs.readFile(new URL('arbitro-corpo-originale.audit.json',directory),'utf8'),
]);
const audit=JSON.parse(auditText),sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const sourceBytes=execFileSync('unzip',['-p',new URL('../dati-sorgente/spectator_crowd_complete.zip',import.meta.url).pathname,audit.sourceEntry],{maxBuffer:16*1024*1024});
const loader=new GLTFLoader();
loader.register(()=>({name:'TextureSenzaDOM',loadTexture:()=>Promise.resolve(new THREE.Texture({width:2048,height:2048}))}));
const parse=b=>loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const [gltf,body,source]=await Promise.all([parse(lodBytes),parse(bodyBytes),parse(sourceBytes)]);
const geometry=body.scene.getObjectByName('corpo_originale').geometry;
for(const g of [gltf,body,source])g.scene.updateMatrixWorld(true);
const io=new NodeIO(),[lodDoc,bodyDoc,sourceDoc]=await Promise.all([io.readBinary(lodBytes),io.readBinary(bodyBytes),io.readBinary(sourceBytes)]);
let casi=0,verticiPosa=0,erroreMassimo=0;
function prova(nome,f){f();casi++;}
function signature(accessor){const a=accessor.getArray();return {type:accessor.getType(),componentType:accessor.getComponentType(),normalized:accessor.getNormalized(),count:accessor.getCount(),sha256:sha(Buffer.from(a.buffer,a.byteOffset,a.byteLength))};}
function clipSignature(g){return g.animations.map(c=>({name:c.name,duration:c.duration,tracks:c.tracks.map(t=>[t.name,t.getInterpolation(),sha(new Uint8Array(t.times.buffer,t.times.byteOffset,t.times.byteLength)),sha(new Uint8Array(t.values.buffer,t.values.byteOffset,t.values.byteLength))])}));}
function attribute(a){const values=new Float64Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let k=0;k<a.itemSize;k++)values[i*a.itemSize+k]=a.getComponent(i,k);return [a.count,a.itemSize,a.normalized,sha(new Uint8Array(values.buffer))];}
function geometrySignature(g){return {attributes:Object.fromEntries(Object.entries(g.attributes).map(([n,a])=>[n,attribute(a)])),index:g.index?attribute(g.index):null};}
function snapshot(g){
  const nodes=[];g.scene.traverse(n=>nodes.push({name:n.name,parent:n.parent?.name,t:n.position.toArray(),q:n.quaternion.toArray(),s:n.scale.toArray(),geometry:n.geometry?geometrySignature(n.geometry):null,material:n.material?{uuid:n.material.uuid,color:n.material.color.toArray(),emissive:n.material.emissive.toArray(),map:n.material.map?.uuid,emissiveMap:n.material.emissiveMap?.uuid,metalness:n.material.metalness,roughness:n.material.roughness}:null,skin:n.skeleton?{bones:n.skeleton.bones.map(b=>[b.name,b.uuid]),inverse:n.skeleton.boneInverses.map(m=>m.toArray())}:null}));
  return JSON.stringify({nodes,clips:clipSignature(g)});
}
const beforeLOD=snapshot(gltf),beforeBody=snapshot(body);
prova('raw geometry originale, provenienza e nessun duplicato',()=>{
  const r=bodyDoc.getRoot(),sourceBody=sourceDoc.getRoot().listMeshes().find(m=>m.getName()==='char1').listPrimitives()[0],p=r.listMeshes()[0].listPrimitives()[0];
  assert.equal(sha(sourceBytes),audit.sourceSHA256);assert.equal(sha(bodyBytes),audit.sha256);
  assert.equal(r.listMeshes().length,1);assert.equal(r.listNodes().length,1);assert.equal(r.listMeshes()[0].getName(),'corpo_originale');
  for(const list of [r.listSkins(),r.listAnimations(),r.listMaterials(),r.listTextures()])assert.equal(list.length,0);
  assert.equal(p.getIndices().getCount()/3,7840);assert.equal(p.getAttribute('POSITION').getCount(),4664);
  assert.deepEqual(signature(p.getIndices()),signature(sourceBody.getIndices()));assert.deepEqual(signature(p.getIndices()),audit.indices);
  assert.deepEqual(p.listSemantics().sort(),['JOINTS_0','NORMAL','POSITION','TEXCOORD_0','WEIGHTS_0']);
  for(const semantic of p.listSemantics()){assert.deepEqual(signature(p.getAttribute(semantic)),signature(sourceBody.getAttribute(semantic)));assert.deepEqual(signature(p.getAttribute(semantic)),audit.attributes[semantic]);}
  assert.equal(r.getExtras().sourceSHA256,audit.sourceSHA256);assert.equal(r.getExtras().sourceGeometrySHA256,audit.sourceGeometrySHA256);assert.deepEqual(r.getExtras().sourceJointOrder,audit.sourceJointOrder);
  assert.ok(!body.scene.getObjectByName('corpo_originale').isSkinnedMesh);assert.ok(geometry.getAttribute('skinIndex'));assert.ok(geometry.getAttribute('skinWeight'));
});
prova('23 ossa, matrici inverse e otto clip compatibili',()=>{
  const a=lodDoc.getRoot().listSkins()[0],b=sourceDoc.getRoot().listSkins()[0];
  assert.equal(a.listJoints().length,23);assert.deepEqual(a.listJoints().map(n=>n.getName()),audit.sourceJointOrder);
  assert.deepEqual(a.listJoints().map(n=>n.getName()),b.listJoints().map(n=>n.getName()));
  assert.deepEqual(signature(a.getInverseBindMatrices()),signature(b.getInverseBindMatrices()));assert.equal(signature(a.getInverseBindMatrices()).sha256,audit.sourceInverseBindSHA256);
  assert.equal(gltf.animations.length,8);assert.deepEqual(clipSignature(gltf),clipSignature(source));
});
prova('pesi raw e indici osso validi, conservati da Three senza Skin',()=>{
  const p=bodyDoc.getRoot().listMeshes()[0].listPrimitives()[0],w=geometry.getAttribute('skinWeight'),j=geometry.getAttribute('skinIndex');
  let maxJoint=0;
  for(let i=0;i<w.count;i++){let sum=0;for(let k=0;k<4;k++){const weight=w.getComponent(i,k),joint=j.getComponent(i,k);assert.ok(weight>=0&&weight<=1&&Number.isFinite(weight));assert.ok(Number.isInteger(joint)&&joint>=0&&joint<23);sum+=weight;maxJoint=Math.max(maxJoint,joint);}assert.ok(Math.abs(sum-1)<2e-7);}
  assert.equal(maxJoint,22);
  for(const [semantic,name]of Object.entries({POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',JOINTS_0:'skinIndex',WEIGHTS_0:'skinWeight'})){const a=geometry.getAttribute(name).array;assert.equal(sha(Buffer.from(a.buffer,a.byteOffset,a.byteLength)),signature(p.getAttribute(semantic)).sha256);}
});
prova('geometria originale deformata dalle otto clip esistenti',()=>{
  const model=clone(gltf.scene),mesh=model.getObjectByName('char1'),reference=source.scene.getObjectByName('char1');mesh.geometry=geometry;
  const mixer=new THREE.AnimationMixer(model),sourceMixer=new THREE.AnimationMixer(source.scene);
  assert.deepEqual(mesh.skeleton.boneInverses.map(m=>m.toArray()),reference.skeleton.boneInverses.map(m=>m.toArray()));
  for(let c=0;c<gltf.animations.length;c++){
    mixer.stopAllAction();sourceMixer.stopAllAction();mixer.clipAction(gltf.animations[c]).reset().play();sourceMixer.clipAction(source.animations[c]).reset().play();
    for(const phase of [0,.37,.73]){
      const t=phase*gltf.animations[c].duration;mixer.setTime(t);sourceMixer.setTime(t);model.updateMatrixWorld(true);source.scene.updateMatrixWorld(true);
      for(let vertex=0;vertex<geometry.getAttribute('position').count;vertex+=37){
        const actual=mesh.applyBoneTransform(vertex,new THREE.Vector3().fromBufferAttribute(geometry.getAttribute('position'),vertex));
        const expected=reference.applyBoneTransform(vertex,new THREE.Vector3().fromBufferAttribute(reference.geometry.getAttribute('position'),vertex));
        const error=actual.distanceTo(expected);erroreMassimo=Math.max(erroreMassimo,error);verticiPosa++;
        assert.ok(error<1e-6,`${gltf.animations[c].name}/${phase}/${vertex}: ${error}m`);
      }
    }
  }
  mixer.stopAllAction();sourceMixer.stopAllAction();
});
const scene=new THREE.Scene(),arbitro=creaArbitro(scene,gltf,geometry),corpo=arbitro.obj.getObjectByName('char1');
const material=corpo.material,skeleton=corpo.skeleton,leggera=corpo.geometry;
function cameraDistance(distance){const camera=new THREE.PerspectiveCamera(42,844/390,.1,200);camera.position.copy(arbitro.obj.position).add(new THREE.Vector3(0,0,distance));camera.lookAt(arbitro.obj.position);camera.updateMatrixWorld(true);return camera;}
function cameraPixels(px){return cameraDistance(1.8*390/(2*Math.tan(42*Math.PI/360)*px));}
function posa(){const bones=[];arbitro.obj.traverse(n=>{if(n.isBone)bones.push([n.name,n.position.toArray(),n.quaternion.toArray(),n.scale.toArray()]);});const d=arbitro.diagnosi();delete d.triangoli;delete d.originale;return JSON.stringify({bones,diagnosi:d});}
prova('lontano 1984 triangoli, vicino corpo originale e altezza 1,80 m',()=>{
  arbitro.prepara(cameraDistance(50),390);assert.equal(arbitro.diagnosi().triangoli,1984);assert.equal(arbitro.diagnosi().originale,false);assert.equal(corpo.geometry,leggera);
  arbitro.prepara(cameraDistance(3),390);assert.equal(arbitro.diagnosi().triangoli,7864);assert.equal(arbitro.diagnosi().originale,true);assert.equal(corpo.geometry,geometry);
  assert.equal(arbitro.diagnosi().ossa,23);assert.equal(arbitro.diagnosi().mesh,3);assert.deepEqual(arbitro.diagnosi().scala,[1,1,1]);
  arbitro.obj.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(arbitro.obj);
  assert.ok(Math.abs(bounds.max.y-bounds.min.y-1.8)<1e-6);assert.ok(Math.abs(bounds.min.y-.3)<1e-6);
});
prova('isteresi 72/80 pixel senza oscillazioni',()=>{
  arbitro.prepara(cameraPixels(71),390);assert.equal(arbitro.diagnosi().originale,false);
  for(const px of [72.01,76,79.99]){arbitro.prepara(cameraPixels(px),390);assert.equal(arbitro.diagnosi().originale,false,'si entra nel dettaglio solo oltre 80px');}
  arbitro.prepara(cameraPixels(80.01),390);assert.equal(arbitro.diagnosi().originale,true);
  for(const px of [79.99,76,72.01]){arbitro.prepara(cameraPixels(px),390);assert.equal(arbitro.diagnosi().originale,true,'si mantiene il dettaglio fino a 72px');}
  arbitro.prepara(cameraPixels(71.99),390);assert.equal(arbitro.diagnosi().originale,false);
});
prova('swap della sola geometria, posa segnale e materiale invariati',()=>{
  arbitro.evento('cartellino-rosso','Cartellino rosso');arbitro.aggiorna(.55);const before=posa();
  for(const distance of [3,50,3,50,3]){arbitro.prepara(cameraDistance(distance),390);assert.equal(posa(),before);assert.equal(corpo.material,material);assert.equal(corpo.skeleton,skeleton);assert.equal(corpo.material.emissiveMap,gltf.scene.getObjectByName('char1').material.emissiveMap);}
  assert.equal(arbitro.diagnosi().clip,'signal_card_red');assert.equal(arbitro.diagnosi().tempoClip,.55);
  arbitro.aggiorna(0);assert.equal(posa(),before);
});
prova('argomento opzionale conserva il LOD precedente',()=>{
  const plain=creaArbitro(new THREE.Scene(),gltf);plain.prepara(cameraDistance(3),390);assert.equal(plain.diagnosi().triangoli,1984);assert.equal(plain.diagnosi().originale,false);
});
prova('fonti GLTF immutabili dopo clone, animazione e cambi LOD',()=>{assert.equal(snapshot(gltf),beforeLOD);assert.equal(snapshot(body),beforeBody);});
console.log(`PASS arbitro dettaglio: ${casi} casi Node, 7840tri originali raw esatti, 23ossa/8clip, ${verticiPosa} vertici animati, errore massimo ${erroreMassimo.toExponential(3)}m; LOD1984/7864, isteresi72/80px, posa/materiali/fonti immutati.`);
