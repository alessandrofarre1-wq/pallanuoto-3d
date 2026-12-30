// Il servizio resta sullo stesso confronto fino all'ultima battuta. Se la rosa
// non permette nessuna delle prese di studio, cerchiamo una cronaca autonoma.
export function dossierPregara(schede, { codici, competizione, recenti = [], ultimoDialogo }) {
  const possibili = schede.filter(s => {
    const coppia = s.storia.squadreIncontro || s.storia.squadre;
    return !s.storia.soloInDialogo && coppia?.length === 2 && codici.every(c => coppia.includes(c));
  });
  const servizi = possibili.filter(s => s.clip?.phase === 'servizio');
  const gruppo = servizi.length ? servizi : possibili;
  if (!gruppo.length) return null;
  const priorita = {duello:0, intervista:1, tattica:2, cronaca:3};
  const ordine = gruppo.slice().sort((a,b) => (priorita[a.storia.genere] ?? 4) - (priorita[b.storia.genere] ?? 4)
    || b.storia.data.localeCompare(a.storia.data) || a.id.localeCompare(b.id,'it'));
  // Durante le rivincite alterniamo anche i precedenti: due contributi della
  // stessa finale cedono il secondo posto a una gara diversa, se disponibile.
  for (let i=1;i<ordine.length;i++) {
    const data = ordine[i-1].storia.data;
    if (ordine[i].storia.data !== data) continue;
    const j = ordine.findIndex((s,k) => k>i && s.storia.data !== data);
    if (j<0) break;
    [ordine[i],ordine[j]] = [ordine[j],ordine[i]];
  }
  const indice = ordine.findIndex(s => s.id === ultimoDialogo);
  if (indice >= 0) return ordine[(indice+1) % ordine.length];

  const sentite = new Set(recenti);
  const nuove = ordine.filter(s => !sentite.has(s.family));
  const aperture = nuove.length ? nuove : ordine;
  const genere = aperture[0].storia.genere;
  return aperture.find(s => s.storia.genere === genere && s.storia.competizione === competizione) || aperture[0];
}
