import './apertura.css';

const SESSIONE = 'waterpolo7-apertura-vista';
const edizione = import.meta.env.VITE_EDIZIONE_FILM;
const ATTESA_AVVIO_MS = 8000;
const ATTESA_RIPRESA_MS = 4000;

export function mostraApertura() {
  const dialogo = document.getElementById('aperturaFilm');
  const movimento = matchMedia('(prefers-reduced-motion: reduce)');
  if (!dialogo || !dialogo.showModal || dialogo.open || document.hidden || movimento.matches) return;
  try {
    if (sessionStorage.getItem(SESSIONE) === edizione) return;
    sessionStorage.setItem(SESSIONE, edizione);
  } catch { /* Il modulo di avvio gira una sola volta anche senza memoria di sessione. */ }

  const video = dialogo.querySelector('video');
  const salta = document.getElementById('aperturaSalta');
  const audio = document.getElementById('aperturaAudio');
  const menu = document.getElementById('menu');
  const menuInerte = menu.inert;
  const eventi = new AbortController();
  const opzioni = {signal:eventi.signal};
  let timer, fotogramma, ultimoTempo = -1;

  function chiudi() {
    if (eventi.signal.aborted) return;
    eventi.abort();
    clearTimeout(timer);
    cancelAnimationFrame(fotogramma);
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (dialogo.open) dialogo.close();
    menu.inert = menuInerte;
    // Anche se i dieci secondi dell'avviso sono già passati, installazione.js
    // rivaluta la Home quando la classe del body cambia.
    document.body.classList.remove('film-in-apertura');
  }
  function sorvegliaRiproduzione() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      // Durante il caricamento del gioco il browser può ritardare timeupdate
      // anche mentre il decoder continua a riprodurre le immagini.
      if (video.currentTime > ultimoTempo) controllaAvanzamento();
      else chiudi();
    }, ultimoTempo > 0 ? ATTESA_RIPRESA_MS : ATTESA_AVVIO_MS);
  }
  function controllaAvanzamento() {
    if (ultimoTempo === video.currentTime) return;
    ultimoTempo = video.currentTime;
    sorvegliaRiproduzione();
  }
  function cambiaAudio() {
    video.muted = !video.muted;
    audio.textContent = video.muted ? 'Attiva audio' : 'Disattiva audio';
    // Safari può sospendere il video nel passaggio ad audio attivo. play()
    // viene chiamato nello stesso gesto con cui l'utente ha scelto di sentirlo.
    if (video.paused) video.play().catch(chiudi);
  }
  function tastiera(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    e.stopImmediatePropagation();
    if (!['Escape','Enter',' '].includes(e.key)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.key !== 'Escape' && document.activeElement === audio) cambiaAudio();
    else chiudi();
  }
  // Il salto avviene al rilascio, così la stessa pressione del gamepad
  // non può anche attivare il primo pulsante della Home.
  function tastiPad() {
    try {
      return [...(navigator.getGamepads?.() || [])].some(p => p && [0,1,9].some(i => p.buttons[i]?.pressed));
    } catch { return false; }
  }
  let premuto = tastiPad(), saltaAlRilascio = false;
  function attendiPad() {
    const ora = tastiPad();
    if (ora && !premuto) saltaAlRilascio = true;
    if (!ora && saltaAlRilascio) { chiudi(); return; }
    premuto = ora;
    fotogramma = requestAnimationFrame(attendiPad);
  }

  salta.addEventListener('click',chiudi,opzioni);
  audio.addEventListener('click',cambiaAudio,opzioni);
  // I metadati possono arrivare prima che un telefono abbia decodificato il primo fotogramma.
  video.addEventListener('loadedmetadata',sorvegliaRiproduzione,opzioni);
  video.addEventListener('timeupdate',controllaAvanzamento,opzioni);
  for (const evento of ['ended','error']) video.addEventListener(evento,chiudi,opzioni);
  dialogo.addEventListener('cancel',e => { e.preventDefault(); chiudi(); },opzioni);
  dialogo.addEventListener('close',chiudi,opzioni);
  window.addEventListener('keydown',tastiera,{...opzioni,capture:true});
  document.addEventListener('visibilitychange',() => { if (document.hidden) chiudi(); },opzioni);
  window.addEventListener('pagehide',chiudi,opzioni);
  movimento.addEventListener('change',e => { if (e.matches) chiudi(); },opzioni);
  document.body.classList.add('film-in-apertura');
  menu.inert = true;
  dialogo.showModal();
  salta.focus({preventScroll:true});
  controllaAvanzamento();
  fotogramma = requestAnimationFrame(attendiPad);
  video.muted = true;
  video.src = `./film/apertura-waterpolo7.mp4?v=${edizione}`;
  video.play().catch(chiudi);
}

mostraApertura();
