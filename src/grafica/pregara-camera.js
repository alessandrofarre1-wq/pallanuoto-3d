import { dolce } from './pregara-coreografia.js';
import { quadroSaluto } from './pregara-cinque.js';

// Tagli televisivi: le accelerazioni sono ai capi del carrello. Le camere
// restano sotto la copertura anche nelle sale storiche più basse.
const posizioni={
  tribuna:[[-6.3,3.6,-7.3],[2.5,4.7,-4.8],[-1.2,2.1,-19.7],[3.3,2.4,-20.4],41],
  ingresso:[[-12,2.85,18.3],[-7.6,2.5,17.8],[-7.9,1.35,13.3],[-4.8,1.41,13.35],40],
  secco:[[2.4,2.25,17.1],[4.4,2.01,17.35],[4.25,1.34,13.4],[5.3,1.36,13.4],42],
  tuffo:[[1.22,1.39,11.02],[1.33,1.21,9.57],[-2.10,1.24,12.45],[-2.10,.09,9.85],40],
  uscita:[[1.02,1.60,14.24],[1.14,1.68,14.56],[-2.10,.43,12.17],[-2.10,1.31,13.19],39],
  rientro:[[10.65,1.75,10.22],[9.54,1.30,9.10],[6.78,1.09,12.75],[6.60,.14,10.45],43],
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
  if(fase==='cinque'){
    const { tipo, x, z, progresso: locale } = quadroSaluto(progresso);
    u = locale;
    if(tipo==='alto'){
      quadro=[[x-1.42,2.31,z+3.03],[x-1.24,2.30,z+2.99],[x-.06,1.67,z],[x+.08,1.73,z],32];
    }else{
      quadro=[[x-2.37,2.07,z+2.55],[x-2.22,2.10,z+2.50],[x+.05,1.48,z],[x-.06,1.50,z],32];
    }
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
  // Segui le mani in acqua senza nasconderle dietro la corsia laterale.
  const ingressoInAcqua = fase === 'tuffo' ? dolce((progresso-.41)/.18) : 0;
  camera.position.z -= .24*ingressoInAcqua;
  camera.lookAt(tra(guarda,arrivo,0),tra(guarda,arrivo,1)-.16*ingressoInAcqua,tra(guarda,arrivo,2));
  camera.fov=Math.max(fov,2*Math.atan(Math.tan(fov*Math.PI/360)*1.48/camera.aspect)*180/Math.PI);
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
