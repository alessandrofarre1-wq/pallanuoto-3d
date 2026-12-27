// I segnali contengono le stesse identità del motore. UI e voce sono separate dalla simulazione.
// Il loader di motore-node legge questo modulo al posto di src/cronaca.js e src/menu.js.
import { game } from './stato.js';
export const ascoltatori = [];
export function annuncia(tipo, titolo, opzioni = {}) {
  const { p = null, squadra = p?.team || null, dettaglio = '', extra = null } = opzioni;
  for (const ascoltatore of ascoltatori) ascoltatore(tipo, titolo, { tipo, titolo, p, squadra, dettaglio, extra });
}
export function endMatch() { game.state = 'over'; }
export const apriMenuTempi = () => false;
