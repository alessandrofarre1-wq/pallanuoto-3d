import { SVILUPPI_PASSAGGIO, SVILUPPI_TIRO } from './filo-azione.js';

// Classificazione editoriale, non osservazione del gioco: usa solo i metadati
// della frase. Non legge il testo e non aggiunge fatti alle sue guardie.
const ALIASES = Object.freeze({
  'ordinary:foul:semplice': 'fallo:semplice',
  'offensive:foul:possesso': 'fallo:attacco',
  'center:steal:boa': 'recupero:boa',
  'interception:anticipo': 'recupero:intercetto',
  'block:muro': 'difesa:muro',
  'corner:awarded:angolo': 'ripresa:angolo',
  'crossbar:traversa': 'crossbar:legno',
  'post:palo': 'post:legno',
  'shot:clock:violation:tempo': 'possesso:scaduto',
  'third:personal:foul:terzo': 'sanzione:terzo',
  'shootout:save:parata': 'rigori:parato',
  'shootout:missed:fuori': 'rigori:mancato',
  'equalizer:rimonta': 'goal:rimonta',
  'lead:change:sorpasso': 'goal:sorpasso',
  'penalty:saved:trattenuta': 'penalty:saved:presa',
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
const ritorniERilanci = new Set(['pass.directReturnToSender', 'pass.goalkeeperOutlet', 'pass.returnedByCenterForward']);
export const ritornoORilancioVerificato = fatti => fatti?.some(f => ritorniERilanci.has(f)) ?? false;
export function descriveRitornoORilancio(phrase) {
  return phrase.event === 'pass' && ritornoORilancioVerificato(phrase.requiredFacts);
}
// Queste letture riguardano eventi ricorrenti. La loro specificità non
// giustifica quattro identiche enunciazioni mentre altre letture sono inedite.
const fattiRicorrenti = new Set([...ritorniERilanci, ...SVILUPPI_PASSAGGIO, 'pass.gainsDepth', 'pass.goesBack', 'pass.diagonal',
  'pass.receiverDoubleMarked', 'pass.receiverCloselyMarked', 'pass.receiverInSpace', 'pass.shortConfirmed',
  'pass.attackingHalf', 'pass.defensiveHalf', 'pass.attackingExtraMan', 'pass.doubleCenter']);
export const letturaDiPassaggioRicorrente = p => p.event === 'pass' && p.requiredFacts?.some(f => fattiRicorrenti.has(f));
const MEANINGFUL_PASS_FACTS = new Set([
  ...SVILUPPI_PASSAGGIO,
  'pass.centerReception', 'pass.returnedOutside', 'pass.longConfirmed', 'pass.crossedWidth', ...ritorniERilanci,
  'pass.receiverDoubleMarked', 'pass.receiverCloselyMarked', 'pass.receiverInSpace', 'pass.returnedToKeeper',
  'pass.attackingExtraMan', 'pass.shortHanded', 'pass.doubleCenter', 'pass.fiveAgainstFive',
  'pass.gainsDepth', 'pass.goesBack', 'pass.diagonal', 'pass.latePossession',
]);

// Una ricezione al perimetro o la semplice circolazione non costituiscono da
// sole un nuovo sviluppo. La guardia della frase deve documentare il dettaglio.
export function isMeaningfulPassPhrase(phrase) {
  return phrase?.event === 'pass' && Array.isArray(phrase.requiredFacts)
    && phrase.requiredFacts.some(fact => MEANINGFUL_PASS_FACTS.has(fact));
}

const sviluppoTiro = new Set(['shot.immediateAfterCenterFeed', 'shot.immediateAfterCrossPoolPass',
  'shot.secondChanceAfterSave', 'shot.secondChanceAfterPost', 'shot.secondChanceAfterCrossbar']);
const gestoDistintivo = new Set(['shot.firstTimeAtRelease', 'shot.gesture.tapin', 'shot.gesture.beduina', 'shot.gestureIsBeduina', 'shot.gesture.sciarpa',
  'shot.gesture.rovesciata', 'shot.gesture.schizzo', 'shot.gesture.colonnello', 'shot.lobFlagAtRelease']);

// In volo c’è spesso tempo per una sola battuta. Il dettaglio deve essere
// garantito dalla frase stessa, non soltanto presente nello stato della vasca.
export function prioritaRaccontoTiro(phrase) {
  if (!['shot', 'shot_beduina', 'shot_lob'].includes(phrase.event) || phrase.speaker !== 'play_by_play') return 0;
  const facts = phrase.requiredFacts || [];
  if (facts.some(f => SVILUPPI_TIRO.includes(f) && f !== 'shot.afterThreePlayers')) return 4;
  if (facts.some(f => sviluppoTiro.has(f))) return 3;
  if (facts.some(f => gestoDistintivo.has(f))) return 2;
  return facts.includes('shot.attackingNumericalAdvantage') || facts.includes('shot.afterThreePlayers') ? 1 : 0;
}

// Sotto il secondo si sente il gesto anche quando la palla impiega appena
// tre decimi ad arrivare. Manteniamo il rilievo della beduina o ribattuta
// se le sole letture brevissime sono generiche.
export function apertureDiTiroRapide(frasi, durata) {
  const brevi = frasi.filter(p => durata(p) <= 1050);
  const rilievo = gruppo => Math.max(...gruppo.map(prioritaRaccontoTiro));
  return brevi.length && rilievo(brevi) >= rilievo(frasi) ? brevi : frasi;
}

// A esito acquisito cambia la notizia: una rimonta completata o una rete nel
// finale può contare più del gesto. Il replay ha una sua scelta di argomenti.
export function prioritaRaccontoEsito(phrase) {
  const f = phrase.requiredFacts || [];
  if (phrase.speaker !== 'play_by_play' || phrase.event === 'replay') return 0;
  if (phrase.event === 'offensive_foul' && f.some(x => ['foul.illegalScreen', 'foul.insideTwoMetres',
    'foul.attackPush', 'foul.stoppedArm', 'foul.swamIntoDefender'].includes(x))) return 2;
  if (phrase.event === 'ordinary_foul' && f.some(x => ['foul.atTwoMetres', 'foul.insideSix', 'foul.outsideSix', 'foul.wideLane'].includes(x))) return 1;
  if (['exclusion', 'second_personal_foul', 'third_personal_foul'].includes(phrase.event)) {
    if (f.includes('sanction.twoExtraPlayers')) return 3;
    if (f.some(x => ['sanction.atCenter', 'sanction.onFastBreak', 'sanction.firstPowerPlay', 'sanction.secondPowerPlay',
      'sanction.thirdPowerPlay', 'sanction.sixAgainstFive'].includes(x))) return 2;
  }
  if (phrase.event === 'player_returned') {
    if (f.includes('reentry.powerPlayExpiredScoreless') || f.includes('reentry.powerPlayLostPossession')) return 2;
    if (f.includes('reentry.backToEven') || f.includes('reentry.backToFullStrength')) return 1;
  }
  if (f.includes('goal.confirmed')) {
    if (f.includes('shot.wasRegulationPenalty') && phrase.event === 'penalty_goal') return 6;
    if (f.includes('score.leadReversed') || f.includes('score.levelAfterMultiGoalDeficit')) return 5;
    if (f.includes('late_game') && f.includes('period.isFinalRegulation')) return 4;
    if (f.some(x => ['player_hat_trick', 'player_four_goals', 'player_five_goals'].includes(x))) return 3;
    if (f.includes('history.runCountVerified') && f.includes('three_goal_run')) return 2;
  } else if (phrase.event !== 'save') return 0;
  if (f.some(x => sviluppoTiro.has(x))) return 2;
  if (f.includes('shot.attackingNumericalAdvantage') || f.includes('power_play_goal')) return 1;
  return 0;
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
  if (phrase.event === 'pass' && phrase.speaker === 'play_by_play') {
    const scambio = phrase.requiredFacts?.find(f => SVILUPPI_PASSAGGIO.includes(f));
    if (scambio) return 'pass:scambio:' + scambio.slice('pass.chain'.length).toLowerCase();
  }
  if (phrase.event === 'shot' && phrase.speaker === 'play_by_play') {
    const scambio = phrase.requiredFacts?.find(f => SVILUPPI_TIRO.includes(f));
    if (scambio) return 'shot:scambio:' + scambio.slice('shot.after'.length).toLowerCase();
  }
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
    if (facts.has('pass.returnedOutside') || facts.has('pass.returnedByCenterForward')) return 'pass:scarico';
    if (facts.has('pass.directReturnToSender')) return 'pass:uno:due';
    if (facts.has('pass.goalkeeperOutlet')) return 'pass:rilancio';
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

// Il generico giro fra tre calottine capita quasi in ogni possesso. Lascia
// spazio ai cognomi e alle letture della singola ricezione dopo averlo detto.
export function lettureDiScambio(candidati, storia, ora) {
  const chiave = c => topicForPhrase(c.phrase);
  const recenti = new Map();
  for (const voce of storia) for (const parte of voce.parts || [voce]) {
    if (parte.topic?.startsWith('pass:scambio:')) recenti.set(parte.topic, parte.time);
  }
  const disponibili = candidati.filter(c => {
    const tema = chiave(c);
    if (!tema?.startsWith('pass:scambio:')) return false;
    const attesa = c.phrase.requiredFacts.includes('pass.chainThreePlayers') ? 60000 : 25000;
    return ora - (recenti.get(tema) ?? -Infinity) >= attesa;
  });
  const precise = disponibili.filter(c => !c.phrase.requiredFacts.includes('pass.chainThreePlayers'));
  return precise.length ? precise : disponibili;
}
