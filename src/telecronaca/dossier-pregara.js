// Tutti i contributi provengono da un incontro documentato fra le due
// avversarie. Una stessa gara può avere la voce del risultato e dei marcatori.
// Il primo scambio tiene conto della competizione. Per le rivincite il giro
// resta stabile anche passando dal campionato alla coppa.
function prossimoDialogo(possibili, domande, competizione, ultimo, recenti) {
  const confronti = possibili.filter(s => domande.has(s.id));
  if (!confronti.length) return null;
  confronti.sort((a,b) => a.id.localeCompare(b.id,'it'));
  const generi = [[],[],[]];
  for (const s of confronti) {
    const categoria = s.storia.genere === 'intervista' ? 0 : s.storia.giocatore ? 2 : 1;
    generi[categoria].push(s);
  }
  const ordine = [];
  for (let giro = 0; ordine.length < confronti.length; giro++) {
    for (const gruppo of generi) if (gruppo[giro]) ordine.push(gruppo[giro]);
  }
  // Scambia solo due posti nella sequenza. Due voci sullo stesso incontro
  // restano entrambe raggiungibili, distanziate quando esiste un'altra data.
  for (let i = 1; i < ordine.length; i++) {
    if (ordine[i].storia.data !== ordine[i-1].storia.data) continue;
    let j = i + 1;
    while (j < ordine.length && ordine[j].storia.data === ordine[i-1].storia.data) j++;
    if (j === ordine.length) break;
    [ordine[i],ordine[j]] = [ordine[j],ordine[i]];
  }
  const indice = ordine.findIndex(s => s.id === ultimo);
  if (indice >= 0) return ordine[(indice + 1) % ordine.length];
  const nuove = ordine.filter(s => !recenti.has(s.family));
  const disponibili = nuove.length ? nuove : ordine;
  const interviste = disponibili.filter(s => s.storia.genere === 'intervista');
  const aperture = interviste.length ? interviste : disponibili;
  return aperture.find(s => s.storia.competizione === competizione) || aperture[0];
}

export function dossierPregara(schede, { codici, competizione, recenti = [], variante = 0, domande = new Set(), ultimoDialogo }) {
  const possibili = schede.filter(s => {
    const coppia = s.storia.squadreIncontro || s.storia.squadre;
    return coppia?.length === 2 && codici.every(c => coppia.includes(c));
  });
  const scelte = [], incontri = new Set(), date = new Set(), fonti = new Set(), incipit = new Set();
  const sentite = new Set(recenti);
  const turno = Math.abs(Math.trunc(variante));
  const apertura = prossimoDialogo(possibili, domande, competizione, ultimoDialogo, sentite);
  while (scelte.length < 5) {
    let candidate = possibili.filter(s => !incontri.has(s.family) && !date.has(s.storia.data)
      && (!s.storia.soloInDialogo || !scelte.length && domande.has(s.id)));
    if (!candidate.length) break;
    const preferisci = criterio => {
      const valide = candidate.filter(criterio);
      if (valide.length) candidate = valide;
    };
    if (!scelte.length && apertura) candidate = [apertura];
    preferisci(s => !sentite.has(s.family));
    const precedente = scelte.at(-1)?.storia.giocatore;
    if (precedente) preferisci(s => s.storia.giocatore !== precedente);
    if (scelte.length === 0) preferisci(s => !!s.storia.genere);
    if (scelte.length === 0 && turno % 2 === 0) preferisci(s => s.storia.genere === 'intervista');
    preferisci(s => !fonti.has(s.fonti[0]));
    const vuolePersona = (scelte.length + turno) % 2 === 1;
    preferisci(s => !!s.storia.giocatore === vuolePersona);
    preferisci(s => s.storia.competizione === competizione);
    const attacco = s => s.text.toLocaleLowerCase('it').split(/\s+/).slice(0,3).join(' ');
    preferisci(s => !incipit.has(attacco(s)));
    const scelta = candidate[turno % candidate.length];
    scelte.push(scelta);
    incontri.add(scelta.family);
    date.add(scelta.storia.data);
    fonti.add(scelta.fonti[0]);
    incipit.add(attacco(scelta));
  }
  return scelte;
}
