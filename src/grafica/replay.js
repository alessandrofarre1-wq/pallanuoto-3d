// Archivio del disegno: non ricalcola pose, fisica, regole o numeri casuali.
// Il solo intervallo che modifica la scena è protetto da finally, attorno a draw().
import * as THREE from 'three';
import { allPlayers, ball, game } from '../stato.js';
import { GH, GW, HL } from '../costanti.js';
import { comparsePerReplay } from '../panchina.js';
import { ball3d, camera, contatti, freccia, mirino, passMark, ring, scene, schiuma, shadow } from './scena.js';
import { gocceMesh } from './acqua-eventi.js';
import { tempoAcqua } from './sottacqua.js';
import { presaDellaPalla } from './presa-palla.js';
import { creaArchivioGesto, copiaGesto, interpolaNodo, registraNodo } from './replay-gesto.js';
import { avanzaCompressione, byteCompressione, creaCompressione, espandi } from './replay-deposito.js';
import { applicaCameraReplay, applicaVistaReplay, direzioneTV, FASCIA_REPLAY, preparaCameraReplay, preparaVistaReplay, REGIA_REPLAY } from './replay-camera.js';

// v0.63: archivio di 4,2 s e clip fino a 3,6 s. v1.00: la clip si fissa all'inizio dell'esultanza (0,6 s dopo la rete), così
// l'archivio conserva 3,6 s di azione prima del gol anche se la diretta ora dura 2,4 s
const HZ=30, PASSO=1/HZ, CAPACITA=Math.ceil(4.2*HZ)+1, SECONDI_CLIP=3.6;
const MAX_CLIP=Math.ceil(SECONDI_CLIP*HZ)+3, MAX_TEXTURE=32, TRASFORMA=11;
const corpi=[...allPlayers,...comparsePerReplay];
const tempi=new Float64Array(CAPACITA), tempiClip=new Float64Array(MAX_CLIP);
const qA=new THREE.Quaternion(), qB=new THREE.Quaternion(), punto=new THREE.Vector3();
const cameraExtra=new Float64Array(48);
const META=3, POSIZIONI=corpi.length*12, RACCOLTA_RIGORE=32;
// Per una presa vera si conserva il centro in coordinate della mano: tra i
// campioni la frusta descrive un arco, mentre la palla libera segue il volo.
const prese=new Int16Array(CAPACITA), preseClip=new Int16Array(MAX_CLIP);
const offsetPresa=new Float32Array(CAPACITA*7), offsetPresaClip=new Float32Array(MAX_CLIP*7);
const voloCampione=new Float32Array(CAPACITA);
let gesto=null, gestoClip=null, nodoPalla=null;
const primoCentro=new THREE.Vector3(), secondoCentro=new THREE.Vector3();
const metadati=new Int32Array(CAPACITA*META), metaClip=new Int32Array(MAX_CLIP*META);
const numeri=new Uint16Array(CAPACITA*corpi.length), numeriClip=new Uint16Array(MAX_CLIP*corpi.length);
const nomi=new Array(CAPACITA*corpi.length).fill(null),nomiClip=new Array(MAX_CLIP*corpi.length).fill(null);
const posizioni=new Float32Array(CAPACITA*POSIZIONI), posizioniClip=new Float32Array(MAX_CLIP*POSIZIONI);
const puntiPrincipali=new Float32Array((MAX_CLIP*32+16)*3), puntiTiro=new Float32Array(puntiPrincipali.length);
const puntiPalla=new Float32Array(MAX_CLIP*3);
const puntiLinea=new Float32Array(puntiPrincipali.length), puntiPorta=new Float32Array(puntiPrincipali.length);
const pallaLinea=new Float32Array(MAX_CLIP*3), pallaPorta=new Float32Array(MAX_CLIP*3);
// Ogni vista usa soltanto il movimento registrato. «schermo» limita quanto
// si recupera prima del tiro; la durata reale viene dal tratto selezionato e
// dalla velocità di lettura. La TV resta a velocità naturale.
export const RIPRESE_REPLAY=Object.freeze([
  Object.freeze({vista:'tv',etichetta:'TV',schermo:2.8,prima:2.4,dopo:0.35,lento:Object.freeze({volo:0,ril:0,gol:0})}),
  Object.freeze({vista:'linea',etichetta:'LINEA DI TIRO',schermo:2.2,prima:0.80,dopo:0.20,lento:Object.freeze({volo:0.35,ril:1.45,gol:0.15})}),
  Object.freeze({vista:'porta',etichetta:'DALLA PORTA',schermo:2.0,prima:0.45,dopo:0.5,lento:Object.freeze({volo:0.8,ril:0.30,gol:1.0})}),
]);
// v1.59, HIGHLIGHTS: una sola ripresa per azione, dalla preparazione all'esito, con il rallentatore dal rilascio in poi. «bordo» è
// nuova: di lato come la TV ma bassa, quasi a pelo d'acqua, così il gol non si rivede come nel replay appena visto.
const LENTO_HIGHLIGHTS=Object.freeze({volo:0.7,ril:0.5,gol:0.9});
const highlight=(vista,etichetta)=>Object.freeze({vista,etichetta,schermo:4,prima:1.5,dopo:0.6,lento:LENTO_HIGHLIGHTS,punti:0.75});
export const RIPRESE_HIGHLIGHTS=Object.freeze({bordo:highlight('bordo','A bordo vasca'),linea:highlight('linea','Linea di tiro'),
  porta:highlight('porta','Dalla porta'),tv:highlight('tv','TV')});
// secondi registrati dopo la rete: la palla nella rete e il primo gesto del marcatore
const DOPO_GOL=0.5, DOPO_ESITO=0.65, MINIMO_PRIMA=Object.freeze({tv:0.9,linea:0.35,porta:0.3,bordo:0.35});
const nomiBersagli=['palla','testa','manoDestra','manoSinistra','tiratore','portaBassoSinistra','portaAltoSinistra','portaBassoDestra','portaAltoDestra'];
const bersagliUltimi=new Float64Array(nomiBersagli.length*6), posizioneCameraUltima=new Float64Array(3);
let nodi=[], numerici=[], materiali=[], scheletri=[], skinned=[], derivati=[], riferimenti=[], effetti=[], istanze=[];
let dati=new Float32Array(0), clip=new Float32Array(0), attuale=new Float64Array(0);
let matrici=new Float64Array(0), flags=new Uint8Array(0), visEffetti=new Uint8Array(0);
let matriciDisegno=new Float64Array(0);
let mappe=[], mappeClip=[], mappeAttuali=[];
let primoNodoScena=0, stride=0, testa=0, count=0, countClip=0, tempo=0, accumulo=PASSO, inDisegno=false;
const textureCongelate=[];
let eventi={ricezione:null,rilascio:null,gol:null,raccoltaRigore:null}, infoClip=null, pianoCamera=null, marcatore=-1;
let ultimoDisegno=null, riprese=[];

function liberaMappe(a){
  for(let i=0;i<a.length;i++){
    const tex=a[i];
    if(tex){ const record=textureCongelate.find(r=>r.tex===tex); if(record) record.usi--; }
    a[i]=null;
  }
}
function pulisciTexture(tutte=false){
  for(let i=textureCongelate.length-1;i>=0;i--){
    const r=textureCongelate[i];
    if(tutte||r.usi===0){ r.tex.dispose(); textureCongelate.splice(i,1); }
  }
}
function svuotaArchivio(){
  liberaMappe(mappe); testa=0; count=0; accumulo=PASSO;
}
// v1.00: solo l'archivio circolare. Un buco nella registrazione (esultanza disegnata dal vivo, prove senza disegno) non deve
// unire due azioni, ma la clip già fissata per il replay in arrivo resta intatta.
export function svuotaArchivioReplay(){ svuotaArchivio(); }
export function azzeraArchivioReplay(){
  svuotaDeposito(); svuotaArchivio(); liberaMappe(mappeClip); countClip=0; tempo=0;
  pulisciTexture(true);
  eventi={ricezione:null,rilascio:null,gol:null,raccoltaRigore:null}; infoClip=null; pianoCamera=null; marcatore=-1;
  ultimoDisegno=null; riprese=[];
  nomi.fill(null);nomiClip.fill(null);
}

function aggiungiNumerico(oggetto,chiavi,continuo=false){
  numerici.push({oggetto,chiavi,continuo,offset:stride}); stride+=chiavi.length;
}
function aggiungiValore(oggetto,chiave){
  const v=oggetto[chiave];
  if(typeof v==='number') aggiungiNumerico(oggetto,[chiave]);
  else if(v?.isColor) aggiungiNumerico(v,['r','g','b']);
  else if(v?.isVector4) aggiungiNumerico(v,['x','y','z','w']);
  else if(v?.isVector3) aggiungiNumerico(v,['x','y','z']);
  else if(v?.isVector2) aggiungiNumerico(v,['x','y']);
}
function strutturaCambiata(){
  if(!nodi.length) return true;
  for(let i=0;i<corpi.length;i++){
    const R=corpi[i].mesh, r=riferimenti[i];
    if(R.g!==r.g||R.corpo!==r.corpo||R.g.children.length!==r.figli) return true;
  }
  return false;
}
function preparaStruttura(){
  azzeraArchivioReplay();
  nodi=[]; numerici=[]; materiali=[]; scheletri=[]; skinned=[]; riferimenti=[]; istanze=[]; stride=0;
  const visti=new Set(), matVisti=new Set(), scheletriVisti=new Set();
  const aggiungi=o=>{
    if(visti.has(o)) return; visti.add(o);
    // Le falangi nuove ruotano su centri fissi: posizione, scala e visibilità
    // locali non cambiano mai. Registrare la sola rotazione conserva la posa
    // completa, senza duplicare sette valori costanti per osso e campione.
    const soloRotazione=o.isBone&&/^(left|right)Hand(Thumb|Index|Middle|Ring|Pinky)[123]$/.test(o.name);
    nodi.push({oggetto:o,offset:stride,soloRotazione}); stride+=soloRotazione?4:TRASFORMA;
    if(o.morphTargetInfluences?.length) aggiungiNumerico(o.morphTargetInfluences,Array.from(o.morphTargetInfluences,(_,i)=>i),true);
    if(o.skeleton&&!scheletriVisti.has(o.skeleton)){
      scheletriVisti.add(o.skeleton);
      scheletri.push({scheletro:o.skeleton,salvati:new Float32Array(o.skeleton.boneMatrices.length)});
    }
    if(o.isSkinnedMesh) skinned.push({oggetto:o,salvate:new Float64Array(32)});
    const mats=Array.isArray(o.material)?o.material:[o.material];
    for(const mat of mats){
      if(!mat||matVisti.has(mat)) continue; matVisti.add(mat);
      aggiungiValore(mat,'color'); aggiungiValore(mat,'emissive'); aggiungiValore(mat,'opacity');
      if('map' in mat) materiali.push({mat,mutable:null});
    }
  };
  for(const p of corpi){
    const R=p.mesh,inizio=nodi.length;
    riferimenti.push({g:R.g,corpo:R.corpo,figli:R.g.children.length,offset:stride,
      testa:R.corpo?.ossa.testa||R.head,manoD:R.corpo?.ossa.manoD||R.haR,manoS:R.corpo?.ossa.manoS||R.haL});
    R.g.traverse(aggiungi);
    const r=riferimenti[riferimenti.length-1];
    r.nodi=nodi.slice(inizio);r.lunghezza=stride-r.offset;
    if(R.corpo?.u) for(const u of Object.values(R.corpo.u)) aggiungiValore(u,'value');
    if(R.corpo?.texNum) for(const m of materiali) if(m.mat.map===R.corpo.texNum) m.mutable=R.corpo.texNum;
  }
  primoNodoScena=nodi.length;
  const lunghezza=Math.max(...riferimenti.map(r=>r.lunghezza));
  gesto=creaArchivioGesto(CAPACITA,lunghezza);gestoClip=creaArchivioGesto(MAX_CLIP,lunghezza);
  ball3d.traverse(aggiungi);nodoPalla=nodi.find(n=>n.oggetto===ball3d);
  shadow.traverse(aggiungi); aggiungi(camera);
  aggiungiValore(tempoAcqua,'value');
  // Schiuma, gocce e contatti sono eventi. Le ombre si ricavano dai corpi
  // nella posa del replay: i loro buffer servono soltanto per ripristinare la diretta.
  const ombre=scene.children.filter(o=>o.userData.ombraDallaPosa);
  effetti=[freccia,mirino,passMark,ring];
  for(const oggetto of new Set([schiuma,contatti,gocceMesh,...ombre])){
    const istanza={oggetto,offset:stride,blocchi:[]}; stride+=2;
    const attributi=new Set([oggetto.instanceMatrix,oggetto.instanceColor,...Object.values(oggetto.geometry.attributes).filter(a=>a.isInstancedBufferAttribute)]);
    for(const attributo of attributi){
      if(!attributo) continue;
      const dallaPosa=!!oggetto.userData.ombraDallaPosa;
      istanza.blocchi.push({attributo,offset:dallaPosa?-1:stride,salvati:new Float32Array(attributo.array.length)});
      if(!dallaPosa)stride+=attributo.array.length;
    }
    istanze.push(istanza);
  }
  derivati=[]; scene.traverse(o=>derivati.push(o)); if(!derivati.includes(camera)) derivati.push(camera);
  dati=new Float32Array(CAPACITA*stride); clip=new Float32Array(MAX_CLIP*stride); attuale=new Float64Array(stride);
  matrici=new Float64Array(nodi.length*32); flags=new Uint8Array(nodi.length);
  matriciDisegno=new Float64Array(derivati.length*25);
  visEffetti=new Uint8Array(effetti.length);
  mappe=new Array(CAPACITA*materiali.length).fill(null);
  mappeClip=new Array(MAX_CLIP*materiali.length).fill(null);
  mappeAttuali=new Array(materiali.length).fill(null);
}

function textureFissa(tex){
  // v1.59: lo stesso numero ridisegnato dopo un cambio è la stessa immagine. Senza riconoscerlo le copie finivano a metà partita e
  // le azioni messe da parte per gli highlights andavano perse.
  const disegno=tex.userData?.disegno||null;
  const trovata=textureCongelate.find(r=>disegno?r.disegno===disegno:r.originale===tex&&r.versione===tex.version);
  if(trovata) return trovata.tex;
  if(textureCongelate.length>=MAX_TEXTURE) pulisciTexture();
  // v1.59: se le azioni messe da parte occupano tutte le copie si lascia andare la meno recente
  while(textureCongelate.length>=MAX_TEXTURE&&depositate.size){ liberaDepositoReplay(depositate.values().next().value); pulisciTexture(); }
  if(textureCongelate.length>=MAX_TEXTURE) return null;
  const tela=document.createElement('canvas'); tela.width=tex.image.width; tela.height=tex.image.height;
  tela.getContext('2d').drawImage(tex.image,0,0);
  const copia=new THREE.CanvasTexture(tela);
  // Texture.copy condivide Source e ne aggiorna la versione: lascia intatta la fonte live.
  for(const chiave of ['colorSpace','anisotropy','flipY','wrapS','wrapT','magFilter','minFilter','premultiplyAlpha','generateMipmaps']) copia[chiave]=tex[chiave];
  copia.offset.copy(tex.offset); copia.repeat.copy(tex.repeat); copia.center.copy(tex.center); copia.rotation=tex.rotation;
  copia.updateMatrix(); copia.needsUpdate=true;
  textureCongelate.push({originale:tex,versione:tex.version,disegno,tex:copia,usi:0});
  return copia;
}
function assegnaMappa(a,i,tex){
  const prima=a[i];
  if(prima===tex) return;
  const vecchio=textureCongelate.find(r=>r.tex===prima); if(vecchio) vecchio.usi--;
  const nuovo=textureCongelate.find(r=>r.tex===tex); if(nuovo) nuovo.usi++;
  a[i]=tex;
}
function cattura(dest,base){
  for(const n of nodi)registraNodo(n,dest,base);
  for(const n of numerici) for(let j=0;j<n.chiavi.length;j++) dest[base+n.offset+j]=n.oggetto[n.chiavi[j]];
  for(const i of istanze){
    dest[base+i.offset]=i.oggetto.count; dest[base+i.offset+1]=i.oggetto.visible?1:0;
    for(const b of i.blocchi){
      if(dest===attuale) b.salvati.set(b.attributo.array);
      else if(b.offset>=0)dest.set(b.attributo.array,base+b.offset);
    }
  }
}

function registraPresa(buffer,offset){
  const h=ball.state==='held'?ball.holder:null,presa=presaDellaPalla(h,ball3d.position);
  if(!presa)return -1;
  const atleta=corpi.indexOf(h);
  if(atleta<0)return -1;
  presa.worldToLocal(primoCentro.copy(ball3d.position)).toArray(buffer,offset);
  presa.getWorldQuaternion(qA).invert().multiply(ball3d.quaternion).toArray(buffer,offset+3);
  return 2*atleta+Number(h.mano==='S');
}

function registraGestoTraCampioni(){
  const p=ball.state==='held'?ball.holder:ball.state==='flight'&&ball.flightT<.25?ball.shooter:null;
  if(!p||!count)return;
  const i=(testa-1+CAPACITA)%CAPACITA, atleta=corpi.indexOf(p);
  if(atleta<0||tempo<=tempi[i])return;
  // Se uno schermo veloce ha già mostrato l'ultimo istante in mano, conservalo
  // anche se mostra il primo tratto di volo prima del campione successivo.
  if(gesto.atleti[i]===atleta&&gesto.prese[i]>=0&&ball.state==='flight')return;
  const r=riferimenti[atleta],base=i*gesto.lunghezza-r.offset;
  for(const n of r.nodi)registraNodo(n,gesto.posa,base);
  gesto.tempi[i]=tempo;gesto.atleti[i]=atleta;gesto.calotte[i]=p.num;
  gesto.prese[i]=registraPresa(gesto.presaLocale,7*i);
  ball3d.position.toArray(gesto.palla,7*i);ball3d.quaternion.toArray(gesto.palla,7*i+3);
}

function catturaEventi(fotogramma){
  prese[fotogramma]=registraPresa(offsetPresa,7*fotogramma);
  voloCampione[fotogramma]=ball.flightT||0;
  metadati[fotogramma*META]=ball.holder?.uid??-1;
  metadati[fotogramma*META+1]=ball.shooter?.uid??-1;
  const h=ball.holder;
  const pesca=h&&game.penalty===h&&(h.charging||h.act?.caricaRigore!=null);
  metadati[fotogramma*META+2]=(pesca?RACCOLTA_RIGORE:0)|(ball.inRete?1:0)|(ball.daTiro?2:0)|(ball.state==='flight'?4:0)|(ball.state==='free'?8:0)|(ball.state==='held'?16:0);
  for(let i=0;i<corpi.length;i++){
    const r=riferimenti[i], base=fotogramma*POSIZIONI+i*12;
    numeri[fotogramma*corpi.length+i]=corpi[i].num;
    nomi[fotogramma*corpi.length+i]=corpi[i].name;
    r.g.getWorldPosition(punto).toArray(posizioni,base);
    r.testa.getWorldPosition(punto).toArray(posizioni,base+3);
    r.manoD.getWorldPosition(punto).toArray(posizioni,base+6);
    r.manoS.getWorldPosition(punto).toArray(posizioni,base+9);
  }
}

// Chiamata dopo il rig, la palla e la camera live. Un campione al massimo per fotogramma.
export function registraFotogrammaReplay(dt){
  if(inDisegno||!Number.isFinite(dt)||dt<0) return;
  if(strutturaCambiata()) preparaStruttura();
  tempo+=dt; accumulo+=dt;
  if(accumulo+1e-9<PASSO){registraGestoTraCampioni();return;}
  accumulo=Math.max(0,accumulo-PASSO*Math.floor((accumulo+1e-9)/PASSO));
  let pronto=false;
  // Se identità molto frequenti esauriscono il tetto, conserva la clip e ricomincia l'archivio.
  for(let tentativo=0;tentativo<2&&!pronto;tentativo++){
    const destinazione=testa*materiali.length;
    pronto=true;
    for(let i=0;i<materiali.length;i++){
      const m=materiali[i], tex=m.mutable&&m.mat.map===m.mutable?textureFissa(m.mutable):m.mat.map;
      if(m.mutable&&m.mat.map===m.mutable&&!tex){ pronto=false; break; }
      assegnaMappa(mappe,destinazione+i,tex);
    }
    if(!pronto){ svuotaArchivio(); pulisciTexture(); }
  }
  if(!pronto) return;
  gesto.atleti[testa]=-1;
  cattura(dati,testa*stride); catturaEventi(testa); tempi[testa]=tempo;
  testa=(testa+1)%CAPACITA; count=Math.min(count+1,CAPACITA);
}

// Il buffer della clip è indipendente dal circolare: la diretta può continuare a registrare.
// v1.59: con info.esito (istante d'archivio di una parata, di un palo o di un tiro fuori di poco) l'azione finisce lì invece che in rete.
export function preparaClipReplay(info={}){
  completaDeposito();      // l'azione che si sta mettendo da parte legge ancora questo buffer
  liberaMappe(mappeClip); countClip=0; ultimoDisegno=null; pulisciTexture();
  if(count<2||strutturaCambiata()) return false;
  const primo=(testa-count+CAPACITA)%CAPACITA, indice=i=>(primo+i)%CAPACITA;
  const uid=Number.isFinite(info.uid)?info.uid:-1;
  let gol=-1,rilascio=-1,ricezione=-1,raccoltaRigore=-1;
  const conEsito=Number.isFinite(info.esito);
  if(conEsito){ gol=count-1; while(gol>0&&tempi[indice(gol-1)]>=info.esito-1e-9) gol--; }
  else for(let i=count-1;i>=0;i--){
    const f=indice(i), m=f*META;
    if((metadati[m+2]&1)&&(uid<0||metadati[m+1]===uid)) gol=i;
    else if(gol>=0) break;
  }
  if(gol>=0){
    for(let i=gol-1;i>=0;i--){
      const m=indice(i)*META, vola=(metadati[m+2]&2)&&(metadati[m+2]&12);
      if(vola&&(uid<0||metadati[m+1]===uid)) rilascio=i;
      else break; // il volo deve arrivare proprio a questa rete, senza altri possessi in mezzo
    }
    if(rilascio>=0&&uid>=0){
      for(let i=rilascio-1;i>=0;i--){
        const m=indice(i)*META;
        if(metadati[m]!==uid||!(metadati[m+2]&16))break;
        ricezione=i;
        if(metadati[m+2]&RACCOLTA_RIGORE)raccoltaRigore=i;
      }
    }
  }
  // Mezzo secondo reale dopo il gol (DOPO_GOL): la palla in rete e il primo gesto del marcatore, senza inventare pose.
  const fine=gol>=0?tempi[indice(gol)]+(conEsito?DOPO_ESITO:DOPO_GOL):tempi[indice(count-1)]-0.1;
  let ultimo=count-1;
  while(ultimo>1&&tempi[indice(ultimo)]>fine+1e-9) ultimo--;
  let limite=tempi[indice(ultimo)]-SECONDI_CLIP;
  // Di un passaggio lungo serve l'arrivo: non allargare la vista fino al portiere che l'ha lanciato.
  if(ricezione>0) limite=Math.max(limite,tempi[indice(ricezione)]-0.55);
  let inizio=0;
  while(inizio<ultimo-1&&tempi[indice(inizio+1)]<limite) inizio++;
  let quanti=ultimo-inizio+1;
  if(quanti>MAX_CLIP){ inizio+=quanti-MAX_CLIP; quanti=MAX_CLIP; }
  for(let i=0;i<quanti;i++){
    const sorgente=indice(inizio+i);
    clip.set(dati.subarray(sorgente*stride,(sorgente+1)*stride),i*stride); tempiClip[i]=tempi[sorgente];
    copiaGesto(gesto,sorgente,gestoClip,i);
    preseClip[i]=prese[sorgente];
    offsetPresaClip.set(offsetPresa.subarray(7*sorgente,7*sorgente+7),7*i);
    metaClip.set(metadati.subarray(sorgente*META,(sorgente+1)*META),i*META);
    numeriClip.set(numeri.subarray(sorgente*corpi.length,(sorgente+1)*corpi.length),i*corpi.length);
    for(let j=0;j<corpi.length;j++)nomiClip[i*corpi.length+j]=nomi[sorgente*corpi.length+j];
    posizioniClip.set(posizioni.subarray(sorgente*POSIZIONI,(sorgente+1)*POSIZIONI),i*POSIZIONI);
    for(let j=0;j<materiali.length;j++) assegnaMappa(mappeClip,i*materiali.length+j,mappe[sorgente*materiali.length+j]);
  }
  countClip=quanti;
  if(tempiClip[countClip-1]-tempiClip[0]<0.45){ liberaMappe(mappeClip); countClip=0; pulisciTexture(); return false; }
  const relativo=i=>i>=inizio&&i<=ultimo?tempi[indice(i)]-tempiClip[0]:null;
  eventi={ricezione:relativo(ricezione),rilascio:relativo(rilascio),gol:relativo(gol),
    raccoltaRigore:relativo(raccoltaRigore)};
  if(eventi.rilascio!==null&&rilascio>inizio){
    // flightT proviene dal volo reale. Il primo fotogramma con palla in aria
    // può già mostrarla parecchi centimetri lontana dalla mano.
    eventi.rilascio=Math.max(relativo(rilascio-1),eventi.rilascio-voloCampione[indice(rilascio)]);
  }
  preparaRegia(info);
  return true;
}

function applica(a,b,k){
  const pa=a*stride, pb=b*stride, scelta=k<0.5?pa:pb;
  // Al cambio i due numeri scambiano slot fra titolare e comparsa. Un
  // raccordo tra numeri diversi farebbe attraversare i due corpi nella moviola.
  for(let i=0;i<riferimenti.length;i++){
    const stessaCalotta=numeriClip[a*corpi.length+i]===numeriClip[b*corpi.length+i];
    const peso=stessaCalotta?k:Number(k>=.5);
    for(const n of riferimenti[i].nodi)interpolaNodo(n,clip,pa,clip,pb,peso,qA,qB);
  }
  for(let i=primoNodoScena;i<nodi.length;i++)interpolaNodo(nodi[i],clip,pa,clip,pb,k,qA,qB);
  for(const n of numerici)for(let j=0;j<n.chiavi.length;j++){
    const offset=n.offset+j;
    n.oggetto[n.chiavi[j]]=n.continuo?THREE.MathUtils.lerp(clip[pa+offset],clip[pb+offset],k):clip[scelta+offset];
  }
  const mbase=(k<0.5?a:b)*materiali.length;
  for(let i=0;i<materiali.length;i++) materiali[i].mat.map=mappeClip[mbase+i];
  // Campione vicino per particelle: interpolare gli indici di un pool unirebbe gocce diverse.
  for(const i of istanze){
    i.oggetto.count=clip[scelta+i.offset]; i.oggetto.visible=!!clip[scelta+i.offset+1];
    for(const b of i.blocchi){
      if(b.offset<0)continue;
      b.attributo.array.set(clip.subarray(scelta+b.offset,scelta+b.offset+b.attributo.array.length));
      b.attributo.needsUpdate=true;
    }
  }
}

// Velocità della moviola: secondi di schermo per secondo registrato.
function pesoRipresa(R,t,ril,gol){
  const L=R.lento, S=THREE.MathUtils.smootherstep;
  return 1+L.volo*S(t,ril-0.22,ril+0.03)*(1-S(t,gol,gol+0.12))
    +L.ril*S(t,ril-0.3,ril-0.05)*(1-S(t,ril+0.08,ril+0.3))
    +L.gol*S(t,gol-0.3,gol-0.06)*(1-S(t,gol+0.04,gol+0.25));
}
// Finestra registrata di una ripresa e tempo di schermo cumulato (T secondi registrati, S schermo). Se la finestra intera
// andrebbe più veloce del vero, si accorcia l'inizio (mai oltre MINIMO_PRIMA prima del rilascio): il replay non accelera.
function preparaRipresa(R,ril,gol,fine){
  const t1=Math.min(fine,gol+R.dopo);
  let t0=Math.max(0,ril-R.prima);
  if(R.vista==='tv'&&eventi.ricezione!==null) t0=Math.max(t0,eventi.ricezione-0.55);
  let limite=Math.max(0,Math.min(t1-0.3,ril-MINIMO_PRIMA[R.vista]));
  if(R.vista==='linea'&&eventi.raccoltaRigore!==null){
    // Includi il fotogramma con la mano ancora sulla palla, anche dopo
    // una mira lunga. Il tratto aggiunto si vede a velocità naturale.
    const attesa=Math.max(0,eventi.raccoltaRigore-PASSO);
    t0=Math.min(t0,attesa);
    limite=Math.min(limite,attesa);
  }
  const integra=da=>{ let w=0; const n=24, h=(t1-da)/n; for(let i=0;i<n;i++) w+=pesoRipresa(R,da+(i+0.5)*h,ril,gol)*h; return w; };
  for(let i=0;i<6&&t0<limite;i++){
    const eccesso=integra(t0)-R.schermo;
    if(eccesso<=0) break;
    t0=Math.min(limite,t0+eccesso);
  }
  t0=Math.min(t0,Math.max(0,t1-0.3));
  const T=[t0];
  for(let f=0;f<countClip;f++){ const t=tempiClip[f]-tempiClip[0]; if(t>t0+1e-6&&t<t1-1e-6) T.push(t); }
  T.push(t1);
  const S=new Float64Array(T.length);
  for(let i=1;i<T.length;i++) S[i]=S[i-1]+(T[i]-T[i-1])*pesoRipresa(R,(T[i]+T[i-1])/2,ril,gol);
  return {...R,t0,t1,T:Float64Array.from(T),S,durata:S[S.length-1],p0:0,p1:1};
}
// Il movimento di macchina si assesta prima che parta il tiro. Da quel
// fotogramma alla rete rimane lo stesso asse per leggere anche la parata.
function carrelloTV(R,t,ril){
  const movimento=Math.max(0,Math.min(t,ril-.18)-R.t0);
  return THREE.MathUtils.clamp(movimento/1.35,0,1);
}
// indice del fotogramma registrato più vicino al tempo t
function fotogramma(t){
  let f=0; while(f<countClip-1&&tempiClip[f+1]-tempiClip[0]<=t) f++;
  if(f<countClip-1&&tempiClip[f+1]-tempiClip[0]-t<t-(tempiClip[f]-tempiClip[0])) f++;
  return f;
}
function posizioneCorpo(f,i,o){ const b=f*POSIZIONI+i*12+o; return [posizioniClip[b],posizioniClip[b+1],posizioniClip[b+2]]; }

function preparaRegia(info){
  infoClip=info||{}; marcatore=corpi.findIndex(p=>p.uid===infoClip.uid);
  const dir=Math.sign(infoClip.dir)||1, gx=dir*HL;
  const offsetPalla=nodi.find(n=>n.oggetto===ball3d).offset;
  const portiere=corpi.findIndex(p=>p.isGK&&(marcatore>=0?p.team!==corpi[marcatore].team:p.team.dir===-dir));
  const fineClip=tempiClip[countClip-1]-tempiClip[0];
  // istanti di riferimento anche senza eventi riconosciuti (gol senza tiratore, rimpallo): la fine della clip e mezzo secondo prima
  const gol=eventi.gol!==null?eventi.gol:Math.max(0,fineClip-0.1);
  const ril=eventi.rilascio!==null?eventi.rilascio:Math.max(0,gol-0.45);
  // Una ricezione o un volo che non sono stati filmati non possono
  // diventare un dettaglio tecnico. La sola TV mostra il tratto disponibile.
  const dettagli=eventi.rilascio!==null&&eventi.gol!==null&&eventi.gol>eventi.rilascio;
  const montaggio=RIPRESE_HIGHLIGHTS[infoClip.vista];
  const viste=montaggio?[dettagli?montaggio:RIPRESE_HIGHLIGHTS.tv]:dettagli?RIPRESE_REPLAY:RIPRESE_REPLAY.slice(0,1);
  riprese=viste.map(R=>preparaRipresa(R,ril,gol,fineClip));
  const totale=riprese.reduce((n,R)=>n+R.durata,0);
  let p=0;for(const R of riprese){ R.p0=p; p+=R.durata/totale; R.p1=p; }
  riprese[riprese.length-1].p1=1;
  const pallaIn=f=>{ const b=f*stride+offsetPalla; return [clip[b],clip[b+1],clip[b+2]]; };
  const raggioPalla=ball3d.geometry.parameters.radius*ball3d.getWorldScale(punto).x;
  const contatori={tv:0,tiro:0,palla:0,linea:0,porta:0,pallaLinea:0,pallaPorta:0};
  const aggiungi=(dest,nome,x,y,z)=>{ const i=contatori[nome]++*3; dest[i]=x;dest[i+1]=y;dest[i+2]=z; };
  const sfera=(dest,nome,x,y,z,r)=>{
    aggiungi(dest,nome,x,y,z);
    aggiungi(dest,nome,x-r,y,z);aggiungi(dest,nome,x+r,y,z);
    aggiungi(dest,nome,x,y-r,z);aggiungi(dest,nome,x,y+r,z);
    aggiungi(dest,nome,x,y,z-r);aggiungi(dest,nome,x,y,z+r);
  };
  const porta=(dest,nome)=>{for(const y of [-0.06,GH+0.1])for(const z of [-GW-0.12,GW+0.12])aggiungi(dest,nome,gx,y,z);};
  // corpo del tiratore (o un segnaposto sul punto di tiro), palla e testa del portiere in un fotogramma
  const corpoTiro=(dest,nome,f)=>{
    if(marcatore>=0){
      const q=f*POSIZIONI+marcatore*12;
      aggiungi(dest,nome,posizioniClip[q],posizioniClip[q+1],posizioniClip[q+2]);
      sfera(dest,nome,posizioniClip[q+3],posizioniClip[q+4],posizioniClip[q+5],0.24);
      aggiungi(dest,nome,posizioniClip[q+6],posizioniClip[q+7],posizioniClip[q+8]);
      aggiungi(dest,nome,posizioniClip[q+9],posizioniClip[q+10],posizioniClip[q+11]);
    }else{
      const sx=Number.isFinite(infoClip.tiroX)?infoClip.tiroX:gx-dir*5,sz=Number.isFinite(infoClip.tiroZ)?infoClip.tiroZ:0;
      sfera(dest,nome,sx,0.8,sz,0.5);
    }
    if(portiere>=0){const q=f*POSIZIONI+portiere*12+3;sfera(dest,nome,posizioniClip[q],posizioniClip[q+1],posizioniClip[q+2],0.22);}
  };
  // negli highlights la ripresa è una sola: quella di lato usa i dati della linea di tiro, e i tempi valgono anche per l'asse della TV
  const tv=riprese[0], linea=riprese.find(R=>R.vista==='linea'||R.vista==='bordo'), vistaPorta=riprese.find(R=>R.vista==='porta');
  // prima della preparazione l'inquadratura non deve allargarsi per seguire un passaggio lungo
  const daQui=R=>Number.isFinite(R.punti)?Math.max(R.t0,ril-R.punti):R.t0;
  porta(puntiPrincipali,'tv');
  const inizioTiro=eventi.rilascio!==null?eventi.rilascio-REGIA_REPLAY.stretta.prima:Infinity;
  let minDist=Infinity,maxZ=0;
  for(let f=0;f<countClip;f++){
    const t=tempiClip[f]-tempiClip[0], [bx,by,bz]=pallaIn(f);
    // L’inquadratura finale comprende anche i campioni della preparazione immediata.
    if(t>=daQui(tv)-PASSO&&t<=tv.t1+PASSO){
      aggiungi(puntiPalla,'palla',bx,by,bz);
      for(const [dest,nome] of t>=inizioTiro-PASSO?[[puntiPrincipali,'tv'],[puntiTiro,'tiro']]:[[puntiPrincipali,'tv']]){
        sfera(dest,nome,bx,by,bz,0.23); corpoTiro(dest,nome,f);
      }
      if(marcatore>=0){ const q=f*POSIZIONI+marcatore*12; minDist=Math.min(minDist,HL-posizioniClip[q]*dir); maxZ=Math.max(maxZ,Math.abs(posizioniClip[q+2])); }
    }
    if(linea&&t>=daQui(linea)-PASSO&&t<=linea.t1+PASSO){ sfera(puntiLinea,'linea',bx,by,bz,0.23); corpoTiro(puntiLinea,'linea',f); aggiungi(pallaLinea,'pallaLinea',bx,by,bz); }
    if(vistaPorta&&t>=daQui(vistaPorta)-PASSO&&t<=vistaPorta.t1+PASSO){ sfera(puntiPorta,'porta',bx,by,bz,0.23); corpoTiro(puntiPorta,'porta',f); aggiungi(pallaPorta,'pallaPorta',bx,by,bz); }
  }
  if(contatori.tiro) porta(puntiTiro,'tiro');
  porta(puntiLinea,'linea');
  // La piccola diagonale non deve invertire un tiro da posizione molto laterale.
  const laterale=Number.isFinite(minDist)?Math.max(0,Math.min(0.18,minDist*0.3/(maxZ+1))):0.12;
  pianoCamera=preparaCameraReplay(puntiPrincipali,contatori.tv,puntiTiro,contatori.tiro,dir,laterale,{punti:puntiPalla,n:contatori.palla,raggio:raggioPalla});
  if(!dettagli)return;
  // dati delle riprese 2 e 3: l'angolo si sceglie al primo disegno, con la fascia dell'interfaccia già misurata
  const fR=fotogramma(ril), fG=fotogramma(gol), fV=fotogramma((ril+gol)/2);
  const tiratore=marcatore>=0?posizioneCorpo(fR,marcatore,0):eventi.rilascio!==null?pallaIn(fR):
    [Number.isFinite(infoClip.tiroX)?infoClip.tiroX:gx-dir*5,0.8,Number.isFinite(infoClip.tiroZ)?infoClip.tiroZ:0];
  let mano=null;
  if(marcatore>=0){
    const b=pallaIn(fR), d=posizioneCorpo(fR,marcatore,6), sn=posizioneCorpo(fR,marcatore,9);
    mano=Math.hypot(d[0]-b[0],d[1]-b[1],d[2]-b[2])<=Math.hypot(sn[0]-b[0],sn[1]-b[1],sn[2]-b[2])?d:sn;
  }
  const arrivo=eventi.gol!==null?pallaIn(fG):[gx,0.45,0], volo=pallaIn(fV), ostacoli=[];
  for(let i=0;i<corpi.length;i++){
    if(i===marcatore||!clip[fR*stride+riferimenti[i].offset+10]) continue;
    for(const o of [0,3]){ const [x,y,z]=posizioneCorpo(fR,i,o); ostacoli.push(x,Math.max(y,0.15),z); }
  }
  const testa=marcatore>=0?posizioneCorpo(fR,marcatore,3):tiratore;
  const asseTV=direzioneTV(pianoCamera,carrelloTV(tv,ril,ril));
  const comuni={tiratore,mano,arrivo,ostacoli,dir,raggio:raggioPalla,asseTV};
  // la linea di tiro non ripete l'angolatura che la ripresa TV ha al rilascio
  const datiLinea={...comuni,punti:puntiLinea,n:contatori.linea,palla:pallaLinea,nPalla:contatori.pallaLinea};
  if(linea?.vista==='bordo') linea.dati={...datiLinea,bersagli:[...testa,...(mano||tiratore),...arrivo,...volo]};
  else if(linea) linea.dati={...datiLinea,bersagli:[...arrivo,gx,0.45,0,...volo],evita:montaggio?null:asseTV};
  if(vistaPorta) vistaPorta.dati={...comuni,punti:puntiPorta,n:contatori.porta,palla:pallaPorta,nPalla:contatori.pallaPorta,
    bersagli:[...testa,...(mano||tiratore),...volo]};
}

function campioneReplay(progresso){
  const p=THREE.MathUtils.clamp(Number.isFinite(progresso)?progresso:0,0,1);
  let i=0;while(i<riprese.length-1&&p>=riprese[i].p1)i++;
  const R=riprese[i], u=THREE.MathUtils.clamp((p-R.p0)/Math.max(1e-9,R.p1-R.p0),0,1);
  const obiettivo=u*R.S[R.S.length-1];
  let j=0;while(j<R.T.length-2&&R.S[j+1]<obiettivo)j++;
  const t=THREE.MathUtils.lerp(R.T[j],R.T[j+1],THREE.MathUtils.clamp((obiettivo-R.S[j])/Math.max(1e-9,R.S[j+1]-R.S[j]),0,1));
  let a=0;while(a<countClip-2&&tempiClip[a+1]-tempiClip[0]<t)a++;
  const b=a+1,k=THREE.MathUtils.clamp((t-(tempiClip[a]-tempiClip[0]))/Math.max(1e-9,tempiClip[b]-tempiClip[a]),0,1);
  return {p,passo:i,vista:R.vista,u,a,b,k,t};
}

function identitaCorretta(frame){
  return marcatore>=0&&(!Number.isFinite(infoClip.numero)||numeriClip[frame*corpi.length+marcatore]===infoClip.numero)&&
    (!infoClip.nome||nomiClip[frame*corpi.length+marcatore]===infoClip.nome);
}

function descriviRegia(s){
  const fase=eventi.gol!==null&&s.t>=eventi.gol?(s.t<eventi.gol+0.06?'gol':'reazione'):
    eventi.rilascio!==null&&s.t>=eventi.rilascio?'tiro':'ricezione';
  const R=riprese[s.passo];
  return {fase,sorgente:s.t,ricezione:eventi.ricezione,rilascio:eventi.rilascio,gol:eventi.gol,
    passo:s.passo,riprese:riprese.length,vista:s.vista,etichetta:R.etichetta,faseCamera:s.vista,avanzamentoRipresa:s.u,finestra:[R.t0,R.t1],
    marcatoreIdentificato:marcatore>=0,durataClip:tempiClip[countClip-1]-tempiClip[0]};
}

// Inizio di ogni ripresa nella barra del replay (0..1), per le tacche
export function ripreseReplay(){
  return riprese.map(R=>({vista:R.vista,etichetta:R.etichetta,inizio:R.p0,fine:R.p1,secondi:R.durata,finestra:[R.t0,R.t1]}));
}

// Senza toccare la scena: utile per collocare gli eventi nella barra del replay.
export function descriviFotogrammaReplay(progresso){
  return countClip>1?descriviRegia(campioneReplay(progresso)):null;
}

// Da leggere nel callback draw: le matrici e le pose sono quelle del fotogramma riprodotto.
export function ultimaRegiaReplay(){
  if(!ultimoDisegno)return null;
  return {...ultimoDisegno,posizioneCamera:Array.from(posizioneCameraUltima),fascia:{...(pianoCamera?.fascia||FASCIA_REPLAY)},
    bersagli:nomiBersagli.map((nome,i)=>({nome,posizione:Array.from(bersagliUltimi.subarray(i*6,i*6+3)),
      proiezione:Array.from(bersagliUltimi.subarray(i*6+3,i*6+6))}))};
}

function applicaGestoEPresa(a,b,k){
  let presaA=preseClip[a],presaB=preseClip[b],datiA=offsetPresaClip,datiB=offsetPresaClip,
    offsetA=7*a,offsetB=7*b,frazione=k;
  const atleta=gestoClip.atleti[a],tm=gestoClip.tempi[a];
  if(atleta>=0&&tm>tempiClip[a]&&tm<tempiClip[b]&&
      numeriClip[a*corpi.length+atleta]===gestoClip.calotte[a]&&numeriClip[b*corpi.length+atleta]===gestoClip.calotte[a]){
    const t=THREE.MathUtils.lerp(tempiClip[a],tempiClip[b],k),prima=t<=tm,r=riferimenti[atleta];
    frazione=prima?(t-tempiClip[a])/(tm-tempiClip[a]):(t-tm)/(tempiClip[b]-tm);
    const centrale=a*gestoClip.lunghezza-r.offset;
    const A=prima?clip:gestoClip.posa,ia=prima?a*stride:centrale;
    const B=prima?gestoClip.posa:clip,ib=prima?centrale:b*stride;
    for(const n of r.nodi)interpolaNodo(n,A,ia,B,ib,frazione,qA,qB);
    // Per ricezioni e distacchi, la sfera passa per la posizione e rotazione
    // effettivamente disegnate. In presa salda seguirà l'arco della mano.
    const estremita=(prima?a:b)*stride+nodoPalla.offset, centro=7*a;
    ball3d.position.lerpVectors(primoCentro.fromArray(clip,estremita),secondoCentro.fromArray(gestoClip.palla,centro),prima?frazione:1-frazione);
    ball3d.quaternion.copy(qA.fromArray(clip,estremita+3).slerp(qB.fromArray(gestoClip.palla,centro+3),prima?frazione:1-frazione));
    if(prima){presaB=gestoClip.prese[a];datiB=gestoClip.presaLocale;offsetB=centro;}
    else{presaA=gestoClip.prese[a];datiA=gestoClip.presaLocale;offsetA=centro;}
  }
  if(presaA<0||presaA!==presaB)return;
  const giocatore=presaA>>1;
  if(numeriClip[a*corpi.length+giocatore]!==numeriClip[b*corpi.length+giocatore])return;
  const presa=corpi[giocatore].mesh.corpo.prese[presaA%2?'S':'D'];
  presa.localToWorld(ball3d.position.fromArray(datiA,offsetA).lerp(secondoCentro.fromArray(datiB,offsetB),frazione));
  qA.fromArray(datiA,offsetA+3).slerp(qB.fromArray(datiB,offsetB+3),frazione);
  presa.getWorldQuaternion(ball3d.quaternion).multiply(qA);
}

// La callback esegue l'unico render. La scena torna al presente anche se la callback lancia un errore.
export function disegnaClipReplay(progresso,info,draw){
  if(countClip<2||inDisegno||strutturaCambiata()) return false;
  if(!pianoCamera||(marcatore<0&&Number.isFinite(info?.uid)))preparaRegia(info||{});
  const s=campioneReplay(progresso),{a,b,k}=s;
  cattura(attuale,0);
  for(let i=0;i<nodi.length;i++){
    const o=nodi[i].oggetto; o.matrix.toArray(matrici,i*32); o.matrixWorld.toArray(matrici,i*32+16); flags[i]=o.matrixWorldNeedsUpdate?1:0;
  }
  for(let i=0;i<derivati.length;i++){
    derivati[i].modelViewMatrix.toArray(matriciDisegno,i*25); derivati[i].normalMatrix.toArray(matriciDisegno,i*25+16);
  }
  camera.matrixWorldInverse.toArray(cameraExtra,0); camera.projectionMatrix.toArray(cameraExtra,16); camera.projectionMatrixInverse.toArray(cameraExtra,32);
  for(let i=0;i<materiali.length;i++) mappeAttuali[i]=materiali[i].mat.map;
  for(let i=0;i<effetti.length;i++) visEffetti[i]=effetti[i].visible?1:0;
  for(const s of scheletri){
    // Three allarga il buffer al primo render GPU, anche quando una comparsa diventa visibile.
    if(s.salvati.length!==s.scheletro.boneMatrices.length) s.salvati=new Float32Array(s.scheletro.boneMatrices.length);
    s.matriciVive=s.scheletro.boneMatrices; s.textureViva=s.scheletro.boneTexture;
    s.salvati.set(s.scheletro.boneMatrices);
  }
  for(const s of skinned){ s.oggetto.bindMatrix.toArray(s.salvate,0); s.oggetto.bindMatrixInverse.toArray(s.salvate,16); }
  inDisegno=true;
  try{
    applica(a,b,k);
    applicaGestoEPresa(a,b,k);
    shadow.position.x=ball3d.position.x;shadow.position.z=ball3d.position.z;
    for(const e of effetti) e.visible=false;
    const R=riprese[s.passo];
    if(R.vista==='tv'){
      const S=REGIA_REPLAY.stretta;
      const tiro=eventi.rilascio!==null?THREE.MathUtils.smootherstep(s.t,eventi.rilascio-S.prima,eventi.rilascio-S.fermaPrima):0;
      applicaCameraReplay(camera,pianoCamera,{azione:carrelloTV(R,s.t,eventi.rilascio??R.t1),tiro});
    }else{
      if(!pianoCamera[R.vista]) preparaVistaReplay(camera,pianoCamera,R.vista,R.dati);
      applicaVistaReplay(camera,pianoCamera,R.vista,s.u);
    }
    scene.updateMatrixWorld(true);
    ultimoDisegno=descriviRegia(s);
    const frame=k<0.5?a:b;
    ultimoDisegno.marcatoreIdentificato=identitaCorretta(frame);
    camera.position.toArray(posizioneCameraUltima);
    for(let i=0;i<nomiBersagli.length;i++){
      if(i===0)punto.copy(ball3d.position);
      else if(i<5&&marcatore>=0){
        const r=riferimenti[marcatore],o=i===1?r.testa:i===2?r.manoD:i===3?r.manoS:r.g;
        o.getWorldPosition(punto);
      }else if(i>=5)punto.set((Math.sign(infoClip.dir)||1)*HL,i%2===0?GH:0,i<7?-GW:GW);
      else punto.set(NaN,NaN,NaN);
      punto.toArray(bersagliUltimi,i*6);punto.project(camera).toArray(bersagliUltimi,i*6+3);
    }
    draw();
    return true;
  }finally{
    for(let i=0;i<nodi.length;i++){
      const n=nodi[i], o=n.oggetto, j=n.offset;
      if(n.soloRotazione)o.quaternion.fromArray(attuale,j);
      else{ o.position.fromArray(attuale,j); o.quaternion.fromArray(attuale,j+3); o.scale.fromArray(attuale,j+7); o.visible=!!attuale[j+10]; }
      o.matrix.fromArray(matrici,i*32); o.matrixWorld.fromArray(matrici,i*32+16); o.matrixWorldNeedsUpdate=!!flags[i];
    }
    for(const n of numerici) for(let j=0;j<n.chiavi.length;j++) n.oggetto[n.chiavi[j]]=attuale[n.offset+j];
    for(let i=0;i<materiali.length;i++) materiali[i].mat.map=mappeAttuali[i];
    for(let i=0;i<effetti.length;i++) effetti[i].visible=!!visEffetti[i];
    for(const i of istanze){
      i.oggetto.count=attuale[i.offset]; i.oggetto.visible=!!attuale[i.offset+1];
      for(const b of i.blocchi){ b.attributo.array.set(b.salvati); b.attributo.needsUpdate=true; }
    }
    for(const s of scheletri){
      if(s.scheletro.boneTexture!==s.textureViva){ s.scheletro.boneTexture?.dispose(); s.scheletro.boneTexture=s.textureViva; }
      s.scheletro.boneMatrices=s.matriciVive; s.scheletro.boneMatrices.set(s.salvati);
    }
    for(const s of skinned){ s.oggetto.bindMatrix.fromArray(s.salvate,0); s.oggetto.bindMatrixInverse.fromArray(s.salvate,16); }
    camera.matrixWorldInverse.fromArray(cameraExtra,0); camera.projectionMatrix.fromArray(cameraExtra,16); camera.projectionMatrixInverse.fromArray(cameraExtra,32);
    for(let i=0;i<derivati.length;i++){
      derivati[i].modelViewMatrix.fromArray(matriciDisegno,i*25); derivati[i].normalMatrix.fromArray(matriciDisegno,i*25+16);
    }
    inDisegno=false;
  }
}

// ---------- v1.59: DEPOSITO DEGLI HIGHLIGHTS ----------
// L'azione appena fissata (preparaClipReplay) si mette da parte compressa e più tardi torna nel buffer del replay per essere
// rivista. Vale finché i corpi in acqua sono gli stessi: se la scena si ricostruisce il deposito si svuota.
const depositate=new Set();
let inLavoro=null;
export const tempoArchivioReplay=()=>tempo;
const contaMappa=(tex,n)=>{ const r=tex&&textureCongelate.find(x=>x.tex===tex); if(r) r.usi+=n; };

// prima/dopo: secondi registrati da tenere attorno a rilascio ed esito. null se il gesto non è stato filmato per intero.
export function depositaClipReplay(prima=1.6,dopo=DOPO_ESITO){
  if(countClip<2||eventi.rilascio===null||eventi.gol===null||eventi.gol<=eventi.rilascio) return null;
  completaDeposito();
  const da=eventi.rilascio-prima, a=eventi.gol+dopo, righe=[];
  for(let i=0;i<countClip;i++){ const t=tempiClip[i]-tempiClip[0]; if(t>=da-PASSO&&t<=a+PASSO) righe.push(i); }
  if(righe.length<2||eventi.rilascio-(tempiClip[righe[0]]-tempiClip[0])<0.3) return null;
  const n=righe.length, r0=righe[0], r1=r0+n, C=corpi.length, M=materiali.length, sposta=tempiClip[r0]-tempiClip[0];
  const conGesto=righe.filter(i=>gestoClip.atleti[i]>=0), L=gestoClip.lunghezza;
  const mappeBase=mappeClip.slice(r0*M,r0*M+M), cambiMappe=[], usate=new Set(mappeBase);
  for(let i=1;i<n;i++) for(let j=0;j<M;j++){
    const tex=mappeClip[(r0+i)*M+j]; if(tex!==mappeClip[(r0+i-1)*M+j]){ cambiMappe.push([i,j,tex]); usate.add(tex); }
  }
  usate.delete(null); for(const tex of usate) contaMappa(tex,1);
  const d={valida:true,n,stride,righe:creaCompressione(clip,stride,righe),
    eventi:Object.fromEntries(Object.entries(eventi).map(([k,v])=>[k,v===null?null:Math.max(0,v-sposta)])),
    tempi:tempiClip.slice(r0,r1),meta:metaClip.slice(r0*META,r1*META),numeri:numeriClip.slice(r0*C,r1*C),nomi:nomiClip.slice(r0*C,r1*C),
    posizioni:posizioniClip.slice(r0*POSIZIONI,r1*POSIZIONI),prese:preseClip.slice(r0,r1),offsetPresa:offsetPresaClip.slice(r0*7,r1*7),
    gesto:{righe:conGesto.map(i=>i-r0),atleti:gestoClip.atleti.slice(r0,r1),tempi:gestoClip.tempi.slice(r0,r1),calotte:gestoClip.calotte.slice(r0,r1),
      prese:gestoClip.prese.slice(r0,r1),palla:gestoClip.palla.slice(r0*7,r1*7),presaLocale:gestoClip.presaLocale.slice(r0*7,r1*7),
      posa:conGesto.length?creaCompressione(gestoClip.posa,L,conGesto):null},
    mappeBase,cambiMappe,usate:[...usate]};
  depositate.add(d); inLavoro=d;
  return d;
}
// Un pezzo del lavoro per fotogramma: circa un terzo di millesimo su un computer, da un quarto a mezzo secondo in tutto.
export function avanzaDepositoReplay(righe=12){
  if(!inLavoro) return true;
  const d=inLavoro;
  if(d.gesto.posa&&!d.gesto.posa.finita) avanzaCompressione(d.gesto.posa,righe*4);
  else if(avanzaCompressione(d.righe,righe)) inLavoro=null;
  return !inLavoro;
}
function completaDeposito(){ while(inLavoro) avanzaDepositoReplay(Infinity); }
export function liberaDepositoReplay(d){
  if(!d?.valida) return;
  d.valida=false; depositate.delete(d); if(inLavoro===d) inLavoro=null;
  for(const tex of d.usate) contaMappa(tex,-1);
  d.righe=d.gesto=d.mappeBase=d.cambiMappe=d.usate=null;
}
function svuotaDeposito(){ for(const d of [...depositate]) liberaDepositoReplay(d); }

// Rimette un'azione nel buffer del replay con la ripresa chiesta in info.vista: poi si disegna con disegnaClipReplay.
export function richiamaDepositoReplay(d,info){
  if(!d?.valida||d.stride!==stride||strutturaCambiata()) return false;
  completaDeposito();
  liberaMappe(mappeClip); countClip=d.n; ultimoDisegno=null; pianoCamera=null;
  const C=corpi.length, M=materiali.length, g=d.gesto;
  espandi(d.righe,clip);
  tempiClip.set(d.tempi); metaClip.set(d.meta); numeriClip.set(d.numeri); posizioniClip.set(d.posizioni); preseClip.set(d.prese); offsetPresaClip.set(d.offsetPresa);
  for(let i=0;i<d.n*C;i++) nomiClip[i]=d.nomi[i];
  gestoClip.atleti.set(g.atleti); gestoClip.tempi.set(g.tempi); gestoClip.calotte.set(g.calotte); gestoClip.prese.set(g.prese);
  gestoClip.palla.set(g.palla); gestoClip.presaLocale.set(g.presaLocale);
  if(g.posa){
    const L=gestoClip.lunghezza, posa=new Float32Array(g.righe.length*L); espandi(g.posa,posa);
    g.righe.forEach((riga,i)=>gestoClip.posa.set(posa.subarray(i*L,(i+1)*L),riga*L));
  }
  const correnti=d.mappeBase.slice(); let k=0;
  for(let i=0;i<d.n;i++){
    while(k<d.cambiMappe.length&&d.cambiMappe[k][0]===i){ const [,j,tex]=d.cambiMappe[k++]; correnti[j]=tex; }
    for(let j=0;j<M;j++) assegnaMappa(mappeClip,i*M+j,correnti[j]);
  }
  eventi={...d.eventi};
  preparaRegia(info);
  return true;
}
// Secondi di schermo dall'inizio della ripresa in cui si vede un istante registrato (per far partire la voce al momento giusto).
export function istanteSchermoReplay(sorgente){
  const R=riprese[0]; if(!R||sorgente===null) return null;
  const {T,S}=R; if(sorgente<=T[0]) return 0;
  for(let i=1;i<T.length;i++) if(sorgente<=T[i]) return S[i-1]+(S[i]-S[i-1])*(sorgente-T[i-1])/Math.max(1e-9,T[i]-T[i-1]);
  return S[S.length-1];
}
const byteDeposito=d=>byteCompressione(d.righe)+(d.gesto.posa?byteCompressione(d.gesto.posa):0)+
  [d.tempi,d.meta,d.numeri,d.posizioni,d.prese,d.offsetPresa,d.gesto.atleti,d.gesto.tempi,d.gesto.calotte,d.gesto.prese,d.gesto.palla,d.gesto.presaLocale].reduce((n,x)=>n+x.byteLength,0);

export function diagnosticaReplay(){
  return {
    deposito:{azioni:depositate.size,bytes:[...depositate].reduce((n,d)=>n+byteDeposito(d),0),inLavoro:!!inLavoro},
    count, fotogrammi:count, clip:countClip, nodi:nodi.length, textures:textureCongelate.length,
    strideFloats:stride, falangiCompatte:nodi.filter(n=>n.soloRotazione).length, effettiRegistrati:istanze.length,
    eventi:{...eventi},marcatoreIdentificato:ultimoDisegno?.marcatoreIdentificato??(countClip>0&&identitaCorretta(0)),faseCamera:ultimoDisegno?.faseCamera||null,
    riprese:ripreseReplay(),
    durata:count>1?tempi[(testa-1+CAPACITA)%CAPACITA]-tempi[(testa-count+CAPACITA)%CAPACITA]:0,
    durataClip:countClip>1?tempiClip[countClip-1]-tempiClip[0]:0,
    bytes:dati.byteLength+clip.byteLength+attuale.byteLength+matrici.byteLength+matriciDisegno.byteLength+tempi.byteLength+tempiClip.byteLength+
      voloCampione.byteLength+[gesto,gestoClip].reduce((tot,g)=>tot+(g?Object.values(g).reduce((n,x)=>n+(x.byteLength||0),0):0),0)+
      prese.byteLength+preseClip.byteLength+offsetPresa.byteLength+offsetPresaClip.byteLength+metadati.byteLength+metaClip.byteLength+numeri.byteLength+numeriClip.byteLength+posizioni.byteLength+posizioniClip.byteLength+
      puntiPrincipali.byteLength+puntiTiro.byteLength+puntiPalla.byteLength+puntiLinea.byteLength+puntiPorta.byteLength+pallaLinea.byteLength+pallaPorta.byteLength+bersagliUltimi.byteLength+posizioneCameraUltima.byteLength+(nomi.length+nomiClip.length)*8+
      istanze.reduce((n,i)=>n+i.blocchi.reduce((s,b)=>s+b.salvati.byteLength,0),0)+textureCongelate.reduce((n,r)=>n+r.tex.image.width*r.tex.image.height*4,0),
  };
}
