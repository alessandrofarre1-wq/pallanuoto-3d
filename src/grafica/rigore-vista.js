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
  [.32, -.38,  .15, .34],
  [.48, -.31,  .47, .24],
  [.64, -.24,  .49, .15],
  [.77, -.16,  .53, .09],
  [.86,  .02,  .54, .08],
  [1,    .42,  .36, .07],
  [1.32, .48,  .05, .06]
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

export function posaRigore(V,T,tenuto,atto,braccio) {
  const lato=T.manoS?-1:1, segno=s=>s>0?'R':'L';
  const u=avanzamentoRigore(tenuto,atto), recupero=atto?atto.t-atto.wind-atto.frusta:0;
  const peso=1-morbida((recupero-.13)/.23);
  T['morbido'+segno(lato)]=0;
  // Spalle quasi frontali al fischio. Il gomito arretra caricando e il busto
  // torna in asse mentre il braccio passa sopra la spalla.
  const ang=-lato*(.05+.28*morbida((u-.15)/.47))*(1-morbida((u-.65)/.35));
  const cx=(V.sR[0]+V.sL[0])/2, cz=(V.sR[2]+V.sL[2])/2;
  for (const s of [1,-1]) {
    const sp=V['s'+segno(s)];
    sp[0]+=(cx+s*.20*Math.sin(ang)-sp[0])*peso;
    sp[2]+=(cz+s*.20*Math.cos(ang)-sp[2])*peso;
  }
  T.gestoRigore=true;
  T.torsioneVista=ang*.6*peso; T.testaGiro=-ang;
  const spalla=V['s'+segno(lato)], libera=V['s'+segno(-lato)];
  const [x,y,z]=puntoMano(u), alzata=morbida((u-.16)/.32);
  const polso=[spalla[0]+x,y+spalla[1]*alzata,spalla[2]+z*lato];
  const giro=Math.PI*morbida(u/.33), spinta=morbida((u-.45)/.49);
  const avanti=.08+.90*Math.sin(giro)+spinta;
  const verticale=-Math.cos(giro)*(1-spinta)-.10*spinta;
  const gomitoAlto=morbida((u-.33)/.23), latoGomito=Math.sin(giro);
  const gomito=[(-.08-.77*latoGomito)*(1-gomitoAlto)-.16*gomitoAlto,
    Math.cos(giro)*(1-gomitoAlto)+.49*gomitoAlto,lato*((-.07-.58*latoGomito)*(1-gomitoAlto)+gomitoAlto)];
  braccio(lato,polso,gomito,[avanti,verticale,.07*lato],
    .05-.10*alzata+.20*morbida((u-.89)/.31),peso);
  braccio(-lato,[libera[0]+.26-.10*morbida(u),-.03-.075*alzata,libera[2]-lato*(.24+.07*alzata)],
    [0,-1,-lato*.65],[0,-1,-lato*.1],.13,peso);
  T.sostegnoRigore=1-morbida((u-.15)/.17);
  if (u===0) T.rigoreAcqua=[polso[0],.05,polso[2]];
  T.ballDavanti=0;
}
