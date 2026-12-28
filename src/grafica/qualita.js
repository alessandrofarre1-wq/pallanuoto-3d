const LIVELLI = ['fluida', 'bilanciata', 'alta'];
const CHIAVE = 'pallanuoto-qualita';

export function creaQualitaAdattiva(massimo, memoria, latoTV = 0) {
  let preferenza = 'auto';
  try {
    const salvata = memoria?.getItem(CHIAVE);
    if (LIVELLI.includes(salvata)) preferenza = salvata;
  } catch { /* Il gioco funziona anche senza memoria locale. */ }

  // Un televisore può esporre 3840 × 2160 pixel CSS anche se il browser
  // riesce a disegnare la vasca solo a 720p. In Auto sale dal primo quadro
  // quando c'è margine. Il menu e il tabellone conservano la risoluzione CSS.
  const minimo = Math.min(massimo, 1, latoTV > 0 ? 540 / latoTV : 1);
  const iniziale = latoTV > 0 && preferenza === 'auto' ? Math.min(massimo, 720 / latoTV) : massimo;
  const passoDpr = latoTV > 0 ? Math.min(.125, 180 / latoTV) : .125;
  let livello = preferenza === 'auto' ? 'bilanciata' : preferenza;
  let richiesto = livello;
  let tempo = 0, fotogrammi = 0, lenti = 0, finestreLente = 0, stabili = 0;
  function reset() {
    tempo = fotogrammi = lenti = finestreLente = stabili = 0;
  }

  function imposta(valore) {
    if (valore !== 'auto' && !LIVELLI.includes(valore)) return;
    if (valore === preferenza) return;
    preferenza = valore;
    if (valore !== 'auto') livello = valore;
    richiesto = livello;
    reset();
    try { memoria?.setItem(CHIAVE, valore); } catch { /* La scelta vale per questa sessione. */ }
  }

  function proponi(passo) {
    if (preferenza !== 'auto') return;
    const indice = LIVELLI.indexOf(livello);
    // Se il carico si è invertito prima del fischio, scarta la richiesta precedente.
    if ((LIVELLI.indexOf(richiesto) - indice) * passo < 0) richiesto = livello;
    else richiesto = LIVELLI[Math.max(0, Math.min(LIVELLI.length - 1, indice + passo))];
  }

  // La risoluzione può adattarsi in diretta. Acqua e tribuna cambiano assetto solo a gioco fermo.
  function aggiorna(ms, attiva, dpr, giocoFermo = false) {
    if (giocoFermo && livello !== richiesto) {
      livello = richiesto;
      reset();
    }
    if (!attiva || !Number.isFinite(ms) || ms <= 0 || ms > 1000) {
      reset();
      return dpr;
    }
    tempo += ms;
    fotogrammi++;
    if (ms > 22) lenti++;
    if (tempo < 1000) return dpr;

    const lento = tempo / fotogrammi > 19 || lenti / fotogrammi > 0.1;
    const stabile = tempo / fotogrammi < 17.5 && lenti / fotogrammi < 0.02;
    finestreLente = lento ? finestreLente + 1 : 0;
    stabili = stabile ? stabili + tempo : 0;
    tempo = fotogrammi = lenti = 0;
    if (finestreLente >= 2) {
      proponi(-1);
      finestreLente = 0;
      return Math.max(minimo, dpr - passoDpr);
    }
    // Prima recupera nitidezza. Per arricchire lo sfondo serve un margine più duraturo.
    if (stabili >= 12000) {
      if (LIVELLI.indexOf(richiesto) < LIVELLI.indexOf(livello)) richiesto = livello;
      if (dpr < massimo) {
        stabili = 0;
        return Math.min(massimo, dpr + passoDpr);
      }
    }
    if (stabili >= 20000) {
      proponi(1);
      stabili = 0;
    }
    return dpr;
  }

  return { aggiorna, reset, imposta, massimo, iniziale,
    get livello() { return livello; },
    get richiesto() { return richiesto; },
    get preferenza() { return preferenza; },
  };
}

const schermo = globalThis.window;
export const schermoTouch = !!schermo && ('ontouchstart' in schermo || schermo.navigator?.maxTouchPoints > 0);
const tvLocale = schermo && schermo.parent !== schermo && new URLSearchParams(schermo.location?.search).get('schermo') === 'tv';
const latoTV = tvLocale ? Math.min(schermo.innerWidth, schermo.innerHeight) : 0;
const massimo = Math.min(schermo?.devicePixelRatio || 1, schermoTouch ? 1.5 : 2, latoTV > 0 ? 2160 / latoTV : Infinity);
let memoria;
try { memoria = globalThis.localStorage; } catch { /* Browser con archivio disabilitato. */ }
export const qualitaVisiva = creaQualitaAdattiva(massimo, memoria, latoTV);
export const impostaQualita = qualitaVisiva.imposta;
export const preferenzaQualita = () => qualitaVisiva.preferenza;
