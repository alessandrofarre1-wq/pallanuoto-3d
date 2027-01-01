import { raccordiPregara } from './pregara-raccordi.js';
import { DURATA_PREGARA, inquadraturaPregara, momentoPregara } from './pregara-tempi.js';
import { creaScalettaPregara } from './telecronaca/pregara.js';
import { disegnaCartelloPregara } from './pregara-cartelli.js';
export { DURATA_PREGARA, FASI_PREGARA, momentoPregara } from './pregara-tempi.js';

let corrente = null, voci = null, azzeraComandi = null;
export const pregaraAttivo = () => corrente !== null;
export const statoPregara = () => corrente?.istante ?? null;
export function collegaPregara(telecronaca, resetInput) {
  voci = telecronaca; azzeraComandi = resetInput;
}

export function avviaPregara(dati, alFischio) {
  if (corrente) chiudiPregara();
  const stato = { dati, alFischio, secondi: 0, istante: momentoPregara(0), commentata: false, vocePartita: false, attesa: 0, raccordo: null, grafica: null, scena: null, pronto: false };
  stato.raccordi = raccordiPregara();
  corrente = stato;
  azzeraComandi?.();
  document.body.classList.add('pregara');
  document.getElementById('pregaraTV').hidden = false;
  document.getElementById('pregaraSalta').focus({ preventScroll: true });
  disegnaCartelloPregara(stato, momentoPregara(0));
  // Si prepara l'apertura audio mentre il modello ad alta risoluzione si veste.
  const scenaPronta = import('./grafica/pregara.js').then(async scena => {
    await scena.preparaAccappatoi();
    return scena;
  });
  const pianoPronto = Promise.resolve().then(() => {
    if (corrente === stato) stato.piano = voci?.apriVociPregara(dati) ?? creaScalettaPregara(dati);
  });
  Promise.all([scenaPronta,pianoPronto]).then(([scena]) => {
    if (corrente !== stato) return;
    stato.scena = scena;
    scena.apriScenaPregara(dati);
    stato.pronto = true;
  }).catch(errore => {
    if (corrente !== stato) return;
    console.error('Apertura prepartita', errore);
    chiudiPregara();
  });
}

export function aggiornaPregara(dt) {
  const stato = corrente;
  if (!stato?.pronto) return;
  dt = Math.max(0, dt);
  const voce = voci?.aggiornaVociPregara({ fase:stato.istante.fase, secondi:stato.secondi }) ?? 'spenta';
  if (voce !== 'spenta') stato.commentata = true;
  if (voce === 'in-onda' || voce === 'raccordo') stato.vocePartita = true;
  if (voce === 'raccordo') stato.raccordo ??= stato.secondi;
  stato.attesa = voce === 'attesa' ? stato.attesa + dt : 0;
  // Alla prima apertura concediamo tempo al download. Dopo il saluto il
  // servizio è già in preparazione e ha solo un breve margine per subentrare.
  const fine = stato.commentata && (voce === 'finita' || voce === 'spenta' || stato.attesa >= (stato.vocePartita ? 1.5 : 7));
  let istante = inquadraturaPregara(stato.secondi, stato.commentata);
  if (fine || stato.raccordo !== null) {
    // L'ultimo secondo del parlato accompagna i sette schierati. Al vero ended
    // disegniamo la posa del countdown e restituiamo subito il gioco.
    const tempo = fine ? 1 : stato.secondi-stato.raccordo;
    istante = momentoPregara(DURATA_PREGARA-1+Math.min(.999, tempo));
    istante.secondi = DURATA_PREGARA-1+tempo;
    if (stato.istante.fase !== 'linea') stato.raccordi.chiudi();
  }
  if (!istante) { chiudiPregara(); return; }
  stato.istante = istante;
  disegnaCartelloPregara(stato, istante);
  const superficie = stato.scena.disegnaScenaPregara({ ...istante, dt });
  stato.secondi += dt;
  if (fine) { chiudiPregara(); return; }
  if (stato.raccordo !== null) return;
  const prossimo = inquadraturaPregara(stato.secondi, stato.commentata);
  stato.raccordi.aggiorna(istante, prossimo, superficie);
  if (!prossimo) chiudiPregara();
  else stato.istante = prossimo;
}

export function sospendiPregara() { if (corrente) voci?.pausaVociPregara(); }

export function chiudiPregara() {
  const stato = corrente;
  if (!stato) return false;
  corrente = null;
  try {
    stato.scena?.chiudiScenaPregara();
  } finally {
    try { voci?.chiudiVociPregara(); }
    finally {
      stato.raccordi.chiudi();
      document.getElementById('pregaraTV').hidden = true;
      document.body.classList.remove('pregara');
      azzeraComandi?.();
      stato.alFischio();
    }
  }
  return true;
}
