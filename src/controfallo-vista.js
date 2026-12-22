// CONTROFALLO SUL CAMPO (v1.56, Ale: «non si capiscono molto bene i controfallo»). Due etichette, una dopo l'altra: al
// fischio quella rossa «CONTROFALLO» sopra chi l'ha commesso, poi «PALLA …» sopra chi batte, con le frecce verso la porta da
// attaccare. Insieme si accavallavano, perché di solito i due sono addosso. Solo interfaccia: due riquadri HTML spostati con la
// camera del fotogramma, nessun oggetto in più nella scena e nessuna regola.
import * as THREE from 'three';
import { camera } from './grafica/scena.js';
import { game, goalX } from './stato.js';

// «colpa» = secondi di gioco dal fischio in cui si guarda chi ha fatto controfallo (circa 1,1 s veri)
const _v=new THREE.Vector3(), MARGINE=8, COLPA=1.4;
let autore=null, palla=null, ripresa=null;
function etichetta(classe){
  const el=document.createElement('div'); el.className='segno-campo '+classe; el.setAttribute('aria-hidden','true');
  document.body.appendChild(el); return el;
}
// punto dello schermo sopra la testa di un giocatore; null se è dietro la camera
function sopra(p,y=1.05){
  _v.set(p.x,y,p.z).project(camera);
  return _v.z>1?null:{x:(_v.x+1)/2*innerWidth,y:(1-_v.y)/2*innerHeight};
}
function posa(el,q){
  if(!q){ el.classList.remove('on'); return; }
  el.classList.add('on');
  const w=el.offsetWidth, h=el.offsetHeight;
  const x=Math.min(innerWidth-w/2-MARGINE,Math.max(w/2+MARGINE,q.x)), y=Math.min(innerHeight-MARGINE,Math.max(h+MARGINE,q.y));
  el.style.transform=`translate(${(x-w/2).toFixed(1)}px,${(y-h).toFixed(1)}px)`;
}
export function aggiornaSegniControfallo(){
  const r=game.state==='stop'&&game.rimessaLaterale?.tipo==='controfallo'?game.rimessaLaterale:null;
  if(!r){ if(ripresa){ ripresa=null; autore.classList.remove('on'); palla.classList.remove('on'); } return; }
  if(!autore){ autore=etichetta('colpa'); autore.textContent='CONTROFALLO'; palla=etichetta('palla'); }
  ripresa=r;
  const chi=r.fermi[0];
  if(r.attesa<COLPA&&chi&&!chi.excluded){ posa(palla,null); posa(autore,sopra(chi)); return; }
  posa(autore,null);
  // il verso dell'attacco sullo schermo dipende dalla visuale: frecce a destra, a sinistra o, da dietro la porta, nessuna
  const b=r.battitore, a=b&&sopra(b), porta=b&&sopra({x:goalX(r.squadra),z:0},.5), dx=a&&porta?porta.x-a.x:0;
  const testo=`${dx<-40?'‹‹‹ ':''}PALLA ${r.squadra.short}${dx>40?' ›››':''}`;
  if(palla.textContent!==testo) palla.textContent=testo;
  posa(palla,a);
}
