// Il film usa il tempo reale. Il primo countdown resta già schierato e fermo
// finché il gioco riprende, anche saltando mentre si carica la scena.
export const FASI_PREGARA = Object.freeze([
  ['tribuna', 6], ['ingresso', 5], ['secco', 5], ['tuffo', 3],
  ['acqua', 11], ['presentazione', 9], ['cinque', 7],
  ['rientro', 3], ['cerchio', 9], ['linea', 8],
].map(([fase, durata]) => Object.freeze({ fase, durata })));
export const DURATA_PREGARA = FASI_PREGARA.reduce((totale, fase) => totale + fase.durata, 0);

export function momentoPregara(secondi) {
  let inizio = 0;
  for (const [indice, { fase, durata }] of FASI_PREGARA.entries()) {
    if (secondi < inizio + durata) {
      return { fase, indice, secondi, progresso: Math.max(0, (secondi - inizio) / durata) };
    }
    inizio += durata;
  }
  return null;
}
