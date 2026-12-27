import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cavitaAtleta, superficiePelle } from './rilievo-atleta.js';

// Panchina e presentazione vestono lo stesso tessuto fal.ai. Il GLB e le
// texture Rodin del primo piano si caricano una volta per entrambe le scene.
let atletaPanchina;
export function caricaAtletaPanchina() {
  atletaPanchina ??= new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'modelli/panchina-atleta.glb').catch(errore=>{
    atletaPanchina=null;
    console.warn('Caricamento atleta in panchina',errore);
    return null;
  });
  return atletaPanchina;
}

// Una texture per tutti i numeri, disegnati sulle due tempie della calotta.
// Il margine di ciascuna cella lascia aria intorno anche a un numero di due cifre.
function atlanteNumeri() {
  const passo=96, n=8, tela=document.createElement('canvas');
  tela.width=tela.height=passo*n;
  const c=tela.getContext('2d'); c.fillStyle='#fff'; c.textAlign='center'; c.textBaseline='middle';
  for(let i=1;i<n*n;i++){
    c.font='900 '+(i<10?78:62)+'px sans-serif';
    c.fillText(String(i),(i%n+.5)*passo,(Math.floor(i/n)+.52)*passo);
  }
  const tex=new THREE.CanvasTexture(tela); tex.anisotropy=4; return tex;
}

function attributoFloat(attributo) {
  // L'atleta e la veste possono avere stride diversi nel GLB. Uniformiamo
  // soltanto la disposizione dei buffer, conservando coordinate e pose.
  const n=attributo.itemSize, out=new Float32Array(attributo.count*n);
  for(let i=0;i<attributo.count;i++)
    for(let k=0;k<n;k++)out[i*n+k]=attributo.getComponent(i,k);
  return new THREE.Float32BufferAttribute(out,n);
}

function superficie(mesh, accappatoio) {
  const src=mesh.geometry, g=new THREE.BufferGeometry(), at=src.attributes;
  for(const key of ['position','normal','uv'])g.setAttribute(key,attributoFloat(at[key]));
  g.setIndex(src.index);
  g.setAttribute('cavitaAtleta',cavitaAtleta(g));
  for(const [key,pose] of Object.entries(src.morphAttributes))g.morphAttributes[key]=pose.map(attributoFloat);
  g.morphTargetsRelative=src.morphTargetsRelative;
  const count=at.position.count;
  const zona=new THREE.Float32BufferAttribute(new Float32Array(count*4),4);
  const disegno=new THREE.Float32BufferAttribute(new Float32Array(count*4),4);
  const volto=new THREE.Float32BufferAttribute(new Float32Array(count*4),4);
  for(let i=0;i<count;i++){
    if(accappatoio){
      zona.setW(i,-1);
      disegno.setXY(i,(at.uv1.getX(i)-.105)/.105+.5,(at.uv1.getY(i)-1.31)/.068+.5);
    }else{
      zona.setXYZW(i,at._zona.getX(i),at._zona.getY(i),at._zona.getZ(i),at._numero.getX(i));
      const u=at.uv1.getX(i),quota=at._riposoy.getX(i);
      // Sullo slip l'UV è orientata davanti/dietro, al centro della calotta
      // serve la distanza simmetrica dalla fronte, già prima dell'interpolazione.
      disegno.setXYZW(i,quota>1.47?Math.abs(u-.5):u,quota>1.47?Math.abs((u-.5)*.35+.0045):at.uv1.getY(i),at._uvnum.getX(i),at._uvnum.getY(i));
      volto.setXYZW(i,at._volto.getX(i),at._volto.getY(i),at._bocca.getX(i),at._riposoy.getX(i));
    }
  }
  g.setAttribute('zonaPanca',zona); g.setAttribute('disegnoPanca',disegno); g.setAttribute('voltoPanca',volto);
  return g;
}

export function creaDivisePanchina(atleta,bandiere) {
  const numeri=atlanteNumeri(),modelli={};
  for(const [dettaglio,nome] of [['vicina','vicino'],['lontana','lontano']]){
    const giocatore=atleta.scene.getObjectByName('atleta_'+nome);
    const veste=atleta.scene.getObjectByName('veste_'+dettaglio);
    const corpo=superficie(giocatore,false);
    // Stesso atleta dalla calotta ai piedi e stessi morph. Si aggiunge solo
    // il tessuto (cintura, maniche e bavero) dopo l'ultimo indice del corpo.
    modelli[dettaglio]={
      costume:corpo,accappatoio:mergeGeometries([corpo,superficie(veste,true)]),
      pelle:giocatore.material.map,stoffa:veste.material
    };
  }
  function lotto(root,nome,abito,dettaglio) {
    // Solo gli attributi per istanza cambiano fra le squadre. I buffer del
    // modello e delle pose restano condivisi, anche sul dispositivo mobile.
    const superficie=modelli[dettaglio][abito],g=new THREE.BufferGeometry();
    g.setIndex(superficie.index);
    for(const [k,a] of Object.entries(superficie.attributes))g.setAttribute(k,a);
    g.morphAttributes=superficie.morphAttributes;g.morphTargetsRelative=superficie.morphTargetsRelative;
    const istanza=()=>new THREE.InstancedBufferAttribute(new Float32Array(20),4).setUsage(THREE.DynamicDrawUsage);
    const tonoNumero=istanza(),tratti=istanza();g.setAttribute('tonoNumero',tonoNumero);g.setAttribute('trattiPanca',tratti);
    const tessuto={value:new THREE.Color()},stemma={value:new THREE.Vector4()};
    const calotta={value:new THREE.Color()},inchiostro={value:new THREE.Color()};
    const stoffa=modelli[dettaglio].stoffa;
    const materiale=new THREE.MeshStandardMaterial({map:stoffa.map,roughness:.72,side:THREE.DoubleSide});
    if(abito==='accappatoio'){
      materiale.normalMap=stoffa.normalMap;materiale.normalScale.copy(stoffa.normalScale);
      materiale.roughnessMap=stoffa.roughnessMap;
    }
    materiale.onBeforeCompile=sh=>{
      Object.assign(sh.uniforms,{
        tessutoPanca:tessuto,toppaPanca:stemma,bandierePanca:{value:bandiere},atletaPanca:{value:modelli[dettaglio].pelle},
        rugositaVeste:{value:stoffa.roughness},
        numeriPanca:{value:numeri},calottaPanca:calotta,testoPanca:inchiostro,
        calottaPortierePanca:{value:new THREE.Color(0xd62828)}
      });
      sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
        attribute vec4 zonaPanca, disegnoPanca, tonoNumero, trattiPanca;
        attribute vec4 voltoPanca;
        attribute float cavitaAtleta;
        varying vec4 vZona, vDisegno, vGiocatore, vTratti;
        varying vec4 vVolto;
        varying float vCavita;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>
        vZona=zonaPanca; vDisegno=disegnoPanca; vGiocatore=tonoNumero; vTratti=trattiPanca; vVolto=voltoPanca; vCavita=cavitaAtleta;`);
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
        uniform vec3 tessutoPanca, calottaPanca, calottaPortierePanca, testoPanca;
        uniform vec4 toppaPanca;
        uniform float rugositaVeste;
        uniform sampler2D bandierePanca, atletaPanca, numeriPanca;
        varying vec4 vZona, vDisegno, vGiocatore, vTratti;
        varying vec4 vVolto;
        varying float vCavita;
        ${superficiePelle}
        bool inToppa(vec2 uv) { return all(greaterThanEqual(uv,vec2(0.))) && all(lessThanEqual(uv,vec2(1.))); }
        vec3 bandiera(vec2 uv) { return texture2D(bandierePanca,toppaPanca.xy+clamp(uv,0.,1.)*toppaPanca.zw).rgb; }`)
        .replace('#include <map_fragment>',`
          float rugositaAtleta=.51+.07*vCavita;
          if(vZona.w<-.5){
            // Le ombre della cintura e la trama del risvolto sono quelle
            // del modello Fal. La tinta della squadra colora il filato.
            vec3 tela=texture2D(map,vMapUv).rgb;
            float luce=dot(tela,vec3(.2126,.7152,.0722));
            vec3 tinta=mix(tessutoPanca,vec3(1.),.055*smoothstep(.52,.92,luce));
            if(inToppa(vDisegno.xy)) tinta=bandiera(vDisegno.xy);
            diffuseColor.rgb=tela*tinta;
          }else{
            vec3 c=texture2D(atletaPanca,vMapUv).rgb;
            float lum=dot(c,vec3(.3,.5,.2));
            // Le maschere per vertice localizzano i tessuti. Il colore del texel
            // originale rifinisce l'orlo fra slip e coscia e fra viso e calotta.
            float blu=smoothstep(.04,.19,(c.b-max(.97*c.g,.95*c.r))/max(.02,c.b));
            float pelleCalda=smoothstep(.055,.23,(c.r-c.b)/max(.01,c.r));
            float numero=smoothstep(.15,.4,vZona.w);
            float ombra=mix(1.,clamp(lum/.13,.30,1.6),blu*(1.-numero));
            float tessuto=max(blu,(1.-pelleCalda)*smoothstep(.18,.7,vZona.y+numero));
            float cuffia=max(blu,(1.-pelleCalda)*smoothstep(.22,.75,vZona.x+numero)*(1.-smoothstep(.2,.65,vZona.z)*(1.-numero)));
            if(vVolto.w>.74 && vVolto.w<1.10 && tessuto>.015) {
              c=mix(c*vGiocatore.rgb,bandiera(vDisegno.xy)*mix(1.,ombra,.24)*(1.-.22*vCavita),tessuto);
            }else if(vVolto.w>1.47 && cuffia>.015){
              bool portiere=vGiocatore.w<0.;
              vec3 tinta=(portiere?calottaPortierePanca:calottaPanca)*ombra*(1.-.17*vCavita);
              rugositaAtleta=.66;
              if(inToppa(vDisegno.zw)){
                float n=abs(vGiocatore.w);
                vec2 cella=vec2(mod(n,8.),7.-floor(n/8.));
                float cifra=texture2D(numeriPanca,(cella+vDisegno.zw)/8.).a;
                // Le UV laterali convergono alla sommità: il numero resta
                // sulla tempia, senza striarsi sulla giunzione frontale.
                float tempia=smoothstep(.06,.11,vDisegno.x);
                tinta=mix(tinta,portiere?vec3(1.):testoPanca,cifra*tempia);
              }
              c=mix(c,tinta,cuffia);
            }else if(vZona.z<.5){
              float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));
              float pelle=smoothstep(.25,.45,(mx-mn)/max(mx,.001));
              c=mix(c,pelleAtleta(c*vGiocatore.rgb,vCavita),pelle);
              c=irideAtleta(c,coordinateIride(vDisegno.y,vVolto.w));
              c=mix(c,vTratti.rgb*(.55+1.6*lum),.9*smoothstep(.3,.7,vVolto.x));
              c=mix(c,vTratti.rgb*.7,clamp(vVolto.y,0.,1.)*max(vTratti.w,0.)*.19*pelle);
            }else rugositaAtleta=.36;
            if(vVolto.z>1.5)c=vec3(.79,.76,.69)*(1.-.15*vCavita);
            else if(vVolto.z>.5)c=vec3(.55,.17,.16)*mix(.392,1.,clamp((vVolto.z-1.)/.4,0.,1.));
            diffuseColor.rgb=c;
          }`)
        .replace('#include <normal_fragment_maps>',`
          if(vZona.w<-.5){
            #include <normal_fragment_maps>
          }`)
        .replace('#include <roughnessmap_fragment>',`
          float roughnessFactor=roughness;
          if(vZona.w>=-.5)roughnessFactor=rugositaAtleta;
          if(vZona.w<-.5){
            roughnessFactor=rugositaVeste;
            #ifdef USE_ROUGHNESSMAP
              roughnessFactor*=texture2D(roughnessMap,vRoughnessMapUv).g;
            #endif
          }`)
        .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=1.-.38*vCavita;');
    };
    materiale.customProgramCacheKey=()=> 'divisa-panchina-5';
    const mesh=new THREE.InstancedMesh(g,materiale,5);
    mesh.name=nome;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // La larghezza della texture per istanza viene fissata al primo setMorphAt.
    const posa={morphTargetInfluences:[0,0,0,0,0]};
    mesh.setMorphAt(0,posa);mesh.count=0;mesh.visible=false;
    root.add(mesh);
    return {mesh,tonoNumero,tratti,posa,tessuto,stemma,calotta,inchiostro,tri:g.index.count/3,
      abito,dettaglio,atleti:new Array(5),posti:new Uint8Array(5)};
  }
  return lotto;
}
