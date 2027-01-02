// GIUNTURE POSSIBILI (v2.86, Ale 31/12: «Devi sistemare anche questo: le giunture oltre il limite»).
// Due giunture girano solo fin dove gira quella di una persona, in qualsiasi movimento, anche in quelli copiati dai video (dove una mano sott'acqua o mossa si
// legge male e il palmo arrivava anche dalla parte opposta a quella possibile):
// - l'avambraccio: il palmo gira un quarto di giro per parte dal pollice in alto. Oltre, la mano gira su se stessa fino al limite; il polso resta dov'è;
// - l'anca: a ginocchio piegato lo stinco gira attorno alla coscia fino al limite; il ginocchio resta dov'è, il piede segue lo stinco.
// v2.89, una terza:
// - la coscia: quanto può allontanarsi dal «dritta in giù» del bacino dipende da dove va (davanti fino al petto, di lato molto meno, dietro e verso l'altra
//   gamba poco: la tabella `anca.verso` della guida). Oltre, la coscia torna verso il basso restando nella sua direzione; ginocchio e piede la seguono, e non
//   salgono per questo verso il pelo dell'acqua. Il centroboa seduto nel duello la apriva di lato fino a 119° (una persona arriva a 65).
// Le misure sono le stesse della guida (giunture.js: `avambraccio` e `ancaGira`), rifatte qui senza creare oggetti perché si fanno a ogni fotogramma per ogni
// giocatore. Dove la misura smette di avere senso (gomito o ginocchio quasi distesi) la correzione scende a zero, e una giuntura chiesta proprio dalla parte
// opposta torna al centro invece di saltare da un limite all'altro; in più l'osso ricorda di quanto è stato corretto, e la correzione cambia senza scatti (`segue`, più sotto).
// Si chiama prima di mettere la palla nella mano: la palla segue il palmo.
// v2.90, una quarta:
// - la spalla: il braccio gira su se stesso fino al limite della guida (`spalla.gira`, al massimo 15° oltre). Oltre, non si tocca la mano: è il gomito che gira
//   attorno alla linea spalla-polso finché la spalla torna possibile, e il braccio intero (avambraccio e mano compresi) lo segue, come fa una persona che deve
//   tenere la mano lì. Il gomito va dalla parte più vicina e poi ci resta; non manda il braccio più dietro le spalle o più attraverso il petto di com'era.
//   Non per il braccio che tiene la palla: con il braccio caricato per il tiro chi lancia gira la spalla più di quanto dice la guida, e fermarla lì cambiava la
//   presa della palla.
// Ogni osso che il passo gira porta scritto di quanti gradi (`correzione`): le prove dei movimenti copiati dai video chiedono che il corpo sia quello del video
// tranne, di quei gradi, dove il video porta una giuntura oltre il limite. Solo disegno.
import * as THREE from 'three';
import {GIUNTURE} from './giunture.js';
import { quatMondo } from './ossa-mondo.js';

export const GIUNTURE_POSSIBILI=Object.freeze({
  avambraccio:90,                        // gradi per parte dal pollice in alto (guida: 80-90)
  anca:70,                               // gradi per parte: la guida dice 50, e fino a 20 in più non si vede (chi fa la bicicletta ci arriva)
  coscia:15,                             // gradi oltre il limite della guida (`GIUNTURE.anca.verso`) a cui la coscia si ferma: fino al limite non si tocca niente
  spalla:15,                             // lo stesso per il braccio che gira su se stesso (`GIUNTURE.spalla.gira`)
  gomitoSpalla:Object.freeze([18,30,165,172]), // gradi di piega del gomito fra cui la spalla si misura (la guida: da 30 a 165)
  spallaAlta:Object.freeze([110,125]),   // gradi dal basso: fino a 110 la spalla si misura (`GIUNTURE.spalla.finoA`), da lì a 125 la correzione esce
  gomitoPasso:4, gomitoGira:120,         // gradi: il posto del gomito si cerca a passi di 4 fino a 120 per parte
  gomitoLato:3,                          // gradi: sotto, il gomito sceglie la parte più vicina; sopra, resta dalla parte dov'è già
  gomitoSegue:450,                       // gradi al secondo: quanto il gomito può seguire gratis la posa che gira la spalla (senza tetto: 1,6 salti forti dei gomiti al minuto per giocatore invece di 0,9)
  gomito:Object.freeze([25,37,153,165]), // gradi di piega fra cui l'avambraccio si misura: da 25 a 37 la correzione entra, da 153 a 165 esce
  ginocchio:Object.freeze([25,37]),      // lo stesso per l'anca
  largo:Object.freeze([0.35,0.5]),       // con la coscia quasi tutta di lato l'anca non si misura
  rampa:30,                              // gradi: a meno di tanto dall'esatto contrario la giuntura torna verso il centro
  pelo:-0.15,                            // metri: il limite dell'anca non alza un piede più su di così sotto il pelo dell'acqua
  morbido:15,                            // gradi prima del limite da cui la giuntura comincia a frenare
  uguale:0.05,                           // gradi sotto cui non si tocca niente
  // gradi al secondo: di quanto il limite può girare un osso in più di quanto lo gira già la posa. La mano (mezzo giro in un quarto di secondo) e lo
  // stinco, più piano perché in fondo ha il piede, che per ogni grado fa molta più strada delle dita
  svelto:Object.freeze({mano:720,stinco:240,coscia:240,spalla:240}),
  spinta:Object.freeze({mano:10000,stinco:2400,coscia:2400,spalla:2400}),      // gradi al secondo ogni secondo: a tutta velocità in meno di un decimo di secondo
});
export const FERME={ si:false, coscia:false, spalla:false };      // solo per le prove: con `si` il passo non fa niente, con `coscia` non ferma la coscia, con `spalla` la spalla

const G=GIUNTURE_POSSIBILI,GRADI=180/Math.PI;
const V=()=>new THREE.Vector3(),_S=V(),_E=V(),_H=V(),_a=V(),_f=V(),_c=V(),_p=V(),_t=V(),_x=V(),_sin=V(),_su=V(),_av=V(),_r=V(),_v=V(),_n=V(),_ps=V(),_pu=V(),_pa=V();
const _q=new THREE.Quaternion(),_qp=new THREE.Quaternion(),_giro=new THREE.Quaternion();
const stretto=(x,a,b)=>x<a?a:x>b?b:x;
const mezzoGiro=g=>g-360*Math.round(g/360);
// l'angolo che una persona fa al posto di x: uguale fino a `morbido` gradi dal limite, poi si avvicina al limite senza toccarlo (niente spigolo: una posa che
// supera il limite di corsa non si ferma di colpo); vicino all'esatto contrario torna verso il centro
const tenda=(x,mezzo)=>{ const a=Math.abs(x),k=G.morbido; return a<=mezzo-k?x:Math.sign(x)*(mezzo-k*Math.exp((mezzo-k-a)/k))*Math.min(1,(180-a)/G.rampa); };
// come `tenda`, per un angolo che ha un limite solo (la coscia dal «dritta in giù»): uguale fino al limite, poi si avvicina a limite + `oltre` senza toccarlo
const tendaSu=(x,limite,oltre)=>x<=limite?x:limite+oltre*(1-Math.exp((limite-x)/oltre));
// il limite della guida per la coscia che va verso `verso` gradi attorno al corpo (0 avanti, 90 in fuori, 180 dietro, -90 verso l'altra gamba)
function limiteCoscia(verso){
  const T=GIUNTURE.anca.verso;
  for(let i=1;i<T.length;i++) if(verso<=T[i][0]){ const a=T[i-1],b=T[i]; return a[1]+(b[1]-a[1])*(verso-a[0])/(b[0]-a[0]); }
  return T[T.length-1][1];
}
// Le gambe non escono dall'acqua. Portando la coscia di `gradi` (negativi: verso il basso del bacino, attorno a `_n`) (dall'anca `_S`) ginocchio (`_E`) e piede (`_H`) fanno un arco: rende i gradi a
// cui fermarsi perché nessuno dei due salga sopra `pelo`, o più su di dov'è se è già più su
function cosciaSottoIlPelo(gradi){
  if(gradi===0) return 0;
  let fin=gradi;
  for(const P of [_E,_H]){
    _v.copy(P).sub(_S);
    const lungo=_n.y*_n.dot(_v),cs=_v.y-lungo,sn=_n.z*_v.x-_n.x*_v.z,tetto=Math.max(P.y,G.pelo)+1e-4,tutto=-gradi/GRADI;
    let sotto=P.y;
    for(let i=1;i<=8;i++){
      const y=_S.y+lungo+cs*Math.cos(tutto*i/8)+sn*Math.sin(tutto*i/8);
      if(y>tetto){ const fermo=gradi*(i-1+(tetto-sotto)/(y-sotto))/8; if(Math.abs(fermo)<Math.abs(fin)) fin=fermo; break; }
      sotto=y;
    }
  }
  return fin;
}
// La spalla come la misura la guida (`spallaGira`): quanto il braccio gira su se stesso, dal gomito che sta a `phi` gradi attorno alla linea spalla-polso
// (`_n`; centro del giro `_c`, raggio `_r`, `_t` = `_n` × `_r`; spalla `_S`, polso `_H`; petto `_ps`, `_pu`, `_pa`). Lascia in `_alto` quanto è alto il braccio
// e in `_oltreD`, `_oltreI` di quanto passa il limite dietro la linea delle spalle e attraverso il petto
let _alto=0,_oltreD=0,_oltreI=0;
function giroSpalla(phi,destro){
  const cs=Math.cos(phi/GRADI),sn=Math.sin(phi/GRADI),k=destro?-1:1;
  _v.copy(_c).addScaledVector(_r,cs).addScaledVector(_t,sn);_a.copy(_v).sub(_S).normalize();_f.copy(_H).sub(_v).normalize();
  const ax=_a.dot(_ps)*k,ay=_a.dot(_pa),az=-_a.dot(_pu),fx=_f.dot(_ps)*k,fy=_f.dot(_pa),fz=-_f.dot(_pu);      // [in fuori, in avanti, in giù] rispetto al petto
  const u=az>-0.999?1/(1+az):0,rx=-ax*ay*u,ry=az+ax*ax*u,rz=-ay;      // «avambraccio in avanti» portato dal braccio lungo il fianco fin dov'è il braccio
  const fa=fx*ax+fy*ay+fz*az,px=fx-ax*fa,py=fy-ay*fa,pz=fz-az*fa,D=GIUNTURE.spalla.dietro;      // l'avambraccio, di traverso al braccio
  _alto=Math.acos(stretto(az,-1,1))*GRADI;
  _oltreD=(ay<0?Math.asin(stretto(-ay,-1,1))*GRADI:0)-(_alto<=60?D[0]:_alto<=90?D[0]+(D[1]-D[0])*(_alto-60)/30:D[1]+(D[2]-D[1])*(_alto-90)/90);
  _oltreI=(ax<0&&ay>0?Math.asin(stretto(-ax,-1,1))*GRADI:0)-GIUNTURE.spalla.incrocia;
  return Math.atan2((ry*pz-rz*py)*ax+(rz*px-rx*pz)*ay+(rx*py-ry*px)*az,rx*px+ry*py+rz*pz)*GRADI;
}
// Il giro più piccolo del gomito da una parte (`verso` 1 o -1) che riporta la spalla entro `meta` gradi senza mandare il braccio più dietro le spalle o più
// attraverso il petto di com'era (`d0`, `i0`). NaN se da quella parte non c'è
function cercaGomito(verso,prima,meta,d0,i0,destro){
  for(let i=1,n=G.gomitoGira/G.gomitoPasso;i<=n;i++){
    const g=Math.abs(giroSpalla(verso*i*G.gomitoPasso,destro));
    if(g<=meta&&_oltreD<=d0+1&&_oltreI<=i0+1) return verso*G.gomitoPasso*(prima>meta&&prima>g?i-1+(prima-meta)/(prima-g):i);
    prima=g;
  }
  return NaN;
}
const angolo=(asse,da,a)=>Math.atan2(asse.dot(_x.crossVectors(da,a)),da.dot(a))*GRADI;      // gradi da `da` ad `a` girando attorno all'asse
function gira(osso,asse,gradi){      // gira l'osso (e quello che gli è attaccato) attorno a un asse del mondo che passa per la sua giuntura
  // v3.00: qui il corpo è sempre aggiornato (all'ingresso, e dopo ogni giro dall'osso girato in giù): si legge senza risalire
  _giro.setFromAxisAngle(asse,gradi/GRADI);quatMondo(osso,_q).premultiply(_giro);quatMondo(osso.parent,_qp).invert();
  osso.quaternion.copy(_qp.multiply(_q)).normalize();osso.updateWorldMatrix(false,true);
}
// Niente scatti. Quello che si ricorda sull'osso è la correzione (`torna`: di quanti gradi è girato rispetto alla posa), non l'angolo: dove il limite non
// conta (peso 0: gomito o ginocchio distesi, mano con la palla, esultanza registrata) la correzione torna a zero qualunque cosa faccia la posa, e non è mai più
// grande di quella che il limite chiede. La correzione va verso quella chiesta (`vuole`) per la strada più corta: gratis quanto serve per tenere fermo il
// disegno mentre la posa va oltre il limite o ne torna (mai più in fretta della posa, e solo contro il suo movimento), il resto con una velocità sua, che
// parte da ferma, cresce di `spinta` gradi al secondo ogni secondo fino a `svelto` e frena prima di arrivare. Con `comunque` (gradi al secondo; il gomito della
// spalla, dove la correzione non ha lo stesso verso dell'angolo misurato) la parte gratis vale in tutti e due i versi, ma al massimo a quella velocità. Tra due angoli possibili il disegno passa dal
// mezzo, mai dall'esatto contrario: lì la correzione chiesta vale mezzo giro. Ricordando l'angolo, con un peso a metà la mano o lo stinco restavano dall'altra
// parte per quasi un secondo (il piede del centroboa seduto usciva dall'acqua).
function segue(osso,g,vuole,svelto,spinta,dt,daCapo,comunque=0){
  const m=osso.userData,era=m.torna;
  let d=vuole,corre=0;
  if(!daCapo&&dt>0&&era!==undefined){
    const strada=mezzoGiro(vuole-era),posata=mezzoGiro(g-m.gradi);
    const posa=comunque||strada*posata<0?Math.sign(strada)*Math.min(Math.abs(strada),Math.abs(posata),Math.abs(mezzoGiro(vuole-m.vuole)),comunque?comunque*dt:360):0,resta=strada-posa,cambia=spinta*dt;
    corre=stretto(Math.sign(resta)*Math.min(svelto,Math.sqrt(2*spinta*Math.abs(resta))),(m.corre||0)-cambia,(m.corre||0)+cambia);
    let passo=corre*dt;
    if(passo*resta>0&&Math.abs(passo)>=Math.abs(resta)||Math.abs(resta)<=cambia*dt&&Math.abs(corre)<=cambia*1.5){ passo=resta; corre=0; }      // arrivato: non passa oltre
    d=mezzoGiro(era+posa+passo);
  }
  m.torna=d;m.gradi=g;m.vuole=vuole;m.corre=corre;m.gira=mezzoGiro(g+d);      // `gira`: l'angolo che si disegna (lo legge tests/corpo-possibile-v286.mjs)
  return d;
}
// Le gambe non escono dall'acqua (regola di Ale). Girando lo stinco di `gradi` attorno alla coscia (`_a`, dal ginocchio `_E`) il piede (`_H`) fa un arco:
// rende i gradi a cui fermarsi perché l'arco non porti il piede sopra `pelo`, o più su di dov'è se è già più su
function sottoIlPelo(gradi,destro){
  if(gradi===0) return 0;
  _v.copy(_H).sub(_E);
  const lungo=_a.y*_a.dot(_v),cs=_v.y-lungo,sn=_a.z*_v.x-_a.x*_v.z,tetto=Math.max(_H.y,G.pelo)+1e-4,tutto=(destro?gradi:-gradi)/GRADI;
  let sotto=_H.y;
  for(let i=1;i<=8;i++){
    const y=_E.y+lungo+cs*Math.cos(tutto*i/8)+sn*Math.sin(tutto*i/8);
    if(y>tetto) return gradi*(i-1+(tetto-sotto)/(y-sotto))/8;
    sotto=y;
  }
  return gradi;
}
// Di quanti gradi i passi che tengono il corpo possibile (questo e mani-fuori.js) hanno girato in questo fotogramma l'osso, o uno di quelli a cui è attaccato
export function correzione(osso){ let g=0; for(let o=osso;o&&o.isBone;o=o.parent) g+=o.userData.corretto||0; return g; }
const LIMITATE=['bracD','bracS','avamD','avamS','manoD','manoS','cosciaD','cosciaS','gambaD','gambaS'],CON_MEMORIA=['bracD','bracS','manoD','manoS','cosciaD','cosciaS','gambaD','gambaS'];
// Torna vero se ha toccato qualcosa (chi chiama rilegge le giunture). misura: se c'è, ci scrive i gradi prima della correzione (per le prove).
// conPalla: 'D' o 'S', la mano che tiene la palla: quella sta sotto la palla come nei video e come l'ha corretta Ale, e non si gira.
// dt: secondi dal fotogramma prima (senza, o con daCapo, non c'è un prima: l'osso va subito dove chiede il limite)
// aggiornato (v3.00): chi chiama ha appena aggiornato tutto il corpo e da allora non ha mosso ossa (pose.js, dopo lisciaCorpo)
export function giunturePossibili(R,misura=null,conPalla=null,dt=0,daCapo=false,forza=1,aggiornato=false){
  const C=R.corpo,O=C&&C.ossa; if(!O) return false;
  for(const k of LIMITATE) O[k].userData.corretto=0;
  if(FERME.si){ for(const k of CON_MEMORIA) O[k].userData.torna=O[k].userData.gira=undefined; return false; }
  if(!aggiornato) R.g.updateWorldMatrix(true,true);
  let toccato=false;
  quatMondo(O.bacino,_q);_sin.set(1,0,0).applyQuaternion(_q);_su.set(0,1,0).applyQuaternion(_q);_av.set(0,0,1).applyQuaternion(_q);
  const petto=C.schiena&&(C.schiena.find(o=>o.name==='spine_03')||C.schiena[C.schiena.length-1]);
  if(petto){ quatMondo(petto,_q);_ps.set(1,0,0).applyQuaternion(_q);_pu.set(0,1,0).applyQuaternion(_q);_pa.set(0,0,1).applyQuaternion(_q); }
  for(const l of ['D','S']){
    const destro=l==='D';
    const mano=O['mano'+l],brac=O['brac'+l];
    // spalla: quanto il braccio gira su se stesso. Oltre il limite il gomito gira attorno alla linea spalla-polso (la mano resta dov'è, il braccio intero la segue)
    _S.setFromMatrixPosition(brac.matrixWorld);_E.setFromMatrixPosition(O['avam'+l].matrixWorld);_H.setFromMatrixPosition(mano.matrixWorld);
    _n.copy(_H).sub(_S);
    const lungo=_n.length();
    let vuoleS=0,gS=brac.userData.gradi||0;
    if(petto&&lungo>1e-3&&!FERME.spalla){
      _n.multiplyScalar(1/lungo);_r.copy(_E).sub(_S);_c.copy(_S).addScaledVector(_n,_r.dot(_n));_r.copy(_E).sub(_c);_t.crossVectors(_n,_r);
      const piega=Math.acos(stretto(_a.copy(_E).sub(_S).normalize().dot(_f.copy(_H).sub(_E).normalize()),-1,1))*GRADI,K=G.gomitoSpalla,g0=giroSpalla(0,destro);
      const peso=(l===conPalla?0:forza)*stretto((piega-K[0])/(K[1]-K[0]),0,1)*stretto((K[3]-piega)/(K[3]-K[2]),0,1)*stretto((G.spallaAlta[1]-_alto)/(G.spallaAlta[1]-G.spallaAlta[0]),0,1);
      if(misura) misura['spallaGira'+l]=g0;
      gS=g0;
      if(peso>0&&Math.abs(g0)>GIUNTURE.spalla.gira){
        const meta=tendaSu(Math.abs(g0),GIUNTURE.spalla.gira,G.spalla),d0=Math.max(0,_oltreD),i0=Math.max(0,_oltreI),era=brac.userData.torna||0,parte=era<0?-1:1;
        let phi=cercaGomito(parte,Math.abs(g0),meta,d0,i0,destro);
        if(Math.abs(era)<G.gomitoLato||phi!==phi){ const altra=cercaGomito(-parte,Math.abs(g0),meta,d0,i0,destro); if(altra===altra&&!(Math.abs(phi)<=Math.abs(altra))) phi=altra; }
        if(phi===phi) vuoleS=phi*peso;
      }
    }
    const dS=segue(brac,gS,vuoleS,G.svelto.spalla,G.spinta.spalla,dt,daCapo,G.gomitoSegue);
    if(Math.abs(dS)>G.uguale&&lungo>1e-3){ gira(brac,_n,dS); brac.userData.corretto=Math.abs(dS); toccato=true; }
    // avambraccio: 0 con il pollice dalla parte del braccio, + palmo in giù, - palmo in su
    _S.setFromMatrixPosition(O['brac'+l].matrixWorld);_E.setFromMatrixPosition(O['avam'+l].matrixWorld);_H.setFromMatrixPosition(mano.matrixWorld);
    _a.copy(_E).sub(_S).normalize();_f.copy(_H).sub(_E).normalize();_c.crossVectors(_a,_f);
    quatMondo(mano,_q);_p.set(0,0,1).applyQuaternion(_q);_p.addScaledVector(_f,-_p.dot(_f));
    let g=mano.userData.gradi||0,vuole=0;      // dove l'angolo non si misura (braccio teso del tutto) la correzione torna piano a zero
    if(_c.lengthSq()>1e-6&&_p.lengthSq()>1e-4){
      const piega=Math.acos(stretto(_a.dot(_f),-1,1))*GRADI,phi=angolo(_f,_c.normalize(),_p.normalize());
      const peso=l===conPalla?0:forza*stretto((piega-G.gomito[0])/(G.gomito[1]-G.gomito[0]),0,1)*stretto((G.gomito[3]-piega)/(G.gomito[3]-G.gomito[2]),0,1);
      g=destro?mezzoGiro(180-phi):phi;vuole=(tenda(g,G.avambraccio)-g)*peso;
      if(misura) misura['avambraccio'+l]=g;
    }
    let d=segue(mano,g,vuole,G.svelto.mano,G.spinta.mano,dt,daCapo);
    if(Math.abs(d)>G.uguale){ gira(mano,_f,destro?-d:d); mano.userData.corretto=Math.abs(d); toccato=true; }
    // coscia: quanto è lontana dal «dritta in giù» del bacino (0-180) e verso dove va; la correzione la riporta verso il basso, nella stessa direzione
    const gamba=O['gamba'+l],coscia=O['coscia'+l];
    _S.setFromMatrixPosition(coscia.matrixWorld);_E.setFromMatrixPosition(gamba.matrixWorld);_H.setFromMatrixPosition(O['piede'+l].matrixWorld);
    _a.copy(_E).sub(_S).normalize();
    const teta=Math.acos(stretto(-_a.dot(_su),-1,1))*GRADI,verso=Math.atan2(_a.dot(_sin)*(destro?-1:1),_a.dot(_av))*GRADI;
    _n.crossVectors(_su,_a);      // girando attorno a questo asse la coscia torna verso il basso del bacino
    g=teta;vuole=0;
    if(_n.lengthSq()>1e-6){
      _n.normalize();
      vuole=FERME.coscia?0:cosciaSottoIlPelo((tendaSu(teta,limiteCoscia(verso),G.coscia)-teta)*forza);
      if(misura) misura['anca'+l]=teta;
    }
    d=segue(coscia,g,vuole,G.svelto.coscia,G.spinta.coscia,dt,daCapo);
    coscia.userData.alza=0;
    if(Math.abs(d)>G.uguale&&_n.lengthSq()>0.5){
      const giro=-d/GRADI,cs=Math.cos(giro);_v.copy(_H).sub(_S);
      coscia.userData.alza=_v.y*(cs-1)+(_n.z*_v.x-_n.x*_v.z)*Math.sin(giro)+_n.y*_n.dot(_v)*(1-cs);      // di quanti metri alza il piede
      gira(coscia,_n,-d); coscia.userData.corretto=Math.abs(d); toccato=true;
    }
    // anca: 0 con lo stinco dietro alla coscia come chi sta seduto, + piede verso l'altra gamba, - in fuori
    _S.setFromMatrixPosition(O['coscia'+l].matrixWorld);_E.setFromMatrixPosition(gamba.matrixWorld);_H.setFromMatrixPosition(O['piede'+l].matrixWorld);
    _a.copy(_E).sub(_S).normalize();_t.copy(_H).sub(_E).normalize();
    const avanti=_a.dot(_av),giu=-_a.dot(_su),largo=Math.hypot(avanti,giu),piega=Math.acos(stretto(_a.dot(_t),-1,1))*GRADI;
    const si=forza*stretto((piega-G.ginocchio[0])/(G.ginocchio[1]-G.ginocchio[0]),0,1)*stretto((largo-G.largo[0])/(G.largo[1]-G.largo[0]),0,1);
    g=gamba.userData.gradi||0;vuole=0;
    if(largo>0.05){
      _r.copy(_av).multiplyScalar(-giu/largo).addScaledVector(_su,-avanti/largo);_r.addScaledVector(_a,-_r.dot(_a));_t.addScaledVector(_a,-_t.dot(_a));
      if(_r.lengthSq()>1e-6&&_t.lengthSq()>1e-6){
        const phi=angolo(_a,_r.normalize(),_t.normalize());
        g=destro?phi:-phi;vuole=(tenda(g,G.anca)-g)*si;
        vuole=sottoIlPelo(vuole,destro);      // fermata la correzione chiesta, non quella in corso: fermare anche quella dava scatti allo stinco (12° in un fotogramma)
        if(misura&&si>0) misura['ancaGira'+l]=g;
      }
    }
    d=segue(gamba,g,vuole,G.svelto.stinco,G.spinta.stinco,dt,daCapo);
    gamba.userData.alza=0;
    if(Math.abs(d)>G.uguale){
      // di quanti metri la correzione alza il piede: lo guarda tests/corpo-possibile-v286.mjs, perché un limite non porti mai un piede fuori dall'acqua
      const giro=(destro?d:-d)/GRADI,c=Math.cos(giro);_t.copy(_H).sub(_E);
      gamba.userData.alza=_t.y*(c-1)+(_a.z*_t.x-_a.x*_t.z)*Math.sin(giro)+_a.y*_a.dot(_t)*(1-c);
      gira(gamba,_a,destro?d:-d); gamba.userData.corretto=Math.abs(d); toccato=true;
    }
  }
  return toccato;
}
