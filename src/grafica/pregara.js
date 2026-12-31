import { coloriCorpoSquadra } from './colori-corpo-squadra.js';
import { scalaStatura } from '../aspetto.js';
import * as THREE from 'three';
import { VIS } from '../scala-grafica.js';
import { G } from '../costanti.js';
import { quotaBordo, SEMILARGHEZZA_VASCA } from './profilo-bordo.js';
import { acquaInquadrata, urtoLegno } from '../audio.js';
import { aggiornaColori, attaccaCorpo } from './corpo.js';
import { impegnoTribunaPregara, pianificaTribunaPregara, preparaGiuria, preparaTribunaPregara } from './ambiente-animato.js';
import { BUDGET_PUBBLICO } from './pubblico-3d.js';
import { FASI_PREGARA } from '../pregara-tempi.js';
import { stimacostoScena } from './limiti-disegno.js';
import { animateWater, ball3d, camera, contatti, freccia, mirino, passMark, renderer, ring, scene, schiuma, shadow } from './scena.js';
import { gocceMesh } from './acqua-eventi.js';
import { quotaSuperficie, tempoAcqua } from './sottacqua.js';
import { quotaGalleggiamentoVistaPalla, raggioVistaPalla } from './dimensioni-palla.js';
import { ESULTANZA_HD } from './esultanza-vista.js';
import { animaFigurante } from './pregara-animazioni.js';
import { dolce, posizionaPregara, preparaFiguranti, preparaScambi } from './pregara-coreografia.js';
import { DURATA_RISCALDAMENTO, GOL_PREGARA, traiettoriaGolPregara } from './pregara-esercizi.js';
import { costoFigurante, dettaglioInquadratura, preparaAccappatoi, vestiFigurante } from './pregara-accappatoio.js';
export { preparaAccappatoi };
import { inquadraPregara } from './pregara-camera.js';
import { TIRI_PREGARA, manoRipresa, pallaRipresa, ruoliRipresa } from './pregara-tiri.js';
import { raccordaCameraContesa } from './render.js';

let regia=null;
// v2.75: i tifosi non compaiono e non spariscono più a metà inquadratura (Ale: «i tifosi che in un fotogramma ci sono
// e poi spariscono»). Prima la tribuna prendeva a ogni fotogramma i triangoli avanzati dagli atleti; ora a ogni stacco
// si guarda avanti lungo l'inquadratura e si decide una volta quanti tifosi tenere.
export const FOLLA_PREGARA=Object.freeze({
  tettoAtleti:128000,  // con la tribuna in quadro gli atleti arrivano a circa 133.000 (136.000 senza tifosi alle spalle)
  tenuta:.1,           // un atleta cambia dettaglio solo se la sua grandezza passa la soglia di un decimo
  panchine:10200,      // le due panchine con le riserve, da lontano
  margine:5000,        // spruzzi, palloni e ombre, che cambiano da un fotogramma all'altro
  alSecondo:3,         // quante volte al secondo si guarda avanti
});
const cameraProva=new THREE.PerspectiveCamera(),soloAmbiente=new Set();
const SOGLIE_DETTAGLIO=[.13,.34];
// «avuto» è il dettaglio che l'atleta aveva un attimo prima nella stessa inquadratura: vicino alla soglia lo tiene.
function dettaglioPerAltezza(altezza,avuto=-1){
  let d=0;
  for(const [l,soglia] of SOGLIE_DETTAGLIO.entries()){
    if(altezza<=soglia*(avuto<0?1:avuto>l?1-FOLLA_PREGARA.tenuta:1+FOLLA_PREGARA.tenuta))break;
    d=l+1;
  }
  return d;
}
// I cloni del modello condividono geometria, atlante e clip con la partita. Il
// pool è limitato alle due rose e viene staccato dalla scena quando finisce il filmato.
const rigDisponibili=[];
let attrezzatura;
const punto=new THREE.Vector3(),partenza=new THREE.Vector3(),arrivo=new THREE.Vector3(),qi=new THREE.Quaternion();
const trasformazione=new THREE.Object3D(),frustum=new THREE.Frustum(),vp=new THREE.Matrix4();
const sfera=new THREE.Sphere(new THREE.Vector3(),1.42);
function attore(scheda,indice){
  const t=scheda.team,g=scheda.scheda,n=scheda.num=g.num;
  const colori=coloriCorpoSquadra(t,scheda.isGK);
  let R=rigDisponibili[indice];
  if(!R){
    R=rigDisponibili[indice]={g:new THREE.Group(),riserva:true,pregara:true,vecchi:[]};
    R.g.scale.setScalar(VIS);attaccaCorpo(R,colori,n,indice+1);
  }
  aggiornaColori(R,colori,n,g.profilo);R.g.name='Pregara · '+(g.nome||n);R.g.userData.pregaraNumero=n;
  scheda.mesh=R;return R.g;
}
function nuovoLotto(geo,mat,capacita,nome){
  const m=new THREE.InstancedMesh(geo,mat,capacita);m.name=nome;m.count=0;m.frustumCulled=false;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);return m;
}
// Stessi materiali e medesima quota d’onda del campo. I figuranti hanno
// buffer d’istanza propri: la presentazione non modifica gli effetti di gara.
function lottoAcqua(modello, attributi, capacita, nome){
  const g=new THREE.BufferGeometry();
  g.setIndex(modello.geometry.index);
  for(const key of ['position','uv'])g.setAttribute(key,modello.geometry.getAttribute(key));
  for(const key of attributi)g.setAttribute(key,new THREE.InstancedBufferAttribute(new Float32Array(capacita),1).setUsage(THREE.DynamicDrawUsage));
  return nuovoLotto(g,modello.material,capacita,nome);
}
function creaAttrezzatura(){
  const telo=document.createElement('canvas');telo.width=telo.height=64;
  const ctx=telo.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32);
  g.addColorStop(0,'rgba(28,38,44,0.56)');g.addColorStop(.38,'rgba(35,42,45,.35)');g.addColorStop(1,'rgba(36,47,49,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  const m=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(telo),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  m.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying float vOltreCimasa;')
      .replace('#include <project_vertex>',`vOltreCimasa=(modelMatrix*instanceMatrix*vec4(transformed,1.)).z-${SEMILARGHEZZA_VASCA.toFixed(2)};\n#include <project_vertex>`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vOltreCimasa;')
      .replace('#include <alphamap_fragment>','#include <alphamap_fragment>\ndiffuseColor.a*=smoothstep(0.,max(fwidth(vOltreCimasa),0.002),vOltreCimasa);');
  };
  const suolo=new THREE.PlaneGeometry(1,1);suolo.rotateX(-Math.PI/2);
  const ombre=nuovoLotto(suolo,m,32,'Ombre a bordo vasca · pregara');
  const menischi=lottoAcqua(contatti,['aForza','aVel'],32,'Contatti d’acqua · pregara');
  const increspature=lottoAcqua(schiuma,['aAlfa','aEta','aScia'],96,'Scie e impatti · pregara');
  const palloni=nuovoLotto(ball3d.geometry,ball3d.material,8,'Palloni delle stazioni di riscaldamento');
  const gocce=nuovoLotto(new THREE.IcosahedronGeometry(1,0),new THREE.MeshBasicMaterial({color:0xc2ecf6,transparent:true,opacity:.66,depthWrite:false}),200,'Spruzzi dei tuffi');
  return {ombre,menischi,increspature,palloni,gocce};
}
function nascondi(o){if(o&&!regia.visibili.has(o)){regia.visibili.set(o,o.visible);o.visible=false;}}
export function apriScenaPregara({teams}){
  chiudiScenaPregara();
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
const estremita=new THREE.Vector3(), altraEstremita=new THREE.Vector3();
const bacinoBagnato=new THREE.Vector3(), limiteBagnato=new THREE.Vector3();
function superficieSmossa(x,z,sx,sz,angolo,alfa,eta,scia=0){
  const lotto=attrezzatura.increspature,i=lotto.count;
  if(i>=lotto.instanceMatrix.count)return;
  const a=lotto.geometry.attributes;
  a.aAlfa.setX(i,alfa);a.aEta.setX(i,eta);a.aScia.setX(i,scia);
  istanza(lotto,x,.021,z,sx,sz,angolo);
}
function attraversamento(estremita,precedente,tempo){
  const h=estremita.y-quotaSuperficie(estremita.x,estremita.z);
  if(!precedente.impatto && precedente.h>0 && h<=0){
    const fra=precedente.h/(precedente.h-h);
    precedente.impatto=precedente.ultima.clone().lerp(estremita,fra);
    precedente.inizio=precedente.tempo+(tempo-precedente.tempo)*fra;
  }
  precedente.ultima.copy(estremita);precedente.tempo=tempo;precedente.h=h;
}
function spruzzoTuffo(p,tempo){
  const C=p.mesh.corpo;
  if(!C?.prese?.D || !C.ossa.puntaD)return false;
  const k=p.tuffo;
  if(!p.contattoTuffo||p.contattoTuffo.fase!==p.faseBordo||k<p.contattoTuffo.k){
    p.contattoTuffo={fase:p.faseBordo,k,mani:{ultima:new THREE.Vector3()},piedi:{ultima:new THREE.Vector3()}};
  }
  const frame=p.contattoTuffo;
  frame.k=k;
  // I palmi aprono una corona stretta; gli ultimi piedi trascinano aria nel
  // varco più tardi. Ogni impatto resta nel proprio punto e si dissipa lì.
  for(const piedi of [false,true]){
    const traccia=piedi?frame.piedi:frame.mani;
    (piedi?C.ossa.puntaD:C.prese.D).getWorldPosition(estremita);
    (piedi?C.ossa.puntaS:C.prese.S).getWorldPosition(altraEstremita);
    if(piedi?altraEstremita.y>estremita.y:altraEstremita.y<estremita.y)estremita.copy(altraEstremita);
    if(k>.34)attraversamento(estremita,traccia,tempo);
    if(!traccia.impatto)continue;
    const eta=tempo-traccia.inizio, vita=piedi?.83:.66;
    if(eta>vita)continue;
    const {x,z}=traccia.impatto;
    if(!piedi&&!traccia.ascoltato&&p.i===0&&p.team.idx===0){
      punto.copy(traccia.impatto).project(camera);
      acquaInquadrata('tuffo',.74,THREE.MathUtils.clamp(punto.x,-.55,.55));traccia.ascoltato=true;
    }
    const r=(piedi?.24:.12)+eta*(piedi?.98:1.04);
    superficieSmossa(x,z,r,r*.87,.23*p.i,(1-eta/vita)*.95,eta/vita);
    const lotto=attrezzatura.gocce;
    // L'acqua spinta verso l'esterno resta attaccata alla superficie prima
    // di dividersi in gocce. Il secondo impatto, dei piedi, sposta più acqua.
    const durataCorona=piedi?.38:.28;
    if(eta<durataCorona){
      const fase=eta/durataCorona;
      const cresta=Math.sin(Math.PI*fase);
      for(let j=0;j<(piedi?8:5)&&lotto.count<lotto.instanceMatrix.count;j++){
        const angolo=p.uid*.63+j*2.40, rad=(piedi?.08:.055)+fase*(piedi?.34:.24);
        const dx=Math.cos(angolo), dz=Math.sin(angolo);
        const altezza=cresta*(piedi?.155:.09)*(.72+.14*(j%3)), base=cresta*(piedi?.065:.045);
        trasformazione.position.set(x+rad*dx,quotaSuperficie(x+rad*dx,z+rad*dz)+altezza*.56,z+rad*dz);
        trasformazione.scale.set(base,altezza,base*.67);
        trasformazione.rotation.set(.26*dz,0,-.26*dx);
        trasformazione.updateMatrix();lotto.setMatrixAt(lotto.count++,trasformazione.matrix);
      }
    }
    for(let i=0;i<(piedi?15:9)&&lotto.count<lotto.instanceMatrix.count;i++){
      const a=p.uid*.27+i*2.40,oriz=.36+.17*(i%4),salita=(piedi?1.72:1.35)+.25*(i%4);
      const y=quotaSuperficie(x,z)+.028+salita*eta-4.9*eta*eta;if(y<.016)continue;
      const dim=(.024+.005*(i%4))*(1-eta/vita);
      trasformazione.position.set(x+Math.cos(a)*oriz*(.06+eta),y,z+Math.sin(a)*oriz*(.06+eta)+.24*eta);
      trasformazione.scale.set(dim,dim*(1.15+.45*Math.abs(1-2*eta)),dim);trasformazione.rotation.set(0,a,0);trasformazione.updateMatrix();
      lotto.setMatrixAt(lotto.count++,trasformazione.matrix);
    }
  }
  return !frame.piedi.impatto?k<.96:tempo-frame.piedi.inizio<.62;
}
function entrataMani(p,tempo){
  const C=p.mesh.corpo;
  if(!C.prese?.D || !C.prese.S)return;
  const mani=p.contattiMano??={};
  for(const lato of ['D','S']){
    const mano=mani[lato]??={ultima:new THREE.Vector3()};
    C.prese[lato].getWorldPosition(estremita);
    const h=estremita.y-quotaSuperficie(estremita.x,estremita.z);
    const dt=tempo-mano.tempo;
    if(dt>0 && dt<=.12 && mano.h>0 && h<=0 && (mano.h-h)/dt>.24){
      mano.impatto??=new THREE.Vector3();
      const k=mano.h/(mano.h-h);
      mano.impatto.copy(mano.ultima).lerp(estremita,k);
      mano.inizio=mano.tempo+k*dt;
      mano.ultimoTocco=tempo;
    }
    mano.h=h;mano.tempo=tempo;mano.ultima.copy(estremita);
    const eta=(tempo-mano.inizio)/.53;
    if(eta>=0 && eta<1){
      const r=.10+.32*eta;
      superficieSmossa(mano.impatto.x,mano.impatto.z,r,r*.86,.31*p.i,.88*(1-eta),eta);
    }
  }
}
function contattoFigurante(p,tempo){
  const C=p.mesh.corpo;
  if(!C)return;
  C.ossa.bacino.getWorldPosition(bacinoBagnato);C.ossa.testa.getWorldPosition(limiteBagnato);
  const h=quotaSuperficie(p.x,p.z);
  if(limiteBagnato.y<h-.09 || bacinoBagnato.y>h+.12)return;
  const altezza=limiteBagnato.y-bacinoBagnato.y;
  const fra=THREE.MathUtils.clamp((h-bacinoBagnato.y)/Math.max(.02,altezza),0,1);
  punto.copy(bacinoBagnato).lerp(limiteBagnato,fra);
  const velocita=THREE.MathUtils.clamp(Math.hypot(p.vx,p.vz)/1.8,0,1), nuoto=velocita*p.oriz;
  const angolo=-Math.atan2(p.fz,p.fx), lotto=attrezzatura.menischi, i=lotto.count;
  lotto.geometry.attributes.aForza.setX(i,.83+.17*velocita);
  lotto.geometry.attributes.aVel.setX(i,nuoto);
  istanza(lotto,punto.x,.016,punto.z,.47+.22*nuoto,.48-.075*nuoto,angolo);
  entrataMani(p,tempo);
  const scie=p.sciePregara??=[];
  if(scie.length && tempo<scie.at(-1).tempo)scie.length=0;
  while(scie.length && tempo-scie[0].tempo>=.75)scie.shift();
  if(nuoto>.16){
    const ultima=scie.at(-1);
    // Ogni tratto del crawl rimane sull’acqua dopo il passaggio dei piedi.
    if(!ultima || Math.hypot(p.x-ultima.x,p.z-ultima.z)>.64){
      scie.push({x:p.x,z:p.z,fx:p.fx,fz:p.fz,tempo,spinta:nuoto});
    }
  }
  for(const s of scie){
    const eta=(tempo-s.tempo)/.75;
    superficieSmossa(s.x-.63*s.fx,s.z-.63*s.fz,.72+.45*eta,.37+.20*eta,-Math.atan2(s.fz,s.fx),
      .78*Math.min(eta/.12,1)*(1-eta),eta,1+s.spinta);
  }
}
// Il suono nasce nello stesso fotogramma e luogo dell'increspatura.
function ascoltaNuoto(p,tempo) {
  for(const lato of ['D','S']){
    const mano=p.contattiMano?.[lato];
    if(mano?.ultimoTocco===tempo){
      const distanza=camera.position.distanceTo(mano.impatto);
      punto.copy(mano.impatto).project(camera);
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
// v2.80: il pallone dei due tiri registrati dalla partita. Il suo percorso è quello registrato; finché è in una mano si aggiunge
// lo scarto fra la mano dell'atleta del filmato e quella della registrazione (pochi centimetri: i fisici sono diversi), che
// sfuma nel volo. Dove il pallone cade sull'acqua si allarga un'onda.
const pallaR={posto:new THREE.Vector3(),giro:new THREE.Quaternion(),tiene:-1,volo:null,quadro:0,fps:30},scarto=new THREE.Vector3(),manoR=new THREE.Vector3(),manoF=new THREE.Vector3();
function scartoMano(r,chi,peso){
  if(chi<0||!(peso>0))return false;
  const p=r.attori[chi],osso=p.mesh.corpo?.prese[ruoliRipresa(r.nome)[chi].mano];if(!osso)return false;
  osso.getWorldPosition(manoF);manoRipresa(r.nome,chi,r.t,r.verso,manoR);
  scarto.addScaledVector(manoF.sub(manoR),peso);
  return true;
}
function disegnaPallaRegistrata(lotto,r,i){
  pallaRipresa(r.nome,r.t,r.verso,pallaR);scarto.set(0,0,0);
  const stacco=TIRI_PREGARA.stacco*pallaR.fps,v=pallaR.volo;
  if(pallaR.tiene>=0){
    // in partita, nel decimo di secondo dopo la presa, il pallone resta fino a 35 cm dalla mano: qui mai più di TIRI_PREGARA.presa
    if(scartoMano(r,pallaR.tiene,1)){
      const dx=pallaR.posto.x-manoR.x,dy=pallaR.posto.y-manoR.y,dz=pallaR.posto.z-manoR.z,lungo=Math.hypot(dx,dy,dz);
      if(lungo>TIRI_PREGARA.presa){const k=TIRI_PREGARA.presa/lungo-1;scarto.x+=dx*k;scarto.y+=dy*k;scarto.z+=dz*k;}
    }
  }
  else if(v){
    if(v.da<0)scartoMano(r,v.a,1);
    else{ scartoMano(r,v.da,1-dolce((pallaR.quadro-v.dal)/stacco));scartoMano(r,v.a,1-dolce((v.al-pallaR.quadro)/stacco)); }
  }
  const x=pallaR.posto.x+scarto.x,z=pallaR.posto.z+scarto.z,pelo=quotaSuperficie(x,z)+quotaGalleggiamentoVistaPalla,y=Math.max(pelo,pallaR.posto.y+scarto.y);
  let prima=regia.voli.get(i);
  if(!prima||prima.numero!==r.nome||r.t<prima.t){prima={numero:r.nome,alto:false,onda:null};regia.voli.set(i,prima);}
  if(y>pelo+.25)prima.alto=true;
  else if(prima.alto&&y<pelo+.04&&pallaR.tiene<0){prima.alto=false;prima.onda={x,z,t:r.t};}
  prima.t=r.t;
  if(prima.onda){
    const eta=(r.t-prima.onda.t)/.58;
    if(eta>=0&&eta<1){const raggio=.10+.55*eta;superficieSmossa(prima.onda.x,prima.onda.z,raggio,raggio*.9,0,.9*(1-eta),eta);}
  }
  trasformazione.position.set(x,y,z);trasformazione.quaternion.copy(pallaR.giro);trasformazione.scale.set(1,1,1);trasformazione.updateMatrix();
  lotto.setMatrixAt(lotto.count++,trasformazione.matrix);
}
function disegnaPalloni(scambi){
  const lotto=attrezzatura.palloni;
  for(let i=0;i<scambi.length;i++){
    if(scambi[i].ripresa){disegnaPallaRegistrata(lotto,scambi[i].ripresa,i);continue;}
    const {da,aChi,numero,volo,gol,eta,durataVolo}=scambi[i],mano=p=>p.mano==='S'?'S':'D';
    centroMano(da,mano(da),partenza);
    let voloPrima=regia.voli.get(i);
    if(!voloPrima||voloPrima.numero!==numero){voloPrima={numero,partenza:partenza.clone()};regia.voli.set(i,voloPrima);}
    // Interpola la presa all'istante del rilascio anche sui telefoni a 30 Hz.
    if(eta<=0)voloPrima.partenza.copy(partenza);
    else if(voloPrima.eta<=0)voloPrima.partenza.lerp(partenza,-voloPrima.eta/(eta-voloPrima.eta));
    if(gol){
      if(voloPrima.eta<GOL_PREGARA.contatto && gol.eta>=GOL_PREGARA.contatto)urtoLegno(14,'traversa');
      const pelo=quotaSuperficie(gol.verso*(GOL_PREGARA.lineaPorta+GOL_PREGARA.ricaduta),GOL_PREGARA.latoAcqua)+quotaGalleggiamentoVistaPalla;
      traiettoriaGolPregara(partenza,voloPrima.partenza,gol.verso,gol.eta,pelo);
      const etaOnda=(gol.eta-GOL_PREGARA.acqua)/.58;
      if(etaOnda>=0&&etaOnda<1){
        const r=.10+.55*etaOnda;
        superficieSmossa(partenza.x,partenza.z,r,r*.9,0,.9*(1-etaOnda),etaOnda);
      }
    }else{
      centroMano(aChi,aChi.direzioneRicezione&&volo>0?(aChi.direzioneRicezione>0?'D':'S'):mano(aChi),arrivo);
      partenza.copy(voloPrima.partenza).lerp(arrivo,volo);
      partenza.y+=.5*G*durataVolo*durataVolo*volo*(1-volo);
    }
    voloPrima.eta=eta;
    const pelo=quotaSuperficie(partenza.x,partenza.z)+quotaGalleggiamentoVistaPalla;
    istanza(lotto,partenza.x,Math.max(pelo,partenza.y),partenza.z,1,1,volo*6.4+numero);
  }
}
// Dove va la camera fino al prossimo stacco, quanti atleti entrano in quadro e quanto grandi: ne esce il margine
// che resta alla tribuna in ogni momento dell'inquadratura.
function pianificaInquadratura(fase,progresso,secondi,chiave,seduti){
  const {persone,squadre,root}=regia,primo=squadre[0][0];
  const durata=FASI_PREGARA.find(f=>f.fase===fase).durata;
  const passi=Math.max(1,Math.ceil(durata*(1-progresso)*FOLLA_PREGARA.alSecondo)),campioni=[];
  cameraProva.aspect=camera.aspect;cameraProva.layers.mask=camera.layers.mask;
  soloAmbiente.clear();soloAmbiente.add(root);
  // La scena ferma (vasca, tribune, dintorni) costa quasi lo stesso in tutta l'inquadratura: si conta all'inizio, a metà
  // e alla fine e vale il conto più alto, senza ripassare tutta la scena a ogni campione.
  let scenaFerma=0;
  for(let j=0;j<=passi;j++){
    const u=progresso+(1-progresso)*.999*j/passi;
    for(const p of persone)posizionaPregara(p,fase,u,secondi+(u-progresso)*durata);
    if(inquadraPregara(cameraProva,fase,u,scene.userData.campoInMare,primo.x,primo.team.dir,scalaStatura(primo.scheda.profilo))!==chiave)break;
    const vista=new THREE.Matrix4().multiplyMatrices(cameraProva.projectionMatrix,cameraProva.matrixWorldInverse);
    frustum.setFromProjectionMatrix(vista);
    if(j===0||j===passi||j===passi>>1)scenaFerma=Math.max(scenaFerma,stimacostoScena(scene,cameraProva,{escludi:soloAmbiente,altezzaCSS:0}).triangoli);
    let minimo=0,voluto=0;
    for(const p of persone){
      if(!p.visibile||!p.mesh.corpo)continue;
      sfera.center.set(p.x,p.secco?.98:.25,p.z);
      if(!frustum.intersectsSphere(sfera))continue;
      const altezza=1.8*cameraProva.projectionMatrix.elements[5]/(2*Math.max(1,sfera.center.distanceTo(cameraProva.position)));
      minimo+=costoFigurante(p,fase,0);voluto+=costoFigurante(p,fase,dettaglioPerAltezza(altezza));
    }
    campioni.push({u,vista,minimo,voluto});
  }
  for(const c of campioni){
    c.atleti=Math.max(scenaFerma+c.minimo,Math.min(scenaFerma+c.voluto,FOLLA_PREGARA.tettoAtleti));
    c.disponibile=BUDGET_PUBBLICO-c.atleti-(seduti?FOLLA_PREGARA.panchine:0)-FOLLA_PREGARA.margine;
  }
  // L'ultima inquadratura finisce nella visuale della partita, con tutta la tribuna davanti.
  if(fase==='linea'&&campioni.length)campioni.push({...campioni[campioni.length-1],u:1,vista:null});
  return {chiave,campioni,aspetto:camera.aspect,soglia:pianificaTribunaPregara(chiave,campioni)};
}
function margineTribuna({campioni},progresso){
  let i=1;
  while(i<campioni.length-1&&campioni[i].u<progresso)i++;
  const a=campioni[i-1],b=campioni[Math.min(i,campioni.length-1)];
  return a.disponibile+(b.disponibile-a.disponibile)*Math.max(0,Math.min(1,(progresso-a.u)/(b.u-a.u||1)));
}
export function disegnaScenaPregara({fase,progresso,secondi,dt}){
  if(!regia)return;
  const cambio=fase!==regia.ultimaFase,{persone,squadre}=regia;
  const adesso=()=>{for(const p of persone){p.riceve=0;p.direzioneRicezione=0;posizionaPregara(p,fase,progresso,secondi);}};
  adesso();
  for(const m of Object.values(attrezzatura))m.count=0;
  const primo=squadre[0][0];
  const seduti=fase==='rientro'||fase==='cerchio'||fase==='linea';
  if(!regia.panca){regia.panca=scene.getObjectByName('Panchine delle nazionali');nascondi(regia.panca);}
  if(regia.panca)regia.panca.visible=seduti;
  const chiave=inquadraPregara(camera,fase,progresso,scene.userData.campoInMare,primo.x,primo.team.dir,scalaStatura(primo.scheda.profilo));
  if(regia.piano?.chiave!==chiave||regia.piano.aspetto!==camera.aspect){
    regia.piano=pianificaInquadratura(fase,progresso,secondi,chiave,seduti);
    adesso();
  }
  const scambi=fase==='acqua'?preparaScambi(squadre,progresso*DURATA_RISCALDAMENTO):[];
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
    if(p.secco){
      const quota=quotaBordo(p.z-SEMILARGHEZZA_VASCA);
      if(Number.isFinite(quota))istanza(attrezzatura.ombre,p.x+.06,quota+.012,p.z,.59,.78,-Math.atan2(p.fz,p.fx));
    }else if(g.visible&&!contattoInCorso&&(p.tuffo===null||p.primaBracciata>.70)){
      contattoFigurante(p,secondi);
    }
  }
  disegnaPalloni(scambi);
  for(const m of Object.values(attrezzatura)){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;}
  for(const key of ['aAlfa','aEta','aScia'])attrezzatura.increspature.geometry.attributes[key].needsUpdate=true;
  for(const key of ['aForza','aVel'])attrezzatura.menischi.geometry.attributes[key].needsUpdate=true;
  const h=renderer.domElement.clientHeight||innerHeight;
  preparaGiuria(camera,h);
  const costo=stimacostoScena(scene,camera,{altezzaCSS:h});
  regia.inQuadro.sort((a,b)=>b.rilievoInQuadro-a.rilievoInQuadro);
  // I tifosi già in tribuna tengono i loro triangoli: gli atleti salgono di dettaglio con quello che resta.
  const impegno=impegnoTribunaPregara(camera);
  const tetto=Math.min(ESULTANZA_HD.limite,BUDGET_PUBBLICO-impegno-(seduti?FOLLA_PREGARA.panchine:0));
  let microfoni=0;
  for(const p of regia.inQuadro){
    const scatta=fase==='acqua'&&p.gesto==='scatto'&&p.postoEsercizio<2;
    const nuotaInLinea=(fase==='cerchio'||fase==='linea')&&p.oriz>.45&&Math.hypot(p.vx,p.vz)>.35;
    if((scatta||nuotaInLinea)&&microfoni<2){
      if(!cambio&&p.ultimoAscolto===regia.ultimoFrame)ascoltaNuoto(p,secondi);
      p.ultimoAscolto=secondi;microfoni++;
    }
    const desiderato=dettaglioPerAltezza(p.altezzaInQuadro,p.pianoDettaglio===regia.piano?p.dettaglioAvuto:-1);
    p.pianoDettaglio=regia.piano;p.dettaglioAvuto=0;
    for(let livello=desiderato;livello>0;livello--){
      // Lo stesso tetto del primo piano del marcatore lascia margine a
      // panchina e pubblico. Il cambio di geometria non aggiunge una draw.
      const extra=dettaglioInquadratura(p,livello,tetto-costo.triangoli);
      if(extra>0){costo.triangoli+=extra;p.dettaglioAvuto=livello;break;}
    }
  }
  regia.ultimoFrame=secondi;
  preparaTribunaPregara(camera,h,costo,dt,cambio&&(fase==='tribuna'||fase==='presentazione'),seduti,{impegno,margine:margineTribuna(regia.piano,progresso)});
  renderer.info.reset();renderer.render(scene,camera);regia.ultimaFase=fase;
  return renderer.domElement;
}
export function chiudiScenaPregara(){
  if(!regia)return;
  scene.remove(regia.root);regia.root.clear();pianificaTribunaPregara(null);
  for(const [oggetto,visibile] of regia.visibili)oggetto.visible=visibile;
  camera.position.copy(regia.pos);camera.quaternion.copy(regia.q);camera.fov=regia.fov;
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);animateWater(regia.acqua);
  regia=null;
}
