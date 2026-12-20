// Un solo arco dalla palla in acqua fino alla chiusura. Il mirino misura
// il tempo di pressione, il disegno usa quel medesimo tempo anche nella serie
// finale, dove l'orologio della partita resta fermo.
const limita = x => Math.max(0, Math.min(1, x));
const morbida = x => { x=limita(x); return x*x*(3-2*x); };

const arcoRaccolta=.73, ritmoRaccolta=2.2;
function raccolta(secondi) {
  return arcoRaccolta*(1-Math.exp(-ritmoRaccolta*secondi));
}

function avanzamentoRigore(tenuto, atto) {
  if (!atto) return raccolta(tenuto);
  const iniziale=raccolta(atto.caricaRigore), durata=atto.wind+atto.frusta;
  const u=limita(atto.t/durata);
  // Raccordo con la velocità già raggiunta al rilascio del comando.
  // Al distacco la mano conserva velocità in avanti e continua a scendere.
  const spunto=atto.caricaRigore>0 ? arcoRaccolta*ritmoRaccolta*Math.exp(-ritmoRaccolta*atto.caricaRigore) : 0;
  const finale=Math.min(2.5, 2.4*(1-iniziale)/durata);
  if (u===1) return 1+.32*(1-Math.exp(-finale*(atto.t-durata)/.32));
  return iniziale+(1-iniziale)*u*u*(3-2*u)
    +durata*u*(1-u)*(spunto*(1-u)-finale*u);
}

export function posaRigore(V,T,tenuto,atto,braccio) {
  const lato=T.manoS?-1:1, segno=s=>s>0?'R':'L';
  const u=avanzamentoRigore(tenuto,atto), recupero=atto?atto.t-atto.wind-atto.frusta:0;
  const peso=1-morbida((recupero-.13)/.23);
  T['morbido'+segno(lato)]=0;
  // La spalla che lancia è già leggermente arretrata mentre si mira. Torna
  // frontale durante l'estensione. Il bacino accompagna solo parte del gesto.
  const ang=-lato*.35*(1-morbida((u-.38)/.62));
  const cx=(V.sR[0]+V.sL[0])/2, cz=(V.sR[2]+V.sL[2])/2;
  for (const s of [1,-1]) {
    const sp=V['s'+segno(s)];
    sp[0]+=(cx+s*.20*Math.sin(ang)-sp[0])*peso;
    sp[2]+=(cz+s*.20*Math.cos(ang)-sp[2])*peso;
  }
  T.gestoRigore=true;
  T.torsioneVista=ang*.6*peso; T.testaGiro=-ang;
  const spalla=V['s'+segno(lato)], libera=V['s'+segno(-lato)];
  const fase=Math.PI*(.96-.74*u), alzata=Math.sin(fase);
  // Polso in linea sull'acqua; il pallone appoggia sul quarto posteriore
  // del palmo. La mano scorre verso l'alto senza ribaltarsi sotto la sfera.
  const quota=-.105+.65*(alzata-Math.sin(.96*Math.PI))
    +(spalla[1]+.01)*morbida(u/.42);
  const ampiezza=.27+.18*morbida((u-.15)/.55);
  const mano=[spalla[0]+ampiezza*Math.cos(fase),quota,spalla[2]+lato*(.15-.10*morbida(u))];
  // Prima la coppa raccoglie dal basso, poi la spalla porta il gomito in quota.
  // Soltanto nell'estensione il palmo si orienta verso la porta.
  const avanti=.24+.77*morbida((u-.22)/.60);
  const verticale=1-.86*morbida((u-.32)/.51)-.30*morbida((u-.90)/.24);
  braccio(lato,mano,[-.18,-.34+.85*morbida(u/.62),lato],[avanti,verticale,.06*lato],.04-.12*alzata+.20*morbida((u-.82)/.33),peso);
  braccio(-lato,[libera[0]+.26-.10*morbida(u),-.03-.075*alzata,libera[2]-lato*(.24+.07*alzata)],
    [0,-1,-lato*.65],[0,-1,-lato*.1],.13,peso);
  if (u===0) {
    T.pallaInAcqua=1;
    T.rigoreAcqua=[mano[0],.05,mano[2]];
  }
  T.ballDavanti=0;
}
