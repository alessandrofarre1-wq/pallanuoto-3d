// MANI FUORI DAL CORPO (v2.86, Ale 31/12: «La mano entra dentro la spalla», «Devi sistemare anche questo: … le mani nel corpo»).
// La mano e l'avambraccio non entrano nel proprio corpo: busto, testa, spalla, l'altro braccio, le cosce. Dove la posa ce li mette, il polso esce dalla parte
// più vicina e il gomito si piega di conseguenza; la mano resta girata com'era. Vale per tutti i movimenti. Il corpo pieno è fatto di forme semplici con le
// misure del modello: una lastra fra anche e spalle, una palla per la testa e una per la spalla, un tubo per braccia e cosce.
// Niente scatti: lo spostamento del polso cambia al massimo di `svelto` metri al secondo, partendo e fermandosi piano (`versoPiano`). Una mano dentro il
// corpo esce in pochi fotogrammi; una che ci passa attraverso di corsa per un paio di fotogrammi esce meno. Si chiama dopo giunture-possibili.js (che
// azzera i gradi scritti sulle ossa) e prima di mettere la palla nella mano. Solo disegno.
import * as THREE from 'three';
import { portaPolso } from './palla-video.js';
import { quatMondo } from './ossa-mondo.js';

export const MANI_FUORI=Object.freeze({
  // metri del modello. busto: mezza profondità della lastra; spalle, anche: quanto della larghezza di spalle e anche prende; vita: di quanto comincia sopra le
  // anche (parte del busto); avanti: di quanto sta davanti alle giunture; testa: [su, avanti, raggio] dall'osso della testa; spalla, omero, coscia: raggi
  busto:.115, spalle:.46, anche:.4, vita:.16, avanti:.03, testa:Object.freeze([.124,-.01,.145]), spalla:.07, omero:.06, coscia:.085,
  // i punti del braccio che si guardano: [dove (0 gomito, 1 polso, oltre = lungo la mano, in metri), raggio]
  punti:Object.freeze([[.5,.038],[1,.032],[1.055,.03],[1.12,.022]]),
  poco:.012,                             // di tanto si può entrare: è il contatto di una mano appoggiata
  spinta:.12,                            // al massimo tanto per volta
  volte:2,
  svelto:2,                            // metri al secondo: quanto in fretta può cambiare lo spostamento del polso
  slancio:70,                          // metri al secondo ogni secondo: lo spostamento non parte e non si ferma di colpo
});
export const DENTRO={ lascia:false };    // solo per le prove: a «vero» il passo non sposta niente (misura soltanto)

const K=MANI_FUORI,V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
const _c=[V(),V(),V(),V()],_cm=V(),_tc=V(),_cap=[0,1,2,3].map(()=>({a:V(),b:V(),r:0})),_sp=[V(),V()];
const _x=V(),_y=V(),_z=V(),_t=V(),_k=V(),_pt=V(),_vc=V(),_ab=V(),_ac=V(),_ap=V(),_p=V(),_dv=V(),_via=V(),_E=V(),_H=V(),_dita=V(),_s=V();
const _q=Q(),_q2=Q(),_qH=Q(),_qp=Q(),_qa=Q(),_qb=Q(),_qR=Q(),_qRi=Q(),_lb=Q(),_la=Q(),_H0=V(),_vuole=V(),_va=V(),_vb=V(),GRADI=180/Math.PI;
let _rBusto=0,_rLastra=0,_rTesta=0,_metro=1;
const stretto=(x,a,b)=>x<a?a:x>b?b:x;
// Porta `a` verso `meta` senza scatti. `corre` è la sua velocità (al secondo), che resta in memoria: cambia al massimo di `spinta` al secondo, non supera
// `svelto` e cala prima di arrivare, così lo spostamento non parte e non si ferma di colpo.
export function versoPiano(a,corre,meta,svelto,spinta,dt){
  const lungo=_va.subVectors(meta,a).length(),cambia=spinta*dt;
  if(lungo>1e-9) _va.multiplyScalar(Math.min(svelto,Math.sqrt(2*spinta*lungo))/lungo); else _va.set(0,0,0);      // la velocità che servirebbe
  const d=_vb.subVectors(_va,corre).length(); corre.addScaledVector(_vb,d>cambia?cambia/d:1);
  const v=corre.length();
  if(lungo<=cambia*dt&&v<=cambia*1.5||v*dt>=lungo&&corre.dot(_vb.subVectors(meta,a))>.9*v*lungo){ a.copy(meta); corre.set(0,0,0); }      // arrivata: non passa oltre
  else a.addScaledVector(corre,dt);
}
const pos=(o,v)=>v.setFromMatrixPosition(o.matrixWorld),quat=(o,out)=>(o.matrixWorld.decompose(_p,out,_s),out);
// il punto del triangolo abc più vicino a p (Ericson, Real-Time Collision Detection)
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
// il corpo pieno di questo fotogramma
function solidi(C){
  const O=C.ossa,petto=C.pettoPieno||(C.pettoPieno=C.schiena.find(o=>o.name==='spine_03')||C.schiena[C.schiena.length-1]);
  _metro=Math.cbrt(Math.abs(petto.matrixWorld.determinant()));
  pos(O.bracD,_sp[0]); pos(O.bracS,_sp[1]); _t.addVectors(_sp[0],_sp[1]).multiplyScalar(.5); quat(petto,_q2); _z.set(0,0,K.avanti*_metro).applyQuaternion(_q2);
  _c[3].lerpVectors(_t,_sp[0],K.spalle).add(_z); _c[2].lerpVectors(_t,_sp[1],K.spalle).add(_z);
  pos(O.cosciaD,_x); pos(O.cosciaS,_y); _k.addVectors(_x,_y).multiplyScalar(.5); quat(O.bacino,_q); _z.set(0,0,K.avanti*_metro).applyQuaternion(_q);
  _t.sub(_k);      // dalle anche alle spalle
  _c[0].lerpVectors(_k,_x,K.anche).add(_z).addScaledVector(_t,K.vita); _c[1].lerpVectors(_k,_y,K.anche).add(_z).addScaledVector(_t,K.vita);
  _cm.copy(_c[0]).add(_c[1]).add(_c[2]).add(_c[3]).multiplyScalar(.25); _rBusto=K.busto*_metro;
  _rLastra=Math.sqrt(Math.max(_cm.distanceToSquared(_c[0]),_cm.distanceToSquared(_c[1]),_cm.distanceToSquared(_c[2]),_cm.distanceToSquared(_c[3])))+_rBusto;
  { const m=Math.cbrt(Math.abs(O.testa.matrixWorld.determinant())); quat(O.testa,_q2); _tc.set(0,K.testa[0]*m,K.testa[1]*m).applyQuaternion(_q2).add(pos(O.testa,_x)); _rTesta=K.testa[2]*m; }
  _cap[0].a.copy(_sp[0]); pos(O.avamD,_cap[0].b); _cap[1].a.copy(_sp[1]); pos(O.avamS,_cap[1].b); _cap[0].r=_cap[1].r=K.omero*_metro;
  pos(O.cosciaD,_cap[2].a); pos(O.gambaD,_cap[2].b); pos(O.cosciaS,_cap[3].a); pos(O.gambaS,_cap[3].b); _cap[2].r=_cap[3].r=K.coscia*_metro;
}
// di quanto il punto p (una pallina di raggio r) del braccio n (0 destro, 1 sinistro) è dentro il corpo; lascia in _dv da che parte uscire
function dentro(p,r,n,mano){
  let piu=0,x;
  if(p.distanceTo(_cm)<_rLastra+r){
    vicinoTriangolo(p,_c[0],_c[1],_c[2],_vc); let d=_vc.distanceToSquared(p);
    vicinoTriangolo(p,_c[0],_c[2],_c[3],_pt); const d2=_pt.distanceToSquared(p); if(d2<d){ d=d2; _vc.copy(_pt); }
    x=_rBusto+r-Math.sqrt(d);
    if(x>piu){ piu=x; if(d>1e-10) _dv.subVectors(p,_vc).multiplyScalar(1/Math.sqrt(d)); else _dv.subVectors(_c[1],_c[0]).cross(_pt.subVectors(_c[3],_c[0])).normalize(); }
  }
  x=_rTesta+r-p.distanceTo(_tc); if(x>piu){ piu=x; _dv.subVectors(p,_tc).normalize(); }
  if(mano){ const d=p.distanceTo(_sp[n]); x=K.spalla*_metro+r-d; if(x>piu&&d>1e-6){ piu=x; _dv.subVectors(p,_sp[n]).multiplyScalar(1/d); } }      // la propria spalla
  for(let i=0;i<4;i++){ if(i===n) continue;
    const c=_cap[i]; _ab.subVectors(c.b,c.a); const l=_ab.lengthSq(),t=l>1e-10?stretto(_ap.subVectors(p,c.a).dot(_ab)/l,0,1):0;
    _pt.copy(c.a).addScaledVector(_ab,t); const d=_pt.distanceTo(p); x=c.r+r-d;
    if(x>piu&&d>1e-6){ piu=x; _dv.subVectors(p,_pt).multiplyScalar(1/d); }
  }
  return piu;
}
// il punto più dentro di un braccio: torna di quanto (metri del mondo) e lascia in _via di quanto e verso dove deve spostarsi il polso per uscirne
function piuDentro(O,l,n){
  const mano=O['mano'+l]; pos(O['avam'+l],_E); pos(mano,_H); quat(mano,_qH); _dita.set(l==='D'?-1:1,0,0).applyQuaternion(_qH);      // le dita: X dell'osso
  let piu=0,serve=0;
  for(const [f,r] of K.punti){
    if(f<=1) _x.lerpVectors(_E,_H,f); else _x.copy(_H).addScaledVector(_dita,(f-1)*_metro);
    const x=dentro(_x,r*_metro,n,f>1),s=x/Math.min(1,f); if(x>piu) piu=x; if(s>serve){ serve=s; _via.copy(_dv); }
  }
  _via.multiplyScalar(Math.min(Math.max(0,serve-K.poco*_metro),K.spinta*_metro));
  return piu;
}
// Torna vero se ha spostato un braccio (chi chiama rilegge le giunture). misura: se c'è, ci scrive di quanti metri del modello ogni braccio era dentro.
// conPalla: 'D' o 'S', la mano che tiene la palla: quella ha già le sue regole (la palla non passa davanti al viso né dentro il busto) e non si tocca.
// dt: secondi dal fotogramma prima (senza, o con daCapo, non c'è un prima: il polso va subito dove serve); forza: da 1 a 0, quanto del passo si fa
// (0 nelle esultanze registrate, che restano come nel filmato)
// aggiornato (v3.00): chi chiama sa che tutto il corpo è aggiornato (pose.js: giunturePossibili lo lascia così)
export function maniFuori(R,misura=null,conPalla=null,dt=0,daCapo=false,forza=1,aggiornato=false){
  const C=R.corpo,O=C&&C.ossa; if(!O||!C.schiena) return false;
  if(!aggiornato) R.g.updateWorldMatrix(true,true);
  solidi(C); quat(R.g,_qR); _qRi.copy(_qR).invert();
  let mosso=false;
  for(let n=0;n<2;n++){ const l=n?'S':'D',mano=O['mano'+l],brac=O['brac'+l],avam=O['avam'+l],m=mano.userData,libera=!DENTRO.lascia&&l!==conPalla;
    pos(mano,_H0); quatMondo(brac,_qb); quatMondo(avam,_qa); quatMondo(mano,_q); _lb.copy(brac.quaternion); _la.copy(avam.quaternion);      // v3.00: tutto il corpo è appena stato aggiornato e l'altro braccio non tocca questo: si legge senza risalire
    const fermaMano=()=>{ mano.parent.getWorldQuaternion(_qp).invert(); mano.quaternion.copy(_qp.multiply(_q2.copy(_q))).normalize(); mano.updateWorldMatrix(false,true); };      // la mano resta girata com'era
    let spostato=false;
    for(let v=0;v<K.volte;v++){
      const piu=piuDentro(O,l,n); if(!v&&misura) misura[l]=piu/_metro;
      if(!libera||_via.lengthSq()<1e-10) break;
      portaPolso(O,l,_H.add(_via)); fermaMano(); spostato=true;
      if(v+1<K.volte){ pos(avam,_cap[n].b); }      // il gomito si è mosso: l'omero pieno lo segue (serve all'altro braccio)
    }
    // quanto il polso deve spostarsi: nelle misure del modello e rispetto al corpo, così la memoria vale anche se l'atleta si gira
    if(spostato){ pos(mano,_vuole).sub(_H0).applyQuaternion(_qRi).multiplyScalar(forza/_metro); brac.quaternion.copy(_lb); avam.quaternion.copy(_la); brac.updateWorldMatrix(false,true); }
    else _vuole.set(0,0,0);
    const a=m.fuori||(m.fuori=new THREE.Vector3()),corre=m.fuoriCorre||(m.fuoriCorre=new THREE.Vector3());
    if(daCapo||!(dt>0)||!m.fuoriVivo){ a.copy(_vuole); corre.set(0,0,0); }
    else versoPiano(a,corre,_vuole,K.svelto,K.slancio,dt);
    m.fuoriVivo=true;
    // il braccio riparte dalla posa e il polso va dove dice la memoria: lo stesso spostamento dà sempre lo stesso braccio
    if(a.lengthSq()>1e-10){
      portaPolso(O,l,_H.copy(a).multiplyScalar(_metro).applyQuaternion(_qR).add(_H0)); fermaMano();
      brac.userData.corretto+=_qb.angleTo(brac.getWorldQuaternion(_q2))*GRADI; avam.userData.corretto+=_qa.angleTo(avam.getWorldQuaternion(_q2))*GRADI;      // v. `correzione` in giunture-possibili.js
      mosso=true;
    }else if(spostato) fermaMano();
    pos(avam,_cap[n].b);
  }
  return mosso;
}
// Di quanti metri del modello ogni braccio (destro, sinistro) è dentro il corpo nello scheletro com'è adesso: per le prove e le sonde
export function maniDentro(R,fuori=[0,0]){
  const C=R.corpo,O=C&&C.ossa; if(!O||!C.schiena) return fuori;
  R.g.updateWorldMatrix(true,true); solidi(C);
  for(let n=0;n<2;n++) fuori[n]=piuDentro(O,n?'S':'D',n)/_metro;
  return fuori;
}
