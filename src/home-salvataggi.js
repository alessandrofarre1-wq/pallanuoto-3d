import { CHIAVE_BACHECA, CHIAVE_TORNEO } from './chiavi-tornei.js';
import { bandiera } from './dati/bandiere.js';
import { squadra } from './dati/schede-squadre.js';
import { COMPETIZIONI, nomeFase } from './tornei.js';

function leggiJSON(chiave) {
  try { return JSON.parse(localStorage.getItem(chiave)); }
  catch { return null; }
}

export const campagne = {};
for (const tipo of Object.keys(COMPETIZIONI)) {
  const t = leggiJSON(CHIAVE_TORNEO + tipo);
  if (t?.tipo === tipo && squadra(t.nazionale) && Array.isArray(t.partite) && t.gruppi) campagne[tipo] = t;
}
const archivio = leggiJSON(CHIAVE_BACHECA);
export const bacheca = Array.isArray(archivio) ? archivio.filter(t => t && Object.hasOwn(COMPETIZIONI, t.tipo)) : [];
// Una vecchia medaglia può non conservare il calendario delle partite.
for (const trofeo of bacheca) {
  if (!Array.isArray(trofeo.percorso)) trofeo.percorso = [];
}
export const torneoFinito = t => ['campione', 'concluso', 'eliminato'].includes(t.stato);

function pulsanteTorneo(tipo) {
  const bottone = document.createElement('button');
  bottone.type = 'button';
  bottone.className = 'continua-torneo';
  bottone.dataset.continua = tipo;
  bottone.innerHTML = '<span></span><span><small><span class="continua-parola">CONTINUA </span></small><b></b><em></em></span><i>›</i>';
  bottone.querySelector('small').append(COMPETIZIONI[tipo].nome.toUpperCase());
  return bottone;
}

export function disegnaHome() {
  const elenco = document.getElementById('continuaTornei');
  const salvate = Object.values(campagne).filter(t => !torneoFinito(t));
  document.getElementById('vHome').dataset.salvati = String(salvate.length);
  document.getElementById('numeroTrofei').textContent = bacheca.filter(t => t.medaglia).length;

  // Conserva il pulsante anche se il primo tocco su «Continua» precede l'avvio del menu.
  const esistenti = new Map(Array.from(elenco.children, b => [b.dataset.continua, b]));
  for (const [i, t] of salvate.entries()) {
    const bottone = esistenti.get(t.tipo) || pulsanteTorneo(t.tipo);
    const stemma = bottone.firstElementChild;
    if (stemma.dataset.squadra !== t.nazionale) {
      stemma.innerHTML = bandiera(t.nazionale);
      stemma.dataset.squadra = t.nazionale;
    }
    const partita = t.partite.find(p => p && p.golCasa == null && (p.casa === t.nazionale || p.ospite === t.nazionale));
    const avversaria = partita?.casa === t.nazionale ? partita.ospite : partita?.casa;
    bottone.querySelector('b').textContent = squadra(t.nazionale).nome;
    bottone.querySelector('em').textContent = nomeFase(t.fase) + (avversaria ? ' · ' + (squadra(avversaria)?.nome || avversaria) : '');
    if (elenco.children[i] !== bottone) elenco.insertBefore(bottone, elenco.children[i] || null);
  }
  while (elenco.children.length > salvate.length) elenco.lastElementChild.remove();
}
