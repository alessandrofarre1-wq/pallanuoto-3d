import { PRECEDENZA } from './chiusura.js';

// Un solo output attivo. I token invalidano anche callback tardive dopo stop/reset.
export function createScheduler({ output, clock, onDebug = () => {}, onFinish = () => {}, onPart = () => {}, allowPart = () => true }) {
  let active = null, serial = 0, disposed = false;
  const report = (reason, detail = {}) => onDebug({ reason, ...detail });
  function finish(token, reason, error) {
    if (!active || active.token !== token) return;
    const previous = active;
    active = null;
    reason = previous.ending && reason === 'ended' ? previous.ending : reason;
    report(reason, { eventId: previous.utterance.eventId, phraseId: previous.utterance.phraseId, error: error ? String(error) : undefined });
    onFinish(previous.utterance, reason);
  }
  function availability(utterance) {
    if (!output || typeof output.canPlay !== 'function' || typeof output.play !== 'function') return 'missing-output';
    try {
      const result = output.canPlay(utterance);
      return result === true ? null : typeof result === 'string' ? result : 'output-unavailable';
    } catch (error) { return `output-canplay-error: ${String(error)}`; }
  }
  function start(utterance) {
    if (disposed) return { ok: false, reason: 'disposed' };
    if (active) return { ok: false, reason: 'busy' };
    const reason = availability(utterance);
    if (reason) { report(reason, { eventId: utterance.eventId, phraseId: utterance.phraseId }); return { ok: false, reason }; }
    const token = ++serial;
    active = { token, utterance, startedAt: clock(), handle: null };
    let handle, synchronousFailure = null;
    let returning = false;
    try {
      handle = output.play(utterance, {
        onEnd: () => finish(token, 'ended'),
        allowPart: index => active?.token === token && allowPart(utterance, index, active.startedAt),
        onPart: index => { if (active?.token === token) onPart(utterance, index); },
        onError: error => {
          if (!returning) synchronousFailure = error || 'output-error';
          finish(token, 'output-error', error);
        },
      });
    } catch (error) {
      finish(token, 'output-play-error', error);
      return { ok: false, reason: 'output-play-error' };
    }
    returning = true;
    if (synchronousFailure) {
      try { handle?.stop?.(); } catch { /* l’output fallito non deve restare attivo */ }
      return { ok: false, reason: 'output-error' };
    }
    if (!handle || typeof handle.stop !== 'function') {
      finish(token, 'invalid-output-handle');
      return { ok: false, reason: 'invalid-output-handle' };
    }
    if (active?.token === token) active.handle = handle;
    // Un reset sincrono durante play non deve lasciare una voce orfana.
    else if (serial !== token) { try { handle.stop(); } catch { /* output già annullato */ } }
    return { ok: true };
  }
  function finishAtBoundary(reason, urgency) {
    if (!active) return;
    if (typeof active.handle?.finishAtBoundary !== 'function') { stop(reason); return; }
    if (active.urgency && PRECEDENZA[active.urgency] >= PRECEDENZA[urgency]) return;
    active.ending = reason; active.urgency = urgency;
    try { active.handle.finishAtBoundary(urgency); }
    catch { stop(reason); }
  }
  function stop(reason = 'stopped') {
    const previous = active;
    active = null; serial++;
    if (!previous) return;
    try { previous.handle?.stop(); } catch (error) { report('output-stop-error', { error: String(error) }); }
    report(reason, { eventId: previous.utterance.eventId, phraseId: previous.utterance.phraseId });
    onFinish(previous.utterance, reason);
  }
  return {
    start, stop, availability, finishAtBoundary,
    getActive: () => active ? { utterance: active.utterance, startedAt: active.startedAt } : null,
    dispose() { stop('disposed'); disposed = true; },
  };
}
