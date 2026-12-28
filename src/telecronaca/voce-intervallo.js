// Ogni stacco automatico aspetta solo la battuta già udibile al momento di cambiare
// immagine. Una seconda frase in coda non può prolungare la pausa.
let catturaVoce, voceHighlightInCorso;
const attese = new WeakMap();

export function collegaVoceIntervallo(cattura, highlightInCorso) {
  catturaVoce = cattura;
  voceHighlightInCorso = highlightInCorso;
}

export function attendiFineBattuta(stacco) {
  if (!attese.has(stacco)) attese.set(stacco, catturaVoce?.() ?? null);
  return attese.get(stacco)?.() ?? false;
}

// Il segnale dell’esito precede il timer della regia e la decodifica del suo MP3.
export function attendiVoceHighlight(id) {
  return voceHighlightInCorso?.(id) ?? false;
}
