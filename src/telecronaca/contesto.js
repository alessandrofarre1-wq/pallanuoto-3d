// Snapshot JSON piccoli e indipendenti da Three/DOM. Non conservano riferimenti
// ai corpi riutilizzati dalle sostituzioni o alle statistiche mutabili.
const finite=(n,fallback=0)=>Number.isFinite(n)?n:fallback;
export function frozen(value){
  if(value===null||typeof value!=='object') return value;
  const copy=Array.isArray(value)?value.map(frozen):Object.fromEntries(Object.entries(value).map(([k,v])=>[k,frozen(v)]));
  return Object.freeze(copy);
}
export function snapshotPlayer(p){
  if(!p) return null;
  const code=p.team?.codice||p.team?.short||null,id=p.scheda?.id??null;
  return frozen({identity:code&&id!=null?`${code}:${id}`:null,bodyId:p.uid??null,
    name:p.name||p.scheda?.nome||null,num:p.num??null,team:p.team?.idx??null,code,
    isGK:!!p.isGK,excluded:!!p.excluded,pf:finite(p.pf),x:finite(p.x),z:finite(p.z),
    fx:finite(p.fx),fz:finite(p.fz),hand:p.mano||null,stamina:finite(p.stamina,1),
    goals:finite(p.scheda?.gol),shots:finite(p.scheda?.tiriP)});
}
export function snapshotShot(ball){
  const replay=ball.tiroReplay;
  return frozen({revision:ball.revisioneTiro??null,type:replay?.tipo||ball.tipoTiro||null,
    penalty:!!(replay?.rigore||ball.rigore),distance:finite(replay?.distanza,finite(ball.distTiro)),
    lob:!!ball.lob,skip:!!ball.rimbalzo,actionType:ball.tipoTiro||null,
    shooter:replay?{name:replay.nome||null,code:replay.squadra??null,num:replay.numero??null}:null});
}
export function snapshotMatch({game,ball,teams,stat,periodLength=180,replay=null,generation=0}){
  const shootout=game.rigoriFinali;
  const phase=game.state==='menu'?'menu':game.state==='paused'?'pause':replay?.fase==='replay'?'replay':game.state==='over'&&!replay?'ended':game.state==='stop'?'pause':'live';
  return frozen({matchId:`match:${generation}`,phase,state:game.state,period:game.period,
    clock:finite(game.clock),shotClock:finite(game.shot),gameTime:finite(game.time),periodLength,
    playedSeconds:Math.max(0,(game.period-1)*periodLength+periodLength-finite(game.clock)),
    score:teams.map(t=>finite(t.score)),possession:game.possTeam?.idx??null,
    teams:teams.map(t=>({idx:t.idx,name:t.name,code:t.codice||t.short,players:t.players.map(snapshotPlayer)})),
    stats:(stat?.squadre||[]).map(s=>({shots:finite(s.tiri),goals:finite(s.gol),saves:finite(s.parate),
      exclusions:finite(s.espulsioni),penalties:finite(s.rigori),penaltyGoals:finite(s.rigoriGol),
      powerPlayGoals:finite(s.superioritaGol),steals:finite(s.palleRubate),interceptions:finite(s.intercetti)})),
    ball:{state:ball.state,kind:ball.kind,holder:snapshotPlayer(ball.holder),shooter:snapshotPlayer(ball.shooter),
      fromShot:!!ball.daTiro,inGoal:!!ball.inRete,shot:snapshotShot(ball)},
    replay:replay?{id:replay.id,phase:replay.fase,celebration:!!replay.esultanza}:null,
    shootout:shootout?{score:shootout.gol.slice(),attempts:shootout.tentativi.map(t=>({...t})),
      ended:!!shootout.terminati,winner:shootout.vincitore,phase:shootout.fase}:null});
}
