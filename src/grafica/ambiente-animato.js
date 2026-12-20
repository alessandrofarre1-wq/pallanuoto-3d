import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {creaPubblico3D} from './pubblico-3d.js';
import {qualitaVisiva} from './qualita.js';
import {creaArbitro} from './arbitro.js';
import {creaPanchine} from './riserve-panchina.js';
import {atlanteCostumi} from './costumi.js';
import {comparsePerReplay} from '../panchina.js';
import {osservaReplay} from '../replay.js';
import {ascoltatori} from '../cronaca.js';
import {apriAttesaTribuna,chiudiAttesaTribuna} from '../audio.js';
import {creaAttesaTribuna} from '../attesa-tribuna.js';
import {ball,game,teams} from '../stato.js';
let folla=null,arbitro=null,panchine=null;
export let ambientePronto=false;
const osservaAttesa=creaAttesaTribuna(p=>{
  if(folla.attesa(p))apriAttesaTribuna();
  else chiudiAttesaTribuna();
});
export async function preparaAmbienteAnimato(scene,semiVascaZ){
  const base=import.meta.env.BASE_URL+'modelli/';
  const [dati,gltf,refOriginale,accappatoio,atleta]=await Promise.all([
    fetch(base+'folla3d/manifest.json').then(r=>{if(!r.ok)throw Error('Caricamento pubblico 3D');return r.json();}),
    new GLTFLoader().loadAsync(base+'arbitro.glb'),
    new GLTFLoader().loadAsync(base+'arbitro-corpo-originale.glb'),
    new GLTFLoader().loadAsync(base+'panchina-accappatoio.glb').catch(e=>{console.warn('Caricamento panchina',e);return null;}),
    new GLTFLoader().loadAsync(base+'panchina-atleta.glb').catch(e=>{console.warn('Caricamento atleta in panchina',e);return null;}),
  ]);
  const caricati=await Promise.all(dati.models.map(async m=>{
    const [gltf,b]=await Promise.all([new GLTFLoader().loadAsync(base+'folla3d/'+m.file),fetch(base+'folla3d/'+m.palette.file).then(r=>{if(!r.ok)throw Error('Pose pubblico 3D');return r.arrayBuffer();})]);
    const half=m.palette.type==='half',pixels=half?new Uint16Array(b):new Float32Array(b);
    const palette=new THREE.DataTexture(pixels,m.palette.width,m.palette.height,THREE.RGBAFormat,half?THREE.HalfFloatType:THREE.FloatType);
    palette.minFilter=palette.magFilter=THREE.NearestFilter;palette.generateMipmaps=false;palette.needsUpdate=true;
    return {gltf,palette};
  }));
  folla=creaPubblico3D(scene,dati,caricati);let geometriaRef;
  refOriginale.scene.traverse(o=>{if(o.isMesh)geometriaRef=o.geometry;});
  arbitro=creaArbitro(scene,gltf,geometriaRef);
  if(accappatoio&&atleta)panchine=creaPanchine(scene,accappatoio,atleta,atlanteCostumi,semiVascaZ);
  ascoltatori.push((tipo,testo,n)=>{
    if(tipo==='gol'&&n?.squadra?.rosa)panchine?.gol(n.squadra,n.extra?.contestoGol,teams[0].score+teams[1].score,game.period,comparsePerReplay);
    if(['gol','fallo','espulsione','parata','rigore','fine','timeout'].includes(tipo))chiudiAttesaTribuna();
    folla.evento(tipo,testo,n);arbitro.evento(tipo,n?.titolo||testo,n);
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)chiudiAttesaTribuna();});
  ambientePronto=true;
}
export function aggiornaAmbienteAnimato(dt){
  if(!ambientePronto)return;
  osservaAttesa(game,ball);
  if(game.state==='paused')return;
  panchine?.aggiorna(dt);folla.aggiorna(dt);arbitro.aggiorna(dt,{game,ball,teams});
}
export function diagnosiAmbiente(){return {pronto:ambientePronto,folla:folla?.diagnosi(),arbitro:arbitro?.diagnosi(),panchina:panchine?.diagnosi()};}
export function panchineDellaPartita(){return panchine;}
export function preparaPubblico(camera,altezza,costoBase={chiamate:0,triangoli:0}){
  const costo=panchine?.prepara(camera,altezza,costoBase,teams,comparsePerReplay,osservaReplay()?.fase==='replay',game.state!=='menu');
  const primaDellaFolla=costo?{chiamate:costoBase.chiamate+costo.chiamate,triangoli:costoBase.triangoli+costo.triangoli}:costoBase;
  folla?.prepara(camera,altezza,primaDellaFolla,qualitaVisiva.livello);
}
export function arbitroSegnala(){return !!arbitro?.diagnosi().segnale;}
export function preparaArbitro(camera,altezza){arbitro?.prepara(camera,altezza);}
