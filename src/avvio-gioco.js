import './misura-seme.js';
import { haSalvataggiHome } from './chiavi-tornei.js';

// La Home è già impaginata nell'HTML. Il suo motore 3D serve dopo il film.
async function avviaGioco() {
  const home = document.getElementById('vHome');
  let destinazione;
  function ricordaScelta(evento) {
    const bottone = evento.target.closest('button');
    if (!bottone || bottone.disabled) return;
    evento.preventDefault();
    evento.stopImmediatePropagation();
    destinazione ??= bottone;
  }
  // Un tocco subito dopo «Salta» può precedere gli handler del menu.
  home.addEventListener('click',ricordaScelta,true);
  home.setAttribute('aria-busy','true');
  try { await import('./main.js'); }
  finally {
    home.removeEventListener('click',ricordaScelta,true);
    home.removeAttribute('aria-busy');
  }
  if (destinazione?.isConnected && home.classList.contains('on')) destinazione.click();
}

function anticipaRisorse(modello) {
  const presenti = new Set([...document.head.querySelectorAll('link[href]')].map(link => link.href));
  for (const link of modello?.content.querySelectorAll('link') ?? []) {
    const url = new URL(link.getAttribute('href'),document.baseURI).href;
    if (presenti.has(url)) continue;
    if (!link.relList.supports('prefetch')) {
      // Questi file sono tutti della stessa origine. Un preload con la stessa
      // chiave dell'import o del foglio di stile può conservare anche un 503.
      // Così il browser riusa i byte validi e può ripetere una richiesta fallita.
      link.rel = 'preload';
      link.removeAttribute('crossorigin');
    }
    document.head.append(link);
  }
}

function preparaHomeDuranteIlFilm(dialogo) {
  const modello = document.getElementById('risorseHome');
  const video = dialogo.querySelector('video');
  function precarica() {
    const rete = navigator.connection;
    if (!dialogo.open || document.hidden || video.paused || video.currentTime <= 0 ||
        !Number.isFinite(video.duration)) return;
    // Safari non espone sempre il tipo di connessione. Conta il tratto effettivamente
    // in memoria che contiene il fotogramma corrente, anche con richieste Range.
    const buffer = video.buffered;
    for (let i = 0; i < buffer.length; i++) {
      if (buffer.start(i) > video.currentTime || buffer.end(i) < video.duration - 0.25) continue;
      if (!rete?.saveData && !['slow-2g','2g','3g'].includes(rete?.effectiveType)) anticipaRisorse(modello);
      video.removeEventListener('timeupdate',precarica);
      if (haSalvataggiHome()) {
        void import('./home-salvataggi.js').then(({disegnaHome}) => {
          if (dialogo.open) disegnaHome();
        }).catch(() => { /* Alla chiusura il menu rilegge i salvataggi. */ });
      }
      break;
    }
  }
  video.addEventListener('timeupdate',precarica);
  dialogo.addEventListener('close',() => video.removeEventListener('timeupdate',precarica),{once:true});
}

const film = document.getElementById('aperturaFilm');
if (film?.open) {
  preparaHomeDuranteIlFilm(film);
  film.addEventListener('close',avviaGioco,{once:true});
} else void avviaGioco();
