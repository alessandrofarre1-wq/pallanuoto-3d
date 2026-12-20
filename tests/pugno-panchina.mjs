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

// Misure indipendenti dal generatore, sui vertici della pelle del rig originale.
// Il polso è la sezione della mesh centrata sulla giuntura in posa a T.
// Gli stessi indici individuano piega, bordo del palmo e punta in ciascuna posa.
const posizioneOrig=originale.getAttribute('POSITION').getArray();
const vicinoInPiedi=target('in_piedi'), chiusura=target('battimani');
const giunti=sorgente.getRoot().listSkins()[0].listJoints();
const osso=n=>new Vector3(...giunti.find(o=>o.getName()===n).getWorldTranslation());
const originaleP=i=>new Vector3().fromArray(posizioneOrig,3*i);
const posizione=(i,incremento)=>new Vector3().fromArray(base,3*i).add(new Vector3().fromArray(incremento,3*i));
const indVertici=Array.from({length:base.length/3},(_,i)=>i);
const nomiOssa=indVertici.map(i=>{
  let maggiore=0;
  for(let k=1;k<4;k++)if(pesi[4*i+k]>pesi[4*i+maggiore])maggiore=k;
  return ossa[articolazioni[4*i+maggiore]];
});
// Il LOD lontano riusa i punti del corpo vicino; anche i suoi pochi
// vertici sulle mani devono seguire lo stesso movimento per ciascuna posa.
const lontano=modello.getRoot().listMeshes().find(m=>m.getName()==='atleta_lontano').listPrimitives()[0];
const posLontane=lontano.getAttribute('POSITION').getArray(),ritrova=new Map();
const chiave=(a,i)=>a[3*i]+','+a[3*i+1]+','+a[3*i+2];
for(const i of indVertici){
  const k=chiave(base,i);if(!ritrova.has(k))ritrova.set(k,[]);ritrova.get(k).push(i);
}
const estremitaLontane=new Set();
for(let i=0;i<posLontane.length/3;i++){
  const candidati=ritrova.get(chiave(posLontane,i));
  assert.ok(candidati,'Vertice del LOD sulla superficie vicina');
  const indice=candidati.find(c=>nomiOssa[c].startsWith('rightHand')||nomiOssa[c].startsWith('leftHand'));
  if(indice===undefined)continue;
  for(const [j,t] of lontano.listTargets().entries()){
    const low=t.getAttribute('POSITION').getArray(),high=p.listTargets()[j].getAttribute('POSITION').getArray();
    assert.ok(candidati.some(c=>[0,1,2].every(k=>Math.abs(high[3*c+k]-low[3*i+k])<1e-6)),'Mano nel LOD lontano, posa '+nomi[j]);
  }
  estremitaLontane.add(indice);
}
const mani={};
const up=new Vector3(0,1,0);
const lungoAsse=(ind,direzione)=>ind.map(i=>originaleP(i).dot(direzione));
const minimo=(ind,a)=>ind[a.indexOf(Math.min(...a))], massimo=(ind,a)=>ind[a.indexOf(Math.max(...a))];
const altezza=Math.max(...lungoAsse(indVertici,up))-Math.min(...lungoAsse(indVertici,up));
const testa=indVertici.filter(i=>nomiOssa[i]==='head'),yTesta=lungoAsse(testa,up);
const altezzaTesta=Math.max(...yTesta)-Math.min(...yTesta);
for(const [lato,prefisso] of [['r','rightHand'],['l','leftHand']]){
  const giunto=osso('hand_'+lato), avanti=osso(prefisso+'Middle1').sub(giunto).normalize();
  const largo=osso(prefisso+'Index1').sub(osso(prefisso+'Pinky1'));
  largo.addScaledVector(avanti,-largo.dot(avanti)).normalize();
  const assiale=i=>originaleP(i).sub(giunto).dot(avanti);
  const piega=indVertici.filter(i=>Math.abs(assiale(i))<.005&&originaleP(i).distanceTo(giunto)<.052);
  const palmo=indVertici.filter(i=>nomiOssa[i]==='hand_'+lato&&assiale(i)>.035&&assiale(i)<.09);
  const falange=indVertici.filter(i=>nomiOssa[i]===prefisso+'Middle3');
  const punta=massimo(falange,lungoAsse(falange,avanti)),codici=lungoAsse(palmo,largo);
  const estremi=[minimo(palmo,codici),massimo(palmo,codici)];
  const centroPiega=piega.reduce((s,i)=>s.add(posizione(i,vicinoInPiedi)),new Vector3()).divideScalar(piega.length);
  const lunghezza=posizione(punta,vicinoInPiedi).distanceTo(centroPiega);
  const ampiezza=posizione(estremi[0],vicinoInPiedi).distanceTo(posizione(estremi[1],vicinoInPiedi));
  const avambraccio=giunto.distanceTo(osso('lowerarm_'+lato));
  const lunghezzaLontana=Math.max(...[...estremitaLontane].filter(i=>nomiOssa[i].startsWith(prefisso))
    .map(i=>posizione(i,vicinoInPiedi).distanceTo(centroPiega)));
  assert.ok(lunghezzaLontana>.192&&Math.abs(lunghezzaLontana-lunghezza)<.021,'Profilo distale della mano nel LOD lontano '+lato);
  assert.ok(lunghezza>.197&&lunghezza<.216,'Dal polso alla punta: '+lato+' '+lunghezza);
  assert.ok(ampiezza>.09&&ampiezza<.105,'Larghezza del palmo: '+lato+' '+ampiezza);
  assert.ok(lunghezza/altezza>.109&&lunghezza/altezza<.123&&lunghezza/altezzaTesta>.615&&lunghezza/avambraccio>.92,'Proporzione con il corpo: '+lato);
  const appartiene=i=>nomiOssa[i]==='hand_'+lato||nomiOssa[i].startsWith(prefisso);
  mani[lato]=[];
  for(let j=0;j<indici.length;j+=3){
    const tri=indici.subarray(j,j+3);
    if(tri.every(appartiene))mani[lato].push({indici:tri,palmo:tri.every(i=>nomiOssa[i]==='hand_'+lato)});
  }
}
function battimani(frazione){
  const forma=i=>posizione(i,vicinoInPiedi).lerp(posizione(i,chiusura),frazione);
  const superficie=lato=>mani[lato].map(f=>{
    const v=Array.from(f.indici,forma);
    return {palmo:f.palmo,tri:new Triangle(...v),spazio:new Box3().setFromPoints(v)};
  });
  const a=superficie('r'),b=superficie('l'),vicinanza=new Box3();
  let contatto=Infinity;
  for(const p of a){
    vicinanza.copy(p.spazio).expandByScalar(.004);
    for(const q of b){
      if(!vicinanza.intersectsBox(q.spazio))continue;
      if(p.spazio.intersectsBox(q.spazio))assert.ok(!taglia(p.tri,q.tri)&&!taglia(q.tri,p.tri),'Mani sovrapposte nel battimani '+frazione);
      if(frazione===1&&p.palmo&&q.palmo)contatto=Math.min(contatto,distanzaFacce(p.tri,q.tri));
    }
  }
  if(frazione===1)assert.ok(contatto<.003**2,'Manca il contatto fra le superfici dei palmi');
}
for(let i=0;i<=12;i++)battimani(i/12);
console.log('Mani aperte proporzionate a statura, testa e avambraccio sui due lati. Battimani senza intersezioni in 13 stati, palmi a contatto in chiusura.');
