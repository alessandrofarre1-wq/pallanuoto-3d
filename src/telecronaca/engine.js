import { ritmoDelloScambio } from './filo-azione.js';
import { EVENTO_PRESTAZIONE } from './prestazioni.js';
import { concludeScambio, fraseDiConsegna, eIlTurnoDelTecnico, finestraScambioBreve, finestraFalloMarcato } from './consegna-scambio.js';
import { aspettiGiaRaccontati } from './dialogo.js';
import { createMemory } from './memoria.js';
import { apertureDiTiroRapide, isMeaningfulPassPhrase, topicForPhrase } from './argomenti.js';
import { creaCompositore, golDiSoloPunteggio } from './composizioni.js';
import { eligiblePhrase, resolvePhrase, selectPhrase } from './selettore.js';
import { EVENTO_STORICO, finestraStoricaValida, preferenzaStorica, schedaStoricaAmmessa } from './storico.js';
import { createScheduler } from './scheduler.js';
import { attendeLoStessoTiroLibero, codaDiRilascioIntera, rilascioInDiretta, pausaFraIncisioni, compositionWindowMs, DEFAULT_CONFIG, analystAllowed, immutableSnapshot, isGoalEvent, isShotOutcome, isShotRelease, isUrgentEvent, keeperAnalysisWindow, prepareEvent, regiaDelMomento, sanzioneConPocoTempo, speechDelay, staleReason } from './regia.js';

// Motore osservativo: il chiamante fornisce fatti, contesto e clock monotono in ms.
// Nessun timer interno; push e pump sono sincroni, l'output conclude via callback.
export function createCommentaryEngine({ phrases = [], clock = () => 0, output, config = {}, onDebug, onWake } = {}) {
  let settings = { ...DEFAULT_CONFIG, ...config };
  const catalog = immutableSnapshot(phrases);
  const analisiDopoGol = catalog.filter(p => p.speaker === 'analyst' && isGoalEvent({ type: p.event })
    && p.editorialKind === 'analysis' && p.requiredFacts?.includes('goal.confirmed') && p.requiredFacts.length > 1);
  const lettureTattiche = catalog.filter(p => p.speaker === 'analyst' && p.editorialKind === 'analysis'
    && p.requiredFacts?.some(f => f.startsWith('tactics.')));
  const frasiDiConsegna = catalog.filter(fraseDiConsegna);
  const compose = output?.supportsCompositions ? creaCompositore(catalog) : null;
  const haTabellone = catalog.some(p => p.semanticGroup === 'gol:tabellone');
  const byId = new Map(catalog.map(p => [p.id, p]));
  const ricevitoriConVoce = new Set(catalog.filter(p => p.kind === 'player_name' && p.event === 'pass'
    && p.subject?.role === 'receiver').map(p => p.subject.id));
  const letture = new Map();
  for (const p of catalog) {
    if (!p.delivery || !p.subject || p.kind !== 'player_name') continue;
    const key = `${p.event}:${p.subject.id}`;
    if (!letture.has(key)) letture.set(key, []);
    letture.get(key).push(p);
  }
  const memory = createMemory({ historyLimit: settings.historyLimit, seed: settings.seed });
  let context = immutableSnapshot({}), queue = [], debug = [], enabled = true, paused = false, disposed = false;
  let sequence = 0, utteranceSequence = 0, lastNow = 0, lastFinishedAt = null, pumping = false, seen = new Map();
  let contextObservedAt = 0, lastReceptionId = null;
  const heardHistoryNotes = [];
  const periodiConLetture = new Set();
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
  const scheduler = createScheduler({ output, clock: now, onDebug: report,
    allowPart: (utterance, index, startedAt) => {
      const event = utterance.sourceEvent, time = now(), analysis = utterance.speaker === 'analyst';
      if (!event.highlight && event.type === 'pass' && lastReceptionId != null && event.id !== lastReceptionId) return false;
      if (staleReason(event, context, time, settings, { analysis, continuing: true })) return false;
      const duration = durationMs(utterance.parts[index]);
      return duration > 0 && duration <= availableWindow(event, time, analysis, startedAt);
    },
    onPart: (utterance, index) => {
      memory.recordPart(utterance, index, now());
      if(index===1&&utterance.eventType===EVENTO_PRESTAZIONE)settings.onPrestazione?.(utterance.sourceEvent,now());
      report({ reason: 'part-played', eventId: utterance.eventId, phraseId: utterance.parts[index].phraseId, text: utterance.parts[index].text });
    },
    onFinish: () => {
      lastFinishedAt = now();
      if (settings.naturalEditorial && queue.some(item => settings.naturalEndings ? isUrgentEvent(item.event) : isGoalEvent(item.event))) wake();
    },
  });
  function yieldVoice(reason, urgency = 'fine') {
    if (settings.naturalEndings) scheduler.finishAtBoundary(reason, urgency);
    else scheduler.stop(reason);
  }
  function precedence(event) {
    if (isGoalEvent(event)) return 'gol';
    return isUrgentEvent(event) ? 'azione' : 'fine';
  }
  function clear(reason) {
    scheduler.stop(reason);
    if (queue.length) report({ reason, dropped: queue.length });
    queue = [];
  }
  function skipReplay() {
    // Salta chiude il commento delle immagini. Il gol della diretta può
    // completarsi o partire se sta ancora caricando e il punteggio è attuale.
    const time = now();
    const liveGoal = (event, playing) => !event.highlight && isGoalEvent(event)
      && !staleReason(event, context, time, settings, { playing });
    const current = scheduler.getActive()?.utterance;
    queue = queue.filter(item => !item.analysis && liveGoal(item.event, false));
    if (current && !(current.speaker === 'play_by_play' && liveGoal(current.sourceEvent, true))) scheduler.stop('replay-skipped');
    if (queue.length) wake();
  }
  const replayRoutine = new Set(['pass', 'substitution_completed', 'player_returned', 'goalkeeper_restart', 'ordinary_foul', 'shot_clock_low']);
  const replayFocus = event => settings.naturalEditorial && context.phase === 'replay' && replayRoutine.has(event.type);
  const storiaInRegia = event => settings.naturalEditorial && event.type === EVENTO_STORICO;
  const passaggioOrdinario = event => event.type === 'pass' && !event.highlight && event.priority <= 10;
  function storiaGiaCoperta() {
    if (!settings.naturalEditorial || settings.historyFrequency !== 'normale' || !periodiConLetture.has(context.period)) return false;
    const margine = context.score?.length === 2 ? Math.abs(context.score[0] - context.score[1]) : Infinity;
    return heardHistoryNotes.some(nota => nota.period === context.period)
      || Number.isFinite(context.clock) && context.clock <= 30 && margine <= 1;
  }
  function puoRispondereInDiretta(event, time) {
    if (!settings.naturalEditorial || !['pass','ordinary_foul'].includes(event.type)) return false;
    const stats = memory.getStats(), ratio = Number(settings.analystRatio) || 0;
    return ratio > 0 && stats.analyst < stats.total * ratio
      && eIlTurnoDelTecnico(event, context, memory.getHistory().at(-1), time);
  }
  function occasioneTecnica(item, time) {
    return (item.analysis || puoRispondereInDiretta(item.event, time))
      && frasiDiConsegna.some(p => p.event === item.event.type && resolvePhrase(p, item.event).ok);
  }
  const editorialPriority = item => item.afterGoal ? 66 : settings.naturalEditorial && item.event.type === 'replay' ? 65
    : item.retrospettiva ? 13 : storiaInRegia(item.event) ? 11 : item.analysis ? Math.min(item.event.priority, 50) : item.event.priority;
  function sortQueue() { queue.sort((a, b) => editorialPriority(b) - editorialPriority(a) || a.event.sequence - b.event.sequence); }
  function shortShotTail(active, time) {
    if (!settings.naturalEditorial || active?.utterance.speaker !== 'play_by_play'
        || !isShotRelease(active.utterance.sourceEvent)) return false;
    let duration;
    try { duration = output?.durationMs?.(active.utterance); } catch { return false; }
    const remaining = duration - (time - active.startedAt);
    return Number.isFinite(duration) && remaining > 0 && (duration <= 1400 && remaining <= 220
      || rilascioInDiretta(active.utterance.sourceEvent, settings) && !active.utterance.parts
      && codaDiRilascioIntera(duration, time - active.startedAt));
  }
  function prune(time) {
    queue = queue.filter(item => {
      const reason = item.event.type === EVENTO_STORICO && !finestraStoricaValida(item.event, context)
        ? 'history-window-closed' : replayFocus(item.event) ? 'replay-focus' : staleReason(item.event, context, time, settings, { analysis: item.analysis });
      if (reason) report({ reason, eventId: item.event.id });
      return !reason;
    });
    const active = scheduler.getActive();
    if (active) {
      if (replayFocus(active.utterance.sourceEvent)) { yieldVoice('replay-focus'); return; }
      if (active.utterance.speaker === 'analyst' && active.utterance.eventType !== EVENTO_STORICO && active.utterance.sourceEvent.context.phase === 'live'
          && context.phase === 'live' && context.quietAnalysisAllowed === false
          && !(active.utterance.eventType === 'pass' && finestraScambioBreve(context))
          && !finestraFalloMarcato(active.utterance.sourceEvent,context)
          && !keeperAnalysisWindow(active.utterance.sourceEvent, context)) {
        yieldVoice('analysis-window-closed');
        return;
      }
      const reason = staleReason(active.utterance.sourceEvent, context, time, settings, { playing: true, analysis: active.utterance.speaker === 'analyst' });
      // Il gol resta primo in coda. Sul solo rilascio rapido si può finire
      // l’incisione breve già in voce, anche se il portiere ha preso palla.
      if (reason === 'stale-match') scheduler.stop(reason);
      else if (reason && !((reason === 'stale-score' || reason === 'stale-possession') && shortShotTail(active, time))) {
        yieldVoice(reason, reason === 'stale-score' || reason === 'stale-shootout-score' ? 'gol' : 'fine');
      }
    }
  }
  function recordedPart(phrase, text) {
    return Object.freeze({ phraseId: phrase.id, text, speaker: phrase.speaker, intensity: phrase.intensity,
      kind: phrase.kind, ...(phrase.audioId ? { audioId: phrase.audioId, delivery: phrase.delivery } : {}), subjectId: phrase.subject?.id, topic: topicForPhrase(phrase), family: phrase.family || phrase.event });
  }
  function durationMs(utterance) {
    try { return output?.durationMs?.(utterance) ?? null; } catch { return null; }
  }
  function candidateUtterance(event, selected) {
    const phrase = selected.phrase;
    return Object.freeze({
      ...recordedPart(phrase, selected.text),
      id: `${event.context.matchId ?? 'match'}:${++utteranceSequence}`,
      eventId: event.id, eventType: event.type, context: event.context, chainId: event.chainId,
      priority: phrase.speaker === 'analyst' ? Math.min(event.priority, 50) : event.priority,
      expiresAt: event.expiresAt, sourceEvent: event,
    });
  }
  function availableWindow(event, time, analysis, startedAt = time) {
    let ms = compositionWindowMs(event, context) - Math.max(0, time - startedAt);
    if (Number.isFinite(event.maxDurationMs)) ms = Math.min(ms, event.maxDurationMs - Math.max(0, time - event.time));
    if (settings.fitReplayWindow && context.phase === 'replay' && (analysis || event.type === 'replay')) {
      if (!Number.isFinite(context.replay?.remainingMs)) return 0;
      const margin = Number.isFinite(settings.replayMarginMs) ? Math.max(0, settings.replayMarginMs) : 220;
      ms = Math.min(ms, context.replay.remainingMs - Math.max(0, time - contextObservedAt) - margin);
    }
    return ms;
  }
  function risultatoAppenaDetto(event) {
    if (!haTabellone || event.highlight || !isGoalEvent(event)) return false;
    const storia = memory.getHistory();
    for (let i = storia.length - 1; i >= 0; i--) {
      const chiamata = storia[i];
      if (chiamata.period !== event.context.period) break;
      if (chiamata.speaker === 'play_by_play' && isGoalEvent({ type: chiamata.eventType })) {
        return chiamata.topic === 'gol:tabellone' || chiamata.parts?.some(p => p.topic === 'gol:tabellone');
      }
    }
    return false;
  }
  function composedUtterance(base, phrase, selectionSettings, time) {
    const event = base.sourceEvent;
    if (!settings.composeCalls || !compose || event.type === EVENTO_STORICO || rilascioInDiretta(event, settings)) return base;
    const window = availableWindow(event, time, base.speaker === 'analyst'), duration = durationMs(base);
    if (!(duration > 0) || duration >= window) return base;
    const history = memory.getHistory(), parts = new Map([[phrase, recordedPart(phrase, base.text)]]);
    // Cambiare cognome non rende nuova la stessa coda («Riceve sull'arco»).
    // Solo i pezzi effettivamente ascoltati vengono registrati in parts.
    const codeGiaUdite = new Set();
    if (settings.naturalEditorial && event.type === 'pass' && base.speaker === 'play_by_play') {
      for (const voce of history) {
        if (voce.period === event.context.period && voce.eventType === 'pass'
            && voce.parts?.[0]?.kind === 'player_name' && voce.parts[1]) codeGiaUdite.add(voce.parts[1].phraseId);
      }
    }
    function tonoDisponibile(candidate) {
      const key = `${candidate.event}:${candidate.subject.id}`;
      return letture.get(key)?.some(p => (p.relevance || 0) > (candidate.relevance || 0) && accetta(p));
    }
    function accetta(candidate) {
      if (parts.has(candidate)) return true;
      if (phrase.kind === 'player_name' && codeGiaUdite.has(candidate.id)
          || candidate.kind === 'player_name' && codeGiaUdite.has(phrase.id)) return false;
      if (candidate.speaker !== base.speaker || phrase.subject && candidate.subject?.id === phrase.subject.id) return false;
      if (candidate.kind === 'player_name' && candidate.subject && tonoDisponibile(candidate)) return false;
      const eligible = eligiblePhrase(candidate, event, memory, time, selectionSettings, history, true);
      if (!eligible.ok) return false;
      const part = recordedPart(candidate, eligible.text), length = durationMs(part);
      if (!(length > 0) || duration + pausaFraIncisioni(base, part) + length > window) return false;
      const reason = scheduler.availability(part);
      if (reason && reason !== 'clip-not-ready') return false;
      parts.set(candidate, part);
      return true;
    }
    const pair = compose({ phrase, event, accetta, random: memory.random, leggiPunteggio: !risultatoAppenaDetto(event),
      usi: p => memory.timesHeard(base.speaker, [p.text]),
      usiCoppia: pair => memory.timesHeard(base.speaker, pair.map(p => p.text)),
    });
    if (pair?.length !== 2 || !pair.includes(phrase) || !pair.every(accetta)) return base;
    const recordings = Object.freeze(pair.map(p => parts.get(p)));
    return Object.freeze({ ...base, parts: recordings, text: recordings.map(p => p.text).join(' ') });
  }
  function preparaChiamata(event, selected, pool, config, time) {
    if (haTabellone && config.naturalEditorial && !event.highlight && selected.phrase.semanticGroup !== 'gol:tabellone'
        && golDiSoloPunteggio(selected.phrase) && !risultatoAppenaDetto(event)) {
      const history = memory.getHistory();
      const numero = pool.find(p=>p.semanticGroup==='gol:tabellone' && eligiblePhrase(p,event,memory,time,config,history).ok);
      if (numero) {
        const pronto = scheduler.availability(recordedPart(numero,numero.text));
        if (!pronto || (pronto === 'clip-not-ready' && scheduler.availability(recordedPart(selected.phrase,selected.text)) === 'clip-not-ready')) {
          selected = {phrase:numero,text:numero.text};
        }
      }
    }
    const base = candidateUtterance(event, selected);
    if(event.type===EVENTO_PRESTAZIONE){
      const nome=byId.get(event.nome);
      if(!output?.supportsCompositions||!nome||nome.subject?.id!==event.protagonista)return null;
      const parti=Object.freeze([recordedPart(nome,nome.text),base]);
      const unita=Object.freeze({...base,parts:parti,text:parti.map(p=>p.text).join(' ')});
      // Il solo numero non identificherebbe il giocatore se il nome mancasse in cache.
      return {selected,utterance:unita,base:unita};
    }
    const utterance = composedUtterance(base, selected.phrase, config, time);
    let scelta = { selected, base, utterance };
    if (!config.naturalEditorial || !config.rotatePassCalls || event.type !== 'pass' || event.highlight || base.speaker !== 'play_by_play') return scelta;
    const usi = u => memory.chiamateAscoltate(u.speaker, (u.parts || [u]).map(p => p.text));
    // Un secondo passaggio può far decadere la coda: conta anche se l'attacco
    // della frase, da solo, ha già suonato più volte.
    const attacco = u => u.parts ? memory.chiamateAscoltate(u.speaker, [u.parts[0].text]) : 0;
    let sentita = usi(utterance), apertura = attacco(utterance);
    if (!sentita && apertura < 2) return scelta;
    // Un secondo dettaglio realmente ricevuto o un nome legato all'azione può
    // dare una lettura nuova anche se le singole incisioni sono già passate.
    // Le chiamate di centro/scarico restano sullo stesso sviluppo pericoloso.
    const vicino = selected.phrase.requiredFacts?.some(f => f === 'pass.centerReception' || f === 'pass.returnedOutside');
    const tecnico = isMeaningfulPassPhrase(selected.phrase);
    const quotaNomi = config.passNameShare ?? config.nameShare ?? .4;
    const alternative = pool.filter(p => (quotaNomi > 0 || p.kind !== 'player_name') && p !== selected.phrase && p.event === 'pass' && p.speaker === base.speaker
      && (!tecnico || isMeaningfulPassPhrase(p))
      && (!vicino || p.requiredFacts?.some(f => f === 'pass.centerReception' || f === 'pass.returnedOutside')));
    const ordine = alternative.map(p => ({ p, daSola: memory.chiamateAscoltate(p.speaker, [p.text]),
      usi: memory.timesHeard(p.speaker, [p.text]) }));
    ordine.sort((a, b) => a.daSola - b.daSola || a.usi - b.usi || (b.p.editorialValue || 0) - (a.p.editorialValue || 0));
    // Guardie, identità e cooldown sono già stati verificati nel selettore.
    // La ricerca è limitata anche quando la cache del dispositivo è fredda.
    for (const { p: phrase } of ordine.slice(0, 4)) {
      const resolved = resolvePhrase(phrase, event);
      if (!resolved.ok) continue;
      const proposta = { phrase, text: resolved.text };
      const altraBase = candidateUtterance(event, proposta);
      if (scheduler.availability(altraBase)) continue;
      const altra = composedUtterance(altraBase, phrase, config, time);
      const n = usi(altra), avvio = attacco(altra);
      if (n > sentita || n === sentita && avvio >= apertura) continue;
      scelta = { selected: proposta, base: altraBase, utterance: altra };
      sentita = n; apertura = avvio;
      if (!n && avvio < 2) break;
    }
    return scelta;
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
        // Il tempo complessivo di esultanza e immagini è pubblicato dalla regia
        // della piscina. Si può prendere la parola già in diretta e attraversare
        // lo stacco; quando la partita riprende la finestra si chiude.
        if (item.afterGoal && !(context.phase === 'pause' && context.replay?.phase === 'diretta'
            || context.phase === 'replay' && context.replayChainId === event.chainId)) continue;
        const historical = event.type === EVENTO_STORICO;
        if (historical && (storiaGiaCoperta() || !finestraStoricaValida(event, context)
            || queue.some(other => other !== item && !(storiaInRegia(event) && passaggioOrdinario(other.event) && !occasioneTecnica(other,time))))) {
          queue.splice(index--, 1); report({ reason: 'history-window-closed', eventId: event.id }); continue;
        }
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
        const consegna = !item.analysis && puoRispondereInDiretta(event, time)
          ? frasiDiConsegna.filter(p => {
            if (p.event !== event.type) return false;
            const lettura = eligiblePhrase(p,event,memory,time,settings,memory.getHistory());
            if (!lettura.ok) return false;
            const parte = recordedPart(p,lettura.text), durata = durationMs(parte);
            const motivo = scheduler.availability(parte);
            return durata > 0 && durata <= (context.quietAnalysisAllowed ? 4000 : 3000)
              && (!motivo || motivo === 'clip-not-ready' && output?.warm);
          }) : [];
        const consegnaInDiretta = consegna.length > 0;
        let analysis = historical || item.analysis || linkedReplay || consegnaInDiretta;
        // Il limite di famiglia non deve togliere la chiamata a un nuovo gol.
        // I vincoli della singola frase, i fatti e le identità restano intatti.
        const critical = isGoalEvent(event) || ['match_end', 'match_end_draw', 'shootout_win'].includes(event.type);
        const ritmoBase = regiaDelMomento(settings, context);
        const ritmo = event.previousPassChainId && !analysis
          ? ritmoDelloScambio(event, memory.getHistory().at(-1), ritmoBase) : ritmoBase;
        const selectionSettings = !analysis && critical && settings.protectCriticalEvents
          ? { ...ritmo, familyCooldownMs: 0 } : event.highlight ? { ...settings, familyCooldownMs: 0, nameCooldownMs: 7000 } : ritmo;
        // La chiamata del fatto appartiene sempre ad A. B può solo rispondere
        // al medesimo fatto/catena, nella successiva finestra editoriale.
        const types = new Set([event.type, ...event.alternativeTypes]);
        const source = item.retrospettiva ? frasiDiConsegna.filter(concludeScambio) : consegnaInDiretta ? consegna : item.afterGoal ? analisiDopoGol : catalog;
        let pool = source.filter(phrase => types.has(phrase.event) && phrase.speaker === (analysis ? 'analyst' : 'play_by_play'));
        if (!analysis && risultatoAppenaDetto(event)) {
          const history = memory.getHistory();
          const alternative = pool.filter(p=>p.semanticGroup !== 'gol:tabellone');
          const pronta = alternative.some(p=>{
            if (item.failedClips?.has(p.id)) return false;
            const lettura = eligiblePhrase(p,event,memory,time,selectionSettings,history);
            return lettura.ok && !scheduler.availability(recordedPart(p,lettura.text));
          });
          if (pronta) pool = alternative;
        }
        if (historical) {
          pool = pool.filter(phrase => schedaStoricaAmmessa(phrase, context, heardHistoryNotes, time, settings.historyFrequency));
          // Un risultato già narrato blocca anche gli altri ricordi di quella
          // gara. Alla prima finestra libera lasciamo parlare chi l’ha giocata.
          const inediti = pool.filter(p => p.storia.genere && !settings.recentHistoryEpisodes?.includes(p.family));
          if (inediti.length && !heardHistoryNotes.length) {
            const pronti = inediti.filter(p => !scheduler.availability(recordedPart(p,p.text)));
            if (pronti.length) pool = pronti;
            else pool = pool.filter(p => p.storia.genere || !inediti.some(i => i.storia.data === p.storia.data));
          }
        }
        if (linkedReplay && !item.analysis && !pool.some(phrase => {
          const resolved = resolvePhrase(phrase, event);
          if (!resolved.ok || !memory.canUse(phrase, time, selectionSettings).ok) return false;
          const availability = scheduler.availability(recordedPart(phrase, resolved.text));
          return !availability || availability === 'clip-not-ready' && typeof output?.warm === 'function';
        })) {
          analysis = false;
          pool = catalog.filter(phrase => types.has(phrase.event) && phrase.speaker === 'play_by_play');
        }
        if (item.failedClips) pool = pool.filter(phrase => !item.failedClips.has(phrase.id));
        // La ricezione interna può sfociare subito in un tiro: privilegia la
        // chiamata breve sul centro, già pronta, senza sacrificare la varietà.
        const alCentro = event.type === 'pass' && event.facts.includes('pass.centerReception');
        const sanzioneInAcqua = sanzioneConPocoTempo(event, context);
        if (settings.naturalEditorial && !analysis && !item.pending && !event.highlight
            && (alCentro || sanzioneInAcqua || event.alternativeTypes.concat(event.type).includes('shot'))) {
          const storia = memory.getHistory();
          const ready = pool.filter(phrase => {
            if (alCentro && !phrase.requiredFacts?.some(f => f === 'pass.centerReception' || f === 'pass.chainSwitchThenCenter')) return false;
            // Una coda di 600 ms già decodificata non è un annuncio del tiro.
            // Se è l’unica clip breve, la vera apertura va comunque cercata.
            const resolved = eligiblePhrase(phrase, event, memory, time, selectionSettings, storia);
            if (!resolved.ok) return false;
            const utterance = recordedPart(phrase, resolved.text);
            const availability = scheduler.availability(utterance);
            // Anche il nome recitato breve può entrare dalla cache locale.
            // Se il rilascio o il portatore cambiano durante il decode, decade.
            if (availability && !(phrase.delivery && availability === 'clip-not-ready' && output?.warm)) return false;
            const duration = output?.durationMs?.(utterance);
            return Number.isFinite(duration) && duration > 0 && duration <= 1400;
          });
          if (ready.length) pool = rilascioInDiretta(event, settings)
            ? apertureDiTiroRapide(ready, p => durationMs(recordedPart(p, p.text))) : ready;
        }
        const dettiDaA = analysis && !historical && settings.naturalEditorial
          ? aspettiGiaRaccontati(event, memory.getHistory(), byId) : null;
        let delayed = false;
        while (pool.length) {
          const rejected = new Set();
          if (item.pending && (!pool.includes(item.pending.selected.phrase)
              || !memory.canUse(item.pending.selected.phrase, time, selectionSettings).ok)) item.pending = null;
          let selected = item.pending?.selected || selectPhrase({ phrases: pool, event, memory, now: time, config: selectionSettings,
            speaker: analysis ? 'analyst' : undefined, dettiDaA,
            relevance: historical ? phrase => preferenzaStorica(phrase, context, heardHistoryNotes, settings.recentHistoryEpisodes) : undefined,
            onReject: (phrase, reason) => { rejected.add(phrase.id); report({ reason, eventId: event.id, phraseId: phrase.id }); } });
          // I fatti dell’evento non cambiano: non rivalutare ogni scarto per
          // ciascuna clip mancante nella ricerca del fallback audio.
          if (rejected.size) pool = pool.filter(phrase => !rejected.has(phrase.id));
          if (!selected) break;
          // Il fischio non interrompe la voce. Finita l’incisione, un respiro
          // breve basta finché la stessa persona deve ancora battere.
          const tiroLibero = settings.naturalEditorial && !analysis && attendeLoStessoTiroLibero(event, context);
          const rispostaTattica = analysis && (selected.phrase.editorialReason === 'replica-breve-sul-possesso'
            || selected.phrase.requiredFacts?.some(f => f.startsWith('tactics.')));
          const esitoConfermato = analysis && (item.afterGoal || keeperAnalysisWindow(event,context) || finestraFalloMarcato(event,context));
          const cadence = (consegnaInDiretta || rispostaTattica || esitoConfermato) && settings.naturalEditorial && ritmo.analystGapMs <= 1500
            ? { ...ritmo, analystGapMs: Math.min(ritmo.analystGapMs, 320) }
            : settings.naturalEditorial && !analysis && isUrgentEvent(event)
            ? ritmo : { ...ritmo, urgentGapMs: undefined, minGapMs: tiroLibero ? Math.min(ritmo.minGapMs, 250) : ritmo.minGapMs };
          const wait = speechDelay(selected.phrase.speaker, time, memory.getHistory(), cadence, analysis ? 0 : event.priority, lastFinishedAt);
          if (wait) {
            report({ reason: wait, eventId: event.id });
            // Lascia alla seconda voce il respiro dopo la chiamata del cronista.
            if (storiaInRegia(event)) return null;
            delayed = true;
            break;
          }
          const proposta = item.pending || preparaChiamata(event, selected, pool, selectionSettings, time);
          if(!proposta){pool=pool.filter(p=>p.id!==selected.phrase.id);continue;}
          selected = proposta.selected;
          const base = proposta.base;
          let utterance = proposta.utterance;
          // Una coppia in attesa può non entrare più nel replay dopo il decode.
          if (utterance.parts) {
            const partnerCooling = item.pending && utterance.parts.some(part => part.phraseId !== selected.phrase.id
              && !memory.canUse(byId.get(part.phraseId), time, selectionSettings, true).ok);
            if (partnerCooling || durationMs(utterance) > availableWindow(event, time, analysis)) utterance = base;
          }
          // Una frase più lunga del tempo che manca all'esito coprirebbe il momento da commentare.
          if (Number.isFinite(event.maxDurationMs)) {
            let duration;
            try { duration = output?.durationMs?.(utterance); } catch { duration = null; }
            if (Number.isFinite(duration) && duration + Math.max(0, time - event.time) > event.maxDurationMs) {
              item.pending = null; pool = pool.filter(phrase => phrase.id !== selected.phrase.id);
              report({ reason: 'highlight-window-too-short', eventId: event.id, phraseId: selected.phrase.id }); continue;
            }
          }
          if (item.afterGoal || (settings.fitReplayWindow && context.phase === 'replay' && (analysis || event.type === 'replay'))) {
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
          let unavailable = scheduler.availability(utterance);
          if (utterance.parts && unavailable === 'clip-not-ready' && isUrgentEvent(event) && !scheduler.availability(base)) {
            // Un nome introduttivo ancora freddo non ritarda l'esito già pronto.
            utterance = base;
            unavailable = null;
          }
          if (utterance.parts && unavailable && unavailable !== 'clip-not-ready') {
            utterance = base;
            unavailable = scheduler.availability(base);
          }
          if (unavailable === 'clip-not-ready' && typeof output?.warm === 'function') {
            // Il candidato resta lo stesso durante la decodifica locale. Non si
            // favoriscono le sole varianti già in cache, né si aggiorna il TTL.
            if (!item.pending || item.pending.utterance !== utterance) item.pending = { selected, utterance, base, warming: false };
            if (!item.pending.warming) {
              const pending = item.pending; pending.warming = true;
              report({ reason: 'clip-warming', eventId: event.id, phraseId: selected.phrase.id });
              const failed = error => {
                if (disposed || !queue.includes(item) || item.pending !== pending) return;
                if (utterance.parts && utterance!==base) item.pending = { selected, base, utterance: base, warming: false };
                else {
                  (item.failedClips ||= new Set()).add(selected.phrase.id);
                  item.pending = null;
                }
                report({ reason: 'clip-warm-failed', eventId: event.id, phraseId: selected.phrase.id,
                  error: error ? String(error) : undefined });
                wake();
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
          if (historical) {
            heardHistoryNotes.push({ ...memory.getHistory().at(-1), playedSeconds: context.playedSeconds, storia: selected.phrase.storia });
            settings.onHistoricalNote?.(selected.phrase);
          }
          queue.splice(index, 1);
          report({ reason: 'played', eventId: event.id, phraseId: utterance.parts?.[0].phraseId ?? utterance.phraseId, speaker: utterance.speaker,
            text: utterance.parts?.[0].text ?? utterance.text, priority: utterance.priority, chainId: utterance.chainId,
            context: { score: event.context.score, period: event.context.period, clock: event.context.clock, phase: event.context.phase } });
          // B resta sullo stesso fatto/catena. Solo l'analisi di principio dopo
          // un passaggio o una presa sicura ha una finestra propria.
          const followChance = ratio >= 1 ? 1 : ratio / (1 - ratio);
          const afterGoal = settings.preferReplayAnalysis && isGoalEvent(event);
          const replies = afterGoal ? analisiDopoGol : catalog;
          // Una lettura concreta che completa la chiamata merita la risposta
          // finché c'è spazio per B nella frequenza scelta dall'ascoltatore.
          const rispondi = settings.naturalEditorial && ratio > 0 && stats.analyst < (stats.total + 1) * ratio
            && (lettureTattiche.some(p => types.has(p.event) && resolvePhrase(p, event).ok)
              || afterGoal && analisiDopoGol.some(p => types.has(p.event) && resolvePhrase(p,event).ok)
              || keeperAnalysisWindow(event,context)
              || frasiDiConsegna.some(p => p.event === event.type && resolvePhrase(p,event).ok));
          if (!item.analysis && !event.highlight && utterance.speaker === 'play_by_play'
              && replies.some(phrase => phrase.speaker === 'analyst' && types.has(phrase.event)
                && (!afterGoal || resolvePhrase(phrase, event).ok))
              && (rispondi || memory.random() < followChance)) {
            const followEvent = event.type === 'pass' || keeperAnalysisWindow(event, context) || finestraFalloMarcato(event,context)
              ? immutableSnapshot({ ...event, commentaryAnalysis: true, ttl: 6500, expiresAt: event.time + 6500 }) : event;
            queue.push({ event: followEvent, analysis: true, afterGoal });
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
    const segnale = event.type === 'pass'
      ? { ...event, ricevitoreConVoce: ricevitoriConVoce.has(event.subjectIds?.receiver) } : event;
    const prepared = prepareEvent(segnale, context, time, settings, ++sequence);
    const reason = staleReason(prepared, context, time, settings);
    if (reason) { report({ reason, eventId: prepared.id }); return false; }
    if (!prepared.highlight && prepared.type === 'pass' && prepared.facts.includes('pass.receptionConfirmed')) {
      lastReceptionId = prepared.id;
      if (settings.naturalEditorial && prepared.facts.includes('pass.sameSequenceIdentity')
          && frasiDiConsegna.some(p => p.event === 'pass' && resolvePhrase(p,prepared).ok)) periodiConLetture.add(prepared.context.period);
    }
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
    if (settings.naturalEditorial && (isUrgentEvent(prepared)
        || ['ordinary_foul', 'offensive_foul', 'timeout', 'period_end'].includes(prepared.type))) {
      queue = queue.filter(item => {
        if (item.event.type !== 'ordinary_foul' || item.event.highlight) return true;
        report({reason:'tiro-libero-superato', eventId:item.event.id});
        return false;
      });
    }
    const active = scheduler.getActive()?.utterance;
    const newRelease = isShotRelease(prepared);
    if (settings.naturalEditorial && (newRelease || isShotOutcome(prepared))) {
      // Una sola palla: quando arriva il secondo tiro, il microfono segue la
      // ribattuta. Un precedente intervento in attesa di decodifica decade.
      const superseded = event => !event.highlight && (isShotRelease(event) || (newRelease && isShotOutcome(event)));
      queue = queue.filter(item => {
        if (!superseded(item.event)) return true;
        report({ reason: 'shot-superseded', eventId: item.event.id });
        return false;
      });
      if (newRelease && active && superseded(active.sourceEvent)) {
        yieldVoice('next-shot', 'azione');
      }
    }
    if (settings.naturalEditorial && isUrgentEvent(prepared) && active?.sourceEvent.type === 'pass') {
      yieldVoice('ordinary-action-interrupt', precedence(prepared));
    }
    if (active && (settings.naturalEndings || active.parts) && isShotRelease(active.sourceEvent)
        && (isShotOutcome(prepared) || prepared.type === 'throw_in')
        && !shortShotTail(scheduler.getActive(), time)) yieldVoice('shot-outcome-interrupt', precedence(prepared));
    if (active?.eventType !== EVENTO_STORICO && (active?.speaker === 'analyst' || active?.sourceEvent.type === EVENTO_PRESTAZIONE)
        && context.phase === 'live'
        && (newRelease || (prepared.priority >= 50 && prepared.priority < 75))) {
      yieldVoice('action-interrupt', precedence(prepared));
    }
    queue = queue.filter(item => item.event.type !== EVENTO_STORICO
      || storiaInRegia(item.event) && passaggioOrdinario(prepared) && finestraStoricaValida(item.event, context));
    if(prepared.type===EVENTO_PRESTAZIONE)queue=queue.filter(item=>item.event.type!==EVENTO_PRESTAZIONE);
    if (prepared.type === 'pass') queue = queue.filter(item => {
      if (item.event.type !== 'pass') return true;
      if (!item.analysis || item.retrospettiva) return false;
      if (!item.event.facts.some(f => f.startsWith('tactics.')))
        return !item.event.facts.some(f => f === 'pass.directReturnToSender' || f === 'pass.crossedWidth');
      if (prepared.previousPassChainId !== item.event.chainId || time - item.event.time > 3400
          || !frasiDiConsegna.some(p=>concludeScambio(p) && resolvePhrase(p,item.event).ok)) return false;
      item.retrospettiva = true;
      item.pending = null;
      return true;
    });
    if (!isGoalEvent(prepared) && prepared.priority >= 75 && active?.speaker === 'analyst' && prepared.priority > active.priority) {
      yieldVoice('priority-interrupt', precedence(prepared));
    }
    if (isGoalEvent(prepared)) {
      if (active && (active.speaker === 'analyst' || active.priority < prepared.priority)
          && !shortShotTail(scheduler.getActive(), time)) yieldVoice('goal-interrupt', precedence(prepared));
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
    clear('reset'); seen = new Map(); sequence = 0; utteranceSequence = 0; lastReceptionId = null; heardHistoryNotes.length = 0; periodiConLetture.clear();
    memory.reset(settings.seedPerMatch ? `${settings.seed}:${matchId}` : settings.seed); lastFinishedAt = null;
    context = immutableSnapshot({ matchId });
    contextObservedAt = now();
    report({ reason: 'reset', matchId });
  }
  return Object.freeze({
    push, setContext, pump, reset, clear, skipReplay,
    highlightInAttesa(id) {
      const time=now();
      return queue.some(({event}) => event.highlight===id && time<event.expiresAt);
    },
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
