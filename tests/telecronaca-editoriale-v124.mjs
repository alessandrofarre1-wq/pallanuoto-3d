import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { applicaCurazione, metadatiEditoriali } from '../src/telecronaca/editoriale.js';
import curazione from '../src/telecronaca/dati/curazione-v124.js';
import { resolvePhrase, selectPhrase } from '../src/telecronaca/selettore.js';
import { createMemory } from '../src/telecronaca/memoria.js';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';

const source = JSON.parse(await readFile(new URL('../src/telecronaca/dati/frasi-audio-v123.json', import.meta.url), 'utf8'));
const before = JSON.stringify(source);
const original = new Map(source.phrases.map(phrase => [phrase.id, phrase]));
const phrases = applicaCurazione(source.phrases);
const byId = new Map(phrases.map(phrase => [phrase.id, phrase]));
let cases = 0;
function check(name, run) { run(); cases++; console.log('PASS', name); }

check('curazione completa per ID esistenti senza duplicati o riscrittura di testo e guardie', () => {
  const ids = curazione.flatMap(group => group.ids);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(new Set(ids), new Set(original.keys()));
  for (const phrase of phrases) {
    const previous = original.get(phrase.id);
    assert.notEqual(phrase, previous);
    for (const key of ['text', 'speaker', 'event', 'requiredFacts', 'variables', 'bindings', 'mode', 'family', 'cooldownMs', 'relevance']) {
      assert.deepEqual(phrase[key], previous[key], phrase.id + ': ' + key);
    }
    assert.equal(phrase.matchEligible, true);
  }
  assert.equal(JSON.stringify(source), before);
});

check('rimane un repertorio ampio su entrambe le voci e tutti gli eventi registrati', () => {
  const a = phrases.filter(phrase => phrase.speaker === 'play_by_play');
  const b = phrases.filter(phrase => phrase.speaker === 'analyst');
  assert.ok(a.filter(phrase => phrase.editorialTier === 'preferred').length >= 300);
  assert.ok(b.filter(phrase => phrase.editorialTier === 'preferred').length >= 30);
  assert.ok(b.length >= 100);
  assert.ok(new Set(b.map(phrase => phrase.semanticGroup)).size >= 25);
  assert.deepEqual(new Set(phrases.map(phrase => phrase.event)), new Set(source.phrases.map(phrase => phrase.event)));
  assert.ok(phrases.some(phrase => phrase.editorialTier === 'reserve'));
});

check('frasi burocratiche e lezioni astratte restano archiviate, senza cancellarle dalla fonte', () => {
  for (const id of [
    'w7v123_v123_azione_pass_ricezione_02',
    'w7v123_v123_azione_pass_ricezione_15',
    'w7v123_v123_azione_pass_circolazione_14',
    'w7v123_v123_azione_pass_circolazione_15',
    'w7v123_v123_contesto_cambio_effettuato_12',
    'w7v123_v123_tecnica_mano_destra_01',
    'w7v123_v123_tecnica_mano_sinistra_03',
    'w7v123_v123_tecnica_rimbalzo_10',
    'w7v123_v123_tecnica_sorpasso_02',
    'w7v123_v123_tecnica_pareggio_04',
    'w7v123_v123_tecnica_superiorita_09',
    'w7v122_pass_generico_02',
    'w7v122_pass_generico_06',
    'w7v122_pass_circolazione_01',
    'w7v122_pass_circolazione_05',
  ]) {
    assert.ok(original.has(id), id);
    assert.equal(byId.has(id), false, id);
    assert.equal(metadatiEditoriali(original.get(id)).matchEligible, false, id);
  }
});

const audioStorico = JSON.parse(await readFile(new URL('../src/telecronaca/dati/audio-v123.json', import.meta.url), 'utf8'));
check('le vecchie formule sul palo, sul tiro e sul recupero restano mute anche se sono le uniche in cache', () => {
  for (const [famiglia, ritirate, attiva] of [
    ['w7v123_v123_azione_post_contatto_', '02 05 06 07 08 09 10 13 14 16 17 18', '03'],
    ['w7v123_v123_contesto_palla_rubata_', '01 02 04 05 06 07 08 09 10 11 12 13 14', '03'],
    ['w7v123_v123_azione_shot_mancino_ravvicinato_', '04', '03'],
    ['w7v123_v123_azione_shot_destro_lontano_', '02', '01'],
    ['w7v123_v123_azione_shot_destro_', '12', '01'],
    ['w7v122_shot_generico_', '06', '05'],
    ['w7v123_v123_azione_shot_rilascio_', '13 16', '05'],
  ]) {
    const id = numero => famiglia + numero;
    const ritirateIds = new Set(ritirate.split(' ').map(id));
    const clips = audioStorico.clips.filter(c => ritirateIds.has(c.id));
    assert.equal(clips.length, ritirateIds.size);
    for (const c of clips) assert.equal(metadatiEditoriali(original.get(c.id)).editorialTier, 'archive', c.id);
    const naturale = original.get(id(attiva));
    const scegliDa = disponibili => {
      const registrate = catalogoPartita({ catalog: source, manifest: { clips: disponibili } });
      return applicaCurazione(registrate.phrases);
    };
    const vecchie = scegliDa(clips);
    const alternative = scegliDa([...clips, audioStorico.clips.find(c => c.id === naturale.id)]);
    for (const tipo of [naturale.event, 'replay']) {
      const event = { type: tipo, alternativeTypes: [naturale.event], facts: naturale.requiredFacts };
      const scegli = pool => selectPhrase({ phrases: pool, event, memory: createMemory({ seed: 1 }), now: 0 });
      assert.equal(scegli(vecchie), null);
      assert.equal(scegli(alternative)?.phrase.id, naturale.id);
    }
  }
});

check('passaggi spaziali, esiti dei gol e parate specifiche hanno preferenze esplicite', () => {
  for (const id of ['w7v104_pass_play_by_play_005', 'w7v104_pass_play_by_play_006', 'w7v104_pass_play_by_play_007', 'w7v104_pass_play_by_play_008']) {
    assert.equal(byId.get(id).editorialTier, 'preferred', id);
    assert.ok(byId.get(id).editorialValue > byId.get('w7v104_pass_play_by_play_002').editorialValue, id);
  }
  assert.equal(byId.get('w7v102_goal_score_001').editorialTier, 'preferred');
  assert.ok(byId.get('w7v122_goal_superiorita_01').editorialValue > byId.get('w7v122_goal_vantaggio_01').editorialValue);
  assert.ok(byId.get('w7v123_v123_azione_save_respinta_17').editorialValue > byId.get('w7v104_save_play_by_play_003').editorialValue);
});

check('ventidue passaggi brevi salgono di preferenza conservando repertorio e guardie', () => {
  const brief = phrases.filter(phrase => phrase.editorialReason === 'chiamata-breve-naturale');
  assert.equal(brief.length, 22);
  for (const phrase of brief) {
    assert.equal(phrase.event, 'pass');
    assert.equal(phrase.speaker, 'play_by_play');
    assert.equal(phrase.editorialTier, 'preferred');
    assert.ok(phrase.text.length <= 45, phrase.text);
  }
  assert.ok(byId.get('w7v104_pass_play_by_play_002').editorialValue > metadatiEditoriali(original.get('w7v122_pass_generico_06')).editorialValue);
  assert.ok(byId.get('w7v104_pass_play_by_play_004').editorialValue > byId.get('w7v123_v123_azione_pass_perimetro_03').editorialValue);
  assert.ok(byId.get('w7v104_pass_play_by_play_005').editorialValue > byId.get('w7v123_v123_azione_pass_cambio_lato_13').editorialValue);
});

check('massimo vantaggio, ritardo ridotto e rigore condividono il tema fra A e B', () => {
  for (const [a, b] of [
    ['w7v123_v123_azione_goal_massimo_vantaggio_01', 'w7v123_v123_tecnica_massimo_vantaggio_01'],
    ['w7v123_v123_azione_goal_ritardo_ridotto_01', 'w7v123_v123_tecnica_ritardo_ridotto_01'],
    ['w7v123_v123_azione_goal_rigore_01', 'w7v123_v123_tecnica_rigore_02'],
  ]) assert.equal(byId.get(a).semanticGroup, byId.get(b).semanticGroup);
  const maximum = phrases.filter(phrase => phrase.speaker === 'analyst'
    && phrase.requiredFacts.includes('history.currentMarginIsNewMaximumForTeam'));
  assert.equal(maximum.length, 4);
  assert.ok(maximum.every(phrase => phrase.editorialMinLead === 2));
});

check('B puo commentare la superiorita soltanto quando il fatto della stessa azione e vero', () => {
  const phrase = byId.get('w7v123_v123_tecnica_superiorita_03');
  assert.equal(phrase.editorialTier, 'preferred');
  assert.equal(phrase.semanticGroup, byId.get('w7v122_goal_superiorita_01').semanticGroup);
  assert.ok(phrase.requiredFacts.includes('power_play_goal'));
  assert.equal(resolvePhrase(phrase, { type: 'replay', facts: phrase.requiredFacts }).ok, true);
  assert.equal(resolvePhrase(phrase, { type: 'replay', facts: phrase.requiredFacts.filter(fact => fact !== 'power_play_goal') }).ok, false);
  const bounce = byId.get('w7v122_replay_rimbalzo_02');
  assert.equal(bounce.editorialKind, 'mechanism');
  assert.equal(bounce.editorialTier, 'preferred');
});

check('la classificazione non legge la prosa e non riabilita esclusioni esplicite', () => {
  const phrase = original.get('w7v122_goal_superiorita_01');
  const metadataOnly = { id: phrase.id, speaker: phrase.speaker, requiredFacts: phrase.requiredFacts,
    get text() { throw new Error('La curazione non deve leggere il testo'); } };
  assert.equal(metadatiEditoriali(metadataOnly).matchEligible, true);
  assert.deepEqual(applicaCurazione([{ ...phrase, matchEligible: false }]), []);
  assert.deepEqual(applicaCurazione([{ id: 'nuova-analisi-non-rivista', speaker: 'analyst' }]), []);
  const name = { id: 'nome-convocato', kind: 'player_name', speaker: 'play_by_play', event: 'pass', text: 'Nicosia.' };
  assert.equal(applicaCurazione([name])[0].text, name.text);
  assert.equal(metadatiEditoriali(name).editorialValue, 0);
});

const counts = Object.fromEntries(['preferred', 'reserve', 'archive'].map(tier => [tier,
  source.phrases.filter(phrase => metadatiEditoriali(phrase).editorialTier === tier).length]));
console.log('PASS curazione editoriale: ' + cases + ' gruppi; ' + JSON.stringify(counts) + '; selezionabili=' + phrases.length);
