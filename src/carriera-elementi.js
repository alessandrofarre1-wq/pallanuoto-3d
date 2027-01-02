import { bandiera } from './dati/bandiere.js';
import { squadra } from './dati/rose.js';

export const nomeSquadra = codice => squadra(codice)?.nome || codice;
const denaro = new Intl.NumberFormat('it-IT', {style:'currency', currency:'EUR', useGrouping:'always', maximumFractionDigits:0});
export const euro = n => denaro.format(n).replaceAll('\u00a0', ' ');
export const voto = n => n == null ? '—' : String(Math.round(n * 10) / 10).replace('.', ',');

export function nodo(tag, classe = '', testo) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (testo !== undefined) el.textContent = testo;
  return el;
}

export function simboloSquadra(codice) {
  const el = nodo('span', 'simbolo-squadra');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = bandiera(codice);
  return el;
}

export function pulsanteDialogo(testo, classe, apriDialogo, titolo, contenuto) {
  const b = nodo('button', classe, testo);
  b.type = 'button';
  b.setAttribute('aria-haspopup', 'dialog');
  b.addEventListener('click', () => apriDialogo(titolo, contenuto(), b));
  return b;
}
