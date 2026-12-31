// PALLA NEL PALMO (v2.86, Ale 31/12: «la palla che a volte sta sul dorso della mano anziché sotto il palmo»).
// La mano che tiene la palla la tocca sempre con il palmo.
// - In aria la palla sta nel palmo. Il disegno a volte la porta altrove: dalla mano all'acqua davanti alla testa quando chi la tiene parte a nuoto, ferma
//   dove aspetta la mano che la raccoglie, scostata dal viso o dal corpo di un altro. In quei fotogrammi restava a mezz'aria vicino alla mano, di lato o
//   dalla parte del dorso. Ora è la mano che la accompagna: il polso va dove serve perché il palmo la tocchi e, mentre la palla scende verso l'acqua, la
//   mano le gira sopra (da sotto, a dietro, a sopra) come chi la posa davanti a sé.
// - Sull'acqua la palla galleggia da sola e la mano è libera di nuotare. Ma se la posa porta la mano a toccarla (chi l'ha appena posata e riparte, chi sta
//   per raccoglierla) la tocca con il palmo: prima le finiva dentro, o la toccava con il dorso.
// Solo disegno: la palla del gioco (p.ballW) non cambia.
import * as THREE from 'three';
import { portaPolso, aggiornaGiunture, giraMondo } from './palla-video.js';
import { versoPiano } from './mani-fuori.js';
import { raggioVistaPalla, quotaGalleggiamentoVistaPalla } from './dimensioni-palla.js';

export const PALLA_NEL_PALMO=Object.freeze({
  aria:Object.freeze([0.03,0.09]),      // metri sopra il galleggiamento fra cui la palla passa da «posata sull'acqua» a «in aria»
  pronto:0.14,                          // secondi perché la mano arrivi sulla palla, o la lasci
  sopra:Object.freeze([0.3,-0.95,0]),   // palmo di chi la posa sull'acqua: in giù e un po' in avanti (avanti, su, di lato)
  dietro:0.7,                           // a metà discesa il palmo passa dietro la palla, non di fianco
  tocca:Object.freeze([1.35,1.9]),      // raggi di palla: la mano che la posa porta più vicina di così alla palla sull'acqua la tocca (tutta, per niente)
  lontana:Object.freeze([2.2,3.4]),     // raggi di palla: più lontana di così dalla mano, la palla in aria sta andando per conto suo (tutta, per niente)
  viso:0.36,                            // metri dal centro della testa: andando verso il palmo la palla non entra qui dentro più di com'era
  svelto:0.9,                           // metri al secondo: quanto in fretta può cambiare lo spostamento del polso (il passo non dà scatti alla mano)
  spinta:20,                            // metri al secondo ogni secondo: lo spostamento non parte e non si ferma di colpo
  poco:0.004,                           // metri sotto cui la palla è già nel palmo
});
export const SPENTA={ si:false };      // solo per le prove: a «vero» il passo non fa niente, per misurare che cosa cambia

const clamp=(v,a,b)=>v<a?a:v>b?b:v, liscio=v=>v*v*(3-2*v);
const punto=new THREE.Vector3(),normale=new THREE.Vector3(),nuova=new THREE.Vector3(),avanti=new THREE.Vector3(),meta=new THREE.Vector3(),palla=new THREE.Vector3(),manca=new THREE.Vector3(),polso=new THREE.Vector3(),scala=new THREE.Vector3();
const q=new THREE.Quaternion(),qMano=new THREE.Quaternion(),qPadre=new THREE.Quaternion(),giro=new THREE.Quaternion(),fermo=new THREE.Quaternion();
const H0=new THREE.Vector3(),vuoleVia=new THREE.Vector3(),testa=new THREE.Vector3(),qR=new THREE.Quaternion(),qRi=new THREE.Quaternion(),lb=new THREE.Quaternion(),la=new THREE.Quaternion(),qFine=new THREE.Quaternion(),LATI=['D','S'];

// dove sta il centro di una palla appoggiata al palmo, e verso dove guarda il palmo (mondo)
function nelPalmo(C,lato,fuori,normaleFuori){
  const P=C.prese[lato];P.getWorldPosition(fuori);P.getWorldQuaternion(q);normaleFuori.copy(C.normaliPrese[lato]).applyQuaternion(q).normalize();P.getWorldScale(scala);
  return fuori.addScaledVector(normaleFuori,Math.max(0,raggioVistaPalla-(C.distanzeSuperficiePrese?.[lato]||0)*Math.abs(scala.x)));
}
// R: il modello; T: la posa; Jv: le giunture disegnate (aggiornate); p: il giocatore, con p.ballVistaW = la palla disegnata (ritoccata solo se in aria il
// braccio non ci arriva: allora è la palla che resta nel palmo); fronte: [coseno, seno] del fronte disegnato. Si chiama una volta per fotogramma.
// Niente scatti: di quanto il polso è spostato resta scritto sulla mano (rispetto al corpo) e cambia al massimo di `svelto` metri al secondo, anche quando
// la palla se ne va, partendo e fermandosi piano; il braccio riparte ogni volta dalla posa, così lo stesso spostamento dà sempre lo stesso braccio.
export function manoSullaPalla(R,T,Jv,p,dt,fronte,daCapo=false){
  const C=R.corpo,O=C?.ossa,b=p.ballVistaW,lato=T.manoS?'S':'D',A=PALLA_NEL_PALMO;
  if(!O)return 0;
  const attiva=!SPENTA.si&&!!b&&!!T.ballHand&&!!C.prese?.[lato]&&!!C.normaliPrese?.[lato];
  if(!attiva)p.palmoPalla=p.palmoAria=null;
  let scarto=0,mosso=false,aria=0,kPalla=0,pronti=false;
  for(const l of LATI){
    const mano=O['mano'+l],m=mano.userData,qui=attiva&&l===lato;
    if(!qui&&!(m.palmo&&m.palmo.lengthSq()>1e-10))continue;
    if(!pronti){R.g.updateWorldMatrix(true,true);R.g.getWorldQuaternion(qR);qRi.copy(qR).invert();pronti=true;}
    const brac=O['brac'+l],avam=O['avam'+l];
    mano.getWorldPosition(H0);lb.copy(brac.quaternion);la.copy(avam.quaternion);mano.getWorldQuaternion(qFine);
    vuoleVia.set(0,0,0);
    if(qui){
      palla.set(b[0],p.rigoreV?b[1]:Math.max(quotaGalleggiamentoVistaPalla,b[1]),b[2]);      // dove la palla è disegnata: sull'acqua galleggia (render.js)
      C.prese[l].getWorldPosition(punto);
      const vicina=punto.distanceTo(palla)/raggioVistaPalla;
      // con due mani, nella chiusura del portiere e nel rigore (mano sopra la palla in acqua) la palla ha già il suo posto; e mentre un gesto la raccoglie
      // dall'acqua mano e palla si vanno incontro con i loro tempi (pose.js, `pescaPalla`): lì si lascia fare
      const vale=(1-clamp(T.dueMani?.peso||0,0,1))*(1-clamp(T.chiusuraPortiere||0,0,1))*(p.rigoreV||T.sostegnoRigore?0:1)*(T.pescaGesto?1-clamp(T.pescaPalla||0,0,1):1);
      // in aria e a portata di mano; una palla lontana dalla mano (va da sola davanti alla testa di chi parte a nuoto) non si rincorre
      aria=liscio(clamp((palla.y-quotaGalleggiamentoVistaPalla-A.aria[0])/(A.aria[1]-A.aria[0]),0,1))*vale*liscio(clamp((A.lontana[1]-vicina)/(A.lontana[1]-A.lontana[0]),0,1));
      // sull'acqua la mano è libera; ma dove la posa la porta a toccare la palla la tocca con il palmo: non le passa dentro e non le mette contro il dorso
      const vuole=Math.max(aria,liscio(clamp((A.tocca[1]-vicina)/(A.tocca[1]-A.tocca[0]),0,1))*vale);
      // la prima volta (la palla è appena arrivata in questa mano) parte da zero: la mano ci va in `pronto` secondi, non in un fotogramma
      const era=p.palmoPalla==null?(daCapo?vuole:0):p.palmoPalla,k=p.palmoPalla=era+clamp(vuole-era,-dt/A.pronto,dt/A.pronto);
      // la palla invece raggiunge il palmo solo in aria e con il suo tempo: se no, alzata in fretta dall'acqua con la mano già addosso, farebbe uno scatto
      const eraAria=p.palmoAria==null?(daCapo?aria:0):p.palmoAria;kPalla=p.palmoAria=eraAria+clamp(aria-eraAria,-dt/A.pronto,dt/A.pronto);
      if(k>.001){
        nelPalmo(C,l,punto,normale);
        scarto=palla.distanceTo(punto);
        // la mano gira sopra la palla mentre scende verso l'acqua: a metà strada il palmo è dietro, alla fine sopra
        const s=clamp(p.davantiPalla||0,0,1);
        if(s>.001){
          const [c,sn]=fronte,dx=A.sopra[0],dz=A.sopra[2]*(T.manoS?-1:1);
          avanti.set(c,0,-sn);
          nuova.set(dx*c+dz*sn,A.sopra[1],-dx*sn+dz*c).multiplyScalar(s).addScaledVector(normale,1-s).addScaledVector(avanti,A.dietro*Math.sin(Math.PI*s));
          if(nuova.lengthSq()>1e-6){giro.setFromUnitVectors(normale,nuova.normalize());giraMondo(mano,fermo.identity().slerp(giro,k));}
        }
        if(s>.001||scarto>=A.poco){
          // il palmo va sulla palla: per k della strada mentre la mano arriva o se ne va
          nelPalmo(C,l,punto,normale);meta.copy(palla).sub(punto).multiplyScalar(k).add(punto);
          for(let i=0;i<2;i++){      // la seconda volta toglie il poco che resta dopo che il braccio si è girato
            nelPalmo(C,l,punto,normale);manca.copy(meta).sub(punto);if(manca.length()<1e-4)break;
            mano.getWorldQuaternion(qMano);mano.getWorldPosition(polso);
            portaPolso(O,l,polso.add(manca));
            mano.parent.getWorldQuaternion(qPadre).invert();mano.quaternion.copy(qPadre.multiply(qMano)).normalize();mano.updateWorldMatrix(false,true);      // il palmo resta rivolto alla palla
          }
          mano.getWorldPosition(polso);vuoleVia.copy(polso).sub(H0).applyQuaternion(qRi);mano.getWorldQuaternion(qFine);
          brac.quaternion.copy(lb);avam.quaternion.copy(la);brac.updateWorldMatrix(false,true);      // il braccio torna alla posa: lo sposta la memoria, qui sotto
        }
      }
    }
    const a=m.palmo||(m.palmo=new THREE.Vector3()),corre=m.palmoCorre||(m.palmoCorre=new THREE.Vector3());
    if(daCapo||!(dt>0)){a.copy(vuoleVia);corre.set(0,0,0);}
    else versoPiano(a,corre,vuoleVia,A.svelto,A.spinta,dt);
    if(a.lengthSq()>1e-10)portaPolso(O,l,polso.copy(a).applyQuaternion(qR).add(H0));
    mano.parent.getWorldQuaternion(qPadre).invert();mano.quaternion.copy(qPadre.multiply(qFine)).normalize();mano.updateWorldMatrix(false,true);
    mosso=true;
  }
  if(!mosso)return 0;
  // se il braccio non ci arriva, in aria è la palla a restare nel palmo; ma andando verso il palmo non si avvicina alla faccia più di com'era (la palla
  // di chi parte a nuoto gira attorno alla testa, pose.js `RIPARTE_ACQUA`: la mano che la segue in ritardo non deve tirarla sul viso)
  if(attiva&&aria>0){
    nelPalmo(C,lato,punto,normale);manca.copy(punto).sub(palla).multiplyScalar(kPalla*aria);
    O.testa.getWorldPosition(testa);polso.copy(palla).add(manca);
    const dopo=polso.distanceTo(testa),minimo=Math.min(palla.distanceTo(testa),A.viso);
    if(dopo<minimo&&dopo>1e-4)manca.copy(polso).sub(testa).multiplyScalar(minimo/dopo).add(testa).sub(palla);
    b[0]+=manca.x;b[1]+=manca.y;b[2]+=manca.z;
  }
  aggiornaGiunture(R,C,Jv);
  return scarto;
}
