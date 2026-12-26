// Classificazione editoriale, non osservazione del gioco: usa solo i metadati
// della frase. Non legge il testo e non aggiunge fatti alle sue guardie.
const ALIASES = Object.freeze({
  'rigore:gol': 'goal:rigore',
  'replay:lontano:portiere:spostato': 'replay:lontano',
  'replay:tre:gol': 'replay:milestone',
  'replay:quattro:gol': 'replay:milestone',
  'replay:cinque:gol': 'replay:milestone',
  'replay:massimo': 'goal:massimo',
  'replay:parziale': 'goal:parziale',
  'pareggio:finale:gol': 'goal:pareggio',
  'vantaggio:finale:gol': 'goal:vantaggio',
  'inseguimento:finale': 'goal:riduce',
  'fallo:finale:stretto': 'fallo:semplice',
  'timeout:finale:stretto': 'timeout:finale',
});
const EVENTS = Object.freeze({
  equalizer: 'goal:pareggio', late_equalizer: 'goal:pareggio',
  lead_change: 'goal:vantaggio', deficit_reduced: 'goal:riduce',
  maximum_lead: 'goal:massimo', scoring_run: 'goal:parziale', lead_extended: 'goal:margine',
  penalty_goal: 'goal:rigore', shot_lob: 'shot:palombella', shot_beduina: 'shot:beduina',
  ordinary_foul: 'fallo:semplice', offensive_foul: 'fallo:attacco', exclusion: 'espulsione',
  second_personal_foul: 'secondo:personale', third_personal_foul: 'terzo:personale',
  penalty_awarded: 'rigore:assegnato', penalty_saved: 'rigore:parato',
  shootout_start: 'serie:inizio', shootout_goal: 'serie:gol',
  shootout_save: 'serie:parata', shootout_win: 'serie:vittoria',
  shot_clock_low: 'possesso:breve', period_start: 'tempo:inizio', period_end: 'tempo:fine',
  match_end: 'gara:fine', match_end_draw: 'gara:parita', sprint_won: 'scatto:preso',
  post: 'palo', crossbar: 'traversa',
});
const GESTURES = ['polso', 'torsione', 'beduina', 'sciarpa', 'colonnello', 'schizzo', 'rovesciata'];
const hasMilestone = facts => ['player_hat_trick', 'player_four_goals', 'player_five_goals'].some(fact => facts.has(fact));
const MEANINGFUL_PASS_FACTS = new Set([
  'pass.centerReception', 'pass.returnedOutside', 'pass.longConfirmed', 'pass.crossedWidth',
]);

// Una ricezione al perimetro o la semplice circolazione non costituiscono da
// sole un nuovo sviluppo. La guardia della frase deve documentare il dettaglio.
export function isMeaningfulPassPhrase(phrase) {
  return phrase?.event === 'pass' && Array.isArray(phrase.requiredFacts)
    && phrase.requiredFacts.some(fact => MEANINGFUL_PASS_FACTS.has(fact));
}

function normalizedGroup(group) {
  if (typeof group !== 'string' || !/^[a-z0-9_:-]{1,128}$/i.test(group)) return null;
  const normalized = group.toLowerCase().replace(/[_-]+/g, ':').replace(/:+/g, ':');
  return ALIASES[normalized] || normalized;
}
function goalTopic(facts) {
  if (hasMilestone(facts)) return 'replay:milestone';
  if (facts.has('score.wasTrailingBefore') && facts.has('score.isLevelAfter')) return 'goal:pareggio';
  if (facts.has('score.scoringTeamNotLeadingBefore') && facts.has('score.scoringTeamLeadingAfter')) return 'goal:vantaggio';
  if (facts.has('score.teamStillTrailingBySmallerMargin')) return 'goal:riduce';
  if (facts.has('history.currentMarginIsNewMaximumForTeam')) return 'goal:massimo';
  if (facts.has('history.consecutiveGoalsSameTeam')) return 'goal:parziale';
  if (facts.has('lead_extended')) return 'goal:margine';
  if (facts.has('shot.wasRegulationPenalty')) return 'goal:rigore';
  if (facts.has('shot.bounceObserved')) return 'goal:rimbalzo';
  if (facts.has('shot.leftHandedAtRelease')) return 'goal:sinistra';
  if (facts.has('power_play_goal')) return 'goal:superiorita';
  return 'goal:generico';
}
function technicalTopic(facts, prefix) {
  const gesture = GESTURES.find(name => facts.has(`shot.gesture.${name}`));
  if (gesture) return `${prefix}:${gesture}`;
  if (facts.has('shot.gestureIsBeduina')) return `${prefix}:beduina`;
  if (facts.has('shot.lobFlagAtRelease')) return `${prefix}:palombella`;
  if (facts.has('shot.actualCloseRangeOrigin')) return `${prefix}:ravvicinato`;
  // Per un tema composto distanza/posizione prevale la distanza, come nel
  // relativo gruppo editoriale; non si deducono cause del gol.
  if (facts.has('shot.distanceAtReleaseAboveConfiguredLongRangeThreshold')) return `${prefix}:lontano`;
  if (facts.has('shot.bounceObserved')) return `${prefix}:rimbalzo`;
  if (facts.has('shot.goalkeeperOutOfPositionAtRelease')) return `${prefix}:posizione`;
  if (facts.has('shot.goalkeeperTouchObserved')) return `${prefix}:tocco`;
  if (facts.has('shot.wasRegulationPenalty')) return `${prefix}:rigore`;
  if (prefix === 'shot' && facts.has('shot.leftHandedAtRelease')) return 'shot:mancino';
  if (prefix === 'shot' && facts.has('shot.rightHandedAtRelease')) return 'shot:destro';
  return null;
}

export function topicForPhrase(phrase) {
  if (!phrase || phrase.kind === 'player_name') return null;
  const explicit = normalizedGroup(phrase.semanticGroup);
  if (explicit) return explicit;
  const event = phrase.event;
  if (typeof event !== 'string' || !/^[a-z][a-z0-9_]*$/.test(event)) return null;
  const facts = new Set(Array.isArray(phrase.requiredFacts) ? phrase.requiredFacts : []);
  if (event === 'replay') {
    if (hasMilestone(facts)) return 'replay:milestone';
    if (facts.has('history.currentMarginIsNewMaximumForTeam')) return 'goal:massimo';
    if (facts.has('history.consecutiveGoalsSameTeam')) return 'goal:parziale';
    const technical = technicalTopic(facts, 'replay');
    if (technical) return technical;
    return facts.has('replay.confirmedGoalAction') && facts.has('goal.confirmed') ? 'replay:principio' : 'replay:generico';
  }
  if (event === 'goal') return goalTopic(facts);
  if (event === 'pass') {
    if (facts.has('pass.returnedOutside')) return 'pass:scarico';
    if (facts.has('pass.centerReception')) return 'pass:centro';
    if (facts.has('pass.crossedWidth')) return 'pass:cambio:lato';
    if (facts.has('pass.longConfirmed')) return 'pass:lungo';
    if (facts.has('pass.perimeterReception')) return 'pass:perimetro';
    return facts.has('pass.circulationEstablished') ? 'pass:circolazione' : 'pass:generico';
  }
  if (event === 'shot') return technicalTopic(facts, 'shot') || 'shot:generico';
  if (event === 'save') return facts.has('save.heldConfirmed') ? 'save:presa'
    : facts.has('save.actualReboundNotHeld') ? 'save:respinta' : 'save:generica';
  if (event === 'timeout') return facts.has('late_game') ? 'timeout:finale'
    : phrase.speaker === 'analyst' ? 'timeout:tecnico' : 'timeout:chiamato';
  return EVENTS[event] || event.replaceAll('_', ':');
}

export function topicCooldownFor(config, speaker) {
  const value = config?.topicCooldownMs;
  const interval = Number.isFinite(value) ? value : value && typeof value === 'object' ? value[speaker] ?? value.default : 0;
  return Number.isFinite(interval) ? Math.max(0, interval) : 0;
}

// Preferenza morbida: non rende falsa una frase e non esaurisce tutte le
// risposte. Se ogni tema è recente, torna al meno recente ancora compatibile.
export function preferFreshTopics(candidates, history, now, config) {
  const cooldown = topicCooldownFor(config, candidates[0]?.phrase.speaker);
  if (!cooldown || !candidates.length) return candidates;
  const lastUse = new Map();
  for (const call of history) {
    for (const item of call.parts ?? [call]) if (item.topic && Number.isFinite(item.time)) {
      lastUse.set(item.topic, Math.max(lastUse.get(item.topic) ?? -Infinity, item.time));
    }
  }
  const ranked = candidates.map(candidate => {
    const topic = topicForPhrase(candidate.phrase);
    return { candidate, last: topic ? lastUse.get(topic) ?? -Infinity : -Infinity };
  });
  const fresh = ranked.filter(item => now - item.last >= cooldown);
  if (fresh.length) return fresh.map(item => item.candidate);
  const oldest = Math.min(...ranked.map(item => item.last));
  return ranked.filter(item => item.last === oldest).map(item => item.candidate);
}
