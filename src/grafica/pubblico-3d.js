// Personaggi volumetrici del pacchetto di Ale. Scheletri originali vicino;
// le figure lontane usano le stesse pose su geometrie 3D con meno triangoli.
import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {postiPubblico} from './posti-pubblico.js';
const UP=new THREE.Vector3(0,1,0),UNIT=new THREE.Vector3(1,1,1);
const BUDGET_TRI=149500,MAX_VICINI=40;
const NOMI=['idle_watch','clap','wave_arms','fist_pump','cheer_bounce','cheer_goal','sit_idle','sit_clap','sit_cheer'];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function gruppo(p,evento,squadra){
  if(squadra>=0&&p.squadra!==2&&p.squadra!==squadra)return p.seduto?6:0;
  if(evento<2)return p.seduto?6:0;
  if(p.seduto)return evento>2?8:7;
  if(evento===2)return p.variante%2?3:1;
  return evento===3?1+p.variante%5:2;
}
function clipDi(p,evento,squadra,asset){
  const g=gruppo(p,evento,squadra),indici=asset.gruppi[g];return indici[(p.variante%4)%indici.length];
}
function preparaGPU(asset,geometria,capacita,comuni){
  const g=geometria.clone();
  for(const nome of ['aFase','aSeduto','aSquadra','aVariante'])g.setAttribute(nome,new THREE.InstancedBufferAttribute(new Float32Array(capacita),1).setUsage(THREE.DynamicDrawUsage));
  const materiale=asset.materiale.clone();
  materiale.onBeforeCompile=sh=>{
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
      float gruppo(float stato,float squadra){
        if(squadra>=0.&&aSquadra<1.5&&abs(aSquadra-squadra)>.5)return aSeduto>.5?6.:0.;
        if(stato<1.5)return aSeduto>.5?6.:0.;
        if(aSeduto>.5)return stato>2.5?8.:7.;
        if(stato<2.5)return mod(aVariante,2.)>.5?3.:1.;
        return stato<3.5?1.+mod(aVariante,5.):2.;
      }
      float fotogramma(float stato,float squadra,float eta){
        int g=int(gruppo(stato,squadra));
        int c=int(uGruppi[g*4+int(mod(aVariante,4.))]+.5);
        vec3 clip=uClip[c];
        return clip.x+floor(fract(eta/clip.z+aFase)*clip.y);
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
      float attesa=aFase*.28;
      float k=smoothstep(0.,.24,uTempo-uInizio-attesa);
      float frame0=fotogramma(uPrima,uSquadraPrima,uPrima<1.5?uTempo:max(0.,uTempo-uPrimaInizio-attesa));
      float frame1=fotogramma(uEvento,uSquadra,max(0.,uTempo-uInizio-attesa));
      if(uEvento<1.5)frame1=fotogramma(uEvento,uSquadra,uTempo);
      mat4 posa=pelle(frame1);
      if(k<.999)posa=pelle(frame0)*(1.-k)+posa*k;
      objectNormal=mat3(posa)*objectNormal;
      #ifdef USE_TANGENT
        objectTangent=mat3(posa)*objectTangent;
      #endif
    `).replace('#include <begin_vertex>','#include <begin_vertex>\n transformed=(posa*vec4(transformed,1.)).xyz;');
  };
  materiale.customProgramCacheKey=()=>'pubblico-pelle-3d-v097';
  const mesh=new THREE.InstancedMesh(g,materiale,capacita);mesh.count=0;mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);return mesh;
}
export function postiTridimensionali(){
  return postiPubblico().filter((p,i)=>{
    const principale=p.z<-16,r=principale?Math.round((p.y-.3)/.52)-1:Math.round((p.y-.34)/.34)-1;
    return principale?[0,3,6].includes(r)&&i%3!==2:[0,2].includes(r);
  }).map((p,i)=>{
    if(p.z>=-16){const offset=[.1017,.1907,.1076,.1042][p.tipo];return {...p,x:p.x+Math.sign(p.x)*offset};}
    const r=Math.round((p.y-.3)/.52)-1;
    if(p.z<-16&&r===3&&i%7===0)return {...p,seduto:false,z:-17.9-r*.82-.1};
    return p;
  });
}
export function creaPubblico3D(scene,manifest,caricati){
  const root=new THREE.Group();root.name='Pubblico 3D — GLB di Ale';root.userData.pubblico3D=true;scene.add(root);
  const comuni={uTempo:{value:0},uInizio:{value:-100},uPrimaInizio:{value:0},uEvento:{value:0},uPrima:{value:0},uSquadra:{value:-1},uSquadraPrima:{value:-1}};
  const posti=postiTridimensionali().map((p,i)=>{
    const q=new THREE.Quaternion().setFromAxisAngle(UP,p.ry),m=new THREE.Matrix4().compose(new THREE.Vector3(p.x,p.y,p.z),q,UNIT);
    return {...p,id:i,variante:(i*17+Math.floor(p.fase*37))%12,matrice:m,centro:new THREE.Vector3(p.x,p.y+1.1,p.z),livello:-1};
  });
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
    const asset={dati,gltf,palette,livelli,materiale,gruppi,tuttePose,baseMatrix:originale.nodo.matrixWorld.clone(),bind:new THREE.Matrix4().fromArray(dati.bindMatrix),bindInv:new THREE.Matrix4().fromArray(dati.bindMatrixInverse),batches:[],pool:[]};
    for(const nome of ['far180-profile','far300-profile','mid1200']){
      const livello=livelli.find(l=>l.nome===nome),mesh=preparaGPU(asset,livello.geometry,posti.length,comuni);
      mesh.name='Tifosi 3D '+dati.nome+' '+nome;root.add(mesh);asset.batches.push({nome,livello,mesh,posti:[]});
    }
    return asset;
  });
  function vicino(asset){
    const model=clone(asset.gltf.scene),originale=asset.livelli.find(l=>l.nome==='original');
    const mesh=model.getObjectByName(originale.node),daTogliere=[];
    model.traverse(o=>{if(o.isMesh&&o!==mesh)daTogliere.push(o);});for(const o of daTogliere)o.removeFromParent();
    mesh.frustumCulled=false;
    const obj=new THREE.Group();obj.add(model);root.add(obj);obj.visible=false;
    const mixer=new THREE.AnimationMixer(model),azioni=asset.gltf.animations.map(c=>mixer.clipAction(c).setLoop(THREE.LoopRepeat,Infinity));
    return {obj,mesh,mixer,azioni,usato:false};
  }
  const appoggi=posti.filter(p=>p.seduto&&p.tipo===3),pedane=new THREE.InstancedMesh(new THREE.BoxGeometry(.44,.046,.21),new THREE.MeshLambertMaterial({color:0xaab9c2}),appoggi.length);
  pedane.name='Poggiapiedi 3D';pedane.frustumCulled=false;pedane.count=0;root.add(pedane);
  const frustum=new THREE.Frustum(),pv=new THREE.Matrix4(),inv=new THREE.Matrix4(),v=new THREE.Vector3(),sphere=new THREE.Sphere(new THREE.Vector3(),1.7),box=new THREE.Box3(),world=new THREE.Matrix4();
  let tempo=0,fino=0,datiUltimi={persone:posti.length,visibili:0,triangoli:0,chiamate:0,qualitaRidotta:0};
  function evento(tipo,testo,n={}){
    testo=n.titolo||testo;
    let stato=0,durata=0;if(tipo==='gol'){stato=3;durata=4;}else if(tipo==='parata'){stato=2;durata=1.8;}else if(tipo==='ripresa'&&testo==='Via!'){stato=4;durata=2;}
    if(!stato)return;
    comuni.uPrima.value=comuni.uEvento.value;comuni.uSquadraPrima.value=comuni.uSquadra.value;comuni.uPrimaInizio.value=comuni.uInizio.value;
    comuni.uEvento.value=stato;comuni.uSquadra.value=n.squadra?.idx??n.p?.team?.idx??-1;comuni.uInizio.value=tempo;fino=tempo+durata;
  }
  function aggiorna(dt){
    tempo+=Math.max(0,dt);comuni.uTempo.value=tempo;
    if(comuni.uEvento.value&&tempo>=fino){comuni.uPrima.value=comuni.uEvento.value;comuni.uSquadraPrima.value=comuni.uSquadra.value;comuni.uPrimaInizio.value=comuni.uInizio.value;comuni.uEvento.value=0;comuni.uInizio.value=tempo;}
  }
  function prepara(camera,altezza,costoBase={triangoli:0,chiamate:0}){
    pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(pv);inv.copy(camera.matrixWorldInverse);
    for(const a of assets){for(const b of a.batches){b.posti.length=0;b.mesh.count=0;}for(const c of a.pool){c.usato=false;c.obj.visible=false;}}
    const visibili=[];
    for(const p of posti){
      const a=assets[p.tipo],c=a.dati.clips[clipDi(p,comuni.uEvento.value,comuni.uSquadra.value,a)];
      if(c.bounds){
        box.set(new THREE.Vector3(...c.bounds.min),new THREE.Vector3(...c.bounds.max));
        if(tempo-comuni.uInizio.value-p.fase*.28<.24){
          const prima=a.dati.clips[clipDi(p,comuni.uPrima.value,comuni.uSquadraPrima.value,a)].bounds;
          if(prima){box.expandByPoint(new THREE.Vector3(...prima.min));box.expandByPoint(new THREE.Vector3(...prima.max));}
          box.expandByScalar(.12);
        }
        world.multiplyMatrices(p.matrice,a.baseMatrix);box.applyMatrix4(world);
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
      const desiderato=px>=160?'original':px>=38?'near4000':px>=20?'mid1200':px>=10?'far300-profile':'far180-profile';
      visibili.push({p,px,desiderato,nome:'far180-profile'});
    }
    visibili.sort((a,b)=>b.px-a.px);
    const livelli=['far180-profile','far300-profile','mid1200','near4000','original'];
    const costo=(p,n)=>assets[p.tipo].livelli.find(l=>l.nome===n).triangoli;
    const poggia=p=>p.seduto&&p.tipo===3?12:0;
    let totale=visibili.reduce((s,e)=>s+costo(e.p,e.nome)+poggia(e.p),0),vicini=0;
    const limite=Math.max(0,BUDGET_TRI-costoBase.triangoli),esclusi=[];
    // In una vista molto larga si riduce la densità dello sfondo più piccolo.
    // I modelli vicini conservano volume e dettagli; nessun atleta viene tolto.
    while(totale>limite&&visibili.length){const e=visibili.pop();totale-=costo(e.p,e.nome)+poggia(e.p);esclusi.push(e);}
    const ids=new Set(visibili.map(e=>e.p.id)),pedaneVisibili=appoggi.filter(p=>ids.has(p.id));
    const massimoVicini=Math.min(MAX_VICINI,Math.max(0,98-costoBase.chiamate-13));
    let ridotti=0;
    // Prima il dettaglio necessario di tutte le figure visibili, poi gli
    // originali più vicini: una persona non consuma il budget dei vicini.
    for(let l=1;l<livelli.length;l++)for(const e of visibili){
      if(l<=livelli.indexOf(e.desiderato)&&livelli.indexOf(e.nome)===l-1){
        const n=livelli[l],cpu=l>=3,delta=costo(e.p,n)-costo(e.p,e.nome);
        if(totale+delta>limite||cpu&&e.nome!=='near4000'&&vicini>=massimoVicini)continue;
        if(cpu&&e.nome!=='near4000')vicini++;
        totale+=delta;e.nome=n;
      }
    }
    ridotti=visibili.filter(e=>e.nome!==e.desiderato).length;
    if(totale>limite)throw Error('Budget pubblico insufficiente anche al dettaglio minimo: '+JSON.stringify({totale,limite,tempo,evento:comuni.uEvento.value,base:costoBase,visibili:visibili.length}));
    for(const e of visibili){
      const {p,nome}=e,a=assets[p.tipo];p.livello=livelli.indexOf(nome);
      if(p.livello<3){a.batches.find(b=>b.nome===nome).posti.push(p);continue;}
      let c=a.pool.find(c=>!c.usato);if(!c){c=vicino(a);a.pool.push(c);}c.usato=true;c.obj.visible=true;
      c.obj.position.set(p.x,p.y,p.z);c.obj.rotation.y=p.ry;c.mesh.geometry=a.livelli.find(l=>l.nome===nome).geometry;
      const d=tempo-comuni.uInizio.value-p.fase*.28,k=clamp(d/.24,0,1),w=k*k*(3-2*k);
      for(const action of c.azioni)action.enabled=false;
      const i0=clipDi(p,comuni.uPrima.value,comuni.uSquadraPrima.value,a),i1=clipDi(p,comuni.uEvento.value,comuni.uSquadra.value,a);
      const t0=comuni.uPrima.value?Math.max(0,tempo-comuni.uPrimaInizio.value-p.fase*.28):tempo;
      for(const [i,peso,t] of [[i0,1-w,t0],[i1,w,comuni.uEvento.value?Math.max(0,d):tempo]]){
        const action=c.azioni[i];if(peso===0)continue;action.enabled=true;action.setEffectiveWeight(i0===i1?1:peso);action.time=(t+p.fase*a.dati.clips[i].durata)%a.dati.clips[i].durata;action.play();
      }
      c.mixer.update(0);
    }
    for(const a of assets)for(const b of a.batches){
      b.mesh.count=b.posti.length;
      for(let i=0;i<b.posti.length;i++){
        const p=b.posti[i];b.mesh.setMatrixAt(i,p.matrice.clone().multiply(a.baseMatrix));
        for(const [nome,val]of [['aFase',p.fase],['aSeduto',+p.seduto],['aSquadra',p.squadra],['aVariante',p.variante]])b.mesh.geometry.attributes[nome].setX(i,val);
      }
      if(b.mesh.count){b.mesh.instanceMatrix.needsUpdate=true;for(const nome of ['aFase','aSeduto','aSquadra','aVariante'])b.mesh.geometry.attributes[nome].needsUpdate=true;}
    }
    pedane.count=pedaneVisibili.length;
    const offset=new THREE.Vector3(),m=new THREE.Matrix4(),q=new THREE.Quaternion();
    pedaneVisibili.forEach((p,i)=>{q.setFromAxisAngle(UP,p.ry);offset.set(0,.019,.275).applyQuaternion(q).add(new THREE.Vector3(p.x,p.y,p.z));m.compose(offset,q,UNIT);pedane.setMatrixAt(i,m);});pedane.instanceMatrix.needsUpdate=true;
    const chiamate=assets.reduce((s,a)=>s+a.batches.filter(b=>b.mesh.count).length+a.pool.filter(c=>c.usato).length,0)+(pedane.count?1:0);
    datiUltimi={persone:posti.length,visibili:visibili.length,triangoli:totale,chiamate,qualitaRidotta:ridotti,budgetEsclusi:esclusi.length,massimoPixelEscluso:Math.max(0,...esclusi.map(e=>e.px)),viciniSemplificati:visibili.filter(e=>livelli.indexOf(e.desiderato)>=3&&livelli.indexOf(e.nome)<3).length,base:costoBase,livelli:Object.fromEntries(livelli.map(n=>[n,visibili.filter(e=>e.nome===n).length])),massimoPixelRidotto:Math.max(0,...visibili.filter(e=>e.nome!==e.desiderato).map(e=>e.px))};
    if(chiamate+costoBase.chiamate>=100)throw Error('Budget chiamate pubblico superato');
  }
  return {root,evento,aggiorna,prepara,diagnosi:()=>({...datiUltimi,tempo,evento:comuni.uEvento.value,tipo:'personaggi-3d'})};
}
