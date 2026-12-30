export const CHIAVE_TORNEO = 'pallanuoto-torneo-';
export const CHIAVE_BACHECA = 'pallanuoto-bacheca';

// Basta controllare le chiavi: su un primo avvio la Home nell'HTML è già completa.
export function haSalvataggiHome() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const chiave = localStorage.key(i);
      if (chiave === CHIAVE_BACHECA || chiave?.startsWith(CHIAVE_TORNEO)) return true;
    }
  } catch { /* Il browser può impedire l'accesso alla memoria. */ }
  return false;
}
