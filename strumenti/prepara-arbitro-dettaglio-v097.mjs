// Estrae solo il corpo originale dell'arbitro dal pacchetto conservato come dati.
// Nessuno script del pacchetto viene eseguito. Nessun rig, clip, materiale o PNG
// viene duplicato: il runtime riusa quelli di arbitro.glb con lo stesso joint order.
// Uso: node strumenti/prepara-arbitro-dettaglio-v097.mjs
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
import {Document,NodeIO,VertexLayout} from '@gltf-transform/core';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const archive=new URL('../dati-sorgente/spectator_crowd_complete.zip',import.meta.url).pathname;
const entry='spectator_crowd/referees/referee_man.glb';
const output=new URL('../public/modelli/arbitro-corpo-originale.glb',import.meta.url);
const auditFile=new URL('../public/modelli/arbitro-corpo-originale.audit.json',import.meta.url);
const io=new NodeIO().setVertexLayout(VertexLayout.SEPARATE),sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const raw=execFileSync('unzip',['-p',archive,entry],{maxBuffer:16*1024*1024});
const original=await io.readBinary(raw),root=original.getRoot();
const sourceNode=root.listNodes().find(n=>n.getMesh()?.getName()==='char1');
const source=sourceNode.getMesh().listPrimitives()[0],skin=sourceNode.getSkin();
assert.equal(source.getIndices().getCount()/3,7840);
assert.equal(source.getAttribute('POSITION').getCount(),4664);
assert.equal(skin.listJoints().length,23);
const jointOrder=skin.listJoints().map(n=>n.getName());
function signature(accessor){
  const array=accessor.getArray();
  return {type:accessor.getType(),componentType:accessor.getComponentType(),normalized:accessor.getNormalized(),count:accessor.getCount(),sha256:sha(Buffer.from(array.buffer,array.byteOffset,array.byteLength))};
}
const attributes=Object.fromEntries(source.listSemantics().map(name=>[name,signature(source.getAttribute(name))]));
const indices=signature(source.getIndices()),inverseBind=signature(skin.getInverseBindMatrices());
const current=await io.read(new URL('../public/modelli/arbitro.glb',import.meta.url).pathname);
const currentSkin=current.getRoot().listSkins()[0];
assert.deepEqual(currentSkin.listJoints().map(n=>n.getName()),jointOrder,'stesso ordine ossa dell’arbitro in uso');
assert.deepEqual(signature(currentSkin.getInverseBindMatrices()),inverseBind,'stesse matrici inverse dell’arbitro in uso');

const document=new Document(),buffer=document.createBuffer('corpo_originale');
function copy(accessor){
  const array=accessor.getArray();
  return document.createAccessor(accessor.getName()).setBuffer(buffer).setType(accessor.getType()).setNormalized(accessor.getNormalized()).setArray(new array.constructor(array));
}
const primitive=document.createPrimitive().setMode(source.getMode()).setIndices(copy(source.getIndices()));
for(const name of source.listSemantics())primitive.setAttribute(name,copy(source.getAttribute(name)));
const metadata={sourceArchive:'dati-sorgente/spectator_crowd_complete.zip',sourceEntry:entry,sourceSHA256:sha(raw),sourceGeometrySHA256:sha(JSON.stringify({attributes,indices})),sourceJointOrder:jointOrder,sourceInverseBindSHA256:inverseBind.sha256};
document.getRoot().setExtras(metadata);
document.createScene('Corpo originale arbitro').addChild(document.createNode('corpo_originale').setMesh(document.createMesh('corpo_originale').addPrimitive(primitive)));
const bytes=await io.writeBinary(document),roundtrip=await io.readBinary(bytes),result=roundtrip.getRoot();
assert.equal(result.listMeshes().length,1);assert.equal(result.listNodes().length,1);
assert.equal(result.listSkins().length,0);assert.equal(result.listAnimations().length,0);
assert.equal(result.listMaterials().length,0);assert.equal(result.listTextures().length,0);
const final=result.listMeshes()[0].listPrimitives()[0];
assert.deepEqual(Object.fromEntries(final.listSemantics().map(name=>[name,signature(final.getAttribute(name))])),attributes,'tutti gli attributi raw identici');
assert.deepEqual(signature(final.getIndices()),indices,'indici raw identici');
const joints=final.getAttribute('JOINTS_0').getArray(),weights=final.getAttribute('WEIGHTS_0').getArray();
let maxJoint=0,minWeightSum=Infinity,maxWeightSum=-Infinity;
for(let i=0;i<weights.length;i+=4){
  let sum=0;
  for(let k=0;k<4;k++){assert.ok(Number.isInteger(joints[i+k])&&joints[i+k]>=0&&joints[i+k]<23);maxJoint=Math.max(maxJoint,joints[i+k]);assert.ok(Number.isFinite(weights[i+k])&&weights[i+k]>=0&&weights[i+k]<=1);sum+=weights[i+k];}
  assert.ok(Math.abs(sum-1)<=2e-7,'errore di somma già presente nei pesi originali Float32');
  minWeightSum=Math.min(minWeightSum,sum);maxWeightSum=Math.max(maxWeightSum,sum);
}
assert.equal(maxJoint,22);

// GLTFLoader deve mantenere skinIndex/skinWeight anche per una Mesh senza skin.
const loader=new GLTFLoader();
loader.register(()=>({name:'TextureSenzaDOM',loadTexture:()=>Promise.resolve(new THREE.Texture({width:2048,height:2048}))}));
const parse=b=>loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const loaded=await parse(bytes),sourceLoaded=await parse(raw),mesh=loaded.scene.getObjectByName('corpo_originale');
assert.ok(mesh.isMesh&&!mesh.isSkinnedMesh);assert.equal(loaded.animations.length,0);
const semantics={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',JOINTS_0:'skinIndex',WEIGHTS_0:'skinWeight'};
for(const [semantic,name] of Object.entries(semantics)){
  const actual=mesh.geometry.getAttribute(name)?.array,expected=source.getAttribute(semantic).getArray();
  assert.ok(actual,`GLTFLoader conserva ${name}`);assert.equal(actual.constructor,expected.constructor);
  assert.equal(sha(Buffer.from(actual.buffer,actual.byteOffset,actual.byteLength)),sha(Buffer.from(expected.buffer,expected.byteOffset,expected.byteLength)),`${semantic} raw identico anche in Three`);
}
const loadedIndex=mesh.geometry.index.array;
assert.equal(sha(Buffer.from(loadedIndex.buffer,loadedIndex.byteOffset,loadedIndex.byteLength)),indices.sha256);
const normalizedSourceWeights=sourceLoaded.scene.getObjectByName('char1').geometry.getAttribute('skinWeight').array;
let loaderNormalizationDifference=0;
for(let i=0;i<weights.length;i++)loaderNormalizationDifference=Math.max(loaderNormalizationDifference,Math.abs(weights[i]-normalizedSourceWeights[i]));
const audit={schema:1,...metadata,file:'arbitro-corpo-originale.glb',bytes:bytes.byteLength,sha256:sha(bytes),mesh:'corpo_originale',triangoli:7840,vertici:4664,attributes,indices,jointCount:23,maxJoint,weightSum:[minWeightSum,maxWeightSum],exactRawGeometry:true,threeLoaderPreservesSkinAttributesWithoutSkin:true,sourceLoaderWeightNormalizationMaxDifference:loaderNormalizationDifference,skins:0,clips:0,materials:0,textures:0,script:{file:'strumenti/prepara-arbitro-dettaglio-v097.mjs',sha256:sha(await fs.readFile(new URL(import.meta.url)))}};
await fs.writeFile(output,bytes);
await fs.writeFile(auditFile,JSON.stringify(audit,null,2)+'\n');
console.log(`PASS corpo arbitro originale: 7840tri/4664vertici, ${bytes.byteLength}B, cinque attributi+indici raw esatti, 23joint compatibili, nessun rig/clip/materiale/texture duplicato.`);
console.log('Differenza pesi introdotta solo dal GLTFLoader della fonte SkinnedMesh:',loaderNormalizationDifference);
