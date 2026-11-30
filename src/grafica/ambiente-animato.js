import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {creaFolla} from './folla.js';
import {creaArbitro} from './arbitro.js';
import {ascoltatori} from '../cronaca.js';
import {ball,game,teams} from '../stato.js';
let folla=null,arbitro=null;
export let ambientePronto=false;
export async function preparaAmbienteAnimato(scene){
  const base=import.meta.env.BASE_URL+'modelli/';
  const [dati,texture,gltf]=await Promise.all([
    fetch(base+'folla/pubblico.json').then(r=>{if(!r.ok)throw Error('Caricamento pubblico');return r.json();}),
    new THREE.TextureLoader().loadAsync(base+'folla/pubblico.png'),
    new GLTFLoader().loadAsync(base+'arbitro.glb'),
  ]);
  folla=creaFolla(scene,dati,texture);arbitro=creaArbitro(scene,gltf);
  ascoltatori.push((tipo,testo,n)=>{folla.evento(tipo,testo,n);arbitro.evento(tipo,n?.titolo||testo,n);});
  ambientePronto=true;
}
export function aggiornaAmbienteAnimato(dt){
  if(!ambientePronto||game.state==='paused')return;
  folla.aggiorna(dt);arbitro.aggiorna(dt,{game,ball,teams});
}
export function diagnosiAmbiente(){return {pronto:ambientePronto,folla:folla?.diagnosi(),arbitro:arbitro?.diagnosi()};}
