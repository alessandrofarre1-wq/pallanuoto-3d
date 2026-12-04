import { ascoltaSegnali } from './segnali.js';
import { frozen, snapshotPlayer } from './contesto.js';

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const teamOf=(s,i)=>s.teams.find(t=>t.idx===i);
const nameOf=p=>p?.name||undefined;
const scoreText=score=>score.join(' a ');
const allPlayers=s=>s.teams.flatMap(t=>t.players);

/** Observational adapter. readState returns snapshotMatch(...).
 * subscribeAnnouncements accepts the existing callback (tipo,piano,n) and
 * returns an unsubscribe function. Neither callback is allowed to throw into
 * the match. poll is called by the integration timer, never from RAF.
 */
export function createCommentaryAdapter({onEvent=()=>{},onContext=()=>{},now=()=>performance.now(),
  readState=()=>null,subscribeAnnouncements=()=>()=>{},onDebug=()=>{}}={}){
  let state=null,sequence=0,disposed=false,fullHistory=false,previousScore=null;
  let lastShot=null,lastPass=null,pendingSave=null,runTeam=null,run=0,maxMargins=[0,0];
  let lastReplay=null,ended=false,shotWarningPossession=null;
  let observedPossession=null,confirmedPasses=0,observedPeriod=null;
  const report=(reason,detail={})=>{try{onDebug({reason,...detail});}catch(e){ /* observer isolation */ }};
  const safe=f=>(...args)=>{if(disposed)return;try{return f(...args);}catch(e){report('adapter-error',{message:String(e)});}};
  function read(){
    const snapshot=readState();
    if(!snapshot)return null;
    if(state?.matchId!==snapshot.matchId){
      fullHistory=snapshot.period===1&&snapshot.gameTime<=0.01&&snapshot.score.every(n=>n===0);
      previousScore=snapshot.score.slice();lastShot=null;lastPass=null;pendingSave=null;
      runTeam=null;run=0;maxMargins=[0,0];lastReplay=null;ended=false;shotWarningPossession=null;sequence=0;
      observedPossession=null;confirmedPasses=0;observedPeriod=null;
    }
    if(snapshot.period!==observedPeriod||(snapshot.possession!=null&&snapshot.possession!==observedPossession))confirmedPasses=0;
    if(snapshot.possession!=null)observedPossession=snapshot.possession;
    observedPeriod=snapshot.period;
    state=frozen({...snapshot,fullHistory});
    onContext(state);
    return state;
  }
  function emit(type,{actor=null,shooter=null,receiver=null,goalkeeper=null,team=null,
    facts=[],variables={},alternativeTypes=[],ttl=3500,priority,chainId}={}){
    if(!state)return;
    const t=teamOf(state,team),roles={actor:nameOf(actor),shooter:nameOf(shooter),receiver:nameOf(receiver),goalkeeper:nameOf(goalkeeper)};
    const phaseScore=state.shootout?.score||state.score;
    const vars={team:t?.name,player:roles.actor,receiver:roles.receiver,goalkeeper:roles.goalkeeper,
      score:scoreText(phaseScore),period:state.period,seconds_left:Math.ceil(state.clock),shot_clock:Math.ceil(state.shotClock),...variables};
    const verified=new Set(facts);
    for(const [key,value] of Object.entries(vars))if(value!==undefined&&value!==null)verified.add(`variable.${key}.resolvedForThisEvent`);
    if(fullHistory)verified.add('full_history');
    if(!state.shootout&&state.period===4){verified.add('final_period');verified.add('period.isFinalRegulation');}
    if(!state.shootout&&state.period===4&&state.clock<=120)verified.add('late_game');
    if(t&&phaseScore[t.idx]>phaseScore[1-t.idx]){verified.add('team_leading');verified.add('score.teamLeading');}
    const margin=Math.abs(phaseScore[0]-phaseScore[1]);
    if(margin===1)verified.add('one_goal_gap');
    if(margin===2)verified.add('two_goal_gap');
    const event=frozen({id:`${state.matchId}:${++sequence}`,type,time:now(),ttl,priority,
      chainId:chainId||lastShot?.chainId||`${state.matchId}:event:${sequence}`,
      context:state,variables:vars,roles,facts:[...verified],alternativeTypes});
    onEvent(event);
    return event;
  }
  function resolveSave(){
    const pending=pendingSave;
    pendingSave=null;
    if(!pending||!same(pending.score,state.score))return;
    const penalty=!!pending.shot?.shot.penalty;
    emit(penalty?'penalty_saved':'save',{actor:penalty?pending.shot?.shooter:pending.goalkeeper,
      shooter:pending.shot?.shooter,goalkeeper:pending.goalkeeper,
      team:penalty?pending.shot?.shooter.team:pending.goalkeeper.team,priority:60,
      chainId:pending.shot?.chainId,ttl:3500,facts:[
        'shot.goalkeeperContactConfirmed','contact.playerIsGoalkeeper','shot.finalOutcomeResolved','shot.finalOutcomeNoGoal',
        ...(pending.rebound?['save.actualReboundNotHeld']:[]),
        ...(pending.goalkeeper.identity&&state.ball.state==='held'&&state.ball.holder?.identity===pending.goalkeeper.identity?['save.heldConfirmed']:[]),
        ...(penalty?['shot.wasRegulationPenalty']:[])]});
  }
  function shotReleased(payload){
    read();
    if(!state)return;
    if(pendingSave)resolveSave();
    lastShot={...payload,chainId:`${state.matchId}:shot:${payload.shot.revision}`};
    const p=payload.shooter,shot=payload.shot;
    const type=shot.lob?'shot_lob':shot.type==='beduina'?'shot_beduina':'shot';
    emit(type,{actor:p,shooter:p,team:p.team,chainId:lastShot.chainId,alternativeTypes:type==='shot'?[]:['shot'],ttl:1100,
      facts:['shot.actualRelease','shot.shooterSnapshot',...(shot.lob?['shot.lobFlagAtRelease','lob']:[]),
        ...(shot.type==='beduina'?['beduina',...(shot.actionType==='centroboa'?['shot.gestureIsBeduina']:[])]:[]),
        ...(shot.distance>8?['shot.distanceAtReleaseAboveConfiguredLongRangeThreshold','long_range']:[]),
        ...(shot.distance<=4?['shot.actualCloseRangeOrigin','close_range']:[])]});
  }
  function ballReceived(payload){
    read();
    if(!state)return;
    if(pendingSave)resolveSave();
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
      const facts=['pass.receptionConfirmed','pass.sameSequenceIdentity'];
      if(confirmedPasses>=2)facts.push('pass.circulationEstablished');
      if(Math.hypot(to.x-from.x,to.z-from.z)>=7)facts.push('pass.longConfirmed');
      if(from.z*to.z<0&&Math.abs(to.z-from.z)>=5)facts.push('pass.crossedWidth');
      if(Number.isFinite(goalX)){
        const before=Math.abs(goalX-from.x),after=Math.abs(goalX-to.x);
        if(after>=6)facts.push('pass.perimeterReception');
        if(after<=4.2&&Math.abs(to.z)<=2.5)facts.push('pass.centerReception');
        if(before<=4.2&&after>=6)facts.push('pass.returnedOutside');
      }
      emit('pass',{actor:lastPass.shooter,receiver:payload.receiver,team:payload.receiver.team,
        chainId:`${state.matchId}:pass:${lastPass.revision}`,ttl:1600,
        facts});
    }
    lastPass=null;
  }
  function goal(n){
    const team=n.squadra?.idx;
    if(team!==0&&team!==1)return;
    const after=state.score,before=after.slice();before[team]--;
    const coherent=previousScore&&same(before,previousScore);
    if(!coherent)fullHistory=false;
    const shot=lastShot?.shooter.team===team&&lastShot.shot.revision===state.ball.shot.revision?lastShot:null;
    // Native replay fields freeze the name even if a body is substituted while
    // the ball is in flight. Personal milestones need the release identity too.
    const replay=state.ball.shot.shooter;
    const actor=shot?.shooter||(replay?.name&&replay.code===teamOf(state,team)?.code?{name:replay.name,team}:null);
    const facts=['goal.confirmed'];
    if(actor?.name&&actor.team===team)facts.push('goal.correctScoringTeamAndScorer');
    let type='goal';
    const oldMargin=before[team]-before[1-team],margin=after[team]-after[1-team];
    if(coherent){
      if(oldMargin<0&&margin===0){type='equalizer';facts.push('score.wasTrailingBefore','score.isLevelAfter');}
      else if(oldMargin===0&&margin>0){type='lead_change';facts.push('score.scoringTeamNotLeadingBefore','score.scoringTeamLeadingAfter');}
      else if(oldMargin<0&&margin<0){type='deficit_reduced';facts.push('score.teamWasTrailing','score.teamStillTrailingBySmallerMargin');}
      if(oldMargin>0&&margin>oldMargin)facts.push('lead_extended');
      if(fullHistory){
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
    let alternativeTypes=type==='goal'?[]:['goal'];
    if(shot?.shot.penalty&&!state.shootout){
      facts.push('shot.wasRegulationPenalty');
      alternativeTypes=type==='goal'?['goal']:[type,'goal'];
      type='penalty_goal';
    }
    pendingSave=null;previousScore=after.slice();
    state=frozen({...state,fullHistory});onContext(state);
    emit(type,{actor,shooter:actor,team,priority:100,ttl:9000,chainId:shot?.chainId,
      alternativeTypes,facts,
      variables:{margin:Math.abs(margin),run,run_goals:run,goals:personal?.goals,shots:personal?.shots}});
  }
  const native=safe((tipo,piano,n)=>{
    read();
    if(!state||!n)return;
    const actor=snapshotPlayer(n.p),team=n.squadra?.idx??actor?.team;
    if(tipo==='gol'){goal(n);return;}
    if(tipo==='parata'&&n.titolo==='Parata!'&&actor?.isGK&&!state.shootout){
      pendingSave={goalkeeper:actor,shot:lastShot,score:state.score,rebound:n.dettaglio==='respinta'};
      if(!pendingSave.rebound)resolveSave();
    }else if(tipo==='legno'&&['Palo!','Traversa!'].includes(n.titolo)){
      emit(n.titolo==='Palo!'?'post':'crossbar',{actor:lastShot?.shooter,team:lastShot?.shooter.team,ttl:1800,
        facts:['shot.actualGoalFrameContact','contact.correctGoalFramePart']});
    }else if(tipo==='espulsione'&&actor){
      emit(actor.pf>=3?'third_personal_foul':actor.pf===2?'second_personal_foul':'exclusion',{
        actor,team,priority:75,facts:['sanction.exclusionConfirmed','sanction.playerIdentityConfirmed',
          ...(actor.pf<3?['sanction.personalFoulCountBelowThree','sanction.notPermanentExit']:[])]});
    }else if(tipo==='rigore'&&n.titolo.startsWith('Rigore per ')){
      emit('penalty_awarded',{actor,team,priority:85,facts:['penalty.officiallyAwarded','penalty.attackingTeamAndVictimVerified']});
    }else if(tipo==='timeout'){
      emit('timeout',{team,ttl:7000,facts:['timeout.officiallyStarted','timeout.requestingTeamVerified']});
    }else if(tipo==='fallo'&&!state.shootout&&['Controfallo','Fallo in attacco'].includes(n.titolo)){
      emit('offensive_foul',{actor,team,facts:['foul.offensiveConfirmed','possession.awardedToOpponent']});
    }else if(tipo==='fallo'&&!state.shootout&&n.titolo==='Fallo'){
      // The supplied catalog has no ordinary-foul family: expose the factual
      // event to diagnostics, without borrowing an offensive-foul sentence.
      emit('ordinary_foul',{actor,team,facts:[]});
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
      else report('unsupported-shootout-miss',{outcome:attempt.esito});
    }
  });
  const removeNative=subscribeAnnouncements(native);
  const removeSignals=ascoltaSegnali(safe((type,payload)=>{
    if(type==='shot_released')shotReleased(payload);
    else if(type==='pass_released')lastPass=payload;
    else if(type==='ball_received')ballReceived(payload);
  }));
  const poll=safe(()=>{
    const previous=state;
    read();
    if(!state)return;
    if(previous?.matchId===state.matchId&&!same(previous.score,state.score)&&!same(previousScore,state.score)){
      fullHistory=false;previousScore=state.score.slice();state=frozen({...state,fullHistory});
    }
    if(pendingSave){
      if(!same(pendingSave.score,state.score))pendingSave=null;
      else if(['held','dead'].includes(state.ball.state))resolveSave();
    }
    if(state.replay?.phase==='replay'&&lastReplay!==state.replay.id){
      lastReplay=state.replay.id;
      emit('replay',{facts:['replay.actualPlaybackActive'],ttl:5000,priority:20});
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
    if(state.state==='play'&&!state.shootout&&state.shotClock>0&&state.shotClock<=5&&state.possession!=null){
      const key=`${state.period}:${state.possession}`;
      if(shotWarningPossession!==key){shotWarningPossession=key;emit('shot_clock_low',{team:state.possession,ttl:500,
        facts:['game.livePlay','shotClock.positiveAndBelowConfiguredThreshold']});}
    }else if(state.shotClock>6)shotWarningPossession=null;
  });
  poll();
  return Object.freeze({poll,getSnapshot:()=>state,dispose(){
    if(disposed)return;disposed=true;
    try{removeNative?.();}finally{removeSignals();}
    pendingSave=null;lastShot=null;lastPass=null;
  }});
}
