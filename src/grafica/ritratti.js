// Visi dei giocatori per le schermate dei menu (v1.78, Ale: «facciamo vedere il viso dei giocatori»). Un solo corpo di servizio, fuori
// dalla vasca, prende i colori e l'aspetto di ogni atleta e si fa ritrarre: tutti i visi in un disegno solo, sulla tela del gioco, che in
// quel momento è coperta dal menu (niente seconda scheda grafica né immagini da scaricare). Restano in memoria finché la squadra non cambia.
import * as THREE from 'three';
import { colora } from '../giocatori.js';
import { luceCielo, renderer, scene, sun } from './scena.js';
import { makePlayerMesh } from './modello.js';
import { modelloPronto } from './corpo.js';

const COLONNE=7, LATO=160;                    // riquadri per fila; pixel di ogni viso
const visi=new Map();                         // chiave dell'atleta → tela con il suo viso
let studio=null;
const chiave=(t,g)=>`${t.codice}|${t.calottina?.css}|${g.id??''}|${g.num}|${g.nome}`;
function apriStudio(t){
  if(studio) return studio;
  const R=makePlayerMesh(1,t), S=new THREE.Scene(), cielo=luceCielo.clone(), luce=sun.clone();
  S.add(R.g,cielo,luce); luce.position.set(6,5,4); S.environment=scene.environment; S.environmentIntensity=scene.environmentIntensity;
  R.g.position.set(0,2,0);
  const V=R.corpo.viso; if(V) for(const [forma,peso] of [['sorriso_d',.35],['sorriso_s',.35],['guance_su',.2]]) if(forma in V.indici) V.pesi[V.indici[forma]]=peso;
  return studio={ R,S,camera:new THREE.PerspectiveCamera(12.5,1,.1,20) };
}
// ognuno ha la sua altezza: la camera si mette ogni volta davanti al viso, un po' di lato perché si legga il numero sulla calottina
const _testa=new THREE.Vector3();
function inquadra({R,camera}){
  R.g.updateWorldMatrix(true,true); R.corpo.ossa.testa.getWorldPosition(_testa); const alto=_testa.y+.115*R.g.scale.y;
  camera.position.set(_testa.x+1.78,alto+.1,_testa.z+.98); camera.lookAt(_testa.x+.02,alto,_testa.z+.01);
}
// prepara i visi che mancano; con il modello non ancora caricato non fa nulla (al suo posto resta il numero)
export function preparaVisi(t,schede){
  if(!modelloPronto) return;
  const mancano=schede.filter(g=>!visi.has(chiave(t,g))); if(!mancano.length) return;
  if(visi.size>64) visi.clear();
  const {R,S,camera}=apriStudio(t), tela=renderer.domElement, dpr=renderer.getPixelRatio(), auto=renderer.autoClear, porto=renderer.getViewport(new THREE.Vector4());
  S.environment=scene.environment;
  const righe=Math.ceil(mancano.length/COLONNE), px=Math.floor(Math.min(LATO,tela.width/COLONNE,tela.height/righe)), lato=px/dpr;
  if(px<24) return;
  try{
    renderer.autoClear=false; renderer.setScissorTest(true); const altezza=tela.height/dpr;
    mancano.forEach((g,k)=>{ const x=(k%COLONNE)*lato, y=altezza-(Math.floor(k/COLONNE)+1)*lato;
      colora(R,t,g.ruolo===0,g.num,g); inquadra(studio); renderer.setViewport(x,y,lato,lato); renderer.setScissor(x,y,lato,lato);
      S.background=SFONDO; renderer.clear(); renderer.render(S,camera); });
    mancano.forEach((g,k)=>{ const c=document.createElement('canvas'); c.width=c.height=px;
      c.getContext('2d').drawImage(tela,(k%COLONNE)*px,Math.floor(k/COLONNE)*px,px,px,0,0,px,px); visi.set(chiave(t,g),c); });
  }finally{ renderer.setScissorTest(false); renderer.setViewport(porto); renderer.autoClear=auto; }
}
const SFONDO=new THREE.Color(0x1f6f9c);
// disegna il viso nella tela data (class="viso"); false se il viso non c'è ancora
export function mostraViso(tela,t,g){
  const c=visi.get(chiave(t,g)); if(!c||!tela) return false;
  tela.width=c.width; tela.height=c.height; tela.getContext('2d').drawImage(c,0,0); return true;
}
