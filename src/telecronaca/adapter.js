import {inZonaCentrale} from '../attesa-tribuna.js';
import {situazioneNumerica} from '../situazione-numerica.js';
import { ascoltaSegnali } from './segnali.js';
import { frozen, snapshotPlayer } from './contesto.js';
import { costruzioneDopoScambi, sviluppiDellaRicezione } from './filo-azione.js';
import { creaLettureDelTempo, leggiRicezione, osservaPartenza } from './letture-tattiche.js';
import { identitaSquadreEvento } from './squadre-in-diretta.js';

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const teamOf=(s,i)=>s.teams.find(t=>t.idx===i);
const nameOf=p=>p?.name||undefined;
const scoreText=score=>score.join(' a ');
const allPlayers=s=>s.teams.flatMap(t=>t.players);
const GESTURES=new Set(['shot','tapin','polso','torsione','beduina','sciarpa','colonnello','schizzo','rovesciata']);
const SHOT_WINDOW=15,REPLAY_WINDOW_MS=20000;
// Dalla presa al rilascio, misurati sul tempo di gioco.
const TIRO_IMMEDIATO=1.5;

// Il motivo breve arriva dalla regola che ha fischiato. Una notifica vecchia
// o incompleta conserva il controfallo senza attribuirgli una causa.
const motiviControfallo = new Map([
  ['spinta', 'foul.attackPush'], ['blocco irregolare', 'foul.illegalScreen'],
  ['dentro i 2 metri', 'foul.insideTwoMetres'], ['addosso al difensore', 'foul.swamIntoDefender'],
  ['braccio fermo', 'foul.stoppedArm'],
]);

function situazioneDopoEspulsione(stato, autore, extra, occasioni) {
  if (extra?.simultanea || !autore.excluded) return [];
  const fatti = [];
  if (extra?.origine === 'centro') fatti.push('sanction.atCenter');
  if (extra?.origine === 'centro' && extra.aiDueMetri) fatti.push('sanction.atTwoMetres');
  if (extra?.origine === 'fuga') fatti.push('sanction.onFastBreak');
  if (stato.possession !== 1 - autore.team) return fatti;
  const att = teamOf(stato, 1 - autore.team), dif = teamOf(stato, autore.team);
  if (att?.players.length !== 7 || dif?.players.length !== 7) return fatti;
  const {propri, avversari, scarto} = situazioneNumerica(att, dif);
  if (propri === 6 && avversari === 5) fatti.push('sanction.sixAgainstFive');
  if (scarto === 2) fatti.push('sanction.twoExtraPlayers');
  // Il referto conta anche le espulsioni simultanee; il cronista può dare
  // l’ordinale solo quando ha visto iniziare altrettante superiorità vere.
  if (scarto === 1 && !autore.isGK && occasioni) {
    occasioni[att.idx]++;
    const ordinali = ['sanction.firstPowerPlay', 'sanction.secondPowerPlay', 'sanction.thirdPowerPlay'];
    const numero = occasioni[att.idx];
    if (numero <= ordinali.length && numero === stato.stats?.[att.idx]?.powerPlayAttempts) fatti.push(ordinali[numero - 1]);
  }
  return fatti;
}

// La linea dei 6 m è parallela alla linea di fondo. L’asse e la fascia
// descrivono invece la coordinata laterale rilevata nell’istante del gesto.
function zonaAzione(p, stato, famiglia) {
  if (!p?.positionKnown || (p.team !== 0 && p.team !== 1)) return [];
  const porta = teamOf(stato, p.team)?.goalX;
  if (!Number.isFinite(porta) || !porta) return [];
  const dentro = Math.abs(porta - p.x) < 6;
  const fatti = [famiglia + (dentro ? '.insideSix' : '.outsideSix')];
  if (Math.abs(p.z) <= 1.8) fatti.push(famiglia + '.centralLane');
  if (stato.halfWidth > 0 && Math.abs(p.z) >= stato.halfWidth * .62) fatti.push(famiglia + '.wideLane');
  if (Math.abs(porta - p.x) <= 2 && inZonaCentrale(p, porta)) fatti.push(famiglia + '.atTwoMetres');
  return fatti;
}

// Dettagli osservati nell’istante della presa. Distanza dal marcatore,
// direzione del corpo e percorso del pallone sono informazioni indipendenti.
function dettagliAllaPresa(da, a, attacco, difesa, ampiezza, secondi) {
  const porta = attacco?.goalX;
  if (!da.positionKnown || !a.positionKnown || !Number.isFinite(porta) || !porta) return [];
  const fatti = [];
  if (Math.hypot(a.x - da.x, a.z - da.z) <= 3.5) fatti.push('pass.shortConfirmed');
  const guadagno = (a.x - da.x) * Math.sign(porta);
  if (guadagno >= 2.5) fatti.push('pass.gainsDepth');
  if (guadagno <= -2.5) fatti.push('pass.goesBack');
  if (a.isGK) {
    if (!da.isGK && a.x * porta < 0) fatti.push('pass.returnedToKeeper');
    return fatti;
  }
  if (Number.isFinite(ampiezza) && Math.abs(da.z) >= ampiezza * 0.62 && !da.isGK) fatti.push('pass.fromWing');
  if (Math.abs(guadagno) >= 2.5 && Math.abs(a.z - da.z) >= 2.5) fatti.push('pass.diagonal');
  const meta = a.x * Math.sign(porta);
  if (meta > 1) fatti.push('pass.attackingHalf');
  if (meta < -1) fatti.push('pass.defensiveHalf');
  if (attacco.players.length === 7 && difesa?.players.length === 7) {
    const {propri, avversari, scarto} = situazioneNumerica(attacco, difesa);
    if (scarto === 1) fatti.push('pass.attackingExtraMan');
    if (scarto === -1) fatti.push('pass.shortHanded');
    if (propri === 5 && avversari === 5) fatti.push('pass.fiveAgainstFive');
    const centrali = attacco.players.filter(p => !p.isGK && !p.excluded && p.positionKnown && inZonaCentrale(p, porta));
    if (centrali.length === 2 && centrali.some(p => p.identity === a.identity)) fatti.push('pass.doubleCenter');
  }
  if (Number.isFinite(ampiezza) && Math.abs(a.z) >= ampiezza * 0.62) fatti.push('pass.wideReception');
  if (Math.abs(a.z) <= 1.8) fatti.push('pass.centralLane');
  if (a.hand === 'S') fatti.push('pass.receiverLeftHanded');
  if (secondi > 0 && secondi <= 6) fatti.push('pass.latePossession');
  const dx = porta - a.x, dz = -a.z, distanza = Math.hypot(dx, dz);
  const orientamento = Math.hypot(a.fx, a.fz);
  if (distanza > 0.1 && orientamento > 0.1
      && (dx * a.fx + dz * a.fz) / (distanza * orientamento) >= 0.9) fatti.push('pass.receiverFacingGoal');
  const presenti = (difesa?.players || []).filter(p => !p.excluded);
  if (Number.isFinite(ampiezza) && presenti.length && presenti.every(p => p.positionKnown)) {
    const inCampo = presenti.filter(p => Math.abs(p.x) <= Math.abs(porta) + 0.3 && Math.abs(p.z) <= ampiezza);
    const marcatori = inCampo.filter(p => !p.isGK && Math.hypot(p.x - a.x, p.z - a.z) <= 1.6);
    if (marcatori.length >= 2) fatti.push('pass.receiverDoubleMarked');
    const distanzaMinima = Math.min(...inCampo.map(p => Math.hypot(p.x - a.x, p.z - a.z)));
    if (Number.isFinite(distanzaMinima)) {
      if (distanzaMinima <= 1.2) fatti.push('pass.receiverCloselyMarked');
      if (distanzaMinima >= 3) fatti.push('pass.receiverInSpace');
    }
  }
  return fatti;
}

function technicalShotFacts(shot,shooter){
  if(!shot)return [];
  return [
    ...(GESTURES.has(shot.type)?[`shot.gesture.${shot.type}`]:[]),
    ...(shot.lob?['shot.lobFlagAtRelease']:[]),
    ...(Number.isFinite(shot.distance)&&shot.distance<=4?['shot.actualCloseRangeOrigin']:[]),
    ...(Number.isFinite(shot.distance)&&shot.distance>8?['shot.distanceAtReleaseAboveConfiguredLongRangeThreshold']:[]),
    ...(shot.penalty?['shot.wasRegulationPenalty']:[]),
    ...(shot.variant==='controtempoRitmo'?['gesture.actualPauseThenRestartMeasured','gesture.sameShotSequence']:[]),
    ...(shot.variant==='controtempoLato'?['shot.intoSideKeeperIsLeavingAtRelease']:[]),
    ...(shot.variant==='controtempoRicaduta'?['shot.duringKeeperDescentAfterFeint']:[]),
    ...(shot.bounced?['shot.bounceObserved']:[]),
    ...(shooter?.hand==='S'?['shot.leftHandedAtRelease']:shooter?.hand==='D'?['shot.rightHandedAtRelease']:[]),
    ...(Number.isFinite(shot.goalkeeperDisplacement)&&shot.goalkeeperDisplacement>=0.6?['shot.goalkeeperOutOfPositionAtRelease']:[]),
    ...(shot.goalkeeperTouch?['shot.goalkeeperTouchObserved']:[]),
    ...(shot.defenderTouch?['shot.defenderTouchObserved']:[]),
  ];
}

/** Observational adapter. readState returns snapshotMatch(...).
 * subscribeAnnouncements accepts the existing callback (tipo,piano,n) and
 * returns an unsubscribe function. Neither callback is allowed to throw into
 * the match. poll is called by the integration timer, never from RAF.
 */
export function createCommentaryAdapter({onEvent=()=>{},onContext=()=>{},onReplaySkipped=()=>{},now=()=>performance.now(),
  readState=()=>null,subscribeAnnouncements=()=>()=>{},onDebug=()=>{}}={}){
  let state=null,sequence=0,disposed=false,fullHistory=false,previousScore=null;
  let ultimoTiroSulLegno=null;
  let lastShot=null,lastPass=null,lastGoal=null,pendingSave=null,runTeam=null,run=0,maxMargins=[0,0];
  let lastReplay=null,ended=false,shotWarningPossession=null;
  let observedPossession=null,confirmedPasses=0,observedPeriod=null;
  let ultimaPresaMarcata=null;
  let ultimaPresa=null,secondaPalla=null,ultimoPassaggio=null;
  let ultimaSquadraAvanti=null,massimoScartoDalPari=0,superioritaViste=[0,0];
  let observedAnnouncements=new WeakSet(),lastShootoutMiss=null;
  const superioritaAperte=new Map();
  const lettureTattiche=creaLettureDelTempo();
  const report=(reason,detail={})=>{try{onDebug({reason,...detail});}catch(e){ /* observer isolation */ }};
  const safe=f=>(...args)=>{if(disposed)return;try{return f(...args);}catch(e){report('adapter-error',{message:String(e)});}};
  function read(){
    const lettura=readState();
    if(!lettura)return null;
    // Anche i lettori che precedono il flag esplicito forniscono i due risultati.
    const noto=lettura.regulationScoreKnown!==false && Array.isArray(lettura.score)
      && lettura.score.length===2 && lettura.score.every(n=>Number.isSafeInteger(n)&&n>=0);
    const snapshot=lettura.regulationScoreKnown===noto?lettura:{...lettura,regulationScoreKnown:noto};
    if(state?.matchId!==snapshot.matchId){
      fullHistory=snapshot.period===1&&snapshot.gameTime<=0.01&&snapshot.score.length===2&&snapshot.score.every(n=>n===0);
      superioritaViste=[0,0];superioritaAperte.clear();
      previousScore=snapshot.regulationScoreKnown?snapshot.score.slice():null;ultimoTiroSulLegno=null;lastShot=null;lastPass=null;lastGoal=null;pendingSave=null;
      runTeam=null;run=0;maxMargins=[0,0];lastReplay=null;ended=false;shotWarningPossession=null;sequence=0;
      observedPossession=null;confirmedPasses=0;observedPeriod=null;
      ultimaPresa=null;secondaPalla=null;ultimoPassaggio=null;ultimaSquadraAvanti=null;massimoScartoDalPari=0;
      observedAnnouncements=new WeakSet();lastShootoutMiss=null;
    }
    if(snapshot.regulationScoreKnown===false){fullHistory=false;previousScore=null;}
    for (const [id, occasione] of superioritaAperte) {
      if (occasione.periodo !== snapshot.period || !same(occasione.punteggio,snapshot.score)) superioritaAperte.delete(id);
      else if (snapshot.possession === occasione.difesa) occasione.recuperata = true;
    }
    if(snapshot.period!==observedPeriod||(snapshot.possession!=null&&snapshot.possession!==observedPossession)){
      confirmedPasses=0;ultimaPresa=null;secondaPalla=null;ultimoPassaggio=null;
      if(observedPossession!=null||observedPeriod!=null&&snapshot.period!==observedPeriod)lastPass=null;
    }
    if(snapshot.phase!=='live'||snapshot.state!=='play'||snapshot.ball.freeThrow){
      ultimaPresa=null;secondaPalla=null;ultimoPassaggio=null;
      if(lastPass?.precedente||lastPass?.partenzaTattica)lastPass=null;
    }
    if(snapshot.phase==='pause'||snapshot.phase==='replay')lastPass=null;
    if(snapshot.possession!=null)observedPossession=snapshot.possession;
    observedPeriod=snapshot.period;
    // Il primo replay coerente viene legato al gol; un ID successivo non può
    // riutilizzarne l'analisi. Anche Salta durante la diretta chiude la catena.
    let replayChainId=null;
    if(lastGoal){
      const coherent=lastGoal.matchId===snapshot.matchId&&lastGoal.period===snapshot.period
        &&same(lastGoal.score,snapshot.score);
      if(!coherent||now()-lastGoal.time>REPLAY_WINDOW_MS)lastGoal.closed=true;
      if(snapshot.replay&&!lastGoal.closed){
        if(lastGoal.replayId==null)lastGoal.replayId=snapshot.replay.id;
        if(lastGoal.replayId!==snapshot.replay.id)lastGoal.closed=true;
        else replayChainId=lastGoal.chainId;
      }else if(lastGoal.replayId!=null||snapshot.ball.state==='held'||snapshot.state==='play')lastGoal.closed=true;
    }
    if(ultimaPresaMarcata && (ultimaPresaMarcata.partita!==snapshot.matchId || ultimaPresaMarcata.periodo!==snapshot.period
      || snapshot.possession!==ultimaPresaMarcata.squadra || !same(snapshot.score,ultimaPresaMarcata.punteggio)
      || snapshot.gameTime-ultimaPresaMarcata.tempo>2 || snapshot.gameTime<ultimaPresaMarcata.tempo))ultimaPresaMarcata=null;
    lettureTattiche.aggiorna(snapshot);
    state=frozen({...snapshot,fullHistory,replayChainId,
      closedReplayChainId:lastGoal?.closed?lastGoal.chainId:null});
    onContext(state);
    return state;
  }
  function emit(type,{actor=null,shooter=null,receiver=null,goalkeeper=null,team=null,
    facts=[],variables={},alternativeTypes=[],ttl=3500,priority,chainId,previousPassChainId,recentPassChainIds,replayId,shot=null,highlight,maxDurationMs}={}){
    if(!state)return;
    const t=teamOf(state,team),roles={actor:nameOf(actor),shooter:nameOf(shooter),receiver:nameOf(receiver),goalkeeper:nameOf(goalkeeper)};
    const subjectIds={actor:actor?.identity??null,shooter:shooter?.identity??null,
      receiver:receiver?.identity??null,goalkeeper:goalkeeper?.identity??null,
      ...identitaSquadreEvento(type,t,t ? teamOf(state,1-t.idx) : null,facts)};
    const phaseScore=state.shootout?.score||state.score;
    const vars={team:t?.name,player:roles.actor,receiver:roles.receiver,goalkeeper:roles.goalkeeper,
      score:scoreText(phaseScore),period:state.period,seconds_left:Math.ceil(state.clock),shot_clock:Math.ceil(state.shotClock),...variables};
    const verified=new Set(facts);
    for(const [key,value] of Object.entries(vars))if(value!==undefined&&value!==null)verified.add(`variable.${key}.resolvedForThisEvent`);
    if(fullHistory)verified.add('full_history');
    if(!state.shootout&&state.period===4){verified.add('final_period');verified.add('period.isFinalRegulation');}
    if(!state.shootout&&state.period===4&&state.clock<=120)verified.add('late_game');
    if(state.tightFinish&&!state.shootout)verified.add('score.closeFinalMinute');
    if(t&&phaseScore[t.idx]>phaseScore[1-t.idx]){verified.add('team_leading');verified.add('score.teamLeading');}
    const margin=Math.abs(phaseScore[0]-phaseScore[1]);
    if(margin===1)verified.add('one_goal_gap');
    if(margin===2)verified.add('two_goal_gap');
    const event=frozen({id:`${state.matchId}:${++sequence}`,type,time:now(),ttl,priority,
      chainId:chainId||`${state.matchId}:event:${sequence}`,replayId,shot,
      context:state,variables:vars,roles,subjectIds,facts:[...verified],alternativeTypes,
      ...(previousPassChainId?{previousPassChainId}:{}),...(recentPassChainIds?.length?{recentPassChainIds}:{}),...(highlight?{highlight,maxDurationMs}:{})});
    onEvent(event);
    return event;
  }
  function resolveSave(){
    const pending=pendingSave;
    pendingSave=null;
    if(!pending||!same(pending.score,state.score))return;
    const penalty=!!pending.shot?.shot.penalty;
    const presa=!pending.rebound&&pending.goalkeeper.identity&&state.ball.state==='held'
      &&state.ball.holder?.identity===pending.goalkeeper.identity;
    if(pending.rebound&&pending.shot)secondaPalla={tiro:pending.shot,fatto:'shot.secondChanceAfterSave'};
    emit(penalty?'penalty_saved':'save',{actor:penalty?pending.shot?.shooter:pending.goalkeeper,
      shooter:pending.shot?.shooter,goalkeeper:pending.goalkeeper,
      team:penalty?pending.shot?.shooter.team:pending.goalkeeper.team,priority:60,
      chainId:pending.shot?.chainId,shot:pending.tiro,ttl:3500,facts:[
        ...(pending.shot?.costruzione||[]),...technicalShotFacts(pending.tiro,pending.shot?.shooter),
        'shot.goalkeeperContactConfirmed','contact.playerIsGoalkeeper','shot.finalOutcomeResolved','shot.finalOutcomeNoGoal',
        ...(pending.rebound?['save.actualReboundNotHeld']:[]),
        ...(presa?['save.heldConfirmed',...lettureTattiche.presa(state,pending.goalkeeper,pending.shot)]:[]),
        ...(penalty?['shot.wasRegulationPenalty']:[])]});
  }
  function matchingShot(team,score=state.score){
    if(!lastShot)return null;
    const release=lastShot?.shot,current=state.ball.shot;
    const sameRelease=release?.releaseKey&&current.releaseKey?release.releaseKey===current.releaseKey
      :release?.revision!=null&&release.revision===current.revision;
    return lastShot?.shooter.team===team&&lastShot.matchId===state.matchId&&lastShot.period===state.period
      &&same(lastShot.score,score)&&state.gameTime>=lastShot.gameTime
      &&state.gameTime-lastShot.gameTime<=SHOT_WINDOW&&sameRelease?lastShot:null;
  }
  function shotReleased(payload){
    ultimaPresaMarcata=null;
    read();
    if(!state)return;
    if(pendingSave)resolveSave();
    const p=payload.shooter,shot=payload.shot;
    const costruzione=zonaAzione(p,state,'shot');
    let previousPassChainId;
    if(!shot.penalty&&!state.shootout){
      if(payload.alVolo===true)costruzione.push('shot.firstTimeAtRelease');
      // tipoDiTiro fotografa gli effettivi al rilascio, prima degli eventuali rientri.
      if(shot.actionType==='superiorita'){
        costruzione.push('shot.attackingNumericalAdvantage');
        const att=teamOf(state,p.team),dif=teamOf(state,1-p.team);
        if(att&&dif&&situazioneNumerica(att,dif).scarto===1)costruzione.push('shot.onePlayerAdvantageAtRelease');
      }
      if(ultimaPresa&&ultimaPresa.identity===p.identity&&state.possession===p.team
          &&state.gameTime>=ultimaPresa.tempo&&state.gameTime-ultimaPresa.tempo<=TIRO_IMMEDIATO){
        previousPassChainId=ultimoPassaggio?.chainId;
        for(const fatto of ultimaPresa.fatti){
          if(fatto==='shot.immediateAfterCenterFeed'&&!inZonaCentrale(p,teamOf(state,p.team)?.goalX))continue;
          if(fatto==='shot.afterCenterThenOut'&&(!costruzione.includes('shot.outsideSix')||p.x*teamOf(state,p.team)?.goalX<=0))continue;
          costruzione.push(fatto);
        }
      }
    }
    if(costruzione.includes('shot.afterCenterThenOut')&&costruzione.includes('shot.outsideSix'))costruzione.push('tactics.finishAfterCenterOut');
    costruzione.push(...lettureTattiche.tiro(state,p,costruzione));
    ultimaPresa=null;secondaPalla=null;ultimoPassaggio=null;lastPass=null;
    lastShot=frozen({...payload,costruzione,chainId:`${state.matchId}:shot:${payload.shot.revision}`,
      matchId:state.matchId,period:state.period,gameTime:state.gameTime,score:state.score});
    const type=shot.variant==='controtempoRitmo'?'shot_timing_disruption':shot.lob?'shot_lob':shot.type==='beduina'?'shot_beduina':'shot';
    emit(type,{actor:p,shooter:p,team:p.team,previousPassChainId,chainId:lastShot.chainId,alternativeTypes:type==='shot'?[]:['shot'],ttl:1100,
      shot,facts:['shot.actualRelease','shot.shooterSnapshot',...costruzione,...technicalShotFacts(shot,p),...(shot.lob?['lob']:[]),
        ...(shot.type==='beduina'?['beduina',...(shot.actionType==='centroboa'?['shot.gestureIsBeduina']:[])]:[]),
        ...(shot.distance>8?['shot.distanceAtReleaseAboveConfiguredLongRangeThreshold','long_range']:[]),
        ...(Number.isFinite(shot.distance)&&shot.distance<=4?['close_range']:[])]});
  }
  function passReleased(payload){
    ultimaPresaMarcata=null;
    const partenza=read();
    if(!partenza)return;
    const from=payload.shooter,formazione=teamOf(partenza,from.team);
    // Il centro può cambiare posto o essere sostituito durante il volo.
    const dallaBoa=!!from.identity&&formazione?.players[formazione.centro]?.identity===from.identity;
    const diretta=partenza.phase==='live'&&partenza.state==='play'&&!partenza.shootout;
    const dalPortiere=diretta&&from.isGK&&from.x*formazione?.goalX<0;
    const diretto=diretta&&ultimoPassaggio&&ultimoPassaggio.ricevente===from.identity
      &&partenza.gameTime>=ultimoPassaggio.tempo&&partenza.gameTime-ultimoPassaggio.tempo<=2;
    const passaggioInDiretta=diretta&&!partenza.ball.freeThrow&&partenza.possession===from.team;
    const precedente=passaggioInDiretta&&ultimoPassaggio?.inDiretta
      &&ultimoPassaggio.ricevente===from.identity?ultimoPassaggio:null;
    lastPass=frozen({...payload,dallaBoa,dalPortiere,passaggioInDiretta,precedente,partenzaTattica:osservaPartenza(partenza,from),ritornoA:diretto?ultimoPassaggio.mittente:null});
    ultimaPresa=null;secondaPalla=null;ultimoPassaggio=null;lastShot=null;
  }
  function ballReceived(payload){
    ultimaPresaMarcata=null;
    read();
    if(!state)return;
    if(pendingSave)resolveSave();
    // La presa del portiere arriva prima dell'annuncio nativo della parata.
    // Conserva soltanto quel tiro coerente; passaggi e altre prese lo chiudono.
    const receiver=payload.receiver;
    ultimoPassaggio=null;
    const presaInGioco=state.phase==='live'&&state.state==='play'&&!state.shootout&&!payload.wasSprint
      &&receiver?.identity&&state.ball.state==='held'&&!state.ball.freeThrow&&state.ball.holder?.identity===receiver.identity;
    ultimaPresa=null;
    if(presaInGioco&&payload.passRevision==null&&secondaPalla&&state.ball.fromShot
        &&matchingShot(receiver.team)===secondaPalla.tiro){
      ultimaPresa={identity:receiver.identity,tempo:state.gameTime,fatti:[secondaPalla.fatto]};
    }
    secondaPalla=null;
    const goalkeeperCatch=payload.passRevision==null&&receiver?.isGK&&receiver.identity
      &&receiver.team!==lastShot?.shooter.team&&state.ball.holder?.identity===receiver.identity
      &&state.ball.fromShot&&matchingShot(lastShot?.shooter.team);
    lastShot=goalkeeperCatch||null;
    if(payload.wasSprint){
      emit('sprint_won',{actor:payload.receiver,team:payload.receiver.team,
        facts:['sprint.possessionWinnerConfirmed','period.openingSprint']});
    }
    // Both endpoints are frozen at release/reception, not looked up later by
    // reusable body ID. A missing release is deliberately not called a pass.
    if(payload.passRevision!=null&&lastPass?.revision===payload.passRevision&&
      payload.receiver.team===lastPass.shooter.team&&lastPass.shooter.identity){
      confirmedPasses++;
      const from=lastPass.shooter,to=payload.receiver,goalX=teamOf(state,to.team)?.goalX;
      const facts=['pass.receptionConfirmed','pass.sameSequenceIdentity',
        ...(presaInGioco && from.identity!==to.identity
          ? dettagliAllaPresa(from,to,teamOf(state,to.team),teamOf(state,1-to.team),state.halfWidth,state.shotClock) : [])];
      if(confirmedPasses>=2)facts.push('pass.circulationEstablished');
      if(Math.hypot(to.x-from.x,to.z-from.z)>=7)facts.push('pass.longConfirmed');
      if(from.z*to.z<0&&Math.abs(to.z-from.z)>=5)facts.push('pass.crossedWidth');
      if(Number.isFinite(goalX)){
        const before=Math.abs(goalX-from.x),after=Math.abs(goalX-to.x);
        if(after>=6)facts.push('pass.perimeterReception');
        if(inZonaCentrale(to,goalX)){
          facts.push('pass.centerReception');
          const formazione=teamOf(state,to.team);
          if(to.identity&&formazione?.players[formazione.centro]?.identity===to.identity)facts.push('pass.centerForwardReceived');
        }
        if(inZonaCentrale(from,goalX)&&after>=6){
          facts.push('pass.returnedFromCenter');
          if(presaInGioco&&lastPass.dallaBoa&&from.identity!==to.identity&&!to.isGK&&to.x*goalX>0){
            facts.push('pass.returnedByCenterForward');
          }
        }
        if(before<=4.2&&after>=6)facts.push('pass.returnedOutside');
      }
      let previousPassChainId, recenti=[];
      const chainId=`${state.matchId}:pass:${lastPass.revision}`;
      if(presaInGioco&&from.identity!==to.identity){
        if(lastPass.dalPortiere&&!to.isGK)facts.push('pass.goalkeeperOutlet');
        if(lastPass.ritornoA===to.identity)facts.push('pass.directReturnToSender');
        const sviluppi=sviluppiDellaRicezione(lastPass.precedente,from,to,goalX,state.gameTime,facts);
        if(lastPass.precedente && (sviluppi.length || facts.includes('pass.directReturnToSender')))previousPassChainId=lastPass.precedente.chainId;
        const precedente=lastPass.precedente;
        if(precedente && precedente.squadra===to.team && precedente.ricevente===from.identity){
          recenti=[{id:precedente.chainId,tempo:precedente.tempo,mittente:precedente.mittente},...(precedente.recenti||[])]
            .filter(p=>state.gameTime>=p.tempo&&state.gameTime-p.tempo<=7).slice(0,3);
        }
        ultimoPassaggio={chainId,recenti,inDiretta:lastPass.passaggioInDiretta,ricevente:to.identity,mittente:from.identity,squadra:to.team,tempo:state.gameTime,
          latoPartenza:Math.sign(from.z),xPartenza:from.positionKnown ? from.x : null,fatti:facts.slice()};
        facts.push(...sviluppi);
        facts.push(...leggiRicezione(state,lastPass,to,facts));
        if(facts.includes('pass.receiverCloselyMarked'))ultimaPresaMarcata={
          partita:state.matchId,periodo:state.period,punteggio:state.score,squadra:to.team,ricevente:to.identity,tempo:state.gameTime,
          catene:[chainId,...recenti.map(p=>p.id)]};
        const fatti=costruzioneDopoScambi(sviluppi);
        if(facts.includes('pass.crossedWidth'))fatti.push('shot.immediateAfterCrossPoolPass');
        if(facts.includes('pass.centerForwardReceived'))fatti.push('shot.immediateAfterCenterFeed');
        if(fatti.length)ultimaPresa={identity:to.identity,tempo:state.gameTime,fatti};
      }
      emit('pass',{actor:lastPass.shooter,receiver:payload.receiver,team:payload.receiver.team,
        chainId,previousPassChainId,recentPassChainIds:recenti.map(p=>p.id),ttl:facts.includes('pass.centerReception')?1200:1600,
        facts});
    }
    lastPass=null;
  }
  // v1.59: un'azione rivista a fine tempo. I fatti sono quelli fotografati allora, non si leggono dal presente. Prima il tiro,
  // poi l'esito quando si vede. Per i tiri fuori di poco non c'è una frase registrata sull'esito: si commenta solo la conclusione.
  function highlightMoment({id,momento,tipo,fatti,tiratore,portiere,tiro,anticipo,ultimo}){
    read();
    if(!state||state.phase!=='highlights'||!tiro)return;
    // Sull'ultima immagine il regista attende il commento dell'esito. Lascia
    // al file freddo il tempo di prepararsi, con una scadenza anche offline.
    const attesaEsito=ultimo?5000:1700;
    const comuni={shooter:tiratore,goalkeeper:portiere,shot:tiro,chainId:`${state.matchId}:highlight:${id}`,highlight:id,priority:90};
    const tecnici=technicalShotFacts(tiro,tiratore),delTiro={...comuni,actor:tiratore,team:tiratore?.team};
    if(momento==='tiro'){
      emit('shot',{...delTiro,ttl:450,maxDurationMs:anticipo+350,facts:['shot.actualRelease','shot.shooterSnapshot',
        ...tecnici.filter(f=>!/TouchObserved|bounceObserved/.test(f))]});
    }else if(tipo==='gol'){
      const pari=fatti.contesto==='pareggio',vantaggio=fatti.scartoDopo===1;
      const type=fatti.rigore||tiro.penalty?'penalty_goal':pari?'equalizer':vantaggio?'lead_change':'goal';
      emit(type,{...delTiro,ttl:attesaEsito,alternativeTypes:type==='goal'?[]:['goal'],facts:['goal.confirmed',...tecnici,
        ...(tiratore?['goal.correctScoringTeamAndScorer']:[]),
        ...(pari?['score.wasTrailingBefore','score.isLevelAfter']:[]),
        ...(vantaggio?['score.scoringTeamNotLeadingBefore','score.scoringTeamLeadingAfter']:[])]});
    }else if(tipo==='parata'){
      emit(tiro.penalty?'penalty_saved':'save',{...comuni,actor:tiro.penalty?tiratore:portiere,team:tiro.penalty?tiratore?.team:portiere?.team,ttl:attesaEsito,facts:[
        'shot.goalkeeperContactConfirmed','contact.playerIsGoalkeeper','shot.finalOutcomeResolved','shot.finalOutcomeNoGoal',
        fatti.trattenuta?'save.heldConfirmed':'save.actualReboundNotHeld',...(tiro.penalty?['shot.wasRegulationPenalty']:[])]});
    }else if(tipo==='palo'||tipo==='traversa'){
      emit(tipo==='palo'?'post':'crossbar',{...delTiro,ttl:attesaEsito,facts:['shot.actualGoalFrameContact','contact.correctGoalFramePart']});
    }
  }
  function goal(n){
    const team=n.squadra?.idx;
    if(team!==0&&team!==1)return;
    const after=state.score,before=after.slice();before[team]--;
    const coherent=state.regulationScoreKnown&&previousScore&&same(before,previousScore);
    if(!coherent)fullHistory=false;
    const current=state.ball.shot,shot=matchingShot(team,before);
    const underRaisedArm=!!shot && current.underRaisedArm===true && state.ball.inGoal;
    const frozenShot=shot?frozen({...shot.shot,bounced:current.bounced,underRaisedArm,
      goalkeeperTouch:current.goalkeeperTouch,defenderTouch:current.defenderTouch}):null;
    // Native replay fields freeze the name even if a body is substituted while
    // the ball is in flight. Personal milestones need the release identity too.
    const replay=state.ball.shot.shooter;
    const actor=shot?.shooter||(replay?.name&&replay.code===teamOf(state,team)?.code?{name:replay.name,team}:null);
    const facts=['goal.confirmed',...(shot?.costruzione||[]),...technicalShotFacts(frozenShot,actor)];
    if(underRaisedArm)facts.push('trajectory.ballPassedBelowActualGoalkeeperArm');
    if(actor?.name&&actor.team===team)facts.push('goal.correctScoringTeamAndScorer');
    let type='goal';
    const oldMargin=before[team]-before[1-team],margin=after[team]-after[1-team];
    if(coherent){
      if(oldMargin<0&&margin===0){type='equalizer';facts.push('score.wasTrailingBefore','score.isLevelAfter');}
      else if(oldMargin===0&&margin>0){type='lead_change';facts.push('score.scoringTeamNotLeadingBefore','score.scoringTeamLeadingAfter');}
      else if(oldMargin<0&&margin<0){type='deficit_reduced';facts.push('score.teamWasTrailing','score.teamStillTrailingBySmallerMargin');}
      if(oldMargin>0&&margin>oldMargin)facts.push('lead_extended');
      // Due tabelloni validi e un gol notificato bastano per leggere il risultato.
      // Serie, rimonte e massimi richiedono anche la storia dall'inizio della gara.
      if(!state.shootout&&after[team]>0)facts.push(`score.afterForScorer.${after[team]}-${after[1-team]}`);
      if(fullHistory&&!state.shootout){
        if(margin===0){
          if(massimoScartoDalPari>=2)facts.push('score.levelAfterMultiGoalDeficit');
          massimoScartoDalPari=0;
        }else{
          if(oldMargin===0&&ultimaSquadraAvanti===1-team)facts.push('score.leadReversed');
          ultimaSquadraAvanti=margin>0?team:1-team;
          massimoScartoDalPari=Math.max(massimoScartoDalPari,Math.abs(margin));
        }
        if(runTeam===team)run++;else{runTeam=team;run=1;}
        if(run>=3)facts.push('three_goal_run','history.consecutiveGoalsSameTeam','history.runCountVerified');
        if(margin>maxMargins[team]){
          maxMargins[team]=margin;facts.push('history.currentMarginIsNewMaximumForTeam');
          if(type==='goal'&&margin>1)type='maximum_lead';
        }else if(type==='goal'&&run>=3)type='scoring_run';
      }
    }
    const personal=actor?.identity&&allPlayers(state).find(p=>p.identity===actor.identity);
    if(personal&&personal.goals>=1){
      if(personal.goals===3)facts.push('player_hat_trick');
      if(personal.goals===4)facts.push('player_four_goals');
      if(personal.goals===5)facts.push('player_five_goals');
    }
    if(shot?.shot.actionType==='superiorita')facts.push('power_play_goal');
    // Il referto aggiorna i totali prima dell'annuncio del gol. Le percentuali
    // riguardano la squadra che ha appena segnato e soltanto la partita corrente.
    if(coherent && !state.shootout && state.regulationScoreKnown && shot){
      const linea=state.stats?.[team];
      const superiorita=shot.shot.actionType==='superiorita';
      const rigore=shot.shot.penalty && shot.shot.actionType==='rigore';
      if(linea && (superiorita || rigore)){
        const tentativi=superiorita?linea.powerPlayAttempts:linea.penalties;
        const reti=superiorita?linea.powerPlayGoals:linea.penaltyGoals;
        if(Number.isSafeInteger(tentativi) && Number.isSafeInteger(reti) && reti>=1 && reti<=tentativi && tentativi<=6){
          facts.push(`stats.${superiorita?'powerPlay':'penalty'}.goalsOfChances.${reti}-${tentativi}`);
        }
      }
    }
    let alternativeTypes=type==='goal'?[]:['goal'];
    if(underRaisedArm)alternativeTypes.push('goal_under_arm');
    if(shot?.shot.penalty&&!state.shootout){
      facts.push('shot.wasRegulationPenalty');
      alternativeTypes=type==='goal'?['goal']:[type,'goal'];
      type='penalty_goal';
    }
    pendingSave=null;previousScore=state.regulationScoreKnown?after.slice():null;
    state=frozen({...state,fullHistory});onContext(state);
    const event=emit(type,{actor,shooter:actor,team,priority:100,ttl:9000,chainId:shot?.chainId,shot:frozenShot,
      alternativeTypes,facts,
      variables:{margin:Math.abs(margin),run,run_goals:run,goals:personal?.goals,shots:personal?.shots}});
    lastGoal={matchId:state.matchId,period:state.period,score:state.score,time:now(),chainId:event.chainId,
      actor,team,shot:frozenShot,facts:event.facts,variables:event.variables,replayId:null,closed:false};
  }
  // These are exact native announcements, not keywords in player hints. The
  // announcement is the evidence; no outcome, clock reset or tactical motive
  // is inferred from a title. In particular a block can still become a goal.
  function rientro(actor, causa) {
    if (!actor?.identity || actor.excluded || !['tempo','recupero'].includes(causa)) return;
    const squadra=teamOf(state,actor.team), avversaria=teamOf(state,1-actor.team);
    if (!squadra?.players.some(p=>p.identity===actor.identity && !p.excluded)) return;
    const fatti=['reentry.playerReturnedConfirmed','reentry.playerIdentityConfirmed',
      causa==='tempo'?'reentry.exclusionTimeEnded':'reentry.possessionRegained'];
    const occasione=superioritaAperte.get(actor.identity);
    superioritaAperte.delete(actor.identity);
    if (!actor.isGK && squadra.players.length===7 && avversaria?.players.length===7) {
      const numeri=situazioneNumerica(squadra,avversaria);
      if (numeri.scarto===0) {
        fatti.push('reentry.backToEven');
        if (numeri.paritaPiena) fatti.push('reentry.backToFullStrength');
        if (occasione && causa==='tempo' && !occasione.recuperata && state.possession===avversaria.idx)
          fatti.push('reentry.powerPlayExpiredScoreless');
        if (occasione && causa==='recupero' && state.possession===squadra.idx)
          fatti.push('reentry.powerPlayLostPossession');
      }
    }
    emit('player_returned',{actor,team:actor.team,ttl:2500,priority:30,facts:fatti});
  }
  function observedNative(tipo,n,actor,team){
    const verifiedTeam=teamOf(state,team),verifiedActor=actor?.identity&&actor.team===team&&verifiedTeam;
    const observed=(type,options)=>{
      if(!observedAnnouncements.has(n)){
        observedAnnouncements.add(n);
        emit(type,options);
      }
      return true;
    };
    if(tipo==='possesso'&&verifiedActor&&['Intercetto!','Palla rubata!','Palla rubata al centroboa'].includes(n.titolo)){
      const interception=n.titolo==='Intercetto!',center=n.titolo==='Palla rubata al centroboa';
      return observed(interception?'interception':center?'center_steal':'steal',{actor,team,ttl:1600,priority:35,
        facts:['possession.defensiveRecoveryConfirmed','recovery.playerAndTeamVerified',
          interception?'recovery.interceptionConfirmed':'recovery.stealConfirmed',
          ...(center?['recovery.centerDuelStealConfirmed']:[])]});
    }
    if(tipo==='parata'&&n.titolo==='Muro!'&&verifiedActor&&!actor.isGK){
      secondaPalla=null;
      const tiro=matchingShot(1-team);
      return observed('block',{actor,team,shooter:tiro?.shooter,shot:tiro?.shot,chainId:tiro?.chainId,ttl:1100,priority:40,
        facts:['shot.defenderContactConfirmed','contact.playerIsOutfieldDefender','contact.actualDefenderHandOrArmContact',
          ...(tiro?.costruzione||[]),...technicalShotFacts(tiro?.shot,tiro?.shooter)]});
    }
    if(tipo==='possesso'&&n.titolo==="Tempo d'azione scaduto"&&verifiedTeam&&!state.shootout){
      return observed('shot_clock_violation',{team,ttl:2500,priority:50,
        facts:['possession.shotClockExpiredConfirmed','possession.awardedTeamVerified']});
    }
    if(tipo==='ripresa'&&verifiedTeam&&!state.shootout){
      if(n.titolo==="Tiro d'angolo")return observed('corner_awarded',{team,ttl:2500,priority:50,
        facts:['restart.cornerAwardedConfirmed','restart.teamVerified']});
      if(n.titolo==='Palla fuori')return observed('throw_in',{team,ttl:2500,priority:50,
        facts:['restart.ballOutConfirmed','restart.teamVerified']});
      if(['Rimessa dal portiere','Fuori! Rimessa dal portiere'].includes(n.titolo)){
        const tiro=matchingShot(1-team), arrivo=state.ball.shot;
        if(n.titolo==='Fuori! Rimessa dal portiere' && !observedAnnouncements.has(n) && tiro?.shooter.identity
            && state.ball.fromShot && !arrivo.goalkeeperTouch && !arrivo.defenderTouch && ultimoTiroSulLegno!==tiro){
          emit('shot_wide',{actor:tiro.shooter,shooter:tiro.shooter,team:tiro.shooter.team,chainId:tiro.chainId,
            shot:tiro.shot,ttl:2400,priority:65,facts:['shot.finalOutcomeOutsideGoalFrame','shot.finalOutcomeResolved',
              ...tiro.costruzione,...technicalShotFacts(tiro.shot,tiro.shooter)]});
          lastShot=null;
        }
        return observed('goalkeeper_restart',{team,ttl:2500,priority:50,
          facts:['restart.goalkeeperThrowAwardedConfirmed','restart.teamVerified']});
      }
    }
    if(tipo==='info'&&n.titolo==='Cambio'&&verifiedTeam){
      // The native message has no outgoing/entering profile snapshots. Its
      // prose is deliberately not parsed into player roles or fatigue facts.
      return observed('substitution_completed',{team,ttl:2500,priority:30,
        facts:['substitution.actualChangeConfirmed','substitution.teamVerified']});
    }
    if(tipo==='info'&&n.titolo==='Rientro'&&verifiedActor&&!actor.excluded){
      if (n.extra?.sostitutoDiEspulso) return true;
      if (n.dettaglio!=='fine espulsione' && n.dettaglio!=='palla riconquistata') {
        return observed('player_returned',{actor,team,ttl:2500,priority:30,
          facts:['reentry.playerReturnedConfirmed','reentry.playerIdentityConfirmed']});
      }
      if (!observedAnnouncements.has(n)) {
        observedAnnouncements.add(n);
        rientro(actor,n.dettaglio==='fine espulsione'?'tempo':'recupero');
      }
      return true;
    }
    if(tipo==='info'&&n.titolo==='Espulsioni simultanee'&&verifiedTeam){
      return observed('simultaneous_exclusions',{team,ttl:3500,priority:75,
        facts:['sanctions.simultaneousExclusionsConfirmed','sanctions.oneExclusionPerTeam']});
    }
    if(tipo==='info'&&n.titolo==='Cartellino giallo'&&n.dettaglio==='per simulazioni ripetute'&&verifiedTeam){
      return observed('simulation_warning',{team,ttl:3500,priority:75,
        facts:['sanction.teamYellowCardConfirmed','sanction.repeatedSimulationConfirmed']});
    }
    if(tipo==='avviso'&&n.titolo==='Vantaggio'){
      return observed('advantage_played',{ttl:1100,priority:35,facts:['foul.advantageAppliedConfirmed']});
    }
    return false;
  }
  const native=safe((tipo,piano,n)=>{
    read();
    if(!state||!n)return;
    const presaMarcata=ultimaPresaMarcata;
    if(tipo==='cambio' || tipo==='parata' || tipo==='rientro')ultimaPresaMarcata=null;
    if(['fallo','espulsione','ripresa','gol','legno','rigore','timeout','fine','possesso'].includes(tipo)){
      ultimaPresaMarcata=null;
      ultimaPresa=null;secondaPalla=null;ultimoPassaggio=null;lastPass=null;
    }
    const actor=snapshotPlayer(n.p),team=n.squadra?.idx??actor?.team;
    if(observedNative(tipo,n,actor,team))return;
    if(tipo==='gol'){goal(n);return;}
    if(tipo==='parata'&&n.titolo==='Parata!'&&actor?.isGK&&(actor.team===0||actor.team===1)&&!state.shootout){
      secondaPalla=null;
      const shot=matchingShot(1-actor.team),arrivo=state.ball.shot;
      const tiro=shot?frozen({...shot.shot,bounced:arrivo.bounced,goalkeeperTouch:true,defenderTouch:arrivo.defenderTouch}):null;
      pendingSave={goalkeeper:actor,shot,tiro,score:state.score,rebound:!!n.dettaglio?.startsWith('respinta')};
      if(n.extra?.esitoConfermato||!pendingSave.rebound)resolveSave();
    }else if(tipo==='legno'&&['Palo!','Traversa!'].includes(n.titolo)){
      const tiro=matchingShot(lastShot?.shooter.team);
      const autore=tiro?.shooter.identity && actor?.identity===tiro.shooter.identity ? tiro : null;
      if(tiro)ultimoTiroSulLegno=tiro;
      if(tiro && state.phase==='live' && state.state==='play' && !state.shootout && !tiro.shot.penalty){
        secondaPalla={tiro,fatto:n.titolo==='Palo!'?'shot.secondChanceAfterPost':'shot.secondChanceAfterCrossbar'};
      }
      emit(n.titolo==='Palo!'?'post':'crossbar',{actor,shooter:autore?.shooter,team,ttl:1800,chainId:tiro?.chainId,
        facts:['shot.actualGoalFrameContact','contact.correctGoalFramePart',...(autore?.costruzione||[]),...technicalShotFacts(autore?.shot,autore?.shooter)]});
    }else if(tipo==='espulsione'&&actor){
      if (observedAnnouncements.has(n)) return;
      observedAnnouncements.add(n);
      const situazione=situazioneDopoEspulsione(state,actor,n.extra,fullHistory?superioritaViste:null);
      if (actor.identity) {
        superioritaAperte.delete(actor.identity);
        if (state.regulationScoreKnown && situazione.some(f=>f==='sanction.sixAgainstFive'||f==='sanction.twoExtraPlayers')) {
          superioritaAperte.set(actor.identity,{difesa:actor.team,periodo:state.period,punteggio:state.score,recuperata:false});
        }
      }
      emit(actor.pf>=3?'third_personal_foul':actor.pf===2?'second_personal_foul':'exclusion',{
        actor,team,priority:75,facts:['sanction.exclusionConfirmed','sanction.playerIdentityConfirmed',
          ...(actor.pf<3?['sanction.personalFoulCountBelowThree','sanction.notPermanentExit']:[]),
          ...situazione]});
    }else if(tipo==='rigore'&&n.titolo.startsWith('Rigore per ')){
      emit('penalty_awarded',{actor,team,priority:85,facts:['penalty.officiallyAwarded','penalty.attackingTeamAndVictimVerified']});
    }else if(tipo==='timeout'){
      emit('timeout',{team,ttl:7000,facts:['timeout.officiallyStarted','timeout.requestingTeamVerified']});
    }else if(tipo==='fallo'&&!state.shootout&&['Controfallo','Fallo in attacco'].includes(n.titolo)){
      const motivo=motiviControfallo.get(n.extra?.breve);
      emit('offensive_foul',{actor,team,facts:['foul.offensiveConfirmed','possession.awardedToOpponent',...zonaAzione(actor,state,'foul'),...(motivo?[motivo]:[])]});
    }else if(tipo==='fallo'&&!state.shootout&&n.titolo==='Fallo'){
      const battitore=state.ball.holder;
      const zona=battitore?.team===1-team && battitore.bodyId!=null && battitore.bodyId===n.extra?.battitoreUid && state.ball.freeThrow
        ? zonaAzione(battitore,state,'foul') : [];
      const marcato=presaMarcata && state.ball.freeThrow && state.ball.state==='held' && !state.shootout
        && battitore?.identity===presaMarcata.ricevente && battitore.bodyId!=null && battitore.bodyId===n.extra?.battitoreUid
        && actor?.team===1-battitore.team
        && teamOf(state,battitore.team)?.players.some(p=>p.identity===battitore.identity&&!p.excluded);
      emit('ordinary_foul',{actor,team,recentPassChainIds:marcato?presaMarcata.catene:undefined,facts:['foul.ordinaryConfirmed',...zona,...(marcato?['tactics.foulOnMarkedReceiver']:[])]});
    }else if(tipo==='ripresa'&&n.titolo==='Via!'){
      emit('period_start',{facts:['period.newPeriodStarted','period.actualNumber'],ttl:5000});
    }else if(tipo==='fine'){
      emit('period_end',{facts:['period.endConfirmedAfterPendingShotOrPenalty','period.actualBreakFollows','match.notFinallyEnded'],ttl:5000});
    }else if(tipo==='rigore'&&n.titolo==='Serie di rigori'){
      emit('shootout_start',{facts:['shootout.seriesActuallyStarted','score.regulationWasLevel'],ttl:6000});
    }else if(tipo==='rigore'&&state.shootout?.attempts.length&&['Gol ai rigori','Rigore non trasformato','Rigore non eseguito','Controfallo'].includes(n.titolo)){
      const attempt=state.shootout.attempts.at(-1),shootTeam=attempt.squadra;
      const shooter=teamOf(state,shootTeam)?.players.find(p=>p.num===attempt.num)||{name:attempt.nome,team:shootTeam};
      const goalkeeper=teamOf(state,1-shootTeam)?.players.find(p=>p.isGK&&!p.excluded);
      if(attempt.gol)emit('shootout_goal',{actor:shooter,goalkeeper,team:shootTeam,priority:100,
        variables:{score:scoreText(state.shootout.score)},facts:['shootout.currentAttemptResolvedAsGoal']});
      else if(attempt.esito==='parata')emit('shootout_save',{actor:shooter,goalkeeper,team:shootTeam,
        variables:{score:scoreText(state.shootout.score)},facts:['shootout.currentAttemptResolvedAsNoGoal','shootout.goalkeeperSaveConfirmed']});
      else if(attempt.gol===false&&['fuori','tempo','controfallo','respinta'].includes(attempt.esito)
        &&n.titolo===(attempt.esito==='tempo'?'Rigore non eseguito':attempt.esito==='controfallo'?'Controfallo':'Rigore non trasformato')){
        const key=`${state.matchId}:${state.shootout.attempts.length}`;
        if(lastShootoutMiss===key)return;
        lastShootoutMiss=key;
        const outcomeFact={fuori:'shootout.attemptOutOfPlayConfirmed',tempo:'shootout.attemptTimeExpiredConfirmed',
          controfallo:'shootout.attemptInterruptedMotionConfirmed',respinta:'shootout.attemptOutfieldRecoveryConfirmed'}[attempt.esito];
        emit('shootout_missed',{actor:shooter,team:shootTeam,ttl:3500,priority:60,
          variables:{score:scoreText(state.shootout.score)},facts:['shootout.currentAttemptResolvedAsNoGoal',outcomeFact]});
      }else report('unsupported-shootout-miss',{outcome:attempt.esito});
    }
  });
  const removeNative=subscribeAnnouncements(native);
  const removeSignals=ascoltaSegnali(safe((type,payload)=>{
    if(type==='user_pause')read();
    else if(type==='user_replay_skip')onReplaySkipped();
    else if(type==='shot_released')shotReleased(payload);
    else if(type==='pass_released')passReleased(payload);
    else if(type==='ball_received')ballReceived(payload);
    else if(type==='highlight')highlightMoment(payload);
    else if(type==='reentry_after_recovery' && read())rientro(payload.player,'recupero');
  }));
  const poll=safe(()=>{
    const previous=state;
    read();
    if(!state)return;
    if(previous?.matchId===state.matchId&&!same(previous.score,state.score)&&!same(previousScore,state.score)){
      fullHistory=false;previousScore=state.regulationScoreKnown?state.score.slice():null;state=frozen({...state,fullHistory});
    }
    if(!previousScore&&state.regulationScoreKnown)previousScore=state.score.slice();
    if(pendingSave){
      if(!same(pendingSave.score,state.score))pendingSave=null;
      else if(['held','dead'].includes(state.ball.state))resolveSave();
    }
    if(state.replay?.phase==='replay'&&lastReplay!==state.replay.id){
      lastReplay=state.replay.id;
      const goal=lastGoal&&!lastGoal.closed&&state.replayChainId===lastGoal.chainId?lastGoal:null;
      emit('replay',{actor:goal?.actor,shooter:goal?.actor,team:goal?.team,shot:goal?.shot,
        facts:['replay.actualPlaybackActive',...(goal?['replay.confirmedGoalAction',...goal.facts,
          ...technicalShotFacts(goal.shot,goal.actor)]:[])],
        variables:goal?.variables,chainId:goal?.chainId,replayId:state.replay.id,ttl:5000,priority:20});
    }
    if(state.phase==='ended'&&!ended){
      ended=true;
      const shootout=state.shootout;
      const winner=shootout?.ended?shootout.winner:state.score[0]===state.score[1]?null:state.score[0]>state.score[1]?0:1;
      const finalScore=shootout?.ended?shootout.score:state.score;
      const variables=winner==null?{}:{winner:teamOf(state,winner)?.name,loser:teamOf(state,1-winner)?.name,
        score_winner:finalScore[winner],score_loser:finalScore[1-winner]};
      emit(shootout?.ended?'shootout_win':winner==null?'match_end_draw':'match_end',{
        team:winner,priority:100,ttl:12000,variables,facts:shootout?.ended?
          ['shootout.seriesTerminated','shootout.winnerVerified']:
          winner==null?['match.regulationEnded','score.isLevel','match.drawOrRegulationScopeExplicit','match.noShootoutWillFollow']:
          ['match.finalResultConfirmed','match.winnerKnownWhenTextRequiresWinner','score.finalWinnerKnown','match.notDraw']});
    }
    if(state.state==='play'&&!state.shootout&&!(state.ball.state==='flight'&&state.ball.kind==='shot')&&state.shotClock>0&&state.shotClock<=5&&state.possession!=null){
      const key=`${state.period}:${state.possession}`;
      if(shotWarningPossession!==key){shotWarningPossession=key;emit('shot_clock_low',{team:state.possession,ttl:500,priority:25,
        facts:['game.livePlay','shotClock.positiveAndBelowConfiguredThreshold']});}
    }else if(state.shotClock>6)shotWarningPossession=null;
  });
  poll();
  return Object.freeze({poll,getSnapshot:()=>state,dispose(){
    if(disposed)return;disposed=true;
    try{removeNative?.();}finally{removeSignals();}
    pendingSave=null;lastShot=null;lastPass=null;lastGoal=null;
  }});
}
