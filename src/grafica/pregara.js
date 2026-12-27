import * as THREE from 'three';
import { VIS } from '../scala-grafica.js';
import { acquaInquadrata } from '../audio.js';
import { aggiornaColori, attaccaCorpo } from './corpo.js';
import { preparaTribunaPregara } from './ambiente-animato.js';
import { stimacostoScena } from './limiti-disegno.js';
import { animateWater, ball3d, camera, contatti, freccia, mirino, passMark, renderer, ring, scene, schiuma, shadow } from './scena.js';
import { gocceMesh } from './acqua-eventi.js';
import { quotaSuperficie, tempoAcqua } from './sottacqua.js';
import { quotaGalleggiamentoVistaPalla, raggioVistaPalla } from './dimensioni-palla.js';
import { ESULTANZA_HD } from './esultanza-vista.js';
import { animaFigurante } from './pregara-animazioni.js';
import { dolce, posizionaPregara, preparaFiguranti, preparaScambi } from './pregara-coreografia.js';
import { DURATA_RISCALDAMENTO } from './pregara-esercizi.js';
import { dettaglioInquadratura, preparaAccappatoi, vestiFigurante } from './pregara-accappatoio.js';
export { preparaAccappatoi };
import { inquadraPregara } from './pregara-camera.js';
import { raccordaCameraContesa } from './render.js';

let regia=null;
// I cloni del modello condividono geometria, atlante e clip con la partita. Il
// pool è limitato alle due rose e viene staccato dalla scena quando finisce il filmato.
const rigDisponibili=[];
let attrezzatura;
const punto=new THREE.Vector3(),partenza=new THREE.Vector3(),arrivo=new THREE.Vector3(),qi=new THREE.Quaternion();
const trasformazione=new THREE.Object3D(),frustum=new THREE.Frustum(),vp=new THREE.Matrix4();
const sfera=new THREE.Sphere(new THREE.Vector3(),1.42);
function attore(scheda,indice){
  const t=scheda.team,g=scheda.scheda,n=scheda.num=g.num;
  const colori={costume:t.costume,profiloCostume:t.profiloCostume,calottina:scheda.isGK?0xd62828:t.calottina.cal,
    paraorecchie:scheda.isGK?0xf2f2ee:t.calottina.cal,testo:scheda.isGK?'#fff':t.calottina.testo};
  let R=rigDisponibili[indice];
  if(!R){R=rigDisponibili[indice]={g:new THREE.Group(),riserva:true,vecchi:[]};R.g.scale.setScalar(VIS);attaccaCorpo(R,colori,n,indice+1);}
  aggiornaColori(R,colori,n,g.profilo);R.g.name='Pregara · '+(g.nome||n);R.g.userData.pregaraNumero=n;
  scheda.mesh=R;return R.g;
}
function nuovoLotto(geo,mat,capacita,nome){
  const m=new THREE.InstancedMesh(geo,mat,capacita);m.name=nome;m.count=0;m.frustumCulled=false;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);return m;
}
function creaAttrezzatura(){
  const telo=document.createElement('canvas');telo.width=telo.height=64;
  const ctx=telo.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32);
  g.addColorStop(0,'rgba(28,38,44,0.56)');g.addColorStop(.38,'rgba(35,42,45,.35)');g.addColorStop(1,'rgba(36,47,49,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  const m=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(telo),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const suolo=new THREE.PlaneGeometry(1,1);suolo.rotateX(-Math.PI/2);
  const ombre=nuovoLotto(suolo,m,32,'Ombre a bordo vasca · pregara');
  const scie=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:false});
  scie.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vScia;').replace('#include <uv_vertex>','#include <uv_vertex>\nvScia=uv;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vScia;').replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=vScia*2.-1.;float r=length(p);float anello=(1.-smoothstep(.035,.18,abs(r-.73+.06*sin(9.*p.x+3.*p.y))))*(1.-smoothstep(.7,1.,r));
      float schiuma=.33+.43*smoothstep(-.4,.7,sin(p.x*23.+5.*p.y)*cos(p.y*18.-p.x*3.));
      diffuseColor=vec4(.78,.93,.97,.45*anello*schiuma);`);
  };
  const increspature=nuovoLotto(suolo,scie,32,'Contatti d’acqua · pregara');
  const palloni=nuovoLotto(ball3d.geometry,ball3d.material,8,'Palloni delle stazioni di riscaldamento');
  const gocce=nuovoLotto(new THREE.IcosahedronGeometry(1,0),new THREE.MeshBasicMaterial({color:0xc2ecf6,transparent:true,opacity:.66,depthWrite:false}),200,'Spruzzi dei tuffi');
  return {ombre,increspature,palloni,gocce};
}
function nascondi(o){if(o&&!regia.visibili.has(o)){regia.visibili.set(o,o.visible);o.visible=false;}}
export function apriScenaPregara({teams}){
  chiudiScenaPregara();
  void preparaAccappatoi();
  const root=new THREE.Group();root.name='Pregara';root.userData.pregara=true;
  const squadre=teams.map(preparaFiguranti),persone=squadre.flat();
  regia={root,squadre,persone,visibili:new Map(),acqua:tempoAcqua.value,ultimaFase:null,voli:new Map(),inQuadro:[],
    pos:camera.position.clone(),q:camera.quaternion.clone(),fov:camera.fov};
  for(const t of teams)for(const p of t.players)nascondi(p.mesh.g);
  for(const o of [ball3d,shadow,ring,mirino,passMark,freccia,schiuma,contatti,gocceMesh])nascondi(o);
  scene.traverse(o=>{if(o.userData.ombraDallaPosa)nascondi(o);if(o.userData.panchina3D){regia.panca=o;nascondi(o);}});
  attrezzatura??=creaAttrezzatura();
  for(const m of Object.values(attrezzatura)){m.count=0;root.add(m);}
  persone.forEach((p,i)=>{const g=attore(p,i);g.visible=false;root.add(g);});
  scene.add(root);
}
function istanza(lotto,x,y,z,sx,sz=sx,angolo=0){
  trasformazione.position.set(x,y,z);trasformazione.rotation.set(0,angolo,0);trasformazione.scale.set(sx,1,sz);trasformazione.updateMatrix();
  lotto.setMatrixAt(lotto.count++,trasformazione.matrix);
}
const manoTuffo=new THREE.Vector3(),altraManoTuffo=new THREE.Vector3();
function spruzzoTuffo(p,tempo){
  const k=p.tuffo,prese=p.mesh.corpo?.prese;
  if(!prese?.D||!prese.S)return false;
  prese.D.getWorldPosition(manoTuffo);prese.S.getWorldPosition(altraManoTuffo);
  if(altraManoTuffo.y<manoTuffo.y)manoTuffo.copy(altraManoTuffo);
  const precedente=p.contattoTuffo;
  if(!precedente||precedente.fase!==p.faseBordo||k<precedente.k)p.contattoTuffo={fase:p.faseBordo,k,tempo,ultimo:manoTuffo.clone(),impatto:null};
  const frame=p.contattoTuffo;
  const h=manoTuffo.y-quotaSuperficie(manoTuffo.x,manoTuffo.z);
  if(!frame.impatto&&k>.4&&frame.h>0&&h<=0){
    const fra=frame.h/(frame.h-h);
    frame.impatto=frame.ultimo.clone().lerp(manoTuffo,fra);
    frame.inizio=frame.tempo+(tempo-frame.tempo)*fra;
    if(p.i===0 && p.team.idx===0){
      punto.copy(frame.impatto).project(camera);
      acquaInquadrata('tuffo',.74,THREE.MathUtils.clamp(punto.x,-.55,.55));
    }
  }
  frame.k=k;frame.tempo=tempo;frame.h=h;frame.ultimo.copy(manoTuffo);
  if(!frame.impatto)return k<.85;
  const eta=tempo-frame.inizio;
  if(eta>.58)return false;
  const {x,z}=frame.impatto,lotto=attrezzatura.gocce;
  istanza(attrezzatura.increspature,x,quotaSuperficie(x,z)+.027,z,.26+2.03*eta,.23+1.53*eta,.23*p.i);
  for(let i=0;i<7&&lotto.count<lotto.instanceMatrix.count;i++){
    const angolo=p.i*1.618+i*2.40,oriz=.36+.18*(i%3),salita=1.38+.23*(i%4);
    const y=quotaSuperficie(x,z)+.035+salita*eta-4.9*eta*eta;
    if(y<.01)continue;
    const r=(.022+.004*(i%3))*(1-eta*.86);
    trasformazione.position.set(x+Math.cos(angolo)*oriz*(.14+eta),y,z+Math.sin(angolo)*oriz*(.14+eta));
    trasformazione.scale.set(r,1.36*r,r);trasformazione.rotation.set(0,angolo,0);trasformazione.updateMatrix();
    lotto.setMatrixAt(lotto.count++,trasformazione.matrix);
  }
  return true;
}
// Segui una coppia di nuotatori in quadro e la quota delle loro vere mani.
function ascoltaNuoto(p, cambio) {
  const prese = p.mesh.corpo?.prese;
  if(!prese?.D || !prese.S) return;
  for(const lato of ['D','S']){
    prese[lato].getWorldPosition(punto);
    const quota = punto.y-quotaSuperficie(punto.x,punto.z);
    const precedente = p.altezzaMani?.[lato];
    p.altezzaMani ??= {};
    p.altezzaMani[lato] = quota;
    if(!cambio && precedente>0 && quota<=0){
      const distanza = camera.position.distanceTo(punto);
      punto.project(camera);
      if(Math.abs(punto.x)<1 && Math.abs(punto.y)<1){
        acquaInquadrata('nuoto',.40/(1+.08*distanza),THREE.MathUtils.clamp(punto.x,-.55,.55));
      }
    }
  }
}
function centroMano(p,mano,destinazione){
  const C=p.mesh.corpo,osso=C?.prese[mano];
  if(!osso)return destinazione.set(p.x+.32*p.fx,.19,p.z+.32*p.fz);
  osso.getWorldPosition(destinazione);osso.getWorldQuaternion(qi);
  punto.copy(C.normaliPrese[mano]).applyQuaternion(qi).multiplyScalar(raggioVistaPalla-(C.distanzeSuperficiePrese[mano]||0));
  return destinazione.add(punto);
}
function disegnaPalloni(scambi){
  const lotto=attrezzatura.palloni;
  for(let i=0;i<scambi.length;i++){
    const {da,aChi,numero,volo,inPorta}=scambi[i],mano=p=>p.mano==='S'?'S':'D';
    centroMano(da,mano(da),partenza);
    centroMano(aChi,aChi.direzioneRicezione&&volo>0?(aChi.direzioneRicezione>0?'D':'S'):mano(aChi),arrivo);
    let voloPrima=regia.voli.get(i);
    if(!voloPrima||voloPrima.numero!==numero){voloPrima={numero,partenza:partenza.clone()};regia.voli.set(i,voloPrima);}
    if(volo<=0)voloPrima.partenza.copy(partenza);
    partenza.copy(voloPrima.partenza).lerp(arrivo,volo);partenza.y+=(inPorta?.23:.67)*4*volo*(1-volo);
    const pelo=quotaSuperficie(partenza.x,partenza.z)+quotaGalleggiamentoVistaPalla;
    istanza(lotto,partenza.x,Math.max(pelo,partenza.y),partenza.z,1,1,volo*6.4+numero);
  }
}
export function disegnaScenaPregara({fase,progresso,secondi,dt}){
  if(!regia)return;
  const cambio=fase!==regia.ultimaFase,{persone,squadre}=regia;
  for(const p of persone){p.riceve=0;p.direzioneRicezione=0;posizionaPregara(p,fase,progresso,secondi);}
  const scambi=fase==='acqua'?preparaScambi(squadre,progresso*DURATA_RISCALDAMENTO):[];
  for(const m of Object.values(attrezzatura))m.count=0;
  inquadraPregara(camera,fase,progresso,scene.userData.campoInMare,fase==='rientro'||fase==='tuffo'?squadre[0]?.[0]?.x:undefined,squadre[0][0].team.dir);
  if(fase==='linea')raccordaCameraContesa(dolce((progresso-.54)/.43),dt);
  animateWater(regia.acqua+secondi);
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  regia.inQuadro.length=0;
  for(const p of persone){
    const g=p.mesh.g;sfera.center.set(p.x,p.secco?.98:.25,p.z);
    g.visible=p.visibile&&frustum.intersectsSphere(sfera);
    const animaPalla=p.gesto==='tiro'||p.gesto==='portiere'||p.gesto==='passaggio';
    if(!g.visible&&!animaPalla)continue;
    vestiFigurante(p,fase);
    if(g.visible && p.mesh.corpo){
      punto.copy(sfera.center).project(camera);
      // Importa la grandezza sullo schermo: due compagni in secondo piano
      // non sottraggono dettaglio alle mani e ai visi al centro del saluto.
      const distanza=sfera.center.distanceTo(camera.position);
      p.altezzaInQuadro=1.8*camera.projectionMatrix.elements[5]/(2*Math.max(1,distanza));
      p.rilievoInQuadro=p.altezzaInQuadro/(1+.70*punto.x*punto.x+.26*punto.y*punto.y);
      regia.inQuadro.push(p);
    }
    animaFigurante(p,secondi,Math.min(.1,Math.max(0,dt)));

    const contattoInCorso=g.visible&&p.tuffo!==null&&spruzzoTuffo(p,secondi);
    if(p.secco){istanza(attrezzatura.ombre,p.x+.11,.327,p.z-.10,.66,.92,-Math.atan2(p.fz,p.fx));}
    else if(g.visible&&!contattoInCorso&&(p.tuffo===null||p.primaBracciata>.70)){
      const andatura=THREE.MathUtils.clamp(Math.hypot(p.vx,p.vz)/1.8,0,1);
      if(fase==='linea'&&andatura<.05)continue;
      const ondula=.93+.10*Math.sin(secondi*5+p.uid);
      const spinta=(fase==='linea'||fase==='cerchio')?andatura:(p.oriz>.5?1:0);
      const x=p.x-.33*spinta*p.fx,z=p.z-.33*spinta*p.fz;
      istanza(attrezzatura.increspature,x,quotaSuperficie(x,z)+.023,z,(.82+.75*spinta)*ondula,(.62+.16*spinta)*ondula,-Math.atan2(p.fz,p.fx));
    }
  }
  disegnaPalloni(scambi);
  for(const m of Object.values(attrezzatura)){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;}
  const h=renderer.domElement.clientHeight||innerHeight;
  const seduti=fase==='rientro'||fase==='cerchio'||fase==='linea';
  if(!regia.panca){regia.panca=scene.getObjectByName('Panchine delle nazionali');nascondi(regia.panca);}
  if(regia.panca)regia.panca.visible=seduti;
  const costo=stimacostoScena(scene,camera);
  regia.inQuadro.sort((a,b)=>b.rilievoInQuadro-a.rilievoInQuadro);
  let microfoni=0;
  for(const p of regia.inQuadro){
    const scatta=fase==='acqua'&&p.gesto==='scatto'&&p.postoEsercizio<2;
    const nuotaInLinea=(fase==='cerchio'||fase==='linea')&&p.oriz>.45&&Math.hypot(p.vx,p.vz)>.35;
    if((scatta||nuotaInLinea)&&microfoni<2){
      ascoltaNuoto(p,cambio||p.ultimoAscolto!==regia.ultimoFrame);
      p.ultimoAscolto=secondi;microfoni++;
    }
    const desiderato=p.altezzaInQuadro>.34?2:p.altezzaInQuadro>.13?1:0;
    for(let livello=desiderato;livello>0;livello--){
      // Lo stesso tetto del primo piano del marcatore lascia margine a
      // panchina e pubblico. Il cambio di geometria non aggiunge una draw.
      const extra=dettaglioInquadratura(p,livello,ESULTANZA_HD.limite-costo.triangoli);
      if(extra>0){costo.triangoli+=extra;break;}
    }
  }
  regia.ultimoFrame=secondi;
  preparaTribunaPregara(camera,h,costo,dt,cambio&&(fase==='tribuna'||fase==='presentazione'),seduti);
  renderer.info.reset();renderer.render(scene,camera);regia.ultimaFase=fase;
  return renderer.domElement;
}
export function chiudiScenaPregara(){
  if(!regia)return;
  scene.remove(regia.root);regia.root.clear();
  for(const [oggetto,visibile] of regia.visibili)oggetto.visible=visibile;
  camera.position.copy(regia.pos);camera.quaternion.copy(regia.q);camera.fov=regia.fov;
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);animateWater(regia.acqua);
  regia=null;
}
