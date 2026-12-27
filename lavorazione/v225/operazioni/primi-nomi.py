from pathlib import Path
p=Path('src/telecronaca/catalogo-partita.js')
s=p.read_text()
if 'const esitiNominativiInVasca' not in s:
    testa=s.index('// Le due rose si alternano')
    s=s[:testa]+"""// Il turno indica quale giocatore di movimento coinvolgere per primo fra i
// titolari convocati. Per i portieri si prende sempre il primo disponibile.
const esitiNominativiInVasca = new Map([
  ['presa_nominale', 0], ['fuori_nominale', 0], ['respinta_nominale', 0],
  ['legno_nominale', 1], ['esclusione_nominale', 2], ['rigore_parato_nominale', 0],
  ['serie_parata_nominale', 0],
]);

"""+s[testa:]
    marker='  return { ricevitori: file(ricezioni)'
    assert s.count(marker)==1
    s=s.replace(marker,"""  const supplementari = [];
  for (const [lettura, turno] of esitiNominativiInVasca) {
    // I rigori di spareggio si preparano con il resto della rosa, dopo le
    // prime azioni disponibili durante i tempi regolamentari.
    if (lettura === 'serie_parata_nominale') continue;
    const perIdentita = new Map(nomi.filter(p => p.delivery === lettura).map(p => [p.subject.id, p.clipId]));
    const movimento = ['fuori_nominale', 'legno_nominale', 'esclusione_nominale'].includes(lettura);
    for (const rosa of squadre.slice(0, 2)) {
      const candidati = rosa.filter(id => perIdentita.has(id) && (!movimento || !parate.has(id)));
      if (candidati.length) supplementari.push(perIdentita.get(candidati[turno % candidati.length]));
    }
  }
  return { supplementari, ricevitori: file(ricezioni)""")
    marker='function alternaRegistrazioni(clips, dettagli, squadreDeiNomi,'
    assert s.count(marker)==1
    s=s.replace(marker,"""function alternaRegistrazioni(clips, dettagli, squadreDeiNomi, priorita, passaggioDiretta) {
  const ordinari = [], nuove = [];
  for (const clip of clips) (esitiNominativiInVasca.has(clip.delivery) ? nuove : ordinari).push(clip);
  const ordine = ordinaRegistrazioni(ordinari, dettagli, squadreDeiNomi, { ...priorita, espulsi: [] }, passaggioDiretta);
  if (!nuove.length) return ordine;
  const perId = new Map(nuove.map(c => [c.phraseId || c.id, c]));
  const pronte = [...new Set(priorita.supplementari)].map(id => perId.get(id)).filter(Boolean);
  const giaPronte = new Set(pronte);
  // Alterna il tipo di esito e la squadra anche nei successivi download.
  const gruppi = new Map();
  for (const clip of nuove) {
    if (giaPronte.has(clip)) continue;
    const squadra = squadreDeiNomi.get(clip.phraseId || clip.id);
    const chiave = squadra + ':' + clip.delivery;
    if (!gruppi.has(chiave)) gruppi.set(chiave, []);
    gruppi.get(chiave).push(clip);
  }
  for (let giro = 0, presenti = true; presenti; giro++) {
    presenti = false;
    for (const gruppo of gruppi.values()) if (gruppo[giro]) {
      pronte.push(gruppo[giro]);
      presenti = true;
    }
  }
  // I primi passaggi, gol e parate conservano esattamente il loro ordine.
  // Dopo i primi 120 entrano gli esiti di entrambe le rose, uno ogni quattro file ordinari.
  const insieme = [];
  let prossimo = 0;
  for (const [i, clip] of ordine.entries()) {
    if (i >= 120 && (i - 120) % 4 === 0 && prossimo < pronte.length) insieme.push(pronte[prossimo++]);
    insieme.push(clip);
  }
  return insieme.concat(pronte.slice(prossimo));
}

function ordinaRegistrazioni(clips, dettagli, squadreDeiNomi,""")
    p.write_text(s)
