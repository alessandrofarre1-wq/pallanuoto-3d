// Un solo atlante locale per le bandiere sui costumi: stessi SVG del menu, nessun oggetto 3D aggiunto.
// Nazionali, club e formazioni storiche condividono la stessa texture 1024×1024.
import * as THREE from 'three';
import { stampaCostume } from '../dati/bandiere.js';
import dati from '../dati/squadre.json';
import CLUB from '../dati/club.json';
import { LEGGENDE } from '../dati/leggende.js';

const LATO=1024, COLONNE=6;
const elenco=[...dati.squadre,
  ...[...CLUB.club,...LEGGENDE].map(c=>({ codice:c.codice, coloriBandiera:c.colori, costume:c.colori[0].toUpperCase()==='#FFFFFF'?c.colori[1]:c.colori[0], club:true }))];
const RIGHE=Math.ceil(elenco.length/COLONNE), LARGHEZZA=Math.floor(LATO/COLONNE), ALTEZZA=Math.floor(LATO/RIGHE);
const DISEGNO_A=Math.min(ALTEZZA-6,106), DISEGNO_L=Math.round(DISEGNO_A*1.5);
const tela=document.createElement('canvas'); tela.width=tela.height=LATO;
const ctx=tela.getContext('2d');
ctx.fillStyle='#fff'; ctx.fillRect(0,0,LATO,LATO);
export const atlanteCostumi=new THREE.CanvasTexture(tela);
atlanteCostumi.colorSpace=THREE.SRGBColorSpace; atlanteCostumi.anisotropy=4;
// Estendiamo il colore dell’orlo nel margine di ogni cella per filtrare la stampa anche a distanza.
const angolo=i=>[i%COLONNE*LARGHEZZA+5,Math.floor(i/COLONNE)*ALTEZZA+3];
const profili=new Map(elenco.map((s,i)=>{ const [x,y]=angolo(i); return [s.codice,Object.freeze({
  codice:s.codice, base:parseInt(s.costume.slice(1),16), club:!!s.club,
  coloriBandiera:s.coloriBandiera, calottine:s.calottine,
  rettangolo:Object.freeze([x/LATO,1-(y+DISEGNO_A)/LATO,DISEGNO_L/LATO,DISEGNO_A/LATO]),
})]; }));
export function profiloCostume(codice){
  const p=profili.get(codice);
  if(!p) throw new Error(`Costume della squadra non disponibile: ${codice}`);
  return p;
}
// Si può attendere nei controlli e nelle fotografie: la creazione dei corpi non dipende dal caricamento degli SVG.
export const costumiPronti=Promise.all(elenco.map((s,i)=>new Promise((resolve,reject)=>{
  const img=new Image();
  img.onload=()=>{
    const [x,y]=angolo(i);
    ctx.drawImage(img,x,y,DISEGNO_L,DISEGNO_A);
    ctx.imageSmoothingEnabled=false;
    const sotto=y+DISEGNO_A, destra=x+DISEGNO_L;
    ctx.drawImage(tela,x,y,DISEGNO_L,1, x,y-3,DISEGNO_L,3);
    ctx.drawImage(tela,x,sotto-1,DISEGNO_L,1, x,sotto,DISEGNO_L,ALTEZZA-DISEGNO_A-3);
    ctx.drawImage(tela,x,y-3,1,ALTEZZA, x-5,y-3,5,ALTEZZA);
    ctx.drawImage(tela,destra-1,y-3,1,ALTEZZA, destra,y-3,LARGHEZZA-DISEGNO_L-5,ALTEZZA);
    ctx.imageSmoothingEnabled=true;
    atlanteCostumi.needsUpdate=true; resolve(s.codice);
  };
  img.onerror=()=>reject(new Error(`Bandiera sul costume non caricata: ${s.codice}`));
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(stampaCostume(s.codice));
}))).then(()=>Object.freeze({ nazionali:dati.squadre.length, club:CLUB.club.length, leggende:LEGGENDE.length, larghezza:LATO, altezza:LATO, colonne:COLONNE, righe:RIGHE }));
