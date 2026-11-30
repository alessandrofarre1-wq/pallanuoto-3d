// Rigenera i quattro spettatori 3D dal pacchetto fornito come soli dati.
// Uso: node strumenti/prepara-pubblico-3d-v097.mjs [cartella spectator_crowd] [uscita]
// Solo metadati bounds su asset esistenti: aggiungere --solo-bounds.
// Nessun codice del pacchetto viene importato o eseguito. Ogni GLB include
// originale e quattro LOD con lo stesso rig, 34 clip, materiale e PNG originali.
// La palette RGBA contiene quattro texel (colonne) per osso e una riga/frame.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import fs from 'node:fs/promises';
import path from 'node:path';
import {NodeIO} from '@gltf-transform/core';
import {compactPrimitive} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const names=['tank_top','coral_tee','kid_jersey','hawaiian_shirt'];
const boundsOnly=process.argv.includes('--solo-bounds');
const args=process.argv.slice(2).filter(a=>a!=='--solo-bounds');
let extracted=null;
let source;
if(args[0])source=path.resolve(args[0]);
else if(!boundsOnly){
  // Estraiamo esclusivamente i quattro asset GLB dall'archivio conservato nel
  // repository. unzip legge dati; nessuno script del pacchetto viene eseguito.
  extracted=await fs.mkdtemp(path.join(tmpdir(),'pubblico3d-v097-'));
  const archive=new URL('../dati-sorgente/spectator_crowd_complete.zip',import.meta.url).pathname;
  execFileSync('unzip',['-q',archive,...names.map(n=>'spectator_crowd/characters/'+n+'/'+n+'_fan.glb'),'-d',extracted]);
  source=path.join(extracted,'spectator_crowd');
}
const out=path.resolve(args[1]||new URL('../public/modelli/folla3d/',import.meta.url).pathname);
assert.notEqual(out,source,'output separato dagli originali');
const io=new NodeIO();
await MeshoptSimplifier.ready;
await fs.mkdir(out,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
const fps=60;
const baseWeights=[.1,.1,.1,.2,.2,...Array(23).fill(.5)];
const levels=[
 {name:'near4000',target:4000,error:.01,protect:true,weights:baseWeights},
 {name:'mid1200',target:1200,error:.025,semantic:true,extrema:'head-and-hands',weights:[...baseWeights,.45,.45,.45,.5]},
 {name:'far300-profile',target:300,error:1,semantic:true,extrema:'head',weights:[...baseWeights,.25,.25,.25,.3]},
 {name:'far180-profile',target:180,error:1,semantic:true,extrema:'head',weights:[...baseWeights,.25,.25,.25,.3]},
];
function acc(a){if(!a)return null;const x=a.getArray();return {type:a.getType(),component:a.getComponentType(),normalized:a.getNormalized(),count:a.getCount(),sha256:sha(Buffer.from(x.buffer,x.byteOffset,x.byteLength))};}
async function invariant(doc,nodeCount=Infinity){const r=doc.getRoot(),allNodes=r.listNodes(),nodes=allNodes.slice(0,nodeCount),meshes=r.listMeshes(),skins=r.listSkins(),{json}=await io.writeJSON(doc);return {
 nodes:nodes.map(n=>({name:n.getName(),t:n.getTranslation().map(x=>x||0),q:n.getRotation().map(x=>x||0),s:n.getScale().map(x=>x||0),children:n.listChildren().filter(x=>nodes.includes(x)).map(x=>nodes.indexOf(x)),mesh:meshes.indexOf(n.getMesh()),skin:skins.indexOf(n.getSkin()),extras:n.getExtras()})),
 scenes:r.listScenes().map(s=>({name:s.getName(),nodes:s.listChildren().map(n=>nodes.indexOf(n))})),
 skins:skins.map(s=>({name:s.getName(),skeleton:nodes.indexOf(s.getSkeleton()),joints:s.listJoints().map(n=>nodes.indexOf(n)),ibm:acc(s.getInverseBindMatrices())})),
 clips:r.listAnimations().map(a=>{const samplers=a.listSamplers();return {name:a.getName(),extras:a.getExtras(),channels:a.listChannels().map(c=>({node:nodes.indexOf(c.getTargetNode()),path:c.getTargetPath(),sampler:samplers.indexOf(c.getSampler())})),samplers:samplers.map(s=>({interpolation:s.getInterpolation(),input:acc(s.getInput()),output:acc(s.getOutput())}))};}),
 materials:json.materials,textures:json.textures,samplers:json.samplers,images:r.listTextures().map(t=>({name:t.getName(),mime:t.getMimeType(),size:t.getSize(),sha256:sha(t.getImage())})),
};}
function restoreTRS(glb,original){const b=Buffer.from(glb),json=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));assert.deepEqual(json.nodes.slice(0,original.nodes.length).map(n=>n.name),original.nodes.map(n=>n.name));for(let i=0;i<original.nodes.length;i++)for(const k of ['translation','rotation','scale','matrix']){if(original.nodes[i][k]!==undefined)json.nodes[i][k]=original.nodes[i][k];else delete json.nodes[i][k];}const raw=Buffer.from(JSON.stringify(json)),padded=Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,32)]),tail=b.subarray(20+b.readUInt32LE(12)),header=Buffer.from(b.subarray(0,20));header.writeUInt32LE(20+padded.length+tail.length,8);header.writeUInt32LE(padded.length,12);return Buffer.concat([header,padded,tail]);}
function vertexKey(p,i){return p.listSemantics().map(s=>{const a=p.getAttribute(s),x=a.getArray(),size=a.getElementSize()*x.BYTES_PER_ELEMENT;return s+':'+Buffer.from(x.buffer,x.byteOffset+i*size,size).toString('base64');}).join('|');}
function triangleKey(a,b,c){return [a,b,c].sort().join('\n');}
function triangleKeys(p){const ind=p.getIndices().getArray(),v=Array.from({length:p.getAttribute('POSITION').getCount()},(_,i)=>vertexKey(p,i)),keys=new Set();for(let i=0;i<ind.length;i+=3)keys.add(triangleKey(v[ind[i]],v[ind[i+1]],v[ind[i+2]]));return keys;}
function parts(p){const pos=p.getAttribute('POSITION'),n=pos.getCount(),j=p.getAttribute('JOINTS_0').getArray(),w=p.getAttribute('WEIGHTS_0').getArray(),normal=p.getAttribute('NORMAL').getArray(),uv=p.getAttribute('TEXCOORD_0').getArray(),ind=p.getIndices().getArray(),core=new Uint8Array(n),lock=new Uint8Array(n),attrs=new Float32Array(n*28),protectedKeys=new Set(),v=Array.from({length:n},(_,i)=>vertexKey(p,i));for(let i=0;i<n;i++){for(let k=0;k<4;k++)if([5,6,10,14].includes(j[i*4+k])&&w[i*4+k]>.05){core[i]=lock[i]=1;break;}attrs.set(normal.subarray(i*3,i*3+3),i*28);attrs.set(uv.subarray(i*2,i*2+2),i*28+3);for(let k=0;k<4;k++)attrs[i*28+5+j[i*4+k]]+=w[i*4+k];}for(let i=0;i<ind.length;i+=3)if(core[ind[i]]||core[ind[i+1]]||core[ind[i+2]]){protectedKeys.add(triangleKey(v[ind[i]],v[ind[i+1]],v[ind[i+2]]));lock[ind[i]]=lock[ind[i+1]]=lock[ind[i+2]]=1;}return {attrs,lock,protectedKeys,originalVertices:new Set(v)};}
function stats(p){const n=p.getAttribute('POSITION').getCount(),ind=p.getIndices().getArray(),bounds=[p.getAttribute('POSITION').getMin([]),p.getAttribute('POSITION').getMax([])];let maxJoint=0,minSum=Infinity,maxSum=-Infinity;for(const a of p.listAttributes()){assert.equal(a.getCount(),n);for(const x of a.getArray())assert.ok(Number.isFinite(x));}for(const x of ind)assert.ok(Number.isInteger(x)&&x>=0&&x<n);for(let i=0;i<n;i++){const j=p.getAttribute('JOINTS_0').getElement(i,[]),w=p.getAttribute('WEIGHTS_0').getElement(i,[]);for(const x of j){assert.ok(Number.isInteger(x)&&x>=0&&x<23);maxJoint=Math.max(maxJoint,x);}for(const x of w)assert.ok(x>=0&&x<=1);const s=w.reduce((a,b)=>a+b,0);assert.ok(Math.abs(s-1)<2e-6);minSum=Math.min(minSum,s);maxSum=Math.max(maxSum,s);}return {triangles:ind.length/3,vertices:n,bounds,maxJoint,weightSum:[minSum,maxSum]};}
function semantic(p,level,base){
 const n=p.getAttribute('POSITION').getCount(),pos=p.getAttribute('POSITION').getArray(),j=p.getAttribute('JOINTS_0').getArray(),w=p.getAttribute('WEIGHTS_0').getArray(),normal=p.getAttribute('NORMAL').getArray(),attrs=new Float32Array(n*32),lock=new Uint8Array(n),group=Array(n).fill(-1),regions=[5,10,14];
 for(let i=0;i<n;i++){attrs.set(base.attrs.subarray(i*28,i*28+28),i*32);let importance=0;for(let k=0;k<4;k++){if([5,6].includes(j[i*4+k]))importance+=w[i*4+k];if([10,14].includes(j[i*4+k]))importance+=.75*w[i*4+k];if(regions.includes(j[i*4+k])&&w[i*4+k]>.5)group[i]=regions.indexOf(j[i*4+k]);}for(let k=0;k<3;k++)attrs[i*32+28+k]=normal[i*3+k]*importance;attrs[i*32+31]=importance;}
 // Blocca solo i 6 estremi della testa (cappelli e capelli inclusi), e per
 // mid1200 anche i 6 estremi di ciascuna mano. Niente piani o geometria nuova.
 for(let g=0;g<(level.extrema==='head-and-hands'?3:1);g++)for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){let best=-Infinity,idx=-1;for(let i=0;i<n;i++)if(group[i]===g&&pos[i*3+axis]*sign>best){best=pos[i*3+axis]*sign;idx=i;}if(idx>=0)lock[idx]=1;}
 return {attrs,lock,stride:32,lockedVertices:Array.from(lock).reduce((a,b)=>a+b,0)};
}

function semplifica(p,level){
  const s=parts(p);
  const sem=level.semantic?semantic(p,level,s):{attrs:s.attrs,stride:28,lock:level.protect?s.lock:null,lockedVertices:level.protect?Array.from(s.lock).reduce((a,b)=>a+b,0):0};
  const [indices,error]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(p.getIndices().getArray()),p.getAttribute('POSITION').getArray(),3,sem.attrs,sem.stride,level.weights,sem.lock,level.target*3,level.error,['RegularizeLight']);
  p.getIndices().setArray(indices);
  compactPrimitive(p);
  for(let i=0;i<p.getAttribute('POSITION').getCount();i++)assert.ok(s.originalVertices.has(vertexKey(p,i)),'attributi superstiti originali');
  const keys=triangleKeys(p);
  const preserved=[...s.protectedKeys].filter(k=>keys.has(k)).length;
  if(level.protect)assert.equal(preserved,s.protectedKeys.size,'testa/mani/capelli/cappello integralmente conservati');
  const geometry=stats(p);
  assert.ok(geometry.triangles<=level.target);
  return {...geometry,error,protectedTrianglesPreserved:preserved,protectedTrianglesTotal:s.protectedKeys.size,lockedVertices:sem.lockedVertices};
}

const previousManifest=boundsOnly?JSON.parse(await fs.readFile(path.join(out,'manifest.json'),'utf8')):null;
const previousAudit=boundsOnly?JSON.parse(await fs.readFile(path.join(out,'audit.json'),'utf8')):null;
const models=previousManifest?.models||[],audit=previousAudit?.models||[];
const manifest=previousManifest||{schema:1,fps,notes:[
  'Solo mesh 3D: nessun piano o impostore.',
  'Originale, near4000, mid1200, far300-profile e far180-profile condividono materiale, PNG, skin e tutte le 34 clip.',
  'Near4000 conserva tutti i triangoli originali di testa, capelli, cappelli, mani e relativo anello di giunzione.',
  'I LOD cambiano indici e rimuovono vertici inutilizzati: UV, normali, JOINTS_0 e WEIGHTS_0 superstiti sono identici.',
  'Palette in ordine skeleton.bones: RGBA, 4 colonne per osso, una riga per frame, matrici column-major.'
],models};
async function salvaManifest(){await fs.writeFile(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');}

// Prima rendiamo disponibili tutti i GLB combinati; il bake viene eseguito dopo.
if(!boundsOnly)for(const name of names){
  const sourceFile=path.join(source,'characters',name,name+'_fan.glb');
  const raw=await fs.readFile(sourceFile);
  const originalJSON=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));
  const doc=await io.readBinary(raw),root=doc.getRoot();
  const nodeCount=root.listNodes().length,before=await invariant(doc);
  assert.equal(root.listSkins().length,1);assert.equal(root.listSkins()[0].listJoints().length,23);
  assert.equal(root.listAnimations().length,34);assert.equal(root.listMeshes().length,1);
  assert.equal(root.listMaterials().length,1);assert.equal(root.listTextures().length,1);
  const originalNode=root.listNodes().find(n=>n.getMesh());
  const originalPrim=originalNode.getMesh().listPrimitives()[0];
  const originalAttributes=Object.fromEntries(originalPrim.listSemantics().map(s=>[s,acc(originalPrim.getAttribute(s))]));
  const originalIndices=acc(originalPrim.getIndices());
  const model={nome:name,file:name+'.glb',levels:[{nome:'original',node:originalNode.getName(),triangoli:stats(originalPrim).triangles}],clips:[],palette:null,bindMatrix:null,bindMatrixInverse:null};
  const item={nome:name,sourceSHA256:sha(raw),sourceBytes:raw.length,original:stats(originalPrim),levels:[]};
  for(const level of levels){
    const p=originalPrim.clone();
    p.setIndices(originalPrim.getIndices().clone());
    for(const semanticName of originalPrim.listSemantics())p.setAttribute(semanticName,originalPrim.getAttribute(semanticName).clone());
    const geometry=semplifica(p,level);
    const nodeName='folla_'+name+'_'+level.name;
    const lodNode=doc.createNode(nodeName).setMesh(doc.createMesh(nodeName).addPrimitive(p)).setSkin(originalNode.getSkin())
      .setTranslation(originalNode.getTranslation()).setRotation(originalNode.getRotation()).setScale(originalNode.getScale());
    const parent=originalNode.getParentNode();
    if(parent)parent.addChild(lodNode);else for(const scene of root.listScenes())if(scene.listChildren().includes(originalNode))scene.addChild(lodNode);
    model.levels.push({nome:level.name,node:nodeName,triangoli:geometry.triangles});
    item.levels.push({nome:level.name,...geometry});
  }
  assert.deepEqual(await invariant(doc,nodeCount),before,'rig/clip/materiale/PNG originali intatti');
  const bytes=restoreTRS(await io.writeBinary(doc),originalJSON);
  const reread=await io.readBinary(bytes);
  assert.deepEqual(await invariant(reread,nodeCount),before,'rig/clip/materiale/PNG intatti dopo serializzazione');
  const finalRoot=reread.getRoot();
  assert.equal(finalRoot.listMeshes().length,5);assert.equal(finalRoot.listMaterials().length,1);assert.equal(finalRoot.listTextures().length,1);
  assert.equal(finalRoot.listSkins().length,1);assert.equal(finalRoot.listSkins()[0].listJoints().length,23);
  assert.equal(finalRoot.listAnimations().length,34);
  const rereadOriginal=finalRoot.listNodes().find(n=>n.getName()===model.levels[0].node).getMesh().listPrimitives()[0];
  assert.deepEqual(Object.fromEntries(rereadOriginal.listSemantics().map(s=>[s,acc(rereadOriginal.getAttribute(s))])),originalAttributes,'geometria e attributi originali intatti');
  assert.deepEqual(acc(rereadOriginal.getIndices()),originalIndices,'indici originali intatti');
  for(const level of model.levels){
    const node=finalRoot.listNodes().find(n=>n.getName()===level.node),p=node.getMesh().listPrimitives()[0];
    assert.equal(stats(p).triangles,level.triangoli);
    assert.equal(p.getMaterial(),finalRoot.listMaterials()[0]);
    assert.equal(node.getSkin(),finalRoot.listSkins()[0]);
  }
  await fs.writeFile(path.join(out,model.file),bytes);
  Object.assign(item,{file:model.file,bytes:bytes.length,sha256:sha(bytes),nodes:finalRoot.listNodes().length,joints:23,clips:34,materials:1,textures:1,exactOriginalGeometryRigClipMaterialTexture:true});
  models.push(model);audit.push(item);
  await salvaManifest();
  console.log('GLB pronto:',name,model.levels.map(l=>l.triangoli).join('/'),bytes.length+'B');
}

function nearestHalf(value){
  // DataUtils.toHalfFloat tronca: selezioniamo il valore rappresentabile
  // adiacente più vicino, riducendo l'errore senza cambiare il formato GPU.
  const h=THREE.DataUtils.toHalfFloat(value);
  let best=h,error=Math.abs(value-THREE.DataUtils.fromHalfFloat(h));
  for(const candidate of [h-1,h+1])if(candidate>=0&&candidate<=65535){
    const e=Math.abs(value-THREE.DataUtils.fromHalfFloat(candidate));
    if(e<error){best=candidate;error=e;}
  }
  return best;
}

function halfErrorBound(floatMatrices,halfMatrices,bounds){
  // Bound di errore della posa valido per ogni punto nella AABB e ogni
  // combinazione convessa di pesi: max_osso ||(Mhalf-Mfloat)*p||.
  let worst=0;
  for(let bone=0;bone<23;bone++){
    let squared=0;
    for(let row=0;row<3;row++){
      let lo=THREE.DataUtils.fromHalfFloat(halfMatrices[bone*16+12+row])-floatMatrices[bone*16+12+row],hi=lo;
      for(let axis=0;axis<3;axis++){
        const offset=bone*16+axis*4+row;
        const d=THREE.DataUtils.fromHalfFloat(halfMatrices[offset])-floatMatrices[offset];
        const a=d*bounds[0][axis],b=d*bounds[1][axis];
        lo+=Math.min(a,b);hi+=Math.max(a,b);
      }
      squared+=Math.max(Math.abs(lo),Math.abs(hi))**2;
    }
    worst=Math.max(worst,Math.sqrt(squared));
  }
  return worst;
}


function assegnaBounds(mesh,model,palette){
  const started=performance.now();
  const geometry=mesh.geometry,position=geometry.getAttribute('position');
  const joints=geometry.getAttribute('skinIndex'),weights=geometry.getAttribute('skinWeight');
  const boxes=Array.from({length:23},()=>({min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]}));
  // I vertici vengono inclusi in ogni osso con peso positivo. Applicando
  // boneMatrix a questa AABB si contiene ogni addendo della skin; la loro
  // combinazione convessa è quindi contenuta nell'unione delle AABB.
  for(let vertex=0;vertex<position.count;vertex++)for(let component=0;component<4;component++)if(weights.getComponent(vertex,component)>0){
    const box=boxes[joints.getComponent(vertex,component)];
    for(let axis=0;axis<3;axis++){
      const value=position.getComponent(vertex,axis);
      box.min[axis]=Math.min(box.min[axis],value);box.max[axis]=Math.max(box.max[axis],value);
    }
  }
  const matrices=palette instanceof Uint16Array?Float32Array.from(palette,value=>THREE.DataUtils.fromHalfFloat(value)):palette;
  const margin=.03;
  for(const clip of model.clips){
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(let frame=clip.startFrame;frame<clip.startFrame+clip.frameCount;frame++)for(let bone=0;bone<23;bone++){
      const box=boxes[bone];if(!Number.isFinite(box.min[0]))continue;
      const offset=frame*23*16+bone*16;
      for(let corner=0;corner<8;corner++){
        const x=(corner&1)?box.max[0]:box.min[0],y=(corner&2)?box.max[1]:box.min[1],z=(corner&4)?box.max[2]:box.min[2];
        for(let axis=0;axis<3;axis++){
          const value=matrices[offset+axis]*x+matrices[offset+4+axis]*y+matrices[offset+8+axis]*z+matrices[offset+12+axis];
          min[axis]=Math.min(min[axis],value);max[axis]=Math.max(max[axis],value);
        }
      }
    }
    assert.ok(min.every(Number.isFinite)&&max.every(Number.isFinite));
    clip.bounds={min:min.map(value=>value-margin),max:max.map(value=>value+margin)};
  }
  return {method:'positive-weight bone AABB; 8 corners transformed by every stored palette frame; union per clip',marginMetres:margin,bindMatrixIdentity:true,milliseconds:performance.now()-started};
}

const loader=new GLTFLoader();
loader.register(()=>({name:'TextureSenzaDOM',loadTexture:()=>Promise.resolve(new THREE.Texture({width:2048,height:2048}))}));
for(let i=0;i<models.length;i++){
  const model=models[i],item=audit[i];
  const bytes=await fs.readFile(path.join(out,model.file));
  const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const mesh=gltf.scene.getObjectByName(model.levels[0].node);
  assert.ok(mesh?.isSkinnedMesh);assert.equal(mesh.skeleton.bones.length,23);assert.equal(gltf.animations.length,34);
  gltf.scene.updateMatrixWorld(true);mesh.skeleton.update();
  model.bindMatrix=mesh.bindMatrix.toArray();model.bindMatrixInverse=mesh.bindMatrixInverse.toArray();
  model.bones=mesh.skeleton.bones.map(b=>b.name);
  assert.deepEqual(model.bindMatrix,new THREE.Matrix4().toArray(),'bind identità richiesto dal bound half');
  assert.deepEqual(model.bindMatrixInverse,new THREE.Matrix4().toArray());
  if(boundsOnly){
    const p=model.palette,buffer=await fs.readFile(path.join(out,p.file));
    const palette=p.type==='half'?new Uint16Array(buffer.buffer,buffer.byteOffset,buffer.byteLength/2):new Float32Array(buffer.buffer,buffer.byteOffset,buffer.byteLength/4);
    item.bounds=assegnaBounds(mesh,model,palette);
    item.clips=model.clips.map(c=>({nome:c.nome,bounds:c.bounds}));
    await salvaManifest();
    console.log('Bounds pronti:',model.nome,item.bounds.milliseconds.toFixed(1)+'ms',JSON.stringify(model.clips[0].bounds));
    continue;
  }
  let height=0;
  for(const clip of gltf.animations){
    const frameCount=Math.max(1,Math.ceil(clip.duration*fps-1e-5));
    model.clips.push({nome:clip.name,durata:clip.duration,startFrame:height,frameCount});
    height+=frameCount;
  }
  const width=23*4,palette=new Float32Array(width*height*4),half=new Uint16Array(palette.length);
  const mixer=new THREE.AnimationMixer(gltf.scene);
  let maxHalfError=0;
  for(let ci=0;ci<gltf.animations.length;ci++){
    mixer.stopAllAction();
    const clip=gltf.animations[ci],meta=model.clips[ci],action=mixer.clipAction(clip).reset().play();
    action.setLoop(THREE.LoopRepeat,Infinity);
    for(let f=0;f<meta.frameCount;f++){
      mixer.setTime(f/meta.frameCount*meta.durata);
      gltf.scene.updateMatrixWorld(true);mesh.skeleton.update();
      const matrix=mesh.skeleton.boneMatrices,offset=(meta.startFrame+f)*width*4;
      palette.set(matrix,offset);
      for(let n=0;n<matrix.length;n++)half[offset+n]=nearestHalf(matrix[n]);
      maxHalfError=Math.max(maxHalfError,halfErrorBound(matrix,half.subarray(offset,offset+matrix.length),item.original.bounds));
    }
  }
  mixer.stopAllAction();mixer.uncacheRoot(gltf.scene);
  const type=maxHalfError<.002?'half':'float';
  const output=type==='half'?half:palette,file=model.nome+'-palette.bin';
  await fs.writeFile(path.join(out,file),Buffer.from(output.buffer,output.byteOffset,output.byteLength));
  model.palette={file,width,height,type,fps};
  item.bounds=assegnaBounds(mesh,model,output);
  item.clips=model.clips.map(c=>({nome:c.nome,bounds:c.bounds}));
  item.palette={...model.palette,bytes:output.byteLength,sha256:sha(Buffer.from(output.buffer,output.byteOffset,output.byteLength)),halfPoseErrorUpperBoundMetres:maxHalfError,halfRounding:'nearest adjacent representable value via DataUtils',sampling:'f/frameCount*durata; frameCount=ceil(durata*60-1e-5)',matrixOrder:'column-major; skeleton.bones order',bones:model.bones};
  await salvaManifest();
  console.log('Palette pronta:',model.nome,width+'x'+height,type,'errore half massimo <= '+(maxHalfError*1000).toFixed(4)+'mm');
}
manifest.script={file:'strumenti/prepara-pubblico-3d-v097.mjs',sha256:sha(await fs.readFile(new URL(import.meta.url)))};
manifest.sourceArchive='dati-sorgente/spectator_crowd_complete.zip';
await salvaManifest();
await fs.writeFile(path.join(out,'audit.json'),JSON.stringify({schema:1,models:audit},null,2)+'\n');
if(extracted)await fs.rm(extracted,{recursive:true,force:true});
console.log('PASS: quattro GLB 3D completi, 23 ossa, 34 clip, texture originali e palette verificate.');
