// Uso: node strumenti/estrai-stoffa-panchina.mjs percorso/originale-rodin.glb
// Estrae soltanto il tessuto dall'accappatoio originale in posa A. Non
// conserva pelle, capelli o anatomia del modello acquistato.
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { Vector3, Triangle } from 'three';

const dati=await fs.readFile(process.argv[2]);
if(createHash('sha256').update(dati).digest('hex')!=='f7f0edca6ecf41b77fffa6c6d71e0a1ec6b8e3b2761cf52f8359734c9fbd4a0e') throw Error('Modello Rodin originale inatteso');
const io=new NodeIO(), src=await io.readBinary(dati), p=src.getRoot().listMeshes()[0].listPrimitives()[0];
const {data:rgb,info}=await sharp(p.getMaterial().getBaseColorTexture().getImage()).removeAlpha().raw().toBuffer({resolveWithObject:true});
const a=k=>p.getAttribute(k).getArray(), pos=a('POSITION'),norm=a('NORMAL'),uv=a('TEXCOORD_0');
const lim=(x,a,b)=>Math.max(a,Math.min(x,b));
function colore(u,v){
  const k=3*(Math.min(info.height-1,Math.floor(lim(v,0,1)*info.height))*info.width+Math.min(info.width-1,Math.floor(lim(u,0,1)*info.width)));
  return rgb.subarray(k,k+3);
}
const vertices=[],indice=[],cache=new Map(),orig=p.getIndices().getArray();
function vert(k){
  const [r,,b]=colore(uv[2*k],uv[2*k+1]), y=pos[3*k+1]+.947643638;
  return {id:String(k),P:new Vector3().fromArray(pos,3*k).add(new Vector3(0,.947643638,0)), N:new Vector3().fromArray(norm,3*k),
    uv:[uv[2*k],uv[2*k+1]],livello:Math.min(31-(r-b),(y-.38)*900,(1.555-y)*900)};
}
const iniziali=Array.from({length:pos.length/3},(_,k)=>vert(k));
const index=q=>{if(!cache.has(q.id)){cache.set(q.id,vertices.length);vertices.push(q);}return cache.get(q.id);};
for(let i=0;i<orig.length;i+=3){
  const pol=[];
  for(let j=0;j<3;j++){
    const a=iniziali[orig[i+j]],b=iniziali[orig[i+(j+1)%3]];
    if(a.livello>=0)pol.push(a);
    if((a.livello<0)===(b.livello<0))continue;
    const k=a.livello/(a.livello-b.livello);
    pol.push({id:[a.id,b.id].sort().join(':'),P:a.P.clone().lerp(b.P,k),N:a.N.clone().lerp(b.N,k).normalize(),
      uv:a.uv.map((v,l)=>v*(1-k)+b.uv[l]*k)});
  }
  for(let j=1;j<pol.length-1;j++)indice.push(index(pol[0]),index(pol[j]),index(pol[j+1]));
}
const P=Float32Array.from(vertices.flatMap(o=>o.P.toArray())), N=Float32Array.from(vertices.flatMap(o=>o.N.toArray()));
// Le due versioni condividono la stessa base geometrica e gli stessi punti
// di riferimento anatomici. Le pieghe e il bordo libero sono protetti.
const srcIdx=new Uint32Array(indice),chiudi=new Uint8Array(vertices.length);
for(let i=0;i<vertices.length;i++) if(vertices[i].id.includes(':'))chiudi[i]=1;
await MeshoptSimplifier.ready;
const out=new Document(),buff=out.createBuffer(),scene=out.createScene();
const acc=(type,arr)=>out.createAccessor().setBuffer(buff).setType(type).setArray(arr);
const V=()=>new Vector3(), cella=.055, grid=new Map();
for(let i=0;i<indice.length;i+=3){
  const vs=indice.slice(i,i+3).map(k=>vertices[k]),tri=new Triangle(...vs.map(o=>o.P)),n=tri.getNormal(V());
  if(n.lengthSq()<.5)continue;
  const min=vs[0].P.clone().min(vs[1].P).min(vs[2].P).divideScalar(cella).floor();
  const max=vs[0].P.clone().max(vs[1].P).max(vs[2].P).divideScalar(cella).floor();
  const f={vs,tri,n};
  for(let x=min.x-1;x<=max.x+1;x++)for(let y=min.y-1;y<=max.y+1;y++)for(let z=min.z-1;z<=max.z+1;z++){
    const cell=[x,y,z].join(','); if(!grid.has(cell))grid.set(cell,[]);grid.get(cell).push(f);
  }
}
function campiona(q,n){
  const list=grid.get(q.clone().divideScalar(cella).floor().toArray().join(','));
  let dist=Infinity,faccia;const tmp=V(),buono=V(),bar=V();
  for(const s of list){
    s.tri.closestPointToPoint(q,tmp);
    const d=q.distanceToSquared(tmp)+.0001*Math.max(0,.94-s.n.dot(n));
    if(d<dist){dist=d;faccia=s;buono.copy(tmp);}
  }
  faccia.tri.getBarycoord(buono,bar);
  const pts=faccia.vs,b=bar.toArray();
  const [r,g,bl]=colore(...[0,1].map(k=>pts.reduce((somma,v,i)=>somma+b[i]*v.uv[k],0)));
  return r-bl>43?lim(g+22,135,244):Math.round(.25*r+.5*g+.25*bl);
}
for(const [nome,num,tile] of [['vicina',1400,12],['lontana',270,8]]){
  // La silhouette e' continua, i fori sono soltanto bavero, polsi e orlo.
  const [I]=MeshoptSimplifier.simplifyWithAttributes(srcIdx,P,3,N,3,[.16,.16,.16],null,3*num,1,['Permissive']);
  const cols=64, w=cols*tile,h=Math.ceil(I.length/(3*cols))*tile;
  const pixels=Buffer.alloc(w*h), coords=new Float32Array(2*I.length);
  for(let i=0;i<I.length;i+=3){
    const j=i/3,x=(j%cols)*tile,y=Math.floor(j/cols)*tile,vs=Array.from(I.slice(i,i+3),k=>vertices[k]);
    for(let b=0;b<tile;b++)for(let a=0;a<tile;a++){
      let u=lim((a-1)/(tile-3),0,1),v=lim((b-1)/(tile-3),0,1);
      const somma=Math.max(1,u+v);u/=somma;v/=somma;
      const inter=key=>vs[0][key].clone().multiplyScalar(1-u-v).addScaledVector(vs[1][key],u).addScaledVector(vs[2][key],v);
      pixels[(y+b)*w+x+a]=campiona(inter('P'),inter('N').normalize());
    }
    const a=(x+1.5)/w,b=(y+1.5)/h,c=(x+tile-1.5)/w,d=(y+tile-1.5)/h;coords.set([a,b,c,b,a,d],2*i);
  }
  const tex=out.createTexture('Trama originale '+nome).setMimeType('image/png').setImage(await sharp(pixels,{raw:{width:w,height:h,channels:1}}).png().toBuffer());
  const mat=out.createMaterial('Stoffa '+nome).setBaseColorTexture(tex).setMetallicFactor(0).setRoughnessFactor(.87).setDoubleSided(true);
  const prim=out.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR',Uint16Array.from(I,(_,i)=>i)));
  prim.setAttribute('POSITION',acc('VEC3',Float32Array.from(Array.from(I,k=>vertices[k].P.toArray()).flat())));
  prim.setAttribute('NORMAL',acc('VEC3',Float32Array.from(Array.from(I,k=>vertices[k].N.toArray()).flat())));
  prim.setAttribute('TEXCOORD_0',acc('VEC2',coords));
  scene.addChild(out.createNode('stoffa_'+nome).setMesh(out.createMesh('stoffa_'+nome).addPrimitive(prim)));
  console.log(nome,I.length/3);
}
await io.write(fileURLToPath(new URL('../dati-sorgente/modelli/stoffa-accappatoio.glb',import.meta.url)),out);
