// RIGORE ARCADE (v1.18, spunto H). Ale: «Per il rigore devi cambiare inquadratura e far vedere solo la porta. Se sono in difesa devo
// controllare il portiere e se sono in attacco il tiratore. Devo usare i comandi per indicare al portiere dove parare e al tiratore dove
// tirare. Creiamo una versione arcade in cui bisogna fare qualcosa per essere precisi e segnare o parare. Poi una volta effettuato il tiro
// la visuale torna ad essere quella normale.» Dalla v1.80 niente punto bianco (Ale: «mi sembra troppo semplice»): si tira e si para con un
// gesto del dito o della levetta destra (gesto-rigore.js), oppure con la direzione tenuta sulla tastiera. Vale anche nella serie finale dei
// tornei, e quando tocca parare Ale comanda il portiere (dove e quando si tuffa). Il 10/12 sul portiere: «studia meglio la
// posizione tra mani basse e alte, è una questione di riflessi [...] può parare basso o alto, sopra la testa o negli angoli; la maggior
// parte delle volte si tira negli angoli bassi o alti, ma se il portiere intuisce l'angolo potrebbe parare anche a due mani».
//
// Vale in ogni rigore in cui c'è la squadra di Ale (non nelle partite del computer da solo, che restano come prima). Numeri in
// RIGORE_ARCADE; il gesto del portiere è in fisica.js (maniBassePortiere, tuffaPortiere).
// - Tira Ale: tenendo il dito (o TIRO) il margine di errore diminuisce fino alla carica piena (PRONTO), poi si riallarga; il lancio del dito
//   sceglie l'angolo e un lancio lento o storto allarga il margine. Aspettare di vedere dove va il portiere si può, ma si rischia: tenere
//   oltre RIGORE_TIRO.fermo dalla carica piena, o partire e fermarsi a metà, è controfallo. Il portiere del computer aspetta con le mani basse, intuisce (o no) lato e altezza e parte quando la carica è quasi
//   piena: chi rilascia prima lo sorprende, ma con maggiore imprecisione.
// - Para Ale: il gesto sceglie l'angolo e fa partire il portiere. Il tiratore del computer tira quasi sempre negli angoli, aspetta, carica e
//   rilascia; se vede il portiere partire molto prima cambia lato. Poco prima del tiro il suo braccio dice dove va (A.vista, disegnato in
//   grafica/rigore-vista.js): con più Riflessi del portiere si vede prima.
// L'inquadratura sulla porta (grafica/render.js) dura finché la palla parte; il resto (rete, parata, rimbalzo) è quello di sempre.
import { annuncia } from './cronaca.js';
import { SPEED, clamp, rnd } from './costanti.js';
import { maniBassePortiere, tuffaPortiere } from './fisica.js';
import { comandoInUso } from './comando-in-uso.js';
import { puntoDaGesto } from './gesto-rigore.js';
import { inp, pressed, released } from './input.js';
import { tempoReazione } from './decisione-parata.js';
import { RIGORE_ARCADE as RA, RIGORE_TIRO, pesata } from './taratura.js';
import { ball, ctrl, game, goalX, other, setCtrl } from './stato.js';
import { doShoot, startAct } from './tiri.js';

const CARICA=0.9, TOCCO=0.2;
export const arcadeAttivo=s=>!game.autoplay&&!!(s?.team?.human||s&&other(s.team).human);
const tra=a=>a[0]+rnd()*(a[1]-a[0]);
const riflessi=gk=>clamp((pesata(gk.s?.rif??70)-40)/59,0,1);

// Raggio di dispersione del tiro (m) dopo t secondi di TIRO tenuto: si stringe fino alla carica piena, poi si riallarga fino al controfallo.
export function raggioAnello(p,t){
  const pre=p?.s?.pre??75, fiato=clamp(p?.stamina??1,0,1);
  const min=RA.minimo*(1+Math.max(0,90-pre)/30*RA.precisione)*(1+(1-fiato)*RA.stanchezza);
  if(t<=CARICA){ const u=1-clamp(t,0,CARICA)/CARICA; return min+(RA.anello-min)*u*u; }
  return min+(RA.anello-min)*RA.riallarga*clamp((t-CARICA)/RIGORE_TIRO.fermo,0,1);
}
const nellaPorta=m=>{ m.z=clamp(m.z,-RA.larghezza,RA.larghezza); m.y=clamp(m.y,RA.basso,RA.alto); return m; };
function puntoNellAnello(m,r){ const a=rnd()*Math.PI*2, d=r*Math.sqrt(rnd()); return {z:m.z+Math.cos(a)*d, y:m.y+Math.sin(a)*d}; }
// reazione del portiere al tuffo comandato (la stessa di fisica.js tuffaPortiere): con più Riflessi parte prima
const reazione=gk=>tempoReazione(riflessi(gk),clamp(gk.stamina??1,0,1),RA.reazione);

// Il tiratore del computer: dove (angoli bassi o alti, a volte sopra la testa o a mezza altezza), quanto aspetta, quando rilascia.
function pianoTiratore(s){
  const pre01=clamp(((s.s?.pre??75)-50)/45,0,1), lato=rnd()<0.5?-1:1, u=rnd();
  const bersaglio=u<RA.angoli?{ z:lato*tra(RA.angoloZ), y:rnd()<0.5?tra(RA.angoloBasso):tra(RA.angoloAlto) }
    :u<RA.angoli+RA.sopraTesta?{ z:(rnd()*2-1)*RA.sopraZ, y:tra(RA.sopraY) }:{ z:lato*tra(RA.mezzaZ), y:tra(RA.mezzaY) };
  const ritmo=(rnd()+rnd()-1)*RA.ritmo*(1.3-0.6*pre01);
  return { attesa:tra(RA.attesa), durata:clamp(CARICA+ritmo,0.45,CARICA+RIGORE_TIRO.fermo*0.8), bersaglio };
}
// Il portiere del computer: quando parte (prima della carica piena del tiratore) e se intuisce lato e altezza.
function pianoPortiere(gk){
  const rif=riflessi(gk), [a,b]=RA.anticipo, lo=a[0]+(b[0]-a[0])*rif, hi=a[1]+(b[1]-a[1])*rif;
  return { anticipo:lo+rnd()*(hi-lo), centro:rnd()<RA.alCentro, latoCaso:rnd()<0.5?-1:1,
    lato:rnd()<RA.intuitoLato[0]+(RA.intuitoLato[1]-RA.intuitoLato[0])*rif,
    altezza:rnd()<RA.intuitoAltezza[0]+(RA.intuitoAltezza[1]-RA.intuitoAltezza[0])*rif };
}
// Il tiratore suggerisce un settore durante la carica. Il portiere sceglie
// un lato e un'altezza senza ricevere la posizione precisa del mirino.
function sceltaPortiere(P,indizio){
  if(P.centro)return {z:0,y:RA.maniAlte};
  const {lato}=indizio,alto=indizio.alto===P.altezza;
  return {z:(P.lato?lato:lato?-lato:P.latoCaso)*1.12,y:alto?.70:.24};
}

const GUIDA={
  tiro:{ dito:['Rigore: tieni il dito, poi lancialo verso l’angolo','svelto e dritto, ad anello pieno'],
    tastiera:['Rigore: tieni TIRO e la freccia dell’angolo','rilascia quando leggi PRONTO'],
    pad:['Rigore: levetta destra indietro, poi verso l’angolo','lanciala quando leggi PRONTO'] },
  parata:{ dito:['Para: guarda il braccio, lancia il dito verso l’angolo','presto ricadi, tardi non arrivi'],
    tastiera:['Para: guarda il braccio, freccia dell’angolo e TUFFO','presto ricadi, tardi non arrivi'],
    pad:['Para: guarda il braccio, levetta destra verso l’angolo','presto ricadi, tardi non arrivi'] } };
function avvia(s){
  const gk=other(s.team).players[0], ruolo=s.team.human?'tiro':'parata';
  game.arcade={ s, gk, ruolo, fase:'mira', mira:{z:0,y:0.45}, tenuto:0, tuffoT:null, lancioT:null, ctrlPrima:ctrl,
    sporco:0, vista:{ lato:0, alto:0, k:0 }, tiratore:ruolo==='parata'?pianoTiratore(s):null, portiere:ruolo==='tiro'?pianoPortiere(gk):null, cambioLato:false, dueMani:false };
  gk.portiereManuale=true; maniBassePortiere(gk);
  const [testo,dettaglio]=GUIDA[ruolo][comandoInUso()]||GUIDA[ruolo].dito;
  setCtrl(ruolo==='tiro'?s:gk); annuncia('avviso',testo,{p:ruolo==='tiro'?s:gk,dettaglio,durata:2.4});
}
export function chiudiArcade(){ chiudi(); }
function chiudi(){
  const A=game.arcade; if(!A) return;
  A.gk.portiereManuale=false; A.gk.tuffoArcade=null;
  if(A.ruolo==='parata'&&ctrl===A.gk&&A.ctrlPrima&&!A.ctrlPrima.excluded) setCtrl(A.ctrlPrima);
  game.arcade=null;
}
// Chiamata a ogni passo di gioco (partita e serie finale): parte del rigore, passaggio al volo della palla e fine.
export function seguiArcade(){
  const A=game.arcade;
  if(A&&game.penalty&&A.s!==game.penalty) chiudi();
  const B=game.arcade;
  if(B?.fase==='mira'){
    if(ball.state==='flight'&&ball.shooter===B.s&&ball.kind==='shot'){
      B.fase='volo'; B.lancioT=game.time;
      // al tiro la regia torna quella di sempre; il portiere di Ale torna a muoversi da solo, il controllo al giocatore di prima
      if(B.ruolo==='parata'&&B.ctrlPrima&&!B.ctrlPrima.excluded) setCtrl(B.ctrlPrima);
      // Se il tiratore lo sorprende, il portiere acquisisce la palla con
      // le stesse due osservazioni visibili di un tiro in azione.
      if(B.ruolo==='tiro'&&B.tuffoT==null)B.gk.portiereManuale=false;
    } else if(!game.penalty||ball.holder!==B.s&&!B.s.act) chiudi();
  } else if(B?.fase==='volo'){
    const letto=B.gk.tentativoPortiere;
    if(B.ruolo==='tiro'&&B.tuffoT==null&&letto?.attiva&&!letto.arcade&&!letto.inAttesaLettura){
      B.tuffoT=game.time;B.dueMani=letto.dueMani;
    }
    if(B.ruolo==='parata'&&B.tuffoT==null&&(pressed('shoot')||inp.gesto)){ scegliAngolo(B); tuffa(B,B.mira,false); }      // tuffo in ritardo: una mano, si prova lo stesso
    if(!(ball.state==='flight'&&(ball.kind==='shot'||ball.kind==='rebound'))||game.time-B.lancioT>1.5) chiudi();
  }
}
// true se il rigore di s si gioca con il mirino (e lo avvia se serve)
export function rigoreArcade(s){
  if(!arcadeAttivo(s)) return false;
  if(game.arcade?.s!==s){ chiudi(); avvia(s); }
  return game.arcade.fase==='mira';
}
// Il tuffo ben preparato permette la seconda mano soltanto se può raggiungere il pallone.
function tuffa(A,m,consentiDueMani){
  const gk=A.gk; A.tuffoT=game.time; A.tuffoPunto={z:m.z,y:m.y};
  // il punto sta sul piano del portiere, poco davanti a lui (come la lettura del tiro)
  A.dueMani=tuffaPortiere(gk,[gk.x-A.s.team.dir*0.35,m.y,m.z],{dueMani:consentiDueMani}).dueMani;
}
function tira(A,s,m=A.mira){
  // conta il momento in cui il lancio comincia, non quello in cui il dito si alza
  const inizio=Math.max(Math.min(A.tenuto,CARICA),A.tenuto-(inp.gesto?.durata||0)*SPEED), r=raggioAnello(s,inizio)*(1+A.sporco), punto=puntoNellAnello(m,r), pw=clamp(s.chargeT/CARICA,0.5,1);
  A.rilascio={r,mira:{...m},punto,t:game.time};
  startAct(s,'shot',0,()=>doShoot(s,pw,false,null,{mira:punto}),null,m.z);
}
// L'inquadratura guarda la porta da dietro il tiratore: destra sullo schermo = z·dir. Frecce e levetta sinistra dicono l'angolo con la
// direzione tenuta, che resta in mente quando si lascia; il gesto (dito, levetta destra) porta anche la sua precisione.
function scegliAngolo(A){
  const x=inp.schermoX||0, su=-(inp.schermoY||0), g=inp.gesto; let p=null;
  if(g){ p=g; A.sporco=g.errore; }
  else if(Math.hypot(x,su)>.35){ p=puntoDaGesto(x,su); A.sporco=0; }
  if(p){ A.mira.z=p.x*A.s.team.dir; A.mira.y=p.y; nellaPorta(A.mira); }
}
// Il braccio del tiratore del computer dice dove va: comincia RA.leggi secondi prima del tiro e segue il bersaglio anche se cambia lato.
function mostraIntenzione(A,dt){
  const P=A.tiratore, v=A.vista, m=A.rilascio?.mira??P.bersaglio, prima=RA.leggi[0]+(RA.leggi[1]-RA.leggi[0])*riflessi(A.gk);
  const u=A.s.act?1:A.s.charging?clamp((A.tenuto-(P.durata-prima))/.14,0,1):0, k=Math.min(1,dt*16);
  v.k+=(u-v.k)*k; v.lato+=(clamp(m.z*A.s.team.dir/1.1,-1,1)-v.lato)*k; v.alto+=(clamp((m.y-.45)/.25,-1,1)-v.alto)*k;
}
// Il tiratore deve impartire il comando entro 7 s. Si conclude anche un
// tocco dato all'ultimo istante, quando resta da raccogliere il pallone.
export function tempoRigoreFinale(s,tempo){
  if(!s.act)return tempo>=7;
  const durata=s.act.wind+s.act.frusta;
  return tempo>=7+Math.max(.5,durata+1/30);
}
// Un passo del rigore con il mirino (solo mentre il tiratore ha la palla). scaduto: 'tira' in partita (dopo 7 s il tiro parte),
// 'perso' nella serie (rigore non eseguito). Restituisce 'controfallo', 'tempo' o null.
export function aggiornaArcade(dt,{scaduto='tira'}={}){
  const A=game.arcade, s=A?.s;
  if(!A||A.fase!=='mira'||ball.holder!==s) return null;
  if(A.ruolo==='parata'?A.tuffoT==null:!s.act) scegliAngolo(A);      // dopo il proprio tuffo o il proprio tiro l'angolo non cambia più
  if(A.ruolo==='tiro'){
    setCtrl(s);
    if(!s.act){
      if(inp.shoot){ s.charging=true; s.chargeT=Math.min(CARICA,s.chargeT+dt); A.tenuto+=dt; }
      // il portiere del computer parte quando la carica è quasi piena (A.portiere.anticipo s prima)
      if(!A.indizio&&s.charging&&A.tenuto>=.24){
        A.indizio={lato:Math.abs(A.mira.z)<RA.mezzaZ[0]?0:Math.sign(A.mira.z),alto:A.mira.y>=.47};
      }
      if(A.tuffoT==null&&A.indizio&&A.tenuto>=CARICA-A.portiere.anticipo)tuffa(A,sceltaPortiere(A.portiere,A.indizio),true);
      if(s.charging&&inp.shoot&&(A.tenuto>CARICA+RIGORE_TIRO.fermo||inp.fermoRigore)) return 'controfallo';
      if(s.charging&&released('shoot')){
        // un tocco senza lancio non è un tiro: il braccio torna giù e si ricomincia
        if(A.tenuto<TOCCO&&!inp.gesto&&comandoInUso()==='dito'){ s.charging=false; s.chargeT=0; A.tenuto=0; return null; }
        tira(A,s); return null;
      }
      if(scaduto==='tira'&&game.penT>7){ tira(A,s); return null; }
    }
    if(scaduto==='perso'&&tempoRigoreFinale(s,game.penT))return 'tempo';
    return null;
  }
  // para Ale: tuffo al tocco di TIRO; il tiratore del computer segue il suo piano
  setCtrl(A.gk);
  if(A.tuffoT==null&&(pressed('shoot')||inp.gesto)) tuffa(A,A.mira,true);
  const P=A.tiratore; mostraIntenzione(A,dt);
  if(!s.act){
    if(!s.charging&&game.penT>=P.attesa){ s.charging=true; s.chargeT=0; A.tenuto=0; }
    if(s.charging){
      s.chargeT=Math.min(CARICA,s.chargeT+dt); A.tenuto+=dt;
      if(A.tenuto>=P.durata){
        const m=nellaPorta({...P.bersaglio});
        // il tiratore vede il portiere partire (reazione passata da almeno RA.lettura s): cambia lato se il tuffo va dal suo
        if(A.tuffoT!=null){
          const visto=game.time-(A.tuffoT+reazione(A.gk));
          const stessoLato=Math.sign(A.tuffoPunto.z)===Math.sign(m.z);
          if(visto>=RA.lettura&&stessoLato&&rnd()<RA.cambioLato*clamp(0.4+(visto-RA.lettura)/0.25,0,1)){ m.z=-m.z; A.cambioLato=true; }
        }
        tira(A,s,m);
      }
    }
  }
  return null;
}
// per disegno e HUD
export function statoArcade(){
  const A=game.arcade; if(!A) return null;
  const s=A.s, carica=A.ruolo==='tiro'&&s.charging&&!s.act;
  return { ruolo:A.ruolo, fase:A.fase, s, gk:A.gk, mira:A.mira, tuffo:A.tuffoT!=null, carica,
    raggio:A.ruolo==='tiro'?(carica?raggioAnello(s,A.tenuto):s.act?A.rilascio?.r??RA.anello:RA.anello):null,
    pronto:carica&&A.tenuto>=CARICA-0.06&&A.tenuto<=CARICA+0.12, gx:goalX(s.team) };
}
