// Archivio del disegno: non ricalcola pose, fisica, regole o numeri casuali.
// Il solo intervallo che modifica la scena è protetto da finally, attorno a draw().
import * as THREE from 'three';
import { allPlayers, ball } from '../stato.js';
import { GH, GW, HL } from '../costanti.js';
import { comparsePerReplay } from '../panchina.js';
import { ball3d, camera, contatti, freccia, mirino, passMark, ring, scene, schiuma, shadow } from './scena.js';
import { gocceMesh } from './acqua-eventi.js';
import { tempoAcqua } from './sottacqua.js';
import { presaDellaPalla } from './presa-palla.js';
import { applicaCameraReplay, applicaVistaReplay, direzioneTV, FASCIA_REPLAY, preparaCameraReplay, preparaVistaReplay, REGIA_REPLAY } from './replay-camera.js';

// v0.63: archivio di 4,2 s e clip fino a 3,6 s. v1.00: la clip si fissa all'inizio dell'esultanza (0,6 s dopo la rete), così
// l'archivio conserva 3,6 s di azione prima del gol anche se la diretta ora dura 2,4 s
const HZ=30, PASSO=1/HZ, CAPACITA=Math.ceil(4.2*HZ)+1, SECONDI_CLIP=3.6;
const MAX_CLIP=Math.ceil(SECONDI_CLIP*HZ)+3, MAX_TEXTURE=32, TRASFORMA=11;
const corpi=[...allPlayers,...comparsePerReplay];
const tempi=new Float64Array(CAPACITA), tempiClip=new Float64Array(MAX_CLIP);
const qA=new THREE.Quaternion(), qB=new THREE.Quaternion(), punto=new THREE.Vector3();
const cameraExtra=new Float64Array(48);
const META=3, POSIZIONI=corpi.length*12;
// Per una presa vera si conserva il centro in coordinate della mano: tra i
// campioni la frusta descrive un arco, mentre la palla libera segue il volo.
const prese=new Int16Array(CAPACITA), preseClip=new Int16Array(MAX_CLIP);
const offsetPresa=new Float32Array(CAPACITA*7), offsetPresaClip=new Float32Array(MAX_CLIP*7);
const primoCentro=new THREE.Vector3(), secondoCentro=new THREE.Vector3();
const metadati=new Int32Array(CAPACITA*META), metaClip=new Int32Array(MAX_CLIP*META);
const numeri=new Uint16Array(CAPACITA*corpi.length), numeriClip=new Uint16Array(MAX_CLIP*corpi.length);
const nomi=new Array(CAPACITA*corpi.length).fill(null),nomiClip=new Array(MAX_CLIP*corpi.length).fill(null);
const posizioni=new Float32Array(CAPACITA*POSIZIONI), posizioniClip=new Float32Array(MAX_CLIP*POSIZIONI);
const puntiPrincipali=new Float32Array((MAX_CLIP*32+16)*3), puntiTiro=new Float32Array(puntiPrincipali.length);
const puntiPalla=new Float32Array(MAX_CLIP*3);
const puntiLinea=new Float32Array(puntiPrincipali.length), puntiPorta=new Float32Array(puntiPrincipali.length);
const pallaLinea=new Float32Array(MAX_CLIP*3), pallaPorta=new Float32Array(MAX_CLIP*3);
// v1.00 (Ale: «far vedere il gesto tecnico almeno tre volte da tre angolature diverse in modo che si capisca cosa è successo»;
// «prima farei l'esultanza e poi farei partire i replay»): l'esultanza è in diretta (replay-regia.js), il replay mostra il gesto
// in tre riprese (replay-camera.js). schermo = secondi di schermo (in proporzione: in tutto TEMPI_REPLAY.clip); prima/dopo =
// secondi registrati prima del rilascio e dopo la rete; lento = rallentatore in più (1 = il doppio del tempo) nel volo della palla,
// attorno al rilascio e attorno alla rete. Prima (v0.61-v0.99): una ripresa TV dell'azione (62% del replay) e il primo piano del
// marcatore, con 1,15 s registrati dopo la rete.
export const RIPRESE_REPLAY=Object.freeze([
  Object.freeze({vista:'tv',etichetta:'TV',schermo:2.8,prima:2.4,dopo:0.4,lento:Object.freeze({volo:0.9,ril:0,gol:0})}),
  Object.freeze({vista:'linea',etichetta:'LINEA DI TIRO',schermo:2.2,prima:0.8,dopo:0.25,lento:Object.freeze({volo:0.6,ril:1.4,gol:0})}),
  Object.freeze({vista:'porta',etichetta:'DALLA PORTA',schermo:2.0,prima:0.6,dopo:0.35,lento:Object.freeze({volo:0.5,ril:0.6,gol:1.2})}),
]);
// secondi registrati dopo la rete: la palla nella rete e il primo gesto del marcatore
const DOPO_GOL=0.5, MINIMO_PRIMA=Object.freeze({tv:0.9,linea:0.35,porta:0.3});
const nomiBersagli=['palla','testa','manoDestra','manoSinistra','tiratore','portaBassoSinistra','portaAltoSinistra','portaBassoDestra','portaAltoDestra'];
const bersagliUltimi=new Float64Array(nomiBersagli.length*6), posizioneCameraUltima=new Float64Array(3);
let nodi=[], numerici=[], materiali=[], scheletri=[], skinned=[], derivati=[], riferimenti=[], effetti=[], istanze=[];
let dati=new Float32Array(0), clip=new Float32Array(0), attuale=new Float64Array(0);
let matrici=new Float64Array(0), flags=new Uint8Array(0), visEffetti=new Uint8Array(0);
let matriciDisegno=new Float64Array(0);
let mappe=[], mappeClip=[], mappeAttuali=[];
let stride=0, testa=0, count=0, countClip=0, tempo=0, accumulo=PASSO, inDisegno=false;
const textureCongelate=[];
let eventi={ricezione:null,rilascio:null,gol:null}, infoClip=null, pianoCamera=null, marcatore=-1;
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
  svuotaArchivio(); liberaMappe(mappeClip); countClip=0; tempo=0;
  pulisciTexture(true);
  eventi={ricezione:null,rilascio:null,gol:null}; infoClip=null; pianoCamera=null; marcatore=-1;
  ultimoDisegno=null; riprese=[];
  nomi.fill(null);nomiClip.fill(null);
}

function aggiungiNumerico(oggetto,chiavi){
  numerici.push({oggetto,chiavi,offset:stride}); stride+=chiavi.length;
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
    if(o.morphTargetInfluences?.length) aggiungiNumerico(o.morphTargetInfluences,Array.from(o.morphTargetInfluences,(_,i)=>i));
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
    const R=p.mesh;
    riferimenti.push({g:R.g,corpo:R.corpo,figli:R.g.children.length,offset:stride,
      testa:R.corpo?.ossa.testa||R.head,manoD:R.corpo?.ossa.manoD||R.haR,manoS:R.corpo?.ossa.manoS||R.haL});
    R.g.traverse(aggiungi);
    if(R.corpo?.u) for(const u of Object.values(R.corpo.u)) aggiungiValore(u,'value');
    if(R.corpo?.texNum) for(const m of materiali) if(m.mat.map===R.corpo.texNum) m.mutable=R.corpo.texNum;
  }
  ball3d.traverse(aggiungi); shadow.traverse(aggiungi); aggiungi(camera);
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
  const trovata=textureCongelate.find(r=>r.originale===tex&&r.versione===tex.version);
  if(trovata) return trovata.tex;
  if(textureCongelate.length>=MAX_TEXTURE) pulisciTexture();
  if(textureCongelate.length>=MAX_TEXTURE) return null;
  const tela=document.createElement('canvas'); tela.width=tex.image.width; tela.height=tex.image.height;
  tela.getContext('2d').drawImage(tex.image,0,0);
  const copia=new THREE.CanvasTexture(tela);
  // Texture.copy condivide Source e ne aggiorna la versione: lascia intatta la fonte live.
  for(const chiave of ['colorSpace','anisotropy','flipY','wrapS','wrapT','magFilter','minFilter','premultiplyAlpha','generateMipmaps']) copia[chiave]=tex[chiave];
  copia.offset.copy(tex.offset); copia.repeat.copy(tex.repeat); copia.center.copy(tex.center); copia.rotation=tex.rotation;
  copia.updateMatrix(); copia.needsUpdate=true;
  textureCongelate.push({originale:tex,versione:tex.version,tex:copia,usi:0});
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
  for(const n of nodi){
    const o=n.oggetto, k=base+n.offset;
    if(n.soloRotazione){ o.quaternion.toArray(dest,k); continue; }
    o.position.toArray(dest,k); o.quaternion.toArray(dest,k+3); o.scale.toArray(dest,k+7); dest[k+10]=o.visible?1:0;
  }
  for(const n of numerici) for(let j=0;j<n.chiavi.length;j++) dest[base+n.offset+j]=n.oggetto[n.chiavi[j]];
  for(const i of istanze){
    dest[base+i.offset]=i.oggetto.count; dest[base+i.offset+1]=i.oggetto.visible?1:0;
    for(const b of i.blocchi){
      if(dest===attuale) b.salvati.set(b.attributo.array);
      else if(b.offset>=0)dest.set(b.attributo.array,base+b.offset);
    }
  }
}

function catturaEventi(fotogramma){
  const h=ball.state==='held'?ball.holder:null,presa=presaDellaPalla(h,ball3d.position);
  prese[fotogramma]=-1;
  if(presa){
    const i=corpi.indexOf(h);
    if(i>=0){
      prese[fotogramma]=2*i+Number(h.mano==='S');
      presa.worldToLocal(primoCentro.copy(ball3d.position)).toArray(offsetPresa,7*fotogramma);
      presa.getWorldQuaternion(qA).invert().multiply(ball3d.quaternion).toArray(offsetPresa,7*fotogramma+3);
    }
  }
  metadati[fotogramma*META]=ball.holder?.uid??-1;
  metadati[fotogramma*META+1]=ball.shooter?.uid??-1;
  metadati[fotogramma*META+2]=(ball.inRete?1:0)|(ball.daTiro?2:0)|(ball.state==='flight'?4:0)|(ball.state==='free'?8:0)|(ball.state==='held'?16:0);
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
  if(accumulo+1e-9<PASSO) return;
  accumulo%=PASSO;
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
  cattura(dati,testa*stride); catturaEventi(testa); tempi[testa]=tempo;
  testa=(testa+1)%CAPACITA; count=Math.min(count+1,CAPACITA);
}

// Il buffer della clip è indipendente dal circolare: la diretta può continuare a registrare.
export function preparaClipReplay(info={}){
  liberaMappe(mappeClip); countClip=0; ultimoDisegno=null; pulisciTexture();
  if(count<2||strutturaCambiata()) return false;
  const primo=(testa-count+CAPACITA)%CAPACITA, indice=i=>(primo+i)%CAPACITA;
  const uid=Number.isFinite(info.uid)?info.uid:-1;
  let gol=-1,rilascio=-1,ricezione=-1;
  for(let i=count-1;i>=0;i--){
    const f=indice(i), m=f*META;
    if((metadati[m+2]&1)&&(uid<0||metadati[m+1]===uid)) gol=i;
    else if(gol>=0) break;
  }
  if(gol>=0){
    for(let i=gol-1;i>=0;i--){
      const m=indice(i)*META, vola=(metadati[m+2]&2)&&(metadati[m+2]&12);
      if(vola&&(uid<0||metadati[m+1]===uid)) rilascio=i;
      else if(rilascio>=0) break;
    }
    if(rilascio>=0&&uid>=0){
      for(let i=rilascio-1;i>=0;i--){
        const m=indice(i)*META;
        if(metadati[m]===uid&&(metadati[m+2]&16)) ricezione=i;
        else if(ricezione>=0) break;
      }
    }
  }
  // Mezzo secondo reale dopo il gol (DOPO_GOL): la palla in rete e il primo gesto del marcatore, senza inventare pose.
  const fine=gol>=0?tempi[indice(gol)]+DOPO_GOL:tempi[indice(count-1)]-0.1;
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
  eventi={ricezione:relativo(ricezione),rilascio:relativo(rilascio),gol:relativo(gol)};
  preparaRegia(info);
  return true;
}

function applica(a,b,k){
  const pa=a*stride, pb=b*stride, scelta=k<0.5?pa:pb;
  for(const n of nodi){
    const o=n.oggetto, ia=pa+n.offset, ib=pb+n.offset;
    if(n.soloRotazione){ qA.fromArray(clip,ia); qB.fromArray(clip,ib); o.quaternion.copy(qA.slerp(qB,k)); continue; }
    o.position.set(THREE.MathUtils.lerp(clip[ia],clip[ib],k),THREE.MathUtils.lerp(clip[ia+1],clip[ib+1],k),THREE.MathUtils.lerp(clip[ia+2],clip[ib+2],k));
    qA.fromArray(clip,ia+3); qB.fromArray(clip,ib+3); o.quaternion.copy(qA.slerp(qB,k));
    o.scale.set(THREE.MathUtils.lerp(clip[ia+7],clip[ib+7],k),THREE.MathUtils.lerp(clip[ia+8],clip[ib+8],k),THREE.MathUtils.lerp(clip[ia+9],clip[ib+9],k));
    o.visible=!!clip[scelta+n.offset+10];
  }
  for(const n of numerici) for(let j=0;j<n.chiavi.length;j++) n.oggetto[n.chiavi[j]]=clip[scelta+n.offset+j];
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

// Peso del rallentatore: secondi di schermo per secondo registrato, prima della normalizzazione sulla durata della ripresa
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
  const limite=Math.max(0,Math.min(t1-0.3,ril-MINIMO_PRIMA[R.vista]));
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
  return {...R,t0,t1,T:Float64Array.from(T),S,p0:0,p1:1};
}
// Frazione di schermo della ripresa R già passata all'istante registrato t (0..1)
function avanzamentoRipresa(R,t){
  const T=R.T, S=R.S;
  if(t<=T[0]) return 0;
  if(t>=T[T.length-1]) return 1;
  let j=0; while(j<T.length-2&&T[j+1]<t) j++;
  const k=(t-T[j])/Math.max(1e-9,T[j+1]-T[j]);
  return (S[j]+(S[j+1]-S[j])*k)/Math.max(1e-9,S[S.length-1]);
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
  riprese=RIPRESE_REPLAY.map(R=>preparaRipresa(R,ril,gol,fineClip));
  const totale=riprese.reduce((n,R)=>n+R.schermo,0);
  let p=0;for(const R of riprese){ R.p0=p; p+=R.schermo/totale; R.p1=p; }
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
  const [tv,linea,vistaPorta]=riprese;
  porta(puntiPrincipali,'tv');
  const inizioTiro=eventi.rilascio!==null?eventi.rilascio-REGIA_REPLAY.stretta.prima:Infinity;
  let minDist=Infinity,maxZ=0;
  for(let f=0;f<countClip;f++){
    const t=tempiClip[f]-tempiClip[0], [bx,by,bz]=pallaIn(f);
    // RIPRESA TV: tutta la sua finestra; la stretta sul tiro solo dal rilascio in poi
    if(t>=tv.t0-PASSO&&t<=tv.t1+PASSO){
      aggiungi(puntiPalla,'palla',bx,by,bz);
      for(const [dest,nome] of t>=inizioTiro-PASSO?[[puntiPrincipali,'tv'],[puntiTiro,'tiro']]:[[puntiPrincipali,'tv']]){
        sfera(dest,nome,bx,by,bz,0.23); corpoTiro(dest,nome,f);
      }
      if(marcatore>=0){ const q=f*POSIZIONI+marcatore*12; minDist=Math.min(minDist,HL-posizioniClip[q]*dir); maxZ=Math.max(maxZ,Math.abs(posizioniClip[q+2])); }
    }
    if(t>=linea.t0-PASSO&&t<=linea.t1+PASSO){ sfera(puntiLinea,'linea',bx,by,bz,0.23); corpoTiro(puntiLinea,'linea',f); aggiungi(pallaLinea,'pallaLinea',bx,by,bz); }
    if(t>=vistaPorta.t0-PASSO&&t<=vistaPorta.t1+PASSO){ sfera(puntiPorta,'porta',bx,by,bz,0.23); corpoTiro(puntiPorta,'porta',f); aggiungi(pallaPorta,'pallaPorta',bx,by,bz); }
  }
  if(contatori.tiro) porta(puntiTiro,'tiro');
  porta(puntiLinea,'linea');
  // La piccola diagonale non deve invertire un tiro da posizione molto laterale.
  const laterale=Number.isFinite(minDist)?Math.max(0,Math.min(0.18,minDist*0.3/(maxZ+1))):0.12;
  pianoCamera=preparaCameraReplay(puntiPrincipali,contatori.tv,puntiTiro,contatori.tiro,dir,laterale,{punti:puntiPalla,n:contatori.palla,raggio:raggioPalla});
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
  const comuni={tiratore,mano,arrivo,ostacoli,dir,raggio:raggioPalla};
  // la linea di tiro non ripete l'angolatura che la ripresa TV ha al rilascio
  linea.dati={...comuni,punti:puntiLinea,n:contatori.linea,palla:pallaLinea,nPalla:contatori.pallaLinea,
    bersagli:[...arrivo,gx,0.45,0,...volo],evita:direzioneTV(pianoCamera,avanzamentoRipresa(tv,ril))};
  vistaPorta.dati={...comuni,punti:puntiPorta,n:contatori.porta,palla:pallaPorta,nPalla:contatori.pallaPorta,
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
  return riprese.map(R=>({vista:R.vista,etichetta:R.etichetta,inizio:R.p0,fine:R.p1,finestra:[R.t0,R.t1]}));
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
    const indicePresa=preseClip[a];
    if(indicePresa>=0&&indicePresa===preseClip[b]){
      const atleta=indicePresa>>1;
      if(numeriClip[a*corpi.length+atleta]===numeriClip[b*corpi.length+atleta]){
        const presa=corpi[atleta].mesh.corpo.prese[indicePresa%2?'S':'D'];
        primoCentro.fromArray(offsetPresaClip,7*a);
        secondoCentro.fromArray(offsetPresaClip,7*b);
        presa.localToWorld(ball3d.position.copy(primoCentro).lerp(secondoCentro,k));
        qA.fromArray(offsetPresaClip,7*a+3).slerp(qB.fromArray(offsetPresaClip,7*b+3),k);
        presa.getWorldQuaternion(ball3d.quaternion).multiply(qA);
      }
    }
    for(const e of effetti) e.visible=false;
    const R=riprese[s.passo];
    if(R.vista==='tv'){
      const S=REGIA_REPLAY.stretta;
      const tiro=eventi.rilascio!==null?THREE.MathUtils.smootherstep(s.t,eventi.rilascio-S.prima,eventi.rilascio+S.dopo):0;
      applicaCameraReplay(camera,pianoCamera,{azione:s.u,tiro});
    }else{
      // da vicino i numeri sopra le teste sarebbero grandi e coprirebbero il gesto: si leggono quelli sulla cuffia
      // (sono nodi registrati: il finally li riporta come erano)
      for(const p of corpi) if(p.mesh?.spr) p.mesh.spr.visible=false;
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

export function diagnosticaReplay(){
  return {
    count, fotogrammi:count, clip:countClip, nodi:nodi.length, textures:textureCongelate.length,
    strideFloats:stride, falangiCompatte:nodi.filter(n=>n.soloRotazione).length, effettiRegistrati:istanze.length,
    eventi:{...eventi},marcatoreIdentificato:ultimoDisegno?.marcatoreIdentificato??(countClip>0&&identitaCorretta(0)),faseCamera:ultimoDisegno?.faseCamera||null,
    riprese:ripreseReplay(),
    durata:count>1?tempi[(testa-1+CAPACITA)%CAPACITA]-tempi[(testa-count+CAPACITA)%CAPACITA]:0,
    durataClip:countClip>1?tempiClip[countClip-1]-tempiClip[0]:0,
    bytes:dati.byteLength+clip.byteLength+attuale.byteLength+matrici.byteLength+matriciDisegno.byteLength+tempi.byteLength+tempiClip.byteLength+
      prese.byteLength+preseClip.byteLength+offsetPresa.byteLength+offsetPresaClip.byteLength+metadati.byteLength+metaClip.byteLength+numeri.byteLength+numeriClip.byteLength+posizioni.byteLength+posizioniClip.byteLength+
      puntiPrincipali.byteLength+puntiTiro.byteLength+puntiPalla.byteLength+puntiLinea.byteLength+puntiPorta.byteLength+pallaLinea.byteLength+pallaPorta.byteLength+bersagliUltimi.byteLength+posizioneCameraUltima.byteLength+(nomi.length+nomiClip.length)*8+
      istanze.reduce((n,i)=>n+i.blocchi.reduce((s,b)=>s+b.salvati.byteLength,0),0)+textureCongelate.reduce((n,r)=>n+r.tex.image.width*r.tex.image.height*4,0),
  };
}
