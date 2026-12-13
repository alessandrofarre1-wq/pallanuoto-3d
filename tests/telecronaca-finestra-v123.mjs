// Solo snapshot e getter nativo: niente browser, frame finti o avanzamento del gioco.
import assert from 'node:assert/strict';
import { snapshotMatch } from '../src/telecronaca/contesto.js';

const previousWindow = globalThis.window;
globalThis.window = { __rnd: () => .5 };
const S = await import('../src/stato.js');
const R = await import('../src/replay.js');
let cases = 0;
function check(name, run) {
  run(); cases++; console.log('PASS', name);
}
function snapshot(replay) {
  return snapshotMatch({
    game: { state: 'stop', period: 1, clock: 60, shot: 28, time: 0, possTeam: null },
    ball: { state: 'dead', kind: null },
    teams: [{ idx: 0, score: 0, players: [] }, { idx: 1, score: 0, players: [] }],
    stat: { squadre: [] }, replay,
  });
}
function begin(info = { finePeriodo: false }) {
  R.azzeraReplay();
  const resume = () => {};
  Object.assign(S.game, { state: 'stop', after: resume, rigoriFinali: null, clock: 60, time: 20 });
  R.segnalaGolReplay(info, resume);
  return resume;
}

try {
  check('lo snapshot non inventa un tempo residuo quando la fonte è assente o invalida', () => {
    assert.equal(snapshot(null).replay, null);
    for (const remainingMs of [undefined, null, NaN, Infinity, -1, '2000']) {
      const observed = snapshot({ id: 1, fase: 'replay', remainingMs }).replay;
      assert.equal(observed.remainingMs, null);
    }
  });

  check('zero e durata frazionaria confermati rimangono distinti da dati mancanti', () => {
    assert.equal(snapshot({ id: 1, fase: 'replay', remainingMs: 0 }).replay.remainingMs, 0);
    const source = { id: 1, fase: 'replay', remainingMs: 1234.5 };
    const observed = snapshot(source).replay;
    assert.equal(observed.remainingMs, 1234.5); assert.ok(Object.isFrozen(observed));
    source.remainingMs = 0; assert.equal(observed.remainingMs, 1234.5);
  });

  check('il getter osserva la durata nativa senza muovere sessione o cronometri', () => {
    begin();
    const before = R.statoReplay();
    const gameBefore = { ...S.game }, generation = R.generazioneReplay;
    const first = R.osservaReplay(), repeated = R.osservaReplay();
    assert.ok(first.remainingMs > 0); assert.equal(first.fase, 'diretta');
    assert.deepEqual(repeated, first); assert.deepEqual(S.game, gameBefore);
    assert.equal(R.statoReplay().eta, before.eta); assert.equal(R.generazioneReplay, generation);
    first.remainingMs = -1;
    assert.deepEqual(R.osservaReplay(), repeated, 'il valore restituito non è un riferimento alla sessione');
    R.avanzaTempoReplay(.5);
    assert.ok(Math.abs((repeated.remainingMs - R.osservaReplay().remainingMs) - 500) < 1e-8);
    assert.equal(S.game.clock, gameBefore.clock); assert.equal(S.game.time, gameBefore.time);
  });

  check('la stessa finestra comprende diretta e replay e arriva a zero senza valori negativi', () => {
    begin();
    const initial = R.osservaReplay();
    R.avanzaTempoReplay(R.TEMPI_REPLAY.diretta + .25);
    const replay = R.osservaReplay();
    assert.equal(replay.id, initial.id); assert.equal(replay.fase, 'replay');
    assert.ok(replay.remainingMs > 0 && replay.remainingMs < initial.remainingMs);
    R.avanzaTempoReplay(60);
    assert.equal(R.osservaReplay().remainingMs, 0);
  });

  check('una lettura invalida o sospesa non elimina né avanza una sessione', () => {
    const resume = begin(), initial = R.osservaReplay();
    S.game.after = () => {}; assert.equal(R.osservaReplay(), null);
    S.game.after = resume; assert.deepEqual(R.osservaReplay(), initial);
    S.game.state = 'paused'; assert.equal(R.osservaReplay(), null);
    S.game.state = 'stop'; assert.deepEqual(R.osservaReplay(), initial);
    S.game.rigoriFinali = {}; assert.equal(R.osservaReplay(), null);
    S.game.rigoriFinali = null; assert.deepEqual(R.osservaReplay(), initial);
    R.interrompiReplay(); assert.equal(R.osservaReplay(), null);
  });

  check('il replay di fine periodo espone la finestra anche con partita conclusa', () => {
    begin({ finePeriodo: true });
    S.game.state = 'over'; S.game.after = null;
    const observed = R.osservaReplay();
    assert.ok(observed.remainingMs > 0);
    assert.equal(snapshot(observed).replay.remainingMs, observed.remainingMs);
  });
} finally {
  R.azzeraReplay();
  if (previousWindow === undefined) delete globalThis.window;
  else globalThis.window = previousWindow;
}
console.log(`PASS finestra replay: ${cases} gruppi, getter nativo senza browser`);
