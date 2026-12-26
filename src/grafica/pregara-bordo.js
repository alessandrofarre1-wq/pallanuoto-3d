// Sagittale dell'atleta: la distanza è positiva nel senso del gesto; la quota è
// in metri sull'acqua. Piedi e palmi usano le lunghezze del GLB indossato.
import { Matrix4, Quaternion, Vector3 } from 'three';

export const BORDO_PREGARA = Object.freeze({ z: 12.5, coperta: .31 });
const { z: bordo, coperta } = BORDO_PREGARA;
const limita = k => Math.min(1, Math.max(0, k));
const sfuma = (k,a,b) => {const u=limita((k-a)/(b-a));return u*u*(3-2*u);};
const mix = (a,b,u) => a+(b-a)*u;
// Curve cubiche a tangente continua. In un massimo o minimo la velocità
// cambia segno passando per zero, senza superare il punto di appoggio.
function curva(tabella,k,colonna){
  let i=0;
  while(i+2<tabella.length&&k>tabella[i+1][0])i++;
  const a=tabella[i],b=tabella[i+1],h=b[0]-a[0],u=limita((k-a[0])/h),u2=u*u;
  const pendenza=j=>{
    if(j===0||j===tabella.length-1)return 0;
    const prima=tabella[j-1],r=tabella[j],dopo=tabella[j+1];
    const v=(r[colonna]-prima[colonna])/(r[0]-prima[0]),w=(dopo[colonna]-r[colonna])/(dopo[0]-r[0]);
    return v*w>0?2*v*w/(v+w):0;
  };
  return (2*u-3)*u2*a[colonna]+a[colonna]+(3-2*u)*u2*b[colonna]
    +h*(u*(1-u)*(1-u)*pendenza(i)-u2*(1-u)*pendenza(i+1));
}
// Tempo locale, avanzamento dell'anca dal ciglio, altezza anca, angolo
// del busto dalla verticale. Prima della spinta l'anca arretra e scende.
const volo=[
  [0,-.22,1.20,.12],[.12,-.29,1.08,.32],[.26,-.39,.89,.82],[.36,-.09,1.11,1.05],
  [.44,.22,1.31,1.25],[.52,.60,1.34,1.46],[.61,.99,1.05,1.71],[.70,1.39,.46,1.99],
  [.79,1.76,-.13,1.93],[.88,2.04,-.44,1.68],[1,2.47,-.40,1.49],
];
const emersione=[
  [0,-1.14,-.38,.66],[.15,-.65,-.33,.58],[.28,-.43,-.29,.50],[.36,-.40,-.22,.50],
  [.48,-.32,-.04,.55],[.58,-.22,.19,.64],[.68,-.08,.40,.73],[.76,.10,.55,.72],
  [.86,.33,.79,.51],[.94,.52,1.08,.30],[1,.63,1.20,.12],
];
const piedeAvanti=[
  [0,-.70,-1.08],[.36,-.71,-.97],[.48,-.63,-.50],[.58,-.45,-.08],
  [.65,-.25,.17],[.72,-.10,.40],[.79,.16,.51],[.85,.38,.45],[1,.50,.42],
];
const piedeDietro=[
  [0,-1.38,-1.13],[.38,-.88,-1.02],[.58,-.74,-.70],[.72,-.61,-.27],
  [.82,-.32,.08],[.88,-.10,.36],[.93,.13,.51],[1,.75,.42],
];
// Il ginocchio passa all'esterno del fianco prima di scavalcare la cimasa.
// Spingerlo direttamente avanti mentre la caviglia è ancora bassa lo farebbe
// attraversare la parete. Distanza dal ciglio, altezza, distanza laterale.
const ginocchioAvanti=[
  [.32,-.32,-.60,.18],[.43,-.26,-.33,.27],[.51,-.20,.06,.47],[.58,-.07,.38,.53],
  [.64,.05,.51,.51],[.72,.16,.51,.46],[.80,.34,.50,.40],[.89,.52,.65,.27],[1,.68,.77,.14],
];
const ginocchioDietro=[
  [.50,-.52,-.37,.17],[.63,-.43,-.05,.25],[.76,-.22,.19,.37],
  [.83,-.06,.40,.37],[.89,.14,.56,.34],[.95,.38,.64,.22],[1,.72,.74,.15],
];
function carattere(p){return (p.i*7+p.team.idx*3)%11;}
// L'inquadratura prende il gruppo in corso d'opera. Anche in un tratto di
// quattro posti consecutivi si vedono il carico, l'ingresso e il nuoto.
// I tempi negativi appartengono a chi si è già staccato prima dello stacco TV.
const partenzeTuffo=[0,.47,-.88,1.08,-.13,-2.00,.72,-.63,.19,-1.20,.95];
export function posizioneBordo(p,fase,u,x){
  const uscita=fase==='uscita',tipo=carattere(p),durata=uscita?4:3;
  const posto=(p.i+3*p.team.idx+(fase==='rientro'?4:0))%partenzeTuffo.length;
  const ritardo=uscita?(p.i%3)*.13+tipo*.047+p.team.idx*.045:partenzeTuffo[posto];
  const gesto=uscita?2.89+tipo*.035:1.88+tipo*.034;
  const secondi=u*durata-ritardo,k=limita(secondi/gesto);
  const tabella=uscita?emersione:volo, verso=uscita?1:-1;
  p.faseBordo=fase;p.x=x;p.fx=0;p.fz=verso;
  p.corsaBordo=uscita?1:.91+tipo*.018;
  const oltre=uscita?0:Math.max(0,secondi-gesto);
  p.z=bordo+verso*(curva(tabella,k,1)*p.corsaBordo+oltre*.95);
  p.quota=curva(tabella,k,2);p.angoloBordo=curva(tabella,k,3);
  if(!uscita){
    p.quota+=(tipo-5)*.014*Math.sin(Math.PI*sfuma(k,.36,.78));
    p.angoloBordo+=(tipo-5)*.022*Math.sin(Math.PI*sfuma(k,.36,.86));
    p.tuffo=k;p.uscita=null;p.secco=k<.365;p.oriz=sfuma(k,.29,.61);p.gesto=k>=.91?'nuoto':'tuffo';
  }else{
    p.uscita=k;p.tuffo=null;p.secco=k>.86;p.oriz=1-sfuma(k,.06,.36);p.gesto='risalita';
  }
}

const su=new Vector3(0,1,0),giu=new Vector3(0,-1,0),asseModello=new Quaternion().setFromAxisAngle(su,Math.PI/2);
const qa=new Quaternion(),qb=new Quaternion(),qFine=new Quaternion(),m=new Matrix4(),m2=new Matrix4();
const ossaBraccia=['bracD','avamD','manoD','bracS','avamS','manoS'];
const presaPrecedente=ossaBraccia.map(()=>new Quaternion());
const presaRichiesta=ossaBraccia.map(()=>new Quaternion());
const a=new Vector3(),b=new Vector3(),c=new Vector3(),d=new Vector3(),e=new Vector3(),f=new Vector3(),direzione=new Vector3(),gomito=new Vector3();
const pernoGinocchio=new Vector3(),cosciaVera=new Vector3(),ginocchioVero=new Vector3(),cavigliaVera=new Vector3(),dalGinocchio=new Vector3();
const bersaglio=new Vector3(),bersaglioPolso=new Vector3(),guida=new Vector3(),offset=new Vector3(),normale=new Vector3();
function orientaOsso(osso,q){osso.parent.getWorldQuaternion(qa).invert();osso.quaternion.copy(qa.multiply(q));}
function versoOsso(osso,figlio,meta){
  osso.getWorldPosition(a);figlio.getWorldPosition(b);
  b.sub(a).normalize();c.copy(meta).sub(a).normalize();qa.setFromUnitVectors(b,c);
  osso.getWorldQuaternion(qb).premultiply(qa);osso.parent.getWorldQuaternion(qa).invert();osso.quaternion.copy(qa.multiply(qb));
}
function catena(osso,mezzo,fine,meta,polo){
  osso.getWorldPosition(d);mezzo.getWorldPosition(e);fine.getWorldPosition(f);
  const l1=d.distanceTo(e),l2=e.distanceTo(f);direzione.copy(meta).sub(d);
  const distanza=Math.min(l1+l2-.001,Math.max(Math.abs(l1-l2)+.002,direzione.length()));
  direzione.normalize();e.copy(polo).addScaledVector(direzione,-polo.dot(direzione)).normalize();
  const lungo=(l1*l1-l2*l2+distanza*distanza)/(2*distanza);
  gomito.copy(d).addScaledVector(direzione,lungo).addScaledVector(e,Math.sqrt(Math.max(0,l1*l1-lungo*lungo)));
  versoOsso(osso,mezzo,gomito);versoOsso(mezzo,fine,meta);
}
function coordinate(p,distanza,y,laterale,out){
  return out.set(p.x-p.fz*laterale,y,bordo+p.fz*distanza);
}
function ditoPiatto(C,p,sigla){
  const B=C.bracci[sigla==='D'?1:-1].mano;
  // Dal riferimento locale della mano a dita in avanti sopra la coperta.
  a.copy(B.a).normalize();b.copy(B.r).addScaledVector(a,-B.r.dot(a)).normalize();c.crossVectors(a,b);
  m.makeBasis(a,b,c).transpose();
  a.set(0,0,p.fz);c.crossVectors(a,giu);
  return qFine.setFromRotationMatrix(m2.makeBasis(a,giu,c).multiply(m));
}
function palmoSulBordo(R,p,sigla,lato,peso){
  if(peso<=0)return;
  const C=R.corpo,O=C.ossa,mano=O['mano'+sigla],presa=C.prese[sigla];
  const qPiatta=ditoPiatto(C,p,sigla);
  mano.getWorldQuaternion(qb);qb.slerp(qPiatta,peso);qFine.copy(qb);
  orientaOsso(mano,qFine);
  presa.getWorldQuaternion(qa);normale.copy(C.normaliPrese[sigla]).applyQuaternion(qa);
  presa.getWorldScale(a);const r=(C.distanzeSuperficiePrese[sigla]||0)*a.x;
  presa.getWorldPosition(offset).addScaledVector(normale,-r);
  mano.getWorldPosition(bersaglioPolso);offset.sub(bersaglioPolso);
  coordinate(p,.105+(lato>0?.025:0),coperta+.012,lato*.235,bersaglio).sub(offset);
  bersaglioPolso.lerp(bersaglio,peso);guida.set(-p.fz*lato*.62,-.52,-p.fz*.82);
  catena(O['brac'+sigla],O['avam'+sigla],mano,bersaglioPolso,guida);
  orientaOsso(mano,qFine);
}
function pianta(R,p,sigla,lato,x,y,peso,piano,avanti){
  if(peso<=0)return;
  const O=R.corpo.ossa,piede=O['piede'+sigla],punta=O['punta'+sigla];
  piede.getWorldQuaternion(qb);qFine.copy(R.g.quaternion).multiply(asseModello);qb.slerp(qFine,piano*peso);qFine.copy(qb);
  orientaOsso(piede,qFine);
  piede.getWorldPosition(offset);punta.getWorldPosition(a);offset.sub(a);
  // x e y identificano la punta solo quando la pianta è appoggiata:
  // durante la risalita la traiettoria intermedia guida invece la caviglia.
  coordinate(p,x,y,lato*.122,bersaglio).addScaledVector(offset,piano);
  piede.getWorldPosition(a);bersaglio.lerp(a,1-peso);guida.set(-p.fz*lato*.13,.08,p.fz);
  if(p.uscita!==null){
    const k=p.uscita,tab=avanti?ginocchioAvanti:ginocchioDietro;
    const apri=avanti?sfuma(k,.31,.52):sfuma(k,.55,.72);
    if(apri>0){
      const coscia=O['coscia'+sigla],tibia=O['gamba'+sigla];
      coscia.getWorldPosition(cosciaVera);tibia.getWorldPosition(ginocchioVero);piede.getWorldPosition(cavigliaVera);
      const femore=cosciaVera.distanceTo(ginocchioVero),stinco=ginocchioVero.distanceTo(cavigliaVera);
      coordinate(p,curva(tab,k,1),curva(tab,k,2),lato*curva(tab,k,3),pernoGinocchio).sub(cosciaVera).normalize();
      guida.lerp(pernoGinocchio,apri);
      const termina=avanti?sfuma(k,.77,.88):sfuma(k,.86,.96);
      const piega=avanti?sfuma(k,.44,.69):sfuma(k,.67,.87);
      const indietro=mix(-.51,-.97,piega),verticale=mix(-.84,-.055,piega);
      dalGinocchio.set(p.fz*lato*.19,verticale,p.fz*indietro).normalize();
      cavigliaVera.copy(cosciaVera).addScaledVector(pernoGinocchio,femore).addScaledVector(dalGinocchio,stinco);
      bersaglio.lerp(cavigliaVera,apri*(1-termina));
      // L'avampiede passa più in basso della caviglia. Si alza sopra lo
      // spigolo e torna a posarsi nel punto prescelto sulle piastrelle.
      if(avanti)bersaglio.y+=.080*Math.sin(Math.PI*sfuma(k,.72,.875));
      // Finito lo scavalcamento la gamba torna a flettersi in avanti,
      // mentre la pianta conserva il proprio punto sul pavimento.
      if(termina>0)guida.lerp(dalGinocchio.set(-p.fz*lato*.14,.12,p.fz),termina);
    }
  }
  catena(O['coscia'+sigla],O['gamba'+sigla],piede,bersaglio,guida);
  orientaOsso(piede,qFine);
}

function posaBordo(p,nuoto,braccio){
  const uscita=p.uscita!==null,k=uscita?p.uscita:p.tuffo,ang=p.angoloBordo,sa=Math.sin(ang),ca=Math.cos(ang);
  const J={hip:[-.52*sa,-.52*ca,0],chest:[0,0,0],head:[.22*sa,.22*ca,0],oriz:1,angoloTuffo:ang};
  for(const lato of [1,-1]){
    const s=lato===1?'R':'L',offset=lato*.20,alterna=uscita?.03*lato*Math.sin(Math.PI*k):0;
    J['s'+s]=[alterna,0,offset];
    let x,y,z;
    if(uscita){
      const cerca=sfuma(k,0,.24),lascia=sfuma(k,.60,.83);
      x=mix(.16,.42,cerca)*(1-lascia)+.085*lascia;y=mix(-.29,.06,cerca)*(1-lascia)-.53*lascia;z=.055;
    }else{
      const raccogli=sfuma(k,0,.24),allunga=sfuma(k,.24,.47);
      x=mix(.08-.35*raccogli,.55*sa,allunga);y=mix(-.50+.15*raccogli,.55*ca,allunga);z=mix(.07,-.12,allunga);
    }
    braccio(J,lato,x-alterna,y,z,[uscita?0:.18,-1,0],[-.42,-.45,.44]);
    J['morbido'+s]=0;J['polso'+s]=0;
    let coscia,gamba;
    if(uscita){coscia=.09+.82*Math.sin(Math.PI*k);gamba=-.18-.53*Math.sin(Math.PI*k);}
    else{
      const estendi=sfuma(k,.27,.54),raccolta=sfuma(k,0,.23);
      coscia=mix(.10+.99*raccolta,-ang+.16,estendi);
      gamba=mix(-.14-1.10*raccolta,-ang-.12,estendi);
    }
    J['k'+s]=[J.hip[0]+.37*Math.sin(coscia),J.hip[1]-.37*Math.cos(coscia),lato*.105];
    J['f'+s]=[J['k'+s][0]+.43*Math.sin(gamba),J['k'+s][1]-.43*Math.cos(gamba),lato*.12];
  }
  if(!uscita){
    const raccordo=sfuma(k,.85,1);
    if(raccordo>0){
      for(const punto of ['hip','chest','head','sL','sR','eL','eR','hL','hR','kL','kR','fL','fR','nL','nR']){
        if(nuoto[punto])for(let i=0;i<3;i++)J[punto][i]=mix(J[punto][i],nuoto[punto][i],raccordo);
      }
      J.angoloTuffo=mix(ang,1e-8,raccordo);
    }
  }
  return J;
}

export function animaBordo(p,dt,nuoto,muoviCorpo,braccio){
  const R=p.mesh,O=R.corpo.ossa,J=posaBordo(p,nuoto,braccio),uscita=p.uscita!==null,k=uscita?p.uscita:p.tuffo;
  // Sotto la superficie un braccio prende acqua e l'altro torna avanti.
  // Raccordiamo le rotazioni delle vere articolazioni anche quando il piano
  // spalla-gomito del primo recupero cambia in un solo fotogramma.
  const collega=!uscita&&k>.8&&p.ultimaFaseNuoto===p.faseBordo&&k>=p.ultimoKTuffo&&k-p.ultimoKTuffo<.12&&dt>0;
  if(collega)ossaBraccia.forEach((nome,i)=>O[nome].getWorldQuaternion(presaPrecedente[i]));
  R.g.position.set(p.x,0,p.z);muoviCorpo(R,J,J,dt);
  if(collega){
    ossaBraccia.forEach((nome,i)=>O[nome].getWorldQuaternion(presaRichiesta[i]));
    for(let i=0;i<ossaBraccia.length;i++){
      const limite=(i%3===0?6.5:9)*dt;
      orientaOsso(O[ossaBraccia[i]],presaPrecedente[i].rotateTowards(presaRichiesta[i],limite));
    }
  }
  p.ultimaFaseNuoto=p.faseBordo;p.ultimoKTuffo=k;
  const fusione=uscita?0:sfuma(k,.85,1);
  O.cosciaD.getWorldPosition(a);O.cosciaS.getWorldPosition(b);a.add(b).multiplyScalar(.5);
  R.g.position.x+=(p.x-a.x)*(1-fusione);R.g.position.z+=(p.z-a.z)*(1-fusione);R.g.position.y+=(p.quota-a.y)*(1-fusione);
  R.g.updateWorldMatrix(true,false);
  const preferita=carattere(p)%2?1:-1;
  for(const lato of [1,-1]){
    const s=lato===1?'D':'S',avanti=lato===preferita;
    if(uscita){
      const contatto=sfuma(k,.08,.28)*(1-sfuma(k,avanti?.60:.64,avanti?.75:.80));
      palmoSulBordo(R,p,s,lato,contatto);
      const tab=avanti?piedeAvanti:piedeDietro,piatto=sfuma(k,avanti?.77:.88,avanti?.85:.96);
      pianta(R,p,s,lato,curva(tab,k,1),mix(curva(tab,k,2),coperta+.025,piatto),sfuma(k,.22,.52),piatto,avanti);
    }else{
      const piantato=1-sfuma(k,avanti?.355:.33,avanti?.44:.42);
      pianta(R,p,s,lato,avanti?-.045:-.205,coperta+.025,piantato,1);
    }
  }
  return J;
}
