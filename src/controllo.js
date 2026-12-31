// ================= CONTROLLO UMANO =================
import { GESTO, dist } from './costanti.js';
import { angoloPerMira, avviaPallaInAngolo } from './palla-in-angolo.js';
import { guidaRecupero } from './recupero-difensore.js';
import { puntoPresaAcqua } from './passaggio-acqua.js';
import { guidaScarto, iniziaScarto } from './gesti-acqua.js';
import { mezzaPossibile } from './centroboa.js';
import { annuncia } from './cronaca.js';
import { closestTo, pallaVagante, sceltaRaddoppio, startCut } from './ia.js';
import { inp, inputEpoch, pressed, prev, released, rumble } from './input.js';
import { comandaUscita } from './uscita-portiere.js';
import { fightOn, girata } from './lotta.js';
import { contrasto, controfalloTiroLibero, doFake, tiroLiberoVietato } from './regole.js';
import { fintaDi } from './finte.js';
import { TIRO_COMANDO, miraComandoZ } from './tiro-comando.js';
import { aggiornaQte, occasioneControfuga, palombella, palombellaDisponibile, sceltaTiroArea, tiroSpeciale } from './controfuga.js';
import { ball, ctrl, fight, game, goalX, ownGoalX, setCtrl, teams } from './stato.js';
import { avviaTiroAlVolo, diSchiena, doPass, doShoot, humanPassTarget, shotKind, startAct } from './tiri.js';
import { camera } from './grafica/scena.js';
import { direzioneSulCampo } from './grafica/direzione-camera.js';
import { ALZA_TIRA, CARICHE, PRESA, RADDOPPIO } from './taratura.js';
import { annullaGiro, giroDopo, miraDaGiro } from './giro-ricezione.js';
import { girataPossibile, tiraGirata } from './girata-tiro.js';
import { comandoInUso } from './comando-in-uso.js';
export let tapT=-9, pendingQuick=null;
// v0.75: il tocco tira di polso; tenere prepara e finta, lasciare tira.
export const TIRO_POLSO=TIRO_COMANDO.polso;
// Una sola intenzione negli ultimi 200 ms del gesto: non si accodano tiri speciali o cariche.
let intenzione=null;
// Un solo tocco vicino alla presa reale; tenere PASSA non ripete il comando.
let passaggioRicezione=null;
let tiroTenuto=null, desktopPass=null;
// v1.72: TIRO toccato subito dopo PASSA, mentre la palla è ancora in mano a chi passa, vale per il compagno che la riceve (tiro al volo).
let voloDopoPassa=null;
// v2.03: chi sta finendo il giro con la palla (giro-ricezione.js). tiro: TIRO è stato premuto durante il giro, con la palla in mano, ed è ancora tenuto:
// al primo passo dopo il giro comincia a caricare
let attesaGiro=null;
// comando avanzato con la palla: entra il compagno puntato con la levetta
function chiamaEntrata(p){ const m=humanPassTarget(p,inp.x,inp.z,{camera}); if(m&&!m.isGK){ startCut(m); annuncia('avviso','Entra verso la porta',{p:m}); } }
function annullaTiroTenuto(){
  if(tiroTenuto){
    const p=tiroTenuto.p;
    if(p.act===tiroTenuto.act||!p.act){p.act=null;p.fintaPronto=0;}
    p.charging=false; p.chargeT=0; p.girataPronta=false;
  }
  tiroTenuto=null;
}
export function resetTap(ricezione=null){
  const c=passaggioRicezione;
  if(c&&ricezione?.p===c.p&&ricezione.shooter===c.shooter&&ricezione.revisione===c.revisione&&
    validaRicezione(c)&&ball.holder===c.p&&!c.ricevuta) c.ricevuta=true;
  else passaggioRicezione=null;
  tapT=-9; pendingQuick=null; intenzione=null; annullaTiroTenuto(); desktopPass=null; if(!ricezione) voloDopoPassa=null;
}
const tiroLecito=p=>ball.holder===p&&ctrl===p&&game.state==='play'&&!game.penalty&&!p.excluded&&!p.isGK&&
  !tiroLiberoVietato(p)&&!(p.pressatoUntil>game.time);
const tenutaValida=c=>tiroLecito(c.p)&&game.possT===c.possT&&inputEpoch===c.epoch&&c.p.num===c.numero&&c.p.scheda===c.scheda;
function validaRicezione(c){
  return game.state==='play'&&!game.penalty&&!game.autoplay&&ctrl===c.p&&!c.p.excluded&&!c.p.uscendo&&
    c.p.num===c.numero&&c.p.scheda===c.scheda&&game.possTeam===c.p.team&&game.possT===c.possT&&
    inputEpoch===c.epoch&&game.time<=c.fino;
}
function passaggioInArrivo(p){
  return ball.state==='flight'&&ball.kind==='pass'&&ball.target===p&&ball.shooter?.team===p.team&&!ball.holder;
}
function presaVicina(p){
  if(!passaggioInArrivo(p))return false;
  // Tempo fino all'ingresso nella portata della mano, sulla traiettoria
  // attuale rispetto a chi riceve. Non si anticipa una palla lontana o mancata.
  const dx=p.x-ball.x,dz=p.z-ball.z,vx=ball.vx-(p.vx||0),vz=ball.vz-(p.vz||0),v2=vx*vx+vz*vz;
  if(v2<.01)return false;
  const t=(dx*vx+dz*vz)/v2,r=p.isGK?PRESA.portiere:PRESA.raggio;
  if(t<0)return false;
  const sx=dx-vx*t,sz=dz-vz*t,margine=r*r-sx*sx-sz*sz;
  if(margine<0)return false;
  const arrivo=Math.max(0,t-Math.sqrt(margine/v2));
  return arrivo<=.2&&ball.flightT+arrivo>=.15&&ball.y+ball.vy*arrivo<PRESA.alto;
}
function verificaIntenzione(){
  if(intenzione && (game.state!=='play'||game.penalty||ctrl!==intenzione.p||ball.holder!==intenzione.p||
    game.possT!==intenzione.possT||(!intenzione.giro&&intenzione.p.act!==intenzione.act)||inputEpoch!==intenzione.epoch||game.time>intenzione.fino)) intenzione=null;
  if(passaggioRicezione){
    const c=passaggioRicezione;
    if(!validaRicezione(c)||pressed('shoot')||pressed('lob')||pressed('cmd')||pressed('desktopPass')||
      (c.ricevuta?ball.holder!==c.p:!passaggioInArrivo(c.p)||ball.shooter!==c.shooter||ball.revisioneTiro!==c.revisione)) passaggioRicezione=null;
  }
  if(tiroTenuto&&!tenutaValida(tiroTenuto)) annullaTiroTenuto();
  if(desktopPass&&!(game.state==='play'&&!game.penalty&&ctrl===desktopPass.p&&ball.holder===desktopPass.p&&
    game.possT===desktopPass.possT&&inputEpoch===desktopPass.epoch)) desktopPass=null;
}
// Restituisce true soltanto mentre possiede il gesto: un'altra azione non si
// interrompe per un vecchio rilascio. Finta e tiro condividono la stessa tenuta.
function aggiornaTiroTenuto(p,dt,passa,lob,dopoGiro=false){
  if((pressed('shoot')||dopoGiro&&inp.shoot)&&tiroLecito(p)&&(!p.act||p.act.done)){
    // v2.25 GIRATA DI SCHIENA (girata-tiro.js): con il controller RB tenuto e X, subito; con il dito e la tastiera un tocco di TIRO quando è oro
    const girata=girataPossibile(p), pad=comandoInUso()==='pad';
    if(girata&&pad&&inp.precisione){ annullaTiroTenuto(); tapT=game.time; tiraGirata(p,Math.abs(inp.z)>.3?inp.z:null); return true; }
    // v2.77: con l'occasione di colonnello o schizzo il tocco non alza il corpo. Finché dura il tocco (TIRO_POLSO) si continua a
    // nuotare distesi e la carica si conta a parte (`disteso`, `carica`); tenendo oltre comincia il tiro di sempre, finte comprese.
    const avvio=occasioneControfuga(p);
    tiroTenuto={p,possT:game.possT,epoch:inputEpoch,numero:p.num,scheda:p.scheda,avvio,disteso:!!avvio,carica:0,
      prossimaFinta:game.time+(avvio?TIRO_POLSO:TIRO_COMANDO.primaFinta)/GESTO,act:null,
      // v1.13 ALZA E TIRA (ALZA_TIRA): con il tiro libero da fuori i 6 m il tiro diretto è un solo movimento (niente finte)
      alzaTira:!!p.freeThrow&&!tiroLiberoVietato(p),t0:game.time,girata:girata&&!pad};
    p.girataPronta=girata&&!pad;p.act=null;p.fintaPronto=0;p.charging=!avvio;p.chargeT=0;p.mira0=0;
  }
  if(!tiroTenuto)return false;
  if(tiroTenuto.p!==p)return false;
  if(!tenutaValida(tiroTenuto)||passa||lob||pressed('cmd')||(!inp.shoot&&!released('shoot'))){ annullaTiroTenuto();return false; }
  const c=tiroTenuto,aimZ=Math.abs(inp.z)>.3?inp.z:null;
  if(p.chargeT>=TIRO_POLSO)p.girataPronta=false;      // tenuto: è il tiro di sempre
  const passoCarica=inp.shoot?Math.max(0,dt)*GESTO:0;      // v1.57: la carica corre con i gesti
  if(c.disteso){
    c.carica+=passoCarica;
    if(c.carica>=TIRO_POLSO){ c.disteso=false; p.charging=true; p.chargeT=c.carica; }      // tenuto: da qui ci si alza per il tiro di sempre
  }else{ p.charging=true;p.chargeT=Math.min(TIRO_COMANDO.carica,p.chargeT+passoCarica); }
  if(!p.mira0&&aimZ!==null)p.mira0=Math.sign(aimZ);
  if(released('shoot')){
    const carica=c.disteso?c.carica:p.chargeT,kind=shotKind(p),dopoFinta=game.time<(p.fintaFino||0);
    if(c.disteso){ p.charging=true; p.chargeT=carica; }      // il tocco è finito: se l'occasione non c'è più parte il tiro di polso
    if(p.act===c.act)p.act=null;
    tiroTenuto=null;p.girataPronta=false;p.voloPronto=false;pendingQuick=null;tapT=game.time;
    // v0.94: il tocco conserva schizzo/colonnello dalla controfuga iniziale;
    // altrimenti, dentro l'area, sceglie la palombella con il portiere fuori.
    // TIRO tenuto prepara sempre il tiro normale; PALOMB. è la scelta esplicita.
    if(carica<TIRO_POLSO){
      if(c.girata){ p.charging=false; p.chargeT=0; if(girataPossibile(p)&&tiraGirata(p,aimZ)) return true; p.charging=true; p.chargeT=carica; }
      const scelta=sceltaTiroArea(p,{avvio:c.disteso?c.avvio:null});
      if(scelta==='lob'){ palombella(p,aimZ); return true; }
      if(scelta){ tiroSpeciale(p,scelta,aimZ); return true; }
      // v2.38: con il tiro libero da fuori anche il tocco è l'alza e tira intero, più piano: prima il gesto cominciava e a metà diventava un tiro di polso
      if(c.alzaTira){
        p.chargeT=CARICHE.potenzaPolso*TIRO_COMANDO.carica;
        startAct(p,kind,Math.max(0,ALZA_TIRA.carica-carica),()=>doShoot(p,CARICHE.potenzaPolso,false,aimZ),null,miraComandoZ(aimZ));
        return true;
      }
      // Il polso rimane utile vicino alla porta: meno potenza, stessa mira.
      // Beduina, sciarpa e girata hanno il loro gesto: tempi e forza di prima.
      const schiena=diSchiena(kind),pw=schiena?CARICHE.potenzaSchiena:CARICHE.potenzaPolso;p.chargeT=pw*TIRO_COMANDO.carica;
      // v1.11 (CARICHE): il tempo del dito sul tasto conta nella carica, che dura almeno CARICHE.polso (prima sempre 0,04 s dopo il rilascio)
      startAct(p,schiena?kind:'polso',schiena?Math.max(CARICHE.tocco,.15-carica):Math.max(CARICHE.rilascio,CARICHE.polso-carica),()=>doShoot(p,pw,false,aimZ,{polso:true,dopoFinta}),null,miraComandoZ(aimZ));
    }else{
      const pw=Math.min(1,carica/TIRO_COMANDO.carica);
      const torsione=kind==='shot'&&((p.mira0&&aimZ!==null&&Math.sign(aimZ)!==p.mira0)||inp.sprint);
      startAct(p,torsione?'torsione':kind,diSchiena(kind)?0:c.alzaTira?Math.max(0,ALZA_TIRA.carica-carica):CARICHE.tenuta,()=>doShoot(p,pw,false,aimZ,{torsione}),null,miraComandoZ(aimZ));
    }
    return true;
  }
  // v1.13 ALZA E TIRA: niente finte; fermo a braccio carico oltre ALZA_TIRA.tenuta è controfallo (palla agli avversari)
  if(c.alzaTira){ if(game.time-c.t0>ALZA_TIRA.tenuta){ annullaTiroTenuto(); controfalloTiroLibero(p); } return true; }
  if(game.time>=c.prossimaFinta&&!p.act){
    const carica=p.chargeT,f=fintaDi(p);
    p.fintaLatoVoluto=Math.abs(inp.z)>.35?Math.sign(inp.z):0;
    startAct(p,'fake',f.wind,()=>{
      if(tiroTenuto===c&&tenutaValida(c)&&inp.shoot){
        doFake(p,{continua:true});if(ball.holder===p)p.fintaFino=game.time+1.2;
      }
    });
    // v0.85: la finta dopo parte a braccio tornato carico più FINTA_RITMO.attesa (prima 0,12 s), come per il computer
    c.act=p.act;c.prossimaFinta=p.fintaPronto;
    p.charging=true;p.chargeT=carica;
  }
  return true;
}
export function autoSwitch(pt){
  const c=closestTo(teams[0],pt);
  if(c) setCtrl(c);
}
// CAMBIA: il controllo passa sempre al compagno più vicino alla palla, escluso quello già controllato, il portiere e chi è
// fuori dal gioco (espulso). Si gestisce qui, a ogni fotogramma, così funziona anche se il giocatore controllato sta facendo
// un gesto o è rimasto indietro dopo una finta. A parità di distanza vince il più vicino alla propria porta.
// Dopo un cambio a mano il cambio automatico sulla palla vagante aspetta 1,5 s, altrimenti annullerebbe la scelta.
let cambioManualeT=-9;
export const ultimoCambioManuale=()=>cambioManualeT;     // per il pannello del giocatore (hud.js)
export function piuVicinoAllaPalla(t,escluso){
  let best=null,bd=1e9;
  for(const m of t.players){ if(m===escluso||m.excluded||m.isGK||m.uscendo) continue; const d=dist(m,ball);
    if(d<bd-1e-6||(Math.abs(d-bd)<=1e-6&&best&&Math.abs(m.x-ownGoalX(t))<Math.abs(best.x-ownGoalX(t)))){ bd=d; best=m; } }
  return best;
}
export function updateCtrl(){
  verificaIntenzione();
  if(game.autoplay) return;
  const ht=teams[0];
  if(ball.holder&&ball.holder.team===ht){ setCtrl(ball.holder); return; }
  if(!ctrl){ autoSwitch(ball);if(!ctrl)return; }
  if(pressed('lob')&&comandaUscita(ht)){      // v1.91: L, Y o il tasto PORTIERE
    rumble(60,.3); const m=ctrl.isGK&&piuVicinoAllaPalla(ht,ctrl); if(m) setCtrl(m);      // se stavi guidando lui, passi a un compagno
  }
  if(pressed('sw')){ const best=piuVicinoAllaPalla(ht,ctrl); if(best){ setCtrl(best); cambioManualeT=game.time; return; } }
  if(ctrl.excluded) autoSwitch(ball);
  if(!game.scattando&&ball.state==='free'&&game.time-cambioManualeT>1.5&&ctrl!==closestTo(ht,ball)&&dist(ctrl,ball)>3) autoSwitch(ball);
}
export function humanControl(p,dt){
  const hasBall = ball.holder===p;
  verificaIntenzione();
  let passa=pressed('pass'), lob=pressed('lob'), ix=inp.x, iz=inp.z;
  if(hasBall&&inp.toccoSprint&&!giroDopo(p)&&!(inp.precisione&&girataPossibile(p))) iniziaScarto(p,ix,iz);      // v1.84: dribbling o sforbiciata (v2.03: non mentre finisce il giro con la palla)
  const scarico=inp.scaricoTouch;
  if(scarico?.p===p&&scarico.possT===game.possT&&tiroTenuto?.p===p&&released('shoot')){
    const mira=direzioneSulCampo(camera,scarico.x,scarico.y,{});
    passa=true;ix=mira.x;iz=mira.z;
  }
  if(pressed('desktopPass')&&hasBall&&!p.excluded&&game.state==='play'&&!game.penalty) desktopPass={p,possT:game.possT,epoch:inputEpoch};
  if(released('desktopPass')&&desktopPass?.p===p){
    // D e le frecce possono essere rilasciati nello stesso fotogramma. In
    // quel caso vale la direzione appena vista; D da fermo resta assistito.
    if(ix===0&&iz===0&&Math.hypot(prev.schermoX,prev.schermoY)>=.3){
      direzioneSulCampo(camera,prev.schermoX,prev.schermoY,desktopPass);
      ix=desktopPass.x;iz=desktopPass.z;
    }
    passa=true; desktopPass=null;
  }
  if(hasBall&&passaggioRicezione?.ricevuta){
    const c=passaggioRicezione;passaggioRicezione=null;
    // Un nuovo tocco punta con la direzione attuale; altrimenti resta quella
    // scelta prima della presa, anche se nel frattempo la levetta è tornata ferma.
    if(!passa){
      direzioneSulCampo(camera,c.schermoX,c.schermoY,c);
      passa=true;ix=c.x;iz=c.z;
    }
  }
  if(!hasBall&&passa&&!pressed('shoot')&&!pressed('lob')&&!pressed('cmd')&&p===ctrl&&
    game.state==='play'&&!game.penalty&&!p.excluded&&!p.uscendo&&game.possTeam===p.team&&presaVicina(p)){
    passaggioRicezione={p,numero:p.num,scheda:p.scheda,possT:game.possT,epoch:inputEpoch,
      shooter:ball.shooter,revisione:ball.revisioneTiro,schermoX:inp.schermoX,schermoY:inp.schermoY,fino:game.time+.24,ricevuta:false};
    p.voloPronto=false;p.voloTocco=-9;
  }
  // Il passaggio porta automaticamente il controllo al ricevente mentre la
  // palla è ancora in volo. Non cancellare in quel momento l'entrata chiamata:
  // la presa deve conservarne il contesto. Una direzione manuale prevale subito.
  const riceveTaglio=p.cut?.coordinata&&!hasBall&&ball.state==='flight'&&ball.kind==='pass'&&
    ball.target===p&&ball.shooter?.team===p.team&&Math.hypot(ix,iz)<.2;
  if(!riceveTaglio)p.cut=null;
  // v0.88: il tasto a comparsa è la PALOMBELLA fuori area (portiere fuori dai pali e tiratore in buona posizione, controfuga.js); il
  // comando palombella (tasto, L, Y del controller) vale solo mentre è comparso
  const palombaIndicata=p.qte?.tipo==='lob';
  if(hasBall&&tiroLecito(p)) aggiornaQte(p); else p.qte=null;
  if(lob&&!(hasBall&&(palombaIndicata||p.qte?.tipo==='lob')&&palombellaDisponibile(p))) lob=false;
  // v2.03 (giro-ricezione.js): presa la palla girandosi, anche chi gioca finisce il giro (GIRO_RICEZIONE.dopo) prima di passare o tirare: a metà giro è
  // di spalle al compagno e alla porta. PASSA e PALOMB. toccati intanto partono appena finito, come il comando anticipato; TIRO se è ancora tenuto
  if(hasBall&&giroDopo(p)){
    if(attesaGiro?.p!==p) attesaGiro={p,tiro:false};
    if(pressed('shoot')) attesaGiro.tiro=true; else if(!inp.shoot) attesaGiro.tiro=false;
    if(p===ctrl&&game.state==='play'&&!game.penalty){
      if(passa||lob) intenzione={p,giro:true,possT:game.possT,epoch:inputEpoch,kind:passa?'pass':'lob',x:ix,z:iz,fino:p.giroPresa.fino+0.24};
      // TIRO toccato dopo PASSA: tiro al volo di chi riceverà, come quando il passaggio è già in corso (v1.72)
      else if(intenzione?.giro&&intenzione.kind==='pass'&&pressed('legacyShoot')) intenzione.volo=true;
      if(pressed('cmd')) chiamaEntrata(p);      // l'entrata del compagno non aspetta: non usa il corpo di chi gira
    }
    return;
  }
  // un passaggio chiesto durante il giro viene prima della carica: TIRO ancora tenuto vale allora per chi riceve, come sempre
  const dopoGiro=attesaGiro?.p===p&&attesaGiro.tiro&&hasBall&&!intenzione; attesaGiro=null;
  if(aggiornaTiroTenuto(p,dt,passa,lob,dopoGiro))return;
  // Come il rilascio di TIRO, PALOMB. può chiudere la propria finta subito.
  // I passaggi e i tiri già preparati nascondono il tasto: non promettere un
  // comando che rimarrebbe ignorato finché un altro gesto possiede la palla.
  if(lob&&p.act?.kind==='fake'&&!p.act.done){p.act=null;p.fintaPronto=0;}
  if(p.act&&!p.act.done){
    const resto=p.act.wind+p.act.frusta-p.act.t;
    if(hasBall&&p.act.kind==='pass'&&pressed('legacyShoot')&&game.state==='play') voloDopoPassa={da:p,possT:game.possT,fino:game.time+1};
    const lobLecito=!p.isGK&&!tiroLiberoVietato(p)&&!(p.pressatoUntil>game.time);
    if(hasBall&&p===ctrl&&game.state==='play'&&!game.penalty&&resto<=0.2&&resto>0 && (passa||(lob&&lobLecito))){
      intenzione={p,act:p.act,possT:game.possT,epoch:inputEpoch,kind:passa?'pass':'lob',x:ix,z:iz,fino:game.time+0.24};
    }
    return;
  }
  if(intenzione){
    const c=intenzione; intenzione=null;
    // Un comando nuovo sostituisce quello anticipato; altrimenti si usa la direzione del tocco.
    if(!passa&&!lob&&!pressed('legacyShoot')&&!pressed('desktopShoot')&&!pressed('cmd')){ passa=c.kind==='pass'; lob=c.kind==='lob'&&palombellaDisponibile(p); ix=c.x; iz=c.z;
      if(passa&&c.volo) voloDopoPassa={da:p,possT:game.possT,fino:game.time+1}; }
  }
  if(pressed('cmd') && hasBall && fightOn(p,fight.def) && fight.boa===p && !(p.turnedUntil>game.time)){ girata(p,fight.def); return; }
  // v1.84: con il marcatore di fianco o davanti basta spingere la levetta verso la porta
  if(hasBall&&!p.girata&&fight.boa===p&&fightOn(p,fight.def)&&!(p.turnedUntil>game.time)&&!(p.mezzaRipensa>game.time)&&Math.hypot(ix,iz)>.5){
    const gx=goalX(p.team)-p.x; if((ix*gx-iz*p.z)/(Math.hypot(ix,iz)*Math.hypot(gx,p.z)||1)>.6&&mezzaPossibile(p,fight.def)&&girata(p,fight.def)) return; }
  if(pressed('cmd')){
    if(hasBall) chiamaEntrata(p);
    else if(ball.holder&&ball.holder.team!==p.team){
      // v1.30: raddoppia chi marca l'uomo meno pericoloso, non il più vicino (ia.js sceltaRaddoppio); finisce quando la palla cambia mano
      const b=sceltaRaddoppio(p.team,ball.holder);
      if(b){ p.team.doubleP=b; p.team.doubleSu=ball.holder; p.team.doubleUntil=game.time+RADDOPPIO.durata; annuncia('avviso','Raddoppio!',{p:b}); }
    }
  }
  if(hasBall){
    const aimZ=Math.abs(iz)>0.3?iz:null;
    const ftBlock = tiroLiberoVietato(p);
    // v0.79: si ricorda la levetta usata per mirare: se resta tenuta così, chi riceve va lo stesso incontro alla palla (aiutoGuida)
    if(passa){ pendingQuick=null;
      if(avviaPallaInAngolo(p,angoloPerMira(p,ix,iz,camera)))return;
      const m=humanPassTarget(p,ix,iz,{camera}), mx=ix, mz=iz;
      if(m) startAct(p,'pass',CARICHE.passaggio,()=>{      // v1.11: carica 0,05 → CARICHE.passaggio
        doPass(p,m); if(ball.state==='flight'&&ball.kind==='pass'&&ball.target===m&&Math.hypot(mx,mz)>=0.3) ball.levettaMira={x:mx,z:mz}; },[m.x,m.z]); return; }
    if(ftBlock && (lob||pressed('shoot'))){ annuncia('avviso',p.freeThrow?'Tiro libero dentro i 6 metri':'Dopo l’autobattuta devi passare',{dettaglio:p.freeThrow?'devi passare o uscire oltre i 6':'servi un compagno prima del tiro',durata:1.6}); return; }
    if(ftBlock){ p.charging=false; p.chargeT=0; pendingQuick=null; }
    // sotto pressione non si tira: si passa o ci si allontana proteggendo la palla
    if(p.pressatoUntil>game.time && !p.isGK){ p.charging=false; p.chargeT=0; p.voloPronto=false; pendingQuick=null;
      if(pressed('shoot')||lob) annuncia('avviso','Sotto pressione',{dettaglio:'proteggi la palla o passa',durata:0.9});
      return; }
    if(lob&&!p.isGK){ pendingQuick=null; palombella(p,aimZ); return; }
    // tiro al volo: TIRO tenuto premuto mentre il passaggio era in volo → si tira appena arriva la palla
    if(p.voloPronto && ball.holdTime<0.2 && !p.isGK && !ftBlock){ p.voloPronto=false; p.voloTocco=-9; p.charging=false; p.chargeT=0; avviaTiroAlVolo(p,.62,aimZ,miraComandoZ(aimZ)); return; }
    p.voloPronto=false;

  } else {
    p.qte=null;
    p.charging=false; p.chargeT=0; pendingQuick=null;
    // tiro al volo: basta TENERE o anche solo TOCCARE TIRO mentre arriva il passaggio (v0.55, telefono e controller;
    // con la tastiera resta la regola v0.45: Spazio tenuto prima della ricezione non tira da solo)
    // v1.34 (RESPINTA): anche la respinta che arriva vicino (tap-in con TIRO toccato o tenuto mentre arriva)
    const inArrivo=ball.state==='flight' && (ball.kind==='pass' && ball.target===p ||
      ball.kind==='rebound' && ball.afterShot && ball.shooter?.team===p.team && Math.hypot(ball.x-p.x,ball.z-p.z)<2.5);
    const chiesto=voloDopoPassa&&ball.kind==='pass'&&ball.shooter===voloDopoPassa.da&&game.possT===voloDopoPassa.possT&&game.time<=voloDopoPassa.fino;
    if(inArrivo&&(pressed('legacyShoot')||chiesto)) p.voloTocco=game.time;
    if(inArrivo) voloDopoPassa=null;
    p.voloPronto = inArrivo && (inp.legacyShoot || game.time-(p.voloTocco||-9)<1.5);
    // v2.03: sul passaggio del giro con la palla chi riceve si gira verso la palla, di spalle alla porta: il tiro al volo chiesto subito dopo il lancio
    // annulla il giro (giro-ricezione.js), chiesto più tardi non si arma
    if(p.voloPronto&&!annullaGiro(p)){ p.voloPronto=false; p.voloTocco=-9; }
    const h=ball.holder;
    const contrasta=pressed('pass')||pressed('desktopPass');
    if(contrasta && h && fightOn(p,h)){ p.aggrT=game.time+0.8; annuncia('avviso','Trattieni il centroboa…',{durata:0.7}); }
    else {
      // CONTRASTO a tre livelli (vedi contrasto in regole.js): 1-2 pressioni = disturbo, la terza ravvicinata = fallo
      if(contrasta && h && h.team!==p.team && !h.isGK){
        const d=dist(p,h);
        if(d<=1.35) contrasto(p,h);
        else if(d<3.5){ p.lunge=game.time+1.3; }      // slancio verso il portatore: il disturbo parte appena arriva
        else annuncia('avviso','Troppo lontano',{durata:0.7});
      }
    }
  }
}

// AIUTO ALLA GUIDA. Se si spinge più o meno verso la palla vagante (anche allo sprint iniziale: basta spingere in avanti), verso
// il portatore avversario quando si difende o verso il compagno che sta ricevendo, la direzione si aggiusta da sola verso di loro.
// Entro 18° la direzione diventa esatta, fino a 45° viene corretta in parte; oltre non si tocca nulla.
const _g=[0,0];
export function aiutoGuida(p,ix,iz){
  _g[0]=ix; _g[1]=iz;
  const m=Math.hypot(ix,iz);
  { const s=guidaScarto(p,ix,iz); if(s){ _g[0]=s[0]; _g[1]=s[1]; return _g; } }      // v1.84: intorno all'avversario, dal lato scelto
  // PASSAGGIO IN ARRIVO E LEVETTA FERMA (v0.57): il ricevente va da solo incontro alla palla, sul punto della sua traiettoria più
  // vicino a lui (con la presa alla mano della v0.56 chi restava fermo se la lasciava sfuggire). v0.79: vale anche con la levetta
  // ancora tenuta nella direzione usata per mirare il passaggio (il comando passa subito a chi riceve: prima nuotava via dalla palla)
  const mira=ball.levettaMira, ml=mira?Math.hypot(mira.x,mira.z):0;
  // v2.03: sul passaggio del giro con la palla chi riceve si ferma a girarsi, e la mira conta su questo (GIRO_RICEZIONE.anticipo): va incontro alla
  // palla comunque sia tenuta la levetta. Prima, spingendo verso la porta, superava il punto d'arrivo e la palla gli passava dietro
  const comeFerma=m<0.3||(ml>0&&ball.target===p&&(ix*mira.x+iz*mira.z)/(m*ml)>0.82)||miraDaGiro(p);
  // v1.82: sul passaggio in acqua si va al punto in cui la palla arriva, poi sulla palla
  const acqua=ball.state==='flight'&&ball.kind==='pass'&&ball.target===p?puntoPresaAcqua():null;
  if(comeFerma&&acqua){
    const dx=acqua.x-p.x, dz=acqua.z-p.z, d=Math.hypot(dx,dz);
    if(d>0.2){ const k=Math.min(1,d/0.6); _g[0]=dx/d*k; _g[1]=dz/d*k; } else { _g[0]=_g[1]=0; }
    return _g;
  }
  if(comeFerma&&ball.state==='flight'&&ball.kind==='pass'&&ball.target===p){
    const vx=ball.vx, vz=ball.vz, v2=vx*vx+vz*vz||1, u=Math.max(0,((p.x-ball.x)*vx+(p.z-ball.z)*vz)/v2);
    const dx=ball.x+vx*u-p.x, dz=ball.z+vz*u-p.z, d=Math.hypot(dx,dz);
    if(d>0.2){ const k=Math.min(1,d/0.6); _g[0]=dx/d*k; _g[1]=dz/d*k; } else { _g[0]=_g[1]=0; }
    return _g;
  }
  // v0.79: il passaggio morbido arrivato sull'acqua appena fuori portata: chi doveva riceverlo va a prenderlo
  if(comeFerma&&ball.state==='free'&&ball.kind==='pass'&&ball.target===p&&ball.shooter&&ball.shooter.team===p.team&&dist(p,ball)<2.5){
    const dx=ball.x-p.x, dz=ball.z-p.z, d=Math.hypot(dx,dz);
    if(d>0.2){ const k=Math.min(1,d/0.6); _g[0]=dx/d*k; _g[1]=dz/d*k; } else { _g[0]=_g[1]=0; }
    return _g;
  }
  if(ball.holder===p||m<=.05)return _g;
  if(guidaRecupero(p,ix,iz,m,_g)||m<.3)return _g;
  let tx=null, tz=0;
  const h=ball.holder;
  if(pallaVagante()){ const tt=Math.min(0.6,dist(p,ball)/3); tx=ball.x+ball.vx*tt; tz=ball.z+ball.vz*tt; }
  else if(ball.state==='flight'&&ball.kind==='pass'&&ball.target===p){ tx=acqua?.x??ball.tx; tz=acqua?.z??ball.tz; }
  else if(h&&h.team!==p.team&&!h.isGK&&dist(p,h)<7){ tx=h.x; tz=h.z; }
  if(tx===null) return _g;
  const dx=tx-p.x, dz=tz-p.z, d=Math.hypot(dx,dz); if(d<0.25) return _g;
  const cs=(ix*dx+iz*dz)/(m*d); if(cs<0.707) return _g;                      // oltre 45°: il giocatore vuole andare altrove
  const k=cs>0.951?1:(cs-0.707)/(0.951-0.707)*0.8;
  let ux=ix/m*(1-k)+dx/d*k, uz=iz/m*(1-k)+dz/d*k; const ul=Math.hypot(ux,uz)||1;
  _g[0]=ux/ul*m; _g[1]=uz/ul*m; return _g;
}
