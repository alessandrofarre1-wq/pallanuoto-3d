import { createMemory } from './memoria.js';
import { topicForPhrase } from './argomenti.js';
import { resolvePhrase, selectPhrase } from './selettore.js';
import { createScheduler } from './scheduler.js';
import { DEFAULT_CONFIG, analystAllowed, immutableSnapshot, isGoalEvent, isUrgentEvent, prepareEvent, regiaDelMomento, speechDelay, staleReason } from './regia.js';

// Motore osservativo: il chiamante fornisce fatti, contesto e clock monotono in ms.
// Nessun timer interno; push e pump sono sincroni, l'output conclude via callback.
export function createCommentaryEngine({ phrases = [], clock = () => 0, output, config = {}, onDebug, onWake } = {}) {
  let settings = { ...DEFAULT_CONFIG, ...config };
  const catalog = immutableSnapshot(phrases);
  const memory = createMemory({ historyLimit: settings.historyLimit, seed: settings.seed });
  let context = immutableSnapshot({}), queue = [], debug = [], enabled = true, paused = false, disposed = false;
  let sequence = 0, utteranceSequence = 0, lastNow = 0, lastFinishedAt = null, pumping = false, seen = new Map();
  let contextObservedAt = 0;
  const limit = (value, maximum) => Math.max(1, Math.min(maximum, Math.floor(Number(value) || maximum)));
  const wake = () => { if (!disposed && enabled && !paused) { try { onWake?.(); } catch { /* Il gioco continua. */ } } };
  function now() {
    const value = Number(clock());
    if (Number.isFinite(value)) lastNow = Math.max(lastNow, value);
    return lastNow;
  }
  function report(item) {
    const entry = immutableSnapshot({ time: now(), ...item });
    debug.push(entry);
    if (debug.length > limit(settings.debugLimit, 128)) debug.splice(0, debug.length - limit(settings.debugLimit, 128));
    try { onDebug?.(entry); } catch { /* La diagnosi non può fermare la telecronaca. */ }
  }
  const scheduler = createScheduler({ output, clock: now, onDebug: report, onFinish: () => {
    lastFinishedAt = now();
    if (settings.naturalEditorial && queue.some(item => isGoalEvent(item.event))) wake();
  } });
  function clear(reason) {
    scheduler.stop(reason);
    if (queue.length) report({ reason, dropped: queue.length });
    queue = [];
  }
  const replayRoutine = new Set(['pass', 'substitution_completed', 'player_returned', 'goalkeeper_restart', 'ordinary_foul', 'shot_clock_low']);
  const replayFocus = event => settings.naturalEditorial && context.phase === 'replay' && replayRoutine.has(event.type);
  const editorialPriority = item => settings.naturalEditorial && item.event.type === 'replay' ? 65
    : item.analysis ? Math.min(item.event.priority, 50) : item.event.priority;
  function sortQueue() { queue.sort((a, b) => editorialPriority(b) - editorialPriority(a) || a.event.sequence - b.event.sequence); }
  function shortShotTail(active, time) {
    if (!settings.naturalEditorial || active?.utterance.speaker !== 'play_by_play'
        || ![active.utterance.sourceEvent.type, ...active.utterance.sourceEvent.alternativeTypes].includes('shot')) return false;
    let duration;
    try { duration = output?.durationMs?.(active.utterance); } catch { return false; }
    const remaining = duration - (time - active.startedAt);
    return Number.isFinite(duration) && duration > 0 && duration <= 1400 && remaining > 0 && remaining <= 220;
  }
  function prune(time) {
    queue = queue.filter(item => {
      const reason = replayFocus(item.event) ? 'replay-focus' : staleReason(item.event, context, time, settings, { analysis: item.analysis });
      if (reason) report({ reason, eventId: item.event.id });
      return !reason;
    });
    const active = scheduler.getActive();
    if (active) {
      if (replayFocus(active.utterance.sourceEvent)) { scheduler.stop('replay-focus'); return; }
      if (active.utterance.speaker === 'analyst' && active.utterance.sourceEvent.context.phase === 'live'
          && context.phase === 'live' && context.quietAnalysisAllowed === false) {
        scheduler.stop('analysis-window-closed');
        return;
      }
      const reason = staleReason(active.utterance.sourceEvent, context, time, settings, { playing: true, analysis: active.utterance.speaker === 'analyst' });
      // Finisce la sillaba della chiamata breve «Tira!», massimo220ms. Il gol
      // resta primo in coda e parte alla fine reale, senza tagliare una parola.
      if (reason && !(reason === 'stale-score' && shortShotTail(active, time))) scheduler.stop(reason);
    }
  }
  function candidateUtterance(event, selected) {
    const phrase = selected.phrase;
    return immutableSnapshot({
      id: `${event.context.matchId ?? 'match'}:${++utteranceSequence}`,
      eventId: event.id, eventType: event.type, phraseId: phrase.id, text: selected.text,
      speaker: phrase.speaker, intensity: phrase.intensity,
      kind: phrase.kind, subjectId: phrase.subject?.id,
      topic: topicForPhrase(phrase),
      context: event.context, chainId: event.chainId, priority: phrase.speaker === 'analyst' ? Math.min(event.priority, 50) : event.priority,
      expiresAt: event.expiresAt, family: phrase.family || phrase.event,
      sourceEvent: event,
    });
  }
  function pump() {
    if (disposed || !enabled || paused || pumping || context.phase === 'menu') return null;
    pumping = true;
    try {
      const time = now();
      prune(time);
      if (scheduler.getActive()) return null;
      sortQueue();
      for (let index = 0; index < queue.length; index++) {
        const item = queue[index], event = item.event;
        const analysisLimit = Number.isFinite(settings.maxAnalysesPerChain) ? Math.max(0, settings.maxAnalysesPerChain) : Infinity;
        const analyses = memory.getHistory().filter(h => h.speaker === 'analyst' && h.chainId === event.chainId).length;
        if ((item.analysis || event.type === 'replay') && analyses >= analysisLimit) {
          queue.splice(index--, 1); report({ reason: 'analysis-already-covered', eventId: event.id, chainId: event.chainId }); continue;
        }
        const allowAnalyst = analystAllowed(event, context, memory.getHistory());
        if (item.analysis && !allowAnalyst) continue;
        const stats = memory.getStats();
        const ratio = Math.min(1, Math.max(0, Number(settings.analystRatio) || 0));
        // Il replay è un nuovo fatto editoriale della stessa azione. Può
        // rispondere con B alla chiamata A già ascoltata anche se eventId cambia.
        // La quota si corregge soltanto in una finestra utile, senza inventare
        // interventi o imporre la voce tecnica quando non c’è un asset adatto.
        if (event.type === 'replay' && allowAnalyst && ratio > 0 && item.replayAnalysisDecision === undefined) {
          item.replayAnalysisDecision = Number.isFinite(settings.replayAnalystChance)
            ? memory.random() < settings.replayAnalystChance : stats.analyst < stats.total * ratio;
        }
        const linkedReplay = event.type === 'replay' && allowAnalyst && ratio > 0 && item.replayAnalysisDecision;
        let analysis = item.analysis || linkedReplay;
        // Il limite di famiglia non deve togliere la chiamata a un nuovo gol.
        // I vincoli della singola frase, i fatti e le identità restano intatti.
        const critical = isGoalEvent(event) || ['match_end', 'match_end_draw', 'shootout_win'].includes(event.type);
        const ritmo = regiaDelMomento(settings, context);      // v1.68: più serrata nel finale punto a punto
        const selectionSettings = !analysis && critical && settings.protectCriticalEvents
          ? { ...ritmo, familyCooldownMs: 0 } : event.highlight ? { ...settings, familyCooldownMs: 0, nameCooldownMs: 7000 } : ritmo;
        // La chiamata del fatto appartiene sempre ad A. B può solo rispondere
        // al medesimo fatto/catena, nella successiva finestra editoriale.
        const types = new Set([event.type, ...event.alternativeTypes]);
        let pool = catalog.filter(phrase => types.has(phrase.event) && phrase.speaker === (analysis ? 'analyst' : 'play_by_play'));
        if (linkedReplay && !item.analysis && !pool.some(phrase => {
          const resolved = resolvePhrase(phrase, event);
          if (!resolved.ok || !memory.canUse(phrase, time, selectionSettings).ok) return false;
          const availability = scheduler.availability({ phraseId: phrase.id, text: resolved.text, speaker: phrase.speaker });
          return !availability || availability === 'clip-not-ready' && typeof output?.warm === 'function';
        })) {
          analysis = false;
          pool = catalog.filter(phrase => types.has(phrase.event) && phrase.speaker === 'play_by_play');
        }
        if (item.failedClips) pool = pool.filter(phrase => !item.failedClips.has(phrase.id));
        // La ricezione interna può sfociare subito in un tiro: privilegia la
        // chiamata breve sul centro, già pronta, senza sacrificare la varietà.
        const alCentro = event.type === 'pass' && event.facts.includes('pass.centerReception');
        if (settings.naturalEditorial && !analysis && !item.pending && !event.highlight && (alCentro || event.alternativeTypes.concat(event.type).includes('shot'))) {
          const ready = pool.filter(phrase => {
            if (phrase.matchEligible === false || alCentro && !phrase.requiredFacts?.includes('pass.centerReception')) return false;
            const resolved = resolvePhrase(phrase, event);
            if (!resolved.ok || !memory.canUse(phrase, time, selectionSettings).ok) return false;
            const utterance = { phraseId: phrase.id, text: resolved.text, speaker: phrase.speaker };
            if (scheduler.availability(utterance)) return false;
            const duration = output?.durationMs?.(utterance);
            return Number.isFinite(duration) && duration > 0 && duration <= 1400;
          });
          if (ready.length) pool = ready;
        }
        let delayed = false;
        while (pool.length) {
          const rejected = new Set();
          if (item.pending && (!pool.includes(item.pending.selected.phrase)
              || !memory.canUse(item.pending.selected.phrase, time, selectionSettings).ok)) item.pending = null;
          const selected = item.pending?.selected || selectPhrase({ phrases: pool, event, memory, now: time, config: selectionSettings,
            speaker: analysis ? 'analyst' : undefined,
            onReject: (phrase, reason) => { rejected.add(phrase.id); report({ reason, eventId: event.id, phraseId: phrase.id }); } });
          // I fatti dell’evento non cambiano: non rivalutare ogni scarto per
          // ciascuna clip mancante nella ricerca del fallback audio.
          if (rejected.size) pool = pool.filter(phrase => !rejected.has(phrase.id));
          if (!selected) break;
          const cadence = settings.naturalEditorial && !analysis && isUrgentEvent(event)
            ? ritmo : { ...ritmo, urgentGapMs: undefined };
          const wait = speechDelay(selected.phrase.speaker, time, memory.getHistory(), cadence, analysis ? 0 : event.priority, lastFinishedAt);
          if (wait) { delayed = true; report({ reason: wait, eventId: event.id }); break; }
          const utterance = item.pending?.utterance || candidateUtterance(event, selected);
          // Una frase più lunga del tempo che manca all'esito coprirebbe il momento da commentare.
          if (Number.isFinite(event.maxDurationMs)) {
            let duration;
            try { duration = output?.durationMs?.(utterance); } catch { duration = null; }
            if (Number.isFinite(duration) && duration + Math.max(0, time - event.time) > event.maxDurationMs) {
              item.pending = null; pool = pool.filter(phrase => phrase.id !== selected.phrase.id);
              report({ reason: 'highlight-window-too-short', eventId: event.id, phraseId: selected.phrase.id }); continue;
            }
          }
          if (settings.fitReplayWindow && context.phase === 'replay' && (analysis || event.type === 'replay')) {
            let duration;
            try { duration = output?.durationMs?.(utterance); } catch { duration = null; }
            if (!Number.isFinite(context.replay?.remainingMs) || !Number.isFinite(duration) || duration <= 0) {
              item.pending = null; pool = pool.filter(phrase => phrase.id !== selected.phrase.id);
              report({ reason: 'replay-window-unknown', eventId: event.id, phraseId: selected.phrase.id }); continue;
            }
            const remaining = Math.max(0, context.replay.remainingMs - Math.max(0, time - contextObservedAt));
            const margin = Number.isFinite(settings.replayMarginMs) ? Math.max(0, settings.replayMarginMs) : 220;
            if (Number.isFinite(duration) && duration > 0 && duration + margin > remaining) {
              item.pending = null; pool = pool.filter(phrase => phrase.id !== selected.phrase.id);
              report({ reason: 'replay-window-too-short', eventId: event.id, phraseId: selected.phrase.id,
                durationMs: duration, remainingMs: remaining }); continue;
            }
          }
          const unavailable = scheduler.availability(utterance);
          if (unavailable === 'clip-not-ready' && typeof output?.warm === 'function') {
            // Il candidato resta lo stesso durante la decodifica locale. Non si
            // favoriscono le sole varianti già in cache, né si aggiorna il TTL.
            if (!item.pending) item.pending = { selected, utterance, warming: false };
            if (!item.pending.warming) {
              const pending = item.pending; pending.warming = true;
              report({ reason: 'clip-warming', eventId: event.id, phraseId: selected.phrase.id });
              const failed = error => {
                if (disposed || !queue.includes(item) || item.pending !== pending) return;
                (item.failedClips ||= new Set()).add(selected.phrase.id); item.pending = null;
                report({ reason: 'clip-warm-failed', eventId: event.id, phraseId: selected.phrase.id,
                  error: error ? String(error) : undefined });
              };
              try { Promise.resolve(output.warm(utterance)).then(ok => {
                if (!ok) failed();
                else if (item.pending === pending) { pending.warming = false; wake(); }
              }, failed); }
              catch (error) { failed(error); }
            }
            // Un gol in attesa della cache precede anche una voce ordinaria
            // già pronta. Il pump seguente rilegge scadenza e contesto.
            return null;
          }
          if (unavailable) {
            report({ reason: unavailable, eventId: event.id, phraseId: selected.phrase.id, text: utterance.text, priority: utterance.priority });
            item.pending = null;
            pool = pool.filter(phrase => phrase.id !== selected.phrase.id);
            continue;
          }
          const result = scheduler.start(utterance);
          if (!result.ok) {
            pool = pool.filter(phrase => phrase.id !== selected.phrase.id);
            continue;
          }
          memory.record(utterance, time);
          queue.splice(index, 1);
          report({ reason: 'played', eventId: event.id, phraseId: utterance.phraseId, speaker: utterance.speaker,
            text: utterance.text, priority: utterance.priority, chainId: utterance.chainId,
            context: { score: event.context.score, period: event.context.period, clock: event.context.clock, phase: event.context.phase } });
          // B resta sullo stesso fatto/catena. Solo l'analisi di principio dopo
          // un passaggio ha una finestra propria, mai il play-by-play del tiro.
          const followChance = ratio >= 1 ? 1 : ratio / (1 - ratio);
          if (!item.analysis && !event.highlight && utterance.speaker === 'play_by_play'
              && !(settings.preferReplayAnalysis && isGoalEvent(event))
              && catalog.some(phrase => phrase.speaker === 'analyst' && [event.type, ...event.alternativeTypes].includes(phrase.event))
              && memory.random() < followChance) {
            const followEvent = event.type === 'pass'
              ? immutableSnapshot({ ...event, commentaryAnalysis: true, ttl: 6500, expiresAt: event.time + 6500 }) : event;
            queue.push({ event: followEvent, analysis: true });
            sortQueue();
            while (queue.length > limit(settings.queueLimit, 24)) report({ reason: 'queue-limit', eventId: queue.pop().event.id });
          }
          return utterance;
        }
        if (!delayed) {
          queue.splice(index--, 1);
          report({ reason: 'no-eligible-phrase', eventId: event.id });
        }
      }
      return null;
    } finally { pumping = false; }
  }
  function push(event) {
    if (disposed || !enabled || paused) { report({ reason: disposed ? 'disposed' : paused ? 'paused' : 'disabled', eventId: event?.id }); return false; }
    if (!event || !['string', 'number'].includes(typeof event.id) || !event.type || typeof event.type !== 'string') {
      report({ reason: 'invalid-event' }); return false;
    }
    const time = now();
    if (seen.has(String(event.id))) { report({ reason: 'duplicate-event', eventId: String(event.id) }); return false; }
    const prepared = prepareEvent(event, context, time, settings, ++sequence);
    const reason = staleReason(prepared, context, time, settings);
    if (reason) { report({ reason, eventId: prepared.id }); return false; }
    seen.set(prepared.id, true);
    if (seen.size > 256) seen.delete(seen.keys().next().value);
    // Le azioni riviste arrivano una dopo l'altra: la voce finisce la frase e poi commenta l'ultima cosa che si vede.
    if (prepared.highlight) {
      queue = queue.filter(item => !item.event.highlight);
      queue.push({ event: prepared, analysis: false }); sortQueue();
      if (settings.naturalEditorial) wake();
      if (settings.autoPump !== false) pump();
      return true;
    }
    const active = scheduler.getActive()?.utterance;
    if (settings.naturalEditorial && isUrgentEvent(prepared) && active?.sourceEvent.type === 'pass') {
      scheduler.stop('ordinary-action-interrupt');
    }
    if (active?.speaker === 'analyst' && context.phase === 'live'
        && (prepared.type === 'shot' || prepared.alternativeTypes.includes('shot') || (prepared.priority >= 50 && prepared.priority < 75))) {
      scheduler.stop('action-interrupt');
    }
    if (prepared.type === 'pass') queue = queue.filter(item => item.analysis || item.event.type !== 'pass');
    if (!isGoalEvent(prepared) && prepared.priority >= 75 && active?.speaker === 'analyst' && prepared.priority > active.priority) {
      scheduler.stop('priority-interrupt');
    }
    if (isGoalEvent(prepared)) {
      if (active && (active.speaker === 'analyst' || active.priority < prepared.priority)
          && !shortShotTail(scheduler.getActive(), time)) scheduler.stop('goal-interrupt');
      queue = queue.filter(item => {
        const drop = item.analysis || item.event.priority <= 40;
        if (drop) report({ reason: 'superseded-by-goal', eventId: item.event.id });
        return !drop;
      });
    }
    queue.push({ event: prepared, analysis: false });
    sortQueue();
    while (queue.length > limit(settings.queueLimit, 24)) report({ reason: 'queue-limit', eventId: queue.pop().event.id });
    if (settings.naturalEditorial && isUrgentEvent(prepared)) wake();
    if (settings.autoPump !== false) pump();
    return true;
  }
  function setContext(next = {}) {
    if (disposed) return;
    context = immutableSnapshot({ ...context, ...next });
    contextObservedAt = now();
    if (context.phase === 'menu') clear('menu');
    else prune(now());
  }
  function reset(matchId) {
    if (disposed) return;
    clear('reset'); seen = new Map(); sequence = 0; utteranceSequence = 0;
    memory.reset(settings.seedPerMatch ? `${settings.seed}:${matchId}` : settings.seed); lastFinishedAt = null;
    context = immutableSnapshot({ matchId });
    contextObservedAt = now();
    report({ reason: 'reset', matchId });
  }
  return Object.freeze({
    push, setContext, pump, reset,
    setEnabled(value) { if (disposed) return; enabled = !!value; if (!enabled) clear('disabled'); },
    setPaused(value) { if (disposed) return; paused = !!value; if (paused) clear('paused'); },
    configure(next = {}) {
      if (disposed) return;
      settings = { ...settings, ...immutableSnapshot(next) };
      while (queue.length > limit(settings.queueLimit, 24)) report({ reason: 'queue-limit', eventId: queue.pop().event.id });
    },
    getMemory: () => immutableSnapshot({ history: memory.getHistory(), stats: memory.getStats() }),
    getDebug: () => immutableSnapshot({ enabled, paused, disposed, context, queue: queue.map(item => ({ event: item.event, analysis: item.analysis,
      warmingPhraseId: item.pending?.selected.phrase.id ?? null })),
      active: scheduler.getActive()?.utterance ?? null, log: debug }),
    dispose() { if (disposed) return; clear('disposed'); disposed = true; scheduler.dispose(); },
  });
}
