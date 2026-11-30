// LOD dell'arbitro allegato: solo indici e vertici inutilizzati del corpo.
// Non esegue codice del pacchetto e conserva rig, clip, cartellini e PNG.
// Uso: node strumenti/prepara-arbitro-v096.mjs /percorso/referee_man.glb [uscita.glb]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { compactPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';

const sorgente=process.argv[2];
if(!sorgente) throw new Error('Uso: node strumenti/prepara-arbitro-v096.mjs /percorso/referee_man.glb [uscita.glb]');
const destinazione=resolve(process.argv[3]||fileURLToPath(new URL('../public/modelli/arbitro.glb',import.meta.url)));
assert.notEqual(resolve(sorgente),destinazione,'conservare separato il modello originale');
const raw=await fs.readFile(sorgente), sha=d=>createHash('sha256').update(d).digest('hex');
assert.equal(sha(raw),'32ca7f5531e1d276cc65f736fc2dd8510101a34ed4a2ffd46396b876e9d6ad7f','modello referee_man.glb atteso');
const jsonOriginale=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));
const io=new NodeIO(), doc=await io.readBinary(raw), root=doc.getRoot();

function accessor(a){
  if(!a) return null;
  const dati=a.getArray();
  return {type:a.getType(),component:a.getComponentType(),normalized:a.getNormalized(),count:a.getCount(),
    sha256:sha(Buffer.from(dati.buffer,dati.byteOffset,dati.byteLength))};
}
async function intatti(documento){
  const r=documento.getRoot(), nodi=r.listNodes(), mesh=r.listMeshes(), skin=r.listSkins();
  const {json}=await io.writeJSON(documento);
  return {
    nodi:nodi.map(n=>({nome:n.getName(),t:n.getTranslation().map(x=>x||0),q:n.getRotation().map(x=>x||0),s:n.getScale().map(x=>x||0),
      figli:n.listChildren().map(f=>nodi.indexOf(f)),mesh:mesh.indexOf(n.getMesh()),skin:skin.indexOf(n.getSkin()),extras:n.getExtras()})),
    scene:r.listScenes().map(s=>({nome:s.getName(),figli:s.listChildren().map(n=>nodi.indexOf(n))})),
    skin:skin.map(s=>({nome:s.getName(),radice:nodi.indexOf(s.getSkeleton()),ossa:s.listJoints().map(n=>nodi.indexOf(n)),matrici:accessor(s.getInverseBindMatrices())})),
    clip:r.listAnimations().map(a=>{
      const samplers=a.listSamplers();
      return {nome:a.getName(),extras:a.getExtras(),
        canali:a.listChannels().map(c=>({nodo:nodi.indexOf(c.getTargetNode()),percorso:c.getTargetPath(),sampler:samplers.indexOf(c.getSampler())})),
        samplers:samplers.map(s=>({interpolazione:s.getInterpolation(),tempi:accessor(s.getInput()),valori:accessor(s.getOutput())}))};
    }),
    materiali:json.materials,texture:json.textures,samplers:json.samplers,
    immagini:r.listTextures().map(t=>({nome:t.getName(),mime:t.getMimeType(),misure:t.getSize(),sha256:sha(t.getImage())})),
  };
}
function trasformazioniOriginali(glb){
  // Il writer omette i TRS quasi identità con una tolleranza interna. Ripristina
  // i numeri sorgenti nel JSON, senza cambiare i buffer, per conservare il rig.
  const b=Buffer.from(glb), json=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  assert.deepEqual(json.nodes.map(n=>n.name),jsonOriginale.nodes.map(n=>n.name),'ordine dei nodi conservato');
  for(let i=0;i<json.nodes.length;i++) for(const campo of ['translation','rotation','scale','matrix']){
    if(jsonOriginale.nodes[i][campo]!==undefined) json.nodes[i][campo]=jsonOriginale.nodes[i][campo];
    else delete json.nodes[i][campo];
  }
  const dati=Buffer.from(JSON.stringify(json)), testo=Buffer.concat([dati,Buffer.alloc((4-dati.length%4)%4,32)]);
  const coda=b.subarray(20+b.readUInt32LE(12)), header=Buffer.from(b.subarray(0,20));
  header.writeUInt32LE(20+testo.length+coda.length,8);header.writeUInt32LE(testo.length,12);
  return Buffer.concat([header,testo,coda]);
}
function firmaVertice(p,i){
  return p.listSemantics().map(s=>{
    const a=p.getAttribute(s), dati=a.getArray(), inizio=dati.byteOffset+i*a.getElementSize()*dati.BYTES_PER_ELEMENT;
    return `${s}:${Buffer.from(dati.buffer,inizio,a.getElementSize()*dati.BYTES_PER_ELEMENT).toString('base64')}`;
  }).join('|');
}
const prima=await intatti(doc);
assert.equal(root.listAnimations().length,8);
assert.equal(root.listMaterials().length,3);
assert.equal(root.listSkins().length,1);
assert.equal(root.listSkins()[0].listJoints().length,23);
assert.equal(root.listMeshes().length,3);
const corpo=root.listMeshes().find(m=>m.getName()==='char1').listPrimitives()[0];
const carte=root.listMeshes().filter(m=>m.getName().startsWith('card_')).flatMap(m=>m.listPrimitives());
assert.equal(carte.length,2);
const cartePrima=carte.map(p=>({indici:accessor(p.getIndices()),attributi:p.listSemantics().map(s=>[s,accessor(p.getAttribute(s))])}));
const pos=corpo.getAttribute('POSITION'), norm=corpo.getAttribute('NORMAL'), uv=corpo.getAttribute('TEXCOORD_0');
const ossa=corpo.getAttribute('JOINTS_0'), pesi=corpo.getAttribute('WEIGHTS_0');
assert.equal(corpo.getIndices().getCount()/3,7840);
const originali=new Set(Array.from({length:pos.getCount()},(_,i)=>firmaVertice(corpo,i)));

// Le influenze sono espresse come 23 pesi distinti, mai come numeri delle ossa
// interpolabili. Il decimatore considera così anche gomiti e ginocchia, oltre
// a posizione, normali e UV. Nessun attributo viene ricalcolato o interpolato.
const passo=5+23, attributi=new Float32Array(pos.getCount()*passo);
for(let i=0;i<pos.getCount();i++){
  attributi.set(norm.getElement(i,[]),i*passo);
  attributi.set(uv.getElement(i,[]),i*passo+3);
  const j=ossa.getElement(i,[]), w=pesi.getElement(i,[]);
  for(let k=0;k<4;k++) attributi[i*passo+5+j[k]]+=w[k];
}
await MeshoptSimplifier.ready;
const [indici,errore]=MeshoptSimplifier.simplifyWithAttributes(
  new Uint32Array(corpo.getIndices().getArray()),pos.getArray(),3,
  attributi,passo,[.1,.1,.1,.2,.2,...Array(23).fill(.5)],null,
  1960*3,.006,['RegularizeLight'],
);
corpo.getIndices().setArray(indici);
compactPrimitive(corpo);
assert.equal(corpo.getIndices().getCount()/3,1960,'obiettivo del corpo raggiunto');
assert.deepEqual(await intatti(doc),prima,'rig, clip, materiali e PNG identici prima/dopo');
assert.deepEqual(carte.map(p=>({indici:accessor(p.getIndices()),attributi:p.listSemantics().map(s=>[s,accessor(p.getAttribute(s))])})),cartePrima,'cartellini originali intatti');
for(let i=0;i<corpo.getAttribute('POSITION').getCount();i++) assert.ok(originali.has(firmaVertice(corpo,i)),'attributi del vertice conservati esattamente');

// Rilettura effettiva del GLB scritto in memoria: l'audit include il writer.
const risultato=trasformazioniOriginali(await io.writeBinary(doc)), finale=await io.readBinary(risultato), r=finale.getRoot();
assert.deepEqual(await intatti(finale),prima,'rig, clip, materiali e PNG intatti anche dopo la serializzazione');
const primitive=r.listMeshes().flatMap(m=>m.listPrimitives()), triangoli=primitive.reduce((n,p)=>n+p.getIndices().getCount()/3,0);
assert.equal(triangoli,1984);
const p=primitive.find(p=>p.getAttribute('JOINTS_0')), vertici=p.getAttribute('POSITION').getCount();
let ossoMax=0, sommaMin=Infinity, sommaMax=-Infinity;
for(const prim of primitive){
  const n=prim.getAttribute('POSITION').getCount();
  for(const a of prim.listAttributes()){
    assert.equal(a.getCount(),n,'attributi con lo stesso numero di vertici');
    for(const x of a.getArray()) assert.ok(Number.isFinite(x),'attributi finiti');
  }
  for(const i of prim.getIndices().getArray()) assert.ok(Number.isInteger(i)&&i>=0&&i<n,'indici nel range dei vertici');
}
for(let i=0;i<vertici;i++){
  const j=p.getAttribute('JOINTS_0').getElement(i,[]), w=p.getAttribute('WEIGHTS_0').getElement(i,[]);
  for(const x of j){assert.ok(Number.isInteger(x)&&x>=0&&x<23,'indice osso nel range');ossoMax=Math.max(ossoMax,x);}
  for(const x of w) assert.ok(x>=0&&x<=1,'peso osso nel range');
  const totale=w.reduce((a,b)=>a+b,0); assert.ok(Math.abs(totale-1)<2e-6,'pesi normalizzati');
  sommaMin=Math.min(sommaMin,totale); sommaMax=Math.max(sommaMax,totale);
}
const clip=r.listAnimations().map(a=>{
  let min=Infinity, max=-Infinity;
  for(const s of a.listSamplers()){
    const tempi=s.getInput().getArray();
    for(let i=0;i<tempi.length;i++){
      assert.ok(Number.isFinite(tempi[i])&&tempi[i]>=0&&(i===0||tempi[i]>tempi[i-1]),'tempi ordinati e finiti');
      min=Math.min(min,tempi[i]);max=Math.max(max,tempi[i]);
    }
    for(const x of s.getOutput().getArray()) assert.ok(Number.isFinite(x),'campioni animazione finiti');
  }
  return {nome:a.getName(),inizio:min,fine:max,canali:a.listChannels().length};
});
await fs.mkdir(dirname(destinazione),{recursive:true});
await fs.writeFile(destinazione,risultato);
console.log(JSON.stringify({file:destinazione,sorgenteSHA256:sha(raw),sha256:sha(risultato),bytePrima:raw.length,byteDopo:risultato.length,
  triangoliPrima:7864,triangoliDopo:triangoli,corpo:1960,cartellini:24,verticiCorpo:vertici,
  erroreMetricaRelativo:errore,nodi:r.listNodes().length,ossa:23,materiali:3,texture:r.listTextures().map(t=>({misure:t.getSize(),byte:t.getImage().byteLength,sha256:sha(t.getImage())})),
  ossoMax,sommaPesi:[sommaMin,sommaMax],clip},null,2));
