// Duello dai cinque metri, in partita, in allenamento e nella serie finale.
// Dalla visuale del tiratore si può lanciare direttamente il pallone verso la zona
// di porta desiderata. Da dietro il portiere si può scivolare sulla linea, leggere
// il braccio del tiratore e poi impegnarsi in un tuffo. La regia segue la palla
// fino all'esito; spinta, contatto, respinta e presa usano la fisica di partita.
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
  const verso=lato?(P.lato?lato:-lato):P.latoCaso;
  return {z:verso*1.12,y:alto?.70:.24};
}

const GUIDA={
  tiro:{dito:'Trascina la palla verso l’angolo e lascia', tastiera:'Tieni Spazio o K, mira con le frecce e rilascia',pad:'Levetta destra indietro, poi verso l’angolo'},
  parata:{dito:'Scorri piano per spostarti, rapido per tuffarti', tastiera:'Scivola con le frecce, para con Spazio o K',pad:'Sinistra per spostarti, destra per tuffarti'}
};
export function guidaRigore(ruolo){return GUIDA[ruolo][comandoInUso()]||GUIDA[ruolo].dito;}
function avvia(s){
  const gk=other(s.team).players[0], ruolo=s.team.human?'tiro':'parata';
  game.arcade={ s, gk, ruolo, fase:'mira', mira:{z:0,y:0.45}, tenuto:0, tuffoT:null, lancioT:null, ctrlPrima:ctrl,
    sporco:0, posizioneIniziale:gk.z, vista:{ lato:0, alto:0, k:0 }, tiratore:ruolo==='parata'?pianoTiratore(s):null, portiere:ruolo==='tiro'?pianoPortiere(gk):null, cambioLato:false, dueMani:false };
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
export function seguiArcade(){
  const A=game.arcade;
  if(A&&game.penalty&&A.s!==game.penalty) chiudi();
  const B=game.arcade;
  if(B?.fase==='mira'){
    if(ball.state==='flight'&&ball.shooter===B.s&&ball.kind==='shot'){
      B.fase='volo'; B.lancioT=game.time;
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
    if(ball.state!=='flight'||ball.kind!=='shot'||game.time-B.lancioT>1.5) chiudi();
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
  const gesto=A.ruolo==='tiro'?inp.gesto:null;
  const inizio=Math.max(Math.min(A.tenuto,CARICA),A.tenuto-(gesto?.durata||0)*SPEED);
  const diretto=gesto?.frusta!=null;
  // Nel lancio che parte dalla palla la velocità della mano genera potenza.
  // Una frustata massima sacrifica un poco di precisione, anche a carica piena.
  const pw=diretto ? .65+.35*gesto.frusta : clamp(s.chargeT/CARICA,0.5,1);
  const r=diretto?raggioAnello(s,CARICA)*(1.12+.55*gesto.frusta**2+A.sporco):raggioAnello(s,inizio)*(1+A.sporco);
  const punto=puntoNellAnello(m,r);
  // La spalla rientra da dove era al comando: un aggiustamento tardivo
  // della direzione agisce sul polso, senza riportare indietro il busto.
  A.vista.scaricoSpalla=A.vista.k*A.vista.lato;
  A.vista.polso=clamp(m.z*A.s.team.dir/5,-.35,.35);
  A.rilascio={r,mira:{...m},punto,potenza:pw,diretto,t:game.time};
  startAct(s,'shot',0,()=>doShoot(s,pw,false,null,{mira:punto}),null,m.z);
}
// Frecce, gesto e levetta scelgono la direzione sullo schermo. I due ruoli guardano la vasca da versi opposti.
function scegliAngolo(A){
  const x=inp.schermoX||0, su=-(inp.schermoY||0), g=inp.gesto; let p=null;
  if(g){ p=g; A.sporco=g.errore; }
  else if(Math.hypot(x,su)>.35){ p=puntoDaGesto(x,su); A.sporco=0; }
  if(p){
    A.mira.z=p.x*A.s.team.dir*(A.ruolo==='parata'?-1:1); A.mira.y=p.y;
    if(g?.frusta==null)nellaPorta(A.mira);
  }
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
      if((s.charging&&released('shoot'))||inp.gesto){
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
  // Una gambata laterale prepara la parata. Fino al tuffo il portiere può
  // correggersi lungo la linea; il punto di partenza è quello realmente raggiunto.
  if(A.tuffoT==null){
    const comando=inp.posturaRigore||inp.schermoX||0;
    const prima=A.gk.z;
    const offset=clamp(prima-A.posizioneIniziale-comando*s.team.dir*.68*dt,-.48,.48);
    A.gk.z=A.posizioneIniziale+offset;
    A.passoPortiere=dt>0?(A.gk.z-prima)/dt:0;
  }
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
