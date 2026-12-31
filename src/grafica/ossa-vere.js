// LE OSSA VERE (v2.85). Ale, 31/12, davanti a una spalla strizzata e a un braccio «a fettuccina»: «Una spalla invece è attaccata al resto del corpo»; poi,
// sul braccio rifatto: «Sembra uno straccio strizzato»; e: «fallo per tutte le ossa, così evitiamo che tutte le parti del corpo si muovano in modo innaturale e
// che il corpo si deformi». La pelle (pelle-atleta.js) segue le ossa: se un osso è girato su se stesso più di quanto può quello di una persona, nessuna pelle
// lo fa sembrare un braccio. Misurato in partita: l'omero finiva girato su se stesso anche di mezzo giro, lo stinco si avvitava sul ginocchio fino a 180
// gradi, e quando la posa passava da una parte all'altra l'osso si ribaltava in un fotogramma (l'avambraccio due volte al minuto per giocatore).
// Qui, dopo tutte le pose e dopo il passo che liscia (corpo-liscio.js), cioè su quello che si vede, le quattro ossa lunghe di braccia e gambe non girano su
// se stesse più di quelle di una persona. NIENTE SI SPOSTA: spalla, gomito, polso, anca, ginocchio e caviglia restano dove li mette la posa, e mano, piede,
// testa e busto restano girati come li mette la posa. Il passo guarda solo quanto ogni osso lungo è girato attorno al proprio asse:
// - finché l'osso è girato quanto può una persona, resta com'è nella posa: una posa buona esce identica a come entra;
// - oltre, l'osso sopra (omero, coscia) si ferma al limite di una spalla e di un'anca e quello che avanza passa all'osso sotto (avambraccio, stinco), che ha
//   il suo limite; quello che avanza ancora resta a polso e caviglia, com'è nella posa;
// - solo quando la posa chiede quasi l'esatto contrario (a meno di 30 gradi) l'osso torna verso il mezzo, e ci passa: così non c'è un punto in cui salta
//   da un limite all'altro. Se è la posa a saltare in un fotogramma, l'osso ci arriva in un decimo di secondo.
// I limiti sono quelli di una persona con un margine: dentro ci stanno tutti i movimenti copiati dai video di Ale, che restano identici (misurati: omero
// fino a 92 gradi in dentro con il braccio libero sull'acqua, stinco fino a 50 sul ginocchio, coscia fino a 68).
// Le pose che una persona non può fare (mano dentro il busto, anca o schiena oltre il limite, palmo impossibile per quel gomito) non si correggono qui:
// si correggono nel movimento che le produce, uno alla volta e contro i video (docs/riferimenti/giunture.md). Un passo unico alla fine le aveva corrette
// spostando gomiti, mani e bacino, e aveva cambiato anche i movimenti copiati dai video (docs/decisioni-superate/v285-ossa-vere.md).
// Solo disegno: p.J, p.ballW e la partita non cambiano. Vale per ogni scena che passa da muoviCorpo (corpo.js): partita, panchina, film d'apertura.
import * as THREE from 'three';

export const OSSA_VERE=Object.freeze({
  // omero: gradi, + in dentro, contati dalla posa a T portata dove punta il braccio (è il giro che la pelle distribuisce lungo il braccio).
  // centro: dove sta di solito secondo dove punta il braccio (a T -20, lungo il fianco +15, sopra la testa -85); mezzo: da una parte e dall'altra (una
  // spalla: 70 in dentro e 90 in fuori, chi lancia fino a 130); fondo: mai oltre, perché a mezzo giro la pelle non sa più da che parte è girato.
  // sotto: l'avambraccio rispetto all'omero, 0 come a riposo (palmo verso l'interno del gomito), 180 palmo in giù: da -70 a 170, cioè il mezzo giro del
  // radio attorno all'ulna più quello che corpo.js gli fa già fare dall'altra parte, senza arrivare al mezzo giro pieno dove la pelle si ribalterebbe
  braccio:Object.freeze({centro:Object.freeze({base:-20,giu:35,su:-65,min:-85,max:20}),mezzo:115,fondo:-172,sotto:Object.freeze({centro:50,mezzo:120})}),
  // coscia: gradi contati dalla gamba dritta in giù; mezzo: quanto gira un'anca per parte, con il margine di chi fa la bicicletta (guida: 50);
  // sotto: lo stinco sul ginocchio (un ginocchio piegato ne fa 30-40)
  gamba:Object.freeze({mezzo:75,sotto:Object.freeze({centro:0,mezzo:55})}),
  rampa:30,                               // gradi: a meno di tanto dall'esatto contrario l'osso torna verso il mezzo invece di restare al limite
  giri:1800,                              // gradi al secondo: più in fretta di così un osso non gira su se stesso (mezzo giro in un decimo di secondo)
  uguale:1e-4,                            // gradi: sotto questa differenza l'osso non si tocca nemmeno
});

const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion(),GRADI=180/Math.PI,K=OSSA_VERE;
const _S=V(),_E=V(),_H=V(),_su=V(),_giu=V(),_a=V(),_b=V(),_k=V(),_t=V(),_x=V(),_y=V(),_p=V(),_s=V(),_fx=V(),_h=V();
const _qP=Q(),_qPi=Q(),_qR=Q(),_qM=Q(),_qH=Q(),_qa=Q(),_qb=Q(),_mw=new THREE.Matrix4();
const stretto=(x,a,b)=>Math.max(a,Math.min(b,x));
const mezzoGiro=g=>g-360*Math.round(g/360);
// fino a `mezzo` il giro chiesto, oltre resta lì; vicino all'esatto contrario (180) scende a zero: non c'è un verso in cui salta da un limite all'altro
const tenda=(x,mezzo)=>{ const a=Math.abs(x); return a<=mezzo?x:Math.sign(x)*mezzo*Math.min(1,(180-a)/K.rampa); };
// la rotazione più corta che porta u su v (lunghi 1) applicata a x
function portaSu(u,v,x,out){ const c=u.dot(v); _k.crossVectors(u,v); const q=_k.dot(x)/(1+c); _t.crossVectors(_k,x); return out.copy(x).multiplyScalar(c).add(_t).addScaledVector(_k,q); }
// gradi da `da` ad `a` girando attorno all'asse
const angolo=(asse,da,a)=>Math.atan2(asse.dot(_t.crossVectors(da,a)),da.dot(a))*GRADI;
const quat=(osso,out)=>osso.matrixWorld.decompose(_p,out,_s);

// I riferimenti di braccia e gambe a riposo (posa a T, palmi dove dice il modello): per ogni osso l'asse e un riferimento di traverso nel suo sistema
export function preparaOssa(C,palmoRiposo){
  const O=C.ossa,r=C.radice; r.updateWorldMatrix(true,true);
  const pos=o=>o.getWorldPosition(V()),qw=o=>o.getWorldQuaternion(Q()),loc=(o,v)=>v.clone().applyQuaternion(qw(o).invert()).normalize();
  const rif=(o,asse,ref)=>{ const a=loc(o,asse),v=loc(o,ref); v.addScaledVector(a,-v.dot(a)).normalize(); return {a,r:v,m:new THREE.Matrix4().makeBasis(a,v,V().crossVectors(a,v)).transpose()}; };
  const qr=qw(r),palmo=V().fromArray(palmoRiposo).applyQuaternion(qr).normalize(),dietro=V().set(0,0,-1).applyQuaternion(qr);
  const arto=(gamba,lato,radice,mezzo,fine)=>{
    const s=pos(radice),e=pos(mezzo),h=pos(fine),su=e.clone().sub(s).normalize(),giu=h.clone().sub(e).normalize(),piega=gamba?dietro:palmo;      // da che parte si piega
    const cSu=V().crossVectors(su,piega).normalize(),cGiu=V().crossVectors(giu,piega).normalize(),P=rif(radice.parent,su,cSu);
    // G, P: il giro dell'osso sopra e dell'osso sotto com'erano disegnati l'ultima volta
    return {gamba,lato,segno:gamba?lato:-lato,radice,mezzo,fine,K:gamba?K.gamba:K.braccio,R:rif(radice,su,cSu),M:rif(mezzo,giu,cGiu),a0:P.a,c0:P.r,G:{v:NaN},P:{v:NaN},misura:null};
  };
  return {arti:[arto(false,1,O.bracD,O.avamD,O.manoD),arto(false,-1,O.bracS,O.avamS,O.manoS),arto(true,1,O.cosciaD,O.gambaD,O.piedeD),arto(true,-1,O.cosciaS,O.gambaS,O.piedeS)]};
}

// orienta l'osso (di cui si sa l'inversa dell'orientamento del padre nel mondo) perché l'asse vada su asseW e il riferimento verso rifW; lascia in qMondo il suo orientamento
function allinea(osso,L,asseW,rifW,qPadreInv,qMondo){
  _x.copy(rifW).addScaledVector(asseW,-rifW.dot(asseW)); if(_x.lengthSq()<1e-10) return false; _x.normalize();
  _mw.makeBasis(asseW,_x,_y.crossVectors(asseW,_x)).multiply(L.m); qMondo.setFromRotationMatrix(_mw).normalize();
  osso.quaternion.copy(qPadreInv).multiply(qMondo).normalize(); return true;
}
// Va dove vuole andare, ma su se stesso non gira più in fretta di `giri`: un movimento vero passa com'è, un ribaltamento della posa diventa un giro di un
// decimo di secondo. A gioco fermo (dt 0) non c'è un movimento da addolcire
function segue(S,vuole,dt,daCapo){
  if(daCapo||S.v!==S.v||!(dt>0)){ S.v=vuole; return vuole; }
  const m=K.giri*dt;
  S.v+=stretto(vuole-S.v,-m,m); return S.v;
}

function ordinaArto(A,dt,daCapo){
  const {radice,mezzo,fine}=A;
  fine.updateWorldMatrix(true,false);
  _S.setFromMatrixPosition(radice.matrixWorld); _E.setFromMatrixPosition(mezzo.matrixWorld); _H.setFromMatrixPosition(fine.matrixWorld);
  quat(radice.parent,_qP); _qPi.copy(_qP).invert(); quat(radice,_qR); quat(mezzo,_qM); quat(fine,_qH);
  const la=_su.subVectors(_E,_S).length(),lb=_giu.subVectors(_H,_E).length();
  A.misura=null;
  if(la<1e-4||lb<1e-4){ A.G.v=A.P.v=NaN; return; }
  _su.multiplyScalar(1/la); _giu.multiplyScalar(1/lb);
  // l'osso sopra: quanto è girato su se stesso nella posa, contato dal riposo portato dove punta l'osso (quello che la pelle distribuisce lungo l'osso)
  _a.copy(_su).applyQuaternion(_qPi);
  if(A.a0.dot(_a)<-.98||_su.dot(_giu)<-.999){ A.G.v=A.P.v=NaN; return; }      // l'osso punta al contrario del riposo, o l'arto è piegato del tutto su se stesso: lì il giro non si misura, resta la posa
  portaSu(A.a0,_a,A.c0,_b); _x.copy(A.R.r).applyQuaternion(_qR).applyQuaternion(_qPi);
  const posaSu=mezzoGiro(A.segno*angolo(_a,_b,_x));
  let centro=0;
  if(!A.gamba){ const C=A.K.centro,su=Math.max(0,_a.y); centro=stretto(C.base+C.giu*Math.max(0,-_a.y)+C.su*su*su,C.min,C.max); }
  let vuole=centro+tenda(mezzoGiro(posaSu-centro),A.K.mezzo);
  if(!A.gamba) vuole=Math.max(A.K.fondo,vuole);
  const giro=segue(A.G,vuole,dt,daCapo);
  // il suo riferimento com'è disegnato, portato oltre il gomito senza girarlo: da lì si conta quanto è girato l'osso sotto, che così si prende anche
  // quello che l'osso sopra non ha potuto fare
  _fx.copy(_b).applyAxisAngle(_a,A.segno*giro/GRADI).applyQuaternion(_qP);
  portaSu(_su,_giu,_fx,_h); _h.addScaledVector(_giu,-_h.dot(_giu)).normalize();
  _x.copy(A.M.r).applyQuaternion(_qM);
  const S=A.K.sotto,posaGiu=mezzoGiro(A.segno*angolo(_giu,_h,_x)),porta=segue(A.P,S.centro+tenda(mezzoGiro(posaGiu-S.centro),S.mezzo),dt,daCapo);
  const M=A.misura={gamba:A.gamba,lato:A.lato,posaSu,su:giro,posaGiu,giu:porta};
  const daSu=Math.abs(mezzoGiro(giro-posaSu)),daGiu=Math.abs(mezzoGiro(porta-posaGiu));
  M.toccato=daSu>K.uguale||daGiu>K.uguale;
  if(!M.toccato) return;      // una posa buona esce identica a come entra
  if(!allinea(radice,A.R,_su,_fx,_qPi,_qa)) return;
  _qa.invert(); _b.copy(_h).applyAxisAngle(_giu,A.segno*porta/GRADI);
  if(!allinea(mezzo,A.M,_giu,_b,_qa,_qb)) return;
  fine.quaternion.copy(_qb.invert()).multiply(_qH).normalize();      // mano e piede restano girati come nella posa
}

export function ordinaOssa(R,dt,daCapo=false){
  const C=R.corpo,W=C&&C.vere; if(!W) return;
  if(SPENTE.prima) SPENTE.prima(C);
  if(SPENTE.si) return;
  for(let n=0;n<4;n++) ordinaArto(W.arti[n],dt,daCapo);
}
// Solo per le prove e le sonde. si: spegne il passo, per misurare la stessa partita con le ossa com'erano; prima: se c'è, viene chiamata con il corpo com'è
// prima del passo
export const SPENTE={si:false,prima:null};
// Le misure dell'ultima volta, per le prove e le sonde: per ogni arto {gamba, lato, posaSu e su: quanto l'osso sopra è girato su se stesso nella posa e
// disegnato, posaGiu e giu: lo stesso per l'osso sotto rispetto a quello sopra, toccato: se il passo ha cambiato qualcosa}, in gradi (null se non misurabile)
export const misureOssa=C=>C.vere.arti.map(A=>A.misura);
