// RICALCOLI DELLE OSSA (v3.00). Ale, 1/1: «riduci gli updateWorldMatrix ripetuti»; 2/1: i vincoli c'erano, ma contavano solo oggetti e triangoli, e
// le correzioni dei movimenti non si toccano. Per sapere dov'è un osso nel mondo three risale ogni volta fino alla radice e rifà il conto di tutti
// quelli sopra (getWorldPosition, getWorldQuaternion, updateWorldMatrix): chi chiede tre cose di fila allo stesso braccio rifà tre volte la stessa
// strada, con gli stessi numeri. Qui ci sono gli attrezzi per non rifarla. I numeri che escono sono gli stessi, cifra per cifra: la prova
// `npm run ossa-ricalcoli` gioca la partita fissa con e senza queste scorciatoie (?senza=scorciatoie) e confronta tutte le ossa e tutta la scena,
// immagine per immagine; poi conta i ricalcoli per immagine e li tiene sotto RICALCOLI_OSSA.tetto. È il terzo limite, con oggetti e triangoli:
// un passo nuovo che lo supera si chiede ad Ale.
import * as THREE from 'three';
import { SENZA } from '../misura.js';
export const SCORCIATOIE=!SENZA.scorciatoie;
// tetto: ricalcoli della posizione di un nodo per immagine, in media sulle 4.200 immagini della partita fissa con i suoi due gol e i replay
// (misurati nella v3.00: 16.804; senza scorciatoie 23.817; nel solo gioco, senza replay, circa 20.700 contro 29.300)
export const RICALCOLI_OSSA=Object.freeze({ tetto:17300, immagini:4200 });
const _p=new THREE.Vector3(),_s=new THREE.Vector3();
// Aggiorna la catena da «fermo» (escluso) fino a «n». Vale solo se «fermo» e tutti quelli sopra di lui sono già aggiornati e da allora nessuno
// li ha mossi: allora dà gli stessi numeri di n.updateWorldMatrix(true,false). Se «fermo» non è sopra «n» risale fino in cima, come three.
function catena(n,fermo){ if(n===fermo||n===null) return; catena(n.parent,fermo); n.updateWorldMatrix(false,false); }
export const aggiornaDa=SCORCIATOIE?catena:n=>{ if(n!==null) n.updateWorldMatrix(true,false); };
// L'orientamento nel mondo di un osso già aggiornato, senza risalire: lo stesso conto di getWorldQuaternion
export const quatMondo=SCORCIATOIE?(o,out)=>(o.matrixWorld.decompose(_p,out,_s),out):(o,out)=>o.getWorldQuaternion(out);
