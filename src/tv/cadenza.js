// La simulazione e la lettura del pad continuano a ogni RAF. Il televisore
// riceve al massimo un'immagine per intervallo della traccia video.
export const FPS_DIRETTA = 30;
const intervallo = 1000 / FPS_DIRETTA;
let corrente = null;

export function avviaFotogrammiTV(traccia) {
  const diretta = { prossimo: null, richiedi: traccia.requestFrame?.bind(traccia) };
  corrente = diretta;
  return () => { if (corrente === diretta) corrente = null; };
}

export function preparaFotogrammaTV(ora, forza = false) {
  if (!corrente) return true;
  const prossimo = corrente.prossimo;
  // I timestamp di RAF possono oscillare di una frazione di millisecondo.
  if (!forza && prossimo !== null && ora + 1 < prossimo) return false;
  corrente.prossimo = forza || prossimo === null || ora >= prossimo + intervallo
    ? ora + intervallo : prossimo + intervallo;
  return true;
}

export function fotogrammaDisegnatoTV() {
  // Allinea la cattura alla fine del disegno. La cattura periodica del browser
  // resta disponibile anche se requestFrame manca o la traccia viene sospesa.
  if (!corrente?.richiedi) return;
  try { corrente.richiedi(); } catch { corrente.richiedi = null; }
}
