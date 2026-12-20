// La battuta resta nel punto di uscita anche se la palla rimbalza sulla parete.
import { P as VASCA } from './fisica-palla/parametri.js';
import { BRV, G, HL, HW, clamp, dist } from './costanti.js';

export function puntoBattuta(palla){
  const lato=Math.sign(palla.z)||1;
  const oltre=Math.max(0,Math.abs(palla.z)-HW);
  const x=palla.vz*lato>.01?palla.x-oltre*palla.vx/(palla.vz*lato):palla.x;
  return {x:clamp(x,-HL+.45,HL-.45),z:lato*(HW-.55)};
}

export const disponibileAllaBattuta=p=>p&&!p.excluded&&!p.uscendo&&!p.rientro?.varco;
export function scegliBattitore(squadra,punto,includiPortiere=false){
  let migliore=null,distanza=Infinity;
  for(const p of squadra.players){
    if(!disponibileAllaBattuta(p))continue;
    // Alla laterale si preferisce un esterno anche se il portiere è più
    // vicino. Alla scadenza si raccoglie in gioco, anche davanti alla porta.
    if(!includiPortiere&&p.isGK&&migliore&&!migliore.isGK)continue;
    const d=dist(p,punto);
    if(d<distanza||!includiPortiere&&migliore?.isGK&&!p.isGK){migliore=p;distanza=d;}
  }
  return migliore;
}

// Il campo finisce alla corda. Un lancio alto può superare anche la parete
// fisica di Rapier e arrivare sul bordo asciutto: lì non c'è acqua in cui
// nuotare. Il pallone scende al bordo e viene restituito sul pelo dell'acqua.
export function aggiornaPallaRimessa(r,palla,dt,aggiornaVolo){
  if(!r.bordo){
    aggiornaVolo(dt);
    // Il centro di un nuotatore si arresta a 25 cm dal bordo. Misuriamo
    // anche la diagonale agli angoli: un pallone a più di un braccio da
    // questo rettangolo sull'asciutto non può essere recuperato nuotando.
    const dx=Math.max(0,Math.abs(palla.x)-(VASCA.vascaX-.25));
    const dz=Math.max(0,Math.abs(palla.z)-(VASCA.vascaZ-.25));
    if(Math.hypot(dx,dz)<=.45)return;
    const acqua={x:clamp(palla.x,-VASCA.vascaX+.8,VASCA.vascaX-.8),z:clamp(palla.z,-VASCA.vascaZ+.8,VASCA.vascaZ-.8)};
    r.bordo={acqua,tempo:0,rinvio:null};
    palla.inUscita=false;
    return;
  }
  const bordo=r.bordo;
  if(!bordo.rinvio){
    // Raccolta sul lato asciutto. La palla esaurisce la corsa senza
    // attraversare le tribune, né proseguire come se lì ci fosse la piscina.
    const smorza=Math.exp(-9*dt);
    palla.x+=palla.vx*(1-smorza)/9;palla.z+=palla.vz*(1-smorza)/9;
    palla.vx*=smorza;palla.vz*=smorza;
    palla.y=Math.max(.65,palla.y+palla.vy*dt-G*dt*dt/2);palla.vy-=G*dt;
    if(palla.y>.65)return;
    palla.vy=0;bordo.tempo+=dt;
    if(bordo.tempo<.20)return;
    bordo.rinvio={x:palla.x,y:palla.y,z:palla.z};bordo.tempo=0;
  }
  // Lancio breve dal bordo. Posizione iniziale, arco e punto di arrivo
  // sono continui; soltanto quando il pallone è in acqua può essere raccolto.
  const durata=.80,da=bordo.rinvio,a=bordo.acqua;
  bordo.tempo+=dt;
  const u=Math.min(1,bordo.tempo/durata);
  palla.x=da.x+(a.x-da.x)*u;palla.z=da.z+(a.z-da.z)*u;
  palla.y=da.y+(BRV-da.y)*u+G*durata*durata*u*(1-u)/2;
  palla.vx=(a.x-da.x)/durata;palla.vz=(a.z-da.z)/durata;
  palla.vy=(BRV-da.y)/durata+G*durata*(.5-u);
  if(u===1){r.bordo=null;palla.vx=palla.vy=palla.vz=0;}
}

export function recuperaPallaFuori(r,palla,dt,muovi){
  const p=r.battitore;
  if(!p)return false;
  const meta=r.raccolta?r.punto:r.bordo?.acqua||palla;
  muovi(p,meta);
  if(!r.raccolta){
    if(r.bordo||dist(p,palla)>.48||palla.y>1.0)return false;
    r.raccolta=true;palla.inUscita=false;
    palla.vx=palla.vy=palla.vz=palla.wx=palla.wy=palla.wz=0;
  }
  // La sfera resta visibile sull'acqua davanti al nuotatore, anche nel
  // percorso dalla parete fino alla corda. In questa fase è ancora fuori gioco.
  const k=1-Math.exp(-dt*12);
  palla.x+=(p.x+p.fx*.32-palla.x)*k;palla.z+=(p.z+p.fz*.32-palla.z)*k;
  palla.y+=(BRV-palla.y)*k;
  return dist(p,r.punto)<.25&&Math.abs(p.z)<HW-.25&&Math.abs(p.x)<HL-.25;
}
