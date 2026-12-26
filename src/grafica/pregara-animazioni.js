import { Quaternion, Vector3 } from 'three';
import { aggiornaMani } from './mani.js';
import { aggiornaViso } from './espressioni.js';
import { muoviCorpo, incontraPalmoCambio } from './corpo.js';
import { animaBordo } from './pregara-bordo.js';
import { computePose, ik, L1, L2 } from './pose.js';
import { applicaTiroRegistrato } from './tiro-plask-vista.js';

const v = new Vector3(), q = new Quaternion(), avantiModello = new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI/2);
function braccio(J,lato,x,y,z,normale=[0,-1,0],hint=[0,-1,.55]){
  const n=lato>0?'R':'L',s=J['s'+n];
  [J['e'+n],J['h'+n]]=ik(s,[s[0]+x,s[1]+y,s[2]+lato*z],L1,L2,[hint[0],hint[1],lato*hint[2]]);
  J['n'+n]=[normale[0],normale[1],lato*normale[2]];
}
function posaSulBordo(p,t){
  const passo=p.distanzaPassi!==null;
  const fase=(passo?p.distanzaPassi*(2*Math.PI)/(1.49+.035*(p.i%5)):t*(5.28+.13*((p.i*3+p.team.idx)%5)))
    +p.i*2.39996+p.team.idx*.91;
  const marcia=p.gesto==='cammina'?p.passata:0, skip=p.gesto==='ginocchia'?1:0;
  const busto=.11*marcia+.045*Math.sin(fase)*skip;
  const incontro=p.incontro;
  const giro=p.gesto==='torsione'?.47*Math.sin(t*2.35+p.i):.075*marcia*Math.sin(fase)+(incontro?.spalle||0);
  const saluta=p.gesto==='saluto',respira=saluta?.011*Math.sin(t*2.7+p.i):0;
  const J={hip:[-busto,-.52,0],chest:[0,respira,0],head:[.02,.20,0],oriz:1,angoloTuffo:1e-8,
    testaGiro:incontro?incontro.testa:saluta?.17*Math.sin(.85*t+p.i*2):marcia*.09*Math.sin(.93*t+p.uid)};
  if(incontro)J.piega={petto:0,bacino:-.75*incontro.spalle,gambe:0};
  for(const lato of [1,-1]){
    const n=lato>0?'R':'L',a=fase+(lato>0?0:Math.PI),s=Math.sin(a), solleva=Math.max(0,s);
    J['s'+n]=[lato*.20*Math.sin(giro),.025*marcia*Math.cos(a),lato*.20*Math.cos(giro)];
    const ginocchio=marcia*(.13+.19*s)+skip*(.09+.29*solleva);
    J['k'+n]=[J.hip[0]+ginocchio,-.89+skip*.23*solleva,lato*.105];
    // La fase dipende dai metri percorsi: anche nel rallentamento davanti
    // al compagno il piede di appoggio attraversa il suolo alla velocità del corpo.
    const arco=passo?Math.asin(.96*s)/Math.asin(.96):s;
    const alzata=passo?Math.max(0,Math.cos(a)):solleva;
    J['f'+n]=[J.hip[0]+.34*arco*marcia-.09*skip,-1.30+.13*alzata*marcia+.22*solleva*skip,lato*.12];
    if(p.gesto==='spalle'){
      const a=t*2.2+p.i*.71+(lato<0?.35:0);
      braccio(J,lato,.33*Math.sin(a),-.04+.43*Math.cos(a),.22,[.1,-.8,.4],[-.25,.04,.86]);
    }else if(p.gesto==='torsione')braccio(J,lato,.31,.05+.08*Math.cos(t*2.35+p.i),.09,[.2,-.8,.1]);
    else if(saluta&&p.i%3===0&&lato===1){
      const k=p.saluto;braccio(J,lato,.10+.13*k,-.50+.99*k,.07+.08*k+.085*k*Math.sin(t*7.7+p.i),[.9,-.3+.35*k,.08]);
    }else if(saluta&&p.i%3===1&&lato===-1)braccio(J,lato,.16,-.37,-.07,[.12,-.15,-1]);
    else if(saluta&&p.i%3===2&&lato===1)braccio(J,lato,.21,-.37+.20*p.saluto,-.11,[.1,-.28,-1]);
    else if(marcia>0){
      // Il gomito arretra, il polso rimane accanto alla coscia. Un piccolo
      // arco esterno lascia spazio alle dita anche al termine dell'oscillazione.
      const avanti=.12-.15*s*marcia,altezza=-.50+.065*(1-s)*marcia,esterno=.16+.035*(1+s);
      const carica=lato===1&&incontro?incontro.carica:0;
      braccio(J,lato,avanti+(.18-avanti)*carica,altezza+(.21-altezza)*carica,
        esterno+(.084-esterno)*carica,[.08+.31*carica,-.28+.32*carica,-1+1.81*carica],
        [-.65+.42*carica,-.42-.27*carica,.25+.39*carica]);
    }else braccio(J,lato,.055+.17*skip,-.50+.16*skip,.09+.015*Math.cos(a),[.1,-.12,-1]);
  }
  return J;
}
function appoggiaPiedi(R,quota){
  const O=R.corpo.ossa;
  for(const piede of [O.piedeD,O.piedeS]){
    piede.parent.getWorldQuaternion(q).invert();piede.quaternion.copy(q.multiply(R.g.quaternion).multiply(avantiModello));
  }
  let pianta=Infinity;
  for(const osso of [O.piedeD,O.puntaD,O.piedeS,O.puntaS])pianta=Math.min(pianta,osso.getWorldPosition(v).y);
  R.g.position.y+=quota+.024-pianta;R.g.updateWorldMatrix(true,false);
}
export function animaFigurante(p,t,dt){
  const R=p.mesh;if(!R.corpo)return;
  R.g.position.set(p.x,p.secco?0:p.quota,p.z);R.g.rotation.set(0,-Math.atan2(p.fz,p.fx),0);
  let J;
  if(p.tuffo!==null||p.uscita!==null){
    p.phase=t*5.2+p.i*1.83;p.orizPrec=p.oriz;
    const nuoto=p.tuffo!==null&&p.tuffo>.85?computePose(p,0,t):null;
    J=animaBordo(p,dt,nuoto,muoviCorpo,braccio);
  }else if(p.secco){J=posaSulBordo(p,t);muoviCorpo(R,J,J,dt);appoggiaPiedi(R,p.quota);}
  else{
    // La bracciata, la bicicletta e la catena del tiro sono quelle della partita.
    p.phase=t*(p.gesto==='scatto'?6.5:4.7)+p.i*1.83;p.orizPrec=p.oriz;
    J=computePose(p,0,t);
    if(p.gesto==='capitano'||p.gesto==='cerchio'){
      const parla=p.gesto==='capitano', accento=(1+Math.sin(t*3.1))*.5;
      if(parla){braccio(J,1,.29,.12+.23*accento,.13,[.6,-.65,.18]);J.testaGiro=.24*Math.sin(t*1.4);}
      else{braccio(J,1,.14,.015,.44);braccio(J,-1,.14,.012,.44);}
    }
    if(p.tiene&&!p.act){braccio(J,p.mano==='S'?-1:1,.20,.32,.16,[.20,.95,.15]);}
    if(p.riceve>0){
      const lato=p.direzioneRicezione||(p.mano==='S'?-1:1),chiave=lato===1?'R':'L';
      const prima=J['h'+chiave],s=J['s'+chiave],u=p.riceve;
      const quota=p.isGK?.45:.29,altezza=p.isGK?.20*u:0;
      braccio(J,lato,(prima[0]-s[0])*(1-u)+.28*u,(prima[1]-s[1])*(1-u)+quota*u,lato*(prima[2]-s[2])*(1-u)+.22*u,[.9,.26,.1]);
      R.g.position.y+=altezza;
    }
    muoviCorpo(R,J,J,dt);
    if(p.gesto==='tiro')applicaTiroRegistrato(R,p,J,J,{hold:!p.act?.done,gesto:p.act,gameTime:t,protezioneGesto:0},dt);
  }
  J.manoS=p.mano==='S';J.ballHand=p.tiene;
  if(p.incontro?.cenno)R.corpo.ossa.testa.rotateX(.106*p.incontro.cenno);
  const cennoAlCompagno=p.incontro?p.incontro.guarda*(.18+.075*Math.sin(p.uid)):0;
  const alPubblico=p.gesto==='saluto'?.22*p.saluto:0;
  aggiornaViso(R.corpo.viso,'celebrate',cennoAlCompagno+alPubblico,dt);
  aggiornaMani(R.corpo.mani,p,J,dt);
  if(p.pesoCinque>0)incontraPalmoCambio(R,p,p.cinque,p.pesoCinque,dt);
  R.g.updateWorldMatrix(true,true);
}
