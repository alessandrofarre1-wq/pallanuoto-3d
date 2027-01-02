// Corpo dei giocatori: modello con scheletro mosso interamente da noi, osso per osso (nessuna animazione registrata).
// pose.js decide dove stanno le giunture (bacino, petto, spalle, gomiti, mani, ginocchia, piedi); qui le si applica
// alle ossa di un modello qualsiasi descritto in modelli/*.js, e si aggiungono le gambe a bicicletta.
import { raggioVistaPalla } from './dimensioni-palla.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as clonaConScheletro } from 'three/addons/utils/SkeletonUtils.js';
import FUMETTO from './modelli/pallanuotista.js';
import riservaIndici from './modelli/riserva-indici.json';
import campoIndici from './modelli/campo-indici.json';
import lontanoIndici from './modelli/lontano-indici.json';
import { aggiornaDa, quatMondo, SCORCIATOIE } from './ossa-mondo.js';
import { sottAcqua } from './sottacqua.js';
import { preparaViso } from './espressioni.js';
import { caricaTrameVolto, uAtlanteBarba, uAtlanteSopracciglia } from './trame-volto.js';
import { preparaTatuaggi, atlanteTatuaggi, codiceTatuaggio, tatuaggioGLSL } from './tatuaggi-atleta.js';
import { assottigliaBraccia, assottigliaGambe, formaAtletaGLSL, PROPORZIONI, spalleDelGiocatore } from './forma-atleta.js';
import { preparaLuceGomito } from './gomito-atleta.js';
import { PELLE_SCHEDA, pelleShader, tavoleDaScheletro, vestiScheletro } from './pelle-atleta.js';
import { ordinaOssa, preparaOssa } from './ossa-vere.js';
import { preparaMani } from './mani.js';
import { limiteBacinoTiro, preparaTiroRegistrato } from './tiro-plask-vista.js';
import { preparaEsultanzaRegistrata } from './esultanza-registrata.js';
import { preparaPortiereVideo } from './portiere-video.js';
import { preparaPallaVideo } from './palla-video.js';
import { preparaDuello } from './duello-video.js';
import { valoriDisegno } from '../aspetto.js';
import { aggiornaStileCiocche, geometrieNumeroECiocche, numeroECiocche } from './ciocche-atleta.js';
import { atlanteCostumi, profiloCostume } from './costumi.js';
import { applicaDivisa, tessutoCalottaSquadra } from './stampe-divise.js';
import { bordoCalotta, cavitaAtleta, orloCostume, superficiePelle } from './rilievo-atleta.js';
import { SENZA } from '../misura.js';

const SPALLE=0.40;                       // distanza tra le spalle nel sistema di pose.js: da qui si ricava la scala del modello
const inAttesa=[];
export let modelloPronto=false;
// Il corpo di tutti i giocatori è il pallanuotista del concept (modelli/pallanuotista.glb): un solo modello, ricolorato per
// squadra, numero e tono della pelle. Se non si carica restano i manichini semplici di modello.js.
let baseF=null;
// v2.91: chi ha il renderer (main.js) dice come provare la pelle sulla scheda grafica vera (pelle-prova.js). Succede una volta sola, con il primo corpo
// creato e prima che sia disegnato: se la scheda sbaglia il conto, tutti i corpi nascono già con il disegno semplice
let provaScheda=null;
export function provaPrimaDiDisegnare(f){ provaScheda=f; }
export const caricamentoCorpo=new GLTFLoader().loadAsync(FUMETTO.url).then(async g=>{
  await caricaTrameVolto();
  preparaFumetto(g.scene);
  for(const f of inAttesa) f();
  inAttesa.length=0; modelloPronto=true; return true;
}).catch(e=>{ console.error('Modello dei giocatori non caricato: restano i manichini semplici',e); return false; });
// pelle: cinque toni (moltiplicano il colore dell'immagine solo sulla pelle), scelti dal giocatore
const TONI=[[1,1,1],[1.04,0.96,0.9],[0.86,0.72,0.6],[0.62,0.47,0.36],[0.42,0.3,0.23]].map(t=>new THREE.Vector3(...t));
function preparaFumetto(scena){
  let maglia=null; scena.traverse(o=>{ if(o.isSkinnedMesh) maglia=o; });
  scena.updateMatrixWorld(true);
  const a=new THREE.Vector3(), b=new THREE.Vector3();
  scena.getObjectByName(FUMETTO.ossa.bracD).getWorldPosition(a); scena.getObjectByName(FUMETTO.ossa.bracS).getWorldPosition(b);
  // numero sui due lati della cuffia: un pezzetto di superficie che segue la forma vera della cuffia (trovata tirando dei raggi
  // sul modello in posa di riposo), staccato di 3 mm, nel sistema dell'osso della testa. Un solo oggetto per i due lati.
  const testa=scena.getObjectByName(FUMETTO.ossa.testa), invTesta=testa.matrixWorld.clone().invert();
  const rif=new THREE.Mesh(maglia.geometry.clone().applyMatrix4(maglia.matrixWorld)), ray=new THREE.Raycaster();
  // Sette suddivisioni bastano per la piccola decal curva:60 triangoli in meno
  // per atleta, senza toccare il corpoGLB o la texture del numero (né il viso).
  const Q=FUMETTO.cuffia, c=new THREE.Vector3(...Q.centro), N=7, P=[], U=[], I=[];
  for(const segno of [1,-1]){
    const d=new THREE.Vector3(Q.lato[0]*segno,Q.lato[1],Q.lato[2]).normalize(), t1=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),d).normalize(), t2=new THREE.Vector3().crossVectors(d,t1);
    const o0=P.length/3;
    for(let j=0;j<=N;j++) for(let i=0;i<=N;i++){
      const u=i/N-0.5, v=j/N-0.5, dir=d.clone().addScaledVector(t1,u*Q.larghezza).addScaledVector(t2,v*Q.altezza).normalize();
      ray.set(c.clone().addScaledVector(dir,0.6),dir.clone().negate()); const h=ray.intersectObject(rif)[0];
      const p=h ? h.point.addScaledVector(h.face.normal,0.003) : c.clone().addScaledVector(dir,0.15);
      p.applyMatrix4(invTesta); P.push(p.x,p.y,p.z); U.push(i/N,j/N);
    }
    for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const k=o0+j*(N+1)+i; I.push(k,k+1,k+N+1, k+1,k+N+2,k+N+1); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals();
  if(maglia.geometry.attributes.position.count!==riservaIndici.vertici || maglia.geometry.index.count/3!==riservaIndici.triangoliOriginali) throw new Error('Rigenerare gli indici della riserva per il nuovo modello');
  assottigliaGambe(assottigliaBraccia(maglia.geometry));
  maglia.geometry.setAttribute('cavitaAtleta',cavitaAtleta(maglia.geometry));
  const geometriaRiserva=maglia.geometry.clone(); geometriaRiserva.setIndex(riservaIndici.indici);
  // v2.96: chi è in campo, quando è piccolo sullo schermo, si disegna con una lista più corta di triangoli (testa, mani e gambe alleggerite:
  // strumenti/campo-leggero.mjs). Stessi punti, ossa e trame; la sceglie dettaglio-giocatori.js, mai nei replay e da vicino
  if(maglia.geometry.attributes.position.count!==campoIndici.vertici || maglia.geometry.index.count/3!==campoIndici.triangoliOriginali) throw new Error('Rigenerare gli indici del corpo leggero di campo per il nuovo modello (npm run campo-leggero)');
  const geometriaCampo=maglia.geometry.clone(); geometriaCampo.setIndex(campoIndici.indici);
  // v2.97: chi è lontano (vista TV e Arena: il viso è alto pochi puntini) usa gli stessi punti, ma senza le forme del viso: le espressioni
  // non si calcolano (18 forme, fino a 8 accese insieme su ogni punto del corpo). A media distanza restano (geometriaCampo).
  // v2.99: e con la lista corta (modelli/lontano-indici.json, strumenti/campo-leggero.mjs): 2.465 triangoli invece di 4.243, tutto il corpo
  // insieme, con un errore fino a un centimetro e mezzo, meno di un puntino a quella distanza. Sul telefono di Ale (tabella della prova dei
  // tempi, 2/1) toglie 2,7 millesimi a ogni immagine
  if(lontanoIndici.vertici!==campoIndici.vertici || lontanoIndici.triangoliOriginali!==campoIndici.triangoliOriginali) throw new Error('Rigenerare la lista corta di chi è lontano per il nuovo modello (npm run campo-leggero)');
  const geometriaLontana=new THREE.BufferGeometry();
  for(const [nome,dato] of Object.entries(geometriaCampo.attributes)) geometriaLontana.setAttribute(nome,dato);
  geometriaLontana.setIndex(lontanoIndici.indici);
  const indiciBraccia={};
  for(const giunto of ['bracS','avamS','bracD','avamD']){
    const nome=FUMETTO.ossa[giunto],indice=maglia.skeleton.bones.findIndex(osso=>osso.name===nome);
    if(indice<0)throw new Error('Osso del braccio assente nel GLB: '+nome);
    indiciBraccia[giunto]=indice;
  }
  // v2.85: la pelle attaccata alle ossa (pelle-atleta.js); le tavole vengono dallo scheletro a riposo, prima di allargare le spalle
  baseF={ scena, geometriaRiserva, geometriaCampo, geometriaLontana, indiciBraccia, pelle:tavoleDaScheletro(maglia.skeleton,maglia.bindMatrix), scala:SPALLE/a.distanceTo(b)*FUMETTO.proporzione, materiale:maglia.material,
    numeri:geometrieNumeroECiocche(g,invTesta) };
  proporziona(scena);
}
function proporziona(scena){
  const sposta=(nome,x,z)=>{ const o=scena.getObjectByName(FUMETTO.ossa[nome]),p=new THREE.Vector3();scena.updateMatrixWorld(true);o.getWorldPosition(p);p.x+=x;p.z+=z;if(x)o.userData.sottoVeste=o.position.toArray();o.position.copy(o.parent.worldToLocal(p));return o; };
  sposta('testa',0,-PROPORZIONI.indietro).scale.setScalar(PROPORZIONI.testa);
  for(const nome of ['bracD','bracS']) sposta(nome,Math.sign(scena.getObjectByName(FUMETTO.ossa[nome]).getWorldPosition(new THREE.Vector3()).x)*PROPORZIONI.spalle,0);
  scena.updateMatrixWorld(true);
}
function numeroCuffia(tex,num,colore){
  const c=tex.image, x=c.getContext('2d'); x.clearRect(0,0,c.width,c.height);
  x.font=`900 ${Math.round(c.height*(String(num).length>1?0.62:0.8))}px sans-serif`; x.textAlign='center'; x.textBaseline='middle';
  x.lineWidth=c.height*0.05; x.strokeStyle='rgba(0,0,0,0.25)'; x.strokeText(String(num),c.width/2,c.height*0.54);
  x.fillStyle=colore; x.fillText(String(num),c.width/2,c.height*0.54); tex.needsUpdate=true;
  tex.userData.disegno=`${num}|${colore}`;      // il replay riusa la copia di un numero già visto (grafica/replay.js)
}
function attaccaFumetto(R,colori,num,seme){
  const radice=clonaConScheletro(baseF.scena);
  radice.scale.setScalar(baseF.scala); radice.rotation.y=Math.PI/2;      // il modello guarda +Z, il giocatore +X
  const K={ radice, scala:baseF.scala, pelle:baseF.pelle, ossa:{}, riposo:{}, azzera:[], schiena:[], fase:seme*1.7, num:-1, colori };
  // colori per giocatore: il blu dell'immagine diventa il colore di cuffia e costume (con le sue luci e ombre); il 7 dipinto
  // viene coperto; la pelle prende il tono del giocatore. Stesso programma per tutti (cambia solo il valore dei colori).
  const mat=new THREE.MeshPhysicalMaterial({
    map:baseF.materiale.map, normalMap:baseF.materiale.normalMap,
    color:baseF.materiale.color, side:baseF.materiale.side,
    roughness:0.49, metalness:0, clearcoat:0.42, clearcoatRoughness:0.26,
    envMapIntensity:0.80,
  });
  // Nei primi piani del prepartita il contrasto di costume e pelle si
  // disperde in profondità; le parti emerse conservano la luce della sala.
  if(R.pregara)mat.defines.ASSORBIMENTO_RIPRESA='2.8';
  const u={ uTatuaggio:{value:0}, uAtlanteTatuaggi:atlanteTatuaggi, uCal:{value:new THREE.Color()}, uCos:{value:new THREE.Color()}, uCostumi:{value:atlanteCostumi}, uBandiera:{value:new THREE.Vector4()}, uSlip:{value:new THREE.Vector4()}, uPannelloCalotta:{value:new THREE.Vector2(-1,-1)}, uTono:{value:TONI[seme%TONI.length].clone()}, uLuce:{value:FUMETTO.luceBlu},
    uCapelli:{value:new THREE.Vector3(0.15,0.095,0.06)}, uBarba:{value:0}, uPeluria:{value:0}, uGonfia:{value:0}, uFisicoAtleta:{value:new THREE.Vector3()}, uTintaSopracciglia:{value:new THREE.Vector3(.15,.095,.06)}, uFormaAtleta:{value:new THREE.Vector4(0,0,0,0)}, uIride:{value:new THREE.Vector3(.114,.050,.022)}, uSopracciglia:{value:new THREE.Vector2()}, uAtlanteBarba, uAtlanteSopracciglia };      // aspetto del giocatore (src/aspetto.js)
  u.pelleSemplice={value:0};      // v2.97: 1 solo mentre si disegna chi è lontano (dettaglio-giocatori.js)
  mat.onBeforeCompile=sh=>{ preparaTatuaggi(); Object.assign(sh.uniforms,u);
    // v2.99: chi è lontano (materialeLontano, sotto) ha un programma suo, dove il conto della pelle attaccata alle ossa e la luce della piega
    // del gomito non ci sono proprio: il punto lo portano le ossa da sole, come fa three. Il resto (fisico, colori, acqua) è lo stesso
    const lontano=!!sh.defines&&'CORPO_LONTANO' in sh.defines;
    const vertice=lontano ? sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec4 vLuceGomito;').replace('#include <project_vertex>','vLuceGomito=vec4(0.);\n#include <project_vertex>')
                          : preparaLuceGomito(pelleShader(sh,baseF.pelle),baseF.indiciBraccia);
    sh.vertexShader=vertice.replace('#include <common>','#include <common>\nattribute vec3 _zona; attribute float _numero; attribute float _bocca; attribute float cavitaAtleta; uniform vec4 uFormaAtleta; uniform vec3 uFisicoAtleta; uniform float uGonfia; varying vec3 vZona; varying float vNum; varying float vQuota; varying float vBocca; varying float vCavita; varying vec3 vRiposo;\n'+formaAtletaGLSL)
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvZona=_zona; vNum=_numero; vQuota=position.y; vBocca=_bocca; vCavita=cavitaAtleta; vRiposo=position;')
      // Prima la posa del volto (sorriso, urlo, occhiolino), poi i tratti
      // individuali sulla superficie già espressiva e infine lo scheletro.
      .replace('#include <morphtarget_vertex>', `#include <morphtarget_vertex>
        float massa=(1.-smoothstep(1.36,1.44,position.y))*smoothstep(.08,.22,position.y)*(1.-smoothstep(.55,.70,abs(position.x)));
        transformed+=scartoFormaAtleta(transformed,position,uFormaAtleta)+scartoFisicoAtleta(position,uFisicoAtleta)
                    +scartoCosciaAtleta(position,uFisicoAtleta,false)+normal*uGonfia*massa;`);
    // solo per la prova dei tempi (prova-tempi.js, «tinta unita»): gli stessi punti, dipinti di un colore solo, per separare il lavoro sui punti da quello sul colore
    sh.fragmentShader=sh.fragmentShader.replace('#include <clipping_planes_fragment>','#ifdef PROVA_TINTA_UNITA\n  gl_FragColor=vec4(.62,.45,.36,1.); return;\n#endif\n#include <clipping_planes_fragment>');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vLuceGomito; uniform float uTatuaggio; uniform vec3 uCal; uniform vec3 uCos; uniform sampler2D uCostumi; uniform vec4 uBandiera, uSlip; uniform vec2 uPannelloCalotta; uniform vec3 uTono; uniform float uLuce; uniform vec3 uFisicoAtleta; uniform vec3 uTintaSopracciglia; uniform vec2 uSopracciglia; uniform vec3 uIride; uniform vec3 uCapelli; uniform float uBarba; uniform float uPeluria; varying vec3 vZona; varying float vNum; varying float vQuota; varying float vBocca; varying float vCavita; varying vec3 vRiposo;\n'+superficiePelle+orloCostume+tessutoCalottaSquadra+bordoCalotta+tatuaggioGLSL)
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec3 finitura=vec3(0.0,1.0,0.0); // scarto di rugosità, intensità del velo d'acqua, scarto di rugosità del velo
        float altezzaDettaglio=0.0;
        float cornea=0.0;
        float incavo=clamp(vLuceGomito.w,0.,1.);
        // Nella piega serrata compaiono anche pochi frammenti del retro
        // della pelle. Mantengono tinta e direzione della normale esterna.
        bool retroGomito=!gl_FrontFacing && abs(vRiposo.x)>.32 && abs(vRiposo.x)<.65;
        float arcata=superficieArcata(vRiposo);
        { vec3 c=diffuseColor.rgb; float lum=dot(c,vec3(0.3,0.5,0.2)), mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b));
          // dentro cuffia e costume tutto prende il colore di squadra: il blu tiene le sue luci e ombre, il 7 dipinto (bianco) e il
          // suo bordo vengono coperti a tinta piena
          float blu=smoothstep(0.04,0.15,c.b-max(c.r,c.g)*0.9), num=smoothstep(0.15,0.4,vNum), ombra=mix(1.0,clamp(lum/uLuce,0.3,1.6),blu*(1.0-num));
          vec2 calotta=superficiCalotta(c,vRiposo);
          float zc=calotta.x, guscio=calotta.y, zb=step(.5,vZona.z), zs=coperturaCostume(c,vQuota);
          // La depressione segue le forature fotografate, anche quando il
          // giocatore gira la testa. La conchiglia rimane bianca in entrambe le divise.
          float fori=1.-smoothstep(.035,.36,lum);
          c=mix(c,vec3(.982,.990,1.)*lum*(1.-.32*fori),guscio);
          // Due cuciture seguono la curvatura della calotta nella posa di riposo.
          // La trama sparisce appena la cucitura diventa più piccola di un pixel.
          float improntaCuffia=fwidth(vRiposo.x);
          float lineaPannello=mix(.041,.060,smoothstep(-.16,.06,vRiposo.z));
          float bordoPannello=abs(abs(vRiposo.x+0.004)-lineaPannello);
          float cucitura=(1.0-smoothstep(0.0005,0.0018+0.5*improntaCuffia,bordoPannello))
                        *(1.0-smoothstep(0.002,0.006,improntaCuffia));
          vec3 coloreCalotta=uCal;
          if(zc>0.)coloreCalotta=pannelloCalotta(uCal,uCostumi,uPannelloCalotta,uBandiera.zw,vRiposo);
          c=mix(c,coloreCalotta*ombra*(1.0-0.22*cucitura)*(1.0-.17*vCavita),zc);
          // Bandiera grande su davanti e dietro, solidale al tessuto mentre bacino e gambe si muovono.
          // Coordinate dalla posa di riposo: non cambiano con altezza, mano dominante, lato o sostituzioni.
          float pelle=(1.-zc)*(1.-guscio)*(1.-zb)*smoothstep(.25,.45,(mx-mn)/max(mx,.001));
          vec3 tessutoMuscolare=pigmentoMuscoliAtleta(c,vRiposo,uFisicoAtleta.z);
          diffuseColor.rgb=mix(c,pelleAtleta(tessutoMuscolare,uTono,vCavita),pelle);
          if(zs>0.0){
            vec2 uvCostume=clamp(vec2((vRiposo.x+0.175)/0.35,(vRiposo.y-0.83)/0.19),0.0,1.0);
            uvCostume.x=mix(1.0-uvCostume.x,uvCostume.x,step(-0.015,vRiposo.z));
            vec3 bandieraCostume=texture2D(uCostumi,mix(uSlip.zw,uSlip.xy,step(-.015,vRiposo.z))+uvCostume*uBandiera.zw).rgb;
            diffuseColor.rgb=mix(diffuseColor.rgb,bandieraCostume*mix(1.0,ombra,.24)*(1.0-.22*vCavita),zs);
          }
          pelle*=1.0-zs;
          diffuseColor.rgb=inchiostroAtleta(diffuseColor.rgb,vRiposo,pelle,uTatuaggio);
          diffuseColor.rgb=peliCorpoAtleta(diffuseColor.rgb,uCapelli,uPeluria,vRiposo,pelle);
          // La pelle di braccia e spalle restituisce un riflesso concentrato;
          // cuffia e slip in tessuto lo allargano. La plastica dei paraorecchie
          // rimane più lucida. Le maschere sono le stesse della tinta del GLB.
          float tronco=pelle*(1.0-smoothstep(1.45,1.48,vQuota));
          // Il velo sulla pelle segue i volumi del modello. Nelle pieghe il
          // riflesso si allarga, sulle spalle prende la luce del bordo vasca.
          finitura=mix(finitura,vec3(-.085+.095*vCavita,1.20-.38*vCavita,-.06+.10*vCavita),tronco);
          finitura=mix(finitura,vec3(.12,.22,.21),incavo);
          finitura=mix(finitura,vec3(.17,.33,.15),zc);
          finitura=mix(finitura,vec3(.035,.57,.075),zs);
          // Zona degli occhi misurata sull'atlante. L'iride e il bianco
          // conservano il disegno originale e seguono i morph delle palpebre.
          float latoOcchio=abs(vRiposo.x+.004);
          float occhi=smoothstep(.018,.027,latoOcchio)*(1.-smoothstep(.056,.067,latoOcchio))
            *smoothstep(1.627,1.634,vQuota)*(1.-smoothstep(1.652,1.658,vQuota))
            *smoothstep(.047,.056,vRiposo.z)*(1.-pelle)*(1.-max(zc,zb));
          vec2 posIride=coordinateIride(abs(vRiposo.x+.0045),vQuota);
          if(vRiposo.z>.047 && max(zc,zb)<.5){
            vec4 iride=irideAtleta(diffuseColor.rgb,posIride,uIride);
            diffuseColor.rgb=iride.rgb;
            cornea=iride.a*(1.-.65*smoothstep(.52,1.12,dot(posIride,posIride)));
          }
          finitura=mix(finitura,vec3(-.22,1.24,-.12),max(occhi,cornea));
          finitura=mix(finitura,vec3(.27,.20,.25),arcata);
          // Nel primo piano il pigmento dell'atlante orienta appena la luce
          // sulle pieghe e sulle palpebre. Le stampe del costume restano piatte.
          float vicino=1.-smoothstep(.002,.012,max(improntaCuffia,fwidth(vQuota)));
          altezzaDettaglio=vicino*(pelle*.0032*sqrt(max(lum,0.))-.0010*cucitura*zc+.0014*cornea);
          altezzaDettaglio=altezzaDettaglio*(1.-arcata)+.00095*guscio*(1.-fori);
          altezzaDettaglio+=pelle*altezzaMuscoliAtleta(vRiposo,vCavita,lum,uFisicoAtleta.z);
          finitura=mix(finitura,vec3(-.12,.96,-.065),guscio);
          // sopracciglia del colore dei capelli del giocatore (sotto la cuffia i capelli non si vedono)
          diffuseColor.rgb=sopraccigliaAtleta(diffuseColor.rgb,vRiposo,uTono,vCavita,uTintaSopracciglia,uSopracciglia);
          vec4 barba=barbaAtleta(diffuseColor.rgb,uCapelli,uBarba,vRiposo,pelle);
          diffuseColor.rgb=barba.rgb;
          finitura=mix(finitura,vec3(.18,.38,.16),barba.a);
          // bocca del viso v12 (v1.04, dato _bocca): da 1 a 1,4 l'interno, dal fondo scuro al bordo delle labbra; 2-3 i denti.
          // Colori del pacchetto di Ale (materiali bocca_interno e denti, con i colori dei vertici dell'interno).
          if(vBocca>1.5) diffuseColor.rgb=vec3(.79,.76,.69)*(1.-.15*vCavita);
          else if(vBocca>0.5) diffuseColor.rgb=vec3(0.55,0.17,0.16)*mix(0.392,1.0,clamp((vBocca-1.0)/0.4,0.0,1.0));
          else if(!gl_FrontFacing && !retroGomito) diffuseColor.rgb=vec3(0.09,0.02,0.025); }`)
      .replace('#include <normal_fragment_maps>',`vec3 normaleArcata=normal;
        #include <normal_fragment_maps>
        normal=normaleSopracciglia(normalize(mix(normal,normaleArcata,.93*arcata)),vRiposo,-vViewPosition,arcata);
        normal=normaleMuscoliAtleta(normal,vRiposo,-vViewPosition,uFisicoAtleta.z);
        normal=normaleDettaglioAtleta(normal,-vViewPosition,altezzaDettaglio);
        normal=normalize(mix(retroGomito ? -normal : normal,vLuceGomito.xyz,.79*incavo));`)
      .replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
        #ifdef USE_CLEARCOAT
          clearcoatNormal=normalize(mix(retroGomito ? -clearcoatNormal : clearcoatNormal,normal,max(cornea,.91*incavo)));
        #endif`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor+=finitura.x;')
      .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=1.-.42*vCavita*(1.-arcata);')
      .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoat*=finitura.y;
          material.clearcoatRoughness=clamp(material.clearcoatRoughness+finitura.z,0.0525,1.0);
        #endif
      `); };
  // sott'acqua il corpo prende il colore dell'acqua secondo la profondità e ondeggia appena; linea bagnata sul pelo dell'acqua
  sottAcqua(mat,{ ondeggia:1, bagnato:1, chiave:'corpo' });
  K.u=u;
  // v2.99. Ale, 2/1, con la tabella della prova dei tempi sul suo iPhone: con il colore semplice i giocatori lontani costano come non
  // disegnarli, con questo materiale 5 millesimi a immagine, e l'interruttore della v2.97 (pelleSemplice) ne toglieva meno di uno: la scheda
  // grafica del telefono il conto della pelle lo fa lo stesso e poi butta il risultato. Chi è lontano (dettaglio-giocatori.js) si disegna con
  // questa copia: stessi colori e stessi valori (K.u è in comune), ma con CORPO_LONTANO il programma viene compilato senza quel conto
  K.materialeLontano=mat.clone();
  K.materialeLontano.defines={...mat.defines,CORPO_LONTANO:''};
  K.materialeLontano.onBeforeCompile=mat.onBeforeCompile; K.materialeLontano.customProgramCacheKey=mat.customProgramCacheKey;
  const nomi=Object.entries(FUMETTO.ossa);
  radice.traverse(o=>{
    for(const [k,n] of nomi) if(o.name===n){ K.ossa[k]=o; K.riposo[k]=o.quaternion.clone(); }
    if(FUMETTO.daAzzerare.includes(o.name)) K.azzera.push([o,o.quaternion.clone()]);
    if(/^spine_0[123]$/.test(o.name)) K.schiena.push(o);
    if(o.isSkinnedMesh){
      K.maglia=o;
      vestiScheletro(baseF.pelle,o.skeleton);      // v2.93, solo con ?con=torsione: la torsione dei tratti una volta per osso, nella trama delle ossa
      K.geometriaCompleta=o.geometry;
      K.geometriaLeggera=baseF.geometriaRiserva;
      K.geometriaCampo=baseF.geometriaCampo;
      K.geometriaLontana=baseF.geometriaLontana;
      if(R.riserva) o.geometry=K.geometriaLeggera;
      o.material=mat; o.frustumCulled=false; K.viso=preparaViso(o);
    }      // espressioni, se il modello le ha
  });
  const tex=new THREE.CanvasTexture(Object.assign(document.createElement('canvas'),{width:128,height:128})); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=4;
  K.texNum=tex;
  u.uCiocche={value:0};
  const n=numeroECiocche(baseF.numeri,tex,u.uCiocche,u.uCapelli);
  K.numeroCiocche=n;
  n.renderOrder=2; K.ossa.testa.add(n);
  R.g.add(radice);
  K.mani=preparaMani(radice);
  // Tutti i riferimenti sono intrinseci al bind, prima che bacino e colonna ricevano la prima posa.
  radice.updateWorldMatrix(true,true);
  K.bracci={
    1:preparaBraccio(K,K.ossa.bracD,K.ossa.avamD,K.ossa.manoD),
    '-1':preparaBraccio(K,K.ossa.bracS,K.ossa.avamS,K.ossa.manoS),
  };
  K.vere=preparaOssa(K,FUMETTO.palmoRiposo||[0,-1,0]);      // v2.85: i riferimenti di braccia e gambe a riposo per ossa-vere.js
  K.prese={};K.normaliPrese={};K.distanzeSuperficiePrese={...FUMETTO.distanzeSuperficiePrese};
  const palmoBind=new THREE.Vector3(...FUMETTO.palmoRiposo).applyQuaternion(radice.getWorldQuaternion(new THREE.Quaternion()));
  for(const lato of ['D','S']){
    const presa=radice.getObjectByName(FUMETTO.prese[lato]);
    if(!presa)continue;
    K.prese[lato]=presa;
    K.normaliPrese[lato]=palmoBind.clone().applyQuaternion(presa.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
  }
  K.tiroRegistrato=preparaTiroRegistrato(R,K);
  K.esultanzaRegistrata=preparaEsultanzaRegistrata(R,K);      // v1.04: esultanze del pacchetto v12
  K.portiereVideo=preparaPortiereVideo(R,K);                  // v1.85: portiere copiato dai video
  K.pallaVideo=preparaPallaVideo(R,K);                        // v1.90: palla in mano e protetta copiate dal video
  K.duello=preparaDuello(R,K);                                // v1.98: centroboa e marcatore copiati dai video
  if(provaScheda&&!PELLE_SCHEDA.provata) provaScheda(K);
  return K;
}
// R = "manichino" del giocatore creato in modello.js; colori = { costume, calottina, paraorecchie, testo }
export function attaccaCorpo(R,colori,num,seme){
  const crea=()=>{
    R.corpo=attaccaFumetto(R,R.coloriVoluti||colori,num,seme);
    for(const k of R.vecchi) k.visible=false;                          // spariscono cilindri e sfere
    aggiornaColori(R,R.coloriVoluti||colori,R.numVoluto??num);
  };
  if(modelloPronto) crea(); else inAttesa.push(crea);
}
// cambia colori e numero (anche prima che il modello sia caricato: li trova pronti)
export function aggiornaColori(R,colori,num,profilo){
  R.coloriVoluti=colori; R.numVoluto=num; if(profilo) R.profiloVoluto=profilo;
  const K=R.corpo; if(!K) return;
  if(R.profiloVoluto) applicaAspetto(K,R.profiloVoluto);
  K.colori=colori; K.u.uCal.value.setHex(colori.calottina); K.u.uCos.value.setHex(colori.costume);
  K.costume=colori.profiloCostume||profiloCostume('ITA'); K.u.uBandiera.value.fromArray(K.costume.rettangolo);
  applicaDivisa(K.costume,colori.calottaSquadra??colori.calottina,colori.calottina===0xd62828,K.u.uSlip.value,K.u.uPannelloCalotta.value);
  K.num=-1;
  aggiornaNumero(R,num);
}
// aspetto del giocatore (src/aspetto.js): pelle, colore di sopracciglia e barba, corporatura, altezza. Solo disegno.
function applicaAspetto(K,profilo){
  const v=valoriDisegno(profilo);
  K.u.uTatuaggio.value=codiceTatuaggio(v);
  K.u.uCiocche.value=v.ciocche;
  aggiornaStileCiocche(K.numeroCiocche);
  K.u.uFisicoAtleta.value.fromArray(v.fisico); K.u.uTintaSopracciglia.value.fromArray(v.tintaSopracciglia);
  K.u.uSopracciglia.value.fromArray(v.sopracciglia); K.u.uFormaAtleta.value.fromArray(v.forma); K.u.uIride.value.fromArray(v.iride);
  K.u.uTono.value.set(...v.tono); K.u.uCapelli.value.set(...v.capelli); K.u.uBarba.value=v.barba; K.u.uPeluria.value=v.peluria; K.u.uGonfia.value=v.gonfia;
  spalleDelGiocatore(K,v.forma[3]);
  K.scala=baseF.scala*v.scala; K.radice.scale.setScalar(K.scala);      // più alto o più basso: le spalle restano dove le vuole pose.js
}
export function aggiornaNumero(R,num){
  const C=R.corpo; if(!C||C.num===num) return;
  C.num=num; numeroCuffia(C.texNum,num,C.colori.testo);
}

// ---------- movimento ----------
const _a=new THREE.Vector3(), _b=new THREE.Vector3(), _d=new THREE.Vector3(), _d2=new THREE.Vector3(), _v=new THREE.Vector3();
const _q=new THREE.Quaternion(), _qp=new THREE.Quaternion(), _qd=new THREE.Quaternion(), _qg=new THREE.Quaternion(), _qr=new THREE.Quaternion();
const _su=new THREE.Vector3(), _av=new THREE.Vector3(), _de=new THREE.Vector3(), _m=new THREE.Matrix4(), _inv=new THREE.Matrix4();
const _gambaTiro=new THREE.Vector3();
export const BACINO_TIRO=-0.16;      // v0.61: quota massima del bacino nel tiro da fuori (m sull'acqua; di solito -0,22); v0.64: -0,14 → -0,16 (un campione a 1 cm)
const SU=new THREE.Vector3(0,1,0), _qy=new THREE.Quaternion(), _qg2=new THREE.Quaternion(), PIEGA0={petto:0,bacino:0,gambe:0};
const ROT_MODELLO=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI/2);
// gira l'osso in modo che punti (verso il figlio) nella direzione data, in coordinate del mondo
function punta(osso,figlio,dir,peso){
  // v3.00: si risale fino alla radice una volta sola (erano quattro): dopo, l'osso e quelli sopra si leggono come sono (ossa-mondo.js)
  osso.getWorldPosition(_a); aggiornaDa(figlio,osso); _b.setFromMatrixPosition(figlio.matrixWorld).sub(_a).normalize();
  _qd.setFromUnitVectors(_b,dir);
  quatMondo(osso,_q); quatMondo(osso.parent,_qp);
  _q.premultiply(_qd).premultiply(_qp.invert());
  if(peso===undefined||peso>=0.999) osso.quaternion.copy(_q); else osso.quaternion.slerp(_q,peso);
}
// solo per il disegno: se la giuntura in fondo all'osso (ginocchio, caviglia) finirebbe fuori dall'acqua, la direzione si piega
// verso il basso quanto basta a tenerla sotto di "margine" metri. Succede solo al portiere che si allunga per parare (busto
// inclinato e bicicletta con le ginocchia avanti); per gli altri le gambe sono già ben sotto e la direzione non cambia.
function sottoIlPelo(osso,figlio,dir,margine){
  osso.getWorldPosition(_a); aggiornaDa(figlio,osso); _b.setFromMatrixPosition(figlio.matrixWorld);
  const L=_a.distanceTo(_b), yMax=-margine-_a.y;
  if(dir.y*L<=yMax) return;
  const dy=Math.max(-1,Math.min(1,yMax/L)), h=Math.hypot(dir.x,dir.z);
  if(h<1e-4){ dir.set(0,-1,0); return; }
  const k=Math.sqrt(Math.max(0,1-dy*dy))/h; dir.set(dir.x*k,dy,dir.z*k);
}
// porta l'orientamento dell'osso verso quello dato (nel mondo)
function orienta(osso,qMondo,peso){
  osso.parent.getWorldQuaternion(_qp); _q.copy(qMondo).premultiply(_qp.invert());
  osso.quaternion.slerp(_q,peso);
}
// ---------- braccia naturali (polso e avambraccio che ruotano) ----------
// Lo scheletro del pallanuotista è in posa a T con le ossa senza rotazioni di riposo; i palmi guardano dove dice il modello
// (FUMETTO.palmoRiposo: in giù nel primo modello, in avanti nel modello v2). Ogni osso del
// braccio si orienta con DUE direzioni, non una: l'asse dell'osso e un riferimento attorno all'asse. Così:
// - braccio e avambraccio tengono il cardine del gomito perpendicolare al piano spalla-gomito-mano (il gomito si piega come
//   un gomito vero, senza torsioni a caso);
// - il palmo guarda dove chiede pose.js (T.nR/T.nL: sotto la palla, verso il tiratore, indietro nella bracciata...): la
//   rotazione si divide a metà tra avambraccio e polso, come nel braccio umano, ed è limitata a ±120°;
// - il polso è appena piegato verso il palmo (mano a coppa, come quando si rema).
const _R=new THREE.Vector3(), _X=new THREE.Vector3(), _ml=new THREE.Matrix4(), _mw=new THREE.Matrix4(), _qa=new THREE.Quaternion();
const _asseLocale=new THREE.Vector3(),_rifLocale=new THREE.Vector3(),_asseMondo=new THREE.Vector3();
const _cg=new THREE.Vector3(), _pn=new THREE.Vector3(), _pt=new THREE.Vector3(), _fd=new THREE.Vector3(), _hw=new THREE.Vector3();
const POLSO_FLEX=0.22, ROT_MAX=2.1, ROT_VEL=30;      // v0.99: rad/s massimi della rotazione dell'avambraccio disegnato
// orienta l'osso perché il suo asse (aLoc, nel suo sistema) vada su asseW e il riferimento rLoc vada verso rifW (nel mondo)
// fermo (v3.00): un osso sopra questo che chi chiama sa già aggiornato, con tutti quelli sopra di lui; senza, si risale fino alla radice
export function allinea(osso,aLoc,rLoc,asseW,rifW,fermo){
  _asseMondo.copy(asseW).normalize();
  _R.copy(rifW).addScaledVector(_asseMondo,-rifW.dot(_asseMondo)); if(_R.lengthSq()<1e-8) return; _R.normalize();
  _X.crossVectors(_asseMondo,_R).normalize(); _mw.makeBasis(_asseMondo,_R,_X);
  // La trasposta è l'inversa soltanto per una base ortonormale, anche sul lato locale.
  _asseLocale.copy(aLoc).normalize();
  _rifLocale.copy(rLoc).addScaledVector(_asseLocale,-rLoc.dot(_asseLocale));if(_rifLocale.lengthSq()<1e-8)return;_rifLocale.normalize();
  _ml.makeBasis(_asseLocale,_rifLocale,_X.crossVectors(_asseLocale,_rifLocale).normalize()); _ml.transpose();
  _qa.setFromRotationMatrix(_mw.multiply(_ml)).normalize();
  if(fermo===undefined||!SCORCIATOIE) osso.parent.getWorldQuaternion(_qp); else { aggiornaDa(osso.parent,fermo); quatMondo(osso.parent,_qp); }
  osso.quaternion.copy(_qa).premultiply(_qp.invert()).normalize();
}
// Il primo figlio della mano è la presa: non indica le dita. L'asse anatomico continua l'avambraccio.
function preparaBraccio(C,brac,avam,mano){
  const r=C.radice;r.updateWorldMatrix(true,true);
  const spalla=brac.getWorldPosition(new THREE.Vector3()),gomito=avam.getWorldPosition(new THREE.Vector3()),polso=mano.getWorldPosition(new THREE.Vector3());
  const su=gomito.clone().sub(spalla).normalize(),giu=polso.clone().sub(gomito).normalize();
  const palmo=new THREE.Vector3(...(FUMETTO.palmoRiposo||[0,-1,0])).applyQuaternion(r.getWorldQuaternion(new THREE.Quaternion())).normalize();
  const loc=(osso,v)=>v.clone().applyQuaternion(osso.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
  const riferimenti=(osso,asse,rif)=>{
    const a=loc(osso,asse),v=loc(osso,rif);v.addScaledVector(a,-v.dot(a)).normalize();return {a,r:v};
  };
  const cardineSu=new THREE.Vector3().crossVectors(su,palmo).normalize(),cardineGiu=new THREE.Vector3().crossVectors(giu,palmo).normalize();
  const palmoNeutro=palmo.clone().addScaledVector(giu,-palmo.dot(giu)).normalize();
  const terzo=new THREE.Vector3().crossVectors(giu,cardineGiu).normalize();
  const inv=r.matrixWorld.clone().invert(),a=spalla.clone().applyMatrix4(inv),b=gomito.clone().applyMatrix4(inv),c=polso.clone().applyMatrix4(inv);
  return {brac:riferimenti(brac,su,cardineSu),avam:riferimenti(avam,giu,cardineGiu),mano:riferimenti(mano,giu,palmo),
    neutro:new THREE.Vector3(palmoNeutro.dot(giu),palmoNeutro.dot(cardineGiu),palmoNeutro.dot(terzo)),
    lunghezzaSu:a.distanceTo(b),lunghezzaGiu:b.distanceTo(c),cardine:cardineGiu.clone()};
}
const _braccioSu=new THREE.Vector3(), _braccioGiu=new THREE.Vector3();
const _spallaVera=new THREE.Vector3(),_gomitoVero=new THREE.Vector3(),_manoVera=new THREE.Vector3(),_raggiungi=new THREE.Vector3(),_piegaGomito=new THREE.Vector3(),_scalaCorpo=new THREE.Vector3();
// morbido (0-1, v0.55, Ale: «finiscila di mettere queste braccia piegate, sembrano cavallette; serve fluidità»): quanto il braccio
// resta più disteso di quanto chiederebbe la posa. Con 1 la distanza spalla-mano recupera il 42% di quanto manca al braccio teso,
// quindi il gomito si apre e le braccia girano larghe e morbide; il braccio che tira e la bracciata del crawl lo usano poco.
export const BRACCIO_MORBIDO=0.42;
// v2.25: un gesto può chiedere quanto gira l'avambraccio (T.pronR, T.pronL: radianti, 0 palmo in su verso l'interno del gomito, -90° pollice in alto) invece di
// dove guarda il palmo: è legato al gomito disegnato, quindi resta nei limiti di una persona anche mentre la mano sta ancora arrivando dalla bracciata
const PRON_VEL=14;
function avambraccioNaturale(C,lato,pron,dt){
  if(pron===undefined)return undefined;
  const vuole=pron*lato, da=C.bracci[lato].angolo??vuole, m=PRON_VEL*dt;
  return Math.max(da-m,Math.min(da+m,vuole));
}
function braccio(C,brac,avam,mano,S,E,H,palmoLoc,lato,dirMondo,flessione=POLSO_FLEX,morbido=0,dt=0,rigore=false,angoloFisso){
  const B=C.bracci[lato];
  brac.getWorldPosition(_spallaVera);C.radice.getWorldScale(_scalaCorpo);
  const l1=B.lunghezzaSu*_scalaCorpo.x,l2=B.lunghezzaGiu*_scalaCorpo.x;
  const distanzaNominale=Math.hypot(H[0]-S[0],H[1]-S[1],H[2]-S[2]);
  const minima=Math.sqrt(l1*l1+l2*l2-2*l1*l2*Math.cos(Math.PI/6));
  let quota=distanzaNominale/0.59; if(quota<1) quota+=(1-quota)*BRACCIO_MORBIDO*Math.max(0,Math.min(1,morbido||0));
  const distanza=Math.max(minima,Math.min(l1+l2-0.001,quota*(l1+l2)));
  dirMondo(S,H,_raggiungi);dirMondo(S,E,_piegaGomito);
  _piegaGomito.addScaledVector(_raggiungi,-_piegaGomito.dot(_raggiungi));
  if(_piegaGomito.lengthSq()<1e-8)_piegaGomito.crossVectors(_raggiungi,B.cardine);
  _piegaGomito.normalize();
  const avanti=(l1*l1-l2*l2+distanza*distanza)/(2*distanza),altezza=Math.sqrt(Math.max(0,l1*l1-avanti*avanti));
  _gomitoVero.copy(_spallaVera).addScaledVector(_raggiungi,avanti).addScaledVector(_piegaGomito,altezza);
  _manoVera.copy(_spallaVera).addScaledVector(_raggiungi,distanza);
  const su=_braccioSu.copy(_gomitoVero).sub(_spallaVera).normalize(),giu=_braccioGiu.copy(_manoVera).sub(_gomitoVero).normalize();
  // cardine del gomito: perpendicolare a braccio e avambraccio; a braccio quasi teso si tiene l'ultimo valido
  _cg.crossVectors(su,giu); if(_cg.lengthSq()>4e-3) B.cardine.copy(_cg.normalize()); else _cg.copy(B.cardine);
  // v3.00: la spalla l'ha appena aggiornata la prima riga, e da lì nessun osso è stato mosso: ogni pezzo del braccio rifà solo l'osso sopra di lui
  const sopra=brac.parent;
  allinea(brac,B.brac.a,B.brac.r,su,_cg,sopra);
  // palmo «neutro» (senza rotazione dell'avambraccio) e palmo voluto: l'angolo tra i due, attorno all'avambraccio
  _fd.crossVectors(giu,_cg).normalize();
  _pn.copy(giu).multiplyScalar(B.neutro.x).addScaledVector(_cg,B.neutro.y).addScaledVector(_fd,B.neutro.z).normalize();
  if(palmoLoc){ _pt.set(palmoLoc[0],palmoLoc[1],palmoLoc[2]).applyQuaternion(_qg); _pt.addScaledVector(giu,-_pt.dot(giu)); }
  let ang=0;
  if(palmoLoc&&_pt.lengthSq()>1e-4){ _pt.normalize(); ang=Math.atan2(_X.crossVectors(_pn,_pt).dot(giu),_pn.dot(_pt));
    // v0.99 (Ale: «il braccio, il polso e la mano si muovono in modo innaturale»): un palmo chiesto oltre il limite tiene
    // l'avambraccio dalla parte da cui arriva, e l'avambraccio non gira mai più veloce di ROT_VEL. Prima, quando il palmo chiesto
    // passava dietro, l'avambraccio saltava da +120° a −120° in un fotogramma (5000-7500°/s nella beduina, nella sciarpa e
    // nella remata delle braccia senza palla). Solo disegno.
    const prec=B.angolo;
    // Sul rigore il palmo parte già appoggiato alla sfera. La rotazione di
    // presa resta entro un quarto di giro mentre il gomito sale: il bersaglio
    // del palmo può attraversare l'asse dell'avambraccio durante la frusta.
    const limite=rigore?1.31:ROT_MAX, velocita=rigore?5.8:ROT_VEL;
    if(Math.abs(ang)>limite){
      const verso=rigore||prec===undefined?ang:prec;
      ang=verso>=0?limite:-limite;
    }
    if(prec!==undefined&&dt>0){ const m=velocita*dt; ang=Math.max(prec-m,Math.min(prec+m,ang)); } }
  if(angoloFisso!==undefined)ang=angoloFisso;
  B.angolo=ang;
  _hw.copy(_cg).applyAxisAngle(giu,ang*0.5); allinea(avam,B.avam.a,B.avam.r,giu,_hw,sopra);
  // mano: palmo ruotato dell'angolo intero (l'altra metà la fa il polso); dita appena piegate verso il palmo (mano a coppa)
  _pn.applyAxisAngle(giu,ang);
  const flex=Number.isFinite(flessione)?Math.max(-1.2,Math.min(1.2,flessione)):POLSO_FLEX;
  _fd.copy(giu).multiplyScalar(Math.cos(flex)).addScaledVector(_pn,Math.sin(flex)).normalize();
  allinea(mano,B.mano.a,B.mano.r,_fd,_pn,sopra);
}
// Il bersaglio è la superficie del palmo, non la punta del polso. Il conto
// usa le lunghezze e il punto di presa della maglia che indossa questo atleta.
const polsoCinque=new THREE.Vector3(), superficieCinque=new THREE.Vector3(), asseCinque=new THREE.Vector3();
const normaleCinque=new THREE.Vector3(), spallaCinque=new THREE.Vector3();
const riposoCinque=[0,1,2].map(()=>new THREE.Quaternion());
const LATO_TUFFO=new THREE.Vector3(0,0,1);
const origineBraccio=[0,0,0], versoCinque=[0,0,0], gomitoCinque=[0,0,0], palmoCinque=[0,0,0];
const direzioneInMondo=(da,a,out)=>out.fromArray(a).normalize();
export function incontraPalmoCambio(R,p,stato,peso,dt){
  if(peso<=0)return;
  const C=R.corpo,O=C.ossa,lato=stato.mano,s=lato>0?'D':'S', B=C.bracci[lato],presa=C.prese[s];
  if(!presa)return;
  const brac=O['brac'+s],avam=O['avam'+s],mano=O['mano'+s];
  riposoCinque[0].copy(brac.quaternion);riposoCinque[1].copy(avam.quaternion);riposoCinque[2].copy(mano.quaternion);
  normaleCinque.set(stato.altro.x-p.x,0,stato.altro.z-p.z).normalize();
  // Dita in alto e palmi contrapposti, leggermente inclinati verso il
  // compagno. Le due superfici non dipendono dall'ordine di disegno.
  asseCinque.set(0,1,0);
  allinea(mano,B.mano.a,B.mano.r,asseCinque,normaleCinque);
  mano.getWorldPosition(polsoCinque);presa.getWorldPosition(superficieCinque);
  const c=stato.punto;
  polsoCinque.sub(superficieCinque);polsoCinque.x+=c.x;polsoCinque.y+=c.y;polsoCinque.z+=c.z;
  brac.getWorldPosition(spallaCinque);
  C.radice.getWorldScale(_scalaCorpo);
  const portata=(B.lunghezzaSu+B.lunghezzaGiu)*_scalaCorpo.x;
  polsoCinque.sub(spallaCinque);
  // Con la spalla ancora arretrata dall'ultima bracciata, il polso da solo
  // non arriva. Il giocatore si porta sul braccio alzato con le gambe: la
  // spalla avanza e sale di quanto manca lasciando il gomito appena piegato.
  const distanza=polsoCinque.length(),slancio=Math.max(0,distanza-.96*portata);
  if(slancio>0){
    superficieCinque.copy(polsoCinque).multiplyScalar(peso*slancio/distanza);
    R.g.position.add(superficieCinque);R.g.updateWorldMatrix(true,false);
    polsoCinque.sub(superficieCinque);
  }
  polsoCinque.multiplyScalar(.59/portata).toArray(versoCinque);
  gomitoCinque[0]=-.16*p.fx-.42*lato*p.fz;gomitoCinque[1]=-.62;gomitoCinque[2]=-.16*p.fz+.42*lato*p.fx;
  superficieCinque.copy(normaleCinque).applyQuaternion(_qa.copy(R.g.quaternion).invert()).toArray(palmoCinque);
  const torsioneRemata=B.angolo;
  braccio(C,brac,avam,mano,origineBraccio,gomitoCinque,versoCinque,palmoCinque,lato,direzioneInMondo,0,0,dt);
  B.angolo=torsioneRemata;
  allinea(mano,B.mano.a,B.mano.r,asseCinque,normaleCinque);
  brac.quaternion.slerp(riposoCinque[0],1-peso);avam.quaternion.slerp(riposoCinque[1],1-peso);mano.quaternion.slerp(riposoCinque[2],1-peso);
}

const versoPallaParata=new THREE.Vector3();
const superficieParata=new THREE.Vector3(),polsoParata=new THREE.Vector3(),spallaParata=new THREE.Vector3();
const flessioneParata=new THREE.Vector3(),orientamentoParata=new THREE.Quaternion();
const metaParata=[0,0,0],gomitoParata=[0,0,0];

// hR/hL è il centro del volume di contatto della mano. Nella maglia il punto
// corrispondente si trova sul palmo, alcuni centimetri oltre il polso. Per
// arrivarci conserva angolo del polso, lunghezze e lato di piega del gomito.
function portaPalmoSullaSagoma(R,T,lato){
  const C=R.corpo,s=lato===1?'D':'S',suffix=lato===1?'R':'L',presa=C.prese[s],t=T.parataSagoma;
  if(!presa)return;
  const O=C.ossa,B=C.bracci[lato],mano=O['mano'+s],avam=O['avam'+s],brac=O['brac'+s];
  presa.getWorldPosition(superficieParata);
  mano.getWorldPosition(polsoParata);mano.getWorldQuaternion(orientamentoParata);
  brac.getWorldPosition(spallaParata);avam.getWorldPosition(flessioneParata).sub(spallaParata).toArray(gomitoParata);
  C.radice.getWorldScale(_scalaCorpo);
  const portata=(B.lunghezzaSu+B.lunghezzaGiu)*_scalaCorpo.x;
  const sfera=t.sfere[lato===1?24:25],bersaglio=flessioneParata.fromArray(sfera.centro);
  if(T.puntoPallaParata){
    // La collisione è tra due volumi. La pelle va sul bordo che incontra
    // la sfera: metterla al centro del volume lascerebbe aria nel replay.
    const direzione=versoPallaParata.fromArray(T.puntoPallaParata).sub(bersaglio);
    const d=direzione.length(),vicino=THREE.MathUtils.smoothstep(.70-d,0,.44);
    if(d>0&&vicino>0){
      const superficie=Math.min(sfera.raggio,Math.max(0,d-raggioVistaPalla+.003));
      bersaglio.addScaledVector(direzione,vicino*superficie/d);
    }
  }
  const peso=T.chiusuraPortiere??1;
  polsoParata.addScaledVector(bersaglio.sub(superficieParata),peso).sub(spallaParata);
  // Il braccio del GLB è più corto della catena nominale. Per il pallone
  // laterale la spinta delle gambe porta anche busto e spalla verso la mano:
  // le ossa non crescono e il braccio d'appoggio viene risolto subito dopo.
  const distanza=polsoParata.length();
  if(!t.dueMani&&t.latoMano===lato&&distanza>portata-.001){
    const u=THREE.MathUtils.smoothstep(t.progresso,0,.65)*peso;
    const slancio=Math.min(.32,distanza-portata+.001)*u;
    bersaglio.copy(polsoParata).multiplyScalar(slancio/distanza);
    R.g.position.add(bersaglio);R.g.updateWorldMatrix(true,false);
    polsoParata.sub(bersaglio);
  }
  polsoParata.multiplyScalar(.59/portata).toArray(metaParata);
  braccio(C,brac,avam,mano,origineBraccio,gomitoParata,metaParata,T['n'+suffix],lato,direzioneInMondo,T['polso'+suffix],0,0,false,B.angolo);
  mano.parent.getWorldQuaternion(_qp);
  mano.quaternion.copy(_qp.invert()).multiply(orientamentoParata);
}

// J = giunture (smussate) nel sistema del giocatore: x avanti, y su, z a destra.
// T = posa richiesta: T.oriz dice quanto il corpo è disteso (0 = verticale, 1 = orizzontale in nuotata).
export function muoviCorpo(R,J,T,dt,dtBraccia=dt,dopo=false){      // dtBraccia: tempo del gesto (pose.js, v1.57); dopo: ordinaOssa (ossa-vere.js) la chiama chi aggiunge altri passi
  const C=R.corpo; if(!C) return;
  const O=C.ossa, P=C.riposo, s=C.scala, e=T.oriz||0;
  // si riparte ogni volta dalla posa di riposo: il risultato dipende solo dalle giunture di questo istante
  for(const k in O) O[k].quaternion.copy(P[k]);
  for(const [o,q] of C.azzera) o.quaternion.copy(q);
  R.g.updateMatrix(); R.g.matrixWorld.copy(R.g.matrix); C.radice.updateMatrix(); C.radice.matrixWorld.multiplyMatrices(R.g.matrixWorld,C.radice.matrix);
  _qg.copy(R.g.quaternion);                                 // orientamento del giocatore nel mondo
  const dirMondo=(a,b,out)=>out.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize().applyQuaternion(_qg);
  // --- busto: asse bacino→petto e linea delle spalle danno inclinazione, rotazione e rollio ---
  dirMondo(J.hip,J.chest,_su);
  dirMondo(J.sL,J.sR,_de); _av.crossVectors(_su,_de).normalize(); _de.crossVectors(_av,_su).normalize();
  _m.makeBasis(_v.copy(_de).negate(),_su,_av); _qr.setFromRotationMatrix(_m);      // assi del modello: X = sinistra, Y = su, Z = avanti
  // colonna che si piega: il bacino resta indietro rispetto alle spalle (ruota attorno alla verticale del ritardo calcolato da
  // pose.js) e le tre ossa della schiena recuperano la differenza un po' ciascuna, fino al petto; le spalle restano dove le
  // vuole la posa, quindi il corpo gira attorno a testa e spalle e il bacino descrive l'arco più largo
  const pg=T.piega||PIEGA0,torsione=Number.isFinite(T.torsioneVista)?T.torsioneVista:0,tiro=T.tiroVista;
  const giroBacino=tiro?.bacino||0,crunch=tiro?.crunch||0;
  const ritardoBacino=pg.bacino-torsione+giroBacino;
  if(Math.abs(ritardoBacino)>0.002||giroBacino!==0) _qr.premultiply(_qy.setFromAxisAngle(SU,ritardoBacino));
  if(crunch>0)_qr.premultiply(_qd.setFromAxisAngle(_de,crunch));
  O.bacino.parent.getWorldQuaternion(_qp); O.bacino.quaternion.copy(_qr).premultiply(_qp.invert());
  const recuperoTorace=pg.petto-pg.bacino+torsione-giroBacino;
  if((Math.abs(recuperoTorace)>0.002||crunch>0||giroBacino!==0) && C.schiena.length){
    const passo=recuperoTorace/C.schiena.length; _qy.setFromAxisAngle(SU,passo);
    _qd.setFromAxisAngle(_de,-crunch/C.schiena.length);
    for(const o of C.schiena){ o.getWorldQuaternion(_q); quatMondo(o.parent,_qp); o.quaternion.copy(_q.premultiply(_qy).premultiply(_qd).premultiply(_qp.invert())); }
  }
  // le gambe seguono con un ritardo ancora maggiore
  const giroGambe=tiro?.gambe||0,ritardoGambe=pg.gambe-torsione+giroGambe;
  const qGambe=Math.abs(ritardoGambe)>0.002 ? _qg2.setFromAxisAngle(SU,ritardoGambe) : null, curva=Math.abs(T.curva||0);
  // posizione: le spalle del modello vanno dove le vuole pose.js
  const pv=O.bacino.position; pv.set(0,0,0);
  _inv.copy(C.radice.matrixWorld).invert();
  O.bracD.getWorldPosition(_a); O.bracS.getWorldPosition(_b); _a.add(_b).multiplyScalar(0.5).applyMatrix4(_inv);
  pv.set(-(J.sL[2]+J.sR[2])/2/s-_a.x, (J.sL[1]+J.sR[1])/2/s-_a.y, (J.sL[0]+J.sR[0])/2/s-_a.z);
  // solo per il disegno: il personaggio ha il busto più corto delle giunture di pose.js, quindi quando il portiere si alza tutto
  // per parare il bacino arriverebbe quasi in superficie e le cosce uscirebbero dall'acqua. Il bacino non sale mai sopra i 22 cm
  // sotto il pelo dell'acqua (il corpo si abbassa di quel poco, senza scatti).
  // v0.61 (Mandić, Varga): nel tiro forte da fuori si esce quasi fino ai fianchi: il limite sale fino a BACINO_TIRO (ginocchia e
  // piedi restano comunque sotto, sottoIlPelo); T.alzataTiro viene da pose.js (0 fuori dal tiro da fuori)
  const limiteBacino=limiteBacinoTiro(T,BACINO_TIRO);
  O.bacino.getWorldPosition(_b);
  if(!T.angoloTuffo&&_b.y>limiteBacino){ _b.y=limiteBacino; O.bacino.parent.worldToLocal(_b); pv.copy(_b); }
  // --- gambe: bicicletta (calcio a rana alternato) da verticali, battuta a gambe unite da distesi, con passaggio continuo ---
  const sforzo=Math.min(1,Math.max(0,(J.chest[1]+0.06)/0.26))*(1-e);
  // girandosi da verticali le gambe cambiano ritmo e ampiezza (è la bicicletta che fa ruotare il corpo)
  C.fase+=dt*(5.2+6.5*sforzo)*(1+0.6*curva*(1-e));
  const amp=(0.85+0.45*sforzo)*(1+0.3*curva*(1-e));
  // v2.13 (scivolo-vista.js): chi scivola di fianco ha la gamba di sopra lunga verso dove va e quella di sotto piegata che calcia; le direzioni di cosce
  // e gambe, nel sistema del giocatore, le prepara scivolo-vista.js in T.fianco
  const fianco=T.fianco,pesoFianco=fianco?.k||0;
  for(const lato of [1,-1]){
    const pesoTiro=tiro?.peso||0,dominante=lato===(T.manoS?-1:1),spinta=tiro?.spinta||0;
    // gambe sfasate di mezzo ciclo (Kawai 2026); la spinta in fuori (ginocchio che si estende) è più rapida del rientro:
    // la fase scorre più veloce nella prima metà del giro
    const f0=C.fase+(lato>0?0:Math.PI), f=f0+0.35*Math.sin(f0), cs=Math.cos(f), sn=Math.sin(f);
    const coscia=lato>0?O.cosciaD:O.cosciaS, gamba=lato>0?O.gambaD:O.gambaS, piede=lato>0?O.piedeD:O.piedeS, puntaP=lato>0?O.puntaD:O.puntaS;
    const gin=lato>0?J.kR:J.kL, pie=lato>0?J.fR:J.fL;
    // coscia: da verticali avanti e in fuori, quasi seduti, con il ginocchio che disegna un piccolo cerchio
    // anca flessa e aperta, di più quando serve più spinta (Oliveira 2015: flessione e abduzione dell'anca danno forza verticale)
    _d.copy(_av).multiplyScalar(0.70+0.10*sforzo).addScaledVector(_de,lato*(0.56+0.10*sforzo+0.10*sn)).addScaledVector(_su,-0.48-0.09*cs).normalize();
    if(e>0.001){ dirMondo(J.hip,gin,_d2); _d.lerp(_d2,e).normalize(); }
    if(qGambe) _d.applyQuaternion(qGambe);
    if(pesoTiro>0){
      // Gamba dominante dietro, controlaterale avanti come perno: la spinta
      // avvia le anche senza una sforbiciata simultanea delle due gambe.
      _gambaTiro.copy(_av).multiplyScalar(dominante?-.55+.35*spinta:.72).addScaledVector(_de,lato*.25).addScaledVector(_su,dominante?-.82:-.70).normalize();
      if(qGambe)_gambaTiro.applyQuaternion(qGambe);
      _d.lerp(_gambaTiro,pesoTiro).normalize();
    }
    if(pesoFianco>0){ const g=lato>0?fianco.cosciaD:fianco.cosciaS; _d.lerp(_gambaTiro.set(g[0],g[1],g[2]).applyQuaternion(_qg),pesoFianco).normalize(); }
    if(!T.angoloTuffo)sottoIlPelo(coscia,gamba,_d,0.10);
    punta(coscia,gamba,_d);
    // sotto il ginocchio: il piede gira in cerchio (verso opposto tra destra e sinistra, mezzo giro di ritardo)
    _d.copy(_su).multiplyScalar(-0.80).addScaledVector(_de,lato*0.46*cs*amp).addScaledVector(_av,-0.15+0.42*sn*amp).normalize();
    if(e>0.001){ dirMondo(gin,pie,_d2); _d.lerp(_d2,e).normalize(); }
    if(qGambe) _d.applyQuaternion(_qy.setFromAxisAngle(SU,pg.gambe*1.25-torsione+giroGambe));      // la gamba sotto il ginocchio resta ancora un po' più indietro: coda leggermente piegata
    if(pesoTiro>0){
      _gambaTiro.copy(_av).multiplyScalar(dominante?-.45+.57*spinta:-.12).addScaledVector(_de,lato*(dominante?.10:.06)).addScaledVector(_su,-.96).normalize();
      if(qGambe)_gambaTiro.applyQuaternion(qGambe);
      _d.lerp(_gambaTiro,pesoTiro).normalize();
    }
    if(pesoFianco>0){ const g=lato>0?fianco.gambaD:fianco.gambaS; _d.lerp(_gambaTiro.set(g[0],g[1],g[2]).applyQuaternion(_qg),pesoFianco).normalize(); }
    if(!T.angoloTuffo)sottoIlPelo(gamba,piede,_d,0.12);
    punta(gamba,piede,_d);
    // in battuta il piede si distende in linea con la gamba; nella bicicletta il piede resta quasi orizzontale e si inclina
    // durante la spinta in fuori (angolo d'attacco, Kawai 2026), così spinge l'acqua verso il basso
    if(puntaP){
      if(e<0.95){ _d2.copy(_av).multiplyScalar(0.55).addScaledVector(_de,lato*0.55).addScaledVector(_su,-0.18-0.22*Math.max(0,sn)).normalize();
        if(pesoTiro>0){
          if(dominante){
            _gambaTiro.copy(_av).multiplyScalar(.65).addScaledVector(_de,lato*(.55-.95*spinta)).addScaledVector(_su,-.18-.20*spinta).normalize();
            if(qGambe)_gambaTiro.applyQuaternion(qGambe);
          }else _gambaTiro.set(.95,-.16,lato*.05).normalize().applyQuaternion(_qg);      // piede perno verso la porta
          _d2.lerp(_gambaTiro,pesoTiro).normalize();
        }
        if(pesoFianco>0&&lato===fianco.lato)_d2.lerp(_d,pesoFianco).normalize();      // la gamba lunga ha il piede disteso
        punta(piede,puntaP,_d2,(1-e)*0.6); }
      if(e>0.05) punta(piede,puntaP,_d,e*0.8);
    }
  }
  // --- braccia: gomito e mano dove li mette pose.js; gomito che si piega come un cardine, avambraccio e polso che ruotano ---
  braccio(C,O.bracD,O.avamD,O.manoD,J.sR,J.eR,J.hR,T.nR,1,dirMondo,T.polsoR,T.morbidoR??1,dtBraccia,T.gestoRigore&&!T.manoS,avambraccioNaturale(C,1,T.pronR,dtBraccia));
  braccio(C,O.bracS,O.avamS,O.manoS,J.sL,J.eL,J.hL,T.nL,-1,dirMondo,T.polsoL,T.morbidoL??1,dtBraccia,T.gestoRigore&&T.manoS,avambraccioNaturale(C,-1,T.pronL,dtBraccia));
  if(T.parataSagoma){
    const lato=T.parataSagoma.latoMano||1;
    portaPalmoSullaSagoma(R,T,lato);portaPalmoSullaSagoma(R,T,-lato);
  }
  // --- testa alta e ferma, che guarda avanti: sia da fermi sia in nuotata ---
  // v0.55: la testa può girarsi rispetto al corpo (T.testaGiro, rad attorno alla verticale, smussato in pose.js): per esempio verso
  // la porta mentre si protegge la palla (Ale: «l'attaccante non può guardare il difensore in faccia con il braccio teso indietro»)
  _qr.copy(_qg); if(T.angoloTuffo)_qr.multiply(_qd.setFromAxisAngle(LATO_TUFFO,-T.angoloTuffo*.82)); if(T.testaGiro) _qr.multiply(_qy.setFromAxisAngle(SU,T.testaGiro)); _qr.multiply(ROT_MODELLO);
  orienta(O.collo,_qr,0.5); orienta(O.testa,_qr,0.9);
  if(!dopo&&!SENZA.ossa) ordinaOssa(R,dt);      // v2.85: chi aggiunge altri passi (pose.js) la chiama alla fine
}
