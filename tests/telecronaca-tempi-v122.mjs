import assert from 'node:assert/strict';
import { createCommentaryAdapter } from '../src/telecronaca/adapter.js';
import { DEFAULT_CONFIG, prepareEvent, staleReason } from '../src/telecronaca/regia.js';

const base = { matchId: 'clock', state: 'play', phase: 'live', period: 1, gameTime: 1,
  score: [0, 0], possession: 0, clock: 60, shotClock: 5, teams: [], stats: [],
  ball: { state: 'held', kind: null, shot: { revision: 1 } }, shootout: null, replay: null };
let cases = 0;
function check(name, run) { run(); cases++; console.log('PASS', name); }

check('avviso solo prima del tiro, anche durante il passaggio, una volta per finestra', () => {
  let state = { ...base, ball: { state: 'flight', kind: 'shot' } };
  const events = [], adapter = createCommentaryAdapter({ readState: () => state, onEvent: e => events.push(e), now: () => 0 });
  try {
    assert.equal(events.length, 0);
    state = { ...base, ball: { state: 'flight', kind: 'pass' } }; adapter.poll();
    assert.equal(events.length, 1); assert.equal(events[0].type, 'shot_clock_low'); assert.equal(events[0].priority, 25);
    adapter.poll(); assert.equal(events.length, 1);
    state = { ...base, shotClock: 28 }; adapter.poll();
    state = { ...base, shotClock: 4 }; adapter.poll(); assert.equal(events.length, 2);
  } finally { adapter.dispose(); }
});

check('un reset, una pausa o il tiro già partito invalidano l’avviso in coda', () => {
  const event = prepareEvent({ type: 'shot_clock_low', id: '1', ttl: 500 }, base, 0, DEFAULT_CONFIG, 1);
  assert.equal(staleReason(event, base, 100, DEFAULT_CONFIG), null);
  for (const patch of [{ shotClock: 28 }, { shotClock: 0 }, { state: 'stop' }, { ball: { state: 'flight', kind: 'shot' } }]) {
    assert.equal(staleReason(event, { ...base, ...patch }, 100, DEFAULT_CONFIG), 'stale-shot-clock');
  }
  assert.equal(staleReason(event, { ...base, ball: { state: 'flight', kind: 'pass' } }, 100, DEFAULT_CONFIG), null);
});

console.log(`PASS pertinenza temporale: ${cases} gruppi`);
