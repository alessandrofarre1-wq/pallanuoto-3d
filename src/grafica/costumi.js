// Un solo atlante locale per slip, pannelli delle calotte e toppe degli accappatoi.
import * as THREE from 'three';
import { stampaCostume } from '../dati/bandiere.js';
import dati from '../dati/squadre.json';
import CLUB from '../dati/club.json';
import { LEGGENDE } from '../dati/leggende.js';
import { STAMPE_DIVISE, svgTessuto } from './stampe-divise.js';

const elenco=[...dati.squadre,
  ...[...CLUB.club,...LEGGENDE].map(c=>({ codice:c.codice, coloriBandiera:c.colori, costume:c.colori[0].toUpperCase()==='#FFFFFF'?c.colori[1]:c.colori[0], club:true }))];
const disegni=new Map();
function tessera(svg){
  if(!disegni.has(svg))disegni.set(svg,disegni.size);
  return disegni.get(svg);
}
const celle=elenco.map(s=>{
  const toppa=tessera(stampaCostume(s.codice)), kit=STAMPE_DIVISE[s.codice];
  const pezzo=disegno=>disegno?tessera(svgTessuto(disegno)):null;
  const fronte=pezzo(kit?.fronte)??toppa,retro=pezzo(kit?.retro)??fronte;
  return {toppa,fronte,retro,fronteScuro:pezzo(kit?.scura?.[0])??fronte,retroScuro:pezzo(kit?.scura?.[1])??retro,
    calottaChiara:pezzo(kit?.calotte?.[0]),calottaScura:pezzo(kit?.calotte?.[1])};
});
const LATO=1024, COLONNE=Math.ceil(Math.sqrt(disegni.size/1.5));
const RIGHE=Math.ceil(disegni.size/COLONNE), LARGHEZZA=Math.floor(LATO/COLONNE), ALTEZZA=Math.floor(LATO/RIGHE);
const DISEGNO_A=Math.min(ALTEZZA-6,Math.floor((LARGHEZZA-10)/1.5)), DISEGNO_L=Math.round(DISEGNO_A*1.5);
const tela=document.createElement('canvas'); tela.width=tela.height=LATO;
const ctx=tela.getContext('2d');
export const atlanteCostumi=new THREE.CanvasTexture(tela);
atlanteCostumi.colorSpace=THREE.SRGBColorSpace; atlanteCostumi.anisotropy=4;
const angolo=i=>[i%COLONNE*LARGHEZZA+5,Math.floor(i/COLONNE)*ALTEZZA+3];
const origine=i=>{
  if(i==null)return [-1,-1];
  const [x,y]=angolo(i);return [x/LATO,1-(y+DISEGNO_A)/LATO];
};
const profili=new Map(elenco.map((s,i)=>{
  const c=celle[i];
  return [s.codice,Object.freeze({
    codice:s.codice,base:parseInt(s.costume.slice(1),16),club:!!s.club,coloriBandiera:s.coloriBandiera,calottine:s.calottine,
    rettangolo:Object.freeze([...origine(c.toppa),DISEGNO_L/LATO,DISEGNO_A/LATO]),
    slipChiaro:Object.freeze([...origine(c.fronte),...origine(c.retro)]),
    slipScuro:Object.freeze([...origine(c.fronteScuro),...origine(c.retroScuro)]),
    pannelloChiaro:Object.freeze(origine(c.calottaChiara)),pannelloScuro:Object.freeze(origine(c.calottaScura)),
  })];
}));
export function profiloCostume(codice){
  const p=profili.get(codice);
  if(!p) throw new Error(`Costume della squadra non disponibile: ${codice}`);
  return p;
}
export const costumiPronti=Promise.all([...disegni].map(([svg,i])=>new Promise((resolve,reject)=>{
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
    atlanteCostumi.needsUpdate=true; resolve();
  };
  img.onerror=()=>reject(new Error(`Stampa della divisa non caricata: tessera ${i}`));
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}))).then(()=>Object.freeze({ nazionali:dati.squadre.length, club:CLUB.club.length, leggende:LEGGENDE.length, larghezza:LATO, altezza:LATO, colonne:COLONNE, righe:RIGHE }));
