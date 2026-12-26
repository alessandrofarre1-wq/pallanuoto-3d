import { dolce } from './pregara-coreografia.js';

// Tagli televisivi: le accelerazioni sono ai capi del carrello. Le camere
// restano sotto la copertura anche nelle sale storiche più basse.
const posizioni={
  tribuna:[[-6.3,3.6,-7.3],[2.5,4.7,-4.8],[-1.2,2.1,-19.7],[3.3,2.4,-20.4],41],
  ingresso:[[-12,2.85,18.3],[-7.6,2.5,17.8],[-7.9,1.35,13.3],[-4.8,1.41,13.35],40],
  secco:[[2.4,2.25,17.1],[4.4,2.01,17.35],[4.25,1.34,13.4],[5.3,1.36,13.4],42],
  tuffo:[[-8.5,2.25,8.7],[-7.0,1.25,7.8],[-5.65,1.3,13.05],[-5.55,.14,10.55],45],
  uscita:[[-7.85,2.50,16.75],[-6.70,2.27,16.50],[-4.43,.30,12.0],[-4.1,1.23,13.0],43],
  cinque:[[1.3,2.55,17.8],[3.25,2.28,17.65],[.05,1.53,13.58],[1.55,1.54,13.65],42],
  rientro:[[9.5,2.22,7.2],[8.65,1.55,7.40],[6.75,1.27,13.05],[5.9,.18,10.3],43],
  cerchio:[[-5.9,3.8,5.25],[-7.6,3.25,4.7],[-9.6,.19,0],[-9.8,.22,-.15],45],
  linea:[[.55,7.3,13.75],[.40,9.65,15.75],[0,0,.4],[0,-.10,.65],65],
};
const acqua=[
  [[1.0,7.8,13.0],[.4,7,10.6],[-4.8,-.25,1.2],[-5.1,-.20,.9],57],
  [[-1.6,1.7,-8.7],[-3.4,1.26,-9.6],[-5.6,.09,-5.7],[-7,.13,-5.6],49],
  [[-3.1,1.95,2.9],[-3.8,1.68,2.55],[-9.4,.15,-.15],[-10.0,.22,-.2],41],
];
export function inquadraPregara(camera,fase,progresso,inMare=false){
  let quadro=posizioni[fase],u=progresso;
  if(fase==='presentazione'){
    const lato=progresso<.5?1:-1;u=(progresso*2)%1;
    quadro=[[-11.2*lato,2.38,18.55],[-6.3*lato,2.25,18.25],[-7.75*lato,1.30,13.43],[-3.9*lato,1.33,13.43],40];
  }
  if(fase==='acqua'){
    const taglio=progresso<.32?0:progresso<.57?1:2,limiti=[0,.32,.57,1];
    quadro=acqua[taglio];u=(progresso-limiti[taglio])/(limiti[taglio+1]-limiti[taglio]);
  }
  if(fase==='linea'&&progresso<.72){
    quadro=[[-.8,5.25,8.0],[.4,6.20,11.0],[-8.75,.12,-.15],[-7.8,.10,-1.7],48];u=progresso/.72;
  }else if(fase==='linea')u=(progresso-.72)/.28;
  if(fase==='tribuna'&&inMare)quadro=[[10.3,1.9,-6.8],[9.1,3.0,-2.5],[19.1,1.65,-2.4],[19.0,1.7,-.65],39];
  if(!quadro)return;
  const [inizio,fine,guarda,arrivo,fov]=quadro,k=dolce(u);
  const tra=(a,b,i)=>a[i]+(b[i]-a[i])*k;
  camera.position.set(tra(inizio,fine,0),tra(inizio,fine,1),tra(inizio,fine,2));
  camera.lookAt(tra(guarda,arrivo,0),tra(guarda,arrivo,1),tra(guarda,arrivo,2));
  camera.fov=Math.max(fov,2*Math.atan(Math.tan(fov*Math.PI/360)*1.48/camera.aspect)*180/Math.PI);
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
