// Stessi eventi controllati, regia v123 e v124: non e una partita o un ascolto.
// La fixture pubblica riprende fatti/identita del campione CPU v123 di 120 s;
// comprime intenzionalmente i tempi per verificare le collisioni fra chiamate.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';
import { REGIA, FAMIGLIE, FREQUENZE } from '../src/telecronaca/avvio.js';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';
import { isMeaningfulPassPhrase } from '../src/telecronaca/argomenti.js';
import { isUrgentEvent, staleReason } from '../src/telecronaca/regia.js';
import { measureMp3Frames } from '../strumenti/assembla-telecronaca-v123.mjs';

const json = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const catalog = json('../src/telecronaca/dati/frasi-audio-v123.json');
const manifest = json('../src/telecronaca/dati/audio-v123.json');
const names = json('../src/telecronaca/dati/nomi-audio-v121.json');
const database = json('../src/dati/rose-db.json').tutti;
const teams = ['ITA', 'HUN'].map(codice => ({ codice, rosa: database[codice].slice(0, 14) }));
const selected = catalogoPartita({ catalog, manifest, nomi: names, teams });
const identity = (code, name) => {
  const player = teams.find(team => team.codice === code).rosa.find(player => player.nome === name);
  assert.ok(player, name);
  return `${code}:${player.id}`;
};
const receivers = ['Manhercz', 'Nagy Akos', 'Vigvari Vendel', 'Angyal'].map(name => identity('HUN', name));
const goalkeeper = identity('ITA', 'Nicosia');
const passFacts = ['pass.receptionConfirmed', 'pass.sameSequenceIdentity', 'pass.perimeterReception', 'pass.circulationEstablished'];
const shotFacts = ['shot.actualRelease', 'shot.shooterSnapshot', 'shot.gesture.shot', 'shot.rightHandedAtRelease'];
const saveFacts = ['shot.goalkeeperContactConfirmed', 'contact.playerIsGoalkeeper',
  'shot.finalOutcomeResolved', 'shot.finalOutcomeNoGoal', 'save.actualReboundNotHeld'];
const goalFacts = ['goal.confirmed', 'goal.correctScoringTeamAndScorer', 'shot.gesture.shot',
  'shot.rightHandedAtRelease', 'score.scoringTeamNotLeadingBefore', 'score.scoringTeamLeadingAfter', 'power_play_goal'];
const base = { matchId: 'flusso-v124', state: 'play', phase: 'live', period: 1, score: [0, 0], possession: 1,
  quietAnalysisAllowed: false, clock: 120, shotClock: 20, replay: null };
function pass(time, index) {
  const receiver = receivers[index % receivers.length];
  return { time, id: `pass-${time}`, type: 'pass', ttl: 1600, facts: passFacts,
    subjectIds: { receiver }, context: { ...base, ball: { state: 'held', kind: null, holder: { identity: receiver } } } };
}
// Ripetizione dello stesso ricevitore e poi nomi diversi non devono aggirare
// il budget dei passaggi. La rete arriva entro i18s dell'espulsione osservata.
const goalContext = { ...base, phase: 'pause', state: 'goal', score: [0, 1], ball: { state: 'dead', kind: 'shot' } };
const replayContext = { ...goalContext, phase: 'replay', replay: { id: 1, phase: 'replay', remainingMs: 7000 }, replayChainId: 'gol-superiorita' };
const fixture = [
  pass(0, 0),
  { time: 160, id: 'tiro-durante-passaggio', type: 'shot', chainId: 'tiro-parato', ttl: 1100, facts: shotFacts,
    subjectIds: { shooter: receivers[3] }, context: { ...base, ball: { state: 'flight', kind: 'shot', shot: { revision: 1 } } } },
  { time: 510, id: 'parata-respinta', type: 'save', chainId: 'tiro-parato', ttl: 3500, facts: saveFacts,
    subjectIds: { goalkeeper }, context: { ...base, ball: { state: 'dead', kind: 'rebound' } } },
  pass(7000, 1),
  ...Array.from({ length: 12 }, (_, index) => pass(14000 + index * 1500, index < 3 ? 0 : index)),
  pass(36000, 2),
  { time: 36160, id: 'espulsione-dopo-160ms', type: 'exclusion', ttl: 3500,
    facts: ['sanction.exclusionConfirmed', 'sanction.playerIdentityConfirmed', 'sanction.personalFoulCountBelowThree', 'sanction.notPermanentExit'],
    context: { ...base, ball: { state: 'held', kind: null, holder: { identity: receivers[2] } } } },
  { time: 39000, id: 'gol-superiorita-vantaggio', type: 'lead_change', alternativeTypes: ['goal'], chainId: 'gol-superiorita',
    ttl: 9000, facts: goalFacts, context: goalContext },
  { time: 41400, id: 'replay-stesso-gol', type: 'replay', chainId: 'gol-superiorita', replayId: 1, ttl: 7000,
    facts: ['replay.actualPlaybackActive', 'replay.confirmedGoalAction', ...goalFacts], context: replayContext },
  { time: 48400, context: { ...goalContext, phase: 'live', state: 'play', replay: null, closedReplayChainId: 'gol-superiorita' } },
];
const endTime = 50000;
const clipKey = value => JSON.stringify([value.speaker, value.text]);
const clips = new Map(selected.manifest.clips.map(clip => [clipKey(clip), clip]));
const measured = new Map();
function duration(utterance) {
  const clip = clips.get(clipKey(utterance));
  assert.ok(clip, utterance.phraseId + ': registrazione esatta');
  if (!measured.has(clip.url)) {
    const bytes = readFileSync(new URL('../public/' + clip.url.replace(/^\.\//, ''), import.meta.url));
    assert.equal(bytes.length, clip.bytes, clip.id + ': byte MP3');
    assert.equal(createHash('sha256').update(bytes).digest('hex'), clip.sha256, clip.id + ': SHA256 MP3');
    const actual = measureMp3Frames(bytes, clip.id).duration * 1000;
    assert.ok(Math.abs(actual - clip.duration * 1000) <= 1, clip.id + ': durata MP3');
    measured.set(clip.url, actual);
  }
  return measured.get(clip.url);
}
const commonConfig = { autoPump: false, seed: 41, seedPerMatch: true, familyCooldownMs: FAMIGLIE,
  replayAnalystChance: 0.85, nameShare: 0.4, ...REGIA, ...FREQUENZE.normale };
function run(naturalEditorial) {
  const phrases = naturalEditorial ? applicaCurazione(selected.phrases) : selected.phrases;
  const phraseById = new Map(phrases.map(phrase => [phrase.id, phrase]));
  const config = { ...commonConfig, naturalEditorial, urgentGapMs: naturalEditorial ? REGIA.urgentGapMs : undefined };
  let time = 0, active = null, overlaps = 0, current = base, nextTick = 0, index = 0;
  const calls = [], missing = [], staleStarts = [], logs = [], input = [];
  const output = {
    canPlay(utterance) {
      if (clips.has(clipKey(utterance))) return true;
      missing.push(utterance.phraseId); return 'missing-clip';
    },
    durationMs: duration,
    play(utterance, callbacks) {
      if (active) overlaps++;
      assert.equal(active, null, 'una sola voce');
      const phrase = phraseById.get(utterance.phraseId);
      const stale = staleReason(utterance.sourceEvent, current, time, config, { analysis: utterance.speaker === 'analyst' });
      if (stale) staleStarts.push({ eventId: utterance.eventId, reason: stale });
      assert.ok(phrase.requiredFacts.every(fact => utterance.sourceEvent.facts.includes(fact)), 'fatti della stessa azione');
      if (phrase.subject) assert.equal(utterance.subjectId, utterance.sourceEvent.subjectIds[phrase.subject.role]);
      const call = { time, eventId: utterance.eventId, eventType: utterance.eventType, phraseId: utterance.phraseId,
        text: utterance.text, speaker: utterance.speaker, kind: utterance.kind ?? null, subjectId: utterance.subjectId ?? null,
        chainId: utterance.chainId, durationMs: duration(utterance), requiredFacts: phrase.requiredFacts,
        editorialKind: phrase.editorialKind ?? null, status: 'playing', playedMs: 0 };
      calls.push(call);
      const record = { call, callbacks, endsAt: time + call.durationMs }; active = record;
      return { stop() {
        if (active !== record) return;
        call.status = 'interrupted'; call.playedMs = time - call.time; active = null;
      } };
    },
  };
  const engine = createCommentaryEngine({ phrases, config, output, clock: () => time, onDebug: entry => logs.push(entry) });
  engine.reset(base.matchId); engine.setContext(base);
  // Fine MP3 all'istante misurato; pump periodico250ms in entrambe le regie,
  // anche immediato per eventi urgenti nella v124, come nei rispettivi controller.
  // Nessun warm/rete/browser o audio sintetizzato; tutte le clip sono pronte.
  while (Math.min(fixture[index]?.time ?? Infinity, nextTick, active?.endsAt ?? Infinity) <= endTime) {
    time = Math.min(fixture[index]?.time ?? Infinity, nextTick, active?.endsAt ?? Infinity);
    if (active?.endsAt === time) {
      const finished = active; active = null;
      finished.call.status = 'completed'; finished.call.playedMs = finished.call.durationMs; finished.callbacks.onEnd();
    }
    let urgent = false;
    while (fixture[index]?.time === time) {
      const step = fixture[index++]; current = step.context; engine.setContext(current);
      if (step.type) { input.push(step.id); engine.push(step); urgent ||= isUrgentEvent(step); }
    }
    if (nextTick === time) { nextTick += 250; engine.pump(); }
    else if (urgent && naturalEditorial) engine.pump();
  }
  time = endTime; engine.dispose();
  const byEvent = Object.fromEntries([...new Set(calls.map(call => call.eventType))]
    .map(type => [type, calls.filter(call => call.eventType === type).length]));
  const named = calls.filter(call => call.kind === 'player_name');
  const ordinaryPasses = calls.filter(call => call.eventType === 'pass' && !call.requiredFacts.includes('pass.crossedWidth'));
  const latency = id => {
    const call = calls.find(call => call.eventId === id);
    return call ? call.time - fixture.find(step => step.id === id).time : null;
  };
  return { input, calls, metrics: { calls: calls.length, byEvent, ordinaryPasses: ordinaryPasses.length,
    nameCalls: named.length, names: [...new Set(named.map(call => call.text))], analystCalls: calls.filter(call => call.speaker === 'analyst').length,
    eventLatencyMs: { shot: latency('tiro-durante-passaggio'), save: latency('parata-respinta'), exclusion: latency('espulsione-dopo-160ms') },
    reboundSaveCalls: calls.filter(call => call.eventType === 'save' && call.requiredFacts.includes('save.actualReboundNotHeld')).length,
    powerPlayGoalCalls: calls.filter(call => call.eventType === 'lead_change' && call.requiredFacts.includes('power_play_goal')).length,
    handOnlyAnalyses: calls.filter(call => call.speaker === 'analyst' && call.requiredFacts.includes('shot.rightHandedAtRelease')
      && !call.requiredFacts.some(fact => fact === 'power_play_goal' || fact.startsWith('score.') || fact.startsWith('shot.gesture.'))).length,
    spokenSeconds: Number((calls.reduce((sum, call) => sum + call.playedMs, 0) / 1000).toFixed(3)),
    overlaps, missingClips: missing.length, staleStarts: staleStarts.length,
    expiredStarts: calls.filter(call => call.time >= fixture.find(step => step.id === call.eventId).time
      + fixture.find(step => step.id === call.eventId).ttl).length },
    missing, staleStarts,
    decisions: logs.filter(entry => ['ordinary-action-interrupt', 'stale-shot', 'expired', 'silence-gap', 'analysis-already-covered'].includes(entry.reason)) };
}
const before = run(false), after = run(true);
assert.deepEqual(before.input, after.input, 'stessi eventi e stesso ordine');
for (const result of [before, after]) {
  assert.equal(result.metrics.overlaps, 0); assert.equal(result.metrics.missingClips, 0);
  assert.equal(result.metrics.staleStarts, 0); assert.equal(result.metrics.expiredStarts, 0);
}
assert.ok(after.metrics.ordinaryPasses < before.metrics.ordinaryPasses, 'meno ricezioni ordinarie a parita di eventi');
const passCalls = after.calls.filter(call => call.eventType === 'pass');
for (let i = 1; i < passCalls.length; i++) {
  const wait = isMeaningfulPassPhrase({ event: 'pass', requiredFacts: passCalls[i].requiredFacts })
    ? FREQUENZE.normale.meaningfulPassCooldownMs : FREQUENZE.normale.passCooldownMs;
  assert.ok(passCalls[i].time - passCalls[i - 1].time >= wait, 'cadenza trasversale dei passaggi');
}
assert.ok(!before.calls.some(call => call.eventId === 'tiro-durante-passaggio'), 'baseline: tiro coperto dalla ricezione');
const shot = after.calls.find(call => call.eventId === 'tiro-durante-passaggio');
assert.equal(shot?.time, 160, 'tiro chiamato durante il volo di350ms');
const exclusion = after.calls.find(call => call.eventId === 'espulsione-dopo-160ms');
assert.equal(exclusion?.time, 36160, 'espulsione subito dopo la ricezione');
assert.ok(before.calls.find(call => call.eventId === exclusion.eventId)?.time > exclusion.time, 'baseline: espulsione attende');
assert.ok(after.calls.find(call => call.eventId === 'parata-respinta')?.requiredFacts.includes('save.actualReboundNotHeld'), 'la parata dice la respinta');
assert.ok(after.calls.find(call => call.eventId === 'gol-superiorita-vantaggio')?.requiredFacts.includes('power_play_goal'), 'il gol dice la superiorita');
const analysis = after.calls.filter(call => call.speaker === 'analyst');
assert.equal(analysis.length, 1, 'una sola analisi nella finestra');
assert.equal(analysis[0].chainId, 'gol-superiorita');
assert.equal(analysis[0].eventId, 'replay-stesso-gol');
assert.ok(['match_context', 'mechanism'].includes(analysis[0].editorialKind), 'B aggiunge contesto o meccanismo della stessa rete');
assert.ok(analysis[0].requiredFacts.some(fact => fact === 'power_play_goal' || fact.startsWith('score.')), 'contesto del gol confermato');
assert.ok(!analysis[0].requiredFacts.includes('shot.rightHandedAtRelease'), 'B non si limita alla mano destra');
const named = after.calls.filter(call => call.kind === 'player_name');
assert.ok(named.length > 0, 'i nomi registrati restano disponibili');
for (let index = 1; index < named.length; index++) {
  const adesso = named[index], prima = named[index - 1];
  const cambiaRicevitore = adesso.eventType === 'pass' && prima.eventType === 'pass' && adesso.subjectId !== prima.subjectId;
  assert.ok(adesso.time - prima.time >= (cambiaRicevitore ? FREQUENZE.normale.passCooldownMs : FREQUENZE.normale.nameCooldownMs),
    'cadenza tra due ricezioni distinte e pausa più lunga sullo stesso cognome');
}
const result = { method: 'Fixture pubblica controllata, stessi eventi e seme41, catalogo/nomi v123, Normale e REGIA di produzione; baseline naturalEditorial:false, senza curazione/urgentGap. Pump250ms in entrambe; risveglio immediato urgente solo v124. Clock finto, durate dai frame MP3 reali con SHA256/byte verificati. Tutte le clip pronte: non verifica cache, browser, partita, resa acustica o iPhone.',
  durationMs: endTime, fixture, measuredMp3: measured.size, before, after };
const save = process.argv.find(argument => argument.startsWith('--salva='))?.slice(8);
if (save) writeFileSync(save, JSON.stringify(result, null, 2) + '\n');
console.log('PASS flusso v124:', JSON.stringify({ before: before.metrics, after: after.metrics, measuredMp3: measured.size }));
