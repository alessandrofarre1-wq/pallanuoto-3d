import dati from './squadre.json';
import CLUB from './club.json';
import { LEGGENDE } from './leggende.js';

// Le schede usate per nomi e colori si possono consultare prima di caricare le rose.
export const squadre = dati.squadre;
const schedeClub = new Map([...CLUB.club, ...LEGGENDE].map(c => [c.codice, {
  codice: c.codice, nome: c.nome, forza: c.forza, club: true, citta: c.citta,
  nazione: c.nazione, piscina: c.piscina, coloriBandiera: c.colori,
  costume: c.colori[0].toUpperCase() === '#FFFFFF' ? c.colori[1] : c.colori[0],
  competizioni: c.competizioni,
}]));
export const squadra = codice => squadre.find(s => s.codice === codice) || schedeClub.get(codice);
