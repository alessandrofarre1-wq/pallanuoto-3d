import { presentaReplay, registraDirettaReplay } from '../replay-regia.js';
import { trattieniMondoReplay } from '../replay.js';
import { highlightsAttivi } from '../highlights.js';
import { presentaHighlights } from '../highlights-regia.js';
// ================= RENDER =================
import * as THREE from 'three';
import { HL, clamp } from '../costanti.js';
import { quotaGalleggiamentoVistaPalla, raggioVistaPalla } from './dimensioni-palla.js';
import { updateRig } from './pose.js';
import { presaDellaPalla } from './presa-palla.js';
import { pallaBloccataInSerie } from './due-mani-vista.js';
import { USCITA_PALLA, restaUscita, stradaUscita } from './uscita-palla.js';
import { aggiornaGocce, aggiornaVisibilita, evento } from './acqua-eventi.js';
import { svestiLeggeri, vestiLeggeri } from './dettaglio-giocatori.js';
import { qualitaVisiva } from './qualita.js';
import { animateWater, aggiornaFreccia, aggiornaMirinoRigore, aggiornaOmbreAcqua, ball3d, camera, freccia, mirino, passMark, renderer, ring, scene, shadow, updateFoam } from './scena.js';
import { inp } from '../input.js';
import { allPlayers, ball, ctrl, game, teams } from '../stato.js';
import { humanPassTarget, liberatoDalloSchema } from '../tiri.js';
import { liberoConUomoInPiu } from '../uomo-in-piu-movimento.js';
import { momentoFianco } from '../palla-a-fianco.js';
import { momentoSalto } from '../regole.js';
import { bersaglioBattutaScadenza } from '../battuta-scadenza.js';
import { comparseVisibili,comparsePerReplay } from '../panchina.js';
import { FIANCO, TRAIETTORIE_TIRO as TIRO } from '../taratura.js';
import { prontezzaTiro } from '../tiro-comando.js';
import {aggiornaAmbienteAnimato,arbitroSegnala,preparaPubblico,preparaArbitro,preparaGiuria} from './ambiente-animato.js';
import {aggiornaLimitiGiocatori,stimacostoScena} from './limiti-disegno.js';
import { SCORCIATOIE } from './ossa-mondo.js';
import {inseguiTV} from './inquadratura-arbitro.js';
import { creaRegiaPartita, inquadraPartita, preferenzeCamera } from './visuali-partita.js';
import { liberaFasciaTouch, misuraComandiDiretta } from './fascia-touch.js';
import {aggiornaDettaglioPalla} from './dettaglio-palla.js';
import { statoArcade } from '../rigore-arcade.js';
import { SENZA, TEMPI, adesso } from '../misura.js';
import { collegaVistaRigore } from '../gesto-rigore.js';

collegaVistaRigore(camera,renderer.domElement);
let ultimoPortatore=null, ultimoRaccordo=null, ultimaPresa=null, tempoUltimaPresa=-Infinity;
const rotazionePresa=new THREE.Quaternion(), rotazioneRelativa=new THREE.Quaternion();
const ultimoCentro=new THREE.Vector3(), scartoRilascio=new THREE.Vector3();
const latoSciarpa=new THREE.Vector3();
let fineUscitaSciarpa=null;
// v2.74: strada entro cui la palla disegnata si unisce a quella vera, e quel che resta della distanza se viene toccata prima
const uscita={strada:0,fine:null,spegni:0,resta:new THREE.Vector3()};
export const RACCORDO_PRESA=0.12;      // secondi in cui la palla disegnata arriva nella mano dopo la presa (v0.56)
export const camPos=new THREE.Vector3(0,10.5,16), camLook=new THREE.Vector3(), _cv=new THREE.Vector3();
export let prevBY=quotaGalleggiamentoVistaPalla;
const regiaPartita=creaRegiaPartita();
const raccordoTV={tipo:null,peso:0,fov:0,pos:new THREE.Vector3(),look:new THREE.Vector3()};
let camLargo=0,mostraArbitro=0,vistaArcade=false,ultimaVisuale='tv';
// inquadratura del rigore arcade: dietro il tiratore (distanza dalla porta, altezza, spostamento dal lato del braccio), punto guardato e
// apertura verticale in gradi (in verticale quasi doppia)
// (testa e braccio del tiratore in basso, porta al centro; v1.18)
const RIGORE_VISTA={ distanza:9.2, altezza:1.23, lato:0.55, guarda:-.12, fov:26, resta:.6 };
const codaRigore={gx:0,s:null,resta:0};
const _wv=new THREE.Vector3(), _wq=new THREE.Quaternion();
const ORO_PREPARA=new THREE.Color(0xb98e36), ORO_PRONTO=new THREE.Color(0xffe49a);
const TOUCH='ontouchstart' in window || navigator.maxTouchPoints>0 || window.matchMedia?.('(any-pointer: coarse)').matches;
const fasciaTouch=TOUCH?misuraComandiDiretta():null;
const spazioTouch={arretra:0,abbassa:0};
// Il replay applica camera e pose prima di invocare questa callback, anche
// nel primo fotogramma. Il budget va calcolato sulla scena che verrà disegnata.
function disegnaScena(){ const t0=adesso(); try{ disegnaDavvero(); } finally{ TEMPI.disegno+=adesso()-t0; } }      // v2.93: il tempo del disegno, per il contatore
// v2.96: nei replay, negli highlights e nell'esultanza i giocatori si disegnano sempre con il modello completo
let definizioneAlta=false;
function disegnaDavvero(){
  // v1.15: nelle partite simulate senza immagine (window.__pallanuoto.senzaDisegno, come senzaCorpi) si salta la preparazione che
  // serve solo al disegno: dettaglio di palla e arbitro, limiti dei giocatori e budget del pubblico (stimacostoScena), il 60% del
  // tempo di una partita simulata. Il gioco non la legge: stessi risultati, fotogramma per fotogramma.
  if(window.__pallanuoto?.senzaDisegno){ renderer.render(scene,camera); return; }
  // Le pose, la fisica e i replay hanno già ricevuto il passo corrente.
  // Un menu fermo deve poter pubblicare anche il suo unico fotogramma.
  const altezza=renderer.domElement.clientHeight||innerHeight;
  aggiornaDettaglioPalla(ball3d,camera,altezza);
  preparaArbitro(camera,altezza);
  preparaGiuria(camera,altezza);
  // v3.00: la scena si aggiorna qui una volta, per i limiti dei giocatori e per il conto del pubblico (prima ogni corpo da sé e poi tutta la
  // scena, con gli stessi numeri). Fra qui e il conto non si muove nessun oggetto: i limiti scrivono sfere, le ombre le loro copie
  if(SCORCIATOIE) scene.updateMatrixWorld();
  aggiornaLimitiGiocatori(allPlayers,comparsePerReplay,SCORCIATOIE?scene:null);
  aggiornaOmbreAcqua(allPlayers,comparsePerReplay,camera);
  preparaPubblico(camera,altezza,stimacostoScena(scene,camera,{altezzaCSS:altezza,aggiornata:SCORCIATOIE}));
  ridisegna();
}
// v2.99: il conto del pubblico da solo. La prova dei tempi lo rifà quando prova un altro livello di grafica o un'altra inquadratura
export function preparaTribune(){
  const altezza=renderer.domElement.clientHeight||innerHeight;
  preparaPubblico(camera,altezza,stimacostoScena(scene,camera,{altezzaCSS:altezza}));
}
// v2.96: chi è piccolo sullo schermo si disegna con il modello leggero, messo solo per il disegno e tolto subito dopo (dettaglio-giocatori.js)
export function ridisegna(){
  const scelti=vestiLeggeri(allPlayers,comparsePerReplay,camera,renderer.domElement.clientHeight||innerHeight,definizioneAlta,qualitaVisiva.livello==='alta');
  try{ renderer.render(scene,camera); } finally{ svestiLeggeri(); }
  return scelti;      // v2.98: quanti leggeri, lontani e pieni in questa immagine (lo legge la prova dei tempi)
}
export function render(dt,now){
  definizioneAlta=false;
  if(trattieniMondoReplay()){
    renderer.info.reset();
    definizioneAlta=true;
    if(presentaReplay(disegnaScena,now)) return;
    definizioneAlta=false;
  }
  if(highlightsAttivi()){
    renderer.info.reset();
    definizioneAlta=true;
    if(presentaHighlights(disegnaScena)) return;
    definizioneAlta=false;
  }
  const t=now*0.001;
  aggiornaAmbienteAnimato(dt);
  animateWater(t);
  const tPose=adesso();
  for(const p of allPlayers){
    // v1.76: nelle sfide chi non serve non è in acqua (sfide.js). Un ultimo passaggio spegne anche il bordo d'acqua attorno al corpo.
    const primaCera=p.mesh.g.visible; p.mesh.g.visible=!p.assente;
    if(!p.assente||primaCera) updateRig(p,dt,t);
  }
  for(const c of comparseVisibili()) updateRig(c,dt,t);      // chi entra o esce con un cambio
  TEMPI.pose+=adesso()-tPose;      // v2.93: il tempo delle pose, per il contatore
  if(SENZA.corpi) for(const p of allPlayers) p.mesh.g.visible=false;      // v2.93, ?senza=corpi: solo per misurare quanto pesano i corpi sulla scheda grafica
  // palla
  const h=ball.holder; let by;
  if(ball.state==='held'&&h&&h.ballW){ const w=h.ballVistaW||h.ballW; by=h.rigoreV?w[1]:Math.max(quotaGalleggiamentoVistaPalla,w[1]); ball3d.position.set(w[0],by,w[2]);      // nel rigore la mano sta sopra la palla e la preme un po' sott'acqua
    // presa (v0.56): la palla disegnata non salta nella mano, ci arriva in RACCORDO_PRESA secondi da dove l'ha presa
    const rp=ball.raccordoPresa, u=rp?(game.time-rp.t+(rp.pausa||0))/RACCORDO_PRESA:1;
    if(rp&&u>=0&&u<1){ const k=1-u*u*(3-2*u); ball3d.position.x+=(rp.x-ball3d.position.x)*k; ball3d.position.y+=(rp.y-ball3d.position.y)*k; ball3d.position.z+=(rp.z-ball3d.position.z)*k; by=ball3d.position.y; }
    else if(rp) ball.raccordoPresa=null;
    // Piccola autobattuta nel palmo prima di riprendere il nuoto: solo
    // disegno, nessun teletrasporto della palla fisica o nuovo oggetto.
    const autoU=(game.time-(h.autoBattutaT??-99))/.34;
    const palleggio=game.rimessaLaterale?.fase==='autobattuta'?game.rimessaLaterale.palleggio:autoU;
    if(palleggio>=0&&palleggio<1){ball3d.position.y+=.14*4*palleggio*(1-palleggio);by=ball3d.position.y;}
  }
  else { const m=pallaBloccataInSerie(); if(m)ball3d.position.fromArray(m);else ball3d.position.set(ball.x,ball.y,ball.z); by=ball3d.position.y; }      // v2.31: nella serie resta fra le mani di chi l'ha bloccata
  // Durante la restituzione il tempo di gara è fermo. Lo scarto fra il
  // palmo disegnato e l’origine della traiettoria si spegne sul tempo di volo.
  const ripresa=game.rimessaLaterale;
  if(ripresa?.tipo==='scadenza'&&ripresa.portatore&&ripresa.fase==='recupera'&&ripresa.attesa<.20){
    if(ultimoRaccordo!==ripresa){
      ultimoRaccordo=ripresa;
      if(ultimoPortatore===ripresa.portatore)scartoRilascio.set(-ball.x,-ball.y,-ball.z).add(ultimoCentro);
      else scartoRilascio.set(0,0,0);
    }
    const u=ripresa.attesa/.20;
    ball3d.position.addScaledVector(scartoRilascio,1-u*u*(3-2*u));by=ball3d.position.y;
  }
  if(ripresa?.tipo==='controfallo'&&ripresa.fase==='volo'&&ripresa.lancio.t<.10){
    const l=ripresa.lancio;
    if(ultimoRaccordo!==l){
      ultimoRaccordo=l;
      if(ultimoPortatore===ripresa.origine)scartoRilascio.set(-l.a.x,-l.a.y,-l.a.z).add(ultimoCentro);
      else scartoRilascio.set(0,0,0);
    }
    const u=l.t/.10;
    ball3d.position.addScaledVector(scartoRilascio,1-u*u*(3-2*u));by=ball3d.position.y;
  }
  const raccordo=ball.raccordoVista;
  const sciarpa=raccordo?.origine&&ball.shooter?.act?.kind==='sciarpa';
  if(sciarpa&&(ball.kind!=='shot'||ball.toccoDifesa||ball.spruzzo||ball.skipped))fineUscitaSciarpa=raccordo;
  const tocco=ball.toccoDifesa||ball.toccoPortiere||ball.skipped, inUscita=ball.state==='flight'&&raccordo&&(sciarpa?fineUscitaSciarpa!==raccordo:uscita.fine!==raccordo&&!tocco);
  if(inUscita){
    if(ultimoRaccordo!==raccordo){
      ultimoRaccordo=raccordo;
      if(ultimoPortatore===ball.shooter&&game.time>=tempoUltimaPresa&&game.time-tempoUltimaPresa<.12&&raccordo.origine){
        scartoRilascio.fromArray(raccordo.origine).negate().add(ultimoCentro);
      }else scartoRilascio.set(raccordo.x,raccordo.y,raccordo.z);
      if(sciarpa)latoSciarpa.set(-ball.shooter.fz,0,ball.shooter.fx).normalize();
      else uscita.strada=stradaUscita(ball,raccordo.origine);
    }
    let u=0,spostamentoLaterale=0;
    if(sciarpa){
      // La sciarpa esce accanto alla spalla opposta. Prima avanza oltre la
      // sagoma, poi converge sulla diagonale del tiro. Misure in metri.
      const dx=ball.x-raccordo.origine[0],dz=ball.z-raccordo.origine[2];
      const avanzamento=Math.max(Math.abs(dx*latoSciarpa.z-dz*latoSciarpa.x),.5*Math.hypot(dx,dz));
      u=clamp((avanzamento-.42)/.88,0,1);
      const versoTesta=ball.shooter.mano==='S'?-1:1;
      spostamentoLaterale=versoTesta*Math.max(0,versoTesta*(dx*latoSciarpa.x+dz*latoSciarpa.z));
      if(u===1)fineUscitaSciarpa=raccordo;
    }
    // v2.74: la palla disegnata si unisce a quella vera lungo il volo, non in 0,08 s (uscita-palla.js)
    const k=sciarpa?1-u*u*(3-2*u):restaUscita(Math.hypot(ball.x-raccordo.origine[0],ball.z-raccordo.origine[2]),uscita.strada);
    if(!sciarpa){uscita.resta.copy(scartoRilascio).multiplyScalar(k);uscita.spegni=1;if(k===0)uscita.fine=raccordo;}
    ball3d.position.addScaledVector(scartoRilascio,k);
    if(sciarpa)ball3d.position.addScaledVector(latoSciarpa,-spostamentoLaterale*k);
    by=ball3d.position.y;
  }
  // Toccata o presa prima di unirsi alla strada vera (muro, intercetto): quel che manca si chiude in un attimo.
  if(!inUscita&&uscita.spegni>0){
    uscita.fine=raccordo;uscita.spegni=Math.max(0,uscita.spegni-dt/USCITA_PALLA.spegni);
    ball3d.position.addScaledVector(uscita.resta,uscita.spegni);by=ball3d.position.y;
  }
  // Sul tiro di prima la presa può essere ancora in raccordo. Il volo
  // parte dal centro già mostrato, anche quando il polso si trova più in alto.
  ultimoPortatore=ball.state==='held'?h:null;
  if(ultimoPortatore){ultimoCentro.copy(ball3d.position);tempoUltimaPresa=game.time;}
  // palla che tocca l'acqua: evento «palla» (gocce e schiuma in proporzione all'impatto; radente = spruzzo allungato in avanti)
  if(ball.spruzzo){ const S=ball.spruzzo; ball.spruzzo=null; evento('palla',ball.x,0,ball.z,clamp(S.forza/16,0.15,1),ball.vx,ball.vz,!!S.schizzo); }
  prevBY=by;
  aggiornaVisibilita(); updateFoam(dt); aggiornaGocce(dt);
  // rotazione: in aria quella data dal tiro (e dagli urti); in acqua la palla rotola nella direzione in cui scivola; in mano gira poco
  const presa=presaDellaPalla(ultimoPortatore,ball3d.position);
  if(presa){
    presa.getWorldQuaternion(rotazionePresa);
    if(presa!==ultimaPresa)rotazioneRelativa.copy(rotazionePresa).invert().multiply(ball3d.quaternion);
    ball3d.quaternion.copy(rotazionePresa).multiply(rotazioneRelativa);
  }
  ultimaPresa=presa;
  if(ball.state==='held') _wv.set(0,0,0);
  else if(ball.y<raggioVistaPalla) _wv.set(ball.vz,0,-ball.vx).multiplyScalar(4);
  else _wv.set(ball.wx||0,ball.wy||0,ball.wz||0);
  const wl=_wv.length();
  if(wl>0.01){ _wq.setFromAxisAngle(_wv.divideScalar(wl),wl*dt); ball3d.quaternion.premultiply(_wq); }
  shadow.position.set(ball3d.position.x,0.015,ball3d.position.z);
  shadow.visible=ball3d.position.y>raggioVistaPalla+0.15;
  const altezzaPalla=clamp(ball3d.position.y-raggioVistaPalla,0,2);
  shadow.scale.setScalar(1+altezzaPalla*.22);
  shadow.material.opacity=.35-altezzaPalla*.075;
  // Preparazione del tiro: lo stesso anello sul pelo dell'acqua si schiarisce
  // fino al pronto e resta stabile mentre si tiene premuto, anche durante le finte.
  const AR=statoArcade(), arcade=!!AR&&(AR.fase==='mira'||(AR.fase==='volo'&&ball.kind==='shot'));
  // v2.29: dopo la parata, il gol o il palo la camera resta un attimo sulla porta, prima di tornare in campo
  if(arcade)Object.assign(codaRigore,{gx:AR.gx,s:AR.s,resta:RIGORE_VISTA.resta});
  else codaRigore.resta=game.state==='menu'||game.state==='countdown'?0:Math.max(0,codaRigore.resta-dt);
  const prepara=!arcade&&!!(ctrl&&ctrl.team.human&&!ctrl.excluded&&ball.holder===ctrl&&ctrl.charging&&game.state==='play');
  const prontezza=prepara?prontezzaTiro(ctrl):0;
  ring.visible=prepara;
  ring.material.color.lerpColors(ORO_PREPARA,ORO_PRONTO,prontezza);
  ring.scale.setScalar(1+0.1*prontezza);
  if(prepara) ring.position.set(ctrl.x,0.055,ctrl.z);
  freccia.visible=!!ctrl&&ctrl.team.human&&!game.autoplay&&!ctrl.excluded&&game.state!=='menu'&&!arcade&&!codaRigore.resta;
  if(freccia.visible) ctrl.mesh.spr.getWorldPosition(freccia.position);
  // mirino: mentre il giocatore controllato carica o esegue un tiro, mostra il punto della porta a cui mira
  mirino.visible=false;
  if(!arcade&&ctrl&&ball.holder===ctrl&&!ctrl.isGK&&game.state==='play'&&(ctrl.charging||(ctrl.act&&!ctrl.act.done&&ctrl.act.kind!=='pass'&&ctrl.act.kind!=='fake'))){
    const gk=teams[1-ctrl.team.idx].players[0];
    const potenza=ctrl.charging?prontezzaTiro(ctrl):(ctrl.act?.potenza||0);
    const tipo=ctrl.charging?'shot':ctrl.act?.kind||'shot',forte=game.penalty!==ctrl&&potenza>=TIRO.forteDa&&!['lob','polso','torsione','schizzo','colonnello'].includes(tipo);
    const az=Math.abs(inp.z)>0.3 ? clamp(inp.z*1.28,-1.28,1.28) : -Math.sign(gk.z||1)*(forte?TIRO.quadrellaZ+TIRO.quadrellaLarghezza/2:1.04);
    const ay=tipo==='lob'?0.55:forte?TIRO.quadrellaY+TIRO.quadrellaAltezza/2:0.425;
    mirino.visible=true; mirino.position.set(HL*ctrl.team.dir,ay,az);
    const s=0.95-0.3*prontezzaTiro(ctrl); mirino.scale.set(s,s,1);      // si stringe mentre il tiro si prepara
  }
  // indicatore del compagno a cui passeresti
  passMark.visible=false;
  if(ctrl&&ball.holder===ctrl&&!arcade){
    let m=null;
    if(game.state==='play')m=humanPassTarget(ctrl,inp.x,inp.z,{camera});
    else if(game.state==='stop'&&ripresa?.tipo==='scadenza'&&ripresa.battitore===ctrl&&ctrl.team.human&&!game.autoplay){
      if(ripresa.fase==='pronta')m=bersaglioBattutaScadenza(ctrl);
      else if(ripresa.fase==='passaggio')m=ripresa.destinatario;
    }
    if(m){
      // v1.65: anello oro, più grande e che pulsa, sul compagno appena liberato dallo schema: è il momento di passare
      const libero=game.state==='play'&&(m===liberatoDalloSchema(ctrl)||liberoConUomoInPiu(ctrl,m));      // v1.77: anche con l'uomo in più
      passMark.visible=true; passMark.position.set(m.x,0.03,m.z);
      passMark.material.color.setHex(libero?0xfacc15:0xffffff); passMark.material.opacity=libero?1:0.6;
      passMark.scale.setScalar(libero?1.45+Math.sin(game.time*9)*0.12:1);
    }
  }
  // v1.76: anello oro sulla palla di chi nuota al fianco del giocatore comandato, nel momento in cui il suo braccio è indietro
  // v2.58: e, dopo due tocchi di CONTRASTA, quando il terzo ruba la palla
  else if(ctrl?.team.human&&!game.autoplay&&(momentoFianco(ctrl,ball.holder)||momentoSalto(ctrl,ball.holder))){
    const c=ball.holder, P=(c.oriz||0)<=.5&&(c.ballVistaW||c.ballW); passMark.visible=true; passMark.position.set(P?P[0]:c.x+c.fx*FIANCO.palla,0.05,P?P[2]:c.z+c.fz*FIANCO.palla);
    passMark.material.color.setHex(0xfacc15); passMark.material.opacity=1; passMark.scale.setScalar(.9);
  }
  applicaCamera(dt,arcade||codaRigore.resta>0,arcade?AR:codaRigore);
  // v2.29: chi para vede il cerchio dal fischio all'esito, con il colore del momento in cui è partito; chi tira fino alla frustata
  const scegli=arcade&&game.state==='play'&&(AR.ruolo==='parata'?AR.inizio:AR.fase==='mira'&&!AR.s.act);
  aggiornaMirinoRigore(scegli?AR:null);
  if(freccia.visible) aggiornaFreccia(ctrl.stamina);
  renderer.info.reset();
  definizioneAlta=true;      // v2.96: il primo piano dell'esultanza si disegna con tutti i modelli completi
  if(!presentaReplay(disegnaScena,now)){
    definizioneAlta=false;
    const omessoInDiretta=disegnaScena()===false;
    registraDirettaReplay(dt,now,omessoInDiretta||renderer.info.render.calls>0||!!window.__pallanuoto?.replay?.forzaRegistrazione);
  }
}

function applicaCamera(dt,arcade,AR,stato=game){
  const visuale=stato.state==='menu'?'tv':preferenzeCamera.visuale;
  // Mantiene pronto il ritorno alla TV anche durante il mirino del rigore.
  const ripartenza=stato.state==='menu'?0:clamp(1-Math.abs(ball.x)/6,0,1);
  camLargo+=(ripartenza-camLargo)*Math.min(1,dt*(ripartenza>camLargo?1.6:0.9));
  mostraArbitro+=(Number(arbitroSegnala()&&stato.state!=='menu')-mostraArbitro)*Math.min(1,dt*2.5);

  const piccolo=Math.min(innerWidth,innerHeight)<520;
  const comandi=fasciaTouch&&(innerHeight<520||document.body.classList.contains('touch-tablet'));
  const quadro=inquadraPartita(regiaPartita,visuale,{game:stato,ball,teams,aspect:camera.aspect,dt,altezza:innerHeight,
    ...(comandi&&fasciaTouch.fondoTV>0?{alto:fasciaTouch.altoTV,basso:fasciaTouch.fondoTV}:{})});

  // L'utente sceglie la visuale dal menu. Il rigore mantiene la camera del ruolo fino all’esito.
  const taglio=vistaArcade!==arcade||ultimaVisuale!==visuale;
  ultimaVisuale=visuale;
  vistaArcade=arcade;
  let fovVoluta,kFov;
  if(arcade){
    const d=AR.s.team.dir, lato=AR.s.mano==='S'?-1:1;
    // La stessa vista dalla spalla di chi tira vale anche per chi difende:
    // il punto scelto resta nello stesso posto sullo schermo fino all’esito.
    camPos.set(AR.gx-d*RIGORE_VISTA.distanza,RIGORE_VISTA.altezza,-d*lato*RIGORE_VISTA.lato);
    camLook.set(AR.gx,RIGORE_VISTA.guarda,0);
    fovVoluta=Math.max(RIGORE_VISTA.fov,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI/10)/camera.aspect)));
    kFov=1;
  } else {
    const q=quadro||inseguiTV(ball,{portrait:camera.aspect<1,piccolo,touch:TOUCH,
      scatto:stato.scattando||stato.state==='countdown',apertura:camLargo,segnale:mostraArbitro});
    // v1.64: il quadro della TV è già ammorbidito. Il secondo raccordo serve solo quando cambia chi lo calcola (uscita dal
    // rigore, verticale): lo scarto di quel momento si riassorbe, poi la camera è esattamente dove la vuole la regia. Prima restava
    // sempre acceso e la teneva in ritardo di un terzo di secondo.
    const tipo=visuale==='tv'?(quadro?'ferma':'insegue'):visuale;
    if(taglio || stato.state==='countdown')raccordoTV.peso=0;
    else if(tipo!==raccordoTV.tipo){
      raccordoTV.peso=1;raccordoTV.pos.copy(camPos).sub(_cv.fromArray(q.pos));raccordoTV.look.copy(camLook).sub(_cv.fromArray(q.look));raccordoTV.fov=camera.fov-q.fov;
    }
    raccordoTV.tipo=tipo;
    raccordoTV.peso=raccordoTV.peso<.002?0:raccordoTV.peso*Math.exp(-dt*3);
    camPos.fromArray(q.pos).addScaledVector(raccordoTV.pos,raccordoTV.peso);camLook.fromArray(q.look).addScaledVector(raccordoTV.look,raccordoTV.peso);
    fovVoluta=q.fov+raccordoTV.fov*raccordoTV.peso;kFov=1;
  }
  const fov=camera.fov+(fovVoluta-camera.fov)*kFov;
  if(Math.abs(fov-camera.fov)>1e-5){camera.fov=fov;camera.updateProjectionMatrix();}
  camera.position.copy(camPos); camera.lookAt(camLook);
  // v1.59: la TV ferma ha già il posto per i comandi nella sua inquadratura; solo la Regia dinamica si adatta alla fascia dei pollici.
  if(comandi&&camera.aspect>1&&!arcade&&!stato.scattando&&
      stato.state!=='menu'&&stato.state!=='countdown'&&(stato.possTeam||stato.rimessaLaterale)&&visuale==='regia'){
    liberaFasciaTouch(camera,stato,ball,fasciaTouch,spazioTouch,dt,Math.cos(regiaPartita.angolo)**2);
  }else spazioTouch.arretra=spazioTouch.abbassa=0;
  const V=window.__pallanuoto&&window.__pallanuoto.vista;
  if(V){ camera.position.set(V.pos[0],V.pos[1],V.pos[2]); camera.lookAt(V.look[0],V.look[1],V.look[2]); if(V.fov&&camera.fov!==V.fov){ camera.fov=V.fov; camera.updateProjectionMatrix(); } }
  camera.updateMatrixWorld();
}

// La camera del conto alla rovescia è già calcolata dalla regia della partita,
// con l'angolo scelto dal giocatore e i margini effettivi dei comandi touch.
const posaPrimaContesa = new THREE.Object3D();
const anteprimaContesa = Object.assign(Object.create(game), {state:'countdown'});
export function raccordaCameraContesa(peso,dt){
  if(peso<=0)return;
  posaPrimaContesa.position.copy(camera.position);
  posaPrimaContesa.quaternion.copy(camera.quaternion);
  const focale=camera.fov;
  applicaCamera(dt,false,null,anteprimaContesa);
  camera.position.lerp(posaPrimaContesa.position,1-peso);
  camera.quaternion.slerp(posaPrimaContesa.quaternion,1-peso);
  camera.fov=focale+(camera.fov-focale)*peso;
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
