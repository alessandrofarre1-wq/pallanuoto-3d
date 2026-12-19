import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import dati from '../src/grafica/dati/tiro-plask-01.js';
import {campionaPosaRegistrata,preparaTiroRegistrato,applicaTiroRegistrato} from '../src/grafica/tiro-plask-vista.js';
const raw=fs.readFileSync(new URL('../src/grafica/modelli/pallanuotista.glb',import.meta.url));
// v1.04: nuovo file per il solo viso del pacchetto v12 (strumenti/viso-v12.mjs); rig e pesi del corpo invariati (rig-mani-v073)
assert.equal(createHash('sha256').update(raw).digest('hex'),'599e6f2dc1f58c3338bf53ec7779ce0fc57bfb0d36a9c535acf996e0f1bfbc8b','modello, rig e pesi originali invariati (viso v12 dalla v1.04)');
assert.equal(dati.bones.length,52,'intero scheletro registrato, comprese mani e piedi');
assert.ok(dati.source.start<=1/60&&Math.abs(dati.source.end-dati.source.fullDuration)<1e-6,'tutta la clip, esclusa soltanto la T-pose artificiale');
assert.ok(dati.frames>=415,'nessun taglio della preparazione registrata');
assert.equal(dati.source.sha256,'41c8bebc664fa2f5afd0d2c1e6488051686132ab98cbc0b73fb91468b037ab98');
const len=raw.readUInt32LE(12),g=JSON.parse(raw.toString('utf8',20,20+len));
function model(conPrese=false){
 const nodes=g.nodes.map(n=>{const o=new THREE.Object3D();o.name=n.name||'';if(n.matrix)new THREE.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);else{o.position.fromArray(n.translation||[0,0,0]);o.quaternion.fromArray(n.rotation||[0,0,0,1]);o.scale.fromArray(n.scale||[1,1,1]);}return o;});
 g.nodes.forEach((n,i)=>n.children?.forEach(c=>nodes[i].add(nodes[c])));const radice=new THREE.Group();g.scenes[g.scene||0].nodes.forEach(i=>radice.add(nodes[i]));radice.rotation.y=Math.PI/2;
 const get=n=>radice.getObjectByName(n),R={g:new THREE.Group()};R.g.scale.setScalar(1.1);R.g.add(radice);R.g.updateMatrixWorld(true);
 const C={radice,scala:1,ossa:{},schiena:[get('spine_01'),get('spine_02'),get('spine_03')]};
 const names={bacino:'pelvis',testa:'head',collo:'neck_01',bracD:'upperarm_r',bracS:'upperarm_l',avamD:'lowerarm_r',avamS:'lowerarm_l',manoD:'hand_r',manoS:'hand_l',cosciaD:'thigh_r',cosciaS:'thigh_l',gambaD:'calf_r',gambaS:'calf_l',piedeD:'foot_r',piedeS:'foot_l',puntaD:'ball_r',puntaS:'ball_l'};
 for(const [n,v]of Object.entries(names))C.ossa[n]=get(v);R.corpo=C;
 if(conPrese){
  // Identici al bind di corpo.js: gli appoggi palmo_* sono nodi del GLB.
  const normaleBind=new THREE.Vector3(0,0,1).applyQuaternion(radice.getWorldQuaternion(new THREE.Quaternion()));
  C.prese={D:get('palmo_r'),S:get('palmo_l')};C.normaliPrese={};
  for(const lato of ['D','S'])C.normaliPrese[lato]=normaleBind.clone()
    .applyQuaternion(C.prese[lato].getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
 }
 C.tiroRegistrato=preparaTiroRegistrato(R,C);return R;
}
const pose=dati.bones.map(()=>new THREE.Quaternion());let maxFootError=0,maxPalmError=0;
// La frusta parte dalla vera carica del file, non dal fotogramma ancora disteso.
campionaPosaRegistrata(dati.source.loadEnd,pose);
const ua=pose[dati.bones.findIndex(n=>n.target==='upperarm_r')],fa=pose[dati.bones.findIndex(n=>n.target==='lowerarm_r')];
const upper=new THREE.Vector3(1,0,0).applyQuaternion(ua),fore=new THREE.Vector3(1,0,0).applyQuaternion(fa);
const gomitoCarica=Math.acos(Math.max(-1,Math.min(1,-upper.dot(fore))))*180/Math.PI;
assert.ok(gomitoCarica>=55&&gomitoCarica<=115,'fine carica coerente col gomito della clip: '+gomitoCarica);
for(const manoS of [false,true])for(const carica of [0,.3,.7,1]){
 const R=model(),C=R.corpo,s=C.tiroRegistrato;
 const front=new THREE.Vector3(1,0,0),palmLocal={};
 for(const side of ['D','S'])palmLocal[side]=front.clone().applyQuaternion(C.ossa['mano'+side].getWorldQuaternion(new THREE.Quaternion()).invert());
 const p={uid:1,num:5,scheda:{},charging:true,act:null,isGK:false},T={manoS,oriz:0,alzataTiro:1};
 const J=Object.fromEntries(['hip','chest','head','sR','sL','eR','eL','hR','hL','kR','kL','fR','fL'].map(n=>[n,[0,0,0]]));J.sR=[0,.45,.2];J.sL=[0,.45,-.2];
 assert.equal(applicaTiroRegistrato(R,p,T,J,{gameTime:1,carica,caricaIngresso:1},.2),true);
 campionaPosaRegistrata(s.tempo,pose);
 for(const [side,targetFoot,targetToe,targetHand]of [['D','foot_r','ball_r','hand_r'],['S','foot_l','ball_l','hand_l']]){
  const index=dati.bones.findIndex(n=>n.target===targetFoot),handIndex=dati.bones.findIndex(n=>n.target===targetHand);
  const get=n=>C.radice.getObjectByName(n),v=new THREE.Vector3();
  const actual=get(targetToe).getWorldPosition(v).sub(get(targetFoot).getWorldPosition(new THREE.Vector3())).normalize();
  const q=pose[manoS?s.nodi[index].mirror:index].clone();if(manoS)q.set(-q.x,-q.y,q.z,q.w);
  // v0.90: il bacino tiene solo PLASK_ANCHE.quota della sua rotazione attorno alla verticale e le gambe lo seguono: i piedi sono quelli
  // della clip girati della stessa rotazione (s.giroAnche), nient'altro
  const desired=new THREE.Vector3(1,0,0).applyQuaternion(q).applyAxisAngle(new THREE.Vector3(0,1,0),s.giroAnche||0);maxFootError=Math.max(maxFootError,1-actual.dot(desired));
  assert.ok(actual.dot(desired)>.99999,'caviglia e punta seguono la clip (con la rotazione del bacino ridotta), senza posa a martello aggiunta');
  const hq=pose[manoS?s.nodi[handIndex].mirror:handIndex].clone();if(manoS)hq.set(-hq.x,-hq.y,hq.z,hq.w);
  const normal=palmLocal[side].clone().applyQuaternion(get(targetHand).getWorldQuaternion(new THREE.Quaternion())).normalize(),expected=new THREE.Vector3(0,1,0).applyQuaternion(hq);
  maxPalmError=Math.max(maxPalmError,1-normal.dot(expected));assert.ok(normal.dot(expected)>.995,'palmo calibrato sul modello, senza inversioni');
 }
 if(carica===1){
  const atto={kind:'shot',t:0,wind:.24,frusta:.18,arrestoCarica:.12};
  p.charging=false;p.act=atto;
  const mano=C.ossa[manoS?'manoS':'manoD'],orientamenti=new Map();
  let ultimoTempo=dati.source.loadEnd;
  for(let i=0;i<=78;i++){
   atto.t=i/100;atto.done=i>=42;
   applicaTiroRegistrato(R,p,T,J,{gameTime:2+atto.t,hold:!atto.done,carica:1,caricaIngresso:1},.01);
   assert.ok(s.tempo>=ultimoTempo-1e-8,'il braccio percorre la clip in avanti');
   ultimoTempo=s.tempo;
   if([12,22,23,24,42].includes(i))orientamenti.set(i,mano.getWorldQuaternion(new THREE.Quaternion()));
   if(i===42)assert.ok(Math.abs(s.tempo-dati.source.releaseAnchor)<1e-7,'fotogramma registrato di rilascio sincrono');
  }
  assert.ok(orientamenti.get(12).angleTo(orientamenti.get(22))>.07,'la mano accenna il tiro prima di frenare');
  assert.ok(orientamenti.get(22).angleTo(orientamenti.get(24))<1e-5,'arresto reale della mano registrata');
  assert.ok(orientamenti.get(24).angleTo(orientamenti.get(42))>.4,'frusta dopo l’arresto');
  assert.ok(Math.abs(s.tempo-dati.source.end)<1e-7,'accompagnamento fino all’ultimo fotogramma della clip');
 }
}
// Ruotare l'avambraccio attorno al proprio asse deve alleggerire il polso
// mantenendo sia la posizione della mano sia il palmo del vero rilascio Plask.
const world=o=>o.getWorldQuaternion(new THREE.Quaternion());
const point=o=>o.getWorldPosition(new THREE.Vector3());
const deg=180/Math.PI;
function twist(q,axis){
 const a=2*Math.atan2(q.x*axis.x+q.y*axis.y+q.z*axis.z,q.w);
 return Math.atan2(Math.sin(a),Math.cos(a))*deg;
}
const misuraPresa={};
for(const lato of ['D','S']){
 const R=model(true),C=R.corpo,s=C.tiroRegistrato,manoS=lato==='S';
 const [,avam,mano]=manoS?s.braccioS:s.braccioD;
 const asseBind=point(mano.osso).sub(point(avam.osso)).normalize().applyQuaternion(world(avam.osso).invert());
 const J=Object.fromEntries(['hip','chest','head','sR','sL','eR','eL','hR','hL','kR','kL','fR','fL'].map(k=>[k,[0,0,0]]));
 const p={fx:1,fz:0,uid:1,num:5,scheda:{},charging:true,act:null,isGK:false},T={manoS,oriz:0,alzataTiro:1};
 let totale,avambraccio,rimasto,prima,giroIniziale,maxPassoPreparazione=0;
 for(let f=0;f<=126;f++){
  if(f===91){p.charging=false;p.act={kind:'shot',t:0,wind:.18,frusta:.18};}
  if(p.act){p.act.t=(f-90)/100;p.act.done=f>=126;}
  J.sR=[0,.45,.2];J.sL=[0,.45,-.2];
  applicaTiroRegistrato(R,p,T,J,{gameTime:f/100,hold:!p.act?.done,carica:1,caricaIngresso:1},.01);
  const asse=asseBind.clone().applyQuaternion(avam.obiettivo);
  if(f>=91&&f<108){
   const passo=prima.angleTo(world(mano.osso))*deg;
   if(f===91)giroIniziale=passo;
   maxPassoPreparazione=Math.max(maxPassoPreparazione,passo);
  }
  prima=world(mano.osso);
  if(f===107){
   const deltaAvam=world(avam.osso).multiply(avam.obiettivo.clone().invert());
   const deltaMano=world(mano.osso).multiply(mano.obiettivo.clone().invert());
   totale=twist(deltaMano,asse);avambraccio=twist(deltaAvam,asse);rimasto=totale-avambraccio;
   assert.ok(Math.abs(totale)>8&&avambraccio/totale>.5&&avambraccio/totale<.85,'la maggior parte della pronazione viene dall’avambraccio '+lato);
   assert.ok(Math.abs(rimasto)>1,'anche il polso partecipa');
   const veroAsse=point(mano.osso).sub(point(avam.osso)).normalize();
   assert.ok(veroAsse.angleTo(asse)*deg<.1,'gomito e polso rimangono sulla retta della clip');
  }
 }
 assert.ok(giroIniziale<2&&maxPassoPreparazione<2,'la tenuta si scioglie senza uno scatto di polso nei primi frame');
 campionaPosaRegistrata(dati.source.releaseAnchor,pose);
 const q=pose[manoS?mano.mirror:mano.index].clone();if(manoS)q.set(-q.x,-q.y,q.z,q.w);
 const palmoClip=new THREE.Vector3(0,1,0).applyQuaternion(q);
 const palmoVero=C.normaliPrese[lato].clone().applyQuaternion(world(C.prese[lato]));
 const erroreRilascio=palmoVero.angleTo(palmoClip)*deg;
 assert.ok(erroreRilascio<1,'direzione del palmo al distacco fedele alla clip '+lato+': '+erroreRilascio);
 misuraPresa[lato]={totale,avambraccio,rimasto,erroreRilascio,giroIniziale,maxPassoPreparazione};
}
console.log('Presa GLB al tiro (gradi):',JSON.stringify(misuraPresa));
for(let f=0;f<1000;f++){campionaPosaRegistrata(dati.source.start+(dati.source.end-dati.source.start)*f/999,pose);for(const q of pose)assert.ok(Number.isFinite(q.w)&&Math.abs(q.length()-1)<1e-6);}
console.log('PASS tiro completo: 52 ossa, modello intatto, piedi e palmi D/S fedeli alle pose; errori '+JSON.stringify({maxFootError,maxPalmError}));
