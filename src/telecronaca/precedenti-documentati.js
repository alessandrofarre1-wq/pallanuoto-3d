import { identitaDaReferto } from './identita-referto.js';
import archivio from './dati/precedenti-documentati.json' with {type:'json'};
export { identitaDaReferto };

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

// Costruito soltanto alla prima richiesta di statistiche. Le voci puntano al
// referto e alle sue righe originali, condivisi con l'indice degli incontri.
let perGiocatore;
function righeGiocatore(squadra, id) {
  if (!perGiocatore) {
    perGiocatore = new Map();
    const cronologiche = archivio.slice().sort((a,b) => b.data.localeCompare(a.data) || a.id.localeCompare(b.id));
    for (const gara of cronologiche) {
      for (const campo of ['marcatori', 'portieri']) {
        for (const riga of gara[campo] || []) {
          if (!riga.id) continue;
          const chiave = riga.squadra + ':' + riga.id;
          if (!perGiocatore.has(chiave)) perGiocatore.set(chiave, []);
          const righe = perGiocatore.get(chiave);
          let voce = righe.at(-1);
          if (voce?.gara !== gara) { voce = { gara }; righe.push(voce); }
          voce[campo] ??= riga;
        }
      }
    }
  }
  return perGiocatore.get(squadra + ':' + id) || [];
}

// Una partita priva di statistiche individuali non vale come partita senza gol.
// La consultazione con tutteLeStagioni serve ai profili: ogni riga conserva
// edizione e avversaria, in modo da poter formare somme distinte.
export function prestazioniDocumentate(squadra, id, stagione, al, avversaria, nomeAtteso, opzioni = {}) {
  const referti = [];
  if (squadra && id && (stagione || opzioni.tutteLeStagioni) && dataValida(al)) {
    const coincide = r => r && (nomeAtteso === undefined || identitaDaReferto({id, nomeIntero:nomeAtteso}, r));
    for (const { gara, marcatori, portieri } of righeGiocatore(squadra, id)) {
      if (gara.data >= al || gara.pubblicato >= al || stagione && gara.stagione !== stagione
          || opzioni.competizione && gara.competizione !== opzioni.competizione) continue;
      const altra = gara.casa === squadra ? gara.ospite : gara.casa;
      if (avversaria && altra !== avversaria) continue;
      const g = coincide(marcatori) && marcatori, p = coincide(portieri) && portieri;
      if (g || p) referti.push({
        id: gara.id, data: gara.data, nome: (g || p).nome, competizione: gara.competizione, fonti: gara.fonti,
        avversaria: altra, stagione: gara.stagione, serieRigori: gara.rigoriCasa != null || gara.rigoriOspite != null,
        ...(g && {gol:g.gol}), ...(p && {parate:p.parate, tiriInPorta:p.tiriInPorta})
      });
    }
  }
  if (opzioni.tutteLeStagioni && !stagione) return {squadra, id, referti};
  return {squadra, id, stagione, referti,
    golDocumentati: referti.reduce((totale,r) => totale + (r.gol || 0),0),
    parateDocumentate: referti.reduce((totale,r) => totale + (r.parate || 0),0)};
}
