// Lettura geometrica del duello: FIN, Dentro la pallanuoto, PDF pp. 23–37 e 42–50.
// I numeri di campo restano quelli del gioco; non sono numeri di cuffia.
import { GW, HL, HW, clamp, rnd } from './costanti.js';
import { ball, fight, game, goalX, other } from './stato.js';
import { difensoreEntrata, postoCentro } from './entrate.js';
import { doppio } from './lettura-difesa.js';
import { sorpresoDalloStacco } from './gesti-acqua.js';
import { CENTRO_PALLA, LETTURA_DIFESA, MEZZA_ROTAZIONE, POSIZIONE_BOA, ZONA_EMME } from './taratura.js';      // numeri del bilanciamento

export const difensoreCentro = boa => difensoreEntrata(boa);
const unita = (x,z) => { const l=Math.hypot(x,z)||1; return {x:x/l,z:z/l}; };
const differenza = a => Math.atan2(Math.sin(a),Math.cos(a));

// Una ricezione già fronte alla porta non deve aspettare il flag di una girata.
// Il portiere può ancora parare; un altro difensore sulla linea può chiudere l'occasione.
export function boaFrontePorta(boa){
  if(!boa||boa.isGK||boa.excluded||boa.uscendo||game.state!=='play'||game.possTeam!==boa.team||
    ball.state!=='held'||ball.holder!==boa||boa.freeThrow)return false;
  const dx=goalX(boa.team)-boa.x,dz=-boa.z,L2=dx*dx+dz*dz,L=Math.sqrt(L2),f=Math.hypot(boa.fx||0,boa.fz||0);
  if(L<.1||L>5||Math.abs(boa.z)>3.2||f<.1||((boa.fx||0)*dx+(boa.fz||0)*dz)/(L*f)<.65)return false;
  return !other(boa.team).players.some(d=>{
    if(d.isGK||d.excluded||d.uscendo)return false;
    const u=((d.x-boa.x)*dx+(d.z-boa.z)*dz)/L2;
    return u>.03&&u<.98&&Math.hypot(d.x-boa.x-u*dx,d.z-boa.z-u*dz)<.65;
  });
}

export function leggiCentro(boa,def,portatore=ball){
  if(!def||def.excluded||def.uscendo||Math.hypot(def.x-boa.x,def.z-boa.z)>1.8)
    return {tipo:'libero',ricevibile:true,apertura:1,vantaggio:1,lato:0,spalle:false,addosso:false};
  const g=unita(goalX(boa.team)-boa.x,-boa.z),dx=def.x-boa.x,dz=def.z-boa.z,r=Math.hypot(dx,dz)||0.001;
  // Se ha già palla il riferimento è il perimetro, opposto alla porta.
  const sx=portatore===boa||Math.hypot(portatore.x-boa.x,portatore.z-boa.z)<0.1?-g.x:portatore.x-boa.x;
  const sz=portatore===boa||Math.hypot(portatore.x-boa.x,portatore.z-boa.z)<0.1?-g.z:portatore.z-boa.z;
  const s=unita(sx,sz),fronte=(dx*s.x+dz*s.z)/r,porta=(dx*g.x+dz*g.z)/r;
  const lungo=dx*s.x+dz*s.z,laterale=Math.abs(dx*s.z-dz*s.x);
  // v1.61: nella zona a M (v1.75: in tutte le zone) un secondo difensore sta davanti alla boa. Il passaggio trova lui, anche se il marcatore è dietro.
  const davanti=(def.team?.defPlay===3||def.team?.defPlay===1)&&portatore!==boa&&other(boa.team).players.some(d=>{
    if(d===def||d.isGK||d.excluded||d.uscendo)return false;
    const ex=d.x-boa.x,ez=d.z-boa.z,l=ex*s.x+ez*s.z;return l>.2&&l<2.2&&l<Math.hypot(sx,sz)&&Math.abs(ex*s.z-ez*s.x)<.56;
  });
  const chiude=davanti||lungo>0&&lungo<Math.hypot(sx,sz)&&laterale<0.56;
  const apertura=clamp(1-Math.max(0,fronte)*clamp((1.8-r)/0.9,0,1),0,1);
  const tipo=fronte>0.5?'anticipo':porta>0.45?'dietro':'lato';
  return {tipo,ricevibile:!chiude&&apertura>0.28,apertura,
    vantaggio:clamp(apertura*1.5-0.7+porta*0.25,-1,1),
    lato:Math.sign(-g.z*dx+g.x*dz),spalle:porta>0.45&&r<1.65,
    // v0.81: con la palla e il marcatore vicino al fianco o dietro, il centroboa non si gira da solo verso la porta (CENTRO_PALLA)
    addosso:r<CENTRO_PALLA.addosso&&fronte<0.5};
}

export function centroTarget(boa){
  const gx=goalX(boa.team),dir=boa.team.dir,base=boa.team.schema?.attacco?.[postoCentro(boa.team)-1]||[2.6,0];
  const def=difensoreCentro(boa),lettura=leggiCentro(boa,def),lato=lettura.lato||Math.sign(ball.z*dir)||(boa.mano==='S'?-1:1);
  let d=base[0],z=base[1];
  // v1.83 (lettura-difesa.js): con il doppio centroboa si sta uno per parte; contro la zona ci si tira indietro
  const coppia=doppio(boa.team);if(coppia){ d=LETTURA_DIFESA.doppio.centro[0];z=coppia.side*LETTURA_DIFESA.doppio.centro[1]; }
  else if(other(boa.team).defPlay===1)d=Math.max(d,LETTURA_DIFESA.centro);
  const duello=d<=5&&Math.abs(z)<=3.2&&Math.abs(gx-boa.x)<5.2;
  if(duello&&lettura.tipo==='anticipo'){ d=Math.max(d,3.5);z-=lato*0.85; }
  else if(duello&&lettura.tipo==='lato') z-=lato*0.65;
  // La base può essere editata; l'adattamento al marcatore resta entro lo spazio del centro.
  return {x:gx-dir*clamp(d,0.5,10),z:clamp(z*dir,-HW+0.5,HW-0.5)};
}

// Il centro prepara la ricezione mentre il compagno alza la palla. Sceglie
// una sola spalla per quella finta: cambiare lato a ogni passo lo farebbe
// oscillare davanti al marcatore. Il punto è una destinazione di nuoto.
const offerteInFinta=new WeakMap();
function passoLiberoAlCentro(boa,punto){
  const dx=punto.x-boa.x,dz=punto.z-boa.z;
  for(const t of [boa.team,other(boa.team)])for(const q of t.players){
    if(q===boa||q.excluded||q.uscendo)continue;
    // Un avversario già a contatto può essere lasciato alle spalle. Non si
    // attraversa una spalla o un compagno che entra nel tragitto.
    if((q.x-boa.x)*dx+(q.z-boa.z)*dz>0&&distanzaSegmento(q,boa,punto)<(t===boa.team?1:.75))return false;
  }
  return true;
}
export function offertaInFinta(boa,h){
  const precedente=offerteInFinta.get(boa),gesto=h.act;
  if(precedente?.portatore===h&&precedente.possT===game.possT&&precedente.identita===boa.scheda&&precedente.portatoreId===h.scheda&&
    (gesto===precedente.gesto || h.fakeCount>0&&h.ultimaFintaT>=precedente.inizio&&game.time-h.ultimaFintaT<1.5&&gesto?.kind!=='fake')){
    if(precedente.punto)return passoLiberoAlCentro(boa,precedente.punto)?precedente.punto:null;
    // Un aiuto può uscire proprio sulla finta: rileggi lo spazio finché il
    // gesto è in corso. Una spalla già scelta non cambia a ogni fotogramma.
    if(game.time-precedente.inizio<.12)return null;
  }
  if(gesto?.kind!=='fake')return null;
  const gx=goalX(boa.team),profondita=(gx-boa.x)*boa.team.dir;
  if(profondita<2||profondita>4.5||Math.abs(boa.z)>3||Math.hypot(gx-h.x,h.z)>9)return null;
  const def=difensoreCentro(boa);
  if(!def||Math.hypot(def.x-boa.x,def.z-boa.z)>2.1)return null;
  let migliore=null,valore=-Infinity;
  for(const lato of [-1,1]){
    const punto={x:gx-boa.team.dir*clamp(profondita,2.4,3.8),z:clamp(boa.z+lato*1.25,-3,3)};
    if(!passoLiberoAlCentro(boa,punto))continue;
    let spazio=2;
    for(const d of other(boa.team).players)if(!d.excluded&&!d.uscendo)
      spazio=Math.min(spazio,distanzaSegmento(d,h,punto));
    if(spazio<.42)continue;
    // Legge l'intera diagonale e se il proprio corpo può schermare il marcatore.
    const margine=Math.hypot(def.x-punto.x,def.z-punto.z);
    const lettura=leggiCentro({...punto,team:boa.team},def,h);
    const voto=spazio+Math.min(margine,1.8)*.25+lettura.apertura*.35-Math.hypot(h.x-punto.x,h.z-punto.z)*.06;
    if(voto>valore){valore=voto;migliore=punto;}
  }
  offerteInFinta.set(boa,{gesto,portatore:h,portatoreId:h.scheda,identita:boa.scheda,possT:game.possT,inizio:game.time,punto:migliore});
  return migliore;
}

// v1.73, manuale FIN «Dentro la pallanuoto», capitolo sul difensore del centroboa: in pressing il marcatore guarda la direttrice
// palla-boa. Legge un attimo dopo il passaggio dove arriva la palla, prima se la sua Difesa è alta, e non quando ci è già arrivata.
function direttrice(def,boa){
  const m=ball.target;
  return ball.state==='flight'&&ball.kind==='pass'&&m&&m!==boa&&m.team===boa.team&&Number.isFinite(ball.tx)&&Number.isFinite(ball.tz)&&
    ball.flightT>=POSIZIONE_BOA.lettura[0]-POSIZIONE_BOA.lettura[1]*(def.st?.def??.5)?{x:ball.tx,z:ball.tz}:ball;
}
export function anticipoTarget(def,boa){
  if(sorpresoDalloStacco(def,boa))return {x:def.x,z:def.z};      // v1.84: guardava la palla, il centroboa si è appena staccato sul dorso
  const g=unita(goalX(boa.team)-boa.x,-boa.z),anticipo=def.team.defPlay===2||def.team.defPlay===1&&!!def.team.zona?.davanti,emme=def.team.defPlay===3,davanti=anticipo&&ball.holder!==boa,P=POSIZIONE_BOA;
  // v1.62, Ale: nella M chi marca la boa sta «proprio dietro, cioè tra la boa e il portiere; al massimo deve cambiare lato (spalla della
  // boa) se la palla ce l'ha 2 o 4 in modo da parare il tiro incrociato»: la spalla è quella lontana dalla palla.
  const lontano=Math.abs(ball.z)>ZONA_EMME.spalla?-Math.sign(ball.z):0,q=davanti?direttrice(def,boa):null;
  const s=davanti?unita(q.x-boa.x,q.z-boa.z):emme?unita(goalX(boa.team)-boa.x,lontano*GW*ZONA_EMME.incrocio-boa.z):g;
  const dx=def.x-boa.x,dz=def.z-boa.z,r=Math.hypot(dx,dz),a=r>0.05?Math.atan2(dz,dx):Math.atan2(g.z,g.x);
  const dest=Math.atan2(s.z,s.x),delta=differenza(dest-a);
  // Waypoint sull'arco: una destinazione opposta non passa attraverso il corpo del boa.
  const verso=Math.abs(Math.abs(delta)-Math.PI)<0.05?(def.uid%2?1:-1):Math.sign(delta);
  // Nella M chi si trova di fianco o davanti alla boa le gira intorno largo e deciso: a contatto ci metteva quasi 6 s.
  // v1.73: lo stesso in pressing per andare davanti (manuale: si stacca appena e le nuota intorno, senza farsi bloccare).
  // Se un compagno della boa sta entrando non si stacca: le resta addosso, così non finisce sulla strada di chi taglia (con il giro largo
  // l'entrata della 2 liberava un uomo il 15% delle volte invece del 74%, l'incrocio delle ali il 30% invece del 73%).
  const libero=davanti&&!boa.team.players.some(q=>q!==boa&&q.cut);
  const Z=emme?ZONA_EMME.giro:P.giro,giro=(emme||libero)&&Math.abs(delta)>Z.oltre,passo=giro?Z.passo:0.5;
  // Conquistata la posizione, la spinge verso la linea dei 2 metri: vince il più forte (LOTTA_FORZA in fisica.js separate).
  const spinge=libero&&!giro&&(goalX(boa.team)-boa.x)*boa.team.dir>P.finoA&&s.x*boa.team.dir<-P.versoPorta;
  const ang=a+verso*Math.min(Math.abs(delta),passo),rag=giro?Z.largo:emme?ZONA_EMME.dietro:spinge?P.spinta:0.96;
  if(davanti&&giro)def.giraBoa=game.time+.1;
  return {x:boa.x+Math.cos(ang)*rag,z:boa.z+Math.sin(ang)*rag,sprint:r>1.8||emme&&giro,deciso:giro};
}

function distanzaSegmento(p,a,b){
  const dx=b.x-a.x,dz=b.z-a.z,L2=dx*dx+dz*dz;
  const u=L2?clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/L2,0,1):0;
  return Math.hypot(p.x-a.x-u*dx,p.z-a.z-u*dz);
}
function trattoGirataLibero(boa,def,a,b){
  if(Math.abs(b.x)>HL-.3||Math.abs(b.z)>HW-.4||distanzaSegmento(def,a,b)<.75)return false;
  for(const t of [boa.team,other(boa.team)])for(const p of t.players){
    if(p===boa||p===def||p.excluded||p.uscendo)continue;
    // Leggere i corpi lungo il tragitto, non solo il punto finale: il
    // centroboa non attraversa un secondo marcatore per completare il gesto.
    if(distanzaSegmento(p,a,b)<(p.isGK?1.05:p.team===boa.team?.8:.86))return false;
  }
  return true;
}
function fronteLibero(boa,x=boa.x,z=boa.z){
  const gx=goalX(boa.team),dx=gx-x,dz=-z,L2=dx*dx+dz*dz;
  if(L2<.01)return false;
  return !other(boa.team).players.some(d=>{
    if(d.isGK||d.excluded||d.uscendo)return false;
    const u=((d.x-x)*dx+(d.z-z)*dz)/L2;
    return u>.03&&u<.98&&Math.hypot(d.x-x-u*dx,d.z-z-u*dz)<.65;
  });
}
export function girataAncoraAperta(boa,def){
  if(!fronteLibero(boa))return false;
  if(!def||def.excluded||def.uscendo||Math.hypot(boa.x-def.x,boa.z-def.z)>1.8)return true;
  const g=unita(goalX(boa.team)-boa.x,-boa.z),dx=boa.x-def.x,dz=boa.z-def.z;
  // Dopo una girata vera il marcatore può essere ancora vicino, ma alle
  // spalle dell'attaccante. Il solo raggio del duello non annulla il vantaggio.
  // Si apre oltre .22; si richiude solo al rientro quasi al fianco (.08),
  // così la stessa posizione che ha appena aperto il giro resta valida.
  // Dopo una mezza rotazione il marcatore è di fianco, tenuto dalla spalla: si richiude solo se torna davanti (v1.84).
  return (dx*g.x+dz*g.z)/Math.max(.001,Math.hypot(dx,dz))>(boa.mezzaFino>game.time?-MEZZA_ROTAZIONE.fianco:.08);
}

// Confrontare i due corridoi prima di impegnarsi. La mano decide soltanto
// una parità geometrica: non autorizza una girata nel corpo del difensore.
export function viaGirata(boa,def){
  if(!def)return null;
  const g=unita(goalX(boa.team)-boa.x,-boa.z),a=Math.atan2(boa.z-def.z,boa.x-def.x);
  let migliore=null;
  for(const verso of [-1,1]){
    let da=boa,libera=true,progresso=0,aperta=false;
    for(let k=1;k<=18;k++){
      const ang=a+verso*.15*k,punto={x:def.x+Math.cos(ang)*1.02,z:def.z+Math.sin(ang)*1.02};
      if(!trattoGirataLibero(boa,def,da,punto)){libera=false;break;}
      progresso=Math.max(progresso,(punto.x-boa.x)*g.x+(punto.z-boa.z)*g.z);
      const porta=unita(goalX(boa.team)-punto.x,-punto.z);
      const vantaggio=((punto.x-def.x)*porta.x+(punto.z-def.z)*porta.z)/1.02;
      if(vantaggio>.22&&Math.hypot(punto.x-boa.x,punto.z-boa.z)>.25&&fronteLibero(boa,punto.x,punto.z)){
        aperta=true;break;
      }
      da=punto;
    }
    if(!libera||!aperta||progresso<.3)continue;
    const preferito=boa.mano==='S'?-1:1,punteggio=progresso+(verso===preferito?.001:0);
    if(!migliore||punteggio>migliore.punteggio)migliore={verso,punteggio};
  }
  return migliore;
}

// MEZZA ROTAZIONE (v1.84; FIN 3.2.2 e Mistrangelo): con il marcatore di fianco, o davanti con la palla ormai fra il centroboa e il portiere, non
// serve girargli intorno. Il centroboa si gira sul posto verso la porta dalla parte opposta, con la spalla libera fra il marcatore e la palla.
export function mezzaPossibile(boa,def){
  const M=MEZZA_ROTAZIONE,dx=def.x-boa.x,dz=def.z-boa.z,r=Math.hypot(dx,dz);
  if(r>1.6||r<.01)return null;
  const g=unita(goalX(boa.team)-boa.x,-boa.z);
  if((dx*g.x+dz*g.z)/r>=M.fianco)return null;
  const verso=-Math.sign(-dx*g.z+dz*g.x)||(boa.mano==='S'?-1:1),x=boa.x-g.z*verso*M.scarto+g.x*M.avanti,z=boa.z+g.x*verso*M.scarto+g.z*M.avanti;
  return trattoGirataLibero(boa,def,boa,{x,z})&&fronteLibero(boa,x,z)?{x,z,verso}:null;
}
export function avviaGirata(boa,def,soloMezza=false){
  if(boa.girata||ball.holder!==boa||boa.act||boa.freeThrow||boa.pressatoUntil>game.time||boa.stunUntil>game.time||!def||def.excluded) return false;
  if(Math.hypot(def.x-boa.x,def.z-boa.z)>1.6) return false;
  const mezza=boa.mezzaRipensa>game.time?null:mezzaPossibile(boa,def);
  if(mezza){
    const M=MEZZA_ROTAZIONE,ux=mezza.x-boa.x,uz=mezza.z-boa.z,l=Math.hypot(ux,uz)||1;
    boa.mezzaRipensa=game.time+M.ripensa;
    if(rnd()<clamp(M.riesce+M.forza*(fight.forza||0),.2,.95)){
      boa.girata={def,inizio:game.time,possT:game.possT,verso:mezza.verso,mezza:true,aperta:false,x0:boa.x,z0:boa.z,x:boa.x+ux/l*1.5,z:boa.z+uz/l*1.5};
      def.bloccatoSpalla=game.time+M.durata+M.blocca;
      return true;
    }
    // il marcatore tiene: resta la girata a nuoto, la mezza rotazione si riprova fra un attimo
  }
  if(soloMezza)return false;
  const via=viaGirata(boa,def);if(!via)return false;
  boa.girata={def,inizio:game.time,possT:game.possT,verso:via.verso,aperta:false,x0:boa.x,z0:boa.z};
  return true;
}

// Restituisce un obiettivo di nuoto; non modifica mai direttamente x/z o l'orientamento.
export function passoGirata(boa){
  const giro=boa.girata;if(!giro) return null;
  const def=giro.def;
  if(ball.holder!==boa||game.possTeam!==boa.team||giro.possT!==game.possT||game.time<giro.inizio||
    game.time-giro.inizio>CENTRO_PALLA.girataDurata||boa.pressatoUntil>game.time||boa.stunUntil>game.time||def.excluded||boa.excluded||boa.uscendo||game.state!=='play'){
    boa.girata=null;return null;
  }
  if(giro.mezza){
    if(game.time-giro.inizio<MEZZA_ROTAZIONE.durata)return {x:giro.x,z:giro.z};
    boa.girata=null;
    if(fronteLibero(boa)){ boa.turnedUntil=boa.mezzaFino=game.time+1.1;boa.giroVerso=giro.verso;boa.giroRuotaUntil=boa.turnedUntil;boa.giroRuotaPossT=game.possT; }
    return null;
  }
  const g=unita(goalX(boa.team)-boa.x,-boa.z),dx=boa.x-def.x,dz=boa.z-def.z,r=Math.hypot(dx,dz)||0.001;
  const superato=(dx*g.x+dz*g.z)/r;
  const spostato=Math.hypot(boa.x-giro.x0,boa.z-giro.z0);
  if(superato>.22&&spostato>.25&&fronteLibero(boa)){
    giro.aperta=true;boa.girata=null;boa.turnedUntil=game.time+1.1;
    boa.giroVerso=giro.verso;boa.giroRuotaUntil=boa.turnedUntil;boa.giroRuotaPossT=game.possT;
    return null;
  }
  const a=Math.atan2(dz,dx)+giro.verso*0.45;
  const target={x:def.x+Math.cos(a)*1.02,z:def.z+Math.sin(a)*1.02};
  if(!trattoGirataLibero(boa,def,boa,target)){boa.girata=null;return null;}
  return target;
}
