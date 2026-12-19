// Distanza tra i polpastrelli della mesh deformata e la sfera che tocca palmo_*.
// Usa i pesi e le matrici inverse del GLB letti dal test rig-mani.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {VIS} from '../src/scala-grafica.js';
import {raggioVistaPalla} from '../src/grafica/dimensioni-palla.js';
import {aggiornaMani,preparaMani,presaFintaPolso} from '../src/grafica/mani.js';
import {applicaTiroRegistrato,preparaTiroRegistrato} from '../src/grafica/tiro-plask-vista.js';

const vettore=()=>new THREE.Vector3();
const posizione=o=>o.getWorldPosition(vettore());
const orientamento=o=>o.getWorldQuaternion(new THREE.Quaternion());

function superficiDistali(g,mano){
  const rest=g.skinning(),indici=g.accessor(g.p.indices).flat(),facce=[];
  for(let i=0;i<indici.length;i+=3)facce.push(indici.slice(i,i+3));
  return mano.dita.map(dito=>{
    const fine=posizione(dito.ossa[2]),asse=fine.clone().sub(posizione(dito.ossa[1])).normalize();
    const giunto=new Set([dito.ossa[2].name]);
    const proiezioni=g.pos.map((v,i)=>g.weight(i,giunto)>.5?vettore().fromArray(rest,3*i).sub(fine).dot(asse):-Infinity);
    // Terzo distale dei triangoli guidati dalla falange, escludendo nocche e palmo.
    const minimo=.65*Math.max(...proiezioni);
    const punta=facce.filter(tri=>(proiezioni[tri[0]]+proiezioni[tri[1]]+proiezioni[tri[2]])/3>=minimo);
    assert.ok(punta.length>=3,dito.nome+' ha una superficie misurabile');
    return punta;
  });
}
function distanzaMm(facce,pelle,centro){
  let minimo=Infinity;
  for(const tri of facce){
    const f=new THREE.Triangle(...tri.map(i=>vettore().fromArray(pelle,3*i)));
    minimo=Math.min(minimo,f.closestPointToPoint(centro,vettore()).distanceTo(centro));
  }
  return (minimo-raggioVistaPalla)*1000;
}

export function verificaPresaFinta(g,lato,umano,stile){
  const get=nome=>g.byName.get(nome).n,R={g:new THREE.Group()};
  const C={radice:g.scene,schiena:[1,2,3].map(i=>get('spine_0'+i)),ossa:{bacino:get('pelvis'),testa:get('head'),collo:get('neck_01')}};
  const ossa={brac:'upperarm',avam:'lowerarm',mano:'hand',coscia:'thigh',gamba:'calf',piede:'foot',punta:'ball'};
  for(const [k,n] of Object.entries(ossa))for(const s of ['D','S'])C.ossa[k+s]=get(n+(s==='D'?'_r':'_l'));
  C.mani=preparaMani(C.radice);
  const mano=C.mani.find(m=>m.lato===lato),libera=C.mani.find(m=>m!==mano),facce=superficiDistali(g,mano);
  const dita=mano.dita.flatMap(d=>d.ossa),altre=libera.dita.flatMap(d=>d.ossa);
  C.scala=.4/posizione(C.ossa.bracD).distanceTo(posizione(C.ossa.bracS));
  R.g.add(C.radice);R.g.scale.setScalar(VIS);C.radice.scale.setScalar(C.scala);C.radice.rotation.y=Math.PI/2;
  C.prese={D:get('palmo_r'),S:get('palmo_l')};C.normaliPrese={};
  const avanti=vettore().set(0,0,1).applyQuaternion(orientamento(C.radice));
  for(const s of ['D','S'])C.normaliPrese[s]=avanti.clone().applyQuaternion(orientamento(C.prese[s]).invert());
  const appoggio=C.prese[lato];
  function centroPalla(){
    return posizione(appoggio).addScaledVector(C.normaliPrese[lato].clone().applyQuaternion(orientamento(appoggio)),
      raggioVistaPalla-.003*Math.abs(appoggio.getWorldScale(vettore()).x));
  }
  R.corpo=C;C.tiroRegistrato=preparaTiroRegistrato(R,C);
  const p={fx:1,fz:0,uid:7,num:5,scheda:{finta:stile},charging:umano,act:null};
  const T={manoS:lato==='S',oriz:0,alzataTiro:1,ballHand:true};
  const J=Object.fromEntries(['hip','chest','head','sR','sL','eR','eL','hR','hL','kR','kL','fR','fL'].map(k=>[k,[0,0,0]]));
  const finta={kind:'fake',stileFinta:stile,t:0,wind:.25,frusta:.18};
  const tiro={kind:'shot',t:0,wind:.18,frusta:.18};
  // Un gesto si interrompe durante l’accenno, l’altro durante il ritorno.
  const taglio=stile==='polsoTeso'?129:155,distacco=taglio+35;
  const dt=.01,risultati={},passi=[];
  let precedente,originaleAlDistacco;
  for(let i=0;i<=200;i++){
    if(i===90)p.act=finta;
    if(i===taglio){p.act=tiro;p.charging=false;}
    if(p.act)p.act.t=(i-(p.act===tiro?taglio-1:90))*dt;
    if(p.act===finta)finta.done=finta.t>=finta.wind+finta.frusta;
    if(i>=distacco){tiro.done=true;T.ballHand=false;}
    T.fintaPolsoTeso=p.act===finta&&stile==='polsoTeso';
    T.flessioneFinta=p.act===finta?.61*Math.sin(Math.PI*(i-90)/80):0;
    const memoria={gameTime:i*dt,hold:T.ballHand,carica:1,caricaIngresso:1,gesto:p.act};
    J.sR=[0,.45,.2];J.sL=[0,.45,-.2];
    aggiornaMani(C.mani,p,T,dt);applicaTiroRegistrato(R,p,T,J,memoria,dt);
    const base=dita.map(o=>o.quaternion.clone()),altraBase=altre.map(o=>o.quaternion.clone()),centro=centroPalla();
    presaFintaPolso(C,p,T,memoria,p.act===finta||p.charging&&!p.act?stile:null,dt);
    assert.ok(centro.distanceTo(centroPalla())<1e-8,'la presa non sposta la palla');
    assert.ok(altre.every((o,k)=>o.quaternion.equals(altraBase[k])),'nessuna presa sulla mano libera');
    if(i===85&&umano||i===123||i===151&&i<taglio){
      R.g.updateMatrixWorld(true);
      const pelle=g.skinning(),distanze=facce.map(f=>distanzaMm(f,pelle,centro));
      assert.ok(distanze.every(d=>d>=-2&&d<3),'appoggio reale dei cinque polpastrelli '+lato+' '+i+' '+distanze);
      risultati[i]=distanze.map(d=>+d.toFixed(2));
    }
    if(i>=taglio&&i<taglio+15)passi.push(Math.max(...dita.map((o,k)=>o.quaternion.angleTo(precedente[k])*180/Math.PI)));
    if(i===distacco)originaleAlDistacco=dita.every((o,k)=>o.quaternion.equals(base[k]));
    precedente=dita.map(o=>o.quaternion.clone());
  }
  assert.ok(passi[0]<2&&Math.max(...passi)<12,'interruzione raccordata anche a finta in corso '+passi);
  assert.ok(originaleAlDistacco,'dita originali al distacco');
  return {lato,umano,stile,polpastrelliMm:risultati,primoPassoGradi:+passi[0].toFixed(2),massimoPassoUscitaGradi:+Math.max(...passi).toFixed(2)};
}
