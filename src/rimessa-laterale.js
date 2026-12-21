// La battuta resta nel punto di uscita anche se la palla rimbalza sulla parete.
import { P as VASCA } from './fisica-palla/parametri.js';
import { BRV, G, HL, HW, clamp, dist } from './costanti.js';
import { RIMESSA } from './taratura.js';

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

// v1.50 (Ale): sulla palla fuori di lato non si nuota più a recuperarla. Per RIMESSA.taglio secondi si vede la palla uscire,
// poi chi batte è già nel punto di uscita (il portiere resta dov'è, perché è dietro quel punto) e dal bordo più vicino la panchina
// gli passa la palla. Quando la palla arriva nella sua mano si batte il tiro libero. Prima il battitore nuotava fino alla palla,
// anche oltre la corda, e tornava al punto di uscita (3,5-5,4 s).
export const postoBattuta=(r,p)=>p.isGK?{x:p.x,z:p.z}:r.punto;
// Batte il più vicino al punto di uscita. Il portiere può battere solo se è dietro quel punto (verso la propria porta).
export function scegliBattitoreLaterale(squadra,punto){
  let migliore=null,distanza=Infinity;
  for(const p of squadra.players){
    if(!disponibileAllaBattuta(p)||p.isGK&&(p.x-punto.x)*squadra.dir>0)continue;
    const d=dist(p,punto);
    if(d<distanza){migliore=p;distanza=d;}
  }
  return migliore;
}
// Il punto asciutto più vicino a chi batte: di lato per l'esterno sulla corda, dietro la porta per il portiere.
export function puntoPanchina(p){
  const lati=[{x:clamp(p.x,-VASCA.vascaX,VASCA.vascaX),z:(Math.sign(p.z)||1)*(VASCA.vascaZ+.3)},
    {x:(Math.sign(p.x)||1)*(VASCA.vascaX+.3),z:clamp(p.z,-VASCA.vascaZ,VASCA.vascaZ)}];
  return dist(lati[0],p)<=dist(lati[1],p)?lati[0]:lati[1];
}
export function rimessaDallaPanchina(r,palla,dt,muovi,aggiornaUscita){
  const p=r.battitore;
  if(!p)return false;
  if(!r.taglio){
    aggiornaUscita();
    if(!p.isGK)muovi(p,r.punto);
    if(r.attesa<RIMESSA.taglio)return false;
    const posto=postoBattuta(r,p),da=puntoPanchina(posto),d=Math.max(.01,dist(da,posto));
    Object.assign(p,{x:posto.x,z:posto.z,lagX:posto.x,lagZ:posto.z,vx:0,vz:0,fx:(da.x-posto.x)/d,fz:(da.z-posto.z)/d,act:null,charging:false});
    r.taglio={da:{x:da.x,y:.9,z:da.z},tempo:0,durata:clamp(RIMESSA.voloMin+d*RIMESSA.voloPerMetro,RIMESSA.voloMin,RIMESSA.voloMax)};
    r.bordo=null;palla.inUscita=false;palla.holder=null;palla.state='dead';
    Object.assign(palla,{x:da.x,y:.9,z:da.z,vx:0,vy:0,vz:0,wx:0,wy:0,wz:0});
    return false;
  }
  muovi(p,postoBattuta(r,p),true);
  // Passaggio della panchina: arco continuo dal bordo alla mano di chi batte.
  const v=r.taglio,da=v.da,a={x:p.x+p.fx*.32,y:.62,z:p.z+p.fz*.32};
  v.tempo+=dt;
  const u=Math.min(1,v.tempo/v.durata),T=v.durata;
  palla.x=da.x+(a.x-da.x)*u;palla.z=da.z+(a.z-da.z)*u;
  palla.y=da.y+(a.y-da.y)*u+G*T*T*u*(1-u)/2;
  palla.vx=(a.x-da.x)/T;palla.vz=(a.z-da.z)/T;palla.vy=(a.y-da.y)/T+G*T*(.5-u);
  if(u===1){r.raccolta=true;palla.vx=palla.vy=palla.vz=0;}
  return r.raccolta;
}
