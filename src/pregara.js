import { raccordiPregara } from './pregara-raccordi.js';
import { DURATA_PREGARA, FASI_PREGARA, momentoPregara } from './pregara-tempi.js';
import { creaScalettaPregara } from './telecronaca/pregara.js';
import { disegnaCartelloPregara } from './pregara-cartelli.js';
export { DURATA_PREGARA, FASI_PREGARA, momentoPregara } from './pregara-tempi.js';

let corrente = null, voci = null, azzeraComandi = null;
export const pregaraAttivo = () => corrente !== null;
export const statoPregara = () => corrente ? momentoPregara(corrente.secondi) : null;
export function collegaPregara(telecronaca, resetInput) {
  voci = telecronaca; azzeraComandi = resetInput;
}

export function avviaPregara(dati, alFischio) {
  if (corrente) chiudiPregara();
  const stato = { dati, alFischio, secondi: 0, grafica: null, scena: null, pronto: false };
  stato.raccordi = raccordiPregara();
  corrente = stato;
  azzeraComandi?.();
  document.body.classList.add('pregara');
  document.getElementById('pregaraTV').hidden = false;
  document.getElementById('pregaraSalta').focus({ preventScroll: true });
  disegnaCartelloPregara(stato, momentoPregara(0));
  import('./grafica/pregara.js').then(async scena => {
    await scena.preparaAccappatoi();
    if (corrente !== stato) return;
    stato.scena = scena;
    scena.apriScenaPregara(dati);
    stato.pronto = true;
    stato.piano = voci?.apriVociPregara(dati, { onCue(cue) {
      if (corrente !== stato) return;
      stato.notizia = cue.fatto?.tipo && cue.fatto.testo
        ? { fatto: cue.fatto, entro: stato.secondi + Math.max(3, cue.durata) }
        : null;
    } }) ?? creaScalettaPregara(dati);
  }).catch(errore => {
    if (corrente !== stato) return;
    console.error('Apertura prepartita', errore);
    chiudiPregara();
  });
}

export function aggiornaPregara(dt) {
  const stato = corrente;
  if (!stato?.pronto) return;
  const istante = momentoPregara(stato.secondi);
  if (!istante) { chiudiPregara(); return; }
  voci?.aggiornaVociPregara(istante);
  disegnaCartelloPregara(stato, istante);
  const superficie = stato.scena.disegnaScenaPregara({ ...istante, dt });
  stato.secondi = Math.min(DURATA_PREGARA, stato.secondi + Math.max(0, dt));
  stato.raccordi.aggiorna(istante, FASI_PREGARA[istante.indice].durata, momentoPregara(stato.secondi), superficie);
  if (stato.secondi === DURATA_PREGARA) chiudiPregara();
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
