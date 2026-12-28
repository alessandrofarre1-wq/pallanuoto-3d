import archivio from './dati/precedenti-documentati.json' with {type:'json'};

function dataValida(al) {
  if (typeof al !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(al)) return false;
  const data = new Date(al + 'T00:00:00Z');
  return Number.isFinite(data.getTime()) && data.toISOString().slice(0,10) === al;
}
function chiave(a,b) { return a < b ? a+'/'+b : b+'/'+a; }
const perCoppia = new Map();
for (const gara of archivio) {
  const coppia = chiave(gara.casa,gara.ospite);
  if (!perCoppia.has(coppia)) perCoppia.set(coppia,[]);
  perCoppia.get(coppia).push(gara);
}
for (const gare of perCoppia.values()) gare.sort((a,b) => b.data.localeCompare(a.data) || a.id.localeCompare(b.id));

// Anche invertendo casa e trasferta il risultato conserva l'ordine del referto.
// Escludiamo l'intera giornata corrente: il calendario del gioco non ha l'ora.
export function precedentiDocumentati(codici, al) {
  if (!Array.isArray(codici) || codici.length !== 2 || codici[0] === codici[1] || !dataValida(al)) return [];
  return (perCoppia.get(chiave(...codici)) || []).filter(gara => gara.data < al && (!gara.pubblicato || gara.pubblicato < al));
}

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

// Considera soltanto prestazioni con identità riconosciuta nel referto. Una
// partita priva di statistiche individuali non vale come partita senza gol.
export function prestazioniDocumentate(squadra, id, stagione, al, avversaria, nomeAtteso) {
  const referti = [];
  if (squadra && id && stagione && dataValida(al)) {
    const gare = avversaria ? precedentiDocumentati([squadra,avversaria],al) : archivio;
    for (const gara of gare) {
      if (gara.stagione !== stagione || gara.data >= al || gara.pubblicato >= al) continue;
      if (gara.casa !== squadra && gara.ospite !== squadra) continue;
      const suo = p => p.squadra === squadra && p.id === id &&
        (nomeAtteso === undefined || identitaDaReferto({id,nomeIntero:nomeAtteso},p));
      const g = gara.marcatori?.find(suo), p = gara.portieri?.find(suo);
      if (g || p) referti.push({
        id: gara.id, data: gara.data, nome: (g || p).nome, competizione: gara.competizione, fonti: gara.fonti,
        avversaria: gara.casa === squadra ? gara.ospite : gara.casa,
        ...(g && {gol:g.gol}), ...(p && {parate:p.parate, tiriInPorta:p.tiriInPorta})
      });
    }
  }
  referti.sort((a,b) => b.data.localeCompare(a.data) || a.id.localeCompare(b.id));
  return {squadra, id, stagione, referti,
    golDocumentati: referti.reduce((totale,r) => totale + (r.gol || 0),0),
    parateDocumentate: referti.reduce((totale,r) => totale + (r.parate || 0),0)};
}
