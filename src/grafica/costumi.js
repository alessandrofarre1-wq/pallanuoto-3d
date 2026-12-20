// Un solo atlante locale per le bandiere sui costumi: stessi SVG del menu, nessun oggetto 3D aggiunto.
// v1.46: anche gli stemmi dei club (dati/club.json) nello stesso atlante 1024×1024: 6 colonne × 9 righe, celle di 170×113 pixel.
import * as THREE from 'three';
import { bandiera } from '../dati/bandiere.js';
import dati from '../dati/squadre.json';
import CLUB from '../dati/club.json';

const LATO=1024, COLONNE=6, RIGHE=9, LARGHEZZA=170, ALTEZZA=113, DISEGNO_L=160, DISEGNO_A=106;
const elenco=[...dati.squadre.map(s=>({ codice:s.codice, costume:s.costume })),
  ...CLUB.club.map(c=>({ codice:c.codice, costume:c.colori[0].toUpperCase()==='#FFFFFF'?c.colori[1]:c.colori[0], club:true }))];
if(elenco.length>COLONNE*RIGHE) throw new Error('Atlante dei costumi pieno');
const tela=document.createElement('canvas'); tela.width=tela.height=LATO;
const ctx=tela.getContext('2d');
ctx.fillStyle='#fff'; ctx.fillRect(0,0,LATO,LATO);
export const atlanteCostumi=new THREE.CanvasTexture(tela);
atlanteCostumi.colorSpace=THREE.SRGBColorSpace; atlanteCostumi.anisotropy=4;
// Il margine di 5 pixel evita di pescare la bandiera adiacente con il filtro della texture.
const angolo=i=>[i%COLONNE*LARGHEZZA+5,Math.floor(i/COLONNE)*ALTEZZA+3];
const profili=new Map(elenco.map((s,i)=>{ const [x,y]=angolo(i); return [s.codice,Object.freeze({
  codice:s.codice, base:parseInt(s.costume.slice(1),16), club:!!s.club,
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
    const [x,y]=angolo(i); ctx.drawImage(img,x,y,DISEGNO_L,DISEGNO_A);
    atlanteCostumi.needsUpdate=true; resolve(s.codice);
  };
  img.onerror=()=>reject(new Error(`Bandiera sul costume non caricata: ${s.codice}`));
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(bandiera(s.codice).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));
}))).then(()=>Object.freeze({ nazionali:dati.squadre.length, club:CLUB.club.length, larghezza:LATO, altezza:LATO, colonne:COLONNE, righe:RIGHE }));
