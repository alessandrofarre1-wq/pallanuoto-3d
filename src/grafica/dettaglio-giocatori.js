// QUANTO DETTAGLIO DISEGNARE PER CHI È IN CAMPO (v2.96). Ale, 1/1: «la testa la riduci però attento ai replay in cui la definizione deve essere
// alta. Per le gambe, secondo me la fisica del movimento delle gambe sotto l'acqua la devi considerare ma magari le puoi alleggerire nella grafica».
//
// Più di metà dei triangoli di un giocatore sta nella testa (viso, denti, espressioni), che nella vista larga è alta da 5 a 14 puntini.
// Qui si sceglie, giocatore per giocatore e immagine per immagine, con quale lista di triangoli disegnarlo:
// - PICCOLO SULLO SCHERMO (la vista larga della partita): la lista leggera (corpo.js, geometriaCampo): 4.243 triangoli invece di 8.365;
// - GRANDE SULLO SCHERMO, e SEMPRE nei replay, negli highlights e nell'esultanza: il modello completo, come prima.
// Cambia solo la lista dei triangoli: i punti, le ossa e le pose sono gli stessi. Le gambe si muovono esattamente come prima e la partita non
// c'entra. Il modello leggero si mette solo per il disegno e si toglie subito dopo: il resto del gioco (il conto dei triangoli che decide
// quanto pubblico disegnare, il primo piano in alta definizione, il film prima della gara) trova sempre il modello completo. Così il pubblico
// resta quello di prima e i triangoli tolti ai giocatori sono tolti davvero. Riserve e corpi con un altro modello addosso non si toccano.
import { SENZA } from '../misura.js';

// altezza della testa sullo schermo, in puntini CSS: da «pieno» in su il modello completo, sotto «leggero» quello leggero. Fra i due resta
// quello di prima, così un giocatore sulla soglia non cambia modello a ogni immagine. testa: altezza della testa con la cuffia, in metri
export const DETTAGLIO_CAMPO=Object.freeze({ pieno:24, leggero:21, testa:.24 });
const stato={ leggeri:0, pieni:0 }, vestiti=[];
export const statoDettaglio=()=>stato;

function scegli(p,camera,scala){
  const K=p?.mesh?.corpo, maglia=K?.maglia;
  if(!maglia||!K.geometriaCampo||p.mesh.riserva||!p.mesh.g.visible||maglia.geometry!==K.geometriaCompleta) return;
  const e=K.ossa.testa.matrixWorld.elements, c=camera.matrixWorldInverse.elements;
  const z=-(c[2]*e[12]+c[6]*e[13]+c[10]*e[14]+c[14]);      // distanza lungo lo sguardo della camera
  const px=z>0?DETTAGLIO_CAMPO.testa*scala/z:Infinity;
  K.campoLeggero=K.campoLeggero?px<DETTAGLIO_CAMPO.pieno:px<DETTAGLIO_CAMPO.leggero;
  if(!K.campoLeggero){ stato.pieni++; return; }
  maglia.geometry=K.geometriaCampo; vestiti.push(K); stato.leggeri++;
}

// Subito prima del disegno. tuttoPieno: replay, highlights ed esultanza, dove la definizione resta alta qualunque sia la distanza
export function vestiLeggeri(giocatori,comparse,camera,altezza,tuttoPieno){
  stato.leggeri=stato.pieni=0;
  if(tuttoPieno||SENZA.leggeri) return stato;
  const scala=altezza/(2*Math.tan(camera.fov*Math.PI/360))*(camera.zoom||1);
  for(const p of giocatori) scegli(p,camera,scala);
  if(comparse) for(const p of comparse) scegli(p,camera,scala);
  return stato;
}
// Subito dopo il disegno: tutti di nuovo con il modello completo
export function svestiLeggeri(){
  for(const K of vestiti) if(K.maglia.geometry===K.geometriaCampo) K.maglia.geometry=K.geometriaCompleta;
  vestiti.length=0;
}
