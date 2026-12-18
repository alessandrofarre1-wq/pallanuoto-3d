// Posizioni dei polsi rispetto alle spalle del rig v12 (metri). Ogni braccio
// compie una sola falcata. Mentre l'altro colpisce, il palmo rimane in appoggio.
import { Vector3 } from 'three';
const v=(x,y,z)=>new Vector3(x,y,z);
const dolce=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};

export const chiaviSchiaffo=[
  [0,0,0,0],[.40,.26,0,25],[.72,1,1,84],[1.03,.86,.27,44],
  [1.18,.88,-.80,73],[1.48,.67,-.23,39],[1.95,.25,0,20],[2.65,0,0,0],[3,0,0,0],
];

export function braccioSchiaffo(t,lato){
  const segno=lato==='right'?1:-1;
  const fase=t-(lato==='right'?0:.44);
  const inizio=lato==='right'?.22:.44;
  const carica=dolce((fase-inizio)/(.70-inizio)), colpo=dolce((fase-.72)/.29);
  const polso=v(.22,-.31,segno*.40).lerp(v(.26,.17,segno*.40),carica)
    .lerp(v(.32,-.38,segno*.40),colpo);
  const gomito=v(-.05,-.28,segno*.62).lerp(v(.01,-.14,segno*.57),carica)
    .lerp(v(.12,-.21,segno*.57),colpo);
  const asse=v(.87,-.10,-segno*.15).lerp(v(.80,.21,-segno*.23),carica)
    .lerp(v(.91,-.16,-segno*.19),colpo).normalize();
  const palmo=v(.02,-1,segno*.04).lerp(v(.10,-.97,segno*.13),carica)
    .lerp(v(-.06,-1,segno*.04),colpo).normalize();
  // La resistenza dell'acqua frena il polso sotto la superficie. Il gomito
  // resta aperto mentre l'avambraccio risale e sostiene il peso in remata.
  if(fase>.80&&polso.y<-.035){
    polso.y=-.035+.070*Math.expm1((polso.y+.035)/.070);
    const appoggio=dolce((fase-.95)/.29);
    const remata=(fase-.95)*2*Math.PI/1.26, spazza=Math.sin(remata);
    polso.lerp(v(.32+.045*Math.cos(remata),-.018+.009*spazza,segno*(.394+.054*spazza)),appoggio);
    gomito.lerp(v(.032,-.18,segno*(.58+.027*spazza)),appoggio);
    asse.lerp(v(.94,-.03,-segno*(.13+.15*spazza)).normalize(),appoggio).normalize();
    palmo.lerp(v(-.04,-1,segno*.21*Math.cos(remata)).normalize(),appoggio).normalize();
  }
  return {polso,gomito,direzione:asse,palmo,chiusa:0};
}
