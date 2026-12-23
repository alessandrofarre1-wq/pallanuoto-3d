// La sirena ferma i cronometri. Il pallone prosegue dal punto raggiunto,
// mentre gli avversari guadagnano il diritto alla battuta, senza averlo in mano.
import { sirena, whistle } from './audio.js';
import { BRV, HL, HW, clamp, dist } from './costanti.js';
import { annuncia } from './cronaca.js';
import { autoBatti, deadBall, giveBall } from './regole.js';
import { disponibileAllaBattuta, scegliBattitore } from './rimessa-laterale.js';
import { chiudiAzione } from './statistiche.js';
import { ball, fight, game, other, setCtrl } from './stato.js';
import { doPass, startAct } from './tiri.js';
import { CARICHE } from './taratura.js';

export function possessoScaduto(){
  if(game.sfida)return false;      // v1.71: nel training center il tempo del tentativo lo chiude sfide.js
  if(!game.possTeam||game.clock<=0||game.shot>0||game.penalty||game.rigoreDifferito||ball.afterShot)return false;
  // daTiro può ancora essere impostato dopo una presa. Solo il pallone già
  // partito ha diritto a terminare il tiro, anche se sta rotolando in acqua.
  return !(ball.daTiro&&(ball.state==='flight'||ball.state==='free'));
}

export function fischiaScadenza(){
  const squadra=other(game.possTeam),portatore=ball.state==='held'?ball.holder:null;
  chiudiAzione('tempo');
  whistle(.4);sirena();
  annuncia('possesso',"Tempo d'azione scaduto",{squadra,dettaglio:`palla ${squadra.short}`});
  game.shot=0;fight.active=false;
  if(portatore){
    // Appoggio sull'acqua davanti al fianco: il punto non dipende dal mesh,
    // dalla telecamera o dal fatto che si sia disegnato il fotogramma.
    ball.x=portatore.x+portatore.fx*.32;
    ball.z=portatore.z+portatore.fz*.32;
    ball.y=BRV;ball.vx=ball.vy=ball.vz=ball.wx=ball.wy=ball.wz=0;
  }
  const inMoto=!portatore&&(ball.state==='flight'||Math.hypot(ball.vx,ball.vy,ball.vz)>.1);
  Object.assign(ball,{state:'dead',holder:null,target:null,kind:null,daTiro:false,afterShot:false,
    inUscita:inMoto,inRete:false,tiroLiberoPer:null,raccordoPresa:null,raccordoVista:null});
  const r={tipo:'scadenza',fase:'recupera',squadra,battitore:scegliBattitore(squadra,ball,true),portatore,
    attesa:0,raccolta:false,punto:null};
  deadBall(0,null,null,r);
}

// Gli orologi ripartono alla battuta. Il solo controllo del pallone non apre
// l'azione a referto, non libera gli espulsi e non avvia il nuovo possesso.
function riapriGioco(r){
  const p=r.battitore;
  game.rimessaLaterale=null;game.fermoFallo=null;game.after=null;game.timer=0;game.state='play';
  giveBall(p,true);p.falloDa=null;p.falloT=null;p.freeThrow=true;
}
export function battiScadenza(p,compagno=null){
  const r=game.rimessaLaterale;
  if(game.state!=='stop'||r?.tipo!=='scadenza'||r.fase!=='pronta'||p!==r.battitore||ball.holder!==p)return false;
  if(!compagno){r.fase='autobattuta';r.palleggio=0;return true;}
  if(compagno===p||compagno.team!==r.squadra||!disponibileAllaBattuta(compagno))return false;
  r.fase='passaggio';r.destinatario=compagno;r.schedaDestinatario=compagno.scheda;
  startAct(p,'pass',CARICHE.passaggio,()=>doPass(p,compagno),[compagno.x,compagno.z]);
  return true;
}

export function scegliRecuperanteScadenza(r){
  // La squadra può scegliere il recuperante sul volo vero: quello vicino
  // al portatore al fischio può trovarsi a molti metri dal punto di caduta.
  if(!r.raccolta){
    const vicino=scegliBattitore(r.squadra,ball,true);
    if(!disponibileAllaBattuta(r.battitore)||vicino&&dist(vicino,ball)+.75<dist(r.battitore,ball))r.battitore=vicino;
  }
}

// Durante una raccolta vicina, il riferimento di marcatura può cadere
// proprio sul pallone. I soli corpi sul tragitto fanno un passo di lato e
// tengono quel posto fino alla presa. Anche un compagno può fare schermo.
export function spazioPerLaRaccolta(r,p){
  const b=r.battitore;
  if(r.raccolta||!b||r.bordo||ball.y>BRV+.16||dist(b,ball)>2.15)return null;
  let c=r.corridoio;
  if(!c||c.battitore!==b||dist(c,ball)>.4){
    const dx=b.x-ball.x,dz=b.z-ball.z,l=Math.hypot(dx,dz);
    if(l<.01)return null;
    c=r.corridoio={x:ball.x,z:ball.z,ux:dx/l,uz:dz/l,l,battitore:b,posti:new Map()};
  }
  if(c.posti.has(p))return c.posti.get(p);
  const x=p.x-c.x,z=p.z-c.z,lungo=clamp(x*c.ux+z*c.uz,0,c.l);
  const px=c.x+c.ux*lungo,pz=c.z+c.uz*lungo;
  if(Math.hypot(p.x-px,p.z-pz)>1.05)return null;
  // Sceglie il fianco più vicino che lascia davvero spazio, anche lungo
  // la corda. Stessa posizione di raccolta e stesso raggio della mano.
  const lato=(p.z-pz)*c.ux-(p.x-px)*c.uz>=0?1:-1;
  let meta=null,qualita=-Infinity;
  for(const segno of [lato,-lato]){
    const q={x:clamp(px-segno*c.uz*1.25,-HL+.25,HL-.25),z:clamp(pz+segno*c.ux*1.25,-HW+.25,HW-.25),indietro:true};
    const utile=Math.abs((q.z-pz)*c.ux-(q.x-px)*c.uz);
    const valore=Math.min(1.1,utile)*3-dist(q,p);
    if(valore>qualita){meta=q;qualita=valore;}
  }
  c.posti.set(p,meta);
  return meta;
}

export function aggiornaRecuperoScadenza(r,dt,muovi,decidi){
  const p=r.battitore;
  if(!p)return;
  if(r.fase==='recupera'){
    const meta=r.raccolta?r.punto:r.bordo?.acqua||ball;
    muovi(p,meta);
    if(!r.raccolta){
      if(r.bordo||r.portatore&&r.attesa<.20||dist(p,ball)>.48||ball.y>BRV+.12)return;
      r.raccolta=true;ball.inUscita=false;
      ball.vx=ball.vy=ball.vz=ball.wx=ball.wy=ball.wz=0;
      r.punto={x:clamp(ball.x,-HL+.45,HL-.45),z:clamp(ball.z,-HW+.45,HW-.45)};
    }
    const corpoDentro=Math.abs(p.x)<=HL-.2&&Math.abs(p.z)<=HW-.2;
    const pallaDentro=Math.abs(ball.x)<=HL-.12&&Math.abs(ball.z)<=HW-.12;
    if(!corpoDentro||!pallaDentro||dist(p,r.punto)>.5){
      const k=1-Math.exp(-12*dt),x=p.x+p.fx*.23,z=p.z+p.fz*.23;
      const davantiX=corpoDentro?clamp(x,-HL+.18,HL-.18):x;
      const davantiZ=corpoDentro?clamp(z,-HW+.18,HW-.18):z;
      ball.x+=(davantiX-ball.x)*k;ball.z+=(davantiZ-ball.z)*k;ball.y+=(BRV-ball.y)*k;
      return;
    }
    r.fase='pronta';r.prontaDa=r.attesa;
    ball.raccordoPresa={x:ball.x,y:ball.y,z:ball.z,t:game.time,pausa:0};
    ball.holder=p;ball.state='held';ball.holdTime=0;
    if(p.team.human&&!game.autoplay)setCtrl(p);
    return;
  }
  if(ball.raccordoPresa)ball.raccordoPresa.pausa+=dt;
  // Frenata breve alla presa, senza scivolare con il pallone fino all'uomo successivo.
  const freno=Math.exp(-10*dt);
  p.vx*=freno;p.vz*=freno;muovi(p,p,true);
  ball.x=p.x;ball.z=p.z;ball.y=BRV;
  if(r.fase==='pronta'){
    const scelta=decidi(r);
    if(scelta!==undefined)battiScadenza(p,scelta);
    return;
  }
  if(r.fase==='autobattuta'){
    r.palleggio=Math.min(1,r.palleggio+dt/.28);
    ball.y+=.14*4*r.palleggio*(1-r.palleggio);
    if(r.palleggio===1){
      riapriGioco(r);autoBatti(p);
      p.autoBattutaT=null; // il palleggio è già stato mostrato durante la battuta
    }
    return;
  }
  const a=p.act,m=r.destinatario;
  if(!a||!disponibileAllaBattuta(m)||m.scheda!==r.schedaDestinatario){p.act=null;r.fase='pronta';return;}
  a.t+=dt;
  if(a.t<a.wind+a.frusta)return;
  // Il rilascio, l'assegnazione e il primo istante del nuovo possesso
  // coincidono. giveBall inizializza il portatore e quindi il suo gesto.
  a.done=true;riapriGioco(r);p.freeThrow=false;p.act=a;a.fn();
}
