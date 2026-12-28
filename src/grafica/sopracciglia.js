import { TextureLoader } from 'three';

// Il materiale legge questa texture dal primo fotogramma. Campo e panchina
// aspettano lo stesso caricamento, avviato soltanto quando servono i modelli.
export let atlanteSopracciglia = null;
let caricamento;

export function caricaSopracciglia() {
  caricamento ??= new TextureLoader().loadAsync(new URL('./modelli/sopracciglia.png', import.meta.url).href)
    .then(texture => { atlanteSopracciglia = texture; })
    .catch(errore => {
      // Se il dettaglio manca, resta leggibile la pelle del modello originale.
      caricamento = null;
      console.warn('Caricamento sopracciglia', errore);
    });
  return caricamento;
}
