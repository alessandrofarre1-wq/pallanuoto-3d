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
const film = document.getElementById('aperturaFilm');
if (film?.open) film.addEventListener('close',avviaGioco,{once:true});
else void avviaGioco();
