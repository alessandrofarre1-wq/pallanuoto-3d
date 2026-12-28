// v2.36, Ale (28/12): «Così finalmente i movimenti (tutti) saranno fluidi». L'ultimo passo sul modello (src/grafica/corpo-liscio.js) su uno scheletro semplice,
// senza browser: un movimento possibile passa intatto; uno scatto diventa un movimento che cambia velocità per gradi e arriva in fretta alla posa chiesta;
// in pausa il corpo resta com'è; se la scena cambia si riparte dalla posa; il braccio non va più svelto di un braccio vero, tranne nel tiro.
// Uso: npm run corpo-liscio
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CORPO_LISCIO as D, lisciaCorpo } from '../src/grafica/corpo-liscio.js';
const G=180/Math.PI,DT=1/60,V=THREE.Vector3;
// bacino → tre pezzi di schiena → testa e braccia; bacino → gambe
function figura(){
  const g=new THREE.Group(),o=n=>{const x=new THREE.Bone();x.name=n;return x;},ossa={},schiena=[];
  const figlio=(padre,x,y,z)=>{const b=o('');b.position.set(x,y,z);padre.add(b);return b;};
  ossa.bacino=figlio(g,0,0,0);let su=ossa.bacino;for(let i=0;i<3;i++){su=figlio(su,0,.15,0);schiena.push(su);}
  ossa.testa=figlio(su,0,.25,0);
  for(const [l,s] of [['D',-1],['S',1]]){
    ossa['brac'+l]=figlio(su,.2*s,.1,0);ossa['avam'+l]=figlio(ossa['brac'+l],.3*s,0,0);ossa['mano'+l]=figlio(ossa['avam'+l],.27*s,0,0);
    ossa['coscia'+l]=figlio(ossa.bacino,.1*s,-.05,0);ossa['gamba'+l]=figlio(ossa['coscia'+l],0,-.42,0);ossa['piede'+l]=figlio(ossa['gamba'+l],0,-.42,0);
  }
  return {g,corpo:{ossa,schiena}};
}
// fa girare la scena: posa(R,f) scrive la posa chiesta; restituisce per fotogramma gomito, bacino e angolo fra braccio disegnato e chiesto
function scena(posa,n,{gesto=0,dt=()=>DT,daCapo=()=>false}={}){
  const R=figura(),righe=[],chiesto=new THREE.Quaternion();let ora=0;
  for(let f=0;f<n;f++){
    R.corpo.ossa.bacino.position.set(0,0,0);for(const b of [R.corpo.ossa.bacino,...R.corpo.schiena,...Object.values(R.corpo.ossa)])b.quaternion.identity();
    posa(R,f);R.g.updateMatrixWorld(true);R.corpo.ossa.bracD.getWorldQuaternion(chiesto);const via=R.corpo.ossa.bacino.position.clone();
    ora+=dt(f);lisciaCorpo(R,dt(f),ora,{gesto,daCapo:daCapo(f)});R.g.updateMatrixWorld(true);
    righe.push({gomito:R.corpo.ossa.avamD.getWorldPosition(new V()),mano:R.corpo.ossa.manoD.getWorldPosition(new V()),bacino:R.corpo.ossa.bacino.getWorldPosition(new V()),
      manca:R.corpo.ossa.bracD.getWorldQuaternion(new THREE.Quaternion()).angleTo(chiesto)*G,manca0:via.distanceTo(R.corpo.ossa.bacino.position)});
  }
  return righe;
}
const velocita=(r,k)=>r.slice(1).map((x,i)=>x[k].clone().sub(r[i][k]).divideScalar(DT)),cambi=(r,k)=>{const v=velocita(r,k);return v.slice(1).map((x,i)=>x.distanceTo(v[i]));};
const max=a=>Math.max(...a),gira=(R,a)=>R.corpo.ossa.bracD.quaternion.setFromAxisAngle(new V(0,0,1),a);

// 1. un movimento possibile (una bracciata svelta e continua) passa intatto
const onda=scena((R,f)=>{gira(R,1.1*(1-Math.cos(f*DT*9)));R.corpo.ossa.bacino.position.y=.05*(1-Math.cos(f*DT*8));},90);
assert.ok(max(onda.map(x=>x.manca))<.05&&max(onda.map(x=>x.manca0))<1e-6,`un movimento continuo passa intatto: braccio a ${max(onda.map(x=>x.manca)).toFixed(3)}°`);

// 2. il braccio che nella posa salta di 80 gradi in un fotogramma
const salto=(R,f)=>gira(R,f<10?0:1.4);
for(const [nome,gesto,entro] of [['libero',0,24],['gesto',1,20],['esatto',2,14]]){
  const r=scena(salto,70,{gesto}),dv=max(cambi(r,'gomito')),arrivo=r.findIndex((x,i)=>i>=10&&x.manca<3)-10,dopo=max(r.slice(10+arrivo+8).map(x=>x.manca));
  console.log(`scatto di 80° (${nome}): il gomito cambia velocità al massimo di ${dv.toFixed(1)} m/s (senza: ${(2*.3*Math.sin(.7)*60).toFixed(0)}), arriva in ${arrivo} fotogrammi, poi resta a ${dopo.toFixed(1)}°`);
  assert.ok(dv<(gesto===2?13:gesto?6:4),`${nome}: niente colpi, ${dv.toFixed(1)} m/s`);
  assert.ok(arrivo>0&&arrivo<=entro&&dopo<3,`${nome}: arriva alla posa in ${arrivo} fotogrammi e ci resta (${dopo.toFixed(1)}°)`);
}

// 3. il bacino che nella posa si sposta di 12 cm in un fotogramma: tutto il corpo lo segue per gradi
const b=scena((R,f)=>R.corpo.ossa.bacino.position.set(f<10?0:.12,0,0),70),db=max(cambi(b,'bacino'));
assert.ok(db<1.5&&b.at(-1).manca0<.002,`il bacino non fa un colpo (${db.toFixed(2)} m/s, senza sarebbero 7,2) e arriva (${(b.at(-1).manca0*100).toFixed(2)} cm)`);

// 4. più svelto di un braccio vero: 60 rad/s per sei fotogrammi. Fuori dal tiro il braccio resta sotto il massimo, nel tiro passa
const frusta=(R,f)=>{const a=[0,.2,.55,1.1,1.9,2.9,3.6,4,4.1];gira(R,-a[Math.max(0,Math.min(a.length-1,f-10))]);};
const lib=max(velocita(scena(frusta,70,{gesto:1}),'gomito').map(v=>v.length())),tiro=max(velocita(scena(frusta,70,{gesto:2}),'gomito').map(v=>v.length()));
assert.ok(lib<=(D.massimo.brac+D.torna)*.3+.2&&tiro>lib,`il gomito va a ${lib.toFixed(1)} m/s fuori dal tiro e a ${tiro.toFixed(1)} nel tiro`);

// 5. pausa a metà del recupero: il corpo resta fermo; scena nuova: subito la posa chiesta
const p=scena(salto,70,{dt:f=>f>=13&&f<30?0:DT});
assert.ok(p[29].gomito.distanceTo(p[12].gomito)<1e-6&&p[12].manca>5&&p.at(-1).manca<3,'in pausa il corpo resta com\'è e poi finisce il movimento');
assert.ok(scena(salto,20,{daCapo:f=>f===10})[10].manca<1e-3,'se la scena cambia si riparte dalla posa');
console.log(`PASS corpo liscio: movimenti possibili intatti, scatti trasformati in movimenti (gomito al massimo ${lib.toFixed(1)} m/s fuori dal tiro)`);
