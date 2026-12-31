import assert from 'node:assert/strict';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';
import { aspettiGiaRaccontati, aggiungeUnAspetto } from '../src/telecronaca/dialogo.js';
import { analystAllowed } from '../src/telecronaca/regia.js';

let cases = 0;
async function test(name, fn) { await fn(); cases++; console.log(`PASS ${name}`); }
const phrase = (id, event) => ({ id, event, speaker: 'play_by_play', text: id, requiredFacts: [], family: event });
const base = { matchId: 'live', phase: 'live', score: [0, 0], period: 1, possession: 0 };
function fixture(phrases, output = {}) {
  let time = 0, wakeCount = 0;
  const calls = [];
  const engine = createCommentaryEngine({ phrases, clock: () => time, onWake: () => wakeCount++,
    output: { canPlay: () => true, durationMs: () => 600,
      play(u, callbacks) { const call = { u, time, stopped: false, end: callbacks.onEnd }; calls.push(call);
        return { stop() { call.stopped = true; } }; }, ...output },
    config: { naturalEditorial: true, autoPump: false, minGapMs: 750, urgentGapMs: 0,
      analystRatio: 0, familyCooldownMs: 0, maxPerMinute: 0 } });
  engine.setContext(base);
  return { engine, calls, setTime(t) { time = t; }, get wakes() { return wakeCount; },
    push(id, type, extra = {}) { engine.push({ id, type, time, ttl: 1100, context: base, ...extra }); } };
}
await test('espulsione 160ms dopo un passaggio: esito immediato senza sovrapposizione', () => {
  const f = fixture([phrase('passa', 'pass'), phrase('esce', 'exclusion')]);
  f.push('p', 'pass'); f.engine.pump(); f.setTime(160); f.push('e', 'exclusion');
  assert.equal(f.calls[0].stopped, true); assert.equal(f.wakes, 1);
  f.engine.pump(); assert.equal(f.calls[1].u.phraseId, 'esce'); assert.equal(f.calls[1].time, 160);
});
await test('tiro in volo350ms: usa la breve pronta, senza attendere la clip fredda', () => {
  let warm = 0;
  const f = fixture([phrase('lunga-fredda', 'shot'), phrase('tira', 'shot')], {
    canPlay: u => u.phraseId === 'tira' ? true : 'clip-not-ready', warm: () => { warm++; return Promise.resolve(true); },
  });
  const context = { ...base, ball: { state: 'flight', kind: 'shot', shot: { revision: 1 } } };
  f.engine.setContext(context); f.push('s', 'shot', { context }); f.engine.pump();
  assert.equal(f.calls[0].u.phraseId, 'tira'); assert.equal(warm, 0);
  f.setTime(350); f.calls[0].end(); f.engine.setContext({ ...base, ball: { state: 'held' } });
  assert.equal(f.engine.getDebug().queue.length, 0);
});
await test('ricezione davanti alla porta: frase breve già registrata e precedenza al vero tiro', () => {
  const brevi = { ...phrase('centro', 'pass'), requiredFacts: ['pass.centerReception'] };
  const f = fixture([phrase('appoggio', 'pass'), brevi, { ...brevi, id: 'lunga' }, phrase('tira', 'shot')], {
    durationMs: u => u.phraseId === 'lunga' ? 2050 : 1056,
  });
  const held = { ...base, state: 'play', ball: { state: 'held', holder: { identity: 'ITA:6', x:10, z:.2, team:0 } } };
  f.engine.setContext(held); f.push('c','pass',{context:held,facts:['pass.centerReception']}); f.engine.pump();
  assert.equal(f.calls[0].u.phraseId,'centro');assert.equal(f.calls[0].u.priority,30);
  f.setTime(720);
  const flight = { ...base, ball: { state:'flight', kind:'shot', shot:{ revision:8 } } };
  f.engine.setContext(flight);f.push('s','shot',{context:flight});f.engine.pump();
  assert.equal(f.calls[0].stopped,true);assert.equal(f.calls[1].u.phraseId,'tira');
});
for (const [frequenza,attesa] of [['discreta',3500],['normale',2600],['vivace',1900]]) {
await test(frequenza + ': prima il nome, poi il cambio di lato, poi il tiro senza ripetere il cambio', () => {
  const fact = 'pass.chainBackThenSwitch', shot = 'shot.afterBackThenSwitch';
  const nome = { ...phrase('Rossi', 'pass'), kind: 'player_name', subject: {role:'receiver',id:'A:2'} };
  const lettura = { ...phrase('Inverte il gioco', 'pass'), requiredFacts:['pass.receptionConfirmed',fact] };
  const tiro = { ...phrase('Tiro dopo il cambio', 'shot'), requiredFacts:[shot] };
  const f = fixture([nome, lettura, tiro, phrase('Tiro generico','shot')]);
  f.engine.configure({naturalEndings:true,rotatePassCalls:true,rotateDecisiveCalls:true, passNameShare:.6,
    passCooldownMs:3900, meaningfulPassCooldownMs:attesa, passFamilyCooldownMs:3000});
  f.push('p1','pass',{chainId:'pass-1',subjectIds:{receiver:'A:2'},facts:['pass.receptionConfirmed']});
  f.engine.pump();assert.equal(f.calls[0].u.text,'Rossi');
  f.setTime(600);f.calls[0].end();
  const secondo = Math.ceil(attesa*.7)+70; f.setTime(secondo);
  f.push('scollegato','pass',{chainId:'estraneo',previousPassChainId:'altra-azione',facts:['pass.receptionConfirmed',fact]});
  f.engine.pump();assert.equal(f.calls.length,1, 'la precedenza è per la stessa costruzione appena sentita');
  f.push('p2','pass',{chainId:'pass-2',previousPassChainId:'pass-1',facts:['pass.receptionConfirmed',fact]});
  f.engine.pump();assert.equal(f.calls[1].u.phraseId,lettura.id);
  f.setTime(secondo+600);f.calls[1].end();f.setTime(secondo+1400);
  f.push('tiro','shot',{chainId:'tiro',previousPassChainId:'pass-2',facts:[shot]});f.engine.pump();
  assert.equal(f.calls[2].u.phraseId,'Tiro generico');assert(f.calls.every(c => !c.stopped));
});
}
await test('il terzo uomo lascia la parola al ricevitore successivo e non copre il vero servizio alla boa', () => {
  const generica = { ...phrase('Terzo uomo','pass'), requiredFacts:['pass.chainThreePlayers'] };
  const altra = { ...phrase('Con tre uomini','pass'), requiredFacts:['pass.chainThreePlayers'] };
  const centro = { ...phrase('Dentro dopo il cambio','pass'), requiredFacts:['pass.chainSwitchThenCenter'] };
  const f = fixture([phrase('Appoggio','pass'),generica,altra,centro]);
  f.engine.configure({rotatePassCalls:true,topicCooldownMs:8000});
  f.push('1','pass',{facts:generica.requiredFacts}); f.engine.pump();
  assert([generica.id,altra.id].includes(f.calls[0].u.phraseId));
  f.setTime(600);f.calls[0].end();f.setTime(6500);
  f.push('2','pass',{facts:generica.requiredFacts});f.engine.pump();
  assert.equal(f.calls[1].u.phraseId,'Appoggio');
  f.setTime(7100);f.calls[1].end();f.setTime(13000);
  f.push('3','pass',{facts:['pass.centerReception',...centro.requiredFacts,...generica.requiredFacts]});
  f.engine.pump();assert.equal(f.calls[2].u.phraseId,centro.id);
});
await test('presa centrale prima di fallo, arretramento o passaggio: scade anche a pari possesso', () => {
  const held = { ...base, state:'play', teams:[{idx:0,goalX:12.5}],
    ball:{ state:'held', holder:{ identity:'ITA:6', x:10, z:.2, team:0 } } };
  for (const updated of [
    {...held,phase:'pause',state:'stop'}, {...held,ball:{...held.ball,freeThrow:true}},
    {...held,ball:{...held.ball,holder:{...held.ball.holder,x:5}}},
    {...held,ball:{state:'flight',kind:'pass'}},
  ]){
    const f=fixture([phrase('riceve','pass')]);f.engine.setContext(held);
    f.push('c','pass',{context:held,facts:['pass.centerReception']});f.setTime(120);
    f.engine.setContext(updated);f.engine.pump();assert.equal(f.calls.length,0);
    assert.ok(f.engine.getDebug().log.some(e=>e.reason==='stale-pass'));
  }
});
await test('fine warm prima dell’esito: sveglia il controller, non aspetta il tick250ms', async () => {
  let ready = false, finish;
  const f = fixture([phrase('tira', 'shot')], { canPlay: () => ready || 'clip-not-ready',
    warm: () => new Promise(resolve => { finish = () => { ready = true; resolve(true); }; }) });
  const context = { ...base, ball: { state: 'flight', kind: 'shot', shot: { revision: 1 } } };
  f.engine.setContext(context); f.push('s', 'shot', { context }); f.engine.pump();
  f.setTime(30); finish(); await Promise.resolve();
  assert.equal(f.wakes, 2); f.engine.pump(); assert.equal(f.calls[0].time, 30);
});
await test('esito già deciso durante warm: non racconta il tiro in ritardo', async () => {
  let ready = false, finish;
  const f = fixture([phrase('tira', 'shot')], { canPlay: () => ready || 'clip-not-ready',
    warm: () => new Promise(resolve => { finish = () => { ready = true; resolve(true); }; }) });
  const context = { ...base, ball: { state: 'flight', kind: 'shot', shot: { revision: 1 } } };
  f.engine.setContext(context); f.push('s', 'shot', { context }); f.engine.pump();
  f.setTime(200); f.engine.setContext({ ...base, ball: { state: 'held' } }); finish(); await Promise.resolve(); f.engine.pump();
  assert.equal(f.calls.length, 0); assert.ok(f.engine.getDebug().log.some(e => e.reason === 'stale-shot'));
});
await test('stessa attesa mantiene il candidato ordinario e il suo TTL', async () => {
  let ready = false, finish;
  const f = fixture([phrase('passa', 'pass')], { canPlay: () => ready || 'clip-not-ready',
    warm: () => new Promise(resolve => { finish = () => { ready = true; resolve(true); }; }) });
  f.push('p', 'pass'); f.engine.pump(); const expires = f.engine.getDebug().queue[0].event.expiresAt;
  f.setTime(40); finish(); await Promise.resolve(); f.engine.pump();
  assert.equal(f.calls[0].u.phraseId, 'passa'); assert.equal(f.calls[0].u.expiresAt, expires);
});
await test('il gol interrompe comunque la chiamata del tiro e passa davanti', () => {
  const f = fixture([phrase('tira', 'shot'), phrase('gol', 'goal')]);
  f.push('s', 'shot'); f.engine.pump(); f.setTime(150); f.push('g', 'goal'); f.engine.pump();
  assert.equal(f.calls[0].stopped, true); assert.equal(f.calls[1].u.phraseId, 'gol');
});
await test('non spezza l’ultima sillaba di Tira: gol dopo la coda breve, entro220ms', () => {
  const f = fixture([phrase('tira', 'shot'), phrase('gol', 'goal')]);
  f.push('s', 'shot'); f.engine.pump(); f.setTime(400);
  const goal = { ...base, score: [1, 0], phase: 'pause', state: 'goal' };
  f.engine.setContext(goal); f.push('g', 'goal', { context: goal, ttl: 9000 }); f.engine.pump();
  assert.equal(f.calls[0].stopped, false); assert.equal(f.calls.length, 1);
  const wakes = f.wakes; f.setTime(600); f.calls[0].end(); assert.equal(f.wakes, wakes + 1);
  f.engine.pump(); assert.equal(f.calls[1].u.phraseId, 'gol'); assert.equal(f.calls[1].time, 600);
});
await test('un fallo ordinario coperto da una voce non viene annunciato dopo la ripresa', () => {
  const f = fixture([phrase('passa', 'pass'), phrase('fallo', 'ordinary_foul')]);
  f.push('p', 'pass'); f.engine.pump(); f.setTime(160); f.push('f', 'ordinary_foul', { ttl: 3500 });
  f.setTime(1600); f.calls[0].end(); f.engine.pump();
  assert.equal(f.calls.length, 1); assert.ok(f.engine.getDebug().log.some(e => e.eventId === 'f' && e.reason === 'expired'));
});
const attesaTiroLibero = { ...base, phase: 'pause', state: 'stop',
  ball: { state: 'held', freeThrow: true, holder: { identity: 'ITA:7' } } };
function timeOutSeguitoDaFallo() {
  const f = fixture([phrase('time-out', 'timeout'), phrase('tiro libero', 'ordinary_foul')]);
  f.engine.configure({ minGapMs: 650 });
  f.push('t', 'timeout'); f.engine.pump();
  f.setTime(120); f.engine.setContext(attesaTiroLibero);
  f.push('f', 'ordinary_foul', { ttl: 5000, context: attesaTiroLibero }); f.engine.pump();
  assert.equal(f.calls[0].stopped, false);
  return f;
}
await test('fallo ancora da battere: finisce prima il time-out, poi un solo MP3 entro 1200 ms', () => {
  // La regia periodica non è sincronizzata con la fine del file audio.
  for (const residuo of [300, 450, 600]) for (let fase = 0; fase < 250; fase += 10) {
    const f = timeOutSeguitoDaFallo(), fine = 120 + residuo;
    f.setTime(fine); f.calls[0].end();
    for (let t = fine + fase; t < 1600; t += 250) { f.setTime(t); f.engine.pump(); }
    assert.equal(f.calls.length, 2, `coda ${residuo}, fase ${fase}`);
    const chiamata = f.calls[1];
    assert.equal(chiamata.u.eventId, 'f'); assert.equal(chiamata.u.speaker, 'play_by_play');
    assert.ok(chiamata.time >= fine + 250 && chiamata.time < 1320);
  }
});
await test('il fischio in attesa decade appena cambiano battitore, palla o decisione arbitrale', () => {
  for (const cambio of ['passaggio', 'tiro', 'già battuto', 'altra persona', 'altro fallo', 'espulsione', 'tempo scaduto']) {
    const f = timeOutSeguitoDaFallo();
    f.setTime(720); f.calls[0].end(); f.engine.pump();
    if (cambio === 'altro fallo' || cambio === 'espulsione') {
      f.push('nuovo', cambio === 'altro fallo' ? 'ordinary_foul' : 'exclusion', {context:attesaTiroLibero});
    } else if (cambio !== 'tempo scaduto') {
      const palla = cambio === 'altra persona' ? {...attesaTiroLibero.ball, holder:{identity:'ITA:6'}}
        : cambio === 'già battuto' ? {...attesaTiroLibero.ball, freeThrow:false}
        : {state:'flight',kind:cambio === 'tiro' ? 'shot' : 'pass',holder:null,freeThrow:false};
      f.engine.setContext({...base, state:'play', ball:palla});
    }
    f.setTime(cambio === 'tempo scaduto' ? 1320 : 1000); f.engine.pump();
    assert.ok(!f.engine.getMemory().history.some(r => r.eventId === 'f'), cambio);
    assert.ok(!f.engine.getDebug().queue.some(q => q.event.id === 'f'), cambio);
  }
});
await test('il replay lascia spazio a B anziché raccontare un cambio ordinario', () => {
  const f = fixture([phrase('gol', 'goal'), phrase('cambio', 'substitution_completed'),
    { ...phrase('analisi', 'replay'), speaker: 'analyst' }]);
  const context = { ...base, phase: 'pause', state: 'goal' };
  f.engine.setContext(context); f.push('g', 'goal', { context, chainId: 'goal-chain', ttl: 9000 }); f.engine.pump(); f.calls[0].end();
  f.setTime(1000); f.push('c', 'substitution_completed', { context }); f.engine.pump(); assert.equal(f.calls[1].u.phraseId, 'cambio');
  f.setTime(1100); const replay = { ...context, phase: 'replay', replay: { id: 1, phase: 'replay', remainingMs: 7000 } };
  f.engine.configure({ replayAnalystChance: 1, analystRatio: 1, analystGapMs: 0 }); f.engine.setContext(replay);
  f.push('r', 'replay', { context: replay, chainId: 'goal-chain' }); f.engine.pump();
  assert.equal(f.calls[1].stopped, true); assert.equal(f.calls[2].u.phraseId, 'analisi');
  assert.ok(f.engine.getDebug().log.some(e => e.reason === 'replay-focus'));
});
const flight = (revision, releaseKey) => ({...base, ball:{state:'flight',kind:'shot',shot:{revision,releaseKey}}});
await test('un rimbalzo conserva lo stesso tiro in attesa, un altro rilascio lo sostituisce', () => {
  const f=fixture([phrase('tira','shot')]);
  const primo=flight(10,'primo');
  f.engine.setContext(primo);f.push('uno','shot',{context:primo});
  f.setTime(200);f.engine.setContext(flight(11,'primo'));f.engine.pump();
  assert.equal(f.calls[0]?.u.eventId,'uno','stesso volo dopo il contatto con l’acqua');
  // Due conclusioni dalla stessa posizione possono avere la stessa impronta.
  const g=fixture([phrase('tira','shot')]);
  g.engine.setContext(primo);g.push('uno','shot',{context:primo});
  const secondo=flight(12,'primo');
  g.setTime(200);g.engine.setContext(secondo);g.push('due','shot',{context:secondo});g.engine.pump();
  assert.deepEqual(g.calls.map(c=>c.u.eventId),['due']);
  const diverso=fixture([phrase('tira','shot')]);
  diverso.engine.setContext(primo);diverso.push('uno','shot',{context:primo});
  diverso.engine.setContext(flight(10,'altro-tiratore'));diverso.engine.pump();
  assert.equal(diverso.calls.length,0,'impronte diverse anche se il numero coincide');
});
await test('la ribattuta supera la vecchia respinta, il muro supera un tiro non ancora chiamato', async () => {
  let ready=false,finish;
  const f=fixture([phrase('tira','shot'),phrase('respinta','save')],{
    canPlay:()=>ready || 'clip-not-ready',warm:()=>new Promise(resolve=>{finish=()=>{ready=true;resolve(true)};})
  });
  f.push('respinta-prima','save',{ttl:3500});f.engine.pump();
  const tiro=flight(9,'ribattuta');
  f.setTime(200);f.engine.setContext(tiro);f.push('nuovo-tiro','shot',{context:tiro});finish();await Promise.resolve();f.engine.pump();
  assert.deepEqual(f.calls.map(c=>c.u.eventId),['nuovo-tiro']);
  assert.ok(f.engine.getDebug().log.some(e=>e.reason==='shot-superseded'&&e.eventId==='respinta-prima'));
  const g=fixture([phrase('tira','shot'),phrase('murata','block')]);
  g.engine.setContext(tiro);g.push('rilascio','shot',{context:tiro});
  g.setTime(120);g.push('braccio-difensore','block',{context:tiro});g.engine.pump();
  assert.deepEqual(g.calls.map(c=>c.u.eventId),['braccio-difensore']);
});
await test('Salta conserva un gol confermato in attesa e scarta la lettura delle immagini', async () => {
  let pronta=false,sblocca;
  const f=fixture([phrase('rete','goal'),phrase('rivediamo','replay')],{
    canPlay:()=>pronta||'clip-not-ready',warm:()=>new Promise(resolve=>{sblocca=()=>{pronta=true;resolve(true)};})
  });
  const segnata={...base,phase:'pause',state:'stop',score:[1,0]};
  f.engine.setContext(segnata);f.push('rete-a','goal',{context:segnata,ttl:9000});f.engine.pump();
  const replay={...segnata,phase:'replay',replay:{id:5,phase:'replay',remainingMs:3000}};
  f.engine.setContext(replay);f.push('film','replay',{context:replay,replayId:5});
  f.engine.skipReplay();
  assert.deepEqual(f.engine.getDebug().queue.map(item=>item.event.id),['rete-a']);
  sblocca();await Promise.resolve();f.engine.setContext({...segnata,phase:'live',state:'play'});f.engine.pump();
  assert.deepEqual(f.calls.map(c=>c.u.eventId),['rete-a']);
  f.engine.setPaused(true);
  assert.equal(f.calls[0].stopped,true,'la pausa richiesta ferma anche il gol');
});
await test('Orus risponde a una parata trattenuta e lascia libera la ripartenza', () => {
  const a=phrase('afferra','save'),b={...phrase('lettura','save'),speaker:'analyst',requiredFacts:['shot.distanceAtReleaseAboveConfiguredLongRangeThreshold']};
  const held={...base,state:'play',quietAnalysisAllowed:false,quietKeeperOutlet:true,ball:{state:'held',holder:{identity:'HUN:1'}}};
  const facts=['save.heldConfirmed','shot.distanceAtReleaseAboveConfiguredLongRangeThreshold'];
  function presa(contesto=held,fatti=facts) {
    const f=fixture([a,b]);
    f.engine.configure({analystRatio:1,analystGapMs:1350});
    f.engine.setContext(contesto);f.push('parata','save',{context:contesto,ttl:3500,chainId:'tiro',subjectIds:{goalkeeper:'HUN:1'},facts:fatti});
    f.engine.pump();assert.equal(f.calls[0].u.speaker,'play_by_play');
    f.setTime(2200);f.calls[0].end();f.setTime(3700);
    return f;
  }
  const f=presa();f.engine.pump();assert.deepEqual(f.calls.map(c=>c.u.speaker),['play_by_play','analyst']);
  assert.equal(f.calls[1].u.chainId,'tiro');
  f.engine.setContext({...held,quietKeeperOutlet:false,ball:{state:'flight',kind:'pass'}});
  assert.equal(f.calls[1].stopped,true,'il rilancio chiude l’analisi attiva');
  for(const [ctx,verificati] of [
    [{...held,quietKeeperOutlet:false},facts],
    [{...held,ball:{state:'held',holder:{identity:'ITA:1'}}},facts],
    [held,['save.actualReboundNotHeld',facts[1]]],
    [held,['save.heldConfirmed']],
  ]){
    const g=presa(ctx,verificati);g.engine.pump();assert.equal(g.calls.length,1);
  }
  const h=presa();h.engine.setContext({...held,quietKeeperOutlet:false});h.engine.setContext(held);h.engine.pump();
  assert.equal(h.calls.length,1,'la vecchia finestra non riapre alla pressione successiva');
});
await test('il punteggio segue il gesto reale; dopo una lettura completa torna spazio al racconto', () => {
  const tiro = {...phrase('ribattuta','goal'),text:'Gol sulla ribattuta!',requiredFacts:['goal.confirmed','shot.secondChanceAfterSave']};
  const sorpasso = {...phrase('sorpasso','lead_change'),text:"L'hanno ribaltata!",requiredFacts:['goal.confirmed','score.leadReversed']};
  const numero = (id,event,text) => ({...phrase(id,event),text,semanticGroup:'gol:tabellone',
    requiredFacts:['goal.confirmed','score.afterForScorer.'+id]});
  const treDue = numero('3-2','lead_change','Sono davanti! Tre a due.');
  const quattroDue = numero('4-2','goal','Il tabellone adesso dice quattro a due.');
  const dueQuattro = numero('2-4','deficit_reduced','Accorciano! Quattro a due adesso.');
  const calls=[];
  const f=fixture([tiro,sorpasso,treDue,quattroDue,dueQuattro],{supportsCompositions:true,
    play(u,cb){calls.push({u,cb});return {stop(){}};}});
  f.engine.configure({composeCalls:true,phraseCooldownMs:0,protectCriticalEvents:true});
  const rete=(id,type,score,facts)=>{
    const context={...base,phase:'pause',state:'stop',score};
    f.engine.setContext(context);f.push(id,type,{context,alternativeTypes:type==='goal'?[]:['goal'],facts:['goal.confirmed',...facts]});
    f.engine.pump();
  };
  rete('a','lead_change',[2,3],['score.leadReversed','score.afterForScorer.3-2']);
  assert.deepEqual(calls[0].u.parts.map(p=>p.phraseId),['sorpasso','3-2']);
  assert.equal(calls[0].cb.allowPart(1),true);
  calls[0].cb.onPart(1);calls[0].cb.onEnd();
  f.setTime(3000);rete('b','goal',[2,4],['shot.secondChanceAfterSave','score.afterForScorer.4-2']);
  assert.equal(calls[1].u.phraseId,'ribattuta');assert.equal(calls[1].u.parts,undefined);
  calls[1].cb.onEnd();
  f.setTime(6000);rete('c','deficit_reduced',[3,4],['score.afterForScorer.3-4']);
  assert.equal(calls.length,2,'nessun 4 a 2 sul 4 a 3, neppure a ruoli invertiti');
  const pari={...phrase('parita','equalizer'),text:'È di nuovo pari!',requiredFacts:['goal.confirmed','score.isLevelAfter'],editorialValue:10};
  const numeroPari=numero('4-4','equalizer','Quattro pari! Si ricomincia da qui.');
  const g=fixture([pari,numeroPari],{supportsCompositions:true});
  const context={...base,phase:'pause',score:[4,4]};
  g.engine.setContext(context);g.push('pari','equalizer',{context,facts:['goal.confirmed','score.isLevelAfter','score.afterForScorer.4-4']});g.engine.pump();
  assert.equal(g.calls[0].u.phraseId,'4-4');assert.equal(g.calls[0].u.parts,undefined,'il pareggio si annuncia una volta sola');
});
await test('il tecnico usa un fatto nuovo dello stesso passaggio dopo la fine della voce A', () => {
  const chiama={...phrase('lancio','pass'),text:'Lancio lungo.',requiredFacts:['pass.longConfirmed']};
  const b=(id,testo,fatto,valore)=>({...phrase(id,'pass'),text:testo,speaker:'analyst',editorialKind:'analysis',
    editorialValue:valore,requiredFacts:[fatto]});
  const distanza=b('distanza','Da così lontano la scelta si fa prima.','pass.longConfirmed',9);
  const cambio=b('lato','Dall’altro lato cambia l’angolo del tiro.','pass.crossedWidth',3);
  const falsa=b('scarico','La boa può riceverla ancora.','pass.returnedByCenterForward',10);
  const f=fixture([chiama,distanza,cambio,falsa]);
  const contesto={...base,state:'play',quietAnalysisAllowed:true};
  f.engine.configure({analystRatio:1,analystGapMs:1200});
  f.engine.setContext(contesto);
  f.push('p','pass',{context:contesto,facts:['pass.longConfirmed','pass.crossedWidth']});f.engine.pump();
  assert.equal(f.calls[0].u.text,chiama.text);
  f.setTime(600);f.calls[0].end();f.setTime(1000);f.engine.pump();assert.equal(f.calls.length,1);
  f.setTime(1850);f.engine.pump();
  assert.equal(f.calls[1]?.u.text,cambio.text,'la voce tecnica spiega il cambio di lato; non ripete la distanza');
  assert.equal(f.calls[1].u.chainId,f.calls[0].u.chainId);f.engine.dispose();
});
await test('una seconda clip non partita resta inedita; un nuovo passaggio chiude la risposta al primo', () => {
  const frase=(id,fatto,voce)=>({id,speaker:voce,editorialKind:'analysis',requiredFacts:[fatto]});
  const lancio=frase('lancio','pass.longConfirmed','play_by_play');
  const lato=frase('cambio','pass.crossedWidth','play_by_play');
  const tecnico=frase('tecnico','shot.immediateAfterCrossPoolPass','analyst');
  const byId=new Map([lancio,lato,tecnico].map(p=>[p.id,p]));
  const primo={id:'p1',type:'pass',chainId:'c1'};
  const storia=[{eventId:'p1',chainId:'c1',speaker:'play_by_play',parts:[{phraseId:lancio.id}]}];
  assert.ok(aggiungeUnAspetto(tecnico,aspettiGiaRaccontati(primo,storia,byId)));
  storia[0].parts.push({phraseId:lato.id});
  assert.equal(aggiungeUnAspetto(tecnico,aspettiGiaRaccontati(primo,storia,byId)),false);
  const secondo={id:'p2',type:'pass',chainId:'c2'};
  storia.push({eventId:'p2',chainId:'c2',speaker:'play_by_play',phraseId:lancio.id});
  const quieto={phase:'live',quietAnalysisAllowed:true};
  assert.equal(analystAllowed(primo,quieto,storia),false);
  assert.equal(analystAllowed(secondo,quieto,storia),true);
  assert.equal(analystAllowed(secondo,{...quieto,quietAnalysisAllowed:false},storia),false);
});
await test('espulsione con sei secondi di possesso: finisce la chiamata breve ed entra il gol', () => {
  const lungo = {...phrase('lunga','exclusion'),editorialValue:10};
  const breve = {...phrase('breve','exclusion'),editorialValue:6};
  const goal = phrase('rete','goal');
  const durate={lunga:1890,breve:1080,rete:1200};
  const inGioco={...base,state:'play',shotClock:6};
  let fineDellaVoce;
  const iniziate=[],precedenze=[];
  const f=fixture([lungo,breve,goal],{durationMs:u=>durate[u.phraseId],
    play(u,cb){iniziate.push(u.phraseId);fineDellaVoce=cb.onEnd;
      return {stop(){},finishAtBoundary(grado){precedenze.push(grado);}};}});
  f.engine.configure({naturalEndings:true});
  f.engine.setContext(inGioco);f.push('e','exclusion',{context:inGioco});f.engine.pump();
  assert.deepEqual(iniziate,['breve']);
  // Il gol arriva durante la frase. L'output restituisce la voce sul confine
  // effettivo, e il gol resta in testa anche se il possesso è già cambiato.
  f.setTime(510);
  const gol={...inGioco,phase:'pause',state:'stop',score:[1,0],possession:1};
  f.engine.setContext(gol);f.push('g','goal',{context:gol});f.engine.pump();
  assert.deepEqual(iniziate,['breve']);assert.deepEqual(precedenze,['gol']);
  f.setTime(1080);fineDellaVoce();f.engine.pump();assert.deepEqual(iniziate,['breve','rete']);
  const g=fixture([lungo,breve],{durationMs:u=>durate[u.phraseId]});
  const pausa={...inGioco,phase:'pause',state:'stop'};
  g.engine.setContext(pausa);g.push('pausa','exclusion',{context:pausa});g.engine.pump();
  assert.equal(g.calls[0].u.phraseId,'lunga','a gioco fermo c’è spazio per la sanzione completa');
});
console.log(`PASS urgenza v124: ${cases} gruppi, output controllato, nessuna valutazione acustica`);
