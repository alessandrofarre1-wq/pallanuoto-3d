import { LIMITI_ATLETA, OPZIONI_ATLETA } from './atleta-carriera.js';
import { CLUB_CARRIERA, schedaAnteprimaAtleta, statistichePartenza } from './carriera.js';
import { postoInSquadra } from './convocazione.js';
import { RUOLI, ovr, squadra, squadre } from './dati/rose.js';
import { montaAnteprimaCarriera } from './grafica/anteprima-carriera.js';
import './carriera-editor.css';

const SEZIONI = ['Profilo', 'Corpo', 'Viso', 'Tatuaggi'];
const NOMI = {
  barba_leggera: 'Ricrescita', barba_corta: 'Corta', barba_piena: 'Piena',
  corto: 'Corti', medio_mosso: 'Medi', lungo_mosso: 'Lunghi',
  glabro: 'Assente', petto: 'Sul petto', arti: 'Su braccia e gambe', petto_addome: 'Su petto e addome',
  diffusa: 'Su tutto il corpo', fasce: 'Fasce'
};
const TINTE = {
  'molto chiara': '#f3d9c6', chiara: '#e9c4a6', 'chiara calda': '#dcb08a', olivastra: '#c69774', ambrata: '#ac7955', scura: '#86583e', 'molto scura': '#5a392c',
  marroni: '#6f4227', nocciola: '#aa7946', verdi: '#729467', azzurri: '#77aecd', grigi: '#a5b2b6',
  nero: '#292421', castano_scuro: '#553b2d', castano: '#795238', castano_chiaro: '#a27a55',
  biondo_scuro: '#b29764', biondo: '#dcc28e', rosso: '#a65030', grigio: '#b6b2ac'
};
const titolo = valore => NOMI[valore] || (valore.charAt(0).toUpperCase() + valore.slice(1)).replaceAll('_', ' ');
const idCampo = nome => 'car' + nome.charAt(0).toUpperCase() + nome.slice(1);
const numerici = new Set(['ruolo', 'numero', 'eta', 'altezza', 'peso', 'definizione']);

function scelta(nome, etichetta, opzioni, bloccata = false, posto = false) {
  return `<label class="atleta-campo" for="${idCampo(nome)}"><span>${etichetta}${posto ? ` <output class="atleta-posto" data-posto="${nome}"></output>` : ''}</span>
    <select name="${nome}" id="${idCampo(nome)}"${bloccata ? ' disabled' : ''}>
      ${opzioni.map(([id, testo]) => `<option value="${id}">${testo}</option>`).join('')}
    </select></label>`;
}
const opzioni = (nome, etichetta) => scelta(nome, etichetta, OPZIONI_ATLETA[nome].map(v => [v, titolo(v)]));

function palette(nome, etichetta) {
  return `<fieldset class="atleta-palette"><legend>${etichetta} <output data-valore="${nome}"></output></legend>
    <div class="atleta-campioni">${OPZIONI_ATLETA[nome].map((v, i) => `<label title="${titolo(v)}" style="--campione:${TINTE[v]}">
      <input type="radio" name="${nome}" id="${idCampo(nome)}${i}" value="${v}" aria-label="${titolo(v)}"><span aria-hidden="true"></span>
    </label>`).join('')}</div></fieldset>`;
}
function cursore(nome, etichetta, unita) {
  const [min, max] = LIMITI_ATLETA[nome];
  return `<label class="atleta-cursore" for="${idCampo(nome)}"><span>${etichetta} <output for="${idCampo(nome)}" data-valore="${nome}"></output></span>
    <input type="range" id="${idCampo(nome)}" name="${nome}" min="${min}" max="${max}" step="1" data-unita="${unita}"></label>`;
}
function pannelli(modifica) {
  const nazioni = [...squadre].sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  const club = CLUB_CARRIERA.map(squadra).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  const [min, max] = LIMITI_ATLETA.eta;
  const anagrafica = `
    <label class="atleta-campo" for="carNome">Nome<input name="nome" id="carNome" maxlength="18" required pattern=".*\\S.*" autocapitalize="words"></label>
    <label class="atleta-campo" for="carCognome">Cognome<input name="cognome" id="carCognome" maxlength="18" required pattern=".*\\S.*" autocapitalize="words"></label>
    ${scelta('nazionale', 'Nazionalità', nazioni.map(q => [q.codice, q.nome]), modifica, !modifica)}
    ${scelta('club', 'Club', club.map(q => [q.codice, q.nome]), modifica, !modifica)}
    ${scelta('ruolo', 'Ruolo d’elezione', RUOLI.map((v, i) => [i, v]), modifica)}
    ${scelta('mano', 'Mano forte', [['D', 'Destra'], ['S', 'Sinistra']])}
    ${scelta('numero', 'Calottina', Array.from({length: 15}, (_, i) => [i + 1, i + 1]))}
    <label class="atleta-campo" for="carEta">Età (anni)<input type="number" inputmode="numeric" name="eta" id="carEta" min="${min}" max="${max}" required${modifica ? ' disabled' : ''}></label>`;
  return [
    anagrafica,
    cursore('altezza', 'Altezza', 'cm') + cursore('peso', 'Peso', 'kg') + cursore('definizione', 'Definizione muscolare', '') +
      palette('pelle', 'Carnagione') + opzioni('peluria', 'Peluria del corpo'),
    palette('occhi', 'Occhi') + palette('capelli', 'Capelli') +
      opzioni('taglio', 'Lunghezza dei capelli') + opzioni('barba', 'Barba') + palette('sopracciglia', 'Sopracciglia'),
    opzioni('posizioneTatuaggio', 'Posizione') + opzioni('tatuaggio', 'Disegno')
  ].map((contenuto, i) => `<section class="atleta-pannello" id="atleta-pannello-${i}" aria-labelledby="atleta-tab-${i}" role="tabpanel"${i ? ' hidden' : ''}>${contenuto}</section>`).join('');
}

/** La bozza resta separata dalla carriera fino al salvataggio, anche passando da una divisa all’altra. */
export function montaEditorAtleta(contenitore, bozza, {modifica, salva, annulla}) {
  contenitore.innerHTML = `<div class="atleta-editor">
    <section class="atleta-modello" aria-label="Anteprima del giocatore">
      <div class="atleta-divisa"><strong id="atletaNome"></strong><label>Divisa<select id="atletaDivisa" aria-label="Divisa in anteprima">
        <option value="club"></option><option value="nazionale"></option></select></label></div>
      <div id="atletaScena" class="atleta-scena" role="group"></div>
      <div class="atleta-camera" role="group" aria-label="Inquadratura del giocatore">
        <button type="button" class="atleta-ruota" data-ruota="-1" aria-label="Ruota a sinistra" title="Ruota a sinistra">↶</button>
        <div class="seg"><button type="button" data-vista="corpo" aria-pressed="true" class="on">Intero</button>
          <button type="button" data-vista="busto" aria-pressed="false">Busto</button>
          <button type="button" data-vista="viso" aria-pressed="false">Primo piano</button></div>
        <button type="button" class="atleta-ruota" data-ruota="1" aria-label="Ruota a destra" title="Ruota a destra">↷</button>
      </div>
    </section>
    <form class="atleta-form" id="carrieraForm" autocomplete="off">
      <div class="atleta-tabs seg" role="tablist" aria-label="Personalizzazione atleta">
        ${SEZIONI.map((s, i) => `<button type="button" id="atleta-tab-${i}" data-tab="${i}" role="tab" aria-controls="atleta-pannello-${i}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${s}</button>`).join('')}
      </div>
      <div class="atleta-opzioni">${pannelli(modifica)}</div>
      <div class="atleta-azioni"><button class="azione-secondaria" id="atletaAnnulla" type="button">Annulla</button>
        <button class="m-cta corta" type="submit"><span><b>${modifica ? 'Salva modifiche' : 'Inizia la carriera'}</b></span></button></div>
    </form></div>`;

  const form = contenitore.querySelector('form');
  const scena = contenitore.querySelector('#atletaScena');
  const divisa = contenitore.querySelector('#atletaDivisa');
  for (const campo of form.elements) {
    if (!campo.name) continue;
    if (campo.type === 'radio') campo.checked = campo.value === bozza[campo.name];
    else campo.value = bozza[campo.name];
  }

  const squadraMostrata = () => squadra(bozza[divisa.value]);
  const anteprima = montaAnteprimaCarriera(scena, schedaAnteprimaAtleta(bozza), squadraMostrata());
  const tabs = [...form.querySelectorAll('[role=tab]')];
  let angolo = 0;

  function inquadra(scelta) {
    anteprima.inquadra(scelta);
    for (const tasto of contenitore.querySelectorAll('[data-vista]')) {
      const attiva = tasto.dataset.vista === scelta;
      tasto.classList.toggle('on', attiva);
      tasto.setAttribute('aria-pressed', String(attiva));
    }
  }
  function ruota(radianti) {
    anteprima.ruota(radianti);
    angolo = (angolo + radianti) % (2 * Math.PI);
  }
  function mostraTatuaggio() {
    const sede = bozza.posizioneTatuaggio;
    const desiderato = sede === 'schiena' ? Math.PI : sede.startsWith('braccio') ? (sede.endsWith('sinistro') ? 1 : -1) * Math.PI / 3 : 0;
    ruota(desiderato - angolo);
  }
  function apriSezione(indice) {
    for (const [i, tab] of tabs.entries()) {
      tab.setAttribute('aria-selected', String(i === indice));
      tab.tabIndex = i === indice ? 0 : -1;
      form.querySelector('#' + tab.getAttribute('aria-controls')).hidden = i !== indice;
    }
    form.querySelector('.atleta-opzioni').scrollTop = 0;
    inquadra(['corpo', 'corpo', 'viso', 'busto'][indice]);
    if (indice === 3) mostraTatuaggio();
    else ruota(-angolo);
  }
  // v2.66: scegliendo squadra, ruolo ed età si vede subito se si giocherà
  function aggiornaPosto() {
    for (const [nome, club] of [['club', true], ['nazionale', false]]) {
      const { presenza } = postoInSquadra({codice: bozza[nome], id: '', ruolo: bozza.ruolo, eta: bozza.eta, club, valutazione: ovr(statistichePartenza(bozza.ruolo, bozza.eta), bozza.ruolo)});
      const segno = form.querySelector(`[data-posto="${nome}"]`);
      segno.textContent = {titolare: 'Titolare', panchina: 'In panchina', fuori: 'Non convocato'}[presenza];
      segno.className = 'atleta-posto presenza-' + presenza;
    }
  }
  function aggiornaDidascalie() {
    if (!modifica) aggiornaPosto();
    const nome = [bozza.nome, bozza.cognome].filter(Boolean).join(' ');
    contenitore.querySelector('#atletaNome').textContent = '#' + bozza.numero + (nome ? ' · ' + nome : '');
    for (const option of divisa.options) option.textContent = squadra(bozza[option.value]).nome;
    scena.setAttribute('aria-label', [nome || 'Atleta', RUOLI[bozza.ruolo], bozza.altezza + ' centimetri', bozza.peso + ' chili', 'divisa ' + squadraMostrata().nome].join(', '));
    for (const uscita of form.querySelectorAll('[data-valore]')) {
      const nome = uscita.dataset.valore, campo = form.elements.namedItem(nome), valore = bozza[nome];
      let testo;
      if (nome === 'definizione') {
        testo = valore === 0 ? 'Naturale' : valore < 0 ? Math.abs(valore) + '% più morbida' : valore + '% più marcata';
      } else testo = campo.type === 'range' ? valore + ' ' + campo.dataset.unita : titolo(valore);
      uscita.textContent = testo;
      if (campo.type === 'range') campo.setAttribute('aria-valuetext', testo);
    }
    for (const sede of form.elements.posizioneTatuaggio.options) {
      const motivo = bozza.tatuaggi[sede.value];
      sede.textContent = motivo ? titolo(sede.value) + ' · ' + titolo(motivo) : titolo(sede.value);
    }
  }
  function aggiornaCampo(e) {
    const campo = e.target, nome = campo.name;
    if (!nome || campo.disabled) return;
    if (campo.type === 'number' && !campo.validity.valid) return;
    const valore = numerici.has(nome) ? Number(campo.value) : campo.value;
    if (bozza[nome] === valore) return;
    bozza[nome] = valore;
    if (nome === 'posizioneTatuaggio') {
      bozza.tatuaggio = bozza.tatuaggi[valore] || 'nessuno';
      form.elements.tatuaggio.value = bozza.tatuaggio;
    } else if (nome === 'tatuaggio') {
      if (valore === 'nessuno') delete bozza.tatuaggi[bozza.posizioneTatuaggio];
      else bozza.tatuaggi[bozza.posizioneTatuaggio] = valore;
    }
    if (nome === 'club' || nome === 'nazionale') divisa.value = nome;
    aggiornaDidascalie();
    if (nome === 'nome' || nome === 'cognome' || nome === 'eta') return;
    if (nome === 'tatuaggio' || nome === 'posizioneTatuaggio') {
      inquadra('busto');
      mostraTatuaggio();
    }
    anteprima.aggiorna(schedaAnteprimaAtleta(bozza), squadraMostrata());
  }
  aggiornaDidascalie();
  form.addEventListener('input', aggiornaCampo);
  form.addEventListener('change', aggiornaCampo);
  divisa.onchange = () => {
    aggiornaDidascalie();
    anteprima.aggiorna(schedaAnteprimaAtleta(bozza), squadraMostrata());
  };
  tabs.forEach((tab, i) => {
    tab.onclick = () => apriSezione(i);
    tab.onkeydown = e => {
      const indice = {ArrowRight: (i+1) % tabs.length, ArrowLeft: (i+tabs.length-1) % tabs.length, Home: 0, End: tabs.length-1}[e.key];
      if (indice === undefined) return;
      e.preventDefault(); apriSezione(indice); tabs[indice].focus();
    };
  });

  for (const b of contenitore.querySelectorAll('[data-ruota]')) b.onclick = () => ruota(Number(b.dataset.ruota) * Math.PI / 6);
  for (const b of contenitore.querySelectorAll('[data-vista]')) b.onclick = () => inquadra(b.dataset.vista);
  let puntatore = null, ultimoX = 0;
  scena.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    puntatore = e.pointerId; ultimoX = e.clientX; scena.setPointerCapture(puntatore);
  };
  scena.onpointermove = e => {
    if (e.pointerId !== puntatore) return;
    ruota((e.clientX - ultimoX) * Math.PI * 2 / scena.clientWidth);
    ultimoX = e.clientX;
  };
  scena.onlostpointercapture = () => { puntatore = null; };

  // La verifica nativa deve poter portare il fuoco su un campo obbligatorio anche da un'altra scheda.
  form.addEventListener('invalid', e => {
    const pannello = e.target.closest('[role=tabpanel]');
    if (pannello?.hidden) apriSezione(tabs.findIndex(tab => tab.getAttribute('aria-controls') === pannello.id));
  }, true);
  form.onsubmit = e => { e.preventDefault(); salva(bozza); };
  form.querySelector('#atletaAnnulla').onclick = annulla;
  return () => { anteprima.dispose(); contenitore.replaceChildren(); };
}
