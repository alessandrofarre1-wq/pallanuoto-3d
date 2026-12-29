// SCIVOLAMENTO ALL'INDIETRO CON LA PALLA PROTETTA, DISEGNO (v2.11, video di Ale del 26/12; il gioco decide chi lo fa e quando in scivola-indietro.js).
// Dal video, ripetizione più pulita: chi ha la palla abbassa il braccio dalla parte lontana da chi lo marca fino a tenerlo teso sul pelo dell'acqua, si mette
// di fianco con la spalla libera verso di lui e il braccio libero sott'acqua in mezzo, si inclina dalla parte della palla con l'acqua al mento e la testa
// dritta che lo guarda, spinge con la gamba più vicina a lui, fa una sforbiciata e scivola con le gambe che restano indietro verso di lui; poi le raccoglie
// sotto il corpo, torna dritto sopra le anche e rialza la palla. Nel video la palla viene spinta sott'acqua mentre torna dritto: qui no (sarebbe fallo), resta
// appoggiata sulla mano al pelo dell'acqua. Le mani nel video non si leggono: la mano sta sotto la palla, come quando la tiene.
// È un passo in più sul modello dopo i movimenti dei video della palla tenuta (palla-video.js): la posa tenuta/protetta resta la base, questa entra e esce
// sopra, quindi si parte dalla palla protetta e si torna alla palla tenuta, da cui parte il passaggio. Il fronte del gioco, p.J e p.ballW non cambiano: la
// palla disegnata sta sulla mano disegnata. Solo disegno.
import * as THREE from 'three';
import { ball, game } from '../stato.js';
import { scalaStatura } from '../aspetto.js';
import { INDIETRO } from '../taratura.js';
import { aggiornaGiunture, giraMondo } from './palla-video.js';

// entra: s per abbassare la palla e mettersi di fianco (video 0,4); piega: fra quanti s dall'inizio il busto si inclina; esce: s per lasciare la posa se il
// movimento si interrompe (fischio, palla persa); gira: rad/s al massimo con cui la figura si mette di fianco; inclina: rad del busto dalla verticale (video
// 30-45 gradi); avanti e quota: m di cui il punto fra le spalle precede il punto del gioco e sua altezza (acqua al mento); anche: rad di cui il bacino resta
// indietro rispetto alle spalle nel mettersi di fianco; testa: quanta parte del giro del corpo fa anche la testa (il resto resta verso chi lo marca);
// collo: quanta parte di giro e inclinazione prende il collo; giro: rad, di più la testa non gira rispetto al petto; teso: quanto è disteso il braccio della palla (1 = tutto); mano: m, altezza del polso della
// palla; libero: [m, m] di quanto il braccio libero si allunga verso chi lo marca e a che quota; rispetto: m, la mano libera non va più vicino di così
// all'asse del corpo di chi lo marca; palmo: m, e dalle sue mani (scansa: m/s con cui si sposta); piedi: m, come «rispetto» per i piedi; ginocchio e caviglia: m sotto il pelo dell'acqua, almeno.
// gambe: per l'una e per l'altra gamba, lungo la strada (0 = parte, 1 = arrivato): gradi sotto l'orizzontale, verso chi lo marca, di coscia e stinco, e
// quanto vanno avanti (+) o indietro rispetto al petto. Vicina = quella dalla parte di chi lo marca: spinge, poi sta alta nella sforbiciata (video: una gamba
// quasi orizzontale, l'altra a 60 gradi), poi quasi insieme a 20-45 gradi (la lontana più sotto, perché non si tocchino), poi le ginocchia vengono avanti
// verso l'addome con gli stinchi dietro (il ginocchio piega solo nel suo verso).
export const INDIETRO_VISTA=Object.freeze({ entra:.42, piega:Object.freeze([.06,.48]), esce:.25, gira:5.5, inclina:.64, avanti:.12, quota:-.1, anche:.5, testa:.4, collo:.5, giro:1.3,
  teso:.985, mano:0, libero:Object.freeze([.4,-.25]), rispetto:.34, palmo:.26, scansa:.5, piedi:.34, ginocchio:.12, caviglia:.15,
  gambe:Object.freeze({ k:Object.freeze([0,.25,.45,.72,1]),
    vicina:Object.freeze([[52,64,.25,0],[36,40,.16,0],[15,19,.22,.05],[22,27,.1,0],[44,54,.6,-.3]].map(Object.freeze)),
    lontana:Object.freeze([[80,100,-.05,-.25],[70,88,-.1,-.3],[60,72,-.15,-.35],[36,43,-.08,-.16],[54,62,.55,-.35]].map(Object.freeze)) }) });
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=x=>{ x=clamp(x); return x*x*(3-2*x); }, RAD=Math.PI/180;
const SU=new THREE.Vector3(0,1,0), u=new THREE.Vector3(), d=new THREE.Vector3(), f=new THREE.Vector3(), asse=new THREE.Vector3(), a=new THREE.Vector3(), b=new THREE.Vector3(),
  c=new THREE.Vector3(), e=new THREE.Vector3(), meta=new THREE.Vector3(), polo=new THREE.Vector3(), spalla=new THREE.Vector3(), gomito=new THREE.Vector3(), polso=new THREE.Vector3(),
  mezzo=new THREE.Vector3(), bacino=new THREE.Vector3(), anca=new THREE.Vector3(), dove=new THREE.Vector3(), lato=new THREE.Vector3();
const q=new THREE.Quaternion(), qy=new THREE.Quaternion(), qi=new THREE.Quaternion(), qt=new THREE.Quaternion(), qn=new THREE.Quaternion(), qp=new THREE.Quaternion(), qd=new THREE.Quaternion();
// curva che passa per i valori dati ai punti k, senza spigoli (tangenti dalle differenze dei vicini)
function lungo(K,V,i,k){
  let n=0; while(n<K.length-2&&k>K[n+1]) n++;
  const h=K[n+1]-K[n], t=clamp((k-K[n])/h), v0=V[n][i], v1=V[n+1][i];
  const m0=n>0?(v1-V[n-1][i])/(K[n+1]-K[n-1]):(v1-v0)/h, m1=n<K.length-2?(V[n+2][i]-v0)/(K[n+2]-K[n]):(v1-v0)/h, t2=t*t, t3=t2*t;
  return (2*t3-3*t2+1)*v0+(t3-2*t2+t)*h*m0+(-2*t3+3*t2)*v1+(t3-t2)*h*m1;
}
// gira l'osso perché punti da dov'è verso «dir» (mondo), per la parte w
function punta(osso,figlio,dir,w){
  osso.getWorldPosition(a); figlio.getWorldPosition(b); b.sub(a).normalize();
  const cs=clamp(b.dot(dir),-1,1); if(cs>.99999) return;
  asse.crossVectors(b,dir); if(asse.lengthSq()<1e-10) return;
  giraMondo(osso,qd.setFromAxisAngle(asse.normalize(),Math.acos(cs)*w));
}
// Porta il polso verso il punto (mondo) con il gomito dalla parte di «verso» (mondo), per la parte w: a 0 il braccio resta com'è
function braccio(O,s,punto,verso,w,teso){
  const brac=O['brac'+s], avam=O['avam'+s], mano=O['mano'+s];
  brac.getWorldPosition(spalla); avam.getWorldPosition(gomito); mano.getWorldPosition(polso);
  const l1=gomito.distanceTo(spalla), l2=polso.distanceTo(gomito);
  meta.copy(polso).lerp(punto,w).sub(spalla);
  // v2.59: anche il limite di quanto è disteso entra e esce con la posa: a peso zero piegava ancora il braccio libero, che scattava di 5 cm appena partiva il passaggio
  const lungoBraccio=clamp(meta.length(),.4*(l1+l2)*w,(1-(1-teso)*w)*(l1+l2)); meta.normalize();
  // da che parte sta il gomito: dov'è adesso, poi sempre più dove lo vuole la posa
  polo.copy(gomito).sub(spalla); polo.addScaledVector(meta,-polo.dot(meta)); if(polo.lengthSq()>1e-8) polo.normalize();
  e.copy(verso).addScaledVector(meta,-verso.dot(meta)); if(e.lengthSq()>1e-8) polo.lerp(e.normalize(),w);
  if(polo.lengthSq()<1e-8) return; polo.normalize();
  const x=(l1*l1-l2*l2+lungoBraccio*lungoBraccio)/(2*lungoBraccio), y=Math.sqrt(Math.max(0,l1*l1-x*x));
  c.copy(spalla).addScaledVector(meta,x).addScaledVector(polo,y);
  a.copy(gomito).sub(spalla).normalize(); b.copy(c).sub(spalla).normalize(); giraMondo(brac,qd.setFromUnitVectors(a,b));
  avam.getWorldPosition(gomito); mano.getWorldPosition(polso);
  a.copy(polso).sub(gomito).normalize(); b.copy(spalla).addScaledVector(meta,lungoBraccio).sub(gomito).normalize(); giraMondo(avam,qd.setFromUnitVectors(a,b));
}
// Quanto della posa c'è adesso (0-1): la usano le prove
export const pesoIndietro=p=>p.scivoloV?Math.max(p.scivoloV.a,p.scivoloV.b):0;
// R: figura; p: giocatore; T: posa del gioco; J: giunture disegnate (aggiornate dal modello); daCapo: corpo nuovo o partita che ricomincia
export function applicaIndietro(R,p,T,J,dt,daCapo){
  const C=R.corpo, s=p.scivoloDietro, K=INDIETRO_VISTA; let v=p.scivoloV;
  if(daCapo||!C){ p.scivoloV=null; return; }
  const suo=!!s&&!s.no&&!s.finito&&s.possT===game.possT&&ball.holder===p;
  if(!v){ if(!suo||s.fineT!==null) return; v=p.scivoloV={ t0:s.t0, a:0, b:0, psi:0, k:0, ux:s.ux, uz:s.uz, x0:s.x0, z0:s.z0, da:s.da }; }
  else if(suo&&s.t0!==v.t0&&s.fineT===null) Object.assign(v,{ t0:s.t0, ux:s.ux, uz:s.uz, x0:s.x0, z0:s.z0, da:s.da });      // un altro subito dopo: riparte da com'è
  const vivo=suo&&s.t0===v.t0, tempo=game.time-v.t0;
  if(dt>0){
    dt=Math.min(dt,.1);
    if(vivo){      // entra mentre scivola, esce mentre torna dritto: a «torna» secondi dalla fine della scivolata è la palla tenuta di sempre
      const fuori=s.fineT===null?1:1-ease((game.time-s.fineT)/INDIETRO.torna);
      v.a=ease(tempo/K.entra)*fuori; v.b=ease((tempo-K.piega[0])/(K.piega[1]-K.piega[0]))*fuori;
      if(s.fineT===null) v.k=Math.max(v.k,clamp(((p.x-v.x0)*v.ux+(p.z-v.z0)*v.uz)/INDIETRO.metri));
    } else { v.a=Math.max(0,v.a-dt/K.esce); v.b=Math.max(0,v.b-dt/K.esce); }
  }
  if(v.a<=0&&v.b<=0&&Math.abs(v.psi)<1e-3&&!(vivo&&s.fineT===null)){ p.scivoloV=null; return; }
  const O=C.ossa, sf=T.manoS?'S':'D', sl=T.manoS?'D':'S', mancino=T.manoS?-1:1;
  R.g.updateWorldMatrix(true,true);
  u.set(v.ux,0,v.uz); d.copy(u).negate(); f.crossVectors(SU,u).multiplyScalar(mancino);
  // --- tutta la figura: di fianco (la spalla della palla dritta via da chi lo marca) e inclinata dalla parte della palla ---
  O['brac'+sf].getWorldPosition(a); O['brac'+sl].getWorldPosition(b); mezzo.addVectors(a,b).multiplyScalar(.5);
  c.subVectors(a,b); c.y=0; c.normalize();
  const manca=Math.atan2(SU.dot(e.crossVectors(c,u)),c.dot(u))*v.a;
  if(dt>0) v.psi+=clamp(manca-v.psi,-K.gira*dt,K.gira*dt);
  const torce=-clamp(v.psi,-K.anche,K.anche)*v.b, piega=K.inclina*v.b;
  O.testa.getWorldQuaternion(qt); O.collo.getWorldQuaternion(qn);
  qy.setFromAxisAngle(SU,v.psi); qi.setFromAxisAngle(asse.crossVectors(SU,u).normalize(),piega);
  // il bacino resta un poco indietro nel giro: la schiena recupera, un terzo per osso, attorno all'asse del busto
  q.copy(qi).multiply(qy).multiply(qd.setFromAxisAngle(SU,torce)); giraMondo(O.bacino,q);
  if(Math.abs(torce)>1e-4&&C.schiena.length){ e.copy(SU).applyQuaternion(qi); qd.setFromAxisAngle(e,-torce/C.schiena.length); for(const o of C.schiena) giraMondo(o,qd); }
  // testa dritta: non si inclina con il busto e gira solo in parte, resta verso chi lo marca; il collo fa metà strada
  q.setFromAxisAngle(SU,v.psi*K.testa);
  // v2.11: il collo non gira oltre K.giro rispetto al petto (chi tiene la palla protetta ha già la testa girata verso chi lo marca: mettendosi di fianco
  // arrivava a 84-92 gradi con il busto inclinato); quello che avanza la testa lo fa insieme al corpo
  { O.collo.parent.getWorldQuaternion(qp); a.set(0,0,1).applyQuaternion(qp); b.set(1,0,0).applyQuaternion(qp); c.set(0,0,1).applyQuaternion(qd.copy(q).multiply(qt));
    const giro=Math.atan2(c.dot(b),c.dot(a)), troppo=(giro-clamp(giro,-K.giro,K.giro))*v.a;
    if(troppo) q.premultiply(qd.setFromAxisAngle(SU,-troppo)); }
  O.collo.getWorldQuaternion(qp); qd.copy(q).multiply(qn); qp.slerp(qd,K.collo); O.collo.parent.getWorldQuaternion(qd).invert(); O.collo.quaternion.copy(qd.multiply(qp)).normalize();
  O.collo.updateWorldMatrix(false,true);
  O.testa.parent.getWorldQuaternion(qp).invert(); O.testa.quaternion.copy(qp.multiply(q.multiply(qt))).normalize();
  // il punto fra le spalle va avanti di poco e scende: acqua al mento
  R.g.updateWorldMatrix(true,true);
  O['brac'+sf].getWorldPosition(a); O['brac'+sl].getWorldPosition(b); a.add(b).multiplyScalar(.5);
  // A parità di piega è il mento a sfiorare l'acqua. La distanza verticale
  // fra spalle e testa cambia con statura e posa, anche sul fianco opposto.
  O.testa.getWorldPosition(b);
  const quotaSpalle=K.quota+(b.y-a.y)*(1/scalaStatura(R.profiloVoluto)-1);
  O.bacino.getWorldPosition(bacino);
  bacino.x+=mezzo.x+u.x*K.avanti*v.b-a.x; bacino.z+=mezzo.z+u.z*K.avanti*v.b-a.z;
  bacino.y+=mezzo.y+(quotaSpalle-mezzo.y)*v.b-a.y;
  O.bacino.parent.worldToLocal(bacino); O.bacino.position.copy(bacino);
  R.g.updateWorldMatrix(true,true);
  // --- braccio della palla: teso sul pelo dell'acqua, dritto via da chi lo marca; la mano sotto la palla ---
  { O['brac'+sf].getWorldPosition(spalla); O['avam'+sf].getWorldPosition(gomito); O['mano'+sf].getWorldPosition(polso);
    const l=(gomito.distanceTo(spalla)+polso.distanceTo(gomito))*K.teso, sn=clamp((K.mano-spalla.y)/l,-.6,.6);
    dove.copy(spalla).addScaledVector(u,l*Math.sqrt(1-sn*sn)).addScaledVector(SU,l*sn);
    braccio(O,sf,dove,lato.set(0,-1,0).addScaledVector(f,-.3),v.a,K.teso);
    // il palmo guarda in alto: gira l'avambraccio attorno a sé stesso, il resto lo fa il polso
    const presa=C.prese?.[sf], normale=C.normaliPrese?.[sf];
    if(presa&&normale){
      R.g.updateWorldMatrix(true,true);
      O['avam'+sf].getWorldPosition(gomito); O['mano'+sf].getWorldPosition(polso); asse.subVectors(polso,gomito).normalize();
      a.copy(normale).applyQuaternion(presa.getWorldQuaternion(qp)).normalize();
      b.copy(a).addScaledVector(asse,-a.dot(asse)); c.copy(SU).addScaledVector(asse,-SU.dot(asse));
      if(b.lengthSq()>1e-6&&c.lengthSq()>1e-6){ b.normalize(); c.normalize();
        giraMondo(O['avam'+sf],qd.setFromAxisAngle(asse,Math.atan2(asse.dot(e.crossVectors(b,c)),b.dot(c))*v.a)); }
      a.copy(normale).applyQuaternion(presa.getWorldQuaternion(qp)).normalize();
      const cs=clamp(a.dot(SU),-1,1); e.crossVectors(a,SU);
      if(cs<.9999&&e.lengthSq()>1e-8) giraMondo(O['mano'+sf],qd.setFromAxisAngle(e.normalize(),Math.acos(cs)*v.a));
    }
  }
  // --- braccio libero: sott'acqua verso chi lo marca, in mezzo fra lui e la palla, senza toccarlo ---
  { O['brac'+sl].getWorldPosition(spalla);
    const da=v.da, lontano=da?(da.x-spalla.x)*d.x+(da.z-spalla.z)*d.z:9, arriva=clamp(lontano-K.rispetto,.14,K.libero[0]);
    dove.copy(spalla).addScaledVector(d,arriva).addScaledVector(f,.1); dove.y=K.libero[1];
    // le mani di chi lo marca (dove erano all'ultimo disegno): la mano libera si ferma a un palmo, un po' più giù, senza entrarci; si scansa piano
    // (K.scansa m/s), perché le sue mani remano svelte e la mano libera non deve saltare con loro
    const Oq=da?.mesh?.corpo?.ossa; let manca=0;
    if(Oq) for(const n of ['manoD','manoS']) if(Oq[n]) manca=Math.max(manca,K.palmo-Oq[n].getWorldPosition(meta).distanceTo(dove));
    v.scansa=(v.scansa||0)+clamp(manca-(v.scansa||0),-dt*K.scansa,dt*K.scansa);
    dove.addScaledVector(d,-v.scansa*.8); dove.y-=v.scansa*.6;
    braccio(O,sl,dove,lato.set(0,-1,0).addScaledVector(f,.25),v.a,.93);
  }
  // --- gambe: spinge la più vicina a chi lo marca, sforbiciata, insieme indietro verso di lui, poi le ginocchia tornano sotto ---
  if(v.b>0){
    const G=K.gambe, da=v.da, spazio=da?Math.hypot(da.x-p.x,da.z-p.z)-K.piedi:9; let giu=0;
    for(const g of [sl,sf]){
      const coscia=O['coscia'+g], gamba=O['gamba'+g], piede=O['piede'+g], V=g===sl?G.vicina:G.lontana;
      R.g.updateWorldMatrix(true,true);
      coscia.getWorldPosition(anca); gamba.getWorldPosition(a); piede.getWorldPosition(b);
      const l1=a.distanceTo(anca), l2=b.distanceTo(a), fuori=(anca.x-p.x)*d.x+(anca.z-p.z)*d.z;
      let a1=lungo(G.k,V,0,v.k)*RAD, a2=lungo(G.k,V,1,v.k)*RAD;
      // i piedi non arrivano addosso a chi lo marca: finché è vicino le gambe stanno più sotto
      { const arriva=x=>fuori+l1*Math.cos(Math.min(Math.PI/2,a1+x))+Math.max(0,l2*Math.cos(Math.min(1.9,a2+x)));
        let tanto=0;
        if(arriva(0)>spazio){ let poco=0; tanto=1.6; for(let n=0;n<14;n++){ const m=(poco+tanto)/2; if(arriva(m)>spazio) poco=m; else tanto=m; } }
        // v2.11: la gamba lontana scende almeno quanto la vicina: se no, con chi marca addosso, la vicina le passava dentro (misurati 4 cm)
        if(g===sl) giu=tanto; else tanto=Math.max(tanto,giu);
        if(tanto>0){ a1=Math.min(Math.PI/2,a1+tanto); a2=Math.min(1.9,a2+tanto); } }
      // ginocchio e caviglia sempre sotto il pelo dell'acqua
      a1=Math.max(a1,Math.asin(clamp((anca.y+K.ginocchio)/l1,-1,1)));
      c.copy(d).multiplyScalar(Math.cos(a1)).addScaledVector(SU,-Math.sin(a1)).addScaledVector(f,lungo(G.k,V,2,v.k)).normalize();
      punta(coscia,gamba,c,v.b); R.g.updateWorldMatrix(true,true);
      gamba.getWorldPosition(a); a2=Math.max(a2,Math.asin(clamp((a.y+K.caviglia)/l2,-1,1)));
      c.copy(d).multiplyScalar(Math.cos(a2)).addScaledVector(SU,-Math.sin(a2)).addScaledVector(f,lungo(G.k,V,3,v.k)).normalize();
      // v2.11: il ginocchio piega solo nel suo verso. Allo stinco si toglie la parte di lato rispetto alla coscia (a fine scivolata piegava di lato fino a
      // 47 gradi) e non piega mai al contrario: al più la gamba è tesa
      coscia.getWorldQuaternion(qp); e.copy(c).applyQuaternion(qd.copy(qp).invert()); e.x=0; if(e.z>0){ e.z=0; e.y=-1; }
      if(e.lengthSq()>1e-6) c.copy(e.normalize()).applyQuaternion(qp);
      punta(gamba,piede,c,v.b);
    }
  }
  R.g.updateWorldMatrix(true,true);
  aggiornaGiunture(R,C,J);
}
