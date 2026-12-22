// Regia del replay (v0.61, v1.00). Ale, con il replay della finale olimpica: «ha senso che l'inquadratura cambi. Non come la
// stai facendo ora che è statica». v1.00 (Ale: «far vedere il gesto tecnico almeno tre volte da tre angolature diverse in modo
// che si capisca cosa è successo»): lo stesso gesto in tre riprese, ognuna scelta sulla sequenza registrata.
// 1) TV: l'arrivo della palla e la preparazione si vedono dal lato della giuria. La camera può accompagnare la ricezione;
//    completa il raccordo prima del rilascio, poi tiene nello stesso quadro tiratore, portiere, palla e porta fino all'esito.
// 2) LINEA DI TIRO: alle spalle di chi tira, un po' di lato (dalla parte della mano che tira) e in alto, verso la porta; la camera
//    si avvicina e intanto scivola dietro il tiratore. Su una beduina o una sciarpa mostra il tiratore di fronte.
// 3) DALLA PORTA: controcampo dall'angolo della porta, sopra l'acqua tra la linea di porta e il bordo vasca: il tiratore di fronte,
//    il portiere di spalle e la palla che arriva.
// Per le riprese 2 e 3 si conserva il lato della linea tiratore-arrivo fra le posizioni in vasca. Tra più angoli si sceglie
// quello senza corpi tra la camera e il gesto e dentro la vasca. PRIMO PIANO: l'esultanza (dal vivo dalla v1.00) inquadra la testa
// e la mano alzata del marcatore, quasi a pelo d'acqua. Non si modificano fov o qualità: si muovono posizione e direzione.
import * as THREE from 'three';
import { HL, HW } from '../costanti.js';

export const FASCIA_REPLAY=Object.freeze({left:0.06,right:0.94,top:0.16,bottom:0.78});
// angoli in radianti: orbita = angolo dietro il tiratore (0 = ripresa di lato) e altezza della camera sull'orizzonte;
// stretta = istanti prima del rilascio in cui parte e si conclude il raccordo ai punti del tiro;
// primoPiano: altezza (negativa = camera più bassa della testa, guarda un po' in su), margine all'inizio e alla fine
// (avvicinamento), arco laterale durante l'esultanza, distanza minima e angoli provati attorno alla direzione della porta
export const REGIA_REPLAY=Object.freeze({
  orbita:Object.freeze({giro:0.30,quotaDa:0.66,quotaA:0.57}),
  pallaMinima:4,
  stretta:Object.freeze({prima:0.48,fermaPrima:0.08}),
  // La fascia esclude già i pannelli con7px di margine e la testa ha un
  // involucro di20cm. Nel primo piano basta un ulteriore2% di sicurezza;
  // l'arco e il gesto muovono la ripresa senza rimpicciolire il viso.
  // L'angolo frontale e il tre quarti tengono leggibile il viso. Rimane
  // disponibile il profilo per una testa o un busto che copre davvero il marcatore.
  primoPiano:Object.freeze({quota:-0.05,margine:Object.freeze([1.00,1.00]),sicurezza:1.02,arco:0.10,minimo:1.5,
    angoli:Object.freeze([0.3,0.65,1.0,1.35,-0.3,-0.65,-1.0,-1.35,0]),scena:1.5}),
  // v1.00. angoli: scarto dalla linea di tiro (rad; 0 = esattamente dietro chi tira o davanti alla porta); quote: altezza della
  // camera sopra l'orizzonte (rad); finoA: quanto dell'angolo resta alla fine (la camera scivola verso la linea); scendi: quota
  // persa durante la ripresa; carrello: distanza iniziale rispetto a quella minima (la camera si avvicina); minimo: distanza
  // minima (m); quotaMin: altezza minima della camera (m); davanti/dietro: per la porta, quanto la camera sta davanti o dietro la
  // linea di porta (m: dietro c'è acqua fino al bordo vasca, a 2,5 m); preferito: scarto più bello a parità di vista libera
  // diversa/pesoDiversa (solo linea): sotto questo angolo (rad) dalla direzione della ripresa TV allo stesso istante la linea di
  // tiro costerebbe pesoDiversa per radiante mancante: un tiro dall'ala vicina alla giuria avrebbe altrimenti la stessa angolatura
  // della TV, solo più vicina. Gli angoli piccoli della porta (0,2 e 0,35) servono ai tiri dalle ali: la camera resta in vasca,
  // lungo la linea di porta, invece di finire sulle tribune dietro la porta
  linea:Object.freeze({angoli:Object.freeze([0.3,-0.3,0.46,-0.46,0.62,-0.62,0.8,-0.8]),quote:Object.freeze([0.30,0.42,0.54]),
    finoA:0.72,scendi:0.04,carrello:1.15,minimo:2.6,quotaMin:1.15,preferito:0.42,diversa:0.6,pesoDiversa:1.2}),
  porta:Object.freeze({angoli:Object.freeze([0.2,-0.2,0.35,-0.35,0.55,-0.55,0.75,-0.75,0.95,-0.95,1.15,-1.15,1.35,-1.35]),quote:Object.freeze([0.38,0.5,0.62,0.74]),
    finoA:0.88,scendi:0.05,carrello:1.08,minimo:3,quotaMin:1.7,davanti:1.4,dietro:2.4,preferito:0.8}),
  // v1.59, highlights: di lato dalla parte della giuria come la TV, ma bassa e vicina; l'angolo si apre un po' alle spalle di chi tira
  // e la camera scivola verso il fianco dell'azione. oltre: quanto può superare la linea di porta (m)
  bordo:Object.freeze({angoli:Object.freeze([0.35,0.15,0.55,-0.05,0.75,-0.25,0.95]),quote:Object.freeze([0.17,0.25,0.34,0.44]),
    finoA:0.55,scendi:0.02,carrello:1.14,minimo:3,quotaMin:0.9,oltre:0.8,preferito:0.35})
});
// Limiti della camera nelle riprese 2 e 3: sopra l'acqua, dentro la vasca (fino al bordo: oltre ci sono cartelloni e tribune)
const LIMITI=Object.freeze({x:HL+2.4,z:HW+1.6,alto:7.5});
const su=new THREE.Vector3(0,1,0), cam=new THREE.Vector3(), camB=new THREE.Vector3(), camFit=new THREE.Vector3(), camFitB=new THREE.Vector3(), centro=new THREE.Vector3();
const puntiPrimo=new Float32Array(180*3), prova=new THREE.Vector3(), provaB=new THREE.Vector3(), dirTV=new THREE.Vector3();

function fasciaVisibile(){
  const fascia={...FASCIA_REPLAY};
  const css=getComputedStyle(document.documentElement),inset=n=>Math.max(0,parseFloat(css.getPropertyValue(n))||0);
  fascia.left=Math.max(fascia.left,(inset('--sl')+12)/innerWidth);
  fascia.right=Math.min(fascia.right,1-(inset('--sr')+12)/innerWidth);
  fascia.top=Math.max(fascia.top,(inset('--st')+12)/innerHeight);
  fascia.bottom=Math.min(fascia.bottom,1-(inset('--sb')+12)/innerHeight);
  if(innerHeight<=320){fascia.top=0.20;fascia.bottom=0.73;}
  const rettangolo=selettore=>{
    const el=document.querySelector(selettore);
    if(!el||!el.getClientRects().length||getComputedStyle(el).visibility==='hidden')return null;
    return el.getBoundingClientRect();
  };
  for(const s of ['.replay-testa','.replay-marchio']){
    const r=rettangolo(s);if(r)fascia.top=Math.max(fascia.top,(r.bottom+7)/innerHeight);
  }
  for(const s of ['.replay-fascia','#replaySalta']){
    const r=rettangolo(s);if(r)fascia.bottom=Math.min(fascia.bottom,(r.top-7)/innerHeight);
  }
  return fascia;
}

function centroPunti(punti,n){
  let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity,zmin=Infinity,zmax=-Infinity;
  for(let i=0;i<n*3;i+=3){
    xmin=Math.min(xmin,punti[i]); xmax=Math.max(xmax,punti[i]);
    ymin=Math.min(ymin,punti[i+1]); ymax=Math.max(ymax,punti[i+1]);
    zmin=Math.min(zmin,punti[i+2]); zmax=Math.max(zmax,punti[i+2]);
  }
  return new THREE.Vector3((xmin+xmax)/2,(ymin+ymax)/2,(zmin+zmax)/2);
}

// indietro = dalla scena verso la camera; destra e alto come li calcola lookAt di three
function orienta(piano,x,y,z){
  piano.indietro.set(x,y,z).normalize();
  piano.destra.crossVectors(su,piano.indietro).normalize();
  piano.alto.crossVectors(piano.indietro,piano.destra).normalize();
}

// punti: posizioni da tenere in vista per tutta l'azione; puntiTiro: solo quelle dal rilascio in poi (con la porta);
// laterale: piccola diagonale iniziale, ridotta per i tiri molto laterali
export function preparaCameraReplay(punti,n,puntiTiro,nTiro,dir,laterale=0.12,palla=null){
  return {punti,n,puntiTiro,nTiro,palla,dir:Math.sign(dir)||1,giroDa:Math.atan(laterale),
    centro:centroPunti(punti,n),centroTiro:nTiro?centroPunti(puntiTiro,nTiro):null,
    indietro:new THREE.Vector3(),destra:new THREE.Vector3(),alto:new THREE.Vector3(),
    chiave:'',fascia:FASCIA_REPLAY,primo:null};
}

// distanza minima lungo «indietro» perché tutti i punti cadano nella fascia; lato: la camera resta sul lato della giuria
function distanzaMinima(camera,piano,punti,n,c,lato=true,minimo=2,sicurezza=1.045){
  const tv=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2)/camera.zoom, th=tv*camera.aspect;
  const ymin=1-2*piano.fascia.bottom,ymax=1-2*piano.fascia.top;
  const xmin=2*piano.fascia.left-1,xmax=2*piano.fascia.right-1;
  let distanza=lato?Math.max(minimo,(0.5-c.z)/Math.max(0.05,piano.indietro.z)):minimo;
  for(let i=0;i<n*3;i+=3){
    const dx=punti[i]-c.x,dy=punti[i+1]-c.y,dz=punti[i+2]-c.z;
    const x=dx*piano.destra.x+dy*piano.destra.y+dz*piano.destra.z;
    const y=dx*piano.alto.x+dy*piano.alto.y+dz*piano.alto.z;
    const z=dx*piano.indietro.x+dy*piano.indietro.y+dz*piano.indietro.z;
    distanza=Math.max(distanza,z+Math.max(x/(x>=0?xmax*th:xmin*th),y/(y>=0?ymax*tv:ymin*tv),camera.near*2));
  }
  return distanza*sicurezza;
}

// Fit prospettico minimo: trasla anche il bersaglio sui due assi dello schermo, usando tutta la fascia asimmetrica.
// Ogni coppia di vincoli dà un limite lineare alla distanza; la posizione resta continua mentre l'orbita ruota.
// giuria: la camera resta sul lato della giuria (ripresa TV); minimo: distanza minima (m); k ≥ 1: distanza moltiplicata (carrello
// delle riprese 2 e 3), con lo spostamento laterale ricalcolato per la nuova distanza: i punti restano tutti nella fascia;
// sicurezza: margine sulla distanza (1,045 nel replay; il primo piano dell'esultanza registrata usa il suo, v1.04).
function posizioneMinima(camera,piano,punti,n,c,dest,{giuria=true,minimo=2,k=1,sicurezza=1.045}={}){
  const tv=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2)/camera.zoom,th=tv*camera.aspect;
  const xmin=(2*piano.fascia.left-1)*th,xmax=(2*piano.fascia.right-1)*th;
  const ymin=(1-2*piano.fascia.bottom)*tv,ymax=(1-2*piano.fascia.top)*tv;
  let A=-Infinity,B=Infinity,C=-Infinity,D=Infinity,zmax=-Infinity;
  for(let i=0;i<n*3;i+=3){
    const dx=punti[i]-c.x,dy=punti[i+1]-c.y,dz=punti[i+2]-c.z;
    const x=dx*piano.destra.x+dy*piano.destra.y+dz*piano.destra.z;
    const y=dx*piano.alto.x+dy*piano.alto.y+dz*piano.alto.z;
    const z=dx*piano.indietro.x+dy*piano.indietro.y+dz*piano.indietro.z;
    A=Math.max(A,x+xmax*z);B=Math.min(B,x+xmin*z);
    C=Math.max(C,y+ymax*z);D=Math.min(D,y+ymin*z);zmax=Math.max(zmax,z);
  }
  const x0=(A+B)/2,y0=(C+D)/2,sx=(xmax+xmin)/2,sy=(ymax+ymin)/2;
  const lato=giuria?(0.5-c.z-piano.destra.z*x0-piano.alto.z*y0)/(piano.indietro.z-piano.destra.z*sx-piano.alto.z*sy):-Infinity;
  const d=Math.max(minimo,(A-B)/(xmax-xmin),(C-D)/(ymax-ymin),zmax+camera.near*2,lato)*sicurezza*Math.max(1,k);
  return dest.copy(c).addScaledVector(piano.indietro,d).addScaledVector(piano.destra,x0-sx*d).addScaledVector(piano.alto,y0-sy*d);
}

// Il diametro reale determina la profondità massima leggibile. Solo quando serve si passa dal campo largo al fit minimo;
// entrambe le posizioni rispettano gli stessi semispazi del frustum, quindi anche la loro interpolazione li rispetta.
function avvicinaPalla(camera,piano,w){
  const p=piano.palla;if(!p?.n||!(p.raggio>0))return;
  let vicino=Infinity;
  for(let i=0;i<p.n*3;i+=3)vicino=Math.min(vicino,p.punti[i]*piano.indietro.x+p.punti[i+1]*piano.indietro.y+p.punti[i+2]*piano.indietro.z);
  const profondita=cam.dot(piano.indietro)-vicino;
  const tv=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2)/camera.zoom;
  const massima=innerHeight*p.raggio/(tv*REGIA_REPLAY.pallaMinima*1.045);
  if(profondita<=massima)return;
  posizioneMinima(camera,piano,piano.punti,piano.n,piano.centro,camFit);
  if(w>0){posizioneMinima(camera,piano,piano.puntiTiro,piano.nTiro,piano.centroTiro,camFitB);camFit.lerp(camFitB,w);}
  const guadagno=profondita-(camFit.dot(piano.indietro)-vicino);
  if(guadagno>0)cam.lerp(camFit,THREE.MathUtils.clamp((profondita-massima)/guadagno,0,1));
}

function aggiornaFascia(camera,piano){
  const chiave=[camera.aspect,camera.fov,camera.zoom,camera.near,innerHeight,innerWidth,document.documentElement.getAttribute('style')||''].join('|');
  if(chiave!==piano.chiave){ piano.chiave=chiave; piano.fascia=fasciaVisibile(); }
}

// PRIMO PIANO: angolo scelto una volta sola, sul fotogramma del taglio. m = [radice, testa, mano destra, mano sinistra] del
// marcatore; altri = teste e radici degli altri corpi visibili; faccia = angolo (nel piano dell'acqua) verso cui guarda il
// marcatore: dopo una beduina dà le spalle alla porta. La camera va davanti al viso, di tre quarti, senza corpi in mezzo né
// attaccati all'obiettivo, dentro la vasca e davanti alla linea di porta.
export function preparaPrimoPiano(piano,m,altri,gx,faccia,latoAscolto=0){
  const P=REGIA_REPLAY.primoPiano;
  const base=Number.isFinite(faccia)?faccia:Math.atan2(-m[2],gx-m[0]);
  let migliore=null;
  for(const a of P.angoli){
    const ang=base+a, ux=Math.cos(ang), uz=Math.sin(ang);
    const cx=m[3]+ux*2.4, cz=m[5]+uz*2.4, cy=m[4]-0.1;
    let costo=latoAscolto?Math.abs(a-latoAscolto*.65):.6*Math.abs(Math.abs(a)-.45)+(cz<m[5]?.12:0);
    costo+=4*Math.max(0,Math.abs(a)-.75);
    if(Math.abs(cz)>HW-.2||Math.sign(gx)*cx>HL-.4||Math.abs(cx)>HL-.2)costo+=8;
    const vx=m[3]-cx,vy=m[4]-cy,vz=m[5]-cz,l2=vx*vx+vy*vy+vz*vz;
    for(let i=0;i<altri.length;i+=3){
      const wx=altri[i]-cx,wy=altri[i+1]-cy,wz=altri[i+2]-cz;
      // Nella mano all'orecchio serve spazio anche per la palma laterale.
      if(latoAscolto&&wx*wx+wz*wz<1.5*1.5){costo+=6;continue;}
      if(wx*wx+wy*wy+wz*wz<.35*.35){costo+=12;continue;}
      const t=(wx*vx+wy*vy+wz*vz)/l2;
      if(t<=0||t>1.3)continue;
      const qx=wx-vx*t,qy=wy-vy*t,qz=wz-vz*t,scarto=Math.hypot(qx,qy,qz);
      // Misura la sovrapposizione apparente: anche un atleta vicino
      // all'obiettivo può essere del tutto fuori dall'inquadratura.
      const margine=.34+.23*t;
      if(scarto<margine)costo+=(t<1?9:4)*(1-scarto/margine);
      if(t<1&&scarto<t*.9)costo+=P.scena*(1-t);
    }
    // l'arco dell'esultanza allarga il tre quarti; dal quasi profilo invece torna verso il viso
    if(!migliore||costo<migliore.costo) migliore={costo,ang,verso:(Math.abs(a)>1.1?-1:1)*(Math.sign(a)||latoAscolto||1)};
  }
  piano.primo=migliore;
  return migliore;
}

// Piano vuoto per il solo primo piano (esultanza dal vivo): stessi vettori e stessa fascia delle riprese del replay.
export function pianoPrimoPiano(){
  return {indietro:new THREE.Vector3(),destra:new THREE.Vector3(),alto:new THREE.Vector3(),chiave:'',fascia:FASCIA_REPLAY,primo:null};
}

// m = [radice, testa, mano destra, mano sinistra] del marcatore in questo fotogramma; k 0..1 dentro il primo piano.
// altri (v1.04): nAltri punti in più da tenere nell'inquadratura (lo spazio delle braccia per tutta l'esultanza registrata)
export function applicaPrimoPiano(camera,piano,m,k,altri=null,nAltri=0){
  aggiornaFascia(camera,piano);
  const P=REGIA_REPLAY.primoPiano, pp=piano.primo, e=THREE.MathUtils.smootherstep(k,0,1);
  const ang=pp.ang+pp.verso*P.arco*e;
  // la mano più alta (quella che esulta) e la testa. v1.04: nelle esultanze a due braccia le mani passano l'una sopra l'altra; tra
  // 15 cm sotto e 15 cm sopra il centro scivola da una mano all'altra invece di saltare (prima: sempre e solo la più alta)
  const w=THREE.MathUtils.smoothstep(m[7]-m[10],-0.15,0.15);
  let n=0;const metti=(x,y,z)=>{puntiPrimo[n*3]=x;puntiPrimo[n*3+1]=y;puntiPrimo[n*3+2]=z;n++;};
  const r=0.2;
  metti(m[3],m[4],m[5]); metti(m[3]-r,m[4],m[5]); metti(m[3]+r,m[4],m[5]); metti(m[3],m[4]+r,m[5]); metti(m[3],m[4]-r,m[5]);
  metti(m[3],m[4],m[5]-r); metti(m[3],m[4],m[5]+r);
  metti(m[6],m[7],m[8]); metti(m[9],m[10],m[11]); metti(m[0],Math.max(m[1],0),m[2]);
  for(let i=0;i<Math.min(nAltri,170);i++) metti(altri[i*3],altri[i*3+1],altri[i*3+2]);
  centro.set(m[9]+(m[6]-m[9])*w,m[10]+(m[7]-m[10])*w,m[11]+(m[8]-m[11])*w);
  // con lo spazio delle braccia dell'esultanza registrata la camera guarda il suo centro, che si muove solo con il corpo, invece
  // della mano di adesso (che nello «schiaffo all'acqua» sale e scende di 70 cm in un attimo)
  if(nAltri>0){ centro.set(0,0,0); for(let i=0;i<nAltri;i++) centro.x+=altri[i*3]/nAltri, centro.y+=altri[i*3+1]/nAltri, centro.z+=altri[i*3+2]/nAltri; }
  centro.set(m[3]*0.65+centro.x*0.35,m[4]*0.65+centro.y*0.35,m[5]*0.65+centro.z*0.35);
  let quota=P.quota;
  const margine=THREE.MathUtils.lerp(P.margine[0],P.margine[1],e);
  // v1.04: con lo spazio delle braccia di un'esultanza registrata la camera stringe sull'insieme di testa e braccia (fit minimo, come
  // nelle riprese del replay) invece di tenere la testa al centro: nello «schiaffo all'acqua», con le mani sott'acqua ai fianchi, la
  // testa era poco più della metà di quella delle altre esultanze. La testa resta comunque intera nell'inquadratura (i suoi sette
  // punti); se il fit porta la camera troppo in basso, la camera sale finché resta sopra l'acqua.
  if(nAltri>0) for(let giro=0;giro<4;giro++){
    orienta(piano,Math.cos(ang)*Math.cos(quota),Math.sin(quota),Math.sin(ang)*Math.cos(quota));
    posizioneMinima(camera,piano,puntiPrimo,n,centro,cam,{giuria:false,minimo:P.minimo,k:margine,sicurezza:P.sicurezza});
    if(cam.y>=0.22||quota>=0.5) break;
    quota=Math.min(0.5,quota+Math.asin(THREE.MathUtils.clamp((0.23-cam.y)/Math.max(0.5,cam.distanceTo(centro)),0,0.5)));
  }
  else for(let giro=0;giro<2;giro++){
    orienta(piano,Math.cos(ang)*Math.cos(quota),Math.sin(quota),Math.sin(ang)*Math.cos(quota));
    const d=distanzaMinima(camera,piano,puntiPrimo,n,centro,false,P.minimo,P.sicurezza)*margine;
    cam.copy(centro).addScaledVector(piano.indietro,d);
    if(cam.y>=0.22||giro) break;
    quota=Math.asin(THREE.MathUtils.clamp((0.22-centro.y)/d,-0.5,0.5));      // la camera resta sopra l'acqua
  }
  camera.position.copy(cam); camera.lookAt(cam.x-piano.indietro.x,cam.y-piano.indietro.y,cam.z-piano.indietro.z);
  camera.updateMatrixWorld(true);
  return e;
}

// Direzione (dalla scena verso la camera) della ripresa TV all'avanzamento u dell'orbita: la camera guarda sempre in senso opposto
export function direzioneTV(piano,u,dest=new THREE.Vector3()){
  const O=REGIA_REPLAY.orbita, a=THREE.MathUtils.smootherstep(THREE.MathUtils.clamp(u,0,1),0,1);
  const giro=piano.giroDa+O.giro*a, quota=THREE.MathUtils.lerp(O.quotaDa,O.quotaA,a);
  return dest.set(-piano.dir*Math.sin(giro)*Math.cos(quota),Math.sin(quota),Math.cos(giro)*Math.cos(quota));
}

// RIPRESA TV. stato: azione 0..1 (avanzamento dell'orbita), tiro 0..1 (quanto stringere sul tiro)
export function applicaCameraReplay(camera,piano,stato){
  aggiornaFascia(camera,piano);
  direzioneTV(piano,stato.azione,dirTV);
  orienta(piano,dirTV.x,dirTV.y,dirTV.z);
  cam.copy(piano.centro).addScaledVector(piano.indietro,distanzaMinima(camera,piano,piano.punti,piano.n,piano.centro));
  const w=piano.nTiro?THREE.MathUtils.clamp(stato.tiro||0,0,1):0;
  if(w>0){
    // per ogni orientamento le posizioni valide formano un insieme convesso: la media tra due riprese valide resta valida
    camB.copy(piano.centroTiro).addScaledVector(piano.indietro,distanzaMinima(camera,piano,piano.puntiTiro,piano.nTiro,piano.centroTiro));
    cam.lerp(camB,w);
  }
  avvicinaPalla(camera,piano,w);
  camera.position.copy(cam); camera.lookAt(cam.x-piano.indietro.x,cam.y-piano.indietro.y,cam.z-piano.indietro.z);
  camera.updateMatrixWorld(true);
  return 0;
}

// ---------- v1.00: riprese LINEA DI TIRO e DALLA PORTA ----------
// Profondità massima a cui la palla resta di almeno REGIA_REPLAY.pallaMinima pixel CSS.
function profonditaPalla(camera,raggio){
  const tv=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2)/camera.zoom;
  return innerHeight*raggio/(tv*REGIA_REPLAY.pallaMinima*1.045);
}
function dentroVasca(v,vista,dir){
  const P=REGIA_REPLAY[vista];
  if(!(Math.abs(v.x)<=LIMITI.x&&Math.abs(v.z)<=LIMITI.z&&v.y>=P.quotaMin&&v.y<=LIMITI.alto)) return false;
  const oltre=v.x*dir-HL;      // > 0: dietro la linea di porta
  return vista==='porta'?oltre<=P.dietro&&oltre>=-P.davanti:oltre<=(P.oltre??-0.5);
}
// Corpi tra la camera e i bersagli (segmento a meno di 45 cm); un corpo attaccato all'obiettivo copre tutto
function coperture(v,bersagli,ostacoli){
  let costo=0;
  for(let i=0;i<ostacoli.length;i+=3){
    const ox=ostacoli[i]-v.x, oy=ostacoli[i+1]-v.y, oz=ostacoli[i+2]-v.z;
    if(ox*ox+oz*oz<1.3*1.3&&oy>-1.6){ costo+=6; continue; }
    for(let j=0;j<bersagli.length;j+=3){
      const bx=bersagli[j]-v.x, by=bersagli[j+1]-v.y, bz=bersagli[j+2]-v.z, l2=bx*bx+by*by+bz*bz;
      const t=(ox*bx+oy*by+oz*bz)/l2;
      if(t<0.05||t>0.92) continue;
      const qx=bx*t-ox, qy=by*t-oy, qz=bz*t-oz;
      if(qx*qx+qy*qy+qz*qz<0.45*0.45) costo+=2;
    }
  }
  return costo;
}
// Posizione della ripresa all'avanzamento u (0..1): l'angolo scivola verso la linea di tiro (finoA), la camera scende un poco
// e si avvicina (carrello). La distanza si ricalcola a ogni fotogramma sui punti della ripresa: tutto resta nella fascia.
function posizioneVista(camera,piano,vista,V,u,dest){
  const P=REGIA_REPLAY[vista], e=THREE.MathUtils.smootherstep(THREE.MathUtils.clamp(u,0,1),0,1);
  const ang=V.base+V.a*THREE.MathUtils.lerp(1,P.finoA,e), q=V.quota-P.scendi*e;
  orienta(piano,Math.cos(ang)*Math.cos(q),Math.sin(q),Math.sin(ang)*Math.cos(q));
  // come la ripresa TV vicino al tiro: il punto guardato si sposta per usare tutta la fascia libera (su un telefono piccolo la
  // fascia è stretta e asimmetrica; guardando il centro dei punti la camera si allontanava fino alle tribune)
  return posizioneMinima(camera,piano,V.punti,V.n,V.centro,dest,{giuria:false,minimo:P.minimo,k:THREE.MathUtils.lerp(P.carrello,1,e)});
}

// Sceglie una volta l'angolo della ripresa 'linea', 'porta' o 'bordo' (alla prima immagine, con la fascia dell'interfaccia già misurata).
// d: punti,n = da tenere in vista; palla,nPalla,raggio = palla nella ripresa; tiratore,mano,arrivo = [x,y,z] al rilascio e della
// palla in porta (mano null se il marcatore non è noto); bersagli = punti da non coprire; ostacoli = teste e radici degli altri;
// evita = direzione della ripresa TV al rilascio (facoltativa): la linea di tiro preferisce restarne lontana (sotto
// REGIA_REPLAY.linea.diversa paga pesoDiversa per radiante mancante; è un costo, non un divieto)
export function preparaVistaReplay(camera,piano,vista,d){
  aggiornaFascia(camera,piano);
  const P=REGIA_REPLAY[vista], dir=Math.sign(d.dir)||1, centroV=centroPunti(d.punti,d.n);
  let ux=d.arrivo[0]-d.tiratore[0], uz=d.arrivo[2]-d.tiratore[2]; const l=Math.hypot(ux,uz);
  if(l>0.3){ ux/=l; uz/=l; } else { ux=dir; uz=0; }
  // dalla scena verso la camera: alle spalle del tiratore oppure oltre la porta
  const base=vista==='bordo'?Math.PI/2:vista==='linea'?Math.atan2(-uz,-ux):Math.atan2(uz,ux);
  // lato della mano che tira rispetto alla linea di tiro: la camera della linea sta da quella parte (il braccio si vede di profilo)
  const lato=d.mano?Math.sign((d.mano[0]-d.tiratore[0])*-uz+(d.mano[2]-d.tiratore[2])*ux):0;
  const massima=profonditaPalla(camera,d.raggio);
  let migliore=null;
  for(const a of P.angoli) for(const quota of P.quote){
    const V={vista,a:vista==='bordo'?a*dir:a,base,quota,centro:centroV,punti:d.punti,n:d.n};      // bordo: a > 0 = alle spalle di chi tira
    let costo=0.5*Math.abs(Math.abs(a)-P.preferito)+0.8*(quota-P.quote[0]);
    // Due camere su lati opposti del segmento tiratore-arrivo invertono
    // il verso del tiro sullo schermo. Prima scegli un punto legale in vasca,
    // poi conserva il lato della TV anche passando dietro il portiere.
    if(d.asseTV && vista!=='bordo' && (ux*d.asseTV.z-uz*d.asseTV.x)*(ux*Math.sin(base+a)-uz*Math.cos(base+a))<0)costo+=60;
    if(vista==='linea'&&lato&&-Math.sign(a)!==lato) costo+=0.3;
    for(const u of [0,0.5,1]){
      const v=posizioneVista(camera,piano,vista,V,u,prova);
      if(!dentroVasca(v,vista,dir)) costo+=100;
      let lontana=0;
      for(let i=0;i<d.nPalla*3;i+=3) lontana=Math.max(lontana,(v.x-d.palla[i])*piano.indietro.x+(v.y-d.palla[i+1])*piano.indietro.y+(v.z-d.palla[i+2])*piano.indietro.z);
      if(lontana>massima) costo+=4;
      costo+=coperture(v,d.bersagli,d.ostacoli)/3;
      if(d.evita&&P.diversa){ const scarto=piano.indietro.angleTo(d.evita); if(scarto<P.diversa) costo+=P.pesoDiversa*(P.diversa-scarto); }
      if(u===1) costo+=0.03*provaB.copy(v).sub(centroV).length();      // a parità di tutto, più vicina
    }
    if(!migliore||costo<migliore.costo){ V.costo=costo; migliore=V; }
  }
  piano[vista]=migliore;
  return migliore;
}

export function applicaVistaReplay(camera,piano,vista,u){
  aggiornaFascia(camera,piano);
  const V=piano[vista];
  if(!V) return false;
  posizioneVista(camera,piano,vista,V,u,cam);
  camera.position.copy(cam); camera.lookAt(cam.x-piano.indietro.x,cam.y-piano.indietro.y,cam.z-piano.indietro.z);
  camera.updateMatrixWorld(true);
  return true;
}
