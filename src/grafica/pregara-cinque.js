import { CAMMINI_REGISTRATI, INCONTRI_REGISTRATI, campionaCammino, campionaIncontro } from './incontro-registrato.js';

// Due passaggi ripresi dalla stessa sponda. Il secondo gruppo si incontra
// qualche metro più avanti. Il taglio avviene quando il primo ha già sfilato.
const incontri = [
  { tipo:'alto', indice:3, x:-3, z:13.8 },
  { tipo:'basso', indice:5, x:3, z:13.8 },
];
export const DURATA_SALUTI = 4;
const taglio = () => INCONTRI_REGISTRATI.alto.durata;
export function quadroSaluto(progresso) {
  const t = progresso * DURATA_SALUTI;
  const secondo = t >= taglio();
  const incontro = incontri[Number(secondo)];
  const tempo = t - (secondo ? taglio() : 0);
  return { ...incontro, progresso:Math.min(1, tempo / INCONTRI_REGISTRATI[incontro.tipo].durata) };
}

// Calcola la traslazione dai metri percorsi dal tallone nella registrazione.
// Il punto fisso dell'ancoraggio può essere l'ingresso, il taglio o l'uscita.
export function camminaSulBordo(p, x, z, direzione, secondi) {
  const variante = (p.i+p.team.idx) % CAMMINI_REGISTRATI.length;
  const fase = (p.i*.381+p.team.idx*.243) % CAMMINI_REGISTRATI[variante].durata;
  const inizio = campionaCammino(variante, fase);
  const s = campionaCammino(variante, fase+secondi);
  p.registrazione = s;
  p.rotazioneIncontro = direzione < 0 ? Math.PI : 0;
  p.x = x + direzione*(s.x-inizio.x);
  p.z = z + direzione*(s.z-inizio.z);
  p.fx = direzione*s.fx;
  p.fz = direzione*s.fz;
  p.gesto = 'cammina';
}

export function passoDelSaluto(p, progresso) {
  const tempo = progresso * DURATA_SALUTI;
  const direzione = p.team.dir;
  const incontro = incontri.find(c => c.indice === p.i);
  p.gesto = 'cammina';
  p.fx = direzione;
  p.fz = 0;
  if (incontro) {
    const { tipo, x, z } = incontro;
    // Chi arriva dalla metà sinistra continua verso destra anche dopo il taglio.
    const attore = Number(tipo === 'alto' ? direzione > 0 : direzione < 0);
    const t = tempo - (tipo === 'basso' ? taglio() : 0);
    const durata = INCONTRI_REGISTRATI[tipo].durata;
    // L'ultima frazione di fotogramma completa la seconda inquadratura.
    const locale = Math.max(0, Math.min(durata, t));
    const campione = campionaIncontro(tipo, attore, locale);
    p.x = x + campione.x;
    p.z = z + campione.z;
    if (t >= 0 && (t < durata || tipo === 'basso')) {
      p.registrazione = campione;
      p.fx = campione.fx;
      p.fz = campione.fz;
      return;
    }
    camminaSulBordo(p, p.x, p.z, direzione, t-locale);
  } else {
    // Atleti che hanno già incrociato le squadre e compagni in arrivo.
    // L'intervallo tra i due gruppi lascia visibili le mani in primo piano.
    const ordine = p.i - Number(p.i>3) - Number(p.i>5);
    const passati = ordine % 2 === 0;
    const posto = Math.floor(ordine/2);
    const x = direzione*(passati ? 1 : -1)*(8+posto*1.14);
    const z = 13.8-direzione*(.49+.08*Math.sin(p.i*1.9));
    camminaSulBordo(p, x, z, direzione, tempo-2);
  }
}
