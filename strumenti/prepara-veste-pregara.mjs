// Prepara il capo Fal già usato in panchina nella posa di legatura del
// pallanuotista. In gioco tessuto e corpo condividono lo stesso scheletro.
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { copyToDocument, weld } from '@gltf-transform/functions';
import { Vector3, Quaternion, Matrix4 } from 'three';
import sharp from 'sharp';
import { MeshoptSimplifier } from 'meshoptimizer';
import { aggiungiVesti } from './veste-sul-giocatore.mjs';

const file = nome => fileURLToPath(new URL('../' + nome, import.meta.url));
const io = new NodeIO();
const corpo = await io.read(file('src/grafica/modelli/pallanuotista.glb'));
const stoffa = await io.read(file('dati-sorgente/modelli/stoffa-accappatoio.glb'));
const uscita = new Document(), buffer = uscita.createBuffer();
const scena = uscita.createScene('Accappatoio di rappresentanza');
const access = (tipo, array) => uscita.createAccessor().setType(tipo).setArray(array).setBuffer(buffer);
const modello = corpo.getRoot().listMeshes()[0].listPrimitives()[0];
const P = modello.getAttribute('POSITION').getArray(), N = modello.getAttribute('NORMAL').getArray();
const skin = corpo.getRoot().listSkins()[0], ossa = skin.listJoints();
const matrici = () => ossa.map(o => new Matrix4().fromArray(o.getWorldMatrix()));
const giuntiDa = mondo => Object.fromEntries(ossa.map((o,i) => {
  const luogo=new Vector3(),rotazione=new Quaternion();
  mondo[i].decompose(luogo,rotazione,new Vector3());
  return [o.getName(),{luogo,rotazione}];
}));
const riposo=matrici(), giunture=giuntiDa(riposo);
const indici = modello.getAttribute('JOINTS_0'), pesi = modello.getAttribute('WEIGHTS_0');
const indiceOsso = nome => ossa.findIndex(o => o.getName() === nome);

// Il cartamodello della panchina prende forma sul corpo già posato. Lo
// misuriamo anche nella posa A naturale del capo, con le maniche pendenti.
const rotazioni=ossa.map(o=>o.getRotation().slice());
function orienta(nome,figlio,verso){
  const osso=ossa[indiceOsso(nome)], a=new Matrix4().fromArray(osso.getWorldMatrix());
  const b=new Matrix4().fromArray(ossa[indiceOsso(figlio)].getWorldMatrix());
  const di=new Vector3().setFromMatrixPosition(b).sub(new Vector3().setFromMatrixPosition(a)).normalize();
  const genitore=new Quaternion().setFromRotationMatrix(new Matrix4().fromArray(osso.getParentNode().getWorldMatrix()));
  const rot=new Quaternion().setFromUnitVectors(di,verso.normalize()).multiply(new Quaternion().setFromRotationMatrix(a));
  osso.setRotation(genitore.invert().multiply(rot).toArray());
}
for(const [lato,segno] of [['l',1],['r',-1]]){
  orienta('upperarm_'+lato,'lowerarm_'+lato,new Vector3(segno*.42,-.90,.12));
  orienta('lowerarm_'+lato,'hand_'+lato,new Vector3(segno*.36,-.86,.26));
}
const naturale=matrici(), pelle= naturale.map((m,i)=>m.clone().multiply(riposo[i].clone().invert()));
ossa.forEach((o,i)=>o.setRotation(rotazioni[i]));
function trasforma(giunti,pesi){
  const mat=new Matrix4(), e=mat.elements;e.fill(0);
  for(let k=0;k<4;k++)if(pesi[k]){
    const osso=pelle[giunti[k]].elements;
    for(let i=0;i<16;i++)e[i]+=pesi[k]*osso[i];
  }
  return mat;
}
const posizioneA=new Float32Array(P.length), normaliA=new Float32Array(N.length);
for(let i=0;i<P.length/3;i++){
  const m=trasforma(indici.getElement(i,[]),pesi.getElement(i,[]));
  new Vector3().fromArray(P,3*i).applyMatrix4(m).toArray(posizioneA,3*i);
  new Vector3().fromArray(N,3*i).transformDirection(m).toArray(normaliA,3*i);
}
await aggiungiVesti({ stoffa, pose:[{P,N,giunture,seduto:false},{P:posizioneA,N:normaliA,giunture:giuntiDa(naturale),seduto:false}],
  documento:uscita,scena,access,nomi:['maniche_distese'],corpo:{pos:P,indici:Array.from(modello.getIndices().getArray())} });
const copiati = copyToDocument(uscita, corpo, [skin]), nuovaSkin = copiati.get(skin);
for (const osso of ossa) if (!ossa.includes(osso.getParentNode())) scena.addChild(copiati.get(osso));

// Sui risvolti e sulle maniche riprendiamo la legatura del punto più vicino
// del corpo in posa a T. Le due falde seguono entrambe le cosce al centro.
const vertici = Array.from({ length: P.length / 3 }, (_, i) => ({
  x: P[3*i], y: P[3*i+1], z: P[3*i+2], giunti: indici.getElement(i, []), pesi: pesi.getElement(i, []),
}));
const cache = new Map(), limita = n => Math.max(0, Math.min(1, n));
function legatura(x, y, z) {
  const chiave = [x,y,z].map(n => Math.round(n*1e5)).join('/');
  if (cache.has(chiave)) return cache.get(chiave);
  const totale = new Map();
  function somma(i,p) { if (p>0) totale.set(i, (totale.get(i) || 0) + p); }
  if (y < giunture.pelvis.luogo.y+.04) {
    const sx = limita(.5+x/.22), gonna = limita((giunture.pelvis.luogo.y+.04-y)/.20);
    somma(indiceOsso('pelvis'), 1-gonna);
    somma(indiceOsso('thigh_l'), gonna*sx);
    somma(indiceOsso('thigh_r'), gonna*(1-sx));
  } else {
    const vicini = [];
    for (const v of vertici) {
      const d = (v.x-x)**2 + (v.y-y)**2 + (v.z-z)**2;
      if (vicini.length===4 && d>=vicini[3].d) continue;
      vicini.push({v,d}); vicini.sort((a,b) => a.d-b.d); if (vicini.length>4) vicini.pop();
    }
    for (const {v,d} of vicini) for (let k=0;k<4;k++) somma(v.giunti[k], v.pesi[k]/Math.max(.00002,d));
  }
  const principali = [...totale].sort((a,b) => b[1]-a[1]).slice(0,4);
  const peso = principali.reduce((s,p) => s+p[1],0);
  const out = principali.map(([i,w]) => [i,w/peso]);
  cache.set(chiave,out); return out;
}
// Il trasferimento dalla posa A alla T può comprimere tre anelli della
// manica contro l'omero. Si raccordano sulla superficie continua del tessuto
// nella posa naturale: vertici duplicati per l'UV ricevono lo stesso punto.
function raccordaDeltoide(primitive,pos,js,ws){
  const coordinate=pos.getArray(),normali=primitive.getAttribute('NORMAL').getArray();
  const triangoli=primitive.getIndices().getArray(),mappa=new Map(),unici=[],id=[];
  const morbida=(a,b,x)=>{const u=limita((x-a)/(b-a));return u*u*(3-2*u);};
  for(let i=0;i<pos.getCount();i++){
    const bind=new Vector3().fromArray(coordinate,3*i);
    const chiave=bind.toArray().map(c=>Math.round(c*1e5)).join('/');
    if(!mappa.has(chiave)){
      const m=trasforma(js.subarray(4*i,4*i+4),ws.subarray(4*i,4*i+4));
      const x=Math.abs(bind.x);
      const peso=morbida(.12,.21,x)*(1-morbida(.36,.50,x))*morbida(1.19,1.36,bind.y);
      mappa.set(chiave,unici.length);
      unici.push({p:bind.clone().applyMatrix4(m),inversa:m.invert(),peso,vicini:new Set(),n:new Vector3()});
    }
    id.push(mappa.get(chiave));
  }
  for(let i=0;i<triangoli.length;i+=3)for(let k=0;k<3;k++){
    const a=id[triangoli[i+k]],b=id[triangoli[i+(k+1)%3]];
    if(a!==b){unici[a].vicini.add(b);unici[b].vicini.add(a);}
  }
  // Il secondo passaggio restituisce parte del volume al primo. Collo,
  // ascella, gomito e polsini rimangono vincoli del cartamodello.
  for(let it=0;it<6;it++)for(const passo of [.58,-.53]){
    const correzioni=unici.map(({p,peso,vicini})=>{
      if(!peso||!vicini.size)return null;
      const media=new Vector3();let somma=0;
      for(const j of vicini){
        const q=unici[j].p,w=1/Math.max(.018,p.distanceTo(q));
        media.addScaledVector(q,w);somma+=w;
      }
      return media.divideScalar(somma).sub(p).multiplyScalar(passo*peso);
    });
    unici.forEach((v,i)=>{if(correzioni[i])v.p.add(correzioni[i]);});
  }
  for(let i=0;i<triangoli.length;i+=3){
    const a=unici[id[triangoli[i]]],b=unici[id[triangoli[i+1]]],c=unici[id[triangoli[i+2]]];
    const n=b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    a.n.add(n);b.n.add(n);c.n.add(n);
  }
  for(let i=0;i<id.length;i++){
    const {p,n,peso,inversa}=unici[id[i]];if(!peso)continue;
    p.clone().applyMatrix4(inversa).toArray(coordinate,3*i);
    const base=new Vector3().fromArray(normali,3*i);
    base.lerp(n.clone().transformDirection(inversa),peso).normalize().toArray(normali,3*i);
  }
}

for (const node of scena.listChildren().filter(n => n.getMesh())) {
  const primitive = node.getMesh().listPrimitives()[0], pos = primitive.getAttribute('POSITION');
  const js = new Uint16Array(pos.getCount()*4), ws = new Float32Array(js.length);
  const asseManica = pos.getArray();
  for(let i=0;i<pos.getCount();i++){
    const x=asseManica[3*i], lato=x<0?'r':'l';
    const gomito=giunture['lowerarm_'+lato].luogo.x;
    const polso=giunture['hand_'+lato].luogo.x;
    const u=limita((x-gomito)/(polso-gomito));
    // Il tessuto segue l'avambraccio. Il centro del risvolto arretra di
    // cinque centimetri al polso e si raccorda alla manica fino al gomito.
    asseManica[3*i]-=Math.sign(x)*.052*u*u*(3-2*u);
  }
  for (let i=0;i<pos.getCount();i++) {
    for (const [k,[osso,peso]] of legatura(...pos.getElement(i,[])).entries()) {
      js[4*i+k]=osso; ws[4*i+k]=peso;
    }
  }
  const target=primitive.listTargets()[0], d=target.getAttribute('POSITION').getArray(), dn=target.getAttribute('NORMAL').getArray();
  const normali=primitive.getAttribute('NORMAL').getArray();
  const morbida=x=>{const t=limita(x);return t*t*(3-2*t);};
  for(let i=0;i<pos.getCount();i++){
    const punto=new Vector3().fromArray(asseManica,3*i), x=Math.abs(punto.x);
    const manica=morbida((x-.10)/.12)*morbida((.66-x)/.14)*morbida((punto.y-1.10)/.16);
    if(!manica)continue;
    const inversa=trasforma(js.subarray(4*i,4*i+4),ws.subarray(4*i,4*i+4)).invert();
    const naturale=punto.clone().add(new Vector3().fromArray(d,3*i)).applyMatrix4(inversa);
    const n=new Vector3().fromArray(normali,3*i);
    const nNaturale=n.clone().add(new Vector3().fromArray(dn,3*i)).transformDirection(inversa);
    punto.lerp(naturale,manica).toArray(asseManica,3*i);
    n.lerp(nNaturale,manica).normalize().toArray(normali,3*i);
  }
  raccordaDeltoide(primitive,pos,js,ws);
  const temporanei=target.listAttributes();
  primitive.removeTarget(target);target.dispose();
  for(const accessore of temporanei)accessore.dispose();
  node.getMesh().setExtras({}).setWeights([]);
  primitive.setAttribute('_TESSUTO',null).setAttribute('JOINTS_0',access('VEC4',js)).setAttribute('WEIGHTS_0',access('VEC4',ws));
  node.setSkin(nuovaSkin);
}
for (const tex of uscita.getRoot().listTextures()) {
  const png = await sharp(tex.getImage()).resize({width:384,height:384,fit:'inside',withoutEnlargement:true}).png().toBuffer();
  tex.setImage(png).setMimeType('image/png');
}
await uscita.transform(weld());
// La seconda distanza mantiene gli stessi UV di trama e cuciture del primo piano.
await MeshoptSimplifier.ready;
const vicino = scena.listChildren().find(n=>n.getName()==='veste_vicina').getMesh().listPrimitives()[0];
const posizioni = vicino.getAttribute('POSITION').getArray();
const [semplificati] = MeshoptSimplifier.simplify(new Uint32Array(vicino.getIndices().getArray()),
  posizioni, 3, 780*3, .075, ['Permissive']);
const medio = vicino.clone().setIndices(access('SCALAR',Uint16Array.from(semplificati)));
scena.addChild(uscita.createNode('veste_media').setSkin(nuovaSkin).setMesh(uscita.createMesh('veste_media').addPrimitive(medio)));
for (const a of uscita.getRoot().listAccessors()) a.setBuffer(buffer);
for (const b of uscita.getRoot().listBuffers()) if (b!==buffer) b.dispose();
await io.write(file('public/modelli/accappatoio-pregara.glb'), uscita);
