// Cinque metri in partita, in allenamento e nella serie finale.
// La mira è un punto sulla porta visto dal campo per entrambi i ruoli.
import { clamp, rnd } from './costanti.js';
import { maniBassePortiere, tuffaPortiere } from './fisica.js';
import { comandoInUso } from './comando-in-uso.js';
import { inp, pressed, released } from './input.js';
import { RIGORE_ARCADE as RA, RIGORE_TIRO, pesata } from './taratura.js';
import { ball, ctrl, game, goalX, other, setCtrl } from './stato.js';
import { doShoot, startAct } from './tiri.js';

const CARICA=0.9;
export const arcadeAttivo=s=>!game.autoplay&&!!(s?.team?.human||s&&other(s.team).human);
const tra=a=>a[0]+rnd()*(a[1]-a[0]);
const riflessi=gk=>clamp((pesata(gk.s?.rif??70)-40)/59,0,1);

// Il cerchio si chiude a metà ciclo. La pressione cattura la fase mostrata
// prima del successivo aggiornamento, anche nella serie a cronometro fermo.
function precisioneAlPress(A){
  return A.precisioneFissata??(1-Math.cos(2*Math.PI*A.tempoMira/RA.periodoPrecisione))/2;
}
export function raggioAnello(p,precisione){
  const pre=p?.s?.pre??75, fiato=clamp(p?.stamina??1,0,1);
  const minimo=RA.minimo*(1+Math.max(0,90-pre)/30*RA.precisione)*(1+(1-fiato)*RA.stanchezza);
  return minimo+(RA.anello-minimo)*(1-clamp(precisione,0,1));
}
const nellaPorta=m=>{ m.z=clamp(m.z,-RA.larghezza,RA.larghezza); m.y=clamp(m.y,RA.basso,RA.alto); return m; };
function puntoNellAnello(m,r){ const a=rnd()*Math.PI*2, d=r*Math.sqrt(rnd()); return {z:m.z+Math.cos(a)*d, y:m.y+Math.sin(a)*d}; }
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
  tiro:{dito:'Scegli il punto sulla porta. Premi TIRO ad anello stretto, tieni per la forza e rilascia.',
    tastiera:'Mira con le frecce. Premi Spazio quando il cerchio è stretto, tieni per la forza e rilascia.',
    pad:'Mira con la levetta. Premi X quando il cerchio è stretto, tieni per la forza e rilascia.'},
  parata:{dito:'Scegli l’angolo del tuffo. Puoi cambiarlo fino al tiro.',
    tastiera:'Scegli l’angolo del tuffo con le frecce.',pad:'Scegli l’angolo del tuffo con la levetta.'}
};
export function guidaRigore(ruolo){return GUIDA[ruolo][comandoInUso()]||GUIDA[ruolo].dito;}
function avvia(s){
  const gk=other(s.team).players[0], ruolo=s.team.human?'tiro':'parata';
  game.arcade={ s, gk, ruolo, fase:'mira', mira:{z:0,y:0.45}, tenuto:0, tuffoT:null, lancioT:null, ctrlPrima:ctrl,
    tempoMira:0, settoreTuffo:null, attesaSulSettore:0, precisioneFissata:null, vista:{ lato:0, alto:0, k:0 }, tiratore:ruolo==='parata'?pianoTiratore(s):null, portiere:ruolo==='tiro'?pianoPortiere(gk):null, dueMani:false };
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
      if(B.ruolo==='parata'){
        aggiornaMira(B,0);
        tuffa(B,B.mira,true);
      }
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
  A.dueMani=tuffaPortiere(gk,[gk.x-A.s.team.dir*0.35,m.y,m.z],{dueMani:consentiDueMani, preparazione:A.ruolo==='parata'?A.attesaSulSettore:0}).dueMani;
}
function tira(A,s,m=A.mira){
  const umano=A.ruolo==='tiro';
  // Il computer ha il proprio ritmo. Il giocatore sceglie separatamente
  // quando iniziare il tiro (dispersione) e quanto caricarlo (velocità).
  const precisione=umano?precisioneAlPress(A):1-clamp(Math.abs(A.tenuto-CARICA)/CARICA,0,1)**2;
  const pw=clamp(s.chargeT/CARICA,umano?0:.5,1);
  const r=raggioAnello(s,precisione);
  const punto=puntoNellAnello(m,r);
  // La spalla rientra da dove era al comando: un aggiustamento tardivo
  // della direzione agisce sul polso, senza riportare indietro il busto.
  A.vista.scaricoSpalla=A.vista.k*A.vista.lato;
  A.vista.polso=clamp(m.z*A.s.team.dir/5,-.35,.35);
  A.rilascio={r,precisione,mira:{...m},punto,potenza:pw,t:game.time};
  startAct(s,'shot',0,()=>doShoot(s,pw,false,null,{mira:punto}),null,m.z);
}
// Il tocco indica un punto assoluto. Con frecce e levetta si può aggiustare
// anche una sola coordinata e mantenere il punto quando si torna al centro.
function aggiornaMira(A,dt){
  if(inp.miraRigore){
    A.mira.z=inp.miraRigore.x*A.s.team.dir;
    A.mira.y=inp.miraRigore.y;
  }else{
    A.mira.z+=(inp.schermoX||0)*A.s.team.dir*RA.miraLaterale*dt;
    A.mira.y-=(inp.schermoY||0)*RA.miraVerticale*dt;
  }
  nellaPorta(A.mira);
  if(A.ruolo==='parata'){
    // Un portiere che ha già scelto un angolo può preparare la spinta senza
    // lasciare la linea. Cambiare lato o altezza richiede una nuova lettura.
    const lato=Math.abs(A.mira.z)<.45?0:Math.sign(A.mira.z);
    const settore=2*lato+(A.mira.y>.48?1:0);
    A.attesaSulSettore=settore===A.settoreTuffo?A.attesaSulSettore+dt:0;
    A.settoreTuffo=settore;
  }
}
// Il braccio del tiratore del computer dice dove va: comincia RA.leggi secondi prima del tiro e segue il bersaglio fino al distacco.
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
  if(A.ruolo==='parata'||!s.act) aggiornaMira(A,dt);
  if(A.ruolo==='tiro'){
    setCtrl(s);
    if(!s.act){
      if(!s.charging&&(pressed('shoot')||inp.toccoTiroRigore)){
        A.precisioneFissata=precisioneAlPress(A);
        s.charging=true;
      }
      if(s.charging&&inp.shoot){
        A.tenuto+=dt;
        s.chargeT=Math.min(CARICA,A.tenuto);
      }else if(!s.charging)A.tempoMira+=dt;
      // il portiere del computer parte quando la carica è quasi piena (A.portiere.anticipo s prima)
      if(!A.indizio&&s.charging&&A.tenuto>=.24){
        A.indizio={lato:Math.abs(A.mira.z)<RA.mezzaZ[0]?0:Math.sign(A.mira.z),alto:A.mira.y>=.47};
      }
      if(A.tuffoT==null&&A.indizio&&A.tenuto>=CARICA-A.portiere.anticipo)tuffa(A,sceltaPortiere(A.portiere,A.indizio),true);
      if(s.charging&&inp.shoot&&A.tenuto>CARICA+RIGORE_TIRO.fermo) return 'controfallo';
      if(s.charging&&(released('shoot')||inp.toccoTiroRigore)){
        tira(A,s); return null;
      }
      if(scaduto==='tira'&&game.penT>7){ tira(A,s); return null; }
    }
    if(scaduto==='perso'&&tempoRigoreFinale(s,game.penT))return 'tempo';
    return null;
  }
  // L’angolo è una scelta privata del portiere. Il tiratore non la legge.
  // La spinta parte in seguiArcade al distacco effettivo del pallone.
  setCtrl(A.gk);
  const P=A.tiratore; mostraIntenzione(A,dt);
  if(!s.act){
    if(!s.charging&&game.penT>=P.attesa){ s.charging=true; s.chargeT=0; A.tenuto=0; }
    if(s.charging){
      s.chargeT=Math.min(CARICA,s.chargeT+dt); A.tenuto+=dt;
      if(A.tenuto>=P.durata){
        const m=nellaPorta({...P.bersaglio});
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
  const tira=A.ruolo==='tiro', precisione=tira?(A.rilascio?.precisione??precisioneAlPress(A)):null;
  return { ruolo:A.ruolo, fase:A.fase, s, gk:A.gk, mira:A.mira, tuffo:A.tuffoT!=null, carica, precisione,
    raggio:tira?raggioAnello(s,precisione):null, potenza:tira?(A.rilascio?.potenza??clamp(s.chargeT/CARICA,0,1)):0,
    pronto:carica&&s.chargeT>=CARICA, gx:goalX(s.team) };
}
