// Esultanze del pacchetto v12 di Ale e gesti originali sul modello del gioco. Solo disegno.
// La posa completa delle 52 ossa è nel sistema anatomico del giocatore come nel tiro registrato (tiro-plask-vista.js).
// Dopo il gol il marcatore esulta con un gesto scelto per l'occasione (sempre lo stesso per lo stesso gol) finché la regia rimette
// le squadre a metà campo: la rete in diretta, poi il primo piano (esultanza-vista.js), poi il replay. Il corpo sale come nella
// clip, con le spalle che restano dove le mette il gioco in orizzontale; bacino, ginocchia e piedi sempre sott'acqua. Il viso
// resta quello delle espressioni del gioco (espressioni.js). Le giunture del gioco (p.J, p.ballW) non cambiano.
import * as THREE from 'three';
import dati from './dati/esultanze-v12.js';
import originali from './dati/esultanze-originali.js';
import curva from './dati/esultanza-chiama-curva.js';
import lancioAcqua from './dati/esultanza-lancio-acqua.js';
import { PROPORZIONI } from './forma-atleta.js';
import { portaPolso } from './palla-video.js';
function leggiClip(pacchetto){
  const bytes=Uint8Array.from(atob(pacchetto.packed),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer);
  const valori=new Float32Array(bytes.length/2);
  for(let i=0;i<valori.length;i++)valori[i]=view.getInt16(i*2,true)/32767;
  return pacchetto.clips.map(clip=>({...clip,valori,fps:pacchetto.fps}));
}
// Mantiene gli indici v12 e usa la nuova esecuzione per il solo schiaffo.
const aggiunte=leggiClip(originali), schiaffo=aggiunte.find(c=>c.name==='celebrate_water_slap');
const clips=[...leggiClip(dati).map(c=>c.name===schiaffo.name?schiaffo:c),...aggiunte.filter(c=>c!==schiaffo),...leggiClip(curva),...leggiClip(lancioAcqua)];
export const INDICE_RICHIAMO_CURVA=clips.findIndex(c=>c.name==='celebrate_lift_crowd');
export const INDICE_LANCIO_ACQUA=clips.findIndex(c=>c.name==='celebrate_water_throw');
export const INDICE_SCHIAFFO=clips.indexOf(schiaffo);
const N=dati.bones.length,STRIDE=N*4;
// ritardo: reazione al gol; ingresso: dalla posa in acqua alla clip; uscita: se il gol smette di valere per il marcatore (cambio,
// nuotata); giro: raccordo quando una clip più corta dell'esultanza ricomincia; bacino/ginocchio/piede: quote massime (m) nel mondo,
// come il tiro da fuori (bacino a 16 cm sotto il pelo dell'acqua); schiaffo: velocità (m/s) con cui una mano che entra in acqua
// fa lo schizzo dello schiaffo, dal più piccolo al pieno (pose.js, evento 'schiaffo' di acqua-eventi.js)
export const ESULTANZA_REGISTRATA=Object.freeze({ ritardo:0.06, ingresso:0.3, uscita:0.15, giro:0.3, bacino:-0.16, ginocchio:-0.10, piede:-0.12, schiaffo:[1.0,3.0] });
export const NOMI_CLIP_ESULTANZA=Object.freeze(clips.map(c=>c.name));
// Gli indici del pacchetto v12 comprendono i due portieri. La scelta forzata per numero enumera solo i gesti del marcatore.
export const ESULTANZE=Object.freeze(NOMI_CLIP_ESULTANZA.filter(nome=>nome.startsWith('celebrate')));
const gestiGol={
  liberatoria:['celebrate_charge_up_fist_pump','celebrate_fist_pump_overhead','celebrate_water_throw'],
  decisivo:['celebrate_double_fist_pump','celebrate_listen_crowd','celebrate_bolt_to_di_world','celebrate_heart_taps','celebrate_charge_up_fist_pump','celebrate_lift_crowd'],
  pareggio:['celebrate_water_slap','celebrate_call_team','celebrate_fist_pump_overhead','celebrate_water_throw'],
  ampioVantaggio:['celebrate','celebrate_heart_taps','celebrate_point_assist'],
  ordinario:['celebrate','celebrate_call_team','celebrate_fist_pump_overhead','celebrate_heart_taps','celebrate_point_assist'],
};
// MANI (v1.06, Ale: «le mani nelle esultanze sono flosce oppure hanno delle posizioni innaturali»). Le dita delle clip del pacchetto
// hanno due soli stati: la posa di riposo del modello (dita tese e aperte a ventaglio, rigide) e un pugno con il pollice dritto che
// pende lungo il polso; la mano che non fa il gesto resta a ventaglio per tutta l'esultanza (anche nel «doppio pugno» e nell'«arco
// verso il cielo», dove dovrebbe chiudersi o indicare). Il nostro modello le riproduceva fedelmente (entro 7° per nocca,
// strumenti/mani-esultanze-foglio.mjs). Ora le dita prendono forme naturali della mano con i tempi della clip: quanto è chiusa la
// mano nella clip (la seconda nocca di medio, anulare e mignolo; quella dell'indice a parte, così l'indice teso resta teso) la porta
// dalla forma aperta al pugno, con il pollice che si chiude sopra indice e medio. Forme in gradi per falange, con gli assi delle ossa
// di mani.js (piega attorno a x verso il palmo; alla prima nocca apertura attorno a z, positiva verso il mignolo): [piega 1ª, 2ª, 3ª,
// apertura]. La posa di riposo ha già le dita a ventaglio (indice 9° verso il pollice, medio, anulare e mignolo 6°, 16° e 19° verso
// l'esterno): le aperture le avvicinano; ha anche le dita un po' piegate (circa 3-11° a nocca), per questo la pala e l'indice
// che indica hanno pieghe negative (le raddrizzano). Il pollice (Thumb) si muove in tutt'altro modo (nel pugno si chiude sopra indice e medio):
// direzione del metacarpo e verso del polpastrello nel sistema della mano [verso le nocche, verso il palmo, verso il pollice], poi
// piega delle due falangi verso il polpastrello: [direzione ×3, polpastrello ×3, piega 2ª, piega 3ª].
// chiusura: angolo della seconda nocca nella clip (gradi) da mano aperta a pugno; clip: base della mano aperta ('pala' per lo schiaffo:
// dita unite e tese, ferme) e mano sinistra che segue la destra (doppio pugno; Bolt indica con tutte e due). indica: la mano che
// indica (indice aperto e le altre dita chiuse), con l'indice dritto invece che rilassato e il pollice appoggiato sul medio piegato
// accanto all'indice (con il pollice del pugno restava un buco tra pollice e indice).
export const MANI_ESULTANZA=Object.freeze({
  forme:{
    rilassata:{ Thumb:[0.72,0.38,0.58, -0.25,0.88,-0.40, 12,15], Index:[18,25,10,6], Middle:[22,30,12,-6], Ring:[26,34,14,-11], Pinky:[30,36,15,-12] },
    pala:     { Thumb:[0.86,0.18,0.47, -0.15,0.95,-0.27, 4,4],    Index:[0,-7,0,8],   Middle:[2,-7,0,-5],   Ring:[2,-7,0,-12],   Pinky:[-3,-4,0,-15] },
    // Portiere (v1.85, portiere-video.js): la mano che rema, dita unite e distese; la mano che va sulla palla, dita distese e appena aperte.
    rema:     { Thumb:[0.84,0.22,0.50, -0.18,0.94,-0.29, 6,5],    Index:[6,2,2,7],    Middle:[8,3,2,-6],   Ring:[9,4,2,-12],    Pinky:[9,6,2,-14] },
    aperta:   { Thumb:[0.66,0.20,0.72, -0.20,0.93,-0.31, 4,4],    Index:[4,2,2,2],    Middle:[4,2,2,-4],   Ring:[5,2,2,-6],     Pinky:[6,3,2,-4] },
    // Orecchio: dita vicine, falangi distali quasi distese, una lieve concavità
    // crescente verso il mignolo. Il pollice accompagna il bordo della mano.
    coppa:    { Thumb:[0.89,0.12,0.44, -0.22,0.94,-0.27, 11,7],    Index:[6,6,2,7],    Middle:[9,7,3,-7],    Ring:[13,10,3,-12],   Pinky:[17,12,4,-16] },
    pugno:    { Thumb:[0.74,0.62,0.26, 0.42,-0.08,-0.90, 50,42], Index:[82,100,55,7], Middle:[88,100,55,-5], Ring:[90,98,55,-9], Pinky:[90,92,50,-9] },
  },
  indica:{ Index:[-3,-8,0,4], Thumb:[0.95,0.25,0.18, 0.05,0.50,-0.86, 25,20] },
  chiusura:[14,100],
  clip:{ celebrate_water_throw:{base:'coppa'}, celebrate_water_slap:{base:'pala'}, celebrate_double_fist_pump:{sinistra:'destra'}, celebrate_bolt_to_di_world:{sinistra:'destra'}, celebrate_listen_crowd:{destra:'coppa'} },
});
// punti dei polsi per l'inquadratura: due per fotogramma della clip (30 al secondo) per i 1,8 s del primo piano, più il raccordo
export const MAX_PUNTI=160;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),qc=new THREE.Quaternion(),qd=new THREE.Quaternion(),qe=new THREE.Quaternion(),qp=new THREE.Quaternion(),qg=new THREE.Quaternion();
const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),matrix=new THREE.Matrix4();
const opposite=n=>n.replace(/left|right|_l$|_r$/g,s=>({left:'right',right:'left',_l:'_r',_r:'_l'})[s]);
const hash=str=>{let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};

// Quale esultanza: un numero fisso dal giocatore (id del database, altrimenti nome e numero) e dal gol della partita, così lo stesso
// gol rivisto è sempre uguale e due gol dello stesso giocatore di solito sono diversi. window.__esultanza (prove e strumenti):
// nome o indice della clip.
export function sceltaEsultanza(p,gol,contestoGol='ordinario',portiere=false,emozioneGol=null){
  if(portiere) return NOMI_CLIP_ESULTANZA.indexOf(contestoGol==='decisivo'?'goalie_save_fist_roar':'goalie_save_arms_wide');
  const forzata=typeof window!=='undefined'?window.__esultanza:null;
  const nomeForzato=Number.isInteger(forzata)?ESULTANZE[forzata]:forzata;
  if(ESULTANZE.includes(nomeForzato))return NOMI_CLIP_ESULTANZA.indexOf(nomeForzato);
  const g=p.scheda,chi=g?.id!=null?'id|'+g.id:String(p.name||'')+'|'+p.num;
  const gesti=emozioneGol==='liberatoria'?gestiGol.liberatoria:(gestiGol[contestoGol]||gestiGol.ordinario);
  // Ogni giocatore comincia da un punto diverso della rotazione. Due reti consecutive
  // dello stesso marcatore, nel medesimo contesto, mostrano sempre due gesti diversi.
  const ordine=contestoGol==='decisivo'||contestoGol==='pareggio'?Math.floor(gol/2):gol;
  return NOMI_CLIP_ESULTANZA.indexOf(gesti[(hash(chi)+ordine)%gesti.length]);
}
function fotogramma(clip,t,out){
  const {valori}=clip;
  const f=Math.max(0,Math.min(clip.frames-1,t*clip.fps)),i=Math.min(clip.frames-2,Math.floor(f)),u=f-i,base=(clip.offset+i)*STRIDE;
  for(let j=0;j<N;j++){const k=base+j*4;qa.fromArray(valori,k).normalize();qb.fromArray(valori,k+STRIDE).normalize();out[j].copy(qa.slerp(qb,u));}
}
// valore di una traccia per fotogramma (passo voci per fotogramma, a partire da i0) al tempo t della clip
function traccia(lista,passo,i0,clip,t){
  const f=Math.max(0,Math.min(clip.frames-1,t*clip.fps)),i=Math.min(clip.frames-2,Math.floor(f)),u=f-i,a=lista[i*passo+i0];
  return a+(lista[(i+1)*passo+i0]-a)*u;
}
// Una clip più corta dell'esultanza («celebrate», 1,6 s) ricomincia ogni P secondi: la ripetizione g≥1 parte mentre la precedente
// finisce i suoi ultimi `giro` secondi e le due si raccordano, senza salti. u: tempo nella clip; prima: tempo nella ripetizione
// precedente durante il raccordo (altrimenti null); k: peso di u.
function tempoClip(clip,t){
  if(clip===schiaffo||clip.name==='celebrate_water_throw'||clip.name==='celebrate_lift_crowd')return {u:Math.max(0,Math.min(t,clip.duration)),prima:null,k:1};
  const X=ESULTANZA_REGISTRATA.giro,P=clip.duration-X,g=Math.floor(Math.max(0,t)/P),u=Math.max(0,t)-g*P;
  return g>=1&&u<X?{u,prima:u+P,k:ease(u/X)}:{u,prima:null,k:1};
}
// Posa (nel sistema del giocatore) e salita in millimetri della clip al tempo t
export function campionaEsultanza(indice,t,out,altra){
  const clip=clips[indice],{u,prima,k}=tempoClip(clip,t);
  fotogramma(clip,u,out);
  if(prima===null)return traccia(clip.salitaMm,1,0,clip,u);
  fotogramma(clip,prima,altra);
  for(let j=0;j<N;j++)out[j].copy(altra[j].slerp(out[j],k));
  return traccia(clip.salitaMm,1,0,clip,prima)*(1-k)+traccia(clip.salitaMm,1,0,clip,u)*k;
}
// Dove staranno i polsi tra i tempi da e a della clip, un punto per fotogramma e per mano, rispetto al punto tra le spalle nel
// sistema del giocatore (millimetri della clip; mancino allo specchio). Restituisce quanti punti ha scritto in out (x, y, z).
function puntiMani(clip,da,a,manoS,out){
  const passi=Math.max(1,Math.ceil((a-da)*clip.fps));let n=0;
  for(let i=0;i<=passi;i++){
    const t=tempoClip(clip,da+(a-da)*i/passi);
    for(const u of t.prima===null?[t.u]:[t.u,t.prima])for(let m=0;m<2&&n<MAX_PUNTI;m++,n++)for(let k=0;k<3;k++)
      // il polso destro del mancino è quello sinistro della clip visto allo specchio
      out[n*3+k]=traccia(clip.maniMm,6,(manoS?1-m:m)*3+k,clip,u)*(manoS&&k===2?-1:1);
  }
  return n;
}
function frame(axis,reference){
  a.copy(axis).normalize();b.copy(reference).addScaledVector(a,-reference.dot(a));
  if(b.lengthSq()<1e-5)b.copy(up).addScaledVector(a,-a.y);
  b.normalize();c.crossVectors(a,b).normalize();return new THREE.Quaternion().setFromRotationMatrix(matrix.makeBasis(a,b,c));
}
// Con il modello in posa di riposo (corpo.js, subito dopo il tiro registrato): per ogni osso la coda dal sistema anatomico alla sua
// rotazione, il lato opposto per i mancini e la lunghezza del busto per portare la salita della clip sul modello del gioco.
export function preparaEsultanzaRegistrata(R,C){
  R.g.updateWorldMatrix(true,true);R.g.getWorldQuaternion(qg).invert();
  const punto=o=>R.g.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
  const right=punto(C.ossa.bracD).sub(punto(C.ossa.bracS)).normalize(),front=new THREE.Vector3().crossVectors(up,right).normalize();
  const nodi=dati.bones.map((desc,index)=>{
    const osso=C.radice.getObjectByName(desc.target);if(!osso)throw new Error('Osso richiesto dalle esultanze mancante: '+desc.target);
    const pos=punto(osso),vicino=C.radice.getObjectByName(desc.child||desc.parent);
    if(!vicino)throw new Error('Riferimento anatomico mancante: '+desc.target);
    const axis=desc.child?punto(vicino).sub(pos):pos.sub(punto(vicino));
    const f=frame(axis,desc.reference==='up'?up:front),bind=osso.getWorldQuaternion(new THREE.Quaternion()).premultiply(qg);
    const mirror=dati.bones.findIndex(x=>x.target===opposite(desc.target));
    // dita: forma naturale della mano invece della clip (MANI_ESULTANZA), sulla rotazione di riposo dell'osso
    const d=/^(left|right)Hand(Thumb|Index|Middle|Ring|Pinky)([123])$/.exec(desc.target);
    const dito=d?{lato:d[1]==='right'?'D':'S',nome:d[2],k:+d[3]-1,riposo:osso.quaternion.clone()}:null;
    return {osso,index,mirror:mirror<0?index:mirror,tail:f.invert().multiply(bind),obiettivo:new THREE.Quaternion(),dito};
  });
  // sistema di ogni mano nell'osso della mano, dal riposo: verso le nocche, verso il palmo, verso il pollice (per il pollice)
  const sistema={};
  for(const [lato,pre,mano] of [['D','rightHand',C.ossa.manoD],['S','leftHand',C.ossa.manoS]]){
    const p=n=>punto(C.radice.getObjectByName(pre+n)),h=punto(mano),inv=mano.getWorldQuaternion(new THREE.Quaternion()).premultiply(qg).invert();
    const avanti=p('Middle1').sub(h).normalize(),segno=lato==='D'?1:-1;
    const palmo=new THREE.Vector3().crossVectors(p('Index1').sub(p('Pinky1')),avanti).multiplyScalar(segno);
    palmo.addScaledVector(avanti,-palmo.dot(avanti)).normalize();
    const pollice=new THREE.Vector3().crossVectors(avanti,palmo).multiplyScalar(segno);
    sistema[lato]=[avanti,palmo,pollice].map(v=>v.applyQuaternion(inv));
  }
  // quanto è chiusa ogni mano nella clip: prima e seconda falange di ogni dito (indici della clip)
  const falangi=lato=>Object.fromEntries(['Index','Middle','Ring','Pinky'].map(n=>[n,[1,2].map(k=>dati.bones.findIndex(b=>b.source===lato+'Hand'+n+k))]));
  // le rotazioni passano dal mondo all'osso dal padre al figlio: il padre deve venire prima
  nodi.forEach((n,i)=>{const padre=nodi.findIndex(x=>x.osso===n.osso.parent);if(padre>i)throw new Error('Ordine delle ossa inatteso: '+n.osso.name);});
  const spalle=punto(C.ossa.bracD).add(punto(C.ossa.bracS)).multiplyScalar(0.5);
  return {nodi,pose:nodi.map(()=>new THREE.Quaternion()),altra:nodi.map(()=>new THREE.Quaternion()),falangi:{right:falangi('right'),left:falangi('left')},sistema,
    chiusura:{D:{altre:0,indice:0},S:{altre:0,indice:0}},
    salita:spalle.distanceTo(punto(C.ossa.bacino))/dati.torsoMm,      // unità del gruppo del giocatore per millimetro della clip
    peso:0,daPeso:0,eta:0,attivo:false,tempo:0,clip:-1,gol:null,uid:null,numero:null,scheda:null,manoS:false,mani:new Float32Array(MAX_PUNTI*3),nMani:0,chiave:'',
    noccheMedio:[C.radice.getObjectByName('rightHandMiddle1'),C.radice.getObjectByName('leftHandMiddle1')],
    palmiPrima:[null,null],colpiAcqua:[null,null],
    footD:new THREE.Quaternion(),toeD:new THREE.Quaternion(),footS:new THREE.Quaternion(),toeS:new THREE.Quaternion()};
}
function mondo(osso,q){osso.parent.getWorldQuaternion(qp).invert();osso.quaternion.copy(qe.copy(qp).multiply(q)).normalize();}
function abbassaEstremo(osso,figlio,y){
  osso.getWorldPosition(a);figlio.getWorldPosition(b);if(b.y<=y)return false;
  const L=a.distanceTo(b),old=b.sub(a).normalize(),dy=Math.max(-1,Math.min(1,(y-a.y)/L)),h=Math.hypot(old.x,old.z);
  if(h<1e-6)c.set(0,-1,0);else c.set(old.x*Math.sqrt(1-dy*dy)/h,dy,old.z*Math.sqrt(1-dy*dy)/h);
  qd.setFromUnitVectors(old,c);osso.getWorldQuaternion(qc).premultiply(qd);mondo(osso,qc);return true;
}
const visuali={hip:'bacino',head:'testa',sR:'bracD',sL:'bracS',eR:'avamD',eL:'avamS',hR:'manoD',hL:'manoS',kR:'gambaD',kL:'gambaS',fR:'piedeD',fL:'piedeS'};
// MANI: quanto è chiusa ogni mano della clip in questo istante (0 aperta, 1 pugno), per le dita in genere e per l'indice, nel
// sistema delle mani del giocatore (mancino: la sua destra fa la sinistra della clip); poi la forma di ogni falangina.
const RAD=Math.PI/180,AX=new THREE.Vector3(1,0,0),AZ=new THREE.Vector3(0,0,1),qf=new THREE.Quaternion();
const angoloClip=(s,i,j)=>2*Math.acos(Math.min(1,Math.abs(s.pose[i].dot(s.pose[j]))))/RAD;
function chiusuraClip(s){
  const M=MANI_ESULTANZA,[a0,a1]=M.chiusura,cfg=M.clip[clips[s.clip].name]||{};
  const leggi=lato=>{
    const F=s.falangi[lato],k=n=>clamp((angoloClip(s,F[n][0],F[n][1])-a0)/(a1-a0));
    return {altre:(k('Middle')+k('Ring')+k('Pinky'))/3,indice:k('Index')};
  };
  const destra=leggi('right'),sinistra=cfg.sinistra==='destra'?destra:leggi('left'),[D,S]=s.manoS?[sinistra,destra]:[destra,sinistra];
  Object.assign(s.chiusura.D,D);Object.assign(s.chiusura.S,S);s.base=cfg.base||'rilassata';
  s.chiusura.D.forma=!s.manoS&&cfg.destra||'pugno';
  s.chiusura.S.forma=s.manoS&&cfg.destra||'pugno';
}
// rotazione dell'osso del dito: riposo, apertura alla prima nocca (attorno a z, verso il mignolo), piega (attorno a x, verso il
// palmo); la mano sinistra è lo specchio della destra (l'apertura cambia verso, la piega no, come in mani.js)
const _dir=new THREE.Vector3(),_pad=new THREE.Vector3(),_lato=new THREE.Vector3();
export function formaDito(s,n,out){
  const {lato,nome,k,riposo}=n.dito,M=MANI_ESULTANZA,F=M.forme,ch=s.chiusura[lato],aperta=F[s.base][nome],destinazione=F[ch.forma][nome];
  // la mano che indica: quanto le altre dita sono più chiuse dell'indice (piena da 0,8); l'indice aperto è dritto, il pollice
  // chiuso sta sul medio
  const w=clamp((ch.altre-ch.indice)*1.25),I=M.indica[nome],da=i=>nome==='Index'&&w>0?aperta[i]+(I[i]-aperta[i])*w:aperta[i];
  const a=i=>nome==='Thumb'&&w>0?destinazione[i]+(I[i]-destinazione[i])*w:destinazione[i];
  const u=nome==='Index'?ch.indice:ch.altre,v=i=>da(i)+(a(i)-da(i))*u;
  if(nome==='Thumb'){
    // pollice: le due falangi si piegano verso il polpastrello; il metacarpo ha direzione e polpastrello dal sistema della mano
    if(k>0)return out.setFromAxisAngle(AX,v(5+k)*RAD);
    const [A,P,L]=s.sistema[lato];
    _dir.set(0,0,0).addScaledVector(A,v(0)).addScaledVector(P,v(1)).addScaledVector(L,v(2)).normalize();
    _pad.set(0,0,0).addScaledVector(A,v(3)).addScaledVector(P,v(4)).addScaledVector(L,v(5));
    _pad.addScaledVector(_dir,-_pad.dot(_dir)).normalize();
    return out.setFromRotationMatrix(matrix.makeBasis(_lato.crossVectors(_dir,_pad),_dir,_pad));
  }
  out.copy(riposo);
  if(k===0)out.multiply(qf.setFromAxisAngle(AZ,(lato==='D'?1:-1)*v(3)*RAD));
  return out.multiply(qf.setFromAxisAngle(AX,v(k)*RAD));
}

// v2.63: la testa è più piccola e le spalle più larghe: la mano che ascolta la tribuna restava staccata dalla calotta. Quando è lì vicino il polso si sposta di
// quanto si è spostato il paraorecchi rispetto alla spalla; la mano tiene la direzione della clip. paraorecchi: dov'è a riposo rispetto all'osso della testa (m)
const ORECCHIO=Object.freeze({ paraorecchi:Object.freeze([.135,.08]), vicino:.3, lontano:.5 });
function manoAllOrecchio(C,x,peso){
  const O=C.ossa,presa=C.prese?.[x],P=ORECCHIO.paraorecchi,verso=x==='D'?-1:1;if(!presa)return;
  presa.getWorldPosition(b);O.testa.localToWorld(c.set(verso*P[0],P[1],0));
  const k=peso*ease((ORECCHIO.lontano-b.distanceTo(c))/(ORECCHIO.lontano-ORECCHIO.vicino))*C.scala;if(k<=0)return;
  c.set(verso*P[0],P[1],0).multiplyScalar(PROPORZIONI.testa-1).applyQuaternion(O.testa.getWorldQuaternion(qa));
  O['brac'+x].getWorldPosition(a);O['brac'+(x==='D'?'S':'D')].getWorldPosition(b);c.addScaledVector(b.sub(a).normalize(),PROPORZIONI.spalle);
  const mano=O['mano'+x];mano.getWorldQuaternion(qa);portaPolso(O,x,mano.getWorldPosition(a).addScaledVector(c,k));mondo(mano,qa);
}

// esulta: { tempo: secondi dal gol se p è il marcatore che esulta, altrimenti null; gol: quanti gol nella partita }.
// J: le giunture disegnate (Jv), aggiornate dal modello come nel tiro registrato. true se la posa è stata applicata.
export function applicaEsultanzaRegistrata(R,p,T,J,esulta,dt){
  const C=R.corpo,s=C?.esultanzaRegistrata;if(!s)return false;
  if(s.uid!==p.uid||s.numero!==p.num||s.scheda!==p.scheda){s.peso=s.daPeso=s.eta=0;s.attivo=false;s.clip=-1;s.gol=null;}
  s.uid=p.uid;s.numero=p.num;s.scheda=p.scheda;
  const E=ESULTANZA_REGISTRATA,attivo=Number.isFinite(esulta?.tempo);
  if(attivo){
    if(!s.attivo||s.gol!==esulta.gol){
      s.emozioneGol=esulta.portiere?null:esulta.emozioneGol;
      s.clip=sceltaEsultanza(p,esulta.gol,esulta.contestoGol,esulta.portiere,s.emozioneGol);
      s.gol=esulta.gol; s.colpiAcqua.fill(null); s.palmiPrima.fill(null);
    }
    s.tempo=Math.max(0,esulta.tempo-E.ritardo);s.peso=s.daPeso=ease(s.tempo/E.ingresso);s.eta=0;
  }else{s.eta+=Math.max(0,dt);s.peso=s.daPeso*(1-ease(s.eta/E.uscita));}
  s.attivo=attivo; if(attivo) s.parata=!!esulta.parata;
  const peso=s.peso*(1-ease(T.oriz||0));
  if(peso<1e-6||s.clip<0)return false;
  const su=campionaEsultanza(s.clip,s.tempo,s.pose,s.altra)*s.salita*peso;
  // La mano sul cuore arriva al pettorale sinistro anche per un mancino.
  const manoS=s.manoS=p.mano==='S'&&clips[s.clip].name!=='celebrate_heart_taps';
  R.g.getWorldQuaternion(qg);
  for(const n of s.nodi){
    if(n.dito)continue;
    // mancino: la clip del lato opposto vista allo specchio (come il tiro registrato)
    qa.copy(s.pose[manoS?n.mirror:n.index]);if(manoS)qa.set(-qa.x,-qa.y,qa.z,qa.w);
    n.obiettivo.copy(qa.multiply(n.tail).premultiply(qg));
  }
  chiusuraClip(s);
  for(const n of s.nodi){
    if(n.dito){n.osso.quaternion.slerp(formaDito(s,n,qa),peso);continue;}
    n.osso.parent.getWorldQuaternion(qp).invert();qa.copy(n.obiettivo).premultiply(qp).normalize();n.osso.quaternion.slerp(qa,peso);
  }
  // spalle dove le mette il gioco, più la salita della clip in proporzione al busto; il bacino non sale oltre E.bacino
  const O=C.ossa,pv=O.bacino.position,dopoRigore=T.gestoRigore?pv.toArray():null;pv.set(0,0,0);
  O.bracD.getWorldPosition(a);O.bracS.getWorldPosition(b);a.add(b).multiplyScalar(.5);C.radice.worldToLocal(a);
  pv.set(-(J.sL[2]+J.sR[2])/2/C.scala-a.x,((J.sL[1]+J.sR[1])/2+su)/C.scala-a.y,(J.sL[0]+J.sR[0])/2/C.scala-a.z);
  O.bacino.getWorldPosition(a);
  if(a.y>E.bacino){a.y=E.bacino;O.bacino.parent.worldToLocal(a);pv.copy(a);}
  // v2.74: chi ha appena segnato un rigore sta ancora chiudendo il gesto (rigore-vista.js): il bacino ci arriva per gradi, come il resto
  if(dopoRigore)pv.lerp(a.fromArray(dopoRigore),1-peso);
  for(const [thigh,knee,foot,toe,fq,tq]of [[O.cosciaD,O.gambaD,O.piedeD,O.puntaD,s.footD,s.toeD],[O.cosciaS,O.gambaS,O.piedeS,O.puntaS,s.footS,s.toeS]]){
    foot.getWorldQuaternion(fq);toe.getWorldQuaternion(tq);
    const c1=abbassaEstremo(thigh,knee,E.ginocchio),c2=abbassaEstremo(knee,foot,E.piede);
    if(c1||c2){mondo(foot,fq);mondo(toe,tq);}
  }
  if(clips[s.clip].name==='celebrate_listen_crowd')manoAllOrecchio(C,manoS?'S':'D',peso);
  // indicatori, scie e acqua seguono il modello disegnato
  for(const [key,osso]of Object.entries(visuali)){O[osso].getWorldPosition(a);R.g.worldToLocal(a);J[key][0]=a.x;J[key][1]=a.y;J[key][2]=a.z;}
  C.schiena.at(-1).getWorldPosition(a);R.g.worldToLocal(a);J.chest[0]=a.x;J.chest[1]=a.y;J.chest[2]=a.z;
  return true;
}

// INQUADRATURA del primo piano (esultanza-vista.js): dove staranno i due polsi per tutta l'esultanza vista da vicino (da e a:
// secondi dal gol), nel mondo, attorno alle spalle di adesso. La camera inquadra fin dall'inizio lo spazio che le braccia useranno,
// invece di allontanarsi e avvicinarsi a ogni gesto (nello «schiaffo all'acqua» fino a 23 cm in un fotogramma). Scrive in out fino
// a MAX_PUNTI punti (x, y, z) e ne restituisce il numero; 0 se il marcatore non sta esultando con una clip.
const _spalle=new THREE.Vector3(),_punto=new THREE.Vector3();
export function inviluppoEsultanza(R,da,a,out){
  const s=R?.corpo?.esultanzaRegistrata;
  if(!s||s.clip<0||s.peso<0.5)return 0;
  const E=ESULTANZA_REGISTRATA,chiave=s.clip+'|'+s.manoS+'|'+da+'|'+a;
  if(s.chiave!==chiave){s.nMani=puntiMani(clips[s.clip],Math.max(0,da-E.ritardo),Math.max(0,a-E.ritardo),s.manoS,s.mani);s.chiave=chiave;}
  const O=R.corpo.ossa;
  O.bracD.getWorldPosition(_spalle);O.bracS.getWorldPosition(_punto);_spalle.add(_punto).multiplyScalar(0.5);R.g.worldToLocal(_spalle);
  for(let i=0;i<s.nMani;i++){_punto.fromArray(s.mani,i*3).multiplyScalar(s.salita).add(_spalle);R.g.localToWorld(_punto).toArray(out,i*3);}
  return s.nMani;
}
