import * as replay from './replay.js';
import { aggiornaScenaSonora, sospendiScenaSonora } from './audio.js';
import { collegaVoceIntervallo } from './telecronaca/voce-intervallo.js';
import { installaTelecronaca } from './telecronaca/avvio.js';
import './telecronaca/stile.css';
import './pregara.css';
import { aggiornaPregara, chiudiPregara, collegaPregara, pregaraAttivo, sospendiPregara, statoPregara } from './pregara.js';
import { diagnosticaReplay } from './grafica/replay.js';
import { chiudiPresentazioneReplay } from './replay-regia.js';
import { avanzaHighlights, chiudiHighlights, elencoHighlights, highlightsAttivi, highlightsInCorso, osservaHighlights, richiediHighlights, trattieniMondoHighlights } from './highlights.js';
// Punto d'ingresso: carica i moduli nell'ordine giusto e fa girare il ciclo di gioco
import { movePlayer } from './fisica.js';
import { giroCompiuto, pianoAttacco, penalitaRitorno } from './ritmo-attacco.js';
import { MIRA_PASSAGGIO, bestPassTarget, doPass, doShoot, humanPassTarget, passLaneRisk, shotKind, startAct } from './tiri.js';
import { LISTA, convocati as convocatiRose, listaPartita, liste as listeRose, ratingLista, ratingSquadra, rosa as rosaPartita, roseTornei, tutti as tuttiRose, valoriMotore } from './dati/rose.js';
import { FINTA_FIRMA, FINTE, firmaFinta, stileFinta, versoFinta } from './finte.js';
import { colora, vesti } from './giocatori.js';
import { atlanteCostumi, costumiPronti, profiloCostume } from './grafica/costumi.js';
import { aggiornaSchemi, aiCarrier, aiTarget, aiPass, aiShoot, attackTarget, inSuperiorita, provaTimeoutFinale, intensitaContrastoFinale, startCut, destinatarioBlocco, gkTarget, markTarget, paloUomo, schemiUomo } from './ia.js';
import * as UOMO from './uomo-in-piu.js';
import { applicaSchema, copiaSchema, numeroPosizione, validaSchema } from './schemi.js';
import { squadreStat, stat as statPartita, azioneAperta, ultimaAzioneChiusa } from './statistiche.js';
import { CONTRO, contropiede, riceventeApertura, uomoDi } from './ia.js';
import { simulazione, simultanea } from './lotta.js';
import { boaFrontePorta, difensoreCentro, leggiCentro } from './centroboa.js';
import { centroAttacco, osservaCentroAttacco, postoAttacco } from './entrate.js';
import { PALOMBELLA, SPECIALI, occasioneControfuga, occasionePalombella, portiereFuori, sceltaTiroArea } from './controfuga.js';
import { controllaInterferenza, ARBITRI } from './regole.js';
import './stile.css';
import './menu-regole.css';      // v1.81: misure uguali per i tasti e i testi di tutti i menu, dopo stile.css
import './grafica/scena.js';
import './giocatori.js';
import './hud.js';
import * as input from './input.js';
import { braccioMuro, paloCoperto } from './muro.js';
import { PANCHINA, chiediCambio, comparseVisibili, momentoUtile, suggerimento, zonaCambi } from './panchina.js';
import './menu.js';
import { SPEED, PERIOD_LEN, HL, HW } from './costanti.js';
import { preparaTribune, render, ridisegna } from './grafica/render.js';
import { reazioneAllaParata } from './grafica/espressioni.js';
import { ball3d, camera, contatti, dpr, PZ, renderer, scene, schiuma, setDpr } from './grafica/scena.js';
import { impiantoAttuale, impostaImpianto } from './grafica/impianti.js';
import { LIMITI, gocceAttive, gocceMesh } from './grafica/acqua-eventi.js';
import { creaCampagna, continuaTorneo, esportaSalvataggi, imposta, scegliSquadre, togglePause } from './menu.js';
import { modelloPronto, provaPrimaDiDisegnare } from './grafica/corpo.js';
import { PELLE_SCHEDA } from './grafica/pelle-atleta.js';
import { provaPelle } from './grafica/pelle-prova.js';
import { tickFps, updateHUD } from './hud.js';
import { MISURA, SENZA, TEMPI, adesso } from './misura.js';
import { passoProva, statoProva } from './prova-tempi.js';
import { aggiornaDiagnosi } from './diagnosi.js';
import * as cronaca from './cronaca.js';
import { diagnosi, passoPalla, velocitaDiLancio } from './palla.js';
import { aggiornaPannelloFisica } from './fisica-palla/pannello.js';
import { update } from './partita.js';
import { callPlay, cornerThrow, exclude, foul, giveBall, goalScored, kickoff, penalty, setupPenalty, tackle, timeout } from './regole.js';
import { allPlayers, ball, ctrl, fight, game, setCtrl, teams } from './stato.js';
import {ambientePronto,diagnosiAmbiente,preparaAmbienteAnimato} from './grafica/ambiente-animato.js';

import { qualitaVisiva } from './grafica/qualita.js';
import { raggioAnello, statoArcade } from './rigore-arcade.js';
import { RIGORE_ARCADE } from './taratura.js';
preparaAmbienteAnimato(scene,PZ).catch(e=>console.error('Ambiente animato',e));
let last=performance.now(), hudT=1;
// tornando da un'altra app i primi fotogrammi sono lunghi: non devono contare come "dispositivo lento"
// uscendo dall'app (o cambiando scheda) a partita in corso il gioco va in pausa: al ritorno si riprende dal menu
document.addEventListener('visibilitychange',()=>{ qualitaVisiva.reset(); last=performance.now();
  if(document.hidden){ sospendiPregara(); replay.interrompiReplay(); chiudiPresentazioneReplay(); }
  if(document.hidden && ['play','stop','countdown'].includes(game.state)){ cronaca.chiudiRegistro(); togglePause(); } });
// il gioco è solo in orizzontale: in verticale resta fermo sotto la schermata "Ruota il dispositivo" (stile.css) e riparte da
// solo appena si gira il telefono
// (il menu invece si usa anche in verticale: lì si continua a disegnare la piscina dietro il menu)
const verticale=()=>innerHeight>innerWidth, menuEl=document.getElementById('menu');
// v1.52: il menu ha un fondo opaco; nella home e nella pausa la piscina dietro si disegna solo all'apertura e quando cambiano qualità,
// risoluzione, piscina o misure dello schermo. Ridisegnarla a ogni fotogramma non si vedeva e sul telefono rubava tempo allo
// scorrimento delle schermate.
let firmaDietroMenu='';
document.addEventListener('visibilitychange',()=>{if(document.hidden)sospendiScenaSonora();});
window.addEventListener('pagehide',sospendiScenaSonora);
const provaCose={ renderer, ridisegna, giocatori:allPlayers, stato:game, massimo:qualitaVisiva.massimo, qualita:()=>dpr,
  livelloOra:()=>qualitaVisiva.livello, livello:l=>qualitaVisiva.prova(l), tribune:preparaTribune,
  nota:()=>`visuale ${document.querySelector('[data-visuale].on')?.dataset.visuale||'tv'} · piscina ${impiantoAttuale()} · grafica ${qualitaVisiva.livello}` };
function loop(now){
  const frameMs=now-last;
  const raw=MISURA?1/60:Math.min(0.1,frameMs/1000); last=now;      // v2.93: nella misura ogni immagine è un sessantesimo di secondo di gioco, come nelle prove
  const inPartita=menuEl.style.display==='none'||!!replay.statoReplay()||highlightsAttivi();
  document.body.classList.toggle('gioco',inPartita);
  if(pregaraAttivo()){
    if(document.hidden||verticale()){
      sospendiScenaSonora(); sospendiPregara();
    }else{
      aggiornaScenaSonora('pregara',impiantoAttuale(),ball,camera.matrixWorld.elements);
      aggiornaPregara(raw);
    }
    requestAnimationFrame(loop); return;
  }
  if(verticale()&&inPartita){ sospendiScenaSonora(); replay.interrompiReplay(); chiudiHighlights(); chiudiPresentazioneReplay(); qualitaVisiva.reset(); requestAnimationFrame(loop); return; }
  // v2.98, ?prova: a un'immagine fissa della partita di misura il gioco si ferma e la prova dei tempi ridisegna quella scena (prova-tempi.js);
  // v2.99: poi la partita riparte e la prova la segue un minuto alla volta
  if(passoProva(frameMs,provaCose)){ requestAnimationFrame(loop); return; }
  // v1.56: la partita corre a SPEED; dal gol alla fine del replay (esultanza, moviola, panchina) il tempo resta quello vero.
  // window.__ritmo serve solo alle prove che contano i fotogrammi a passi di 1/60 di secondo di gioco.
  const faseReplay=replay.osservaReplay()?.fase;
  const inDiretta=inPartita&&!highlightsAttivi()&&faseReplay!=='replay'&&
    (game.state==='play'||game.state==='countdown'||game.state==='stop');
  aggiornaScenaSonora(game.state==='over'?'over':inDiretta&&game.state,impiantoAttuale(),ball,camera.matrixWorld.elements);
  const ritmo=faseReplay?1:(window.__ritmo??SPEED);
  replay.avanzaTempoReplay(raw*ritmo);
  const saltati=replay.eseguiSaltoReplay(update);
  if(saltati){ input.resetInput(); cronaca.tick(saltati); }
  avanzaHighlights(raw,!!replay.statoReplay());      // v1.59: azioni migliori a fine tempo, al tempo vero
  const dt=raw*ritmo;
  // un aggiornamento per fotogramma (suddiviso solo se il fotogramma è lungo): movimento continuo, senza scatti. Si conta sul tempo
  // vero: a 60 fotogrammi al secondo resta un solo aggiornamento anche con il ritmo più alto, senza lavoro in più per il telefono
  const n=Math.max(1,Math.ceil(raw/0.02)), tPartita=adesso();
  try{
    if(replay.trattieniMondoReplay()||trattieniMondoHighlights()) input.pollInput();
    else for(let i=0;i<n;i++) update(dt/n);
  }catch(e){ console.error(e); }
  TEMPI.partita+=adesso()-tPartita;
  aggiornaPannelloFisica(raw);
  const visibile = !document.hidden;
  const presentazione = game.state !== 'play' && (!!replay.osservaReplay()||highlightsAttivi());
  const campiona = visibile && inPartita && !presentazione && ['play','stop','countdown'].includes(game.state);
  const giocoFermo = visibile && !presentazione && game.state !== 'play';
  const nuovoDpr = qualitaVisiva.aggiorna(frameMs, campiona, dpr, giocoFermo);
  if(nuovoDpr!==dpr){ setDpr(nuovoDpr); renderer.setPixelRatio(dpr); }
  cronaca.tick(raw);      // le notifiche si leggono in secondi veri
  // con la regia del gol ancora a schermo si disegna: è render a chiuderla quando si apre la pausa
  // (menu davvero a schermo: le prove che lo nascondono con uno stile continuano a disegnare)
  const dietroMenu=!inPartita&&(game.state==='menu'||game.state==='paused')&&!document.body.classList.contains('replay')&&menuEl.getClientRects().length>0;
  const firma=dietroMenu?`${qualitaVisiva.livello}|${dpr}|${impiantoAttuale()}|${innerWidth}x${innerHeight}`:'';
  if(!dietroMenu||firma!==firmaDietroMenu) render(dt,now);
  firmaDietroMenu=firma;
  aggiornaDiagnosi(raw);
  // Le notifiche evitano porte e palla usando la camera del fotogramma corrente.
  hudT+=raw; if(hudT>0.05){ hudT=0; updateHUD(); }
  tickFps(now);
  requestAnimationFrame(loop);
}
// v2.91: la pelle dei giocatori si prova sulla scheda grafica di questo dispositivo prima di disegnarli (pelle-prova.js); ?pelle=semplice la spegne
provaPrimaDiDisegnare(corpo=>provaPelle(renderer,corpo,SENZA.pelle?'semplice':new URLSearchParams(location.search).get('pelle')||''));      // v2.93: ?senza=pelle
// accesso per le verifiche automatiche (tests/verifica.mjs) e per il debug dalla console
// "vista" permette alla verifica di mettere la telecamera dove vuole (primi piani): { pos:[x,y,z], look:[x,y,z], fov };
// "senzaCorpi" ferma l'animazione degli scheletri (serve solo ad accelerare le partite simulate)
// "senzaDisegno" salta la preparazione del disegno (dettaglio, limiti, pubblico) quando nessuna immagine viene disegnata (v1.15, idem)
window.__pallanuoto = { pelle:PELLE_SCHEDA, qualita:qualitaVisiva, imposta, impianti:{ imposta:impostaImpianto, attuale:impiantoAttuale }, ball3d, cronaca, camera, game, teams, ball, allPlayers, fight, renderer, vista:null, senzaCorpi:false, senzaDisegno:false, replay:{...replay,diagnostica:diagnosticaReplay,forzaRegistrazione:false}, highlights:{ elenco:elencoHighlights, richiedi:richiediHighlights, attivi:highlightsAttivi, inCorso:highlightsInCorso, osserva:osservaHighlights }, costumi:{pronti:costumiPronti,profilo:profiloCostume,atlante:atlanteCostumi,colora,vesti}, tornei:{creaCampagna,continuaTorneo,esportaSalvataggi}, rose:{ tutti:tuttiRose, listaPartita, rosa:rosaPartita, liste:listeRose, convocati:convocatiRose, LISTA, ratingLista, ratingSquadra, roseTornei }, finte:{ FINTA_FIRMA, FINTE, firmaFinta, stileFinta, versoFinta }, palombella:{ PALOMBELLA, SPECIALI, occasionePalombella, portiereFuori, sceltaTiroArea }, palla:{ passoPalla, velocitaDiLancio, diagnosi }, effetti:{ gocce:gocceMesh, schiuma, contatti, LIMITI, gocceAttive }, __ridisegna:ridisegna, regole:{ callPlay, setupPenalty, cornerThrow, exclude, giveBall, tackle, foul, penalty, timeout, goalScored }, scegliSquadre, uomo:UOMO, v046:{ statPartita, azioneAperta, ultimaAzioneChiusa, CONTRO, contropiede, uomoDi, simulazione, simultanea, controllaInterferenza, ARBITRI }, prova:{ provaTimeoutFinale, intensitaContrastoFinale, startCut, destinatarioBlocco, pianoAttacco, giroCompiuto, penalitaRitorno, centroAttacco, postoAttacco, numeroPosizione, boaFrontePorta, difensoreCentro, leggiCentro, occasioneControfuga, doPass, gkTarget, humanPassTarget, MIRA_PASSAGGIO, riceventeApertura, paloUomo, schemiUomo, movePlayer, doShoot, startAct, valoriMotore, aiCarrier, aiTarget, aiShoot, aiPass, bestPassTarget, passLaneRisk, shotKind, attackTarget, inSuperiorita, markTarget, aggiornaSchemi, applicaSchema, copiaSchema, validaSchema }, muro:{ paloCoperto, braccioMuro }, arcade:{ stato:statoArcade, raggio:raggioAnello, numeri:RIGORE_ARCADE }, panchina:{ chiediCambio, comparseVisibili, suggerimento, momentoUtile, zonaCambi, PANCHINA }, pausa:togglePause, __setCtrl:setCtrl, get statistiche(){ return squadreStat(); }, get ctrl(){ return ctrl; }, get inp(){ return input.inp; }, get modelloPronto(){ return modelloPronto&&ambientePronto; }, ambiente:diagnosiAmbiente };
// scena iniziale dietro al menu
kickoff(); game.state='menu';
cronaca.ascoltatori.push(reazioneAllaParata);
const telecronaca = installaTelecronaca({
  readState: () => ({ game, ball, teams, centroInCampo: osservaCentroAttacco, stat: statPartita, azione: azioneAperta()?.tipo, periodLength: PERIOD_LEN, halfLength: HL, halfWidth: HW,
    replay: replay.osservaReplay(), generation: replay.generazioneReplay, highlight: osservaHighlights() }),
  subscribeAnnouncements(listener) {
    cronaca.ascoltatori.push(listener);
    return () => { const i = cronaca.ascoltatori.indexOf(listener); if (i >= 0) cronaca.ascoltatori.splice(i, 1); };
  },
});
collegaPregara(telecronaca,input.resetInput);
collegaVoceIntervallo(telecronaca?.catturaVoceInOnda, telecronaca?.voceHighlightInCorso);
window.__pallanuoto.pregara = { stato: statoPregara, salta: chiudiPregara };
// v2.93, misura degli fps (?misura, misura.js): ITA–HUN giocata dal computer parte da sola appena il modello è pronto, come nelle prove; le opzioni
// salvate (durata, difficoltà, piscina, qualità) restano quelle del giocatore. Il contatore lo accende hud.js.
// I tempi durano 8 minuti come nelle prove (la durata salvata dal giocatore torna subito al suo posto) e lo schermo resta acceso.
if(MISURA){ const parti=()=>{ if(!(modelloPronto&&ambientePronto)){ setTimeout(parti,200); return; }
  let durata=null; try{ durata=localStorage.getItem('pallanuoto-durata'); }catch{ /* senza memoria */ }
  imposta('len','480');
  try{ if(durata===null) localStorage.removeItem('pallanuoto-durata'); else localStorage.setItem('pallanuoto-durata',durata); }catch{ /* senza memoria */ }
  scegliSquadre('ITA','HUN'); document.getElementById('goBtn').click(); game.autoplay=true; setCtrl(null); for(const t of teams) t.human=false; };
  const sveglio=()=>navigator.wakeLock?.request('screen').catch(()=>{});
  sveglio(); document.addEventListener('visibilitychange',()=>{ if(!document.hidden) sveglio(); });
  parti(); }
window.__pallanuoto.misura = { attiva:MISURA, senza:SENZA, tempi:TEMPI };
window.__pallanuoto.provaTempi = statoProva;
if (telecronaca) window.__pallanuoto.telecronaca = telecronaca;
requestAnimationFrame(loop);
