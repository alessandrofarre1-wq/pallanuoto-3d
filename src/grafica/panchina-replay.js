import * as THREE from 'three';
import { camera, freccia, mirino, passMark, ring } from './scena.js';
import { panchineDellaPartita } from './ambiente-animato.js';
import { PANCA } from './riserve-panchina.js';

const posizione=new THREE.Vector3(), rotazione=new THREE.Quaternion();
const indicatori=[freccia,mirino,passMark,ring], visibili=new Uint8Array(indicatori.length);

export function preparaReazionePanchina(info,ancheTranquilla=false) {
  const panca=panchineDellaPartita(),evento=panca?.reazione(info,ancheTranquilla);
  if(!evento) return null;
  return {panca,evento,secondi:0};
}

// Taglio di reazione successivo alla rete. L'obiettivo è all'altezza delle
// spalle di chi si alza e guarda dal bordo verso l'acqua. La lieve diagonale
// mostra i compagni in seconda battuta. Il centro della ripresa è fisso.
export function disegnaReazionePanchina(ripresa,k,draw) {
  if(!ripresa) return false;
  const {panca,evento}=ripresa, lato=-evento.dir, x=lato*(PANCA.centroX+.3);
  const u=Math.min(1,Math.max(0,k));
  ripresa.secondi=.30+u*1.35;
  posizione.copy(camera.position);rotazione.copy(camera.quaternion);
  const fov=camera.fov;
  for(let i=0;i<indicatori.length;i++){
    visibili[i]=Number(indicatori[i].visible);indicatori[i].visible=false;
  }
  try {
    camera.position.set(x+lato*1.28,1.66,panca.z+4.35-.09*u);
    camera.lookAt(x,1.52,panca.z+.13);
    camera.fov=27;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    panca.impostaTaglio(ripresa);
    draw();
    return true;
  } finally {
    panca.impostaTaglio(null);
    camera.position.copy(posizione);camera.quaternion.copy(rotazione);
    camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    for(let i=0;i<indicatori.length;i++)indicatori[i].visible=!!visibili[i];
  }
}
