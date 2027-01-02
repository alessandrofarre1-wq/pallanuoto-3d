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
//
// v2.97. Ale, 1/1, con le misure sul suo iPhone: senza i giocatori 60 immagini al secondo alla definizione piena, con i giocatori 28-32 alla
// minima. Il peso è nel conto che la scheda grafica fa per ogni punto del corpo; e la sua ipotesi: «nella vista larga salta le correzioni che
// non si vedono … Tienile nei replay e nei primi piani». C'è un terzo livello, LONTANO: chi ha la testa più bassa di 15 puntini (nella TV le
// teste arrivano a 13,7, nell'Arena a 6: tutti), oltre ad avere la lista leggera:
// - è portato dalle ossa da sole, senza la pelle attaccata alle ossa della v2.85 (pelle-atleta.js, pelleSemplice): lì la correzione vale meno
//   di un puntino;
// - non calcola le espressioni del viso (corpo.js, geometriaLontana: gli stessi punti senza le forme del viso).
// A media distanza (teste fra 17 e 21 puntini: Dietro la porta, Regia dinamica) la differenza sulle spalle si vede, e restano pelle ed
// espressioni come nella v2.96. Da vicino, nei replay, negli highlights e nell'esultanza resta tutto. ?senza=larga (misura.js) toglie il terzo
// livello, per misurare.
// v2.98: la prova dei tempi (prova-tempi.js) disegna la stessa immagine in più modi e li misura; qui dice quale, uno alla volta. intero: chi è
// lontano con il programma di tutti; lista: un'altra lista di triangoli per chi è lontano;
// materiale: un altro materiale per chi è lontano (uno per tutti, o una funzione che dà quello di ogni corpo). Fuori dalla prova resta tutto
// spento e il disegno non cambia.
// v2.99. Ale, 2/1, con la tabella della prova sul suo iPhone: l'interruttore della pelle (pelleSemplice) sul telefono toglie poco, perché la
// scheda grafica fa lo stesso tutto il conto; con un materiale semplice i giocatori lontani non costano quasi niente. Chi è lontano si disegna
// con un programma suo (corpo.js, materialeLontano), dove quel conto non c'è. Nella prova «intero» rimette il programma di tutti, come nella v2.98.
import { SENZA } from '../misura.js';

// altezza della testa sullo schermo, in puntini CSS: da «pieno» in su il modello completo, sotto «leggero» quello leggero. Fra i due resta
// quello di prima, così un giocatore sulla soglia non cambia modello a ogni immagine. Allo stesso modo sotto «lontano» si saltano pelle ed
// espressioni, che tornano da «vicino» in su. testa: altezza della testa con la cuffia, in metri
export const DETTAGLIO_CAMPO=Object.freeze({ pieno:24, leggero:21, vicino:17, lontano:15, testa:.24 });
// conProgramma: quanti dei lontani sono disegnati con il loro programma leggero (v2.99)
const stato={ leggeri:0, lontani:0, conProgramma:0, pieni:0 }, vestiti=[];
// v2.99. Ale, 2/1: «telefoni o tablet più performanti devono avere la possibilità di giocare con una grafica migliore». Con la grafica Alta
// (scelta nelle Opzioni, o raggiunta dall'Automatica se il dispositivo tiene le 60 immagini) nessuno è «lontano»: pelle attaccata alle ossa,
// luce del gomito ed espressioni restano a tutti. Su uno schermo grande le teste sono più alte in puntini, e il modello completo arriva da solo.
let pelleATutti=false;
export const varianteProva={ intero:false, lista:null, materiale:null };
export const statoDettaglio=()=>stato;

function scegli(p,camera,scala){
  const K=p?.mesh?.corpo, maglia=K?.maglia;
  if(!maglia||!K.geometriaCampo||p.mesh.riserva||!p.mesh.g.visible||maglia.geometry!==K.geometriaCompleta) return;
  const e=K.ossa.testa.matrixWorld.elements, c=camera.matrixWorldInverse.elements;
  const z=-(c[2]*e[12]+c[6]*e[13]+c[10]*e[14]+c[14]);      // distanza lungo lo sguardo della camera
  const px=z>0?DETTAGLIO_CAMPO.testa*scala/z:Infinity;
  K.campoLeggero=K.campoLeggero?px<DETTAGLIO_CAMPO.pieno:px<DETTAGLIO_CAMPO.leggero;
  if(!K.campoLeggero){ stato.pieni++; return; }
  K.campoLontano=!SENZA.larga&&!pelleATutti&&(K.campoLontano?px<DETTAGLIO_CAMPO.vicino:px<DETTAGLIO_CAMPO.lontano);
  if(K.campoLontano){ maglia.geometry=varianteProva.lista||K.geometriaLontana; K.u.pelleSemplice.value=1; stato.lontani++;
    const scelto=varianteProva.materiale, materiale=typeof scelto==='function'?scelto(K):scelto||(varianteProva.intero?null:K.materialeLontano);
    if(materiale){ K.materialeVero=maglia.material; maglia.material=materiale; if(materiale===K.materialeLontano) stato.conProgramma++; } }
  else maglia.geometry=K.geometriaCampo;
  vestiti.push(K); stato.leggeri++;
}

// Subito prima del disegno. tuttoPieno: replay, highlights ed esultanza, dove la definizione resta alta qualunque sia la distanza;
// graficaAlta: il livello di grafica in uso è Alta
export function vestiLeggeri(giocatori,comparse,camera,altezza,tuttoPieno,graficaAlta=false){
  stato.leggeri=stato.lontani=stato.conProgramma=stato.pieni=0; pelleATutti=graficaAlta;
  if(tuttoPieno||SENZA.leggeri) return stato;
  const scala=altezza/(2*Math.tan(camera.fov*Math.PI/360))*(camera.zoom||1);
  for(const p of giocatori) scegli(p,camera,scala);
  if(comparse) for(const p of comparse) scegli(p,camera,scala);
  return stato;
}
// Subito dopo il disegno: tutti di nuovo con il modello completo
export function svestiLeggeri(){
  for(const K of vestiti){ K.u.pelleSemplice.value=0;
    if(K.materialeVero){ K.maglia.material=K.materialeVero; K.materialeVero=null; }
    if(K.maglia.geometry===K.geometriaCampo||K.maglia.geometry===K.geometriaLontana||K.maglia.geometry===varianteProva.lista) K.maglia.geometry=K.geometriaCompleta; }
  vestiti.length=0;
}
