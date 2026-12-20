import * as THREE from 'three';
import { TONI_PELLE } from '../aspetto.js';

// Le sei scocche di ogni panchina sono sul bordo lontano. Il posto interno
// all'estremità ospita gli asciugamani della squadra.
export const PANCA = Object.freeze({ centroX:9.6, zDalBordo:1.8, suolo:.312, passo:.82, posti:6 });
export const xSedia = (lato, i) => lato * PANCA.centroX + (i - 2.5) * PANCA.passo;

const sedieSinistra=[0,1,2,3,4], sedieDestra=[5,4,3,2,1];
const robustezza={snello:.96,atletico:1,robusto:1.04};
// Fattori in luce lineare rispetto al castano del modello Rodin. Le ciocche,
// le sopracciglia e la loro trama restano quelle dell'atleta originale.
const riflessiCapelli={
  nero:[.36,.40,.48],castano_scuro:[.65,.71,.78],castano:[1,1,1],castano_chiaro:[1.65,1.63,1.48],
  biondo_scuro:[2.15,2.52,1.88],biondo:[3.25,4.2,3.0],rosso:[2.2,1.18,.74],grigio:[1.5,2.35,2.75]
};

// Al cambio resta libero il posto del riservista già sceso in acqua. Gli
// altri compagni mantengono la sedia anche se cambia l'ordine nella rosa.
export function aggiornaSeduti(posti, squadra, comparsa) {
  const disponibile = g => g && !g.inAcqua && !g.fuori && squadra.rosa.includes(g)
    && g !== squadra.cambio?.entra && !(comparsa?.visibile && comparsa.num === g.num);
  for (let i=0;i<posti.length;i++) if (!disponibile(posti[i])) posti[i]=null;
  for (const g of squadra.rosa) {
    const vuoto=posti.indexOf(null);
    if (vuoto<0) break;
    if (disponibile(g) && !posti.includes(g)) posti[vuoto]=g;
  }
}

const morbida = x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); };

// L'ultimo compagno resta seduto. Il primo si leva e alza un pugno,
// gli altri applaudono a tempi diversi. Le tre forme vengono dal medesimo GLB.
export function pesiReazione(tempo, posto, intensa, inUscita, pesi) {
  const ritardi=[.28,.09,.46,.32,.72];
  const fase=tempo-ritardi[posto];
  const ampiezza=intensa?(posto===4?.09:1):(posto===1?.7:.06);
  const salita=morbida(fase/.57)*ampiezza*(inUscita?1-morbida((tempo-2.0)/.68):1);
  const pugno=posto===1?morbida((fase-.12)/.5):0;
  // Due mani aperte prima del primo contatto, poi un ritorno morbido.
  const applauso=posto===1||posto===4?0:
    morbida((fase-.36)/.3)*(.5-.5*Math.cos(Math.max(0,fase-.36)*(10.6+.7*posto)));
  pesi[0]=salita*(1-pugno-applauso);
  pesi[1]=salita*applauso;
  pesi[2]=salita*pugno;
}

function lotto(scene, modello, nome, atlante) {
  const g=modello.geometry.clone();
  // Il secondo canale UV del GLB conserva le coordinate del petto in metri
  // anche quando il braccio si alza. Il resto del corpo ha UV fuori dalla toppa.
  g.setAttribute('petto',g.getAttribute('uv1'));
  const toni=new THREE.InstancedBufferAttribute(new Float32Array(5*3).fill(1),3);
  g.setAttribute('tonoPelle',toni.setUsage(THREE.DynamicDrawUsage));
  const capelli=toni.clone();g.setAttribute('tonoCapelli',capelli);
  const materiale=modello.material.clone();
  const tessuto={value:new THREE.Color()}, stemma={value:new THREE.Vector4()};
  materiale.onBeforeCompile=sh=>{
    sh.uniforms.tessutoPanca=tessuto;
    sh.uniforms.toppaPanca=stemma;
    sh.uniforms.bandierePanca={value:atlante};
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
      attribute float _tessuto; attribute vec3 tonoPelle; attribute vec3 tonoCapelli; attribute vec2 petto;
      varying float vTessuto; varying vec3 vTono; varying vec2 vPetto; varying vec4 vCapelli;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      vTessuto=_tessuto; vTono=tonoPelle; vPetto=petto;
      vCapelli=vec4(tonoCapelli,smoothstep(1.34,1.48,position.y)*(1.-_tessuto));`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
      uniform vec3 tessutoPanca; uniform sampler2D bandierePanca; uniform vec4 toppaPanca;
      varying float vTessuto; varying vec3 vTono; varying vec2 vPetto; varying vec4 vCapelli;`)
      .replace('#include <map_fragment>',`#include <map_fragment>
      vec3 originale=diffuseColor.rgb;
      float luce=dot(originale,vec3(.2126,.7152,.0722));
      float ciocca=vCapelli.a*(1.-smoothstep(.055,.15,luce));
      diffuseColor.rgb *= mix(mix(vTono,tessutoPanca,vTessuto),vCapelli.rgb,ciocca);
      vec2 uvToppa=(vPetto-vec2(.105,1.31))/vec2(.105,.068)+.5;
      if(vTessuto>.7 && all(greaterThan(uvToppa,vec2(0.))) && all(lessThan(uvToppa,vec2(1.)))){
        diffuseColor.rgb=texture2D(bandierePanca,toppaPanca.xy+uvToppa*toppaPanca.zw).rgb
          * (.48+.52*min(1.,dot(originale,vec3(.2126,.7152,.0722))));
      }`);
  };
  materiale.customProgramCacheKey=()=> 'accappatoio-nazionale-1';
  const mesh=new THREE.InstancedMesh(g,materiale,5);
  mesh.name=nome;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // Three dimensiona la texture dei morph con il count corrente.
  const posa={morphTargetInfluences:new Array(g.morphAttributes.position.length).fill(0)};
  mesh.setMorphAt(0,posa);mesh.count=0;mesh.visible=false;
  scene.add(mesh);
  const forme=['in_piedi','battimani','esulta'].map(k=>modello.morphTargetDictionary[k]);
  return {mesh,toni,capelli,posa,forme,tessuto,stemma,tri:g.index.count/3};
}

const sfera=new THREE.Sphere(new THREE.Vector3(),1.18), frustum=new THREE.Frustum(), vp=new THREE.Matrix4();
const trasformazione=new THREE.Object3D(), pesi=[0,0,0];
export function creaPanchine(scene, glb, atlante, semiVascaZ) {
  const root=new THREE.Group();root.name='Panchine delle nazionali';root.userData.panchina3D=true;scene.add(root);
  const z=-semiVascaZ-PANCA.zDalBordo;
  const gruppi=[0,1].map(idx=>({
    posti:new Array(5).fill(null),
    lontana:lotto(root,glb.scene.getObjectByName('riserva_lontana'),'Riserve '+idx+' campo',atlante),
    vicina:lotto(root,glb.scene.getObjectByName('riserva_vicina'),'Riserve '+idx+' primo piano',atlante)
  }));
  let evento=null, tempo=0, taglio=null, costo={chiamate:0,triangoli:0};

  function leggi(t,comparse) {
    const gruppo=gruppi[t.idx];
    if(!t.rosa){gruppo.posti.fill(null);return;}
    aggiornaSeduti(gruppo.posti,t,comparse[t.idx]);
  }
  function gol(t,contesto,totale,periodo,comparse) {
    leggi(t,comparse);
    evento={squadra:t,dir:t.dir,codice:t.short,rosa:t.rosa,totale,periodo,da:tempo,
      intensa:contesto==='pareggio'||contesto==='decisivo',posti:gruppi[t.idx].posti.slice()};
  }
  function reazione(info) {
    if(!evento||!evento.intensa||evento.rosa!==evento.squadra.rosa||
      evento.totale!==info.numeroGol||evento.codice!==info.squadra||evento.dir!==info.dir||
      evento.periodo!==info.periodo||!evento.posti.some(Boolean)) return null;
    return evento;
  }
  function prepara(camera,altezza,base,squadre,comparse,inReplay,attiva) {
    for(const g of gruppi)for(const l of [g.lontana,g.vicina]){l.mesh.count=0;l.mesh.visible=false;}
    costo={chiamate:0,triangoli:0};
    if(!attiva) return costo;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    // Le riserve usano una parte del margine; il pubblico calcola il proprio LOD
    // sul totale aggiornato. In un campo lontano i volti non occupano abbastanza pixel.
    const margine=Math.max(0,149500-base.triangoli), massimeChiamate=98-base.chiamate-13;
    for(const t of squadre) {
      leggi(t,comparse);
      if(!t.rosa||!t.profiloCostume)continue;
      const gruppo=gruppi[t.idx],ripresa=taglio?.evento.squadra===t;
      const persone=ripresa?taglio.evento.posti:gruppo.posti;
      const lato=-(ripresa?taglio.evento.dir:t.dir),sedie=lato<0?sedieSinistra:sedieDestra;
      const squadraEsulta=evento?.squadra===t&&evento.rosa===t.rosa;
      const eta=ripresa?taglio.secondi:(!inReplay&&squadraEsulta?tempo-evento.da:-1);
      const intensa=ripresa?taglio.evento.intensa:evento?.intensa;
      for(let i=0;i<persone.length;i++){
        const g=persone[i];if(!g)continue;
        const x=xSedia(lato,sedie[i]),scala=g.profilo?.heightScale??1;
        sfera.center.set(x,PANCA.suolo+1.04,z+.05);
        if(!frustum.intersectsSphere(sfera))continue;
        const metri=Math.max(.5,sfera.center.distanceTo(camera.position));
        const px=altezza/(metri*Math.tan(camera.fov*Math.PI/360));
        let l=(ripresa||px>95)?gruppo.vicina:gruppo.lontana;
        if(costo.triangoli+l.tri>margine)l=gruppo.lontana;
        if(costo.triangoli+l.tri>margine||(!l.mesh.count&&costo.chiamate>=massimeChiamate))continue;
        if(!l.mesh.count){
          costo.chiamate++;
          // Per il Settebello la divisa di rappresentanza è azzurra.
          l.tessuto.value.setHex(t.short==='ITA'?0x1374bd:t.costume);
          l.stemma.value.fromArray(t.profiloCostume.rettangolo);
        }
        costo.triangoli+=l.tri;
        const n=l.mesh.count++;
        trasformazione.position.set(x,PANCA.suolo+.51*(1-scala),z+.04);
        pesiReazione(eta,i,intensa,!ripresa,pesi);
        const inPiedi=pesi[0]+pesi[1]+pesi[2],versoPorta=-lato;
        // I compagni seguono il campo. Chi si alza per primo guarda verso la
        // porta del gol; chi gli siede accanto si gira un po' verso di lui.
        const sguardo=versoPorta*(.17+.035*((g.num??i)%5));
        const reazione=versoPorta*[.52,.68,-.08,.38,.18][i];
        trasformazione.rotation.y=sguardo+(reazione-sguardo)*inPiedi;
        const larghezza=scala*(robustezza[g.profilo?.bodyBuild]??1);
        trasformazione.scale.set(larghezza,scala,larghezza);trasformazione.updateMatrix();
        l.mesh.setMatrixAt(n,trasformazione.matrix);
        const colore=TONI_PELLE[g.profilo?.skinTone]||TONI_PELLE[1];l.toni.setXYZ(n,...colore);
        l.capelli.setXYZ(n,...(riflessiCapelli[g.profilo?.hairColor]||riflessiCapelli.castano));
        for(let j=0;j<3;j++)l.posa.morphTargetInfluences[l.forme[j]]=pesi[j];
        l.mesh.setMorphAt(n,l.posa);
      }
    }
    for(const g of gruppi)for(const l of [g.lontana,g.vicina])if(l.mesh.count){
      l.mesh.visible=true;l.mesh.instanceMatrix.needsUpdate=l.toni.needsUpdate=l.capelli.needsUpdate=l.mesh.morphTexture.needsUpdate=true;
    }
    return costo;
  }
  return {prepara,gol,reazione,z,aggiorna:dt=>{tempo+=dt;},impostaTaglio:valore=>{taglio=valore;},
    diagnosi:()=>({...costo,squadra:taglio?.evento.codice||null,posti:gruppi.map(g=>g.posti.map(p=>p?.id??null))})};
}
