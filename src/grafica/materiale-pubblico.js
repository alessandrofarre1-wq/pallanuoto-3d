import * as THREE from 'three';
import {ombraPensilina} from './ombra-pensilina.js';

// Colore principale dei quattro tessuti negli atlanti originali. Stemmi, righe
// e stampe si distinguono per cromaticità, anche dove il tessuto è in ombra.
const TESSUTI={
  tank_top:0x0ab2a1, hawaiian_shirt:0x2188c4, coral_tee:0xd85446, kid_jersey:0xe4b217,
};
const TINTE=[0xf1e3cc,0x345f89,0xb65a46,0x577a69,0xb7b8cc,0x4c6066,0xc89046,0x718faa].map(c=>new THREE.Color(c));
const originale=Object.fromEntries(Object.entries(TESSUTI).map(([nome,c])=>[nome,new THREE.Color(c)]));

// Calcolata una sola volta per incontro. Azzurro e arancio delle due
// selezioni sono già nel catalogo nelle rispettive calottine nazionali.
function coloriTifo(scheda) {
  const principale=['ITA','NED'].includes(scheda.codice)?scheda.calottine.scura:scheda.coloriBandiera[0];
  return [...new Set([principale,...scheda.coloriBandiera].map(s=>s.toUpperCase()))].map(s=>new THREE.Color(s));
}
function distanzaTinte(a,b) {
  // Distanza tra le tinte visualizzate, dopo la conversione da RGB lineare.
  const A=a.clone().convertLinearToSRGB(),B=b.clone().convertLinearToSRGB();
  return Math.sqrt(.28*(A.r-B.r)**2+.58*(A.g-B.g)**2+.14*(A.b-B.b)**2);
}
// Il pigmento della maglia deve conservare il croma anche sotto le luci
// della piscina. Si lavora in sRGB, come i colori sociali del catalogo.
function tintaDaTribuna(colore,scartoTono=0){
  const {h,s,l}=colore.getHSL({},THREE.SRGBColorSpace);
  if(s<.14 || l<.045 || l>.96)return colore.clone();
  const saturazione=Math.min(.99,s+(1-s)*.82);
  const luminosita=THREE.MathUtils.clamp(l+.105,.43,.58);
  return new THREE.Color().setHSL(h+scartoTono,saturazione,luminosita,THREE.SRGBColorSpace);
}
export function paletteTifoserie(casa,ospite) {
  if(!casa || !ospite)return null;
  const colori=[coloriTifo(casa),coloriTifo(ospite)], principali=colori.map(c=>c[0]);
  // Se entrambe hanno ad esempio il rosso come primo colore, la curva
  // ospite indossa il proprio secondo colore. Se non basta si valuta il
  // secondo colore della squadra di casa.
  if(distanzaTinte(...principali)<.27){
    let separazione=distanzaTinte(...principali);
    for(const i of [1,0]){
      const altro=colori[1-i][0];
      for(const candidato of colori[i].slice(1)){
        const d=distanzaTinte(candidato,altro);
        if(d>separazione){
          principali[1-i]=altro;principali[i]=candidato;separazione=d;
        }
      }
      if(separazione>=.34)break;
    }
  }
  // Due azzurri restano entrambi azzurri. Allargare di pochi gradi
  // la distanza fra i loro toni distingue il blu reale dal celeste.
  const hsl=principali.map(c=>c.getHSL({},THREE.SRGBColorSpace));
  const distanzaTono=THREE.MathUtils.euclideanModulo(hsl[1].h-hsl[0].h+.5,1)-.5;
  const vicini=hsl.every(c=>c.s>.3 && c.l>.06 && c.l<.94) && Math.abs(distanzaTono)<.09;
  const lato=Math.abs(distanzaTono)>.001?Math.sign(distanzaTono):Math.sign(hsl[1].l-hsl[0].l);
  const scarto=vicini?lato*(.09-Math.abs(distanzaTono))*.52:0;
  return principali.map((sociale,i)=>{
    const principale=tintaDaTribuna(sociale,i===0?-scarto:scarto);
    const altro=colori[i].find(c=>distanzaTinte(c,sociale)>=.22 && distanzaTinte(c,principali[1-i])>=.24);
    const secondo=altro?tintaDaTribuna(altro):null, tessuto=secondo??principale;
    return {codice:[casa,ospite][i].codice,principale,secondo,
      tinte:[principale,principale.clone().multiplyScalar(.76),principale.clone().multiplyScalar(.91),
        tessuto,tessuto.clone().multiplyScalar(.82)]};
  });
}
export function abitoPubblico(p,id,modello,palette,out=new THREE.Vector4()){
  const gruppo=Math.floor((p.z<-16?p.x:p.z)/2.8);
  const indice=Math.abs(gruppo*7+Math.round(p.y*8)+(id%3===0?id:0))%TINTE.length;
  let tinta;
  if(palette && p.squadra<2){
    // Il 90% porta varianti del colore principale. Le altre maglie sono
    // del secondo colore sociale, quando si distingue dall'altra curva.
    const variante=Math.floor(p.fase*1009+id*13)%20;
    const t=palette[p.squadra].tinte;
    tinta=variante<12?t[0]:variante<15?t[1]:variante<18?t[2]:t[3+variante%2];
  } else tinta=id%4===0?originale[modello.nome]:TINTE[indice];
  const ombra=ombraPensilina(p.x,p.y+(p.seduto?.8:1.2),p.z,12.5);
  return out.set(tinta.r,tinta.g,tinta.b,ombra);
}

const CANALE={tank_top:new THREE.Vector4(1,0,0,0),hawaiian_shirt:new THREE.Vector4(0,1,0,0),
  coral_tee:new THREE.Vector4(0,0,1,0),kid_jersey:new THREE.Vector4(0,0,0,1)};
export async function caricaMaschereTifo(url){
  const dati=await new THREE.FileLoader().setResponseType('arraybuffer').loadAsync(url);
  if(dati.byteLength!==256*256*4)throw Error('Dimensione delle maschere del pubblico');
  const texture=new THREE.DataTexture(new Uint8Array(dati),256,256);
  texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

export function materialePubblico(fonte,dati,altezza,istanze,maschere){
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
    shader.uniforms.uCanaleTessuto={value:CANALE[dati.nome]};
    if(maschere)shader.uniforms.uMaschereTifo={value:maschere};
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      uniform float uAltezzaInversa;
      uniform vec4 uCanaleTessuto;
      ${istanze?'attribute vec4 aAbito;':'uniform vec4 uAbito;'}
      varying vec4 vAbito;
      varying float vBusto;
    `).replace('#include <begin_vertex>',`#include <begin_vertex>
      vAbito=${istanze?'aAbito':'uAbito'};
      float altezzaMaglia=position.y*uAltezzaInversa;
      // Le scollature e gli orli stanno nell'atlante. Il limite grossolano
      // impedisce di tingere scarpe e oggetti dello stesso pigmento.
      float maglia=smoothstep(.395,.42,altezzaMaglia)*(1.-smoothstep(.83,.855,altezzaMaglia));
      vBusto=mix(maglia,smoothstep(.27,.29,altezzaMaglia),uCanaleTessuto.a);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      uniform vec3 uPigmento;
      uniform vec4 uCanaleTessuto;
      ${maschere?'uniform sampler2D uMaschereTifo;':''}
      varying vec4 vAbito;
      varying float vBusto;
    `).replace('#include <map_fragment>',`#include <map_fragment>
      float luceTex=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b);
      float lucePigmento=max(max(uPigmento.r,uPigmento.g),uPigmento.b);
      float distanza=length(diffuseColor.rgb/max(luceTex,.015)-uPigmento/lucePigmento);
      float blu=smoothstep(.12,.43,(min(diffuseColor.g,diffuseColor.b)-diffuseColor.r)/max(luceTex,.015));
      float tinta=mix(1.-smoothstep(.09,.24,distanza),blu,uCanaleTessuto.g);
      ${maschere?`
        // Da lontano un singolo texel contiene fiori e stoffa. La copertura
        // filtrata viene dai pigmenti a piena risoluzione, prima della media.
        vec2 impronta=256.*fwidth(vMapUv);
        tinta=mix(tinta,dot(texture2D(uMaschereTifo,vMapUv),uCanaleTessuto),smoothstep(.35,1.35,max(impronta.x,impronta.y)));`:''}
      float cambio=clamp(18.*length(vAbito.rgb-uPigmento),0.,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vAbito.rgb*min(1.7,luceTex/lucePigmento),tinta*vBusto*cambio);
    `).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      reflectedLight.directDiffuse*=1.-.77*vAbito.w;
      reflectedLight.directSpecular*=1.-.82*vAbito.w;
      reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.78,.84,.93),vAbito.w);
    `).replace('#include <colorspace_fragment>',`#include <colorspace_fragment>
      // L'esposizione ACES comprime il croma del pigmento, specialmente
      // sotto il tetto della Scandone. Si conserva la luce sulla trama e
      // si riduce la mescolanza di bianco solo sul tessuto tinto.
      float baseChiara=max(max(vAbito.r,vAbito.g),vAbito.b);
      float croma=(baseChiara-min(min(vAbito.r,vAbito.g),vAbito.b))/max(.001,baseChiara);
      float copertura=tinta*vBusto*cambio*smoothstep(.92,.97,croma);
      float chiaro=max(max(gl_FragColor.r,gl_FragColor.g),gl_FragColor.b);
      vec3 coloreStoffa=max(vec3(0.),vec3(chiaro)+(gl_FragColor.rgb-vec3(chiaro))*1.56);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,coloreStoffa,copertura);
    `);
  };
  mat.customProgramCacheKey=()=>['tifosi-tessuto-v229',istanze,!!maschere].join('-');
  return mat;
}
