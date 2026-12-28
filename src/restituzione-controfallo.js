// La squadra guadagna il diritto alla battuta al fischio. Il possesso
// fisico cambia solo al recupero del pallone, anche quando il fallo è lontano.
import { BRV, G, HL, HW, clamp, dist } from './costanti.js';
import { CONTROFALLO } from './taratura.js';

const disponibilePerBattuta=p=>p&&!p.excluded&&!p.uscendo&&!p.rientro?.varco;
// Chi con la palla in mano non avanza per 2 s può battere un po' più avanti, sempre di più: nessun ingombro ferma il gioco (v1.76).
const dietro=(r,x)=>(x-r.punto.x)*r.squadra.dir<=1e-6+(r.fermoDa==null?0:Math.max(0,r.attesa-r.fermoDa-2)*.3);
export const fermoAlControfallo=(r,p)=>(r.attesa<CONTROFALLO.fermo&&r.fermi.includes(p))||(r.fase==='prepara'&&p===r.lanciatore);
// v1.50: chi muove la restituzione (non il ciclo generale dei giocatori fermi): il battitore e, finché va sulla palla, chi la raccoglie
export const guidatoDallaRestituzione=(r,p)=>p===r.battitore||(r.fase==='raccogli'&&p===r.raccoglitore);

// v1.50 FALLO IN ATTACCO (Ale: «il giocatore in difesa più vicino alla palla nel momento del fischio la prende e la lancia o al
// giocatore che ha subito il fallo per batterlo oppure direttamente al portiere»). Prima la palla la restituiva l'attaccante.
// v1.50: chi aveva la palla al fischio la lascia e si allontana di poco, così il difensore può raccoglierla. Se la palla gli è
// rimasta al centro del corpo arretra verso la propria porta.
// v1.73: chi si trova sulla palla che il battitore va a prendere gli fa posto. Tre corpi le stavano attorno e il gioco restava fermo
// per sempre (una partita su otto nelle misure).
export function lasciaLaPalla(r,p,palla){
  const ingombra=r.fase==='recupera'&&palla.y<1;
  if(p!==r.origine&&!ingombra||r.lanciatore&&!ingombra||r.raccolta||p===r.raccoglitore&&!ingombra||p===r.battitore||p.isGK)return null;
  let dx=p.x-palla.x,dz=p.z-palla.z,d=Math.hypot(dx,dz);
  if(d>(ingombra?1.1:1.4))return null;
  if(d<.05){dx=-p.team.dir;dz=0;d=1;}
  return {x:clamp(palla.x+dx/d*1.6,-HL+.5,HL-.5),z:clamp(palla.z+dz/d*1.6,-HW+.5,HW-.5)};
}
// v1.76: presa la palla, chi batte torna sul punto del fallo o dietro. Chi gli sta davanti si sposta di lato: con un avversario e un
// compagno in fila sulla strada restava lì per sempre (trovato dalla prova dei cambi: minuti di gioco fermo).
export function liberaLaStrada(r,p){
  const b=r.battitore;
  if(!r.raccolta||!b||p===b||p.isGK||dietro(r,b.x))return null;
  const mx=r.punto.x-b.x,mz=r.punto.z-b.z,m=Math.hypot(mx,mz)||1,ux=mx/m,uz=mz/m;
  const dx=p.x-b.x,dz=p.z-b.z,avanti=dx*ux+dz*uz,lato=dz*ux-dx*uz;
  if(avanti<-.3||avanti>m+1.5||Math.abs(lato)>1)return null;
  const s=lato<0?-1:1;
  return {x:clamp(p.x-uz*s*1.3,-HL+.5,HL-.5),z:clamp(p.z+ux*s*1.3,-HW+.5,HW-.5)};
}
export function scegliRaccoglitore(r,palla){
  return r.squadra.players.filter(disponibilePerBattuta).reduce((a,p)=>!a||dist(p,palla)<dist(a,palla)?p:a,null);
}
// v2.32 (Ale: «la palla venga passata principalmente al portiere e non a un compagno»): chi raccoglie batte il fallo passandola al portiere, che
// è dietro il punto del fallo. Solo se è lontano (CONTROFALLO.portiere) la batte chi ha subito il fallo. Prima il portiere la riceveva
// soltanto quando il fallo lo designava o non c'era un difensore che lo aveva subito. Se è uscito
// molto oltre il punto del fallo (CONTROFALLO.oltre) non può batterla in fretta; se è appena oltre arretra e la riceve lì.
export function scegliRicevente(r){
  if(disponibilePerBattuta(r.designato))return r.designato;
  const portiere=r.squadra.players.find(p=>p.isGK&&disponibilePerBattuta(p));
  if(portiere&&(portiere.x-r.punto.x)*r.squadra.dir<=CONTROFALLO.oltre&&dist(portiere,r.punto)<=CONTROFALLO.portiere)return portiere;
  if(disponibilePerBattuta(r.vittima))return r.vittima;
  if(portiere)return portiere;
  if(disponibilePerBattuta(r.raccoglitore))return r.raccoglitore;
  return r.squadra.players.filter(disponibilePerBattuta).reduce((a,p)=>!a||dist(p,r.punto)<dist(a,r.punto)?p:a,null);
}
export function puntoConsegna(r){
  const b=r.battitore;
  if(!b||!dietro(r,b.x))return r.punto;
  return {x:clamp(b.x,-HL+.25,HL-.25),z:clamp(b.z,-HW+.25,HW-.25)};
}
function avviaVolo(r,b){
  const p=r.lanciatore, a={x:b.x,y:b.y,z:b.z};
  const fine=puntoConsegna(r),durata=clamp(.24+dist(a,fine)/10,.28,1.9);
  r.lancio={a,fine,durata,t:0};
  r.fase='volo';p.act.done=true;
  Object.assign(b,a,{state:'dead',holder:null,kind:null,shooter:null,target:null,inUscita:false,raccordoVista:null,raccordoPresa:null});
}
export function aggiornaRestituzione(r,b,dt,aggiornaVagante,muovi){
  if(!disponibilePerBattuta(r.battitore))r.battitore=scegliRicevente(r);
  const p=r.battitore;
  if(!p)return false;
  if(r.fase==='raccogli'&&!disponibilePerBattuta(r.raccoglitore))r.fase='recupera';
  const atto=r.lanciatore?.act;
  if(atto&&atto===r.gesto){
    atto.t+=dt;
    if(atto.done&&atto.t>atto.wind+atto.frusta+atto.recupero)r.lanciatore.act=null;
  }
  if(r.fase==='raccogli'){
    // Il difensore più vicino va sulla palla, lasciata dall'attaccante o ancora in volo; chi batte aspetta sul punto di consegna.
    const q=r.raccoglitore;
    aggiornaVagante();
    if(!fermoAlControfallo(r,q))muovi(q,r.bordo?.acqua||b);
    if(!fermoAlControfallo(r,p))muovi(p,puntoConsegna(r),p.isGK);
    if(r.bordo||dist(q,b)>.48+Math.max(0,r.attesa-4)*.25||b.y>1.0)return false;      // oltre 4 s allunga il braccio, come chi batte
    b.state='dead';b.holder=null;b.inUscita=false;b.vx=b.vy=b.vz=b.wx=b.wy=b.wz=0;
    r.lanciatore=q;r.presa={x:b.x,y:b.y,z:b.z};
    r.gesto=r.lancia(q,puntoConsegna(r));
    r.fase='prepara';
    return false;
  }
  if(r.fase==='prepara'){
    if(!atto||atto!==r.gesto){r.fase='recupera';b.state='dead';b.holder=null;}
    else {
      const o=r.lanciatore,u=Math.min(1,atto.t/(atto.wind+atto.frusta)),k=u*u*(3-2*u);
      const fianco=o.mano==='S'?-.19:.19;
      const mano={x:o.x+o.fx*.18-o.fz*fianco,y:.53,z:o.z+o.fz*.18+o.fx*fianco};
      b.x=r.presa.x+(mano.x-r.presa.x)*k;b.y=r.presa.y+(mano.y-r.presa.y)*k;b.z=r.presa.z+(mano.z-r.presa.z)*k;
      if(u<1)return false;
      avviaVolo(r,b);
    }
  }
  if(r.fase==='volo'){
    const {a,fine,durata}=r.lancio;
    r.lancio.t=Math.min(durata,r.lancio.t+dt);
    const u=r.lancio.t/durata;
    // Arco della restituzione. La destinazione si fissa al rilascio, perciò
    // se il ricevente si muove la palla cade e va recuperata dove arriva.
    b.x=a.x+(fine.x-a.x)*u;b.z=a.z+(fine.z-a.z)*u;
    b.y=a.y+(BRV-a.y)*u+G*durata*durata*u*(1-u)/2;
    b.vx=(fine.x-a.x)/durata;b.vz=(fine.z-a.z)/durata;b.vy=(BRV-a.y)/durata+G*durata*(.5-u);
    if(u<1){if(!fermoAlControfallo(r,p))muovi(p,fine);return false;}
    b.vx=b.vy=b.vz=b.wx=b.wy=b.wz=0;r.fase='recupera';
  }else if(!r.raccolta)aggiornaVagante();
  const dentro=()=>Math.abs(p.x)<HL-.20&&Math.abs(p.z)<HW-.20;
  // Il punto mirato per nuotare è un po' oltre la linea, per attraversarla
  // davvero anche se il fallo era a pochi centimetri dal fondo. Da fuori
  // vasca si mira invece verso l'interno; si può battere al primo punto utile.
  const rientro=dentro()?{x:r.punto.x-.35*r.squadra.dir,z:r.punto.z}:
    {x:clamp(r.punto.x,-HL+.55,HL-.55),z:clamp(r.punto.z,-HW+.55,HW-.55)};
  const meta=r.raccolta?r.battuta||rientro:r.bordo?.acqua||b;
  if(!fermoAlControfallo(r,p))muovi(p,meta);
  if(!r.raccolta){
    // Oltre 4 s la raccoglie allungando il braccio, sempre più lontano: nessun ingombro può tenere fermo il gioco.
    if(r.bordo||dist(p,b)>.48+Math.max(0,r.attesa-4)*.25||b.y>1.0)return false;
    r.raccolta=true;b.inUscita=false;b.vx=b.vy=b.vz=b.wx=b.wy=b.wz=0;
  }
  const manca=Math.abs(p.x-r.punto.x);
  if(r.manca==null||manca<r.manca-.08){r.manca=manca;r.fermoDa=r.attesa;}
  if(dentro()&&dietro(r,p.x)&&dist(p,b)<.55){
    r.battuta??={x:p.x,z:p.z};
    return true;
  }
  r.battuta=null;
  // Palla raccolta davanti alla linea o all'esterno: il battitore rientra
  // con la palla davanti, finché può davvero battere dal punto legale.
  const k=1-Math.exp(-dt*12);
  b.x+=(p.x+p.fx*.23-b.x)*k;b.z+=(p.z+p.fz*.23-b.z)*k;b.y+=(BRV-b.y)*k;
  return false;
}
