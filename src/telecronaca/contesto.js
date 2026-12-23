import { passatoSottoBraccio } from '../replay-firme.js';
import { finaleTeso } from '../finale.js';
export { dettaglioGolTecnico } from '../replay-firme.js';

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
  // La revisione cambia anche su acqua e muro: la chiave conserva invece la
  // fotografia nativa del rilascio, senza assegnare ID al mondo della partita.
  const releaseKey=replay?JSON.stringify([replay.uid,replay.squadra,replay.numero,replay.nome,
    replay.tipo,replay.distanza,replay.rigore,replay.tiroX,replay.tiroZ]):null;
  return frozen({revision:ball.revisioneTiro??null,releaseKey,type:replay?.tipo||null,
    penalty:!!(replay?.rigore||ball.rigore),distance:finite(replay?.distanza,null),
    variant:replay&&ball.daTiro&&!ball.rigore&&!replay.rigore?ball.varianteTiro||null:null,
    underRaisedArm:passatoSottoBraccio(ball),
    lob:!!ball.lob,skip:!!ball.rimbalzo,bounced:ball.skipped===true,actionType:ball.tipoTiro||null,
    goalkeeperDisplacement:finite(ball.gkFuoriPosto,null),
    goalkeeperTouch:ball.toccoPortiere===true,defenderTouch:ball.toccoDifesa!=null&&ball.toccoPortiere===false,
    shooter:replay?{name:replay.nome||null,code:replay.squadra??null,num:replay.numero??null}:null});
}
// highlight (v1.59): l'azione che si sta rivedendo a fine tempo o a fine partita; la gara è ferma e non è una pausa qualunque.
export function snapshotMatch({game,ball,teams,stat,periodLength=180,replay=null,generation=0,halfLength=null,highlight=null}){
  const shootout=game.rigoriFinali;
  // v1.71: nel training center non si commenta (dieci volte la stessa azione): restano fischi, palla e tribuna
  const phase=game.state==='menu'||game.sfida?'menu':game.state==='paused'?'pause':highlight?'highlights':replay?.fase==='replay'?'replay':game.state==='over'&&!replay?'ended':game.state==='stop'?'pause':'live';
  const team=game.possTeam, holder=ball.holder, inPass=ball.state==='flight'&&ball.kind==='pass';
  const bx=holder?.x??ball.x,bz=holder?.z??ball.z;
  const nearby=team&&Number.isFinite(halfLength)&&Number.isFinite(bx)&&Number.isFinite(bz)?teams.filter(t=>t.idx!==team.idx)
    .flatMap(t=>t.players).some(p=>!p.excluded&&Math.abs(p.x)<=halfLength+.5&&Math.hypot(p.x-bx,p.z-bz)<(inPass?3:1.8)):true;
  const closeFinal=game.period===4&&game.clock<=120&&Math.abs(teams[0].score-teams[1].score)<=2;
  const quietAnalysisAllowed=phase==='live'&&game.state==='play'&&!shootout&&!closeFinal&&game.shot>=12&&game.clock>=12
    &&team&&Number.isFinite(halfLength)&&Number.isFinite(team.dir)&&Math.abs(halfLength*team.dir-bx)>6.5&&!nearby
    &&((ball.state==='held'&&holder&&!holder.isGK)||inPass);
  return frozen({matchId:`match:${generation}`,phase,state:game.state,period:game.period,
    quietAnalysisAllowed:!!quietAnalysisAllowed,
    tightFinish:finaleTeso(game,teams),      // v1.68: ultimo minuto con il risultato in bilico
    clock:finite(game.clock),shotClock:finite(game.shot),gameTime:finite(game.time),periodLength,
    playedSeconds:Math.max(0,(game.period-1)*periodLength+periodLength-finite(game.clock)),
    score:teams.map(t=>finite(t.score)),possession:game.possTeam?.idx??null,
    teams:teams.map(t=>({idx:t.idx,name:t.name,code:t.codice||t.short,
      goalX:Number.isFinite(halfLength)&&Number.isFinite(t.dir)?halfLength*t.dir:null,players:t.players.map(snapshotPlayer)})),
    stats:(stat?.squadre||[]).map(s=>({shots:finite(s.tiri),goals:finite(s.gol),saves:finite(s.parate),
      exclusions:finite(s.espulsioni),penalties:finite(s.rigori),penaltyGoals:finite(s.rigoriGol),
      powerPlayGoals:finite(s.superioritaGol),steals:finite(s.palleRubate),interceptions:finite(s.intercetti)})),
    ball:{state:ball.state,kind:ball.kind,freeThrow:!!holder?.freeThrow,holder:snapshotPlayer(ball.holder),shooter:snapshotPlayer(ball.shooter),
      fromShot:!!ball.daTiro,inGoal:!!ball.inRete,shot:snapshotShot(ball)},
    highlight:highlight?{id:highlight.id}:null,
    replay:replay?{id:replay.id,phase:replay.fase,celebration:!!replay.esultanza,
      remainingMs:Number.isFinite(replay.remainingMs)&&replay.remainingMs>=0?replay.remainingMs:null}:null,
    shootout:shootout?{score:shootout.gol.slice(),attempts:shootout.tentativi.map(t=>({...t})),
      ended:!!shootout.terminati,winner:shootout.vincitore,phase:shootout.fase}:null});
}
