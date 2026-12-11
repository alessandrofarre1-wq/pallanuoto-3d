#!/usr/bin/env node
// Edizione locale riproducibile: solo JSON, nessuna rete o produzione di voci.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validatePlan } from './importa-audio-telecronaca.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MODEL = 'google/gemini-3.8-flash-tts';
const VOICES = { play_by_play: 'Algieba', analyst: 'Orus' };
const DATE = '2026-12-11';
const BASE = 'src/telecronaca/dati/frasi-audio-v104.json';
const ROSTERS = 'src/dati/rose-db.json';
const TEAMS = 'src/dati/squadre.json';
const BASE_SHA = '716ba09976d5a8d44729943ce971e06d0ff69a444eb085837a211780eaeafbb2';
const ROSTERS_SHA = 'd4c36ab5416a0c7aaa2bb548240668a7c898ef868f7a3a91025b1e6e6e80dceb';
const TEAMS_SHA = 'f49143c088ad8f4a465172280d27cfc6c7e914fe2db710ce95efc92453fbfc28';
const hash = value => createHash('sha256').update(value).digest('hex');
const characters = value => Array.from(value).length;
const ordered = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const SHOT = ['shot.actualRelease', 'shot.shooterSnapshot'];
const SAVE = ['shot.goalkeeperContactConfirmed', 'contact.playerIsGoalkeeper', 'shot.finalOutcomeResolved', 'shot.finalOutcomeNoGoal'];
const PASS = ['pass.receptionConfirmed', 'pass.sameSequenceIdentity'];
const REPLAY = ['replay.confirmedGoalAction', 'goal.confirmed'];
const DIRECTIONS = {
  play_by_play: 'Italiano naturale, Algieba cronista. Ritmo vivace circa190parole al minuto, chiamata breve e chiara, energia moderata. Non urlare. Nessuna musica o pausa iniziale. Leggi solo il testo, come enunciato intero autonomo.',
  analyst: 'Italiano naturale, Orus commentatore tecnico. Tono competente e conversazionale, ritmo pronto circa185parole al minuto, senza trascinare le parole. Nessuna musica o pausa iniziale. Leggi solo il testo, come enunciato intero autonomo.',
  player_name: 'Italiano naturale, Algieba cronista. Pronuncia il nome come una chiamata autonoma breve, calma e chiara, energia moderata. Nessun urlo. Leggi solo il testo; nessuna parola da aggiungere.',
};

function action(key, event, text, facts, family, intensity = 'medium') {
  return { id: `w7v121_${key}`, event, speaker: 'play_by_play', intensity, text,
    variables: [], family, requiredFacts: facts, bindings: {}, mode: 'guarded', cooldownMs: 45000 };
}
function analysis(key, text, facts = []) {
  return { id: `w7v121_replay_${key}`, event: 'replay', speaker: 'analyst', intensity: 'low', text,
    variables: [], family: `v121:replay-${key}`, requiredFacts: [...REPLAY, ...facts], bindings: {},
    mode: 'guarded', cooldownMs: 60000, relevance: facts.length ? 2 : 0 };
}

// Testi congelati nell'edizione: la revisione precede qualsiasi produzione.
export const NEW_PHRASES = [
  action('shot_polso', 'shot', 'Tiro di polso!', [...SHOT, 'shot.gesture.polso'], 'v104:shot'),
  action('shot_torsione', 'shot', 'Gira il busto e tira!', [...SHOT, 'shot.gesture.torsione'], 'v104:shot'),
  action('shot_beduina', 'shot', 'La beduina!', [...SHOT, 'shot.gesture.beduina'], 'v104:shot'),
  action('shot_sciarpa', 'shot', 'Prova la sciarpa!', [...SHOT, 'shot.gesture.sciarpa'], 'v104:shot'),
  action('shot_colonnello', 'shot', 'Il colonnello!', [...SHOT, 'shot.gesture.colonnello'], 'v104:shot'),
  action('shot_schizzo', 'shot', 'Tiro di schizzo!', [...SHOT, 'shot.gesture.schizzo'], 'v104:shot'),
  action('shot_rovesciata', 'shot', 'La rovesciata!', [...SHOT, 'shot.gesture.rovesciata'], 'v104:shot'),
  action('shot_lob', 'shot', 'La palombella!', [...SHOT, 'shot.lobFlagAtRelease'], 'v104:shot'),
  action('shot_close', 'shot', 'Conclude da vicino!', [...SHOT, 'shot.actualCloseRangeOrigin'], 'v104:shot'),
  action('shot_distance', 'shot', 'Ci prova dalla distanza!', [...SHOT, 'shot.distanceAtReleaseAboveConfiguredLongRangeThreshold'], 'v104:shot'),
  action('goal_bounce', 'goal', 'Gol dopo il rimbalzo!', ['goal.confirmed', 'shot.bounceObserved'], 'v015:goal:a4bc5dba0f', 'high'),
  action('goal_left', 'goal', 'Gol con la sinistra!', ['goal.confirmed', 'shot.leftHandedAtRelease'], 'v015:goal:a4bc5dba0f', 'high'),
  action('save_held', 'save', 'Parata, pallone trattenuto.', [...SAVE, 'save.heldConfirmed'], 'v015:save:0a25b52ef9'),
  action('save_rebound', 'save', 'Parata senza trattenere.', [...SAVE, 'save.actualReboundNotHeld'], 'v015:save:0a25b52ef9'),
  action('pass_long_center', 'pass', 'Il lancio arriva al centro.', [...PASS, 'pass.longConfirmed', 'pass.centerReception'], 'v104:pass', 'low'),
  action('pass_return', 'pass', 'Scarico completato sul perimetro.', [...PASS, 'pass.returnedOutside', 'pass.perimeterReception'], 'v104:pass', 'low'),
  analysis('release', 'Nel tiro conta il tempo di rilascio.'),
  analysis('coverage', 'Il portiere deve coprire lo specchio.'),
  analysis('polso', 'Qui il tiro parte con pochissimo caricamento.', ['shot.gesture.polso']),
  analysis('torsione', 'La torsione accompagna la chiusura del tiro.', ['shot.gesture.torsione']),
  analysis('beduina', 'Conclude di spalle, senza cercare la girata.', ['shot.gesture.beduina']),
  analysis('sciarpa', 'La sciarpa permette di concludere di spalle.', ['shot.gesture.sciarpa']),
  analysis('colonnello', 'Col colonnello si può concludere in nuotata.', ['shot.gesture.colonnello']),
  analysis('schizzo', "Lo schizzo parte dal pelo dell'acqua.", ['shot.gesture.schizzo']),
  analysis('rovesciata', 'La rovesciata è un tiro di schiena.', ['shot.gesture.rovesciata']),
  analysis('lob', 'La palombella sfrutta una traiettoria più alta.', ['shot.lobFlagAtRelease']),
  analysis('close', 'Da vicino, meno tempo per il portiere.', ['shot.actualCloseRangeOrigin']),
  analysis('distance', 'Da lontano, potenza e precisione insieme.', ['shot.distanceAtReleaseAboveConfiguredLongRangeThreshold']),
  analysis('penalty', 'Sul rigore contano direzione e tempo.', ['shot.wasRegulationPenalty']),
  analysis('bounce', "Il rimbalzo cambia l'altezza del pallone.", ['shot.bounceObserved']),
  analysis('keeper_position', 'Il portiere era fuori posizione al rilascio.', ['shot.goalkeeperOutOfPositionAtRelease']),
  analysis('keeper_touch', 'Il portiere tocca, ma non basta.', ['shot.goalkeeperTouchObserved']),
];

function generationInput(text, type) { return `${DIRECTIONS[type]}\n\nTesto da leggere:\n${text}`; }
function metrics(clips) {
  return { clips: clips.length,
    spokenTextCharacters: clips.reduce((n, clip) => n + characters(clip.text), 0),
    preparedInputCharacters: clips.reduce((n, clip) => n + characters(clip.generationInput), 0),
    method: 'Caratteri Unicode. Il testo parlato è distinto dall’input preparato, che ripete la direzione e include il testo per ciascuna richiesta. Metadati JSON esclusi.',
    limitation: 'Nessuna durata misurata, tokenizzazione o tariffa applicata. Non è un preventivo e non include eventuali istruzioni aggiunte dal servizio.' };
}
function commonPlan(purpose) {
  return { schemaVersion: 1, version: 'v1.21', status: 'authorized-editorial-plan', decisionDate: DATE,
    purpose, model: MODEL, language: 'it', voiceDecision: 'docs/telecronaca/voci-scelte.md',
    speakers: { play_by_play: { voice: 'Algieba' }, analyst: { voice: 'Orus' } },
    generation: { approvedForGeneration: true, approvalFile: 'docs/telecronaca/approvazione-v121.json', providerRequestsByThisTool: 0, assetsCreatedByThisTool: false,
      unit: 'Una richiesta e una clip per enunciato autonomo intero; nessun ritaglio o assemblaggio.',
      reviewRequired: 'Revisione dei testi prima della produzione; ascolto e verifica delle durate prima dell’importazione runtime.',
      targetSeconds: { play_by_play: [1, 3], analyst: [2, 3], measured: false },
      direction: DIRECTIONS,
      measureAfterGeneration: ['duration', 'bytes', 'sha256', 'text-voice-event-correspondence', 'listening'] } };
}

function nameClips(database, codes) {
  const grouped = new Map(), identities = new Set();
  for (const code of codes) {
    assert.ok(Array.isArray(database.tutti[code]), `Rosa assente: ${code}`);
    for (const player of database.tutti[code]) {
      const identity = `${code}:${player.id}`, label = player.nome;
      assert.ok(player.id && label && !identities.has(identity), `Identità o nome non valido: ${identity}`);
      identities.add(identity);
      const expanded = /\b\p{L}\.$/u.test(label);
      assert.ok(!expanded || player.nomeIntero, `Nome proprio mancante per ${identity}`);
      const spokenName = expanded ? player.nomeIntero : label;
      if (!grouped.has(label)) grouped.set(label, { label, spokenName, expanded, players: [] });
      const item = grouped.get(label);
      assert.equal(item.spokenName, spokenName, `Etichetta condivisa con espansioni diverse: ${label}`);
      item.players.push({ subjectId: identity, code, id: player.id, label,
        nomeIntero: player.nomeIntero || null, nomeCompleto: player.nomeCompleto || null });
    }
  }
  assert.equal(identities.size, 482, 'Edizione prevista per 482 identità');
  assert.equal(grouped.size, 477, 'Edizione prevista per 477 etichette');
  const clips = [...grouped.values()].sort((a, b) => ordered(a.label, b.label)).map(item => {
    const id = `w7v121_name_${hash(item.label).slice(0, 12)}`, text = `${item.spokenName}.`;
    const clip = { id, phraseId: id, event: 'player_name', speaker: 'play_by_play', voice: 'Algieba',
      text, label: item.label, spokenName: item.spokenName,
      spokenNameSource: item.expanded ? 'nomeIntero' : 'nome',
      subjectIds: item.players.map(player => player.subjectId).sort(ordered),
      players: item.players.sort((a, b) => ordered(a.subjectId, b.subjectId)),
      reviewStatus: 'da-ascoltare',
      generationInput: generationInput(text, 'player_name') };
    if (item.label === 'Loh d.') clip.sourceReview = 'Verificare la fonte: nomeIntero è Jun Cayden Loh, nomeCompleto è LOH de Jun Cayden. Nessuna espansione dedotta dalla lettera d.';
    return clip;
  });
  assert.equal(clips.filter(clip => clip.spokenNameSource === 'nomeIntero').length, 47);
  assert.equal(new Set(clips.map(clip => clip.text)).size, 477, 'Testi nominali distinti dopo l’espansione');
  return clips;
}

export async function prepareEdition() {
  const [baseBytes, rosterBytes, teamsBytes] = await Promise.all([BASE, ROSTERS, TEAMS].map(file => readFile(resolve(ROOT, file))));
  assert.equal(hash(baseBytes), BASE_SHA, 'Base v104 diversa dall’edizione congelata');
  assert.equal(hash(rosterBytes), ROSTERS_SHA, 'Database rose diverso dall’edizione congelata');
  assert.equal(hash(teamsBytes), TEAMS_SHA, 'Elenco squadre diverso dall’edizione congelata');
  const base = JSON.parse(baseBytes), database = JSON.parse(rosterBytes), codes = JSON.parse(teamsBytes).squadre.map(team => team.codice);
  assert.equal(base.phrases.length, 58);
  assert.equal(codes.length, 24);
  assert.equal(NEW_PHRASES.length, 32);
  assert.equal(NEW_PHRASES.filter(phrase => phrase.speaker === 'play_by_play').length, 16);
  assert.equal(NEW_PHRASES.filter(phrase => phrase.speaker === 'analyst').length, 16);
  const phrases = [...base.phrases, ...NEW_PHRASES];
  assert.equal(new Set(phrases.map(phrase => phrase.id)).size, 90);
  assert.equal(new Set(phrases.map(phrase => JSON.stringify([phrase.speaker, phrase.text]))).size, 90);
  assert.deepEqual(phrases.slice(0, 58), base.phrases);
  const clips = NEW_PHRASES.map(phrase => ({ ...phrase, phraseId: phrase.id, voice: VOICES[phrase.speaker],
    reviewStatus: 'da-ascoltare', generationInput: generationInput(phrase.text, phrase.speaker) }));
  const names = nameClips(database, codes);
  const catalog = { ...base, version: 'v1.21',
    purpose: '90 testi interi: le 58 frasi v104 intatte più 16 chiamate Algieba e 16 analisi Orus collegate al replay del gol. Nessun nuovo audio generato.',
    baseCatalog: BASE, baseSha256: BASE_SHA, editionDate: DATE, newTextSha256: hash(JSON.stringify(NEW_PHRASES)), phrases };
  const audioPlan = { ...commonPlan('Lotto limitato di 32 nuove clip intere: 16 chiamate di azione e 16 analisi tecniche del replay. Le 58 clip precedenti restano identiche.'),
    phraseCatalog: 'src/telecronaca/dati/frasi-audio-v121.json', baseCatalog: BASE, baseSha256: BASE_SHA,
    newTextSha256: catalog.newTextSha256,
    counts: { total: 32, bySpeaker: { play_by_play: 16, analyst: 16 } },
    editorialRules: { facts: 'Ogni guardia deve essere osservata; fatto assente equivale a falso. Nessuna tattica, assist, finta o statistica dedotta dal testo.',
      replay: 'Orus parla solo su replay.confirmedGoalAction della stessa azione del gol. Le 14 letture specifiche hanno relevance 2; i due principi generali relevance 0. Ogni famiglia ha cooldown di frase 60 secondi.',
      pass: 'Lancio lungo e ricezione al centro richiedono entrambi i fatti geometrici congelati; scarico sul perimetro richiede ritorno verso l’esterno e ricezione sul perimetro. Nessun ruolo o slot viene dedotto.',
      duration: 'Analisi di 6–8 parole, obiettivo 2–3 secondi da verificare all’ascolto. Nessuna accelerazione artificiale.',
      names: 'Le chiamate nominali autonome sono in un piano separato, non aggiunte o concatenate a queste clip.' },
    characterCounts: metrics(clips), clips };
  const namesPlan = { ...commonPlan('Una chiamata autonoma preregistrata per ciascuna delle 477 etichette dei 482 giocatori disponibili nelle 24 nazionali.'),
    source: { rosters: ROSTERS, rostersSha256: ROSTERS_SHA, teams: TEAMS, teamsSha256: TEAMS_SHA },
    counts: { teams: 24, players: 482, labels: 477, expandedInitialLabels: 47, clips: 477 },
    nameTextSha256: hash(JSON.stringify(names.map(clip => [clip.id, clip.text, clip.subjectIds]))),
    editorialRules: { pronunciation: 'Nessuna IPA o pronuncia inventata. Tutte le voci sono da ascoltare; verificare accenti e nomi stranieri prima dell’uso.',
      initials: 'Solo le 47 etichette con iniziale finale usano il nomeIntero reale integrale. Label originale, fonte e identità restano separati. I disambiguanti già estesi si conservano.',
      delivery: 'Chiamata breve calma, con energia moderata e punto finale. La stessa clip autonoma può accompagnare ricezione, tiro o parata senza assemblaggio.',
      identities: 'subjectIds contiene soltanto nazionale:scheda.id espliciti. Gli omonimi condividono il file solo se associati esplicitamente; niente binding per corpo o calottina.',
      preload: 'Selezionare esclusivamente i convocati reali delle due squadre, inclusa la panchina, con tetto cache runtime di 24 MiB. Non precaricare le 477 clip insieme.' },
    characterCounts: metrics(names), clips: names };
  validatePlan(audioPlan);
  validatePlan(namesPlan);
  return new Map([
    ['src/telecronaca/dati/frasi-audio-v121.json', catalog],
    ['docs/telecronaca/piano-audio-v121.json', audioPlan],
    ['docs/telecronaca/piano-nomi-v121.json', namesPlan],
  ]);
}

async function main() {
  const args = process.argv.slice(2);
  assert.ok(args.length === 0 || (args.length === 1 && args[0] === '--check'), 'Uso: node strumenti/prepara-telecronaca-v121.mjs [--check]');
  const check = args[0] === '--check', edition = await prepareEdition();
  for (const [file, value] of edition) {
    const contents = `${JSON.stringify(value, null, 2)}\n`;
    if (check) assert.equal(await readFile(resolve(ROOT, file), 'utf8'), contents, `Rigenerare ${file}`);
    else await writeFile(resolve(ROOT, file), contents);
  }
  console.log(JSON.stringify({ mode: check ? 'check' : 'write', files: [...edition.keys()],
    phrases: edition.get('docs/telecronaca/piano-audio-v121.json').characterCounts,
    names: edition.get('docs/telecronaca/piano-nomi-v121.json').characterCounts,
    providerRequests: 0, assetsCreated: false }, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
