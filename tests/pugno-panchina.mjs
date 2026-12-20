// Misura sul giocatore finito la chiusura del pugno e la salita dalla panca.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { Box3, Ray, Triangle, Vector3 } from 'three';

const io=new NodeIO();
const carica=nome=>io.read(fileURLToPath(new URL('../'+nome,import.meta.url)));
const sorgente=await carica('src/grafica/modelli/pallanuotista.glb');
const modello=await carica('public/modelli/panchina-atleta.glb');
const originale=sorgente.getRoot().listMeshes()[0].listPrimitives()[0];
const ossa=sorgente.getRoot().listSkins()[0].listJoints().map(o=>o.getName());
const articolazioni=originale.getAttribute('JOINTS_0').getArray(), pesi=originale.getAttribute('WEIGHTS_0').getArray();
const nomi=['in_piedi','battimani','esulta','prepara_pugno','esulta_seduto'];
for(const mesh of modello.getRoot().listMeshes()){
  assert.deepEqual(mesh.getExtras().targetNames,nomi,'Pose della mesh '+mesh.getName());
  assert.equal(mesh.getWeights().length,nomi.length);
}
const vicino=modello.getRoot().listMeshes().find(m=>m.getName()==='atleta_vicino');
const p=vicino.listPrimitives()[0], base=p.getAttribute('POSITION').getArray();
const target=nome=>p.listTargets()[nomi.indexOf(nome)].getAttribute('POSITION').getArray();
const prepara=target('prepara_pugno'), esulta=target('esulta');
assert.deepEqual(p.getIndices().getArray(),originale.getIndices().getArray());

const regioni=['Thumb','Index','Middle','Ring','Pinky','Palm'];
function regione(i){
  let osso=0;
  for(let k=1;k<4;k++)if(pesi[4*i+k]>pesi[4*i+osso])osso=k;
  const nome=ossa[articolazioni[4*i+osso]];
  return nome==='hand_r'?'Palm':nome.match(/^rightHand(Thumb|Index|Middle|Ring|Pinky)/)?.[1];
}
const facce=Object.fromEntries(regioni.map(n=>[n,[]])), indici=p.getIndices().getArray();
for(let i=0;i<indici.length;i+=3){
  const tri=indici.subarray(i,i+3),r=regione(tri[0]);
  if(r&&tri.every(k=>regione(k)===r))facce[r].push(tri);
}
const verso=new Vector3(), punto=new Vector3(),raggio=new Ray();
function taglia(a,b){
  for(const [da,aFine] of [[a.a,a.b],[a.b,a.c],[a.c,a.a]]){
    const lunghezza=verso.subVectors(aFine,da).length();
    if(lunghezza<1e-8)continue;
    raggio.set(da,verso.divideScalar(lunghezza));
    if(raggio.intersectTriangle(b.a,b.b,b.c,false,punto)){
      const d=punto.distanceTo(da);
      if(d>1e-7&&d<lunghezza-1e-7)return true;
    }
  }
  return false;
}
// Il punto di appoggio può trovarsi nel mezzo di due spigoli della mesh.
function distanzaFacce(a,b){
  let minima=Infinity;
  for(const [p,q] of [[a,b],[b,a]])for(const v of [p.a,p.b,p.c])
    minima=Math.min(minima,q.closestPointToPoint(v,punto).distanceToSquared(v));
  for(const [da,fine] of [[a.a,a.b],[a.b,a.c],[a.c,a.a]]){
    const len=verso.subVectors(fine,da).length();
    if(len<1e-8)continue;
    raggio.set(da,verso.divideScalar(len));
    for(const [c,d] of [[b.a,b.b],[b.b,b.c],[b.c,b.a]]){
      const dist=raggio.distanceSqToSegment(c,d,punto);
      if(da.distanceToSquared(punto)<=len*len)minima=Math.min(dist,minima);
    }
  }
  return minima;
}
function verifica(wPrepara,wEsulta,chiuso){
  const forma=i=>new Vector3(...[0,1,2].map(k=>{
    const j=3*i+k; return base[j]+wPrepara*prepara[j]+wEsulta*esulta[j];
  }));
  const gruppi=regioni.map(r=>facce[r].map(f=>{
    const v=Array.from(f,forma);
    return {tri:new Triangle(...v),spazio:new Box3().setFromPoints(v)};
  }));
  for(let i=0;i<regioni.length-1;i++)for(let j=i+1;j<regioni.length;j++){
    const appoggio=chiuso&&i===0&&(j===1||j===2);let distanza=Infinity;
    for(const a of gruppi[i])for(const b of gruppi[j]){
      if(a.spazio.intersectsBox(b.spazio))
        assert.ok(!taglia(a.tri,b.tri)&&!taglia(b.tri,a.tri),'Intersezione '+regioni[i]+'/'+regioni[j]+' ai pesi '+[wPrepara,wEsulta]);
      if(appoggio)distanza=Math.min(distanza,distanzaFacce(a.tri,b.tri));
    }
    if(appoggio)assert.ok(distanza<.002**2,'Manca l’appoggio del pollice su '+regioni[j]);
  }
}
for(let i=0;i<=12;i++)verifica(i/12,0,i===12);
for(let i=1;i<=12;i++)verifica(1-i/12,i/12,true);
console.log('Pugno in panchina: 25 stati dalla seduta alla distensione, dita e palmo separati e pollice su indice e medio.');
