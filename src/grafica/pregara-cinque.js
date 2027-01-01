import { CAMMINI_REGISTRATI, INCONTRI_REGISTRATI, campionaCammino, campionaIncontro } from './incontro-registrato.js';

import { FASI_PREGARA } from '../pregara-tempi.js';

export const DURATA_SALUTI = FASI_PREGARA.find(f => f.fase==='cinque').durata;
const zBordo = 13.8;
// Fotogrammi a 60 Hz dei due cicli CMU con la stessa gamba in appoggio.
// Per ogni attore e camminata si sceglie la coppia [entrata, uscita] che
// avvicina le rotazioni di cosce, tibie e piedi al bordo e 140 ms dentro la presa.
const raccordiPiedi={
  alto:[[[59,18],[28,52]],[[4,44],[36,9]]],
  basso:[[[7,57],[39,24]],[[55,44],[25,14]]],
};
const primiPiani = [{ tipo:'alto', indice:2, da:0, fino:2.41 }, { tipo:'basso', indice:3, da:2.41, fino:3.72 }];
const campoLargo = { tipo:'fila', da:3.72, fino:DURATA_SALUTI };
const dolce = t => { const u=Math.max(0, Math.min(1,t)); return u*u*(3-2*u); };

export function quadroSaluto(progresso) {
  const t = progresso*DURATA_SALUTI;
  const quadro = primiPiani.find(p => t < p.fino) || campoLargo;
  return { ...quadro, x:0, z:zBordo, progresso:(t-quadro.da)/(quadro.fino-quadro.da) };
}

// La traslazione segue il tallone registrato. Il tempo può essere negativo:
// in quel caso il giocatore sta ancora arrivando al punto di ancoraggio.
export function camminaSulBordo(p, x, z, direzione, secondi, incontro) {
  const variante = (p.i+p.team.idx) % CAMMINI_REGISTRATI.length;
  const clip = CAMMINI_REGISTRATI[variante];
  const velocita=incontro?1.30:1.28+.014*Math.sin(p.i*2.4+p.team.idx);
  const ritmo=velocita*clip.durata/clip.distanza;
  const fase = incontro ? raccordiPiedi[incontro.tipo][incontro.attore][variante][Number(incontro.tempo>0)]/60
    : (p.i*.381+p.team.idx*.243) % clip.durata;
  const inizio = campionaCammino(variante, fase);
  const s = campionaCammino(variante, fase+secondi*ritmo);
  s.saluto=!!incontro;
  p.registrazione = s;
  p.rotazioneIncontro = direzione < 0 ? Math.PI : 0;
  p.x = x + direzione*(s.x-inizio.x);
  p.z = z + direzione*(s.z-inizio.z);
  p.fx = direzione*s.fx;
  p.fz = direzione*s.fz;
  p.gesto = 'cammina';
}

export function passoDelSaluto(p, progresso) {
  const verso=p.team.dir, alto=p.i%2===0, tipo=alto?'alto':'basso';
  const attore=Number(alto ? verso>0 : verso<0);
  const { durata,contatto }=INCONTRI_REGISTRATI[tipo];
  // Le file avanzano sullo stesso tratto di sponda. Mentre una coppia
  // si tocca, si vede già la mano della successiva e la precedente sfila.
  const incontro=1.70+(p.i-2)*1.40+.085*Math.sin((p.i-2)*Math.PI/2);
  const t=progresso*DURATA_SALUTI-incontro+contatto;
  const bordo=t<durata/2?0:durata;
  const raccordo=1-dolce(Math.abs(t-bordo)/.30);
  const fuori=t<=0||t>=durata;
  if(fuori || raccordo>0){
    const ancora=campionaIncontro(tipo,attore,bordo);
    camminaSulBordo(p,ancora.x,zBordo+ancora.z,verso,t-bordo,ancora);
    if(fuori)p.z-=verso*.12*dolce(Math.abs(t-bordo)/.75);
    if(fuori)return;
  }
  const s=campionaIncontro(tipo,attore,t);
  s.saluto=true;
  if(raccordo>0){
    s.cammino=p.registrazione;s.pesoCammino=raccordo;s.yawCammino=p.rotazioneIncontro;
    s.x+=(p.x-s.x)*raccordo;s.z+=(p.z-zBordo-s.z)*raccordo;
    s.y+=(s.cammino.y-s.y)*raccordo;
    s.fx+=(p.fx-s.fx)*raccordo;s.fz+=(p.fz-s.fz)*raccordo;
  }
  p.x=s.x;p.z=zBordo+s.z;p.fx=s.fx;p.fz=s.fz;
  p.registrazione=s;p.rotazioneIncontro=0;p.gesto='cinque';
  // Nel cinque alto chi attende offre il palmo mentre i piedi continuano
  // la falcata. Prima che le mani si tocchino tornano sul tempo comune CMU.
  const anticipo=alto&&attore===1 ? .23*dolce((t-.12)/.28)*(1-dolce((t-.52)/.29)) : 0;
  if(anticipo>0)s.braccioPronto=campionaIncontro(tipo,attore,t+anticipo);
  const partner=campionaIncontro(tipo,1-attore,t);
  const peso=dolce(t/.48)*(1-dolce((t-contatto-.06)/.43));
  s.sguardo=peso>0 ? { x:partner.x-p.x, z:zBordo+partner.z-p.z, peso } : null;
}
