// Il portiere sulla palombella (v1.77, PALOMBELLA_PORTIERE in taratura.js). Ale: «un gol di palomba. Tiro parabilissimo e il portiere
// non para anche se sta sul palo corretto». Prima alzava il braccio appena partita la palla, verso il punto letto in quell'istante, e
// restava così mentre arretrava: la palla gli scendeva accanto. Ora la segue per tutto il volo: sceglie dove prenderla (il punto della
// parabola che raggiunge con più comodo prima della linea), ci porta il corpo e alza la mano quando arriva.
// Solo numeri: niente caso, niente stato della partita.
import { G, GH, GW, HL } from './costanti.js';
import { PALOMBELLA_PORTIERE as L } from './taratura.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// Quanto la mano arriva di lato a una certa altezza sull'acqua: un cerchio intorno alla spalla, con dentro il raggio di mano e palla.
// Sotto zero: metri che mancano in alto.
// indietro: 0 = fermo sul posto, 1 = sta arretrando di molto, e allora non riesce ad alzarsi dall'acqua.
export const portataMano=(y,indietro=0)=>{ const su=Math.max(0,y-L.spalla+L.basso*indietro); return su>=L.braccio?-(su-L.braccio):L.fianco+Math.sqrt(L.braccio*L.braccio-su*su); };

// Velocità del corpo (m/s) mentre la palla è in aria: all'indietro e di lato, secondo il Posizionamento (0-1) e il fiato.
export const passoPalombella=(posizione,stamina)=>{ const f=.75+.25*stamina;
  return { indietro:(L.indietro[0]+L.indietro[1]*posizione)*f, lato:(L.lato[0]+L.lato[1]*posizione)*f }; };

// Dove prenderla. gk: x, z e verso di gioco della squadra; B: palla (posizione e velocità) come la vede adesso; attesa: secondi che
// mancano al primo movimento; corpoX: punto già scelto (la mano è partita), resta solo da leggere la palla. Restituisce { t: fra quanto, x, y, z: la palla in quel momento, corpoX, corpoZ: dove mettersi,
// manca: metri che mancano nel punto migliore (0 = ci arriva) }, oppure null se la palla non arriva alla porta.
export function pianoPalombella(gk,B,{posizione=.6,stamina=1,attesa=0,corpoX:deciso=null}={}){
  const dir=gk.team?.dir||1,linea=-dir*HL,verso=-dir,vx=B.vx*verso;          // verso: dalla vasca alla porta difesa
  if(!(vx>.2))return null;
  const fine=(linea-B.x)*verso/vx; if(!(fine>0))return null;
  const passo=passoPalombella(posizione,stamina); let scelto=null;
  // Il primo punto utile è quando la palla arriva davanti al corpo; l'ultimo è la linea di porta.
  const primo=clamp(((gk.x-B.x)*verso-L.avanti)/vx,0,fine),passi=deciso===null?16:0;
  for(let i=0;i<=passi;i++){
    const t=passi?primo+(fine-primo)*i/passi:clamp(((deciso-B.x)*verso-L.avanti)/vx,0,fine),x=B.x+B.vx*t,y=B.y+B.vy*t-G*.5*t*t,z=B.z+B.vz*t; if(y<-.05&&scelto)break;
    // il corpo si ferma con la palla davanti al petto, mai dietro la linea
    const corpoX=deciso??linea+dir*Math.max(L.linea,(linea-x)*verso-L.avanti),strada=Math.max(0,(corpoX-gk.x)*verso),utile=Math.max(0,t-attesa);
    const dietro=Math.max(0,strada-passo.indietro*utile),arretra=clamp(strada/L.pieno,0,1),mano=portataMano(y,arretra),lato=Math.abs(z-gk.z);
    // con la palla che gli passa sopra o di fianco conta quello che resta da coprire dopo essersi spostato
    const manca=dietro*L.pesoDietro+Math.max(0,lato-passo.lato*utile-Math.max(0,mano))+Math.max(0,-mano);
    const costo=manca*10+strada*.12+Math.max(0,lato-.35)*.2+Math.max(0,y-L.comoda)*.6+t*.05;
    if(!scelto||costo<scelto.costo)scelto={ costo,t,x,y,z,corpoX,manca,arretra };
  }
  // Di lato si mette dietro la palla, lasciando alla mano l'ultimo tratto.
  const resta=clamp(scelto.z-gk.z,-L.mano,L.mano);
  scelto.corpoZ=scelto.z-resta*L.quotaMano;
  scelto.fuori=Math.abs(B.z+B.vz*fine)>GW+L.lascia||B.y+B.vy*fine-G*.5*fine*fine>GH+L.lascia;
  return scelto;
}
// Una palombella che arriva a portata si para quasi sempre; fuori portata no, per quanto bravo sia. «sbaglio»: finta e sorpresa.
export const probabilitaPalombella=(piano,{sbaglio=0,difficolta=1}={})=>{ if(!piano||piano.fuori)return 0;
  const x=clamp(piano.manca/L.margine,0,1); return clamp((L.presa-L.perdita*piano.arretra-sbaglio)*difficolta*(1-x*x*(3-2*x)),0,1); };
