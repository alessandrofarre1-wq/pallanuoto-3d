// Coordinate del rig v12 in metri, dal punto fra le spalle: avanti, alto,
// esterno. Il gomito apre il gesto, poi l'avambraccio accelera la palma.
// Sotto il pelo l'incidenza cambia e la mano torna a remare.
import { Vector3 } from 'three';
const v=(x,y,z)=>new Vector3(x,y,z);
const dolce=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};

export const chiaviSchiaffo=[
  // istante, flessione avanti del busto, rotazione delle spalle, elevazione mm
  [0,0,0,0],[.28,.25,0,19],[.62,-.82,1.05,111],[.74,-.70,.96,131],
  [.88,1.65,-.20,52],[1.08,-.64,-1.03,105],[1.18,-.56,-.92,123],
  [1.32,1.50,.24,47],[1.56,.60,.25,33],[2.12,.15,0,15],[2.68,0,0,0],[3,0,0,0],
];

// Ogni punto è un istante continuo della singola battuta. Il centro della
// palma attraversa l'onda nell'ultimo tratto veloce, prima della frenata.
const arco=[
  [0,.240,-.104,.40], [.16,.225,-.084,.44], [.40,.156,.073,.50],
  [.62,.070,.324,.48], [.69,.094,.355,.454], [.755,.153,.315,.445],
  [.793,.205,.199,.436], [.878,.303,-.055,.416], [.951,.322,-.080,.425],
  [1.14,.312,-.040,.359], [1.36,.346,-.020,.416],
];
function pendenza(i,c){
  if(i===0||i===arco.length-1)return 0;
  const p=arco[i-1],a=arco[i],b=arco[i+1];
  const prima=(a[c]-p[c])/(a[0]-p[0]),dopo=(b[c]-a[c])/(b[0]-a[0]);
  return prima*dopo>0?2*prima*dopo/(prima+dopo):0;
}
function puntoArco(t){
  if(t<=0)return arco[0].slice(1);
  const i=arco.findIndex(p=>p[0]>=t);
  if(i<0)return arco.at(-1).slice(1);
  const a=arco[i-1],b=arco[i],h=b[0]-a[0],u=(t-a[0])/h;
  return [1,2,3].map(c=>(1+2*u)*(1-u)**2*a[c]+u*(1-u)**2*h*pendenza(i-1,c)
    +u*u*(3-2*u)*b[c]+u*u*(u-1)*h*pendenza(i,c));
}

export function braccioSchiaffo(t,lato){
  const segno=lato==='right'?1:-1, fase=t-(lato==='right'?0:.44);
  const [x,y,z]=puntoArco(fase);
  const carica=dolce((fase-.13)/.52), colpo=dolce((fase-.706)/.185);
  const polso=v(x,y,segno*z);
  const gomito=v(.006,-.20,segno*.57).lerp(v(-.128,.175,segno*.66),carica)
    .lerp(v(.047,-.117,segno*.64),colpo);
  // A braccio raccolto le dita sono più alte del polso. Il palmo si
  // distende verso il pelo prima del contatto; il polso non si rovescia.
  const asse=v(.95,-.09,-segno*.15).lerp(v(.86,.43,-segno*.19),carica)
    .lerp(v(.96,-.065,-segno*.13),colpo).normalize();
  const palmo=v(.03,-1,segno*.12).lerp(v(.39,-.85,segno*.24),carica)
    .lerp(v(-.03,-1,segno*.08),colpo).normalize();
  const appoggio=dolce((fase-1.10)/.30);
  const remata=(fase-1.36)*2*Math.PI/1.26;
  polso.lerp(v(.32+.033*Math.cos(remata),-.018+.012*Math.sin(remata),segno*(.400+.089*Math.sin(remata))),appoggio);
  gomito.lerp(v(.032,-.18,segno*(.58+.029*Math.sin(remata))),appoggio);
  asse.lerp(v(.94,-.03,-segno*(.13+.14*Math.sin(remata))).normalize(),appoggio).normalize();
  palmo.lerp(v(-.04,-1,segno*.24*Math.cos(remata)).normalize(),appoggio).normalize();
  return {polso,gomito,direzione:asse,palmo,chiusa:0};
}
