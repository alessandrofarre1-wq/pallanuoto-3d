import './controller.css';
import {cambiato,letturaPad,neutro,padLocale} from './pad-video.js';

// Gli indici sono quelli del Gamepad API standard, condivisi con input.js sulla TV.
const T = { passa: 0, comando: 1, tiro: 2, speciale: 3, cambia: 4, precisione: 5, timeout: 6, sprint: 7,
  sostituzione: 8, pausa: 9, tattica: 10, su: 12, giu: 13, sinistra: 14, destra: 15 };
const CROCE = [T.su, T.destra, T.giu, T.sinistra];
const INTERVALLO = 120;

function tasto(indice, testo, classe = '', extra = '') {
  return `<button type="button" class="tvp-tasto ${classe}" data-pad="${indice}" ${extra}><span>${testo}</span></button>`;
}
function freccia(indice, nome, segno) {
  return tasto(indice, segno, 'tvp-freccia', `aria-label="${nome}"`);
}
const comandi = `
  <header class="tvp-testata"><h2 data-fase>Menu sulla TV</h2><span class="tvp-fisico" hidden>Gamepad collegato</span>
    ${tasto(T.pausa, 'Pausa', 'tvp-pausa', 'aria-label="Pausa"')}
  </header>
  <div class="tvp-superficie">
    <div class="tvp-movimento">
      <div class="tvp-analogico" data-levetta role="group" aria-label="Levetta di movimento"><i class="tvp-manopola"></i></div>
      <div class="tvp-croce" role="group" aria-label="Navigazione sulla TV">
        ${freccia(T.su, 'Su', '↑')}${freccia(T.sinistra, 'Sinistra', '←')}${freccia(T.destra, 'Destra', '→')}${freccia(T.giu, 'Giù', '↓')}
      </div>
      <span class="tvp-legenda" data-legenda>Seleziona</span>
      ${tasto(T.precisione, 'Precisione', 'tvp-precisione', 'aria-label="Precisione: tieni premuto insieme a Tiro"')}
    </div>
    <div class="tvp-azioni">
      <div class="tvp-griglia gioco">
        ${tasto(T.passa, 'Passa', 'tvp-passa', 'data-mano="passa"')}
        ${tasto(T.tiro, 'Tiro', 'tvp-tiro', 'data-mano="tiro"')}
        ${tasto(T.cambia, 'Cambia', 'tvp-cambia', 'aria-label="Cambia giocatore controllato"')}
        ${tasto(T.sprint, 'Sprint', 'tvp-sprint', 'aria-label="Sprint a tocchi"')}
      </div>
      <div class="tvp-comandi-menu">
        ${tasto(T.passa, 'OK', 'tvp-conferma', 'aria-label="Conferma sulla TV"')}
        ${tasto(T.comando, 'Indietro', 'tvp-indietro')}
      </div>
      <div class="tvp-comandi-rigore">${tasto(T.tiro, 'Tiro', 'tvp-tiro', 'data-mano="rigore"')}<p data-indizio></p></div>
    </div>
  </div>
  <div class="tvp-servizi" aria-label="Altri comandi di partita">
    ${tasto(T.comando, 'Entrata', '', 'data-mano="comando"')}
    ${tasto(T.speciale, 'Palombella', '', 'data-mano="speciale"')}
    <button type="button" class="tvp-tasto tvp-altro" data-apri aria-expanded="false">Schemi e cambi</button>
  </div>
  <div class="tvp-pannello" hidden role="group" aria-label="Schemi e cambi">
    <div class="tvp-titolo-pannello"><h3>Schemi e cambi</h3><button type="button" class="tvp-chiudi" data-chiudi aria-label="Chiudi schemi e cambi">×</button></div>
    <div class="tvp-schemi">${CROCE.map((i, k) => tasto(i, `Schema ${k + 1}`, '', `data-schema="${k}"`)).join('')}</div>
    <div class="tvp-panchina">${tasto(T.tattica, 'Tattica')}${tasto(T.sostituzione, 'Sostituzione')}${tasto(T.timeout, 'Time-out')}</div>
  </div>`;

export function avviaController(elemento, invia) {
  const vista = document.createElement('section');
  vista.className = 'tv-pad'; vista.dataset.modo = 'menu'; vista.setAttribute('aria-label', 'Controller per la TV');
  vista.innerHTML = comandi; elemento.append(vista);
  const $ = s => vista.querySelector(s);
  const leva = $('[data-levetta]'), manopola = $('.tvp-manopola'), pannello = $('.tvp-pannello');
  const passa = $('[data-mano="passa"]');
  const apri = $('[data-apri]'), fisico = $('.tvp-fisico'), interruzione = new AbortController();
  const ascolta = (el, tipo, fn) => el.addEventListener(tipo, fn, { signal: interruzione.signal });
  const pressioni = new Map(), tastiDaRilasciare = new Set(), assiDaCentrare = new Set();
  let ditoLeva = null, asseX = 0, asseY = 0, padFisico = neutro(), ultimo = null, raf;
  let attivo = !document.hidden, chiuso = false, stato = { menu: true, possesso: false, rigore: null };

  function trasmetti(forza = false) {
    if (chiuso || !attivo) return;
    const p = { tipo: 'pad', assi: [...padFisico.assi], tasti: [...padFisico.tasti] };
    if (ditoLeva !== null) {
      const i = stato.rigore === 'parata' ? 2 : 0;
      p.assi[i] = asseX; p.assi[i + 1] = asseY;
    }
    for (const { indice } of pressioni.values()) p.tasti[indice] = 1;
    if (forza || cambiato(p, ultimo)) { ultimo = p; invia(p); }
  }
  const tastiVisivi = [...vista.querySelectorAll('[data-pad]')];
  function mostraFisico() {
    const [x,y] = padFisico.assi;
    let freccia = null;
    if (stato.menu && Math.max(Math.abs(x), Math.abs(y)) >= .55) {
      freccia = Math.abs(x) > Math.abs(y) ? (x < 0 ? T.sinistra : T.destra) : (y < 0 ? T.su : T.giu);
    }
    for (const b of tastiVisivi) {
      const i = Number(b.dataset.pad);
      const grilletto = b.dataset.mano === 'rigore' && (padFisico.tasti[T.sprint] > .5 || (stato.rigore === 'parata' && padFisico.tasti[T.timeout] > .5));
      b.classList.toggle('tvp-pad-premuto', !b.disabled && (padFisico.tasti[i] > .5 || i === freccia || grilletto));
    }
    if (ditoLeva !== null) return;
    const i = stato.rigore === 'parata' ? 2 : 0;
    const ax = padFisico.assi[i], ay = padFisico.assi[i+1];
    const mossa = !stato.menu && Math.hypot(ax, ay) > (stato.rigore === 'parata' ? .12 : .18);
    leva.classList.toggle('tvp-leva-pad', mossa);
    manopola.style.transform = mossa ? `translate(${76*ax}%,${76*ay}%)` : '';
  }
  function leggiFisico() {
    const gp = padLocale(); fisico.hidden = !gp;
    const prima = padFisico;
    padFisico = letturaPad(gp);
    // Dopo pausa, rotazione o perdita di focus un tasto fisicamente tenuto si riabilita al suo rilascio.
    for (const i of tastiDaRilasciare) {
      if (padFisico.tasti[i] <= .1) tastiDaRilasciare.delete(i);
      padFisico.tasti[i] = 0;
    }
    for (const i of assiDaCentrare) {
      if (Math.hypot(padFisico.assi[i], padFisico.assi[i + 1]) <= .18) assiDaCentrare.delete(i);
      padFisico.assi[i] = padFisico.assi[i + 1] = 0;
    }
    if (cambiato(padFisico, prima)) mostraFisico();
  }
  function animazione() {
    if (attivo) { leggiFisico(); trasmetti(); }
    raf = requestAnimationFrame(animazione);
  }
  function centra() {
    ditoLeva = null; asseX = asseY = 0; manopola.style.transform = ''; leva.classList.remove('in-uso');
  }
  function rilascia(id) {
    const premuto = pressioni.get(id);
    if (!premuto) return;
    pressioni.delete(id);
    if (premuto.scarico) passa.classList.remove('tvp-scarico');
    if (![...pressioni.values()].some(p => p.bottone === premuto.bottone)) premuto.bottone.classList.remove('premuto');
  }
  function reset() {
    const gp = letturaPad(padLocale());
    tastiDaRilasciare.clear(); assiDaCentrare.clear();
    gp.tasti.forEach((v, i) => { if (v > .1) tastiDaRilasciare.add(i); });
    for (const i of [0, 2]) if (Math.hypot(gp.assi[i], gp.assi[i + 1]) > .18) assiDaCentrare.add(i);
    for (const id of pressioni.keys()) rilascia(id);
    centra(); padFisico = neutro(); mostraFisico(); ultimo = neutro(); invia(ultimo);
  }
  function sospendi() { if (attivo) { attivo = false; reset(); } }
  function riprendi() { if (!chiuso && !attivo && !document.hidden) { attivo = true; reset(); } }
  function mostraSchemi(on) {
    // Il cambio di pagina sul controller non può lasciare abbassato un tasto di gioco.
    reset(); pannello.hidden = !on; vista.classList.toggle('con-pannello', on); apri.setAttribute('aria-expanded', String(on));
    if (on) $('[data-chiudi]').focus({ preventScroll: true });
    else apri.focus({ preventScroll: true });
  }
  function premi(id, bottone) {
    if (!attivo || bottone.disabled || pressioni.has(id)) return;
    pressioni.set(id, { indice: Number(bottone.dataset.pad), bottone }); bottone.classList.add('premuto'); trasmetti();
  }
  function muoviLeva(e) {
    const r = leva.getBoundingClientRect(), corsa = r.width * .32;
    if (!corsa) return;
    const x = (e.clientX - r.left - r.width / 2) / corsa, y = (e.clientY - r.top - r.height / 2) / corsa;
    const m = Math.max(1, Math.hypot(x, y)); asseX = x / m; asseY = y / m;
    manopola.style.transform = `translate(${asseX * corsa}px,${asseY * corsa}px)`; trasmetti();
  }
  ascolta(vista, 'pointerdown', e => {
    if (e.button !== 0 || !attivo) return;
    const bottone = e.target.closest('[data-pad]');
    if (bottone && !bottone.disabled) { e.preventDefault(); if (e.isTrusted) bottone.setPointerCapture(e.pointerId); premi(e.pointerId, bottone); }
    else if (leva.contains(e.target) && ditoLeva === null) {
      e.preventDefault(); if (e.isTrusted) leva.setPointerCapture(e.pointerId); ditoLeva = e.pointerId; leva.classList.add('in-uso'); muoviLeva(e);
    }
  });
  function sopraPassa(e) {
    return !!(stato.possesso && !stato.rigore && !stato.menu && passa.contains(document.elementFromPoint(e.clientX, e.clientY)));
  }
  ascolta(vista, 'pointermove', e => {
    if (e.pointerId === ditoLeva) { muoviLeva(e); return; }
    const p = pressioni.get(e.pointerId);
    if (p?.indice === T.tiro) {
      p.scarico = sopraPassa(e);
      passa.classList.toggle('tvp-scarico', p.scarico);
    }
  });
  function finisci(e) {
    if (e.pointerId !== ditoLeva && !pressioni.has(e.pointerId)) return;
    const p = pressioni.get(e.pointerId);
    const scelta = p?.bottone.closest('.tvp-pannello');
    // Il passaggio mentre TIRO è tenuto annulla la carica del tiratore in controllo.js.
    const scarico = p?.indice === T.tiro && e.type === 'pointerup' && sopraPassa(e);
    if (scarico) premi('scarico', passa);
    if (e.pointerId === ditoLeva) { centra(); mostraFisico(); }
    else rilascia(e.pointerId);
    trasmetti();
    if (scarico) { rilascia('scarico'); trasmetti(); }
    if (scelta && e.type === 'pointerup' && !pannello.hidden) mostraSchemi(false);
  }
  ascolta(vista, 'pointerup', finisci); ascolta(vista, 'lostpointercapture', finisci);
  ascolta(vista, 'pointercancel', reset);
  ascolta(vista, 'contextmenu', e => e.preventDefault());
  // Enter/Spazio mantengono la carica anche con una tastiera o un pulsante di accessibilità.
  ascolta(vista, 'keydown', e => {
    const bottone = e.target.closest('[data-pad]');
    if (!bottone || ![' ', 'Enter'].includes(e.key)) return;
    e.preventDefault(); if (!e.repeat) premi(e.code || e.key, bottone);
  });
  ascolta(vista, 'keyup', e => {
    const id = e.code || e.key, p = pressioni.get(id);
    if (p) { e.preventDefault(); rilascia(id); trasmetti(); if (p.bottone.closest('.tvp-pannello') && !pannello.hidden) mostraSchemi(false); }
  });
  ascolta(vista, 'focusout', e => {
    for (const [id, p] of pressioni) if (typeof id === 'string' && p.bottone === e.target) { rilascia(id); trasmetti(); }
  });
  ascolta(vista, 'click', e => {
    if (e.target.closest('[data-apri]')) { mostraSchemi(true); return; }
    if (e.target.closest('[data-chiudi]')) { mostraSchemi(false); return; }
    const b = e.target.closest('[data-pad]');
    if (b && !b.disabled && e.detail === 0) { premi('click', b); rilascia('click'); trasmetti(); if (b.closest('.tvp-pannello') && !pannello.hidden) mostraSchemi(false); }
  });
  ascolta(window, 'blur', sospendi); ascolta(window, 'focus', riprendi);
  ascolta(window, 'pagehide', sospendi); ascolta(window, 'pageshow', riprendi);
  ascolta(document, 'visibilitychange', () => document.hidden ? sospendi() : riprendi());
  ascolta(window, 'orientationchange', reset);
  if (screen.orientation) ascolta(screen.orientation, 'change', reset);
  ascolta(window, 'gamepaddisconnected', reset);
  const battito = setInterval(() => { if (attivo) { leggiFisico(); trasmetti(true); } }, INTERVALLO);
  raf = requestAnimationFrame(animazione); trasmetti(true);

  function aggiorna(nuovo) {
    if (chiuso || !nuovo) return;
    const prossimo = { ...stato, ...nuovo };
    const modo = prossimo.menu ? 'menu' : prossimo.rigore ? 'rigore' : 'gioco';
    if (modo !== vista.dataset.modo || prossimo.rigore !== stato.rigore) {
      reset(); pannello.hidden = true; vista.classList.remove('con-pannello'); apri.setAttribute('aria-expanded', 'false');
    }
    stato = prossimo; vista.dataset.modo = modo;
    const parata = stato.rigore === 'parata', attacco = !!stato.possesso;
    $('[data-fase]').textContent = modo === 'menu' ? 'Menu sulla TV' : modo === 'rigore' ? (parata ? 'Rigore in porta' : 'Tiro di rigore') : stato.contesa ? 'Contesa' : attacco ? 'In attacco' : 'In difesa';
    $('[data-legenda]').textContent = modo === 'menu' ? 'Seleziona' : modo === 'rigore' ? 'Mira' : 'Muovi';
    const azione = (nome, label, indice) => { const b = $(`[data-mano="${nome}"]`); b.firstElementChild.textContent = label; b.dataset.pad = indice; };
    azione('passa', attacco ? 'Passa' : 'Contrasta', T.passa);
    azione('tiro', attacco || stato.contesa ? 'Tiro' : 'Cambia', attacco || stato.contesa ? T.tiro : T.cambia);
    $('.tvp-cambia').hidden = !attacco && !stato.contesa;
    azione('comando', attacco ? 'Entrata' : 'Raddoppio', T.comando);
    azione('speciale', attacco ? 'Palombella' : 'Portiere', T.speciale);
    $('[data-mano="speciale"]').disabled = attacco ? stato.palombella === false : stato.uscitaPortiere === false;
    vista.classList.toggle('tvp-in-attacco', attacco && !stato.contesa);
    vista.classList.toggle('tvp-contesa', !!stato.contesa);
    if (stato.rimessa && attacco && modo === 'gioco') $('[data-fase]').textContent = 'Rimessa';
    azione('rigore', parata ? 'Tuffo' : 'Tiro', T.tiro);
    $('[data-indizio]').textContent = parata ? 'Scegli l’angolo e premi Tuffo' : 'Tieni Tiro, mira e rilascia';
    for (const b of vista.querySelectorAll('[data-schema]')) {
      const i = Number(b.dataset.schema); b.disabled = !attacco && i > 0;
      b.firstElementChild.textContent = attacco ? stato.chiamate?.[i] || (i === 3 ? 'Blocco' : `Schema ${i + 1}`) : i === 0 ? 'Aiuto sulla boa' : `Schema ${i + 1}`;
    }
    $('.tvp-pausa').hidden = modo === 'menu';
    mostraFisico();
  }
  aggiorna(stato);
  return { aggiorna, chiudi() {
    if (chiuso) return;
    chiuso = true; cancelAnimationFrame(raf); clearInterval(battito); interruzione.abort(); reset(); vista.remove();
  } };
}
