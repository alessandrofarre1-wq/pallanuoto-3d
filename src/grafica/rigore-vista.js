import { Quaternion, Vector3 } from 'three';
import { quotaGalleggiamentoVistaPalla, raggioVistaPalla } from './dimensioni-palla.js';

// Dal palmo appoggiato sul pallone al distacco. Anche nella serie finale,
// dove il cronometro è fermo, il gesto usa il tempo effettivo del comando.
const limita = x => Math.max(0, Math.min(1, x));
const morbida = x => { x=limita(x); return x*x*(3-2*x); };

const arcoRaccolta=.79, ritmoRaccolta=1.75;
function raccolta(secondi) {
  return arcoRaccolta*(1-Math.exp(-ritmoRaccolta*secondi));
}

function avanzamentoRigore(tenuto, atto) {
  if (!atto) return raccolta(tenuto);
  const iniziale=raccolta(atto.caricaRigore), durata=atto.wind+atto.frusta;
  const u=limita(atto.t/durata);
  const spunto=atto.caricaRigore>0 ? arcoRaccolta*ritmoRaccolta*Math.exp(-ritmoRaccolta*atto.caricaRigore) : 0;
  const finale=Math.min(2.4,2.1*(1-iniziale)/durata);
  if (u===1) return 1+.32*(1-Math.exp(-finale*(atto.t-durata)/.32));
  return iniziale+(1-iniziale)*u*u*(3-2*u)
    +durata*u*(1-u)*(spunto*(1-u)-finale*u);
}

// Avanti, quota e distanza laterale dalla spalla. All'inizio la quota è quella
// dell'acqua; dall'uscita della mano la quota segue l'elevazione dell'atleta.
const mano = [
  [0,   -.32,  .195,.47],
  [.10, -.37,  .10, .46],
  [.21, -.37, -.09, .40],
  [.32, -.38,  .20, .34],
  [.48, -.27,  .455,.28],
  [.64, -.245, .44, .105],
  [.77, -.18,  .46, .06],
  [.86,  .075,  .51, .08],
  [.94,  .35,  .48, .07],
  [1,    .51,  .37, .07],
  [1.32, .54,  .08, .06]
];
const pendenza=(a,b,k)=>(b[k]-a[k])/(b[0]-a[0]);
const tangenti=mano.map((r,i)=>[1,2,3].map(k=>{
  const prima=mano[i-1], dopo=mano[i+1];
  if(!prima)return pendenza(r,dopo,k);
  if(!dopo)return pendenza(prima,r,k);
  const a=pendenza(prima,r,k), b=pendenza(r,dopo,k);
  return a*b>0?2*a*b/(a+b):0;
}));
function puntoMano(u) {
  const fine=mano.findIndex(r=>r[0]>=u);
  if(fine<1)return (fine<0?mano.at(-1):mano[0]).slice(1);
  const a=mano[fine-1], b=mano[fine], durata=b[0]-a[0], k=(u-a[0])/durata;
  return [1,2,3].map((j,i)=>a[j]+(b[j]-a[j])*k*k*(3-2*k)
    +durata*k*(1-k)*(tangenti[fine-1][i]*(1-k)-tangenti[fine][i]*k));
}

// indizio (v1.80, rigore-arcade.js): { lato, alto, k } dove tirerà il computer, visto da dietro. Le spalle si girano e si spostano da quella
// parte e la testa le segue; per un tiro alto gomito e mano si abbassano, per uno basso la mano sale.
export function posaRigore(V,T,tenuto,atto,braccio,braccioSup,avambraccio,indizio=null) {
  const lato=T.manoS?-1:1, segno=s=>s>0?'R':'L';
  const u=avanzamentoRigore(tenuto,atto), recupero=atto?atto.t-atto.wind-atto.frusta:0;
  const peso=1-morbida((recupero-.13)/.23);
  T['morbido'+segno(lato)]=0;
  // Spalle quasi frontali al fischio. Il gomito arretra caricando e il busto
  // torna in asse mentre il braccio passa sopra la spalla.
  const dritto=-lato*(.05+.28*morbida((u-.15)/.47))*(1-morbida((u-.65)/.35));
  // Spalla e braccio suggeriscono il lato durante la raccolta. Al comando
  // la scapola rientra per al più 0,55 rad/s, qualunque sia la durata della
  // frustata. Mano e gomito conservano l'indizio leggibile dal portiere.
  const segnale=(indizio?.k||0)*peso, verso=(indizio?.lato||0)*segnale, alto=(indizio?.alto||0)*segnale;
  const accenno=.16*(atto?(indizio?.scaricoSpalla??verso):verso);
  const t=atto?.t||0, rientro=.55*(t-.05*(1-Math.exp(-t/.05)));
  const ang=dritto-Math.sign(accenno)*Math.max(0,Math.abs(accenno)-rientro);
  const cx=(V.sR[0]+V.sL[0])/2, cz=(V.sR[2]+V.sL[2])/2;
  for (const s of [1,-1]) {
    const sp=V['s'+segno(s)];
    sp[0]+=(cx+s*.20*Math.sin(ang)-sp[0])*peso;
    sp[2]+=(cz+s*.20*Math.cos(ang)-sp[2])*peso;
    sp[2]+=.075*verso; sp[1]-=.05*verso*s;
  }
  T.gestoRigore=true;
  T.torsioneVista=ang*.6*peso; T.testaGiro=-dritto;
  const spalla=V['s'+segno(lato)], libera=V['s'+segno(-lato)];
  const [x,y,z]=puntoMano(u), alzata=morbida((u-.16)/.32);
  const polso=[spalla[0]+x,y+spalla[1]*alzata-(alto>0?.13:.05)*alto*alzata,spalla[2]+z*lato+.07*verso];
  if(u>.63){
    // Vicino al braccio teso pochi millimetri di raggiungimento in più
    // cambiano molto l'angolo del gomito. Mantiene l'arco della mano ma
    // scandisce la distensione in gradi, da carico ad aperto verso la porta.
    const angolo=(112+49*morbida((u-.70)/.31))*Math.PI/180;
    const lunghezza=Math.sqrt(braccioSup**2+avambraccio**2-2*braccioSup*avambraccio*Math.cos(angolo));
    const reale=Math.hypot(x,polso[1]-spalla[1],z);
    const scala=1+(lunghezza/reale-1)*morbida((u-.63)/.10);
    for(let i=0;i<3;i++)polso[i]=spalla[i]+(polso[i]-spalla[i])*scala;
  }
  const giro=Math.PI*morbida(u/.33), spinta=morbida((u-.45)/.49);
  const avanti=.08+.90*Math.sin(giro)+spinta;
  const verticale=-Math.cos(giro)*(1-spinta)-.10*spinta;
  const gomitoAlto=morbida((u-.33)/.23), latoGomito=Math.sin(giro);
  const gomito=[(-.08-.77*latoGomito)*(1-gomitoAlto)-.16*gomitoAlto,
    Math.cos(giro)*(1-gomitoAlto)+.49*gomitoAlto,lato*((-.07-.58*latoGomito)*(1-gomitoAlto)+gomitoAlto)];
  // Solo al rilascio il palmo si orienta verso l'angolo scelto ai cinque
  // metri. Il gomito passa sopra la spalla e il busto prosegue in avanti.
  const polsoLaterale=(indizio?.polso||0)*morbida((u-.77)/.19)*peso;
  braccio(lato,polso,gomito,[avanti,verticale,.07*lato+polsoLaterale],
    .05-.10*alzata+.20*morbida((u-.89)/.31),peso);
  braccio(-lato,[libera[0]+.26-.10*morbida(u),-.03-.075*alzata,libera[2]-lato*(.24+.07*alzata)],
    [0,-1,-lato*.65],[0,-1,-lato*.1],.13,peso);
  T.sostegnoRigore=1-morbida((u-.23)/.17);
  T.distendiRigore=morbida((u-.74)/.19)*peso;
  if (u===0) T.rigoreAcqua=[polso[0],.05,polso[2]];
  T.ballDavanti=0;
}

const normale=new Vector3(), superficie=new Vector3(), spalla=new Vector3(), gomito=new Vector3(), polso=new Vector3();
const meta=new Vector3(), asse=new Vector3(), piega=new Vector3(), nuovoGomito=new Vector3();
const da=new Vector3(), a=new Vector3(), giro=new Quaternion(), polsoPrima=new Quaternion(), genitore=new Quaternion();

function orientaOsso(osso,qMondo){
  osso.parent.getWorldQuaternion(genitore);
  osso.quaternion.copy(genitore.invert()).multiply(qMondo);
}
function ruotaVerso(osso,direzione,desiderata){
  osso.getWorldQuaternion(genitore);
  giro.setFromUnitVectors(direzione.normalize(),desiderata.normalize()).multiply(genitore);
  orientaOsso(osso,giro);
}

// Durante la pesca l'acqua sostiene la sfera. La normale della pelle guida
// il palmo intorno al suo centro; il polso arriva al punto di tangenza
// piegando gomito e spalla, con le lunghezze e l'orientamento reali del rig.
export function accompagnaPresaRigore(R,p,T,dt){
  const c=R.corpo,lato=T.manoS?'S':'D',o=c.ossa,mano=o['mano'+lato];
  if(!mano)return;
  // Nell'ultimo scatto si apre il gomito. Il polso accompagna l'avambraccio
  // senza ereditare un intero cambio di orientamento in un solo fotogramma.
  mano.getWorldQuaternion(polsoPrima);
  const precedente=p.polsoFrustaRigore;
  if(!precedente||precedente.lato!==lato)p.polsoFrustaRigore={lato,q:polsoPrima.clone()};
  else if(T.distendiRigore>0&&dt>0){
    const massimo=21*Math.PI/180*60*dt;
    if(precedente.q.angleTo(polsoPrima)>massimo){
      precedente.q.rotateTowards(polsoPrima,massimo);
      orientaOsso(mano,precedente.q);
    }else precedente.q.copy(polsoPrima);
  }else precedente.q.copy(polsoPrima);
  if(!(T.sostegnoRigore>0&&T.ballHand))return;
  const presa=c.prese[lato];
  if(!presa)return;
  presa.getWorldQuaternion(giro);
  normale.copy(c.normaliPrese[lato]).applyQuaternion(giro).normalize();
  const r=raggioVistaPalla-c.distanzeSuperficiePrese[lato]*Math.abs(presa.getWorldScale(da).x);
  presa.getWorldPosition(superficie).addScaledVector(normale,r);
  const acqua=p.acquaRigore??=[superficie.x,quotaGalleggiamentoVistaPalla,superficie.z];
  if(T.rigoreAcqua){acqua[0]=superficie.x;acqua[2]=superficie.z;}
  meta.fromArray(acqua).sub(superficie).multiplyScalar(T.sostegnoRigore);
  meta.y=Math.max(meta.y,quotaGalleggiamentoVistaPalla-superficie.y);
  const braccio=o['brac'+lato],avambraccio=o['avam'+lato];
  braccio.getWorldPosition(spalla);avambraccio.getWorldPosition(gomito);
  mano.getWorldPosition(polso);mano.getWorldQuaternion(polsoPrima);
  meta.add(polso);
  const l1=gomito.distanceTo(spalla),l2=polso.distanceTo(gomito);
  asse.copy(meta).sub(spalla);
  const distanza=asse.length();
  if(distanza<1e-5)return;
  asse.multiplyScalar(1/distanza);
  // Quando il pallone è appena fuori portata il tiratore si porta sul
  // braccio di qualche centimetro; ginocchia e braccio restano articolati.
  const slancio=Math.max(0,distanza-l1-l2+.001);
  if(slancio){a.copy(asse).multiplyScalar(slancio);R.g.position.add(a);spalla.add(a);gomito.add(a);polso.add(a);}
  const d=distanza-slancio, av=(l1*l1-l2*l2+d*d)/(2*d);
  piega.copy(gomito).sub(spalla);piega.addScaledVector(asse,-piega.dot(asse)).normalize();
  nuovoGomito.copy(spalla).addScaledVector(asse,av).addScaledVector(piega,Math.sqrt(Math.max(0,l1*l1-av*av)));
  ruotaVerso(braccio,da.copy(gomito).sub(spalla),a.copy(nuovoGomito).sub(spalla));
  mano.getWorldPosition(polso);avambraccio.getWorldPosition(gomito);
  ruotaVerso(avambraccio,da.copy(polso).sub(gomito),a.copy(meta).sub(gomito));
  orientaOsso(mano,polsoPrima);
}
