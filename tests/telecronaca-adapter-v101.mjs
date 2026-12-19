import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';
import { resolvePhrase } from '../src/telecronaca/selettore.js';
import { createCommentaryAdapter } from '../src/telecronaca/adapter.js';
import { dettaglioGolTecnico, snapshotMatch, snapshotPlayer, snapshotShot } from '../src/telecronaca/contesto.js';
import { ascoltaSegnali, emettiSegnale, haOsservatori } from '../src/telecronaca/segnali.js';

let cases=0;
function fixture(){
  const teams=[{idx:0,name:'Italia',short:'ITA',codice:'ITA',score:0,players:[]},
    {idx:1,name:'Ungheria',short:'HUN',codice:'HUN',score:0,players:[]}];
  for(const t of teams)t.players=[0,1,2].map(i=>({uid:`body${t.idx}:${i}`,name:i?'Tiratore '+t.idx:'Portiere '+t.idx,
    num:i+1,team:t,isGK:i===0,scheda:{id:`profile${t.idx}:${i}`,gol:0,tiriP:0},stamina:.8,pf:0,x:3,z:2,fx:1,fz:0}));
  const game={state:'menu',period:1,clock:180,shot:28,time:0,possTeam:null};
  const ball={state:'free',kind:null,holder:null,shooter:null,revisioneTiro:1};
  let generation=1,time=0,replay=null,listener=null,context=null;
  const events=[],errors=[];
  const adapter=createCommentaryAdapter({now:()=>time,
    readState:()=>snapshotMatch({game,ball,teams,stat:{squadre:[]},periodLength:180,replay,generation}),
    onContext:c=>{context=c;},onEvent:e=>{assert.equal(context.matchId,e.context.matchId);assert.deepEqual(context.score,e.context.score);events.push(e);},
    subscribeAnnouncements:f=>{listener=f;return()=>{listener=null;};},onDebug:e=>errors.push(e)});
  const native=(type,title,p=null,team=p?.team,detail='',extra=null)=>listener(type,title,{titolo:title,p,squadra:team,dettaglio:detail,extra});
  const shot=(p=teams[0].players[1],extra={})=>{
    ball.state='flight';ball.kind='shot';ball.shooter=p;ball.daTiro=true;ball.revisioneTiro++;
    ball.tiroReplay={uid:p.uid,nome:p.name,numero:p.num,squadra:p.team.short,tipo:'shot',distanza:6,rigore:false,...extra};
    emettiSegnale('shot_released',{shooter:snapshotPlayer(p),shot:snapshotShot(ball)});
  };
  return {teams,game,ball,adapter,native,events,errors,shot,
    get context(){return context;},set time(v){time=v;},set replay(v){replay=v;},set generation(v){generation=v;}};
}
function check(name,run){
  const f=fixture();
  try{run(f);cases++;console.log('PASS',name);}finally{f.adapter.dispose();}
}

check('snapshot immutabile e identità del profilo distinta dal corpo',f=>{
  const old=f.context.teams[0].players[1],p=f.teams[0].players[1];
  p.name='Sostituto';p.scheda.id='new';
  assert.notEqual(snapshotPlayer(p).identity,old.identity);assert.equal(old.name,'Tiratore 0');assert.ok(Object.isFrozen(old));
});
check('contesto aggiornato prima del gol e rilascio conservato dopo cambio',f=>{
  f.game.state='play';const p=f.teams[0].players[1];f.shot(p);
  p.name='Sostituto';p.scheda.id='other';f.teams[0].score=1;f.native('gol','Gol',p);
  const goal=f.events.at(-1);assert.equal(goal.type,'lead_change');assert.equal(goal.roles.actor,'Tiratore 0');
  assert.deepEqual(goal.context.score,[1,0]);assert.equal(goal.variables.goals,undefined);
  assert.equal(goal.facts.includes('player_hat_trick'),false);assert.equal(goal.priority,100);
});
check('passaggio solo dopo ricezione e sender congelato al lancio',f=>{
  const sender=f.teams[0].players[1],receiver=f.teams[0].players[2];
  emettiSegnale('pass_released',{shooter:snapshotPlayer(sender),revision:5});
  sender.name='Altro';
  assert.equal(f.events.length,0);
  emettiSegnale('ball_received',{receiver:snapshotPlayer(receiver),passRevision:5});
  assert.equal(f.events.at(-1).type,'pass');assert.equal(f.events.at(-1).roles.actor,'Tiratore 0');
  const count=f.events.length;emettiSegnale('ball_received',{receiver:snapshotPlayer(receiver),passRevision:8});
  assert.equal(f.events.length,count,'nessun passaggio inventato senza lancio osservato');
});
check('muro non è una parata del portiere',f=>{
  f.native('parata','Muro!',f.teams[1].players[1]);
  assert.equal(f.events.at(-1).type,'block');
  assert.ok(f.events.at(-1).facts.includes('shot.defenderContactConfirmed'));
  assert.equal(f.events.some(e=>e.type==='save'),false);
  assert.equal(f.events.at(-1).facts.includes('shot.finalOutcomeNoGoal'),false);
});
check('respinta che diventa gol non annunciata come tiro fallito',f=>{
  f.shot();f.native('parata','Parata!',f.teams[1].players[0],undefined,'respinta');
  assert.equal(f.events.some(e=>e.type==='save'),false);
  f.teams[0].score++;f.native('gol','Gol',f.teams[0].players[1]);
  f.ball.state='dead';f.adapter.poll();assert.equal(f.events.some(e=>e.type==='save'),false);
});
check('respinta risolta soltanto quando il pallone è ripreso',f=>{
  f.shot();f.native('parata','Parata!',f.teams[1].players[0],undefined,'respinta');
  f.adapter.poll();assert.equal(f.events.some(e=>e.type==='save'),false);
  f.ball.state='held';f.ball.holder=f.teams[0].players[2];f.adapter.poll();
  const save=f.events.at(-1);assert.equal(save.type,'save');assert.ok(save.facts.includes('shot.finalOutcomeNoGoal'));
});
check('respinta confermata dal motore prima del fischio di rimessa',f=>{
  f.shot();const shot=f.events.at(-1),gk=f.teams[1].players[0];
  f.native('parata','Parata!',gk,undefined,'respinta',{esitoConfermato:true});
  const save=f.events.at(-1);
  assert.equal(save.type,'save');assert.equal(save.chainId,shot.chainId);
  assert.ok(save.facts.includes('save.actualReboundNotHeld'));
  assert.ok(!save.facts.includes('save.heldConfirmed'));
  f.ball.state='dead';f.adapter.poll();
  assert.equal(f.events.filter(e=>e.type==='save').length,1);
});
check('il portiere può recuperare la propria respinta senza aver bloccato il tiro',f=>{
  f.shot();const gk=f.teams[1].players[0];f.ball.state='held';f.ball.holder=gk;
  f.native('parata','Parata!',gk,undefined,'respinta',{esitoConfermato:true});
  const save=f.events.at(-1);assert.equal(save.type,'save');
  assert.ok(save.facts.includes('save.actualReboundNotHeld'));
  assert.ok(!save.facts.includes('save.heldConfirmed'));
});
check('palo non certifica un esito senza gol',f=>{
  f.shot();f.native('legno','Palo!',f.teams[0].players[1]);
  assert.equal(f.events.at(-1).type,'post');assert.equal(f.events.at(-1).facts.includes('shot.finalOutcomeNoGoal'),false);
});
check('falli personali mantengono temporanea e definitiva distinte',f=>{
  const p=f.teams[1].players[1];p.pf=2;f.native('espulsione','Espulsione',p);assert.equal(f.events.at(-1).type,'second_personal_foul');
  p.pf=3;f.native('espulsione','Espulsione',p);assert.equal(f.events.at(-1).type,'third_personal_foul');
  assert.equal(f.events.at(-1).facts.includes('sanction.notPermanentExit'),false);
});
check('storia incompleta non produce massimo vantaggio o parziale',f=>{
  f.teams[0].score=5;f.game.time=60;f.generation=2;f.adapter.poll();
  f.shot();f.teams[0].score=6;f.native('gol','Gol',f.teams[0].players[1]);
  const goal=f.events.at(-1);assert.equal(goal.type,'goal');assert.equal(goal.facts.includes('full_history'),false);
});
check('replay condivide catena gol e fine gara lo aspetta',f=>{
  f.game.state='play';f.shot();f.teams[0].score=1;f.native('gol','Gol',f.teams[0].players[1]);const chain=f.events.at(-1).chainId;
  f.game.state='over';f.replay={id:1,fase:'replay'};f.adapter.poll();
  assert.equal(f.events.at(-1).type,'replay');assert.equal(f.events.at(-1).chainId,chain);
  assert.equal(f.events.some(e=>e.type==='match_end'),false);
  f.replay=null;f.adapter.poll();assert.equal(f.events.at(-1).type,'match_end');
  const count=f.events.length;f.adapter.poll();assert.equal(f.events.length,count);
});
check('rigori finali non modificano il punteggio dei regolamentari',f=>{
  f.teams[0].score=f.teams[1].score=7;
  f.game.rigoriFinali={gol:[1,0],tentativi:[{squadra:0,num:2,nome:'Tiratore 0',gol:true,esito:'gol'}],fase:'attesa',terminati:false,vincitore:null};
  f.native('rigore','Gol ai rigori',f.teams[0].players[1]);const goal=f.events.at(-1);
  assert.equal(goal.type,'shootout_goal');assert.equal(goal.variables.score,'1 a 0');assert.deepEqual(goal.context.score,[7,7]);
  f.game.rigoriFinali.tentativi.push({squadra:1,num:2,nome:'Tiratore 1',gol:false,esito:'respinta'});
  f.native('rigore','Rigore non trasformato',f.teams[1].players[1]);
  assert.equal(f.events.some(e=>e.type==='shootout_save'),false,'respinta di un difensore non è necessariamente parata');
});
check('avviso cronometro unico nella stessa finestra bassa',f=>{
  f.game.state='play';f.game.possTeam=f.teams[0];f.game.shot=5;f.adapter.poll();
  for(let i=0;i<5;i++){f.game.time+=.2;f.game.shot-=.2;f.adapter.poll();}
  assert.equal(f.events.filter(e=>e.type==='shot_clock_low').length,1);
});
check('rigore realizzato conserva gesto e transizione del punteggio',f=>{
  for(const [index,before,transition] of [[0,[0,0],'lead_change'],[1,[1,2],'equalizer'],[2,[0,2],'deficit_reduced']]){
    f.teams.forEach((t,i)=>{t.score=before[i];});f.generation=10+index;f.adapter.poll();
    f.shot(f.teams[0].players[1],{rigore:true});f.teams[0].score++;
    f.native('gol','Gol',f.teams[0].players[1]);const goal=f.events.at(-1);
    assert.equal(goal.type,'penalty_goal');assert.ok(goal.facts.includes('shot.wasRegulationPenalty'));
    assert.deepEqual(goal.alternativeTypes,[transition,'goal']);
  }
});
check('serie usa il proprio punteggio senza qualificatori del quarto periodo',f=>{
  f.teams[0].score=f.teams[1].score=7;f.game.period=4;f.game.clock=0;
  f.game.rigoriFinali={gol:[3,2],tentativi:[{squadra:0,num:2,nome:'Tiratore 0',gol:true,esito:'gol'}],fase:'attesa',terminati:false,vincitore:null};
  f.native('rigore','Gol ai rigori',f.teams[0].players[1]);const goal=f.events.at(-1);
  assert.equal(goal.variables.score,'3 a 2');assert.ok(goal.facts.includes('one_goal_gap'));
  for(const fact of ['late_game','final_period','period.isFinalRegulation','two_goal_gap'])assert.equal(goal.facts.includes(fact),false,fact);
  assert.deepEqual(goal.context.score,[7,7],'il contesto mantiene distinto il punteggio regolamentare');
});
check('sotto braccio richiede passaggio reale e rete della stessa azione',f=>{
  const t=f.teams[0],p=t.players[1],fatto='trajectory.ballPassedBelowActualGoalkeeperArm';
  f.ball.varianteTiro='sottoBraccio'; f.shot(p);
  assert(!f.events.at(-1).facts.includes(fatto),'mirare sotto il braccio non basta');
  t.score++; f.native('gol','Gol',p);
  assert(!f.events.at(-1).facts.includes(fatto));
  assert.equal(dettaglioGolTecnico(f.ball,t),'');
  f.ball.varianteTiro=null;  // un tiro teso può trovare il varco anche senza averlo mirato
  f.shot(p); f.ball.inRete=true; f.ball.sottoBraccioConfermato=true;
  t.score++; f.native('gol','Gol',p);
  const gol=f.events.at(-1);
  assert(gol.facts.includes(fatto)); assert(gol.alternativeTypes.includes('goal_under_arm'));
  assert.equal(dettaglioGolTecnico(f.ball,t),'Trova lo spazio sotto il braccio del portiere!');
  assert.equal(dettaglioGolTecnico(f.ball,f.teams[1]),'');
  f.game.state='stop'; f.replay={id:5,fase:'replay'}; f.adapter.poll();
  assert(f.events.at(-1).facts.includes(fatto));
  assert.equal(f.events.at(-1).chainId,gol.chainId);
});

check('una deviazione successiva non diventa un gol sotto braccio',f=>{
  const t=f.teams[0],p=t.players[1];
  f.ball.varianteTiro='sottoBraccio'; f.shot(p);
  f.ball.inRete=true; f.ball.sottoBraccioConfermato=true; f.ball.kind='rebound';
  f.ball.toccoPortiere=true; t.score++; f.native('gol','Gol',p);
  assert(!f.events.at(-1).alternativeTypes.includes('goal_under_arm'));
  assert.equal(dettaglioGolTecnico(f.ball,t),'');
});

check('controtempo di ritmo distinto dal lato lasciato e dalla ricaduta',f=>{
  const t=f.teams[0],p=t.players[1];
  for(const [variante,fatto] of [
    ['controtempoLato','shot.intoSideKeeperIsLeavingAtRelease'],
    ['controtempoRicaduta','shot.duringKeeperDescentAfterFeint'],
    ['controtempoRitmo','gesture.actualPauseThenRestartMeasured'],
  ]){
    f.ball.varianteTiro=variante; f.shot(p);
    const rilascio=f.events.at(-1);
    assert(rilascio.facts.includes(fatto));
    assert.equal(rilascio.facts.includes('gesture.sameShotSequence'),variante==='controtempoRitmo');
    assert([rilascio.type,...rilascio.alternativeTypes].includes('shot'),'resta disponibile la chiamata audio del tiro');
    assert.equal(rilascio.type==='shot_timing_disruption',variante==='controtempoRitmo');
  }
  f.shot(p,{rigore:true});
  assert.equal(f.events.at(-1).facts.includes('gesture.actualPauseThenRestartMeasured'),false);
});
const [catalog,manifest]=await Promise.all(['frasi-audio-v123','audio-v123'].map(async nome=>
  JSON.parse(await readFile(new URL('../src/telecronaca/dati/'+nome+'.json',import.meta.url),'utf8'))));
const registrate=applicaCurazione(catalogoPartita({catalog,manifest,teams:[]}).phrases);
check('le due azioni conservano una frase registrata con il suo testo e le sue guardie',f=>{
  const t=f.teams[0],p=t.players[1];
  f.ball.varianteTiro='controtempoRitmo'; f.shot(p);
  const tiro=registrate.find(p=>p.id==='w7v104_shot_play_by_play_001');
  assert.deepEqual(resolvePhrase(tiro,f.events.at(-1)),{ok:true,text:'Tira!'});
  f.ball.varianteTiro=null; f.shot(p);
  f.ball.sottoBraccioConfermato=true; f.ball.inRete=true; t.score++; f.native('gol','Gol',p);
  const gol=f.events.at(-1);
  assert(gol.alternativeTypes.includes('goal_under_arm'));
  const rete=registrate.find(p=>p.id==='goal_471');
  assert.deepEqual(resolvePhrase(rete,gol),{ok:true,text:'Pallone in fondo alla rete!'});
  assert.equal(resolvePhrase(rete,{...gol,facts:[]}).ok,false);
});
const off=ascoltaSegnali(()=>{throw new Error('test');});
assert.doesNotThrow(()=>emettiSegnale('test',{}));off();assert.equal(haOsservatori(),false);
console.log(`Telecronaca adapter: ${cases} scenari PASS + isolamento osservatori`);
