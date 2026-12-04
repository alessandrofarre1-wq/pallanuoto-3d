// Pacchetto runtime reale, con uscita WebAudio controllata: varianti, guardie e
// silenzi usano la configurazione normale e il caso privato della telecronaca.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { frasiRegistrate } from '../src/telecronaca/avvio.js';
import { createCommentaryAudio } from '../src/telecronaca/audio.js';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';
import { resolvePhrase } from '../src/telecronaca/selettore.js';

const catalog = JSON.parse(await readFile(new URL('../src/telecronaca/dati/frasi-audio-v102.json', import.meta.url), 'utf8'));
const manifest = JSON.parse(await readFile(new URL('../src/telecronaca/dati/audio-v102.json', import.meta.url), 'utf8'));
const phrases = frasiRegistrate(catalog.phrases, manifest.clips);
assert.equal(phrases.length, catalog.phrases.length, 'tutto il sidecar ha una registrazione esatta');
assert.equal(manifest.clips.length, phrases.length);
assert.ok(phrases.length > 4, 'il runtime supera la copertura del primo esperimento');
const first = phrases[0];
assert.deepEqual(frasiRegistrate([
  first, { ...first, id: 'frase-senza-audio' }, { ...first, text: first.text + ' Diversa.' },
  { ...first, speaker: first.speaker === 'analyst' ? 'play_by_play' : 'analyst' }, { ...first, mode: 'disabled' },
], manifest.clips), [first], 'nessun testo, ruolo o ID non registrato entra nella selezione');

const baseURL = 'https://waterpolo.test/game/';
const files = new Map(manifest.clips.map(clip => [new URL(clip.url, baseURL).href,
  new URL('../public/' + clip.url.slice(2), import.meta.url)]));
let offline = false, downloads = 0, decoded = 0, activeSources = 0, peakSources = 0;
const sources = [];
const context = { state: 'running', currentTime: 0, destination: {},
  createGain() { return { gain: { value: 1 }, connect() {}, disconnect() {} }; },
  async decodeAudioData(bytes) {
    assert.ok(bytes.byteLength > 0, 'prepare riceve i byte del file locale reale'); decoded++;
    return { length: 240, numberOfChannels: 1, duration: .01 };
  },
  createBufferSource() {
    const source = { buffer: null, onended: null, running: false,
      connect() {}, disconnect() {},
      start() { this.running = true; activeSources++; peakSources = Math.max(peakSources, activeSources); },
      stop() { this.finish(); },
      finish() { if (this.running) { this.running = false; activeSources--; } this.onended?.(); },
    };
    sources.push(source); return source;
  },
};
const audio = createCommentaryAudio({ manifest, baseURL, getContext: () => context,
  async fetcher(url, options) {
    assert.equal(offline, false, 'la riproduzione offline non deve chiamare fetch');
    assert.equal(new URL(url).origin, new URL(baseURL).origin);
    assert.equal(options.mode, 'same-origin'); assert.equal(options.redirect, 'error');
    assert.ok(files.has(url), 'prepare scarica soltanto una clip del manifest nuovo');
    downloads++;
    const bytes = await readFile(files.get(url));
    return { ok: true, url, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
  },
});

const base = { matchId: 'gara-runtime', phase: 'live', state: 'play', score: [0, 0], period: 1, clock: 150, possession: 0 };
function fixture(seed = 1, config = {}) {
  let time = 0, serial = 0;
  const engine = createCommentaryEngine({ phrases, output: audio, clock: () => time,
    config: { autoPump: false, seed, ...config } });
  engine.reset(base.matchId); engine.setContext(base);
  return { engine, time(value) { time = value; },
    emit(type, extra = {}) {
      const event = { id: `evento-${++serial}`, type, time, context: base, facts: [], ...extra };
      engine.push(event); engine.pump(); return event;
    },
    finish() { sources.at(-1)?.finish(); },
  };
}

try {
  const prepared = await audio.prepare();
  assert.equal(prepared.cachedClips, phrases.length); assert.equal(downloads, phrases.length); assert.equal(decoded, phrases.length);
  offline = true;
  const originalRandom = Math.random;
  let foreignRandomCalls = 0;
  Math.random = () => { foreignRandomCalls++; throw new Error('usato il caso esterno alla telecronaca'); };
  try {
    function variants(seed) {
      const f = fixture(seed), history = () => f.engine.getMemory().history;
      try {
        // Queste due chiamate descrivono lo stesso fatto e condividono la
        // famiglia: cambiare testo non può aggirare il suo silenzio di10s.
        f.emit('ordinary_foul'); assert.equal(history().length, 1); f.finish();
        f.time(9999); f.emit('ordinary_foul'); assert.equal(history().length, 1);
        assert.ok(f.engine.getDebug().log.some(entry => entry.reason === 'family-cooldown'));
        f.time(10000); f.emit('ordinary_foul'); assert.equal(history().length, 2); f.finish();
        assert.notEqual(history()[0].phraseId, history()[1].phraseId, 'la seconda chiamata sceglie una variante diversa');
        f.time(20000); f.emit('ordinary_foul'); assert.equal(history().length, 2, 'esaurite le varianti, resta in silenzio');
        assert.ok(f.engine.getDebug().log.some(entry => entry.reason === 'phrase-cooldown'));
        f.time(119999); f.emit('ordinary_foul'); assert.equal(history().length, 2, 'una frase resta protetta per120s');
        f.time(120000); f.emit('ordinary_foul'); assert.equal(history().length, 3); f.finish();
        assert.equal(history()[2].phraseId, history()[0].phraseId, 'riuso consentito al limite esatto dei120s');
        return history().map(item => item.phraseId);
      } finally { f.engine.dispose(); }
    }
    const firstRun = variants('seme-locale');
    assert.deepEqual(variants('seme-locale'), firstRun, 'lo stesso seme produce la stessa sequenza');
    const openings = new Set(Array.from({ length: 8 }, (_, seed) => variants(seed)[0]));
    assert.ok(openings.size >= 2, 'semi locali diversi possono aprire con entrambe le varianti');
    assert.equal(foreignRandomCalls, 0, 'il motore non consulta Math.random o il caso della partita');

    const f = fixture(3);
    try {
      f.emit('save', { facts: ['shot.goalkeeperContactConfirmed', 'contact.playerIsGoalkeeper'] });
      assert.equal(f.engine.getMemory().history.length, 0, 'un contatto non certifica ancora la parata senza gol');
      f.emit('save', { facts: ['shot.goalkeeperContactConfirmed', 'contact.playerIsGoalkeeper', 'shot.finalOutcomeResolved', 'shot.finalOutcomeNoGoal'] });
      assert.equal(f.engine.getMemory().history.length, 1); f.finish();
      f.time(15000); f.emit('pass', { facts: ['pass.receptionConfirmed', 'pass.sameSequenceIdentity'] });
      assert.equal(f.engine.getMemory().history.length, 1, 'un evento senza clip rimane in silenzio');
      f.emit('goal', { chainId: 'azione-verificata', facts: ['goal.confirmed', 'goal.correctScoringTeamAndScorer'] }); f.finish();
      f.time(18000); f.engine.setContext({ phase: 'replay' });
      f.emit('replay', { chainId: 'altra-azione', facts: ['replay.actualPlaybackActive'], context: { ...base, phase: 'replay' } });
      assert.equal(f.engine.getMemory().history.at(-1).speaker, 'play_by_play', 'Orus aspetta la chiamata della stessa azione');
      f.emit('replay', { chainId: 'azione-verificata', facts: ['replay.actualPlaybackActive'], context: { ...base, phase: 'replay' } });
      const reply = f.engine.getMemory().history.at(-1);
      assert.equal(reply.speaker, 'analyst'); assert.equal(reply.chainId, 'azione-verificata'); f.finish();
    } finally { f.engine.dispose(); }

    // Le varianti contestuali non possono annunciare pareggio o vantaggio
    // quando il solo fatto disponibile è che il pallone è entrato.
    for (const phrase of phrases.filter(phrase => phrase.requiredFacts.some(fact => fact.startsWith('score.')))) {
      assert.equal(resolvePhrase(phrase, { type: phrase.event, facts: ['goal.confirmed'] }).ok, false, phrase.id);
    }
  } finally { Math.random = originalRandom; }
  assert.equal(downloads, phrases.length, 'nessun nuovo download durante tutti i casi offline');
  assert.equal(peakSources, 1, 'le voci registrate non si sovrappongono');
  assert.equal(activeSources, 0);
  console.log(`PASS runtime v1.02: ${phrases.length}registrazioni locali, varianti con semi ripetibili, cooldown120s/10s, fatti e catena A/B; offline senza caso della partita`);
} finally { audio.dispose(); }
