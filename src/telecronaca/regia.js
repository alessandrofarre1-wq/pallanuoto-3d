import { finestraFalloMarcato, finestraScambioBreve } from './consegna-scambio.js';
import {EVENTO_PRESTAZIONE,prestazioneAttuale} from './prestazioni.js';
import {inZonaCentrale} from '../attesa-tribuna.js';

// Regole editoriali pure: nessun accesso al mondo, al DOM o al caso del gioco.
export const DEFAULT_CONFIG = Object.freeze({
  autoPump: true,
  phraseCooldownMs: 120000, familyCooldownMs: 10000, analystRatio: 0.3,
  minGapMs: 1200, analystGapMs: 3000, maxPerMinute: 12,
  defaultTtlMs: 3500, goalTtlMs: 9000, goalReplayGraceMs: 9000,
  queueLimit: 24, historyLimit: 256, debugLimit: 128, seed: 1,
});

// Una cesura breve fra registrazioni complete, già dotate delle proprie pause.
// Ogni domanda di studio identifica la sola registrazione che la completa.
export function rispostaAllaDomanda(clip) {
  if (clip?.phase === 'dossier' && clip.variant === 'domanda') return clip.scheda;
  if (clip?.phase === 'domandaArchivio') return clip.variant;
}
export function pausaFraIncisioni(prima, dopo) {
  // Il cognome e il gesto si legano. Due periodi compiuti, soprattutto
  // nell'analisi di un replay, si distinguono con un respiro più ampio.
  if (rispostaAllaDomanda(prima)) return 250;
  if (prima.phase === 'punteggio' && dopo.phase === 'punteggio') return 55;
  if (prima.kind === 'player_name' || dopo.kind === 'player_name') return 65;
  return prima.speaker === 'analyst' ? 220 : 145;
}
export function sanzioneConPocoTempo(event, context = event.context) {
  return ['exclusion', 'second_personal_foul', 'third_personal_foul', 'penalty_awarded'].includes(event.type)
    && context?.phase === 'live' && context.state === 'play'
    && Number.isFinite(context.shotClock) && context.shotClock > 0 && context.shotClock <= 7;
}

// Il tiro libero appartiene a chi lo ha ricevuto. Dopo la battuta, anche la
// stessa persona può riprendere la palla senza riaprire il vecchio fischio.
export function attendeLoStessoTiroLibero(event, context) {
  const prima = event.context?.ball, ora = context.ball;
  return event.type === 'ordinary_foul' && prima?.freeThrow && prima.holder?.identity != null
    && (context.state === 'stop' || context.state === 'play') && (context.phase === 'live' || context.phase === 'pause')
    && ora?.state === 'held' && ora.freeThrow && ora.holder?.identity === prima.holder.identity;
}

export function compositionWindowMs(event, context = event.context) {
  if (sanzioneConPocoTempo(event, context)) return 1400;
  if (event.type === 'shot' || event.type.startsWith('shot_') || event.alternativeTypes?.includes('shot')) return 2400;
  if (event.type === 'pass') return 3600;
  if (['replay', 'timeout', 'match_end', 'match_end_draw', EVENTO_PRESTAZIONE].includes(event.type)) return 6800;
  return 4500;
}

const GOALS = new Set([
  'goal', 'equalizer', 'late_equalizer', 'lead_change', 'lead_extended',
  'deficit_reduced', 'maximum_lead', 'scoring_run', 'comeback',
  'penalty_goal', 'shootout_goal', 'goal_beduina', 'goal_skip',
  'goal_assisted', 'goal_close_range', 'goal_deflected', 'goal_rebound',
  'goal_milestone_three', 'goal_milestone_four', 'goal_milestone_five',
]);
export const isGoalEvent = event => GOALS.has(event.type) || event.alternativeTypes?.includes('goal');

export function isShotRelease(event) {
  return event.type === 'shot' || event.alternativeTypes?.includes('shot');
}

export function rilascioInDiretta(event, settings) {
  return settings.rotateDecisiveCalls && !event.highlight && event.context?.phase === 'live' && isShotRelease(event);
}

// Si finisce la battuta breve già avviata. La soglia è più stretta di
// quella concessa dal player PCM per una frase ordinaria all’arrivo del gol.
export function codaDiRilascioIntera(durata, trascorso) {
  if (!(durata > 0 && durata <= 1050)) return false;
  const rimanente = durata - trascorso;
  // Sotto porta il contatto può arrivare prima di 180 ms. La parola già
  // partita può chiudersi entro mezzo secondo senza perdere l’esito.
  return trascorso >= 180 && rimanente <= 700 || durata <= 650 && trascorso >= 60 && rimanente <= 500;
}

const SHOT_OUTCOMES = new Set(['save', 'penalty_saved', 'shootout_save', 'post', 'crossbar', 'block', 'shot_wide']);
export const isShotOutcome = event => SHOT_OUTCOMES.has(event.type);

// Il rilancio appartiene già alla nuova azione. Una respinta in acqua
// non offre lo stesso tempo per spiegare l’intervento del portiere.
export function keeperAnalysisWindow(event, current) {
  const ritorno = event.type === 'pass' && event.facts?.includes('pass.returnedToKeeper');
  const parata = event.type === 'save' && event.facts?.includes('save.heldConfirmed');
  const keeper = ritorno ? event.subjectIds?.receiver : event.subjectIds?.goalkeeper;
  return (ritorno || parata) && !event.highlight && current.phase === 'live'
    && current.quietKeeperOutlet === true && current.ball?.state === 'held'
    && !!keeper && current.ball.holder?.identity === keeper;
}

// Momenti con un esito da capire subito: non devono restare dietro la
// descrizione di una ricezione. Nessuna inferenza dal testo pronunciato.
export const isUrgentEvent = event => isGoalEvent(event) || [event.type, ...(event.alternativeTypes || [])]
  .some(type => ['shot', 'shot_lob', 'shot_beduina', 'save', 'penalty_saved', 'shootout_save',
    'post', 'crossbar', 'block', 'exclusion', 'second_personal_foul', 'third_personal_foul',
    'penalty_awarded', 'match_end', 'match_end_draw', 'shootout_win'].includes(type));

export function priorityForEvent(event) {
  if (isGoalEvent(event)) return 100;
  if (Number.isFinite(event.priority)) return event.priority;
  if (event.type === 'penalty_awarded') return 85;
  if (event.type === 'exclusion' || event.type === 'third_personal_foul') return 75;
  if (event.type === 'save' || event.type === 'penalty_saved' || event.type === 'shootout_save') return 60;
  if (event.type === 'shot' || event.type.startsWith('shot_')) return 40;
  if (event.type === 'pass' && event.facts?.includes('pass.centerReception')) return 30;
  if (event.type === 'pass' || event.type === 'cross_pass' || event.type === 'center_entry') return 10;
  return 50;
}

export function immutableSnapshot(value, seen = new WeakMap()) {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);
  const copy = Array.isArray(value) ? [] : {};
  seen.set(value, copy);
  for (const [key, item] of Object.entries(value)) copy[key] = immutableSnapshot(item, seen);
  return Object.freeze(copy);
}

export function prepareEvent(event, context, now, config, sequence) {
  const time = Number.isFinite(event.time) ? event.time : now;
  let ttl = Number.isFinite(event.ttl) ? Math.max(0, event.ttl)
    : isGoalEvent(event) ? config.goalTtlMs : config.defaultTtlMs;
  // Un fischio ordinario non si racconta due secondi dopo la ripresa. Le
  // sanzioni gravi conservano la finestra per comunicare l'esito disciplinare.
  if (config.naturalEditorial && event.type === 'ordinary_foul') ttl = Math.min(ttl, 1200);
  return immutableSnapshot({
    ...event, id: String(event.id), time, ttl, expiresAt: time + ttl, sequence,
    priority: priorityForEvent(event), chainId: event.chainId ?? String(event.id),
    context: { ...context, ...event.context },
    facts: Array.isArray(event.facts) ? event.facts.filter(fact => typeof fact === 'string') : [],
    variables: event.variables || {}, roles: event.roles || {},
    alternativeTypes: Array.isArray(event.alternativeTypes) ? event.alternativeTypes.slice() : [],
  });
}

// Finale punto a punto (v1.68): nell'ultimo minuto in bilico la voce incalza. Le pause si accorciano rispetto alla frequenza scelta
// nelle Opzioni, così chi ha scelto «Discreta» sente comunque meno voce di chi ha scelto «Vivace».
export const RITMO_FINALE = Object.freeze({ pausa: 0.5, alMinuto: 1.4, passaggi: 0.45 });
export function regiaDelMomento(settings, context) {
  if (!settings.naturalEditorial || !context?.tightFinish) return settings;
  return { ...settings, minGapMs: settings.minGapMs * RITMO_FINALE.pausa,
    maxPerMinute: Math.round(settings.maxPerMinute * RITMO_FINALE.alMinuto),
    passCooldownMs: (settings.passCooldownMs ?? 6500) * RITMO_FINALE.passaggi,
    passFamilyCooldownMs: (settings.passFamilyCooldownMs ?? 5000) * RITMO_FINALE.passaggi,
    meaningfulPassCooldownMs: (settings.meaningfulPassCooldownMs ?? 3500) * RITMO_FINALE.passaggi };
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Azioni riviste a fine tempo (v1.59): il punteggio, la palla e il periodo di adesso non le smentiscono, perché i loro fatti sono
// fotografati. Una frase non partita vale solo per la sua azione; una già iniziata può finire finché durano gli highlights.
function staleHighlight(event, current, now, playing, continuing) {
  if (event.context?.matchId != null && current.matchId != null && event.context.matchId !== current.matchId) return 'stale-match';
  if (current.phase !== 'highlights') return 'stale-highlight';
  if (playing) return null;
  return !continuing && now >= event.expiresAt ? 'expired' : current.highlight?.id !== event.highlight ? 'stale-highlight' : null;
}
export function staleReason(event, current, now, config, { playing = false, analysis = false, continuing = false } = {}) {
  if(event.type===EVENTO_PRESTAZIONE&&!prestazioneAttuale(event,current,playing||continuing))return 'prestazione-superata';
  if (event.highlight) return staleHighlight(event, current, now, playing, continuing);
  // Il TTL limita l’avvio: una frase già iniziata può concludersi, salvo contesto
  // superato, pausa o interruzione prioritaria. Non si taglia una parola al TTL.
  // Alla giunzione la chiamata è già iniziata. Si ricontrollano comunque il
  // destinatario, il volo, l'azione rivista e tutti gli altri fatti attuali.
  if (!playing && !continuing && now >= event.expiresAt) return 'expired';
  const before = event.context || {};
  if (before.matchId != null && current.matchId != null && before.matchId !== current.matchId) return 'stale-match';
  if (before.score && current.score && !same(before.score, current.score)) return 'stale-score';
  if (before.shootout && current.shootout) {
    if (before.shootout.score && current.shootout.score && !same(before.shootout.score, current.shootout.score)) return 'stale-shootout-score';
    const previousAttempts = before.shootout.attempts?.length, currentAttempts = current.shootout.attempts?.length;
    if (Number.isInteger(previousAttempts) && Number.isInteger(currentAttempts) && previousAttempts !== currentAttempts) return 'stale-shootout-attempt';
  }
  if (before.period != null && current.period != null && before.period !== current.period) return 'stale-period';
  if (current.phase === 'menu') return 'menu';
  if (analysis && event.type === 'ordinary_foul' && event.facts?.includes('tactics.foulOnMarkedReceiver')
      && !finestraFalloMarcato(event,current)) return 'analysis-window-closed';
  if (!playing && !(analysis && finestraFalloMarcato(event,current)) && event.type === 'ordinary_foul' && before.ball?.freeThrow && before.ball.holder?.identity != null
      && !attendeLoStessoTiroLibero(event, current)) return 'tiro-libero-superato';
  if (event.type === 'replay') {
    const replayId = event.replayId ?? before.replay?.id;
    if (current.phase !== 'replay' || (replayId != null
        && (current.replay?.id !== replayId || current.replay?.phase !== 'replay'))) return 'stale-replay';
  }
  if (!playing && event.type === 'shot_clock_low' && (
    (current.state != null && current.state !== 'play')
    || (Number.isFinite(current.shotClock) && (current.shotClock <= 0 || current.shotClock > 5))
    || (current.ball?.state === 'flight' && current.ball.kind === 'shot')
  )) return 'stale-shot-clock';
  // B può derivare anche dal gol originale: la fine/sostituzione del filmato
  // chiude comunque l'analisi di quella catena, anche nella pausa di ripresa.
  if (analysis && isGoalEvent(event)) {
    if (playing && !['pause', 'replay'].includes(current.phase)) return 'analysis-window-closed';
    if (current.closedReplayChainId === event.chainId || (current.phase === 'replay'
        && Object.hasOwn(current, 'replayChainId') && current.replayChainId !== event.chainId)) return 'stale-replay';
  }
  if (continuing && event.type === 'pass' && (current.ball?.freeThrow || current.phase !== 'live'
      || current.state && current.state !== 'play')) return 'stale-pass';
  if (!playing && event.type === 'pass' && event.facts?.includes('pass.centerReception')) {
    const holder = current.ball?.holder, goalX = current.teams?.find(t => t.idx === holder?.team)?.goalX;
    if (current.phase !== 'live' || current.state && current.state !== 'play' || current.ball?.freeThrow
        || holder && Number.isFinite(goalX) && !inZonaCentrale(holder, goalX)) return 'stale-pass';
  }
  if (!playing && event.type === 'pass' && !event.commentaryAnalysis
      && before.ball?.holder?.identity && current.ball
      && before.ball.holder.identity !== current.ball.holder?.identity) return 'stale-pass';
  // Il TTL è soltanto un limite massimo: dopo presa/esito o un nuovo lancio
  // non si avvia più la descrizione del vecchio rilascio, anche a pari possesso.
  if (!playing && isShotRelease(event) && before.ball && current.ball) {
    const release = before.ball.shot, latest = current.ball.shot;
    // Acqua, palo e deviazioni aggiornano la revisione anche durante lo stesso volo.
    const changed = release?.releaseKey && latest?.releaseKey
      ? release.releaseKey !== latest.releaseKey : release?.revision !== latest?.revision;
    if (current.ball.state !== 'flight' || current.ball.kind !== 'shot' || changed) return 'stale-shot';
  }
  if (analysis && event.type === 'pass' && event.facts?.some(f => f.startsWith('tactics.'))
      && (current.phase !== 'live' || current.state !== 'play' || current.ball?.freeThrow
        || current.ball?.state === 'flight' && current.ball.kind === 'shot')) return 'analysis-window-closed';
  if (analysis && before.phase === 'live' && (event.type === 'save' || event.type === 'pass' && event.facts?.includes('pass.returnedToKeeper'))
      && !keeperAnalysisWindow(event, current)) {
    return 'analysis-window-closed';
  }
  if (isGoalEvent(event)) {
    if (current.phase === 'replay' && now - event.time >= config.goalReplayGraceMs) return 'stale-goal-replay';
    return null;
  }
  if (event.priority < 75 && before.possession != null && current.possession != null
      && !same(before.possession, current.possession)) return 'stale-possession';
  if (before.phase === 'live' && ['replay', 'ended', 'highlights'].includes(current.phase)) return 'stale-phase';
  return null;
}

export function analystAllowed(event, context, history) {
  if (context.phase === 'live') {
    const tranquillo = event.type === 'pass' && (context.quietAnalysisAllowed === true
      || (event.facts?.some(f=>f.startsWith('tactics.')) || event.facts?.includes('pass.directReturnToSender')
         || event.facts?.includes('pass.crossedWidth')) && finestraScambioBreve(context))
      || keeperAnalysisWindow(event, context) || finestraFalloMarcato(event,context);
    if (!tranquillo) return false;
    const ultimaA = history.findLast(item => item.speaker === 'play_by_play');
    return ultimaA?.eventId === event.id;
  }
  if (!['pause', 'replay'].includes(context.phase)) return false;
  return history.some(item => item.speaker === 'play_by_play'
    && (item.eventId === event.id || item.chainId === event.chainId));
}

export function speechDelay(speaker, now, history, config, priority = 0, lastFinishedAt = null) {
  if (!history.length || priority >= 85) return null;
  const last = history.at(-1);
  const gap = speaker === 'analyst' ? config.analystGapMs
    : priority >= 40 && Number.isFinite(config.urgentGapMs) ? Math.min(config.minGapMs, config.urgentGapMs) : config.minGapMs;
  if (now - Math.max(last.time, lastFinishedAt ?? last.time) < gap) return 'silence-gap';
  const recent = history.filter(item => now - item.time < 60000);
  if (config.maxPerMinute > 0 && recent.length >= config.maxPerMinute) return 'frequency-limit';
  return null;
}
