import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';
import { resolvePhrase } from '../src/telecronaca/selettore.js';
import { DEFAULT_CONFIG, prepareEvent, staleReason } from '../src/telecronaca/regia.js';
import { createCommentaryAdapter } from '../src/telecronaca/adapter.js';
import { dettaglioGolTecnico, snapshotMatch, snapshotPlayer, snapshotShot } from '../src/telecronaca/contesto.js';
import { ascoltaSegnali, emettiSegnale, haOsservatori } from '../src/telecronaca/segnali.js';

const incisioni=JSON.parse(await readFile(new URL('../src/telecronaca/dati/azioni-live218.json',import.meta.url),'utf8')).phrases;
const tecnica=JSON.parse(await readFile(new URL('../src/telecronaca/dati/tecnica-in-acqua.json',import.meta.url),'utf8'));
const risposteTecniche=catalogoPartita({azioniDecisive:tecnica}).phrases;
function tecnicaAmmessa(id,evento){
  return risposteTecniche.some(p=>(p.clipId||p.id)==='ed_fed_tecnica_'+id
    &&[evento.type,...evento.alternativeTypes||[]].includes(p.event)&&resolvePhrase(p,evento).ok);
}
const daRiscontrare=new Set(incisioni);
let cases=0;
function fixture(){
  const teams=[{idx:0,name:'Italia',short:'ITA',codice:'ITA',score:0,players:[]},
    {idx:1,name:'Ungheria',short:'HUN',codice:'HUN',score:0,players:[]}];
  for(const t of teams)t.players=[0,1,2].map(i=>({uid:`body${t.idx}:${i}`,name:i?'Tiratore '+t.idx:'Portiere '+t.idx,
    num:i+1,team:t,isGK:i===0,scheda:{id:`profile${t.idx}:${i}`,gol:0,tiriP:0},stamina:.8,pf:0,x:3,z:2,fx:1,fz:0}));
  const game={state:'menu',period:1,clock:180,shot:28,time:0,possTeam:null};
  const ball={state:'free',kind:null,holder:null,shooter:null,revisioneTiro:1};
  const campo={};
  let generation=1,time=0,replay=null,listener=null,context=null;
  const events=[],errors=[];
  const adapter=createCommentaryAdapter({now:()=>time,
    readState:()=>snapshotMatch({game,ball,teams,stat:{squadre:[]},periodLength:180,replay,generation,...campo}),
    onContext:c=>{context=c;},onEvent:e=>{assert.equal(context.matchId,e.context.matchId);assert.deepEqual(context.score,e.context.score);events.push(e);},
    subscribeAnnouncements:f=>{listener=f;return()=>{listener=null;};},onDebug:e=>errors.push(e)});
  const native=(type,title,p=null,team=p?.team,detail='',extra=null)=>listener(type,title,{titolo:title,p,squadra:team,dettaglio:detail,extra});
  const shot=(p=teams[0].players[1],extra={})=>{
    ball.state='flight';ball.kind='shot';ball.shooter=p;ball.daTiro=true;ball.revisioneTiro++;
    ball.tiroReplay={uid:p.uid,nome:p.name,numero:p.num,squadra:p.team.short,tipo:'shot',distanza:6,rigore:false,...extra};
    emettiSegnale('shot_released',{shooter:snapshotPlayer(p),shot:snapshotShot(ball)});
  };
  return {teams,game,ball,adapter,native,events,errors,shot,campo,
    get context(){return context;},set time(v){time=v;},set replay(v){replay=v;},set generation(v){generation=v;}};
}
function check(name,run){
  const f=fixture();
  try{
    run(f);assert.deepEqual(f.errors,[],'nessun errore silenzioso nell’osservatore');
    for(const frase of daRiscontrare){
      if(f.events.some(e=>resolvePhrase(frase,e).ok))daRiscontrare.delete(frase);
    }
    cases++;console.log('PASS',name);
  }finally{f.adapter.dispose();}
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
const rimonta='score.levelAfterMultiGoalDeficit',sorpasso='score.leadReversed';
function segna(f,team){
  const t=f.teams[team];t.score++;f.native('gol','Gol',t.players[1]);
  return f.events.at(-1);
}
const numeriSulGol=e=>e.facts.filter(fatto=>fatto.startsWith('score.afterForScorer.'));
const tabellone=JSON.parse(await readFile(new URL('../src/telecronaca/dati/diretta-estesa218.json',import.meta.url),'utf8'))
  .phrases.filter(p=>p.semanticGroup==='gol:tabellone');
assert.ok(tabellone.length>0,'il catalogo della partita comprende risultati registrati');
for(const [i,p] of tabellone.entries()){
  const numeri=p.requiredFacts.filter(f=>f.startsWith('score.afterForScorer.'));
  assert.equal(numeri.length,1,p.id);
  const match=/^score\.afterForScorer\.(\d+)-(\d+)$/.exec(numeri[0]);
  assert.ok(match,p.id);
  const segnati=Number(match[1]),subiti=Number(match[2]),squadra=i%2;
  const f=fixture();
  try{
    for(let n=0;n<subiti;n++)segna(f,1-squadra);
    for(let n=1;n<segnati;n++)segna(f,squadra);
    const gol=segna(f,squadra);
    assert.deepEqual(numeriSulGol(gol),numeri,p.id);
    assert.ok(resolvePhrase(p,gol).ok,p.id+' deve essere una vera chiamata di questo risultato');
  }finally{f.adapter.dispose();}
}
console.log('PASS '+tabellone.length+' risultati incisi ricostruiti con reti native, alternando la squadra marcatrice');
check('il tabellone parte dai gol della squadra che ha appena segnato',f=>{
  for(const [squadra,risultato] of [[1,'1-0'],[1,'2-0'],[0,'1-2'],[0,'2-2'],[0,'3-2'],[1,'3-3']]){
    assert.deepEqual(numeriSulGol(segna(f,squadra)),['score.afterForScorer.'+risultato]);
  }
});
check('un dato di punteggio mancante o un gol perso non diventano uno zero pronunciato',f=>{
  f.teams[1].score=undefined;f.adapter.poll();
  f.teams[1].score=0;
  assert.deepEqual(numeriSulGol(segna(f,0)),[]);
  for(const t of f.teams)t.score=0;
  f.generation=2;f.adapter.poll();
  f.teams[0].score=3;
  assert.deepEqual(numeriSulGol(segna(f,1)),[]);
});
check('i lettori precedenti al flag possono attestare il risultato soltanto con due interi validi',f=>{
  let numeri=[2,4], avviso;
  const eventi=[];
  const vecchio=createCommentaryAdapter({now:()=>4000,
    readState:()=>{
      const snapshot={...f.context,score:numeri.slice(),state:'play',phase:'live',gameTime:20};
      delete snapshot.regulationScoreKnown;return snapshot;
    },
    onEvent:e=>eventi.push(e),subscribeAnnouncements:cb=>{avviso=cb;return()=>{};}});
  try {
    const segnaInCasa=()=>avviso('gol','Gol',{titolo:'Gol',p:f.teams[0].players[1],squadra:f.teams[0]});
    numeri=[3,4];segnaInCasa();
    assert.equal(eventi.at(-1).type,'deficit_reduced');
    assert.deepEqual(numeriSulGol(eventi.at(-1)),['score.afterForScorer.3-4']);
    numeri=[3,NaN];vecchio.poll();
    numeri=[4,4];segnaInCasa();
    assert.deepEqual(numeriSulGol(eventi.at(-1)),[]);
  } finally {vecchio.dispose();}
});
check('ripresa sul 6-4: solo il nuovo gol osservato permette di leggere il 6-5',f=>{
  f.game.time=60;f.game.state='play';f.teams[0].score=6;f.teams[1].score=4;f.generation=2;f.adapter.poll();
  assert.equal(f.events.length,0);
  const gol=segna(f,1);
  assert.deepEqual(numeriSulGol(gol),['score.afterForScorer.5-6']);
  assert.ok(gol.facts.includes('score.teamStillTrailingBySmallerMargin'));
  assert.equal(gol.facts.includes('full_history'),false);
  assert.equal(gol.facts.some(f=>f.startsWith('history.')),false);
  f.native('gol','Gol',f.teams[1].players[1]); // Notifica duplicata, punteggio fermo.
  assert.deepEqual(numeriSulGol(f.events.at(-1)),[]);
});
check('il primo tabellone mancante blocca la lettura; due osservazioni valide la ripristinano',f=>{
  f.teams[0].score=undefined;f.generation=2;f.adapter.poll();
  f.teams[0].score=3;f.teams[1].score=2;
  const incompleto=segna(f,1);
  assert.deepEqual(numeriSulGol(incompleto),[]);
  assert.deepEqual(numeriSulGol(segna(f,1)),['score.afterForScorer.4-3']);
  f.teams[0].score=undefined;f.adapter.poll();
  f.teams[0].score=3;f.adapter.poll();
  assert.deepEqual(numeriSulGol(segna(f,0)),['score.afterForScorer.4-4']);
});
check('dal doppio svantaggio al pari e al sorpasso anche fra due periodi',f=>{
  assert(!segna(f,1).facts.includes(sorpasso)); // 0–1, primo vantaggio
  segna(f,1);segna(f,0);segna(f,1);segna(f,0);
  f.game.period=2;f.adapter.poll();
  const pari=segna(f,0);assert(pari.facts.includes(rimonta));assert(!pari.facts.includes(sorpasso));
  const avanti=segna(f,0);assert(avanti.facts.includes(sorpasso));assert(!avanti.facts.includes(rimonta));
  f.game.state='stop';f.replay={id:1,fase:'replay'};f.adapter.poll();assert(f.events.at(-1).facts.includes(sorpasso));
  f.replay=null;f.adapter.poll();
  assert(!segna(f,1).facts.includes(rimonta),'il massimo scarto dell’episodio precedente è chiuso');
  assert(!segna(f,0).facts.includes(sorpasso),'la squadra già avanti torna in vantaggio');
});
check('un solo gol recuperato dà un pareggio semplice e una nuova partita riparte da zero',f=>{
  segna(f,0);assert(!segna(f,1).facts.includes(rimonta));assert(segna(f,1).facts.includes(sorpasso));
  for(const t of f.teams)t.score=0;
  f.generation=2;f.adapter.poll();assert(!segna(f,0).facts.includes(sorpasso));
});
for(const motivo of ['ripresa a partita iniziata','gol mancato']){
  check('nessuna rimonta o inversione del vantaggio dopo '+motivo,f=>{
    segna(f,1);
    if(motivo==='ripresa a partita iniziata'){f.game.time=60;f.generation=2;f.adapter.poll();segna(f,1);}
    else{f.teams[1].score++;f.adapter.poll();}
    segna(f,0);const pari=segna(f,0),avanti=segna(f,0);
    assert(!pari.facts.includes(rimonta)&&!avanti.facts.includes(sorpasso)&&!avanti.facts.includes('full_history'));
    assert.deepEqual(numeriSulGol(pari),['score.afterForScorer.2-2']);
    assert.deepEqual(numeriSulGol(avanti),['score.afterForScorer.3-2']);
    for (const e of [pari,avanti]) assert.equal(e.facts.some(f => f.startsWith('history.')), false);
  });
}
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
  assert.equal(goal.type,'shootout_goal');assert(!goal.facts.includes(rimonta)&&!goal.facts.includes(sorpasso));assert.equal(goal.variables.score,'1 a 0');assert.deepEqual(goal.context.score,[7,7]);
  assert.deepEqual(numeriSulGol(goal),[]);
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
// Stesso ordine del motore: giveBall assegna la mano, conferma l'esito,
// poi aggiorna game.possTeam e notifica la ricezione osservata.
function ricevi(f,p,revisione=null){
  Object.assign(f.ball,{state:'held',holder:p,kind:null});
  f.game.possTeam=p.team;
  emettiSegnale('ball_received',{receiver:snapshotPlayer(p),passRevision:revisione});
}
check('la voce legge spazio e orientamento alla ricezione, con entrambe le direzioni di attacco',f=>{
  f.game.state='play';f.campo.halfLength=12.5;f.campo.halfWidth=10;
  for(const team of [0,1]){
    const att=f.teams[team],dif=f.teams[1-team],dir=team===0?1:-1;
    att.dir=dir;dif.dir=-dir;
    const [,da,a]=att.players;
    Object.assign(da,{x:0,z:0});Object.assign(a,{x:7*dir,z:0,fx:dir,fz:0,mano:'S'});
    for(const p of dif.players)Object.assign(p,{x:0,z:8,excluded:false});
    f.game.shot=5;
    const passa=rev=>{f.game.possTeam=da.team;Object.assign(f.ball,{state:'held',holder:da});f.adapter.poll();emettiSegnale('pass_released',{shooter:snapshotPlayer(da),revision:rev});ricevi(f,a,rev);return f.events.at(-1).facts;};
    const primo=passa(100+team);
    for(const fatto of ['receiverInSpace','receiverFacingGoal','gainsDepth','centralLane','latePossession','receiverLeftHanded'])assert(primo.includes('pass.'+fatto),[team,fatto,...primo].join(' '));
    assert(!primo.includes('pass.receiverCloselyMarked'));
    Object.assign(da,{x:8*dir,z:7});Object.assign(a,{x:5*dir,z:7,fx:-dir,fz:0,mano:'D'});
    Object.assign(dif.players[1],{x:a.x,z:a.z+.8});f.game.shot=18;
    const secondo=passa(110+team);
    for(const fatto of ['receiverCloselyMarked','wideReception','shortConfirmed','goesBack'])assert(secondo.includes('pass.'+fatto),fatto);
    for(const falso of ['receiverInSpace','receiverFacingGoal','receiverLeftHanded','centralLane','latePossession'])assert(!secondo.includes('pass.'+falso),falso);
    Object.assign(dif.players[0],{x:a.x,z:a.z}); // Il portiere non è il secondo marcatore.
    assert(!passa(120+team).includes('pass.receiverDoubleMarked'));
    Object.assign(dif.players[2],{x:a.x-.3,z:a.z+.5});
    assert(passa(130+team).includes('pass.receiverDoubleMarked'));
    dif.players[2].excluded=true;
    assert(!passa(140+team).includes('pass.receiverDoubleMarked'));
  }
});
check('scambi nelle due metà, diagonale e allargamento, due centri ed effettivi',f=>{
  f.game.state='play';f.campo.halfLength=12.5;f.campo.halfWidth=10;
  for(const [i,t] of f.teams.entries()){
    t.dir=i?-1:1;
    while(t.players.length<7){
      const n=t.players.length;
      t.players.push({...t.players[1],uid:'movimento'+i+n,scheda:{id:'campo'+n},x:0,z:5});
    }
  }
  for(const [i,att] of f.teams.entries()){
    const dif=f.teams[1-i], [gk,da,a,boa]=att.players;
    f.game.possTeam=att;gk.x=-11*att.dir;Object.assign(da,{x:1*att.dir,z:7});
    Object.assign(a,{x:10*att.dir,z:0});Object.assign(boa,{x:10*att.dir,z:1.5});
    dif.players[6].excluded=true;
    const cerca=(rev,chi=a)=>passa(f,da,chi,rev).facts;
    const prima=cerca(150);
    for(const fact of ['fromWing','diagonal','attackingHalf','doubleCenter','attackingExtraMan'])assert(prima.includes('pass.'+fact),fact);
    att.players[6].excluded=true;assert(cerca(151).includes('pass.fiveAgainstFive'));
    dif.players[6].excluded=false;boa.excluded=true;a.x=-5*att.dir;
    const altra=cerca(152);
    assert(altra.includes('pass.defensiveHalf'));assert(!altra.includes('pass.doubleCenter'));assert(!altra.includes('pass.shortHanded'));
    boa.excluded=false;assert(cerca(153).includes('pass.shortHanded'));
    const portiere=cerca(154,gk);assert(portiere.includes('pass.returnedToKeeper'));assert(!portiere.includes('pass.defensiveHalf'));
    for(const p of att.players)p.excluded=false;
  }
});
check('il dato sulle superiorità e sui rigori usa il referto aggiornato di chi ha segnato',f=>{
  const [a,b]=f.teams;const rileva=(team,tipo,riga)=>{
    f.campo.stat={squadre:team===a?[riga,{}]:[{},riga]};
    f.ball.tipoTiro=tipo;f.shot(team.players[1],{rigore:tipo==='rigore'});
    team.score++;f.native('gol','Gol',team.players[1]);return f.events.at(-1).facts.filter(x=>x.startsWith('stats.'));
  };
  assert.deepEqual(rileva(a,'superiorita',{superiorita:3,superioritaGol:2}),['stats.powerPlay.goalsOfChances.2-3']);
  assert.deepEqual(rileva(b,'rigore',{rigori:2,rigoriGol:2}),['stats.penalty.goalsOfChances.2-2']);
  assert.deepEqual(rileva(a,'superiorita',{superiorita:2,superioritaGol:3}),[]);
  assert.deepEqual(rileva(a,'perimetro',{superiorita:3,superioritaGol:2}),[]);
  assert.deepEqual(rileva(a,'superiorita',{}),[]);
});
function cambioPerIlCentro(f){
  const [ ,da,a]=f.teams[0].players;
  f.game.state='play';f.game.possTeam=a.team;
  f.teams[0].dir=1;f.teams[1].dir=-1;f.campo.halfLength=12.5;
  f.campo.centroInCampo=t=>t.players[2];
  da.z=-4;a.z=2;a.x=10;
  emettiSegnale('pass_released',{shooter:snapshotPlayer(da),revision:88});
  ricevi(f,a,88);
  assert(f.events.at(-1).facts.includes('pass.centerForwardReceived'));
  return a;
}
const cambioRapido='shot.immediateAfterCrossPoolPass',centroRapido='shot.immediateAfterCenterFeed';
const secondaPalla='shot.secondChanceAfterSave',superiorita='shot.attackingNumericalAdvantage';
function passa(f,da,a,revisione){
  Object.assign(f.ball,{state:'flight',kind:'pass',holder:null});
  emettiSegnale('pass_released',{shooter:snapshotPlayer(da),revision:revisione});ricevi(f,a,revisione);
  return f.events.at(-1);
}

// Gli scambi vengono dai segnali del lancio e della presa, con le stesse
// revisioni usate dalla fisica. Il tiro e il suo esito mantengono lo sviluppo.
function azioneATre(f, squadra = 0) {
  const t = f.teams[squadra], verso = squadra === 0 ? 1 : -1;
  t.dir = verso; f.teams[1 - squadra].dir = -verso;
  f.game.state = 'play'; f.game.possTeam = t; f.campo.halfLength = 12.5; f.campo.halfWidth = 9;
  const [portiere, esterno, boa] = t.players;
  const ala = { ...esterno, uid: 'riserva', scheda: { id: 'laterale' } };
  t.players.push(ala); f.campo.centroInCampo = team => team.players[2];
  return { portiere, esterno, boa, ala, verso };
}
for (const squadra of [0,1]) {
  check('sequenza arretrata, cambio lato, boa e scarico su entrambe le porte ' + squadra, f => {
    const {esterno, boa, ala, verso} = azioneATre(f, squadra);
    Object.assign(boa, {x: 10 * verso, z: 0}); Object.assign(esterno, {x: 6 * verso, z: -6});
    Object.assign(ala, {x: 5 * verso, z: 6});
    const p1 = passa(f, boa, esterno, 11), p2 = passa(f, esterno, ala, 12);
    assert(!p1.previousPassChainId);
    assert.equal(p2.previousPassChainId, p1.chainId);
    for(const fatto of ['pass.chainBackThenSwitch', 'pass.chainThreePlayers']) assert(p2.facts.includes(fatto));
    const p3 = passa(f, ala, boa, 13);
    assert.deepEqual(p3.recentPassChainIds,[p2.chainId,p1.chainId]);
    for(const fatto of ['pass.chainSwitchThenCenter','pass.chainWingThenInside']) assert(p3.facts.includes(fatto));
    const p4 = passa(f, boa, esterno, 14);
    assert(p4.facts.includes('pass.chainCenterThenOut'));
    f.game.time += .5; f.shot(esterno);
    assert(f.events.at(-1).facts.includes('shot.afterCenterThenOut'));
    assert(f.events.at(-1).facts.includes('shot.afterThreePlayers'));
    assert(!f.events.at(-1).facts.includes('shot.afterBackThenSwitch'), 'il passaggio arretrato appartiene a un altro scambio');
  });
}
check('rilancio seguito da guadagno di profondità e tiro del vero ricevitore', f => {
  const {portiere,esterno,ala} = azioneATre(f);
  portiere.x = -11; esterno.x = -4; ala.x = 2;
  passa(f, portiere, esterno, 101);
  assert(passa(f, esterno, ala, 102).facts.includes('pass.chainKeeperThenAdvance'));
  f.shot(ala); assert(f.events.at(-1).facts.includes('shot.afterKeeperThenAdvance'));
});
check('il tiro sulla sponda deve partire ancora dal perimetro', f => {
  const {esterno,boa,ala} = azioneATre(f);
  Object.assign(boa, {x: 10, z: 0}); Object.assign(esterno, {x: 5, z: -6}); Object.assign(ala,{x:6.4,z:0});
  passa(f,esterno,boa,1);const p=passa(f,boa,ala,2);assert(p.facts.includes('pass.chainCenterThenOut'));
  ala.x=6.9;f.shot(ala);assert.equal(f.events.at(-1).previousPassChainId,p.chainId);
  assert(!f.events.at(-1).facts.includes('shot.afterCenterThenOut'));
});
check('il secondo passaggio avanti da solo non certifica la risalita dal portiere', f => {
  const {portiere,esterno,ala} = azioneATre(f);
  portiere.x=-4; esterno.x=-10; ala.x=-6;
  passa(f,portiere,esterno,1); const p=passa(f,esterno,ala,2);
  assert(p.facts.includes('pass.gainsDepth'));assert(!p.facts.includes('pass.chainKeeperThenAdvance'));
  f.shot(ala);assert(!f.events.at(-1).facts.includes('shot.afterKeeperThenAdvance'));
});
check('il ritorno al primo lato può essere un uno-due e non coinvolgere un terzo uomo', f => {
  const {esterno,ala} = azioneATre(f);
  esterno.z = -5; ala.z = 5; passa(f, esterno, ala, 1);
  const ritorno = passa(f, ala, esterno, 2);
  assert(ritorno.facts.includes('pass.chainSwitchThenReturn'));
  assert(!ritorno.facts.includes('pass.chainThreePlayers'));
  f.shot(esterno);assert(!f.events.at(-1).facts.includes('shot.afterThreePlayers'));
});
check('sul tiro immediato rimane il cambio di lato dopo lo scarico dietro', f => {
  const {esterno,boa,ala} = azioneATre(f);
  Object.assign(boa,{x:10,z:0}); Object.assign(esterno,{x:4,z:-5}); Object.assign(ala,{x:5,z:5});
  passa(f,boa,esterno,21);passa(f,esterno,ala,22);f.shot(ala);
  assert(f.events.at(-1).facts.includes('shot.afterBackThenSwitch'));
});
for (const interruzione of ['fallo','tempo','attesa','presa avversaria','tiro','sostituzione','tiro libero','rilascio fuori gioco','ricezione estranea']) {
  check('lo scambio non attraversa ' + interruzione, f => {
    const {portiere,esterno,ala} = azioneATre(f);
    if(interruzione==='rilascio fuori gioco')f.game.state='stop';
    passa(f,portiere,esterno,1); f.game.state='play';
    if(interruzione==='fallo')f.native('fallo','Fallo semplice',esterno);
    if(interruzione==='tempo')f.game.period++;
    if(interruzione==='attesa')f.game.time+=6.1;
    if(interruzione==='presa avversaria'){ricevi(f,f.teams[1].players[1]);ricevi(f,esterno);}
    if(interruzione==='tiro'){f.shot(esterno);ricevi(f,esterno);}
    if(interruzione==='sostituzione')esterno.scheda.id='panchina';
    if(interruzione==='tiro libero'){esterno.freeThrow=true;f.adapter.poll();esterno.freeThrow=false;}
    if(interruzione==='ricezione estranea')ricevi(f,esterno,999);
    const p = passa(f,esterno,ala,2);
    assert(!p.facts.some(fatto => fatto.startsWith('pass.chain')));
    assert(!p.previousPassChainId);
    if(interruzione!=='attesa')assert(!p.recentPassChainIds?.length);
  });
}
const ritorno='pass.directReturnToSender',rilancio='pass.goalkeeperOutlet';
check('il portiere apre dalla sua metà e il compagno gli restituisce direttamente la palla',f=>{
  const [gk,a,b]=f.teams[0].players,portiereAvversario=f.teams[1].players[0];
  f.game.state='play';f.campo.halfLength=12.5;gk.team.dir=1;portiereAvversario.team.dir=-1;
  gk.x=-11;f.game.possTeam=gk.team;assert(passa(f,gk,a,1).facts.includes(rilancio));
  f.game.time+=.7;const restituita=passa(f,a,gk,2);assert(restituita.facts.includes(ritorno));assert(!restituita.facts.includes(rilancio));
  gk.x=2;assert(!passa(f,gk,b,3).facts.includes(rilancio));
  f.game.possTeam=portiereAvversario.team;portiereAvversario.x=11;
  assert(passa(f,portiereAvversario,portiereAvversario.team.players[1],4).facts.includes(rilancio));
});
for(const motivo of ['terzo tocco','avversario','ripresa','sostituzione','attesa','uscita in tiro']){
  check('nessuna restituzione diretta dopo '+motivo,f=>{
    const [gk,a,b]=f.teams[0].players;f.game.state='play';f.game.possTeam=a.team;
    passa(f,a,b,1);
    if(motivo==='terzo tocco'){ricevi(f,gk);ricevi(f,b);}
    if(motivo==='avversario'){ricevi(f,f.teams[1].players[1]);ricevi(f,b);}
    if(motivo==='ripresa')f.native('ripresa','Rimessa',b);
    if(motivo==='sostituzione')a.scheda.id='panchina';
    if(motivo==='attesa')f.game.time+=3;
    if(motivo==='uscita in tiro'){f.shot(b);ricevi(f,b);}
    assert(!passa(f,b,a,2).facts.includes(ritorno));
    assert(passa(f,a,b,3).facts.includes(ritorno),'la nuova azione ha una sua sequenza valida');
  });
}
check('scarico sul perimetro dalla boa reale congelata alla partenza del pallone',f=>{
  const boa=cambioPerIlCentro(f),esterno=f.teams[0].players[1];
  emettiSegnale('pass_released',{shooter:snapshotPlayer(boa),revision:89});
  f.campo.centroInCampo=t=>t.players[1]; // la boa ha liberato il posto durante il volo
  esterno.x=5;esterno.z=-4;ricevi(f,esterno,89);
  assert(f.events.at(-1).facts.includes('pass.returnedByCenterForward'));
});
check('scarico dalla zona centrale di un altro attaccante o fino al portiere',f=>{
  const t=f.teams[0],boa=cambioPerIlCentro(f),esterno=t.players[1],portiere=t.players[0];
  esterno.x=10;esterno.z=0;boa.x=5;boa.z=4;
  emettiSegnale('pass_released',{shooter:snapshotPlayer(esterno),revision:89});ricevi(f,boa,89);
  assert(f.events.at(-1).facts.includes('pass.returnedFromCenter'));
  assert(!f.events.at(-1).facts.includes('pass.returnedByCenterForward'));
  boa.x=10;boa.z=0;portiere.x=-11;
  emettiSegnale('pass_released',{shooter:snapshotPlayer(boa),revision:90});ricevi(f,portiere,90);
  assert(!f.events.at(-1).facts.includes('pass.returnedByCenterForward'));
});
check('un’altra calottina nella zona centrale non diventa il centroboa dopo la rotazione',f=>{
  const veroCentro=cambioPerIlCentro(f),altro=f.teams[0].players[1];
  altro.x=10;altro.z=.1;
  emettiSegnale('pass_released',{shooter:snapshotPlayer(veroCentro),revision:89});ricevi(f,altro,89);
  const passaggio=f.events.at(-1);assert(passaggio.facts.includes('pass.centerReception'));
  assert(!passaggio.facts.includes('pass.centerForwardReceived'));f.shot(altro);assert(!f.events.at(-1).facts.includes(centroRapido));
  altro.team.score++;f.game.state='stop';f.native('gol','Gol',altro);
  assert(!tecnicaAmmessa('palla_centro',f.events.at(-1)),'un tiratore centrale non è necessariamente il centroboa');
});
check('costruzione sul vero centroboa congelata al tiro, poi al gol e al replay',f=>{
  const p=cambioPerIlCentro(f);
  f.game.time+=.45;f.teams[1].players[2].excluded=true;f.ball.tipoTiro='superiorita';f.shot(p,{tipo:'beduina'});
  const tiro=f.events.at(-1);assert.equal(tiro.type,'shot_beduina');assert(tiro.alternativeTypes.includes('shot'));
  p.team.score++;f.game.state='stop';f.native('gol','Gol',p);const gol=f.events.at(-1);
  assert(tecnicaAmmessa('palla_centro',gol),'la ricezione confermata del centroboa arriva fino alla lettura del suo gol');
  f.ball.tipoTiro='perimetro';f.replay={id:22,fase:'replay'};f.adapter.poll();
  for(const e of [tiro,gol,f.events.at(-1)]){
    for(const fatto of [cambioRapido,centroRapido,superiorita,'shot.onePlayerAdvantageAtRelease'])assert(e.facts.includes(fatto),e.type+' '+fatto);
    assert.equal(e.chainId,tiro.chainId);
  }
});
for(const motivo of ['tempo','altro tiratore','fallo','altra presa','rigore','cambio periodo']){
  check('un nuovo tiro non eredita la preparazione dopo '+motivo,f=>{
    const centro=cambioPerIlCentro(f),altro=f.teams[0].players[1];
    if(motivo==='tempo')f.game.time+=2;
    if(motivo==='fallo')f.native('fallo','Fallo',f.teams[1].players[1]);
    if(motivo==='altra presa')ricevi(f,centro);
    if(motivo==='cambio periodo')f.game.period++;
    f.shot(motivo==='altro tiratore'?altro:centro,{rigore:motivo==='rigore'});
    const tiro=f.events.at(-1);
    assert(!tiro.facts.includes(cambioRapido)&&!tiro.facts.includes(centroRapido));
  });
}
check('la boa può uscire dai due metri e la doppia superiorità non si annuncia come scarto di uno',f=>{
  const boa=cambioPerIlCentro(f);boa.x=6;f.teams[1].players[1].excluded=true;f.teams[1].players[2].excluded=true;
  f.ball.tipoTiro='superiorita';f.shot(boa);const e=f.events.at(-1);
  assert(e.facts.includes(superiorita)&&!e.facts.includes('shot.onePlayerAdvantageAtRelease'));
  assert(e.facts.includes(cambioRapido)&&!e.facts.includes(centroRapido));
});
check('la parata presa rimane attuale al cambio possesso e porta i fatti del tiro',f=>{
  const p=cambioPerIlCentro(f),portiere=f.teams[1].players[0];portiere.x=11.6;portiere.z=0;
  f.shot(p);const tiro=f.events.at(-1);
  assert(!tiro.facts.includes('shot.bounceObserved'));
  Object.assign(f.ball,{state:'held',kind:null,holder:portiere,skipped:true});
  // Nel callback di confermaParata game.possTeam è ancora l'attacco.
  f.native('parata','Parata!',portiere,undefined,'a due mani!',{esitoConfermato:true});
  const parata=f.events.at(-1);assert.equal(parata.type,'save');
  assert.equal(parata.context.possession,portiere.team.idx);
  assert(parata.facts.includes('save.heldConfirmed')&&parata.facts.includes(cambioRapido));
  assert(tecnicaAmmessa('angolo_porta',parata),'parata con presa dopo un vero cambio di lato');
  assert(parata.facts.includes('shot.bounceObserved')&&parata.facts.includes('shot.goalkeeperTouchObserved'));
  assert.equal(parata.subjectIds.goalkeeper,snapshotPlayer(portiere).identity);
  assert.equal(parata.chainId,tiro.chainId);
  ricevi(f,portiere);
  assert.equal(staleReason(prepareEvent(parata,parata.context,0,DEFAULT_CONFIG,1),f.context,200,DEFAULT_CONFIG),null);
  assert(f.context.quietKeeperOutlet,'portiere in controllo e senza pressione');
  portiere.team.players[2].excluded=true;f.campo.azione='superiorita';f.adapter.poll();assert(f.context.quietKeeperOutlet);
  f.campo.azione='controfuga';f.adapter.poll();assert(!f.context.quietKeeperOutlet);
  f.campo.azione='parita';p.x=portiere.x-.1;p.z=.1;f.adapter.poll();assert(!f.context.quietKeeperOutlet);
  p.x=8;p.z=2;portiere.freeThrow=true;f.adapter.poll();assert(!f.context.quietKeeperOutlet);
  portiere.freeThrow=false;f.game.period=4;f.game.clock=35;f.adapter.poll();assert(!f.context.quietKeeperOutlet);
});
check('ribattuta solo dopo respinta vera ripresa dal tiratore, non dopo palo o presa della difesa',f=>{
  const att=f.teams[0],dif=f.teams[1],portiere=dif.players[0];
  f.game.state='play';f.game.possTeam=att;f.shot(att.players[1]);
  Object.assign(f.ball,{state:'held',holder:att.players[2],kind:null});
  f.native('parata','Parata!',portiere,undefined,'respinta',{esitoConfermato:true});
  ricevi(f,att.players[2]);f.game.time+=.3;f.shot(att.players[2]);const ribattuta=f.events.at(-1);
  assert(ribattuta.facts.includes(secondaPalla));
  f.native('legno','Palo!');ricevi(f,att.players[1]);f.shot(att.players[1]);
  assert(!f.events.at(-1).facts.includes(secondaPalla));
  f.native('parata','Parata!',portiere,undefined,'respinta',{esitoConfermato:true});
  ricevi(f,dif.players[1]);f.shot(dif.players[1]);assert(!f.events.at(-1).facts.includes(secondaPalla));
});
check('il tiro sulla seconda palla distingue palo e traversa, e si chiude a perdita, fischio o pausa',f=>{
  const [att,dif]=f.teams;
  f.game.state='play';f.game.possTeam=att;
  for(const [legno,fatto] of [['Palo!','shot.secondChanceAfterPost'],['Traversa!','shot.secondChanceAfterCrossbar']]){
    for(const causa of ['ripresa immediata','la difesa recupera','fallo','attesa']){
      f.game.possTeam=att;f.shot(att.players[1]);f.native('legno',legno,att.players[1]);
      if(causa==='la difesa recupera')ricevi(f,dif.players[1]);
      if(causa==='fallo')f.native('fallo','Fallo semplice',att.players[2]);
      ricevi(f,att.players[2]);f.game.time+=causa==='attesa'?2:.35;f.shot(att.players[2]);
      const fatti=f.events.at(-1).facts;
      assert.equal(fatti.includes(fatto),causa==='ripresa immediata');
      assert(!fatti.includes('shot.secondChanceAfterSave'));
    }
  }
});
check('una parata estranea al rilascio non eredita tiro e preparazione',f=>{
  const p=cambioPerIlCentro(f);f.shot(p);
  f.ball.tiroReplay.nome='Atleta di un altro tiro';f.ball.revisioneTiro++;
  f.native('parata','Parata!',f.teams[1].players[0],undefined,'respinta',{esitoConfermato:true});
  const parata=f.events.at(-1);assert.equal(parata.type,'save');
  assert(!parata.shot&&!parata.facts.includes(cambioRapido)&&!parata.facts.includes(centroRapido));
});
check('parata del rigore e secondo tiro in superiorità, anche sul replay',f=>{
  const [att,dif]=f.teams,p=att.players[1],gk=dif.players[0];
  f.game.state='play';f.game.possTeam=att;f.shot(p,{rigore:true});ricevi(f,gk);
  f.native('parata','Parata!',gk,undefined,'presa',{esitoConfermato:true});assert.equal(f.events.at(-1).type,'penalty_saved');
  const ribatti=()=>{
    ricevi(f,p);f.shot(p);
    f.native('parata','Parata!',gk,undefined,'respinta',{esitoConfermato:true});
    ricevi(f,p);f.shot(p);assert(f.events.at(-1).facts.includes(secondaPalla));
  };
  dif.players[2].excluded=true;f.ball.tipoTiro='superiorita';ribatti();
  Object.assign(f.ball,{state:'held',holder:gk});f.native('parata','Parata!',gk,undefined,'presa',{esitoConfermato:true});
  for(const fatto of [secondaPalla,superiorita,'shot.onePlayerAdvantageAtRelease','save.heldConfirmed'])assert(f.events.at(-1).facts.includes(fatto));
  ricevi(f,gk);ribatti();segna(f,0);f.game.state='stop';f.replay={id:1,fase:'replay'};f.adapter.poll();assert(f.events.at(-1).facts.includes(secondaPalla));
});
check('un pareggio a oltre un minuto dalla sirena non è il finale punto a punto',f=>{
  f.game.state='play';f.game.period=4;f.game.clock=100;segna(f,1);const pari=segna(f,0);
  assert(pari.facts.includes('late_game')&&!pari.facts.includes('score.closeFinalMinute'));
  f.game.clock=60;const vantaggio=segna(f,1);assert(vantaggio.facts.includes('score.closeFinalMinute'));
});
check('reti personali del profilo autentico, serie e gol pesanti nel finale',f=>{
  const p=f.teams[0].players[1];f.game.state='play';f.game.period=4;f.game.clock=25;
  segna(f,1);
  for(let n=1;n<=5;n++){
    f.shot(p);p.scheda.gol=n;const e=segna(f,0);
    assert(e.facts.includes('late_game')&&e.facts.includes('period.isFinalRegulation'));
    assert.equal(e.facts.includes('score.closeFinalMinute'),n<=2);
    for(const [numero,traguardo] of [[3,'player_hat_trick'],[4,'player_four_goals'],[5,'player_five_goals']]){
      assert.equal(e.facts.includes(traguardo),n===numero);
    }
    assert.equal(e.facts.includes('three_goal_run'),n>=3);
  }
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
assert.deepEqual([...daRiscontrare].map(frase=>frase.id),[],'ogni incisione deve avere almeno un evento reale compatibile nei casi coperti');
function formazioniTattiche(f,squadra=0) {
  f.campo.halfLength=12.5;f.campo.halfWidth=10;f.campo.centroInCampo=t=>t.players[2];
  for(const [i,t] of f.teams.entries()){
    t.dir=i?-1:1;
    while(t.players.length<7){
      const n=t.players.length;
      t.players.push({...t.players[1],uid:'corpo'+i+n,scheda:{id:'atleta'+n}});
    }
    for (const p of t.players) Object.assign(p,{x:0,z:9});
  }
  f.game.state='play';f.game.possTeam=f.teams[squadra];f.adapter.poll();
  return f.teams[squadra];
}

for (const squadra of [0,1]) {
  check('il tecnico legge pressione, lato libero e terzo uomo alla presa · squadra '+squadra,f=>{
    const t=formazioniTattiche(f,squadra), dif=f.teams[1-squadra], [,a,b,c]=t.players;
    Object.assign(a,{x:t.dir*4,z:-7});Object.assign(b,{x:t.dir*3,z:7});Object.assign(c,{x:t.dir*5,z:0});
    Object.assign(dif.players[1],{x:a.x,z:a.z+.5});
    const prima=passa(f,a,b,1201).facts;
    assert(prima.includes('tactics.pressureToSpace')&&prima.includes('tactics.switchToSpace'));
    assert(!prima.includes('tactics.thirdManFree'));
    const seconda=passa(f,b,c,1202).facts;
    assert(seconda.includes('tactics.thirdManFree'));
    assert(!seconda.includes('tactics.pressureToSpace'));
    const ritorno=passa(f,c,b,1203).facts;
    assert(!ritorno.includes('tactics.thirdManFree'),'A→B→A non libera un terzo uomo');
  });
}
for (const squadra of [0, 1]) {
  check('uno-due in avanzamento e tiro del giocatore che ha iniziato lo scambio · ' + squadra, f => {
    const t = formazioniTattiche(f, squadra), [, a, b] = t.players;
    Object.assign(a, {x: 2 * t.dir, z: -4});
    Object.assign(b, {x: 5 * t.dir, z: 3});
    passa(f, a, b, 1301);
    a.x += t.dir * 2.5;
    const presa = passa(f, b, a, 1302);
    assert(presa.facts.includes('pass.chainAdvancingReturn') && presa.facts.includes('tactics.advancingReturnFree'));
    f.shot(a);
    assert(f.events.at(-1).facts.includes('shot.afterAdvancingReturn'));
    passa(f, a, b, 1303);
    const fermo = passa(f, b, a, 1304);
    assert(!fermo.facts.includes('pass.chainAdvancingReturn'), 'la restituzione sul posto è un altro gesto');
  });

  check('raddoppio alla partenza e tre passaggi a quattro uomini distinti · ' + squadra, f => {
    const t = formazioniTattiche(f, squadra), [, a, b, c, d] = t.players;
    [a, b, c, d].forEach((p, i) => Object.assign(p, {x: (2 + i) * t.dir, z: [-8, -3, 2, 6][i]}));
    const difensori = f.teams[1 - squadra].players;
    for (const p of difensori.slice(1, 3)) Object.assign(p, {x: a.x, z: a.z + .3});
    const prima = passa(f, a, b, 1311);
    assert(prima.facts.includes('pass.chainOutOfDouble') && prima.facts.includes('tactics.doubleToSpace'));
    const seconda = passa(f, b, c, 1312);
    assert(!seconda.facts.includes('pass.chainFourPlayers'));
    const terza = passa(f, c, d, 1313);
    assert(terza.facts.includes('pass.chainFourPlayers') && terza.facts.includes('tactics.fourthPlayerFree'));
    assert(!passa(f, d, b, 1314).facts.includes('pass.chainFourPlayers'));
    f.game.time += 8;
    assert(!passa(f, b, a, 1315).facts.includes('pass.chainFourPlayers'));
    difensori[2].excluded = true;
    const soloUno = passa(f, a, b, 1316);
    assert(!soloUno.facts.includes('pass.chainOutOfDouble') && !soloUno.facts.includes('tactics.doubleToSpace'));
  });
}
for(const difetto of ['rose incomplete','difensore ignoto','ricevente marcato','passatore senza pressione',
    'passatore nella propria metà','ricezione tardiva','possesso avversario','tempo diverso','segnatura']){
  check('nessuna lettura tattica senza fotografie coerenti · '+difetto,f=>{
    const att=formazioniTattiche(f), dif=f.teams[1], [,da,a]=att.players;
    Object.assign(da,{x:4,z:-6});Object.assign(a,{x:5,z:7});Object.assign(dif.players[1],{x:da.x,z:da.z});
    if(difetto==='rose incomplete')dif.players.pop();
    if(difetto==='difensore ignoto')dif.players[2].x=NaN;
    if(difetto==='ricevente marcato')Object.assign(dif.players[2],{x:a.x,z:a.z});
    if(difetto==='passatore senza pressione')dif.players[1].z=0;
    if(difetto==='passatore nella propria metà')da.x=-2;
    emettiSegnale('pass_released',{shooter:snapshotPlayer(da),revision:61});
    if(difetto==='ricezione tardiva')f.game.time+=3.1;
    if(difetto==='possesso avversario'){f.game.possTeam=dif;f.adapter.poll();}
    if(difetto==='tempo diverso')f.game.period++;
    if(difetto==='segnatura')dif.score++;
    ricevi(f,a,61);
    const fatti=f.events.at(-1)?.facts||[];
    assert.equal(fatti.includes('tactics.pressureToSpace'),false);
    assert.equal(fatti.includes('tactics.switchToSpace'),difetto==='passatore senza pressione');
  });
}

check('due occasioni di sei contro cinque da fuori richiedono parità intermedia, referto e stessa squadra',f=>{
  const att=formazioniTattiche(f),dif=f.teams[1],[,chi]=att.players;
  chi.x=3;dif.players[6].excluded=true;
  const riga={superiorita:1};f.campo.stat={squadre:[riga,{}]};
  const tiro=(tipo='superiorita',autore=chi)=>{
    f.game.possTeam=autore.team;f.ball.tipoTiro=tipo;
    f.shot(autore);return f.events.at(-1).facts.includes('tactics.repeatExtraManOutside');
  };
  assert.equal(tiro(),false);assert.equal(tiro(),false);
  riga.superiorita=2;assert.equal(tiro(),false,'un altro tentativo nel referto non basta');
  dif.players[6].excluded=false;f.adapter.poll();
  dif.players[6].excluded=true;riga.superiorita=1;assert.equal(tiro(),false);
  riga.superiorita=2;
  for (const esclusa of [att.players[5],dif.players[0]]) {
    esclusa.excluded=true;assert.equal(tiro(),false);esclusa.excluded=false;
  }
  assert.equal(tiro('perimetro'),false);
  chi.x=10;assert.equal(tiro(),false);chi.x=3;
  const riserva=dif.players.pop();assert.equal(tiro(),false);dif.players.push(riserva);
  assert.equal(tiro(),true);
  att.score++;f.native('gol','Gol',chi);
  assert(f.events.at(-1).facts.includes('tactics.repeatExtraManOutside'));
  f.game.period++;assert.equal(tiro(),false,'nessun confronto al nuovo tempo');
});
check('il tecnico distingue una nuova presa da fuori da respinta, duplicato, sostituto e cambio tempo',f=>{
  const t=formazioniTattiche(f), [,chi]=t.players, portiere=f.teams[1].players[0];chi.x=4;
  const presa=()=>{
    f.game.possTeam=t;f.shot(chi);Object.assign(f.ball,{state:'held',holder:portiere});
    f.native('parata','Parata!',portiere,undefined,'presa',{esitoConfermato:true});
    return f.events.at(-1).facts.includes('tactics.repeatHeldOutside');
  };
  assert.equal(presa(),false);
  f.native('parata','Parata!',portiere,undefined,'presa',{esitoConfermato:true});
  assert(!f.events.at(-1).facts.includes('tactics.repeatHeldOutside'),'stessa revisione');
  f.game.possTeam=t;f.shot(chi);Object.assign(f.ball,{state:'held',holder:portiere});
  f.native('parata','Parata!',portiere,undefined,'respinta',{esitoConfermato:true});
  assert(!f.events.at(-1).facts.includes('tactics.repeatHeldOutside'));
  assert.equal(presa(),true);
  chi.x=10;assert.equal(presa(),false);chi.x=4;
  portiere.scheda={id:'subentrato'};assert.equal(presa(),false);
  f.game.period++;assert.equal(presa(),false);
  f.generation=2;assert.equal(presa(),false);
});
check('servizio alla boa, scarico e conclusione immediata restano insieme sul gol',f=>{
  const t=formazioniTattiche(f), [,da,boa,ala]=t.players;
  Object.assign(da,{x:4,z:-6});Object.assign(boa,{x:11,z:0});Object.assign(ala,{x:5,z:5});
  passa(f,da,boa,301);passa(f,boa,ala,302);f.shot(ala);
  t.score++;f.native('gol','Gol',ala);
  assert(f.events.at(-1).facts.includes('tactics.finishAfterCenterOut'));
  passa(f,da,boa,303);passa(f,boa,ala,304);f.shot(ala);
  const gk=f.teams[1].players[0];Object.assign(f.ball,{state:'held',holder:gk});
  f.native('parata','Parata!',gk,undefined,'presa',{esitoConfermato:true});
  assert(f.events.at(-1).facts.includes('tactics.finishAfterCenterOut')&&f.events.at(-1).facts.includes('save.heldConfirmed'));
  f.game.possTeam=t;passa(f,da,boa,305);passa(f,boa,ala,306);
  ala.x=8;f.shot(ala);
  assert(!f.events.at(-1).facts.includes('tactics.finishAfterCenterOut'),'il tiro effettivo è dentro i sei');
  ala.x=5;
  for(const pausa of [true,false]){
    passa(f,da,boa,310);passa(f,boa,ala,311);
    if(pausa){f.game.time+=3;}else{f.native('fallo','Fallo semplice',ala);}
    f.shot(ala);assert(!f.events.at(-1).facts.includes('tactics.finishAfterCenterOut'));
  }
});

for(const variante of ['confermato','altro battitore','senza identità arbitrale','fuori tempo','altra ricezione','raddoppio lontano','periodo','interruzione']){
  check('marcatura del battitore osservata prima del fischio · '+variante,f=>{
    const t=formazioniTattiche(f), dif=f.teams[1], [,da,a,altro]=t.players;
    Object.assign(da,{x:3,z:-5});Object.assign(a,{x:6,z:0});
    const marcatore=dif.players[1];Object.assign(marcatore,{x:a.x+.6,z:a.z});
    if(variante==='raddoppio lontano')marcatore.z=8;
    const ricezione=passa(f,da,a,701);f.game.time+=variante==='fuori tempo'?2.2:.85;
    if(variante==='altra ricezione')ricevi(f,altro);
    if(variante==='interruzione')f.native('timeout','Timeout',marcatore);
    if(variante==='periodo')f.game.period++;
    const battitore=variante==='altro battitore'?altro:a;
    Object.assign(battitore,{freeThrow:true});Object.assign(f.ball,{state:'held',holder:battitore});
    f.game.state='stop';f.native('fallo','Fallo',marcatore,dif,'',variante==='senza identità arbitrale'?{}:{battitoreUid:battitore.uid});
    assert.equal(f.events.at(-1).facts.includes('tactics.foulOnMarkedReceiver'),variante==='confermato');
    assert.equal(f.events.at(-1).recentPassChainIds?.includes(ricezione.chainId)??false,variante==='confermato');
  });
}
console.log(`PASS tutte le ${incisioni.length} incisioni hanno un evento verificato nell’adapter`);
const off=ascoltaSegnali(()=>{throw new Error('test');});
assert.doesNotThrow(()=>emettiSegnale('test',{}));off();assert.equal(haOsservatori(),false);
console.log(`Telecronaca adapter: ${cases} scenari PASS + isolamento osservatori`);
