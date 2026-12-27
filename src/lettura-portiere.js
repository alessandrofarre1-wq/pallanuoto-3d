// Percezione numerica del portiere: soltanto posizioni già visibili dopo
// il rilascio. Nessun bersaglio del tiro, velocità interna, rig o sorteggio.
import { G, VIS } from './costanti.js';
import { LETTURA_PORTIERE as P } from './taratura.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=v=>{const x=clamp(v,0,1);return x*x*(3-2*x);};
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const rTorace=.23*VIS/1.45,rTesta=.19*VIS/1.45;
const ALTEZZE_GESTO={shot:.30,pass:.10,lob:.16,fake:.24,beduina:.16,sciarpa:.16,
  rovesciata:.12,girataTiro:.02,polso:.14,torsione:.30,colonnello:.04,schizzo:0};

function orientamento(p){
  const n=Math.hypot(p.fx||0,p.fz||0);
  return n>1e-9?[p.fx/n,p.fz/n]:[p.team?.dir||1,0];
}
function mondo(p,v){
  const [c,s]=orientamento(p);
  return [p.x+VIS*(v[0]*c-v[2]*s),VIS*v[1],p.z+VIS*(v[0]*s+v[2]*c)];
}
function elevazioneVisibile(p,ora){
  // Quote e fasi della posa di gioco (pose.js), senza leggerne p.J, che viene
  // aggiornato dal disegno. Oscillazioni decorative e altezza estetica escluse.
  const a=p.act;
  if(a){
    const c=a.wind>0?clamp(a.t/a.wind,0,1):1;
    const f=clamp((a.t-(a.wind||0)-(a.frusta||.09))/.3,0,1);
    return (ALTEZZE_GESTO[a.kind]??.30)*(.8+.2*(p.stamina??1))*c*(1-.8*f);
  }
  if(p.charging)return .30*(.8+.2*(p.stamina??1))*clamp((p.chargeT||0)/.5,0,1);
  return p.biteUntil>ora?.28:0;
}

// Proxy corpo/testa dalle quote delle pose verticali/crawl e dai raggi della
// sagoma fisica del portiere. VIS è la scala comune dell'atleta base1,932m.
// Non dipende da corpi Three.js, qualità grafica o profili estetici.
export function sagomaOcclusione(p,ora=0){
  const e=ease(p.oriz||0),lift=elevazioneVisibile(p,ora);
  const hip=mix([-.06,-.6+lift,0],[-.50,-.21,0],e);
  const chest=mix([.02,-.06+lift,0],[0,-.07,0],e);
  const head=mix([.05,.16+lift,0],[.17,.09,0],e);
  // La nuotata tiene spalle e testa a pelo d'acqua (posturaVista, pose.js).
  for(const v of [hip,chest,head])v[1]+=.09*e;
  const sfere=[];
  for(const k of [.25,.65,1])sfere.push({centro:mondo(p,mix(hip,chest,k)),raggio:rTorace,parte:'torace'});
  const testa=mondo(p,head);testa[1]+=.03*VIS/1.45;
  sfere.push({centro:testa,raggio:rTesta,parte:'testa'});
  return sfere;
}
export function occhiPortiere(gk,ora=0){
  const [c,s]=orientamento(gk),t=gk.tentativoPortiere;
  const testa=t?.attiva&&t.gid===gk.uid&&t.num===gk.num&&t.scheda===gk.scheda?
    t.sfere[3].centro:sagomaOcclusione(gk,ora)[3].centro;
  return [testa[0]+c*P.occhioAvanti,testa[1]+P.occhioSu,testa[2]+s*P.occhioAvanti];
}

// Segmento occhi→palla contro volumi3D: stessa distanza in pianta può essere
// schermata sotto la testa e libera sopra. Corpi dietro palla/occhi esclusi.
export function pallaVisibilePortiere(gk,B,giocatori,ora=0){
  const occhio=occhiPortiere(gk,ora),d=[B.x-occhio[0],B.y-occhio[1],B.z-occhio[2]];
  const L2=d.reduce((s,v)=>s+v*v,0);
  if(L2<1e-12)return true;
  for(const p of giocatori){
    if(p===gk||p.excluded||p.alPozzetto)continue;
    for(const s of sagomaOcclusione(p,ora)){
      const rel=s.centro.map((v,i)=>v-occhio[i]),u=rel.reduce((q,v,i)=>q+v*d[i],0)/L2;
      if(u<=0||u>=1)continue;
      const r=Math.max(0,s.raggio-P.marginePalla);
      if(rel.reduce((q,v,i)=>q+(v-d[i]*u)**2,0)<r*r)return false;
    }
  }
  return true;
}

// Funzione pura: restituisce il nuovo stato senza modificare palla, giocatori
// o stato precedente. Una revisione fisica riparte da due nuove osservazioni.
export function osservaPallaPortiere(gk,B,giocatori,precedente=null,ora=0){
  const volo=B.flightT,rev=B.revisioneTiro;
  const valida=precedente&&precedente.gid===gk.uid&&precedente.num===gk.num&&precedente.scheda===gk.scheda&&
    precedente.revisione===rev&&precedente.shooter===B.shooter&&volo>=precedente.volo&&ora>=precedente.ora;
  const stato=valida?{...precedente}:{gid:gk.uid,num:gk.num,scheda:gk.scheda,
    revisione:rev,shooter:B.shooter,prima:null,ultima:null,lettura:null};
  stato.volo=volo;stato.ora=ora;
  if(stato.lettura)return stato;
  if(!Number.isFinite(volo)||volo<0||![B.x,B.y,B.z].every(Number.isFinite)||
    !pallaVisibilePortiere(gk,B,giocatori,ora)){
    stato.prima=null;stato.ultima=null;return stato;
  }
  const campione={x:B.x,y:B.y,z:B.z,flightT:volo};
  if(!stato.prima){stato.prima=campione;stato.ultima=campione;return stato;}
  if(volo<=stato.ultima.flightT)return stato;
  stato.ultima=campione;
  const dt=volo-stato.prima.flightT;
  if(dt<P.osservazione-1e-8)return stato;
  stato.lettura={...campione,vx:(campione.x-stato.prima.x)/dt,
    // La differenza fra due quote dà la velocità media: la gravità riporta la
    // stima all'ultimo istante osservato. Aria/effetto restano errore di lettura.
    vy:(campione.y-stato.prima.y)/dt-G*dt/2,vz:(campione.z-stato.prima.z)/dt,
    osservazioneAssorbita:dt,primaVisibile:stato.prima.flightT};
  return stato;
}
