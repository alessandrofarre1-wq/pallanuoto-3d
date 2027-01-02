const LIVELLI = ['fluida', 'bilanciata', 'alta'];
const CHIAVE = 'pallanuoto-qualita';
// v2.99. Ale, 2/1, sul suo iPhone: «all'inizio la partita è a 60 fps e poi già dal cambio campo passa a 30»; «appena metto in pausa il gioco
// e lo riapro torna a 60 fps ma dopo poco torna a 30». Era l'Automatica: dopo 20 secondi fluidi chiedeva il livello più ricco e lo metteva al
// primo fischio; se quel livello era troppo per il telefono si andava a 30 fino al fischio dopo, si tornava giù, e dopo altri 20 secondi si
// ricominciava. Sul telefono il tempo di un'immagine va a scatti (16,7 o 33 millesimi): da 60 immagini al secondo non si vede quanto margine c'è.
// Ora un livello che si è rivelato pesante non si riprova prima di «prima» secondi di gioco (il doppio a ogni volta, fino a «massimo»); se il
// gioco rallenta entro «prova» secondi da una salita si torna indietro subito, senza togliere nitidezza; e chi è lento da «subito» secondi
// di fila non aspetta più il fischio per scendere.
export const RIPROVA = Object.freeze({ prima:600, massimo:2400, prova:10, subito:4 });

export function creaQualitaAdattiva(massimo, memoria) {
  let preferenza = 'auto';
  try {
    const salvata = memoria?.getItem(CHIAVE);
    if (LIVELLI.includes(salvata)) preferenza = salvata;
  } catch { /* Il gioco funziona anche senza memoria locale. */ }

  let livello = preferenza === 'auto' ? 'bilanciata' : preferenza;
  let richiesto = livello;
  let tempo = 0, fotogrammi = 0, lenti = 0, finestreLente = 0, stabili = 0;
  // orologio: secondi di gioco misurati; salita: quando si è saliti di livello l'ultima volta; lentezza: secondi lenti di fila;
  // divieto: fino a quando un livello non si riprova; attesa: quanto dura il prossimo divieto
  let orologio = 0, salita = -1, lentezza = 0, attesa = RIPROVA.prima, forzato = null;
  const divieto = {};
  function reset() {
    tempo = fotogrammi = lenti = finestreLente = stabili = lentezza = 0;
  }
  function vieta(quale) {
    divieto[quale] = orologio + attesa;
    attesa = Math.min(RIPROVA.massimo, attesa * 2);
  }
  // Lascia subito il livello che pesa troppo, anche a gioco in corso.
  function scendi() {
    const indice = LIVELLI.indexOf(livello);
    if (preferenza !== 'auto' || indice <= 0) return false;
    vieta(livello);
    livello = richiesto = LIVELLI[indice - 1];
    salita = -1;
    reset();
    return true;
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
      const su = LIVELLI.indexOf(richiesto) > LIVELLI.indexOf(livello);
      if (!su) vieta(livello);
      livello = richiesto;
      salita = su ? orologio : -1;
      reset();
    }
    if (!attiva || !Number.isFinite(ms) || ms <= 0 || ms > 1000) {
      reset();
      return dpr;
    }
    tempo += ms;
    orologio += ms / 1000;
    fotogrammi++;
    if (ms > 22) lenti++;
    if (tempo < 1000) return dpr;

    const lento = tempo / fotogrammi > 19 || lenti / fotogrammi > 0.1;
    const stabile = tempo / fotogrammi < 17.5 && lenti / fotogrammi < 0.02;
    finestreLente = lento ? finestreLente + 1 : 0;
    lentezza = lento ? lentezza + 1 : 0;
    stabili = stabile ? stabili + tempo : 0;
    tempo = fotogrammi = lenti = 0;
    // Appena salito e già lento: è il livello nuovo. Si torna indietro subito e la nitidezza resta.
    if (lentezza >= 2 && salita >= 0 && orologio - salita < RIPROVA.prova && scendi()) return dpr;
    // Lento da troppo, con il livello più basso già chiesto: non si aspetta il fischio.
    if (lentezza >= RIPROVA.subito && LIVELLI.indexOf(richiesto) < LIVELLI.indexOf(livello) && scendi()) return dpr;
    if (finestreLente >= 2) {
      proponi(-1);
      finestreLente = 0;
      return Math.max(Math.min(massimo,1), dpr - .125);
    }
    // Prima recupera nitidezza. Per arricchire lo sfondo serve un margine più duraturo.
    if (stabili >= 12000) {
      if (LIVELLI.indexOf(richiesto) < LIVELLI.indexOf(livello)) richiesto = livello;
      if (dpr < massimo) {
        stabili = 0;
        return Math.min(massimo, dpr + .125);
      }
    }
    if (stabili >= 20000) {
      const sopra = LIVELLI[LIVELLI.indexOf(livello) + 1];
      if (!(orologio < divieto[sopra])) proponi(1);
      stabili = 0;
    }
    return dpr;
  }

  // Solo per la prova dei tempi (prova-tempi.js): disegna con un altro livello senza cambiare né salvare la scelta. null = come prima.
  function prova(valore) { forzato = LIVELLI.includes(valore) ? valore : null; }

  return { aggiorna, reset, imposta, prova, massimo, iniziale:massimo,
    get livello() { return forzato || livello; },
    // i livelli che si sono rivelati pesanti e non si riprovano ancora (lo mostra il contatore ?fps)
    get pesanti() { return LIVELLI.filter(l => orologio < divieto[l]); },
    get richiesto() { return richiesto; },
    get preferenza() { return preferenza; },
  };
}

const schermo = globalThis.window;
export const schermoTouch = !!schermo && ('ontouchstart' in schermo || schermo.navigator?.maxTouchPoints > 0);
const massimo = Math.min(schermo?.devicePixelRatio || 1, schermoTouch ? 1.5 : 2);
let memoria;
try { memoria = globalThis.localStorage; } catch { /* Browser con archivio disabilitato. */ }
export const qualitaVisiva = creaQualitaAdattiva(massimo, memoria);
export const impostaQualita = qualitaVisiva.imposta;
export const preferenzaQualita = () => qualitaVisiva.preferenza;
