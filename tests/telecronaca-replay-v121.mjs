import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCommentaryAdapter } from '../src/telecronaca/adapter.js';
import { snapshotMatch, snapshotPlayer, snapshotShot } from '../src/telecronaca/contesto.js';
import { emettiSegnale } from '../src/telecronaca/segnali.js';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';
import { DEFAULT_CONFIG, prepareEvent, staleReason } from '../src/telecronaca/regia.js';
import { resolvePhrase } from '../src/telecronaca/selettore.js';

const goalPhrases=JSON.parse(readFileSync(new URL('../src/telecronaca/dati/frasi-audio-v121.json',import.meta.url),'utf8')).phrases;

let cases=0;
function fixture(){
  const teams=[{idx:0,name:'Italia',short:'ITA',dir:1,score:0,players:[]},
    {idx:1,name:'Ungheria',short:'HUN',dir:-1,score:0,players:[]}];
  for(const t of teams)t.players=[0,1,2].map(i=>({uid:`body:${t.idx}:${i}`,name:i?'Tiratore '+i:'Portiere',
    num:i+1,team:t,isGK:i===0,scheda:{id:`profile:${t.idx}:${i}`,gol:0,tiriP:0},mano:'S',
    stamina:1,x:4,z:1,fx:t.dir,fz:0}));
  const game={state:'play',period:1,clock:180,shot:28,time:0,possTeam:teams[0]};
  const ball={state:'held',holder:teams[0].players[1],kind:null,revisioneTiro:0};
  let time=0,replay=null,listener;
  const events=[],errors=[];
  const adapter=createCommentaryAdapter({now:()=>time,
    readState:()=>snapshotMatch({game,ball,teams,stat:{squadre:[]},replay,generation:1,halfLength:12.5}),
    subscribeAnnouncements:f=>{listener=f;return ()=>{};},onEvent:e=>events.push(e),onDebug:e=>errors.push(e)});
  function shot(p=teams[0].players[1],extra={}){
    Object.assign(ball,{state:'flight',holder:null,kind:'shot',shooter:p,daTiro:true,skipped:false,
      rimbalzo:false,lob:false,toccoDifesa:null,toccoPortiere:false,tipoTiro:'centroboa',gkFuoriPosto:0.9});
    ball.revisioneTiro++;
    ball.tiroReplay={uid:p.uid,nome:p.name,numero:p.num,squadra:p.team.short,tipo:'beduina',
      distanza:3.5,rigore:false,tiroX:p.x,tiroZ:p.z,...extra};
    emettiSegnale('shot_released',{shooter:snapshotPlayer(p),shot:snapshotShot(ball)});
    return events.at(-1);
  }
  function goal(){teams[0].score++;listener('gol','Gol',{titolo:'Gol',p:ball.shooter,squadra:teams[0]});
    game.state='stop';ball.state='dead';return events.at(-1);}
  function showReplay(id=1){replay={id,fase:'replay'};time+=2400;adapter.poll();return events.at(-1);}
  return {teams,game,ball,events,errors,adapter,shot,goal,showReplay,
    native:(type,title,p)=>listener(type,title,{titolo:title,p,squadra:p?.team}),
    set replay(value){replay=value;},set time(value){time=value;}};
}
function check(name,run){
  const f=fixture();try{run(f);assert.deepEqual(f.errors,[],'nessuna eccezione nascosta dall’isolamento osservativo');cases++;console.log('PASS',name);}finally{f.adapter.dispose();}
}

check('rilascio congelato: mano, gesto e misure; intenzione rimbalzo distinta dal contatto',f=>{
  const event=f.shot();
  assert.ok(event.facts.includes('shot.gesture.beduina'));
  assert.ok(event.facts.includes('shot.actualCloseRangeOrigin'));
  assert.ok(event.facts.includes('shot.leftHandedAtRelease'));
  assert.ok(event.facts.includes('shot.goalkeeperOutOfPositionAtRelease'));
  assert.equal(event.subjectIds.shooter,'ITA:profile:0:1');
  const before=snapshotShot(f.ball);f.ball.revisioneTiro++;f.ball.skipped=true;
  const after=snapshotShot(f.ball);assert.equal(before.releaseKey,after.releaseKey);
  assert.equal(before.bounced,false);assert.equal(after.bounced,true);
  assert.equal(event.shot.bounced,false);assert.ok(Object.isFrozen(event.subjectIds));
});

check('gol con rimbalzo conserva identità/rigore e replay usa i fatti del gol',f=>{
  const player=f.teams[0].players[1],shot=f.shot(player,{rigore:true});
  f.ball.revisioneTiro++;f.ball.skipped=true;
  const goal=f.goal();assert.equal(goal.type,'penalty_goal');assert.equal(goal.chainId,shot.chainId);
  assert.equal(goal.subjectIds.shooter,'ITA:profile:0:1');
  player.name='Sostituto';player.mano='D';player.scheda.id='sub';
  f.ball.gkFuoriPosto=0;f.ball.tiroReplay.tipo='sciarpa';f.ball.skipped=false;
  const replay=f.showReplay();
  assert.equal(replay.chainId,goal.chainId);assert.equal(replay.subjectIds.shooter,goal.subjectIds.shooter);
  assert.equal(replay.roles.shooter,'Tiratore 1');assert.equal(replay.replayId,1);
  for(const fact of ['replay.confirmedGoalAction','shot.gesture.beduina','shot.wasRegulationPenalty',
    'shot.bounceObserved','shot.leftHandedAtRelease','shot.goalkeeperOutOfPositionAtRelease'])assert.ok(replay.facts.includes(fact),fact);
  assert.equal(replay.facts.includes('shot.gesture.sciarpa'),false);
  assert.equal(replay.facts.some(fact=>/assist|fake|finta/i.test(fact)),false);
  assert.equal(replay.shot.goalkeeperDisplacement,0.9);assert.ok(Object.isFrozen(replay.shot));
});

check('le clip gol di rimbalzo e sinistra usano i fatti del tiratore congelato',f=>{
  const player=f.teams[0].players[1];f.shot(player);f.ball.skipped=true;f.ball.revisioneTiro++;
  player.name='Sostituto';player.mano='D';player.scheda.id='sub';
  const goal=f.goal();
  assert.ok(goal.facts.includes('shot.bounceObserved'));assert.ok(goal.facts.includes('shot.leftHandedAtRelease'));
  assert.equal(goal.facts.includes('shot.rightHandedAtRelease'),false);
  assert.equal(goal.roles.actor,'Tiratore 1');assert.equal(goal.roles.shooter,'Tiratore 1');
  assert.equal(goal.subjectIds.actor,'ITA:profile:0:1');assert.equal(goal.subjectIds.shooter,'ITA:profile:0:1');
  assert.equal(goal.subjectIds.goalkeeper,null);
  for(const id of ['w7v121_goal_bounce','w7v121_goal_left']){
    const phrase=goalPhrases.find(p=>p.id===id);assert.ok(phrase);assert.equal(resolvePhrase(phrase,goal).ok,true,id);
  }
});

check('senza rilascio osservato il gol non inventa mano o rimbalzo dalle clip',f=>{
  const player=f.teams[0].players[1];
  Object.assign(f.ball,{state:'flight',kind:'shot',shooter:player,skipped:true,revisioneTiro:1,
    tiroReplay:{uid:player.uid,nome:player.name,numero:player.num,squadra:player.team.short,tipo:'beduina',distanza:3.5}});
  const goal=f.goal();assert.equal(goal.shot,null);assert.equal(goal.subjectIds.shooter,null);
  for(const id of ['w7v121_goal_bounce','w7v121_goal_left'])assert.equal(resolvePhrase(goalPhrases.find(p=>p.id===id),goal).ok,false,id);
  assert.equal(goal.facts.includes('shot.bounceObserved'),false);assert.equal(goal.facts.includes('shot.leftHandedAtRelease'),false);
});

check('presa GK prima dell’annuncio conserva il rigore parato e il suo tiratore',f=>{
  const shot=f.shot(undefined,{rigore:true}),gk=f.teams[1].players[0];
  Object.assign(f.ball,{state:'held',kind:null,holder:gk});f.game.possTeam=gk.team;
  emettiSegnale('ball_received',{receiver:snapshotPlayer(gk),wasSprint:false,changed:true,passRevision:null});
  f.native('parata','Parata!',gk);
  const save=f.events.at(-1);assert.equal(save.type,'penalty_saved');assert.equal(save.chainId,shot.chainId);
  assert.ok(save.facts.includes('shot.wasRegulationPenalty'));assert.ok(save.facts.includes('save.heldConfirmed'));
  assert.equal(save.roles.shooter,'Tiratore 1');assert.equal(save.subjectIds.shooter,'ITA:profile:0:1');
  assert.equal(save.subjectIds.goalkeeper,'HUN:profile:1:0');
});

check('un passaggio successivo alla presa chiude l’identità del rigore precedente',f=>{
  f.shot(undefined,{rigore:true});const gk=f.teams[1].players[0];
  Object.assign(f.ball,{state:'held',kind:null,holder:gk});f.game.possTeam=gk.team;
  emettiSegnale('pass_released',{shooter:snapshotPlayer(gk),revision:99});
  emettiSegnale('ball_received',{receiver:snapshotPlayer(gk),wasSprint:false,changed:false,passRevision:99});
  f.native('parata','Parata!',gk);
  const save=f.events.at(-1);assert.equal(save.type,'save');assert.equal(save.subjectIds.shooter,null);
  assert.equal(save.facts.includes('shot.wasRegulationPenalty'),false);
});

check('una presa GK con rilascio incoerente non recupera il vecchio rigore',f=>{
  f.shot(undefined,{rigore:true});const gk=f.teams[1].players[0];
  f.ball.tiroReplay={...f.ball.tiroReplay,nome:'Altro rilascio'};f.ball.revisioneTiro++;
  Object.assign(f.ball,{state:'held',kind:null,holder:gk});f.game.possTeam=gk.team;
  emettiSegnale('ball_received',{receiver:snapshotPlayer(gk),wasSprint:false,changed:true,passRevision:null});
  f.native('parata','Parata!',gk);
  const save=f.events.at(-1);assert.equal(save.type,'save');assert.equal(save.subjectIds.shooter,null);
  assert.equal(save.facts.includes('shot.wasRegulationPenalty'),false);
});

check('muro e acqua non si confondono; sciarpa conserva il proprio gesto',f=>{
  f.shot(undefined,{tipo:'sciarpa'});f.ball.revisioneTiro++;f.ball.toccoDifesa=f.teams[1];
  f.ball.toccoPortiere=false;f.ball.rimbalzo=true;
  f.goal();const replay=f.showReplay();
  assert.ok(replay.facts.includes('shot.gesture.sciarpa'));
  assert.ok(replay.facts.includes('shot.defenderTouchObserved'));
  assert.equal(replay.facts.includes('shot.bounceObserved'),false);
  assert.equal(replay.facts.includes('shot.goalkeeperTouchObserved'),false);
});

check('dati mancanti non producono distanza ravvicinata, gesto o posizione del portiere',f=>{
  f.ball.gkFuoriPosto=undefined;f.ball.distTiro=undefined;
  const missing=snapshotShot(f.ball);assert.equal(missing.distance,null);assert.equal(missing.type,null);
  f.ball.state='flight';f.ball.kind='shot';f.ball.shooter=f.teams[0].players[1];
  emettiSegnale('shot_released',{shooter:snapshotPlayer(f.ball.shooter),shot:missing});
  const event=f.events.at(-1);
  assert.equal(event.facts.includes('shot.actualCloseRangeOrigin'),false);
  assert.equal(event.facts.some(fact=>fact.startsWith('shot.gesture.')),false);
  assert.equal(event.facts.includes('shot.goalkeeperOutOfPositionAtRelease'),false);
});

check('due tiri identici restano due catene; il replay commenta soltanto l’ultimo',f=>{
  const first=f.shot(),second=f.shot();
  assert.notEqual(first.chainId,second.chainId);assert.equal(first.shot.releaseKey,second.shot.releaseKey);
  const goal=f.goal(),replay=f.showReplay();assert.equal(goal.chainId,second.chainId);
  assert.equal(replay.chainId,second.chainId);assert.notEqual(replay.chainId,first.chainId);
});

check('corpo riutilizzato e rilascio diverso non recuperano l’identità del vecchio tiro',f=>{
  f.shot();const player=f.teams[0].players[1];
  player.name='Nuovo';player.scheda.id='new';f.ball.revisioneTiro++;
  f.ball.tiroReplay={...f.ball.tiroReplay,nome:'Nuovo'};
  const goal=f.goal(),replay=f.showReplay();
  assert.equal(goal.subjectIds.shooter,null);assert.equal(replay.subjectIds.shooter,null);
  assert.equal(replay.shot,null);assert.equal(replay.facts.includes('shot.gesture.beduina'),false);
});

check('tiro scaduto o seguito da passaggio non fornisce analisi tecnica al gol',f=>{
  f.shot();f.game.time=16;f.goal();const replay=f.showReplay();
  assert.equal(replay.shot,null);
  f.replay=null;f.adapter.poll();f.game.state='play';f.game.time=17;
  f.shot();emettiSegnale('pass_released',{shooter:snapshotPlayer(f.teams[0].players[1]),revision:99});
  f.goal();const second=f.showReplay(2);assert.equal(second.shot,null);
});

check('eventi estranei e replay differente non ereditano la catena del tiro',f=>{
  const shot=f.shot();f.native('timeout','Time-out',f.teams[0].players[1]);
  assert.notEqual(f.events.at(-1).chainId,shot.chainId);
  f.goal();const first=f.showReplay();f.replay={id:2,fase:'replay'};f.adapter.poll();
  const second=f.events.at(-1);assert.equal(second.type,'replay');assert.notEqual(second.chainId,first.chainId);
  assert.equal(second.facts.includes('replay.confirmedGoalAction'),false);assert.equal(second.shot,null);
});

check('Salta e ID diverso invalidano replay in coda, attivo e analisi derivata dal gol',f=>{
  f.shot();const goal=f.goal(),replay=f.showReplay();
  const config={...DEFAULT_CONFIG},prepared=prepareEvent(replay,replay.context,2400,config,1);
  const goalPrepared=prepareEvent(goal,goal.context,0,config,2);
  f.replay=null;f.ball.state='held';f.adapter.poll();const after=f.adapter.getSnapshot();
  for(const playing of [false,true]){
    assert.equal(staleReason(prepared,after,2500,config,{playing}),'stale-replay');
    assert.equal(staleReason(goalPrepared,after,2500,config,{playing,analysis:true}),'stale-replay');
    assert.equal(staleReason(goalPrepared,after,2500,config,{playing}),null,'A può concludere il gol');
    assert.equal(staleReason(prepared,{...replay.context,replay:{id:2,phase:'replay'}},2500,config,{playing}),'stale-replay');
  }
});

check('la clip tecnica del replay viene fermata anche prima di una nuova azione',f=>{
  f.shot();const goal=f.goal(),replay=f.showReplay();let active,stops=0;
  const engine=createCommentaryEngine({clock:()=>2400,
    phrases:[{id:'a',event:'goal',text:'Gol.',speaker:'play_by_play',requiredFacts:[]},
      {id:'b',event:'replay',text:'Beduina.',speaker:'analyst',requiredFacts:['shot.gesture.beduina']}],
    config:{minGapMs:0,analystGapMs:0,analystRatio:1,familyCooldownMs:0},
    output:{canPlay:()=>true,play(u,callbacks){active=callbacks;return {stop(){stops++;}};}}});
  engine.setContext(goal.context);engine.push(goal);active.onEnd();
  engine.setContext(replay.context);engine.push(replay);assert.equal(engine.getDebug().active?.speaker,'analyst');
  f.replay=null;f.ball.state='held';f.adapter.poll();engine.setContext(f.adapter.getSnapshot());
  assert.equal(engine.getDebug().active,null);assert.equal(stops,1);engine.dispose();
});

check('anche B derivato dal gol si ferma su Salta e non riparte dalla coda',f=>{
  f.shot();const goal=f.goal(),replay=f.showReplay();let active,stops=0;
  const engine=createCommentaryEngine({clock:()=>2400,
    phrases:[{id:'a',event:'goal',text:'Gol.',speaker:'play_by_play',requiredFacts:[]},
      {id:'b',event:'goal',text:'Rete del vantaggio.',speaker:'analyst',requiredFacts:[]}],
    config:{minGapMs:0,analystGapMs:0,analystRatio:1,familyCooldownMs:0},
    output:{canPlay:()=>true,play(u,callbacks){active=callbacks;return {stop(){stops++;}};}}});
  engine.setContext(goal.context);engine.push(goal);active.onEnd();
  engine.setContext(replay.context);engine.pump();
  assert.equal(engine.getDebug().active?.sourceEvent.type,goal.type);
  assert.equal(engine.getDebug().active?.speaker,'analyst');
  f.replay=null;f.ball.state='held';f.adapter.poll();engine.setContext(f.adapter.getSnapshot());
  assert.equal(engine.getDebug().active,null);assert.equal(stops,1);assert.equal(engine.pump(),null);engine.dispose();
});

console.log(`PASS replay telecronaca v1.21: ${cases} verifiche`);
