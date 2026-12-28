function nomeCanonico(nome) {
  return typeof nome === 'string' ? nome.normalize('NFKD').toLowerCase()
    .replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim() : '';
}

// Gli id club-* derivano dall'ordine della rosa di club: in un salvataggio
// precedente lo stesso posto può essere stato occupato da un altro atleta.
export function identitaDaReferto(giocatore, riga) {
  const id = giocatore?.identity || giocatore?.id;
  if (typeof id !== 'string' || !id || id !== riga?.id || giocatore.senzaNome) return false;
  if (!id.startsWith('club-')) return true;
  const atteso = nomeCanonico(riga.nome);
  return !!atteso && [giocatore.nomeIntero,giocatore.nomeCompleto].some(n => nomeCanonico(n) === atteso);
}
