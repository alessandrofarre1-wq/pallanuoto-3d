import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { applicaCurazione, metadatiEditoriali } from '../src/telecronaca/editoriale.js';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';
import { SVILUPPI_PASSAGGIO, SVILUPPI_TIRO } from '../src/telecronaca/filo-azione.js';
import { resolvePhrase } from '../src/telecronaca/selettore.js';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';
import { FAMIGLIE, FREQUENZE, REGIA } from '../src/telecronaca/avvio.js';
import { measureMp3Frames } from '../strumenti/assembla-telecronaca-v123.mjs';
globalThis.window = {};
const { TEMPI_REPLAY } = await import('../src/replay.js');

const diretta = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/diretta207.json', import.meta.url), 'utf8'));
const bordovasca = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/bordovasca.json', import.meta.url), 'utf8'));
const azioni = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/azioni-live218.json', import.meta.url), 'utf8'));
const bordocampo = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/diretta-estesa218.json', import.meta.url), 'utf8'));
const raccordi = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/raccordi218.json', import.meta.url), 'utf8'));
import { azioniDecisive } from '../src/telecronaca/dati/voci-di-gara.js';
const {phrases, manifest} = catalogoPartita({diretta,bordovasca,azioni,bordocampo,raccordi,azioniDecisive});
const registrate = phrases.filter(p => !p.clipId || p.clipId === p.id);
const abilitate = applicaCurazione(registrate);
assert.equal(registrate.length, diretta.clips.length + bordovasca.clips.length + azioni.clips.length + bordocampo.clips.length + raccordi.clips.length + azioniDecisive.clips.length);
const archiviate = registrate.filter(p => !metadatiEditoriali(p).matchEligible);
assert.equal(archiviate.length, 12);
assert.ok(archiviate.every(p => p.curazione.editorialReason === 'termine-impreciso-per-la-traversa'));
const frasiDiBase = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/frasi-audio-v123.json', import.meta.url)));
const audioDiBase = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/audio-v123.json', import.meta.url)));
const baseRegistrata = catalogoPartita({ catalog: frasiDiBase, manifest: audioDiBase });
const inPartita = [...applicaCurazione(baseRegistrata.phrases), ...abilitate];
const contatti = inPartita.filter(p => p.event === 'crossbar');
const ribattute = inPartita.filter(p => p.requiredFacts.includes('shot.secondChanceAfterCrossbar'));
assert.ok(contatti.length >= 23 && ribattute.length >= 9);
assert.ok([...contatti, ...ribattute].every(p => /\btraversa\b/iu.test(p.text)),
  'la voce chiama la traversa per nome sul contatto, sulla ribattuta e nel replay');
for (const p of [...contatti, ...ribattute]) {
  assert.doesNotMatch(p.text, /\bbuss(?:a|ano|are)\b/iu, p.id + ' deve descrivere il contatto con la traversa');
}
for (const p of inPartita) {
  if (p.event === 'shot') {
    assert.doesNotMatch(p.text, /\bscagli\p{L}*/iu, p.id + ' deve chiamare il tiro in italiano parlato');
  }
  assert.doesNotMatch(p.text, /\b(?:riparte\s+da\s+più\s+indietro|grazie\s+alla\s+rubata)\b/iu, p.id);
}
// Le correzioni di dizione restano legate al fatto che autorizza quella chiamata.
// Ad esempio, lo scarico è un passaggio all'indietro effettivamente ricevuto.
for (const [id, tipo, fatto] of [
  ['vasca222tp_shot_002', 'shot', 'shot.actualRelease'],
  ['vasca222tp_crossbar_003', 'crossbar', 'contact.correctGoalFramePart'],
  ['raccordo218_085', 'pass', 'pass.goesBack'],
  ['fischio-01a2b90a-a495-72b0-a0fb-4b1aec25eeeb', 'steal', 'recovery.stealConfirmed'],
]) {
  const frase = inPartita.find(p => p.id === id);
  assert.equal(frase?.event, tipo, id + ' deve far parte della diretta');
  assert.ok(resolvePhrase(frase, {type:tipo, facts:frase.requiredFacts}).ok);
  assert.equal(resolvePhrase(frase, {type:tipo, facts:frase.requiredFacts.filter(f=>f!==fatto)}).ok, false);
}
assert.ok(azioni.clips.length >= 40);
const nuove = [...azioni.clips,...bordocampo.clips,...raccordi.clips,...azioniDecisive.clips];
const azioniIds = new Set(nuove.map(c=>c.id));
assert.equal(new Set(nuove.map(c=>c.sha256)).size,nuove.length);
assert.equal(new Set(nuove.map(c=>c.source.requestId)).size,nuove.length);
assert.deepEqual(new Set(azioni.clips.map(c=>c.voice)),new Set(['Algieba','Orus']));
assert.equal(new Set(azioni.clips.map(c=>c.sha256)).size,azioni.clips.length);
assert.equal(new Set(registrate.map(p=>p.id)).size, registrate.length);
const chiaveVoce = p=>JSON.stringify([p.speaker,p.text.toLocaleLowerCase('it'),p.audioId??null]);
assert.equal(new Set(registrate.map(chiaveVoce)).size, registrate.length);
for(const p of registrate) {
  const c = manifest.clips.find(c=>c.id===p.id);
  assert.equal(c.voice, p.speaker==='play_by_play' ? 'Algieba' : 'Orus');
  assert.equal(c.text, p.text);
  assert.equal(c.audioId,p.audioId);
  const meta = metadatiEditoriali(p);
  assert.equal(meta.editorialTier, meta.matchEligible ? 'preferred' : 'archive');
  const bytes = readFileSync(new URL('../public/'+c.url.slice(2), import.meta.url));
  assert.equal(bytes.length,c.bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),c.sha256);
  if (azioniIds.has(p.id)) {
    const mp3=measureMp3Frames(bytes,p.id);
    assert.equal(mp3.channels,1);
    assert.equal(mp3.sampleRate,24000);
    assert.equal(c.channels,mp3.channels);
    assert.equal(c.sampleRate,mp3.sampleRate);
    assert.ok(Math.abs(mp3.duration-c.duration)<=.001, p.id+' durata nei frame MPEG');
  }
  assert.ok(c.duration>.4 && c.duration<10 && p.requiredFacts.length);
  const event = { type:p.event, facts:p.requiredFacts };
  assert.ok(resolvePhrase(p,event).ok);
  for(const f of p.requiredFacts)assert.ok(!resolvePhrase(p,{...event,facts:p.requiredFacts.filter(x=>x!==f)}).ok);
}
const prova = {...diretta, clips:diretta.clips.slice(1)};
assert.ok(!catalogoPartita({diretta:prova}).phrases.some(p=>p.id===diretta.clips[0].id));
console.log(registrate.length+' incisioni controllate su testo, voce, file locale e fatti necessari in partita.');

// Riproduce una chiamata A e lascia alla regia la scelta di B. Si usano le
// incisioni e le famiglie reali, il timer del manifest e le pause di «Normale».
const analisi = abilitate.filter(p=>azioniIds.has(p.id) && p.speaker==='analyst');
const clip = new Map(manifest.clips.map(c=>[c.phraseId,c]));
// Ogni sviluppo rilevato dal gioco ha almeno una lettura incisa che arriva nel catalogo.
for (const [event, speaker, fatti] of [
  ['pass', 'play_by_play', SVILUPPI_PASSAGGIO], ['shot', 'play_by_play', SVILUPPI_TIRO],
  ['pass', 'analyst', ['tactics.pressureToSpace', 'tactics.switchToSpace', 'tactics.thirdManFree',
    'tactics.advancingReturnFree', 'tactics.doubleToSpace', 'tactics.fourthPlayerFree']],
  ['save', 'analyst', ['tactics.repeatHeldOutside', 'tactics.repeatExtraManOutside', 'tactics.finishAfterCenterOut']],
  ['goal', 'analyst', ['tactics.repeatExtraManOutside', 'tactics.finishAfterCenterOut']],
]) {
  for (const fatto of fatti) {
    const letture = abilitate.filter(p => p.event === event && p.speaker === speaker && p.requiredFacts.includes(fatto)
      && clip.has(p.id));
    assert.ok(letture.length, event + ' senza una registrazione per ' + fatto);
    if (event === 'shot') assert.ok(letture.some(p => clip.get(p.id).duration <= 1.4), fatto + ' senza chiamata breve');
  }
}
for(const [evento, ...fatti] of [
  ['shot','shot.immediateAfterCenterFeed'], ['shot','shot.immediateAfterCrossPoolPass'],
  ['save','save.heldConfirmed','shot.secondChanceAfterSave'],
  ['save','save.heldConfirmed','shot.onePlayerAdvantageAtRelease'],
  ['goal','goal.correctScoringTeamAndScorer','player_hat_trick'],
  ['lead_change','score.leadReversed'], ['equalizer','score.levelAfterMultiGoalDeficit'],
  ['equalizer','score.closeFinalMinute'], ['pass','pass.returnedByCenterForward'],
  ['replay','replay.confirmedGoalAction','shot.secondChanceAfterSave'],
]) {
  const voce=evento==='shot'?'play_by_play':'analyst';
  assert.ok(abilitate.some(p=>azioniIds.has(p.id)&&p.event===evento&&p.speaker===voce&&fatti.every(f=>p.requiredFacts.includes(f))),
    evento+' deve avere una lettura vincolata a '+fatti.join(', '));
}
function punteggioDiProva(tipo, fatti) {
  if (fatti.includes('score.isLevelAfter') || tipo === 'equalizer') return [3,3];
  if (tipo === 'deficit_reduced') return [2,3];
  if (fatti.includes('two_goal_gap')) return [4,2];
  return [3,2];
}
function dialogo(lettura, {remainingMs=10500, durataNormale=false, salta=false, cambiaPossesso=false, altroPortiere=false}={}) {
  const replay = lettura.event==='replay';
  const portiere = lettura.event==='save';
  const fallo = lettura.event==='ordinary_foul';
  const passaggio = lettura.event==='pass';
  const ritorno = passaggio && lettura.requiredFacts.includes('pass.returnedToKeeper');
  const type = replay ? 'goal' : lettura.event;
  const facts = lettura.requiredFacts.filter(f=>!f.startsWith('replay.'));
  const fase = portiere || passaggio ? 'live' : 'pause';
  const finale=facts.includes('score.closeFinalMinute');
  const initial = {matchId:'prova',phase:fase,state:fase==='live'?'play':'stop',score:punteggioDiProva(type,facts),
    period:finale?4:2,clock:finale?23:80,
    quietAnalysisAllowed:passaggio&&!ritorno,quietKeeperOutlet:portiere||ritorno,ball:{state:'held',holder:{identity:portiere||ritorno?'A:1':'A:3'}}};
  if(fallo)Object.assign(initial,{gameTime:20,possession:0,
    teams:[{idx:0,players:[{identity:'A:3',excluded:false}]}],
    ball:{state:'held',freeThrow:true,holder:{identity:'A:3',team:0}}});
  const chiamate = abilitate.filter(p=>p.speaker==='play_by_play' && p.event===type
    && p.raccordo?.posizione !== 'dettaglio' && p.requiredFacts.every(f=>facts.includes(f)));
  const chiamata = durataNormale ? chiamate.sort((a,b)=>clip.get(a.id).duration-clip.get(b.id).duration)[0] : chiamate[0];
  assert.ok(chiamata,'manca una chiamata A per '+lettura.id);
  let time=0, finish;
  const heard=[];
  const engine=createCommentaryEngine({phrases:[chiamata,lettura],clock:()=>time,
    output:{canPlay:u=>clip.has(u.phraseId),durationMs:u=>clip.get(u.phraseId).duration*1000,
      play(u,callbacks){heard.push(u);finish=callbacks.onEnd;return {stop(){}};}},
    config:{...REGIA,...FREQUENZE.normale,familyCooldownMs:FAMIGLIE,analystRatio:1,replayAnalystChance:1,autoPump:false}});
  const azione = {id:'azione',time,ttl:portiere?3500:passaggio?1100:9000,type,context:initial,chainId:'tiro',subjectIds:{goalkeeper:'A:1',receiver:ritorno?'A:1':'A:3'},facts};
  engine.setContext(initial);
  engine.push(azione);engine.pump();
  assert.equal(heard[0]?.phraseId,chiamata.id);
  time=clip.get(chiamata.id).duration*1000;finish();time+=FREQUENZE.normale.analystGapMs;
  if(fallo && cambiaPossesso)engine.setContext({...initial,possession:1,state:'play',phase:'live',ball:{state:'held',holder:{identity:'B:3',team:1}}});
  else if (fase==='pause' && !fallo) {
    if(replay)time=Math.max(time,TEMPI_REPLAY.diretta*1000);
    const filmato=time>=TEMPI_REPLAY.diretta*1000;
    const context={...initial,phase:filmato?'replay':'pause',replayChainId:filmato?'tiro':null,
      replay:{id:3,phase:filmato?'replay':'diretta',
        remainingMs:durataNormale ? Math.max(0, (TEMPI_REPLAY.diretta + TEMPI_REPLAY.clip)*1000-time) : remainingMs}};
    engine.setContext(context);
    if(filmato)engine.push({...azione,id:'immagini',type:'replay',context,time,replayId:3,
      facts:[...facts,'replay.actualPlaybackActive','replay.confirmedGoalAction']});
    if(salta)engine.skipReplay();
  } else if (altroPortiere) {
    engine.setContext({...initial,ball:{state:'held',holder:{identity:'A:13'}}});
  } else if (cambiaPossesso) {
    engine.setContext({...initial,quietAnalysisAllowed:false,quietKeeperOutlet:false,ball:{state:'flight',kind:'pass'}});
  }
  engine.pump();
  engine.dispose();
  return heard.map(u=>u.phraseId).slice(1);
}
for(const p of analisi) {
  assert.deepEqual(dialogo(p),[p.id],p.id+' deve poter rispondere alla chiamata A');
  if(['pass','save','ordinary_foul'].includes(p.event))assert.deepEqual(dialogo(p,{cambiaPossesso:true}),[],p.id+' dopo la perdita della finestra tranquilla');
  if(p.event==='save'||p.requiredFacts.includes('pass.returnedToKeeper')) {
    assert.deepEqual(dialogo(p,{altroPortiere:true}),[],p.id+' con un altro portiere in possesso');
  }
  if(!['save','pass','ordinary_foul'].includes(p.event)){
    assert.deepEqual(dialogo(p,{remainingMs:950}),[],p.id+' fuori finestra');
    assert.deepEqual(dialogo(p,{salta:true}),[],p.id+' dopo Salta');
  }
}
console.log(analisi.length+' risposte di Orus verificate dopo la fine reale della prima voce, sulle durate incise.');

// Le frasi nate dagli SRT e le letture del referto devono funzionare anche
// nei sette secondi della moviola standard dopo una chiamata A breve, realmente incisa.
const dallePartite = abilitate.filter(p => p.id.startsWith('campo218_'));
const dalReferto = abilitate.filter(p => p.id.startsWith('referto218_'));
assert.equal(dallePartite.length, 77);
assert.equal(dalReferto.length, 22);
assert.equal(dallePartite.filter(p => p.speaker === 'play_by_play' && p.event !== 'pass').length, 34);
// Un fischio semplice, un angolo o un palo hanno già tutti i fatti che li
// definiscono. Ripetere una guardia di base non dà un vantaggio alla nuova clip.
const esitiDiBase = new Set(['ordinary_foul','offensive_foul','corner_awarded','post','crossbar',
  'interception','center_steal','block','shot_clock_violation']);
for (const p of dallePartite.filter(p => p.speaker === 'play_by_play' && esitiDiBase.has(p.event))) {
  const fatti = p.requiredFacts.slice().sort().join('|');
  const esistenti = abilitate.filter(q => q.id.startsWith('v218_') && q.speaker === p.speaker
    && q.event === p.event && q.requiredFacts.slice().sort().join('|') === fatti);
  assert.ok(esistenti.length, p.id + ' richiede lo stesso esito verificato');
  assert.ok(p.editorialValue <= Math.max(...esistenti.map(q => q.editorialValue)),
    p.id + ' non deve dominare le chiamate già incise con gli stessi fatti');
}
for (const p of dallePartite.filter(p => p.speaker === 'play_by_play')) {
  const partite = [], esitoAiRigori = p.event.startsWith('shootout_');
  const pausa = ['goal','lead_change','equalizer','deficit_reduced','penalty_goal','shot_clock_violation',
    'third_personal_foul','corner_awarded','offensive_foul','ordinary_foul'].includes(p.event);
  const ball = p.event === 'shot' ? { state:'flight', kind:'shot', shot:{ revision:8 } } : { state:'held' };
  const contesto = {matchId:'prova',phase:pausa?'pause':'live', state:pausa?'stop':'play',
    score:esitoAiRigori?[3,3]:punteggioDiProva(p.event,p.requiredFacts),period:4,clock:30,ball,
    ...(esitoAiRigori ? {shootout:{score:[2,2],attempts:[],team:0}} : {})};
  const e = createCommentaryEngine({phrases:[p],clock:()=>0,config:{...REGIA,...FREQUENZE.normale,autoPump:false},
    output:{canPlay:u=>clip.has(u.phraseId),durationMs:u=>clip.get(u.phraseId).duration*1000,
      play(u){partite.push(u.phraseId);return { stop(){} };}}});
  e.setContext(contesto);
  e.push({id:'azione',type:p.event,facts:p.requiredFacts,context:contesto});e.pump();e.dispose();
  assert.deepEqual(partite,[p.id],p.id+' deve potersi avviare come intervento intero della prima voce');
}
for (const p of [...dallePartite, ...dalReferto].filter(p => p.speaker === 'analyst')) {
  assert.deepEqual(dialogo(p, { durataNormale: true }), [p.id], p.id + ' nella durata ordinaria');
}
for (const p of dalReferto) {
  const chiave = p.requiredFacts.find(f => f.startsWith('stats.'));
  const [, tipo, , rapporto] = chiave.split('.');
  const altri = p.requiredFacts.filter(f => f !== chiave);
  const diverso = tipo === 'powerPlay' ? 'penalty' : 'powerPlay';
  assert.equal(resolvePhrase(p, { type: 'replay', facts: [...altri, 'stats.' + diverso + '.goalsOfChances.' + rapporto] }).ok, false);
  assert.equal(resolvePhrase(p, { type: 'replay', facts: [...altri, 'stats.' + tipo + '.goalsOfChances.0-0'] }).ok, false);
}
console.log('65 letture della seconda voce dalle partite e dal referto entrano nella durata ordinaria.');
