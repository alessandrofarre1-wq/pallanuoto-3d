// RIGORE ARCADE (v1.18, spunto H). Ale: «Per il rigore devi cambiare inquadratura e far vedere solo la porta. Se sono in difesa devo
// controllare il portiere e se sono in attacco il tiratore. Devo usare i comandi per indicare al portiere dove parare e al tiratore dove
// tirare. Creiamo una versione arcade in cui bisogna fare qualcosa per essere precisi e segnare o parare. Poi una volta effettuato il tiro
// la visuale torna ad essere quella normale.» Deciso il 7/12: mirino che si stringe con TIRO al momento giusto, sempre (anche nella serie
// finale dei tornei), e quando tocca parare Ale comanda il portiere (dove e quando si tuffa). Il 10/12 sul portiere: «studia meglio la
// posizione tra mani basse e alte, è una questione di riflessi [...] può parare basso o alto, sopra la testa o negli angoli; la maggior
// parte delle volte si tira negli angoli bassi o alti, ma se il portiere intuisce l'angolo potrebbe parare anche a due mani».
//
// Vale in ogni rigore in cui c'è la squadra di Ale (non nelle partite del computer da solo, che restano come prima). Numeri in
// RIGORE_ARCADE; il gesto del portiere è in fisica.js (maniBassePortiere, tuffaPortiere).
// - Tira Ale: la levetta muove il mirino sulla porta; tenendo TIRO l'anello si stringe fino alla carica piena (PRONTO), poi si
//   riallarga; al rilascio la palla va in un punto a caso dentro l'anello. Tenere oltre RIGORE_TIRO.fermo dalla carica piena resta
//   controfallo. Il portiere del computer aspetta con le mani basse, intuisce (o no) lato e altezza e parte quando la carica è quasi
//   piena: chi rilascia prima lo sorprende, ma con l'anello più largo.
// - Para Ale: la levetta sceglie il punto, TIRO (TUFFO) fa partire il portiere. Il tiratore del computer tira quasi sempre negli angoli,
//   aspetta, carica e rilascia; se vede il portiere partire molto prima cambia lato.
// L'inquadratura sulla porta (grafica/render.js) dura finché la palla parte; il resto (rete, parata, rimbalzo) è quello di sempre.
import { annuncia } from './cronaca.js';
import { clamp, rnd } from './costanti.js';
import { maniBassePortiere, tuffaPortiere } from './fisica.js';
import { inp, pressed, released } from './input.js';
import { RIGORE_ARCADE as RA, RIGORE_TIRO, PARATA_PORTIERE, pesata } from './taratura.js';
import { ball, ctrl, game, goalX, other, setCtrl } from './stato.js';
import { doShoot, startAct } from './tiri.js';

const CARICA=0.9;
export const arcadeAttivo=s=>!game.autoplay&&!!(s?.team?.human||s&&other(s.team).human);
const tra=a=>a[0]+rnd()*(a[1]-a[0]);
const riflessi=gk=>clamp((pesata(gk.s?.rif??70)-40)/59,0,1);

// Raggio dell'anello (m) dopo t secondi di TIRO tenuto: si stringe fino alla carica piena, poi si riallarga fino al controfallo.
export function raggioAnello(p,t){
  const pre=p?.s?.pre??75, fiato=clamp(p?.stamina??1,0,1);
  const min=RA.minimo*(1+Math.max(0,90-pre)/30*RA.precisione)*(1+(1-fiato)*RA.stanchezza);
  if(t<=CARICA){ const u=1-clamp(t,0,CARICA)/CARICA; return min+(RA.anello-min)*u*u; }
  return min+(RA.anello-min)*RA.riallarga*clamp((t-CARICA)/RIGORE_TIRO.fermo,0,1);
}
const nellaPorta=m=>{ m.z=clamp(m.z,-RA.larghezza,RA.larghezza); m.y=clamp(m.y,RA.basso,RA.alto); return m; };
function puntoNellAnello(m,r){ const a=rnd()*Math.PI*2, d=r*Math.sqrt(rnd()); return {z:m.z+Math.cos(a)*d, y:m.y+Math.sin(a)*d}; }
// reazione del portiere (stessa formula della parata): con più Riflessi parte prima
const reazione=gk=>{ const fiato=clamp(gk.stamina??1,0,1);
  return PARATA_PORTIERE.reazioneMin+PARATA_PORTIERE.reazioneRiflessi*(1-riflessi(gk))+PARATA_PORTIERE.reazioneStanchezza*(1-fiato); };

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
// dove va il portiere del computer, data la mira vera di Ale: lato e altezza giusti o sbagliati secondo il suo piano
function sceltaPortiere(P,m){
  if(P.centro) return { z:0, y:RA.maniAlte };
  const centrale=Math.abs(m.z)<RA.mezzaZ[0], alto=(m.y>=0.47)===P.altezza, verso=(a,b)=>a+(b-a)*RA.letturaPunto;
  const y=alto?RA.angoloAlto[0]+0.06:RA.angoloBasso[1]-0.04;
  // ha intuito: va verso il punto vero (lato, e altezza se l'ha indovinata); altrimenti nell'angolo opposto
  if(P.lato) return { z:centrale?m.z*0.5:Math.sign(m.z)*verso(1.1,Math.abs(m.z)), y:(m.y>=0.47)===alto?verso(y,m.y):y };
  return { z:(centrale?P.latoCaso:-Math.sign(m.z))*1.1, y };
}

function avvia(s){
  const gk=other(s.team).players[0], ruolo=s.team.human?'tiro':'parata';
  game.arcade={ s, gk, ruolo, fase:'mira', mira:{z:0,y:0.45}, tenuto:0, tuffoT:null, lancioT:null, ctrlPrima:ctrl,
    tiratore:ruolo==='parata'?pianoTiratore(s):null, portiere:ruolo==='tiro'?pianoPortiere(gk):null, cambioLato:false, dueMani:false };
  gk.portiereManuale=true; maniBassePortiere(gk);
  if(ruolo==='tiro'){ setCtrl(s); annuncia('avviso','Rigore: muovi il mirino e tieni TIRO',{p:s,dettaglio:'rilascia quando l’anello è più stretto',durata:2.4}); }
  else { setCtrl(gk); annuncia('avviso','Para il rigore: scegli il punto, TUFFO al tiro',{p:gk,dettaglio:'presto ricadi, tardi non arrivi',durata:2.4}); }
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
      // il portiere del computer sorpreso dal tiro: si tuffa solo vedendo partire la palla, con una mano e leggendo male
      if(B.ruolo==='tiro'&&B.tuffoT==null){ const p=B.rilascio?.punto||B.mira, e=1-0.5*riflessi(B.gk);
        tuffa(B,{ z:p.z+(rnd()-0.5)*0.6*e, y:p.y+(rnd()-0.5)*0.3*e },false); }
    } else if(!game.penalty||ball.holder!==B.s&&!B.s.act) chiudi();
  } else if(B?.fase==='volo'){
    if(B.ruolo==='parata'&&B.tuffoT==null&&pressed('shoot')) tuffa(B,B.mira,false);      // tuffo in ritardo: una mano, si prova lo stesso
    if(!(ball.state==='flight'&&(ball.kind==='shot'||ball.kind==='rebound'))||game.time-B.lancioT>1.5) chiudi();
  }
}
// true se il rigore di s si gioca con il mirino (e lo avvia se serve)
export function rigoreArcade(s){
  if(!arcadeAttivo(s)) return false;
  if(game.arcade?.s!==s){ chiudi(); avvia(s); }
  return game.arcade.fase==='mira';
}
// tuffo verso il punto: partito prima che la palla lasci la mano del tiratore ha intuito l'angolo e ci va con due mani
function tuffa(A,m,dueMani){
  const gk=A.gk; A.tuffoT=game.time; A.dueMani=dueMani; A.tuffoPunto={z:m.z,y:m.y};
  // il punto sta sul piano del portiere, poco davanti a lui (come la lettura del tiro)
  tuffaPortiere(gk,[gk.x-A.s.team.dir*0.35,m.y,m.z],{dueMani});
}
function tira(A,s,m=A.mira){
  const r=raggioAnello(s,A.tenuto), punto=puntoNellAnello(m,r), pw=clamp(s.chargeT/CARICA,0.5,1);
  A.rilascio={r,mira:{...m},punto,t:game.time};
  startAct(s,'shot',0,()=>doShoot(s,pw,false,null,{mira:punto}),null,m.z);
}
function muoviMira(A,dt){
  // levetta sullo schermo: l'inquadratura guarda la porta da dietro il tiratore, quindi destra = z·dir, su = più alto
  A.mira.z+=(inp.schermoX||0)*A.s.team.dir*RA.velocita[0]*dt;
  A.mira.y-=(inp.schermoY||0)*RA.velocita[1]*dt;
  nellaPorta(A.mira);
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
  if(!(A.ruolo==='parata'&&A.tuffoT!=null)) muoviMira(A,dt);      // dopo il tuffo il punto non si sposta più
  if(A.ruolo==='tiro'){
    setCtrl(s);
    if(!s.act){
      if(inp.shoot){ s.charging=true; s.chargeT=Math.min(CARICA,s.chargeT+dt); A.tenuto+=dt; }
      // il portiere del computer parte quando la carica è quasi piena (A.portiere.anticipo s prima)
      if(A.tuffoT==null&&s.charging&&A.tenuto>=CARICA-A.portiere.anticipo) tuffa(A,sceltaPortiere(A.portiere,A.mira),true);
      if(s.charging&&inp.shoot&&A.tenuto>CARICA+RIGORE_TIRO.fermo) return 'controfallo';
      if(s.charging&&released('shoot')){ tira(A,s); return null; }
      if(scaduto==='tira'&&game.penT>7){ tira(A,s); return null; }
    }
    if(scaduto==='perso'&&tempoRigoreFinale(s,game.penT))return 'tempo';
    return null;
  }
  // para Ale: tuffo al tocco di TIRO; il tiratore del computer segue il suo piano
  setCtrl(A.gk);
  if(A.tuffoT==null&&pressed('shoot')) tuffa(A,A.mira,true);
  const P=A.tiratore;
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
