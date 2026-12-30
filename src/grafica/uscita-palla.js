// LA PALLA ESCE DALLA MANO IN LINEA RETTA (v2.74, Ale: «appena lascia la mano è come se colpisse uno scalino per poi proseguire»).
// La mano disegnata e il punto da cui la fisica fa partire la palla distano 20-35 cm. Prima il disegno recuperava la differenza in 8 centesimi
// di secondo: per quattro fotogrammi la palla andava di traverso, poi piegava sulla sua strada. Ora parte dalla mano e si avvicina alla
// strada vera a poco a poco, lungo quasi tutto il volo, e ci arriva prima di toccare qualcosa. Solo disegno: tiro, parata e presa non cambiano.
import { BRV, G, HL } from '../costanti.js';
import { allPlayers } from '../stato.js';

// tiro e passaggio: quota della distanza dalla porta (o dal compagno) entro cui le due strade si uniscono; portiere, difensore: metri prima di
// lui; fianco: quanto un corpo può stare di lato alla strada per poterla toccare (tiro, passaggio); acqua: quota della strada fino al punto in cui la palla tocca
// l'acqua; esponente: quanto è dolce l'arrivo (1 = retta con una piega alla fine); minimo: secondi, come prima; spegni: dopo un tocco
export const USCITA_PALLA=Object.freeze({tiro:.85,passaggio:.62,portiere:.55,difensore:.45,fianco:[.75,.4],acqua:.8,esponente:1.5,minimo:.08,spegni:.07});

// metri di strada (in pianta) entro cui la palla disegnata raggiunge quella vera; b: la palla appena partita
export function stradaUscita(b,origine,giocatori=allPlayers){
  const U=USCITA_PALLA,vh=Math.hypot(b.vx,b.vz),minimo=vh*U.minimo;if(!(vh>1e-3))return 0;
  const ux=b.vx/vh,uz=b.vz/vh;let d=99;
  if(b.kind==='pass'&&b.target)d=U.passaggio*Math.hypot(b.target.x-origine[0],b.target.z-origine[2]);
  else if(b.kind==='shot'&&Math.abs(ux)>.05)d=U.tiro*(Math.sign(ux)*HL-origine[0])/ux;
  else if(b.kind==='pass')d=2.5;
  // dove tocca l'acqua (tiro a rimbalzo, passaggio in acqua): lì la palla disegnata deve essere quella vera
  const h=b.y-BRV;if(h>0)d=Math.min(d,U.acqua*vh*(b.vy+Math.sqrt(b.vy*b.vy+2*G*h))/G);
  for(const p of giocatori){
    if(p===b.shooter||p===b.target||p.excluded||p.assente||p.team===b.shooter?.team)continue;
    const dx=p.x-origine[0],dz=p.z-origine[2],lungo=dx*ux+dz*uz;
    if(lungo<=0||Math.abs(dx*uz-dz*ux)>(p.isGK?2:U.fianco[b.kind==='pass'?1:0]))continue;
    d=Math.min(d,lungo-(p.isGK?U.portiere:U.difensore));
  }
  return Math.max(minimo,d);
}
// quanto resta della distanza fra le due strade dopo «fatti» metri su «strada»
export const restaUscita=(fatti,strada)=>{const u=strada>0?Math.max(0,Math.min(1,fatti/strada)):1;return Math.pow(1-u,USCITA_PALLA.esponente);};
