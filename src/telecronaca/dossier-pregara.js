// Tutti i contributi provengono da un incontro documentato fra le due
// avversarie. Una stessa gara può avere la voce del risultato e dei marcatori.
export function dossierPregara(schede, { codici, competizione, recenti = [], variante = 0 }) {
  const possibili = schede.filter(s => {
    const coppia = s.storia.squadreIncontro || s.storia.squadre;
    return coppia?.length === 2 && codici.every(c => coppia.includes(c));
  });
  const scelte = [], incontri = new Set(), fonti = new Set(), incipit = new Set();
  const sentite = new Set(recenti);
  const turno = Math.abs(Math.trunc(variante));
  while (scelte.length < 5) {
    let candidate = possibili.filter(s => !incontri.has(s.family));
    if (!candidate.length) break;
    const preferisci = criterio => {
      const valide = candidate.filter(criterio);
      if (valide.length) candidate = valide;
    };
    preferisci(s => !sentite.has(s.family));
    preferisci(s => !fonti.has(s.fonti[0]));
    const vuolePersona = (scelte.length + turno) % 2 === 1;
    preferisci(s => !!s.storia.giocatore === vuolePersona);
    preferisci(s => s.storia.competizione === competizione);
    const attacco = s => s.text.toLocaleLowerCase('it').split(/\s+/).slice(0,3).join(' ');
    preferisci(s => !incipit.has(attacco(s)));
    const scelta = candidate[turno % candidate.length];
    scelte.push(scelta);
    incontri.add(scelta.family);
    fonti.add(scelta.fonti[0]);
    incipit.add(attacco(scelta));
  }
  return scelte;
}
