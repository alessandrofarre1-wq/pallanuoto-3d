import { TextureLoader } from 'three';

const loader = new TextureLoader();
export const uAtlanteSopracciglia = {value:null};
export const uAtlanteBarba = {value:null};

// Campo e panchina condividono la texture e l'uniforme. Anche un materiale
// già in scena riceve l'immagine dopo un nuovo tentativo di caricamento.
function preparaTrama(uniforme, url) {
  let richiesta;
  return () => {
    richiesta ??= loader.loadAsync(url.href)
      .then(texture => { uniforme.value=texture; })
      .catch(errore => {
        richiesta=null;
        console.warn('Caricamento trama del volto',url.pathname,errore);
      });
    return richiesta;
  };
}

const sopracciglia=preparaTrama(uAtlanteSopracciglia,new URL('./modelli/sopracciglia.png',import.meta.url));
const barba=preparaTrama(uAtlanteBarba,new URL('./modelli/barba.png',import.meta.url));
export function caricaTrameVolto() {
  return Promise.all([sopracciglia(),barba()]);
}
