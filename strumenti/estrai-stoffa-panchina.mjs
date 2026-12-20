// Uso: node strumenti/estrai-stoffa-panchina.mjs percorso/originale-rodin.glb
// Estrae soltanto il tessuto dall'accappatoio originale in posa A. Non
// conserva pelle, capelli o anatomia del modello acquistato.
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { Box3, Ray, Vector3, Triangle } from 'three';

const dati=await fs.readFile(process.argv[2]);
if(createHash('sha256').update(dati).digest('hex')!=='f7f0edca6ecf41b77fffa6c6d71e0a1ec6b8e3b2761cf52f8359734c9fbd4a0e') throw Error('Modello Rodin originale inatteso');
const io=new NodeIO(), src=await io.readBinary(dati), p=src.getRoot().listMeshes()[0].listPrimitives()[0];
const originale=p.getMaterial();
const [baseColor,normali,ruvidita]=await Promise.all([originale.getBaseColorTexture(),
  originale.getNormalTexture(),originale.getMetallicRoughnessTexture()].map(async t=>
  sharp(t.getImage()).removeAlpha().raw().toBuffer({resolveWithObject:true})));
const {data:rgb,info}=baseColor;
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
// Per entrambe le distanze la riduzione considera l'orientamento della superficie
// per mantenere le pieghe e il profilo dei risvolti.
const srcIdx=new Uint32Array(indice);
const importanza=new Float32Array(4*vertices.length);
const morbida=(a,b,x)=>{const u=lim((x-a)/(b-a),0,1);return u*u*(3-2*u);};
for(let i=0;i<vertices.length;i++){
  const q=vertices[i].P, nx=Math.abs(q.x);
  const cintura=(1-morbida(.025,.092,Math.abs(q.y-.997)))*(1-morbida(.20,.29,nx));
  const lembi=morbida(.53,.61,q.y)*(1-morbida(.95,1.03,q.y))*morbida(.075,.13,q.z)*(1-morbida(.13,.21,nx));
  const risvolti=morbida(1.09,1.25,q.y)*(1-morbida(.16,.27,nx));
  const orli=Math.max(1-morbida(.015,.056,Math.abs(q.y-.425)),morbida(.34,.45,nx)*(1-morbida(.015,.06,Math.abs(q.y-.947))));
  const k=1+1.6*Math.max(cintura,lembi,risvolti,orli);
  importanza.set([...vertices[i].N.toArray().map(c=>c*k),k],4*i);
}
await MeshoptSimplifier.ready;
const out=new Document(),buff=out.createBuffer(),scene=out.createScene();
const acc=(type,arr)=>out.createAccessor().setBuffer(buff).setType(type).setArray(arr);
const V=()=>new Vector3(), cella=.055, grid=new Map(), facce=[];
function baseTangente(p0,p1,p2,uv0,uv1,uv2){
  const u1=uv1[0]-uv0[0],h1=uv1[1]-uv0[1],u2=uv2[0]-uv0[0],h2=uv2[1]-uv0[1];
  const a=p1.clone().sub(p0),b=p2.clone().sub(p0),det=u1*h2-u2*h1;
  if(Math.abs(det)<1e-8)return {T:a.normalize(),B:b.normalize()};
  return {T:a.clone().multiplyScalar(h2/det).addScaledVector(b,-h1/det).normalize(),
    B:a.multiplyScalar(-u2/det).addScaledVector(b,u1/det).normalize()};
}
function assi(frame,n){
  const x=frame.T.clone().addScaledVector(n,-n.dot(frame.T)).normalize();
  const y=n.clone().cross(x);if(y.dot(frame.B)<0)y.negate();return [x,y];
}
for(let i=0;i<indice.length;i+=3){
  const vs=indice.slice(i,i+3).map(k=>vertices[k]),tri=new Triangle(...vs.map(o=>o.P)),n=tri.getNormal(V());
  if(n.lengthSq()<.5)continue;
  const min=vs[0].P.clone().min(vs[1].P).min(vs[2].P).divideScalar(cella).floor();
  const max=vs[0].P.clone().max(vs[1].P).max(vs[2].P).divideScalar(cella).floor();
  const frame=baseTangente(...vs.map(o=>o.P),...vs.map(o=>o.uv));
  const f={vs,tri,n,frame,baricentro:tri.getMidpoint(V())};facce.push(f);
  for(let x=min.x-1;x<=max.x+1;x++)for(let y=min.y-1;y<=max.y+1;y++)for(let z=min.z-1;z<=max.z+1;z++){
    const cell=[x,y,z].join(','); if(!grid.has(cell))grid.set(cell,[]);grid.get(cell).push(f);
  }
}
// Occlusione locale dell'indumento originale. I raggi trovano l'ombra
// corta del nodo, dei lembi sovrapposti, dei risvolti e dell'orlo.
function bvh(facce){
  const box=new Box3();
  for(const f of facce)for(const v of f.vs)box.expandByPoint(v.P);
  if(facce.length<=10)return {box,facce};
  const d=box.getSize(V()),asse=d.x>d.y&&d.x>d.z?'x':d.y>d.z?'y':'z';
  facce.sort((a,b)=>a.baricentro[asse]-b.baricentro[asse]);
  const m=Math.floor(facce.length/2);
  return {box,s:bvh(facce.slice(0,m)),d:bvh(facce.slice(m))};
}
const albero=bvh(facce), ray=new Ray(), intersezione=V();
function distanza(nodo,max){
  if(!nodo.box.intersectsBox(volumeRaggio)||!ray.intersectsBox(nodo.box))return max;
  if(nodo.facce){
    for(const f of nodo.facce)if(ray.intersectTriangle(f.tri.a,f.tri.b,f.tri.c,false,intersezione)){
      const d=intersezione.distanceTo(ray.origin);if(d>.002&&d<max)max=d;
    }
    return max;
  }
  return distanza(nodo.d,distanza(nodo.s,max));
}
const volumeRaggio=new Box3(),fine=V(),raggi=20,raggio=.115;
for(const o of vertices){
  const n=o.N,x=V().set(Math.abs(n.y)>.9?1:0,Math.abs(n.y)>.9?0:1,0).cross(n).normalize(),y=n.clone().cross(x);
  let chiusa=0;
  ray.origin.copy(o.P).addScaledVector(n,.002);
  for(let i=0;i<raggi;i++){
    const angolo=i*2.39996323, r=Math.sqrt((i+.5)/raggi);
    ray.direction.copy(n).multiplyScalar(Math.sqrt(1-r*r)).addScaledVector(x,r*Math.cos(angolo)).addScaledVector(y,r*Math.sin(angolo));
    fine.copy(ray.origin).addScaledVector(ray.direction,raggio);
    volumeRaggio.makeEmpty().expandByPoint(ray.origin).expandByPoint(fine);
    chiusa+=1-distanza(albero,raggio)/raggio;
  }
  o.luce=lim(1-1.42*chiusa/raggi,.44,1);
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
  const [u,v]=[0,1].map(k=>pts.reduce((somma,p,i)=>somma+b[i]*p.uv[k],0));
  const [r,g,bl]=colore(u,v),px=3*(Math.min(info.height-1,Math.floor(lim(v,0,1)*info.height))*info.width+
    Math.min(info.width-1,Math.floor(lim(u,0,1)*info.width)));
  const luce=pts.reduce((s,p,i)=>s+b[i]*p.luce,0);
  const tinta=r-bl>43?lim(g+22,135,244):(.25*r+.5*g+.25*bl);
  const nAlta=pts[0].N.clone().multiplyScalar(b[0]).addScaledVector(pts[1].N,b[1]).addScaledVector(pts[2].N,b[2]).normalize();
  const [T,B]=assi(faccia.frame,nAlta);
  const m=normali.data, pert=nAlta.multiplyScalar(2*m[px+2]/255-1)
    .addScaledVector(T,2*m[px]/255-1).addScaledVector(B,2*m[px+1]/255-1).normalize();
  return {colore:Math.round(tinta*Math.pow(luce,.52)),n:pert,roughness:ruvidita.data[px+1]};
}
for(const [nome,num,tile] of [['vicina',2750,16],['lontana',270,8]]){
  const vicino=nome==='vicina';
  const [I]=MeshoptSimplifier.simplifyWithAttributes(srcIdx,P,3,importanza,4,[.23,.23,.23,.15],null,3*num,1,['Permissive']);
  const cols=64, w=cols*tile,h=Math.ceil(I.length/(3*cols))*tile;
  const pixels=Buffer.alloc(w*h), coords=new Float32Array(2*I.length);
  const normals=vicino?Buffer.alloc(w*h*3):null,rough=vicino?Buffer.alloc(w*h):null;
  // Normale liscia della geometria di uscita, la stessa convenzione usata
  // dal rig quando calcola le normali dopo la deformazione della stoffa.
  const chiave=p=>p.toArray().map(x=>Math.round(x*1e5)).join(',');
  const smooth=new Map();
  for(let i=0;i<I.length;i+=3){
    const p0=vertices[I[i]].P,p1=vertices[I[i+1]].P,p2=vertices[I[i+2]].P;
    const n=p1.clone().sub(p0).cross(p2.clone().sub(p0));
    for(const q of [p0,p1,p2]){const k=chiave(q);if(!smooth.has(k))smooth.set(k,V());smooth.get(k).add(n);}
  }
  for(const n of smooth.values())n.normalize();
  for(let i=0;i<I.length;i+=3){
    const j=i/3,x=(j%cols)*tile,y=Math.floor(j/cols)*tile,vs=Array.from(I.slice(i,i+3),k=>vertices[k]);
    const fBassa=baseTangente(...vs.map(v=>v.P),[0,0],[1,0],[0,1]),ns=vs.map(o=>smooth.get(chiave(o.P)));
    for(let b=0;b<tile;b++)for(let a=0;a<tile;a++){
      let u=lim((a-1)/(tile-3),0,1),v=lim((b-1)/(tile-3),0,1);
      const somma=Math.max(1,u+v);u/=somma;v/=somma;
      const inter=key=>vs[0][key].clone().multiplyScalar(1-u-v).addScaledVector(vs[1][key],u).addScaledVector(vs[2][key],v);
      const sample=campiona(inter('P'),inter('N').normalize()),off=(y+b)*w+x+a;
      pixels[off]=sample.colore;
      if(vicino){
        const n=ns[0].clone().multiplyScalar(1-u-v).addScaledVector(ns[1],u).addScaledVector(ns[2],v).normalize(),[T,B]=assi(fBassa,n);
        normals[3*off]=Math.round(127.5*(1+sample.n.dot(T)));
        normals[3*off+1]=Math.round(127.5*(1+sample.n.dot(B)));
        normals[3*off+2]=Math.round(127.5*(1+Math.max(.05,sample.n.dot(n))));
        rough[off]=sample.roughness;
      }
    }
    const a=(x+1.5)/w,b=(y+1.5)/h,c=(x+tile-1.5)/w,d=(y+tile-1.5)/h;coords.set([a,b,c,b,a,d],2*i);
  }
  async function mappa(etichetta,array,channels){
    const img=await sharp(array,{raw:{width:w,height:h,channels}}).png().toBuffer();
    return out.createTexture(etichetta+' '+nome).setMimeType('image/png').setImage(img);
  }
  const tex=await mappa('Albedo e occlusione',pixels,1);
  const mat=out.createMaterial('Stoffa '+nome).setBaseColorTexture(tex).setMetallicFactor(0).setRoughnessFactor(.87).setDoubleSided(true);
  if(vicino){
    mat.setNormalTexture(await mappa('Rilievo originale Rodin',normals,3));
    mat.setMetallicRoughnessTexture(await mappa('Ruvidità originale Rodin',rough,1)).setRoughnessFactor(1);
  }
  const prim=out.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR',Uint16Array.from(I,(_,i)=>i)));
  prim.setAttribute('POSITION',acc('VEC3',Float32Array.from(Array.from(I,k=>vertices[k].P.toArray()).flat())));
  prim.setAttribute('NORMAL',acc('VEC3',Float32Array.from(Array.from(I,k=>vertices[k].N.toArray()).flat())));
  prim.setAttribute('TEXCOORD_0',acc('VEC2',coords));
  scene.addChild(out.createNode('stoffa_'+nome).setMesh(out.createMesh('stoffa_'+nome).addPrimitive(prim)));
  console.log(nome,I.length/3);
}
await io.write(fileURLToPath(new URL('../dati-sorgente/modelli/stoffa-accappatoio.glb',import.meta.url)),out);
