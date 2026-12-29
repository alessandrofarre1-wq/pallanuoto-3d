import './apertura.css';

const SESSIONE = 'waterpolo7-apertura-vista';
const edizione = import.meta.env.VITE_EDIZIONE_FILM;
const ATTESA_AVVIO_MS = 8000;
const ATTESA_RIPRESA_MS = 4000;

const FILM_60 = 'apertura-waterpolo7.mp4';
const FILM_30 = 'apertura-waterpolo7-30.mp4';

async function scegliFilm() {
  const media = navigator.mediaCapabilities;
  if (!media?.decodingInfo) return FILM_30;
  try {
    const {supported, smooth, powerEfficient} = await media.decodingInfo({
      type:'file',
      video:{contentType:'video/mp4; codecs="avc1.640020"',width:1280,height:720,bitrate:7200000,framerate:60},
    });
    const touch = matchMedia('(any-pointer: coarse)').matches;
    return supported && smooth && (powerEfficient || (!touch && navigator.hardwareConcurrency > 4)) ? FILM_60 : FILM_30;
  } catch { return FILM_30; }
}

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
  let timer, attesaProfilo, ricercaPad, fotogramma, ultimoTempo = -1;

  function chiudi() {
    if (eventi.signal.aborted) return;
    eventi.abort();
    clearTimeout(attesaProfilo);
    clearTimeout(ricercaPad);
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
  function avviaFilm(nome) {
    if (eventi.signal.aborted || video.hasAttribute('src')) return;
    clearTimeout(attesaProfilo);
    video.src = `./film/${nome}?v=${edizione}`;
    video.play().catch(chiudi);
  }
  function cambiaAudio() {
    video.muted = !video.muted;
    audio.textContent = video.muted ? 'Attiva audio' : 'Disattiva audio';
    // Safari può sospendere il video nel passaggio ad audio attivo. play()
    // viene chiamato nello stesso gesto con cui l'utente ha scelto di sentirlo.
    if (!video.hasAttribute('src')) avviaFilm(FILM_30);
    else if (video.paused) video.play().catch(chiudi);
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
    let presente = false;
    try {
      for (const pad of navigator.getGamepads?.() || []) {
        if (!pad?.connected) continue;
        presente = true;
        if ([0,1,9].some(i => pad.buttons[i]?.pressed)) return true;
      }
    } catch { /* Il browser può bloccare l’accesso al gamepad. */ }
    return presente ? false : null;
  }
  let premuto = tastiPad() === true, saltaAlRilascio = false;
  function attendiPad() {
    cancelAnimationFrame(fotogramma);
    clearTimeout(ricercaPad);
    const ora = tastiPad();
    if (ora === null) {
      premuto = saltaAlRilascio = false;
      // Alcuni browser rendono visibile il pad soltanto al primo comando.
      ricercaPad = setTimeout(attendiPad,400);
      return;
    }
    if (ora && !premuto) saltaAlRilascio = true;
    if (!ora && saltaAlRilascio) { chiudi(); return; }
    premuto = ora;
    fotogramma = requestAnimationFrame(attendiPad);
  }

  window.addEventListener('gamepadconnected',attendiPad,opzioni);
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
  attendiPad();
  video.muted = true;
  // Il primo tocco può avviare subito il film mentre il browser valuta i 60 fps.
  attesaProfilo = setTimeout(() => avviaFilm(FILM_30),350);
  scegliFilm().then(avviaFilm);
}

mostraApertura();
