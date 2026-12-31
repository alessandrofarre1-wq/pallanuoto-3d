import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAMIGLIE, FREQUENZE, REGIA } from '../src/telecronaca/avvio.js';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';
import { isMeaningfulPassPhrase, topicForPhrase } from '../src/telecronaca/argomenti.js';
import { createMemory } from '../src/telecronaca/memoria.js';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';
import { creaIndiceRaccordi } from '../src/telecronaca/raccordi.js';
import { creaCompositore } from '../src/telecronaca/composizioni.js';
import { eligiblePhrase, selectPhrase } from '../src/telecronaca/selettore.js';

const catalog = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/frasi-audio-v123.json', import.meta.url))).phrases;
const curated = applicaCurazione(catalog);
const config = { naturalEditorial: true, familyCooldownMs: 0, phraseCooldownMs: 0,
  nameCooldownMs: 12000, passCooldownMs: 6500, meaningfulPassCooldownMs: 3500,
  topicCooldownMs: { analyst: 45000, play_by_play: 8000 }, preferTechnicalReplay: true };
const passFacts = ['pass.receptionConfirmed', 'pass.sameSequenceIdentity', 'pass.circulationEstablished'];
const goalFacts = ['goal.confirmed', 'goal.correctScoringTeamAndScorer', 'power_play_goal',
  'score.scoringTeamNotLeadingBefore', 'score.scoringTeamLeadingAfter'];
const saveFacts = ['shot.goalkeeperContactConfirmed', 'contact.playerIsGoalkeeper',
  'shot.finalOutcomeResolved', 'shot.finalOutcomeNoGoal', 'save.actualReboundNotHeld'];
let cases = 0;
function check(name, run) { run(); cases++; console.log(`PASS ${name}`); }
function choose(phrases, event, memory = createMemory({ seed: 41 }), now = 0, overrides = {}) {
  return selectPhrase({ phrases, event, memory, now, speaker: 'play_by_play', config, ...overrides });
}
function remember(memory, phrase, now, extra = {}) {
  memory.record({ ...phrase, phraseId: phrase.id, eventType: phrase.event,
    topic: topicForPhrase(phrase), subjectId: phrase.subject?.id, ...extra }, now);
}
function name(id, event = 'pass') {
  const labels = { uno: 'Manhercz.', due: 'Angyal.', tre: 'Vigvari Vendel.' };
  return { id: `nome:${event}:${id}`, event, kind: 'player_name', speaker: 'play_by_play', text: labels[id],
    requiredFacts: [], family: `nomi:${event}`, cooldownMs: 0, subject: { role: event === 'pass' ? 'receiver' : 'shooter', id } };
}

check('gol reale in superiorità compete con il tipo vantaggio senza perdere i fatti', () => {
  const result = choose(curated, { type: 'lead_change', alternativeTypes: ['goal'], facts: goalFacts });
  assert.ok(result);
  assert.ok(result.phrase.requiredFacts.includes('power_play_goal'), result.text);
  const without = choose(curated, { type: 'lead_change', alternativeTypes: ['goal'], facts: goalFacts.filter(f => f !== 'power_play_goal') });
  assert.ok(without);
  assert.ok(!without.phrase.requiredFacts.includes('power_play_goal'));
});

check('B sul tiro standard in superiorità sceglie un fatto utile anziché la sola mano', () => {
  const event = { type: 'replay', facts: ['replay.actualPlaybackActive', 'replay.confirmedGoalAction',
    ...goalFacts, 'shot.gesture.shot', 'shot.rightHandedAtRelease'] };
  const result = choose(curated, event, undefined, 0, { speaker: 'analyst' });
  assert.ok(result);
  assert.ok(result.phrase.requiredFacts.includes('power_play_goal'), result.text);
  assert.ok(!result.phrase.requiredFacts.includes('shot.rightHandedAtRelease'));
});

check('parata con respinta conserva l’esito anche con quota nominale al cento per cento', () => {
  const goalkeeper = { ...name('uno', 'save'), subject: { role: 'goalkeeper', id: 'uno' } };
  const result = choose([...curated, goalkeeper], { type: 'save', facts: saveFacts,
    subjectIds: { goalkeeper: 'uno' } }, undefined, 0, { config: { ...config, nameShare: 1 } });
  assert.ok(result);
  assert.notEqual(result.phrase.kind, 'player_name');
  assert.ok(result.phrase.requiredFacts.includes('save.actualReboundNotHeld'), result.text);
});

check('tre cognomi diversi in dieci secondi rispettano la pausa nominale globale', () => {
  const memory = createMemory({ seed: 1 });
  const first = name('uno', 'shot'), second = name('due', 'shot'), third = name('tre', 'shot');
  remember(memory, first, 0);
  assert.equal(memory.canUse(second, 5000, config).reason, 'name-cooldown');
  assert.equal(memory.canUse(third, 10000, config).reason, 'name-cooldown');
  assert.equal(memory.canUse(third, 12000, config).ok, true);
  memory.reset(); assert.equal(memory.canUse(second, 5000, config).ok, true);
  assert.equal(memory.canUse(first, 5000, { ...config, naturalEditorial: false }).ok, true);
  remember(memory, first, 0);
  assert.equal(memory.canUse(second, 5000, { ...config, naturalEditorial: false }).ok, true);
});

check('i cognomi restano disponibili sulle azioni e la loro quota non elimina il fallback generico', () => {
  const memory = createMemory({ seed: 1 }), receiver = name('uno');
  const ordinary = { id: 'passaggio', event: 'pass', speaker: 'play_by_play', text: 'Passaggio.',
    requiredFacts: [], editorialTier: 'reserve', editorialValue: 2 };
  const event = { type: 'pass', facts: passFacts, subjectIds: { receiver: 'uno' } };
  const options = { config: { ...config, nameShare: 1 } };
  assert.equal(choose([ordinary, receiver], event, memory, 0, options).phrase.id, receiver.id);
  remember(memory, receiver, 0);
  assert.equal(choose([ordinary, receiver], event, memory, 6500, options).phrase.id, ordinary.id);
  const shooter = name('due', 'shot');
  assert.equal(choose([shooter], { type: 'shot', facts: [], subjectIds: { shooter: 'due' } }, memory, 12000).phrase.id, shooter.id);
});

check('nomi e frasi di passaggio condividono la stessa cadenza, anche tra famiglie diverse', () => {
  const memory = createMemory({ seed: 1 });
  const ordinary = { ...catalog.find(p => p.id === 'w7v123_v123_azione_pass_ricezione_02'), cooldownMs: 0 };
  const cross = { ...catalog.find(p => p.id === 'w7v104_pass_play_by_play_005'), cooldownMs: 0 };
  const receiver = name('due');
  remember(memory, ordinary, 0);
  assert.equal(memory.canUse(receiver, 3000, config).reason, 'pass-cadence');
  assert.equal(memory.canUse(receiver, 6500, config).ok, true);
  remember(memory, receiver, 6500);
  assert.equal(memory.getHistory().at(-1).eventType, 'pass');
  assert.equal(memory.canUse(ordinary, 9000, config).reason, 'pass-cadence');
  assert.equal(memory.canUse(cross, 10000, config).ok, true);
  remember(memory, cross, 10000);
  assert.equal(memory.canUse(ordinary, 13000, config).reason, 'pass-cadence');
  assert.equal(memory.canUse(cross, 13000, config).reason, 'pass-cadence');
  assert.equal(memory.canUse(cross, 13500, config).ok, true);
  assert.equal(memory.canUse(ordinary, 16500, config).ok, true);
});

check('cambio lato e lancio lungo alternano cognome corretto e descrizione, senza inventare identità', () => {
  const receiver = name('uno');
  const event = { type: 'pass', facts: [...passFacts, 'pass.crossedWidth', 'pass.perimeterReception'],
    subjectIds: { receiver: 'uno' } };
  const result = choose([...curated, receiver], event, undefined, 0, { config: { ...config, nameShare: 1 } });
  assert.ok(result);
  assert.equal(result.phrase.id, receiver.id);
  const described = choose([...curated, receiver], event, undefined, 0, { config: { ...config, nameShare: 0 } });
  assert.ok(described.phrase.requiredFacts.includes('pass.crossedWidth'), described.text);
  const override = choose([...curated, receiver], event, undefined, 0,
    { config: { ...config, nameShare: 0, passNameShare: 1 } });
  assert.equal(override.phrase.id, receiver.id);
  const long = choose([...curated, receiver], { ...event, facts: [...passFacts, 'pass.longConfirmed'] }, undefined, 0,
    { config: { ...config, passNameShare: 1 } });
  assert.equal(long.phrase.id, receiver.id);
  const wrongIdentity = choose([...curated, receiver], { ...event, subjectIds: { receiver: 'due' } }, undefined, 0,
    { config: { ...config, passNameShare: 1 } });
  assert.notEqual(wrongIdentity.phrase.kind, 'player_name');
  assert.ok(wrongIdentity.phrase.requiredFacts.includes('pass.crossedWidth'));
  assert.equal(isMeaningfulPassPhrase({ event: 'pass', requiredFacts: ['pass.perimeterReception', 'pass.circulationEstablished'] }), false);
  const without = choose(curated, { ...event, facts: passFacts });
  assert.ok(!without || !isMeaningfulPassPhrase(without.phrase));
});

check('B sul massimo vantaggio richiede almeno due reti di scarto nel punteggio vero', () => {
  const phrases = curated.filter(phrase => phrase.speaker === 'analyst'
    && phrase.requiredFacts.includes('history.currentMarginIsNewMaximumForTeam'));
  assert.equal(phrases.length, 4);
  const event = { type: 'replay', facts: phrases[0].requiredFacts };
  const options = { speaker: 'analyst' };
  for (const score of [undefined, [1, 0], [0, 1], [1, 1], [NaN, 0], ['2', 0]]) {
    assert.equal(choose(phrases, { ...event, context: { score } }, undefined, 0, options), null, JSON.stringify(score));
  }
  for (const score of [[2, 0], [0, 2], [4, 1]]) {
    assert.ok(choose(phrases, { ...event, context: { score } }, undefined, 0, options), JSON.stringify(score));
  }
});

check('un giro di scambi ordinari non aggira il budget variando testo o ricevitore', () => {
  const memory = createMemory({ seed: 4 });
  const ordinary = catalog.filter(p => p.event === 'pass' && p.speaker === 'play_by_play'
    && !isMeaningfulPassPhrase(p) && p.requiredFacts.every(f => passFacts.includes(f)));
  assert.ok(ordinary.length > 10);
  const phrases = [...ordinary, name('uno'), name('due'), name('tre')];
  const times = [];
  for (let now = 0, index = 0; now <= 27000; now += 1500, index++) {
    const identity = ['uno', 'due', 'tre'][index % 3];
    const result = choose(phrases, { type: 'pass', facts: passFacts, subjectIds: { receiver: identity } }, memory, now);
    if (result) { remember(memory, result.phrase, now); times.push(now); }
  }
  assert.ok(times.length >= 3 && times.length <= 5, times.join(','));
  for (let index = 1; index < times.length; index++) assert.ok(times[index] - times[index - 1] >= 6500);
});

check('Poco, Il giusto e Molto danno spazi diversi alle ricezioni reali dopo un passaggio', () => {
  const variants = curated.filter(p => p.matchEligible && p.event === 'pass' && p.speaker === 'play_by_play'
    && p.family === 'v104:pass' && !isMeaningfulPassPhrase(p) && p.requiredFacts.every(f => passFacts.includes(f)));
  assert.ok(variants.length >= 2);
  const event = { type: 'pass', facts: passFacts };
  for (const [mode, times] of [['discreta', [false, false, true]], ['normale', [false, true, true]], ['vivace', [true, true, true]]]) {
    const memory = createMemory({ seed: 39 });
    remember(memory, variants[0], 0);
    const options = { config: { ...REGIA, ...FREQUENZE[mode], familyCooldownMs: FAMIGLIE } };
    assert.deepEqual([3100, 4100, 6500].map(t => !!choose([variants[1]], event, memory, t, options)), times);
    assert.equal(choose([variants[1]], { ...event, facts: [] }, memory, 7000, options), null, 'ricezione non confermata');
  }
});

check('B alterna temi freschi prima del valore entro la stessa fascia editoriale', () => {
  const memory = createMemory({ seed: 1 });
  const phrase = (id, value, semanticGroup) => ({ id, event: 'replay', speaker: 'analyst', text: id,
    requiredFacts: [], editorialTier: 'preferred', editorialValue: value, semanticGroup });
  const mechanism = phrase('meccanismo', 9, 'replay:polso'), context = phrase('situazione', 7, 'goal:superiorita');
  remember(memory, mechanism, 1000);
  const result = choose([mechanism, context], { type: 'replay', facts: [] }, memory, 2000, { speaker: 'analyst' });
  assert.equal(result.phrase.id, context.id);
});

check('B sviluppa la sciarpa registrata invece di ripetere la superiorità appena detta da A', () => {
  const memory = createMemory({ seed: 41 });
  const announcement = curated.find(phrase => phrase.id === 'w7v122_goal_superiorita_01');
  const analysis = curated.find(phrase => phrase.id === 'w7v123_v123_tecnica_superiorita_03');
  const sciarpa = curated.find(phrase => phrase.id === 'w7v123_v123_tecnica_sciarpa_01');
  const event = { type: 'replay', facts: [...new Set([...analysis.requiredFacts, ...sciarpa.requiredFacts])] };
  remember(memory, announcement, 0);
  const result = choose(curated, event, memory, 3000, { speaker: 'analyst' });
  assert.ok(result);
  assert.equal(result.phrase.editorialTier, 'reserve');
  assert.ok(result.phrase.requiredFacts.includes('shot.gesture.sciarpa'), result.text);
  assert.notEqual(topicForPhrase(result.phrase), topicForPhrase(announcement));
  const withoutGesture = choose(curated, { ...event, facts: event.facts.filter(fact => fact !== 'shot.gesture.sciarpa') },
    memory, 3000, { speaker: 'analyst' });
  assert.ok(withoutGesture);
  assert.equal(withoutGesture.phrase.id, analysis.id, 'il tema recente rimane il fallback se non ci sono altri fatti');
});

check('B evita la parafrasi dello stesso fatto e catena, conserva altri fatti e spiegazioni', () => {
  const memory = createMemory({ seed: 41 });
  const announcement = curated.find(phrase => phrase.id === 'w7v122_goal_superiorita_01');
  const analysis = curated.find(phrase => phrase.id === 'w7v123_v123_tecnica_superiorita_03');
  const sciarpa = curated.find(phrase => phrase.id === 'w7v123_v123_tecnica_sciarpa_01');
  const event = { type: 'replay', chainId: 'goal-uno', facts: analysis.requiredFacts };
  remember(memory, announcement, 0, { chainId: event.chainId });
  const rejected = [];
  assert.equal(choose(curated, event, memory, 3000,
    { speaker: 'analyst', onReject: (phrase, reason) => rejected.push([phrase.id, reason]) }), null);
  assert.ok(rejected.some(([id, reason]) => id === analysis.id && reason === 'editorial-repeat-fact'));
  const alternative = choose(curated, { ...event, facts: [...event.facts, ...sciarpa.requiredFacts] },
    memory, 3000, { speaker: 'analyst' });
  assert.ok(alternative);
  assert.ok(alternative.phrase.requiredFacts.includes('shot.gesture.sciarpa'), alternative.text);
  assert.ok(choose(curated, { ...event, chainId: 'goal-due' }, memory, 3000, { speaker: 'analyst' }));
  assert.ok(choose(curated, event, memory, 3000,
    { speaker: 'analyst', config: { ...config, naturalEditorial: false } }));

  const mechanism = curated.find(phrase => phrase.id === 'w7v122_replay_rimbalzo_02');
  assert.equal(mechanism.editorialKind, 'mechanism');
  const bounceMemory = createMemory({ seed: 41 });
  remember(bounceMemory, { ...announcement, semanticGroup: mechanism.semanticGroup }, 0, { chainId: 'goal-rimbalzo' });
  const explanation = choose([mechanism], { type: 'replay', chainId: 'goal-rimbalzo', facts: mechanism.requiredFacts },
    bounceMemory, 3000, { speaker: 'analyst' });
  assert.ok(explanation, 'una spiegazione sullo stesso tema rimane disponibile');
  assert.equal(explanation.phrase.id, mechanism.id);
});

check('la nuova preferenza conserva il comportamento storico quando disattivata', () => {
  const exact = { id: 'esatto', event: 'lead_change', speaker: 'play_by_play', text: 'Esatto.', requiredFacts: [] };
  const alternative = { ...exact, id: 'alternativa', event: 'goal', text: 'Alternativa.', editorialTier: 'preferred', editorialValue: 9 };
  const event = { type: 'lead_change', alternativeTypes: ['goal'], facts: [] };
  assert.equal(choose([exact, alternative], event).phrase.id, alternative.id);
  assert.equal(choose([exact, alternative], event, undefined, 0, { config: { ...config, naturalEditorial: false } }).phrase.id, exact.id);
});

check('esaurite le preferite, passa a una riserva inedita con lo stesso fatto e la stessa enfasi', () => {
  const preferred = curated.filter(p => ['w7v104_pass_play_by_play_004', 'w7v122_pass_perimetro_02'].includes(p.id));
  const reserve = curated.find(p => p.id === 'w7v122_pass_perimetro_01');
  const facts = [...reserve.requiredFacts, 'pass.circulationEstablished'];
  const event = { type: 'pass', facts };
  const different = [
    { ...reserve, id: 'piu-fatti', text: 'Sviluppo diverso.', requiredFacts: facts },
    { ...reserve, id: 'enfasi', text: 'Enfasi diversa.', intensity: 'high' },
    { ...reserve, id: 'tema', text: 'Tema diverso.', semanticGroup: 'pass:circolazione' },
    { ...reserve, id: 'archivio', text: 'Archiviata.', matchEligible: false },
  ].map(p => ({ ...p, editorialValue: 99 }));
  const pool = [...preferred, reserve, ...different], memory = createMemory(), rotating = { config: { ...config, rotateEquivalentCalls: true } };
  for (const now of [0, 130000]) {
    const selected = choose(pool, event, memory, now, rotating).phrase;
    assert.ok(preferred.includes(selected));
    assert.equal(memory.timesHeard(selected.speaker, [selected.text]), 0);
    remember(memory, selected, now);
  }
  assert.equal(choose(pool, event, memory, 260000, rotating).phrase, reserve);
  const ripetuta = createMemory();
  for (let giro = 0; giro < 12; giro++) {
    const now = giro * 130000, selected = choose(pool, event, ripetuta, now, rotating).phrase;
    assert.ok([...preferred, reserve].includes(selected));
    remember(ripetuta, selected, now);
  }
  assert.deepEqual([...preferred, reserve].map(p => ripetuta.timesHeard(p.speaker, [p.text])), [4, 4, 4]);
  assert.ok(preferred.includes(choose([...preferred, ...different], event, memory, 260000, rotating).phrase));
  assert.ok(preferred.includes(choose(pool, event, memory, 260000).phrase), 'disattivabile nella regia');
});

check('tra due letture vere del passaggio usa la meno sentita, mantenendo il servizio alla boa', () => {
  const fuori = curated.find(p => p.id === 'w7v122_pass_perimetro_01');
  const giro = curated.find(p => p.requiredFacts?.includes('pass.circulationEstablished')
    && p.event === 'pass' && p.speaker === 'play_by_play');
  const centro = curated.find(p => p.requiredFacts?.includes('pass.centerReception')
    && p.event === 'pass' && p.speaker === 'play_by_play');
  const memory = createMemory(), pool = [fuori, giro, centro];
  const e = { type: 'pass', facts: [...fuori.requiredFacts, ...giro.requiredFacts] };
  const configDiretta = { config: REGIA };
  const prima = choose(pool, e, memory, 0, configDiretta).phrase;
  assert.ok([fuori, giro].includes(prima));
  remember(memory, prima, 0);
  const seconda = choose(pool, e, memory, 140000, configDiretta).phrase;
  assert.equal(seconda, prima === giro ? fuori : giro);
  const interno = { ...e, facts: [...e.facts, ...centro.requiredFacts] };
  assert.equal(choose(pool, interno, memory, 145000, configDiretta).phrase, centro);
});
check('il ricevitore sentito da solo non copre una frase ascoltata soltanto in coppia', () => {
  const ordinary = { ...curated.find(p => p.id === 'w7v104_pass_play_by_play_002'), cooldownMs: 0 };
  const ricevitore = name('uno');
  const evento = { type: 'pass', facts: passFacts, subjectIds: { receiver: 'uno' } };
  for (const seed of [1, 17, 41, 73]) {
    const m = createMemory({ seed });
    const prima = { phraseId: ordinary.id, speaker: ordinary.speaker, text: ordinary.text };
    const seconda = { phraseId: ricevitore.id, speaker: ricevitore.speaker, text: ricevitore.text,
      kind: ricevitore.kind, subjectId: ricevitore.subject.id };
    const coppia = { id: 'frase-e-nome', eventType: 'pass', parts: [prima, seconda] };
    m.record(coppia, 0);
    // Fino all'attacco effettivo del secondo pezzo si è udita solo la prima.
    assert.equal(m.chiamateAscoltate(ordinary.speaker, [ordinary.text]), 1);
    m.recordPart(coppia, 1, 350);
    assert.equal(m.chiamateAscoltate(ordinary.speaker, [ordinary.text]), 0);
    assert.equal(m.chiamateAscoltate(ordinary.speaker, [ordinary.text, ricevitore.text]), 1);
    remember(m, ricevitore, 15000);
    assert.equal(m.chiamateAscoltate(ricevitore.speaker, ['MANHERCZ!']), 1);
    assert.equal(choose([ricevitore, name('due'), ordinary], evento, m, 150000, { config: REGIA }).phrase.id, ordinary.id);
    // Sia da solo sia in composizione il nome può seguire prima solo se è un altro
    // ricevitore. Rimangono tanto la cadenza dei passaggi quanto quella del singolo nome.
    const frequenza = { ...REGIA, ...FREQUENZE.normale, familyCooldownMs: 0 };
    assert.equal(m.canUse(name('due'), 19500, frequenza, true).ok, true);
    assert.equal(m.canUse(name('due'), 19500, frequenza).ok, true);
    assert.equal(m.canUse(ricevitore, 19500, frequenza, true).ok, false);
    m.reset(seed); assert.equal(m.chiamateAscoltate(ordinary.speaker, [ordinary.text, ricevitore.text]), 0);
  }
});
check('dopo due chiamate isolate la diretta collega il nome del ricevitore al gesto verificato', () => {
  const frase = { ...curated.find(p => p.id === 'w7v123_v123_azione_pass_ricezione_06'), cooldownMs: 0 };
  const singola = { ...frase, id: 'singola', text: 'Fa girare la palla.', editorialValue: 99 };
  const ricevitore = name('uno');
  for (const seed of [1, 17, 41, 73]) {
    const lette = [];
    let ora = 0, fine;
    const engine = createCommentaryEngine({ phrases: [singola, frase, ricevitore], clock: () => ora,
      config: { ...REGIA, seed, autoPump: false, passNameShare: 0, analystRatio: 0 },
      output: { supportsCompositions: true, canPlay: () => true, durationMs: () => 600,
        play(c, cb) { lette.push((c.parts || [c]).map(p => p.text)); fine = cb; return {stop() {}}; } } });
    engine.setContext({ matchId: 'rotazione', phase: 'live', state: 'play', period: 1, score: [0, 0] });
    for (const [i, id] of ['altro', 'altro', 'uno'].entries()) {
      ora = 130000 * i;
      engine.push({ type: 'pass', id: 'ricezione-' + i, subjectIds: { receiver: id }, facts: frase.requiredFacts });
      engine.pump();
      assert.equal(lette.length, i + 1);
      if (lette[i].length === 2) fine.onPart(1);
      fine.onEnd({ reason: 'ended' });
    }
    assert.deepEqual(lette, [[singola.text], [frase.text], [ricevitore.text, frase.text]]);
    engine.dispose();
  }
});
check('cambiare il ricevitore non fa ripetere la stessa coda nel tempo', () => {
  const frase = { ...curated.find(p => p.id === 'w7v123_v123_azione_pass_ricezione_06'), cooldownMs: 0 };
  const nomi = [name('uno'), name('due')];
  let ora = 0, fine;
  const udite = [];
  const engine = createCommentaryEngine({ phrases: [frase, ...nomi], clock: () => ora,
    config: { ...REGIA, seed: 41, autoPump: false, passNameShare: 1, analystRatio: 0 },
    output: { supportsCompositions: true, canPlay: () => true, durationMs: () => 600,
      play(u, cb) { udite.push((u.parts || [u]).map(p => p.text)); fine = cb; return {stop() {}}; } } });
  for (const [i, periodo] of [1, 1, 2].entries()) {
    ora = i * 130000;
    engine.setContext({matchId:'prova', phase:'live', state:'play', period:periodo, score:[0,0]});
    engine.push({type:'pass', id:'p'+i, subjectIds:{receiver:nomi[i % 2].subject.id}, facts:frase.requiredFacts});
    engine.pump();
    assert.equal(udite.length, i+1);
    if (udite[i].length === 2) fine.onPart(1);
    fine.onEnd({reason:'ended'});
  }
  assert.deepEqual(udite, [[nomi[0].text, frase.text], [nomi[1].text], [nomi[0].text, frase.text]]);
  engine.dispose();
});
check('un gesto speciale verificato si sente prima del nome e delle chiamate generiche', () => {
  const beduina = curated.find(p => p.id === 'w7v121_shot_beduina');
  const generica = { ...beduina, id: 'tiro', text: 'Tira!', editorialValue: 20, requiredFacts: ['shot.actualRelease'] };
  const nome = name('uno', 'shot');
  const pool = [generica, nome, beduina];
  const event = { type: 'shot_beduina', alternativeTypes: ['shot'], subjectIds: { shooter: 'uno' }, facts: beduina.requiredFacts };
  const options = { config: { ...config, nameShare: 1 } };
  assert.equal(choose(pool, event, undefined, 0, options).phrase, beduina);
  assert.equal(creaCompositore(pool)({ phrase: beduina, accetta: () => true, random: () => 0 }), null);
  const senza = { ...event, facts: ['shot.actualRelease', 'shot.shooterSnapshot'] };
  assert.equal(choose(pool, senza, undefined, 0, options).phrase, nome);
  const costruzione = { ...generica, id: 'altra-sponda', text: 'Riceve e tira!', requiredFacts: ['shot.immediateAfterCrossPoolPass'] };
  assert.equal(choose([...pool, costruzione], { ...event, facts: [...event.facts, ...costruzione.requiredFacts] }, undefined, 0, options).phrase, costruzione);
});

check('solo il portiere verificato si può nominare dopo un rigore parato', () => {
  const rigore = curated.find(p => p.id === 'w7v104_penalty_saved_play_by_play_001');
  const portiere = { ...name('uno', 'save'), subject: { role: 'goalkeeper', id: 'uno' }, requiredFacts: saveFacts.slice(0, 4) };
  const omonimo = { ...portiere, id: 'altra-squadra', subject: { role: 'goalkeeper', id: 'due' } };
  const event = { type: 'penalty_saved', subjectIds: { goalkeeper: 'uno', shooter: 'due', actor: 'due' },
    facts: [...saveFacts, ...rigore.requiredFacts] };
  const memory = createMemory(), pool = [rigore, omonimo, portiere], compose = creaCompositore(pool);
  const abbina = ev => compose({ phrase: rigore, random: () => 0,
    accetta: p => eligiblePhrase(p, ev, memory, 0, config, [], true).ok });
  assert.equal(choose(pool, event, memory).phrase, rigore);
  assert.deepEqual(abbina(event), [rigore, portiere]);
  for (const ev of [{ ...event, subjectIds: { shooter: 'uno' } }, { ...event, facts: event.facts.filter(f => f !== 'shot.finalOutcomeNoGoal') },
    { ...event, facts: event.facts.filter(f => f !== 'shot.wasRegulationPenalty') }]) assert.equal(abbina(ev), null);
  assert.equal(eligiblePhrase(portiere, event, memory, 0, config, []).ok, false);
});

check('dopo il tiratore può entrare il portiere della squadra opposta, con la normale pausa su compagni e omonimi', () => {
  const memory = createMemory(), tiratore = { ...name('uno','shot'), subject: { role: 'shooter', id: 'HUN:uno' } };
  const portiere = { ...name('due','save'), subject: { role: 'goalkeeper', id: 'ITA:due' } };
  remember(memory, tiratore, 1000);
  assert.equal(memory.canUse(portiere, 2500, config, true).ok, true);
  assert.equal(memory.canUse(portiere, 2500, config).reason, 'name-cooldown');
  assert.equal(memory.canUse({ ...portiere, subject: { role: 'goalkeeper', id: 'HUN:tre' } }, 2500, config, true).reason, 'name-cooldown');
  assert.equal(memory.canUse({ ...portiere, text: tiratore.text, cooldownMs: 12000 }, 2500, config, true).ok, false);
});

check('lo scarico della vera boa è uno sviluppo solo quando verificato; sulla ribattuta la parata rimane un esito', () => {
  const diretta = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/azioni-live218.json', import.meta.url))).phrases;
  const frasi = applicaCurazione(diretta), scarico = frasi.find(p => p.id === 'live218_ripresa_centrocampo');
  const seconda = frasi.find(p => p.id === 'live218_seconda_parata');
  const esito = curated.find(p => p.id === 'w7v123_v123_azione_save_respinta_10');
  assert.equal(isMeaningfulPassPhrase(scarico), true);
  assert.equal(choose([scarico], { type: 'pass', facts: passFacts }, undefined, 0, { speaker: 'analyst' }), null);
  const event = { type: 'save', facts: [...seconda.requiredFacts, ...esito.requiredFacts] };
  assert.equal(choose([seconda, esito], event).phrase, seconda);
  assert.equal(choose([seconda, esito], { ...event, facts: esito.requiredFacts }).phrase, esito);
  const rigore = curated.find(p => p.id === 'w7v122_goal_rigore_01'), pari = frasi.find(p => p.id === 'live218_pari_rimonta');
  assert.equal(choose([rigore, pari], { type: 'penalty_goal', alternativeTypes: ['goal', 'equalizer'],
    facts: [...rigore.requiredFacts, ...pari.requiredFacts] }).phrase, rigore);

});

check('dopo «Dalla boa!» la chiamata immediata della parata aggiunge l’esito e il nome', () => {
  const diretta = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/azioni-live218.json', import.meta.url))).phrases;
  const frasi = applicaCurazione(diretta), tiro = frasi.find(p => p.id === 'live218_centro_tiro');
  const parata = frasi.find(p => p.id === 'live218_centro_parata');
  const esito = curated.find(p => p.id === 'w7v123_v123_azione_save_respinta_10');
  const memory = createMemory(), event = { type: 'save', chainId: 'stessa', facts: [...parata.requiredFacts, ...esito.requiredFacts] };
  remember(memory, tiro, 0, { chainId: event.chainId });
  assert.equal(choose([parata, esito], event, memory, 800).phrase, esito);
  assert.equal(choose([parata], event, memory, 800).phrase, parata);
  assert.equal(choose([parata, esito], { ...event, chainId: 'altra' }, memory, 800).phrase, parata);
});

check('un vero passaggio di ritorno batte il solo nome; nell’azione successiva può raccontare un cambio lato ancora fresco', () => {
  const diretta = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/azioni-live218.json', import.meta.url))).phrases;
  const frasi = applicaCurazione(diretta), ritorno = frasi.find(p => p.id === 'live218_ritorno_uno');
  const lato = curated.find(p => p.id === 'w7v122_pass_cambio_lato_02');
  const nome = name('uno'), memoria = createMemory(), pool = [ritorno, lato, nome];
  const options = { config: { ...config, nameShare: 1, nameCooldownMs: 0, meaningfulPassCooldownMs: 0 } };
  const event = { type: 'pass', facts: [...ritorno.requiredFacts, ...lato.requiredFacts], subjectIds: { receiver: 'uno' } };
  assert.equal(choose(pool, event, memoria, 0, options).phrase, ritorno);
  remember(memoria, { ...ritorno, id: 'altra-lettura', text: 'Una variante.' }, 0);
  assert.equal(choose(pool, event, memoria, 1000, options).phrase, lato);
  assert.equal(choose(pool, { ...event, facts: lato.requiredFacts }, createMemory(), 0, options).phrase, nome);
});

check('dieci uno-due consecutivi raccontano anche gli altri fatti e rispettano il volume', () => {
  const diretta = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/azioni-live218.json', import.meta.url))).phrases;
  const ritorno = applicaCurazione(diretta).filter(p => p.event === 'pass' && p.speaker === 'play_by_play'
    && p.requiredFacts.includes('pass.directReturnToSender'));
  const altre = curated.filter(p => p.event === 'pass' && p.speaker === 'play_by_play' && p.requiredFacts.every(f => passFacts.includes(f)));
  const pool = [...ritorno, ...altre], memory = createMemory(), event = { type: 'pass', facts: [...passFacts, ...ritorno[0].requiredFacts] };
  const letture = [];
  for (let i = 0; i < 10; i++) {
    const t = 130000 * i, scelta = choose(pool, event, memory, t, { config: { ...config, rotatePassCalls: true } });
    assert.ok(scelta);
    letture.push(scelta.phrase); remember(memory, scelta.phrase, t);
  }
  for (const p of ritorno) assert.equal(letture.filter(q => p === q).length, 2);
  assert.equal(new Set(letture.filter(p => altre.includes(p))).size, 4);
});

check('sullo stesso uno-due anche la lettura alternativa entra nella finestra breve', () => {
  const frase = curated.find(p => p.id === 'w7v104_pass_play_by_play_004');
  const appoggio = curated.find(p => p.id === 'w7v122_pass_perimetro_02');
  const memory = createMemory(), impostazioni = { ...config, meaningfulPassCooldownMs: 2600, passCooldownMs: 3900 };
  remember(memory, appoggio, 0);
  const event = { type: 'pass', facts: [...frase.requiredFacts, 'pass.directReturnToSender'] };
  assert.equal(eligiblePhrase(frase, event, memory, 3500, impostazioni, memory.getHistory()).ok, true);
  assert.equal(eligiblePhrase(frase, { ...event, facts: frase.requiredFacts }, memory, 3500, impostazioni, memory.getHistory()).reason, 'pass-cadence');
});

check('il secondo inciso aggiunge un fatto e mantiene il soggetto giusto', () => {
  const archivio = file => JSON.parse(readFileSync(new URL('../src/telecronaca/dati/' + file + '.json', import.meta.url))).phrases;
  const frasi = applicaCurazione(['diretta207', 'azioni-live218', 'raccordi218'].flatMap(archivio));
  const trova = id => { const p = frasi.find(p => p.id === id); assert.ok(p, id); return p; };
  const per = creaIndiceRaccordi(frasi);
  const conRicevitore = trova('diretta207_01_2'), conPassatore = trova('live218_ritorno_due');
  const spazioEsplicito = trova('raccordo218_001'), spazioEllittico = trova('raccordo218_005');
  assert.ok([...per(conRicevitore)].includes(spazioEllittico));
  assert.ok([...per(conPassatore)].includes(spazioEsplicito));
  assert.ok(![...per(conPassatore)].includes(spazioEllittico));
  const nome = name('uno'), dopoIlNome = [...creaIndiceRaccordi([nome, ...frasi])(nome)];
  assert.ok(dopoIlNome.includes(spazioEllittico));
  assert.ok(!dopoIlNome.includes(spazioEsplicito));
  const cambioLato = trova('diretta207_06_1').requiredFacts.includes('pass.crossedWidth')
    ? trova('diretta207_06_1') : trova('live218_laterale_uno');
  assert.ok(![...per(cambioLato)].includes(trova('raccordo218_099')), 'un altro cambio lato ripete la prima frase');
  assert.ok([...per(cambioLato)].includes(trova('raccordo218_105')), 'il lancio può anche essere lungo');
  const memory = createMemory(), facts = spazioEsplicito.requiredFacts;
  assert.equal(eligiblePhrase(spazioEsplicito, { type: 'pass', facts }, memory, 0, config, []).reason, 'needs-action-opener');
  assert.ok(eligiblePhrase(spazioEsplicito, { type: 'pass', facts }, memory, 0, config, [], true).ok);
  assert.ok(!eligiblePhrase(spazioEsplicito, { type: 'pass', facts: passFacts }, memory, 0, config, [], true).ok);
});

check('dopo la parata col soggetto sottinteso viene prima il nome del portiere reale', () => {
  const frase = curated.find(p => p.id === 'w7v123_v123_azione_save_respinta_10');
  const dettaglio = { id: 'tiro-da-fuori', text: 'Da oltre otto metri!', event: 'save', speaker: 'play_by_play',
    requiredFacts: ['shot.distanceAtReleaseAboveConfiguredLongRangeThreshold'], raccordo: { posizione: 'dettaglio',
      dimensione: 'zona', riferitoA: 'portiere', antecedente: false } };
  const nome = { ...name('uno'), event: 'save', subject: { role: 'goalkeeper', id: 'uno' } };
  const parole = [frase, nome, dettaglio], componi = creaCompositore(parole), memoria = createMemory();
  const e = { type: 'save', facts: [...frase.requiredFacts, ...dettaglio.requiredFacts], subjectIds: { goalkeeper: 'uno' } };
  const componiCon = evento => componi({ phrase: frase, event: evento, random: () => 0.9,
    accetta: p => eligiblePhrase(p, evento, memoria, 0, config, [], true).ok });
  assert.deepEqual(componiCon(e), [frase, nome]);
  assert.deepEqual(componiCon({ ...e, subjectIds: { goalkeeper: 'altro-portiere' } }), [frase, dettaglio]);
});

check('dopo aver detto che è libero non lo ripete con un sinonimo sullo scambio successivo', () => {
  const aperture = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/diretta-estesa218.json', import.meta.url))).phrases;
  const spazio = applicaCurazione(aperture).filter(p => p.raccordo?.posizione === 'apertura'
    && p.requiredFacts.includes('pass.receiverInSpace'));
  const appoggio = curated.find(p => p.id === 'w7v104_pass_play_by_play_002');
  const opzioni = { config: { ...config, rotatePassCalls: true, passCooldownMs: 3900, meaningfulPassCooldownMs: 2600 } };
  const memoria = createMemory(), pool = [appoggio, ...spazio], evento = {
    type: 'pass', facts: [...passFacts, ...appoggio.requiredFacts, ...spazio[0].requiredFacts] };
  const prima = choose(pool, evento, memoria, 0, opzioni).phrase;
  assert.ok(spazio.includes(prima));
  remember(memoria, prima, 0);
  assert.equal(choose(pool, evento, memoria, 4500, opzioni).phrase, appoggio);
});

check('le registrazioni del fallo semplice ruotano anche tra lotti con etichette diverse', () => {
  const d = JSON.parse(readFileSync(new URL('../src/telecronaca/dati/diretta-estesa218.json', import.meta.url))).phrases;
  const frasi = applicaCurazione(d).filter(p => p.event === 'ordinary_foul' && p.speaker === 'play_by_play');
  const nuova = frasi.find(p => p.id === 'campo218_058'), precedente = frasi.find(p => p.id === 'v218_contesto_038');
  assert.equal(topicForPhrase(nuova), topicForPhrase(precedente));
  const evento = { type: 'ordinary_foul', facts: nuova.requiredFacts }, memoria = createMemory({ seed: 11 }), udite = new Set();
  for (let i = 0; i < 10; i++) {
    const t = i * 130000, p = choose(frasi, evento, memoria, t, { config: REGIA }).phrase;
    udite.add(p.text); remember(memoria, p, t);
  }
  assert.ok(udite.size >= 7, [...udite]);
});

console.log(`PASS selezione v124: ${cases} gruppi; catalogo registrato e tempi controllati, nessuna certificazione di ascolto`);
