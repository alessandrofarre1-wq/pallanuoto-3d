import { prestazioniDocumentate } from './precedenti-documentati.js';

// Una riga mancante non equivale a zero reti o parate. Conserviamo anche i
// referti decisi ai rigori, ma non li usiamo nelle somme lette in telecronaca.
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

// Una sola scheda per intervento. L'edizione deve essere udibile anche se il
// cronista passa direttamente dalla presentazione delle squadre a questa cifra.
export function lettureProfili({ teams, competizione, al, nomi, prendi, giaRaccontati }) {
  if (!nomi?.size || teams.length !== 2) return [];
  const letture = [];
  for (const [i, team] of teams.entries()) {
    const squadra = team.codice || team.short;
    const altra = teams[1 - i], avversaria = altra.codice || altra.short;
    for (const giocatore of team.rosa || []) {
      const identity = squadra + ':' + giocatore?.id, nome = nomi.get(identity);
      if (!nome?.url || !(nome.duration > 0) || giaRaccontati.has(identity)) continue;
      for (const profilo of profiloGiocatore({ squadra, giocatore, avversaria, competizione, al })) {
        const aggregati = profilo.contributi.filter(c => c.gare >= 2);
        if (!aggregati.length) continue;
        const edizione = prendi('edizione', profilo.competizione + '-' + profilo.stagione);
        const quando = edizione ? [edizione] : [prendi('competizione', profilo.competizione),
          prendi('stagioneBreve', profilo.stagione.replace(/[–—]/g, '-'))];
        if (quando.some(c => !c)) continue;
        for (const { campo, totale, gare, referti } of aggregati) {
          const variante = campo + '-' + gare;
          // La frase per due gol recita «una rete per partita».
          const distribuzioneEsatta = variante !== 'gol-2' || totale !== 2 || referti.every(r => r.gol === 1);
          const esatta = distribuzioneEsatta && prendi('profiloPrecedenti', variante + '-' + totale);
          const parti = [...quando, nome, ...(esatta ? [esatta] :
            [prendi('profiloPrecedenti', variante), prendi('punteggio', 'secondo', { value: totale })])];
          if (parti.some(c => !c)) continue;
          letture.push({ parti, fatto: { identity, squadra, avversaria, stagione: profilo.stagione,
            competizione: profilo.competizione, campo, totale, gare, referti: referti.map(r => r.id),
            fonte: [...new Set(referti.flatMap(r => r.fonti))],
            testo: (giocatore.nomeIntero || giocatore.nome) + ' · ' + totale + ' ' + campo + ' in ' + gare + ' incontri' } });
        }
      }
    }
  }
  return letture;
}
