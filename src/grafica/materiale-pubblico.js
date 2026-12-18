import * as THREE from 'three';
import {ombraPensilina} from './ombra-pensilina.js';

// Colore principale dei quattro tessuti negli atlanti originali. Stemmi, righe
// e stampe si distinguono per cromaticità, anche dove il tessuto è in ombra.
const TESSUTI={
  tank_top:0x0ab2a1, hawaiian_shirt:0x2188c4, coral_tee:0xd85446, kid_jersey:0xe4b217,
};
const TINTE=[0xf1e3cc,0x345f89,0xb65a46,0x577a69,0xb7b8cc,0x4c6066,0xc89046,0x718faa].map(c=>new THREE.Color(c));
const originale=Object.fromEntries(Object.entries(TESSUTI).map(([nome,c])=>[nome,new THREE.Color(c)]));

export function abitoPubblico(p,id,modello){
  // Gli accompagnatori vicini possono portare colori simili, senza duplicare
  // in ogni fila la stessa maglia sullo stesso personaggio.
  const gruppo=Math.floor((p.z<-16?p.x:p.z)/2.8);
  const indice=Math.abs(gruppo*7+Math.round(p.y*8)+(id%3===0?id:0))%TINTE.length;
  const tinta=id%4===0?originale[modello.nome]:TINTE[indice];
  const ombra=ombraPensilina(p.x,p.y+(p.seduto?.8:1.2),p.z,12.5);
  return new THREE.Vector4(tinta.r,tinta.g,tinta.b,ombra);
}

export function materialePubblico(fonte,dati,altezza,istanze){
  const mat=fonte.clone();
  // Nell'FBX di origine lo stesso PNG è interamente emissivo su base nera.
  // Usato come albedo continua a portare i dettagli dipinti ma riceve la luce dell'arena.
  mat.map=fonte.emissiveMap;
  mat.emissiveMap=null;mat.emissive.set(0);mat.color.set(0xffffff);
  mat.metalness=0;mat.roughness=.92;mat.envMapIntensity=.32;
  const abito=new THREE.Vector4();
  mat.userData.abito=abito;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uPigmento={value:originale[dati.nome]};
    shader.uniforms.uAltezzaInversa={value:1/altezza};
    shader.uniforms.uAbito={value:abito};
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      uniform float uAltezzaInversa;
      ${istanze?'attribute vec4 aAbito;':'uniform vec4 uAbito;'}
      varying vec4 vAbito;
      varying float vBusto;
    `).replace('#include <begin_vertex>',`#include <begin_vertex>
      vAbito=${istanze?'aAbito':'uAbito'};
      float altezzaMaglia=position.y*uAltezzaInversa;
      vBusto=smoothstep(.43,.50,altezzaMaglia)*(1.-smoothstep(.76,.815,altezzaMaglia));
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      uniform vec3 uPigmento;
      varying vec4 vAbito;
      varying float vBusto;
    `).replace('#include <map_fragment>',`#include <map_fragment>
      float luceTex=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b);
      float lucePigmento=max(max(uPigmento.r,uPigmento.g),uPigmento.b);
      float distanza=length(diffuseColor.rgb/max(luceTex,.015)-uPigmento/lucePigmento);
      float tinta=vBusto*(1.-smoothstep(.085,.20,distanza));
      diffuseColor.rgb=max(vec3(0.),diffuseColor.rgb+(vAbito.rgb-uPigmento)*(luceTex/lucePigmento)*tinta);
    `).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      reflectedLight.directDiffuse*=1.-.77*vAbito.w;
      reflectedLight.directSpecular*=1.-.82*vAbito.w;
      reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.78,.84,.93),vAbito.w);
    `);
  };
  mat.customProgramCacheKey=()=>istanze?'tifosi-tessuto-istanze-v131':'tifosi-tessuto-skin-v131';
  return mat;
}
