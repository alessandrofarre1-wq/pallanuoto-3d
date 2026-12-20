// Esultanza dal vivo (v1.00, Ale: «prima farei l'esultanza e poi farei partire i replay con una regia accattivante»).
// Nei 2,6 s regolamentari dopo il gol, passata la rete in diretta, la regia stacca sul primo piano del marcatore che esulta: la
// stessa ripresa quasi a pelo d'acqua che fino alla v0.99 chiudeva il replay, ora sul presente. Solo disegno: la camera e i
// numeri sopra le teste cambiano per il solo fotogramma disegnato e tornano subito come erano; gioco, pose e archivio no.
// Ale: «nell'esultanza puoi utilizzare anche un modello con più triangoli visto che ci sono meno oggetti inquadrati». Nel primo
// piano il marcatore usa la sua maglia suddivisa dove la sagoma era spigolosa (corpo-hd.js: 16.592 triangoli invece di 8366,
// stesse ossa, uv, colori e forme del viso), solo se la scena resta comunque nel limite dell'iPhone: il pubblico 3D usa come
// sempre il margine che resta.
import * as THREE from 'three';
import { HL } from '../costanti.js';
import { allPlayers, game } from '../stato.js';
import { camera, freccia, mirino, passMark, ring, scene } from './scena.js';
import { applicaPrimoPiano, pianoPrimoPiano, preparaPrimoPiano } from './replay-camera.js';
import { geometriaAltaDefinizione } from './corpo-hd.js';
import { stimacostoScena } from './limiti-disegno.js';
import { MAX_PUNTI, NOMI_CLIP_ESULTANZA, inviluppoEsultanza, sceltaEsultanza } from './esultanza-registrata.js';
import { soggettoEsultanza, stessaIdentitaGol, TEMPI_REPLAY } from '../replay.js';

// limite: triangoli della scena senza pubblico (marcatore già suddiviso compreso) oltre i quali il primo piano resta con il
// modello normale; il pubblico ha il resto fino a 149.500. Una sola scelta per esultanza, senza sfarfallio tra i due modelli:
// il modello suddiviso si accende solo con margine sotto il limite (la stima del primo fotogramma usa ancora i dettagli della
// ripresa TV) e, se la scena supera il limite a metà esultanza, il modello normale resta fino alla fine
export const ESULTANZA_HD=Object.freeze({limite:136000,margine:4000});

const v=new THREE.Vector3(), qa=new THREE.Quaternion(), posizione=new THREE.Vector3(), rotazione=new THREE.Quaternion();
const effetti=[freccia,mirino,passMark,ring], effettiVisibili=new Uint8Array(effetti.length);
const numeriVisibili=new Uint8Array(allPlayers.length);

// Lo stesso atleta del gol: il corpo (uid) e l'identità registrata al tiro. Dopo un cambio immediato il corpo è di un altro.
function atletaInAcqua(info){
  return allPlayers.find(p=>stessaIdentitaGol(p,info)&&!p.excluded&&!p.uscendo&&
    p.mesh?.g?.visible&&p.mesh.corpo)||null;
}
// [radice, testa, mano destra, mano sinistra], come i punti registrati dal replay
function misura(p,m){
  const R=p.mesh, O=R.corpo.ossa;
  R.g.getWorldPosition(v).toArray(m,0); O.testa.getWorldPosition(v).toArray(m,3);
  O.manoD.getWorldPosition(v).toArray(m,6); O.manoS.getWorldPosition(v).toArray(m,9);
  return m;
}

// Al via di una partita: costruisce in anticipo il corpo suddiviso (circa 30-40 ms, una volta per modello), così il primo gol
// non li paga nello stacco sull'esultanza. Tutti gli atleti condividono la stessa maglia.
export function preparaAltaDefinizione(){
  for(const p of allPlayers){
    if(p.mesh?.riserva) continue;
    let fatto=false;
    p.mesh?.g?.traverse(o=>{ if(o.isSkinnedMesh){ geometriaAltaDefinizione(o.geometry); fatto=true; } });
    if(fatto) return;
  }
}

// Una volta, allo stacco: angolo davanti al viso senza corpi in mezzo. null se non c'è un marcatore da inquadrare (rimpallo,
// autogol, gol sulla sirena a gioco ormai finito): resta la diretta TV.
export function preparaEsultanza(info){
  if(game.state!=='stop'||!info) return null;
  const marcatore=atletaInAcqua(info), portiere=info.portiere && atletaInAcqua(info.portiere);
  const p=soggettoEsultanza(info,marcatore,portiere);
  if(!p) return null;
  const identita=p===marcatore?info:info.portiere;
  const m=misura(p,new Float64Array(12)), altri=[];
  for(const q of allPlayers){
    if(q===p||q.excluded||!q.mesh?.g?.visible) continue;
    q.mesh.g.getWorldPosition(v); altri.push(v.x,Math.max(v.y,0.15),v.z);
    const testa=q.mesh.corpo?.ossa.testa||q.mesh.head;
    if(testa){ testa.getWorldPosition(v); altri.push(v.x,Math.max(v.y,0.15),v.z); }
  }
  // l'asse x locale del gruppo è il fronte del giocatore (updateRig in pose.js)
  p.mesh.g.getWorldQuaternion(qa); v.set(1,0,0).applyQuaternion(qa);
  const faccia=Math.hypot(v.x,v.z)>0.2?Math.atan2(v.z,v.x):undefined;
  const clip=sceltaEsultanza(p,info.numeroGol,info.contestoGol,stessaIdentitaGol(p,info.portiere),info.emozioneGol);
  const latoAscolto=NOMI_CLIP_ESULTANZA[clip]==='celebrate_listen_crowd'?(p.mano==='S'?-1:1):0;
  const piano=pianoPrimoPiano();
  if(!preparaPrimoPiano(piano,m,altri,(Math.sign(info.dir)||1)*HL,faccia,latoAscolto)) return null;
  // maglie del marcatore e loro versione suddivisa (costruita una volta per modello, poi riusata)
  const maglie=[];
  if(!p.mesh.riserva) p.mesh.g.traverse(o=>{
    if(!o.isSkinnedMesh) return;
    const hd=geometriaAltaDefinizione(o.geometry);
    if(hd) maglie.push({o,base:o.geometry,hd,extra:hd.index.count/3-o.geometry.index.count/3});
  });
  return {p,identita,piano,m,maglie,hd:false,braccia:new Float64Array(MAX_PUNTI*3)};
}

// Il marcatore suddiviso per il solo disegno di questo fotogramma, se la scena resta nel limite; false = modello normale.
// window.__pallanuoto.senzaHD (solo nelle prove): primo piano con il modello normale, per i confronti
function vestiAltaDefinizione(e){
  if(!e.maglie.length||window.__pallanuoto?.senzaHD||e.hdSpento) return false;
  for(const x of e.maglie) if(x.o.geometry!==x.base) return false;
  const extra=e.maglie.reduce((s,x)=>s+x.extra,0);
  if(stimacostoScena(scene,camera).triangoli+extra>ESULTANZA_HD.limite-(e.hd?0:ESULTANZA_HD.margine)){ e.hdSpento=true; return false; }
  for(const x of e.maglie) x.o.geometry=x.hd;
  return true;
}

// k 0..1 dentro l'esultanza. false (e nessun disegno) se il marcatore non è più lui o non è più in acqua: torna la diretta TV.
export function disegnaEsultanza(e,k,draw){
  if(!e||game.state!=='stop'||atletaInAcqua(e.identita)!==e.p) return false;
  misura(e.p,e.m);
  posizione.copy(camera.position); rotazione.copy(camera.quaternion);
  for(let i=0;i<effetti.length;i++){ effettiVisibili[i]=effetti[i].visible?1:0; effetti[i].visible=false; }
  // da vicino i numeri sopra le teste sarebbero enormi: si leggono quelli sulla cuffia
  for(let i=0;i<allPlayers.length;i++){ const s=allPlayers[i].mesh?.spr; numeriVisibili[i]=s?.visible?1:0; if(s) s.visible=false; }
  let vestito=false;
  try{
    // v1.04: lo spazio che le braccia occuperanno in tutta l'esultanza registrata, per una camera ferma (esultanza-registrata.js)
    const nb=inviluppoEsultanza(e.p.mesh,TEMPI_REPLAY.gol,TEMPI_REPLAY.diretta,e.braccia);
    applicaPrimoPiano(camera,e.piano,e.m,THREE.MathUtils.clamp(k,0,1),e.braccia,nb);
    vestito=e.hd=vestiAltaDefinizione(e);
    draw();
    return true;
  }finally{
    if(vestito) for(const x of e.maglie) x.o.geometry=x.base;
    for(let i=0;i<effetti.length;i++) effetti[i].visible=!!effettiVisibili[i];
    for(let i=0;i<allPlayers.length;i++){ const s=allPlayers[i].mesh?.spr; if(s) s.visible=!!numeriVisibili[i]; }
    camera.position.copy(posizione); camera.quaternion.copy(rotazione); camera.updateMatrixWorld(true);
  }
}
