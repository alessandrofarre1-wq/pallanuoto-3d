import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {creaPubblico3D} from './pubblico-3d.js';
import {caricaMaschereTifo} from './materiale-pubblico.js';
import {qualitaVisiva} from './qualita.js';
import {creaArbitro} from './arbitro.js';
import {creaGiuria} from './giuria.js';
import {caricaAtletaPanchina} from './divise-panchina.js';
import {creaPanchine} from './riserve-panchina.js';
import {atlanteCostumi} from './costumi.js';
import {comparsePerReplay} from '../panchina.js';
import {osservaReplay} from '../replay.js';
import {ascoltatori} from '../cronaca.js';
import {applauso,apriAttesaTribuna,chiudiAttesaTribuna,ondataTribuna} from '../audio.js';
import {FINALE_TESO,creaTifoFinale} from '../finale.js';
import {creaAttesaTribuna} from '../attesa-tribuna.js';
import {ball,game,teams} from '../stato.js';
let folla=null,arbitro=null,panchine=null,aggiornaGiuria=null;
export let ambientePronto=false;
const osservaAttesa=creaAttesaTribuna(p=>{
  if(folla.attesa(p)||p&&tifo.acceso())apriAttesaTribuna(tifo.acceso()?.9:.45);
  else chiudiAttesaTribuna();
});
// v1.68: nell'ultimo minuto in bilico la tribuna spinge a ondate, sempre più forte
// (battimani e pugni alzati di chi attacca; negli ultimi secondi tutti, anche con le braccia al cielo)
const tifo=creaTifoFinale((forza,squadra,ultimi)=>{
  ondataTribuna(forza);
  if(ultimi)folla.tifo(4,-1,ball.x,3.4); else folla.tifo(2,squadra?.idx??-1,ball.x,2.6);
});
// Il fischio finale: applausi per tutti, e un boato se la partita era in bilico fino in fondo. Prima finiva nel silenzio.
let eraFinita=false;
function fischioFinale(){
  const finita=game.state==='over', appena=finita&&!eraFinita; eraFinita=finita;
  if(!appena)return;
  const serie=game.rigoriFinali, scarto=teams[0].score-teams[1].score, vince=serie?.vincitore??(scarto>0?0:scarto<0?1:-1);
  const teso=!!serie||Math.abs(scarto)<=FINALE_TESO.scarto;
  applauso(1); if(teso)ondataTribuna(1,true);
  folla.tifo(teso&&vince>=0?3:2,vince,0,teso?5:3);
}
export async function preparaAmbienteAnimato(scene,semiVascaZ){
  const base=import.meta.env.BASE_URL+'modelli/';
  const [dati,gltf,refOriginale,atleta,ufficiali,maschere]=await Promise.all([
    fetch(base+'folla3d/manifest.json').then(r=>{if(!r.ok)throw Error('Caricamento pubblico 3D');return r.json();}),
    new GLTFLoader().loadAsync(base+'arbitro.glb'),
    new GLTFLoader().loadAsync(base+'arbitro-corpo-originale.glb'),
    caricaAtletaPanchina(),
    new GLTFLoader().loadAsync(base+'giuria.glb'),
    caricaMaschereTifo(base+'folla3d/tessuti-tifo.rgba'),
  ]);
  const caricati=await Promise.all(dati.models.map(async m=>{
    const [gltf,b]=await Promise.all([new GLTFLoader().loadAsync(base+'folla3d/'+m.file),fetch(base+'folla3d/'+m.palette.file).then(r=>{if(!r.ok)throw Error('Pose pubblico 3D');return r.arrayBuffer();})]);
    const half=m.palette.type==='half',pixels=half?new Uint16Array(b):new Float32Array(b);
    const palette=new THREE.DataTexture(pixels,m.palette.width,m.palette.height,THREE.RGBAFormat,half?THREE.HalfFloatType:THREE.FloatType);
    palette.minFilter=palette.magFilter=THREE.NearestFilter;palette.generateMipmaps=false;palette.needsUpdate=true;
    return {gltf,palette};
  }));
  folla=creaPubblico3D(scene,dati,caricati,teams,maschere);let geometriaRef;
  refOriginale.scene.traverse(o=>{if(o.isMesh)geometriaRef=o.geometry;});
  arbitro=creaArbitro(scene,gltf,geometriaRef);
  aggiornaGiuria=creaGiuria(scene,ufficiali,semiVascaZ);
  if(atleta)panchine=creaPanchine(scene,atleta,atlanteCostumi,semiVascaZ);
  ascoltatori.push((tipo,testo,n)=>{
    if(tipo==='gol'&&n?.squadra?.rosa)panchine?.gol(n.squadra,n.extra?.contestoGol,teams[0].score+teams[1].score,game.period,comparsePerReplay,n.extra?.emozioneGol);
    if(['gol','fallo','espulsione','parata','rigore','fine','timeout'].includes(tipo))chiudiAttesaTribuna();
    if(tipo==='espulsione')ondataTribuna(.65);
    if(tipo==='fine'||tipo==='parata'&&n?.titolo!=='Muro!')applauso(tipo==='fine'||tifo.acceso()||n?.extra?.nome?1:.75);      // v1.66: applausi veri
    folla.evento(tipo,testo,n);arbitro.evento(tipo,n?.titolo||testo,n);
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)chiudiAttesaTribuna();});
  ambientePronto=true;
}
export function aggiornaAmbienteAnimato(dt){
  if(!ambientePronto)return;
  osservaAttesa(game,ball);
  if(game.state==='paused')return;
  fischioFinale();tifo.osserva(game,teams);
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
export function preparaGiuria(camera,altezza){aggiornaGiuria?.(camera,altezza);}

// La folla del pregara usa le sue tribune e il budget del dispositivo. Avanza
// solo le animazioni visive: gli eventi, l'arbitro e il tifo della gara ripartono al via.
// v2.75: «stabile» porta i triangoli già promessi alla tribuna dell'inquadratura e il margine deciso allo stacco;
// le riserve in panchina prendono solo quello che resta, così non tolgono tifosi a metà inquadratura.
export function preparaTribunaPregara(camera,altezza,costo,dt,applauso=false,inPanchina=false,stabile=null){
  if(!folla)return;
  if(applauso)folla.tifo(2,-1,0,3.8);
  const primaDellePanchine=stabile?{chiamate:costo.chiamate,triangoli:costo.triangoli+stabile.impegno}:costo;
  const riserve=inPanchina&&panchine?.prepara(camera,altezza,primaDellePanchine,teams,comparsePerReplay,false,true);
  const base=riserve?{chiamate:costo.chiamate+riserve.chiamate,triangoli:costo.triangoli+riserve.triangoli}:costo;
  folla.aggiorna(dt);folla.prepara(camera,altezza,base,qualitaVisiva.livello,true,stabile?stabile.margine:null);
}
export function pianificaTribunaPregara(chiave,campioni){return folla?folla.pianifica(chiave,campioni,qualitaVisiva.livello):1;}
export function impegnoTribunaPregara(camera){return folla?folla.impegno(camera):0;}
