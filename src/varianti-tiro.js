// Le letture del tiratore usano metri e secondi del motore, indipendenti dal disegno.
import { G, GH, GW, HL } from './costanti.js';
import { P } from './fisica-palla/parametri.js';
import { contattoPortiere } from './contatto-portiere.js';
import { creaAttesaPortiere } from './parata-portiere.js';
import { FINTA_DIETRO, PARATA_PORTIERE } from './taratura.js';

const r = P.raggioUrti;
const latoBraccio = [
  {spalla:4, gomito:8, mano:24},
  {spalla:9, gomito:13, mano:25},
];
const trattiBraccia = latoBraccio.flatMap(({spalla,gomito,mano})=>[
  {inizio:spalla,fine:gomito,spalla,mano},
  {inizio:gomito,fine:mano,spalla,mano},
]);

// Solo una ripartenza durante il ritorno di un accenno realmente eseguito.
// Si conserva la frusta completa dopo la breve sospensione a braccio carico.
export function pausaControtempo(finta, dalCulmine) {
  if (!finta?.done || finta.kind !== 'fake') return 0;
  const ferma = finta.ferma || 0, ritorno = finta.recupero - ferma;
  return dalCulmine >= ferma + .15*ritorno && dalCulmine <= ferma + .65*ritorno ? .11 : 0;
}

const movimenti = new WeakMap();
export function osservaScivolamento(gk, ora) {
  let m = movimenti.get(gk);
  // muoviVerso sposta anche direttamente z. Il solo gk.vz non vede quello scivolamento.
  const dt = m ? ora - m.t : 0;
  if (!m || m.scheda !== gk.scheda || dt <= 0 || dt > .12 || Math.abs(gk.z - m.z) > .04+4.5*dt) {
    movimenti.set(gk, {t:ora, z:gk.z, scheda:gk.scheda, vz:0});
    return;
  }
  m.vz = (gk.z - m.z) / dt;
  m.z = gk.z; m.t = ora;
}

export function finestraControtempo(gk, ora, origine, gx, az, miraManuale, velocita) {
  const u = (gk.x - origine.x)/(gx - origine.x);
  if (!(u > 0 && u < 1)) return null;
  const campione = movimenti.get(gk);
  const vz = campione?.scheda===gk.scheda && campione?.t===ora ? campione.vz : (gk.vz||0);
  if (Math.abs(vz) > .55) {
    const lato = -Math.sign(vz);
    const bersaglio = miraManuale || az*lato>0 ? az : -az;
    const linea = origine.z + u*(az-origine.z);
    const alternativa = origine.z + u*(bersaglio-origine.z);
    // Un portiere che sta tornando al centro può ancora coprire bene il palo
    // che lascia. Proiettiamo il moto soltanto durante la breve fase di reazione.
    const volo = u*Math.hypot(gx-origine.x,bersaglio-origine.z)/velocita;
    const orizzonte = Math.min(volo,PARATA_PORTIERE.reazioneMin+PARATA_PORTIERE.reazioneRiflessi);
    const previsto = Math.max(-GW, Math.min(GW,gk.z+vz*orizzonte));
    const apreSpazio = bersaglio===az || Math.abs(alternativa-previsto)>Math.abs(linea-previsto)+r;
    if ((alternativa-gk.z)*lato > .31 && apreSpazio) {
      return {variante:'controtempoLato', az:bersaglio, lato};
    }
  }
  const fase = (ora-gk.saltoFinta)/FINTA_DIETRO.aria;
  if (fase >= .5 && fase < 1) return {variante:'controtempoRicaduta', az};
  return null;
}

// Cerca sotto l'arto alzato (v1.60: «alte» = quanto sono alzate le braccia di chi ha abboccato a una finta). Il pallone deve rimanere
// sopra l'acqua e dentro lo specchio anche prolungando il tiro fino alla porta.
export function miraSottoBraccio(gk, origine, gx, az, velocita, manuale, alte=0) {
  const dx = gx-origine.x;
  if (Math.abs(dx)<2.2 || Math.abs(dx)>7 || gk.oriz>.5) return null;
  const precedente = gk.tentativoPortiere;
  const t = creaAttesaPortiere(gk, {}, {time:0, precedente, alte});
  let scelta = null;
  for (const tratto of trattiBraccia) {
    const s=t.sfere[tratto.spalla].centro, mano=t.sfere[tratto.mano].centro;
    if (mano[1]-s[1] < .24 || Math.abs(mano[2]-s[2]) < .2) continue;
    const e=t.sfere[tratto.inizio].centro, h=t.sfere[tratto.fine].centro;
    const prossimale=tratto.inizio===tratto.spalla;
    // Sotto il gomito o il polso, poi più all'esterno se solo lì rimane luce.
    for (const v of (prossimale?[.67,.82,.95]:[.88,.95,.99])) {
      const u = (interp(e[0],h[0],v)-origine.x)/dx;
      if (!(u>.4 && u<1)) continue;
      const azSotto = origine.z + (interp(e[2],h[2],v)-origine.z)/u;
      const scarto = Math.abs(azSotto-az);
      if (scarto > (manuale ? .31 : .49) || Math.abs(azSotto)>GW-r || (scelta && scarto>=scelta.scarto)) continue;
      const durata = Math.hypot(dx,azSotto-origine.z)/velocita;
      const curva = G*durata*durata*u*(1-u)/2;
      // Finestra sul piano dell'arto: proietta a ritroso una palla che al
      // traguardo sfiora l'acqua, conservando i raggi di braccio e pallone.
      const minima = Math.max(r+.035, interp(origine.y,r+.01,u)+curva);
      const massima = interp(e[1],h[1],v)-t.sfere[tratto.fine].raggio-r;
      if (massima-minima<.005) continue;
      const quota = massima-Math.min(.045,(massima-minima)/2);
      const ay = origine.y+(quota-curva-origine.y)/u;
      if (ay>GH-r) continue;
      if (prossimale) {
        // Fra il busto e il gomito il bersaglio è utile solo se risulta
        // libero anche ai lati: verifica la sagoma presente al rilascio.
        const punto=f=>[origine.x+f*dx,interp(origine.y,ay,f)+G*durata*durata*f*(1-f)/2,interp(origine.z,azSotto,f)];
        const meta=punto(u), margine=.7/Math.abs(dx);
        if (contattoPortiere(punto(Math.max(0,u-margine)),meta,r,t.sfere,t.sfere) ||
            contattoPortiere(meta,punto(Math.min(1,u+margine)),r,t.sfere,t.sfere)) continue;
      }
      scelta = {az:azSotto, ay, scarto};
      break;
    }
  }
  return scelta;
}

function interp(a,b,u){ return a+(b-a)*u; }

// Restringe i tempi consentiti al semispazio lineare valore(u) >= 0.
// Per i limiti aperti conserva il bordo per il calcolo del minimo; la verifica
// finale esclude una tangenza che cada soltanto sul bordo aperto.
function limitaTempi(intervallo, prima, dopo, aperto=false){
  if(prima<0 && dopo<0 || aperto && prima===0 && dopo===0)return false;
  if(prima<0)intervallo[0]=Math.max(intervallo[0],prima/(prima-dopo));
  if(dopo<0)intervallo[1]=Math.min(intervallo[1],prima/(prima-dopo));
  return intervallo[0]<=intervallo[1];
}

function passaSottoMano(da,a,t,lato,fino){
  const prima=t.sferePrima[lato.mano], dopo=t.sfere[lato.mano];
  const h=prima.centro,H=dopo.centro;
  const gap=h[1]-da[1], delta=H[1]-a[1], r0=prima.raggio, r1=dopo.raggio;
  const intervallo=[0,fino];
  if(!limitaTempi(intervallo,da[1]-r*.9,a[1]-r*.9) ||
     !limitaTempi(intervallo,h[1]-t.sferePrima[lato.spalla].centro[1]-.13,H[1]-t.sfere[lato.spalla].centro[1]-.13) ||
     !limitaTempi(intervallo,gap-r-r0,delta-r-r1,true) ||
     !limitaTempi(intervallo,.65-gap,.65-delta,true))return false;
  const [inizio,fine]=intervallo;
  const x=da[0]-h[0], z=da[2]-h[2], dx=a[0]-H[0]-x, dz=a[2]-H[2]-z, dr=r1-r0;
  // Centro del pallone entro l'impronta del palmo: si usa il solo raggio
  // fisico della mano, in moto. Il raggio palla conta nella luce in altezza.
  const A=dx*dx+dz*dz-dr*dr, B=2*(x*dx+z*dz-r0*dr);
  const u=A>0?Math.max(inizio,Math.min(fine,-B/(2*A))):(inizio+fine)/2;
  for(const istante of [u,inizio,fine]){
    const raggio=interp(r0,r1,istante);
    const distanza2=(x+dx*istante)**2+(z+dz*istante)**2;
    if(distanza2<raggio*raggio && inizio<fine)return true;
    const luce=interp(gap,delta,istante);
    if(distanza2<=raggio*raggio && luce>r+raggio && luce<.65)return true;
  }
  return false;
}

// Intersezione in pianta tra il tragitto della palla e ciascun tratto mobile
// dell'arto. Al tempo di incrocio verifica l'altezza del volume della palla. I
// contatti veri con portiere, muro, palo e acqua vengono esclusi dal chiamante.
export function passaSottoBraccio(da,a,t,fino=1) {
  if (!t?.attiva || !t.sferePrima || !t.sfere || fino<0) return false;
  const dx=a[0]-da[0], dy=a[1]-da[1], dz=a[2]-da[2];
  for (const tratto of trattiBraccia) {
    const prima=t.sferePrima, dopo=t.sfere;
    const e=prima[tratto.inizio].centro, h=prima[tratto.fine].centro;
    const E=dopo[tratto.inizio].centro, H=dopo[tratto.fine].centro;
    // A tempo u, K+uL va dal primo giunto alla palla e I+uM al secondo.
    // Il loro prodotto vettoriale in pianta si annulla al passaggio.
    const kx=da[0]-e[0], kz=da[2]-e[2];
    const lx=dx-E[0]+e[0], lz=dz-E[2]+e[2];
    const ix=h[0]-e[0], iz=h[2]-e[2];
    const mx=H[0]-E[0]-ix, mz=H[2]-E[2]-iz;
    const A=lx*mz-lz*mx, B=kx*mz-kz*mx+lx*iz-lz*ix, C=kx*iz-kz*ix;
    let radici;
    if(Math.abs(A)<1e-10){
      if(Math.abs(B)<1e-10)continue; // nessun attraversamento trasversale
      radici=[-C/B];
    }else{
      const disc=B*B-4*A*C;
      if(disc<0)continue;
      const q=-.5*(B+(B<0?-1:1)*Math.sqrt(disc));
      radici=Math.abs(q)<1e-14 ? [-B/(2*A)] : [q/A,C/q];
    }
    for(const u of radici){
      if(u<0 || u>fino)continue;
      const ax=ix+u*mx, az=iz+u*mz, lunghezza2=ax*ax+az*az;
      if(lunghezza2<1e-10)continue;
      const v=((kx+u*lx)*ax+(kz+u*lz)*az)/lunghezza2;
      if(v<0 || v>1)continue;
      const altezzaMano=interp(prima[tratto.mano].centro[1],dopo[tratto.mano].centro[1],u);
      const altezzaSpalla=interp(prima[tratto.spalla].centro[1],dopo[tratto.spalla].centro[1],u);
      if(altezzaMano-altezzaSpalla<.13)continue;
      const braccio=interp(interp(e[1],E[1],u),interp(h[1],H[1],u),v);
      const y=da[1]+u*dy;
      if(y>=r*.9 && braccio-y>r+dopo[tratto.fine].raggio && braccio-y<.65)return true;
    }
  }
  return latoBraccio.some(lato=>passaSottoMano(da,a,t,lato,fino));
}

export function confermaSottoBraccio(b) {
  const traccia=b.tracciaSottoBraccio;
  if (!traccia || b.kind!=='shot' || b.revisioneTiro!==traccia.revisione ||
      b.toccoPortiere || b.toccoDifesa || b.skipped) {
    b.sottoBraccioConfermato=false;
    b.tracciaSottoBraccio=null;
    return false;
  }
  if (b.sottoBraccioConfermato) return true;
  const da=traccia.punto;
  const t=b.tentativoPortiere;
  // La silhouette appena aggiornata si estende meno di due metri dal torace.
  // Non cercare l'incrocio negli altri passi del volo.
  const torace=t?.sfere?.[2].centro;
  if (torace && t.revisione===traccia.revisione && Math.abs(b.x-torace[0])<2 &&
      Math.abs(b.z-torace[2])<2 && (b.x-da[0])*traccia.dir>0) {
    // Il motore assegna il gol alla frazione in cui il centro attraversa la
    // linea: l'arto può finire dietro la porta nello stesso passo.
    const fino=b.inRete?Math.min(1,(HL*traccia.dir-da[0])/(b.x-da[0])):1;
    b.sottoBraccioConfermato=passaSottoBraccio(da,[b.x,b.y,b.z],t,fino);
  }
  da[0]=b.x; da[1]=b.y; da[2]=b.z;
  return !!b.sottoBraccioConfermato;
}
