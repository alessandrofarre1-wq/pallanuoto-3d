import { scalaStatura } from '../aspetto.js';
import { Quaternion, Vector3 } from 'three';
import { aggiornaMani } from './mani.js';
import { aggiornaViso } from './espressioni.js';
import { muoviCorpo } from './corpo.js';
import { applicaIncontro } from './incontro-registrato.js';
import { animaBordo } from './pregara-bordo.js';
import { computePose, ik, L1, L2 } from './pose.js';
import { applicaTiroRegistrato } from './tiro-plask-vista.js';
import { lisciaArti } from './arti-lisci.js';
import { applicaRipresa } from './pregara-tiri.js';

// secondi dall'inizio del gesto in cui il braccio raggiunge la posa di carica senza scatti
const AVVIO_GESTO = .15;
const v = new Vector3(), q = new Quaternion(), avantiModello = new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI/2);
function braccio(J,lato,x,y,z,normale=[0,-1,0],hint=[0,-1,.55]){
  const n=lato>0?'R':'L',s=J['s'+n];
  [J['e'+n],J['h'+n]]=ik(s,[s[0]+x,s[1]+y,s[2]+lato*z],L1,L2,[hint[0],hint[1],lato*hint[2]]);
  J['n'+n]=[normale[0],normale[1],lato*normale[2]];
}
// Il gomito apre spazio di fianco al viso. L'avambraccio sale davanti al
// corpo e fa il cenno solo quando è alto; il polso prosegue la sua linea.
function salutaIlPubblico(J,p,lato){
  const n=lato>0?'R':'L',spalla=J['s'+n],k=p.saluto,t=p.tempoSaluto;
  const alzaGomito=.24+1.45*k, alzaMano=.31+2.55*k;
  const apertura=L1*Math.sin(alzaGomito);
  const gomito=J['e'+n]=[spalla[0]+apertura*Math.sin(.27),spalla[1]-L1*Math.cos(alzaGomito),
    spalla[2]+lato*apertura*Math.cos(.27)];
  const cenno=.21*k*k*Math.sin(6.7*t+.34*(p.i%4))+.06*k;
  const su=-Math.cos(alzaMano),fuori=-Math.sin(.18)*Math.sin(alzaMano);
  J['h'+n]=[gomito[0]+L2*Math.cos(.18)*Math.sin(alzaMano),
    gomito[1]+L2*(su*Math.cos(cenno)-fuori*Math.sin(cenno)),
    gomito[2]+lato*L2*(su*Math.sin(cenno)+fuori*Math.cos(cenno))];
  // Girare sull'asse reale dell'avambraccio evita l'inversione del palmo
  // quando il polso, a metà della salita, punta un istante verso la tribuna.
  J['pron'+n]=-.60-1.22*k;
  J['morbido'+n]=0;
  J['polso'+n]=.07-.08*k;
  J.aperturaSaluto=lato*k;
}
// v2.83: ESERCIZI VERI A SECCO. Ale: «i movimenti di riscaldamento che non hanno senso». Prima tutti e tre i gesti tenevano
// le mani davanti al petto e i due della coppia si guardavano: sembrava una chiacchierata. Ora sono i due esercizi che ogni
// nuotatore fa sul bordo prima di entrare, più il passo sul posto a ginocchia alte che c'era già.
export const SECCO=Object.freeze({
  // circonduzioni: giri al secondo (radianti), quanto il braccio che scende sta dietro le spalle (seno dell'angolo a metà discesa:
  // 25°, la guida ne ammette 40), quanto sta largo accanto alla testa e al fianco, quanto girano le spalle
  giro:5.1, dietro:.58, largo:.10, apre:.80, spalle:.12,
  // slanci: radianti al secondo, centro e ampiezza dell'apertura (da 20° oltre il davanti a 22° dietro le spalle), quanto un
  // braccio passa sopra l'altro quando si incrociano
  slancio:4.5, centro:.80, ampiezza:1.15, sopra:.17,
  teso:.985,           // quanto è disteso il braccio (1 = dritto come un bastone)
});
// Circonduzione: il braccio teso fa il giro intero. Sale davanti, passa accanto all'orecchio e scende di fianco, un po' dietro
// le spalle: nessuno riesce a farlo scendere dritto dietro la schiena. fase 0 = braccio lungo il fianco, mezzo giro = in alto.
function circonduzione(J,lato,fase){
  const n=lato>0?'R':'L',s=J['s'+n],sen=Math.sin(fase),cos=Math.cos(fase),dietro=((1-sen)/2)**2;
  const d=[sen*(1-SECCO.dietro*dietro),-cos,SECCO.largo+SECCO.apre*dietro],lungo=(L1+L2)*SECCO.teso/Math.hypot(...d);
  // il gomito resta appena piegato dalla parte da cui il braccio arriva: il suo cardine gira insieme al braccio, senza scatti
  [J['e'+n],J['h'+n]]=ik(s,[s[0]+d[0]*lungo,s[1]+d[1]*lungo,s[2]+lato*d[2]*lungo],L1,L2,[-cos,-sen,0]);
  J['pron'+n]=-1.45;J['morbido'+n]=0;
}
// Slancio: le braccia tese all'altezza delle spalle si aprono all'indietro e tornano a incrociarsi davanti al petto, una volta
// la destra sopra e una volta la sinistra, così non si toccano mai.
function slancio(J,lato,fase){
  const n=lato>0?'R':'L',s=J['s'+n],a=SECCO.centro+SECCO.ampiezza*Math.cos(fase);
  const incrocio=Math.max(0,Math.min(1,(.55-a)/.90)),sopra=lato*Math.sin(fase/2)*SECCO.sopra*incrocio*incrocio*(3-2*incrocio);
  const d=[Math.cos(a),-.04+sopra,Math.sin(a)],lungo=(L1+L2)*SECCO.teso/Math.hypot(...d);
  [J['e'+n],J['h'+n]]=ik(s,[s[0]+d[0]*lungo,s[1]+d[1]*lungo,s[2]+lato*d[2]*lungo],L1,L2,[-Math.sin(a),-.3,lato*Math.cos(a)]);
  J['pron'+n]=-1.45;J['morbido'+n]=0;
}
function posaSulBordo(p,t){
  const fase=t*(5.28+.13*((p.i*3+p.team.idx)%5))+p.i*2.39996+p.team.idx*.91;
  const skip=p.gesto==='ginocchia'?1:0;
  const busto=.035*Math.cos(2*fase)*skip;
  // chi fa le circonduzioni porta avanti la spalla del braccio che sale; a turno uno gira in avanti e uno all'indietro
  const cerchio=(p.i%4<2?1:-1)*(t*(SECCO.giro+.22*Math.cos(p.i*1.7))+p.i*2.40);
  const giro=p.gesto==='circonduzioni'?SECCO.spalle*Math.sin(cerchio):0;
  const saluta=p.gesto==='saluto',respira=saluta?.011*Math.sin(t*2.7+p.i):0;
  const J={hip:[-busto,-.52,.04*Math.sin(fase)*skip],chest:[.025*skip,respira,0],head:[.02,.20,0],oriz:1,angoloTuffo:1e-8,
    testaGiro:saluta?.17*Math.sin(.85*t+p.i*2):-.38*giro};
  for(const lato of [1,-1]){
    const n=lato>0?'R':'L',a=fase+(lato>0?0:Math.PI),s=Math.sin(a), solleva=Math.max(0,s);
    J['s'+n]=[lato*.20*Math.sin(giro),0,lato*.20*Math.cos(giro)];
    const ginocchio=skip*(.09+.29*solleva);
    J['k'+n]=[J.hip[0]+ginocchio,-.89+skip*.23*solleva,lato*.105];
    J['f'+n]=[J.hip[0]-.09*skip,-1.30+.22*solleva*skip,lato*.12];
    if(skip)J['punta'+n]=.42*solleva;
    if(p.gesto==='circonduzioni')circonduzione(J,lato,cerchio+(lato<0?Math.PI:0));
    else if(p.gesto==='slanci')slancio(J,lato,t*(SECCO.slancio+.2*Math.sin(p.i*2.1))+p.i*1.9);
    else if(skip){
      // Il braccio opposto al ginocchio sale davanti al petto, l'altro torna al fianco.
      braccio(J,lato,.16-.17*s,-.30-.10*s,.11,[.20,-.26,-.86],[-.38,-.88,.20]);
    }
    // Anteprima della Carriera (v2.70): braccia lungo i fianchi, gomito appena piegato all'indietro. Con i gomiti in fuori sembravano il doppio.
    else if(p.gesto==='anteprima')braccio(J,lato,.03,-(L1+L2)*.985,.10,[.1,-.12,-1],[-.9,-.2,.12]);
    else if(saluta&&p.i%3===0&&lato===(p.mano==='S'?-1:1))salutaIlPubblico(J,p,lato);
    else if(saluta&&p.i%3===1&&lato===-1)braccio(J,lato,.16,-.37,-.07,[.12,-.15,-1]);
    else if(saluta&&p.i%3===2&&lato===1)braccio(J,lato,.21,-.37+.20*p.saluto,-.11,[.1,-.28,-1]);
    else braccio(J,lato,.055+.17*skip,-.50+.16*skip,.09+.015*Math.cos(a),[.1,-.12,-1]);
  }
  return J;
}
const assePiede=new Vector3(1,0,0),inclinazionePiede=new Quaternion();
function appoggiaPiedi(R,J,p){
  const O=R.corpo.ossa;
  for(const [piede,punta] of [[O.piedeD,J.puntaR],[O.piedeS,J.puntaL]]){
    piede.parent.getWorldQuaternion(q).invert();
    piede.quaternion.copy(q.multiply(R.g.quaternion).multiply(avantiModello));
    if(punta)piede.quaternion.multiply(inclinazionePiede.setFromAxisAngle(assePiede,punta));
  }
  let pianta=Infinity;
  for(const osso of [O.piedeD,O.puntaD,O.piedeS,O.puntaS])pianta=Math.min(pianta,osso.getWorldPosition(v).y);
  const scala=scalaStatura(p.scheda.profilo);
  R.g.position.y+=p.quota+.0455*scala-pianta;R.g.updateWorldMatrix(true,false);
}
// v2.82: IL CORPO NON CAMBIA QUOTA IN UN FOTOGRAMMA. Quando un passaggio comincia, arriva o finisce la posa dell'atleta in acqua
// sale o scende di tre o quattro centimetri tutta insieme, in un fotogramma: si vede come un saltino. In partita le giunture
// arrivano alla posa nuova in qualche fotogramma; qui lo fa la quota del bacino, che insegue quella della posa (QUOTA_FILM al
// secondo). Riparte da capo dopo uno stacco: se l'atleta non è stato disegnato per 0,2 s o si è spostato di mezzo metro.
const QUOTA_FILM=18, bacinoFilm=new Vector3();
function quotaLiscia(R,p,dt,t){
  const C=R.corpo,S=C.quotaFilm||(C.quotaFilm={y:0,t:-9,x:0,z:0}),osso=C.ossa.bacino;
  osso.updateWorldMatrix(true,false);bacinoFilm.setFromMatrixPosition(osso.matrixWorld);
  const vera=bacinoFilm.y-R.g.position.y;
  if(t-S.t>.2||t<S.t||Math.hypot(p.x-S.x,p.z-S.z)>.5)S.y=vera;
  else S.y+=(vera-S.y)*(1-Math.exp(-dt*QUOTA_FILM));
  S.t=t;S.x=p.x;S.z=p.z;
  R.g.position.y+=S.y-vera;
}
export function animaFigurante(p,t,dt){
  const R=p.mesh;if(!R.corpo)return;
  if(p.registrazione){
    applicaIncontro(R,p,p.registrazione);
    return;
  }
  R.g.position.set(p.x,p.secco?0:p.quota,p.z);R.g.rotation.set(0,-Math.atan2(p.fz,p.fx),0);
  let J;
  if(p.tuffo!==null){
    p.phase=t*5.2+p.i*1.83;p.orizPrec=p.oriz;
    const nuoto=p.primaBracciata>0?computePose(p,0,t):null;
    J=animaBordo(p,dt,nuoto,muoviCorpo,braccio);
  }else if(p.secco){
    J=posaSulBordo(p,t);
    // Nella nuova inquadratura la mano parte dal fianco, anche se il
    // figurante ha appena nuotato. La rotazione del nuoto finisce al taglio.
    if(J.aperturaSaluto===0)R.corpo.bracci[p.mano==='S'?-1:1].angolo=undefined;
    muoviCorpo(R,J,J,dt);appoggiaPiedi(R,J,p);
  }else{
    // La bracciata, la bicicletta e la catena del tiro sono quelle della partita.
    p.phase=p.faseNuotoCerchio??(t*(p.gesto==='scatto'?6.5:4.7)+p.i*1.83);
    J=computePose(p,0,t);
    if(p.gesto==='capitano'||p.gesto==='cerchio'){
      const parla=p.gesto==='capitano', accento=p.accentoCapitano, risposta=p.rispostaCerchio;
      const ritmo=t*(1.9+(p.i%3)*.14)+p.i*2.39+p.team.idx;
      const ampiezza=.035+.060*p.spintaCerchio;
      for(const lato of [-1,1]){
        const nome=lato===1?'R':'L',e='e'+nome,h='h'+nome,n='n'+nome;
        const primaE=J[e],primaH=J[h],primaN=J[n];
        if(parla&&lato===(p.mano==='S'?-1:1)){
          braccio(J,lato,.28+.13*accento,-.14+.57*accento,.15,[.55,-.65,.18]);
        }else{
          const fase=ritmo+lato*.8;
          braccio(J,lato,.20+ampiezza*Math.sin(fase)+.10*risposta,-.12+.05*Math.cos(fase)+.08*risposta,.30+.06*Math.cos(fase));
        }
        // La mano che sostiene in acqua si distende nella prima bracciata.
        // Mescoliamo anche il gomito e il palmo mentre il busto gira.
        for(const [k,prima] of [[e,primaE],[h,primaH],[n,primaN]])if(prima)
          for(let i=0;i<3;i++)J[k][i]=prima[i]+(J[k][i]-prima[i])*p.pesoCerchio;
      }
      J.testaGiro=p.pesoCerchio*(p.sguardoCerchio+(parla?.27*Math.sin(t*.95):.09*Math.sin(ritmo*.45)));
      J.head[0]+=(parla?.034*accento:.045*risposta)*p.pesoCerchio;
    }
    if(p.tiene&&!p.act){braccio(J,p.mano==='S'?-1:1,.20,.32,.16,[.20,.95,.15]);}
    if(p.riceve>0){
      const lato=p.direzioneRicezione||(p.mano==='S'?-1:1),chiave=lato===1?'R':'L';
      const prima=J['h'+chiave],s=J['s'+chiave],u=p.riceve;
      const quota=p.isGK?.45:.29,altezza=p.isGK?.20*u:0;
      braccio(J,lato,(prima[0]-s[0])*(1-u)+.28*u,(prima[1]-s[1])*(1-u)+quota*u,lato*(prima[2]-s[2])*(1-u)+.22*u,[.9,.26,.1]);
      R.g.position.y+=altezza;
    }
    if(p.attesaTiro>0){
      // Aumenta la superficie coperta al culmine della carica, con i gomiti ancora piegati.
      for(const lato of [-1,1]){
        const n=lato>0?'R':'L',s=J['s'+n],h=J['h'+n],u=p.attesaTiro;
        braccio(J,lato,(h[0]-s[0])*(1-u)+.16*u,(h[1]-s[1])*(1-u)+.13*u,
          lato*(h[2]-s[2])*(1-u)+.39*u,[.9,.05,.22],[-.14,-.38,.8]);
      }
      R.g.position.y+=.08*p.attesaTiro;
    }
    if(p.tuffoSulTiro>0){
      const u=p.tuffoSulTiro,lato=p.team.dir>0?-1:1,n=lato>0?'R':'L';
      const e=J['e'+n],h=J['h'+n],palmo=J['n'+n];
      braccio(J,lato,.12,.32,.44,[.88,.18,.10],[-.12,.12,.9]);
      for(const [k,prima] of [['e'+n,e],['h'+n,h],['n'+n,palmo]]){
        if(prima)for(let i=0;i<3;i++)J[k][i]=prima[i]+(J[k][i]-prima[i])*u;
      }
      J.hip[2]-=lato*.15*u;
      J.portiereAperto=true;
    }
    muoviCorpo(R,J,J,dt);
    if(p.gesto==='tiro')applicaTiroRegistrato(R,p,J,J,{hold:p.tiene,gesto:p.act,gameTime:t,protezioneGesto:0},dt);
    // v2.75: come in partita (v2.00). All'inizio e alla fine di un passaggio o di un tiro il braccio cambiava posa in
    // un fotogramma solo, fino a mezzo metro: ora ci arriva come una molla. Dopo l'avvio del gesto il braccio è esatto,
    // così la frustata resta secca. Il pallone è disegnato sulla mano, quindi resta in mano anche mentre la molla lavora.
    const esatte=(p.act&&p.act.t>=AVVIO_GESTO)||p.attesaTiro>0||p.tuffoSulTiro>0;
    lisciaArti(R,'braccia',!esatte,dt,t);
    lisciaArti(R,'gambe',true,dt,t);
    quotaLiscia(R,p,dt,t);
  }
  J.manoS=p.mano==='S';J.ballHand=p.tiene;
  const alPubblico=p.gesto==='saluto'?.22*p.saluto:0;
  if(p.gesto==='capitano'||p.gesto==='cerchio'){
    const chiama=p.gesto==='capitano'?p.accentoCapitano:p.rispostaCerchio;
    aggiornaViso(R.corpo.viso,chiama>.05?'effort':'focus',(.22+.39*chiama)*p.pesoCerchio,dt);
  }else aggiornaViso(R.corpo.viso,'celebrate',alPubblico,dt);
  aggiornaMani(R.corpo.mani,p,J,dt);
  // v2.80: i due tiri del riscaldamento sono pose registrate dalla partita, messe sopra la posa d'attesa
  if(p.riprese)for(const r of p.riprese)applicaRipresa(R,r.nome,r.indice,r.t,r.peso,r.verso);
  R.g.userData.tiro=p.riprese?p.ruoloTiro+':'+p.team.idx:null;      // per tests/prepartita-tiri.mjs
  R.g.updateWorldMatrix(true,true);
}
