import * as THREE from 'three';
import {raggioVistaPalla} from './dimensioni-palla.js';
const semplici=new THREE.SphereGeometry(raggioVistaPalla,24,16),stati=new WeakMap(),v=new THREE.Vector3();
// A 40px di diametro l'errore geometrico massimo è inferiore a0,4px.
// Stesso raggio, materiale, texture e fisica. Nei primi piani torna l'originale.
export function aggiornaDettaglioPalla(palla,camera,altezza){
  let s=stati.get(palla);if(!s){s={originale:palla.geometry,bassa:false};stati.set(palla,s);}
  const z=-v.copy(palla.position).applyMatrix4(camera.matrixWorldInverse).z;
  const diametro=z>0?raggioVistaPalla*altezza/(Math.tan(camera.fov*Math.PI/360)*z):Infinity;
  // I colori recuperano contrasto solo mentre la stampa si riduce a pochi pixel CSS.
  const leggibilita = palla.material.userData.leggibilitaPalla;
  if (leggibilita) leggibilita.value = 1 - THREE.MathUtils.smoothstep(diametro, 8, 22);
  if(s.bassa?diametro>40:diametro<36)s.bassa=!s.bassa;
  palla.geometry=s.bassa?semplici:s.originale;
  return {diametro,bassa:s.bassa};
}
