import { scalaStatura } from '../aspetto.js';
// Sagittale dell'atleta: la distanza è positiva nel senso del gesto; la quota è
// in metri sull'acqua. Gli appoggi usano le lunghezze del GLB indossato.
import { Quaternion, Vector3 } from 'three';

import { CIMASA, SEMILARGHEZZA_VASCA } from './profilo-bordo.js';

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
  [.34,-.18,.99,1.02],[.405,-.13,.97,1.32],[.47,.05,1.01,1.58],
  [.53,.27,1.00,1.82],[.595,.52,.97,2.08],[.64,.75,.91,2.19],
  [.69,.93,.74,2.24],[.75,1.13,.45,2.27],[.80,1.30,.16,2.32],
  [.85,1.46,-.15,2.34],[.90,1.62,-.43,2.18],[1,1.93,-.82,1.84],
  [1.12,2.29,-1.01,1.62],[1.33,2.92,-.98,1.48],[1.56,3.61,-.87,1.42],
  [1.80,4.33,-.60,1.38],[2.12,5.29,-.23,1.47],[2.45,6.28,-.20,1.49],
];
// Angolo del polso dalla verticale discendente, negativo dietro la spalla.
// Al massimo del pendolo (1,12–1,16 s) le braccia sono all'altezza
// delle spalle. La rotazione in avanti precede il rilascio degli alluci.
const pendolo=[
  [0,.40],[.10,.10],[.18,-.44],[.25,-1.32],[.295,-1.52],
  [.36,-.87],[.435,.20],[.49,.86],[.55,1.12],[.605,1.15],[.69,1.02],[.80,.88],[1,1.47],
];
// Femore e tibia proiettati nel piano sagittale: le caviglie restano
// sotto l'anca quando cedono gli alluci, poi raggiungono la sua quota
// all'ingresso del capo e la superano quando il bacino entra in acqua.
const gambeTuffo=[
  [0,.10,-.14],[.34,.82,-.95],[.48,.46,-1.02],[.58,-.38,-1.11],
  [.64,-.71,-1.17],[.69,-1.02,-1.27],[.73,-1.34,-1.52],
  [.77,-1.63,-1.79],[.81,-1.98,-2.14],[.85,-2.26,-2.34],[1,-1.64,-1.74],
];
function carattere(p){return (p.i*7+p.team.idx*3)%11;}
// L'inquadratura prende il gruppo in corso d'opera. Anche in un tratto di
// quattro posti consecutivi si vedono il carico, l'ingresso e il nuoto.
// I tempi negativi appartengono a chi si è già staccato prima dello stacco TV.
const partenzeTuffo=[0,.47,-.88,1.08,-.13,-2.00,.72,-.63,.19,-1.20,.95];
export function posizioneBordo(p,fase,u,x){
  const tipo=carattere(p);
  const posto=(p.i+3*p.team.idx+(fase==='rientro'?4:0))%partenzeTuffo.length;
  const secondi=u*3-partenzeTuffo[posto], ritmo=1.88+tipo*.034;
  const tempo=Math.max(0,secondi/ritmo),k=limita(tempo);
  const ampiezza=.94+tipo*.008;
  const distanza=(tempo<=2.12?curva(volo,tempo,1):5.29+(tempo-2.12)*3)*ampiezza;
  p.faseBordo=fase;p.x=x;p.z=bordo-distanza;p.fx=0;p.fz=-1;
  const quota=curva(volo,tempo,2);
  const scala=scalaStatura(p.scheda.profilo);
  p.quota=quota+alzaCimasa*(1-sfuma(k,.64,.84))
    +(scala-1)*(quota-riferimentoRipresa)*(1-sfuma(k,.55,.78));
  // Le braccia più lunghe entrano con una traiettoria leggermente più
  // inclinata, conservando lo stesso appoggio dei piedi sulla cimasa.
  p.angoloBordo=curva(volo,tempo,3)+(tipo-5)*.006*Math.sin(Math.PI*sfuma(k,.36,.86))
    +2.6*Math.max(0,scala-1)*Math.sin(Math.PI*sfuma(k,.57,.88));
  // Sotto la fune la testa resta tra le braccia. Si apre la prima presa solo
  // quando anche i talloni hanno oltrepassato la corsia.
  p.piedeAvanti=(tipo+p.team.idx)%2?1:-1;
  p.tuffo=k;p.tempoTuffo=tempo;p.primaBracciata=sfuma(distanza,3.70,5.35);
  p.respiroAttesa=Math.sin(secondi*2.7+tipo*.91)*(1-sfuma(tempo,0,.20));
  p.secco=k<.635;p.oriz=sfuma(k,.29,.61);p.gesto=p.primaBracciata>0?'nuoto':'tuffo';
}

const trasversale=new Vector3(1,0,0),su=new Vector3(0,1,0),asseModello=new Quaternion().setFromAxisAngle(su,Math.PI/2);
const qa=new Quaternion(),qb=new Quaternion(),qFine=new Quaternion();
const ossaBraccia=['bracD','avamD','manoD','bracS','avamS','manoS'];
const presaPrecedente=ossaBraccia.map(()=>new Quaternion());
const presaRichiesta=ossaBraccia.map(()=>new Quaternion());
const a=new Vector3(),b=new Vector3(),c=new Vector3(),d=new Vector3(),e=new Vector3(),f=new Vector3(),direzione=new Vector3(),gomito=new Vector3();
const bersaglio=new Vector3(),guida=new Vector3(),offset=new Vector3();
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
function pianta(R,p,sigla,lato,x,y,peso){
  if(peso<=0)return;
  const O=R.corpo.ossa,piede=O['piede'+sigla],punta=O['punta'+sigla];
  piede.getWorldQuaternion(qb);qFine.copy(R.g.quaternion).multiply(asseModello);
  const tallone=.92*sfuma(p.tuffo,.32,.64);
  qFine.premultiply(qa.setFromAxisAngle(trasversale,p.fz*tallone));
  qb.slerp(qFine,peso);qFine.copy(qb);
  orientaOsso(piede,qFine);
  piede.getWorldPosition(offset);punta.getWorldPosition(a);offset.sub(a);
  coordinate(p,x,y,lato*.122,bersaglio).add(offset);
  piede.getWorldPosition(a);bersaglio.lerp(a,1-peso);
  O['coscia'+sigla].getWorldPosition(a);
  const spostamento=(bersaglio.z-a.z)*p.fz,dislivello=bersaglio.y-a.y;
  guida.set(-p.fz*lato*.045,spostamento,-dislivello*p.fz).normalize();
  catena(O['coscia'+sigla],O['gamba'+sigla],piede,bersaglio,guida);
  orientaOsso(piede,qFine);
}

// L'avambraccio segue il gomito nell'inversione del pendolo, poi la mano
// allunga il gesto al di là del capo. Dopo il contatto si scivola distesi.
const allungo=[
  [0,.48],[.22,.47],[.34,.50],[.40,.38],[.47,.45],[.59,.57],[.76,.585],[1,.585],
];
function posaBordo(p,nuoto,braccio){
  const k=p.tuffo,tempo=p.tempoTuffo,ang=p.angoloBordo,sa=Math.sin(ang),ca=Math.cos(ang);
  const carico=sfuma(k,.02,.37)*(1-sfuma(k,.48,.73)), preferita=p.piedeAvanti;
  const J={hip:[-.52*sa,-.52*ca,0],chest:[0,0,0],head:[.22*sa,.22*ca,0],oriz:1,
    angoloTuffo:ang-.20*carico,tiroVista:{crunch:.27*carico},testaGiro:.11*p.respiroAttesa,
    alzato:k>.48&&p.primaBracciata<.55,swim:nuoto?.swim};
  const unisci=sfuma(k,.42,.70),scivola=sfuma(tempo,.80,1.16);
  for(const lato of [1,-1]){
    const s=lato===1?'R':'L',anticipo=preferita*lato;
    const fase=k+anticipo*.018*Math.sin(Math.PI*k);
    const spalla=anticipo*(.031*carico+.010*p.respiroAttesa);
    J['s'+s]=[spalla,-.013*anticipo*carico,lato*.20];
    const variazione=.035*(carattere(p)-5)*Math.sin(Math.PI*sfuma(k,.12,.52));
    const angolo=mix(curva(pendolo,fase,1)+variazione+.06*p.respiroAttesa,Math.PI-ang,scivola);
    const r=curva(allungo,fase,1),x=r*Math.sin(angolo),y=-r*Math.cos(angolo);
    braccio(J,lato,x,y,mix(.07,-.16,unisci),[.18*(1-unisci),-1,0],[-.38,-.50,.43]);
    J['morbido'+s]=.10+.56*unisci;J['polso'+s]=.12*(1-unisci);
    const battuta=.12*Math.sin((tempo-1)*11+anticipo*.25)*sfuma(tempo,1.10,1.50);
    const ritardo=(anticipo>0?.025:.003)*Math.sin(Math.PI*sfuma(k,.50,.92));
    const coscia=mix(curva(gambeTuffo,k+ritardo,1),-ang+battuta,scivola);
    const gamba=mix(curva(gambeTuffo,k+ritardo,2),-ang-.10+1.55*battuta,scivola);
    J['k'+s]=[J.hip[0]+.37*Math.sin(coscia),J.hip[1]-.37*Math.cos(coscia),lato*.105];
    J['f'+s]=[J['k'+s][0]+.43*Math.sin(gamba),J['k'+s][1]-.43*Math.cos(gamba),lato*.12];
  }
  if(nuoto){
    const u=p.primaBracciata;
    for(const punto of ['hip','chest','head','sL','sR','eL','eR','hL','hR','kL','kR','fL','fR','nL','nR']){
      if(nuoto[punto])for(let i=0;i<3;i++)J[punto][i]=mix(J[punto][i],nuoto[punto][i],u);
    }
    J.angoloTuffo=mix(J.angoloTuffo,1e-8,u);
  }
  return J;
}

export function animaBordo(p,dt,nuoto,muoviCorpo,braccio){
  const R=p.mesh,O=R.corpo.ossa,J=posaBordo(p,nuoto,braccio),k=p.tuffo;
  // Sotto la superficie un braccio prende acqua e l'altro torna avanti.
  // Raccordiamo le rotazioni delle vere articolazioni anche quando il piano
  // spalla-gomito del primo recupero cambia in un solo fotogramma.
  const collega=p.primaBracciata>0&&p.ultimaFaseNuoto===p.faseBordo&&p.tempoTuffo>=p.ultimoTempoTuffo&&p.tempoTuffo-p.ultimoTempoTuffo<.12&&dt>0;
  if(collega)ossaBraccia.forEach((nome,i)=>O[nome].getWorldQuaternion(presaPrecedente[i]));
  R.g.position.set(p.x,0,p.z);muoviCorpo(R,J,J,dt);
  if(collega){
    ossaBraccia.forEach((nome,i)=>O[nome].getWorldQuaternion(presaRichiesta[i]));
    for(let i=0;i<ossaBraccia.length;i++){
      const limite=(i%3===0?6.5:9)*dt;
      orientaOsso(O[ossaBraccia[i]],presaPrecedente[i].rotateTowards(presaRichiesta[i],limite));
    }
  }
  p.ultimaFaseNuoto=p.faseBordo;p.ultimoTempoTuffo=p.tempoTuffo;
  const fusione=p.primaBracciata;
  O.cosciaD.getWorldPosition(a);O.cosciaS.getWorldPosition(b);a.add(b).multiplyScalar(.5);
  R.g.position.x+=(p.x-a.x)*(1-fusione);R.g.position.z+=(p.z-a.z)*(1-fusione);R.g.position.y+=(p.quota-a.y)*(1-fusione);
  R.g.updateWorldMatrix(true,false);
  const preferita=p.piedeAvanti,scala=scalaStatura(p.scheda.profilo);
  for(const lato of [1,-1]){
    const s=lato===1?'D':'S',avanti=lato===preferita;
    // Nell'ultimo appoggio il tallone è già alto. L'alluce lascia lo
    // stesso punto in avanti e in alto, prima che le gambe si distendano.
    const stacca=sfuma(k,avanti?.623:.60,.79),lascia=1-sfuma(k,.695,.765);
    // Ruotando il tallone, il contatto scorre dal metatarso alla pelle
    // delle dita. Il piede avanti sporge già sullo smusso della cimasa.
    const arco=(avanti?.050:.080)*Math.sin(.92*sfuma(k,.32,.64));
    const quotaPunta=scala*(.049+arco)-(avanti?.018:0)*Math.max(0,scala-1);
    pianta(R,p,s,lato,(avanti?-.045:-.205)+.21*stacca,coperta+quotaPunta+.35*stacca,lascia);
  }
  return J;
}
