// Sagittale dell'atleta: la distanza è positiva nel senso del gesto; la quota è
// in metri sull'acqua. Piedi e palmi usano le lunghezze del GLB indossato.
import { Matrix4, Quaternion, Vector3 } from 'three';

import { CIMASA, GRIGLIA, SEMILARGHEZZA_VASCA, quotaBordo } from './profilo-bordo.js';

export const BORDO_PREGARA = Object.freeze({ z: SEMILARGHEZZA_VASCA, coperta: CIMASA[3][1] });
const { z: bordo, coperta } = BORDO_PREGARA;
// Le traiettorie del bacino e delle caviglie sono espresse per il dislivello di 31 cm
// della ricostruzione video. Nel contatto le adattiamo alla sezione disegnata.
const riferimentoRipresa=.31;
const alzaCimasa=coperta-riferimentoRipresa;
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
// Tima Miroshnichenko, Pexels 6011929, ingresso dal bordo a 25 fps. Il tempo locale
// conserva le fasi tra 0,52 e 2,40 s della ripresa. L'avanzamento si misura
// dal ciglio; l'anca scende dalla spinta all'ingresso. Gli appoggi sono
// adattati al profilo della cimasa. L'ultima parte raccorda la nuotata del gioco.
const volo=[
  [0,-.20,1.20,.12],[.12,-.20,1.18,.24],[.24,-.20,1.12,.66],
  [.34,-.16,1.06,1.08],[.405,-.11,1.02,1.39],[.47,.05,1.01,1.58],
  [.53,.27,1.00,1.82],[.595,.52,.97,2.08],[.64,.75,.91,2.19],
  [.69,.99,.76,2.24],[.75,1.27,.50,2.27],[.80,1.49,.21,2.35],
  [.85,1.69,-.13,2.36],[.9,1.87,-.39,2.17],[1,2.19,-.40,1.49],
];
// Angolo del polso dalla verticale discendente, negativo dietro la spalla.
// Al massimo del pendolo (1,12–1,16 s) le braccia sono all'altezza
// delle spalle. La rotazione in avanti precede il rilascio degli alluci.
const pendolo=[
  [0,.40],[.12,.10],[.20,-.44],[.28,-1.34],[.34,-1.56],
  [.39,-.61],[.455,.72],[.53,1.12],[.605,1.15],[.69,1.02],[.80,.88],[1,1.47],
];
// Femore e tibia proiettati nel piano sagittale: le caviglie restano
// sotto l'anca quando cedono gli alluci, poi raggiungono la sua quota
// all'ingresso del capo e la superano quando il bacino entra in acqua.
const gambeTuffo=[
  [0,.10,-.14],[.34,.82,-.95],[.48,.46,-1.02],[.58,-.38,-1.11],
  [.64,-.71,-1.17],[.69,-1.02,-1.27],[.73,-1.29,-1.48],
  [.77,-1.63,-1.79],[.81,-1.98,-2.14],[.85,-2.26,-2.34],[1,-1.64,-1.74],
];
// Riferimenti visivi Kindel Media (Pexels 8686098, 4,10–5,75 s, e
// 8686097, 10,20–12,18 s). Nella spinta i palmi portano il peso; il
// busto passa sui polsi e si ripiega per far entrare un piede fra le mani.
const emersione=[
  [0,-1.14,-.38,.66],[.15,-.65,-.27,.58],[.25,-.44,-.19,.45],[.34,-.41,-.19,.44],
  [.43,-.37,-.012,.52],[.52,-.32,.30,.77],[.60,-.245,.49,1.08],[.64,-.20,.61,1.30],
  [.68,-.15,.70,1.51],[.74,-.08,.79,1.67],[.79,-.025,.82,1.73],[.84,.022,.83,1.72],
  [.865,.080,.85,1.65],[.90,.22,.93,1.28],[.95,.42,1.09,.61],[1,.63,1.20,.12],
];
// Traiettorie delle caviglie fino al contatto, poi delle punte in appoggio.
// La prima pianta rimane ferma mentre la gamba posteriore passa il ciglio.
const arrivoDelleMani=[
  [0,-.64,-.22],[.055,-.51,-.14],[.11,-.25,.12],[.17,-.045,.39],
  [.22,.18,.41],[.28,.30,.326],
];
const piedeAvanti=[
  [0,-1.17,-1.15],[.30,-.69,-1.12],[.43,-.61,-.94],[.52,-.43,-.55],
  [.58,-.41,-.24],[.64,-.36,.06],[.68,-.22,.31],[.72,-.11,.51],
  [.75,.09,.46],[.78,.30,.335],[.945,.30,.335],[.973,.39,.39],[1,.51,.335],
];
const piedeDietro=[
  [0,-1.35,-1.19],[.32,-.81,-1.11],[.50,-.73,-.69],[.63,-.71,-.34],
  [.73,-.56,-.11],[.79,-.39,.12],[.845,-.13,.46],[.88,.12,.53],
  [.91,.47,.44],[.935,.61,.335],[1,.61,.335],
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
  p.quota=curva(tabella,k,2)+alzaCimasa*(uscita?sfuma(k,.03,.19):1-sfuma(k,.64,.84));p.angoloBordo=curva(tabella,k,3);
  if(!uscita){
    p.quota+=(tipo-5)*.004*Math.sin(Math.PI*sfuma(k,.36,.78));
    p.angoloBordo+=(tipo-5)*.007*Math.sin(Math.PI*sfuma(k,.36,.86));
    p.tuffo=k;p.uscita=null;p.secco=k<.635;p.oriz=sfuma(k,.29,.61);p.gesto=k>=.91?'nuoto':'tuffo';
  }else{
    p.uscita=k;p.tuffo=null;p.secco=k>.86;p.oriz=1-sfuma(k,.06,.36);p.gesto='risalita';
  }
}

const trasversale=new Vector3(1,0,0),su=new Vector3(0,1,0),giu=new Vector3(0,-1,0),asseModello=new Quaternion().setFromAxisAngle(su,Math.PI/2);
const qa=new Quaternion(),qb=new Quaternion(),qFine=new Quaternion(),m=new Matrix4(),m2=new Matrix4();
const ossaBraccia=['bracD','avamD','manoD','bracS','avamS','manoS'];
const presaPrecedente=ossaBraccia.map(()=>new Quaternion());
const presaRichiesta=ossaBraccia.map(()=>new Quaternion());
const a=new Vector3(),b=new Vector3(),c=new Vector3(),d=new Vector3(),e=new Vector3(),f=new Vector3(),direzione=new Vector3(),gomito=new Vector3();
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
  const arrivo=p.uscita<.28;
  const braccio=O['brac'+sigla],avambraccio=O['avam'+sigla];
  if(arrivo){
    presaPrecedente[0].copy(braccio.quaternion);presaPrecedente[1].copy(avambraccio.quaternion);
    presaPrecedente[2].copy(mano.quaternion);
  }
  const qPiatta=ditoPiatto(C,p,sigla);
  mano.getWorldQuaternion(qb);qb.slerp(qPiatta,peso);qFine.copy(qb);
  orientaOsso(mano,qFine);
  presa.getWorldQuaternion(qa);normale.copy(C.normaliPrese[sigla]).applyQuaternion(qa);
  presa.getWorldScale(a);const r=(C.distanzeSuperficiePrese[sigla]||0)*a.x;
  presa.getWorldPosition(offset).addScaledVector(normale,-r);
  mano.getWorldPosition(bersaglioPolso);offset.sub(bersaglioPolso);
  const oltreCiglio=(arrivo?curva(arrivoDelleMani,p.uscita,1):.30)+(lato>0?.015:0);
  const altezza=arrivo?curva(arrivoDelleMani,p.uscita,2)+alzaCimasa*sfuma(p.uscita,.03,.19):quotaBordo(oltreCiglio)+.016;
  coordinate(p,oltreCiglio,altezza,lato*.235,bersaglio).sub(offset);
  bersaglioPolso.lerp(bersaglio,peso);
  const salita=sfuma(p.uscita,.56,.74), piega=sfuma(p.uscita,.09,.22);
  guida.set(-p.fz*lato*mix(1.15,.72,piega),mix(.14,mix(1.05,-.36,salita),piega),-p.fz*mix(.20,.82,piega));
  catena(braccio,avambraccio,mano,bersaglioPolso,guida);
  orientaOsso(mano,qFine);
  if(arrivo){
    for(const [i,osso] of [braccio,avambraccio,mano].entries())
      osso.quaternion.slerp(presaPrecedente[i],1-sfuma(p.uscita,0,.15));
  }
}
// Il pollice del GLB in riposo è in opposizione alle altre dita. Con la
// mano aperta in appoggio si allarga sul piano, portando la falange fuori
// da sotto il palmo. Conserviamo l’apertura laterale propria delle mani.
export function distendiPolliciInAppoggio(C,k){
  const peso=sfuma(k,.09,.19)*(1-sfuma(k,.84,.93));
  if(peso<=0 || !C.mani)return;
  for(const mano of C.mani){
    const pollice=mano.dita.find(dito=>dito.nome==='Thumb');
    if(!pollice)continue;
    for(let i=0;i<2;i++){
      const osso=pollice.ossa[i],prossimo=pollice.ossa[i+1];
      osso.getWorldPosition(d);prossimo.getWorldPosition(e);e.sub(d);
      f.copy(e);f.y=Math.max(e.y,.10*Math.hypot(e.x,e.z));
      bersaglio.copy(d).add(e.lerp(f,peso));
      versoOsso(osso,prossimo,bersaglio);
    }
  }
}
function pianta(R,p,sigla,lato,x,y,peso,piano,avanti){
  if(peso<=0)return;
  const O=R.corpo.ossa,piede=O['piede'+sigla],punta=O['punta'+sigla];
  piede.getWorldQuaternion(qb);qFine.copy(R.g.quaternion).multiply(asseModello);
  if(p.tuffo!==null){
    const tallone=.92*sfuma(p.tuffo,.32,.64);
    qFine.premultiply(qa.setFromAxisAngle(trasversale,p.fz*tallone));
  }
  qb.slerp(qFine,piano*peso);qFine.copy(qb);
  orientaOsso(piede,qFine);
  piede.getWorldPosition(offset);punta.getWorldPosition(a);offset.sub(a);
  // x e y identificano la punta solo quando la pianta è appoggiata:
  // durante la risalita la traiettoria intermedia guida invece la caviglia.
  const ampiezza=p.uscita!==null && avanti ? .122-.059*sfuma(p.uscita,.45,.72)*(1-sfuma(p.uscita,.945,1)) : .122;
  coordinate(p,x,y,lato*ampiezza,bersaglio).addScaledVector(offset,piano);
  piede.getWorldPosition(a);bersaglio.lerp(a,1-peso);guida.set(-p.fz*lato*.13,.08,p.fz);
  if(p.tuffo!==null){
    // Il ginocchio passa dalla verticale alla gamba distesa dietro senza
    // cambiare lato rispetto alla retta anca–caviglia durante il rilascio.
    O['coscia'+sigla].getWorldPosition(a);
    const spostamento=(bersaglio.z-a.z)*p.fz,dislivello=bersaglio.y-a.y;
    guida.set(-p.fz*lato*.045,spostamento,-dislivello*p.fz).normalize();
  }
  if(p.uscita!==null){
    const k=p.uscita;
    // Il ginocchio passa sul lato del petto mentre il piede entra tra i
    // palmi. La gamba posteriore rimane in acqua fino al cambio di carico.
    const raccogli=avanti?sfuma(k,.37,.59)*(1-sfuma(k,.76,.88)):sfuma(k,.57,.74)*(1-sfuma(k,.85,.96));
    guida.set(-p.fz*lato*(.16+.63*raccogli),.1+.36*raccogli,p.fz*(1-.38*raccogli));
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
      const cerca=sfuma(k,0,.24),lascia=sfuma(k,.79,.96);
      x=mix(.16,.42,cerca)*(1-lascia)+.085*lascia;y=mix(-.29,.06,cerca)*(1-lascia)-.53*lascia;z=.055;
    }else{
      const angolo = curva(pendolo,k+(lato>0?.010:-.010)*Math.sin(Math.PI*k),1);
      const unisci=sfuma(k,.40,.65);
      x=.56*Math.sin(angolo);y=-.56*Math.cos(angolo);z=mix(.08,-.14,unisci);
    }
    braccio(J,lato,x-alterna,y,z,[uscita?0:.18,-1,0],[-.42,-.45,.44]);
    J['morbido'+s]=0;J['polso'+s]=0;
    let coscia,gamba;
    if(uscita){coscia=.09+.82*Math.sin(Math.PI*k);gamba=-.18-.53*Math.sin(Math.PI*k);}
    else{
      coscia=curva(gambeTuffo,k,1);gamba=curva(gambeTuffo,k,2);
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
      const contatto=sfuma(k,0,.12)*(1-sfuma(k,avanti?.845:.855,avanti?.945:.955));
      palmoSulBordo(R,p,s,lato,contatto);
      const tab=avanti?piedeAvanti:piedeDietro,piatto=sfuma(k,avanti?.66:.83,avanti?.78:.935);
      const distanza=curva(tab,k,1), rialzo=alzaCimasa*sfuma(k,avanti?.46:.68,avanti?.62:.835);
      // A fine passo il piede copre la griglia, anche se la punta ne supera il margine.
      const griglia=(GRIGLIA.quota-coperta)*sfuma(distanza,.33,.41);
      pianta(R,p,s,lato,distanza,curva(tab,k,2)+rialzo+(.024+griglia)*piatto,sfuma(k,.22,.52),piatto,avanti);
    }else{
      // Nell'ultimo appoggio il tallone è già alto. L'alluce lascia lo
      // stesso punto in avanti e in alto, prima che le gambe si distendano.
      const stacca=sfuma(k,avanti?.623:.60,.79),lascia=1-sfuma(k,.695,.765);
      // Ruotando il tallone, il contatto scorre dal metatarso alla pelle
      // delle dita. Il piede avanti sporge già sullo smusso della cimasa.
      const arco=(avanti?.050:.080)*Math.sin(.92*sfuma(k,.32,.64));
      pianta(R,p,s,lato,(avanti?-.045:-.205)+.21*stacca,coperta+.049+arco+.35*stacca,lascia,1);
    }
  }
  return J;
}
