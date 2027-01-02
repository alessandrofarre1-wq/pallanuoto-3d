// CORPO LISCIO (v2.36, Ale 28/12: «Così finalmente i movimenti (tutti) saranno fluidi»). L'ultimissimo passo sul modello, dopo tutte le pose, i movimenti dei
// video, la molla di braccia e gambe (arti-lisci.js) e le esultanze.
// Un corpo vero ha una massa: in un sessantesimo di secondo la velocità di un pezzo può cambiare solo di poco. Qui ogni pezzo fa esattamente quello che chiede
// il disegno finché la richiesta è possibile. Se il disegno lo sposta di colpo (un movimento che entra o esce, il gomito che cambia parte, una presa decisa
// all'ultimo) il pezzo continua con la velocità che aveva, che cambia al massimo di `scatto` a fotogramma, e la distanza rimasta si chiude da sola in circa un
// decimo di secondo. Tre regimi: libero (chi nuota, aspetta, marca), gesto (tiro, passaggio, presa, braccio alzato, contatto), esatto (la fine del tiro e il
// tuffo del portiere, dove mano e palla devono arrivare insieme: qui passa quasi tutto).
// Ogni pezzo si misura nella vasca, come lo vede chi guarda: un busto che si inclina di colpo non trascina braccia e gambe. La direzione del pezzo (che sposta
// gomiti, mani, ginocchia e piedi) e il giro su se stesso (che non sposta niente) hanno due limiti diversi.
// La palla in mano è disegnata dopo, sul palmo del modello: segue la mano. Solo disegno: p.J, p.ballW e la partita non cambiano.
import * as THREE from 'three';
import { aggiornaDa } from './ossa-mondo.js';
// scatto: di quanto può cambiare in un sessantesimo di secondo la velocità con cui ogni pezzo cambia direzione (rad/s); giro: lo stesso per il giro su se stesso;
// bacinoMetri: per la posizione del bacino (m/s). Si moltiplicano per `libero`, `gesto` o `esatto` secondo il regime, e per `frena` (il bacino `bacinoFrena`)
// quando il pezzo rallenta: fermarsi è più facile che partire. carico: da quale parte del caricamento del tiro si diventa esatti; dopo: s per scendere di un
// regime a gesto finito; chiude, chiudeGesto, chiudeEsatto: prontezza con cui si chiude la distanza rimasta (1/s); massimo: velocità oltre cui braccio e
// avambraccio non vanno fuori dal regime esatto (rad/s: 22 = gomito a circa 7 m/s); vuota: scatto e massimo della mano senza palla, che non deve incontrarla; torna: velocità massima con cui si chiude la distanza rimasta (rad/s);
// salto: metri in un fotogramma oltre i quali il giocatore è stato rimesso a posto e si riparte da capo; tempo: s senza disegno oltre i quali si riparte
export const CORPO_LISCIO=Object.freeze({ libero:0.8, gesto:1.6, esatto:4, carico:0.5, dopo:0.4, frena:1.5, chiude:25, chiudeGesto:28, chiudeEsatto:45, salto:0.5, tempo:0.2, bacinoMetri:0.8, bacinoFrena:1.2, giro:16,
  scatto:Object.freeze({ bacino:2, schiena:2, testa:4, brac:7, avam:9, mano:16, coscia:5, gamba:7, piede:20 }),
  massimo:Object.freeze({ brac:22, avam:34 }), vuota:Object.freeze({ scatto:8, massimo:14 }), torna:14 });
const D=CORPO_LISCIO, UNO=1/60;
// pezzo, famiglia e pezzo dove finisce (dà la direzione; mani e piedi non ne hanno e contano per intero). Dal bacino in fuori: chi viene prima porta chi viene dopo
const PEZZI=[['bacino','bacino','schiena0'],['schiena0','schiena','schiena1'],['schiena1','schiena','schiena2'],['schiena2','schiena','testa'],['testa','testa',null],
  ['bracD','brac','avamD'],['avamD','avam','manoD'],['manoD','mano',null],['bracS','brac','avamS'],['avamS','avam','manoS'],['manoS','mano',null],
  ['cosciaD','coscia','gambaD'],['gambaD','gamba','piedeD'],['piedeD','piede',null],['cosciaS','coscia','gambaS'],['gambaS','gamba','piedeS'],['piedeS','piede',null]];
const qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),qc=new THREE.Quaternion(),d=new THREE.Vector3(),e=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),prima=new THREE.Vector3(),
  asse=new THREE.Vector3(),posto=new THREE.Vector3(),figura=new THREE.Vector3(),via=new THREE.Vector3(),scala=new THREE.Vector3();
// rotazione → vettore (asse per angolo, la strada più corta) e ritorno, come in arti-lisci.js
const vettore=(q,v)=>{const s=q.w<0?-1:1,l=Math.hypot(q.x,q.y,q.z);if(l<1e-9)return v.set(0,0,0);const a=s*2*Math.atan2(l,s*q.w)/l;return v.set(q.x*a,q.y*a,q.z*a);};
const rotazione=(v,q,k=1)=>{const a=v.length()*k;if(Math.abs(a)<1e-9)return q.set(0,0,0,1);const s=Math.sin(a/2)*k/a;return q.set(v.x*s,v.y*s,v.z*s,Math.cos(a/2));};
const osso=(C,nome)=>nome?.startsWith('schiena')?C.schiena[+nome.at(-1)]:C.ossa[nome];
const nuovo=C=>({ora:-1,gesto:0,primo:true,figura:new THREE.Vector3(),
  pezzi:PEZZI.map(([nome,famiglia,fine])=>({osso:osso(C,nome),fine:osso(C,fine)||null,mano:famiglia==='mano',scatto:D.scatto[famiglia],massimo:D.massimo[famiglia]||Infinity,
    chiesta:new THREE.Quaternion(),prima:new THREE.Quaternion(),va:new THREE.Vector3(),scarto:new THREE.Vector3(),torna:new THREE.Vector3(),attivo:false})).filter(z=>z.osso),
  dove:new THREE.Vector3(),va:new THREE.Vector3(),scarto:new THREE.Vector3(),torna:new THREE.Vector3()});
// quanto del cambio di velocità «x» è possibile (1 = tutto)
const quota=(x,lim)=>x<=lim?1:lim/x;
// la distanza rimasta si chiude come una molla smorzata al limite, passo esatto (come ASSETTO_VISTA in pose.js)
// anche lei senza colpi: quello che manca si recupera cambiando velocità al massimo di «lim» a fotogramma
function chiudi(scarto,torna,dt,w,lim,top=Infinity){
  const ex=Math.exp(-w*dt);prima.copy(torna);c.copy(scarto);b.copy(torna).addScaledVector(scarto,w);
  torna.addScaledVector(b,-w*dt).multiplyScalar(ex);scarto.addScaledVector(b,dt).multiplyScalar(ex);
  const x=quota(b.subVectors(torna,prima).length(),torna.lengthSq()<prima.lengthSq()?lim*D.frena*D.frena:lim);
  const y=x<1?torna.copy(prima).addScaledVector(b,x).length():torna.length();
  if(x<1||y>top){if(y>top)torna.multiplyScalar(top/y);scarto.copy(c).addScaledVector(torna,dt);}
}
const nullo=z=>z.scarto.lengthSq()<1e-8&&z.torna.lengthSq()<1e-6;
// R: figura del giocatore; ora: tempo del disegno; gesto: regime (0 libero, 1 gesto, 2 esatto); vuota: le mani non tengono e non aspettano la palla; daCapo: la scena è cambiata di colpo
export function lisciaCorpo(R,dt,ora,{gesto=0,vuota=false,daCapo=false}={}){
  const C=R.corpo,S=C.liscio||(C.liscio=nuovo(C)),bacino=C.ossa.bacino;
  R.g.updateWorldMatrix(true,true);figura.setFromMatrixPosition(R.g.matrixWorld);
  // tempo fermo (pausa, scheda aperta): il corpo resta com'è, con lo scarto che aveva
  const fermo=!(dt>0),continua=!daCapo&&!S.primo&&ora-S.ora>=0&&ora-S.ora<D.tempo&&S.figura.distanceToSquared(figura)<D.salto*D.salto;
  S.ora=ora;S.primo=false;S.figura.copy(figura);posto.setFromMatrixPosition(bacino.matrixWorld);
  for(const z of S.pezzi)z.osso.matrixWorld.decompose(via,z.chiesta,scala);
  if(!continua){
    S.gesto=gesto;S.dove.copy(posto);for(const v of [S.va,S.scarto,S.torna])v.set(0,0,0);
    for(const z of S.pezzi){z.prima.copy(z.chiesta);z.attivo=false;for(const v of [z.va,z.scarto,z.torna])v.set(0,0,0);}
    return false;
  }
  if(!fermo){
    S.gesto=Math.max(gesto,S.gesto-dt/D.dopo);const g=Math.min(1,S.gesto),h=Math.max(0,S.gesto-1);
    const w=D.chiude+(D.chiudeGesto-D.chiude)*g+(D.chiudeEsatto-D.chiudeGesto)*h,colpo=D.libero+(D.gesto-D.libero)*g+(D.esatto-D.gesto)*h,k=Math.min(3,dt/UNO);
    // il bacino, che porta tutto il corpo: posizione nella vasca
    d.subVectors(posto,S.dove).divideScalar(dt);e.subVectors(d,S.va);
    const m=quota(e.length(),D.bacinoMetri*k*colpo*(d.lengthSq()<S.va.lengthSq()?D.bacinoFrena:1));
    S.va.addScaledVector(e,m);S.scarto.addScaledVector(e,(m-1)*dt);
    if(nullo(S)){S.scarto.set(0,0,0);S.torna.set(0,0,0);}else chiudi(S.scarto,S.torna,dt,w,D.bacinoMetri*k*colpo);
    for(const z of S.pezzi){
      qa.copy(z.prima).invert().premultiply(z.chiesta);vettore(qa,d).divideScalar(dt);e.subVectors(d,z.va);
      const sola=vuota&&z.mano,forza=sola?Math.min(colpo,D.gesto):colpo,scatto=sola?D.vuota.scatto:z.scatto,massimo=sola?D.vuota.massimo:h<1?z.massimo:Infinity;
      const lim=k*forza*(d.lengthSq()<z.va.lengthSq()?D.frena:1);let tutto=true;
      if(z.fine){
        // la parte lungo il pezzo è il giro su se stesso; il resto è la direzione
        asse.setFromMatrixPosition(z.fine.matrixWorld).sub(via.setFromMatrixPosition(z.osso.matrixWorld)).normalize();
        const su=e.dot(asse),x=quota(Math.abs(su),D.giro*lim);e.addScaledVector(asse,-su);const y=quota(e.length(),scatto*lim);
        tutto=x===1&&y===1;e.multiplyScalar(y).addScaledVector(asse,su*x);
      }else {const y=quota(e.length(),scatto*lim);tutto=y===1;e.multiplyScalar(y);}
      // nemmeno più svelto di quanto un braccio può andare: nei passaggi, quando chi ha passato riparte a nuoto, il gomito arrivava a 17 m/s; a tiro finito il
      // polso girava di 30 gradi in un fotogramma
      if(d.length()>massimo){const v=c.addVectors(z.va,e),l=v.length();if(l>massimo){e.addScaledVector(v,massimo/l-1);tutto=false;}}
      if(tutto)z.va.copy(d);
      else {
        // il pezzo ha fatto solo il giro possibile: lo scarto è quello che manca per arrivare alla posa chiesta
        z.va.add(e);rotazione(z.va,qb,dt);rotazione(z.scarto,qc).multiply(qb).multiply(qa.invert());vettore(qc,z.scarto);
      }
      z.attivo=!nullo(z);if(z.attivo)chiudi(z.scarto,z.torna,dt,w,scatto*k*forza,sola||h<1?D.torna:Infinity);else {z.scarto.set(0,0,0);z.torna.set(0,0,0);}
    }
  }
  S.dove.copy(posto);let tocca=S.scarto.lengthSq()>0;
  for(const z of S.pezzi){z.prima.copy(z.chiesta);tocca||=z.attivo;}
  if(!tocca)return false;
  posto.add(S.scarto);bacino.position.copy(bacino.parent.worldToLocal(posto));bacino.updateWorldMatrix(false,false);
  for(const z of S.pezzi){
    // l'osso prima è già a posto: qui si torna alla rotazione rispetto a lui
    // v3.00: sopra il bacino non si è mosso niente dall'aggiornamento di tutto il corpo qui sopra: si rifà solo dal bacino in giù
    aggiornaDa(z.osso.parent,bacino.parent);z.osso.parent.matrixWorld.decompose(via,qb,scala);
    z.osso.quaternion.copy(qb.invert().multiply(rotazione(z.scarto,qa)).multiply(z.chiesta)).normalize();
  }
  R.g.updateWorldMatrix(false,true);
  return true;
}
