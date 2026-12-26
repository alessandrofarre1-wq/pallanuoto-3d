import curazione from './dati/curazione-v124.js';
import { topicForPhrase } from './argomenti.js';

// La valutazione e fatta sulle registrazioni, fuori dalla partita. Nessuna
// classificazione della prosa al runtime e nessuna modifica alle sue guardie.
const perId = new Map();
for (const { ids, ...metadata } of curazione) {
  for (const id of ids) {
    if (perId.has(id)) throw new Error('Curazione editoriale duplicata: ' + id);
    perId.set(id, Object.freeze(metadata));
  }
}

export function metadatiEditoriali(phrase) {
  const metadata = perId.get(phrase?.id) || phrase?.curazione || {
    matchEligible: typeof phrase?.id === 'string' && phrase?.speaker === 'play_by_play',
    editorialTier: phrase?.speaker === 'analyst' ? 'archive' : 'reserve',
    editorialValue: 0,
    editorialKind: phrase?.kind === 'player_name' ? 'name' : 'action',
    editorialReason: 'registrazione-non-curata',
  };
  return {
    ...metadata,
    // Un'esclusione gia presente non puo essere riabilitata dalla curazione.
    matchEligible: metadata.matchEligible && phrase?.matchEligible !== false,
    semanticGroup: metadata.semanticGroup || phrase?.semanticGroup || topicForPhrase(phrase),
  };
}

// Restituisce copie annotate: cataloghi, MP3 e manifest storici restano interi.
// L'assenza di una clip utile non rende vero un fatto e non genera nuovo audio.
export function applicaCurazione(phrases = []) {
  return phrases.flatMap(phrase => {
    const metadata = metadatiEditoriali(phrase);
    return metadata.matchEligible ? [{ ...phrase, ...metadata }] : [];
  });
}
