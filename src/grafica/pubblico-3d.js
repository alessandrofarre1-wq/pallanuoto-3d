// Personaggi volumetrici del pacchetto di Ale. Scheletri originali vicino;
// le figure lontane usano le stesse pose su geometrie 3D con meno triangoli.
import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {postiSuDueTribune,postiTridimensionali} from './posti-pubblico.js';
export {postiTridimensionali};
import {abitoPubblico,materialePubblico,paletteTifoserie} from './materiale-pubblico.js';
const UP=new THREE.Vector3(0,1,0),UNIT=new THREE.Vector3(1,1,1);
const BUDGET_TRI=149500,MAX_VICINI=40;
export const BUDGET_PUBBLICO=BUDGET_TRI;
// v2.75: un tifoso lontano con il suo poggiapiedi, al dettaglio più basso.
const COSTO_MINIMO=192;
const PRIMO_PIANO_PX=38;
// In diretta l'intera tribuna usa una quota del margine lasciato dal campo.
// In primo piano si può spendere il margine restante sulle figure grandi.
const TRIBUNA={
  fluida:{quotaSfondo:.58,soglia300:16,soglia1200:30},
  bilanciata:{quotaSfondo:.82,soglia300:10,soglia1200:20},
  alta:{quotaSfondo:1,soglia300:8,soglia1200:16},
};
const livelliPubblico=['far180-profile','far300-profile','mid1200','near4000','original'];
const NOMI=['idle_watch','clap','wave_arms','fist_pump','cheer_bounce','cheer_goal','sit_idle','sit_clap','sit_cheer'];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// Il segnale raggiunge prima la tribuna vicina alla porta. Il piccolo scarto
// personale evita che due vicini inizino la stessa clip nello stesso istante.
function attesaTifo(x,fase,origine){
  return .045+Math.min(Math.abs(x-origine),35)*.015+fase*.135;
}
function gruppo(p,evento,squadra,turno){
  const guarda=p.seduto?6:0, v=p.variante+turno;
  if(evento===0||squadra>=0&&(p.squadra===2?v%3!==0:p.squadra!==squadra))return guarda;
  if(evento===1)return p.squadra===squadra&&v%5===0?(p.seduto?7:1):guarda;
  if(p.seduto)return evento===3&&v%4!==0?8:7;
  if(evento===2)return v%3===0?3:1;
  return evento===3?1+v%5:v%4===0?2:1;
}
function clipDi(p,evento,squadra,asset,turno){
  const g=gruppo(p,evento,squadra,turno),indici=asset.gruppi[g];
  // Chi continua a guardare conserva la clip e la fase durante il gol avversario.
  const variante=p.variante+(g===0||g===6?0:turno);
  return indici[(variante%4)%indici.length];
}
function preparaGPU(asset,geometria,capacita,comuni){
  const g=geometria.clone();
  for(const nome of ['aFase','aSeduto','aSquadra','aVariante'])g.setAttribute(nome,new THREE.InstancedBufferAttribute(new Float32Array(capacita),1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aAbito',new THREE.InstancedBufferAttribute(new Float32Array(capacita*4),4).setUsage(THREE.DynamicDrawUsage));
  const materiale=materialePubblico(asset.materiale,asset.dati,asset.altezza,true,asset.maschere);
  const applicaTessuto=materiale.onBeforeCompile;
  materiale.onBeforeCompile=sh=>{
    applicaTessuto(sh);
    Object.assign(sh.uniforms,comuni,{
      uPalette:{value:asset.palette},uPaletteSize:{value:new THREE.Vector2(asset.dati.palette.width,asset.dati.palette.height)},
      uClip:{value:asset.dati.clips.map(c=>new THREE.Vector3(c.startFrame,c.frameCount,c.durata))},
      uGruppi:{value:asset.gruppi.flatMap(l=>Array.from({length:4},(_,i)=>l[i%l.length]))},
      uBind:{value:asset.bind},uBindInv:{value:asset.bindInv},
    });
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
      attribute vec4 skinIndex,skinWeight;
      attribute float aFase,aSeduto,aSquadra,aVariante;
      uniform sampler2D uPalette; uniform vec2 uPaletteSize;
      uniform vec3 uClip[34]; uniform float uGruppi[36];
      uniform mat4 uBind,uBindInv;
      uniform float uTempo,uInizio,uPrimaInizio,uEvento,uPrima,uSquadra,uSquadraPrima;
      uniform float uOrigine,uPrimaOrigine,uTurno,uPrimaTurno;
      float attesaTifo(float origine){
        return .045+min(abs(instanceMatrix[3].x-origine),35.)*.015+aFase*.135;
      }
      float gruppo(float stato,float squadra,float turno){
        float guarda=aSeduto>.5?6.:0., v=aVariante+turno;
        if(stato<.5 || (squadra>=0. && (aSquadra>1.5?mod(v,3.)>.5:abs(aSquadra-squadra)>.5)))return guarda;
        if(stato<1.5)return abs(aSquadra-squadra)<.5&&mod(v,5.)<.5?(aSeduto>.5?7.:1.):guarda;
        if(aSeduto>.5)return stato==3.&&mod(v,4.)>.5?8.:7.;
        if(stato==2.)return mod(v,3.)<.5?3.:1.;
        return stato==3.?1.+mod(v,5.):mod(v,4.)<.5?2.:1.;
      }
      float fotogramma(float stato,float squadra,float turno,float eta){
        int g=int(gruppo(stato,squadra,turno));
        bool guarda=g==0||g==6;
        int c=int(uGruppi[g*4+int(mod(aVariante+(guarda?0.:turno),4.))]+.5);
        vec3 clip=uClip[c];
        return clip.x+floor(fract((guarda?uTempo:eta)/clip.z+aFase)*clip.y);
      }
      mat4 osso(float i,float frame){
        vec2 uv=vec2(i*4.+.5,frame+.5)/uPaletteSize;
        vec2 d=vec2(1./uPaletteSize.x,0.);
        return mat4(texture2D(uPalette,uv),texture2D(uPalette,uv+d),texture2D(uPalette,uv+2.*d),texture2D(uPalette,uv+3.*d));
      }
      mat4 pelle(float frame){
        return uBindInv*(skinWeight.x*osso(skinIndex.x,frame)+skinWeight.y*osso(skinIndex.y,frame)+skinWeight.z*osso(skinIndex.z,frame)+skinWeight.w*osso(skinIndex.w,frame))*uBind;
      }
    `).replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      float eta=uTempo-uInizio-attesaTifo(uOrigine);
      float k=smoothstep(0.,.24,eta);
      float frame0=fotogramma(uPrima,uSquadraPrima,uPrimaTurno,max(0.,uTempo-uPrimaInizio-attesaTifo(uPrimaOrigine)));
      float frame1=fotogramma(uEvento,uSquadra,uTurno,max(0.,eta));
      mat4 posa=pelle(frame1);
      if(k<.999)posa=pelle(frame0)*(1.-k)+posa*k;
      objectNormal=mat3(posa)*objectNormal;
      #ifdef USE_TANGENT
        objectTangent=mat3(posa)*objectTangent;
      #endif
    `).replace('#include <begin_vertex>','#include <begin_vertex>\n transformed=(posa*vec4(transformed,1.)).xyz;');
  };
  const chiaveTessuto=materiale.customProgramCacheKey();
  materiale.customProgramCacheKey=()=>chiaveTessuto+'-palette';
  const mesh=new THREE.InstancedMesh(g,materiale,capacita);mesh.count=0;mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);return mesh;
}
export function creaPubblico3D(scene,manifest,caricati,squadre=[],maschere=null){
  const root=new THREE.Group();root.name='Pubblico 3D — GLB di Ale';root.userData.pubblico3D=true;scene.add(root);
  const comuni={uTempo:{value:0},uInizio:{value:-100},uPrimaInizio:{value:0},uEvento:{value:0},uPrima:{value:0},uSquadra:{value:-1},uSquadraPrima:{value:-1},uOrigine:{value:0},uPrimaOrigine:{value:0},uTurno:{value:0},uPrimaTurno:{value:0}};
  const originariPartita=postiTridimensionali();
  const preparaPosti=elenco=>elenco.map((p,i)=>{
    const q=new THREE.Quaternion().setFromAxisAngle(UP,p.ry),m=new THREE.Matrix4().compose(new THREE.Vector3(p.x,p.y,p.z),q,UNIT);
    return {...p,id:i,ordine:0,variante:(i*17+Math.floor(p.fase*37))%12,matrice:m,centro:new THREE.Vector3(p.x,p.y+1.1,p.z),livello:-1};
  });
  const postiPartita=preparaPosti(originariPartita);
  let postiOriginari=originariPartita,posti=postiPartita;
  const assets=manifest.models.map((dati,i)=>{
    const {gltf,palette}=caricati[i];gltf.scene.updateMatrixWorld(true);const livelli=dati.levels.map(l=>{
      const nodo=gltf.scene.getObjectByName(l.node);if(!nodo?.isSkinnedMesh)throw Error('LOD pubblico mancante: '+l.node);
      return {...l,nodo,geometry:nodo.geometry};
    });
    const originale=livelli.find(l=>l.nome==='original'),materiale=originale.nodo.material;
    const gruppi=NOMI.map(n=>dati.clips.map((c,j)=>c.nome.startsWith(n+'_p')?j:-1).filter(j=>j>=0));
    if(gruppi.some(l=>!l.length))throw Error('Gruppo animazione pubblico mancante');
    const tuttePose=new THREE.Box3();
    for(const c of dati.clips)if(c.bounds)tuttePose.union(new THREE.Box3(new THREE.Vector3(...c.bounds.min),new THREE.Vector3(...c.bounds.max)));
    originale.geometry.computeBoundingBox();
    const altezza=originale.geometry.boundingBox.max.y;
    const asset={dati,gltf,palette,livelli,materiale,maschere,altezza,gruppi,tuttePose,baseMatrix:originale.nodo.matrixWorld.clone(),bind:new THREE.Matrix4().fromArray(dati.bindMatrix),bindInv:new THREE.Matrix4().fromArray(dati.bindMatrixInverse),batches:[],pool:[]};
    for(const nome of ['far180-profile','far300-profile','mid1200']){
      const livello=livelli.find(l=>l.nome===nome),mesh=preparaGPU(asset,livello.geometry,Math.max(posti.length,160),comuni);
      mesh.name='Tifosi 3D '+dati.nome+' '+nome;root.add(mesh);asset.batches.push({nome,livello,mesh,posti:[],caricati:[]});
    }
    return asset;
  });
  let casa,ospite,palette=null;
  let dueTribune,postiSuiLati,originariPregara,postiPregara,apertura=false;
  function cambiaPubblico(piena){
    if(piena===apertura)return;
    if(piena&&!postiPregara){originariPregara=postiTridimensionali(true);postiPregara=preparaPosti(originariPregara);}
    posti=piena?postiPregara:postiPartita;postiOriginari=piena?originariPregara:originariPartita;
    appoggi=posti.filter(p=>p.seduto&&p.tipo===3);postiSuiLati=null;dueTribune=null;apertura=piena;piano=null;
  }
  function adattaTribune(entrambiILati){
    const nuovaCasa=squadre[0]?.profiloCostume,nuoviOspiti=squadre[1]?.profiloCostume;
    if(dueTribune===entrambiILati && casa===nuovaCasa && ospite===nuoviOspiti)return;
    if(casa!==nuovaCasa || ospite!==nuoviOspiti){
      casa=nuovaCasa;ospite=nuoviOspiti;palette=paletteTifoserie(casa,ospite);
    }
    dueTribune=entrambiILati;
    if(dueTribune) postiSuiLati??=postiSuDueTribune(postiOriginari);
    const destinazioni=dueTribune?postiSuiLati:postiOriginari;
    const q=new THREE.Quaternion(), pos=new THREE.Vector3();
    for(const [i,p] of posti.entries()){
      const {x,y,z,ry,squadra}=destinazioni[i];Object.assign(p,{x,y,z,ry,squadra});
      p.centro.set(x,y+1.1,z);p.matrice.compose(pos.set(x,y,z),q.setFromAxisAngle(UP,ry),UNIT);
      const asset=assets[p.tipo];
      p.matriceModello??=new THREE.Matrix4();
      p.matriceModello.multiplyMatrices(p.matrice,asset.baseMatrix);
      p.abito=abitoPubblico(p,i,asset.dati,palette,p.abito);
    }
    // I batch possono contenere gli stessi oggetti-persona nel nuovo
    // impianto: per questo cambio ricarica una volta le matrici in GPU.
    for(const a of assets)for(const b of a.batches)b.caricati.length=0;
  }
  function vicino(asset){
    const model=clone(asset.gltf.scene),originale=asset.livelli.find(l=>l.nome==='original');
    const mesh=model.getObjectByName(originale.node),daTogliere=[];
    model.traverse(o=>{if(o.isMesh&&o!==mesh)daTogliere.push(o);});for(const o of daTogliere)o.removeFromParent();
    mesh.frustumCulled=false;
    mesh.material=materialePubblico(asset.materiale,asset.dati,asset.altezza,false,asset.maschere);
    const obj=new THREE.Group();obj.add(model);root.add(obj);obj.visible=false;
    const mixer=new THREE.AnimationMixer(model),azioni=asset.gltf.animations.map(c=>mixer.clipAction(c).setLoop(THREE.LoopRepeat,Infinity));
    return {obj,mesh,mixer,azioni,usato:false};
  }
  let appoggi=posti.filter(p=>p.seduto&&p.tipo===3);
  const pedane=new THREE.InstancedMesh(new THREE.BoxGeometry(.44,.046,.21),new THREE.MeshLambertMaterial({color:0xaab9c2}),160);
  pedane.name='Poggiapiedi 3D';pedane.frustumCulled=false;pedane.count=0;root.add(pedane);
  const frustum=new THREE.Frustum(),pv=new THREE.Matrix4(),inv=new THREE.Matrix4(),v=new THREE.Vector3(),sphere=new THREE.Sphere(new THREE.Vector3(),1.7),box=new THREE.Box3();
  // v2.75: nel prepartita la tribuna si decide una volta per inquadratura (Ale: «i tifosi che in un fotogramma ci
  // sono e poi spariscono»). Ogni posto ha un numero d'ordine che non dipende dalla camera ed entra chi sta sotto la
  // soglia dell'inquadratura. Il numero è lo stesso per cinque posti vicini: quando la tribuna non può essere piena
  // restano gruppetti di tifosi seduti insieme, non persone sparse una per una, e sono gli stessi da un'inquadratura all'altra.
  let piano=null;
  const inUso=p=>!(scene.userData.campoInMare&&p.ry===0)&&!(scene.userData.soloTribunaLunga&&p.ry!==0);
  function ordineComitiva(p,i){
    const lungo=p.ry===0?p.x:p.z,fila=Math.round(p.y/.17);
    const comitiva=Math.floor((lungo+60)/2.6+fila*.37);      // 2,6 m: cinque posti; di fila in fila i gruppi sono sfalsati
    const u=(comitiva*.6180339887498949+fila*.7548776662466927+(p.ry===0?0:p.ry>0?.33:.67))%1;
    return u*.999+(i%8)*1e-4;
  }
  // campioni: per ogni momento dell'inquadratura la vista della camera e i triangoli che restano alla tribuna.
  // La soglia è la più alta che in ogni momento lascia in quadro solo i tifosi che ci stanno.
  function pianifica(chiave,campioni,profilo='bilanciata'){
    if(!chiave){piano=null;return 1;}
    cambiaPubblico(true);adattaTribune(scene.userData.disposizioneTribune==='due-lati');
    const quota=TRIBUNA[profilo].quotaSfondo,usati=posti.filter(inUso),inVista=[];
    for(const [i,p] of posti.entries())p.ordine=ordineComitiva(p,i);
    let soglia=1;
    for(const c of campioni){
      inVista.length=0;
      if(c.vista)frustum.setFromProjectionMatrix(c.vista);
      for(const p of usati){
        if(c.vista){sphere.center.copy(p.centro);if(!frustum.intersectsSphere(sphere))continue;}
        inVista.push(p.ordine);
      }
      const quanti=Math.floor(Math.max(0,c.disponibile)*quota/COSTO_MINIMO);
      if(quanti<inVista.length)soglia=Math.min(soglia,inVista.sort((a,b)=>a-b)[quanti]);
    }
    piano={chiave,soglia,quota,profilo,campioni,forzati:0};
    return soglia;
  }
  // Triangoli che i tifosi già ammessi chiedono in questo fotogramma: gli atleti in primo piano non li consumano.
  function impegno(camera){
    if(!piano)return 0;
    pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(pv);
    let n=0;
    for(const p of posti){
      if(p.ordine>=piano.soglia||!inUso(p))continue;
      sphere.center.copy(p.centro);if(frustum.intersectsSphere(sphere))n++;
    }
    return Math.ceil(n*COSTO_MINIMO/piano.quota);
  }
  let tempo=0,fino=0,datiUltimi={persone:posti.length,visibili:0,triangoli:0,chiamate:0,qualitaRidotta:0};
  function cambiaReazione(stato,squadra,origine){
    comuni.uPrima.value=comuni.uEvento.value;comuni.uSquadraPrima.value=comuni.uSquadra.value;
    comuni.uPrimaOrigine.value=comuni.uOrigine.value;comuni.uPrimaTurno.value=comuni.uTurno.value;
    comuni.uPrimaInizio.value=comuni.uInizio.value;comuni.uInizio.value=tempo;
    comuni.uEvento.value=stato;comuni.uSquadra.value=squadra;comuni.uOrigine.value=origine;
    if(stato)comuni.uTurno.value=(comuni.uTurno.value+1)%60;
  }
  function evento(tipo,testo,n={}){
    testo=n.titolo||testo;
    let stato,durata;
    if(tipo==='gol'||tipo==='rigore'&&testo==='Gol ai rigori'){
      const contesto=n.extra?.contestoGol;
      // Stessa lettura del punteggio usata dal replay: applausi sul largo
      // vantaggio, esultanza più lunga per il pareggio o il sorpasso decisivo.
      stato=contesto==='ampioVantaggio'?2:3;
      durata=stato===2?2.3:contesto==='decisivo'||contesto==='pareggio'?5:4;
    }
    else if(tipo==='parata'&&testo==='Parata!'){stato=n.extra?.nome?3:2;durata=n.extra?.nome?3:1.8;}      // v2.31: bloccata a due mani, la tribuna si alza
    else if(tipo==='ripresa'&&testo==='Via!'){stato=4;durata=2;}
    else return;
    const squadra=n.squadra??n.p?.team;
    const origine=n.p?.x??0;
    cambiaReazione(stato,squadra?.idx??-1,origine);fino=tempo+durata;
  }
  function attesa(p){
    if(!p){
      if(comuni.uEvento.value===1)cambiaReazione(0,-1,comuni.uOrigine.value);
      return false;
    }
    if(comuni.uEvento.value!==0)return false;
    cambiaReazione(1,p.team.idx,p.x);fino=tempo+1.2;
    return true;
  }
  // v1.68: la tribuna spinge nel finale punto a punto e saluta il fischio finale (stati come in «evento»). Non copre un gol.
  function tifo(stato,squadra,origine,durata){
    if(comuni.uEvento.value===3)return;
    cambiaReazione(stato,squadra,origine);fino=tempo+durata;
  }
  function aggiorna(dt){
    tempo+=Math.max(0,dt);comuni.uTempo.value=tempo;
    if(comuni.uEvento.value&&tempo>=fino)cambiaReazione(0,-1,comuni.uOrigine.value);
  }
  function prepara(camera,altezza,costoBase={triangoli:0,chiamate:0},profilo='bilanciata',piena=false,margineStabile=null){
    cambiaPubblico(piena);
    // Se a metà inquadratura cambia la qualità grafica, il conto si rifà una volta con la quota nuova.
    if(piena&&margineStabile!==null&&piano&&piano.profilo!==profilo)pianifica(piano.chiave,piano.campioni,profilo);
    const fisso=piena&&margineStabile!==null?piano:null;
    const tribuna=TRIBUNA[profilo];
    adattaTribune(scene.userData.disposizioneTribune==='due-lati');
    pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(pv);inv.copy(camera.matrixWorldInverse);
    for(const a of assets){for(const b of a.batches){b.posti.length=0;b.mesh.count=0;}for(const c of a.pool){c.usato=false;c.obj.visible=false;}}
    const visibili=[],soglieDettaglio=[tribuna.soglia300,tribuna.soglia1200,PRIMO_PIANO_PX,160];
    for(const p of posti){
      if(scene.userData.campoInMare&&p.ry===0)continue; // a Poetto il lato lungo è aperto sul mare
      if(scene.userData.soloTribunaLunga&&p.ry!==0)continue; // Foro e Bianchi: testate libere
      if(fisso&&p.ordine>=fisso.soglia)continue;
      const a=assets[p.tipo],c=a.dati.clips[clipDi(p,comuni.uEvento.value,comuni.uSquadra.value,a,comuni.uTurno.value)];
      if(c.bounds){
        box.min.fromArray(c.bounds.min);box.max.fromArray(c.bounds.max);
        if(tempo-comuni.uInizio.value-attesaTifo(p.x,p.fase,comuni.uOrigine.value)<.24){
          const prima=a.dati.clips[clipDi(p,comuni.uPrima.value,comuni.uSquadraPrima.value,a,comuni.uPrimaTurno.value)].bounds;
          if(prima){box.expandByPoint(v.fromArray(prima.min));box.expandByPoint(v.fromArray(prima.max));}
          box.expandByScalar(.12);
        }
        box.applyMatrix4(p.matriceModello);
        if(!frustum.intersectsBox(box))continue;
      }else{sphere.center.copy(p.centro);if(!frustum.intersectsSphere(sphere))continue;}
      const profondita=-v.copy(p.centro).applyMatrix4(inv).z;
      if(profondita<=.1)continue;
      // Il dettaglio dipende dalla porzione effettivamente inquadrata, non
      // dall'altezza di una sagoma ipotetica che può essere quasi tutta fuori.
      let px;
      if(c.bounds){
        let basso=Infinity,alto=-Infinity;
        for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
          v.set(x,y,z).project(camera);basso=Math.min(basso,v.y);alto=Math.max(alto,v.y);
        }
        px=Math.max(0,Math.min(1,alto)-Math.max(-1,basso))*altezza/2;
      }else px=1.8*altezza/(2*Math.tan(camera.fov*Math.PI/360)*profondita);
      let desiderato=px>=160?'original':px>=PRIMO_PIANO_PX?'near4000':px>=tribuna.soglia1200?'mid1200':px>=tribuna.soglia300?'far300-profile':'far180-profile';
      if(fisso){
        // Dentro la stessa inquadratura il modello cambia solo se la grandezza supera la soglia con un margine.
        let d=0;
        for(let l=0;l<4;l++){
          const tenuta=p.pianoDettaglio!==fisso ? 1 : p.dettaglio>l ? .88 : 1.12;
          if(px<soglieDettaglio[l]*tenuta)break;
          d=l+1;
        }
        desiderato=livelliPubblico[d];p.pianoDettaglio=fisso;p.dettaglio=d;
      }
      visibili.push({p,px,desiderato,nome:'far180-profile'});
    }
    visibili.sort((a,b)=>b.px-a.px);
    const livelli=livelliPubblico;
    const costo=(p,n)=>assets[p.tipo].livelli.find(l=>l.nome===n).triangoli;
    const poggia=p=>p.seduto&&p.tipo===3?12:0;
    const margineOra=Math.max(0,BUDGET_TRI-costoBase.triangoli),esclusi=[];
    let margine=margineOra;
    if(fisso){
      // Il margine dell'inquadratura è deciso prima: non sale e scende con il dettaglio degli atleti.
      let minimo=0,sfondo=0;
      for(const e of visibili){const t=costo(e.p,e.nome)+poggia(e.p);minimo+=t;if(e.px<PRIMO_PIANO_PX)sfondo+=t;}
      margine=Math.min(margineOra,Math.max(margineStabile,minimo,Math.ceil(sfondo/tribuna.quotaSfondo)));
    }
    const limiteSfondo=Math.floor(margine*tribuna.quotaSfondo);
    // La lista è già ordinata per altezza visibile. Tra 70 e 160 pixel CSS la
    // camera si avvicina abbastanza da distinguere il volto e le dita.
    const figuraMaggiorePx=visibili[0]?.px??0;
    const u=clamp((figuraMaggiorePx-70)/(160-70),0,1);
    const limite=Math.floor(limiteSfondo+(margine-limiteSfondo)*u*u*(3-2*u));
    let totale=0,triangoliSfondo=0,vicini=0;
    for(const e of visibili){
      const triangoli=costo(e.p,e.nome)+poggia(e.p);
      totale+=triangoli;
      if(e.px<PRIMO_PIANO_PX)triangoliSfondo+=triangoli;
    }
    // In una vista molto larga si riduce la densità dello sfondo più piccolo.
    // I modelli vicini conservano volume e dettagli; nessun atleta viene tolto.
    if(fisso&&(totale>limite||triangoliSfondo>limiteSfondo)){
      // Solo se il conto non torna: escono gli ultimi dell'ordine, e restano fuori fino al prossimo stacco.
      visibili.sort((a,b)=>a.p.ordine-b.p.ordine);
      let n=visibili.length;
      for(let t=totale,s=triangoliSfondo;n>0&&(t>limite||s>limiteSfondo);){
        const e=visibili[--n],triangoli=costo(e.p,e.nome)+poggia(e.p);
        t-=triangoli;if(e.px<PRIMO_PIANO_PX)s-=triangoli;
      }
      fisso.forzati+=visibili.length-n;fisso.soglia=visibili[n]?.p.ordine??0;
      // In coda i più piccoli fra quelli da togliere: il ciclo qui sotto li leva uno a uno.
      const restano=visibili.slice(0,n).sort((a,b)=>b.px-a.px),tolti=visibili.slice(n);
      visibili.length=0;visibili.push(...restano,...tolti);
    }
    while((totale>limite||triangoliSfondo>limiteSfondo)&&visibili.length){
      const e=visibili.pop(),triangoli=costo(e.p,e.nome)+poggia(e.p);
      totale-=triangoli;
      if(e.px<PRIMO_PIANO_PX)triangoliSfondo-=triangoli;
      esclusi.push(e);
    }
    const ids=new Set(visibili.map(e=>e.p.id)),pedaneVisibili=appoggi.filter(p=>ids.has(p.id));
    const massimoVicini=Math.min(MAX_VICINI,Math.max(0,98-costoBase.chiamate-13));
    let ridotti=0;
    // Prima il dettaglio necessario di tutte le figure visibili, poi gli
    // originali più vicini: una persona non consuma il budget dei vicini.
    // v2.75: dentro un'inquadratura chi aveva già un modello più ricco lo tiene per primo; un altro sale solo se
    // avanza un po' di margine. Così il modello di un tifoso non va avanti e indietro quando il conto oscilla.
    const avuto=e=>fisso&&e.p.pianoModello===fisso?e.p.modello:-1;
    const riserva=fisso?Math.floor(limite*.04):0;
    for(let l=1;l<livelli.length;l++)for(const tenuti of fisso?[true,false]:[null])for(const e of visibili){
      if(tenuti!==null&&(avuto(e)>=l)!==tenuti)continue;
      if(l<=livelli.indexOf(e.desiderato)&&livelli.indexOf(e.nome)===l-1){
        const n=livelli[l],cpu=l>=3,delta=costo(e.p,n)-costo(e.p,e.nome),attesa=tenuti===false?riserva:0;
        if(totale+delta>limite-attesa||cpu&&e.nome!=='near4000'&&vicini>=massimoVicini)continue;
        if(e.px<PRIMO_PIANO_PX){
          if(triangoliSfondo+delta>limiteSfondo-attesa)continue;
          triangoliSfondo+=delta;
        }
        if(cpu&&e.nome!=='near4000')vicini++;
        totale+=delta;e.nome=n;
      }
    }
    if(fisso)for(const e of visibili){e.p.pianoModello=fisso;e.p.modello=livelli.indexOf(e.nome);}
    ridotti=visibili.filter(e=>e.nome!==e.desiderato).length;
    if(totale>limite)throw Error('Budget pubblico insufficiente anche al dettaglio minimo: '+JSON.stringify({totale,limite,tempo,evento:comuni.uEvento.value,base:costoBase,visibili:visibili.length}));
    for(const e of visibili){
      const {p,nome}=e,a=assets[p.tipo];p.livello=livelli.indexOf(nome);
      if(p.livello<3){a.batches.find(b=>b.nome===nome).posti.push(p);continue;}
      let c=a.pool.find(c=>!c.usato);if(!c){c=vicino(a);a.pool.push(c);}c.usato=true;c.obj.visible=true;
      c.obj.position.set(p.x,p.y,p.z);c.obj.rotation.y=p.ry;c.mesh.geometry=a.livelli.find(l=>l.nome===nome).geometry;
      c.mesh.material.userData.abito.copy(p.abito);
      const d=tempo-comuni.uInizio.value-attesaTifo(p.x,p.fase,comuni.uOrigine.value),k=clamp(d/.24,0,1),w=k*k*(3-2*k);
      for(const action of c.azioni)action.enabled=false;
      const i0=clipDi(p,comuni.uPrima.value,comuni.uSquadraPrima.value,a,comuni.uPrimaTurno.value),i1=clipDi(p,comuni.uEvento.value,comuni.uSquadra.value,a,comuni.uTurno.value);
      const t0=comuni.uPrima.value?Math.max(0,tempo-comuni.uPrimaInizio.value-attesaTifo(p.x,p.fase,comuni.uPrimaOrigine.value)):tempo;
      for(const [i,peso,t] of [[i0,1-w,t0],[i1,w,comuni.uEvento.value?Math.max(0,d):tempo]]){
        const action=c.azioni[i];if(peso===0)continue;action.enabled=true;action.setEffectiveWeight(i0===i1?1:peso);const guarda=a.gruppi[0].includes(i)||a.gruppi[6].includes(i);
        action.time=((guarda?tempo:t)+p.fase*a.dati.clips[i].durata)%a.dati.clips[i].durata;action.play();
      }
      c.mixer.update(0);
    }
    for(const a of assets)for(const b of a.batches){
      b.mesh.count=b.posti.length;
      let cambiati=false;
      for(let i=0;i<b.posti.length;i++){
        const p=b.posti[i];
        // La posa si anima sulla GPU. Un posto che conserva la stessa istanza
        // conserva anche matrice, tinta e fase già inviate al dispositivo.
        if(b.caricati[i]===p)continue;
        b.caricati[i]=p;cambiati=true;b.mesh.setMatrixAt(i,p.matriceModello);
        const abito=p.abito;b.mesh.geometry.attributes.aAbito.setXYZW(i,abito.x,abito.y,abito.z,abito.w);
        for(const [nome,val]of [['aFase',p.fase],['aSeduto',+p.seduto],['aSquadra',p.squadra],['aVariante',p.variante]])b.mesh.geometry.attributes[nome].setX(i,val);
      }
      if(cambiati){b.mesh.instanceMatrix.needsUpdate=true;for(const nome of ['aFase','aSeduto','aSquadra','aVariante','aAbito'])b.mesh.geometry.attributes[nome].needsUpdate=true;}
    }
    pedane.count=pedaneVisibili.length;
    const offset=new THREE.Vector3(),m=new THREE.Matrix4(),q=new THREE.Quaternion();
    pedaneVisibili.forEach((p,i)=>{q.setFromAxisAngle(UP,p.ry);offset.set(0,.019,.275).applyQuaternion(q).add(new THREE.Vector3(p.x,p.y,p.z));m.compose(offset,q,UNIT);pedane.setMatrixAt(i,m);});pedane.instanceMatrix.needsUpdate=true;
    const chiamate=assets.reduce((s,a)=>s+a.batches.filter(b=>b.mesh.count).length+a.pool.filter(c=>c.usato).length,0)+(pedane.count?1:0);
    datiUltimi={inquadratura:fisso?fisso.chiave:null,soglia:fisso?fisso.soglia:null,forzati:fisso?fisso.forzati:0,profilo,figuraMaggiorePx,limiteTriangoli:limite,persone:posti.length,visibili:visibili.length,triangoli:totale,chiamate,qualitaRidotta:ridotti,budgetEsclusi:esclusi.length,massimoPixelEscluso:Math.max(0,...esclusi.map(e=>e.px)),viciniSemplificati:visibili.filter(e=>livelli.indexOf(e.desiderato)>=3&&livelli.indexOf(e.nome)<3).length,base:costoBase,livelli:Object.fromEntries(livelli.map(n=>[n,visibili.filter(e=>e.nome===n).length])),massimoPixelRidotto:Math.max(0,...visibili.filter(e=>e.nome!==e.desiderato).map(e=>e.px))};
    if(chiamate+costoBase.chiamate>=100)throw Error('Budget chiamate pubblico superato');
  }
  return {root,evento,attesa,tifo,aggiorna,prepara,pianifica,impegno,diagnosi:()=>({...datiUltimi,tempo,evento:comuni.uEvento.value,tipo:'personaggi-3d',
    tifoserie:palette?.map(t=>({codice:t.codice,principale:t.principale.getHex(),secondo:t.secondo?.getHex()??null}))??[]})};
}
