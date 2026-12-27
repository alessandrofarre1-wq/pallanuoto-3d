import { raccordiPregara } from './pregara-raccordi.js';
// Il film usa il tempo reale. Il primo countdown resta già schierato e fermo
// finché il gioco riprende, anche saltando mentre si carica la scena.
export const FASI_PREGARA = Object.freeze([
  ['tribuna', 6], ['ingresso', 5], ['secco', 5], ['tuffo', 3],
  ['acqua', 12], ['presentazione', 9], ['cinque', 4],
  ['rientro', 3], ['cerchio', 7], ['linea', 5],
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

let corrente = null, voci = null, azzeraComandi = null;
export const pregaraAttivo = () => corrente !== null;
export const statoPregara = () => corrente ? momentoPregara(corrente.secondi) : null;
export function collegaPregara(telecronaca, resetInput) {
  voci = telecronaca; azzeraComandi = resetInput;
}

function mostraGrafica(stato, istante) {
  const box = document.getElementById('pregaraGrafica');
  const presentazione = istante.fase === 'presentazione';
  const lato = istante.progresso < 0.5 ? 0 : 1;
  const chiave = presentazione ? istante.fase + lato : istante.fase;
  const durata = FASI_PREGARA[istante.indice].durata;
  const locale = presentazione ? (istante.progresso * 2 % 1) * durata / 2 : istante.progresso * durata;
  const fine = (presentazione ? durata / 2 : durata) - locale;
  box.style.opacity = String(Math.min(1, locale / .24, fine / .20));
  if (stato.grafica === chiave) return;
  stato.grafica = chiave;
  const apertura = istante.fase === 'tribuna';
  box.hidden = !apertura && !presentazione;
  if (box.hidden) return;
  const squadra = stato.dati.teams[lato];
  document.getElementById('pregaraLuogo').textContent = apertura ? stato.dati.nomeImpianto : 'I sette titolari';
  document.getElementById('pregaraTitolo').textContent = apertura ? stato.dati.teams.map(t => t.name).join(' – ') : squadra.name;
  const lista = document.getElementById('pregaraFormazione');
  lista.hidden = !presentazione;
  lista.replaceChildren();
  if (presentazione) {
    for (const p of squadra.players) {
      const nome = document.createElement('li'), numero = document.createElement('b');
      numero.textContent = p.num;
      nome.append(numero, document.createTextNode(p.scheda.nome));
      lista.append(nome);
    }
  }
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
  mostraGrafica(stato, momentoPregara(0));
  import('./grafica/pregara.js').then(async scena => {
    await scena.preparaAccappatoi();
    if (corrente !== stato) return;
    stato.scena = scena;
    scena.apriScenaPregara(dati);
    stato.pronto = true;
    voci?.apriVociPregara(dati, { onCue(cue) {
      if (corrente !== stato || !cue.fatto?.tipo || !cue.fatto.testo) return;
      const cartello = document.getElementById('pregaraNotizia');
      cartello.textContent = cue.fatto.testo;
      cartello.hidden = false;
      stato.notiziaFino = stato.secondi + Math.max(3, cue.durata);
    } });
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
  mostraGrafica(stato, istante);
  if (stato.secondi >= (stato.notiziaFino || 0) || istante.fase === 'presentazione') {
    document.getElementById('pregaraNotizia').hidden = true;
  }
  voci?.aggiornaVociPregara(istante);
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
      document.getElementById('pregaraNotizia').hidden = true;
      document.body.classList.remove('pregara');
      azzeraComandi?.();
      stato.alFischio();
    }
  }
  return true;
}
