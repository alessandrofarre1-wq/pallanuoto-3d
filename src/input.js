// ================= INPUT =================
import { SPEED } from './costanti.js';
import { camera, renderer } from './grafica/scena.js';
import { direzioneSulCampo } from './grafica/direzione-camera.js';
import { $, apriSchemi } from './hud.js';
import { annuncia } from './cronaca.js';
import { apriTatticaInCampo, togglePause } from './menu.js';
import { apriRegistro, chiudiRegistro, registroAperto } from './cronaca.js';
import { callPlay } from './regole.js';
import { ball, ctrl, game, teams } from './stato.js';
import { avvisoChiamata, chiamaAttacco, offertaChiamate } from './chiamate-attacco.js';
import { cambioRapido } from './panchinaVista.js';
import { attivaEmergenza } from './emergenza-boa.js';
import { alzaDito, annullaGesto, cancellaDito, appoggiaDito, leggiDitoAlzato, leggiMiraRigore, muoviDito, rigoreInMira } from './gesto-rigore.js';
import { comandoInUso, padMosso, senzaTasti, tastoDelGioco, usaComando } from './comando-in-uso.js';
export let comandiTV=null;
export const keys={};
// I campi dell'editor e le finestre di dialogo conservano frecce, spazio e scorciatoie.
const editing=e=>!!e.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],dialog,[role="dialog"],[aria-modal="true"]');
// v1.70: con tastiera o controller spariscono levetta e tasti dell'azione; la prima volta in partita si dice come riaverli
let spiegato=false;
function passaA(modo){
  if(!usaComando(modo)||spiegato||!senzaTasti()||game.state==='menu'||!document.body.classList.contains('touch'))return;
  spiegato=true;annuncia('avviso','Tocca l’acqua per riavere i tasti',{durata:2.4,registro:false});
}
addEventListener('keydown',e=>{
  const pausaReplay=e.target?.closest?.('#replayOverlay')&&['Escape','KeyP'].includes(e.code);
  if((editing(e)&&!pausaReplay)||e.isComposing||(e.repeat&&!keys[e.code])) return;
  if(tastoDelGioco(e)) passaA('tastiera');
  if((e.code==='Space'||e.code==='KeyK')&&!e.repeat)iniziaPressioneRigore();
  keys[e.code]=true;
  if(['KeyR','Digit5'].includes(e.code)&&!e.repeat&&game.state==='play'&&chiamaAttacco(teams[0],'P'))
    annuncia('avviso','Blocco e uscita: aspetta il blocco, poi scegli chi riceve',{durata:1.4,registro:false});
  if(['play','stop','countdown'].includes(game.state)&&['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  if(e.code==='KeyB' && !e.repeat && ['play','stop','countdown'].includes(game.state)) cambioRapido();      // cambio consigliato, subito
  if((e.code==='Escape'||e.code==='KeyP') && !e.repeat){ if(registroAperto()) chiudiRegistro(); else togglePause(); }
});
addEventListener('keyup',e=>{
  keys[e.code]=false;
  if(e.code==='Space'||e.code==='KeyK')finisciPressioneRigore();
});
export const touch={x:0,z:0,btn:{}}; let sprintBtn=null, resetJoystick=null;
// SPRINT A TOCCHI (richiesta di Ale): lo scatto dura finché si continua a premere ripetutamente. Ogni tocco allunga lo scatto;
// più tocchi nell'ultimo secondo, più dura ognuno (da 0,3 a 0,9 s). Smettendo di premere si torna alla velocità normale.
// Vale per tastiera, controller e telefono; lo scatto consuma stamina come prima (in movePlayer).
export const SPRINT={ base:0.3, perTocco:0.12, max:0.9, finestra:1.0 };
let sprintGrezzo=false, tocchiSprint=[], sprintFino=-9;
export function aggiornaSprint(premuto,t){
  if(premuto&&!sprintGrezzo){ tocchiSprint=tocchiSprint.filter(x=>t-x<SPRINT.finestra); tocchiSprint.push(t);
    sprintFino=Math.max(sprintFino,t+Math.min(SPRINT.max,SPRINT.base+SPRINT.perTocco*(tocchiSprint.length-1))); }
  sprintGrezzo=premuto;
  return t<sprintFino;
}
export let inp={x:0,z:0}, prev={x:0,z:0}, padStart=false;
export let inputEpoch=0;
let ditoTiro=null, scaricoTouch=null, levaTouch=false;
let faseInput=game.state;
let tiroPadDaRilasciare=false, arcadePad=null;
// v2.29: nel rigore il grilletto destro tira e dà lo slancio al portiere, come X; anche il sinistro dà lo slancio.
const tiroPremuto=gp=>!!gp&&(gp.buttons[2]?.pressed||!!game.arcade&&(gp.buttons[7]?.pressed||game.arcade.ruolo==='parata'&&gp.buttons[6]?.pressed));
function primoPad(){
  try{for(const pad of navigator.getGamepads?.()??[])if(pad&&pad.connected!==false)return pad;}catch{/* API non disponibile nell’iframe. */}
  return null;
}
let contattoTiroRigore=null, pressioneRigore=null, toccoTiroRigore=null;
function rigoreDaTirare(){
  return rigoreInMira();
}
// Conserva anche un tocco completo tra due fotogrammi. Tastiera, mouse e dito
// condividono TIRO: il rilascio di una sorgente non conclude la carica di un'altra.
function iniziaPressioneRigore(){
  if(!inp.shoot&&!keys.Space&&!keys.KeyK&&!touch.btn.shoot)pressioneRigore=rigoreDaTirare();
}
function finisciPressioneRigore(){
  if(!pressioneRigore||keys.Space||keys.KeyK||touch.btn.shoot)return;
  if(pressioneRigore===rigoreDaTirare())toccoTiroRigore=pressioneRigore;
  pressioneRigore=null;
}
export function resetInput(){
  // Il controller resta fisicamente premuto anche dopo blur/pausa. Quel tasto
  // deve tornare neutro prima di poter iniziare un nuovo tiro.
  comandiTV?.blocca();
  tiroPadDaRilasciare=!!tiroPremuto(primoPad());
  for(const k in keys) keys[k]=false;
  for(const k in touch.btn) touch.btn[k]=false;
  touch.x=touch.z=0;
  ditoTiro=scaricoTouch=contattoTiroRigore=pressioneRigore=toccoTiroRigore=null;
  annullaGesto(); levaTouch=false; if(game.arcade)game.arcade.levaSu=false;      // una pausa non è lo slancio del portiere
  if(resetJoystick) resetJoystick();
  // Un cambio di finestra non equivale al rilascio volontario di TIRO/PASSA.
  inp={x:0,z:0}; prev=inp; inputEpoch++;
  sprintGrezzo=false; tocchiSprint=[]; sprintFino=-9;
  // v2.29: il movimento del rigore non si annulla: un'interruzione vale come TIRO rilasciato (rigore-arcade.js)
  if(ctrl){ if(!(game.arcade?.s===ctrl&&game.arcade.inizio)){ ctrl.charging=false; ctrl.chargeT=0; } ctrl.voloPronto=false; }
  document.querySelectorAll('.tb.on,.tb.scatto').forEach(b=>b.classList.remove('on','scatto'));
}
addEventListener('blur',resetInput);
document.addEventListener('focusin',e=>{ if(editing(e)) resetInput(); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden) resetInput(); });
// v1.11: mentre è aperta la prova dei tasti nelle Opzioni (prova-tasti.js) il controller non comanda il gioco: Start non riprende la
// partita in pausa. Alla chiusura un Start ancora premuto va prima rilasciato.
let padSospeso=false, padCambi=false, padTattica=false;
export function sospendiPad(s){
  padSospeso=!!s; padStart=true;
  if(!padSospeso)tiroPadDaRilasciare=!!tiroPremuto(primoPad());
}
export function pollInput(){
  if(faseInput==='play'&&game.state!=='play') resetInput();
  faseInput=game.state;
  prev=inp;
  const n={x:0,z:0,sprint:false,precisione:false,pass:false,shoot:false,lob:false,sw:false,cmd:false,p1:false,p2:false,p3:false,p4:false,to:false};
  if(keys.ArrowLeft) n.x-=1; if(keys.ArrowRight) n.x+=1;
  if(keys.ArrowUp) n.z-=1; if(keys.ArrowDown) n.z+=1;
  // Water Polo Revolution: D passa al rilascio; SPACE finta tenuto e tira al rilascio.
  // I canali desktop separati lasciano invariati il tocco e i pulsanti del controller.
  n.desktopPass=!!keys.KeyD; n.desktopShoot=!!keys.Space;
  // v1.11 (Ale: «lo shift schiacciato ripetutamente per gli scatti provoca un alert per lo shortcut»): lo sprint a tocchi è su S, accanto
  // a D del passaggio. Cinque Shift di fila aprono i «tasti permanenti» del sistema, che il gioco non può impedire.
  n.sprint=!!keys.KeyS; n.shoot=!!keys.KeyK; n.lob=!!keys.KeyL; n.sw=!!keys.KeyC; n.cmd=!!keys.KeyF; n.to=!!keys.KeyT;
  n.p1=!!(keys.KeyQ||keys.Digit1); n.p2=!!(keys.KeyW||keys.Digit2); n.p3=!!(keys.KeyE||keys.Digit3); n.p4=!!keys.Digit4;
  const gp=padSospeso?null:comandiTV?comandiTV.leggi():primoPad();
  const tiroPad=!!tiroPremuto(gp), A=game.arcade;
  // chi arriva al rigore con il grilletto già premuto (SPRINT) lo deve prima lasciare
  if(A!==arcadePad){ arcadePad=A; if(tiroPad)tiroPadDaRilasciare=true; }
  let leva=null;
  if(!tiroPad)tiroPadDaRilasciare=false;
  if(tiroPad&&!tiroPadDaRilasciare)n.shoot=true;
  if(gp){
    if(!comandiTV&&padMosso(gp)) passaA('pad');
    const ax=gp.axes[0]||0, az=gp.axes[1]||0;
    const am=Math.hypot(ax,az);
    if(am>0.18){ const k=Math.min(1,(am-0.18)/0.72)/am; n.x+=ax*k; n.z+=az*k; }   // zona morta radiale, risposta progressiva
    const b=i=>gp.buttons[i]&&gp.buttons[i].pressed;
    if(b(12))n.p1=true; if(b(15))n.p2=true; if(b(13))n.p3=true; if(b(14))n.p4=true; if(b(1))n.cmd=true; if(b(6)&&!A)n.to=true;
    if(b(0))n.pass=true; if(b(3))n.lob=true; if(b(4))n.sw=true; if(b(5)||b(7)&&!A)n.sprint=true; if(b(5))n.precisione=true;      // v2.25: RB tenuto e X = girata di schiena, come il tiro di precisione di FIFA
    // v2.29: in porta sul rigore la levetta destra sposta il cerchio
    if(A?.ruolo==='parata'){ const rx=gp.axes[2]||0, ry=gp.axes[3]||0, rm=Math.hypot(rx,ry), k=rm>.12?Math.min(1,(rm-.12)/.8)/rm:0; leva={x:rx*k,y:ry*k}; }
    if(comandiTV&&b(10)&&!padTattica)apriTatticaInCampo();
    padTattica=!!b(10);
    if(b(9)&&!padStart){ padStart=true; togglePause(); } if(!b(9)) padStart=false;
    // v1.70: View è il cambio consigliato, come B sulla tastiera
    if(b(8)&&!padCambi&&['play','stop','countdown'].includes(game.state)) cambioRapido(); padCambi=!!b(8);
  }
  if(A?.ruolo==='parata'){ if(touch.x||touch.z||levaTouch) leva={x:touch.x,y:touch.z}; levaTouch=!!(touch.x||touch.z); }
  else { n.x+=touch.x; n.z+=touch.z; }
  n.levaRigore=leva; n.miraRigore=leggiMiraRigore(); n.alzatoRigore=leggiDitoAlzato();
  for(const k of ['sprint','pass','shoot','lob','sw','cmd','to']) if(touch.btn[k]) n[k]=true;
  if(touch.btn.gk) n.lob=true;      // v1.91: PORTIERE sta dove in attacco c'è PALOMB. ed è lo stesso comando (L, Y)
  if(scaricoTouch){n.scaricoTouch=scaricoTouch;scaricoTouch=null;}
  n.legacyShoot=n.shoot;
  n.shoot=n.shoot||n.desktopShoot;  // HUD e rigori leggono il comando TIRO comune.
  n.toccoTiroRigore=!!toccoTiroRigore&&toccoTiroRigore===rigoreDaTirare()&&!n.shoot;
  pressioneRigore=toccoTiroRigore=null;
  // v1.56: i tocchi del dito si contano in secondi veri, non in secondi di gioco
  n.toccoSprint=n.sprint&&!sprintGrezzo;      // v1.84: il tocco, non lo scatto che ne segue (dribbling e sforbiciata)
  n.sprint=aggiornaSprint(n.sprint,game.time/SPEED)&&!(ctrl&&ctrl.stamina<0.06);
  if(sprintBtn) sprintBtn.classList.toggle('scatto',n.sprint);
  const l=Math.hypot(n.x,n.z); if(l>1){ n.x/=l; n.z/=l; }
  n.schermoX=n.x; n.schermoY=n.z;      // v1.18: levetta sul piano dello schermo (mirino del rigore arcade)
  // Nuoto e mira in diretta seguono la camera disegnata anche dietro la porta.
  direzioneSulCampo(camera,n.schermoX,n.schermoY,n);
  inp=n;
}
addEventListener('gamepadconnected',()=>annuncia('avviso','Controller collegato',{durata:1.5}));
addEventListener('gamepaddisconnected',()=>{
  if(comandiTV)return; // Il bridge gestisce anche il controller del telefono.
  if(comandoInUso()==='pad'){
    if(rigoreDaTirare())resetInput();
    usaComando('dito');
  }
});
export function rumble(ms,mag){
  try{ for(const g of (navigator.getGamepads?navigator.getGamepads():[])){
    if(g&&g.vibrationActuator&&g.vibrationActuator.playEffect){ g.vibrationActuator.playEffect('dual-rumble',{duration:ms,strongMagnitude:mag,weakMagnitude:mag*0.6}); break; } } }catch(e){}
}
export const pressed = k => inp[k] && !prev[k];
export const released = k => !inp[k] && prev[k];

// controlli touch
const formatoTablet=window.matchMedia?.('(orientation: landscape) and (min-width: 860px) and (min-height: 520px)');
const puntatoreTouch=window.matchMedia?.('(any-pointer: coarse)');
function aggiornaFormatoTouch(){
  const tocco=navigator.maxTouchPoints>0||puntatoreTouch?.matches;
  if(formatoTablet){
    document.body.classList.toggle('touch',!!(tocco||'ontouchstart' in window));
    document.body.classList.toggle('touch-tablet',!!(tocco&&formatoTablet.matches));
  }else if(tocco||'ontouchstart' in window){
    document.body.classList.add('touch');
  }
}
aggiornaFormatoTouch();
formatoTablet?.addEventListener('change',aggiornaFormatoTouch);
puntatoreTouch?.addEventListener('change',aggiornaFormatoTouch);
{
  const joy=$('joy'), knob=$('knob'); let jid=null, jc=null;
  resetJoystick=()=>{ jid=null; jc=null; touch.x=touch.z=0; knob.style.transform=''; joy.classList.remove('on');
    joy.style.left=''; joy.style.top=''; joy.style.bottom=''; };
  // joystick: zona morta piccola e rotonda (prima era a croce e larga: le diagonali leggere si perdevano), corsa più ampia
  const setJ=(cx,cy)=>{ let dx=(cx-jc.x)/jc.raggio, dy=(cy-jc.y)/jc.raggio;
    const l=Math.hypot(dx,dy); if(l>1){dx/=l;dy/=l;} const m=Math.min(1,l), ZM=0.09, f=m<ZM?0:(m-ZM)/(1-ZM)/m; touch.x=dx*f; touch.z=dy*f;
    knob.style.transform='translate('+(dx*jc.corsa)+'px,'+(dy*jc.corsa)+'px)'; };
  // v1.70: un tocco sull'acqua rimette levetta e tasti, prima che la levetta qui sotto prenda lo stesso dito. Schemi e cambi no.
  document.addEventListener('touchstart',e=>{ if(senzaTasti()&&e.target===renderer.domElement) usaComando('dito'); },{capture:true,passive:true});
  // Un dito sul campo mira, un altro può tenere TIRO. I touch mantengono il proprio target iniziale.
  const vasca=renderer.domElement;
  const toccoMira=(e,azione)=>{
    for(const t of e.changedTouches){
      if(t.target===vasca&&azione(t.identifier,t.clientX,t.clientY)&&e.cancelable)e.preventDefault();
    }
  };
  document.addEventListener('touchstart',e=>toccoMira(e,appoggiaDito),{passive:false});
  document.addEventListener('touchmove',e=>toccoMira(e,muoviDito),{passive:false});
  document.addEventListener('touchend',e=>toccoMira(e,alzaDito),{passive:false});
  document.addEventListener('touchcancel',e=>toccoMira(e,cancellaDito),{passive:false});
  // Mouse e penna usano la stessa proiezione. Il touch è già gestito sopra.
  document.addEventListener('pointerdown',e=>{
    if(e.target!==vasca||e.pointerType==='touch'||e.button!==0||!appoggiaDito('p'+e.pointerId,e.clientX,e.clientY))return;
    usaComando('dito');
    if(e.isTrusted)vasca.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  document.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')muoviDito('p'+e.pointerId,e.clientX,e.clientY);});
  document.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')alzaDito('p'+e.pointerId,e.clientX,e.clientY);});
  const annullaPuntatore=e=>{if(e.pointerType!=='touch')cancellaDito('p'+e.pointerId);};
  document.addEventListener('pointercancel',annullaPuntatore);
  document.addEventListener('lostpointercapture',annullaPuntatore);
  document.addEventListener('touchstart',e=>{
    for(const t of e.changedTouches){
      if(jid!==null) break;
      const tg=t.target;
      if(tg!==renderer.domElement && !joy.contains(tg)) continue;
      // v2.29: nel rigore il dito sulla porta indica il punto (gesto-rigore.js); chi para muove la levetta anche con la mano destra
      if(game.arcade&&(e.defaultPrevented||!rigoreInMira())) continue;
      if(t.clientX>innerWidth*0.5&&game.arcade?.ruolo!=='parata') continue;
      const semilato=joy.offsetWidth/2;
      let x=t.clientX-semilato, y=t.clientY-joy.offsetHeight/2;
      if(document.body.classList.contains('touch-tablet')){
        // Il bordo resta disponibile ai gesti Android anche quando il joystick
        // viene riposizionato. Durante il drag continua a seguire lo stesso dito.
        const riposo=joy.getBoundingClientRect();
        if(t.clientX<riposo.left||t.clientY>riposo.bottom)continue;
        x=Math.max(x,riposo.left);y=Math.min(y,riposo.top);
      }
      jid=t.identifier; jc={x:t.clientX,y:t.clientY,raggio:semilato+6,corsa:semilato-knob.offsetWidth/2-2};
      joy.style.left=x+'px'; joy.style.top=y+'px'; joy.style.bottom='auto';
      joy.classList.add('on'); setJ(t.clientX,t.clientY); e.preventDefault();
    }
  },{passive:false});
  document.addEventListener('touchmove',e=>{ for(const t of e.changedTouches) if(t.identifier===jid){ setJ(t.clientX,t.clientY); e.preventDefault(); } },{passive:false});
  const endJ=e=>{ for(const t of e.changedTouches) if(t.identifier===jid) resetJoystick(); };
  document.addEventListener('touchend',endJ); document.addEventListener('touchcancel',endJ);
  // v1.17: in parità la pillola della tattica apre la scheda Tattica (gioco in pausa); con l'uomo in più restano gli schemi del 6c5
  $('tac').addEventListener('pointerdown',e=>{ if(e.target.closest('[data-tattica-campo]')){ e.preventDefault(); apriTatticaInCampo(); return; }
    if(e.target.closest('[data-apri]')){ e.preventDefault(); apriSchemi(); return; } const c=e.target.closest('[data-i]'); if(c&&game.state==='play'){ e.preventDefault(); callPlay(+c.dataset.i); apriSchemi(false); } });
  const chiama=e=>{
    if(e.type==='keydown'&&!['Enter',' '].includes(e.key))return;
    const b=e.target.closest('[data-chiamata]');if(!b)return;
    e.preventDefault();e.stopPropagation();
    if(b.disabled)return;
    const c=offertaChiamate(teams[0]).find(op=>op.id===b.dataset.chiamata);
    if(c&&!c.disabilitata&&chiamaAttacco(teams[0],c.id)){
      $('chiamateAttacco').hidden=true;document.body.classList.remove('chiamate-visibili');
      annuncia('avviso',`${c.nome}: ${avvisoChiamata(c.id)}`,{durata:1.4,registro:false});
    }
  };
  $('chiamateAttacco').addEventListener('pointerdown',chiama);
  // v1.17: difesa di emergenza quando il centroboa passa davanti (emergenza-boa.js); da tastiera Q o 1, dal controller croce su
  $('emergenzaBoa').addEventListener('pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); if(game.state==='play') attivaEmergenza(teams[0]); });
  $('chiamateAttacco').addEventListener('keydown',chiama);
  document.querySelectorAll('.tb').forEach(b=>{
    const k=b.dataset.b;
    if(k==='sprint') sprintBtn=b;      // sprint a tocchi: il pulsante resta acceso (classe «scatto») finché lo scatto dura
    function premiTiroRigore(id){
      if(!rigoreDaTirare()||contattoTiroRigore!==null)return false;
      iniziaPressioneRigore();
      contattoTiroRigore=id; touch.btn.shoot=true; b.classList.add('on');
      return true;
    }
    function rilasciaTiroRigore(){
      contattoTiroRigore=null; touch.btn.shoot=false; b.classList.remove('on');
      finisciPressioneRigore();
    }
    if(k==='shoot'){
      b.addEventListener('pointerdown',e=>{
        if(e.pointerType==='touch'||e.button!==0||!premiTiroRigore('p'+e.pointerId))return;
        if(e.isTrusted)b.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      b.addEventListener('pointerup',e=>{
        if(e.pointerType!=='touch'&&contattoTiroRigore==='p'+e.pointerId)rilasciaTiroRigore();
      });
      const cancella=e=>{if(e.pointerType!=='touch'&&contattoTiroRigore==='p'+e.pointerId)resetInput();};
      b.addEventListener('pointercancel',cancella);
      b.addEventListener('lostpointercapture',cancella);
    }
    b.addEventListener('touchstart',e=>{
      if(k==='shoot'&&game.arcade){
        e.preventDefault();
        for(const t of e.changedTouches)if(b.contains(t.target))premiTiroRigore(t.identifier);
        return;
      }
      e.preventDefault();touch.btn[k]=true;b.classList.add('on');
      if(k==='shoot'&&!ditoTiro&&ctrl&&ball.holder===ctrl&&game.state==='play'&&!game.penalty){
        const t=Array.from(e.changedTouches).find(tocco=>b.contains(tocco.target));
        if(t)ditoTiro={id:t.identifier,p:ctrl,possT:game.possT,pulsante:null};
      }
    },{passive:false});
    // Un touch resta sul suo target iniziale anche quando il dito passa sopra
    // un altro tasto. Il pollice della levetta deve poter continuare a mirare.
    function sopraPassa(e){
      if(!ditoTiro)return null;
      const t=Array.from(e.changedTouches).find(tocco=>tocco.identifier===ditoTiro.id);
      if(!t)return null;
      const valido=ctrl===ditoTiro.p&&ball.holder===ctrl&&game.possT===ditoTiro.possT&&
        game.state==='play'&&!game.penalty&&ctrl.charging;
      const pulsante=valido?document.elementFromPoint(t.clientX,t.clientY)?.closest('.tb[data-b="pass"]'):null;
      if(ditoTiro.pulsante!==pulsante){
        if(ditoTiro.pulsante&&!touch.btn.pass)ditoTiro.pulsante.classList.remove('on');
        pulsante?.classList.add('on');ditoTiro.pulsante=pulsante;
      }
      return t;
    }
    if(k==='shoot')b.addEventListener('touchmove',e=>{e.preventDefault();sopraPassa(e);},{passive:false});
    const up=e=>{
      e.preventDefault();
      if(k==='shoot'&&contattoTiroRigore!==null){
        if(Array.from(e.changedTouches).some(t=>t.identifier===contattoTiroRigore))rilasciaTiroRigore();
        return;
      }
      if(k==='shoot'&&ditoTiro){
        if(!sopraPassa(e))return;
        if(ditoTiro.pulsante){
          scaricoTouch={p:ditoTiro.p,possT:ditoTiro.possT,x:touch.x,y:touch.z};
          if(!touch.btn.pass)ditoTiro.pulsante.classList.remove('on');
        }
        ditoTiro=null;
      }
      touch.btn[k]=false;b.classList.remove('on');
    };
    b.addEventListener('touchend',up,{passive:false});
    b.addEventListener('touchcancel',e=>{
      if(e.cancelable)e.preventDefault();
      if(k==='shoot'&&contattoTiroRigore!==null&&!Array.from(e.changedTouches).some(t=>t.identifier===contattoTiroRigore))return;
      resetInput();
    },{passive:false});
  });
  $('tPause').addEventListener('touchstart',e=>{ e.preventDefault(); togglePause(); },{passive:false});
}
// registro degli eventi: mentre è aperto il gioco è fermo e i comandi touch vengono rilasciati (niente pulsanti rimasti premuti)
{
  const apri=e=>{ e.preventDefault(); for(const k in touch.btn) touch.btn[k]=false; touch.x=touch.z=0;
    document.querySelectorAll('.tb.on').forEach(b=>b.classList.remove('on')); apriRegistro(); };
  $('tLog').addEventListener('click',apri); $('tLog').addEventListener('touchstart',apri,{passive:false});
  // cambio consigliato durante il gioco: un tocco e parte (per scegliere: pausa → Cambi)
  const cambi=e=>{ e.preventDefault(); cambioRapido(); };
  $('tCambi').addEventListener('click',cambi); $('tCambi').addEventListener('touchstart',cambi,{passive:false});
  const chiudi=e=>{ e.preventDefault(); chiudiRegistro(); };
  $('regChiudi').addEventListener('click',chiudi); $('regChiudi').addEventListener('touchend',chiudi,{passive:false});
  $('registro').addEventListener('click',e=>{ if(e.target===$('registro')) chiudiRegistro(); });
  if(!document.body.classList.contains('touch')) $('ruotaTesto').textContent='Allarga la finestra per giocare';
}

const schermoCollegato = window.parent && window.parent !== window && window.location?.origin !== 'null'
  ? new URLSearchParams(window.location?.search).get('schermo') : null;
if (schermoCollegato === 'tv' || schermoCollegato === 'telefono') {
  import('./tv/input-gioco.js').then(({collegaInputTV})=>{
    const televisore = schermoCollegato === 'tv';
    comandiTV=collegaInputTV({televisore,locale:primoPad,reset:resetInput,modoComando:passaA,pausa:togglePause,stato:()=>{
      const rimessa=game.rimessaLaterale,effettiva=game.state==='stop'&&rimessa?.battitore&&ball.holder===rimessa.battitore;
      const chiamate=$('chiamateAttacco');
      return {fase:game.state,possesso:(effettiva?rimessa.squadra:game.possTeam)===teams[0],
        rigore:game.arcade?.ruolo||null,palombella:document.body.classList.contains('palomba'),uscitaPortiere:document.body.classList.contains('esce-portiere'),
        rimessa:!!effettiva,contesa:!!game.scattando,
        chiamate:chiamate.hidden?[]:[...chiamate.querySelectorAll('[data-chiamata]')].map(b=>b.querySelector('b')?.textContent||'')};
    }});
  });
}
