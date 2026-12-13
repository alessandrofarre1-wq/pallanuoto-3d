// Revisione del piano: non inventa asset, durate o verifiche d'ascolto.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { prepareRepertoireV123, normalizedText, validateRepertoireApprovalV123 } from '../strumenti/prepara-repertorio-v123.mjs';
import { resolvePhrase } from '../src/telecronaca/selettore.js';

const root=new URL('../',import.meta.url);
const bytes=path=>readFile(new URL(path,root));
const load=async path=>JSON.parse(await bytes(path));
const hash=value=>createHash('sha256').update(value).digest('hex');
const outputs=await prepareRepertoireV123(),again=await prepareRepertoireV123();
const plan=JSON.parse(outputs.get('docs/telecronaca/piano-audio-v123.json'));
const coverage=JSON.parse(outputs.get('docs/telecronaca/copertura-v123.json'));
const [base,audio,names,approval]=await Promise.all([
  load('src/telecronaca/dati/frasi-audio-v122.json'),load('src/telecronaca/dati/audio-v122.json'),
  load('src/telecronaca/dati/nomi-audio-v121.json'),load('docs/telecronaca/approvazione-v123.json'),
]);
let cases=0;
async function check(name,run){await run();cases++;console.log('PASS',name);}

await check('1910 nuovi testi interi, obiettivo 2300, cognomi separati dal lotto',()=>{
  assert.equal(base.phrases.length,390);assert.equal(audio.clips.length,390);assert.equal(names.clips.length,477);
  assert.equal(plan.clips.length,1910);assert.equal(coverage.plannedNew,1910);
  assert.equal(base.phrases.length+plan.clips.length,2300);assert.equal(coverage.targetPhrases,2300);
  assert.equal(coverage.recordedNow,390);assert.equal(coverage.namesRecorded,477);
  assert.deepEqual(plan.sources.map(s=>s.phrases),[640,670,600]);
  assert.ok(plan.clips.every(p=>p.event!=='player_name'&&p.kind!=='player_name'));
  assert.equal(Object.values(coverage.speakersAfterRecording).reduce((a,b)=>a+b,0),2300);
});

await check('le 390 frasi registrate, i manifest e i 477 cognomi restano byte identici',async()=>{
  for(const [path,expected] of [
    ['src/telecronaca/dati/frasi-audio-v122.json','102dd039a45ea6ed7bb1bd4bd61e6c0847d9bfb4886a3ce336d0853b71e75ac5'],
    ['src/telecronaca/dati/audio-v122.json','905aa31896f71f4386191cea001266fbc8d03940672260ed4b0f4d0321e07073'],
    ['src/telecronaca/dati/nomi-audio-v121.json','93163c4a1de780cc6752723125a597c2fdaf64e8c02b61881828a33896c0d357'],
    ['dati-sorgente/telecronaca/waterpolo7_telecronaca_v015.json','bdf4519542bde9bbb6a0d415e74db9323c7855a238e2d27728a66fcf3f7944f3'],
  ])assert.equal(hash(await bytes(path)),expected,path);
});

await check('piano e copertura riproducibili, con hash delle sorgenti effettive',async()=>{
  assert.deepEqual([...outputs.keys()],[...again.keys()]);
  for(const [path,content] of outputs){
    assert.equal(hash(content),hash(again.get(path)),`${path}: riproducibilità`);
    assert.equal(hash(await bytes(path)),hash(content),`${path}: rigenerare il piano`);
  }
  assert.equal(plan.baseCatalogSha256,hash(await bytes(plan.baseCatalog)));
  assert.deepEqual(plan.sources,coverage.sources);
  for(const source of plan.sources){
    assert.equal(source.sha256,hash(await bytes(source.path)),source.path);
    const data=await load(source.path);
    assert.equal(data.groups.reduce((n,g)=>n+g.variants.length,0),source.phrases);
  }
});

await check('ID e testi sono nuovi, completi, distinti e fedeli alle varianti approvate editorialmente',async()=>{
  const ids=new Set(base.phrases.map(p=>p.id));
  const texts=new Set(base.phrases.map(p=>normalizedText(p.text)));
  const byGroup=new Map();
  for(const source of plan.sources){
    const data=await load(source.path);
    for(const group of data.groups)byGroup.set(group.id,{...group,speaker:data.speaker});
  }
  for(const p of plan.clips){
    assert.ok(!ids.has(p.id),p.id);ids.add(p.id);assert.equal(p.id,p.phraseId);
    const key=normalizedText(p.text);
    assert.ok(!texts.has(key),p.text);texts.add(key);assert.ok(!/[{}]/.test(p.text));
    const source=byGroup.get(p.editorialGroup);assert.ok(source,p.id);
    assert.equal(p.event,source.event);assert.equal(p.speaker,source.speaker);
    assert.deepEqual(p.requiredFacts,source.requiredFacts);assert.ok(source.variants.includes(p.text));
    assert.equal(p.generationInput.prompt,p.text);assert.equal(p.generationInput.voice,p.voice);
    assert.equal(p.voice,{play_by_play:'Algieba',analyst:'Orus'}[p.speaker]);
    assert.deepEqual(p.variables,[]);assert.deepEqual(p.bindings,{});
  }
  for(const [id,source] of byGroup){
    const clips=plan.clips.filter(p=>p.editorialGroup===id);
    assert.equal(clips.length,source.variants.length,id);
    assert.equal(new Set(clips.map(p=>p.text)).size,source.variants.length,id);
  }
  assert.equal(texts.size,2300,'testi distinti anche fra le due voci');
});

await check('tutte le guardie sono effettive e ogni fatto mancante impedisce la frase',()=>{
  for(const p of plan.clips){
    assert.ok(p.requiredFacts.length>0,p.id);assert.equal(new Set(p.requiredFacts).size,p.requiredFacts.length,p.id);
    const event={type:p.event,facts:p.requiredFacts,variables:{},roles:{}};
    assert.equal(resolvePhrase(p,event).ok,true,p.id);
    for(const missing of p.requiredFacts)assert.equal(resolvePhrase(p,{...event,facts:p.requiredFacts.filter(f=>f!==missing)}).ok,false,`${p.id}: ${missing}`);
    assert.equal(resolvePhrase(p,{...event,type:'evento_inesistente'}).ok,false,p.id);
    for(const contradictory of [
      ['save.heldConfirmed','save.actualReboundNotHeld'],
      ['shot.leftHandedAtRelease','shot.rightHandedAtRelease'],
      ['shot.actualCloseRangeOrigin','shot.distanceAtReleaseAboveConfiguredLongRangeThreshold'],
      ['one_goal_gap','two_goal_gap'],['score.isLevelAfter','one_goal_gap'],['score.isLevelAfter','two_goal_gap'],
    ])assert.ok(!contradictory.every(f=>p.requiredFacts.includes(f)),`${p.id}: ${contradictory.join(' + ')}`);
  }
});

await check('i nuovi eventi richiedono le prove native e non ereditano esiti o identità mancanti',()=>{
  const guards={
    pass:['pass.receptionConfirmed','pass.sameSequenceIdentity'],
    shot:['shot.actualRelease','shot.shooterSnapshot'],
    save:['shot.goalkeeperContactConfirmed','contact.playerIsGoalkeeper','shot.finalOutcomeResolved','shot.finalOutcomeNoGoal'],
    replay:['replay.actualPlaybackActive','replay.confirmedGoalAction','goal.confirmed'],
    ordinary_foul:['foul.ordinaryConfirmed'],
    interception:['possession.defensiveRecoveryConfirmed','recovery.playerAndTeamVerified','recovery.interceptionConfirmed'],
    steal:['possession.defensiveRecoveryConfirmed','recovery.playerAndTeamVerified','recovery.stealConfirmed'],
    center_steal:['possession.defensiveRecoveryConfirmed','recovery.playerAndTeamVerified','recovery.stealConfirmed','recovery.centerDuelStealConfirmed'],
    block:['shot.defenderContactConfirmed','contact.playerIsOutfieldDefender','contact.actualDefenderHandOrArmContact'],
    shot_clock_violation:['possession.shotClockExpiredConfirmed','possession.awardedTeamVerified'],
    corner_awarded:['restart.cornerAwardedConfirmed','restart.teamVerified'],
    throw_in:['restart.ballOutConfirmed','restart.teamVerified'],
    goalkeeper_restart:['restart.goalkeeperThrowAwardedConfirmed','restart.teamVerified'],
    substitution_completed:['substitution.actualChangeConfirmed','substitution.teamVerified'],
    player_returned:['reentry.playerReturnedConfirmed','reentry.playerIdentityConfirmed'],
    simultaneous_exclusions:['sanctions.simultaneousExclusionsConfirmed','sanctions.oneExclusionPerTeam'],
    simulation_warning:['sanction.teamYellowCardConfirmed','sanction.repeatedSimulationConfirmed'],
    advantage_played:['foul.advantageAppliedConfirmed'],
    shootout_missed:['shootout.currentAttemptResolvedAsNoGoal'],
  };
  const emittedTypes=new Set([...base.phrases.map(p=>p.event),...Object.keys(guards)]);
  for(const p of plan.clips)assert.ok(emittedTypes.has(p.event),`${p.id}: evento senza sorgente nativa`);
  for(const [type,required] of Object.entries(guards)){
    const phrases=plan.clips.filter(p=>p.event===type);assert.ok(phrases.length>0,type);
    for(const p of phrases)for(const fact of required)assert.ok(p.requiredFacts.includes(fact),`${p.id}: ${fact}`);
  }
  const contextFacts=['full_history','final_period','period.isFinalRegulation','late_game',
    'one_goal_gap','two_goal_gap','team_leading','score.teamLeading'];
  const optional={player_returned:['reentry.exclusionTimeEnded','reentry.possessionRegained'],
    shootout_missed:['shootout.attemptOutOfPlayConfirmed','shootout.attemptTimeExpiredConfirmed',
      'shootout.attemptInterruptedMotionConfirmed','shootout.attemptOutfieldRecoveryConfirmed']};
  for(const [type,required] of Object.entries(guards).filter(([type])=>!['pass','shot','save','replay'].includes(type))){
    const shared=type==='shootout_missed'?contextFacts.filter(f=>!['final_period','period.isFinalRegulation','late_game'].includes(f)):contextFacts;
    const observed=new Set([...required,...shared,...(optional[type]||[])]);
    for(const p of plan.clips.filter(p=>p.event===type))for(const fact of p.requiredFacts)
      assert.ok(observed.has(fact),`${p.id}: fatto non osservabile per ${type}: ${fact}`);
  }
  for(const p of plan.clips.filter(p=>['block','post','crossbar'].includes(p.event))){
    assert.ok(!p.requiredFacts.includes('shot.finalOutcomeNoGoal'),p.id);
    assert.ok(!p.requiredFacts.includes('shot.finalOutcomeResolved'),p.id);
  }
  for(const p of plan.clips.filter(p=>['player_returned','simultaneous_exclusions'].includes(p.event)))
    assert.ok(!p.requiredFacts.includes('players.actualEqualOutfieldCounts'),p.id);
});

await check('il consenso corrente autorizza solo questo lotto e non si presenta come audio registrato o importato',async()=>{
  assert.equal(plan.status,'authorized');assert.equal(plan.generation.approvedForGeneration,true);
  assert.equal(plan.generation.approvalFile,'docs/telecronaca/approvazione-v123.json');
  assert.equal(plan.generation.approvalSha256,hash(await bytes(plan.generation.approvalFile)));
  assert.equal(approval.date,'2026-12-12');assert.equal(approval.questionItemId,'call_7429a2d253d04d4eab6b36dd585a5228');
  assert.equal(approval.question,'Per passare dalle 390 frasi registrate a circa 2.300, quale budget massimo vuoi dedicare alla generazione audio con Algieba e Orus? Il precedente calcolo era circa 3,45 USD per 300 clip; il servizio non offre un preventivo finale garantito.');
  assert.equal(approval.answer,'Circa 25 USD');assert.equal(approval.approximateBudgetUsd,25);
  assert.equal(approval.maximumClips,1910);assert.deepEqual(approval.scope,{newPhrases:1910,play_by_play:1310,analyst:600,newNames:0});
  assert.equal(approval.phrasesSha256,'8b3762ac85ed50d6dcbffdb5aab253c313e926e60c8f41ad80718d6aa42d10a3');
  assert.equal(hash(JSON.stringify(plan.clips)),approval.phrasesSha256,'tutti i metadati delle clip restano immutati');
  assert.equal(plan.generation.phrasesSha256,approval.phrasesSha256);
  assert.deepEqual(approval.sources,plan.sources);assert.equal(approval.baseCatalogSha256,plan.baseCatalogSha256);
  assert.equal(approval.unlimitedOrFutureProductionApproved,false);assert.equal(approval.previous509And300ApprovalsApply,false);
  assert.equal(approval.invoiceTotalUsd,null);assert.equal(approval.invoiceStatus,'unknown');assert.equal(approval.providerFinalQuoteAvailable,false);
  assert.equal(plan.generation.providerRequestsByThisTool,0);assert.equal(plan.generation.unlimitedProductionApproved,false);
  assert.equal(plan.metrics.providerEstimate.totalUsd,null);assert.ok(plan.generation.activationBlockedUntil.length>=3);
  assert.equal(coverage.status,'authorized-recording-plan-only');
  const runtimeIds=new Set([...audio.clips,...names.clips].flatMap(c=>[c.id,c.phraseId]));
  for(const p of plan.clips){
    assert.ok(!runtimeIds.has(p.id),p.id);
    for(const field of ['url','duration','durationMs','sha256','bytes','sourceFile','audioBuffer'])
      assert.equal(Object.hasOwn(p,field),false,`${p.id}: ${field}`);
  }
});

await check('il consenso non si trasferisce a testi, istruzioni, guardie, voci, fonti o budget diversi',()=>{
  const context={sources:plan.sources,clips:plan.clips,baseCatalogSha256:plan.baseCatalogSha256,
    arithmeticPromptAndStyleUsd:plan.metrics.arithmeticPromptAndStyleUsd};
  assert.equal(validateRepertoireApprovalV123(approval,context),approval);
  const alteredSource=structuredClone(context.sources);alteredSource[0].sha256='0'.repeat(64);
  assert.throws(()=>validateRepertoireApprovalV123(approval,{...context,sources:alteredSource}));
  for(const mutate of [
    clip=>{clip.text+=' Testo diverso.';},
    clip=>{clip.generationInput.style_instructions+=' Altre istruzioni.';},
    clip=>{clip.requiredFacts=[];},
    clip=>{clip.family='altra-famiglia';},
    clip=>{clip.mode='allow';},
  ]){
    const altered=structuredClone(plan.clips[0]);mutate(altered);
    assert.throws(()=>validateRepertoireApprovalV123(approval,{...context,clips:[altered,...plan.clips.slice(1)]}));
  }
  assert.throws(()=>validateRepertoireApprovalV123(approval,{...context,clips:plan.clips.toReversed()}));
  assert.throws(()=>validateRepertoireApprovalV123({...approval,approximateBudgetUsd:10},context));
  assert.throws(()=>validateRepertoireApprovalV123({...approval,maximumClips:2000},context));
  assert.throws(()=>validateRepertoireApprovalV123({...approval,voices:{play_by_play:'Orus',analyst:'Algieba'}},context));
  assert.throws(()=>validateRepertoireApprovalV123({...approval,unlimitedOrFutureProductionApproved:true},context));
});

console.log(`PASS piano telecronaca v123: ${cases} verifiche, nessuna generazione audio`);
