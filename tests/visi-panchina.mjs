// Misure dei tratti del viso sul GLB finale nel sistema testa/calotta.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { Vector3 } from 'three';

const io=new NodeIO();
const carica=p=>io.read(fileURLToPath(new URL('../'+p,import.meta.url)));
const origine=(await carica('src/grafica/modelli/pallanuotista.glb')).getRoot().listMeshes()[0].listPrimitives()[0];
const modello=await carica('public/modelli/panchina-atleta.glb');
const corpo=modello.getRoot().listMeshes().find(m=>m.getName()==='atleta_vicino');
const prim=corpo.listPrimitives()[0];
const riposo=origine.getAttribute('POSITION').getArray(),base=prim.getAttribute('POSITION').getArray();
const punto=(v,i)=>new Vector3().fromArray(v,i*3);
const id=Array.from({length:base.length/3},(_,i)=>i);
const ancora=(x,y,z)=>id.reduce((i,j)=>{
  const p=new Vector3(x,y,z);
  return p.distanceToSquared(punto(riposo,i))<p.distanceToSquared(punto(riposo,j))?i:j;
});
const nucaS=ancora(-.11,1.65,-.07),nucaD=ancora(.11,1.65,-.07),vertice=ancora(0,1.79,-.07);
const quote=(v)=>{
  const lato=punto(v,nucaD).sub(punto(v,nucaS)).normalize();
  const centro=punto(v,nucaS).lerp(punto(v,nucaD),.5),su=punto(v,vertice).sub(centro);
  su.addScaledVector(lato,-su.dot(lato)).normalize();
  return id.map(i=>punto(v,i).sub(centro).dot(su));
};
const riposoY=quote(base);
const tratti=['sorriso_s','sorriso_d','guance_su','sopracciglia_su'].map(nome=>{
  const delta=origine.listTargets().find(t=>t.getName()===nome).getAttribute('POSITION').getArray();
  const max=Math.max(...id.map(i=>delta[3*i+1]));
  return id.filter(i=>delta[3*i+1]>.85*max);
});
const media=(v,ids)=>ids.reduce((sum,i)=>sum+v[i],0)/ids.length;
const bocca=origine.getAttribute('_BOCCA').getArray();
const dentiSopra=id.filter(i=>bocca[i]===2),dentiSotto=id.filter(i=>bocca[i]===3);
const misure=Object.fromEntries(prim.listTargets().map(t=>{
  const del=t.getAttribute('POSITION').getArray(),y=quote(base.map((v,i)=>v+del[i])).map((v,i)=>1000*(v-riposoY[i]));
  return [t.getName(),[...tratti.map(tratto=>media(y,tratto)),media(y,dentiSopra)-media(y,dentiSotto)]];
}));
for(const [nome,valori] of Object.entries(misure)){
  const [angoloS,angoloD,guance,sopracciglia]=valori;
  assert.ok(Math.min(angoloS,angoloD)>5,nome+': manca il sorriso bilaterale');
  assert.ok(guance>2&&sopracciglia>1,nome+': guance e sopracciglia ferme');
}
// Il tifoso seduto sorride quasi a bocca chiusa, mentre quello che
// stringe il pugno apre davvero la mandibola arrivando all'apice del grido.
const apertura=nome=>misure[nome][4];
assert.ok(Math.abs(apertura('esulta_seduto'))<2);
assert.ok(apertura('esulta')>apertura('prepara_pugno')+3&&apertura('esulta')<12);
const applauso=misure.battimani,aperto=misure.in_piedi;
assert.ok(applauso.every((v,i)=>Math.abs(v-aperto[i])<2),'Sorriso discontinuo durante il battimani');
console.log('Visi della panchina, sollevamento in mm (angoli sinistro/destro, guance, sopracciglia, apertura tra le arcate):',
  Object.fromEntries(Object.entries(misure).map(([nome,v])=>[nome,v.map(n=>+n.toFixed(1))])));
