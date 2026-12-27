import assert from 'node:assert/strict';
import { createCommentaryAdapter } from '../src/telecronaca/adapter.js';
import { snapshotMatch, snapshotPlayer, snapshotShot } from '../src/telecronaca/contesto.js';
import { emettiSegnale } from '../src/telecronaca/segnali.js';

let cases=0;
function fixture(){
  const teams=[{idx:0,name:'Italia',short:'ITA',codice:'ITA',score:0,players:[]},
    {idx:1,name:'Ungheria',short:'HUN',codice:'HUN',score:0,players:[]}];
  for(const t of teams)t.players=[0,1,2].map(i=>({uid:`body:${t.idx}:${i}`,name:`Giocatore ${t.idx}:${i}`,
    num:i+1,team:t,isGK:i===0,scheda:{id:`profile:${i}`},pf:0,excluded:false,x:0,z:0}));
  const game={state:'play',period:1,clock:180,shot:28,time:0,possTeam:teams[0]};
  const ball={state:'held',holder:teams[0].players[1],revisioneTiro:1};
  const events=[],errors=[];
  let listener,generation=1;
  const adapter=createCommentaryAdapter({now:()=>1000,
    readState:()=>snapshotMatch({game,ball,teams,stat:{squadre:[]},generation}),
    subscribeAnnouncements:f=>{listener=f;return()=>{listener=null;};},
    onEvent:e=>events.push(e),onDebug:e=>errors.push(e)});
  // cronaca.annuncia supplies these structured native fields before displaying
  // its text. Tests keep the exact titles used by the gameplay modules.
  const native=(tipo,titolo,{p=null,squadra=p?.team??null,dettaglio=''}={})=>{
    const n={tipo,titolo,p,squadra,dettaglio};listener(tipo,titolo,n);return n;
  };
  return {teams,game,ball,events,errors,adapter,native,
    repeat:n=>listener(n.tipo,n.titolo,n),nextMatch:()=>{generation++;adapter.poll();}};
}
function check(name,run){
  const f=fixture();
  try{run(f);assert.deepEqual(f.errors,[]);cases++;console.log('PASS',name);}
  finally{f.adapter.dispose();}
}
const has=(event,fact)=>assert.ok(event.facts.includes(fact),fact);
const lacks=(event,...facts)=>facts.forEach(fact=>assert.equal(event.facts.includes(fact),false,fact));

check('recuperi nativi distinti, identità congelata e nessun passaggio dedotto',f=>{
  const actor=f.teams[1].players[1];
  for(const [title,type,fact] of [
    ['Intercetto!','interception','recovery.interceptionConfirmed'],
    ['Palla rubata!','steal','recovery.stealConfirmed'],
    ['Palla rubata al centroboa','center_steal','recovery.centerDuelStealConfirmed'],
  ]){
    f.native('possesso',title,{p:actor});const event=f.events.at(-1);
    assert.equal(event.type,type);assert.equal(event.variables.team,'Ungheria');
    assert.equal(event.subjectIds.actor,'HUN:profile:1');
    has(event,'possession.defensiveRecoveryConfirmed');has(event,'recovery.playerAndTeamVerified');has(event,fact);
    lacks(event,'pass.receptionConfirmed','shot.finalOutcomeNoGoal');
    assert.equal(event.ttl,1600);assert.equal(event.priority,35);
  }
  const event=f.events.at(-1);actor.name='Nuovo nome';actor.scheda.id='sostituto';
  assert.equal(event.roles.actor,'Giocatore 1:1');assert.equal(event.subjectIds.actor,'HUN:profile:1');
  assert.ok(Object.isFrozen(event));assert.ok(Object.isFrozen(event.context.teams[1].players[1]));
});

check('suggerimenti e titoli simili non diventano fatti di partita',f=>{
  const p=f.teams[0].players[1];
  for(const [tipo,titolo] of [
    ['avviso','Intercetto!'],['avviso','Palla rubata!'],['info','Muro!'],['possesso','Intercetto'],
    ['avviso',"Tempo d'azione scaduto"],['info',"Tiro d'angolo"],['ripresa','Palla fuori: rimessa'],
    ['avviso','Cambio'],['info','Cambio consigliato'],['avviso','Rientro'],
    ['avviso','Espulsioni simultanee'],['avviso','Cartellino giallo'],['info','Vantaggio'],
    ['avviso','Vantaggio: continua'],['avviso','Palla protetta'],['avviso','Finta riuscita!'],
    ['avviso','Rigore: muovi il mirino e tieni TIRO'],
  ])f.native(tipo,titolo,{p,squadra:p.team});
  assert.equal(f.events.length,0);
});

check('recupero senza identità stabile o squadra coerente non attribuisce un giocatore',f=>{
  const p=f.teams[0].players[1];
  f.native('possesso','Intercetto!');
  f.native('possesso','Palla rubata!',{p,squadra:f.teams[1]});
  p.scheda.id=null;f.native('possesso','Palla rubata al centroboa',{p});
  assert.equal(f.events.length,0);
});

check('il muro può diventare gol e non certifica parata o tiro fallito',f=>{
  const shooter=f.teams[0].players[1],defender=f.teams[1].players[1];
  f.ball.state='flight';f.ball.kind='shot';f.ball.shooter=shooter;f.ball.daTiro=true;
  f.ball.tiroReplay={uid:shooter.uid,nome:shooter.name,numero:shooter.num,squadra:'ITA',tipo:'shot',distanza:6};
  emettiSegnale('shot_released',{shooter:snapshotPlayer(shooter),shot:snapshotShot(f.ball)});
  f.native('parata','Muro!',{p:defender});const block=f.events.at(-1);
  assert.equal(block.type,'block');has(block,'shot.defenderContactConfirmed');
  has(block,'contact.playerIsOutfieldDefender');has(block,'contact.actualDefenderHandOrArmContact');
  lacks(block,'shot.finalOutcomeNoGoal','shot.finalOutcomeResolved','shot.goalkeeperContactConfirmed');
  f.teams[0].score=1;f.native('gol','Gol',{p:shooter,squadra:shooter.team});
  assert.equal(f.events.at(-1).type,'lead_change');
  assert.equal(f.events.some(e=>['save','shot_blocked','penalty_saved'].includes(e.type)),false);
  const count=f.events.length;f.native('parata','Muro!',{p:f.teams[1].players[0]});
  assert.equal(f.events.length,count,'un portiere non diventa un difensore di movimento');
});

check('scadenza ufficiale assegna la squadra destinataria senza dedurla dal possesso',f=>{
  f.game.shot=0;f.adapter.poll();assert.equal(f.events.length,0);
  f.native('possesso',"Tempo d'azione scaduto",{squadra:f.teams[1]});
  const event=f.events.at(-1);assert.equal(event.type,'shot_clock_violation');
  assert.equal(event.context.possession,0);assert.equal(event.variables.team,'Ungheria');
  has(event,'possession.shotClockExpiredConfirmed');has(event,'possession.awardedTeamVerified');
  assert.equal(event.subjectIds.actor,null);lacks(event,'shot.finalOutcomeNoGoal');
});

check('riprese riconoscono i quattro formati esatti senza attribuire esiti o ultimi tocchi',f=>{
  for(const [title,type,fact] of [
    ["Tiro d'angolo",'corner_awarded','restart.cornerAwardedConfirmed'],
    ['Palla fuori','throw_in','restart.ballOutConfirmed'],
    ['Rimessa dal portiere','goalkeeper_restart','restart.goalkeeperThrowAwardedConfirmed'],
    ['Fuori! Rimessa dal portiere','goalkeeper_restart','restart.goalkeeperThrowAwardedConfirmed'],
  ]){
    f.native('ripresa',title,{squadra:f.teams[1]});const event=f.events.at(-1);
    assert.equal(event.type,type);has(event,fact);has(event,'restart.teamVerified');
    assert.equal(event.variables.team,'Ungheria');assert.equal(event.ttl,2500);
    lacks(event,'shot.finalOutcomeNoGoal','shot.goalkeeperTouchObserved','shot.defenderTouchObserved');
  }
  const count=f.events.length;f.native('ripresa',"Tiro d'angolo");
  f.native('ripresa','Rimessa dal portiere',{squadra:{idx:7}});assert.equal(f.events.length,count);
});

check('cambio ufficiale resta generico senza ricavare profili dalla prosa',f=>{
  f.native('info','Cambio',{squadra:f.teams[0],dettaglio:'entra #9 Nuovo Cognome, esce #2 · dal pozzetto'});
  const event=f.events.at(-1);assert.equal(event.type,'substitution_completed');
  has(event,'substitution.actualChangeConfirmed');has(event,'substitution.teamVerified');
  assert.equal(event.variables.team,'Italia');assert.equal(event.roles.actor,undefined);
  assert.equal(event.roles.receiver,undefined);assert.equal(event.subjectIds.receiver,null);
  lacks(event,'player_tired','substitution.playerAndTeamVerified','substitution.actualEntryConfirmed');
});

check('rientro fotografa il profilo entrato, con motivi soltanto dai dettagli nativi esatti',f=>{
  const p=f.teams[0].players[1];
  p.scheda.id='nuovo';p.name='Entrante';
  f.native('info','Rientro',{p,dettaglio:'fine espulsione'});const timed=f.events.at(-1);
  assert.equal(timed.type,'player_returned');assert.equal(timed.subjectIds.actor,'ITA:nuovo');
  has(timed,'reentry.playerReturnedConfirmed');has(timed,'reentry.playerIdentityConfirmed');
  has(timed,'reentry.exclusionTimeEnded');lacks(timed,'reentry.possessionRegained');
  f.native('info','Rientro',{p,dettaglio:'palla riconquistata'});
  has(f.events.at(-1),'reentry.possessionRegained');lacks(f.events.at(-1),'reentry.exclusionTimeEnded');
  f.native('info','Rientro',{p,dettaglio:'altro motivo'});
  lacks(f.events.at(-1),'reentry.exclusionTimeEnded','reentry.possessionRegained','players.actualEqualOutfieldCounts');
  p.excluded=true;const count=f.events.length;f.native('info','Rientro',{p});assert.equal(f.events.length,count);
  p.name='Corpo riutilizzato';assert.equal(timed.roles.actor,'Entrante');
});

check('provvedimenti simultanei e giallo non inventano parità o conteggi personali',f=>{
  f.teams[0].players[1].excluded=true;
  f.native('info','Espulsioni simultanee',{squadra:f.teams[0],dettaglio:'18" a tutti e due, il tempo dell\'azione continua'});
  const simultaneous=f.events.at(-1);assert.equal(simultaneous.type,'simultaneous_exclusions');
  has(simultaneous,'sanctions.simultaneousExclusionsConfirmed');has(simultaneous,'sanctions.oneExclusionPerTeam');
  lacks(simultaneous,'players.actualEqualOutfieldCounts','players.actualTwoPlayerNumericalDisadvantage');
  f.native('info','Cartellino giallo',{squadra:f.teams[0],dettaglio:'per simulazioni ripetute'});
  const warning=f.events.at(-1);assert.equal(warning.type,'simulation_warning');
  has(warning,'sanction.teamYellowCardConfirmed');has(warning,'sanction.repeatedSimulationConfirmed');
  assert.equal(warning.subjectIds.actor,null);assert.equal(warning.priority,75);
  const count=f.events.length;
  f.native('info','Cartellino giallo',{squadra:f.teams[0],dettaglio:'proteste'});
  f.native('info','Cartellino giallo',{squadra:f.teams[0]});
  assert.equal(f.events.length,count,'la causa della simulazione richiede il dettaglio nativo esatto');
});

check('vantaggio usa solo il segnale esatto e non assegna attore o squadra',f=>{
  f.native('avviso','Vantaggio');const event=f.events.at(-1);
  assert.equal(event.type,'advantage_played');has(event,'foul.advantageAppliedConfirmed');
  assert.equal(event.variables.team,undefined);assert.equal(event.roles.actor,undefined);
  lacks(event,'foul.offensiveConfirmed','possession.awardedToOpponent');assert.equal(event.ttl,1100);
});

check('il fallo ordinario ha conferma propria, distinta dal vantaggio e dal controfallo',f=>{
  f.native('fallo','Fallo',{p:f.teams[0].players[1],dettaglio:'tiro libero HUN'});
  const event=f.events.at(-1);assert.equal(event.type,'ordinary_foul');has(event,'foul.ordinaryConfirmed');
  lacks(event,'foul.offensiveConfirmed','foul.advantageAppliedConfirmed','sanction.exclusionConfirmed');
});

check('la stessa notifica osservata è idempotente, una nuova notifica resta un nuovo evento',f=>{
  const n=f.native('possesso','Intercetto!',{p:f.teams[0].players[1]});
  f.repeat(n);f.adapter.poll();assert.equal(f.events.length,1);
  f.native('possesso','Intercetto!',{p:f.teams[0].players[1]});assert.equal(f.events.length,2);
  f.nextMatch();f.repeat(n);assert.equal(f.events.length,3,'la nuova partita non eredita la deduplicazione');
});

check('rigori falliti hanno il proprio esito ufficiale senza trasformarsi in parate',f=>{
  f.teams[0].score=f.teams[1].score=7;
  const serie={gol:[2,1],tentativi:[],fase:'attesa',terminati:false,vincitore:null};f.game.rigoriFinali=serie;
  for(const [esito,title,fact] of [
    ['fuori','Rigore non trasformato','shootout.attemptOutOfPlayConfirmed'],
    ['tempo','Rigore non eseguito','shootout.attemptTimeExpiredConfirmed'],
    ['controfallo','Controfallo','shootout.attemptInterruptedMotionConfirmed'],
    ['respinta','Rigore non trasformato','shootout.attemptOutfieldRecoveryConfirmed'],
  ]){
    serie.tentativi.push({squadra:0,num:2,nome:'Giocatore 0:1',gol:false,esito});
    const n=f.native('rigore',title,{p:f.teams[0].players[1]});const event=f.events.at(-1);
    assert.equal(event.type,'shootout_missed');has(event,'shootout.currentAttemptResolvedAsNoGoal');has(event,fact);
    assert.equal(event.variables.score,'2 a 1');assert.deepEqual(event.context.score,[7,7]);
    assert.equal(event.subjectIds.actor,'ITA:profile:1');
    lacks(event,'shootout.goalkeeperSaveConfirmed','shot.finalOutcomeNoGoal');
    const count=f.events.length;f.repeat(n);f.repeat({...n});assert.equal(f.events.length,count);
  }
});

check('un titolo incoerente o un tentativo non ufficialmente fallito non crea un errore ai rigori',f=>{
  const serie={gol:[0,0],tentativi:[{squadra:0,num:2,nome:'Giocatore 0:1',gol:false,esito:'tempo'}],fase:'attesa'};
  f.game.rigoriFinali=serie;
  f.native('rigore','Rigore non trasformato',{p:f.teams[0].players[1]});
  assert.equal(f.events.length,0);assert.equal(f.errors.pop().reason,'unsupported-shootout-miss');
  serie.tentativi[0].gol=undefined;
  f.native('rigore','Rigore non eseguito',{p:f.teams[0].players[1]});
  assert.equal(f.events.length,0);assert.equal(f.errors.pop().reason,'unsupported-shootout-miss');
  f.game.rigoriFinali=null;f.native('rigore','Rigore non eseguito',{p:f.teams[0].players[1]});
  assert.equal(f.events.length,0);
});

function rilascia(f) {
  const shooter=f.teams[0].players[1];
  Object.assign(f.ball,{state:'flight',kind:'shot',daTiro:true,shooter,
    tiroReplay:{uid:shooter.uid,nome:shooter.name,numero:shooter.num,squadra:'ITA',tipo:'shot',distanza:8}});
  emettiSegnale('shot_released',{shooter:snapshotPlayer(shooter),shot:snapshotShot(f.ball)});
}
check('il tiro fuori chiama il tiratore, la rimessa chiama la squadra che difende', f=>{
  rilascia(f);
  const n=f.native('ripresa','Fuori! Rimessa dal portiere',{squadra:f.teams[1]});
  const [fuori,rimessa]=f.events.slice(-2);
  assert.equal(fuori.type,'shot_wide'); assert.equal(fuori.subjectIds.shooter,'ITA:profile:1');
  has(fuori,'shot.finalOutcomeOutsideGoalFrame'); assert.equal(rimessa.type,'goalkeeper_restart');
  assert.equal(fuori.subjectIds.attackingTeam,'team:ITA'); assert.equal(rimessa.subjectIds.restartTeam,'team:HUN');
  const quanti=f.events.length; f.repeat(n); assert.equal(f.events.length,quanti);
});
for (const caso of ['passaggio','portiere','difensore','legno','altra squadra','altra azione']) {
  check('esclude il tiro fuori non confermato: '+caso, f=>{
    rilascia(f);
    if(caso==='passaggio') f.ball.daTiro=false;
    if(caso==='portiere') f.ball.toccoPortiere=true;
    if(caso==='difensore') {f.ball.toccoDifesa=f.teams[1];f.ball.toccoPortiere=false;}
    if(caso==='legno') f.native('legno','Palo!',{p:f.teams[0].players[1]});
    if(caso==='altra azione') f.ball.tiroReplay.uid='altro';
    f.native('ripresa','Fuori! Rimessa dal portiere',{squadra:f.teams[caso==='altra squadra'?0:1]});
    assert.ok(!f.events.some(e=>e.type==='shot_wide')); assert.equal(f.events.at(-1).type,'goalkeeper_restart');
  });
}

console.log(`PASS eventi telecronaca v123: ${cases} scenari`);
