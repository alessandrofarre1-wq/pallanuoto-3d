// Interfaccia del replay: riceve soltanto i dati salvati con il gol.
// Il gesto non si ricava dal nome o dalle caratteristiche del marcatore.
// v1.00: due modi. 'gol' durante l'esultanza dal vivo (badge GOL dorato, niente barra); 'replay' durante le tre riprese (badge
// REPLAY, ripresa «2/3 · LINEA DI TIRO», barra con le tacche degli stacchi). La sigla con il logo copre l'inizio e la fine del
// replay, come i passaggi tra diretta e replay in TV.
import { bandiera } from './dati/bandiere.js';
import { LOGO } from './logo.js';

import { firmeReplay } from './replay-firme.js';

const BADGE_GOL = { decisivo: 'VANTAGGIO', pareggio: 'PAREGGIO', ampioVantaggio: 'ALLUNGO' };
let ui = null, visibile = false, salto = null, saltoRichiesto = false, focusPrima = null;
let avanzamento = -1, ripresa = '', sigla = null, stacco = null;

function richiediSalto() {
  if (!visibile || saltoRichiesto || !salto) return;
  saltoRichiesto = true;
  salto();
}

function creaUI() {
  if (ui) return ui;
  const el = document.createElement('div');
  el.id = 'replayOverlay';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Replay del gol');
  el.innerHTML = `
    <div class="replay-testa">
      <span class="replay-badge"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4 1 10l6 6V4Zm9 0-6 6 6 6V4Z" fill="currentColor"/></svg><span id="replayBadge">REPLAY</span></span>
      <div class="replay-score" aria-label="Punteggio"><span id="replaySquadra"></span><b id="replayPunteggio"></b><span id="replayAvversaria"></span></div>
      <span class="replay-ripresa" id="replayRipresa"></span>
    </div>
    <div class="replay-marchio" aria-hidden="true">${LOGO()}</div>
    <div class="replay-fascia">
      <div class="replay-marcatore" aria-live="polite" aria-atomic="true">
        <div class="replay-identita"><span id="replayBandiera" aria-hidden="true"></span><span id="replayNazione"></span><b id="replayNumero"></b><strong id="replayNome"></strong></div>
        <b id="replayFirma"></b>
      </div>
      <div id="replayProgresso" class="replay-progresso" role="progressbar" aria-label="Avanzamento replay" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i><b class="replay-tacca"></b><b class="replay-tacca"></b></div>
    </div>
    <button type="button" id="replaySalta" aria-label="Salta il replay">Salta<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 4 7 6-7 6V4Zm9 0h2v12h-2V4Z" fill="currentColor"/></svg></button>`;
  document.body.appendChild(el);
  ui = { el, salta: el.querySelector('#replaySalta'), progresso: el.querySelector('#replayProgresso'), tacche: [...el.querySelectorAll('.replay-tacca')] };
  for (const id of ['Squadra', 'Punteggio', 'Avversaria', 'Bandiera', 'Nazione', 'Numero', 'Nome', 'Firma', 'Badge', 'Ripresa']) ui[id] = el.querySelector('#replay' + id);
  ui.salta.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    richiediSalto();
  });
  el.addEventListener('keydown', e => {
    // La pausa resta quella della partita, gestita da input.js anche nel dialogo.
    if (e.code === 'Escape' || e.code === 'KeyP') return;
    e.stopPropagation();
    if (e.code === 'Tab') {
      e.preventDefault();
      ui.salta.focus({ preventScroll: true });
    } else if (e.code !== 'Space' && e.code !== 'Enter') e.preventDefault();
    // Spazio e Invio mantengono il click nativo del pulsante, senza arrivare al gioco.
  });
  // Il fondale intercetta anche i tocchi lontani da Salta: non raggiungono il joystick.
  for (const tipo of ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchend', 'touchcancel'])
    el.addEventListener(tipo, e => e.stopPropagation(), { passive: true });
  el.addEventListener('touchmove', e => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
  el.addEventListener('click', e => e.stopPropagation());
  // Protegge anche un eventuale focus spostato dal browser fuori dal dialogo. v1.00: il bersaglio può non essere un nodo (un tasto
  // inviato alla finestra, come fa il giocatore finto delle prove): è fuori dal dialogo e si ferma come gli altri.
  window.addEventListener('keydown', e => {
    if (!visibile || (e.target instanceof Node && el.contains(e.target)) || e.code === 'Escape' || e.code === 'KeyP') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    ui.salta.focus({ preventScroll: true });
  }, true);
  return ui;
}

// La fascia identifica sempre l'autore della rete, anche quando si inquadra la reazione del portiere.
export function indicaAutoreGol(info, sulPortiere) {
  const nome = String(info.nome || '');
  const testo = sulPortiere ? (nome ? `Gol di ${nome}` : `Gol ${info.squadra}`) : nome;
  ui.Nome.textContent = testo;
  ui.Nome.title = testo;
}

// info: { squadra (marcatore), numero, nome, firma, casa, ospite, punteggio, avversaria }.
// firma deve essere il gesto registrato sul tiro; in sua assenza compare soltanto GOL.
// modo: 'replay' (predefinito), 'gol' (esultanza dal vivo) o 'highlights' (v1.59: fascia del replay con badge proprio, l'esito
// dell'azione in info.esito e le tacche fra un'azione e l'altra); riprese: [{inizio}] per le tacche della barra.
// Passare da 'gol' a 'replay' non sposta il focus di partenza: resta quello di prima del gol.
export function mostraReplay(info = {}, modo = 'replay', riprese = null) {
  const u = creaUI();
  const gol = modo === 'gol', serie = modo === 'highlights';
  u.el.dataset.modo = gol ? 'gol' : 'replay';
  if (serie) u.el.dataset.serie = 'highlights'; else delete u.el.dataset.serie;
  u.el.setAttribute('aria-label', gol ? 'Gol' : serie ? 'Highlights' : 'Replay del gol');
  u.salta.setAttribute('aria-label', serie ? 'Salta gli highlights' : 'Salta il replay');
  u.Badge.textContent = gol ? (BADGE_GOL[info.contestoGol] || 'GOL') : serie ? info.badge || 'HIGHLIGHTS' : 'REPLAY';
  ripresa = ''; u.Ripresa.textContent = '';
  // Le due tacche storiche rimangono per le tre angolature; una quarta
  // immagine (la panchina) compare solo per il gol che l'ha fatta reagire.
  // Gli highlights ne chiedono una fra ogni azione e la successiva.
  while(riprese?.length-1>u.tacche.length){
    const tacca=u.tacche[0].cloneNode();u.progresso.append(tacca);u.tacche.push(tacca);
  }
  u.tacche.forEach((t, i) => {
    const inizio = Number(riprese?.[i + 1]?.inizio);
    t.hidden = !(inizio > 0 && inizio < 1);
    if (!t.hidden) t.style.setProperty('--inizio', String(inizio));
  });
  const squadra = String(info.squadra || '').trim().toUpperCase();
  const firma = String(info.firma || '').trim().toUpperCase();
  if (!visibile) focusPrima = document.activeElement;
  u.Squadra.textContent = String(info.casa || squadra).trim().toUpperCase();
  u.Punteggio.textContent = String(info.punteggio ?? '');
  u.Avversaria.textContent = String(info.ospite || info.avversaria || '').trim().toUpperCase();
  u.Bandiera.innerHTML = /^[A-Z]{3}$/.test(squadra) ? bandiera(squadra, 'replay-bandiera') : '';
  u.Nazione.textContent = squadra;
  u.Numero.textContent = info.numero == null || info.numero === '' ? '' : '#' + info.numero;
  indicaAutoreGol(info, false);
  u.Firma.textContent = serie && info.esito ? info.esito : firmeReplay.has(firma) ? firma : 'GOL';
  u.el.dataset.firma = u.Firma.textContent;
  saltoRichiesto = false;
  visibile = true;
  avanzamento = -1;
  u.el.hidden = false;
  document.body.classList.add('replay');
  aggiornaReplay(0);
  // input.js azzera anche i tasti e i tocchi già premuti entrando nel dialogo.
  u.salta.focus({ preventScroll: true });
}

// Progresso normalizzato 0..1; la barra non produce annunci a ogni fotogramma.
// regia (facoltativa): { passo, riprese, etichetta } della ripresa disegnata, per l'indicazione accanto al badge.
export function aggiornaReplay(progresso, regia = null) {
  if (!ui || !visibile) return;
  if (regia && Number.isInteger(regia.passo) && regia.etichetta) {
    const testo = (regia.riprese > 1 ? `${regia.passo + 1}/${regia.riprese} · ` : '') + String(regia.etichetta).toUpperCase();
    if (testo !== ripresa) { ripresa = testo; ui.Ripresa.textContent = testo; }
  }
  const n = Number(progresso), p = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
  ui.progresso.style.setProperty('--replay-progresso', String(p));
  const percento = Math.round(p * 100);
  if (percento !== avanzamento) {
    avanzamento = percento;
    ui.progresso.setAttribute('aria-valuenow', String(percento));
  }
}

export function nascondiReplay() {
  visibile = false;
  saltoRichiesto = false;
  document.body.classList.remove('replay');
  if (!ui) return;
  const focusNelReplay = ui.el.contains(document.activeElement);
  ui.el.hidden = true;
  if (focusNelReplay) {
    if (focusPrima?.isConnected && focusPrima !== document.body && focusPrima.getClientRects().length) focusPrima.focus({ preventScroll: true });
    else ui.salta.blur();
  }
  focusPrima = null;
}

// v1.00: sigla con il logo, fuori dal dialogo (resta visibile anche quando il replay si chiude). La banda copre tutto lo schermo
// a metà animazione: chi la chiama SIGLA_REPLAY secondi prima di uno stacco lo nasconde.
// titolo (v1.59, facoltativo): la scritta sotto il logo all'inizio degli highlights.
export function siglaReplay(titolo = '') {
  if (!sigla) {
    sigla = document.createElement('div');
    sigla.id = 'replaySigla';
    sigla.setAttribute('aria-hidden', 'true');
    sigla.innerHTML = `<div class="replay-sigla-banda"><div class="replay-sigla-logo">${LOGO()}<b class="replay-sigla-titolo"></b></div></div>`;
    document.body.appendChild(sigla);
  }
  sigla.querySelector('.replay-sigla-titolo').textContent = titolo;
  sigla.classList.remove('vai');
  void sigla.offsetWidth;
  sigla.classList.add('vai');
}

// v1.59: breve dissolvenza al nero fra due azioni degli highlights; a metà lo schermo è coperto e la scena può cambiare.
export function staccoHighlights() {
  if (!stacco) {
    stacco = document.createElement('div');
    stacco.id = 'highlightsStacco';
    stacco.setAttribute('aria-hidden', 'true');
    document.body.appendChild(stacco);
  }
  stacco.classList.remove('vai');
  void stacco.offsetWidth;
  stacco.classList.add('vai');
}

export function registraSalto(fn) {
  salto = typeof fn === 'function' ? fn : null;
}
