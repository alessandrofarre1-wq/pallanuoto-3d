import { dolce } from './pregara-coreografia.js';
import { quadroSaluto } from './pregara-cinque.js';

// Tagli televisivi: le accelerazioni sono ai capi del carrello. Le camere
// restano sotto la copertura anche nelle sale storiche più basse.
const posizioni={
  tribuna:[[8.1,5.9,14.7],[6.9,5.45,14.35],[-2.2,.95,-3.9],[-3.4,.85,-4.3],53],
  ingresso:[[-12.4,2.72,16.75],[-8.3,2.52,16.65],[-8.75,1.35,14.18],[-5.65,1.41,14.20],44],
  // v2.83: mezzo metro più indietro e un po' più in alto, perché la seconda fila è più vicina e fa gli esercizi a braccia tese
  secco:[[1.45,2.85,18.45],[3.33,2.68,18.49],[3.64,1.05,14.75],[4.87,1.03,14.73],47],
  cerchio:[[-5.9,3.8,5.25],[-7.6,3.25,4.7],[-9.6,.19,0],[-9.8,.32,-.15],35],
  linea:[[.55,7.3,13.75],[.40,9.65,15.75],[0,0,.4],[0,-.10,.65],65],
};
const acqua=[
  [[-12.6,3.25,3.21],[-12.22,3.04,3.42],[-8.55,.47,7.82],[-8.46,.46,7.87],44],
  // v2.82: i due tiri registrati dalla partita. Da dietro chi tira, dalla parte del braccio che tira (i destri), con chi passa,
  // chi tira al volo, la porta e il portiere tutti nel quadro (prima la camera stava vicino a un solo tiratore, dall'altra parte)
  [[-2.2,3.3,-7.0],[-2.5,3.25,-6.8],[-8.8,.1,.4],[-8.9,.1,.3],35],
];
// Restituisce il nome dell'inquadratura: cambia a ogni stacco, anche dentro la stessa fase.
export function inquadraPregara(camera,fase,progresso,inMare=false,xTuffatore,direzioneCasa=1,statura=1){
  let quadro=posizioni[fase],u=progresso,stacco=0;
  if(fase==='tuffo'){
    // La lente segue lo stacco da tre quarti. Durante l’ingresso arretra
    // sul piano vasca e tiene i rulli sopra la calotta immersa nel quadro.
    const x=xTuffatore??-2.10,lato=Math.sign(x)||-1;
    // All'ingresso un atleta più alto immerge la calotta più lontano.
    // La lente scende lungo la panoramica per vedere il capo sotto la fune.
    const discesa=1.35*Math.max(0,statura-1);
    quadro=[[x-3.32*lato,1.74,13.50],[x-3.65*lato,1.12-discesa,17.05],
      [x,1.24,12.45],[x,.06,10.10],42];
  }
  if(fase==='rientro'){
    const x=xTuffatore??11.40,lato=Math.sign(x)||1;
    // La prima calotta in fila rimane dal lato interno della corda di fondo.
    // Il lato di ripresa si specchia insieme alla direzione di gioco.
    quadro=[[x-3.1*lato,1.78,14.05],[x-3.50*lato,.76-.70*Math.max(0,statura-1),17.75],
      [x,1.18,12.40],[x,.06,9.95],43];
  }
  if(fase==='presentazione'){
    const lato=progresso<.5?1:-1;u=(progresso*2)%1;stacco=progresso<.5?0:1;
    // Davanti alla prima fila anche nelle vasche con tribuna su entrambi i lati.
    quadro=[[-8.75*lato,2.18,16.82],[-4.62*lato,2.14,16.82],[-7.77*lato,1.52,14.13],[-3.97*lato,1.49,14.13],46];
  }
  if(fase==='cinque'){
    const { tipo, x, z, progresso: locale } = quadroSaluto(progresso);
    u = locale;stacco=tipo;
    if(tipo==='alto'){
      quadro=[[x-1.42,2.31,z+3.03],[x-1.24,2.30,z+2.99],[x-.06,1.67,z],[x+.08,1.73,z],32];
    }else if(tipo==='basso'){
      quadro=[[x-2.37,2.07,z+2.55],[x-2.22,2.10,z+2.50],[x+.05,1.48,z],[x-.06,1.50,z],32];
    }else{
      // Il totale si apre con la focale e un carrello sul bordo: arretrando
      // fino ai gradoni la lente passava attraverso gli spettatori seduti.
      quadro=[[x-.90,2.65,z+2.87],[x-.36,2.58,z+2.90],[x-.15,1.35,z],[x+.28,1.33,z],61];
    }
  }
  if(fase==='acqua'){
    const taglio=progresso<5/11?0:1,limiti=[0,5/11,1];
    stacco=taglio;quadro=acqua[taglio];u=(progresso-limiti[taglio])/(limiti[taglio+1]-limiti[taglio]);
  }
  const sulCerchioAperto=fase==='cerchio'&&progresso<.45;
  if(fase==='cerchio'){
    stacco=sulCerchioAperto?0:1;
    if(sulCerchioAperto){
      u=progresso/.45;
      quadro=[[-4.2,4.35,6.65],[-4.9,4.07,6.35],[-8.75,.20,0],[-8.80,.34,0],38];
    }else u=(progresso-.45)/.55;
  }
  if(fase==='linea'){
    quadro=[posizioni.cerchio[1],posizioni.linea[1],posizioni.cerchio[3],posizioni.linea[3],posizioni.cerchio[4]+30*dolce(u/.64)];
  }
  if(fase==='tribuna'&&inMare)quadro=[[-7.6,4.75,12.4],[-6.3,4.45,12.3],[3.95,1.07,-8.4],[5.00,1.12,-8.9],53];
  if(!quadro)return;
  const [inizio,fine,guarda,arrivo,fov]=quadro,k=dolce(u);
  const tra=(a,b,i,frazione=k)=>a[i]+(b[i]-a[i])*frazione;
  const gruppo=fase==='cerchio'||fase==='linea';
  const lato=gruppo?direzioneCasa*(sulCerchioAperto?-1:1):fase==='acqua'?direzioneCasa:1;
  const centroZ=gruppo?2.3*lato*(fase==='linea'?1-k:1):0;
  camera.position.set(lato*tra(inizio,fine,0),tra(inizio,fine,1),tra(inizio,fine,2)+centroZ);
  // Quando il cerchio si apre, il sette nuota verso il fondo: la panoramica
  // resta con loro prima di allargarsi al campo per lo scatto iniziale.
  const pan=fase==='linea'?dolce((u-.39)/.61):k;
  const fondo=fase==='linea'?-2.8*Math.sin(Math.PI*dolce(u/.85)):0;
  camera.lookAt(lato*(tra(guarda,arrivo,0,pan)+fondo),tra(guarda,arrivo,1,pan),tra(guarda,arrivo,2,pan)+centroZ);
  const focale=fase==='tuffo'||fase==='rientro'?fov-10*k:fov;
  camera.fov=Math.max(focale,2*Math.atan(Math.tan(focale*Math.PI/360)*1.48/camera.aspect)*180/Math.PI);
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  return fase+':'+stacco;
}
