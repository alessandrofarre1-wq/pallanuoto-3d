// Pose Plask sul modello esistente; ingresso della tenuta dalla posa in acqua.
// Nessuna mesh o peso modificati.
import * as THREE from 'three';
import dati from './dati/tiro-plask-01.js';
import { passoGesto as orologio } from '../ritmo.js';
import { FINTA_MOVIMENTO } from '../finta-movimento.js';
import { VIS } from '../scala-grafica.js';
import { MANO_FINTA, palmoFinta } from './mano-finta.js';
import { restoProtezioneVista, tempoFrustaVista } from './gesto-vista.js';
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
export const limiteBacinoTiro=(T,alto=-0.16)=>-0.22+(alto+0.22)*clamp(T.alzataTiro||0)+COSTUME_VISTA.quota*clamp(T.costume||0);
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
  if(!memoria.hold){s.latoPrecedente=null;s.manoAvanti=null;return;}
  const lato=T.manoS?'S':'D';
  // Nel breve intervallo fra due finte il computer ha già concluso l'atto
  // fisico, ma mostra ancora la presa carica nella posa disegnata.
  const polsoInAttesa=T.miraFintaX!=null&&memoria.gesto?.kind==='fake';
  // v2.10: finita una variante presa dai video (T.fintaVelocita), nell'attesa il braccio raggiunge la posa di carica con la stessa velocità del gesto,
  // invece di saltarci nel primo fotogramma (nelle finte di sempre resta com'era)
  const dopoVariante=T.fintaVelocita>0&&memoria.gesto?.kind==='fake'&&!p.act&&!p.charging;
  const limita=s.precedenteValida&&s.latoPrecedente===lato&&(p.charging||p.act?.kind==='fake'||polsoInAttesa||dopoVariante);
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
  for(const n of braccio){
    const pronazione=guida&&T.miraFintaX!=null&&T.fintaPolsoTeso&&s.polsi[lato]&&n===braccio[1];
    if(pronazione)avambraccioVersoPorta(n.osso,braccio[2].osso,s.polsi[lato],T);
    n.osso.getWorldQuaternion(qc);
    const locale=qb.copy(qg).invert().multiply(qc);
    if(limita){
      // Il braccio arriva alla tempia prima di completare il giro del polso.
      const polso=n.osso===R.corpo.ossa['mano'+lato];
      const passo=Math.max(0,dt)*(guida&&!polso&&!pronazione?velocitaBraccio:velocitaPolso);
      if(guida&&polso&&orientaPresa(R,p,T,s,n,locale,dt,passo,memoria.gesto?.kind==='fake'||p.act?.kind==='fake'))continue;
      if(n.direzionePrecedente.angleTo(locale)>passo){
        n.direzionePrecedente.rotateTowards(locale,passo);
        mondo(n.osso,qc.copy(qg).multiply(n.direzionePrecedente));
        continue;
      }
    }
    n.direzionePrecedente.copy(locale);
  }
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
function mondo(osso,q){osso.parent.getWorldQuaternion(qp).invert();osso.quaternion.copy(qe.copy(qp).multiply(q)).normalize();}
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
  const rilascioTenuta=s.caricava&&!p.charging&&(kind==='shot'||kind==='torsione');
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
    for(const n of s.nodi)if(n.uscitaFinta)n.uscitaFinta.copy(n.ultima);
  }
  if(s.uscita!==atto)s.uscita=null;
  if(finta&&!s.tenutaFinta)s.inizioFinta=memoria.gameTime-gestoFinta.t/passoGesto;
  s.tenutaFinta=finta;
  s.caricava=!!(p.charging&&memoria.hold);
  s.eraFinta=!!gestoFinta;
  const attivo=((kind==='shot'||kind==='torsione')&&(p.charging||atto&&(atto.wind>=.06||memoria.caricaIngresso>.4))||finta)&&!p.isGK;
  if(attivo){
    if(!s.attivo){
      s.eta=0;s.ingressoPrima=atto?.primaIntenzione==='sopraSpalla';
      s.ingressoTenuta=!!(p.charging&&memoria.hold)||s.ingressoPrima;
      if(s.ingressoTenuta)for(const n of s.nodi)n.inizio.copy(s.precedenteValida?n.ultima:n.osso.quaternion);
      // v1.09: spalle della posa protetta all'inizio del tiro diretto, prima della posa registrata (nella tenuta di TIRO il raccordo
      // parte già dalla posa in acqua, n.inizio)
      const P0=!s.ingressoTenuta&&memoria.hold&&atto?memoria.protezioneGesto||0:0;
      s.protezioneTiro=Math.min(1,Math.abs(P0)/PROTEZIONE_TIRO.piena);s.attoProtetto=atto;
      if(s.protezioneTiro>0)s.spalleInizio=lineaSpalle(R,C);
    }
    // v1.06: nel tiro diretto la posa caricata entra in tutta la carica del gioco (da 0,10 a 0,30 s; prima sempre 0,10 s)
    s.eta+=Math.max(0,dt);s.peso=ease(s.eta/(s.ingressoTenuta&&!s.ingressoPrima?FINTA_MOVIMENTO.ingresso:Math.min(.30,Math.max(.10,atto?.wind||0))));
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
    s.eta+=Math.max(0,dt);s.peso=(s.daPeso||0)*(1-ease(s.eta/.12));s.flight=null;
  }
  s.attivo=attivo;const peso=s.peso*(1-ease(T.oriz||0));
  if(!attivo&&!atto&&s.tiroFrontale&&peso>=1e-6){
    // Uscire dal gesto interpolando le ossa locali dell'ultimo disegno.
    // Una dissolvenza delle rotazioni assolute, su genitori già interpolati,
    // poteva far scattare le spalle dalla parte opposta nell'ultimo tratto.
    const residuo=1-ease(s.eta/.12);
    for(const n of s.nodi)n.osso.quaternion.slerp(n.inizio,residuo);
    C.ossa.bacino.position.lerp(s.bacinoInizioTiro,residuo);
    giuntiDisegnati(R,C,J);return true;
  }
  if(peso<1e-6){
    s.tiroFrontale=null;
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
  else if(atto?.costume>0&&attivo&&C.schiena.length)caricaFionda(R,C,p,T.manoS,atto,COSTUME_VISTA,atto.costume*pesoCostume(atto));
  if(T.costume>0&&attivo)braccioLibero(C,p,T.manoS,T.costume);
  // v1.49: anche la torsione (prima solo il tiro normale) scarica la carica fino a trovarsi di fronte alla porta e non gira oltre
  if(atto?.kind==='shot'||atto?.kind==='torsione')s.tiroFrontale=atto;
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
  accompagnaBraccio(R,p,T,s,memoria,dt);
  indirizzaRilascio(C,p,T,memoria);
  for(const [thigh,knee,foot,toe,fq,tq]of [[O.cosciaD,O.gambaD,O.piedeD,O.puntaD,s.footD,s.toeD],[O.cosciaS,O.gambaS,O.piedeS,O.puntaS,s.footS,s.toeS]]){
    foot.getWorldQuaternion(fq);toe.getWorldQuaternion(tq);
    const c1=abbassaEstremo(thigh,knee,-.10),c2=abbassaEstremo(knee,foot,-.12);
    if(c1||c2){s.correzioniGambe++;mondo(foot,fq);mondo(toe,tq);}
  }
  giuntiDisegnati(R,C,J);
  ricordaPosa(s,!!memoria.hold||attivo||peso>0);
  return true;
}
