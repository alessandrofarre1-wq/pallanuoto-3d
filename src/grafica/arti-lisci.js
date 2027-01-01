// ARTI LISCI (v2.00, Ale 26/12: «togliere i "salti" e "tremori", il movimento deve essere sempre fluido»). Ultimo passo sul modello, dopo tutte le pose.
// Un arto libero segue quello che chiede il disegno come una molla smorzata: uno scatto rimasto a monte (una posa che entra o esce, un arto che cambia compito,
// il gomito che cambia parte) diventa un movimento continuo. Un arto che deve essere esatto si muove proprio come chiede il disegno, e la distanza che aveva
// dalla posa chiesta nel momento in cui è diventato esatto si chiude da sola in un decimo di secondo: niente scatto nemmeno lì, e nessun ritardo.
// Esatte sono le braccia di chi ha la palla, fa un gesto, sta per riceverla o esulta (la mano deve essere dove la vuole il gioco) e le gambe mosse per intero
// da un movimento copiato dai video (devono essere quelle del video). Solo disegno: la partita non cambia.
import * as THREE from 'three';
// braccia, gambe: prontezza della molla di un arto libero (1/s; il ritardo è circa 2/prontezza secondi: 0,08 s le braccia, 0,05 le gambe, che battono più
// svelte); torna: prontezza con cui si chiude la distanza dalla posa chiesta quando l'arto diventa esatto (1/s: in 0,1 s ne resta un decimo); video: peso
// delle gambe di un movimento copiato dai video oltre il quale le gambe sono esatte; fondo: la molla non porta un piede più su di così (m rispetto al pelo
// dell'acqua), a meno che ci sia già la posa esatta: le gambe non escono dall'acqua; salto: spostamento del corpo in un fotogramma (m) oltre il quale si
// ricomincia da capo, senza molla (un giocatore rimesso al suo posto); gomito: la molla non piega il gomito più di così (rad, 0 = braccio teso), a meno che lo
// chieda la posa: 130°, la piega più stretta che fa portaPolso; apre: rad/s con cui si riapre un gomito più piegato di così, perché non scatti;
// piede (v2.64): m/s rispetto al bacino oltre cui non va un piede che recupera la distanza dalla posa esatta, a meno che lo chieda la posa
// nuoto (v2.87): prontezza delle braccia di chi nuota a pieno ritmo. Con 24 la bracciata restava indietro di quasi un decimo di secondo e si accorciava: il
// braccio disteso davanti non si distendeva mai (35° di piega invece di 13). Con 70 il ritardo è meno di due fotogrammi e uno scatto a monte resta attutito
export const ARTI_LISCI=Object.freeze({ braccia:24, nuoto:70, gambe:40, torna:40, video:0.98, fondo:-0.25, salto:0.5, gomito:2.27, apre:6, piede:9 });
// la spalla e il ginocchio rispetto all'osso prima; la coscia rispetto alla vasca, così non salta se il bacino cambia inclinazione di colpo e non conta da che
// parte è girata la figura (i movimenti del video la girano e contro-girano le ossa: il corpo resta dov'è, la figura no)
const GRUPPI={ braccia:[['bracD',false],['avamD',false],['bracS',false],['avamS',false]], gambe:[['cosciaD',true],['gambaD',false],['cosciaS',true],['gambaS',false]] };
const PIEDI=['piedeD','piedeS'];
// GOMITO (v2.05): indice dell'avambraccio in GRUPPI.braccia → spalla, gomito e polso dello stesso braccio
const GOMITI={1:['bracD','avamD','manoD'],3:['bracS','avamS','manoS']};
const dir=new THREE.Vector3();
// quanto è piegato il gomito (rad, 0 = teso) con l'avambraccio girato di q rispetto al braccio; lascia in «dir» il verso dell'avambraccio
const piega=(q,G)=>dir.copy(G.giu).applyQuaternion(q).angleTo(G.su);
const qd=new THREE.Quaternion(),qp=new THREE.Quaternion(),voluto=new THREE.Quaternion(),r=new THREE.Vector3(),b=new THREE.Vector3(),d=new THREE.Vector3(),punto=new THREE.Vector3(),anca=new THREE.Vector3(),asse=new THREE.Vector3();
// rotazione → vettore (asse per angolo, la strada più corta) e ritorno
const vettore=(q,v)=>{if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);const l=Math.hypot(q.x,q.y,q.z);if(l<1e-9)return v.set(0,0,0);const a=2*Math.atan2(l,q.w)/l;return v.set(q.x*a,q.y*a,q.z*a);};
const rotazione=(v,q)=>{const a=v.length();if(a<1e-9)return q.set(0,0,0,1);const s=Math.sin(a/2)/a;return q.set(v.x*s,v.y*s,v.z*s,Math.cos(a/2));};
const Q=ossa=>ossa.map(()=>new THREE.Quaternion()),V=ossa=>ossa.map(()=>new THREE.Vector3());
const nuovo=ossa=>({libero:false,ora:-1,dove:new THREE.Vector3(),q:Q(ossa),v:V(ossa),t:Q(ossa),p:V(ossa),scarto:ossa.map(()=>0),gomiti:null,prima:Q(ossa),resta:V(ossa),visto:[new THREE.Vector3(),new THREE.Vector3()],posa:[new THREE.Vector3(),new THREE.Vector3()]});
// dov'è un piede visto dal bacino, nel verso della vasca (m); lo lascia in «punto»
const piedeDalBacino=(O,n)=>O[n].getWorldPosition(punto).sub(O.bacino.getWorldPosition(anca));
// PIEDE (v2.64): una gamba rimasta 40 cm indietro diventa esatta mentre la posa chiesta la sta già spostando a 9 m/s (chi si alza dal nuoto e intanto si gira a
// raccogliere la palla): la distanza che si chiudeva si sommava al movimento e il piede arrivava a 13 m/s. Qui la gamba si ferma, fra dov'era e dove la molla
// la porta, dove il piede non supera «piede», e il resto lo recupera nei fotogrammi dopo. Se è la posa a chiedere di più, va come chiede la posa
function frenaPiedi(O,S,ossa,svelto,dt){
  for(let l=0;l<2;l++){
    const c=l*2,g=c+1;if(S.scarto[c]+S.scarto[g]<1e-3)continue;
    const v=piedeDalBacino(O,PIEDI[l]).distanceTo(S.visto[l])/dt,tetto=Math.max(ARTI_LISCI.piede,svelto[l]);if(v<=tetto)continue;
    for(const i of [c,g]){
      const osso=O[ossa[i][0]],q=S.q[i];q.copy(qd.copy(S.prima[i]).slerp(q,tetto/v));
      vettore(qd.copy(S.t[i]).invert().premultiply(q),r);S.v[i].copy(r).sub(S.resta[i]).divideScalar(dt);S.scarto[i]=r.length();
      if(ossa[i][1]){osso.parent.getWorldQuaternion(qp).invert();osso.quaternion.copy(qp.multiply(q)).normalize();}else osso.quaternion.copy(q);
      osso.updateWorldMatrix(false,true);
    }
  }
}
// R: figura del giocatore; quale: 'braccia' o 'gambe'; libero: l'arto può restare un attimo indietro; ora: tempo del disegno; daCapo: la scena è cambiata di
// colpo (cambio di inquadratura, giocatore spostato): l'arto riparte dalla posa chiesta, come quando manca un fotogramma; pronte: le braccia libere sono
// quelle di chi nuota a pieno ritmo e seguono la bracciata più da vicino (prontezza «nuoto»)
export function lisciaArti(R,quale,libero,dt,ora,daCapo=false,pronte=false){
  const C=R.corpo,O=C.ossa,ossa=GRUPPI[quale],gambe=quale==='gambe',S=(C.artiLisci||(C.artiLisci={}))[quale]||(C.artiLisci[quale]=nuovo(ossa));
  // si ricomincia da capo (senza molla) solo se il corpo è nuovo, se non veniva disegnato da un po' o se è stato spostato di colpo («salto» m in un fotogramma)
  R.g.getWorldPosition(punto);const fermo=S.dove.distanceToSquared(punto)<ARTI_LISCI.salto*ARTI_LISCI.salto;S.dove.copy(punto);
  const continua=!daCapo&&fermo&&dt>0&&ora-S.ora>=0&&ora-S.ora<.2,era=S.libero;S.ora=ora;S.libero=libero&&continua;
  const w=ARTI_LISCI[S.libero?(pronte?'nuoto':quale):'torna'],ex=Math.exp(-w*dt);
  if(gambe)R.g.updateWorldMatrix(true,true);
  else if(!S.gomiti){      // una volta per corpo: il verso del braccio visto dall'osso prima dell'avambraccio e quello dell'avambraccio visto da sé stesso
    R.g.updateWorldMatrix(true,true);S.gomiti={};
    for(const [i,[spalla,gomito,polso]] of Object.entries(GOMITI)){
      O[spalla].getWorldPosition(punto);O[gomito].getWorldPosition(anca);O[polso].getWorldPosition(d);
      S.gomiti[i]={prima:0,su:new THREE.Vector3().subVectors(anca,punto).normalize().applyQuaternion(O[gomito].parent.getWorldQuaternion(qp).invert()),
        giu:new THREE.Vector3().subVectors(d,anca).normalize().applyQuaternion(O[gomito].getWorldQuaternion(qp).invert())};
    }
  }
  const piedi=gambe&&continua?PIEDI.map(n=>O[n].getWorldPosition(punto).y):null,svelto=[0,0];
  if(gambe)PIEDI.forEach((n,l)=>{piedeDalBacino(O,n);if(piedi)svelto[l]=punto.distanceTo(S.posa[l])/dt;S.posa[l].copy(punto);});
  ossa.forEach(([nome,vasca],i)=>{
    const osso=O[nome],q=S.q[i],v=S.v[i],t=S.t[i],p=S.p[i];S.scarto[i]=0;
    if(vasca)osso.getWorldQuaternion(voluto);else voluto.copy(osso.quaternion);
    const G=S.gomiti?.[i],chiesta=G?piega(voluto,G):0,prima=G?G.prima:0;if(G)G.prima=chiesta;      // prima: la piega disegnata un fotogramma fa; se la molla non lavora è quella della posa
    S.prima[i].copy(q);
    if(!continua){q.copy(voluto);t.copy(voluto);v.set(0,0,0);p.set(0,0,0);return;}
    // di quanto è girata la posa chiesta in questo fotogramma, e a che velocità. Fra questa velocità e quella del fotogramma prima vale la più piccola: se la
    // posa cambia di colpo in un fotogramma solo, quella non è una velocità
    qp.copy(t).invert().premultiply(voluto);vettore(qd.copy(qp),d).divideScalar(dt);t.copy(voluto);
    if(d.lengthSq()<p.lengthSq())b.copy(d);else b.copy(p);p.copy(d);
    // v è la velocità dell'arto se è libero, quella della sua distanza dalla posa chiesta se è esatto: quando cambia si converte, e l'arto prosegue come andava
    if(S.libero!==era)v.addScaledVector(b,S.libero?1:-1);
    if(!S.libero)q.premultiply(qp);      // esatto: gira con la posa chiesta, e si porta dietro la distanza che aveva
    vettore(qd.copy(voluto).invert().premultiply(q),r);S.resta[i].copy(r);
    if(!S.libero&&r.lengthSq()<1e-10&&v.lengthSq()<1e-8){q.copy(voluto);v.set(0,0,0);return;}
    // la distanza dalla posa chiesta si chiude come una molla smorzata al limite, passo esatto (come ASSETTO_VISTA in pose.js)
    b.copy(v).addScaledVector(r,w);v.addScaledVector(b,-w*dt).multiplyScalar(ex);r.addScaledVector(b,dt).multiplyScalar(ex);S.scarto[i]=r.length();
    q.copy(rotazione(r,qd).multiply(voluto)).normalize();
    // GOMITO (v2.05): l'avambraccio rimasto indietro mentre la piega cambia verso passava per una piega più stretta di quella di partenza e di quella
    // d'arrivo (il marcatore di boa nel cambio di lato con le anche: 152° con la posa che ne chiedeva 130). La molla non piega più di quanto chiede la posa,
    // o di «gomito» se la posa chiede meno, e un gomito già più piegato si riapre a «apre» rad/s, senza scatti: quello che avanza si toglie raddrizzando l'avambraccio
    if(G){
      const tetto=Math.max(chiesta,ARTI_LISCI.gomito,prima-ARTI_LISCI.apre*dt),ora=piega(q,G);
      if(ora>tetto&&asse.crossVectors(dir,G.su).lengthSq()>1e-8)q.premultiply(qd.setFromAxisAngle(asse.normalize(),ora-tetto)).normalize();
      G.prima=Math.min(ora,tetto);
    }
    if(vasca){osso.parent.getWorldQuaternion(qp).invert();osso.quaternion.copy(qp.multiply(q)).normalize();osso.updateWorldMatrix(false,true);}
    else osso.quaternion.copy(q);
  });
  if(!piedi){if(gambe)PIEDI.forEach((n,l)=>S.visto[l].copy(piedeDalBacino(O,n)));return;}
  if(!S.libero)frenaPiedi(O,S,ossa,svelto,dt);
  // GAMBE SOTT'ACQUA: la gamba rimasta indietro non porta il piede più su del «fondo», o di dove lo mette la posa esatta se è già più su
  for(let l=0;l<2;l++){
    if(S.scarto[l*2]+S.scarto[l*2+1]<1e-4)continue;
    const coscia=O[ossa[l*2][0]],gamba=O[ossa[l*2+1][0]],piede=O[PIEDI[l]],limite=Math.max(piedi[l],ARTI_LISCI.fondo)+1e-4;
    coscia.updateWorldMatrix(false,true);if(piede.getWorldPosition(punto).y<=limite)continue;
    // v2.03: la gamba intera gira attorno all'anca solo verso il basso, quanto basta perché il piede torni al limite; di lato resta dov'è. Prima andava verso la
    // posa chiesta fino al punto in cui il piede tornava sotto: se era rimasta indietro di lato (il corpo che gira) e la posa chiesta era già al limite, quel
    // punto era la posa chiesta intera, e la gamba ci saltava in un fotogramma (0,4 m nel giro con la palla)
    coscia.getWorldPosition(anca);d.subVectors(punto,anca);
    const lunga=d.length(),piano=Math.hypot(d.x,d.z);if(piano<1e-4)continue;      // gamba in verticale: più giù di così non va
    const su=Math.atan2(d.y,piano),vuole=Math.asin(Math.max(-1,Math.min(1,(limite-anca.y)/lunga)));if(vuole>=su)continue;
    qd.setFromAxisAngle(asse.set(-d.z/piano,0,d.x/piano),vuole-su);      // asse orizzontale, di traverso alla gamba
    coscia.getWorldQuaternion(voluto);coscia.parent.getWorldQuaternion(qp).invert();
    coscia.quaternion.copy(qp.multiply(qd.multiply(voluto))).normalize();coscia.updateWorldMatrix(false,true);
    coscia.getWorldQuaternion(S.q[l*2]);S.q[l*2+1].copy(gamba.quaternion);
  }
  PIEDI.forEach((n,l)=>S.visto[l].copy(piedeDalBacino(O,n)));
}
