import { TextureLoader } from 'three';

// Dati lineari: sotto ci sono pelle e maschera ricavate dall'atlante HD, sopra
// le due trame di peli. I mipmap integrano i singoli peli nelle riprese lunghe.
export const atlanteSopracciglia = new TextureLoader().load(new URL('./modelli/sopracciglia.png',import.meta.url).href);
