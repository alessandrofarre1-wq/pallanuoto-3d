import { tessutoCalottaSquadra } from './stampe-divise.js';
import { preparaTatuaggi, atlanteTatuaggi, tatuaggioGLSL } from './tatuaggi-atleta.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { caricaTrameVolto, uAtlanteBarba, uAtlanteSopracciglia } from './trame-volto.js';
import { formaAtletaGLSL, metriSpalleGLSL, PROPORZIONI, spessoreArtiGLSL } from './forma-atleta.js';
import { ciocchePanchina, luceCapelli } from './ciocche-atleta.js';
import { bordoCalotta, cavitaAtleta, orloCostume, superficiePelle } from './rilievo-atleta.js';

// Panchina e presentazione vestono lo stesso tessuto fal.ai. Il GLB e le
// texture Rodin del primo piano si caricano una volta per entrambe le scene.
// Il diritto e la fodera devono muoversi nello stesso verso; le normali del
// filato sono opposte sui due lati. Le falde libere sotto l'anca restano morbide.
export const vestibilitaAccappatoio=`
  vec3 agioAccappatoio(vec3 p,float gonfia){
    float torso=smoothstep(.86,1.02,p.y)*(1.-smoothstep(1.36,1.44,p.y))*(1.-smoothstep(.22,.37,abs(p.x)));
    vec2 radiale=vec2(p.x+.004,1.2*(p.z+.013));
    return vec3(radiale.x,0.,radiale.y)*(gonfia*torso/max(length(radiale),.025));
  }`;
// Le riserve hanno un modello già seduto, senza ossa: testa e spalle prendono qui le stesse misure dei giocatori (PROPORZIONI).
// Il perno è l'osso della testa a riposo; i pesi seguono quelli del modello: tutta la testa da 1,54 m in su, i lacci sotto il mento per il 40%.
const proporzioniPanca=`${spessoreArtiGLSL}
  ${metriSpalleGLSL}
  vec3 proporzioniPanca(vec3 p,bool vestito,float spalle){
    float lato=abs(p.x),testa=max(smoothstep(1.47,1.55,p.y),.4*smoothstep(.02,.05,p.z)*smoothstep(1.39,1.42,p.y))*(1.-smoothstep(.20,.24,lato));
    float braccio=vestito?0.:smoothstep(.14,.28,lato)*smoothstep(1.10,1.18,p.y)*(1.-testa);
    return testa*((p-vec3(0.,1.521,-.0104))*${(PROPORZIONI.testa-1).toFixed(3)}-vec3(0.,0.,${PROPORZIONI.indietro.toFixed(3)}))+vec3(sign(p.x)*braccio*metriSpalle(spalle),0.,0.);
  }`;
let atletaPanchina;
export function caricaAtletaPanchina() {
  atletaPanchina ??= Promise.all([
    new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'modelli/panchina-atleta.glb?anatomia=1'),
    caricaTrameVolto(),
  ]).then(([atleta])=>atleta).catch(errore=>{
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
  const cavita=cavitaAtleta(g);
  const anatomia=new THREE.Int16BufferAttribute(new Int16Array(at.position.count*4),4,true);
  for(let i=0;i<at.position.count;i++)
    anatomia.setXYZW(i,at._riposo.getX(i),at._riposo.getY(i),at._riposo.getZ(i),cavita.getX(i));
  g.setAttribute('riposoCavita',anatomia);
  for(const [key,pose] of Object.entries(src.morphAttributes))g.morphAttributes[key]=pose.map(attributoFloat);
  g.morphTargetsRelative=src.morphTargetsRelative;
  const count=at.position.count;
  const zona=new THREE.Float32BufferAttribute(new Float32Array(count*4),4);
  const disegno=new THREE.Float32BufferAttribute(new Float32Array(count*4),4);
  const volto=new THREE.Float32BufferAttribute(new Float32Array(count*2),2);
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
      volto.setXY(i,at._bocca.getX(i),quota);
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
    const corpo=mergeGeometries([superficie(giocatore,false),ciocchePanchina(giocatore,dettaglio==='lontana')]);
    // Stesso atleta dalla calotta ai piedi e stessi morph. Si aggiunge solo
    // il tessuto (cintura, maniche e bavero) dopo l'ultimo indice del corpo.
    modelli[dettaglio]={
      costume:corpo,accappatoio:mergeGeometries([corpo,superficie(veste,true)]),
      testa:giocatore.userData.basiForma.map(p=>p[0]),
      busto:giocatore.userData.basiForma.map(p=>p[1]),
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
    const tonoNumero=istanza(),tratti=istanza(),forma=istanza(),irideMassa=istanza();
    g.setAttribute('formaPanca',forma);g.setAttribute('irideMassa',irideMassa);
    g.setAttribute('tonoNumero',tonoNumero);g.setAttribute('trattiPanca',tratti);
    const tessuto={value:new THREE.Color()},stemma={value:new THREE.Vector4()};
    const slip={value:new THREE.Vector4()},pannello={value:new THREE.Vector2(-1,-1)};
    const calotta={value:new THREE.Color()},inchiostro={value:new THREE.Color()};
    const stoffa=modelli[dettaglio].stoffa;
    const basiViso=new Float32Array(5*9),basiBusto=new Float32Array(5*9);
    const ciocche=new Float32Array(5), tatuaggi=new Float32Array(5);
    const sopracciglia=new Float32Array(5*2), tinteSopracciglia=new Float32Array(5*3), fisici=new Float32Array(5*3);
    // Le sei orientazioni sono note. Si interpolano una volta per riserva e
    // per fotogramma, così anche nel primo piano ogni vertice usa solo due basi.
    function orienta(i,pesi){
      function scrivi(dest,sorgente){
        const seduto=sorgente[0],offset=9*i;
        dest.set(seduto,offset);
        for(let f=0;f<pesi.length;f++){
          if(!pesi[f])continue;
          const posa=sorgente[f+1];
          for(let k=0;k<9;k++)dest[offset+k]+=(posa[k]-seduto[k])*pesi[f];
        }
      }
      scrivi(basiViso,modelli[dettaglio].testa);scrivi(basiBusto,modelli[dettaglio].busto);
    }
    const materiale=new THREE.MeshStandardMaterial({map:stoffa.map,roughness:.72,side:THREE.DoubleSide});
    if(abito==='accappatoio'){
      materiale.normalMap=stoffa.normalMap;materiale.normalScale.copy(stoffa.normalScale);
      materiale.roughnessMap=stoffa.roughnessMap;
    }
    materiale.onBeforeCompile=sh=>{
      preparaTatuaggi();
      Object.assign(sh.uniforms,{
        basiViso:{value:basiViso},basiBusto:{value:basiBusto},ciocchePanca:{value:ciocche}, tatuaggiPanca:{value:tatuaggi}, uAtlanteTatuaggi:atlanteTatuaggi,
        trattiSopracciglia:{value:sopracciglia},tinteSopracciglia:{value:tinteSopracciglia},fisici:{value:fisici},
        uAtlanteBarba,uAtlanteSopracciglia,
        tessutoPanca:tessuto,toppaPanca:stemma,slipPanca:slip,pannelloPanca:pannello,bandierePanca:{value:bandiere},atletaPanca:{value:modelli[dettaglio].pelle},
        rugositaVeste:{value:stoffa.roughness},manicheLunghe:{value:abito==='accappatoio'},
        numeriPanca:{value:numeri},calottaPanca:calotta,testoPanca:inchiostro,
        calottaPortierePanca:{value:new THREE.Color(0xd62828)}
      });
      sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
        attribute vec4 zonaPanca, disegnoPanca, tonoNumero, trattiPanca;
        attribute vec4 formaPanca, irideMassa, riposoCavita;
        attribute vec2 voltoPanca; uniform vec2 trattiSopracciglia[5];
        uniform vec3 tinteSopracciglia[5],fisici[5];
        uniform mat3 basiViso[5], basiBusto[5]; uniform float ciocchePanca[5], tatuaggiPanca[5]; uniform bool manicheLunghe;
        varying float vTatuaggio; varying vec3 vRiposo, vIride; varying vec4 vTintaDefinizione;
        ${formaAtletaGLSL}
        ${vestibilitaAccappatoio}
        ${proporzioniPanca}
        varying vec4 vZona, vDisegno, vGiocatore, vTratti;
        varying vec4 vVolto;
        varying float vCavita;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>
        vZona=zonaPanca; vDisegno=disegnoPanca; vGiocatore=tonoNumero; vTratti=trattiPanca; vVolto=vec4(trattiSopracciglia[gl_InstanceID],voltoPanca); vCavita=riposoCavita.w;
        vTatuaggio=tatuaggiPanca[gl_InstanceID]; vRiposo=riposoCavita.xyz*2.; vIride=irideMassa.rgb;
        vec4 trattiForma=formaPanca;
        if(zonaPanca.w<-.5)trattiForma.xyz=vec3(0.);
        vec3 fisico=fisici[gl_InstanceID];
        vTintaDefinizione=vec4(tinteSopracciglia[gl_InstanceID],fisico.z);
        if(zonaPanca.w<-.5)fisico.z=0.;
        vec3 delta=scartoFormaAtleta(vRiposo,trattiForma)+scartoFisicoAtleta(vRiposo,fisico);
        vec3 coscia=scartoCosciaAtleta(vRiposo,fisico,zonaPanca.w<-.5);
        if(zonaPanca.w<-.5)delta+=agioAccappatoio(vRiposo,irideMassa.w)+coscia;
        else{
          delta+=proporzioniPanca(vRiposo,manicheLunghe,formaPanca.w);
          // Nella posa seduta la superficie anteriore del quadricipite è
          // rivolta in alto. Il suo spessore segue la normale della posa.
          delta.x+=coscia.x;
          float asseZ=-.020+.007*smoothstep(.53,.84,vRiposo.y);
          transformed.yz+=coscia.z*sign(vRiposo.z-asseZ)*objectNormal.yz;
          // Le braccia posate si stringono lungo la normale di quanto si stringono, attorno all'asse, quelle degli atleti in vasca (v2.70).
          if(!manicheLunghe && vRiposo.y>1.2 && vRiposo.y<1.55)
            transformed+=objectNormal*inversesqrt(max(dot(objectNormal,objectNormal),.00001))*(spessoreBraccio(abs(vRiposo.x))-1.)*length(vRiposo.yz-vec2(1.381,-.058));
          // Lo stesso per le gambe (v2.71), attorno alla retta che unisce anca, ginocchio e caviglia; al cavallo, dove si toccano, restano com'erano.
          if(vRiposo.y<.86 && abs(vRiposo.x)<.3){
            vec2 asseGamba=vec2(mix(.150,.098,smoothstep(.30,.80,vRiposo.y)),mix(-.066,-.008,smoothstep(.36,.58,vRiposo.y)));
            transformed+=objectNormal*inversesqrt(max(dot(objectNormal,objectNormal),.00001))*(spessoreGamba(vRiposo.y)-1.)
              *length(vec2(abs(vRiposo.x),vRiposo.z)-asseGamba)*smoothstep(.0,.03,abs(vRiposo.x));
          }
        }
        transformed+=mix(basiBusto[gl_InstanceID]*delta,basiViso[gl_InstanceID]*delta,smoothstep(1.47,1.50,vRiposo.y));
        if(zonaPanca.z>1.5){
          float accorcia=ciocchePanca[gl_InstanceID]<1.5 ? 1. : (manicheLunghe ? .43 : 0.);
          transformed+=basiViso[gl_InstanceID]*disegnoPanca.xyz*accorcia;
        }
        if(zonaPanca.w>=-.5){
          float massa=(1.-smoothstep(1.36,1.44,vRiposo.y))*smoothstep(.08,.22,vRiposo.y)*(1.-smoothstep(.55,.70,abs(vRiposo.x)));
          transformed+=objectNormal*inversesqrt(max(dot(objectNormal,objectNormal),.00001))*irideMassa.w*massa;
        }`).replace('#include <project_vertex>',`#include <project_vertex>
          if(zonaPanca.z>1.5 && ciocchePanca[gl_InstanceID]<.5)gl_Position=vec4(2.,2.,2.,1.);`);
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
        uniform vec3 tessutoPanca, calottaPanca, calottaPortierePanca, testoPanca;
        varying float vTatuaggio; varying vec3 vRiposo, vIride; varying vec4 vTintaDefinizione;
        uniform vec4 toppaPanca, slipPanca; uniform vec2 pannelloPanca;
        uniform float rugositaVeste; uniform bool manicheLunghe;
        uniform sampler2D bandierePanca, atletaPanca, numeriPanca;
        varying vec4 vZona, vDisegno, vGiocatore, vTratti;
        varying vec4 vVolto;
        varying float vCavita;
        ${superficiePelle}
        ${tatuaggioGLSL}
        ${luceCapelli}
        ${orloCostume}
        ${bordoCalotta}
        ${tessutoCalottaSquadra}
        bool inToppa(vec2 uv) { return all(greaterThanEqual(uv,vec2(0.))) && all(lessThanEqual(uv,vec2(1.))); }
        vec3 bandiera(vec2 uv) { return texture2D(bandierePanca,toppaPanca.xy+clamp(uv,0.,1.)*toppaPanca.zw).rgb; }`)
        .replace('#include <map_fragment>',`
          // Il corpo rimane completo anche nel lotto vestito, ma sul gomito il
          // lato nascosto della pelle non deve bucare la spugna alla piega.
          float braccio=abs(vRiposo.x+.004);
          if(manicheLunghe && vZona.w>=-.5 && braccio>.17 && braccio<.61 &&
             vRiposo.y>1.23 && vRiposo.y<1.53)discard;
          float rugositaAtleta=.51+.07*vCavita,arcata=0.,rilievo=0.,pelleVisibile=0.;
          if(vZona.z>1.5){
            diffuseColor.rgb=capelliBagnati(vTratti.rgb,vMapUv);
            rugositaAtleta=.36;
          }else if(vZona.w<-.5){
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
            // Lo stesso atlante del giocatore in acqua conserva la conchiglia bianca.
            float blu=smoothstep(.04,.19,(c.b-max(.97*c.g,.95*c.r))/max(.02,c.b));
            float numero=smoothstep(.15,.4,vZona.w);
            float ombra=mix(1.,clamp(lum/.13,.30,1.6),blu*(1.-numero));
            float tessuto=coperturaCostume(c,vVolto.w);
            vec2 calotta=superficiCalotta(c,vRiposo);
            float cuffia=calotta.x;
            if(tessuto>0.) {
              vec2 inizio=mix(slipPanca.zw,slipPanca.xy,step(-.015,vRiposo.z));
              vec3 slip=texture2D(bandierePanca,inizio+clamp(vDisegno.xy,0.,1.)*toppaPanca.zw).rgb;
              c=mix(c*vGiocatore.rgb,slip*mix(1.,ombra,.24)*(1.-.22*vCavita),tessuto);
            }else if(vVolto.w>1.47 && cuffia>.015){
              bool portiere=vGiocatore.w<0.;
              vec3 tinta=portiere?calottaPortierePanca:pannelloCalotta(calottaPanca,bandierePanca,pannelloPanca,toppaPanca.zw,vRiposo);
              tinta*=ombra*(1.-.17*vCavita);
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
            }else if(vZona.z<.5 && calotta.y<.5){
              float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));
              float pelle=smoothstep(.25,.45,(mx-mn)/max(mx,.001));
              pelleVisibile=pelle;
              c=pigmentoMuscoliAtleta(c,vRiposo,vTintaDefinizione.w);
              c=mix(c,pelleAtleta(c,vGiocatore.rgb,vCavita),pelle);
              float trattiPelo=floor(vTratti.w+.5);
              c=inchiostroAtleta(c,vRiposo,pelle,vTatuaggio);
              c=peliCorpoAtleta(c,vTratti.rgb,floor(trattiPelo/8.),vRiposo,pelle);
              if(vRiposo.z>.047){
                vec4 iride=irideAtleta(c,coordinateIride(abs(vRiposo.x+.0045),vVolto.w),vIride);
                c=iride.rgb;
                rugositaAtleta=mix(rugositaAtleta,.28,iride.a);
              }
              rilievo=pelle*altezzaMuscoliAtleta(vRiposo,vCavita,lum,vTintaDefinizione.w);
              arcata=superficieArcata(vRiposo);
              rugositaAtleta=mix(rugositaAtleta,.76,arcata);
              c=sopraccigliaAtleta(c,vRiposo,vGiocatore.rgb,vCavita,vTintaDefinizione.rgb,vVolto.xy);
              vec4 barba=barbaAtleta(c,vTratti.rgb,mod(trattiPelo,8.),vRiposo,pelle);
              c=barba.rgb;
              rugositaAtleta=mix(rugositaAtleta,.72,barba.a);
            }else rugositaAtleta=.36;
            if(vVolto.z>1.5)c=vec3(.79,.76,.69)*(1.-.15*vCavita);
            else if(vVolto.z>.5)c=vec3(.55,.17,.16)*mix(.392,1.,clamp((vVolto.z-1.)/.4,0.,1.));
            diffuseColor.rgb=c;
          }`)
        .replace('#include <normal_fragment_maps>',`
          if(vZona.w<-.5){
            #include <normal_fragment_maps>
          }else{
            normal=normaleSopracciglia(normal,vRiposo,-vViewPosition,arcata);
            if(pelleVisibile>.001)normal=normaleMuscoliAtleta(normal,vRiposo,-vViewPosition,vTintaDefinizione.w);
            normal=normaleDettaglioAtleta(normal,-vViewPosition,rilievo);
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
    materiale.customProgramCacheKey=()=> 'divisa-panchina-10';
    const mesh=new THREE.InstancedMesh(g,materiale,5);
    mesh.name=nome;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // La larghezza della texture per istanza viene fissata al primo setMorphAt.
    const posa={morphTargetInfluences:[0,0,0,0,0]};
    mesh.setMorphAt(0,posa);mesh.count=0;mesh.visible=false;
    root.add(mesh);
    return {mesh,tonoNumero,tratti,forma,irideMassa,sopracciglia,tinteSopracciglia,ciocche,fisici,tatuaggi,posa,orienta,tessuto,stemma,slip,pannello,calotta,inchiostro,tri:g.index.count/3,
      abito,dettaglio,atleti:new Array(5),posti:new Uint8Array(5)};
  }
  return lotto;
}
