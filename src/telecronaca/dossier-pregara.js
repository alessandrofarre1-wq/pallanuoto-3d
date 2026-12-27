// Costruisce un ordine di argomenti per la trasmissione. Le schede in ingresso
// appartengono già alle due rose, alla loro epoca e alla data della partita.
export function dossierPregara(schede, { codici, competizione, recenti = [], variante = 0 }) {
  const scelte = [], giocate = new Set(), fonti = new Set(), sentite = new Set(recenti);
  const attacchi = new Set();
  const incipit = s => s.text.toLocaleLowerCase('it').match(/[\p{L}]+/gu)?.slice(0, 3).join(' ');
  function scegli(condizione, preferenza = () => false) {
    let candidate = schede.filter(s => !giocate.has(s.family) && condizione(s));
    if (!candidate.length) return null;
    const preferisci = confronto => {
      const prime = candidate.filter(confronto);
      if (prime.length) candidate = prime;
    };
    preferisci(s => !sentite.has(s.family));
    preferisci(preferenza);
    preferisci(s => !attacchi.has(incipit(s)));
    // Una partita può offrire molti dati. Cambia fonte prima di tornare sullo
    // stesso referto con un altro marcatore o il parziale di un altro tempo.
    preferisci(s => !fonti.has(s.fonti[0]));
    const i = Math.abs(Math.trunc(variante)) % candidate.length, storia = candidate[i];
    scelte.push(storia);
    giocate.add(storia.family);
    fonti.add(storia.fonti[0]);
    attacchi.add(incipit(storia));
    return storia;
  }
  const entrambi = s => s.storia.squadre.length === 2;
  const propria = (s, c) => s.storia.squadre.length === 1 && s.storia.squadre[0] === c;
  const dato = s => s.id.startsWith('storico_dossier_');
  const primo = codici[Math.abs(Math.trunc(variante)) % 2], secondo = codici.find(c => c !== primo);
  // A rotazione si parte dal confronto diretto oppure dalla storia di uno
  // dei club. Le squadre con pochi precedenti hanno lo stesso spazio in voce.
  if (variante % 3 !== 2) scegli(entrambi, s => s.storia.competizione === competizione);
  for (const c of [primo, secondo]) {
    scegli(s => propria(s, c), s => variante % 3 === 0 ? dato(s) : !!s.storia.giocatore);
  }
  scegli(s => !!s.storia.giocatore, s => dato(s));
  if (!scelte.some(entrambi)) scegli(entrambi);
  for (const c of [secondo, primo]) scegli(s => propria(s, c), s => s.storia.competizione === competizione);
  return scelte;
}
