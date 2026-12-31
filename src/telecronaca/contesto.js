import { passatoSottoBraccio } from '../replay-firme.js';
import { refertoInAcqua } from './prestazioni.js';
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
    positionKnown:Number.isFinite(p.x)&&Number.isFinite(p.z),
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
export function snapshotMatch({game,ball,teams,stat,azione,periodLength=180,replay=null,generation=0,halfLength=null,halfWidth=null,highlight=null,centroInCampo}){
  const shootout=game.rigoriFinali;
  // v1.71: nel training center non si commenta (dieci volte la stessa azione): restano fischi, palla e tribuna
  const phase=game.state==='menu'||game.sfida?'menu':game.state==='paused'?'pause':highlight?'highlights':replay?.fase==='replay'?'replay':game.state==='over'&&!replay?'ended':game.state==='stop'?'pause':'live';
  // Alla presa sul tiro giveBall assegna la mano prima di annunciare la parata.
  // Il possesso di gioco viene aggiornato subito dopo l’annuncio.
  const holder=ball.holder, team=ball.state==='held'&&holder?.team ? holder.team : game.possTeam;
  const inPass=ball.state==='flight'&&ball.kind==='pass';
  const bx=holder?.x??ball.x,bz=holder?.z??ball.z;
  const nearby=team&&Number.isFinite(halfLength)&&Number.isFinite(bx)&&Number.isFinite(bz)?teams.filter(t=>t.idx!==team.idx)
    .flatMap(t=>t.players).some(p=>!p.excluded&&Math.abs(p.x)<=halfLength+.5&&Math.hypot(p.x-bx,p.z-bz)<(inPass?3:1.8)):true;
  const closeFinal=game.period===4&&game.clock<=120&&Math.abs(teams[0].score-teams[1].score)<=2;
  const quietAnalysisAllowed=phase==='live'&&game.state==='play'&&!shootout&&!closeFinal&&game.shot>=12&&game.clock>=12
    &&team&&Number.isFinite(halfLength)&&Number.isFinite(team.dir)&&Math.abs(halfLength*team.dir-bx)>6.5&&!nearby
    &&((ball.state==='held'&&holder&&!holder.isGK)||inPass);
  // La parentesi storica si apre nel tratto tranquillo della diretta. Al
  // portiere può arrivare il pallone dopo una rimessa; davanti alla porta,
  // in controfuga, in superiorità o durante una carica la parola resta ad A.
  const garaAperta = !replay && !highlight && !shootout && !game.sfida && !game.penalty && !game.rigoreDifferito
    && !closeFinal && game.clock >= 15 && !ball.inRete && !ball.inUscita;
  const parita = azione !== 'controfuga' && azione !== 'superiorita' && !teams.some(t => t.players.some(p => p.excluded));
  const lontano = team && Number.isFinite(team.dir) && Number.isFinite(halfLength) && Number.isFinite(bx)
    && Math.abs(halfLength * team.dir - bx) > 8.5;
  const ricevente = ball.target;
  const passaggioSicuro = inPass && team && ball.shooter?.team === team && ricevente?.team === team
    && !ricevente.excluded && Number.isFinite(ricevente.x) && Number.isFinite(ricevente.z)
    && Math.abs(halfLength * team.dir - ricevente.x) > 8.5
    && !teams.some(t => t !== team && t.players.some(p => !p.excluded && Math.hypot(p.x - ricevente.x, p.z - ricevente.z) < 3));
  const portatoreLibero = ball.state === 'held' && holder && holder.team === team && !holder.charging && !holder.act && !holder.freeThrow;
  // Orus può parlare della presa mentre il portiere controlla ancora la palla
  // nella propria metà campo. Una controfuga già aperta o l'uscita in passaggio chiudono la finestra.
  const quietKeeperOutlet = garaAperta && phase === 'live' && game.state === 'play'
    && ball.state === 'held' && holder?.isGK && portatoreLibero && azione !== 'controfuga' && game.shot >= 12
    && Number.isFinite(team?.dir) && bx*team.dir < 0 && !nearby;
  // Sul primo possesso nella propria metà campo un difensore può stare a
  // fianco del portatore. Il contrasto a distanza di presa chiude la finestra.
  const impostazione = team && halfLength > 0 && bx * team.dir < -halfLength * .25
    && game.shot >= 18 && ball.state === 'held' && holder?.team === team && !holder.charging && !holder.act
    && !teams.some(t => t !== team && t.players.some(p => !p.excluded && Math.hypot(p.x-bx,p.z-bz) < 1.2));
  const costruzione = phase === 'live' && game.state === 'play' && game.shot >= 15 && parita && lontano
    && ((!nearby && (portatoreLibero || passaggioSicuro)) || impostazione);
  const attesa = phase === 'pause' && game.state === 'stop' && game.timer >= 0.5
    && (game.cambiLiberi && ball.state === 'dead' || parita && lontano && holder?.freeThrow && ball.state === 'held');
  const historyWindow = garaAperta && costruzione ? 'quiet' : garaAperta && attesa ? 'restart' : null;
  const shortPassAnalysisAllowed = garaAperta && phase === 'live' && game.state === 'play'
    && portatoreLibero && !holder.isGK && parita && game.shot >= 10 && Number.isFinite(halfLength)
    && Math.abs(halfLength * team.dir - bx) > 5.2 && !teams.some(t => t !== team
      && t.players.some(p => !p.excluded && Math.hypot(p.x-bx,p.z-bz) < 1.35));
  return frozen({matchId:`match:${generation}`,phase,state:game.state,period:game.period,
    quietAnalysisAllowed:!!quietAnalysisAllowed,shortPassAnalysisAllowed:!!shortPassAnalysisAllowed,quietKeeperOutlet:!!quietKeeperOutlet,historyWindow,
    competition:['a1','champions'].includes(game.torneoMatch?.tipo) ? game.torneoMatch.tipo : null,
    tightFinish:finaleTeso(game,teams),      // v1.68: ultimo minuto con il risultato in bilico
    halfWidth:finite(halfWidth,null),clock:finite(game.clock),shotClock:finite(game.shot),gameTime:finite(game.time),periodLength,
    playedSeconds:Math.max(0,(game.period-1)*periodLength+periodLength-finite(game.clock)),
    score:teams.map(t=>finite(t.score)),regulationScoreKnown:teams.length===2&&teams.every(t=>Number.isSafeInteger(t.score)&&t.score>=0),
    possession:team?.idx??null,
    teams:teams.map(t=>({idx:t.idx,name:t.name,code:t.codice||t.short,
      centro:centroInCampo?t.players.indexOf(centroInCampo(t)):1,
      goalX:Number.isFinite(halfLength)&&Number.isFinite(t.dir)?halfLength*t.dir:null,players:t.players.map(p=>({...snapshotPlayer(p),referto:refertoInAcqua(p)}))})),
    stats:(stat?.squadre||[]).map(s=>({shots:finite(s.tiri),goals:finite(s.gol),saves:finite(s.parate),
      exclusions:finite(s.espulsioni),penalties:finite(s.rigori),penaltyGoals:finite(s.rigoriGol),
      powerPlayAttempts:finite(s.superiorita,null),powerPlayGoals:finite(s.superioritaGol,null),steals:finite(s.palleRubate),interceptions:finite(s.intercetti)})),
    ball:{state:ball.state,kind:ball.kind,freeThrow:!!holder?.freeThrow,holder:snapshotPlayer(ball.holder),shooter:snapshotPlayer(ball.shooter),
      fromShot:!!ball.daTiro,inGoal:!!ball.inRete,shot:snapshotShot(ball)},
    highlight:highlight?{id:highlight.id}:null,
    replay:replay?{id:replay.id,phase:replay.fase,celebration:!!replay.esultanza,
      remainingMs:Number.isFinite(replay.remainingMs)&&replay.remainingMs>=0?replay.remainingMs:null}:null,
    shootout:shootout?{score:shootout.gol.slice(),attempts:shootout.tentativi.map(t=>({...t})),
      ended:!!shootout.terminati,winner:shootout.vincitore,phase:shootout.fase}:null});
}
