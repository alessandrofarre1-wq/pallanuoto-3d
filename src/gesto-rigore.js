// Il dito sceglie un punto sulla porta. Il comando TIRO ha un contatto indipendente.
import { Raycaster, Vector2 } from 'three';
import { game, goalX } from './stato.js';

const raggio=new Raycaster(), ndc=new Vector2();
let vista=null, dito=null, richiesta=null;

export function collegaVistaRigore(camera,tela){
  vista={camera,tela};
}

export function rigoreInMira(){
  const A=game.arcade;
  if(game.state!=='play'||A?.fase!=='mira')return null;
  // Il portiere può cambiare angolo durante il caricamento del braccio, fino al distacco.
  return (A.ruolo==='parata'||!A.s.act)?A:null;
}

function punta(A,x,y){
  if(!vista||!Number.isFinite(x)||!Number.isFinite(y))return;
  const {camera,tela}=vista, r=tela.getBoundingClientRect();
  if(!r.width||!r.height)return;
  ndc.set(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height);
  raggio.setFromCamera(ndc,camera);
  const {origin,direction}=raggio.ray;
  if(Math.abs(direction.x)<.001)return;
  const t=(goalX(A.s.team)-origin.x)/direction.x;
  if(t<=0)return;
  // Metri sul piano dei pali. «x» cresce verso destra sullo schermo per entrambe le squadre.
  richiesta={rigore:A,punto:{x:(origin.z+t*direction.z)*A.s.team.dir,y:origin.y+t*direction.y}};
}

export function appoggiaDito(id,x,y){
  const A=rigoreInMira();
  if(!A||dito?.rigore===A)return false;
  dito={id,rigore:A};
  punta(A,x,y);
  return true;
}

export function muoviDito(id,x,y){
  if(!dito||dito.id!==id)return false;
  if(dito.rigore===rigoreInMira())punta(dito.rigore,x,y);
  return true;
}

export function alzaDito(id,x,y){
  if(!muoviDito(id,x,y))return false;
  dito=null;
  return true;
}

export function cancellaDito(id){
  if(!dito||dito.id!==id)return false;
  annullaGesto();
  return true;
}

export function annullaGesto(){ dito=richiesta=null; }

export function leggiMiraRigore(){
  const A=rigoreInMira();
  if(dito&&dito.rigore!==A)dito=null;
  const punto=A&&richiesta?.rigore===A?richiesta.punto:null;
  richiesta=null;
  return punto;
}
