import { CARRIERA, assegnaPunti, gruppiCrescita, puntiDisponibili } from './carriera.js';
import { nodo } from './carriera-elementi.js';
import { STAT_NOMI } from './dati/rose.js';
import './carriera-crescita.css';

const bozze = new WeakMap();

function pulsante(classe, testo) {
  const el = nodo('button', classe, testo);
  el.type = 'button';
  return el;
}

/** Le scelte provvisorie restano nella scheda della carriera aperta. Solo Conferma scrive nel salvataggio. */
export function montaCrescita(contenitore, carriera, salvaCarriera) {
  const atleta = carriera.atleta;
  const gruppi = gruppiCrescita(atleta.ruolo);
  const stato = bozze.get(atleta) ?? { gruppo:Object.keys(gruppi)[0], scelta:{} };
  bozze.set(atleta, stato);

  const card = nodo('article', 'cr-card');
  const riepilogo = nodo('div', 'cr-riepilogo');
  const saldo = nodo('h3', 'cr-saldo');
  const numero = nodo('strong', 'cr-saldo-numero');
  const etichetta = nodo('span', 'cr-saldo-etichetta');
  saldo.append(numero, etichetta);
  const livello = nodo('div', 'cr-livello');
  const esperienza = nodo('progress', 'cr-esperienza');
  esperienza.max = CARRIERA.livello;
  esperienza.value = atleta.xp;
  esperienza.setAttribute('aria-label', 'Esperienza verso il livello ' + (atleta.livello + 1));
  livello.append(nodo('strong', '', 'Livello ' + atleta.livello), nodo('span', '', atleta.xp + ' / ' + CARRIERA.livello + ' XP'), esperienza);
  riepilogo.append(saldo, livello);

  const abilita = nodo('div', 'cr-abilita');
  const filtro = nodo('div', 'cr-gruppi');
  filtro.setAttribute('role', 'group');
  filtro.setAttribute('aria-label', 'Gruppo di caratteristiche');
  const lista = nodo('ul', 'cr-lista');
  const filtri = new Map();
  for (const nome of Object.keys(gruppi)) {
    const b = pulsante('cr-gruppo', nome);
    b.onclick = () => { stato.gruppo = nome; aggiorna(); };
    filtro.append(b);
    filtri.set(nome, b);
  }
  abilita.append(filtro, lista);

  const azioni = nodo('div', 'cr-azioni');
  const variazioni = nodo('p', 'cr-variazioni');
  const conferma = pulsante('cr-conferma', 'Conferma');
  const annulla = pulsante('cr-link', 'Annulla');
  const notifica = nodo('span', 'cr-notifica');
  notifica.setAttribute('role', 'status');
  azioni.append(variazioni, conferma, annulla);
  card.append(riepilogo, abilita, azioni, notifica);
  contenitore.replaceChildren(card);

  function modifica(stat, delta) {
    const quanti = (stato.scelta[stat] || 0) + delta;
    if (quanti) stato.scelta[stat] = quanti;
    else delete stato.scelta[stat];
    aggiorna();
    notifica.textContent = STAT_NOMI[stat] + ' ' + (atleta.s[stat] + quanti) + '. ' + numero.textContent + ' ' + etichetta.textContent + '.';
  }

  const righe = new Map();
  for (const stat of Object.values(gruppi).flat()) {
    const riga = nodo('li', 'cr-riga');
    const caratteristica = nodo('div', 'cr-caratteristica');
    const valore = nodo('span', 'cr-valore');
    const prima = nodo('span', 'cr-prima');
    const dopo = nodo('strong', 'cr-dopo');
    valore.append(prima, dopo);
    const barra = nodo('span', 'cr-barra');
    barra.setAttribute('aria-hidden', 'true');
    caratteristica.append(nodo('span', 'cr-nome', STAT_NOMI[stat]), valore, barra);
    const meno = pulsante('cr-step', '−');
    const piu = pulsante('cr-step', '+');
    meno.setAttribute('aria-label', 'Togli un punto da ' + STAT_NOMI[stat]);
    piu.setAttribute('aria-label', 'Aggiungi un punto a ' + STAT_NOMI[stat]);
    piu.onclick = () => {
      modifica(stat, 1);
      if (piu.disabled) conferma.focus({preventScroll:true});
    };
    meno.onclick = () => {
      modifica(stat, -1);
      if (meno.disabled) piu.focus({preventScroll:true});
    };
    riga.append(caratteristica, meno, piu);
    righe.set(stat, {riga, prima, dopo, meno, piu, barra});
  }

  function aggiorna() {
    const disponibili = puntiDisponibili(carriera);
    const daSpendere = Object.values(stato.scelta).reduce((somma, n) => somma + n, 0);
    const residui = disponibili - daSpendere;
    numero.textContent = residui;
    etichetta.textContent = residui === 1 ? 'punto disponibile' : 'punti disponibili';
    conferma.hidden = disponibili === 0;
    conferma.disabled = daSpendere === 0;
    annulla.hidden = daSpendere === 0;
    const modifiche = daSpendere ? stato.scelta : atleta.ultimaCrescita;
    const elenco = Object.entries(modifiche ?? {}).map(([stat, n]) => STAT_NOMI[stat] + ' +' + n).join(' · ');
    variazioni.textContent = elenco
      ? (daSpendere ? '' : 'Ultima scelta · ') + elenco
      : CARRIERA.crescita + ' punti a ogni livello';
    for (const [nome, b] of filtri) b.setAttribute('aria-pressed', String(nome === stato.gruppo));
    const daMostrare = [];
    for (const stat of gruppi[stato.gruppo]) {
      const r = righe.get(stat);
      const base = atleta.s[stat];
      const aumento = stato.scelta[stat] || 0;
      const valore = base + aumento;
      const partenza = daSpendere ? base : base - (atleta.ultimaCrescita?.[stat] || 0);
      r.prima.hidden = partenza === valore;
      r.prima.textContent = partenza + ' → ';
      r.dopo.textContent = valore;
      r.meno.disabled = aumento === 0;
      r.piu.disabled = residui <= 0 || valore >= CARRIERA.massimo;
      r.meno.hidden = r.piu.hidden = disponibili === 0;
      r.riga.classList.toggle('cr-migliorata', partenza !== valore);
      r.barra.style.setProperty('--valore', valore + '%');
      daMostrare.push(r.riga);
    }
    if (lista.firstChild !== daMostrare[0]) lista.replaceChildren(...daMostrare);
  }

  annulla.onclick = () => {
    stato.scelta = {};
    aggiorna();
    filtri.get(stato.gruppo).focus({preventScroll:true});
  };
  conferma.onclick = () => {
    if (!assegnaPunti(carriera, stato.scelta)) return;
    stato.scelta = {};
    salvaCarriera();
    aggiorna();
    notifica.textContent = 'Miglioramenti confermati.';
    filtri.get(stato.gruppo).focus({preventScroll:true});
  };
  aggiorna();
}
