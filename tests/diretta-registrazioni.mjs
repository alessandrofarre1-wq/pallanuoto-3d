import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';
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
const {phrases, manifest} = catalogoPartita({diretta,bordovasca,azioni,bordocampo,raccordi});
const abilitate = applicaCurazione(phrases);
assert.equal(abilitate.length, diretta.clips.length + bordovasca.clips.length + azioni.clips.length + bordocampo.clips.length + raccordi.clips.length);
assert.ok(azioni.clips.length >= 40);
const nuove = [...azioni.clips,...bordocampo.clips,...raccordi.clips];
const azioniIds = new Set(nuove.map(c=>c.id));
assert.equal(new Set(nuove.map(c=>c.sha256)).size,nuove.length);
assert.equal(new Set(nuove.map(c=>c.source.requestId)).size,nuove.length);
assert.deepEqual(new Set(azioni.clips.map(c=>c.voice)),new Set(['Algieba','Orus']));
assert.equal(new Set(azioni.clips.map(c=>c.sha256)).size,azioni.clips.length);
assert.equal(new Set(abilitate.map(p=>p.id)).size, abilitate.length);
const chiaveVoce = p=>JSON.stringify([p.speaker,p.text.toLocaleLowerCase('it'),p.audioId??null]);
assert.equal(new Set(abilitate.map(chiaveVoce)).size, abilitate.length);
for(const p of abilitate) {
  const c = manifest.clips.find(c=>c.id===p.id);
  assert.equal(c.voice, p.speaker==='play_by_play' ? 'Algieba' : 'Orus');
  assert.equal(c.text, p.text);
  assert.equal(c.audioId,p.audioId);
  assert.equal(p.editorialTier, 'preferred');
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
console.log(abilitate.length+' incisioni controllate su testo, voce, file locale e fatti necessari in partita.');

// Riproduce una chiamata A e lascia alla regia la scelta di B. Si usano le
// incisioni e le famiglie reali, il timer del manifest e le pause di «Normale».
const analisi = abilitate.filter(p=>azioniIds.has(p.id) && p.speaker==='analyst');
const clip = new Map(manifest.clips.map(c=>[c.phraseId,c]));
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
function dialogo(lettura, {remainingMs=10500, durataNormale=false, salta=false, cambiaPossesso=false}={}) {
  const replay = lettura.event==='replay';
  const portiere = lettura.event==='save';
  const passaggio = lettura.event==='pass';
  const type = replay ? 'goal' : lettura.event;
  const facts = lettura.requiredFacts.filter(f=>!f.startsWith('replay.'));
  const fase = portiere || passaggio ? 'live' : 'pause';
  const finale=facts.includes('score.closeFinalMinute');
  const initial = {matchId:'prova',phase:fase,state:fase==='live'?'play':'stop',score:type==='lead_change'?[3,2]:[2,2],
    period:finale?4:2,clock:finale?23:80,
    quietAnalysisAllowed:passaggio,quietKeeperOutlet:portiere,ball:{state:'held',holder:{identity:portiere?'A:1':'A:3'}}};
  const chiamata = abilitate.find(p=>p.speaker==='play_by_play' && p.event===type
    && p.requiredFacts.every(f=>facts.includes(f)));
  assert.ok(chiamata,'manca una chiamata A per '+lettura.id);
  let time=0, finish;
  const heard=[];
  const engine=createCommentaryEngine({phrases:[chiamata,lettura],clock:()=>time,
    output:{canPlay:u=>clip.has(u.phraseId),durationMs:u=>clip.get(u.phraseId).duration*1000,
      play(u,callbacks){heard.push(u);finish=callbacks.onEnd;return {stop(){}};}},
    config:{...REGIA,...FREQUENZE.normale,familyCooldownMs:FAMIGLIE,analystRatio:1,replayAnalystChance:1,autoPump:false}});
  const azione = {id:'azione',time,ttl:portiere?3500:passaggio?1100:9000,type,context:initial,chainId:'tiro',subjectIds:{goalkeeper:'A:1'},facts};
  engine.setContext(initial);
  engine.push(azione);engine.pump();
  assert.equal(heard[0]?.phraseId,chiamata.id);
  time=clip.get(chiamata.id).duration*1000;finish();time+=FREQUENZE.normale.analystGapMs;
  if (fase==='pause') {
    if(replay)time=Math.max(time,TEMPI_REPLAY.diretta*1000);
    const filmato=time>=TEMPI_REPLAY.diretta*1000;
    const context={...initial,phase:filmato?'replay':'pause',replayChainId:filmato?'tiro':null,
      replay:{id:3,phase:filmato?'replay':'diretta',
        remainingMs:durataNormale ? Math.max(0, (TEMPI_REPLAY.diretta + TEMPI_REPLAY.clip)*1000-time) : remainingMs}};
    engine.setContext(context);
    if(filmato)engine.push({...azione,id:'immagini',type:'replay',context,time,replayId:3,
      facts:[...facts,'replay.actualPlaybackActive','replay.confirmedGoalAction']});
    if(salta)engine.skipReplay();
  } else if (cambiaPossesso) {
    engine.setContext({...initial,quietAnalysisAllowed:false,quietKeeperOutlet:false,ball:{state:'flight',kind:'pass'}});
  }
  engine.pump();
  engine.dispose();
  return heard.map(u=>u.phraseId).slice(1);
}
for(const p of analisi) {
  assert.deepEqual(dialogo(p),[p.id],p.id+' deve poter rispondere alla chiamata A');
  if(['pass','save'].includes(p.event))assert.deepEqual(dialogo(p,{cambiaPossesso:true}),[],p.id+' dopo la perdita della finestra tranquilla');
  if(!['save','pass'].includes(p.event)){
    assert.deepEqual(dialogo(p,{remainingMs:950}),[],p.id+' fuori finestra');
    assert.deepEqual(dialogo(p,{salta:true}),[],p.id+' dopo Salta');
  }
}
console.log(analisi.length+' risposte di Orus verificate dopo la fine reale della prima voce, sulle durate incise.');

// Le frasi nate dagli SRT e le letture del referto devono funzionare anche
// nei sette secondi della moviola standard, con il tempo già speso da A.
const dallePartite = abilitate.filter(p => p.id.startsWith('campo218_'));
const dalReferto = abilitate.filter(p => p.id.startsWith('referto218_'));
assert.equal(dallePartite.length, 78);
assert.equal(dalReferto.length, 22);
assert.equal(dallePartite.filter(p => p.speaker === 'play_by_play' && p.event !== 'pass').length, 35);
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
