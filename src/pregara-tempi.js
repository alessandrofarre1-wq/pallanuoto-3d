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

// In e out sono secondi della coreografia originale. Anche in un'edizione
// breve un secondo di nuoto o di saluto occupa sempre un secondo sullo schermo.
function monta(tagli) {
  const inizi = new Map();
  let secondo = 0;
  for (const {fase, durata} of FASI_PREGARA) {
    inizi.set(fase, secondo);
    secondo += durata;
  }
  return tagli.map(([fase, da, a]) => ({fase, inizio:inizi.get(fase)+da, durata:a-da}));
}
export const MONTAGGIO_SENZA_VOCI = monta([
  ['tribuna', 0, 1.8], ['ingresso', 1, 3.2], ['secco', .45, 4.55], ['tuffo', .55, 2.85],
  ['acqua', 0, 11], ['presentazione', 3.15, 5.85], ['cinque', .65, 3.95],
  ['rientro', .55, 2.85], ['cerchio', 3.15, 5.45], ['linea', 6.4, 8],
]);
const conVoci = monta([
  ['tribuna', 0, 1.5], ['ingresso', 1, 2.7], ['acqua', 2.6, 11], ['cinque', .65, 3.95],
  ['rientro', .35, 2.95], ['cerchio', 0, 9], ['linea', 0, 8],
]);

export function inquadraturaPregara(secondi, commentata) {
  let tempo = secondi;
  for (const taglio of commentata ? conVoci : MONTAGGIO_SENZA_VOCI) {
    if (tempo < taglio.durata-1e-9) {
      return { ...momentoPregara(taglio.inizio+tempo), tempoTaglio:tempo, durataTaglio:taglio.durata };
    }
    tempo = Math.max(0, tempo-taglio.durata);
  }
  // Il mixer può finire dopo la stima del catalogo. Il sette aspetta il
  // fischio nella posa finale; acqua, pubblico e giocatori restano animati.
  return commentata ? { ...momentoPregara(DURATA_PREGARA-.001), secondi:DURATA_PREGARA+tempo, tempoTaglio:8+tempo, durataTaglio:Infinity } : null;
}
