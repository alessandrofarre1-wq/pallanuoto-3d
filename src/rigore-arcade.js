// Cinque metri in partita, in allenamento e nella serie finale (v2.29, richiesta di Ale).
// Chi tira sceglie prima e tira dopo (v2.74): la levetta sposta il mirino quando vuole, TIRO tenuto dà forza e stringe l'anello mentre il corpo resta
// basso in acqua. Alzando il dito l'arbitro fischia e parte un solo movimento, che non si ferma mai: su fino al costume e tiro.
// Chi para muove un cerchio sulla porta mentre le gambe caricano la spinta: azzurro è presto, verde è il momento, giallo e rosso è tardi.
// Tempi e misure: RIGORE_ARCADE in taratura.js. La parata resta un contatto vero fra la palla e il portiere (fisica.js, parata-portiere.js).
import { GESTO, SPEED, clamp, rnd } from './costanti.js';
import { whistle } from './audio.js';
import { maniBassePortiere, tuffaPortiere } from './fisica.js';
import { stimaArrivoPortiere } from './parata-portiere.js';
import { comandoInUso } from './comando-in-uso.js';
import { inp, pressed } from './input.js';
import { DUE_MANI, RIGORE_ARCADE as RA, pesata } from './taratura.js';
import { ball, ctrl, game, goalX, other, setCtrl } from './stato.js';
import { doShoot, elevazione, startAct } from './tiri.js';

export const arcadeAttivo=s=>!game.autoplay&&!!(s?.team?.human||s&&other(s.team).human);
const fra=(a,k)=>a[0]+(a[1]-a[0])*k, tra=a=>fra(a,rnd()), morbida=x=>{ x=clamp(x,0,1); return x*x*(3-2*x); };
const stat=(gk,k)=>clamp((pesata(gk.s?.[k]??70)-40)/59,0,1);
const fuori=m=>({ x:Math.abs(m.z), y:m.y });

// ---------------- chi tira ----------------
// L'anello è largo all'inizio, stretto al «culmine», poi si riapre in fretta.
const precisioneA=t=>t<=RA.culmine?(t/RA.culmine)**3:1-clamp((t-RA.culmine)/RA.riapre,0,1)**1.3;
const potenzaA=t=>clamp(t/RA.piena,0,1);
export function raggioAnello(p,precisione){
  const pre=p?.s?.pre??75, fiato=clamp(p?.stamina??1,0,1);
  const minimo=RA.minimo*(1+Math.max(0,90-pre)/30*RA.precisione)*(1+(1-fiato)*RA.stanchezza);
  return minimo+(RA.anello-minimo)*(1-clamp(precisione,0,1));
}
const nellaPorta=m=>{ m.z=clamp(m.z,-RA.larghezza,RA.larghezza); m.y=clamp(m.y,RA.basso,RA.alto); return m; };
function puntoNellAnello(m,r){ const a=rnd()*Math.PI*2, d=r*Math.sqrt(rnd()); return {z:m.z+Math.cos(a)*d, y:m.y+Math.sin(a)*d}; }
// Chi tiene premuto troppo perde la coordinazione: alta sopra la traversa se mirava alto, altrimenti larga dalla parte del mirino.
function puntoFuori(m){
  const {x,y}=fuori(m), lato=m.z<0?-1:1;
  return y>.5&&x<1.1?{ z:m.z, y:.9+tra(RA.fuori) }:{ z:lato*(1.5+tra(RA.fuori)), y:m.y };
}
// Il tiratore del computer: che tiro, dove, quanto resta basso prima di salire.
function pianoTiratore(s){
  const pre01=clamp(((s.s?.pre??75)-50)/45,0,1), lato=rnd()<0.5?-1:1, u=rnd(), T=RA.tiri;
  const alto=u<T.alto, basso=!alto&&u<T.alto+T.basso, piazzato=!alto&&!basso&&u<T.alto+T.basso+T.piazzato;
  const palomba=!alto&&!basso&&!piazzato&&u<T.alto+T.basso+T.piazzato+T.palomba;
  const bersaglio=palomba?{ z:(rnd()*2-1)*RA.sopraZ, y:tra(RA.sopraY) }
    :alto||basso||piazzato?{ z:lato*tra(RA.angoloZ), y:tra(alto||piazzato&&rnd()<.5?RA.angoloAlto:RA.angoloBasso) }
    :{ z:lato*tra(RA.mezzaZ), y:tra(RA.mezzaY) };
  return { attesa:tra(RA.attesa), durata:RA.raccoglie+tra(RA.ritardoTiro), bersaglio, palomba, potenza:tra(piazzato||palomba?RA.piano:RA.forte),
    precisione:1-((rnd()+rnd()-1)*(.55-.3*pre01))**2 };
}
function comincia(A,s){ A.inizio=true; A.tenuto=0; s.charging=true; s.chargeT=0; }
function tira(A,s,punto,palomba=false){
  const {potenza,precisione,tardi}=A.presa, r=raggioAnello(s,precisione);
  A.vista.polso=clamp((A.presa.mira??A.mira).z*A.s.team.dir/5,-.35,.35);
  A.rilascio={r,precisione,tardi:!!tardi,palomba,mira:{...A.presa.mira??A.mira},punto,potenza,t:game.time};
}
// Quando il corpo parte (v2.74): da qui alla palla che lascia la mano passa sempre «salita». La mira si può ancora spostare fino a «coda» s
// prima dello stacco; la frustata dura «frusta» del gesto e comincia di conseguenza.
const parte=A=>{ A.via=A.tenuto; };
const siDecide=A=>A.via!=null&&!A.rilascio&&A.tenuto>=stacco(A)-RA.coda;
function frusta(A,s){
  const {potenza,palomba,punto}=A.rilascio;
  if(A.tenuto<stacco(A)-RA.frusta/GESTO)return;
  startAct(s,'shot',0,()=>doShoot(s,potenza,palomba,null,{mira:punto}),null,punto.z);
  if(s.act)s.act.potenza=potenza;
}
// Il corpo esce dall'acqua solo quando il movimento è partito (il punto da cui la palla parte segue s.chargeT: 0,5 = tutto fuori).
const solleva=(A,s)=>{ s.chargeT=A.via==null?0:.5*morbida((A.tenuto-A.via)/(RA.salita-RA.coda)); };
// quando la palla lascia la mano, contato dall'inizio del movimento
const stacco=A=>(A.via??Math.max(A.tiratore?.durata??RA.culmine,A.tenuto))+RA.salita;

// ---------------- chi para ----------------
// Il portiere del computer: quando parte rispetto allo stacco e se intuisce lato e altezza dal braccio.
function pianoPortiere(gk){
  const rif=stat(gk,'rif'), [a,b]=RA.anticipo, lo=a[0]+(b[0]-a[0])*rif, hi=a[1]+(b[1]-a[1])*rif;
  return { anticipo:lo+rnd()*(hi-lo), centro:rnd()<RA.alCentro, latoCaso:rnd()<0.5?-1:1,
    lato:rnd()<fra(RA.intuitoLato,rif), altezza:rnd()<fra(RA.intuitoAltezza,rif) };
}
function sceltaPortiere(P,indizio){
  if(P.centro)return {z:0,y:RA.maniAlte};
  const {lato}=indizio,alto=indizio.alto===P.altezza;
  const verso=lato?(P.lato?lato:-lato):P.latoCaso;
  return {z:verso*1.12,y:alto?.70:.24};
}
// La «bicicletta»: spinta che cresce, massimo per il tempo che le gambe reggono, poi il portiere ricade in acqua.
export function gambe(A){
  const t=A.tenuto, da=stacco(A)-RA.verdePrima, a=da+fra(RA.verde,clamp(elevazione(A.gk),0,1));
  const calo=clamp((t-a)/RA.calo,0,1);
  return { fase:t<da?'carica':t<=a?'verde':'calo', spinta:t<da?RA.spinta+(1-RA.spinta)*(t/da)**1.5:1, calo, stretto:morbida(t/da) };
}
const raggioCerchio=(A,g)=>{ const minimo=fra(RA.cerchioMinimo,stat(A.gk,'pos')); return RA.cerchio+(minimo-RA.cerchio)*g.stretto; };
// Il busto sale con la spinta e riscende quando le gambe cedono: si vede anche senza guardare il cerchio.
function galleggia(A,dt){
  const t=A.gk.tentativoPortiere; if(!t?.arcade||!t.inAttesaLettura) return;
  t.liftAttesa??=t.lift; t.rialzo??=0;
  const g=gambe(A), alto=g.fase==='calo'?RA.rialzo*(1-1.5*g.calo):RA.rialzo*g.stretto;
  t.rialzo+=(alto-t.rialzo)*Math.min(1,dt*12);
}
// fin dove arriva la mano con la spinta di quel momento
function raggiungi(A,m){
  // su una palla lenta c'è il tempo di finire l'allungo anche con mezza spinta
  const g=A.tuffoGambe, lenta=A.voloStimato?clamp((A.voloStimato-RA.lenta[0])/(RA.lenta[1]-RA.lenta[0]),0,1):0;
  const k=Math.max(clamp((g.spinta-RA.spinta)/(1-RA.spinta),0,1)**2,.95*lenta), portata=fra(RA.portata,k);
  return { z:A.zTuffo+clamp(m.z-A.zTuffo,-portata,portata), y:Math.max(.12,Math.min(m.y,fra(RA.quota,k))-RA.abbassa*g.calo) };
}
// scelto: slancio dato da chi gioca. Senza conferma il portiere parte da solo allo stacco, senza la spinta in più del verde.
function tuffa(A,m,{scelto=false}={}){
  const gk=A.gk; A.tuffoT=game.time; A.zTuffo=gk.z;
  let punto={z:m.z,y:m.y}, extra={};
  if(A.ruolo==='parata'){
    const g=A.tuffoGambe=gambe(A), k=clamp((g.spinta-RA.spinta)/(1-RA.spinta),0,1);
    A.raggio=raggioCerchio(A,g); A.scelto=scelto; punto=raggiungi(A,m);
    extra={ velocita:g.fase==='verde'?RA.mano[scelto?2:1]:(RA.mano[0]+(1-RA.mano[0])*k)*(1-.25*g.calo), ritardo:RA.tardi*g.calo,
      // v2.31: spinta piena data da chi para e palo non troppo lontano, va a prenderla con tutte e due le mani
      largoDueMani:g.fase==='verde'&&scelto?DUE_MANI.rigore.lato:0, centro:{z:m.z,y:m.y},
      tenuta:3, preparazione:g.fase!=='verde'?0:scelto?.2:RA.pronto };
  }
  A.tuffoPunto=punto;
  // il punto sta sul piano del portiere, poco davanti a lui (come la lettura del tiro)
  A.dueMani=tuffaPortiere(gk,[gk.x-A.s.team.dir*0.35,punto.y,punto.z],{dueMani:true,...extra}).dueMani;
}
// Con la palla in volo la mano si corregge solo se la palla passa dentro il cerchio scelto.
function correggi(A,dt){
  const t=A.gk.tuffoArcade; if(!t?.attiva||t.ricaduta||ball.toccoPortiere||!A.tuffoGambe) return;
  const {residuo,bersaglio:[,y,z]}=stimaArrivoPortiere(A.gk,ball);
  A.voloStimato??=residuo;
  A.dentro??=Math.hypot(z-A.mira.z,y-A.mira.y)<=A.raggio+.05;
  if(!A.dentro) return;
  const m=raggiungi(A,{z,y}), dz=m.z-t.bersaglio[2], dy=m.y-t.bersaglio[1], d=Math.hypot(dz,dy), k=d>1e-6?Math.min(1,RA.corregge*dt/d):0;
  t.bersaglio[2]+=dz*k; t.bersaglio[1]+=dy*k;
}

const GUIDA={
  tiro:{ dito:'Mira, tieni TIRO e rilascia quando l’anello è stretto', tastiera:'Mira con le frecce, tieni Spazio e rilascia quando l’anello è stretto',
    pad:'Mira con la levetta sinistra, tieni R2 e rilascia quando l’anello è stretto' },
  parata:{ dito:'Sposta il cerchio, tuffati quando è verde', tastiera:'Sposta il cerchio con le frecce, Spazio quando è verde',
    pad:'Sposta il cerchio con la levetta destra, R2 quando è verde' }
};
export function guidaRigore(ruolo){return GUIDA[ruolo][comandoInUso()]||GUIDA[ruolo].dito;}
function avvia(s){
  const gk=other(s.team).players[0], ruolo=s.team.human?'tiro':'parata';
  game.arcade={ s, gk, ruolo, fase:'mira', mira:{z:0,y:0.45}, meta:null, inizio:false, tenuto:0, via:null, presa:null, levaLibera:false,
    tuffoT:null, lancioT:null, ctrlPrima:ctrl, vista:{ lato:0, alto:0, k:0, torsione:0 }, levaMax:0, levaSu:false, miraFerma:null, miraVista:{z:0,y:0.45},
    tiratore:ruolo==='parata'?pianoTiratore(s):null, portiere:ruolo==='tiro'?pianoPortiere(gk):null, dueMani:false };
  gk.portiereManuale=true; maniBassePortiere(gk);
  setCtrl(ruolo==='tiro'?s:gk);
}
export function chiudiArcade(){ chiudi(); }
function chiudi(){
  const A=game.arcade; if(!A) return;
  A.gk.portiereManuale=false; A.gk.tuffoArcade=null;
  if(A.ruolo==='parata'&&ctrl===A.gk&&A.ctrlPrima&&!A.ctrlPrima.excluded) setCtrl(A.ctrlPrima);
  game.arcade=null;
}
// Chiamata a ogni passo di gioco (partita e serie finale): parte del rigore, passaggio al volo della palla e fine.
export function seguiArcade(dt=1/60){
  const A=game.arcade;
  if(A&&game.penalty&&A.s!==game.penalty) chiudi();
  const B=game.arcade;
  if(B?.fase==='mira'){
    if(ball.state==='flight'&&ball.shooter===B.s&&ball.kind==='shot'){
      B.fase='volo'; B.lancioT=game.time;
      if(B.ruolo==='parata'&&B.tuffoT==null)tuffa(B,B.mira);
      // Se il tiratore lo sorprende, il portiere acquisisce la palla con
      // le stesse due osservazioni visibili di un tiro in azione.
      if(B.ruolo==='tiro'&&B.tuffoT==null)B.gk.portiereManuale=false;
    } else if(!game.penalty||ball.holder!==B.s&&!B.s.act) chiudi();
  } else if(B?.fase==='volo'){
    const letto=B.gk.tentativoPortiere;
    if(B.ruolo==='tiro'&&B.tuffoT==null&&letto?.attiva&&!letto.arcade&&!letto.inAttesaLettura){
      B.tuffoT=game.time;B.dueMani=letto.dueMani;
    }
    if(ball.state!=='flight'||ball.kind!=='shot'||game.time-B.lancioT>1.5) chiudi();
    else if(B.ruolo==='parata')correggi(B,dt);
  }
}
// true se il rigore di s si gioca con il mirino (e lo avvia se serve)
export function rigoreArcade(s){
  if(!arcadeAttivo(s)) return false;
  if(game.arcade?.s!==s){ chiudi(); avvia(s); }
  return game.arcade.fase==='mira';
}
// Un punto toccato sulla porta è una meta: il mirino ci va alla sua velocità. Frecce e levetta lo spostano e lo lasciano lì.
function muovi(A,m,passo){
  const dz=m.z-A.mira.z, dy=m.y-A.mira.y, d=Math.hypot(dz,dy), k=d>passo?passo/d:1;
  A.mira.z+=dz*k; A.mira.y+=dy*k; nellaPorta(A.mira);
}
const puntoToccato=A=>inp.miraRigore?nellaPorta({ z:inp.miraRigore.x*A.s.team.dir, y:inp.miraRigore.y }):null;
function miraTiratore(A,dt){
  const x=inp.schermoX||0, y=inp.schermoY||0, dir=A.s.team.dir;
  A.meta=puntoToccato(A)||A.meta;
  // v2.74: si mira anche prima di premere. Chi arriva al rigore con la levetta ancora spinta dall'azione prima la lascia, poi vale.
  if(!x&&!y||A.inizio) A.levaLibera=true;
  if((x||y)&&A.levaLibera){ A.meta=null; A.mira.z+=x*dir*RA.miraLaterale*dt; A.mira.y-=y*RA.miraVerticale*dt; nellaPorta(A.mira); }
  else if(A.meta) muovi(A,A.meta,RA.miraDito*dt);
  for(const k of ['z','y'])A.miraVista[k]+=(A.mira[k]-A.miraVista[k])*Math.min(1,dt*8);
}
// Levetta destra e dito: la direzione indica il punto della porta, il cerchio ci va alla velocità dei Riflessi. Lasciandola parte lo slancio
// verso il punto dov'era il cerchio prima che la levetta tornasse al centro. Restituisce true quando c'è la conferma.
function miraPortiere(A,dt){
  const dir=A.s.team.dir, passo=fra(RA.cursore,stat(A.gk,'rif'))/SPEED*dt, x=inp.schermoX||0, y=inp.schermoY||0;
  const L=inp.levaRigore, m=L?Math.hypot(L.x,L.y):0;
  A.meta=puntoToccato(A)||A.meta;
  A.levaMax=Math.max(m,A.levaMax-3*dt);
  if(m>RA.levaFerma&&m>=.85*A.levaMax) A.meta=nellaPorta({ z:L.x/RA.leva*RA.larghezza*dir, y:.49-L.y/RA.leva*.35 });
  if(!A.inizio) return false;
  if(x||y){ A.meta=null; muovi(A,{ z:A.mira.z+x*dir*passo, y:A.mira.y-y*passo },passo); }
  else if(A.meta) muovi(A,A.meta,passo);
  if(m>=RA.levaPremuta) A.levaSu=true;
  if(m>=.85*A.levaMax) A.miraFerma={...A.mira};
  if(A.levaSu&&m<RA.levaFerma){ A.levaSu=false; if(A.miraFerma)Object.assign(A.mira,A.miraFerma); return true; }
  return pressed('shoot')||!!inp.toccoTiroRigore||!!inp.alzatoRigore;
}
// Il corpo del tiratore del computer dice dove va (Ale): busto molto ruotato = incrocio sul palo lungo, busto chiuso = primo palo o filo
// d'acqua. «lato» è la parte dello schermo, «alto» l'altezza: gomito e mano (rigore-vista.js).
function mostraIntenzione(A,dt){
  const v=A.vista, m=A.rilascio?.mira??A.tiratore.bersaglio, k=Math.min(1,dt*16), x=clamp(m.z*A.s.team.dir/1.1,-1,1);
  v.k+=(clamp((RA.leggi[0]-stacco(A)+A.tenuto)/(RA.leggi[0]-RA.leggi[1]),0,1)-v.k)*k;
  v.lato=x; v.alto=clamp((m.y-.45)/.25,-1,1);
  v.torsione=(.5-.5*x*(A.s.mano==='S'?-1:1))*(.775+.225*v.alto);
}
// Il tiratore deve cominciare entro 7 s; un movimento già cominciato si conclude.
export function tempoRigoreFinale(s,tempo){
  if(!s.act)return tempo>=7&&!(game.arcade?.s===s&&game.arcade.inizio);
  const durata=s.act.wind+s.act.frusta;
  return tempo>=7+Math.max(RA.limite+RA.salita+.1,durata+1/30);
}
// Un passo del rigore (solo mentre il tiratore ha la palla). scaduto: 'tira' in partita (dopo 7 s il movimento parte da solo),
// 'perso' nella serie (rigore non eseguito). Restituisce 'tempo' o null.
export function aggiornaArcade(dt,{scaduto='tira'}={}){
  const A=game.arcade, s=A?.s;
  if(!A||A.fase!=='mira'||ball.holder!==s) return null;
  if(A.inizio) A.tenuto+=dt;
  if(A.ruolo==='tiro'){
    setCtrl(s);
    if(!A.rilascio) miraTiratore(A,dt);
    if(!A.inizio){
      if(pressed('shoot')||inp.toccoTiroRigore||scaduto==='tira'&&game.penT>7) comincia(A,s);
    } else if(!s.act){
      // il dito alzato (o il tempo scaduto) è il fischio: forza e precisione sono decise, il corpo parte e non si ferma più
      const troppo=A.tenuto>=RA.limite;
      if(!A.presa&&(!inp.shoot||troppo)){ A.presa={ potenza:potenzaA(A.tenuto), precisione:troppo?0:precisioneA(A.tenuto), tardi:troppo }; parte(A); whistle(.35); }
      solleva(A,s);
      if(siDecide(A)) tira(A,s,A.presa.tardi?puntoFuori(A.mira):puntoNellAnello(A.mira,raggioAnello(s,A.presa.precisione)));
      if(A.rilascio) frusta(A,s);
    }
    if(A.inizio&&A.tuffoT==null) galleggia(A,dt);
    // il portiere del computer guarda dove va il braccio e parte poco prima dello stacco (A.portiere.anticipo s)
    if(A.inizio&&A.tuffoT==null&&A.tenuto>=stacco(A)-A.portiere.anticipo){
      A.indizio={ lato:Math.abs(A.miraVista.z)<RA.mezzaZ[0]?0:Math.sign(A.miraVista.z), alto:A.miraVista.y>=.47 };
      tuffa(A,sceltaPortiere(A.portiere,A.indizio));
    }
    return scaduto==='perso'&&tempoRigoreFinale(s,game.penT)?'tempo':null;
  }
  setCtrl(A.gk);
  const P=A.tiratore;
  if(!A.inizio&&game.penT>=P.attesa){ whistle(.35); comincia(A,s); }
  if(A.inizio){
    mostraIntenzione(A,dt);
    if(A.via==null&&A.tenuto>=P.durata) parte(A);
    if(!s.act)solleva(A,s);
    if(siDecide(A)){
      A.presa={ potenza:P.potenza, precisione:P.precisione, mira:nellaPorta({...P.bersaglio}) };
      tira(A,s,puntoNellAnello(A.presa.mira,raggioAnello(s,P.precisione)),P.palomba);
    }
    if(A.rilascio&&!s.act) frusta(A,s);
  }
  if(A.tuffoT==null&&miraPortiere(A,dt)) tuffa(A,A.mira,{scelto:true});
  if(A.inizio&&A.tuffoT==null) galleggia(A,dt);
  return null;
}
// per disegno e HUD
export function statoArcade(){
  const A=game.arcade; if(!A) return null;
  const s=A.s, tira=A.ruolo==='tiro', movimento=tira&&A.inizio&&!A.presa&&!s.act;
  const g=!tira&&A.inizio?A.tuffoGambe??gambe(A):null;
  const precisione=tira?A.presa?.precisione??(A.inizio?precisioneA(A.tenuto):0):null;
  return { ruolo:A.ruolo, fase:A.fase, s, gk:A.gk, mira:A.mira, inizio:A.inizio, tuffo:A.tuffoT!=null, carica:movimento, precisione, gambe:g,
    raggio:tira?raggioAnello(s,precisione):A.raggio??(g?raggioCerchio(A,g):RA.cerchio),
    potenza:tira?A.presa?.potenza??(A.inizio?potenzaA(A.tenuto):0):0, tardi:tira&&(A.presa?A.presa.tardi:A.tenuto>RA.culmine+.1), gx:goalX(s.team) };
}
