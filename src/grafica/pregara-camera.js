import { dolce } from './pregara-coreografia.js';
import { quadroSaluto } from './pregara-cinque.js';

// Tagli televisivi: le accelerazioni sono ai capi del carrello. Le camere
// restano sotto la copertura anche nelle sale storiche più basse.
const posizioni={
  tribuna:[[-6.3,3.6,-7.3],[2.5,4.7,-4.8],[-1.2,2.1,-19.7],[3.3,2.4,-20.4],41],
  ingresso:[[-12,2.85,18.3],[-7.6,2.5,17.8],[-7.9,1.35,13.3],[-4.8,1.41,13.35],40],
  secco:[[2.4,2.25,17.1],[4.4,2.01,17.35],[4.25,1.34,13.4],[5.3,1.36,13.4],42],
  cerchio:[[-5.9,3.8,5.25],[-7.6,3.25,4.7],[-9.6,.19,0],[-9.8,.22,-.15],45],
  linea:[[.55,7.3,13.75],[.40,9.65,15.75],[0,0,.4],[0,-.10,.65],65],
};
const acqua=[
  [[2.2,7.9,14.4],[2.5,7.7,14.7],[-6.25,0,.7],[-6.5,0,.6],65],
  [[-4.9,2.8,6.6],[-5.2,2.65,6.55],[-9.1,.22,1.0],[-10.1,.22,.40],42],
];
export function inquadraPregara(camera,fase,progresso,inMare=false,xTuffatore,direzioneCasa=1){
  let quadro=posizioni[fase],u=progresso;
  if(fase==='tuffo'){
    // La lente segue lo stacco da tre quarti. Durante l’ingresso arretra
    // sul piano vasca e tiene i rulli sopra la calotta immersa nel quadro.
    const x=xTuffatore??-2.10,lato=Math.sign(x)||-1;
    quadro=[[x-3.32*lato,1.74,13.50],[x-3.65*lato,1.12,17.05],
      [x,1.24,12.45],[x,.06,10.10],42];
  }
  if(fase==='rientro'){
    const x=xTuffatore??11.40,lato=Math.sign(x)||1;
    // La prima calotta in fila rimane dal lato interno della corda di fondo.
    // Il lato di ripresa si specchia insieme alla direzione di gioco.
    quadro=[[x-3.1*lato,1.78,14.05],[x-3.50*lato,.76,17.75],
      [x,1.18,12.40],[x,.06,9.95],43];
  }
  if(fase==='presentazione'){
    const lato=progresso<.5?1:-1;u=(progresso*2)%1;
    quadro=[[-11.2*lato,2.38,18.55],[-6.3*lato,2.25,18.25],[-7.75*lato,1.30,13.43],[-3.9*lato,1.33,13.43],40];
  }
  if(fase==='cinque'){
    const { tipo, x, z, progresso: locale } = quadroSaluto(progresso);
    u = locale;
    if(tipo==='alto'){
      quadro=[[x-1.42,2.31,z+3.03],[x-1.24,2.30,z+2.99],[x-.06,1.67,z],[x+.08,1.73,z],32];
    }else if(tipo==='basso'){
      quadro=[[x-2.37,2.07,z+2.55],[x-2.22,2.10,z+2.50],[x+.05,1.48,z],[x-.06,1.50,z],32];
    }else{
      quadro=[[x-2.05,2.26,z+5.25],[x-1.75,2.22,z+5.38],[x-.15,1.39,z],[x+.28,1.36,z],39];
    }
  }
  if(fase==='acqua'){
    const taglio=progresso<5/11?0:1,limiti=[0,5/11,1];
    quadro=acqua[taglio];u=(progresso-limiti[taglio])/(limiti[taglio+1]-limiti[taglio]);
  }
  const sulCerchioAperto=fase==='cerchio'&&progresso<.45;
  if(fase==='cerchio'){
    if(sulCerchioAperto){
      u=progresso/.45;
      quadro=[[-4.2,4.35,6.65],[-4.9,4.07,6.35],[-8.75,.20,0],[-8.80,.21,0],46];
    }else u=(progresso-.45)/.55;
  }
  if(fase==='linea'){
    quadro=[posizioni.cerchio[1],posizioni.linea[1],posizioni.cerchio[3],posizioni.linea[3],45+20*dolce(u)];
  }
  if(fase==='tribuna'&&inMare)quadro=[[10.3,1.9,-6.8],[9.1,3.0,-2.5],[19.1,1.65,-2.4],[19.0,1.7,-.65],39];
  if(!quadro)return;
  const [inizio,fine,guarda,arrivo,fov]=quadro,k=dolce(u);
  const tra=(a,b,i)=>a[i]+(b[i]-a[i])*k;
  const gruppo=fase==='cerchio'||fase==='linea';
  const lato=gruppo?direzioneCasa*(sulCerchioAperto?-1:1):fase==='acqua'?direzioneCasa:1;
  const centroZ=gruppo?2.3*lato*(fase==='linea'?1-k:1):0;
  camera.position.set(lato*tra(inizio,fine,0),tra(inizio,fine,1),tra(inizio,fine,2)+centroZ);
  camera.lookAt(lato*tra(guarda,arrivo,0),tra(guarda,arrivo,1),tra(guarda,arrivo,2)+centroZ);
  const focale=fase==='tuffo'||fase==='rientro'?fov-10*k:fov;
  camera.fov=Math.max(focale,2*Math.atan(Math.tan(focale*Math.PI/360)*1.48/camera.aspect)*180/Math.PI);
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
