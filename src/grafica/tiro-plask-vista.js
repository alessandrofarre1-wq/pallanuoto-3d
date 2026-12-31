// Pose Plask sul modello esistente; ingresso della tenuta dalla posa in acqua.
// Nessuna mesh o peso modificati.
import * as THREE from 'three';
import dati from './dati/tiro-plask-01.js';
import { passoGesto as orologio } from '../ritmo.js';
import { FINTA_MOVIMENTO } from '../finta-movimento.js';
import { VIS } from '../scala-grafica.js';
import { scalaStatura } from '../aspetto.js';
import { MANO_FINTA, palmoFinta } from './mano-finta.js';
import { restoProtezioneVista, tempoFrustaVista } from './gesto-vista.js';
import { GIUNTURE, giraSchiena, misuraAvambraccio, misuraBraccio } from './giunture.js';
import { alzaDaCampione } from '../estro.js';
const bytes=Uint8Array.from(atob(dati.packed),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer);
const valori=new Float32Array(bytes.length/2);for(let i=0;i<valori.length;i++)valori[i]=view.getInt16(i*2,true)/32767;
const N=dati.bones.length,STRIDE=N*4,CONTROL=dati.frames*STRIDE;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),qc=new THREE.Quaternion(),qd=new THREE.Quaternion(),qe=new THREE.Quaternion(),qf=new THREE.Quaternion(),qp=new THREE.Quaternion(),qg=new THREE.Quaternion();
// v0.90 (Ale: «all'inizio del movimento di finta continua a esserci questo avvitamento veloce e innaturale»): quota della rotazione del
// bacino della posa Plask attorno alla verticale che resta nel disegno (misura prima: anche −56° in 0,7 s, fino a 126°/s, spalle −32°)
export const PLASK_ANCHE=Object.freeze({ quota:0.3 });
// v1.09 (consegna di Codex, «giri della protezione»): nel tiro diretto con la palla protetta le spalle disegnate passano dalla posa
// protetta a quella registrata entro il rilascio (restoProtezioneVista), senza superare nessuna delle due. Con una protezione di almeno
// «piena» radianti (20°) il passaggio è intero, sotto in proporzione; senza protezione il tiro resta quello della v1.06.
export const PROTEZIONE_TIRO=Object.freeze({ piena:0.35 });
// v1.49 TIRO AL VOLO A FIONDA (Ale: «chi riceve usa il braccio come se fosse una fionda: riceve già spostando il braccio dietro la linea
// delle spalle e poi scarica velocemente in porta»). Prima la mano arrivava alla carica registrata in 0,07 s e lì restava ferma fino alla
// frusta, con il braccio quasi verticale: si vedeva solo l'avambraccio. Ora, dopo la presa, gomito e mano continuano indietro con la palla
// per tutta la carica (braccio, rad, attorno all'asse delle spalle) e la spalla che tira arretra (busto, rad, solo verso l'apertura); dal
// culmine il braccio torna in avanti senza pause e a metà frusta è di nuovo sulla posa registrata. Solo disegno: p.J e p.ballW invariati.
export const TIRO_FIONDA=Object.freeze({ braccio:0.62, busto:0.30, ritorno:0.5 });
// v1.79 TIRO FINO AL COSTUME (pose.js, TIRO_COSTUME e T.costume): il braccio che tira si apre indietro con la palla come nella foto di Ale
// («braccio», rad attorno all'asse delle spalle; «busto», spalla che arretra; «gomito», quanto si distende), il braccio libero si allunga avanti sul pelo dell'acqua
// («libero», rad verso l'alto; «teso», quanto si distende) e il bacino può salire di «quota» m in più, fino al pelo dell'acqua. Al rilascio tutto torna alla posa registrata.
export const COSTUME_VISTA=Object.freeze({ braccio:0.62, busto:0.16, gomito:0.55, libero:0.92, teso:0.55, quota:0.155 });
export const limiteBacinoTiro=(T,alto=-0.16)=>-0.22+(alto+0.22)*clamp(T.alzataTiro||0)+COSTUME_VISTA.quota*clamp(T.costume||0)+Math.min(0,T.affondaFinta||0);      // v2.57: la finta con la gambata a rana affonda anche da lì
const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),matrix=new THREE.Matrix4();
const opposite=n=>n.replace(/left|right|_l$|_r$/g,s=>({left:'right',right:'left',_l:'_r',_r:'_l'})[s]);
export function campionaPosaRegistrata(tempo,out){
  const f=Math.max(0,Math.min(dati.frames-1,(tempo-dati.source.start)*dati.fps)),i=Math.min(dati.frames-2,Math.floor(f)),u=f-i;
  for(let j=0;j<N;j++){
    const k=i*STRIDE+j*4;
    qa.fromArray(valori,k).normalize();qb.fromArray(valori,k+STRIDE).normalize();qa.slerp(qb,u);
    qc.fromArray(valori,CONTROL+k).normalize();qd.fromArray(valori,CONTROL+k+STRIDE).normalize();qc.slerp(qd,u);
    out[j].copy(qa.slerp(qc,2*u*(1-u))).normalize();
  }
  return out;
}
function frame(axis,reference){
  a.copy(axis).normalize();b.copy(reference).addScaledVector(a,-reference.dot(a));
  if(b.lengthSq()<1e-5)b.copy(up).addScaledVector(a,-a.y);
  b.normalize();c.crossVectors(a,b).normalize();return new THREE.Quaternion().setFromRotationMatrix(matrix.makeBasis(a,b,c));
}
// In bind la nocca del medio dà la direzione del metacarpo. La linea fra
// indice e mignolo, proiettata sul suo piano trasversale, è la cerniera del
// polso. Il segno indica in entrambe le mani la flessione verso il palmo.
function cernieraPolso(C,lato){
  const mano=C.ossa['mano'+lato],prefix=lato==='D'?'rightHand':'leftHand';
  const medio=mano.getObjectByName(prefix+'Middle1'),indice=mano.getObjectByName(prefix+'Index1'),mignolo=mano.getObjectByName(prefix+'Pinky1');
  if(!medio||!indice||!mignolo||!C.prese?.[lato])return null;
  const lungo=medio.position.clone().normalize(),asse=indice.position.clone().sub(mignolo.position);
  asse.addScaledVector(lungo,-asse.dot(lungo)).normalize();
  const normale=C.normaliPrese[lato].clone().applyQuaternion(C.prese[lato].quaternion);
  if(new THREE.Vector3().crossVectors(asse,lungo).dot(normale)<0)asse.negate();
  const avanti=lungo.clone().applyQuaternion(mano.quaternion);
  const neutra=new THREE.Quaternion().setFromUnitVectors(avanti,mano.position.clone().normalize()).multiply(mano.quaternion);
  return {asse,neutra,normale};
}
export function preparaTiroRegistrato(R,C){
  R.g.updateWorldMatrix(true,true);R.g.getWorldQuaternion(qg).invert();
  const punto=o=>R.g.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
  const right=punto(C.ossa.bracD).sub(punto(C.ossa.bracS)).normalize(),front=new THREE.Vector3().crossVectors(up,right).normalize();
  const nodi=dati.bones.map((desc,index)=>{
    const osso=C.radice.getObjectByName(desc.target);if(!osso)throw new Error('Osso richiesto dalla clip mancante: '+desc.target);
    const pos=punto(osso),vicino=C.radice.getObjectByName(desc.child||desc.parent);
    if(!vicino)throw new Error('Riferimento anatomico mancante: '+desc.target);
    const axis=desc.child?punto(vicino).sub(pos):pos.sub(punto(vicino));
    const f=frame(axis,desc.reference==='up'?up:front),bind=osso.getWorldQuaternion(new THREE.Quaternion()).premultiply(qg);
    const tail=f.invert().multiply(bind),mirror=dati.bones.findIndex(x=>x.target===opposite(desc.target));
    const latoFinta=[C.ossa.bracD,C.ossa.avamD,C.ossa.manoD].includes(osso)?1:[C.ossa.bracS,C.ossa.avamS,C.ossa.manoS].includes(osso)?-1:0;
    let latoMano=0;
    for(let o=osso.parent;o;o=o.parent){if(o===C.ossa.manoD){latoMano=1;break;}if(o===C.ossa.manoS){latoMano=-1;break;}}
    return {osso,tail,index,mirror:mirror<0?index:mirror,latoFinta,latoMano,mondoFinta:latoFinta?new THREE.Quaternion():null,
      direzionePrecedente:latoFinta?new THREE.Quaternion():null,
      inizio:new THREE.Quaternion(),ultima:new THREE.Quaternion(),obiettivo:new THREE.Quaternion(),
      uscitaFinta:latoFinta||latoMano||osso===C.schiena[0]?new THREE.Quaternion():null};
  });
  for(const n of nodi)n.padre=nodi.findIndex(p=>p.osso===n.osso.parent);
  const braccio=l=>[C.ossa['brac'+l],C.ossa['avam'+l],C.ossa['mano'+l]].map(osso=>nodi.find(n=>n.osso===osso));
  return {nodi,braccioD:braccio('D'),braccioS:braccio('S'),bacinoPrecedente:new THREE.Vector3(),bacinoInizioTiro:new THREE.Vector3(),pose:nodi.map(()=>new THREE.Quaternion()),peso:0,eta:0,attivo:false,tempo:dati.source.start,velocita:0,flight:null,
    uid:null,numero:null,scheda:null,ultimaPartita:null,footD:new THREE.Quaternion(),toeD:new THREE.Quaternion(),footS:new THREE.Quaternion(),toeS:new THREE.Quaternion(),correzioniGambe:0,
    manoFintaD:nodi.find(n=>n.osso===C.ossa.manoD),manoFintaS:nodi.find(n=>n.osso===C.ossa.manoS),deltaMano:new THREE.Quaternion(),
    polsi:{D:cernieraPolso(C,'D'),S:cernieraPolso(C,'S')},ingressoTenuta:false,ingressoPrima:false,tiroFrontale:null,precedenteValida:false};
}
function ricordaPosa(s,valida){
  s.precedenteValida=valida;
  if(valida)for(const n of s.nodi)n.ultima.copy(n.osso.quaternion);
}
// Il polso può ammettere due soluzioni IK quasi opposte vicino alla verticale.
// Seguiamo la direzione anatomica nel riferimento del giocatore. Procediamo
// dalla spalla alla mano, così la correzione del gomito tiene conto della spalla.
// Il palmo anticipa di poco il passaggio della mano sopra la testa. La
// pronazione ha la precedenza sul rollio residuo della posa, entro il limite
// di velocità del polso. La misura resta nel riferimento
// del giocatore anche mentre scivola o cambia fronte.
// Velocità visive in radianti/s. Spalla e gomito lasciano al polso il tempo
// di completare la pronazione mentre la mano attraversa il piano del viso.
const FINTA_BRACCIO=3.3, FINTA_POLSO=8.8;
const normaleMano=new THREE.Vector3(),direzionePalmo=new THREE.Vector3();
const versoPalmo=new THREE.Quaternion();
const asseAvambraccio=new THREE.Vector3(), estremita=new THREE.Vector3();
const posaMano=new THREE.Quaternion(), deltaPresa=new THREE.Quaternion(), posaAvambraccio=new THREE.Quaternion();
// La pronazione avviene lungo l'avambraccio. Ruotarlo attorno all'asse
// gomito-polso lascia il polso al suo posto e conserva la mira del palmo.
function orientaPolso(C,lato,obiettivo,limite=1.1){
  const mano=C.ossa['mano'+lato],avam=C.ossa['avam'+lato];
  posaMano.copy(obiettivo);
  avam.getWorldPosition(estremita);
  mano.getWorldPosition(asseAvambraccio).sub(estremita).normalize();
  mano.getWorldQuaternion(deltaPresa).invert().premultiply(posaMano);
  const asse=asseAvambraccio,q=deltaPresa;
  const angolo=2*Math.atan2(q.x*asse.x+q.y*asse.y+q.z*asse.z,q.w);
  const giro=.65*Math.atan2(Math.sin(angolo),Math.cos(angolo));
  avam.getWorldQuaternion(posaAvambraccio);
  deltaPresa.setFromAxisAngle(asse,Math.max(-limite,Math.min(limite,giro)));
  mondo(avam,posaAvambraccio.premultiply(deltaPresa));
  mondo(mano,posaMano);
}
// La pronazione ruota l'intero avambraccio intorno al segmento gomito-polso.
// L'angolo tra palmo e segmento resta quindi invariato. Nel piano verticale
// che passa per la porta troviamo la normale con lo stesso angolo: le nocche
// continuano a flettere, mentre la direzione orizzontale è quella del bersaglio.
const miraPresa=new THREE.Vector3(),normaleMira=new THREE.Vector3();
function avambraccioVersoPorta(avam,mano,polso,T){
  avam.getWorldQuaternion(posaAvambraccio);
  const asse=asseAvambraccio.copy(mano.position).normalize().applyQuaternion(posaAvambraccio);
  posaMano.copy(posaAvambraccio).multiply(polso.neutra).multiply(qd.setFromAxisAngle(polso.asse,T.flessioneFinta??-.23));
  const normale=normaleMano.copy(polso.normale).applyQuaternion(posaMano);
  miraPresa.set(T.miraFintaX,0,T.miraFintaZ);
  const h=asse.dot(miraPresa),v=asse.y,proiezione=Math.hypot(h,v);
  if(proiezione<1e-4)return;
  const cos=Math.max(-1,Math.min(1,asse.dot(normale)/proiezione));
  const sin=Math.sign(v||1)*Math.sqrt(1-cos*cos);
  normaleMira.copy(miraPresa).multiplyScalar((h*cos+v*sin)/proiezione);
  normaleMira.y=(v*cos-h*sin)/proiezione;
  const dot=asse.dot(normale);
  const torsione=Math.atan2(asse.dot(a.crossVectors(normale,normaleMira)),normale.dot(normaleMira)-dot*dot);
  mondo(avam,posaAvambraccio.premultiply(qd.setFromAxisAngle(asse,torsione)));
}
// A fine frusta mano e dita accompagnano sul lato già scelto dal tiratore.
// Il movimento cresce negli ultimi 55–85 ms e si riassorbe dopo il distacco.
// orientaPolso ripartisce la componente assiale sull'avambraccio, lasciando
// alla mano la deviazione laterale e alle falangi la presa della posa originale.
function indirizzaRilascio(C,p,T,memoria){
  const atto=p.act;
  if(!atto||(atto.kind!=='shot'&&atto.kind!=='polso'&&atto.kind!=='torsione')||memoria.hold&&atto.done)return;
  const iniziale=atto.latoTiroZ??0,rilascio=atto.latoRilascioZ??iniziale;
  if(!iniziale&&!rilascio)return;
  const frusta=atto.frusta;
  const dalDistacco=tempoFrustaVista(atto)-frusta;
  const prima=Math.min(.085,frusta*.5),dopo=.14;
  if(dalDistacco<=-prima||dalDistacco>=dopo)return;
  const peso=dalDistacco<0?ease(1+dalDistacco/prima):1-ease(dalDistacco/dopo);
  // Se il portiere cambia la finestra utile proprio al lancio, il seguito
  // passa gradualmente alla nuova mira nominale. L'errore del pallone è estraneo alla posa.
  const mira=iniziale+(rilascio-iniziale)*ease(dalDistacco/.060);
  const angolo=-p.team.dir*mira*(5.5*Math.PI/180)*peso;
  const lato=T.manoS?'S':'D',mano=C.ossa['mano'+lato];
  mano.getWorldQuaternion(qc).premultiply(qd.setFromAxisAngle(up,angolo));
  orientaPolso(C,lato,qc);
}
function orientaPresa(R,p,T,s,n,locale,dt,passo,finta){
  const C=R.corpo,lato=T.manoS?'S':'D',presa=C.prese?.[lato],normale=C.normaliPrese?.[lato];
  if(!presa||!normale)return false;
  presa.getWorldPosition(a);C.ossa.testa.getWorldPosition(b);
  const x=((a.x-b.x)*p.fx+(a.z-b.z)*p.fz)/VIS;
  const dx=s.manoAvanti==null?0:x-s.manoAvanti;
  s.manoAvanti=x;
  const anticipo=dt>0?Math.max(-.18,Math.min(.18,.024*dx/dt)):0;
  const polso=T.fintaPolsoTeso&&s.polsi[lato];
  if(polso){
    // L'avambraccio guida l'orientamento della mano. Le nocche, le dita e
    // il punto d'appoggio della palla seguono il vero cardine nel GLB.
    const theta=T.flessioneFinta??-.23;
    n.osso.parent.getWorldQuaternion(qa);
    versoPalmo.copy(qg).invert().multiply(qa).multiply(polso.neutra).multiply(qd.setFromAxisAngle(polso.asse,theta));
    n.direzionePrecedente.rotateTowards(versoPalmo,passo);
    mondo(n.osso,qc.copy(qg).multiply(n.direzionePrecedente));
    return true;
  }
  // Mentre la leva compie un arco, la rotazione intorno alla verticale
  // presenta il palmo sotto la palla dietro la testa e sopra davanti al viso.
  const angolo=Math.min(1.38,Math.max(-1.28,-(finta?5.7:4.9)*(x+anticipo+.065)));
  if(T.miraFintaX!=null){
    direzionePalmo.set(T.miraFintaX*Math.cos(angolo),Math.sin(angolo),T.miraFintaZ*Math.cos(angolo)).applyQuaternion(qd.copy(qg).invert());
  }else{
    direzionePalmo.set(Math.cos(angolo),Math.sin(angolo),T.manoS?-.04:.04);
  }
  direzionePalmo.normalize();
  // Normale dell'appoggio nel riferimento dell'osso mano.
  presa.getWorldQuaternion(qa);n.osso.getWorldQuaternion(qc);
  normaleMano.copy(normale).applyQuaternion(qa).applyQuaternion(qc.invert()).normalize();
  const prima=n.direzionePrecedente;
  qd.setFromUnitVectors(a.copy(normaleMano).applyQuaternion(prima),direzionePalmo);
  versoPalmo.copy(prima).premultiply(qd);
  const giro=Math.min(passo,prima.angleTo(versoPalmo));
  prima.rotateTowards(versoPalmo,giro);
  // Solo la rotazione residua attorno al palmo proviene dalla posa del braccio.
  qd.setFromUnitVectors(a.copy(normaleMano).applyQuaternion(locale),direzionePalmo);
  versoPalmo.copy(locale).premultiply(qd);
  prima.rotateTowards(versoPalmo,Math.max(0,passo-giro));
  // La spalla e il gomito hanno già impiegato parte del passo del fotogramma.
  // Il resto va alla pronazione, registrando la rotazione davvero disegnata
  // affinché al fotogramma seguente la stessa correzione non venga ripetuta.
  orientaPolso(C,lato,qc.copy(qg).multiply(prima),finta?Math.min(1.1,dt*4.5):1.1);
  if(finta){
    const avam=lato==='D'?s.braccioD[1]:s.braccioS[1];
    avam.osso.getWorldQuaternion(qc);avam.direzionePrecedente.copy(qg).invert().multiply(qc);
  }
  return true;
}
function accompagnaBraccio(R,p,T,s,memoria,dt){
  if(!memoria.hold){s.latoPrecedente=null;s.manoAvanti=null;s.codaFinta=false;return;}
  const lato=T.manoS?'S':'D';
  // Nel breve intervallo fra due finte il computer ha già concluso l'atto
  // fisico, ma mostra ancora la presa carica nella posa disegnata.
  const polsoInAttesa=T.miraFintaX!=null&&memoria.gesto?.kind==='fake';
  // v2.10: finita una variante presa dai video (T.fintaVelocita), nell'attesa il braccio raggiunge la posa di carica con la stessa velocità del gesto,
  // invece di saltarci nel primo fotogramma (nelle finte di sempre resta com'era)
  const dopoVariante=T.fintaVelocita>0&&memoria.gesto?.kind==='fake'&&!p.act&&!p.charging;
  // v2.57: e lo stesso nelle altre: finito l'atto il braccio del computer è ancora per strada e va avanti con il suo passo (prima 15 cm in un fotogramma)
  // (e lo finisce anche se nel frattempo l'attesa della finta è scaduta: codaFinta)
  if(memoria.gesto?.kind==='fake')s.codaFinta=true;else if(p.act||p.charging)s.codaFinta=false;
  const attesaFinta=!!s.codaFinta&&!p.act&&!p.charging,coda=attesaFinta&&!memoria.gesto;
  // (v2.38: nell'alza e tira tenuto il braccio segue già la sua strada continua, alzaTira: rallentandolo resterebbe in alto invece di passare dietro la schiena)
  const limita=!s.alza&&s.precedenteValida&&s.latoPrecedente===lato&&(p.charging||p.act?.kind==='fake'||polsoInAttesa||dopoVariante||attesaFinta);
  const guida=!p.freeThrow&&(memoria.gesto?.kind==='fake'||p.charging)&&!dopoVariante;
  const finta=memoria.gesto;
  // Nei richiami veloci il braccio deve tornare in carica mentre il palmo si
  // rigira sotto la palla. Limitiamo l'ampiezza angolare al secondo per entrambi.
  const ritorno=finta?.kind==='fake'&&finta.done&&!p.charging&&!T.fintaPolsoTeso;
  const durata=ritorno?Math.max(.15,(finta.recupero??.36)-(finta.ferma||0)):0;
  // v2.10: una variante presa dai video fa più strada negli stessi tempi (T.fintaVelocita, finta-varianti-vista.js)
  // (spalla e gomito; il polso tiene il suo passo di sempre)
  const velocitaSolita=ritorno?Math.max(FINTA_BRACCIO,Math.min(3.9,(1.05+.33*(finta.largo??.5))/durata)):FINTA_BRACCIO;
  const velocitaBraccio=Math.max(T.fintaVelocita||0,velocitaSolita);
  const velocitaPolso=Math.min(9.4,FINTA_POLSO*velocitaSolita/FINTA_BRACCIO);
  if(!guida||!limita)s.manoAvanti=null;
  R.g.getWorldQuaternion(qg);
  const braccio=lato==='S'?s.braccioS:s.braccioD;
  let indietro=false;
  for(const n of braccio){
    const pronazione=guida&&T.miraFintaX!=null&&T.fintaPolsoTeso&&s.polsi[lato]&&n===braccio[1];
    if(pronazione)avambraccioVersoPorta(n.osso,braccio[2].osso,s.polsi[lato],T);
    n.osso.getWorldQuaternion(qc);
    const locale=qb.copy(qg).invert().multiply(qc);
    if(limita){
      // Il braccio arriva alla tempia prima di completare il giro del polso.
      const polso=n.osso===R.corpo.ossa['mano'+lato];
      const passo=Math.max(0,dt)*((guida||coda)&&!polso&&!pronazione?velocitaBraccio:velocitaPolso);
      if(guida&&polso&&orientaPresa(R,p,T,s,n,locale,dt,passo,memoria.gesto?.kind==='fake'||p.act?.kind==='fake'))continue;
      if(n.direzionePrecedente.angleTo(locale)>passo){
        n.direzionePrecedente.rotateTowards(locale,passo);
        mondo(n.osso,qc.copy(qg).multiply(n.direzionePrecedente));
        indietro=true;continue;
      }
    }
    n.direzionePrecedente.copy(locale);
  }
  if(coda&&!indietro)s.codaFinta=false;
  s.latoPrecedente=lato;
}
// La posa attraversa carica, rilascio e recupero senza azzerare la velocità al lancio.
function hermite(A,B,u,D,v0,v1){u=clamp(u);const u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*A+(u3-2*u2+u)*D*v0+(-2*u3+3*u2)*B+(u3-u2)*D*v1;}
// v1.06 (Ale: «il giocatore che tira vicino alla porta ha ancora quel movimento di rotazione prima di tirare»): anche il tiro diretto
// (computer, tiro al volo, rigore del computer) parte dalla posa caricata, come la tenuta del giocatore dalla v0.77. Prima la carica
// del gioco (0,12-0,3 s) ripercorreva tutto il prefisso registrato (5,9 s), dove il busto parte girato di circa 127° dal bersaglio e
// arriva a 25° solo alla carica: un giro del busto fino a 2.900°/s, avanti e indietro, prima di ogni tiro. Il peso della posa
// registrata raccorda la posa del gioco con quella caricata; la frusta e il recupero restano quelli di prima.
function tempoDelGesto(s,p){
  const atto=p.act,S=dati.source;
  if(!atto)return S.loadEnd;
  const tt=tempoFrustaVista(atto);
  if(tt<0)return S.loadEnd;
  if(s.flight!==atto){
    s.flight=atto;
    s.da=atto.arrestoCarica?S.loadEnd:s.tempo;
    s.v0=atto.arrestoCarica?0:Math.max(0,s.velocita);
  }
  const D=atto.frusta||.175,A=s.da,B=S.releaseAnchor,C=S.end;
  const v0=Math.min(s.v0,3*(B-A)/D),v1=Math.min(((B-A)/D+(C-B)/.36)/2,3*Math.min((B-A)/D,(C-B)/.36));
  return tt<=D?hermite(A,B,tt/D,D,v0,v1):hermite(B,C,(tt-D)/.36,.36,v1,0);
}
export function mondo(osso,q){osso.parent.getWorldQuaternion(qp).invert();osso.quaternion.copy(qe.copy(qp).multiply(q)).normalize();}
// direzione della linea delle spalle disegnate rispetto al fronte del giocatore (sistema del gruppo R.g, che gira solo attorno alla verticale)
function lineaSpalle(R,C){C.ossa.bracD.getWorldPosition(a);C.ossa.bracS.getWorldPosition(b);R.g.worldToLocal(a);R.g.worldToLocal(b);return Math.atan2(a.z-b.z,a.x-b.x);}
// Il tiratore scarica la torsione della carica fino a trovarsi di fronte alla
// porta. Nella coda della ripresa Plask le spalle continuano invece di altri
// 35° dopo il distacco. Correggiamo quell'asse sul tronco mantenendo integra
// la direzione registrata della frusta e delle dita fino al rilascio.
const braccioAlDistacco=new THREE.Quaternion();
function chiusuraFrontale(R,C,manoS,frusta,tempo){
  // Il busto può ancora essere girato a proteggere il pallone durante la
  // carica. Il limite frontale entra soltanto con l’estensione della frusta.
  if(tempo<=0)return;
  const estensione=ease(tempo/(frusta*.6));
  const lato=manoS?-1:1;
  const angolo=lato*(Math.PI/2-lineaSpalle(R,C));
  const normale=Math.atan2(Math.sin(angolo),Math.cos(angolo));
  if(normale<=0)return;
  // Tangente unitaria sulla posizione frontale: nessun arresto brusco
  // mentre le spalle raggiungono il limite fisiologico di pochi gradi.
  const margine=.055,correzione=lato*estensione*(margine*Math.tanh(normale/margine)-normale);
  const braccio=C.ossa[manoS?'bracS':'bracD'],tronco=C.schiena[0];
  braccio.getWorldQuaternion(braccioAlDistacco);
  tronco.getWorldQuaternion(qc);mondo(tronco,qc.premultiply(qd.setFromAxisAngle(up,correzione)));
  const segueTronco=ease((tempo-frusta)/.22);
  if(segueTronco<1){
    braccio.getWorldQuaternion(qc);
    mondo(braccio,braccioAlDistacco.slerp(qc,segueTronco));
  }
  ancheFrontali(R,C,lato,estensione);
}
// v1.49 (Ale: «il corpo non si deve chiudere né a destra né a sinistra, al massimo va in avanti»): anche il bacino, che tiene il 30%
// della rotazione registrata, nella coda del gesto passava il fronte di circa 7°. Si ferma allo stesso margine delle spalle; la
// schiena resta dov'è nel mondo, quindi spalle, braccio e palla non cambiano.
const troncoFermo=new THREE.Quaternion();
function ancheFrontali(R,C,lato,estensione){
  const O=C.ossa;if(!O.cosciaD||!O.cosciaS||!C.schiena.length)return;
  O.cosciaD.getWorldPosition(a);O.cosciaS.getWorldPosition(b);R.g.worldToLocal(a);R.g.worldToLocal(b);
  const angolo=lato*(Math.PI/2-Math.atan2(a.z-b.z,a.x-b.x));
  const normale=Math.atan2(Math.sin(angolo),Math.cos(angolo));
  if(normale<=0)return;
  const margine=.055,correzione=lato*estensione*(margine*Math.tanh(normale/margine)-normale);
  C.schiena[0].getWorldQuaternion(troncoFermo);
  O.bacino.getWorldQuaternion(qc);mondo(O.bacino,qc.premultiply(qd.setFromAxisAngle(up,correzione)));
  mondo(C.schiena[0],troncoFermo);
}
const asseSpalle=new THREE.Vector3();
function pesoFionda(atto){
  const fine=atto.frusta*TIRO_FIONDA.ritorno;
  if(atto.t<=atto.wind)return ease(atto.t/Math.max(.01,atto.wind));
  return 1-ease((atto.t-atto.wind)/fine);
}
// v1.79: il braccio arretra mentre il corpo sale e torna sulla posa registrata prima del rilascio
function pesoCostume(atto){
  const giu=atto.wind+atto.frusta*.9,su=Math.min(giu-.04,Math.max(.08,atto.wind+atto.frusta*.25));
  return ease(atto.t/su)*(1-ease((atto.t-su)/(giu-su)));
}
function caricaFionda(R,C,p,manoS,atto,F=TIRO_FIONDA,peso=pesoFionda(atto)){
  if(peso<1e-4)return;
  const lato=manoS?-1:1,tronco=C.schiena[0],braccio=C.ossa[manoS?'bracS':'bracD'];
  // la spalla che tira arretra: rotazione del busto verso l'apertura (mai verso la chiusura)
  tronco.getWorldQuaternion(qc);mondo(tronco,qc.premultiply(qd.setFromAxisAngle(up,-lato*F.busto*peso)));
  // gomito e mano indietro con la palla: rotazione del braccio attorno all'asse delle spalle, la mano alta passa dietro la testa
  asseSpalle.set(-p.fz,0,p.fx).normalize();
  braccio.getWorldQuaternion(qc);mondo(braccio,qc.premultiply(qd.setFromAxisAngle(asseSpalle,F.braccio*peso)));
  if(F.gomito)distendi(braccio,C.ossa[manoS?'avamS':'avamD'],C.ossa[manoS?'manoS':'manoD'],F.gomito*peso);
}
// distende il gomito: l'avambraccio va verso la linea del braccio («quota» 1 = braccio dritto)
function distendi(braccio,avam,mano,quota){
  braccio.getWorldPosition(a);avam.getWorldPosition(b);mano.getWorldPosition(c);
  c.sub(b).normalize();b.sub(a).normalize();
  qd.identity().slerp(qf.setFromUnitVectors(c,b),quota);avam.getWorldQuaternion(qc);mondo(avam,qc.premultiply(qd));
}
// v1.79: mentre il corpo è fuori dall'acqua il braccio libero spinge avanti, teso, con la mano sul pelo dell'acqua
function braccioLibero(C,p,manoS,peso){
  if(peso<1e-4)return;
  const braccio=C.ossa[manoS?'bracD':'bracS'],avam=C.ossa[manoS?'avamD':'avamS'],mano=C.ossa[manoS?'manoD':'manoS'];
  asseSpalle.set(-p.fz,0,p.fx).normalize();
  braccio.getWorldQuaternion(qc);mondo(braccio,qc.premultiply(qd.setFromAxisAngle(asseSpalle,COSTUME_VISTA.libero*peso)));
  distendi(braccio,avam,mano,COSTUME_VISTA.teso*peso);
}
// v2.17: il rilancio del portiere (rilancio-portiere.js) usa lo stesso gesto: la spalla che lancia arretra, il braccio va indietro con la palla e si
// distende, il braccio libero si allunga avanti sul pelo dell'acqua. Il braccio che lancia arretra lungo la linea del passaggio (dx, dz), quello libero
// davanti al corpo. «indietro» e «alto» sono i pesi (0-1) dei due movimenti.
export function gestoRilancio(R,p,manoS,F,indietro,alto,dx,dz){
  const C=R.corpo;if(!C?.schiena?.length||!(indietro>1e-4||alto>1e-4))return;
  const lato=manoS?-1:1,O=C.ossa;
  if(indietro>1e-4){
    const tronco=C.schiena[0],braccio=O[manoS?'bracS':'bracD'];
    tronco.getWorldQuaternion(qc);mondo(tronco,qc.premultiply(qd.setFromAxisAngle(up,-lato*F.busto*indietro)));
    if(Math.hypot(dx,dz)>1e-3)asseSpalle.set(-dz,0,dx).normalize();else asseSpalle.set(-p.fz,0,p.fx).normalize();
    braccio.getWorldQuaternion(qc);mondo(braccio,qc.premultiply(qd.setFromAxisAngle(asseSpalle,F.braccio*indietro)));
    distendi(braccio,O[manoS?'avamS':'avamD'],O[manoS?'manoS':'manoD'],F.gomito*indietro);
  }
  if(alto>1e-4){
    const braccio=O[manoS?'bracD':'bracS'];
    asseSpalle.set(-p.fz,0,p.fx).normalize();
    braccio.getWorldQuaternion(qc);mondo(braccio,qc.premultiply(qd.setFromAxisAngle(asseSpalle,F.libero*alto)));
    distendi(braccio,O[manoS?'avamD':'avamS'],O[manoS?'manoD':'manoS'],F.teso*alto);
  }
}
// STACCO DELLA PALLA (v2.20, Ale: «vorrei che il tiro fosse più realista … per quando la palla si stacca dalla mano e quindi viene definita la
// traiettoria»). Nella ripresa registrata il braccio che tira è fuori dall'inquadratura proprio nella frusta (source.gap): quel tratto era una
// semplice interpolazione, con la mano che frenava prima dello stacco e il braccio che cadeva subito dopo. Dal rallentatore di una partita vera
// mandato da Ale: il gomito guida, il braccio si distende in alto e in fuori, la mano passa nel punto dello stacco alla velocità massima e
// lungo la linea del tiro; poi il braccio resta teso verso la porta e scende con il corpo. Punti della mano rispetto alla spalla che tira, in
// lunghezze di braccio: [avanti lungo il tiro, su, in fuori]. Solo disegno: p.J, p.ballW e il lancio non cambiano.
export const STACCO_TIRO=Object.freeze({
  gomito:[-0.22,0.66,0.46], alto:[-0.02,0.83,0.44], stacco:[0.34,0.85,0.34],
  altoCarico:[-0.02,0.83,0.41],                // v2.26: con la palla portata dietro la testa la mano è più veloce e arriva allo stacco già lungo la linea
  segue:[0.56,0.76,0.28], punta:[0.78,0.58,0.18], porta:[0.86,0.46,0.10],
  carico:{potenza:3, frena:3}, // v2.26: il tiro caricato fa più strada nello stesso tempo: accelera più dolce e dopo lo stacco rallenta a poco a poco
  parte:0.2, potenza:3.5,      // legge del tempo nella frusta: parte piano, allo stacco la mano ha la velocità massima
  accenno:[0.4,1.5],           // con il controtempo (accenna, frena, riparte: `tempoFrustaVista`) l'accenno deve vedersi: la mano parte subito
  ingresso:0.3,                // quota della frusta in cui il braccio passa dalla posa registrata a questa
  resta:0.38,                  // quota del recupero in cui il braccio resta verso la porta; poi torna alla posa registrata
  teso:0.992,                  // distanza massima spalla-mano (in lunghezze di braccio): il gomito non si blocca mai dritto
  poloFrusta:[0.05,-0.6,0.8], poloDopo:[0.2,-0.95,0.25],      // da che parte sta il gomito: in fuori e sotto la linea spalla-mano
  // a palla partita la mano si apre (Ale: «Attenzione alle dita della mano»: quelle della ripresa restavano chiuse ad artiglio): polso appena
  // piegato in avanti (rad), falangi quasi distese (rad per falange), in «apre» secondi: le dita cominciano un attimo prima dello stacco,
  // il polso dallo stacco (lì il palmo è ancora quello della ripresa)
  polso:0.30, dita:[0.06,0.10,0.05], apre:0.06
});
const asseDita=new THREE.Vector3(1,0,0);
function manoAperta(C,s,lato,k,kPolso){
  if(k<1e-4)return;
  const polso=s.polsi?.[lato],mano=C.ossa['mano'+lato],dita=C.mani?.find(m=>m.lato===lato)?.dita;
  if(polso&&kPolso>1e-4)mano.quaternion.slerp(qa.copy(polso.neutra).multiply(qd.setFromAxisAngle(polso.asse,STACCO_TIRO.polso)),kPolso);
  if(dita)for(const d of dita)for(let i=0;i<3;i++)d.ossa[i].quaternion.slerp(qa.copy(d.riposo[i]).multiply(qd.setFromAxisAngle(asseDita,STACCO_TIRO.dita[i])),k);
}
const stS=new THREE.Vector3(),stE=new THREE.Vector3(),stH=new THREE.Vector3(),stF=new THREE.Vector3(),stR=new THREE.Vector3(),stV=new THREE.Vector3(),stW=new THREE.Vector3(),stP=new THREE.Vector3();
const stQ4=new THREE.Quaternion();
const stQ1=new THREE.Quaternion(),stQ2=new THREE.Quaternion(),stQ3=new THREE.Quaternion();
// curva per i punti dati (parametro = lunghezza delle corde), con la tangente imposta nel punto dello stacco
function curvaStacco(P,L,tang,iStacco,l,out){
  let i=0;while(i<P.length-2&&l>L[i+1])i++;
  const h=L[i+1]-L[i],u=h>1e-9?Math.max(0,Math.min(1,(l-L[i])/h)):0,u2=u*u,u3=u2*u;
  for(let k=0;k<3;k++){
    const m=j=>j===iStacco?tang[k]:j===0?(P[1][k]-P[0][k])/(L[1]-L[0]||1):j===P.length-1?0:(P[j+1][k]-P[j-1][k])/(L[j+1]-L[j-1]||1);
    out[k]=(2*u3-3*u2+1)*P[i][k]+(u3-2*u2+u)*h*m(i)+(-2*u3+3*u2)*P[i+1][k]+(u3-u2)*h*m(i+1);
  }
  return out;
}
// LA SPALLA NON GIRA SU SE STESSA OLTRE `limite` (giunture.js). Se serve, il gomito `G` ruota attorno alla linea spalla-mano (`asse`; la mano resta dov'è)
// finché rientra. Dove la guida non misura (gomito quasi disteso, braccio molto alto) la correzione sfuma. `indietro`: il braccio carico dietro passa da
// -170 a 170 gradi senza essersi mosso, e deve rientrare sempre dalla stessa parte, anche con il braccio poco sopra il limite.
const ggX=new THREE.Vector3(),arrV=v=>[v.x,v.y,v.z];
export function gomitoGuida(qPetto,latoG,S0,H0,asse,G,limite,da=30,rampa=15,indietro=false){
  const S3=arrV(S0),H3=arrV(H0),prova=f=>{ggX.copy(G).sub(S0).applyAxisAngle(asse,f).add(S0);const m=misuraBraccio(qPetto,latoG,S3,arrV(ggX),H3);if(indietro&&m.gira>120)m.gira-=360;return m;};
  const M=prova(0),vale=clamp((M.gomito-da)/rampa)*clamp((GIUNTURE.spalla.finoA+(indietro?13:5)-M.alto)/10);
  if(!(vale>0&&Math.abs(M.gira)>limite))return;
  const verso=Math.abs(prova(.12).gira)<Math.abs(prova(-.12).gira)?1:-1;
  let f0=0,e0=Math.abs(M.gira)-limite,f1=verso*.12,e1=Math.abs(prova(f1).gira)-limite;
  for(let i=0;i<5&&Math.abs(e1)>.5&&Math.abs(e1-e0)>1e-6;i++){const f2=Math.max(-1.3,Math.min(1.3,f1-e1*(f1-f0)/(e1-e0)));f0=f1;e0=e1;f1=f2;e1=Math.abs(prova(f1).gira)-limite;}
  ggX.copy(G).sub(S0).applyAxisAngle(asse,f1*vale).add(S0);G.copy(ggX);
}
const stPunto=[0,0,0],stPolo=[0,0,0],stPrec=[0,0,0],TANGENTE=[1,0,0],STRADA=96;
export function staccoBraccio(R,p,T,s){
  const C=R.corpo,atto=p.act,K=STACCO_TIRO;
  if(!atto||(atto.kind!=='shot'&&atto.kind!=='torsione'&&!(atto.kind==='polso'&&eTiroCaricato(p,atto)))||p.isGK||T.gestoRigore||!C){if(s)s.stacco=null;return 0;}
  const tt=tempoFrustaVista(atto),D=atto.frusta||.175,rec=atto.recupero??.36;
  if(tt<0){s.stacco=null;return 0;}
  const lato=T.manoS?-1:1,O=C.ossa,brac=O[T.manoS?'bracS':'bracD'],avam=O[T.manoS?'avamS':'avamD'],mano=O[T.manoS?'manoS':'manoD'];
  // il controtempo ferma la frusta per qualche fotogramma: il braccio resta proprio com'era disegnato (le correzioni a monte finiscono di
  // assestarsi anche a mano ferma, e qui farebbero girare ancora il polso)
  const fermo=s.stacco?.atto===atto&&s.stacco.tt===tt?s.stacco:null;
  if(fermo){brac.quaternion.copy(fermo.qB);avam.quaternion.copy(fermo.qA);mano.quaternion.copy(fermo.qM);return fermo.peso;}
  brac.getWorldPosition(stS);avam.getWorldPosition(stE);mano.getWorldPosition(stH);
  const L1=stS.distanceTo(stE),L2=stE.distanceTo(stH),Lf=L1+L2;
  // linea del tiro: dalla spalla al punto mirato sulla porta (se il gesto non ha una mira, davanti al corpo)
  if(atto.miraTiroZ!=null&&p.team)stF.set(12.5*p.team.dir-stS.x,0,atto.miraTiroZ-stS.z);else stF.set(p.fx,0,p.fz);
  if(!(stF.lengthSq()>1e-6))stF.set(1,0,0).applyQuaternion(R.g.getWorldQuaternion(stQ1)).setY(0);      // senza mira né fronte: davanti al corpo disegnato
  stF.normalize();stR.set(-stF.z,0,stF.x).multiplyScalar(lato);
  const pettoOsso=C.schiena.find(o=>o.name==='spine_03')||C.schiena[C.schiena.length-1],latoG=T.manoS?'S':'D';
  pettoOsso.getWorldQuaternion(stQ4);const qPetto=[stQ4.x,stQ4.y,stQ4.z,stQ4.w],arr=v=>[v.x,v.y,v.z];
  if(s.stacco?.atto!==atto){
    // quanto gira già la spalla nella posa caricata della ripresa: la frusta non la fa girare di più
    const M0=misuraBraccio(qPetto,latoG,arr(stS),arr(stE),arr(stH));
    const giro0=M0.gomito>30&&M0.gomito<165&&M0.alto<GIUNTURE.spalla.finoA?Math.abs(M0.gira):0;
    // la curva parte dalla mano com'è disegnata all'inizio della frusta
    stV.copy(stH).sub(stS).divideScalar(Lf);
    const Q=eAggira(s,atto)?AGGIRA_STACCO:s.alza?ALZA_STACCO:K,tang=Q.tangente||TANGENTE;
    const P=[[stV.dot(stF),stV.y,stV.dot(stR)],Q.gomito,s.carica&&Q===K?K.altoCarico:Q.alto,Q.stacco,Q.segue,Q.punta,Q.porta],L=[0];
    for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]));
    // strada fatta lungo la curva per ogni valore del parametro: la mano segue la legge del tempo anche dove la curva, da sola, rallenterebbe
    const N=STRADA,A=new Float32Array(N+1);curvaStacco(P,L,tang,3,0,stPrec);
    for(let i=1;i<=N;i++){curvaStacco(P,L,tang,3,L[6]*i/N,stPunto);A[i]=A[i-1]+Math.hypot(stPunto[0]-stPrec[0],stPunto[1]-stPrec[1],stPunto[2]-stPrec[2]);stPrec[0]=stPunto[0];stPrec[1]=stPunto[1];stPrec[2]=stPunto[2];}
    const k3=L[3]/L[6]*N,i3=Math.min(N-1,Math.floor(k3));
    s.stacco={atto,tang,P,L,A,poli:Q.poloFrusta?Q:K,Aw:A[i3]+(A[i3+1]-A[i3])*(k3-i3),giro0,tt:null,peso:0,qB:new THREE.Quaternion(),qA:new THREE.Quaternion(),qM:new THREE.Quaternion()};
  }
  const {P,L,A,poli}=s.stacco,Lw=s.stacco.Aw,La=A[STRADA]-Lw;
  let l,dopo=0;
  const [parte,potenza]=atto.arrestoCarica?K.accenno:[K.parte,s.carica?K.carico.potenza:K.potenza];
  if(tt<=D){const u=tt/D;l=Lw*(parte*u+(1-parte)*Math.pow(u,potenza));}
  else{
    // dopo lo stacco la mano prosegue alla stessa velocità e rallenta fino a puntare la porta
    const v0=Lw*(parte+(1-parte)*potenza)/D;dopo=tt-D;
    l=Lw+La*(1-(s.carica?Math.pow(Math.max(0,1-dopo*v0/(K.carico.frena*La)),K.carico.frena):Math.exp(-dopo*v0/La)));
  }
  // dalla strada fatta al parametro della curva
  let iA=0;while(iA<STRADA-1&&A[iA+1]<l)iA++;
  const passoA=A[iA+1]-A[iA];
  curvaStacco(P,L,s.stacco.tang,3,L[6]*(iA+(passoA>1e-9?clamp((l-A[iA])/passoA):0))/STRADA,stPunto);
  const lung=Math.hypot(stPunto[0],stPunto[1],stPunto[2]),riduci=lung>K.teso?K.teso/lung:1;
  stH.copy(stS).addScaledVector(stF,stPunto[0]*riduci*Lf).addScaledVector(stR,stPunto[2]*riduci*Lf);stH.y+=stPunto[1]*riduci*Lf;
  const kPolo=ease(dopo/.10);for(let k=0;k<3;k++)stPolo[k]=poli.poloFrusta[k]+(poli.poloDopo[k]-poli.poloFrusta[k])*kPolo;
  stP.set(0,0,0).addScaledVector(stF,stPolo[0]).addScaledVector(stR,stPolo[2]);stP.y+=stPolo[1];
  // due ossa: il gomito sta nel piano spalla-mano-polo
  stV.copy(stH).sub(stS);const d=Math.max(1e-4,Math.min(stV.length(),Lf*.9995));stV.normalize();
  const lungo=(L1*L1-L2*L2+d*d)/(2*d),alto=Math.sqrt(Math.max(0,L1*L1-lungo*lungo));
  stP.addScaledVector(stV,-stP.dot(stV));if(stP.lengthSq()<1e-8)stP.set(0,-1,0).addScaledVector(stV,stV.y);stP.normalize();
  stW.copy(stS).addScaledVector(stV,lungo).addScaledVector(stP,alto);      // gomito voluto
  // GUIDA DELLE GIUNTURE: la spalla non gira su se stessa oltre il suo limite, o oltre quanto girava già nella posa caricata della ripresa
  gomitoGuida(qPetto,latoG,stS,stH,stV,stW,Math.max(GIUNTURE.spalla.gira,s.stacco.giro0));
  const peso=ease(Math.min(1,tt/(D*K.ingresso)))*(1-ease((dopo-rec*K.resta)/Math.max(.02,rec*(1-K.resta))));
  const aperta=ease((tt-D+K.apre/3)/K.apre);
  if(peso<1e-4){manoAperta(C,s,T.manoS?'S':'D',aperta,ease((tt-D)/K.apre));s.stacco.tt=null;return 0;}
  // il palmo resta quello della ripresa fino allo stacco (è lui che tiene la palla): cambia solo la strada del braccio
  stQ1.copy(brac.quaternion);stQ2.copy(avam.quaternion);mano.getWorldQuaternion(stQ3);
  stE.sub(stS).normalize();stV.copy(stW).sub(stS).normalize();
  brac.getWorldQuaternion(qc);mondo(brac,qc.premultiply(qd.setFromUnitVectors(stE,stV)));
  avam.getWorldPosition(stE);mano.getWorldPosition(stV).sub(stE).normalize();stW.copy(stH).sub(stE).normalize();
  avam.getWorldQuaternion(qc);mondo(avam,qc.premultiply(qd.setFromUnitVectors(stV,stW)));
  if(peso<1){
    const braccio=qa.copy(brac.quaternion),avambraccio=qb.copy(avam.quaternion);
    brac.quaternion.slerpQuaternions(stQ1,braccio,peso);avam.quaternion.slerpQuaternions(stQ2,avambraccio,peso);
  }
  mondo(mano,stQ3);manoAperta(C,s,T.manoS?'S':'D',aperta,ease((tt-D)/K.apre));
  const m=s.stacco;m.tt=tt;m.peso=peso;m.qB.copy(brac.quaternion);m.qA.copy(avam.quaternion);m.qM.copy(mano.quaternion);
  return peso;
}
// ALZA E TIRA (v2.23, Ale: «Fai un'altra versione del tiro emulando completamente il movimento del tiro [delle partite vere]. La potremmo
// utilizzare come alza e tiro, quindi non come tiro normale»). Rifatto nella v2.38: «[…] è mancino, per i destrorsi devi fare lo stesso movimento ma a
// specchio usando il braccio dentro». Nella v2.23 avevo copiato il lato in cui cade il corpo ma non il braccio: chi tirava cadeva sul braccio che tira, con
// la palla bassa di fianco. Dal rallentatore di una partita vera, ripreso da dietro: chi tira usa il braccio dentro (quello verso il centro della porta) e
// il corpo cade dalla parte OPPOSTA, in fuori, attorno al difensore. La mano prende la palla sull'acqua; mentre il corpo sale con una gambata la palla passa
// bassa dietro la schiena fino all'altra parte; il braccio sale lungo sopra la testa e la palla si stacca in alto; poi il corpo si stende sull'acqua su quel
// fianco. Destro e mancino sono uno lo specchio dell'altro. Vale solo per il tiro diretto di chi ha il tiro libero.
export const ALZA_TIRA_VISTA=Object.freeze({
  lascia:0.26,                                      // secondi in cui la posa di chi tiene la palla (palla-video.js) lascia il corpo al gesto
  carica:0.40,              // secondi del gesto per la strada della palla quando chi gioca tiene TIRO (il computer ci mette ALZA_TIRA.carica)
  // strada della mano fino al braccio armato, da dove parte la frusta. «a» = a che punto della carica ci passa; p = [avanti lungo il
  // tiro, di lato: + dalla parte del braccio che tira, - dove cade il corpo] in lunghezze di braccio dalla spalla che tira; «quota» metri sopra
  // l'acqua, «su» lunghezze sopra la spalla
  prende:{a:0.14,sopra:0.13,dietro:0.06},      // sulla palla che galleggia: metri sopra il suo centro e dietro, perché il polso sta dietro il palmo
  lato:{a:0.30,p:[-0.32,0.46],quota:0.13,inMano:0.30}, dietro:{a:0.54,p:[-0.95,0.14],quota:0.26}, teso:{a:0.78,p:[-0.58,-0.44],quota:0.47}, armato:{p:[-0.30,-0.66],su:0.42},
  palla:[0.14,0.30],        // la palla lascia l'acqua con la mano: fra queste due quote della carica passa da dov'era alla mano
  // dove guarda il palmo lungo la strada [avanti, su, di lato]: sopra la palla, di fianco mentre ci passa sotto, poi sempre sotto la palla; nella
  // frusta («presa», quota) la mano passa a poco a poco a quella della ripresa, che la spinge verso la porta
  palmo:[[0.14,[0.3,-1,0]],[0.24,[0,-0.1,-1]],[0.30,[0.1,0.95,-0.25]],[0.54,[0.1,0.98,-0.1]],[0.80,[0.25,0.95,0]],[1,[0.35,0.92,0]]], presa:0.85, debole:[0.25,0.6],
  polso:-0.15,                             // rad: il polso si piega solo all'indietro
  // da che parte sta il gomito: all'inizio, mentre la palla passa dietro la schiena (a «gomitoA»[0] della carica) e da «gomitoA»[1] in poi, dove sta in alto sopra la spalla
  gomito:[[-0.25,-0.60,0.75],[0,-0.30,0.95],[-0.25,0.92,0.30]], gomitoA:[0.36,0.56], lungo:0.975,      // «lungo»: il braccio passa quasi teso, mai del tutto
  entra:0.35,                              // quota della carica in cui il braccio ha lasciato la posa di prima
  // rad: il fianco verso la porta (oltre la ripresa) mentre la palla passa dietro la schiena (a «dietro.a» della carica) e a braccio armato; il busto indietro
  busto:[0.62,0.40], pende:0.08,
  // IL CORPO GIRA ATTORNO AL DIFENSORE (Ale: «il movimento del corpo aggira l'avversario», «il corpo […] si inclina molto. Non é solo il braccio a
  // piegarsi»): si inclina dalla parte opposta al braccio che tira. «bacino» inclina tutto il corpo (le gambe vanno dall'altra parte, sott'acqua),
  // «tronco» piega in più la schiena; da-a = quote della carica fra cui entra, fino a «carico» a braccio armato; il resto arriva nella frusta, e «steso»
  // in più nella caduta; «dritta» quanto la testa resta dritta. Nel video il corpo pende di 45-50 gradi a braccio armato e di 60-65 allo stacco
  fianco:{bacino:0.56,tronco:0.12,da:0.35,a:1,carico:0.82,piena:0.6,steso:0.40,dritta:0.45},
  sposta:0.18, scende:0.03,                             // m: la ripresa porta il bacino dalla parte del braccio che tira; qui resta sotto la palla di partenza, come nel video
  // il braccio libero scende in acqua dalla parte in cui cade il corpo e ci si appoggia [avanti, su, di lato]: braccio, avambraccio, quanto conta
  appoggio:{braccio:[0.45,-0.62,-0.60],avam:[0.80,-0.42,-0.42],quota:0.9,a:0.8},
  torna:0.7,                               // quota della frusta in cui busto e pendenza tornano a zero
  cade:0.12, schiena:0.18, testa:0.14, testaSu:0.09,     // rad dopo lo stacco: il corpo cade in avanti dal bacino, la schiena si piega, la testa resta un po' su
  giu:0.24,                                // secondi del gesto per cadere
  vicino:[0.9,1.5], poco:0.65,             // con un avversario davanti a meno di 1,5 m si cade meno, fino a «poco» a 0,9 m: non gli si finisce addosso
  libero:0.5,                              // e il braccio libero si allunga meno verso di lui
  fuori:6,                                 // m dalla porta: più vicino il tiro libero non si può tirare
  rialza:0.45                              // secondi per tornare alla posa d'attesa a gesto finito (0,12 negli altri tiri)
});
// la frusta dell'alza e tira al posto di STACCO_TIRO (stesse unità: [avanti, su, di lato] dalla spalla che tira): il gomito sale sopra la spalla, la mano passa
// alta sopra la testa dalla parte in cui cade il corpo e lascia la palla lì; poi il braccio resta lungo verso la porta e scende sull'acqua
const ALZA_STACCO=Object.freeze({ gomito:[-0.28,0.58,-0.62], alto:[-0.04,0.86,-0.42], stacco:[0.32,0.88,-0.26], segue:[0.58,0.76,-0.18], punta:[0.80,0.46,-0.10], porta:[0.88,0.10,-0.06],
  poloFrusta:[-0.20,0.90,0.38], poloDopo:[0.15,-0.25,0.95] });
// è un alza e tira? Si decide alla partenza del gesto e non cambia (come la quota del costume). v2.78: questo gesto, quello difficile, è dei campioni
// con estro (alzaDaCampione); gli altri fanno il movimento del rigore (alzaNormale, rigore-vista.js)
function stileAlza(p,a){
  if(a.alzaTira===undefined)a.alzaTira=!!p.freeThrow&&!p.isGK&&a.caricaRigore==null&&(a.kind==='shot'||a.kind==='torsione');
  if(a.alzaCampione===undefined)a.alzaCampione=a.alzaTira&&alzaDaCampione(p);
}
export function eAlzaTira(p,a){
  if(!a)return false;
  stileAlza(p,a); return a.alzaCampione;
}
// chi gioca tiene TIRO con il tiro libero fuori dai 6 metri: è già l'alza e tira (controllo.js), prima ancora che parta il gesto
const tieneAlza=p=>!!p.charging&&!!p.freeThrow&&!p.isGK&&(!p.team||Math.abs(12.5*p.team.dir-p.x)>=ALZA_TIRA_VISTA.fuori);
export const tenutaAlzaTira=(p,T)=>!T?.gestoRigore&&tieneAlza(p)&&alzaDaCampione(p);
// L'alza e tira di tutti gli altri: l'atto in corso, `true` mentre chi gioca tiene TIRO, null se non c'è
export function alzaNormale(p){
  const a=p.act;
  if(a){ if(a.kind!=='shot'&&a.kind!=='torsione')return null; stileAlza(p,a); return a.alzaTira&&!a.alzaCampione?a:null; }
  return tieneAlza(p)&&!alzaDaCampione(p)?true:null;
}
// quanto spazio c'è davanti (0-1): lo misura pose.js alla partenza del gesto (a.alzaAvanti, metri dall'avversario davanti)
export const spazioAlza=a=>a?.alzaAvanti==null?1:clamp((a.alzaAvanti-ALZA_TIRA_VISTA.vicino[0])/(ALZA_TIRA_VISTA.vicino[1]-ALZA_TIRA_VISTA.vicino[0]));
const atS=new THREE.Vector3(),atE=new THREE.Vector3(),atH=new THREE.Vector3(),atF=new THREE.Vector3(),atR=new THREE.Vector3(),atV=new THREE.Vector3(),atW=new THREE.Vector3(),atP=new THREE.Vector3(),atN=new THREE.Vector3(),atD=new THREE.Vector3(),atAsse=new THREE.Vector3(),atAvanti=new THREE.Vector3();
const atQ1=new THREE.Quaternion(),atQ2=new THREE.Quaternion(),atQ3=new THREE.Quaternion(),atQ4=new THREE.Quaternion(),atQ5=new THREE.Quaternion(),atTesta=new THREE.Quaternion(),atMano=new THREE.Quaternion();
const AT_N=6,atPunti=Array.from({length:AT_N},()=>[0,0,0]),atTempi=[0,0,0,0,0,1],atOut=[0,0,0];
// curva per i punti a tempi dati: parte e arriva da ferma
function stradaAlza(u,out){
  let i=0;while(i<AT_N-2&&u>atTempi[i+1])i++;
  const h=atTempi[i+1]-atTempi[i],x=clamp((u-atTempi[i])/h),x2=x*x,x3=x2*x;
  for(let k=0;k<3;k++){
    const m=j=>j===0||j===AT_N-1?0:(atPunti[j+1][k]-atPunti[j-1][k])/(atTempi[j+1]-atTempi[j-1]);
    out[k]=(2*x3-3*x2+1)*atPunti[i][k]+(x3-2*x2+x)*h*m(i)+(-2*x3+3*x2)*atPunti[i+1][k]+(x3-x2)*h*m(i+1);
  }
  return out;
}
// Il corpo: nella carica il fianco verso la porta e il busto indietro, dopo lo stacco la caduta in avanti. Poi il braccio fa la strada bassa.
// Restituisce true se il gesto di questo fotogramma è un alza e tira.
// IL POLSO NON SI PIEGA DI LATO OLTRE LA GUIDA (giunture.js). Con il corpo inclinato l'avambraccio pende con lui mentre il palmo resta sotto e poi
// dietro la palla: la differenza finiva tutta nel polso, piegato di lato fino a 80°. La mano gira sul palmo, che resta dov'è, finché l'avambraccio
// torna nel piano in cui il polso si piega davvero (in avanti e indietro)
const pgA=new THREE.Vector3(),pgF=new THREE.Vector3(),pgV=new THREE.Vector3(),pgQ=new THREE.Quaternion(),PG_Z=new THREE.Vector3(0,0,1);
function polsoGuida(avam,mano,destra){
  avam.getWorldPosition(pgA);mano.getWorldPosition(pgF).sub(pgA);if(!(pgF.lengthSq()>1e-8))return 0;
  pgF.normalize();mano.getWorldQuaternion(pgQ);
  const a=pgF.dot(pgV.set(0,1,0).applyQuaternion(pgQ)),b=pgF.dot(pgV.set(1,0,0).applyQuaternion(pgQ)),r=Math.hypot(a,b),t=Math.sin(GIUNTURE.polso.lato*Math.PI/180);
  if(Math.abs(a)<=t||r<1e-6)return 0;
  // delle due posizioni possibili vale quella con le dita che continuano l'avambraccio (l'altra piega la mano all'indietro sul polso)
  const fi=Math.atan2(b,a),c=Math.acos(Math.max(-1,Math.min(1,Math.sign(a)*t/r))),x=(destra?-c:c)-fi,d=Math.atan2(Math.sin(x),Math.cos(x));
  mano.quaternion.multiply(pgQ.setFromAxisAngle(PG_Z,d));
  return d;
}
const atSu=new THREE.Vector3();
// l'avambraccio non gira oltre la guida delle giunture: quello che avanza torna indietro attorno a se stesso (la mano resta dov'è)
function avambraccioGuida(brac,avam,mano,latoG){
  brac.getWorldPosition(pgF);avam.getWorldPosition(pgV);const S0=arrV(pgF),E0=arrV(pgV);mano.getWorldPosition(pgF);const H0=arrV(pgF);
  mano.getWorldQuaternion(pgQ);const {gomito,gira}=misuraAvambraccio(latoG,S0,E0,H0,[pgQ.x,pgQ.y,pgQ.z,pgQ.w]);
  // a gomito quasi disteso, dove il giro non si misura, la correzione sfuma; e così verso il mezzo giro, dove cambierebbe verso di colpo
  const oltre=Math.abs(gira)-GIUNTURE.avambraccio.gira+3,troppo=Math.sign(gira)*oltre*clamp((gomito-18)/7)*clamp((175-Math.abs(gira))/25);
  if(!(oltre>0)||!troppo)return;
  const f=pgF.sub(pgV).normalize();avam.getWorldQuaternion(pgQ);mondo(avam,qc.copy(pgQ).premultiply(qd.setFromAxisAngle(f,-troppo*Math.PI/180*(latoG==='D'?-1:1))));
}
function alzaTira(R,p,T,s){
  const C=R.corpo,atto=p.act,K=ALZA_TIRA_VISTA;
  const tenuta=tenutaAlzaTira(p,T);
  const tiro=!!atto&&eAlzaTira(p,atto)&&!T.gestoRigore;
  if(!tenuta&&!tiro||!C?.schiena?.length){s.alza=null;return false;}
  const D=tiro?atto.frusta||.175:.175,tt=tiro?tempoFrustaVista(atto):-1;
  if(!s.alza){
    // dov'è la palla che galleggia, se la mano la deve ancora prendere (dal disegno del fotogramma prima), rispetto al giocatore
    const b=T.pescaPalla>0&&p.ballVistaW;
    s.alza={u:0,P0:null,palla:b?[b[0]-p.x,b[1],b[2]-p.z]:null};
  }
  const A=s.alza;
  if(!s.primaAlzaPresa)for(const n of s.nodi)if(n.uscitaFinta)(n.primaAlza||(n.primaAlza=new THREE.Quaternion())).copy(n.osso.quaternion);
  // a che punto è la carica: non torna mai indietro, e chi gioca può lasciare TIRO a metà strada
  // (v2.38: se lo lascia prima, il gesto finisce la carica da dov'era)
  if(tiro&&A.atto!==atto){A.atto=atto;A.da=A.u;}
  if(tt<0)A.u=Math.max(A.u,tiro?A.da+(1-A.da)*clamp(atto.t/Math.max(.05,atto.wind||0)):clamp((p.chargeT||0)/K.carica));
  const u=A.u,lato=T.manoS?-1:1,L=T.manoS?'S':'D',O=C.ossa,tronco=C.schiena[0];
  s.esceAlza=true;
  // la palla lascia l'acqua insieme alla mano (pose.js la disegna fra dov'era e la mano secondo T.pescaPalla)
  if(T.pescaPalla>0)T.pescaPalla=Math.min(T.pescaPalla,1-ease((u-K.palla[0])/(K.palla[1]-K.palla[0])));
  atAsse.set(-p.fz,0,p.fx).normalize();
  // IL CORPO
  // chi gioca può lasciare TIRO a metà: corpo girato e inclinazione ripartono da dove erano, e l'inclinazione arriva fin dove la carica lo permette
  if(tt<0||A.c0==null){A.c0=ease(u/K.dietro.a);A.b0=K.busto[0]+(K.busto[1]-K.busto[0])*ease((u-K.dietro.a)/(1-K.dietro.a));A.p0=K.fianco.carico*ease((u-K.fianco.da)/(K.fianco.a-K.fianco.da));A.p1=Math.max(A.p0,clamp(u/K.fianco.piena));}
  const carico=tt<0?A.c0:A.c0*(1-ease(tt/(D*K.torna))),caduta=(tt>D?ease((tt-D)/K.giu):0)*(K.poco+(1-K.poco)*spazioAlza(atto));
  const piega=tt<0?A.p0:A.p0+(A.p1-A.p0)*ease(tt/(D*.9))+K.fianco.steso*caduta;      // dalla parte opposta al braccio che tira
  atAvanti.set(p.fx,0,p.fz);if(!(atAvanti.lengthSq()>1e-6))atAvanti.set(1,0,0);atAvanti.normalize();
  O.testa.getWorldQuaternion(atTesta);
  if(piega>1e-4){
    // tutto il corpo ruota attorno alla linea del tiro, con il bacino che resta dov'è (al pelo dell'acqua): spalle e testa vanno dalla parte opposta
    // al braccio che tira, le gambe dall'altra sott'acqua; il tronco si piega ancora un po'
    O.bacino.getWorldQuaternion(qc);mondo(O.bacino,qc.premultiply(qd.setFromAxisAngle(atAvanti,-lato*K.fianco.bacino*piega)));
    T.pendeAlza=-lato*K.fianco.bacino*piega;      // le gambe del video, scritte rispetto alla vasca, si inclinano con il bacino (palla-video.js)
    tronco.getWorldQuaternion(qc);mondo(tronco,qc.premultiply(qd.setFromAxisAngle(atAvanti,-lato*K.fianco.tronco*piega)));
  }
  if(carico>1e-4){
    tronco.getWorldQuaternion(qc);
    mondo(tronco,qc.premultiply(qd.setFromAxisAngle(up,-lato*A.b0*carico)).premultiply(qd.setFromAxisAngle(atAsse,K.pende*carico)));
  }
  // le anche seguono il busto quanto serve perché la schiena non si avviti oltre la guida (il petto resta dov'è)
  if(piega>1e-4||carico>1e-4){
    const petto=C.schiena.find(o=>o.name==='spine_03')||C.schiena[C.schiena.length-1];
    O.bacino.getWorldQuaternion(qc);petto.getWorldQuaternion(qf);
    const gira=giraSchiena([qc.x,qc.y,qc.z,qc.w],[qf.x,qf.y,qf.z,qf.w]),troppo=(Math.abs(gira)-GIUNTURE.schiena.gira)*Math.PI/180;
    if(troppo>0){
      atV.set(0,1,0).applyQuaternion(qc);tronco.getWorldQuaternion(qf);
      mondo(O.bacino,qc.premultiply(qd.setFromAxisAngle(atV,Math.sign(gira)*troppo)));mondo(tronco,qf);
    }
  }
  if(caduta>1e-4){
    O.bacino.getWorldQuaternion(qc);mondo(O.bacino,qc.premultiply(qd.setFromAxisAngle(atAsse,-K.cade*caduta)));
    tronco.getWorldQuaternion(qc);mondo(tronco,qc.premultiply(qd.setFromAxisAngle(atAsse,-K.schiena*caduta)));
  }
  atR.set(-atAvanti.z,0,atAvanti.x).multiplyScalar(lato);
  // il bacino resta al suo posto di fianco, e fino allo stacco non riaffonda: la spalla che tira resta alta
  O.bacino.getWorldPosition(atSu);
  if(tt<0||A.yb==null)A.yb=atSu.y;
  if(tt>=0)atSu.y+=Math.max(0,A.yb-atSu.y)*(1-ease((tt-D)/K.giu));
  atSu.addScaledVector(atR,-K.sposta*Math.min(1,piega));atSu.y-=K.scende*Math.min(1,piega);      // v2.63: con le spalle più larghe quella che tira, a corpo inclinato, stava 3 cm più in alto della palla
  O.bacino.parent.worldToLocal(atSu);O.bacino.position.copy(atSu);s.bacinoPrecedente.copy(atSu);
  // il braccio libero: dalla posa in cui era all'appoggio con un solo movimento, senza passare da quella della ripresa; ci resta finché il corpo è inclinato
  const kl=ease(u/K.appoggio.a);if(!A.L0)A.L0=[];let il=0;
  for(const [o,q,v] of [[O[T.manoS?'bracD':'bracS'],O[T.manoS?'avamD':'avamS'],K.appoggio.braccio],[O[T.manoS?'avamD':'avamS'],O[T.manoS?'manoD':'manoS'],K.appoggio.avam]]){
    o.getWorldPosition(atS);q.getWorldPosition(atV).sub(atS).normalize();
    const l0=A.L0[il]||(A.L0[il]=[atV.dot(atAvanti),atV.y,atV.dot(atR)]);il++;
    atSu.set(0,l0[1],0).addScaledVector(atAvanti,l0[0]).addScaledVector(atR,l0[2]).normalize();
    atW.set(0,v[1],0).addScaledVector(atAvanti,v[0]).addScaledVector(atR,v[2]).normalize();
    qf.identity().slerp(qd.setFromUnitVectors(atSu,atW),kl*K.appoggio.quota);atW.copy(atSu).applyQuaternion(qf);
    o.getWorldQuaternion(qc);mondo(o,qc.premultiply(qd.setFromUnitVectors(atV,atW)));
  }
  {const l=T.manoS?'D':'S';avambraccioGuida(O['brac'+l],O['avam'+l],O['mano'+l],l);}
  // la testa: lo sguardo resta sulla porta e segue solo in parte l'inclinazione; nella caduta va giù con il corpo, un po' meno
  O.testa.getWorldQuaternion(qc);
  if(caduta>1e-4)qc.premultiply(qd.setFromAxisAngle(atAsse,K.testa*caduta));
  mondo(O.testa,qc.slerp(atTesta,K.fianco.dritta*(1-caduta)));
  // nella caduta il corpo si stende sull'acqua e non affonda: la testa resta fuori (testaSu, m), il bacino sale quanto serve
  if(caduta>1e-4){
    O.testa.getWorldPosition(atSu);const sotto=K.testaSu-atSu.y;
    if(sotto>0){O.bacino.getWorldPosition(atSu);atSu.y+=sotto;O.bacino.parent.worldToLocal(atSu);O.bacino.position.copy(atSu);s.bacinoPrecedente.copy(atSu);}
  }
  // la mano che tiene la palla non si rovescia di fianco con il corpo: il palmo resta sotto e poi dietro la palla come in un tiro dritto
  if(piega>1e-4){
    const m=O[T.manoS?'manoS':'manoD'];
    m.getWorldQuaternion(qc);mondo(m,qc.premultiply(qd.setFromAxisAngle(atAvanti,lato*piega*(K.fianco.bacino+K.fianco.tronco))));
  }
  // IL BRACCIO: nella carica; nel primo tratto della frusta lascia il posto a staccoBraccio, che parte dalla mano com'è qui
  const cede=tt<0?0:tt/(D*STACCO_TIRO.ingresso),brac=O['brac'+L],avam=O['avam'+L],mano=O['mano'+L],polso=s.polsi?.[L];
  if(tt>=0&&A.presa&&tt<D*K.presa){mano.getWorldQuaternion(qc);mondo(mano,qa.copy(A.presa).slerp(qc,ease(tt/(D*K.presa))));}
  if(cede>=1)return true;
  brac.getWorldPosition(atS);avam.getWorldPosition(atE);mano.getWorldPosition(atH);mano.getWorldQuaternion(atMano);
  const L1=atS.distanceTo(atE),L2=atE.distanceTo(atH),Lf=L1+L2;
  atF.copy(atAvanti);atR.set(-atF.z,0,atF.x).multiplyScalar(lato);
  // primo punto: la mano com'era, rispetto alla spalla (la quota è quella vera)
  if(!A.P0){atV.copy(atH).sub(atS);A.P0=[atV.dot(atF)/Lf,atH.y,atV.dot(atR)/Lf];}
  const punto=(o,q)=>{o[0]=atS.x+(atF.x*q.p[0]+atR.x*q.p[1])*Lf;o[2]=atS.z+(atF.z*q.p[0]+atR.z*q.p[1])*Lf;o[1]=q.quota!=null?q.quota:atS.y+q.su*Lf;};
  atPunti[0][0]=atS.x+(atF.x*A.P0[0]+atR.x*A.P0[2])*Lf;atPunti[0][1]=A.P0[1];atPunti[0][2]=atS.z+(atF.z*A.P0[0]+atR.z*A.P0[2])*Lf;
  // sulla palla che galleggia; se è già in mano la mano parte da dov'è e non torna fino all'acqua
  if(A.palla){atPunti[1][0]=p.x+A.palla[0]-atF.x*K.prende.dietro;atPunti[1][1]=A.palla[1]+K.prende.sopra;atPunti[1][2]=p.z+A.palla[2]-atF.z*K.prende.dietro;}
  else for(let k=0;k<3;k++)atPunti[1][k]=atPunti[0][k];
  punto(atPunti[2],K.lato);if(!A.palla)atPunti[2][1]=Math.max(K.lato.quota,Math.min(A.P0[1]-.05,K.lato.inMano));
  punto(atPunti[3],K.dietro);punto(atPunti[4],K.teso);punto(atPunti[5],K.armato);
  for(let i=3;i<AT_N;i++)atPunti[i][1]=Math.max(atPunti[i][1],atPunti[i-1][1]);      // la palla non torna mai giù
  atTempi[1]=K.prende.a;atTempi[2]=K.lato.a;atTempi[3]=K.dietro.a;atTempi[4]=K.teso.a;
  const peso=ease(u/K.entra);
  if(peso<1e-4)return true;
  stradaAlza(u,atOut);atH.set(atOut[0],atOut[1],atOut[2]);
  // la mano non va oltre il braccio
  atV.copy(atH).sub(atS);const d=Math.max(1e-4,Math.min(atV.length(),Lf*K.lungo));atV.normalize();atH.copy(atS).addScaledVector(atV,d);
  const lungo=(L1*L1-L2*L2+d*d)/(2*d),alto=Math.sqrt(Math.max(0,L1*L1-lungo*lungo));
  const [ga,gb]=K.gomitoA,mezzo=u<ga,g0=K.gomito[mezzo?0:1],g1=K.gomito[mezzo?1:2],kg=ease(mezzo?u/ga:(u-ga)/(gb-ga)),polo=k=>g0[k]+(g1[k]-g0[k])*kg;
  atP.set(0,0,0).addScaledVector(atF,polo(0)).addScaledVector(atR,polo(2));atP.y+=polo(1);
  atP.addScaledVector(atV,-atP.dot(atV));if(atP.lengthSq()<1e-8)atP.set(0,-1,0).addScaledVector(atV,atV.y);atP.normalize();
  atW.copy(atS).addScaledVector(atV,lungo).addScaledVector(atP,alto);      // gomito
  const petto=C.schiena.find(o=>o.name==='spine_03')||C.schiena[C.schiena.length-1];petto.getWorldQuaternion(atQ5);
  gomitoGuida([atQ5.x,atQ5.y,atQ5.z,atQ5.w],L,atS,atH,atV,atW,GIUNTURE.spalla.gira-10,16,10);
  atQ1.copy(brac.quaternion);atQ2.copy(avam.quaternion);atQ3.copy(mano.quaternion);
  atE.sub(atS).normalize();atV.copy(atW).sub(atS).normalize();
  brac.getWorldQuaternion(qc);mondo(brac,qc.premultiply(qd.setFromUnitVectors(atE,atV)));
  avam.getWorldPosition(atE);mano.getWorldPosition(atV).sub(atE).normalize();atW.copy(atH).sub(atE).normalize();
  avam.getWorldQuaternion(qc);mondo(avam,qc.premultiply(qd.setFromUnitVectors(atV,atW)));
  // il palmo: sopra la palla, di fianco, poi sotto; il polso in linea con l'avambraccio, appena piegato indietro
  if(polso){
    mano.quaternion.copy(polso.neutra).multiply(qd.setFromAxisAngle(polso.asse,K.polso));
    // la palla già in mano resta dov'è sulla mano: il palmo parte da come guarda adesso, senza passarle sopra
    if(!A.palla&&!A.N0){atN.copy(polso.normale).applyQuaternion(atMano);A.N0=[atN.dot(atF),atN.y,atN.dot(atR)];}
    const Pm=A.palla?K.palmo:[[0,A.N0],...K.palmo.slice(3)];let i=0;while(i<Pm.length-2&&u>Pm[i+1][0])i++;
    const k=ease((u-Pm[i][0])/(Pm[i+1][0]-Pm[i][0])),n0=Pm[i][1],n1=Pm[i+1][1];
    atD.set(0,0,0).addScaledVector(atF,n0[0]+(n1[0]-n0[0])*k).addScaledVector(atR,n0[2]+(n1[2]-n0[2])*k);atD.y+=n0[1]+(n1[1]-n0[1])*k;atD.normalize();
    mano.getWorldQuaternion(atQ4);atN.copy(polso.normale).applyQuaternion(atQ4);
    // gira l'avambraccio attorno a se stesso finché il palmo guarda dove deve; se la direzione voluta è quasi lungo l'avambraccio (braccio che
    // sale verticale) girarlo non serve e il verso sarebbe a caso: lì la correzione sfuma
    atN.addScaledVector(atW,-atN.dot(atW));atD.addScaledVector(atW,-atD.dot(atW));
    const forte=clamp((atD.length()-K.debole[0])/(K.debole[1]-K.debole[0]));
    if(forte>0&&atN.lengthSq()>1e-6){
      atN.normalize();atD.normalize();
      const giro=Math.atan2(atV.crossVectors(atN,atD).dot(atW),atN.dot(atD))*forte;
      avam.getWorldQuaternion(qc);mondo(avam,qc.premultiply(qd.setFromAxisAngle(atW,giro)));
    }
  }
  avambraccioGuida(brac,avam,mano,L);
  if(peso<1){
    brac.quaternion.copy(qa.copy(atQ1).slerp(brac.quaternion,peso));avam.quaternion.copy(qa.copy(atQ2).slerp(avam.quaternion,peso));mano.quaternion.copy(qa.copy(atQ3).slerp(mano.quaternion,peso));
    // anche a metà fra la posa di prima e questa la spalla resta nella guida: si sposta solo il gomito
    brac.getWorldPosition(atS);avam.getWorldPosition(atE);mano.getWorldPosition(atH);mano.getWorldQuaternion(atQ3);atW.copy(atE);atV.copy(atH).sub(atS).normalize();
    gomitoGuida([atQ5.x,atQ5.y,atQ5.z,atQ5.w],L,atS,atH,atV,atW,GIUNTURE.spalla.gira+GIUNTURE.margine,30,10);
    if(atW.distanceToSquared(atE)>1e-8){
      atE.sub(atS).normalize();atV.copy(atW).sub(atS).normalize();brac.getWorldQuaternion(qc);mondo(brac,qc.premultiply(qd.setFromUnitVectors(atE,atV)));
      avam.getWorldPosition(atE);mano.getWorldPosition(atV).sub(atE).normalize();atW.copy(atH).sub(atE).normalize();
      avam.getWorldQuaternion(qc);mondo(avam,qc.premultiply(qd.setFromUnitVectors(atV,atW)));mondo(mano,atQ3);
    }
  }
  // nella frusta la mano passa a poco a poco al palmo della ripresa, che spinge la palla fino allo stacco (`presa`: com'era a braccio armato)
  if(tt<0)(A.presa||(A.presa=new THREE.Quaternion())),mano.getWorldQuaternion(A.presa);
  if(cede>0){mano.getWorldQuaternion(qc);mondo(mano,qc.slerp(atMano,ease(cede)));}
  return true;
}
// LA CARICA (v2.26, Ale: «il giocatore pur stando praticamente fermo riesce a imprimere una forza pazzesca alla palla. Il movimento dovrebbe almeno portare il
// pallone dietro la testa per poi far partire il tiro. Stessa cosa per un tiro con le finte da fuori»). Dal rallentatore di una partita vera, dopo la
// serie di finte: la palla è alta sopra la spalla; il gomito scende all'altezza della spalla e l'avambraccio si apre indietro; il petto si gira di fianco
// alla porta, con la spalla libera avanti, e il braccio si distende dietro la testa, poco sopra l'acqua; poi il gomito guida e parte la frusta
// (STACCO_TIRO). Prima la mano restava sopra la spalla (palla 30 cm dietro la testa) e andava solo in avanti. Vale per tiro normale, di polso e in
// torsione; non per alza e tira, tiro al volo, rigore e tocco sulla respinta, che hanno il loro gesto. Solo disegno: p.J, p.ballW e il lancio non cambiano.
export const CARICA_VISTA=Object.freeze({
  // strada della mano rispetto alla spalla che tira, in lunghezze di braccio [avanti lungo il tiro, su, in fuori]: «apre» a metà carica, «dietro» al colmo
  apre:[-0.50,0.62,0.42], dietro:[-0.84,0.36,0.36], meta:0.5,
  corta:0.82,                              // quanto della carica piena fa il tiro di polso (tocco di TIRO)
  bacino:0.36, tronco:0.44, fianco:0.12, pende:0.10,      // rad al colmo: anche e busto che si aprono, spalla che tira più bassa, busto un po' indietro
  testa:0.85,                              // quanto la testa resta girata verso la porta
  torna:0.8,                               // quota della frusta in cui il corpo torna di fronte
  gomito:[-0.25,-0.80,0.55], polso:-0.15, palmo:[0.05,0.98,-0.15], libero:0.55,
  scioglie:0.8,                            // quota della frusta in cui palmo e avambraccio tornano quelli della ripresa, che tiene la palla fino allo stacco
  entra:0.35,                              // quota della carica in cui il braccio lascia la posa di prima (la strada parte comunque dalla mano com'è)
  gira:0.7,                                // e quella in cui il polso passa alla presa della carica
  ritardo:0.2,                             // e quanto ci mette l'avambraccio a girarsi (quota della carica)
  minima:0.12                              // secondi di carica sotto cui il gesto è un tocco (respinta) e resta com'era
});
// ATTORNO AL BRACCIO DEL DIFENSORE (v2.27, aggira-muro.js). Dallo stesso rallentatore, il tiro che chiude la serie di finte: davanti c'è un braccio alto; il
// gomito scende a quota spalla, l'avambraccio cade in fuori e il braccio si allarga quasi teso, poco sopra l'acqua, mentre il busto si inclina da
// quella parte; frusta di lato con il gomito avanti, la palla parte all'altezza della testa, mezzo metro in fuori, e scende sull'acqua. La carica è
// quella di sempre (`caricaTiro`) con un'altra strada; «inclina» (rad) resta fino allo stacco e si scioglie in «raddrizza» secondi.
export const AGGIRA_VISTA=Object.freeze({...CARICA_VISTA,
  apre:[-0.12,0.42,0.72], dietro:[-0.52,0.06,0.80], bacino:0.26, tronco:0.36, fianco:0, pende:0.04, testa:0.8, inclina:0.90, raddrizza:0.30,
  gomito:[-0.35,-0.85,0.25], palmo:[0.25,0.90,-0.30]
});
// la frusta di lato: stessi punti di STACCO_TIRO, più bassi e in fuori; allo stacco la mano scende appena, verso il punto del rimbalzo
const AGGIRA_STACCO=Object.freeze({ gomito:[-0.20,0.26,0.78], alto:[0.12,0.42,0.80], stacco:[0.42,0.42,0.68], segue:[0.64,0.28,0.52], punta:[0.76,0.12,0.48], porta:[0.72,-0.04,0.54], tangente:[0.97,-0.12,-0.10] });
const eAggira=(s,a)=>!!s.carica&&!!a?.aggira;
export function eTiroCaricato(p,a){
  if(!a)return false;
  if(a.caricaVista===undefined)a.caricaVista=!p.isGK&&(a.kind==='shot'||a.kind==='torsione'||a.kind==='polso')&&!a.primaIntenzione&&!eAlzaTira(p,a)&&a.caricaRigore==null&&a.wind>=CARICA_VISTA.minima;
  return a.caricaVista;
}
const caF=new THREE.Vector3(),caPunto=[0,0,0];
function caricaTiro(R,p,T,s){
  const C=R.corpo,atto=p.act,K=atto?.aggira?AGGIRA_VISTA:CARICA_VISTA;
  if(!atto||T.gestoRigore||!C?.schiena?.length||!eTiroCaricato(p,atto)){s.carica=null;return;}
  // la strada parte dalla mano com'è: entra da sola con la carica, senza aspettare il peso della ripresa. Chi è ancora disteso a nuoto si carica meno
  const D=atto.frusta||.175,tt=tempoFrustaVista(atto),peso=1-ease(T.oriz||0);
  if(s.carica?.atto!==atto)s.carica={atto,P0:null};
  const lato=T.manoS?-1:1,L=T.manoS?'S':'D',O=C.ossa,tronco=C.schiena[0];
  // v2.27: attorno al difensore tutto il corpo si inclina dalla parte del braccio, fino allo stacco; poi si raddrizza
  if(K.inclina){
    const w=peso*(tt<0?ease(clamp(atto.t/Math.max(.05,atto.wind-(atto.arrestoCarica||0)))):tt<D?1:1-ease((tt-D)/K.raddrizza));
    atAvanti.set(p.fx,0,p.fz);
    if(w>1e-4&&atAvanti.lengthSq()>1e-6){
      atAvanti.normalize();O.testa.getWorldQuaternion(atTesta);
      O.bacino.getWorldQuaternion(qc);mondo(O.bacino,qc.premultiply(qd.setFromAxisAngle(atAvanti,lato*K.inclina*.5*w)));
      tronco.getWorldQuaternion(qc);mondo(tronco,qc.premultiply(qd.setFromAxisAngle(atAvanti,lato*K.inclina*.5*w)));
      O.testa.getWorldQuaternion(qc);mondo(O.testa,qc.slerp(atTesta,.75));
    }
  }
  if(tt>=D)return;
  const quanto=(atto.kind==='polso'?K.corta:1)*peso;
  // La palla ha lo stesso diametro per tutti. Un braccio più corto trova
  // spazio dietro la testa arretrando il polso, con la stessa rotazione di busto.
  const apertura=K===CARICA_VISTA?Math.max(1,1/scalaStatura(R.profiloVoluto)):1;
  const u=tt<0?clamp(atto.t/Math.max(.05,atto.wind-(atto.arrestoCarica||0))):1;
  atAvanti.set(p.fx,0,p.fz);if(!(atAvanti.lengthSq()>1e-6))return;atAvanti.normalize();atAsse.set(-atAvanti.z,0,atAvanti.x);
  // IL CORPO: anche e busto si aprono di fianco alla porta mentre la palla va indietro; nella frusta tornano di fronte prima del braccio
  const corpo=quanto*(tt<0?ease(u):1-ease(tt/(D*K.torna)));
  if(corpo>1e-4){
    O.testa.getWorldQuaternion(atTesta);
    O.bacino.getWorldQuaternion(qc);mondo(O.bacino,qc.premultiply(qd.setFromAxisAngle(up,-lato*K.bacino*corpo)));
    tronco.getWorldQuaternion(qc);
    mondo(tronco,qc.premultiply(qd.setFromAxisAngle(up,-lato*K.tronco*corpo)).premultiply(qd.setFromAxisAngle(atAsse,K.pende*corpo)).premultiply(qd.setFromAxisAngle(atAvanti,lato*K.fianco*corpo)));
    O.testa.getWorldQuaternion(qc);mondo(O.testa,qc.slerp(atTesta,K.testa));
    braccioLibero(C,p,T.manoS,K.libero*corpo);
  }
  // IL BRACCIO: nel primo tratto della frusta lascia il posto a staccoBraccio, che parte dalla mano com'è qui
  const cede=tt<0?0:tt/(D*STACCO_TIRO.ingresso);
  if(cede>=1)return;
  const brac=O['brac'+L],avam=O['avam'+L],mano=O['mano'+L],polso=s.polsi?.[L];
  brac.getWorldPosition(atS);avam.getWorldPosition(atE);mano.getWorldPosition(atH);mano.getWorldQuaternion(atMano);
  const L1=atS.distanceTo(atE),L2=atE.distanceTo(atH),Lf=L1+L2;
  if(atto.miraTiroZ!=null&&p.team)caF.set(12.5*p.team.dir-atS.x,0,atto.miraTiroZ-atS.z).normalize();else caF.copy(atAvanti);
  atR.set(-caF.z,0,caF.x).multiplyScalar(lato);
  const A=s.carica;
  if(!A.P0){
    atV.copy(atH).sub(atS);A.P0=[atV.dot(caF)/Lf,atV.y/Lf,atV.dot(atR)/Lf];
    // da che parte sta il gomito all'inizio: da lì passa a quella della carica, senza saltarci
    atP.copy(atE).sub(atS);atV.normalize();atP.addScaledVector(atV,-atP.dot(atV));
    if(atP.length()>.03){atP.normalize();A.polo=[atP.dot(caF),atP.y,atP.dot(atR)];}else A.polo=K.gomito;
    // e dove guarda il palmo che tiene la palla
    if(polso){atN.copy(polso.normale).applyQuaternion(atMano);A.guarda=[atN.dot(caF),atN.y,atN.dot(atR)];}
  }
  // una curva sola dalla mano com'era, per «apre», fino a «dietro»: parte e arriva da ferma
  const k=ease(u),v=1-k,m=K.meta,B=q=>A.P0[q]+(K.dietro[q]*(q===0?apertura:1)-A.P0[q])*quanto;
  for(let q=0;q<3;q++){const a0=A.P0[q],a2=B(q),via=a0+(K.apre[q]-a0)*quanto,a1=(via-(1-m)*(1-m)*a0-m*m*a2)/(2*m*(1-m));caPunto[q]=v*v*a0+2*v*k*a1+k*k*a2;}
  atH.copy(atS).addScaledVector(caF,caPunto[0]*Lf).addScaledVector(atR,caPunto[2]*Lf);atH.y+=caPunto[1]*Lf;
  atV.copy(atH).sub(atS);const d=Math.max(1e-4,Math.min(atV.length(),Lf*.97));atV.normalize();atH.copy(atS).addScaledVector(atV,d);
  const lungo=(L1*L1-L2*L2+d*d)/(2*d),alto=Math.sqrt(Math.max(0,L1*L1-lungo*lungo));
  const kp=ease(u/.45),polo=q=>A.polo[q]+(K.gomito[q]-A.polo[q])*kp;
  atP.set(0,0,0).addScaledVector(caF,polo(0)).addScaledVector(atR,polo(2));atP.y+=polo(1);
  atP.addScaledVector(atV,-atP.dot(atV));if(atP.lengthSq()<1e-8)atP.set(0,-1,0).addScaledVector(atV,atV.y);atP.normalize();
  atW.copy(atS).addScaledVector(atV,lungo).addScaledVector(atP,alto);
  atQ1.copy(brac.quaternion);atQ2.copy(avam.quaternion);atQ3.copy(mano.quaternion);
  atE.sub(atS).normalize();atV.copy(atW).sub(atS).normalize();
  brac.getWorldQuaternion(qc);mondo(brac,qc.premultiply(qd.setFromUnitVectors(atE,atV)));
  avam.getWorldPosition(atE);mano.getWorldPosition(atV).sub(atE).normalize();atW.copy(atH).sub(atE).normalize();
  avam.getWorldQuaternion(qc);mondo(avam,qc.premultiply(qd.setFromUnitVectors(atV,atW)));
  if(polso&&tt<0){
    // il palmo resta sotto la palla (dita indietro) mentre il braccio va dietro
    mano.quaternion.copy(polso.neutra).multiply(qd.setFromAxisAngle(polso.asse,K.polso));
    const km=ease(u/K.gira),guarda=q=>A.guarda[q]+(K.palmo[q]-A.guarda[q])*km;
    atD.set(0,0,0).addScaledVector(caF,guarda(0)).addScaledVector(atR,guarda(2));atD.y+=guarda(1);
    mano.getWorldQuaternion(atQ4);atN.copy(polso.normale).applyQuaternion(atQ4);
    atN.addScaledVector(atW,-atN.dot(atW));atD.addScaledVector(atW,-atD.dot(atW));
    // con l'avambraccio quasi verticale il verso è incerto (forte): il giro arriva a poco a poco, non tutto in un fotogramma
    const forte=clamp((atD.length()-.25)/.35);let giro=0;
    if(forte>0&&atN.lengthSq()>1e-6){atN.normalize();atD.normalize();giro=Math.atan2(atV.crossVectors(atN,atD).dot(atW),atN.dot(atD))*forte;}
    A.ruota=A.ruota===undefined?giro:A.ruota+(giro-A.ruota)*(1-Math.exp(-(u-A.uPrima)/K.ritardo));A.uPrima=u;
    avam.getWorldQuaternion(qc);mondo(avam,qc.premultiply(qd.setFromAxisAngle(atW,A.ruota)));
  }
  const entra=ease(u/K.entra)*peso;
  if(entra<1){brac.quaternion.copy(qa.copy(atQ1).slerp(brac.quaternion,entra));avam.quaternion.copy(qa.copy(atQ2).slerp(avam.quaternion,entra));}
  if(tt<0){const e=ease(u/K.gira)*peso;if(e<1)mano.quaternion.copy(qa.copy(atQ3).slerp(mano.quaternion,e));}
  if(tt<0){
    // quanto palmo e avambraccio sono girati rispetto alla ripresa: nella frusta tornano a poco a poco (sciogliCarica)
    mano.getWorldQuaternion(A.palmo||(A.palmo=new THREE.Quaternion())).multiply(qd.copy(atMano).invert());
    A.giro=giroAvambraccio(avam,atQ2,atW);
  }else mondo(mano,atMano);
}
// di quanto l'avambraccio è girato su se stesso rispetto a come lo teneva la ripresa (`prima`, locale), portata sulla stessa direzione
const gaQ=new THREE.Quaternion(),gaP=new THREE.Quaternion(),gaV=new THREE.Vector3();
function giroAvambraccio(avam,prima,asse){
  avam.getWorldQuaternion(gaQ);avam.parent.getWorldQuaternion(gaP).multiply(prima);
  // rotazione fra le due nel mondo, e la sua parte attorno all'asse dell'avambraccio
  gaQ.multiply(gaP.invert());const d=gaV.set(gaQ.x,gaQ.y,gaQ.z).dot(asse),g=2*Math.atan2(d,gaQ.w);
  return Math.atan2(Math.sin(g),Math.cos(g));
}
// Nella frusta il braccio segue staccoBraccio; il palmo e l'avambraccio, girati sotto la palla nella carica, tornano a quelli della ripresa entro
// `scioglie` della frusta: prima giravano tutti nel primo fotogramma
function sciogliCarica(C,p,T,s){
  const A=s.carica,atto=p.act;if(!A?.palmo||!atto)return;
  const D=atto.frusta||.175,tt=tempoFrustaVista(atto);if(tt<0)return;
  const w=1-ease(tt/(D*CARICA_VISTA.scioglie));if(w<1e-4)return;
  const L=T.manoS?'S':'D',avam=C.ossa['avam'+L],mano=C.ossa['mano'+L];
  mano.getWorldQuaternion(atQ4);
  avam.getWorldPosition(atE);mano.getWorldPosition(atW).sub(atE).normalize();
  avam.getWorldQuaternion(qc);mondo(avam,qc.premultiply(qd.setFromAxisAngle(atW,A.giro*w)));
  mondo(mano,atQ4.premultiply(qd.identity().slerp(A.palmo,w)));
}
function abbassaEstremo(osso,figlio,y){
  osso.getWorldPosition(a);figlio.getWorldPosition(b);if(b.y<=y)return false;
  const L=a.distanceTo(b),old=b.sub(a).normalize(),dy=Math.max(-1,Math.min(1,(y-a.y)/L)),h=Math.hypot(old.x,old.z);
  if(h<1e-6)c.set(0,-1,0);else c.set(old.x*Math.sqrt(1-dy*dy)/h,dy,old.z*Math.sqrt(1-dy*dy)/h);
  qd.setFromUnitVectors(old,c);osso.getWorldQuaternion(qc).premultiply(qd);mondo(osso,qc);return true;
}
const visuali={hip:'bacino',head:'testa',sR:'bracD',sL:'bracS',eR:'avamD',eL:'avamS',hR:'manoD',hL:'manoS',kR:'gambaD',kL:'gambaS',fR:'piedeD',fL:'piedeS'};
function giuntiDisegnati(R,C,J){
  const O=C.ossa;
  // Indicatori, scie e replay seguono il modello realmente disegnato, senza
  // modificare J o ballW, che restano le giunture del motore.
  for(const [key,osso]of Object.entries(visuali)){O[osso].getWorldPosition(a);R.g.worldToLocal(a);J[key][0]=a.x;J[key][1]=a.y;J[key][2]=a.z;}
  C.schiena.at(-1).getWorldPosition(a);R.g.worldToLocal(a);J.chest[0]=a.x;J.chest[1]=a.y;J.chest[2]=a.z;
}
// MANO NELLA FINTA (v0.87, mano-finta.js): con la palla caricata dietro la testa (tenuta del giocatore e sue finte, carica del tiro)
// il palmo della posa registrata si corregge verso quello del disegno del computer: al cielo dietro la testa («vassoio»), in avanti
// sopra, in giù davanti con la palla attaccata. Ruota solo l'osso della mano (le dita, figlie, lo seguono); la palla disegnata si
// rimette sul palmo in pose.js. Il peso entra ed esce in circa 0,05 s, anche al rilascio del tiro.
const palmoAttuale=new THREE.Vector3(),palmoVoluto=new THREE.Vector3();
function correggiPalmo(C,p,T,peso,finta){
  if(T.fintaPolsoTeso)return;
  const lato=T.manoS?'S':'D',presa=C.prese?.[lato],normale=C.normaliPrese?.[lato],mano=T.manoS?C.ossa.manoS:C.ossa.manoD;
  if(!presa||!normale||!mano||!C.ossa.testa)return;
  presa.getWorldPosition(a);C.ossa.testa.getWorldPosition(b);
  const avanzamento=((a.x-b.x)*p.fx+(a.z-b.z)*p.fz)/VIS;
  const n=palmoFinta(avanzamento).n,z=T.manoS?-1:1;
  palmoVoluto.set(n[0]*p.fx-n[2]*z*p.fz,n[1],n[0]*p.fz+n[2]*z*p.fx).normalize();
  presa.getWorldQuaternion(qc);palmoAttuale.copy(normale).applyQuaternion(qc).normalize();
  qd.setFromUnitVectors(palmoAttuale,palmoVoluto);qb.identity().slerp(qd,peso);
  mano.getWorldQuaternion(qc).premultiply(qb);
  // In una tenuta il riparto anatomico viene applicato una sola volta, dopo
  // il limite del braccio. Il tiro diretto lo applica già su questa posa.
  if(finta)mondo(mano,qc);
  else orientaPolso(C,lato,qc);
}
function rotazioneRegistrata(n,s,manoS,out){
  out.copy(s.pose[manoS?n.mirror:n.index]);if(manoS)out.set(-out.x,-out.y,out.z,out.w);
  return out.multiply(n.tail).premultiply(qg);
}
export function applicaTiroRegistrato(R,p,T,J,memoria,dt){
  const C=R.corpo,s=C?.tiroRegistrato;if(!s)return false;
  // v1.57: dt arriva già con l'orologio del gesto (pose.js dtG); passoGesto serve a leggere gli istanti della partita
  const passoGesto=orologio(p);
  const reset=s.uid!==p.uid||s.numero!==p.num||s.scheda!==p.scheda||s.ultimaPartita!==null&&(memoria.gameTime<s.ultimaPartita||memoria.gameTime-s.ultimaPartita>.25);
  // v1.49: anche il peso d'uscita (daPeso) si azzera. Prima, dopo un rigore tirato da chi aveva già tirato in azione, a fine gesto
  // tornava per 0,12 s l'inizio della ripresa registrata, con il busto girato fino a 126°.
  if(reset||T.gestoRigore){s.peso=s.eta=s.daPeso=0;s.attivo=false;s.flight=null;s.tempo=dati.source.start;s.velocita=0;s.ingressoTenuta=s.precedenteValida=false;s.pesoPalmo=0;s.protezioneTiro=0;s.eraFinta=false;s.caricava=false;s.tenutaFinta=false;s.uscita=s.scarico=s.tiroFrontale=null;s.ingressoPrima=false;}
  s.uid=p.uid;s.numero=p.num;s.scheda=p.scheda;s.ultimaPartita=memoria.gameTime;
  if(T.gestoRigore)return false;
  const kind=p.act?.kind||(p.charging?'shot':null),atto=p.act;
  // Durante l'attesa tra due accenni il disegno conserva la mano caricata.
  const gestoFinta=memoria.gesto?.kind==='fake'?memoria.gesto:atto?.kind==='fake'?atto:null;
  const finta=!!(gestoFinta&&p.charging&&memoria.hold);
  // Anche il rilascio diretto da una tenuta ha un polso già orientato. La
  // frusta deve partire da quella posa prima di raggiungere la clip del tiro.
  const polsoCaricato=kind==='polso'&&!!atto&&eTiroCaricato(p,atto);      // v2.26: anche il tocco di TIRO passa dalla ripresa, con la carica corta
  const rilascioTenuta=s.caricava&&!p.charging&&(kind==='shot'||kind==='torsione'||polsoCaricato);
  // La tenuta umana usa Plask e il passaggio usa la posa procedurale già
  // calcolata in muoviCorpo. Un solo raccordo, dall'ultimo disegno fino alla
  // frusta del nuovo gesto, evita che la dissolvenza della clip (0,12 s)
  // tronchi il gesto a metà. Il pallone segue sempre la presa del modello.
  if(s.attivo&&s.caricava&&memoria.hold&&kind==='pass'&&s.precedenteValida){
    s.scarico=atto;s.bacinoInizioTiro.copy(s.bacinoPrecedente);
    for(const n of s.nodi)n.inizio.copy(n.ultima);
    s.peso=s.daPeso=0;s.attivo=s.caricava=s.eraFinta=s.tenutaFinta=false;s.uscita=null;
  }
  if(s.scarico&&s.scarico===atto&&memoria.hold&&!atto.done){
    const durata=Math.min(.18,atto.wind+atto.frusta);
    const k=ease(atto.t/durata);
    if(k<1){
      for(const n of s.nodi)n.osso.quaternion.slerp(n.inizio,1-k);
      C.ossa.bacino.position.lerp(s.bacinoInizioTiro,1-k);
      giuntiDisegnati(R,C,J);s.bacinoPrecedente.copy(C.ossa.bacino.position);
      ricordaPosa(s,true);return true;
    }
  }
  s.scarico=null;
  if((s.eraFinta||rilascioTenuta)&&!gestoFinta&&atto&&s.precedenteValida){
    s.uscita=atto;
    s.ancoraUscita=true;
    s.bacinoInizioTiro.copy(s.bacinoPrecedente);
    // dopo un alza e tira tenuto si riparte dalla posa di prima delle sue rotazioni: alzaTira le rimette, e due volte farebbero un salto
    for(const n of s.nodi)if(n.uscitaFinta)n.uscitaFinta.copy(s.alza&&n.primaAlza?n.primaAlza:n.ultima);
  }
  if(s.uscita!==atto)s.uscita=null;
  if(finta&&!s.tenutaFinta)s.inizioFinta=memoria.gameTime-gestoFinta.t/passoGesto;
  s.tenutaFinta=finta;
  s.caricava=!!(p.charging&&memoria.hold);
  s.eraFinta=!!gestoFinta;
  const attivo=((kind==='shot'||kind==='torsione'||polsoCaricato)&&(p.charging||atto&&(atto.wind>=.06||memoria.caricaIngresso>.4))||finta)&&!p.isGK;
  if(attivo){
    if(!s.attivo){
      s.eta=0;s.ingressoPrima=atto?.primaIntenzione==='sopraSpalla';
      s.ingressoTenuta=!!(p.charging&&memoria.hold&&!tenutaAlzaTira(p,T))||s.ingressoPrima;      // (v2.38: l'alza e tira tenuto entra come quello del computer, a busto dritto)
      if(s.ingressoTenuta)for(const n of s.nodi)n.inizio.copy(s.precedenteValida?n.ultima:n.osso.quaternion);
      // v1.09: spalle della posa protetta all'inizio del tiro diretto, prima della posa registrata (nella tenuta di TIRO il raccordo
      // parte già dalla posa in acqua, n.inizio)
      const P0=!s.ingressoTenuta&&memoria.hold&&atto?memoria.protezioneGesto||0:0;
      s.protezioneTiro=Math.min(1,Math.abs(P0)/PROTEZIONE_TIRO.piena);s.attoProtetto=atto;
      if(s.protezioneTiro>0)s.spalleInizio=lineaSpalle(R,C);
    }
    // v1.06: nel tiro diretto la posa caricata entra in tutta la carica del gioco (da 0,10 a 0,30 s; prima sempre 0,10 s)
    s.eta+=Math.max(0,dt);s.peso=ease(s.eta/(s.ingressoTenuta&&!s.ingressoPrima?FINTA_MOVIMENTO.ingresso:eAlzaTira(p,atto)||tenutaAlzaTira(p,T)?.30:Math.min(.30,Math.max(.10,atto?.wind||0))));
    // v2.26: lasciando TIRO presto (il tocco) la ripresa entra insieme alla carica, che comincia lì
    if(s.ingressoTenuta&&!p.charging&&atto&&eTiroCaricato(p,atto))s.peso=Math.max(s.peso,ease(atto.t/(atto.wind+atto.frusta*.3)));
    const precedente=s.tempo;
    // La finta parte e torna alla medesima carica: il corpo non passa più da
    // Plask al procedurale e viceversa due volte per ciclo.
    if(p.charging&&memoria.hold){s.flight=null;s.tempo=dati.source.loadEnd;}
    else s.tempo=Math.max(dati.source.start,Math.min(dati.source.end,tempoDelGesto(s,p)));
    if(dt>0)s.velocita=(s.tempo-precedente)/dt;
  }else{
    if(s.attivo){
      s.eta=0;s.daPeso=s.peso;
      if(s.ingressoTenuta||s.tiroFrontale)for(const n of s.nodi)n.inizio.copy(n.ultima);
      if(s.tiroFrontale)s.bacinoInizioTiro.copy(s.bacinoPrecedente);
    }
    s.eta+=Math.max(0,dt);s.peso=(s.daPeso||0)*(1-ease(s.eta/(s.esceAlza?ALZA_TIRA_VISTA.rialza:.12)));s.flight=null;
  }
  s.attivo=attivo;const peso=s.peso*(1-ease(T.oriz||0));
  if(!attivo&&!atto&&s.tiroFrontale&&peso>=1e-6){
    // Uscire dal gesto interpolando le ossa locali dell'ultimo disegno.
    // Una dissolvenza delle rotazioni assolute, su genitori già interpolati,
    // poteva far scattare le spalle dalla parte opposta nell'ultimo tratto.
    const residuo=1-ease(s.eta/(s.esceAlza?ALZA_TIRA_VISTA.rialza:.12));
    for(const n of s.nodi)n.osso.quaternion.slerp(n.inizio,residuo);
    C.ossa.bacino.position.lerp(s.bacinoInizioTiro,residuo);
    giuntiDisegnati(R,C,J);return true;
  }
  if(peso<1e-6){
    s.tiroFrontale=null;
    staccoBraccio(R,p,T,s);
    accompagnaBraccio(R,p,T,s,memoria,dt);
    indirizzaRilascio(C,p,T,memoria);
    s.bacinoPrecedente.copy(C.ossa.bacino.position);
    ricordaPosa(s,!!memoria.hold||T.preparaAlVolo);return false;
  }
  // L'IK ha già animato spalla, gomito e polso. Il raccordo serve solo a
  // raggiungere la prima preparazione, poi seguiamo il gesto anche al ritorno.
  const lato=T.manoS?-1:1;
  const ampiezza=finta?ease((memoria.gameTime-s.inizioFinta)*passoGesto/Math.max(.24,gestoFinta.wind)):0;
  if(finta)for(const n of s.nodi)if(n.latoFinta===lato)n.osso.getWorldQuaternion(n.mondoFinta);
  campionaPosaRegistrata(s.tempo,s.pose);R.g.getWorldQuaternion(qg);
  if(finta){
    const mano=T.manoS?s.manoFintaS:s.manoFintaD;
    rotazioneRegistrata(mano,s,T.manoS,qb);
    s.deltaMano.copy(qb).slerp(mano.mondoFinta,ampiezza).multiply(qb.invert());
  }
  for(const n of s.nodi){
    rotazioneRegistrata(n,s,T.manoS,qa);
    if(finta&&n.latoFinta===lato)qa.slerp(n.mondoFinta,ampiezza);
    // Le dita seguono la mano mantenendo la presa della clip, senza ruotare
    // in senso opposto quando cambia l'orientamento del polso.
    if(finta&&n.latoMano===lato)qa.premultiply(s.deltaMano);
    n.obiettivo.copy(qa);
  }
  for(const n of s.nodi){
    if(s.ingressoTenuta){
      if(attivo){
        // Un solo raccordo dalla posa realmente in acqua. Le rotazioni locali
        // mantengono dita, mano e catene parentali solidali durante l'ingresso.
        if(n.padre>=0)qp.copy(s.nodi[n.padre].obiettivo);else n.osso.parent.getWorldQuaternion(qp);
        qa.copy(n.obiettivo).premultiply(qp.invert()).normalize();
      }else qa.copy(n.osso.quaternion);
      n.osso.quaternion.slerpQuaternions(n.inizio,qa,attivo?peso:ease(s.eta/.12));
    }else{
      n.osso.parent.getWorldQuaternion(qp).invert();qa.copy(n.obiettivo).premultiply(qp).normalize();n.osso.quaternion.slerp(qa,peso);
    }
  }
  if(finta&&C.schiena.length){
    const busto=C.schiena[0];
    busto.getWorldQuaternion(qc);qd.setFromAxisAngle(up,(T.fintaTorace||0)*ampiezza*peso);
    qc.premultiply(qd);
    if(T.fintaPendenza)qc.premultiply(qd.setFromAxisAngle(b.set(p.fz,0,-p.fx),T.fintaPendenza*ampiezza*peso));
    mondo(busto,qc);
  }
  {const carica=p.charging&&memoria.hold||atto&&!atto.done&&atto.t<atto.wind;
    s.pesoPalmo=(s.pesoPalmo||0)+((carica?MANO_FINTA.plask:0)-(s.pesoPalmo||0))*(1-Math.exp(-Math.max(0,dt)/.05));
    if(s.pesoPalmo>1e-3)correggiPalmo(C,p,T,s.pesoPalmo*peso,!!gestoFinta);}
  // v0.90: in acqua il caricamento lo fanno spalle e busto, le anche restano quasi ferme sulla bicicletta. Il bacino (e con lui le
  // gambe) tiene solo PLASK_ANCHE.quota della sua rotazione attorno alla verticale; la schiena resta dov'era nel mondo, quindi spalle,
  // braccio e palla restano quelli della posa e il busto si torce sopra le anche. Solo disegno.
  // s.giroAnche: la rotazione tolta (le gambe seguono il bacino: tests/tiro-registrato.mjs la usa per i piedi).
  {const Os=C.ossa;s.giroAnche=0;
    if(C.schiena.length&&Os.cosciaS&&Os.cosciaD){
      Os.cosciaS.getWorldPosition(a);Os.cosciaD.getWorldPosition(b);R.g.worldToLocal(a);R.g.worldToLocal(b);
      const delta=-Math.atan2(b.x-a.x,b.z-a.z)*(1-PLASK_ANCHE.quota);
      if(Math.abs(delta)>1e-4){
        s.giroAnche=delta;C.schiena[0].getWorldQuaternion(qf);
        Os.bacino.getWorldQuaternion(qc);qd.setFromAxisAngle(up,delta);mondo(Os.bacino,qc.premultiply(qd));
        mondo(C.schiena[0],qf);
      }
    }}
  // v1.09 (PROTEZIONE_TIRO): la schiena gira attorno alla verticale quanto manca alle spalle per restare sulla strada tra la posa protetta
  // e quella registrata; prima la posa registrata le girava tutte nel suo ingresso (0,10-0,12 s nel tiro rapido del computer, fino a
  // 1.600°/s). Bacino e gambe restano quelli della posa.
  if(s.protezioneTiro>0&&atto&&atto===s.attoProtetto&&C.schiena.length){
    const k=s.protezioneTiro*restoProtezioneVista(atto);
    if(k>1e-4){const d=s.spalleInizio-lineaSpalle(R,C);qd.setFromAxisAngle(up,-k*Math.atan2(Math.sin(d),Math.cos(d)));
      C.schiena[0].getWorldQuaternion(qc);mondo(C.schiena[0],qc.premultiply(qd));}
  }
  // Rilasciare al culmine o a metà ritorno avvia la frusta dalla posa
  // effettivamente vista. Il raccordo si esaurisce entro il lancio fisico.
  if(s.uscita){
    const durata=Math.min(.18,atto.wind+atto.frusta);
    const k=ease(atto.t/Math.max(.01,durata));
    if(k<1){
      for(const n of s.nodi)if(n.uscitaFinta){
        // Un solo arco verso il tiro. Ricalcolarlo a ogni fotogramma può
        // invertire il verso del polso mentre il bersaglio supera mezzo giro.
        if(s.ancoraUscita)n.uscitaFinta.multiply(qb.copy(n.osso.quaternion).invert());
        n.osso.quaternion.premultiply(qb.identity().slerp(n.uscitaFinta,1-k));
      }
      s.ancoraUscita=false;
    }else s.uscita=null;
  }
  if(atto?.primaIntenzione==='sopraSpalla'&&attivo&&C.schiena.length)caricaFionda(R,C,p,T.manoS,atto);
  else if(atto?.costume>0&&attivo&&C.schiena.length&&!eTiroCaricato(p,atto))caricaFionda(R,C,p,T.manoS,atto,COSTUME_VISTA,atto.costume*pesoCostume(atto));
  // (senza gesto T.costume vale solo per l'alza e tira tenuto da chi gioca: stesso braccio libero, così al rilascio non scatta)
  // la posa da cui ripartire al rilascio è quella di prima del braccio libero: il gesto lo rimette, e due volte farebbe un salto (come per alzaTira)
  s.primaAlzaPresa=!atto&&T.costume>0&&attivo;
  if(s.primaAlzaPresa)for(const n of s.nodi)if(n.uscitaFinta)(n.primaAlza||(n.primaAlza=new THREE.Quaternion())).copy(n.osso.quaternion);
  if(T.costume>0&&attivo)braccioLibero(C,p,T.manoS,T.costume*(!atto||atto.alzaTira?ALZA_TIRA_VISTA.libero+(1-ALZA_TIRA_VISTA.libero)*(atto?spazioAlza(atto):T.alzaSpazio??1):1));
  // v1.49: anche la torsione (prima solo il tiro normale) scarica la carica fino a trovarsi di fronte alla porta e non gira oltre
  if(atto?.kind==='shot'||atto?.kind==='torsione'||polsoCaricato)s.tiroFrontale=atto;
  else if(attivo||atto||reset)s.tiroFrontale=null;
  if(s.tiroFrontale&&C.schiena.length){
    const tiro=s.tiroFrontale;
    chiusuraFrontale(R,C,T.manoS,tiro.frusta,tempoFrustaVista(tiro));
  }
  // La radice della registrazione non muove il giocatore. Si adatta la quota
  // alla vasca, mantenendo la forma e la coordinazione della posa completa.
  const O=C.ossa,pv=O.bacino.position;pv.set(0,0,0);
  O.bracD.getWorldPosition(a);O.bracS.getWorldPosition(b);a.add(b).multiplyScalar(.5);C.radice.worldToLocal(a);
  pv.set(-(J.sL[2]+J.sR[2])/2/C.scala-a.x,(J.sL[1]+J.sR[1])/2/C.scala-a.y,(J.sL[0]+J.sR[0])/2/C.scala-a.z);
  O.bacino.getWorldPosition(a);const max=limiteBacinoTiro(T);
  if(a.y>max){a.y=max;O.bacino.parent.worldToLocal(a);pv.copy(a);}
  if(s.uscita)pv.lerp(s.bacinoInizioTiro,1-ease(atto.t/Math.max(.01,Math.min(.18,atto.wind+atto.frusta))));
  s.bacinoPrecedente.copy(pv);
  if(!alzaTira(R,p,T,s)){if(atto&&!atto.done)s.esceAlza=false;caricaTiro(R,p,T,s);}
  staccoBraccio(R,p,T,s);
  if(s.carica)sciogliCarica(C,p,T,s);
  accompagnaBraccio(R,p,T,s,memoria,dt);
  indirizzaRilascio(C,p,T,memoria);
  if(s.alza||s.carica){const l=T.manoS?'S':'D';polsoGuida(O['avam'+l],O['mano'+l],!T.manoS);}
  for(const [thigh,knee,foot,toe,fq,tq]of [[O.cosciaD,O.gambaD,O.piedeD,O.puntaD,s.footD,s.toeD],[O.cosciaS,O.gambaS,O.piedeS,O.puntaS,s.footS,s.toeS]]){
    foot.getWorldQuaternion(fq);toe.getWorldQuaternion(tq);
    const c1=abbassaEstremo(thigh,knee,-.10),c2=abbassaEstremo(knee,foot,-.12);
    if(c1||c2){s.correzioniGambe++;mondo(foot,fq);mondo(toe,tq);}
  }
  giuntiDisegnati(R,C,J);
  ricordaPosa(s,!!memoria.hold||attivo||peso>0);
  return true;
}
