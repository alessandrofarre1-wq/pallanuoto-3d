// LE OSSA VERE (v2.85). Ale, 31/12, davanti a una spalla strizzata e a un braccio «a fettuccina»: «Una spalla invece è attaccata al resto del corpo»; poi,
// sul braccio rifatto: «Sembra uno straccio strizzato»; e: «fallo per tutte le ossa, così evitiamo che tutte le parti del corpo si muovano in modo innaturale e
// che il corpo si deformi». La pelle (pelle-atleta.js) segue le ossa: se un osso è girato su se stesso più di quanto può quello di una persona, nessuna pelle
// lo fa sembrare un braccio. Misurato in partita: l'omero era girato di 113 gradi quasi a ogni bracciata, a braccio teso finiva a caso fino a mezzo giro, e
// quando il gomito passava per il braccio teso si ribaltava (-47, -151, -29 gradi in un terzo di secondo); la coscia non girava mai, e allora era il ginocchio
// a piegarsi di lato. Qui, dopo tutte le pose e dopo il passo che liscia (corpo-liscio.js), cioè su quello che si vede, ogni osso torna dove può stare quello di una persona:
// - braccio e gamba: mano e piede restano dove sono; gira il gomito (il ginocchio) sul cerchio attorno alla linea spalla-mano (anca-piede) finché omero,
//   avambraccio e anca stanno nei limiti della guida (giunture.js). Il gomito e il ginocchio sono cardini: si piegano in un verso solo, e il giro che serve
//   lo fanno l'osso sopra (spalla, anca) e, per il palmo, l'avambraccio, come il radio attorno all'ulna. Si cerca vicino alla posa: chi è appena fuori si
//   sposta di poco, e per un palmo girato poco oltre il mezzo giro cede la mano e il gomito resta dov'è;
// - mano, avambraccio, piede e stinco che la posa mette dentro il busto, la testa o un altro arto ne escono dalla parte più vicina («La mano entra dentro la
//   spalla», Ale): le ossa non cambiano lunghezza, si sposta la punta;
// - il giro di omero e coscia segue la posa quando è buona; la correzione arriva per gradi, come una molla, e non passa mai dal lato impossibile: se la posa
//   salta dall'altra parte ci arriva dal lato buono;
// - a braccio o gamba tesi, dove il gomito non dice da che parte è piegato, il giro lo decidono il palmo e la punta del piede;
// - polso, caviglia, collo e schiena oltre il limite tornano al limite: cede la mano, il piede, la testa; per la schiena è il bacino a seguire il petto.
// Solo disegno: p.J, p.ballW e la partita non cambiano. Vale per ogni scena che passa da muoviCorpo (corpo.js): partita, panchina, film d'apertura.
import * as THREE from 'three';
import { GIUNTURE } from './giunture.js';

export const OSSA_VERE=Object.freeze({
  // omero: gradi, + in dentro, contati dalla posa a T portata dove punta il braccio (è il giro che la pelle distribuisce lungo il braccio).
  // centro: dove sta di solito secondo dove punta il braccio (a T -20, lungo il fianco +15, sopra la testa -85); mezzo: da una parte e dall'altra (una
  // spalla: 70 in dentro e 90 in fuori, di più solo chi lancia); fondo: mai oltre, perché a mezzo giro la misura salta; taglio: il verso che nessuna spalla
  // raggiunge, da cui si contano i gradi; palmo: quanto gira l'avambraccio (0 palmo verso l'interno del gomito, 90 pollice in alto, 180 palmo in giù);
  // cede: fino a tanti gradi oltre il mezzo giro cede solo la mano, oltre si sposta anche il gomito;
  // comodo, parte: a braccio teso il palmo comodo e la parte del giro che prende l'omero; torce: quanto di quel giro va all'osso dell'avambraccio
  braccio:Object.freeze({centro:Object.freeze({base:-20,giu:35,su:-65,min:-85,max:20}),mezzo:100,fondo:-172,taglio:157.5,palmo:Object.freeze([0,180]),cede:45,comodo:80,parte:.58,torce:Object.freeze([-5,175])}),
  // coscia: gradi contati dalla gamba dritta in giù; il limite vero è quello della guida (anca.gira), questo vale dove la guida non misura
  gamba:Object.freeze({mezzo:70,taglio:180,punta:Object.freeze([.2,.45]),teso:45}),
  teso:Object.freeze([.10,.30]),          // seno dell'angolo fra l'osso e la linea spalla-mano: sotto il primo il gomito non dice da che parte è piegato, sopra il secondo sì
  molla:20, salto:26,                     // quello che la posa gira oltre `salto` (rad/s) non si segue: è un ribaltamento, e ci si arriva in circa 0,2 s (molla, 1/s)
  latoPalmo:40,                           // gradi: il palmo chiesto oltre il mezzo giro cede dalla parte dov'era, finché non passa di tanto la metà del lato impossibile
  // Il corpo pieno, perché mano, avambraccio, piede e stinco non entrino nel busto, nella testa o in un altro arto (misure del modello, in metri del modello).
  // busto: una lastra fra anche e spalle, spessa `busto` per parte; spalle, anche: quanto della larghezza di spalle e anche prende la lastra; vita: di quanto
  // comincia sopra le anche (parte del busto); avanti: di quanto sta davanti alle giunture; testa: [su, avanti, raggio] dall'osso della testa;
  // omero, coscia, polpaccio: raggi; punti: [dove lungo l'osso di sotto (1 = polso o caviglia, oltre = lungo la mano o il piede, in metri), raggio]
  corpo:Object.freeze({busto:.115,spalle:.46,anche:.4,vita:.16,avanti:.03,testa:Object.freeze([.124,-.01,.145]),omero:.06,coscia:.085,polpaccio:.07,
    braccio:Object.freeze([[.5,.038],[1,.032],[1.055,.03]]),gamba:Object.freeze([[.55,.065],[1,.045],[1.14,.03]]),meta:.6,spinta:.12,volte:3}),
  passo:12, passi:15, lontano:2, fine:5,  // la ricerca del gomito: gradi per volta, quante volte per parte al massimo, quanti gradi si cerca per ogni grado di cui la posa è fuori, quante volte si dimezza
  vicino:.5, cerchio:12,                  // il gomito che dà un certo giro: gradi di scarto che vanno bene; se il primo passo non basta, in quanti punti si guarda il cerchio
  dentro:15,                              // gradi: di quanto si entra oltre il limite quando la posa ne è molto fuori (in proporzione: niente se lo tocca appena)
  poco:.25,                               // gradi: sotto questo scarto la posa è buona così
  busto:.42,                              // il gomito che gira non entra nel busto: raggio del busto in larghezze di spalle
  pelo:-.10, lato:.02,                    // il ginocchio che gira resta sotto il pelo dell'acqua e dalla sua parte (metri)
  metro:400,                              // quanti gradi vale un metro di busto, d'acqua o di lato in più
  guida:Object.freeze({gomito:[15,30],gomitoChiuso:[150,165],alto:[110,125],palmo:[12,25],palmoTeso:[165,176],ginocchio:[12,25],largo:[.2,.35]}),      // dove la guida smette di misurare, per gradi
});

const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion(),GRADI=180/Math.PI,K=OSSA_VERE,G=GIUNTURE;
const SU=new THREE.Vector3(0,1,0),GIU=new THREE.Vector3(0,-1,0),AVANTI=new THREE.Vector3(0,0,1),SEGNI=[1,-1];
const _S=V(),_E=V(),_H=V(),_R=V(),_e0=V(),_e1=V(),_e=V(),_su=V(),_h=V(),_giu=V(),_El=V(),_a=V(),_u=V(),_b=V(),_k=V(),_t=V(),_x=V(),_y=V(),_z=V(),_p=V(),_s=V(),_b0=V(),_b1=V(),_fx=V(),_px=V();
const _qPi=Q(),_qGi=Q(),_qH=Q(),_qa=Q(),_qb=Q(),_q=Q(),_q2=Q(),_qs=Q(),_qt=Q(),_mw=new THREE.Matrix4();
const stretto=(x,a,b)=>Math.max(a,Math.min(b,x));
const rampa=(x,a,b)=>{const t=x<=a?0:x>=b?1:(x-a)/(b-a);return t*t*(3-2*t);};
const ramo=(g,taglio)=>g-360*Math.ceil((g-taglio)/360);                    // lo stesso angolo fra taglio-360 (escluso) e taglio
const mezzoGiro=g=>g-360*Math.round(g/360);
// la rotazione più corta che porta u su v (lunghi 1) applicata a x
function portaSu(u,v,x,out){ const c=u.dot(v); _k.crossVectors(u,v); const q=_k.dot(x)/(1+c); _t.crossVectors(_k,x); return out.copy(x).multiplyScalar(c).add(_t).addScaledVector(_k,q); }
// gradi da `da` ad `a` girando attorno all'asse
const angolo=(asse,da,a)=>Math.atan2(asse.dot(_t.crossVectors(da,a)),da.dot(a))*GRADI;
const quat=(osso,out)=>osso.matrixWorld.decompose(_p,out,_s);

// I riferimenti di braccia e gambe a riposo (posa a T, palmi dove dice il modello): per ogni osso l'asse e il cardine nel suo sistema
export function preparaOssa(C,palmoRiposo){
  const O=C.ossa,r=C.radice; r.updateWorldMatrix(true,true);
  const pos=o=>o.getWorldPosition(V()),qw=o=>o.getWorldQuaternion(Q()),loc=(o,v)=>v.clone().applyQuaternion(qw(o).invert()).normalize();
  const rif=(o,asse,ref)=>{ const a=loc(o,asse),v=loc(o,ref); v.addScaledVector(a,-v.dot(a)).normalize(); return {a,r:v,m:new THREE.Matrix4().makeBasis(a,v,V().crossVectors(a,v)).transpose()}; };
  const qr=qw(r),palmo=V().fromArray(palmoRiposo).applyQuaternion(qr).normalize(),dietro=V().set(0,0,-1).applyQuaternion(qr);
  const arto=(gamba,lato,radice,mezzo,fine,punta)=>{
    const s=pos(radice),e=pos(mezzo),h=pos(fine),su=e.clone().sub(s).normalize(),giu=h.clone().sub(e).normalize(),piega=gamba?dietro:palmo;      // da che parte si piega
    const cSu=V().crossVectors(su,piega).normalize(),cGiu=V().crossVectors(giu,piega).normalize(),P=rif(radice.parent,su,cSu);
    const A={gamba,lato,segno:gamba?lato:-lato,radice,mezzo,fine,K:gamba?K.gamba:K.braccio,R:rif(radice,su,cSu),M:rif(mezzo,giu,cGiu),a0:P.a,c0:P.r,giro:undefined,G:{v:0,vel:0},chiesto:0,vuole:0,P:{v:undefined,vel:0},vuoleP:0,dentro:0,misura:null};
    if(gamba) A.dita=loc(fine,punta?pos(punta).sub(h):V().set(0,0,1).applyQuaternion(qr));
    else{ A.F=rif(fine,giu,palmo); const pn=palmo.clone().addScaledVector(giu,-palmo.dot(giu)).normalize(),terzo=V().crossVectors(giu,cGiu).normalize(); A.neutro=V().set(pn.dot(giu),pn.dot(cGiu),pn.dot(terzo)); }
    return A;
  };
  const petto=C.schiena.find(o=>o.name==='spine_03')||C.schiena[C.schiena.length-1];
  // la schiena si può raddrizzare un osso alla volta solo se bacino e schiena sono in fila
  const fila=C.schiena.length>0&&C.schiena.every((o,i)=>o.parent===(i?C.schiena[i-1]:O.bacino))&&C.schiena[C.schiena.length-1]===petto;
  return {petto,fila,arti:[arto(false,1,O.bracD,O.avamD,O.manoD),arto(false,-1,O.bracS,O.avamS,O.manoS),arto(true,1,O.cosciaD,O.gambaD,O.piedeD,O.puntaD),arto(true,-1,O.cosciaS,O.gambaS,O.piedeS,O.puntaS)]};
}

// ---------- braccio e gamba mentre il gomito o il ginocchio gira: un conto solo, senza oggetti nuovi ----------
let _petto=null,_A=null,_arto=0,_avanti=0,_altezza=0,_l1=0,_rT=0,_rG=0,_pal=0,_piega=0,_wG=0,_wP=0,_lo=0,_hi=0,_centro=0,_raggio=0,_fuori0=0,_dir=0;
// di quanti gradi la coscia va oltre dove può andare un'anca, secondo il verso (guida: anca.verso)
function ancaOltre(giu,verso){
  const T=G.anca.verso; let i=0; while(i<T.length-2&&T[i+1][0]<=verso) i++;
  const a=T[i],b=T[i+1],lim=b[0]>a[0]?a[1]+(b[1]-a[1])*stretto((verso-a[0])/(b[0]-a[0]),0,1):a[1];
  return Math.max(0,Math.acos(stretto(giu,-1,1))*GRADI-lim);
}
// quanto è girato il palmo attorno all'avambraccio rispetto al cardine: gradi, 0 palmo verso l'interno del gomito, + verso il palmo in giù
function giroPalmo(A){
  _b.copy(A.F.r).applyQuaternion(_qH); _b.addScaledVector(_giu,-_b.dot(_giu));      // il palmo di traverso all'avambraccio, come lo misura la guida
  _z.crossVectors(_giu,_h); _x.copy(_giu).multiplyScalar(A.neutro.x).addScaledVector(_h,A.neutro.y).addScaledVector(_z,A.neutro.z);
  return ramo(A.segno*angolo(_giu,_x,_b),A.P.v===undefined?260:A.P.v<90?270-K.latoPalmo:270+K.latoPalmo);      // oltre il mezzo giro: dalla parte dov'era
}
// l'arto con il gomito girato di psi (radianti) attorno alla linea spalla-mano: lascia osso, cardine e misure nelle variabili qui sopra
function posa(psi){
  const A=_A,c=Math.cos(psi),s=Math.sin(psi),U=K.guida;
  _e.copy(_e0).multiplyScalar(c).addScaledVector(_e1,s);
  _su.copy(_R).multiplyScalar(_avanti).addScaledVector(_e,_altezza).multiplyScalar(1/_l1);
  _h.crossVectors(_e,_R);
  _El.copy(_S).addScaledVector(_su,_l1); _giu.subVectors(_H,_El).normalize();
  _a.copy(_su).applyQuaternion(_qPi); _u.copy(_h).applyQuaternion(_qPi);
  // il giro contato dal riposo: quello che la pelle distribuisce lungo l'osso
  if(A.a0.dot(_a)<-.98) _rT=NaN; else{ portaSu(A.a0,_a,A.c0,_b); _rT=ramo(A.segno*angolo(_a,_b,_u),A.K.taglio); }
  _piega=Math.acos(stretto(_su.dot(_giu),-1,1))*GRADI;
  _x.crossVectors(_u,_a);      // da che parte si piega, visto dall'osso che porta l'arto
  if(A.gamba){
    // la guida (ancaGira): «dietro» è quello di chi sta seduto
    const sale=Math.atan2(_a.z,-_a.y);
    _wG=rampa(_piega,U.ginocchio[0],U.ginocchio[1])*rampa(Math.hypot(_a.y,_a.z),U.largo[0],U.largo[1]);
    if(_wG>0){ _y.set(0,-Math.sin(sale),-Math.cos(sale)); _y.addScaledVector(_a,-_y.dot(_a)); _rG=A.lato*angolo(_a,_y,_x); } else _rG=0;
    _lo=-A.K.mezzo; _hi=A.K.mezzo; _wP=0; _pal=0;
    _dir=ancaOltre(-_a.y,Math.atan2(-A.lato*_a.x,_a.z)*GRADI);
  }else{
    // la guida (spallaGira): a braccio basso e gomito piegato l'avambraccio guarda avanti
    const C=A.K.centro,su=Math.max(0,_a.y);
    _centro=stretto(C.base+C.giu*Math.max(0,-_a.y)+C.su*su*su,C.min,C.max); _lo=Math.max(A.K.fondo,_centro-A.K.mezzo); _hi=_centro+A.K.mezzo;
    _a.copy(_su).applyQuaternion(_qGi); _x.crossVectors(_u.copy(_h).applyQuaternion(_qGi),_a);      // da qui il braccio visto dal petto, come nella guida
    const alto=Math.acos(stretto(-_a.y,-1,1))*GRADI;
    _wG=_a.y<.98?rampa(_piega,U.gomito[0],U.gomito[1])*(1-rampa(_piega,U.gomitoChiuso[0],U.gomitoChiuso[1]))*(1-rampa(alto,U.alto[0],U.alto[1])):0;
    if(_wG>0){ portaSu(GIU,_a,AVANTI,_y); _rG=-A.lato*angolo(_a,_y,_x); } else _rG=0;
    // la guida (spallaDietro, spallaIncrocia): il braccio dietro la linea delle spalle e attraverso il petto
    const D=G.spalla.dietro,largo=-A.lato*_a.x;
    _dir=_a.z<0?Math.max(0,Math.asin(Math.min(1,-_a.z))*GRADI-(alto<=60?D[0]:alto<=90?D[0]+(D[1]-D[0])*(alto-60)/30:D[1]+(D[2]-D[1])*(alto-90)/90)):largo<0?Math.max(0,Math.asin(Math.min(1,-largo))*GRADI-G.spalla.incrocia):0;
    _wP=rampa(_piega,U.palmo[0],U.palmo[1])*(1-rampa(_piega,U.palmoTeso[0],U.palmoTeso[1]));
    _pal=giroPalmo(A);
  }
}
// di quanti metri il gomito entra nel busto, o il ginocchio esce dall'acqua o passa dall'altra parte
function fuori(){
  if(_A.gamba) return Math.max(0,_El.y-K.pelo)+Math.max(0,K.lato+_A.lato*_px.dot(_t.subVectors(_El,_b0)));      // la destra dell'atleta è verso -X del bacino
  _t.subVectors(_El,_b0); const l=_k.subVectors(_b1,_b0).lengthSq(),f=l>1e-8?stretto(_t.dot(_k)/l,0,1):0,gomito=Math.max(0,_raggio-_t.addScaledVector(_k,-f).length());
  const P=K.corpo.braccio[0]; return gomito+dentroCorpo(_sp.lerpVectors(_El,_H,P[0]),P[1]*_metro,_arto);      // e l'avambraccio non passa dentro il corpo
}
// quanto la posa è oltre i limiti, in gradi (la somma dei quadrati)
function costo(psi){
  posa(psi);
  let c=0,x;
  if(_rT===_rT){ x=Math.max(0,_lo-_rT,_rT-_hi); c+=x*x; }
  if(_wG>0){ x=_wG*Math.max(0,Math.abs(_rG)-(_A.gamba?G.anca.gira:G.spalla.gira)); c+=x*x; }
  if(_wP>0){ x=_wP*Math.max(0,_A.K.palmo[0]-_pal-_A.K.cede,_pal-_A.K.palmo[1]-_A.K.cede); c+=x*x; }      // fino a `cede` cede la mano: il gomito resta dov'è disegnato
  c+=_dir*_dir;
  x=Math.max(0,fuori()-_fuori0)*K.metro;
  return c+x*x;
}
// il gomito più vicino a quello della posa che sta nei limiti; se non c'è, il meno peggio
function cerca(c0){
  // si cerca vicino: al più `lontano` volte i gradi di cui la posa è fuori. Una posa appena fuori non manda il gomito dall'altra parte; un gomito piegato al contrario sì
  const passo=K.passo/GRADI,buono=K.poco*K.poco,fin=Math.min(K.passi,Math.max(2,Math.ceil(K.lontano*Math.sqrt(c0)/K.passo))); let meglio=0,cMeglio=c0;
  for(let k=1;k<=fin;k++) for(const s of SEGNI){
    const p=s*k*passo,c=costo(p);
    if(c<buono){
      let a=p-s*passo,b=p; for(let n=0;n<K.fine;n++){ const m=(a+b)/2; if(costo(m)<buono) b=m; else a=m; }
      // un po' dentro, in proporzione a quanto la posa era fuori: così chi tocca appena il limite non si sposta
      for(let piu=Math.min(K.dentro,.5*Math.sqrt(c0))/GRADI;piu>.02;piu/=2) if(costo(b+s*piu)<buono) return b+s*piu;
      return b;
    }
    if(c<cMeglio){ cMeglio=c; meglio=p; }
  }
  let a=meglio-passo,b=meglio+passo;
  for(let n=0;n<K.fine+1;n++){ const m1=a+(b-a)/3,m2=b-(b-a)/3; if(costo(m1)<costo(m2)) b=m2; else a=m1; }
  return (a+b)/2;
}
// orienta l'osso (di cui si sa l'inversa dell'orientamento del padre nel mondo) perché l'asse vada su asseW e il cardine verso rifW; lascia in qMondo il suo orientamento
function allinea(osso,L,asseW,rifW,qPadreInv,qMondo){
  _x.copy(rifW).addScaledVector(asseW,-rifW.dot(asseW)); if(_x.lengthSq()<1e-10) return false; _x.normalize();
  _mw.makeBasis(asseW,_x,_y.crossVectors(asseW,_x)).multiply(L.m); qMondo.setFromRotationMatrix(_mw).normalize();
  osso.quaternion.copy(qPadreInv).multiply(qMondo).normalize(); return true;
}
// polso: la mano si piega verso il palmo, verso il dorso e di lato quanto un polso (stessa misura della guida); _qH resta l'orientamento della mano
function polsoDentro(A){
  const P=G.polso; _x.set(-A.lato,0,0).applyQuaternion(_qH); _y.set(0,1,0).applyQuaternion(_qH); _z.set(0,0,1).applyQuaternion(_qH);      // dita, lato, palmo
  const piega=Math.atan2(-_giu.dot(_z),_giu.dot(_x))*GRADI,lato=Math.asin(stretto(_giu.dot(_y),-1,1))*GRADI;
  const p2=stretto(piega,-P.dorso,P.palmo),l2=stretto(lato,-P.lato,P.lato);
  if(Math.abs(piega-p2)<.5&&Math.abs(lato-l2)<.5) return;
  const cl=Math.cos(l2/GRADI),cp=Math.cos(p2/GRADI),sp=Math.sin(p2/GRADI);
  _b.copy(_x).multiplyScalar(cl*cp).addScaledVector(_z,-cl*sp).addScaledVector(_y,Math.sin(l2/GRADI)).normalize();      // dove la mano dovrebbe vedere l'avambraccio
  _qH.premultiply(_q.setFromUnitVectors(_b,_giu));
}
// caviglia: la punta del piede non sale verso lo stinco più di una caviglia
function cavigliaDentro(A){
  _x.copy(A.dita).applyQuaternion(_qH); const ang=Math.acos(stretto(_giu.dot(_x),-1,1))*GRADI,lim=G.caviglia.riposo+G.caviglia.su;
  if(ang<lim+.5) return;
  _k.crossVectors(_x,_giu); if(_k.lengthSq()<1e-10) return;
  _qH.premultiply(_q.setFromAxisAngle(_k.normalize(),(ang-lim)/GRADI));
}
// Segue il posto giusto: di quanto si è mossa la posa (se è un movimento e non un ribaltamento) e, per quello che resta, come una molla senza rimbalzo.
// Così un gesto disegnato che nei limiti ci sta resta com'è, e una correzione che comincia o cambia non fa scatti
function segue(S,vuole,passo,dt,daCapo){
  if(daCapo||S.v!==S.v){ S.v=vuole; S.vel=0; return vuole; }
  if(!(dt>0)) return S.v;
  if(!(Math.abs(passo)<=K.salto*GRADI*dt)) passo=0;
  const x0=S.v+passo-vuole,c2=S.vel+K.molla*x0,e=Math.exp(-K.molla*dt);
  S.v=vuole+(x0+c2*dt)*e; S.vel=(c2-K.molla*(x0+c2*dt))*e; return S.v;
}
// ---------- il corpo pieno: mano, avambraccio, piede e stinco non entrano nel busto, nella testa o in un altro arto ----------
const _c=[V(),V(),V(),V()],_cm=V(),_tc=V(),_E0=V(),_H0=V(),_cap=[0,1,2,3,4,5].map(()=>({a:V(),b:V(),r:0})),_pt=V(),_vc=V(),_ab=V(),_ac=V(),_ap=V(),_sp=V(),_dv=V();
let _rBusto=0,_rLastra=0,_rTesta=0,_metro=1;
const CONTRO=[[1,2,3],[0,2,3],[3,5],[2,4]];      // gli altri arti di cui ogni arto tiene conto (braccia: l'altro omero e le cosce; gambe: l'altra gamba)
// il punto del triangolo abc più vicino a p (Ericson)
function vicinoTriangolo(p,a,b,c,out){
  _ab.subVectors(b,a); _ac.subVectors(c,a); _ap.subVectors(p,a);
  const d1=_ab.dot(_ap),d2=_ac.dot(_ap); if(d1<=0&&d2<=0) return out.copy(a);
  _ap.subVectors(p,b); const d3=_ab.dot(_ap),d4=_ac.dot(_ap); if(d3>=0&&d4<=d3) return out.copy(b);
  const vc=d1*d4-d3*d2; if(vc<=0&&d1>=0&&d3<=0) return out.copy(a).addScaledVector(_ab,d1/(d1-d3));
  _ap.subVectors(p,c); const d5=_ab.dot(_ap),d6=_ac.dot(_ap); if(d6>=0&&d5<=d6) return out.copy(c);
  const vb=d5*d2-d1*d6; if(vb<=0&&d2>=0&&d6<=0) return out.copy(a).addScaledVector(_ac,d2/(d2-d6));
  const va=d3*d6-d5*d4; if(va<=0&&d4-d3>=0&&d5-d6>=0){ const w=(d4-d3)/((d4-d3)+(d5-d6)); return out.copy(b).addScaledVector(_ac.subVectors(c,b),w); }
  const k=1/(va+vb+vc); return out.copy(a).addScaledVector(_ab,vb*k).addScaledVector(_ac,vc*k);
}
// di quanto il punto p (una palla di raggio r) è dentro il corpo: lascia in _dv da che parte uscire; `arto` è l'indice dell'arto di cui p fa parte
function dentroCorpo(p,r,arto){
  let piu=0,x;
  if(arto<2){
    if(p.distanceTo(_cm)<_rLastra+r){
      vicinoTriangolo(p,_c[0],_c[1],_c[2],_vc); let d=_vc.distanceToSquared(p);
      vicinoTriangolo(p,_c[0],_c[2],_c[3],_pt); const d2=_pt.distanceToSquared(p); if(d2<d){ d=d2; _vc.copy(_pt); }
      x=_rBusto+r-Math.sqrt(d);
      if(x>piu){ piu=x; if(d>1e-10) _dv.subVectors(p,_vc).multiplyScalar(1/Math.sqrt(d)); else _dv.subVectors(_c[1],_c[0]).cross(_pt.subVectors(_c[3],_c[0])).normalize(); }
    }
    x=_rTesta+r-p.distanceTo(_tc); if(x>piu){ piu=x; _dv.subVectors(p,_tc).normalize(); }
  }
  for(const n of CONTRO[arto]){
    const c=_cap[n]; _ab.subVectors(c.b,c.a); const l=_ab.lengthSq(),t=l>1e-10?stretto(_ap.subVectors(p,c.a).dot(_ab)/l,0,1):0;
    _pt.copy(c.a).addScaledVector(_ab,t); const d=_pt.distanceTo(p); x=(c.r+r-d)*(arto<2?1:K.corpo.meta);
    if(x>piu&&d>1e-6){ piu=x; _dv.subVectors(p,_pt).multiplyScalar(1/d); }
  }
  return piu;
}
// il corpo pieno di questo fotogramma: la lastra del busto, la testa e gli arti (_q: l'orientamento del bacino)
function solidi(C,W){
  const O=C.ossa;
  const B=K.corpo,pos=(o,v)=>v.setFromMatrixPosition(o.matrixWorld);
  for(const o of [O.avamD,O.avamS,O.gambaD,O.gambaS,O.piedeD,O.piedeS,O.testa]) o.updateWorldMatrix(true,false);
  _metro=Math.cbrt(Math.abs(W.petto.matrixWorld.determinant()));
  pos(O.bracD,_x); pos(O.bracS,_y); _t.addVectors(_x,_y).multiplyScalar(.5); quat(W.petto,_q2); _z.set(0,0,B.avanti*_metro).applyQuaternion(_q2);
  _c[3].lerpVectors(_t,_x,B.spalle).add(_z); _c[2].lerpVectors(_t,_y,B.spalle).add(_z);
  pos(O.cosciaD,_x); pos(O.cosciaS,_y); _k.addVectors(_x,_y).multiplyScalar(.5); _z.set(0,0,B.avanti*_metro).applyQuaternion(_q);
  _c[0].lerpVectors(_k,_x,B.anche).add(_z).addScaledVector(_t.sub(_k),B.vita); _c[1].lerpVectors(_k,_y,B.anche).add(_z).addScaledVector(_t,B.vita);
  _cm.copy(_c[0]).add(_c[1]).add(_c[2]).add(_c[3]).multiplyScalar(.25); _rBusto=B.busto*_metro;
  _rLastra=Math.sqrt(Math.max(_cm.distanceToSquared(_c[0]),_cm.distanceToSquared(_c[1]),_cm.distanceToSquared(_c[2]),_cm.distanceToSquared(_c[3])))+_rBusto;
  { const m=Math.cbrt(Math.abs(O.testa.matrixWorld.determinant())); quat(O.testa,_q2); _tc.set(0,B.testa[0]*m,B.testa[1]*m).applyQuaternion(_q2).add(pos(O.testa,_t)); _rTesta=B.testa[2]*m; }
  pos(O.bracD,_cap[0].a); pos(O.avamD,_cap[0].b); pos(O.bracS,_cap[1].a); pos(O.avamS,_cap[1].b); _cap[0].r=_cap[1].r=B.omero*_metro;
  pos(O.cosciaD,_cap[2].a); pos(O.gambaD,_cap[2].b); pos(O.cosciaS,_cap[3].a); pos(O.gambaS,_cap[3].b); _cap[2].r=_cap[3].r=B.coscia*_metro;
  _cap[4].a.copy(_cap[2].b); pos(O.piedeD,_cap[4].b); _cap[5].a.copy(_cap[3].b); pos(O.piedeS,_cap[5].b); _cap[4].r=_cap[5].r=B.polpaccio*_metro;
}
// porta fuori dal corpo la mano o il piede (_H), con quello che gli sta attaccato; dice se li ha mossi. lungo: quanto è lungo l'arto
function libera(A,arto,lungo){
  const P=A.gamba?K.corpo.gamba:K.corpo.braccio,asse=A.gamba?A.dita:A.F.a; let mosso=false; A.dentro=0;
  for(let v=0;v<K.corpo.volte;v++){
    let piu=0,parte=1;
    for(const [f,r] of P){
      if(f<=1) _sp.lerpVectors(_E,_H,f); else _sp.copy(asse).applyQuaternion(_qH).multiplyScalar((f-1)*_metro).add(_H);
      const x=dentroCorpo(_sp,r*_metro,arto); if(x>piu*parte/Math.min(1,f)){ piu=x; parte=Math.min(1,f); _y.copy(_dv); }
    }
    if(!v) A.dentro=piu;
    if(piu<1e-4) break;
    _H.addScaledVector(_y,Math.min(piu/parte,K.corpo.spinta*_metro)); mosso=true;
    // la mano resta dove il braccio arriva
    _t.subVectors(_H,_S); const d=_t.length(); if(d>lungo*.9995) _H.copy(_S).addScaledVector(_t,lungo*.9995/d);
  }
  return mosso;
}
// le misure dell'ultimo passo, per le prove e le sonde: il giro dell'osso, quello che misura la guida, il palmo, la piega, di quanto la posa era dentro
// il corpo, di quanto il passo ha spostato gomito (o ginocchio) e mano (o piede), in metri del modello
function misura(A,palmo){
  const M=A.misura||(A.misura={giro:0,guida:0,palmo:0,piega:0,dentro:0,mosso:0,fine:0});
  M.giro=_rT; M.guida=_wG>0?_rG:NaN; M.palmo=palmo; M.piega=_piega; M.dentro=A.dentro; M.mosso=_E0.distanceTo(_El)/_metro; M.fine=_H0.distanceTo(_H)/_metro;
}
function ordinaArto(A,arto,dt,daCapo){
  const {radice,mezzo,fine}=A; _A=A; _arto=arto;
  fine.updateWorldMatrix(true,false);
  _S.setFromMatrixPosition(radice.matrixWorld); _E.setFromMatrixPosition(mezzo.matrixWorld); _H.setFromMatrixPosition(fine.matrixWorld);
  quat(radice.parent,_qPi); _qPi.invert(); quat(fine,_qH); if(!A.gamba){ quat(_petto,_qGi); _qGi.invert(); }
  _E0.copy(_E); _H0.copy(_H);
  const la=_S.distanceTo(_E),lb=_E.distanceTo(_H); if(la<1e-4||lb<1e-4){ A.giro=undefined; return; }
  const mosso=libera(A,arto,la+lb);
  _R.subVectors(_H,_S); let d=_R.length(); if(d<1e-4){ A.giro=undefined; return; } _R.multiplyScalar(1/d);
  _e0.subVectors(_E,_S); _avanti=_e0.dot(_R); _e0.addScaledVector(_R,-_avanti); const alto0=_e0.length(); _altezza=alto0;
  if(mosso){      // la mano è stata portata fuori dal corpo: stesse ossa, un'altra distanza dalla spalla
    d=stretto(d,Math.abs(la-lb)+1e-4,(la+lb)*.9995); _H.copy(_S).addScaledVector(_R,d);
    _avanti=(la*la-lb*lb+d*d)/(2*d); _altezza=Math.sqrt(Math.max(0,la*la-_avanti*_avanti));
  }
  _l1=Math.hypot(_avanti,_altezza); if(_l1<1e-4){ A.giro=undefined; return; }
  if(alto0>1e-4*_l1) _e0.multiplyScalar(1/alto0);
  else{ _e0.set(0,1,0); if(Math.abs(_R.y)>.9) _e0.set(1,0,0); _e0.addScaledVector(_R,-_e0.dot(_R)).normalize(); }
  _e1.crossVectors(_R,_e0);
  // la posa com'è
  _fuori0=0; posa(0); _fuori0=fuori();
  if(_rT!==_rT){ A.giro=undefined; A.misura=null; return; }
  const chiesto=_rT,centro=A.gamba?0:_centro,lo0=_lo,hi0=_hi;
  const w=rampa(_altezza/_l1,K.teso[0],K.teso[1]);
  let psi=0,vuole=chiesto;
  if(w>.02){ const c0=costo(0); if(c0>=K.poco*K.poco){ psi=cerca(c0); posa(psi); if(_rT===_rT) vuole=_rT; else psi=0; } }
  if(w<1){
    // teso: il gomito non dice da che parte è piegato. Braccio: conta il giro in tutto fra busto e palmo, e l'omero ne prende la sua parte.
    // Gamba: il ginocchio guarda dove guarda la punta del piede; a punta tesa, avanti
    let teso;
    posa(0);
    if(A.gamba){
      _x.copy(A.dita).applyQuaternion(_qH); _x.addScaledVector(_giu,-_x.dot(_giu)); const lungo=_x.length();
      teso=0;
      if(lungo>A.K.punta[0]){ _y.crossVectors(_x,_giu).normalize().applyQuaternion(_qPi); portaSu(A.a0,_a,A.c0,_b); teso=stretto(mezzoGiro(A.segno*angolo(_a,_b,_y)),-A.K.teso,A.K.teso)*rampa(lungo,A.K.punta[0],A.K.punta[1]); }
    }else teso=stretto(centro+mezzoGiro(chiesto+_pal-centro-A.K.comodo)*A.K.parte,lo0,hi0);
    vuole=teso+(vuole-teso)*w;
  }
  // Il giro segue il posto giusto di quanto la posa si muove (se è un movimento e non un ribaltamento): così un gesto disegnato, che nei limiti ci sta, resta
  // com'è. Quello che avanza (un ribaltamento della posa, la correzione che comincia) arriva per gradi, come una molla senza rimbalzo
  const nuovo=daCapo||A.giro===undefined;
  let giro=segue(A.G,vuole,(chiesto-A.chiesto)*w,dt,nuovo);
  A.chiesto=chiesto; A.vuole=vuole;
  // il gomito che dà quel giro (l'angolo sul cerchio cresce quasi come il giro)
  posa(psi);
  let s1=mezzoGiro(_rT-giro);
  if(Math.abs(s1)>K.vicino){
    // prima il passo che di solito basta; se no si guarda tutto il cerchio, si prende il tratto dove quel giro c'è e lì si dimezza
    let p1=psi-A.segno*s1/GRADI; posa(p1); s1=mezzoGiro(_rT-giro);
    if(!(Math.abs(s1)<=K.vicino)){
      const q=2*Math.PI/K.cerchio; let pa=psi,sa=NaN,meglio=psi,poco=Infinity,p0=NaN,s0=0; p1=NaN;
      for(let n=0;n<=K.cerchio;n++){
        const pb=psi+A.segno*(n&1?-1:1)*((n+1)>>1)*q; posa(pb); const sb=mezzoGiro(_rT-giro);      // prima vicino a dove sta bene, poi sempre più lontano
        if(sb===sb&&Math.abs(sb)<poco){ poco=Math.abs(sb); meglio=pb; }
        if(n>1){ const pv=pb-A.segno*(n&1?-1:1)*q; posa(pv); const sv=mezzoGiro(_rT-giro); if(sv===sv&&sb===sb&&sv*sb<=0&&Math.abs(sv-sb)<90){ p0=pv; s0=sv; p1=pb; s1=sb; break; } }
        else if(n===1&&sa===sa&&sb===sb&&sa*sb<=0&&Math.abs(sa-sb)<90){ p0=pa; s0=sa; p1=pb; s1=sb; break; }
        if(n===0){ pa=pb; sa=sb; }
      }
      if(p1===p1){ for(let n=0;n<K.fine;n++){ const m=(p0+p1)/2; posa(m); const sm=mezzoGiro(_rT-giro); if(sm*s0<=0){ p1=m; s1=sm; } else { p0=m; s0=sm; } } posa(p1); }
      else{ posa(meglio); if(_rT!==_rT) posa(psi); if(_rT===_rT){ giro=_rT; A.G.v=_rT; A.G.vel*=.5; } }      // quel giro sul cerchio non c'è: il più vicino, e si riparte da lì
    }
  }
  A.giro=giro;
  // le ossa: quello sopra con il cardine del gomito; quello sotto verso la mano, e per il braccio girato quanto il palmo (la pelle lo distribuisce dal gomito al polso)
  _fx.copy(_h);      // allinea usa _x e _y
  if(!allinea(radice,A.R,_su,_fx,_qPi,_qa)) return;
  _qa.invert();
  if(A.gamba){
    cavigliaDentro(A);
    misura(A,NaN);
    if(!allinea(mezzo,A.M,_giu,_fx,_qa,_qb)) return;
  }else{
    polsoDentro(A);
    // il palmo oltre il mezzo giro: cede la mano, dalla parte dov'era, e ci arriva per gradi
    let pal=giroPalmo(A);
    // A braccio teso il cardine del gomito lo sceglie questo passo, quindi il limite vale sempre: la mano finisce dov'è lo stato, che non salta mai
    { const vuoleP=stretto(pal,A.K.palmo[0],A.K.palmo[1]),p=stretto(segue(A.P,vuoleP,vuoleP-A.vuoleP,dt,nuovo||A.P.v===undefined),A.K.palmo[0],A.K.palmo[1]),oltre=mezzoGiro(pal-p);
      A.P.v=p; A.vuoleP=vuoleP; pal=p;
      if(Math.abs(oltre)>.5) _qH.premultiply(_q.setFromAxisAngle(_giu,-A.segno*oltre/GRADI)); else pal+=oltre; }
    misura(A,pal);
    _b.copy(_fx).applyAxisAngle(_giu,A.segno*stretto(pal,A.K.torce[0],A.K.torce[1])/GRADI);
    if(!allinea(mezzo,A.M,_giu,_b,_qa,_qb)) return;
  }
  fine.quaternion.copy(_qb.invert()).multiply(_qH).normalize();
}

// ---------- collo e schiena: un pezzo sull'altro si piega e gira quanto dice la guida ----------
// rel: l'orientamento di «sopra» visto da «sotto». Se è oltre il limite scrive in out quello al limite e risponde true
function pezzoDentro(rel,L,out){
  _u.copy(SU).applyQuaternion(rel);
  const piega=Math.acos(stretto(_u.y,-1,1))*GRADI,lato=Math.hypot(_u.x,_u.z)||1,av=_u.z/lato,fi=Math.abs(_u.x)/lato;
  _qs.setFromUnitVectors(SU,_u); _qt.copy(_qs).invert().multiply(rel);      // prima gira su se stesso, poi si piega
  const gira=mezzoGiro(2*Math.atan2(_qt.y,_qt.w)*GRADI),lim=piega>1?1/Math.hypot(av/(av>0?L.avanti:L.indietro),fi/L.lato):L.lato;
  const p2=Math.min(piega,lim),g2=stretto(gira,-L.gira,L.gira);
  if(piega-p2<.5&&Math.abs(gira-g2)<.5) return false;
  _k.set(_u.z,0,-_u.x); if(_k.lengthSq()<1e-10) _qs.identity(); else _qs.setFromAxisAngle(_k.normalize(),p2/GRADI);
  out.copy(_qs).multiply(_qt.setFromAxisAngle(SU,g2/GRADI)); return true;
}
const _qB=Q(),_qT=Q(),_qD=Q(),_qw=[Q(),Q(),Q(),Q()],_pp=V(),_UNO=Q();
function ordinaSchiena(C){
  const W=C.vere,O=C.ossa,petto=W.petto,S=C.schiena,n=S.length; if(!W.fila) return;
  petto.updateWorldMatrix(true,false); quat(O.bacino,_qB); quat(petto,_qT);
  if(!pezzoDentro(_q.copy(_qB).invert().multiply(_qT),G.schiena,_q2)) return;
  // il petto resta dov'è (porta le braccia e la palla): è il bacino a seguirlo, e ogni osso della schiena fa la sua parte
  _pp.setFromMatrixPosition(petto.matrixWorld);
  for(let i=0;i<n;i++) quat(S[i],_qw[i]);
  _qD.copy(_qT).multiply(_q2.invert()).multiply(_q.copy(_qB).invert());      // di quanto gira il bacino, nel mondo
  quat(O.bacino.parent,_q); _qa.copy(_qD).multiply(_qB); O.bacino.quaternion.copy(_q.invert()).multiply(_qa).normalize();
  for(let i=0;i<n;i++){ _qb.copy(_UNO).slerp(_qD,(n-1-i)/n).multiply(_qw[i]); S[i].quaternion.copy(_qa.invert()).multiply(_qb).normalize(); _qa.copy(_qb); }
  petto.updateWorldMatrix(true,false); _x.setFromMatrixPosition(petto.matrixWorld); _y.setFromMatrixPosition(O.bacino.matrixWorld).add(_pp).sub(_x);
  O.bacino.position.copy(O.bacino.parent.worldToLocal(_y));
}
function ordinaCollo(C){
  const O=C.ossa,petto=C.vere.petto; if(!O.testa||!O.collo) return;
  O.testa.updateWorldMatrix(true,false); quat(petto,_qT); quat(O.testa,_qB);
  if(!pezzoDentro(_q.copy(_qT).invert().multiply(_qB),G.collo,_q2)) return;
  quat(O.testa.parent,_q); O.testa.quaternion.copy(_q.invert()).multiply(_qT).multiply(_q2).normalize();      // cede la testa
}

export function ordinaOssa(R,dt,daCapo=false){
  const C=R.corpo,W=C&&C.vere; if(!W||SPENTE.si) return;
  ordinaSchiena(C); ordinaCollo(C);
  // il busto, per il gomito e il ginocchio che girano: dal bacino al collo, largo quanto le spalle
  const O=C.ossa; (O.collo||W.petto).updateWorldMatrix(true,false); O.bracD.updateWorldMatrix(true,false); O.bracS.updateWorldMatrix(true,false);
  _b0.setFromMatrixPosition(O.bacino.matrixWorld); _b1.setFromMatrixPosition((O.collo||W.petto).matrixWorld);
  _raggio=K.busto*_x.setFromMatrixPosition(O.bracD.matrixWorld).distanceTo(_y.setFromMatrixPosition(O.bracS.matrixWorld));
  quat(O.bacino,_q); _px.set(1,0,0).applyQuaternion(_q);
  _petto=W.petto;
  solidi(C,W);
  for(let n=0;n<4;n++) ordinaArto(W.arti[n],n,dt,daCapo);
}
// Per le prove e le sonde: di quanti metri, con le ossa come sono adesso, ogni arto [braccio destro, sinistro, gamba destra, sinistra] entra nel corpo
export function corpoDentro(C){
  const W=C.vere,O=C.ossa; C.radice.updateWorldMatrix(true,true); quat(O.bacino,_q); solidi(C,W);
  return W.arti.map((A,n)=>{
    _E.setFromMatrixPosition(A.mezzo.matrixWorld); _H.setFromMatrixPosition(A.fine.matrixWorld); quat(A.fine,_qH);
    let piu=0;
    for(const [f,r] of A.gamba?K.corpo.gamba:K.corpo.braccio){
      if(f<=1) _sp.lerpVectors(_E,_H,f); else _sp.copy(A.gamba?A.dita:A.F.a).applyQuaternion(_qH).multiplyScalar((f-1)*_metro).add(_H);
      piu=Math.max(piu,dentroCorpo(_sp,r*_metro,n)/(n<2?1:K.corpo.meta));
    }
    return piu;
  });
}
// Solo per le sonde: spegne il passo, per misurare la stessa partita con le ossa com'erano
export const SPENTE={si:false};
// Le misure dell'ultima volta, per le prove e le sonde: per ogni arto {giro, guida, palmo, piega} in gradi (null se non misurabile)
export const misureOssa=C=>C.vere.arti.map(A=>A.misura?{gamba:A.gamba,lato:A.lato,...A.misura}:null);
