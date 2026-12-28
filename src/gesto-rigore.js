// Un dito appoggiato sulla porta indica dove mirare (v2.29: il mirino ci va alla sua velocità). Chi para e tiene il dito giù dà lo slancio
// alzandolo; un tocco breve sceglie soltanto il posto. Fuori dalla porta il dito muove la levetta (input.js).
import { Raycaster, Vector2 } from 'three';
import { game, goalX } from './stato.js';
import { RIGORE_ARCADE as RA } from './taratura.js';

const raggio=new Raycaster(), ndc=new Vector2();
let vista=null, dito=null, richiesta=null, alzato=null;

export function collegaVistaRigore(camera,tela){
  vista={camera,tela};
}

export function rigoreInMira(){
  const A=game.arcade;
  if(game.state!=='play'||A?.fase!=='mira')return null;
  // chi para sceglie fino allo slancio, chi tira finché il tiro è deciso
  return (A.ruolo==='parata'?A.tuffoT==null:!A.rilascio)?A:null;
}

// Metri sul piano dei pali. «x» cresce verso destra sullo schermo per entrambe le squadre.
function puntoPorta(A,x,y){
  if(!vista||!Number.isFinite(x)||!Number.isFinite(y))return null;
  const {camera,tela}=vista, r=tela.getBoundingClientRect();
  if(!r.width||!r.height)return null;
  ndc.set(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height);
  raggio.setFromCamera(ndc,camera);
  const {origin,direction}=raggio.ray;
  if(Math.abs(direction.x)<.001)return null;
  const t=(goalX(A.s.team)-origin.x)/direction.x;
  return t<=0?null:{x:(origin.z+t*direction.z)*A.s.team.dir,y:origin.y+t*direction.y};
}
function punta(A,x,y){ const punto=puntoPorta(A,x,y); if(punto)richiesta={rigore:A,punto}; }

export function appoggiaDito(id,x,y){
  const A=rigoreInMira();
  if(!A||dito?.rigore===A)return false;
  const p=puntoPorta(A,x,y);
  if(!p||Math.abs(p.x)>2.1||p.y<-.55||p.y>1.55)return false;      // fuori dalla porta: è la levetta
  dito={id,rigore:A,da:performance.now()};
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
  if(performance.now()-dito.da>=RA.tocco)alzato=dito.rigore;
  dito=null;
  return true;
}

export function cancellaDito(id){
  if(!dito||dito.id!==id)return false;
  annullaGesto();
  return true;
}

export function annullaGesto(){ dito=richiesta=alzato=null; }

export function leggiMiraRigore(){
  const A=rigoreInMira();
  if(dito&&dito.rigore!==A)dito=null;
  const punto=A&&richiesta?.rigore===A?richiesta.punto:null;
  richiesta=null;
  return punto;
}
// vero una volta sola: il dito che teneva il cerchio si è alzato
export function leggiDitoAlzato(){
  const si=!!alzato&&alzato===rigoreInMira(); alzato=null; return si;
}
