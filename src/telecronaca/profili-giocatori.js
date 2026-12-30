import { prestazioniDocumentate } from './precedenti-documentati.js';

// Una riga mancante non equivale a zero reti o parate. Conserviamo anche i
// referti decisi ai rigori, ma non li usiamo nelle statistiche sui confronti diretti.
export function profiloGiocatore({ squadra, giocatore, avversaria, stagione, competizione, al } = {}) {
  const id = giocatore?.id;
  if (!squadra || !id || giocatore.senzaNome) return [];
  const nome = giocatore.nomeIntero || giocatore.nomeCompleto || '';
  const { referti } = prestazioniDocumentate(squadra, id, stagione, al, avversaria, nome, { competizione, tutteLeStagioni: true });
  const edizioni = new Map();
  for (const r of referti) {
    const chiave = [r.avversaria, r.stagione, r.competizione].join('/');
    if (!edizioni.has(chiave)) edizioni.set(chiave, { squadra, identity: squadra + ':' + id, avversaria: r.avversaria,
      stagione: r.stagione, competizione: r.competizione, referti: [], contributi: [] });
    edizioni.get(chiave).referti.push(r);
  }
  for (const gruppo of edizioni.values()) {
    for (const campo of ['gol', 'parate']) {
      const righe = gruppo.referti.filter(r => !r.serieRigori && Number.isSafeInteger(r[campo]) && r[campo] >= 0);
      if (righe.length) gruppo.contributi.push({ campo, gare: righe.length,
        totale: righe.reduce((n, r) => n + r[campo], 0), referti: righe });
    }
  }
  return [...edizioni.values()];
}
