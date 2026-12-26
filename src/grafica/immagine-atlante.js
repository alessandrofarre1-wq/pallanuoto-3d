import { pennello } from './dintorni.js';

// La scena usa subito l'atlante di base. La fotografia o il mosaico si decodifica
// al primo ingresso e rimane disponibile per le successive visite all'impianto.
export function caricatoreImmagineAtlante(url) {
  let pronta;
  return (mappa, zona) => {
    if (!pronta) {
      const immagine = new Image();
      immagine.src = url;
      pronta = immagine.decode().then(() => immagine, () => null);
    }

    let attiva = true;
    const disattiva = () => { attiva = false; };
    mappa.addEventListener('dispose', disattiva);
    return pronta.then(immagine => {
      mappa.removeEventListener('dispose', disattiva);
      if (!attiva || !immagine) return false;
      pennello(mappa.image).drawImage(immagine, ...zona);
      mappa.needsUpdate = true;
      return true;
    });
  };
}
