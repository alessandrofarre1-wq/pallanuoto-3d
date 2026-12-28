// Asset reali e runtime in Node: nessun browser o compilatore GPU necessario.
import assert from 'node:assert/strict';
import {creaAttesaTribuna,osservaPresa} from '../src/attesa-tribuna.js';
import {createHash} from 'node:crypto';
import {LEGGENDE} from '../src/dati/leggende.js';
import {paletteTifoserie} from '../src/grafica/materiale-pubblico.js';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {creaPubblico3D,postiTridimensionali} from '../src/grafica/pubblico-3d.js';

const directory=new URL('../public/modelli/folla3d/',import.meta.url);
const manifest=JSON.parse(await fs.readFile(new URL('manifest.json',directory),'utf8'));
const archive=new URL('../dati-sorgente/spectator_crowd_complete.zip',import.meta.url).pathname;
const sha=value=>createHash('sha256').update(value).digest('hex');
const loader=new GLTFLoader();
loader.register(()=>({name:'TextureSenzaDOM',loadTexture:()=>Promise.resolve(new THREE.Texture({width:2048,height:2048}))}));
const parse=buffer=>loader.parseAsync(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength),'');
const caricati=[],originali=[],grezzi=[],paletteFloat=[];
for(const model of manifest.models){
  const bytes=await fs.readFile(new URL(model.file,directory));
  const source=execFileSync('unzip',['-p',archive,'spectator_crowd/characters/'+model.nome+'/'+model.nome+'_fan.glb'],{maxBuffer:16*1024*1024});
  const [gltf,original]=await Promise.all([parse(bytes),parse(source)]);
  const buffer=await fs.readFile(new URL(model.palette.file,directory));
  assert.equal(model.palette.type,'half');
  const values=new Uint16Array(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength));
  const palette=new THREE.DataTexture(values,model.palette.width,model.palette.height,THREE.RGBAFormat,THREE.HalfFloatType);
  palette.minFilter=THREE.NearestFilter;palette.magFilter=THREE.NearestFilter;palette.generateMipmaps=false;palette.needsUpdate=true;
  gltf.scene.updateMatrixWorld(true);original.scene.updateMatrixWorld(true);
  caricati.push({gltf,palette});originali.push(original);grezzi.push({bytes,source});
  paletteFloat.push(Float32Array.from(values,value=>THREE.DataUtils.fromHalfFloat(value)));
}
let casi=0,verticiPosa=0,maxErrorePosa=0;
function prova(nome,fn){fn();casi++;}
function attributo(a){
  const values=new Float64Array(a.count*a.itemSize);
  for(let i=0;i<a.count;i++)for(let k=0;k<a.itemSize;k++)values[i*a.itemSize+k]=a.getComponent(i,k);
  return {count:a.count,size:a.itemSize,normalized:a.normalized,hash:sha(new Uint8Array(values.buffer))};
}
function geometria(g){return {index:g.index?attributo(g.index):null,attributes:Object.fromEntries(Object.entries(g.attributes).map(([name,a])=>[name,attributo(a)]))};}
function animazioni(gltf){return gltf.animations.map(c=>({name:c.name,duration:c.duration,tracks:c.tracks.map(t=>({name:t.name,interpolation:t.getInterpolation(),times:sha(new Uint8Array(t.times.buffer,t.times.byteOffset,t.times.byteLength)),values:sha(new Uint8Array(t.values.buffer,t.values.byteOffset,t.values.byteLength))}))}));}
function materiale(m){return {uuid:m.uuid,color:m.color.toArray(),emissive:m.emissive.toArray(),emissiveIntensity:m.emissiveIntensity,metalness:m.metalness,roughness:m.roughness,side:m.side,opacity:m.opacity,transparent:m.transparent,map:m.map?.uuid,emissiveMap:m.emissiveMap?.uuid,shader:String(m.onBeforeCompile),cache:m.customProgramCacheKey()};}
function fonte(gltf){
  const nodes=[];gltf.scene.traverse(n=>nodes.push({name:n.name,parent:n.parent?.name,t:n.position.toArray(),q:n.quaternion.toArray(),s:n.scale.toArray(),geometry:n.geometry?geometria(n.geometry):null,material:n.material?materiale(n.material):null,skin:n.skeleton?{bones:n.skeleton.bones.map(b=>[b.name,b.uuid]),inverse:n.skeleton.boneInverses.map(m=>m.toArray())}:null}));
  return JSON.stringify({nodes,clips:animazioni(gltf)});
}
function jsonGLB(buffer){
  const length=buffer.readUInt32LE(12),json=JSON.parse(buffer.toString('utf8',20,20+length));
  const binary=buffer.subarray(20+length+8);
  return {json,image:json.images.map(i=>{const v=json.bufferViews[i.bufferView];return sha(binary.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength));})};
}
function volumetrica(g){
  const p=g.getAttribute('position');g.computeBoundingBox();
  assert.ok(g.boundingBox.max.y-g.boundingBox.min.y>.8,'altezza umana, anche nel LOD lontano');
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),v=new THREE.Vector3();
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(v.x<lo){lo=v.x;a.copy(v);}if(v.x>hi){hi=v.x;b.copy(v);}}
  const ab=b.clone().sub(a);let distance=-1;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).sub(a);const d=v.clone().cross(ab).lengthSq();if(d>distance){distance=d;c.fromBufferAttribute(p,i);}}
  const normal=c.sub(a).cross(ab).normalize();let depth=0;
  for(let i=0;i<p.count;i++)depth=Math.max(depth,Math.abs(v.fromBufferAttribute(p,i).sub(a).dot(normal)));
  assert.ok(depth>.04,'i vertici occupano volume: nessun piano o impostore');
}
function chiaviVertici(g){
  const attributes=Object.entries(g.attributes).sort(([a],[b])=>a.localeCompare(b));
  return Array.from({length:g.getAttribute('position').count},(_,i)=>sha(JSON.stringify(attributes.map(([name,a])=>[name,Array.from({length:a.itemSize},(_,k)=>a.getComponent(i,k))]))));
}
function triangoli(g,keys){const result=new Set(),index=g.index;for(let i=0;i<index.count;i+=3)result.add([keys[index.getX(i)],keys[index.getX(i+1)],keys[index.getX(i+2)]].sort().join('|'));return result;}
const protettiAttesi=[2257,2689,2369,3128];
const texture=new Set();
for(let m=0;m<manifest.models.length;m++){
  const model=manifest.models[m],gltf=caricati[m].gltf,original=originali[m];
  const meshes=model.levels.map(l=>gltf.scene.getObjectByName(l.node)),mesh=meshes[0];
  prova(model.nome+': rig originale, clip e materiale',()=>{
    assert.equal(model.levels.length,5);assert.equal(gltf.animations.length,34);assert.equal(mesh.skeleton.bones.length,23);
    assert.deepEqual(geometria(mesh.geometry),geometria(original.scene.getObjectByName('char1').geometry));
    assert.deepEqual(animazioni(gltf),animazioni(original));
    assert.deepEqual(mesh.skeleton.bones.map(b=>b.name),model.bones);
    assert.deepEqual(mesh.skeleton.boneInverses.map(b=>b.toArray()),original.scene.getObjectByName('char1').skeleton.boneInverses.map(b=>b.toArray()));
    const packed=jsonGLB(grezzi[m].bytes),source=jsonGLB(grezzi[m].source);
    assert.equal(packed.json.meshes.length,5);assert.equal(packed.json.skins.length,1);assert.equal(packed.json.materials.length,1);assert.equal(packed.json.images.length,1);
    assert.deepEqual(packed.image,source.image,'PNG originale invariato');
    for(const n of packed.json.nodes.filter(n=>n.mesh!==undefined))assert.equal(n.skin,0,'skin condivisa');
    for(const lod of meshes){assert.equal(lod.material,mesh.material);assert.equal(lod.material.emissiveMap,mesh.material.emissiveMap);}
    assert.deepEqual(mesh.material.color.toArray(),[0,0,0]);assert.deepEqual(mesh.material.emissive.toArray(),[1,1,1]);
    assert.equal(mesh.material.emissiveIntensity,1);assert.equal(mesh.material.roughness,1);
    assert.equal(mesh.material.emissiveMap.image.width,2048);assert.equal(mesh.material.emissiveMap.image.height,2048);
    texture.add(mesh.material.emissiveMap);
  });
  prova(model.nome+': cinque LOD 3D e dettagli testa/mani',()=>{
    meshes.forEach((lod,i)=>{assert.ok(lod.isSkinnedMesh);assert.equal(lod.geometry.index.count/3,model.levels[i].triangoli);volumetrica(lod.geometry);});
    const g=mesh.geometry,keys=chiaviVertici(g),near=meshes[1].geometry,nearKeys=triangoli(near,chiaviVertici(near));
    const indices=new Set(mesh.skeleton.bones.map((b,i)=>['Head','headfront','LeftHand','RightHand'].includes(b.name)?i:-1).filter(i=>i>=0));
    const joints=g.getAttribute('skinIndex'),weights=g.getAttribute('skinWeight'),core=Array.from({length:g.getAttribute('position').count},(_,i)=>[0,1,2,3].some(k=>indices.has(joints.getComponent(i,k))&&weights.getComponent(i,k)>.05));
    let protectedTriangles=0;
    for(let i=0;i<g.index.count;i+=3){const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2);if(core[a]||core[b]||core[c]){protectedTriangles++;assert.ok(nearKeys.has([keys[a],keys[b],keys[c]].sort().join('|')),'testa, capelli/cappello, mani e giunzioni originali');}}
    assert.equal(protectedTriangles,protettiAttesi[m]);
  });
  prova(model.nome+': palette contro AnimationMixer e bounds reali',()=>{
    const sourceMesh=original.scene.getObjectByName('char1'),g=sourceMesh.geometry,position=g.getAttribute('position'),joints=g.getAttribute('skinIndex'),weights=g.getAttribute('skinWeight');
    const sample=Array.from({length:32},(_,i)=>Math.floor(i*(position.count-1)/31));
    const mixer=new THREE.AnimationMixer(original.scene),matrices=paletteFloat[m];
    for(let c=0;c<34;c++){
      const meta=model.clips[c];assert.ok(meta.bounds);assert.equal(meta.nome,original.animations[c].name);
      mixer.stopAllAction();mixer.clipAction(original.animations[c]).reset().play();
      for(const phase of [0,.37,.73]){
        const frame=Math.floor(meta.frameCount*phase);mixer.setTime(frame/meta.frameCount*meta.durata);original.scene.updateMatrixWorld(true);sourceMesh.skeleton.update();
        for(const vertex of sample){
          const p=new THREE.Vector3().fromBufferAttribute(position,vertex),actual=sourceMesh.applyBoneTransform(vertex,p.clone()),baked=new THREE.Vector3();
          for(let k=0;k<4;k++){
            const weight=weights.getComponent(vertex,k);if(!weight)continue;
            const offset=((meta.startFrame+frame)*23+joints.getComponent(vertex,k))*16;
            const x=matrices[offset]*p.x+matrices[offset+4]*p.y+matrices[offset+8]*p.z+matrices[offset+12];
            const y=matrices[offset+1]*p.x+matrices[offset+5]*p.y+matrices[offset+9]*p.z+matrices[offset+13];
            const z=matrices[offset+2]*p.x+matrices[offset+6]*p.y+matrices[offset+10]*p.z+matrices[offset+14];
            baked.addScaledVector(new THREE.Vector3(x,y,z),weight);
          }
          const error=actual.distanceTo(baked);maxErrorePosa=Math.max(maxErrorePosa,error);verticiPosa++;
          assert.ok(error<.002,`${model.nome}/${meta.nome}: errore HalfFloat ${error}m`);
          for(let axis=0;axis<3;axis++){assert.ok(baked.getComponent(axis)>=meta.bounds.min[axis]&&baked.getComponent(axis)<=meta.bounds.max[axis],'bounds contengono posa palette');assert.ok(actual.getComponent(axis)>=meta.bounds.min[axis]&&actual.getComponent(axis)<=meta.bounds.max[axis],'bounds contengono posa originale');}
        }
      }
    }
    mixer.stopAllAction();
  });
}
prova('quattro texture originali condivise fra i LOD',()=>assert.equal(texture.size,4));
const originaliCaricati=caricati.map(({gltf})=>fonte(gltf));
const squadre=[{},{}];
const bytesTessuti=await fs.readFile(new URL('tessuti-tifo.rgba',directory));
assert.equal(bytesTessuti.byteLength,256*256*4);
const maschere=new THREE.DataTexture(bytesTessuti,256,256);
const scene=new THREE.Scene(),pubblico=creaPubblico3D(scene,manifest,caricati,squadre,maschere);
prova('130 personaggi 3D deterministici',()=>{
  assert.equal(postiTridimensionali().length,130);assert.deepEqual(postiTridimensionali(),postiTridimensionali());
  const posti=postiTridimensionali();
  assert.equal(posti.filter(p=>p.z<-16).length,90,'tribuna principale');
  for(const p of posti){
    const settore=p.z<-16?Math.round(p.x/15.1):null;
    const larghezza=settore==null?12.9:settore===0?13.2:13.8;
    const lungo=settore==null?(-1.75-p.z)*Math.sign(p.x):p.x-settore*15.1;
    const indice=(lungo+larghezza/2)/.52-.5;
    assert.ok(Math.abs(indice-Math.round(indice))<1e-8,'persona allineata al centro di una sedia');
  }
  assert.equal(pubblico.root.parent,scene);assert.equal(pubblico.diagnosi().persone,130);assert.equal(pubblico.diagnosi().tipo,'personaggi-3d');
});
prova('reazioni, ritorno idle e pausa',()=>{
  assert.equal(pubblico.diagnosi().evento,0);pubblico.evento('fallo','Fallo');assert.equal(pubblico.diagnosi().evento,0);
  pubblico.evento('gol','Gol',{squadra:{idx:1}});assert.equal(pubblico.diagnosi().evento,3);pubblico.aggiorna(.5);
  const before=pubblico.diagnosi();for(let i=0;i<60;i++)pubblico.aggiorna(0);assert.deepEqual(pubblico.diagnosi(),before,'dt0 mantiene tempo e reazione');
  pubblico.aggiorna(3.6);assert.equal(pubblico.diagnosi().evento,0);
  pubblico.evento('gol','Gol',{squadra:{idx:0},extra:{contestoGol:'ampioVantaggio'}});
  assert.equal(pubblico.diagnosi().evento,2,'sul largo vantaggio i tifosi applaudono');
  pubblico.aggiorna(2.4);assert.equal(pubblico.diagnosi().evento,0);
  pubblico.evento('gol','Gol',{squadra:{idx:0},extra:{contestoGol:'decisivo'}});
  pubblico.aggiorna(4.2);assert.equal(pubblico.diagnosi().evento,3,'il tifo continua dopo il sorpasso decisivo');
  pubblico.aggiorna(.9);assert.equal(pubblico.diagnosi().evento,0);

  pubblico.evento('parata','Muro!',{p:{isGK:false,team:{idx:0}}});assert.equal(pubblico.diagnosi().evento,0,'un muro non festeggia una parata del portiere');
  pubblico.evento('parata','Parata!',{p:{team:{idx:0}}});assert.equal(pubblico.diagnosi().evento,2);pubblico.aggiorna(1.9);assert.equal(pubblico.diagnosi().evento,0);
  pubblico.evento('ripresa','Ripresa · Via!',{titolo:'Via!'});assert.equal(pubblico.diagnosi().evento,4);pubblico.aggiorna(2.1);assert.equal(pubblico.diagnosi().evento,0);
});
prova('servizio al centro e scarico: attesa breve soltanto dalla presa effettiva',()=>{
  let aperture=0;
  const game={time:1,state:'play'},ball={state:'flight',kind:'pass',holder:null};
  const p={team:{idx:0},x:10,z:.5,scheda:{}},aggiorna=creaAttesaTribuna(q=>{
    if(pubblico.attesa(q))aperture++;
  });
  osservaPresa(null,12.5,game.time);aggiorna(game,ball);assert.equal(pubblico.diagnosi().evento,0);
  ball.state='held';ball.holder=p;osservaPresa({p},12.5,game.time);
  aggiorna(game,ball);assert.equal(pubblico.diagnosi().evento,1);
  game.time+=.1;aggiorna(game,ball);assert.equal(aperture,1,'la stessa presa non si ripete');
  ball.state='flight';ball.holder=null;aggiorna(game,ball);assert.equal(pubblico.diagnosi().evento,0);
  ball.state='held';ball.holder=p;osservaPresa({p},12.5,game.time);aggiorna(game,ball);
  assert.equal(pubblico.diagnosi().evento,0,'due servizi ravvicinati lasciano un silenzio');
  game.time+=5;p.x=-10;osservaPresa({p},-12.5,game.time);aggiorna(game,ball);
  assert.equal(pubblico.diagnosi().evento,1,'vale nelle due direzioni');
  game.state='stop';aggiorna(game,ball);assert.equal(pubblico.diagnosi().evento,0);
  game.state='play';aggiorna(game,ball);assert.equal(pubblico.diagnosi().evento,0,'la ripresa non ripete la presa prima del fischio');
  game.time+=5;osservaPresa({p},-12.5,game.time);aggiorna(game,ball);
  pubblico.evento('parata','Parata!',{p:{team:{idx:1}}});
  ball.holder=null;aggiorna(game,ball);assert.equal(pubblico.diagnosi().evento,2,'l’esito prende e conserva la precedenza');
  pubblico.aggiorna(2);
});
const camere=[
  {nome:'TV',pos:[0,10.5,16],look:[0,0,0],fov:40},
  {nome:'tribuna',pos:[0,4,-10],look:[0,2,-20],fov:50},
  {nome:'primo piano',pos:[3,2,-15],look:[0,1.3,-18],fov:42},
  {nome:'panoramica completa',pos:[0,12,35],look:[0,2,-20],fov:70},
];
function camera(dati){const c=new THREE.PerspectiveCamera(dati.fov,844/390,.1,200);c.position.set(...dati.pos);c.lookAt(...dati.look);c.updateMatrixWorld(true);return c;}
function costoScena(){let triangoli=0,chiamate=0;scene.traverseVisible(n=>{if(!n.isMesh||n.isInstancedMesh&&n.count===0)return;triangoli+=(n.geometry.index?n.geometry.index.count:n.geometry.getAttribute('position').count)/3*(n.isInstancedMesh?n.count:1);chiamate++;});return {triangoli,chiamate};}
prova('matrici del pubblico sui due lati e ritorno alla tribuna originale',()=>{
  const cam=camera({pos:[0,28,58],look:[0,1,0],fov:74});
  function postiInGPU(){
    pubblico.prepara(cam,390);const z=[],m=new THREE.Matrix4();
    pubblico.root.traverseVisible(o=>{
      if(!o.isInstancedMesh||!o.name.startsWith('Tifosi 3D')) return;
      for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);z.push(m.elements[14]);}
    });
    return z.sort((a,b)=>a-b);
  }
  const iniziali=postiInGPU();
  assert.ok(iniziali.length>0&&iniziali.every(z=>z<16),'lato della TV libero nel mare');
  scene.userData.disposizioneTribune='due-lati';
  const napoli=postiInGPU();
  assert.ok(napoli.some(z=>z>17)&&napoli.some(z=>z< -17),'spettatori veri su entrambi i lati lunghi');
  assert.ok(napoli.every(z=>Math.abs(z)>17),'testate sgombre');
  scene.userData.disposizioneTribune='normale';
  assert.deepEqual(postiInGPU(),iniziali,'le matrici in GPU tornano ai posti effettivi');
});
const misure=[];
for(const dati of camere)for(const base of [{triangoli:0,chiamate:0},{triangoli:130000,chiamate:30}])for(const evento of ['idle','attesa','gol'])prova(`${dati.nome}/${base.triangoli}/${evento}: budget reale`,()=>{
  pubblico.aggiorna(5);
  if(evento==='attesa'){assert.ok(pubblico.attesa({team:{idx:1},x:10}));pubblico.aggiorna(.5);}
  if(evento==='gol'){pubblico.evento('gol','Gol',{squadra:{idx:1}});pubblico.aggiorna(.5);}
  pubblico.prepara(camera(dati),390,base);const d=pubblico.diagnosi(),cost=costoScena();
  assert.equal(d.persone,130);assert.ok(d.visibili>0&&d.visibili<=130);assert.equal(d.tipo,'personaggi-3d');
  assert.equal(d.triangoli,cost.triangoli,'diagnosi uguale ai triangoli effettivi dei draw');assert.equal(d.chiamate,cost.chiamate);
  assert.ok(d.triangoli+base.triangoli<150000);assert.ok(d.chiamate+base.chiamate<100);
  assert.equal(Object.values(d.livelli).reduce((a,b)=>a+b,0),d.visibili);assert.deepEqual(d.base,base);
  if(dati.nome==='panoramica completa'&&base.triangoli===130000){assert.ok(d.budgetEsclusi>0,'densità lontana ridotta quando il minimo non entra');assert.ok(d.massimoPixelEscluso<38,'nessuna figura grande esclusa');}
  misure.push({camera:dati.nome,base:base.triangoli,evento,triangoli:d.triangoli,chiamate:d.chiamate,livelli:d.livelli,budgetEsclusi:d.budgetEsclusi,massimoPixelEscluso:d.massimoPixelEscluso});
});
prova('tre profili nella stessa inquadratura e sullo stesso fotogramma',()=>{
  const panoramica=camera(camere[3]),base={triangoli:130000,chiamate:30};
  const vicina=camera({pos:[-21.1,1.8,-16],look:[-21.1,1.6,-18.2],fov:28});
  const tribune=[];
  for(const profilo of ['fluida','bilanciata','alta']){
    pubblico.prepara(panoramica,390,base,profilo);
    const d=pubblico.diagnosi(),costo=costoScena();
    assert.equal(d.profilo,profilo);
    assert.equal(costo.triangoli,d.triangoli);
    assert.equal(costo.chiamate,d.chiamate);
    assert.ok(costo.triangoli+base.triangoli<150000&&costo.chiamate+base.chiamate<100);
    assert.ok(d.massimoPixelEscluso<38);
    tribune.push(d);
    pubblico.prepara(vicina,390,undefined,profilo);
    assert.ok(pubblico.diagnosi().livelli.original>0,'modello originale nei primi piani');
  }
  for(let i=1;i<tribune.length;i++){
    assert.ok(tribune[i].visibili>tribune[i-1].visibili,'più sedute occupate in panoramica');
    assert.ok(tribune[i].triangoli>tribune[i-1].triangoli,'costo reale distinto');
    assert.equal(tribune[i].tempo,tribune[i-1].tempo);
    assert.equal(tribune[i].evento,tribune[i-1].evento);
  }
  pubblico.prepara(panoramica,390,base,'fluida');
  assert.deepEqual(pubblico.diagnosi(),tribune[0],'ritorno al profilo iniziale nella stessa posa');
  misure.push({camera:'panoramica per profilo',base:base.triangoli,profili:tribune.map(({profilo,visibili,triangoli,chiamate})=>({profilo,visibili,triangoli,chiamate}))});
});
prova('in diretta anche le figure vicine rispettano il profilo, nel primo piano recuperano dettaglio',()=>{
  pubblico.aggiorna(5);pubblico.aggiorna(1);
  const base={triangoli:134000,chiamate:60},margine=149500-base.triangoli;
  const campioni=[];
  for(const distanza of [30,10,8,6]){
    const ripresa=camera({pos:[4,3,distanza-18.2],look:[0,1.4,-18.2],fov:48});
    const profili=['fluida','bilanciata','alta'].map(profilo=>{
      pubblico.prepara(ripresa,390,base,profilo);
      const d=pubblico.diagnosi(),costo=costoScena();
      assert.equal(costo.triangoli,d.triangoli);
      assert.equal(costo.chiamate,d.chiamate);
      assert.ok(d.triangoli<=d.limiteTriangoli&&d.limiteTriangoli<=margine);
      assert.ok(costo.chiamate+base.chiamate<100);
      return d;
    });
    campioni.push(profili);
  }
  const [fluida,bilanciata,alta]=campioni[0];
  assert.ok(fluida.figuraMaggiorePx>38&&fluida.figuraMaggiorePx<70,'vista mista con figure sopra la soglia del fondale');
  assert.ok(fluida.triangoli<bilanciata.triangoli*.9&&bilanciata.triangoli<alta.triangoli*.9,'le figure vicine non spendono il risparmio dello sfondo');
  for(const indice of [0,1]){
    const limiti=campioni.map(profili=>profili[indice].limiteTriangoli);
    assert.ok(limiti[0]<limiti[1]&&limiti[1]<limiti[2]&&limiti[2]<limiti[3]);
    assert.equal(limiti[3],margine,'l’intero margine torna disponibile in primo piano');
  }
  misure.push({camera:'avvicinamento tribuna',distanze:campioni.map(profili=>({altezzaPx:profili[0].figuraMaggiorePx,triangoli:profili.map(p=>p.triangoli)}))});
});
prova('GPU tre LOD e CPU due LOD, scheletri indipendenti',()=>{
  pubblico.aggiorna(5);pubblico.prepara(camera({pos:[-21.1,1.8,-16],look:[-21.1,1.6,-18.2],fov:28}),390);
  const d=pubblico.diagnosi();assert.ok(d.livelli.original>0);assert.ok(d.livelli.near4000>0);
  const gpu=[],cpu=[];pubblico.root.traverse(n=>{if(n.isInstancedMesh&&n.geometry.getAttribute('aFase'))gpu.push(n);if(n.isSkinnedMesh)cpu.push(n);});
  assert.equal(gpu.length,12);assert.ok(cpu.length>0);
  const png=new Set(caricati.map(({gltf},i)=>gltf.scene.getObjectByName(manifest.models[i].levels[0].node).material.emissiveMap));
  for(const mesh of [...gpu,...cpu]){
    assert.ok(png.has(mesh.material.map),'il colore illuminato usa il PNG originale anche in primo piano');
    assert.equal(mesh.material.emissiveMap,null);assert.equal(mesh.material.metalness,0);
  }
  for(const mesh of cpu){const source=caricati.flatMap(({gltf})=>{const bones=[];gltf.scene.traverse(n=>{if(n.isBone)bones.push(n);});return bones;});for(const bone of mesh.skeleton.bones)assert.ok(!source.includes(bone),'SkeletonUtils clona ogni osso');}
  for(const mesh of gpu){
    const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};mesh.material.onBeforeCompile(shader);
    assert.ok(caricati.some(c=>c.palette===shader.uniforms.uPalette.value),'palette originale condivisa');
    assert.equal(mesh.geometry.getAttribute('aAbito').itemSize,4);
    assert.ok(shader.fragmentShader.includes('uPigmento')&&shader.fragmentShader.includes('reflectedLight.directDiffuse*='));
    assert.equal(shader.uniforms.uMaschereTifo.value,maschere,'i LOD condividono la maschera tessile');
    assert.equal(shader.uniforms.uClip.value.length,34);assert.equal(shader.uniforms.uGruppi.value.length,36);
    assert.ok(shader.vertexShader.includes('uniform vec3 uClip[34]')&&shader.vertexShader.includes('transformed=(posa*vec4(transformed,1.)).xyz;'));
    assert.ok(!shader.vertexShader.includes('attribute vec3 instancePosition'),'nessun cartellone per il pubblico');
  }
});
prova('reazione CPU reale, uniform GPU e pausa della posa',()=>{
  const close=camera({pos:[-21.1,1.8,-16],look:[-21.1,1.6,-18.2],fov:28});
  const places=postiTridimensionali();
  const nomi=['idle_watch','clap','wave_arms','fist_pump','cheer_bounce','cheer_goal','sit_idle','sit_clap','sit_cheer'];
  const gpu=pubblico.root.children.find(n=>n.isInstancedMesh&&n.geometry.getAttribute('aFase'));
  const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};gpu.material.onBeforeCompile(shader);
  function posaAttesa(stato,inizio){
    const turno=shader.uniforms.uTurno.value,squadra=shader.uniforms.uSquadra.value,origine=shader.uniforms.uOrigine.value;
    const visible=[];pubblico.root.traverseVisible(n=>{if(n.isSkinnedMesh)visible.push(n);});assert.ok(visible.length>0);
    for(const mesh of visible){
      const world=mesh.getWorldPosition(new THREE.Vector3());
      const id=places.findIndex(p=>Math.abs(p.x-world.x)<1e-5&&Math.abs(p.y-world.y)<1e-5&&Math.abs(p.z-world.z)<1e-5);
      assert.ok(id>=0,'posa CPU associata a un posto reale');
      const p=places[id],variante=(id*17+Math.floor(p.fase*37))%12;
      const asset=caricati.findIndex(({gltf},index)=>manifest.models[index].levels.some(l=>gltf.scene.getObjectByName(l.node).geometry===mesh.geometry));
      assert.ok(asset>=0);
      const v=variante+turno, sostiene=squadra<0||p.squadra===squadra||p.squadra===2&&v%3===0;
      let gruppo=p.seduto?6:0;
      if(stato===1&&p.squadra===squadra&&v%5===0)gruppo=p.seduto?7:1;
      if(stato>=2&&sostiene)gruppo=p.seduto?(stato===3&&v%4!==0?8:7):stato===2?(v%3===0?3:1):stato===3?1+v%5:v%4===0?2:1;
      const clips=manifest.models[asset].clips,indici=clips.map((c,i)=>c.nome.startsWith(nomi[gruppo]+'_p')?i:-1).filter(i=>i>=0);
      const guarda=gruppo===0||gruppo===6;
      const ci=indici[((guarda?variante:v)%4)%indici.length],clip=clips[ci];
      const ritardo=.045+Math.min(35,Math.abs(p.x-origine))*.015+p.fase*.135;
      const eta=guarda?pubblico.diagnosi().tempo:Math.max(0,pubblico.diagnosi().tempo-inizio-ritardo);
      const t=(eta+p.fase*clip.durata)%clip.durata,source=originali[asset],mixer=new THREE.AnimationMixer(source.scene);
      mixer.clipAction(source.animations[ci]).reset().play();mixer.setTime(t);
      for(const bone of mesh.skeleton.bones){const expected=source.scene.getObjectByName(bone.name);for(let axis=0;axis<4;axis++)assert.ok(Math.abs(bone.quaternion.toArray()[axis]-expected.quaternion.toArray()[axis])<1e-5,`CPU ${clip.nome}/${bone.name}: rotazione reale della clip`);}
      mixer.stopAllAction();
    }
    return visible.map(m=>m.skeleton.bones.map(b=>[b.position.toArray(),b.quaternion.toArray()]));
  }
  pubblico.aggiorna(5);pubblico.aggiorna(1);pubblico.prepara(close,390);posaAttesa(0,0);
  const attesa=pubblico.diagnosi().tempo;assert.ok(pubblico.attesa({team:{idx:0},x:-10}));
  pubblico.aggiorna(1);pubblico.prepara(close,390);assert.equal(shader.uniforms.uEvento.value,1);posaAttesa(1,attesa);
  pubblico.attesa(null);pubblico.aggiorna(1);pubblico.prepara(close,390);posaAttesa(0,0);
  const start=pubblico.diagnosi().tempo;pubblico.evento('gol','Gol',{p:{x:10,team:{idx:0}}});
  // I tifosi nella ripresa a x=-21 vedono l'azione a destra: nei primi 160 ms stanno ancora guardando.
  pubblico.aggiorna(.16);pubblico.prepara(close,390);posaAttesa(0,0);
  pubblico.aggiorna(.84);pubblico.prepara(close,390);
  assert.equal(shader.uniforms.uEvento.value,3);const paused=posaAttesa(3,start),time=shader.uniforms.uTempo.value;
  for(let i=0;i<30;i++){pubblico.aggiorna(0);pubblico.prepara(close,390);}
  assert.equal(shader.uniforms.uTempo.value,time);assert.deepEqual(posaAttesa(3,start),paused);
  pubblico.aggiorna(4);pubblico.prepara(close,390);assert.equal(shader.uniforms.uEvento.value,0);
  const parata=pubblico.diagnosi().tempo;pubblico.evento('parata','Parata!',{p:{x:12,team:{idx:1}}});pubblico.aggiorna(1);pubblico.prepara(close,390);assert.equal(shader.uniforms.uEvento.value,2);posaAttesa(2,parata);
  pubblico.aggiorna(2.1);assert.equal(shader.uniforms.uEvento.value,0);pubblico.aggiorna(1);pubblico.prepara(close,390);posaAttesa(0,0);
});
prova('factory, animazioni CPU e prepara lasciano intatte le fonti',()=>{
  caricati.forEach(({gltf},i)=>assert.equal(fonte(gltf),originaliCaricati[i],'geometrie, rig/TRS, clip e materiali fonte immutati'));
});
// Anche se la camera resta ferma, una rivincita deve aggiornare le maglie
// già in GPU. I neutrali, le pose, le sedute e le ombre restano confrontabili.
const nazionali=JSON.parse(await fs.readFile(new URL('../src/dati/squadre.json',import.meta.url))).squadre;
const italia=nazionali.find(s=>s.codice==='ITA'),ungheria=nazionali.find(s=>s.codice==='HUN');
const totale=camera({pos:[0,28,64],look:[0,1,0],fov:66});
function leggiTribuna(casa,ospite,piena) {
  squadre[0].profiloCostume=casa;squadre[1].profiloCostume=ospite;
  pubblico.prepara(totale,180,{triangoli:0,chiamate:0},'alta',piena);
  const persone=[];
  pubblico.root.traverseVisible(mesh=>{
    const geometria=mesh.geometry,fazioni=geometria?.getAttribute('aSquadra');
    if(!fazioni)return;
    const abiti=geometria.getAttribute('aAbito'),m=new THREE.Matrix4();
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      persone.push({x:m.elements[12],z:m.elements[14],fazione:fazioni.getX(i),
        tinta:new THREE.Color(abiti.getX(i),abiti.getY(i),abiti.getZ(i)).getHex(),ombra:abiti.getW(i)});
    }
  });
  return persone;
}
function fedeleAlTessuto(tinta,originale){
  const m=new THREE.Color(tinta).getHSL({},THREE.SRGBColorSpace);
  const c=new THREE.Color(originale).getHSL({},THREE.SRGBColorSpace);
  if(c.s<.14 || c.l<.045 || c.l>.96)return new THREE.Color(originale).getHex()===tinta;
  const delta=Math.abs(c.h-m.h);
  return Math.min(delta,1-delta)<.052 && m.s+.01>=c.s;
}
for(const disposizione of ['classica','due-lati'])for(const piena of [false,true]){
  prova('Tifoserie, colori e ritorno nella stessa piscina',()=>{
    scene.userData.disposizioneTribune=disposizione;
    const prima=leggiTribuna(italia,ungheria,piena),dopo=leggiTribuna(ungheria,italia,piena);
    const palette=pubblico.diagnosi().tifoserie;
    assert.deepEqual(palette.map(s=>s.codice),['HUN','ITA']);
    assert.ok(fedeleAlTessuto(palette[0].principale,ungheria.coloriBandiera[0]));
    assert.ok(fedeleAlTessuto(palette[1].principale,italia.calottine.scura));
    assert.equal(prima.length,dopo.length);
    assert.ok(prima.length>=100,'il campione deve includere le due tifoserie e i neutrali');
    for(const [i,p] of prima.entries()){
      const q=dopo[i];assert.deepEqual([p.x,p.z,p.fazione,p.ombra],[q.x,q.z,q.fazione,q.ombra]);
      if(p.fazione===2)assert.equal(p.tinta,q.tinta,'in rivincita i neutrali conservano i loro abiti');
    }
    for(const fazione of [0,1]){
      const gruppo=dopo.filter(p=>p.fazione===fazione);
      assert.ok(gruppo.filter(p=>(p.x<0)===(fazione===0)).length/gruppo.length>.78,'i sostenitori siedono nello stesso settore');
      assert.ok(gruppo.filter(p=>p.tinta===palette[fazione].principale).length/gruppo.length>.30,'il colore sociale arriva alle istanze');
      assert.ok(new Set(gruppo.map(p=>p.tinta)).size>=3,'il settore contiene sfumature diverse');
    }
    assert.ok(dopo.some(p=>p.fazione===2));
    assert.deepEqual(leggiTribuna(italia,ungheria,piena),prima);
  });
}
const attuali=JSON.parse(await fs.readFile(new URL('../src/dati/club.json',import.meta.url))).club;
const schedaClub=c=>({codice:c.codice,coloriBandiera:c.colori,club:true});
prova('Ogni abbinamento del catalogo offre colori sociali distinguibili',()=>{
  const catalogo=[...nazionali,...attuali.map(schedaClub),...LEGGENDE.map(schedaClub)];
  for(const casa of catalogo)for(const ospite of catalogo){
    if(casa.codice===ospite.codice)continue;
    const [a,b]=paletteTifoserie(casa,ospite).map(t=>t.principale.clone().convertLinearToSRGB());
    const scarto=Math.hypot(.53*(a.r-b.r),.76*(a.g-b.g),.37*(a.b-b.b));
    assert.ok(scarto>.20,'Tinte dei due settori troppo simili per '+casa.codice+'–'+ospite.codice);
  }
});
const brescia=schedaClub(attuali.find(c=>c.codice==='BRE'));
prova('In tribuna il blu Brescia si distingue dal celeste Recco anche nel totale',()=>{
  const recco=schedaClub(attuali.find(c=>c.codice==='PRO'));
  const tifosi=paletteTifoserie(brescia,recco).map(c=>c.principale.getHSL({},THREE.SRGBColorSpace));
  const sociali=[brescia,recco].map(c=>new THREE.Color(c.coloriBandiera[0]).getHSL({},THREE.SRGBColorSpace));
  for(let i=0;i<2;i++)assert.ok(tifosi[i].s>sociali[i].s+.10 && tifosi[i].s>.90,'la stoffa deve essere più viva dello stemma');
  assert.ok(tifosi[0].h-tifosi[1].h>.08,'blu e celeste devono staccarsi entrambi');
  assert.equal(paletteTifoserie(brescia,recco)[1].secondo.getHex(),0xffffff,'il bianco del Recco resta bianco');
});
for(const ospite of [schedaClub(attuali.find(c=>c.codice==='PRO')),schedaClub(LEGGENDE.find(c=>c.codice==='RN09'))]){
  prova('Le maglie di club e Leggende arrivano al disegno in partita',()=>{
    const persone=leggiTribuna(brescia,ospite,false),tifoserie=pubblico.diagnosi().tifoserie;
    assert.deepEqual(tifoserie.map(t=>t.codice),[brescia.codice,ospite.codice]);
    assert.notEqual(tifoserie[0].principale,tifoserie[1].principale);
    for(const [i,t] of tifoserie.entries()){
      const sociali=[brescia,ospite][i].coloriBandiera;
      assert.ok(sociali.some(c=>fedeleAlTessuto(t.principale,c)));
      assert.ok(persone.some(p=>p.fazione===i && p.tinta===t.principale));
    }
  });
}
console.log(`PASS pubblico3D: ${casi} casi Node; 4modelli/5LOD/23ossa/34clip, ${verticiPosa} pose-vertice, erroreHalf ${(maxErrorePosa*1000).toFixed(3)}mm; 130persone, 3camere+panoramica×2budget×idle/attesa/gol, draw reali<150000tri/<100calls, fonte immutata.`);
console.log(JSON.stringify(misure));
