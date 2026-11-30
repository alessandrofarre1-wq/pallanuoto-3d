// Arbitro fornito con il pacchetto della folla:1,80m,23ossa,8clip.
// Solo presentazione. Le regole e la cronaca decidono gli eventi, qui si
// riproducono i segnali senza modificare partita, rig, clip o materiali fonte.
import * as THREE from 'three';
import { clone as clonaConScheletro } from 'three/addons/utils/SkeletonUtils.js';

const IDLE='idle_watch',CAMMINO='walk_patrol',RACCORDO=.18;
const PRIORITA={signal_foul:1,signal_goal_start:2,signal_exclusion:3,signal_penalty:4,signal_card_yellow:5,signal_card_red:6};
const clipEvento=(tipo,testo,n)=>{
  const titolo=String(n?.titolo??testo??'').trim();
  if(tipo==='fallo')return 'signal_foul';
  if(tipo==='espulsione')return 'signal_exclusion';
  // I rigori della serie e i loro esiti non annunciano un nuovo fallo.
  if(tipo==='rigore'&&/^rigore per\s/i.test(titolo))return 'signal_penalty';
  if(tipo==='gol'||tipo==='ripresa'&&/(?:^|[·:]\s*)via!(?:\s|$)/i.test(titolo))return 'signal_goal_start';
  // Il giallo per simulazioni ripetute esiste in lotta.js. Nessuna regola
  // delle carte nasce qui:3falli/espulsione non significano cartellino rosso.
  // Le API esplicite restano disponibili per veri eventi futuri; al momento
  // non esiste un evento di partita che assegni il cartellino rosso.
  if(tipo==='cartellino-giallo'||tipo==='info'&&titolo==='Cartellino giallo')return 'signal_card_yellow';
  if(tipo==='cartellino-rosso')return 'signal_card_red';
  return null;
};

export function creaArbitro(scene,gltf,geometriaOriginale=null){
  const obj=new THREE.Group();obj.name='Arbitro';obj.position.set(0,.30,-13.55);
  // Il GLB è già in metri, piedi a0 e fronte+Z:nessuna correzione del rig.
  const modello=clonaConScheletro(gltf.scene);obj.add(modello);scene.add(obj);
  let triangoli=0,ossa=0,mesh=0,corpo=null;
  modello.traverse(o=>{
    if(!o.isMesh)return;
    o.frustumCulled=false;mesh++;
    triangoli+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
    if(o.skeleton){ossa+=o.skeleton.bones.length;corpo=o;}
  });
  const geometriaLeggera=corpo?.geometry;
  const mixer=new THREE.AnimationMixer(modello),clips=new Map((gltf.animations||[]).map(c=>[c.name,c]));
  const azioni=new Map(),conteggi={};
  let attuale=null,nome=null,segnale=null,cammina=false,destinazione=0,ultimoEvento=null;
  function riproduci(clip,unaVolta=false){
    if(!clips.has(clip))return false;
    if(nome===clip)return false;
    const precedente=attuale;
    let azione=azioni.get(clip);
    if(!azione){azione=mixer.clipAction(clips.get(clip));azioni.set(clip,azione);}
    azione.reset();azione.setEffectiveTimeScale(1);azione.setEffectiveWeight(1);
    azione.setLoop(unaVolta?THREE.LoopOnce:THREE.LoopRepeat,unaVolta?1:Infinity);
    azione.clampWhenFinished=unaVolta;azione.play();
    if(precedente)precedente.crossFadeTo(azione,RACCORDO,false);
    attuale=azione;nome=clip;return true;
  }
  mixer.addEventListener('finished',e=>{
    if(e.action!==attuale||!segnale)return;
    segnale=null;cammina=false;riproduci(IDLE);
  });
  riproduci(IDLE);
  function evento(tipo,testo,n){
    if(tipo==='fine'){
      segnale=null;cammina=false;destinazione=obj.position.x;ultimoEvento=tipo;
      riproduci(IDLE);return true;
    }
    const clip=clipEvento(tipo,testo,n);
    if(!clip||!clips.has(clip))return false;
    // Niente coda di fischi vecchi e niente ripartenza della stessa clip.
    // Un segnale più importante può sostituire quello ancora in corso.
    if(segnale&&PRIORITA[clip]<=PRIORITA[segnale])return false;
    if(!riproduci(clip,true))return false;
    segnale=clip;cammina=false;ultimoEvento=tipo;conteggi[clip]=(conteggi[clip]||0)+1;return true;
  }
  function aggiorna(dt,stato={}){
    if(!Number.isFinite(dt)||dt<=0)return;
    const {game,ball}=stato;
    cammina=false;let verso=0;
    if(!segnale&&game?.state==='play'&&Number.isFinite(ball?.x)){
      destinazione=THREE.MathUtils.clamp(ball.x,-11,11);
      const dx=destinazione-obj.position.x;
      if(Math.abs(dx)>.08){
        cammina=true;verso=Math.sign(dx)*Math.PI/2;
        obj.position.x+=Math.sign(dx)*Math.min(Math.abs(dx),1.4*dt);
      }
    }
    const scarto=Math.atan2(Math.sin(verso-obj.rotation.y),Math.cos(verso-obj.rotation.y));
    obj.rotation.y+=THREE.MathUtils.clamp(scarto,-4.5*dt,4.5*dt);
    if(!segnale)riproduci(cammina?CAMMINO:IDLE);
    // Il tempo delle clip viene da dt:un fischio continua anche con il
    // cronometro regolamentare fermo. Pausa/replay li congela il chiamante.
    mixer.update(dt);
  }
  function diagnosi(){
    const dettaglio=!!(geometriaOriginale&&corpo?.geometry===geometriaOriginale);
    const tri=triangoli+(dettaglio?(geometriaOriginale.index.count-geometriaLeggera.index.count)/3:0);
    return {clip:nome,segnale,cammina,x:obj.position.x,y:obj.position.y,z:obj.position.z,yaw:obj.rotation.y,
      destinazione,tempoClip:attuale?.time||0,tempo:mixer.time,ultimoEvento,conteggi:{...conteggi},
      scala:modello.scale.toArray(),triangoli:tri,originale:dettaglio,ossa,mesh,clipDisponibili:[...clips.keys()]};
  }
  const profondita=new THREE.Vector3();
  function prepara(camera,altezza){
    if(!geometriaOriginale||!corpo)return;
    const z=-profondita.copy(obj.position).applyMatrix4(camera.matrixWorldInverse).z;
    const px=z>0?1.8*altezza/(2*Math.tan(camera.fov*Math.PI/360)*z):Infinity;
    const vicino=corpo.geometry===geometriaOriginale;
    corpo.geometry=px>(vicino?72:80)?geometriaOriginale:geometriaLeggera;
  }
  return {obj,aggiorna,evento,diagnosi,prepara};
}
