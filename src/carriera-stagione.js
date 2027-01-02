import './carriera-stagione.css';
import { classificaA1, esitiCompetizioni, gareStagione, progressoObiettivo, prossimaPartita, stagioneTesto } from './carriera.js';
import { COMPETIZIONI, nomeFase } from './tornei.js';
import { nodo, nomeSquadra, pulsanteDialogo, simboloSquadra, voto } from './carriera-elementi.js';

const sezioni = ['Calendario', 'Classifica', 'Obiettivi'];
const righePerPagina = 5;

export function etichettaGara(tipo, p) {
  const nome = COMPETIZIONI[tipo]?.nome || tipo;
  if (p.fase === 'campionato') return nome + ' · giornata ' + p.turno + ' di 26';
  if (p.fase?.startsWith('playoff_')) return nome + ' · ' + nomeFase(p.fase) + ' · gara ' + p.turno;
  if (p.girone) return nome + ' · ' + nomeFase(p.fase) + ' · girone ' + p.girone + ', giornata ' + p.turno;
  return nome + ' · ' + nomeFase(p.fase);
}

const inizio = {a1: () => 'Da settembre', champions: () => 'Da ottobre', europei: anno => 'Gennaio ' + (anno + 1), mondiali: anno => 'Estate ' + (anno + 1), olimpiadi: anno => 'Estate ' + (anno + 1)};

export function esitoTesto(esito, carriera) {
  if (esito.escluso) return 'Non convocato';
  if (esito.titolo) return esito.titolo;
  if (esito.medaglia) return 'Medaglia di ' + esito.medaglia;
  if (esito.posto) return esito.posto + '° posto';
  if (esito.concluso) return 'Eliminati';
  const giocate = carriera.competizioni[esito.tipo].partite.some(p => p.golCasa != null && (p.casa === esito.squadra || p.ospite === esito.squadra));
  return giocate ? nomeFase(esito.fase) : inizio[esito.tipo](carriera.anno);
}

function archivioStagionale(c) {
  const box = nodo('div', 'sta-archivio');
  function sezione(titolo) {
    const lista = nodo('ul');
    box.append(nodo('h3', '', titolo), lista);
    return lista;
  }
  function voce(lista, codice, nome, valore) {
    const riga = nodo('li');
    riga.append(simboloSquadra(codice), nodo('span', '', nome), nodo('strong', '', valore));
    lista.append(riga);
  }
  const coppe = sezione('Competizioni');
  for (const e of esitiCompetizioni(c)) voce(coppe, e.squadra, e.nome, esitoTesto(e, c));
  if (c.bacheca.length) {
    const albi = sezione('Bacheca');
    for (const t of c.bacheca.slice().reverse()) voce(albi, t.squadra, t.titolo, t.stagione);
  }
  if (c.storico.length) {
    const storia = sezione('Stagioni passate');
    for (const s of c.storico.slice().reverse()) {
      const codice = s.soloNazionale ? s.nazionale : s.club;
      const stagione = s.anno ? stagioneTesto(s.anno) : 'Stagione ' + s.stagione;
      const esito = s.soloNazionale ? s.posto + '° posto' : s.raggiunti + '/' + s.obiettivi + ' obiettivi';
      const squadra = nomeSquadra(codice) + ' · ' + stagione;
      const produzione = c.atleta.ruolo === 0 ? s.parate + ' parate' : s.gol + ' gol';
      voce(storia, codice, squadra + ' · ' + s.eta + ' anni · OVR ' + s.valutazione, esito + ' · ' + produzione + ' · media ' + voto(s.voto));
    }
  }
  return box;
}

function pulsante(testo, azione, classe = 'sta-controllo') {
  const b = nodo('button', classe, testo);
  b.type = 'button';
  b.addEventListener('click', azione);
  return b;
}

function passo(verso, nome, azione) {
  const b = pulsante(verso < 0 ? '‹' : '›', azione, 'sta-passo');
  b.setAttribute('aria-label', nome);
  return b;
}

function nomeConSimbolo(codice) {
  const squadra = nodo('span', 'sta-squadra');
  squadra.append(simboloSquadra(codice), nodo('span', '', nomeSquadra(codice)));
  return squadra;
}

export function montaStagione(elemento, carriera, apriDialogo) {
  const root = nodo('div', 'sta');
  const testata = nodo('div', 'sta-testata');
  const selezioni = nodo('div', 'sta-viste');
  selezioni.setAttribute('role', 'group');
  selezioni.setAttribute('aria-label', 'Sezioni della stagione');
  const contenuto = nodo('div', 'sta-contenuto');
  const dati = gareStagione(carriera);
  const fine = Math.max(1, ...dati.map(g => Math.floor(g.settimana)));
  let settimana = Math.floor(prossimaPartita(carriera)?.settimana ?? fine);
  const classifica = classificaA1(carriera);
  const indiceClub = classifica.findIndex(r => r.codice === carriera.club);
  let pagina = Math.floor(Math.max(0, indiceClub) / righePerPagina);
  let sezione = 'Calendario';

  function calendario() {
    const barra = nodo('div', 'sta-barra');
    const prima = passo(-1, 'Settimana precedente', () => {
      settimana--; aggiorna();
    });
    const avanti = passo(1, 'Settimana successiva', () => {
      settimana++; aggiorna();
    });
    const settimane = nodo('select', 'sta-settimana');
    settimane.setAttribute('aria-label', 'Settimana del calendario');
    for (let n = 1; n <= fine; n++) settimane.add(new Option('Settimana ' + n, String(n)));
    settimane.value = String(settimana);
    settimane.addEventListener('change', () => { settimana = Number(settimane.value); aggiorna(); });
    const incontri = nodo('div', 'sta-partite');
    incontri.setAttribute('aria-live', 'polite');

    function aggiorna() {
      settimane.value = String(settimana);
      prima.disabled = settimana <= 1;
      avanti.disabled = settimana >= fine;
      incontri.replaceChildren();
      const gare = dati.filter(g => Math.floor(g.settimana) === settimana);
      if (!gare.length) incontri.append(nodo('p', 'sta-vuoto', 'Nessuna partita in programma.'));
      for (const {partita: p, tipo} of gare) {
        const card = nodo('article', 'sta-gara');
        const info = nodo('div', 'sta-info');
        info.append(nodo('p', 'sta-fase', etichettaGara(tipo, p)));
        if (p.golCasa != null) {
          const rigori = p.rigoriCasa == null ? '' : ' (' + p.rigoriCasa + '–' + p.rigoriOspite + ' rig.)';
          info.append(nodo('p', 'sta-risultato', p.golCasa + '–' + p.golOspite + rigori));
        }
        const sfida = nodo('h3', 'sta-sfida');
        sfida.append(nomeConSimbolo(p.casa), nodo('span', 'sta-sr', 'contro'), nomeConSimbolo(p.ospite));
        card.append(info, sfida);
        if (p.golCasa != null) {
          const giudizio = p.voto == null ? ({fuori:'non convocato', infortunato:'infortunato'}[p.presenza] || 'senza voto') : 'voto ' + voto(p.voto);
          card.append(nodo('p', 'sta-voto', giudizio));
        }
        incontri.append(card);
      }
    }
    barra.append(prima, settimane, avanti);
    testata.append(barra);
    contenuto.append(incontri);
    aggiorna();
  }

  function mostraClassifica() {
    const pagine = Math.max(1, Math.ceil(classifica.length / righePerPagina));
    const tabella = nodo('table', 'sta-tabella');
    tabella.append(nodo('caption', '', 'Classifica di Serie A1'));
    const testa = tabella.createTHead().insertRow();
    for (const [breve, intero] of [['Pos.', 'Posizione'], ['Squadra', 'Squadra'], ['G', 'Gare giocate'], ['V', 'Vittorie'], ['P', 'Sconfitte'], ['DR', 'Differenza reti'], ['Pt', 'Punti']]) {
      const col = nodo('th', '', breve);
      col.scope = 'col';
      col.setAttribute('aria-label', intero);
      testa.append(col);
    }
    const corpo = tabella.createTBody();
    const nav = nodo('div', 'sta-pagine');
    const statoPagine = nodo('span', '');
    statoPagine.setAttribute('aria-live', 'polite');
    const prima = passo(-1, 'Posizioni precedenti', () => { pagina--; aggiorna(); });
    const dopo = passo(1, 'Posizioni successive', () => { pagina++; aggiorna(); });

    function aggiorna() {
      const offset = pagina * righePerPagina;
      corpo.replaceChildren();
      for (const [i, r] of classifica.slice(offset, offset + righePerPagina).entries()) {
        const tr = corpo.insertRow();
        if (r.codice === carriera.club) tr.className = 'sta-propria';
        tr.insertCell().textContent = String(offset + i + 1);
        const squadra = nodo('th', '');
        squadra.append(nomeConSimbolo(r.codice));
        squadra.scope = 'row';
        if (r.codice === carriera.club) squadra.setAttribute('aria-label', nomeSquadra(r.codice) + ', la tua squadra');
        tr.append(squadra);
        for (const n of [r.giocate, r.vinte, r.perse, r.differenzaReti > 0 ? '+' + r.differenzaReti : r.differenzaReti, r.punti]) tr.insertCell().textContent = n;
      }
      prima.disabled = pagina === 0;
      dopo.disabled = pagina === pagine - 1;
      statoPagine.textContent = classifica.length ? (offset + 1) + '–' + Math.min(offset + righePerPagina, classifica.length) + ' di ' + classifica.length : 'Nessuna squadra';
    }
    nav.append(prima, statoPagine, dopo);
    contenuto.append(tabella);
    if (pagine > 1) contenuto.append(nav);
    aggiorna();
  }

  function obiettivi() {
    const lista = nodo('ul', 'sta-obiettivi');
    for (const obiettivo of carriera.obiettivi) {
      const riga = nodo('li', '');
      const {valore, ok} = progressoObiettivo(carriera, obiettivo);
      const unita = {gol:' gol', parate:' parate', posto:'° posto', voto:' di media'}[obiettivo.id] || '';
      const nota = valore == null ? 'Ancora da valutare' : voto(valore) + unita;
      riga.append(nodo('span', '', obiettivo.testo), nodo('strong', '', (ok ? '✓ ' : '') + nota));
      lista.append(riga);
    }
    contenuto.append(lista.children.length ? lista : nodo('p', 'sta-vuoto', 'Nessun obiettivo per questa stagione.'));
  }

  function apri(nome) {
    sezione = nome;
    for (const b of selezioni.children) b.setAttribute('aria-pressed', String(b.textContent === sezione));
    testata.querySelector('.sta-barra')?.remove();
    contenuto.replaceChildren();
    if (sezione === 'Calendario') calendario();
    if (sezione === 'Classifica') mostraClassifica();
    if (sezione === 'Obiettivi') obiettivi();
  }

  for (const nome of sezioni) selezioni.append(pulsante(nome, () => apri(nome)));
  testata.append(selezioni);
  const archivio = pulsanteDialogo('Archivio stagionale', 'sta-controllo sta-archivio-apri', apriDialogo, 'Archivio stagionale', () => archivioStagionale(carriera));
  root.append(testata, contenuto, archivio);
  elemento.replaceChildren(root);
  apri(sezione);
}
