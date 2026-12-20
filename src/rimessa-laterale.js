// La battuta resta nel punto di uscita anche se la palla rimbalza sulla parete.
import { BRV, HL, HW, clamp, dist } from './costanti.js';

export function puntoBattuta(palla){
  const lato=Math.sign(palla.z)||1;
  const oltre=Math.max(0,Math.abs(palla.z)-HW);
  const x=palla.vz*lato>.01?palla.x-oltre*palla.vx/(palla.vz*lato):palla.x;
  return {x:clamp(x,-HL+.45,HL-.45),z:lato*(HW-.55)};
}

export function scegliBattitore(squadra,punto){
  const disponibili=squadra.players.filter(p=>!p.excluded&&!p.uscendo&&!p.rientro?.varco);
  const esterni=disponibili.filter(p=>!p.isGK);
  return (esterni.length?esterni:disponibili).reduce((a,p)=>!a||dist(p,punto)<dist(a,punto)?p:a,null);
}

export function recuperaPallaFuori(r,palla,dt,muovi){
  const p=r.battitore;
  if(!p)return false;
  const meta=r.raccolta?r.punto:palla;
  muovi(p,meta);
  if(!r.raccolta){
    if(dist(p,palla)>.48||palla.y>1.0)return false;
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
