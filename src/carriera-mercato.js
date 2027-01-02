import './carriera-mercato.css';
import { anniContratto, listaPreziosi, offerteMercato, valutazione, valoreAtleta, vociAtleta } from './carriera.js';
import { euro, nodo, nomeSquadra, pulsanteDialogo, simboloSquadra } from './carriera-elementi.js';

const presenze = {titolare:'Titolare', panchina:'In panchina', fuori:'Non convocato'};
function tipoProposta(o) {
  if (o.contratto) return 'Contratto in corso';
  return o.rinnovo ? 'Rinnovo' : 'Trasferimento';
}

function confronto(offerte) {
  const box = nodo('div', 'mc-confronto');
  const scelte = nodo('div', 'mc-scelte');
  const campi = ['Prima squadra', 'Seconda squadra'].map((nome, lato) => {
    const etichetta = nodo('label');
    const titolo = nodo('span', '', nome);
    titolo.id = 'car-confronto-etichetta-' + lato;
    etichetta.append(titolo);
    const select = nodo('select');
    select.setAttribute('aria-labelledby', titolo.id);
    offerte.forEach((o, i) => select.add(new Option(nomeSquadra(o.club), String(i))));
    select.selectedIndex = lato;
    etichetta.append(select);
    scelte.append(etichetta);
    return select;
  });

  const tabella = nodo('table');
  tabella.setAttribute('aria-label', 'Condizioni delle offerte selezionate');
  const testa = tabella.createTHead().insertRow();
  testa.append(nodo('th', '', 'Condizioni'), nodo('th'), nodo('th'));
  for (const cella of testa.cells) cella.scope = 'col';
  const corpo = tabella.createTBody();
  const campiOfferta = [
    ['Accordo', tipoProposta],
    ['Stipendio annuo', o => euro(o.stipendio)],
    ['Durata', o => o.anni + (o.anni === 1 ? ' anno' : ' anni') + (o.contratto ? (o.anni === 1 ? ' residuo' : ' residui') : '')],
    ['Impiego previsto', o => presenze[o.presenza]],
    ['Cartellino', o => o.contratto || o.rinnovo ? '—' : euro(o.cartellino)]
  ];

  // Ogni cella prende l'altezza della variante più lunga alla larghezza corrente.
  const colonne = campi.map(() => []);
  function varianti(lato, testi) {
    const gruppo = nodo('span', 'mc-varianti');
    for (const testo of testi) gruppo.append(nodo('span', '', testo));
    colonne[lato].push(gruppo);
    return gruppo;
  }

  const stemmi = campi.map((_, lato) => {
    const simbolo = nodo('span', 'mc-simbolo');
    testa.cells[lato + 1].append(simbolo, varianti(lato, offerte.map(o => nomeSquadra(o.club))));
    return simbolo;
  });
  for (const [nome, valore] of campiOfferta) {
    const riga = corpo.insertRow();
    const titolo = nodo('th', '', nome);
    titolo.scope = 'row';
    riga.append(titolo);
    const testi = offerte.map(valore);
    for (let lato = 0; lato < campi.length; lato++) riga.insertCell().append(varianti(lato, testi));
  }

  function aggiorna() {
    campi.forEach((campo, lato) => {
      const selezione = campo.selectedIndex;
      for (const opzione of campo.options) opzione.disabled = opzione.index === campi[1 - lato].selectedIndex;
      stemmi[lato].replaceChildren(simboloSquadra(offerte[selezione].club));
      for (const gruppo of colonne[lato]) {
        Array.from(gruppo.children).forEach((voce, i) => voce.setAttribute('aria-hidden', String(i !== selezione)));
      }
    });
  }

  campi.forEach(c => c.addEventListener('change', aggiorna));
  aggiorna();
  box.append(scelte, tabella);
  return box;
}

function valoriSerieA(c) {
  const box = nodo('div');
  const tabella = nodo('table', 'mc-valori');
  tabella.id = 'carrieraPreziosi';
  tabella.setAttribute('aria-label', 'Valori di mercato in Serie A1');
  const testa = tabella.createTHead().insertRow();
  for (const nome of ['Pos.', 'Giocatore', 'Valore']) {
    const t = nodo('th', '', nome);
    t.scope = 'col';
    testa.append(t);
  }
  const corpo = tabella.createTBody();
  for (const r of listaPreziosi(c)) {
    const riga = corpo.insertRow();
    riga.insertCell().textContent = r.posto + '°';
    const nome = nodo('th');
    nome.scope = 'row';
    nome.append(nodo('strong', '', r.tu ? c.atleta.nome + ' ' + c.atleta.cognome : r.nome), nodo('span', '', nomeSquadra(r.club)));
    riga.append(nome);
    riga.insertCell().textContent = euro(r.valore);
    if (r.tu) riga.classList.add('mc-proprio');
  }
  const dettagli = nodo('details', 'mc-dettagli');
  dettagli.id = 'carrieraValore';
  dettagli.append(nodo('summary', '', 'Come si calcola il tuo valore'));
  const voci = nodo('dl', 'mc-fattori');
  const {base, voci: fattori} = vociAtleta(c);
  function riga(nome, valore) {
    voci.append(nodo('dt', '', nome), nodo('dd', '', valore));
  }
  riga('Valore di base · OVR ' + valutazione(c), euro(Math.round(base / 500) * 500));
  for (const v of fattori) {
    const p = Math.round(100 * (v.per - 1));
    riga(v.nome, (p < 0 ? '−' : '+') + Math.abs(p) + '%');
  }
  riga('Valore attuale', euro(valoreAtleta(c)));
  dettagli.append(voci);
  box.append(tabella, dettagli);
  return box;
}

function contratto(c, apriDialogo) {
  const blocco = nodo('div', 'mc-contratto');
  blocco.id = 'carrieraContratto';
  const club = nodo('div', 'mc-club');
  const titoli = nodo('div');
  titoli.append(nodo('p', 'mc-etichetta', 'Il tuo contratto'), nodo('h2', '', nomeSquadra(c.club)));
  club.append(simboloSquadra(c.club), titoli);
  const cifre = nodo('dl', 'mc-cifre');
  for (const [etichetta, valore] of [
    ['Stipendio annuo', euro(c.contratto.stipendio)],
    ['Scadenza', anniContratto(c) ? String(c.contratto.fino) : 'Scaduto'],
    ['Valore di mercato', euro(valoreAtleta(c))]
  ]) {
    const dato = nodo('div');
    dato.append(nodo('dt', '', etichetta), nodo('dd', '', valore));
    cifre.append(dato);
  }
  blocco.append(club, cifre, pulsanteDialogo('Valori in Serie A1', 'mc-secondario', apriDialogo, 'Valori in Serie A1', () => valoriSerieA(c)));
  if (c.trasferimenti.length) {
    blocco.append(pulsanteDialogo('I tuoi trasferimenti', 'mc-secondario', apriDialogo, 'I tuoi trasferimenti', () => {
      const lista = nodo('ul', 'mc-lista');
      for (const t of c.trasferimenti.slice().reverse()) {
        const riga = nodo('li');
        const squadre = nodo('span');
        squadre.append(nodo('small', '', t.anno), nodo('strong', '', nomeSquadra(t.da) + ' → ' + nomeSquadra(t.a)));
        riga.append(simboloSquadra(t.a), squadre, nodo('b', '', t.cartellino ? euro(t.cartellino) : 'A fine contratto'));
        lista.append(riga);
      }
      return lista;
    }));
  }
  return blocco;
}

function listaOfferte(c, mercato, apriDialogo, scegliClub) {
  const offerte = [...mercato.offerte];
  if (mercato.resta) {
    const o = mercato.resta;
    offerte.unshift(o.contratto ? {...o, stipendio:c.contratto.stipendio} : o);
  }
  const blocco = nodo('div', 'mc-offerte');
  blocco.id = 'carrieraMercato';
  const testa = nodo('div', 'mc-testa-offerte');
  const titolo = nodo('h3', '', 'Offerte ricevute');
  const quante = mercato.offerte.length + (mercato.resta?.rinnovo ? 1 : 0);
  titolo.append(nodo('span', 'mc-conto', quante));
  testa.append(titolo);
  if (offerte.length >= 2) {
    const apri = pulsanteDialogo('Confronta le offerte', 'mc-secondario mc-apri', apriDialogo, 'Confronta le offerte', () => confronto(offerte));
    apri.id = 'carrieraConfronta';
    testa.append(apri);
  }
  const lista = nodo('ul', 'mc-lista mc-selezioni');
  let scelta;
  const avanti = nodo('button', 'mc-firma');
  avanti.id = 'carrieraStagione';
  avanti.type = 'button';
  function seleziona(o) {
    scelta = o;
    for (const b of lista.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.offerta === o.club));
    const azione = o.contratto ? 'Resta' : o.rinnovo ? 'Rinnova' : 'Firma';
    avanti.textContent = azione + ' · ' + nomeSquadra(o.club);
  }
  for (const o of offerte) {
    const opzione = nodo('button', 'mc-opzione');
    opzione.type = 'button';
    opzione.dataset.offerta = o.club;
    const squadra = nodo('span', 'mc-offerta-club');
    squadra.append(nodo('b', '', nomeSquadra(o.club)), nodo('small', '', tipoProposta(o) + ' · ' + presenze[o.presenza]));
    const durata = o.contratto ? 'Contratto fino al ' + c.contratto.fino : o.anni + (o.anni === 1 ? ' anno' : ' anni');
    const cifre = nodo('span', 'mc-condizioni', durata + ' · ' + euro(o.stipendio) + ' l’anno');
    if (o.cartellino) cifre.append(nodo('small', '', 'Paga ' + euro(o.cartellino) + ' per averti'));
    opzione.append(simboloSquadra(o.club), squadra, cifre);
    opzione.onclick = () => seleziona(o);
    const li = nodo('li');
    li.append(opzione);
    lista.append(li);
  }
  blocco.append(testa);
  if (!mercato.resta) blocco.append(nodo('p', 'mc-etichetta', nomeSquadra(c.club) + ' non rinnova il contratto.'));
  blocco.append(lista, avanti);
  seleziona(offerte[0]);
  avanti.onclick = () => {
    if (c.statoStagione === 'finita') scegliClub(scelta.club);
  };
  return blocco;
}

export function montaMercato(elemento, carriera, apriDialogo, scegliClub) {
  const box = nodo('div', 'mc-mercato');
  box.append(contratto(carriera, apriDialogo));
  const estate = offerteMercato(carriera);
  if (estate) box.append(listaOfferte(carriera, estate, apriDialogo, scegliClub));
  elemento.replaceChildren(box);
}
