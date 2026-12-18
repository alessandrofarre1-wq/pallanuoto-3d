#!/usr/bin/env node
/** Audit deterministico del corpus v0.15: legge i dati, non li esegue né modifica. */
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(ROOT, 'dati-sorgente/telecronaca/waterpolo7_telecronaca_v015.json');
const EXPECTED_SHA = 'bdf4519542bde9bbb6a0d415e74db9323c7855a238e2d27728a66fcf3f7944f3';
const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('Uso: node strumenti/audit-telecronaca.mjs [--out cartella]\nScrive audit-database.json, audit-database.md ed eligibilita-v015.json; nessun audio/rete/dipendenza.');
  process.exit(0);
}
let out = path.join(ROOT, 'docs/telecronaca');
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--out' && args[i + 1]) out = path.resolve(args[++i]);
  else if (args[i].startsWith('--out=')) out = path.resolve(args[i].slice(6));
  else throw new Error(`Argomento non riconosciuto o incompleto: ${args[i]}`);
}
if (out === path.dirname(SOURCE)) throw new Error('La cartella di uscita non può essere la cartella dei dati originali.');
const bytes = await readFile(SOURCE);
const sha = createHash('sha256').update(bytes).digest('hex');
if (sha !== EXPECTED_SHA) throw new Error(`Originale inatteso: SHA256 ${sha}; nessun rapporto scritto.`);
const db = JSON.parse(bytes.toString('utf8'));
const entries = db.entries;
if (entries.length !== 798) throw new Error(`Attese 798 frasi, trovate ${entries.length}`);
if (new Set(entries.map(e => e.id)).size !== entries.length) throw new Error('ID duplicati: audit interrotto.');

const uniq = xs => [...new Set(xs)];
const round = n => Math.round(n * 100) / 100;
const count = xs => xs.reduce((a, x) => (a[x] = (a[x] || 0) + 1, a), {});
const eventRules = {};
function rules(events, availability, facts, references, note = '') {
  for (const event of events.split(' ')) {
    if (eventRules[event]) throw new Error(`Regola duplicata: ${event}`);
    eventRules[event] = { availability, requiredFacts: facts.split('|'), references: references.split('|'), note };
  }
}

// Contratti sul commit 3cb4bee (v1.00), usati per riprodurre il catalogo v1.01.
// Per il supporto introdotto in v1.35 a goal_under_arm e shot_timing_disruption, vedi docs/regole/telecronaca.md.
rules('match_start', 'derived', 'period.isFirst|sprint.firstPossessionResolved', 'src/regole.js:119|src/regole.js:150', 'Attendere il primo possesso, non il solo avvio del gioco.');
rules('sprint_won', 'derived', 'sprint.possessionWinnerConfirmed|period.openingSprint', 'src/regole.js:150');
rules('pass', 'derived', 'pass.receptionConfirmed|pass.sameSequenceIdentity', 'src/tiri.js:337|src/regole.js:135', 'Non confondere lancio, destinatario previsto e presa riuscita.');
rules('cross_pass', 'derived', 'pass.receptionConfirmed|pass.oppositeSideAtReleaseAndReception', 'src/tiri.js:337|src/regole.js:135');
rules('perimeter_rotation', 'derived', 'possession.sameTeam|passes.multipleCompletedOnPerimeter', 'src/tiri.js:337|src/regole.js:135');
rules('feint', 'derived', 'feint.actualArmMovement|ball.notReleasedAtFeint', 'src/finte.js:1');
rules('multiple_feints', 'derived', 'feint.atLeastTwoInSamePossession|ball.notReleasedBetweenFeints', 'src/finte.js:1');
rules('center_entry', 'derived', 'pass.actualRelease|pass.targetIsAttackingCenter|pass.targetInCenterArea', 'src/tiri.js:337|src/centroboa.js:1');
rules('center_position', 'derived', 'center.actualPositionAndMarkerSnapshot', 'src/centroboa.js:1|src/lotta.js:1');
rules('center_denied', 'derived', 'center.passLineActuallyDenied|defense.actualCoverageSnapshot', 'src/centroboa.js:1|src/difesa-cambi.js:1');
rules('pressing zone_defense', 'derived', 'defense.actualPositionsMatchAnnouncedShape', 'src/ia.js:1|src/difesa-cambi.js:1', 'Il preset selezionato non prova da solo il comportamento di tutti i corpi.');
rules('steal', 'direct', 'possession.defensiveRecoveryConfirmed|recovery.playerAndTeamVerified', 'src/fisica.js:403|src/regole.js:541|src/lotta.js:106');
rules('turnover', 'direct', 'possession.teamChanged|turnover.notGoalRestart', 'src/regole.js:135|src/statistiche.js:63');
rules('offensive_foul', 'direct', 'foul.offensiveConfirmed|possession.awardedToOpponent', 'src/regole.js:362|src/regole.js:371|src/lotta.js:137');
rules('counterattack', 'derived', 'possession.recentlyChanged|attack.actualTransition', 'src/statistiche.js:18|src/statistiche.js:90');
rules('shot', 'derived', 'shot.actualRelease|shot.shooterSnapshot', 'src/tiri.js:402|src/tiri.js:465', 'Il caricamento o la pressione del pulsante non sono ancora un tiro.');
rules('shot_first_time', 'derived', 'shot.actualRelease|shot.gestureIsFirstTime', 'src/tiri.js:1');
rules('shot_cross', 'derived', 'shot.actualRelease|shot.originAndTargetOnOppositeSides|shot.targetSnapshotAtRelease', 'src/tiri.js:465', 'Non inferire incrocio da gol, parata o ball.crossZ da solo senza posizione iniziale.');
rules('shot_under_pressure', 'derived', 'shot.actualRelease|shot.nearDefenderAtRelease', 'src/tiri.js:402|src/statistiche.js:12');
rules('shot_blocked', 'direct', 'shot.defenderContactConfirmed|contact.playerIsOutfieldDefender', 'src/fisica.js:323', 'Non ogni notifica parata è di un portiere; il muro non prova esito finale senza gol.');
rules('save', 'direct', 'shot.goalkeeperContactConfirmed|contact.playerIsGoalkeeper', 'src/fisica.js:299|src/fisica.js:307', 'Distinguere presa definitiva e respinta: un tocco può essere seguito da gol.');
rules('post crossbar', 'direct', 'shot.actualGoalFrameContact|contact.correctGoalFramePart', 'src/fisica.js:354', 'Il contatto con un legno può precedere una rete.');
rules('shot_wide', 'derived', 'shot.finalOutcomeResolved|shot.finalOutcomeOutsideGoalFrame', 'src/fisica.js:1');
rules('goal', 'direct', 'goal.confirmed|goal.correctScoringTeamAndScorer', 'src/regole.js:425');
rules('goal_tap_in', 'derived', 'goal.confirmed|goal.actualCloseRangeTouchFinish|goal.sequenceIdentityPreserved', 'src/regole.js:425|src/tiri.js:1');
rules('goal_assisted', 'derived', 'goal.confirmed|pass.completedBeforeGoal|assist.identityAndSequenceVerified', 'src/regole.js:425|src/statistiche.js:48');
rules('exclusion', 'direct', 'sanction.exclusionConfirmed|sanction.playerIdentityConfirmed', 'src/regole.js:450');
rules('exclusion_off_ball', 'derived', 'sanction.exclusionConfirmed|sanction.offBallCauseVerified', 'src/regole.js:450');
rules('power_play', 'derived', 'possession.attackingTeamVerified|players.activeOutfieldAttackersExactlyOneMoreThanDefenders', 'src/regole.js:450|src/uomo-in-piu.js:1', 'Contare in acqua, esclusi i portieri; non basta una notifica di espulsione.');
rules('double_exclusion', 'derived', 'sanctions.twoExclusionsInSameSequence|players.exactCountsAndTeamsVerified', 'src/regole.js:450', 'Categoria ambigua: 040/280/281 due espulsi nella stessa squadra; 110–112 uno per parte.');
rules('power_play_goal', 'derived', 'goal.confirmed|goal.attackingNumericalAdvantageAtShot', 'src/statistiche.js:48');
rules('power_play_failed', 'derived', 'powerPlay.sequenceCompleted|powerPlay.noGoalInCompletedSequence', 'src/statistiche.js:54|src/statistiche.js:63', 'Il semplice tiro non chiude necessariamente una superiorità; 430 riguarda invece una difficoltà durante la sequenza.');
rules('penalty_awarded', 'direct', 'penalty.officiallyAwarded|penalty.attackingTeamAndVictimVerified', 'src/regole.js:224', 'Non emettere su proposta di rigore differito ancora revocabile.');
rules('penalty_goal', 'derived', 'goal.confirmed|shot.wasRegulationPenalty', 'src/regole.js:425|src/statistiche.js:51');
rules('penalty_saved', 'derived', 'shot.wasRegulationPenalty|shot.goalkeeperContactConfirmed|shot.finalOutcomeNoGoal', 'src/fisica.js:299|src/fisica.js:307');
rules('shot_clock_low', 'derived', 'game.livePlay|shotClock.positiveAndBelowConfiguredThreshold', 'src/stato.js:19|src/partita.js:270');
rules('shot_clock_expired', 'direct', 'shotClock.violationConfirmed', 'src/partita.js:270');
rules('period_end', 'direct', 'period.endConfirmedAfterPendingShotOrPenalty', 'src/partita.js:277');
rules('period_start', 'direct', 'period.newPeriodStarted|period.actualNumber', 'src/partita.js:129');
rules('halftime', 'derived', 'period.secondEnded|match.notEnded', 'src/partita.js:283');
rules('lead_extended', 'derived', 'goal.confirmed|score.sameTeamLedBeforeAndAfter|score.marginIncreased', 'src/regole.js:425|src/stato.js:19');
rules('comeback', 'derived', 'score.previousDeficitVerified|score.deficitReducedByConfirmedGoal', 'src/regole.js:425', 'Non tutte le riduzioni dello svantaggio sono pareggi o grandi rimonte.');
rules('equalizer', 'derived', 'goal.confirmed|score.wasTrailingBefore|score.isLevelAfter', 'src/regole.js:425');
rules('equalizer_chance', 'derived', 'score.attackingTeamTrailingByOne|possession.attackingTeamVerified', 'src/stato.js:19');
rules('lead_change', 'derived', 'goal.confirmed|score.scoringTeamNotLeadingBefore|score.scoringTeamLeadingAfter', 'src/regole.js:425');
rules('scoring_run', 'derived', 'history.consecutiveGoalsSameTeam|history.runCountVerified', 'src/regole.js:425|src/statistiche.js:48', 'Serve memoria della sequenza; non è il solo margine.');
rules('close_finish', 'derived', 'period.isFinalRegulation|clock.belowConfiguredLateThreshold|score.closeEnoughToContest', 'src/stato.js:19');
rules('match_end', 'direct', 'match.finalResultConfirmed|match.winnerKnownWhenTextRequiresWinner', 'src/menu.js:1|src/tornei.js:282');
rules('match_end_draw', 'derived', 'match.regulationEnded|score.isLevel|match.drawOrRegulationScopeExplicit', 'src/rigoriFinali.js:1|src/tornei.js:282', 'Nei tornei il pareggio dei regolamentari può essere seguito dai rigori: non annunciare fine definitiva.');
rules('substitution', 'direct', 'substitution.actualEntryConfirmed|substitution.playerAndTeamVerified', 'src/panchina.js:88');
rules('timeout', 'direct', 'timeout.officiallyStarted|timeout.requestingTeamVerified', 'src/regole.js:376');
rules('replay', 'direct', 'replay.actualPlaybackActive', 'src/replay.js:1', 'Il replay attuale riguarda i gol, non un qualsiasi episodio.');
rules('shot_beduina', 'derived', 'shot.actualRelease|shot.gestureIsBeduina', 'src/tiri.js:1|src/centroboa.js:1');
rules('goal_beduina', 'derived', 'goal.confirmed|shot.gestureIsBeduina|goal.sequenceIdentityPreserved', 'src/tiri.js:1|src/regole.js:425');
rules('counterattack_two_vs_two counterattack_two_vs_one counterattack_one_vs_zero', 'derived', 'attack.actualTransition|players.exactLocalOutfieldAttackerDefenderCounts|players.goalkeeperExcludedFromCount', 'src/statistiche.js:18', 'Il booleano vantaggioNumerico non prova da solo 2 contro 1, 2 contro 2 o 1 contro 0.');
rules('double_marking', 'derived', 'defense.twoDefendersActuallyPressuringSameCarrier', 'src/difesa-cambi.js:1|src/lotta.js:1');
rules('defensive_rotation', 'derived', 'defense.actualAssignmentChangeObserved', 'src/difesa-cambi.js:1');
rules('save_two_hands', 'unsupported', 'shot.goalkeeperContactConfirmed|goalkeeper.contactWithBothHandsVerified', 'src/parata-portiere.js:1', 'Un risultato parata non certifica entrambe le mani; il contatto attuale non esporta questo fatto alla cronaca.');
rules('shot_lob', 'derived', 'shot.actualRelease|shot.lobFlagAtRelease', 'src/tiri.js:465');
rules('shot_skip', 'derived', 'shot.actualRelease|shot.actualWaterBounceObserved', 'src/tiri.js:465|src/palla.js:1', 'Un gesto schizzo o un tiro basso non prova un rimbalzo fisico effettivo.');
rules('goal_skip', 'derived', 'goal.confirmed|shot.actualWaterBounceObserved|goal.sequenceIdentityPreserved', 'src/palla.js:1|src/regole.js:425');
rules('post_inside_goal', 'derived', 'goal.confirmed|shot.previousInnerPostContact|goal.sequenceIdentityPreserved', 'src/fisica.js:354|src/regole.js:425');
rules('double_center', 'derived', 'attack.twoActualInternalReferencesNearGoal', 'src/chiamate-attacco.js:1|src/centroboa.js:1');
rules('center_pushed_out', 'derived', 'center.positionMovedAwayFromGoal|center.changeCausedByMarker', 'src/lotta.js:1');
rules('timeout_stop_run', 'derived', 'timeout.officiallyStarted|history.opponentScoringRunBeforeTimeout', 'src/regole.js:376');
rules('five_vs_five five_vs_four double_power_play', 'derived', 'players.exactActiveOutfieldCountsMatchText|players.goalkeepersExcludedFromCount|possession.attackingTeamVerified', 'src/regole.js:450|src/stato.js:1');
rules('lead_management', 'derived', 'score.teamLeading|clock.lateEnoughToManage|possession.sameTeam|tactic.timeManagementCompatibleWithShotClock', 'src/stato.js:19', 'Non suggerire di conservare oltre la scadenza del possesso o quando serve segnare.');
rules('tournament_win', 'derived', 'tournament.finalCompleted|tournament.winnerConfirmed', 'src/tornei.js:282');
rules('power_play_post_movement', 'derived', 'attack.numericalAdvantage|attack.actualPostPlayersMovement', 'src/uomo-in-piu.js:1');
rules('shootout_start', 'direct', 'shootout.seriesActuallyStarted|score.regulationWasLevel', 'src/regole.js:305');
rules('shootout_turn', 'direct', 'shootout.currentTurnPrepared|shootout.currentTakerAndGoalkeeperVerified', 'src/regole.js:314');
rules('shootout_goal', 'direct', 'shootout.currentAttemptResolvedAsGoal', 'src/regole.js:336|src/rigoriFinali.js:1');
rules('shootout_save', 'derived', 'shootout.currentAttemptResolvedAsNoGoal|shootout.goalkeeperSaveConfirmed', 'src/regole.js:336', 'Rigore non trasformato comprende fuori, palo, tempo o controfallo; non equivale a parata.');
rules('shootout_match_point', 'derived', 'shootout.nextGoalWouldMathematicallyEndSeries', 'src/rigoriFinali.js:1');
rules('shootout_survival', 'derived', 'shootout.lastAttemptResolvedAsGoal|shootout.missWouldHaveEndedSeries|shootout.seriesStillOpen', 'src/rigoriFinali.js:1');
rules('shootout_win', 'direct', 'shootout.seriesTerminated|shootout.winnerVerified', 'src/rigoriFinali.js:1');
rules('defense_switch_zone_m', 'derived', 'defense.previousShapeKnown|defense.newActualShapeIsZoneM', 'src/difesa-cambi.js:1|src/ia.js:1');
rules('defense_switch_pressing', 'derived', 'defense.previousShapeKnown|defense.newActualShapeIsPressing', 'src/difesa-cambi.js:1|src/ia.js:1');
rules('center_pass_late', 'derived', 'pass.targetIsAttackingCenter|pass.arrivalAfterActualOpenWindow', 'src/centroboa.js:1');
rules('last_possession', 'derived', 'period.isFinalRegulation|clock.remainingVerified|possession.currentTeamKnown', 'src/stato.js:19', 'Pochi secondi non provano che sia davvero l’ultimo possesso: può esserci una palla persa e un altro attacco.');
rules('goal_rebound', 'derived', 'goal.confirmed|shot.previousSavedShotSameSequence|shot.actualSecondAttempt', 'src/fisica.js:307|src/regole.js:425');
rules('goal_deflected', 'derived', 'goal.confirmed|shot.actualDeflectionObserved|goal.sequenceIdentityPreserved', 'src/deviazione-tiro.js:1|src/regole.js:425');
rules('save_streak', 'derived', 'history.multipleGoalkeeperSavesVerified|history.correctGoalkeeperIdentity', 'src/statistiche.js:53', 'Le statistiche correnti sono principalmente per squadra: contatore del singolo richiede raccolta dedicata.');
rules('goal_close_range', 'derived', 'goal.confirmed|shot.actualCloseRangeOrigin', 'src/tiri.js:465|src/regole.js:425');
rules('challenge_requested challenge_review challenge_goal_overturned_penalty challenge_clock_restore', 'unsupported', 'challenge.explicitOfficialEvent|challenge.actualDecisionAndClockSnapshot', 'src/regole.js:1', 'Nessun sistema challenge/VAR nel gioco corrente; non confondere replay del gol e revisione arbitrale.');
rules('center_turn_penalty', 'derived', 'penalty.officiallyAwarded|center.actualTurnBeforeFoul|penalty.causeLinkedToSameCenterSequence', 'src/regole.js:216|src/centroboa.js:1');
rules('goal_under_arm', 'unsupported', 'goal.confirmed|trajectory.ballPassedBelowActualGoalkeeperArm', 'src/parata-portiere.js:1', 'Nessun fatto di passaggio sotto il braccio esportato; non dedurre dall’altezza generica del gol.');
rules('third_personal_foul', 'derived', 'sanction.personalFoulCountBecameThree|sanction.playerPermanentlyOut', 'src/regole.js:451|src/panchina.js:1');
rules('power_play_efficiency', 'derived', 'stats.powerPlayGoalsAndAttemptsKnown|stats.sameCountingDefinition|stats.sampleThresholdSatisfied', 'src/statistiche.js:8|src/statistiche.js:48|src/statistiche.js:54', 'Nel motore superiorita cresce sulle espulsioni: denominatore non coincide sempre con sequenze complete distinte.');
rules('goal_sharp_angle', 'derived', 'goal.confirmed|shot.actualSharpAngleOriginAndTarget', 'src/tiri.js:465|src/regole.js:425');
rules('goal_milestone_three goal_milestone_four goal_milestone_five', 'derived', 'goal.confirmed|stats.scorerCurrentMatchGoalsExactlyRequiredMilestone', 'src/regole.js:425|src/panchina.js:1');
rules('tournament_advancement', 'derived', 'tournament.actualSemifinalQualificationConfirmed', 'src/tornei.js:282');
rules('diagonal_drive_denied', 'derived', 'attack.actualDiagonalCut|defense.actualDenialOfSameCut', 'src/entrate.js:1|src/difesa-cambi.js:1');
rules('ball_control_recovered', 'derived', 'ball.controlLostThenRecoveredBySamePlayer|shot.actualReleaseAfterRecovery', 'src/regole.js:135|src/tiri.js:402');
rules('counterattack_trailer', 'derived', 'attack.actualTransition|attack.actualTrailingSupportPlayerArrived', 'src/controfuga.js:1');
rules('goal_through_multiple_defenders', 'derived', 'goal.confirmed|shot.actualDefenderCountAndPositionsAtRelease', 'src/tiri.js:465');
rules('goal_through_block', 'derived', 'goal.confirmed|shot.actualBlockAttempt|trajectory.passedThroughBlockVerified', 'src/fisica.js:323|src/regole.js:425');
rules('power_play_formation_3_3', 'derived', 'attack.numericalAdvantage|attack.actualFormationThreePlusThree', 'src/uomo-in-piu.js:1|src/schemi.js:1');
rules('goal_screened_release', 'unsupported', 'goal.confirmed|goalkeeper.actualOcclusionAtRelease|goalkeeper.reactionTimingObserved', 'src/decisione-parata.js:1', 'Il punteggio non certifica visuale coperta o nessuna reazione; manca un fatto pronto per la cronaca.');
rules('save_sequence', 'derived', 'history.twoDistinctShotsSavedInSameSequence|history.sameGoalkeeper', 'src/fisica.js:299|src/fisica.js:307');
rules('first_even_strength_goal_conceded', 'derived', 'goal.confirmed|players.evenStrengthAtShot|history.noPreviousEvenStrengthGoalConceded', 'src/statistiche.js:48');
rules('sprint_tied contested_ball', 'unsupported', 'sprint.officialTieConfirmed|referee.actualNeutralThrowRestart', 'src/regole.js:119', 'La contesa/ rimessa neutrale dopo sprint pari non è un evento esplicito corrente.');
rules('substitution_after_possession', 'derived', 'substitution.actualEntryConfirmed|possession.justWonBeforeSubstitution', 'src/panchina.js:88|src/regole.js:135');
rules('shot_after_ordinary_foul', 'derived', 'shot.actualRelease|foul.ordinaryFreeThrowBeforeShot|shot.directShotLegalityConfirmed|ball.noAutobattutaRestriction', 'src/regole.js:28|src/tiri.js:1', 'Fuori 6 m non basta: dopo autobattuta il tiro diretto resta vietato fino al tocco di un compagno.');
rules('counterattack_penalty', 'derived', 'penalty.officiallyAwarded|penalty.sameCounterattackSequence', 'src/regole.js:216|src/decisione-rigore.js:1');
rules('penalty_perfect_record', 'derived', 'stats.playerPenaltyAttemptsPositive|stats.playerPenaltyGoalsEqualAttempts', 'src/statistiche.js:8', 'I totali rigori di squadra non provano il record personale.');
rules('perfect_shooting', 'derived', 'stats.playerShotAttemptsPositive|stats.playerGoalsEqualShotAttempts|stats.currentMatchOnly', 'src/statistiche.js:41|src/regole.js:425');
rules('maximum_lead', 'derived', 'score.teamLeading|history.currentMarginIsNewMaximumForTeam', 'src/regole.js:425');
rules('goal_back_to_goal', 'derived', 'goal.confirmed|shot.actualBodyOrientationBackToGoal', 'src/centroboa.js:1|src/tiri.js:465');
rules('pass_up_shot', 'derived', 'pass.actualRelease|shot.actualViableOpportunityDeclined', 'src/tiri.js:337', 'Il semplice passaggio non prova che il tiro fosse disponibile.');
rules('goal_cross_cage', 'derived', 'goal.confirmed|shot.originAndTargetOnOppositeSides|shot.targetSnapshotAtRelease', 'src/tiri.js:465');
rules('dribble_under_pressure', 'derived', 'ball.carrierProtectingBall|defense.actualNearbyPressure', 'src/lotta.js:1|src/regole.js:493');
rules('deficit_reduced', 'derived', 'goal.confirmed|score.teamWasTrailing|score.teamStillTrailingBySmallerMargin', 'src/regole.js:425');
rules('semifinal_defeat', 'derived', 'tournament.semifinalCompleted|tournament.losingTeamVerified', 'src/tornei.js:282');
rules('goal_top_corner', 'derived', 'goal.confirmed|trajectory.actualTopCornerCrossing', 'src/tiri.js:465|src/regole.js:425');
rules('goal_long_range', 'derived', 'goal.confirmed|shot.distanceAtReleaseAboveConfiguredLongRangeThreshold', 'src/statistiche.js:44');
rules('shot_timing_disruption', 'unsupported', 'shot.actualRelease|gesture.actualPauseThenRestartMeasured|gesture.sameShotSequence', 'src/tiri.js:1|src/finte.js:1', 'Non esiste un tipo evento esplicito che certifichi pausa/controtempo; sui rigori il movimento deve restare continuo.');
rules('dual_left_handers', 'derived', 'lineup.twoActualLeftHanders|players.actualSameSidePositionsWhenClaimed', 'src/dati/rose-db.json:1|src/stato.js:1');
rules('power_play_reset', 'derived', 'attack.numericalAdvantage|pass.actualCompletedInsideToPerimeterReset', 'src/uomo-in-piu.js:1|src/tiri.js:337');
rules('power_play_drive_position_one', 'derived', 'attack.numericalAdvantage|attack.actualDriveFromNumberedPositionOne', 'src/uomo-in-piu.js:1');
rules('winning_chance', 'derived', 'score.isLevel|period.isFinalRegulation|clock.lateEnoughForPotentialWinner|possession.attackingTeamVerified', 'src/stato.js:19');
rules('center_physical_duel', 'derived', 'center.actualMarkerContactOrDuel|center.positionNearGoal', 'src/lotta.js:1');
rules('first_power_play_converted', 'derived', 'goal.confirmed|history.firstActualPowerPlayOpportunity|history.noPreviousPowerPlayOpportunity', 'src/statistiche.js:54');
rules('off_ball_leg_drive', 'derived', 'player.actualOffBallAdvance|pass.receptionAfterSameAdvance', 'src/entrate.js:1');
rules('first_goal_delayed', 'derived', 'goal.confirmed|stats.teamFirstGoal|clock.elapsedAboveConfiguredDelayThreshold', 'src/regole.js:425|src/stato.js:19');
rules('offensive_struggles', 'derived', 'stats.offenseSampleSufficient|stats.lowOutputOverConfiguredWindow', 'src/statistiche.js:8');
rules('period_first_goal_late', 'derived', 'goal.confirmed|history.teamFirstGoalInCurrentPeriod|clock.nearPeriodEnd', 'src/regole.js:425');
rules('goalkeeper_exceptional_performance', 'derived', 'history.multipleSignificantSaves|stats.goalkeeperSampleSufficient', 'src/statistiche.js:53');
rules('low_shooting_efficiency', 'derived', 'stats.shotAttemptsAboveConfiguredMinimum|stats.actualConversionBelowConfiguredThreshold', 'src/statistiche.js:8');
rules('pass_error', 'derived', 'pass.actualErrorOrFailedReception|pass.specificCauseVerified', 'src/tiri.js:337|src/regole.js:135');
rules('historical_medal', 'unsupported', 'tournament.medalConfirmed|history.firstMedalInSameCompetitionVerified', 'src/tornei.js:1', 'Nessun archivio storico delle medaglie; non trasferire la storia reale alla partita.');
rules('bronze_medal_win', 'derived', 'tournament.bronzeFinalCompleted|tournament.bronzeWinnerVerified', 'src/tornei.js:1');
rules('fourth_place_finish', 'derived', 'tournament.bronzeFinalCompleted|tournament.finalPlacementExactlyFour', 'src/tornei.js:1');
rules('power_play_rotation_4_2_to_3_3', 'derived', 'attack.numericalAdvantage|attack.actualFormationChangedFromFourTwoToThreeThree', 'src/uomo-in-piu.js:1');
rules('goalkeeper_outlet', 'derived', 'pass.senderIsGoalkeeper|pass.actualReleaseStartsTransition', 'src/tiri.js:337');
rules('save_onto_post', 'derived', 'shot.goalkeeperTouchBeforePost|shot.actualPostContact|shot.sameSequenceIdentity', 'src/fisica.js:307|src/fisica.js:354');
rules('save_positional', 'unsupported', 'shot.goalkeeperContactConfirmed|goalkeeper.verifiedPositionalAdvantageBeforeShot', 'src/decisione-parata.js:1', 'Una parata generica non prova la valutazione causale del piazzamento.');
rules('goalkeeper_stays_high', 'unsupported', 'goalkeeper.actualVerticalPositionMaintainedThroughShotOrFeint', 'src/parata-portiere.js:1', 'Servono misure del corpo; nessun flag evento equivalente pronto.');
rules('tap_in_missed_reception', 'derived', 'pass.actualCloseRangeFinishingTarget|ball.actualFailedControl|shot.noCloseRangeRelease', 'src/regole.js:135');
rules('power_play_failure_streak', 'derived', 'history.atLeastTwoCompletedFailedPowerPlays|history.noSuccessfulPowerPlayBetween', 'src/statistiche.js:54', 'Serve un raccoglitore di sequenze concluse: non sottrarre semplicemente superioritaGol da superiorita.');
rules('goalkeeper_hold_final', 'derived', 'ball.holderIsGoalkeeper|score.holderTeamLeading|clock.lateFinalPhase|shotClock.holdingStillLegal', 'src/stato.js:19');
rules('red_card_player double_red_card', 'unsupported', 'sanction.actualRedCardIssued', 'src/regole.js:1|src/lotta.js:1', 'Il terzo fallo personale non è un cartellino rosso; nessun sistema di rossi nel motore corrente.');
rules('simulation_warning', 'direct', 'sanction.explicitSimulationWarning', 'src/lotta.js:154', 'Implementato come Simulazione/cartellino giallo; non richiede un rosso.');
rules('standings_top_win', 'derived', 'match.winConfirmed|tournament.updatedTableHasSoleLeader', 'src/tornei.js:147');
rules('roster_depleted', 'derived', 'roster.multiplePermanentExits|roster.availableEligibleReplacementsMateriallyReduced', 'src/panchina.js:1');
rules('former_team_goal', 'unsupported', 'goal.confirmed|career.scorerActuallyPlayedForOpponent', 'src/dati/rose-db.json:1', 'Le rose non forniscono carriere precedenti complete e verificate.');
rules('second_personal_foul', 'derived', 'sanction.personalFoulCountBecameExactlyTwo|sanction.playerStillEligible', 'src/regole.js:451');
rules('waiting_for_setup', 'derived', 'ball.carrierActuallyWaiting|teammates.stillMovingIntoActualAttackingPositions', 'src/ia.js:1|src/chiamate-attacco.js:1');
rules('shot_double_deflection', 'derived', 'shot.actualTwoSeparateDeflections|shot.sameSequenceIdentity', 'src/deviazione-tiro.js:1');
rules('late_equalizer', 'derived', 'goal.confirmed|score.wasTrailingByOne|score.isLevelAfter|period.isFinalRegulation|clock.remainingAtMostThirtySeconds', 'src/regole.js:425');
rules('first_leg_goal_margin aggregate_score_context', 'unsupported', 'tournament.actualTwoLegTie|tournament.correctLegAndAggregateKnown', 'src/tornei.js:1', 'I tornei correnti non hanno finali andata/ritorno né punteggio aggregato.');
rules('multiple_players_foul_risk', 'derived', 'roster.atLeastTwoEligiblePlayersSameTeamWithExactlyTwoPersonalFouls', 'src/panchina.js:1|src/regole.js:451');
rules('substitution_temporary_attacking_shortage', 'derived', 'substitution.actualEntryInProgress|possession.substitutingTeam|players.temporaryShortageCausedOnlyBySubstitution', 'src/panchina.js:1');
rules('referee_clock_correction', 'unsupported', 'referee.explicitOfficialClockCorrection', 'src/partita.js:1', 'Non esiste un evento di correzione arbitrale del tempo; azzeramenti e pause non lo provano.');
rules('final_prematch', 'derived', 'tournament.confirmedFinalFixture|match.prematchPhase', 'src/tornei.js:1');
rules('title_after_drought', 'unsupported', 'tournament.titleConfirmed|history.lastTitleYearSameCompetitionVerified|history.elapsedYearsPositive', 'src/tornei.js:1', 'Nessuno storico persistente dei titoli: years_since_title non disponibile.');
rules('final_defeat_respect', 'derived', 'tournament.finalCompleted|tournament.losingFinalistVerified', 'src/tornei.js:1');
rules('crowd_celebration', 'derived', 'crowd.actualCelebrationObserved|crowd.teamAttributionVerifiedWhenClaimed', 'src/grafica/pubblico-3d.js:127|src/grafica/ambiente-animato.js:33', 'Il gol può avviare uEvento=3/4s; verificare diagnosiAmbiente().pronto/folla.evento e squadra del gol. Non prova festa del titolo o saluto al pubblico.');
rules('team_salutes_fans', 'unsupported', 'animation.actualTeamSaluteToFans', 'src/grafica/esultanza-vista.js:1', 'Nessun saluto della squadra al pubblico implementato.');
rules('replay_missed_equalizer_post', 'unsupported', 'replay.actualMissedEqualizerPostSequence|score.goalWouldHaveEqualized', 'src/replay.js:1', 'Il replay corrente si registra per i gol, non per il palo del possibile pareggio.');

for (const e of entries) if (!eventRules[e.event]) throw new Error(`Evento senza contratto semantico: ${e.event}`);

const VARIABLE = {
  team: ['snapshot', 'Identità della squadra pertinente all’evento; non sempre possTeam al momento della lettura.'],
  player: ['snapshot', 'Ruolo dipendente dalla frase: tiratore, vittima, espulso, entrato o portiere; mai usare automaticamente n.p senza classificare.'],
  receiver: ['collector_required', 'Destinatario effettivo dopo presa confermata, conservando identità del passatore.'],
  goalkeeper: ['snapshot', 'Portiere della squadra difendente sul tiro osservato, non il difensore autore del muro.'],
  assister: ['collector_required', 'Ultimo passaggio realmente completato e collegato alla stessa rete.'],
  score: ['snapshot', 'Punteggio post-evento; per audio esprimere i due numeri separatamente.'],
  period: ['snapshot', 'game.period nel nuovo periodo.'],
  margin: ['derived', 'Scarto con segno e squadra corretti al momento dell’evento.'],
  goal_margin: ['derived', 'Sinonimo di margin nel corpus; unificare solo nella copia curata.'],
  run: ['collector_required', 'Parziale senza risposta con memoria dei gol, non semplice scarto.'],
  save_count: ['collector_required', 'Conteggio parate di quel portiere; stat.squadre[].parate è di squadra.'],
  power_play_goals: ['derived', 'stat.squadre[].superioritaGol con definizione dichiarata.'],
  power_play_attempts: ['collector_required', 'Sequenze complete/opportunità coerenti: il contatore superiorita cresce per espulsione.'],
  power_play_pct: ['derived', '100 * reti/opportunità, denominatore positivo e coerente.'],
  shot_clock: ['snapshot', 'game.shot positivo, arrotondamento italiano definito e snapshot aggiornato.'],
  shots: ['derived', 'Ambito giocatore/squadra della frase: scheda.tiriP o statistiche squadra.'],
  goals: ['derived', 'Stesso ambito e stessa partita dei tiri del denominatore.'],
  run_goals: ['collector_required', 'Numero di gol consecutivi senza risposta da cronologia completa.'],
  winner: ['snapshot', 'Vincitore definitivo, inclusi eventuali rigori finali.'],
  loser: ['snapshot', 'Perdente definitivo della stessa gara.'],
  score_winner: ['snapshot', 'Reti del vincitore; i rigori finali non vanno sommati ai gol di gara.'],
  score_loser: ['snapshot', 'Reti del perdente nella stessa convenzione.'],
  elapsed_minutes: ['derived', 'Minuti di gioco effettivi trascorsi con durata configurata, non tempo di parete o replay.'],
  shooting_percentage: ['derived', '100 * gol/tiri, tiri > 0 e campione minimo per giudizi di merito.'],
  failed_power_plays: ['collector_required', 'Lunghezza della sequenza di superiorità concluse senza gol.'],
  seconds_left: ['snapshot', 'Secondi rimanenti del quarto finale nel momento del pareggio.'],
  aggregate_score: ['unavailable', 'Nessun torneo andata/ritorno con aggregato implementato.'],
  opponent: ['snapshot', 'Avversario della squadra nominata nella finale corrente.'],
  years_since_title: ['unavailable', 'Manca uno storico persistente della stessa competizione.'],
};

// Lette nel corpus: elenco intenzionalmente restrittivo di frasi senza dettaglio supplementare.
const SAFE_IDS = new Set(`pass_003 pass_137 pass_138 pass_441 pass_442 pass_443 pass_511 pass_512 pass_728 pass_729 pass_730 pass_731 shot_461 shot_463 shot_600 shot_661 shot_772 goal_030 goal_470 goal_471 goal_472 goal_538 goal_607 goal_769 goal_770 save_466 save_467 save_530 save_602 save_656 save_657 save_738 save_740 offensive_foul_017 offensive_foul_555 offensive_foul_556 penalty_awarded_043 penalty_awarded_131 penalty_awarded_132 penalty_awarded_229 penalty_awarded_709 penalty_awarded_749 timeout_063 timeout_104 timeout_105 timeout_106 period_end_048 period_end_562 period_end_712 period_start_049 shot_clock_expired_047 substitution_062 replay_064 simulation_warning_569 simulation_warning_570 exclusion_548 shootout_start_151 shootout_start_152 shootout_start_153 shootout_start_154 shootout_start_155 shootout_turn_156 shootout_turn_157 shootout_turn_158 shootout_turn_159 shootout_goal_160 shootout_goal_161 shootout_goal_162 shootout_goal_163 shootout_win_177 shootout_win_178 match_end_060 match_end_337 match_end_566 penalty_goal_044 penalty_goal_134 penalty_goal_135 penalty_goal_551 penalty_goal_752`.split(' '));
// Consigli/valutazioni e la parola ambigua «scambio» restano fuori dal minimo neutro.
for (const id of ['pass_443', 'timeout_106', 'shootout_start_153', 'shootout_start_154', 'shootout_start_155', 'shootout_turn_159']) SAFE_IDS.delete(id);
const OVERRIDE = {};
function specific(ids, facts, note, category = 'semantic') {
  for (const id of ids.split(' ')) {
    if (!entries.some(e => e.id === id)) throw new Error(`Override con ID inesistente: ${id}`);
    const r = OVERRIDE[id] ||= { facts: [], notes: [], categories: [] };
    r.facts.push(...facts.split('|').filter(Boolean)); r.notes.push(note); r.categories.push(category);
  }
}
specific('feint_008 feint_258', 'pass.actualReleaseAfterFeint|pass.sameCarrierAndPossession|pass.receptionConfirmed', 'La frase annuncia anche lo scarico: attivare soltanto dopo il passaggio completato, mai alla sola finta.', 'sequence');
specific('feint_258', 'feint.exactlyTwoBeforePass|pass.actualWideningOfPlay', 'Sono affermate due finte e successivo allargamento.', 'sequence');
specific('pass_004 pass_444 pass_514 pass_580', 'history.receiverPreviouslyHadBallInSamePossession', 'Torna/restituisce richiede un precedente possesso del destinatario.', 'temporal');
specific('pass_633', 'pass.firstReceptionConfirmed|pass.returnReceptionConfirmed|pass.returnedToOriginalSender', 'La frase comprende ricezione e passaggio di ritorno, due eventi completati.', 'sequence');
specific('pass_513', 'pass.actualQuickTimingWithinConfiguredThreshold', 'Rapido richiede un tempo misurato.', 'temporal');
specific('pass_579 pass_632 pass_635 pass_687', 'pass.receiverActuallyOnPerimeterOrOutside', 'Il passaggio deve avere destinazione esterna/perimetrale.', 'tactical');
specific('pass_581 pass_634', 'history.previousSameExchangeOrReceiver', 'Ancora richiede un precedente pertinente.', 'temporal');
specific('pass_686', 'history.previousPassTargetDifferent', 'Cambia il destinatario richiede confronto con il passaggio precedente.', 'temporal');
specific('shot_020 shot_462 shot_526 shot_771', 'gesture.actualBodyElevationAtRelease', 'La frase afferma una sollevata, non il solo rilascio.', 'gesture');
specific('shot_464 goal_210', 'shot.distanceAtReleaseAboveConfiguredLongRangeThreshold', 'Distanza non deducibile dall’esito tiro/gol.', 'geometry');
specific('shot_524', 'gesture.actualLoadBeforeRelease', 'Non adatta a ogni tiro rapido o al volo.', 'gesture');
specific('shot_525 shot_599', 'gesture.actualAimPreparationObserved', 'Non attribuire una presa di mira al solo rilascio.', 'gesture');
specific('shot_601 shot_660', 'shot.actualOpenReleaseSpaceAtOrigin', 'La frase attribuisce spazio libero al tiratore.', 'geometry');
specific('shot_cross_267', 'gesture.suddenReleaseMeasured', 'Oltre all’incrocio viene affermata una conclusione improvvisa.', 'gesture');
specific('post_027 crossbar_028 post_535 crossbar_702 post_737', 'shot.finalOutcomeResolved|shot.finalOutcomeNoGoal', 'Non dire fuori/porta salvata prima di escludere palo-rete o traversa-rete.', 'outcome');
specific('post_289', 'contact.actualInnerPost|ball.returnedToPlayingAreaAfterContact', 'Montante interno e ritorno in campo vanno osservati.', 'geometry');
specific('post_737', 'ball.returnedOutsideGoalAfterPost', 'Torna fuori richiede la traiettoria successiva al contatto.', 'sequence');
specific('save_026 save_468 save_532 save_603 shootout_save_167', 'save.actualReboundNotHeld', 'Respinta e presa sono esiti distinti.', 'outcome');
specific('save_465', 'contact.actualGoalkeeperHandContact', 'Una parata generica non certifica la mano.', 'gesture');
specific('save_699', 'contact.actualGoalkeeperDeflection', 'La frase afferma una deviazione.', 'outcome');
specific('save_419', 'shot.actualCloseRangeOrigin|attack.successfulPassingMoveBeforeShot', 'Sono affermate conclusione ravvicinata e buona manovra.', 'tactical');
specific('save_420 save_603', 'history.previousRelevantSave|score.competitiveGameContext', 'Ancora/in partita richiede storia e punteggio coerenti.', 'temporal');
specific('save_025 save_533 save_739', 'goalkeeper.actualGoalCoverageAdvantage', 'Chiude lo specchio/spazio è un dettaglio di posizione.', 'geometry');
specific('goal_032', 'history.previousGoalInMatch', 'Cambia ancora presuppone che ci sia già stata almeno una rete.', 'temporal');
specific('goal_236', 'trajectory.actualTopCornerCrossing', 'Incrocio non provato da un gol generico.', 'geometry');
specific('goal_338', 'shot.actualFastCleanStrike|goalkeeper.noEffectiveResponseObserved', 'Tiro secco e risposta impedita sono dettagli ulteriori.', 'gesture');
specific('goal_384 goal_385 goal_386 goal_537', 'goal.intentionalSkilledFinishNotOwnGoalOrAccidentalBounce', 'Giudizio di qualità da riservare a una conclusione attribuibile.', 'language');
specific('goal_469 goal_536 goal_605 goal_031', 'shot.actualGapExploited', 'Il testo attribuisce il gol a un varco trovato.', 'tactical');
specific('goal_606 penalty_goal_751', 'score.goalMateriallyChangesCompetitiveSituation', 'Preziosa/pesantissima richiede contesto nel punteggio.', 'temporal');
specific('goal_tap_in_034', 'attack.actualTeammateSecondPostMovement|goal.sameSequenceIdentity', 'Non ogni tap-in nasce dal movimento sul secondo palo.', 'tactical');
specific('goal_tap_in_239', 'ball.actualLooseBallAtGoalLineBeforeFinish', 'Il pallone resta lì richiede una palla libera precedente.', 'sequence');
specific('goal_tap_in_240', 'shot.actualVeryShortDistanceFromGoalLine', 'Pochi centimetri richiede distanza realmente minima.', 'geometry');
specific('goal_tap_in_265', 'shot.previousCrossbarContact|shot.reboundFollowedBySameScorerTouch|goal.sameSequenceIdentity', 'La sequenza traversa-ribattuta-gol va verificata integralmente.', 'sequence');
specific('goal_tap_in_266', 'goal.scorerIsAttackingCenter|ball.actualRebound|players.centerFirstToBall', 'Non basta un gol ravvicinato generico.', 'sequence');
specific('goal_close_range_220', 'pass.actualCompletedServiceToNearGoalTeammate', 'La frase attribuisce merito a un passaggio.', 'sequence');
specific('goal_close_range_295', 'gesture.actualTurnBeforeRelease|gesture.actualQuickRelease', 'La frase descrive il gesto prima della rete.', 'gesture');
specific('goal_close_range_328', 'shot.shooterActuallyUnmarkedBeforeGoal', 'Un gol vicino non prova che fosse completamente libero.', 'geometry');
specific('shot_beduina_066', 'gesture.actualBodyTurnBeforeBackhandRelease', 'Si gira non è una conseguenza automatica del nome beduina.', 'gesture');
specific('goal_beduina_398', 'pass.centerReceptionAtTwoMetresBeforeShot', 'Il testo afferma ricezione ai due metri nella stessa sequenza.', 'sequence');
specific('goal_through_multiple_defenders_274', 'shot.exactlyThreeNearbyOpponentsAtRelease', 'Fra tre avversari richiede conteggio esatto.', 'geometry');
specific('goal_through_block_277', 'shot.powerCausallyOvercameActualBlock', 'La potenza come causa del gol non è provata dal punteggio.', 'tactical');
specific('shot_blocked_101 shot_blocked_428 shot_blocked_658 shot_blocked_734', 'contact.actualDefenderHandOrArmContact', 'Il testo nomina mano/braccio: non basta un generico muro.', 'gesture');
specific('shot_blocked_427', 'history.previousRelevantBlock', 'Ancora richiede un precedente muro pertinente.', 'temporal');
specific('shot_blocked_734', 'shot.finalOutcomeResolved|shot.finalOutcomeNoGoal', 'Neutralizzata richiede esito finale senza rete.', 'outcome');
specific('exclusion_036 exclusion_142 exclusion_479 exclusion_481 exclusion_549 exclusion_670', 'sanction.personalFoulCountBelowThree|sanction.notPermanentExit', 'Temporanea è falsa sul terzo fallo personale.', 'rule');
specific('exclusion_143 exclusion_480 exclusion_741 exclusion_742', 'players.actualAttackingNumericalAdvantageAfterSanction', 'L’espulsione non prova automaticamente un uomo in più se ci sono altre uscite.', 'rule');
specific('double_exclusion_040 double_exclusion_280 double_exclusion_281', 'sanctions.bothExclusionsAgainstSameTeam|players.actualTwoPlayerNumericalDisadvantage', 'Due espulsioni della stessa squadra, non una per parte.', 'rule');
specific('double_exclusion_110 double_exclusion_111 double_exclusion_112', 'sanctions.oneExclusionPerTeam|players.actualEqualOutfieldCounts', 'Una espulsione per squadra; non attivare per due uomini in più.', 'rule');
specific('double_power_play_282', 'players.activeOutfieldAttackersEqualsSix|players.activeOutfieldDefendersEqualsFour', 'Sei contro quattro esclude i portieri e richiede entrambi i conteggi esatti.', 'rule');
specific('five_vs_five_113 five_vs_five_114 five_vs_five_115', 'players.activeOutfieldAttackersEqualsFive|players.activeOutfieldDefendersEqualsFive', 'Cinque contro cinque sono i giocatori di movimento effettivi.', 'rule');
specific('five_vs_four_407 five_vs_four_408 five_vs_four_409', 'players.activeOutfieldAttackersEqualsFive|players.activeOutfieldDefendersEqualsFour', 'Cinque contro quattro sono i giocatori di movimento effettivi.', 'rule');
specific('penalty_awarded_133 penalty_awarded_709', 'penalty.actualIllegalContactCause', 'Una violazione che assegna rigore non è sempre un contatto.', 'rule');
specific('penalty_awarded_290', 'penalty.victimIsAttackingCenter|penalty.sameCenterDuelSequence', 'La frase attribuisce il rigore al lavoro del centroboa.', 'tactical');
specific('penalty_goal_232', 'trajectory.actualFreeCorner', 'L’angolo libero va osservato.', 'geometry');
specific('penalty_goal_233', 'trajectory.actualGoalCrossingBelowCrossbar', 'Sotto la traversa non deriva dal solo rigore segnato.', 'geometry');
specific('penalty_goal_136 shootout_win_180', 'language.editorialApprovalOfFootballMetaphor', 'Dischetto è gergo calcistico discutibile in piscina; rivedere nella sola copia curata.', 'language');
specific('power_play_goal_041', 'attack.actualGoodCirculationBeforeGoal|trajectory.actualAccurateFinish', 'Un gol in superiorità non prova buona circolazione.', 'tactical');
specific('power_play_goal_215', 'pass.actualCompletedOutletToFreeSideBeforeGoal', 'Occorre lo scarico effettivo sul lato libero.', 'sequence');
specific('power_play_goal_395', 'clock.goalSoonAfterExclusion|attack.actualSpaceCausedByExclusion', 'Subito e spazio lasciato dall’espulsione richiedono riscontri.', 'temporal');
specific('power_play_failed_130 power_play_failed_200', 'attack.actualCirculationFailedToCreateSpecifiedChance', 'Nessuna rete non prova la qualità delle occasioni create.', 'tactical');
specific('power_play_failed_216', 'history.multiplePowerPlayFailures', 'Il plurale richiede più opportunità concluse.', 'temporal');
specific('power_play_failed_429', 'defense.actualEasyRecoveryDuringPowerPlay', 'Errore e recupero semplice non derivano dal solo mancato gol.', 'tactical');
specific('power_play_failed_430', 'powerPlay.sequenceStillActive|pass.actualCirculationError', 'È una difficoltà durante la superiorità, non il riepilogo di una sequenza conclusa.', 'trigger_mismatch');
specific('power_play_failed_590', 'history.previousFailedPowerPlay', 'Un’altra richiede un precedente.', 'temporal');
specific('power_play_efficiency_414', 'stats.bothTeamsPowerPlaySamplesSufficient|stats.meaningfulEfficiencyGap', 'Il confronto richiede entrambe le squadre e un campione significativo.', 'statistics');
specific('power_play_efficiency_415', 'stats.positivePowerPlayEfficiencyThresholdMet', 'Decisamente positivo richiede una soglia esplicita, non il semplice rapporto.', 'statistics');
specific('shot_double_deflection_628', 'trajectory.speedReducedAfterBothDeflections', 'La doppia deviazione non implica rallentamento misurato.', 'physics');
specific('waiting_for_setup_666', 'attack.actualCutAwaited|pass.actualReleaseAfterThatCut', 'La frase afferma attesa di un taglio e servizio successivo.', 'sequence');
specific('defensive_rotation_238', 'defense.rotationIncomplete|shot.actualOpenShotDuringIncompleteRotation', 'Non attivare su una rotazione riuscita.', 'tactical');
specific('defensive_rotation_623', 'defense.actualOppositeSideGapAfterRotation', 'Occorre il varco sul lato opposto.', 'tactical');
specific('defensive_rotation_675', 'defense.previousPressing|defense.newCoverageOfCenter', 'Cambio specifico da pressione esterna a copertura del centro.', 'tactical');
specific('defensive_rotation_676', 'pass.actualSideChangeDuringDefensiveRepositioning', 'Sono affermati contemporaneamente aiuti e cambio lato.', 'sequence');
specific('center_denied_389', 'defense.actualBallIntervention', 'Non basta chiudere una linea di passaggio.', 'sequence');
specific('center_denied_390', 'defense.actualBallRecovery|pass.actualCompletedPassToOwnGoalkeeper', 'La frase comprende intervento e passaggio al portiere.', 'sequence');
specific('center_physical_duel_391', 'players.actualStrengthDifferenceManifestInDuel', 'Differenza di forza non provata dalla sola vicinanza.', 'tactical');
specific('perimeter_rotation_584', 'passes.allActualPerimeterPlayersParticipated', 'Tutti gli esterni richiede partecipazione osservata di ciascuno.', 'statistics');
specific('perimeter_rotation_726', 'history.noShotYetInCurrentPossession', 'Ancora nessuna conclusione richiede storia del possesso.', 'temporal');
specific('match_start_001', 'sprint.firstPossessionResolved', 'La frase comprende la conquista del primo possesso.', 'temporal');
specific('lead_extended_291 lead_extended_342', 'history.previousLeadExtensionSameTeam', 'Nuovamente/ancora richiede un precedente allungo.', 'temporal');
specific('lead_change_541', 'score.previousLeaderWasOpponent', 'Cambia la squadra al comando non è la prima rete da 0-0.', 'temporal');
specific('comeback_052 comeback_119', 'history.previousDeficitReductionSameTeam', 'Accorcia ancora richiede più riduzioni.', 'temporal');
specific('comeback_120', 'score.currentDeficitWithinConfiguredCloseMargin', 'A ridosso richiede margine ridotto.', 'statistics');
specific('comeback_195 comeback_609 comeback_711', 'history.previousLargeDeficitOrLongChase', 'Una partita compromessa/lunga rincorsa richiede storia significativa.', 'temporal');
specific('comeback_196 comeback_373 comeback_374 comeback_710', 'score.wasTrailing|score.nowLevelOrAhead', 'Svantaggio cancellato/recuperato non vale per una semplice rete che accorcia.', 'statistics');
specific('comeback_373', 'period.isFinalRegulation', 'Il testo specifica l’ultimo periodo.', 'temporal');
specific('comeback_608', 'score.substantialFractionOfPreviousDeficitRecovered', 'Buona parte richiede confronto quantitativo con il deficit precedente.', 'statistics');
specific('equalizer_206', 'period.isFinalRegulation|clock.onlyLastPossessionsRemain', 'Non è una frase valida per ogni pareggio del primo quarto.', 'temporal');
specific('equalizer_612', 'history.previousChaseFromDeficit', 'Rincorsa richiede contesto precedente.', 'temporal');
specific('match_end_292', 'score.finalWinnerKnown|history.finalMarginEqualsWinnerMaximumMargin', 'La vittoria deve avvenire con lo scarto massimo raggiunto.', 'statistics');
specific('match_end_797', 'match.notDraw', 'Emozioni opposte sulle panchine presuppone vincitore e perdente.', 'temporal');
specific('match_end_draw_383', 'history.drawnTeamPreviouslyTrailedAndRecovered', 'Il pareggio viene attribuito a una rimonta.', 'temporal');
specific('last_possession_191 last_possession_614 last_possession_616', 'clock.noFurtherPossessionPossibleUnderAnnouncedScope', 'Ultimo è una certezza forte: validare lo scenario, non soltanto una soglia di secondi.', 'temporal');
specific('last_possession_250 last_possession_707 last_possession_708', 'score.teamLeading|shotClock.enoughTimeToManageWithoutViolation', 'Amministrare senza affrettare è coerente solo con punteggio e tempo utili.', 'tactical');
specific('last_possession_615', 'possession.mustBeDefendedUntilFinalHorn', 'La frase descrive una specifica situazione difensiva.', 'tactical');
specific('period_end_713', 'period.actualBreakFollows|match.notFinallyEnded', 'La pausa non è il risultato finale.', 'temporal');
specific('halftime_050', 'clock.intervalAdviceAppropriateAtCurrentPhase', 'Forma futura: collocare nel momento corretto.', 'temporal');
specific('final_prematch_775', 'editorial.teamExpectationSupported', 'Attribuisce un’attesa condivisa da entrambe le squadre.', 'language');
specific('final_defeat_respect_787', 'tournament.losingFinalistActuallyAwardedMedal', 'Non tutte le competizioni assegnano una medaglia al secondo posto.', 'rule');
specific('crowd_celebration_790', 'animation.playersActuallySharingMomentWithFans', 'La festa dei tifosi al gol non prova da sola un’interazione dei giocatori con il pubblico.', 'gesture');
specific('goalkeeper_outlet_495 goalkeeper_outlet_496', 'pass.receptionConfirmed|attack.transitionActuallyStarted', 'Trova il compagno/parte la ripartenza richiede ricezione, non solo il lancio.', 'sequence');
specific('goalkeeper_outlet_654', 'pass.actualLongDistanceOutlet', 'Lancio lungo richiede distanza misurata.', 'geometry');
specific('power_play_drive_position_one_361', 'history.previousInternalDriveSameSequence', 'Secondo movimento richiede il primo.', 'temporal');

const stop = new Set('a ad al alla alle allo agli ai da dal dalla dalle dallo dei degli del della delle dello di e ed è il la le lo gli i in nel nella nelle nello con su sul sulla un una uno per che si non ha ho hai sono come più ma poi anche ancora ora questa questo queste questi quel quella il suo sua nel ne'.split(' '));
function tokens(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\{[^}]+\}/g, ' VAR ').match(/[\p{L}\p{N}]+/gu) || [];
}
const synonyms = { gol: 'rete', segna: 'rete', segno: 'rete', segnare: 'rete', insacca: 'rete', dentro: 'rete', pallone: 'palla', conclusione: 'tiro', conclude: 'tiro', concludere: 'tiro', risponde: 'parata', risposta: 'parata', oppone: 'parata', opporsi: 'parata', riceve: 'ricezione', ricevere: 'ricezione', trasforma: 'realizza', trasformato: 'realizza', realizzato: 'realizza', superiorita: 'vantaggionumerico', pareggio: 'parita', equilibrio: 'parita', perimetro: 'esterno', esterni: 'esterno', termina: 'finisce', chiude: 'finisce' };
function lexicon(text) { return new Set(tokens(text).filter(w => !stop.has(w) && w !== 'var').map(w => synonyms[w] || w)); }
function normalized(text) { return text.toLowerCase().normalize('NFC').replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}{}]+/gu, ' ').trim(); }
function groupsBy(key) {
  const groups = new Map();
  for (const e of entries) { const k = key(e); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e.id); }
  return [...groups.values()].filter(g => g.length > 1);
}
const exactDuplicates = groupsBy(e => e.text);
const normalizedDuplicates = groupsBy(e => normalized(e.text));
const lexicalSets = entries.map(e => lexicon(e.text));
const similarPairs = [];
for (let i = 0; i < entries.length; i++) for (let j = i + 1; j < entries.length; j++) {
  if (normalized(entries[i].text) === normalized(entries[j].text)) continue;
  const a = lexicalSets[i], b = lexicalSets[j];
  if (Math.min(a.size, b.size) < 2) continue;
  const overlap = [...a].filter(v => b.has(v)).length;
  const similarity = overlap / (a.size + b.size - overlap);
  if (similarity >= 0.6 && overlap >= 2) similarPairs.push({ ids: [entries[i].id, entries[j].id], similarity: round(similarity), sameEvent: entries[i].event === entries[j].event });
}
similarPairs.sort((a, b) => b.similarity - a.similarity || a.ids[0].localeCompare(b.ids[0], 'en') || a.ids[1].localeCompare(b.ids[1], 'en'));
const fixedValues = { team: 'Italia', player: 'Mario Rossi', receiver: 'Luca Bianchi', goalkeeper: 'Marco Verdi', assister: 'Luca Bianchi', score: 'dodici a undici', period: 'quattro', margin: 'due', run: 'tre a zero', save_count: 'cinque', goal_margin: 'due', power_play_goals: 'tre', power_play_attempts: 'cinque', power_play_pct: 'sessanta', shot_clock: 'cinque', shots: 'cinque', goals: 'due', run_goals: 'tre', winner: 'Italia', loser: 'Spagna', score_winner: 'dodici', score_loser: 'undici', elapsed_minutes: 'sei', shooting_percentage: 'quaranta', failed_power_plays: 'tre', seconds_left: 'venti', aggregate_score: 'ventiquattro a ventidue', opponent: 'Spagna', years_since_title: 'trentadue' };
function playerRole(e) {
  if (['save_466', 'save_700'].includes(e.id)) return 'shooter';
  if (e.event.startsWith('save') || e.event === 'goalkeeper_exceptional_performance') return 'goalkeeper';
  if (e.event === 'pass' || e.event === 'center_entry') return 'passer';
  if (e.event === 'penalty_awarded') return 'fouledAttacker';
  if (/^(?:second|third)_personal_foul$/.test(e.event) || e.event === 'exclusion' || e.event === 'red_card_player') return 'sanctionedPlayer';
  if (e.event === 'substitution') return 'enteringPlayer';
  if (e.event === 'steal') return 'recoveringDefender';
  if (e.event === 'sprint_won') return 'sprintWinner';
  if (e.event.startsWith('goal') || e.event === 'former_team_goal') return 'scorer';
  if (e.event.startsWith('shot') || ['penalty_goal', 'penalty_perfect_record', 'perfect_shooting', 'shootout_turn', 'shootout_goal', 'shootout_match_point'].includes(e.event)) return 'shooter';
  if (e.event === 'counterattack_trailer') return 'trailingSupportPlayer';
  if (e.event === 'power_play_drive_position_one') return 'drivingPlayer';
  if (e.event === 'ball_control_recovered') return 'sameRecovererAndShooter';
  if (e.event === 'diagonal_drive_denied') return 'cuttingAttacker';
  if (e.event === 'center_pushed_out' || e.event === 'center_physical_duel') return 'attackingCenter';
  return 'ballCarrier';
}
function syllables(text) { return (tokens(text).map(w => (w.match(/[aeiou]+/g) || []).length).reduce((a, n) => a + Math.max(1, n), 0)); }
const perId = {};
const audited = entries.map(e => {
  const declared = uniq(e.variables);
  const used = uniq([...e.text.matchAll(/\{([^{}]+)\}/g)].map(m => m[1]));
  const missingDeclarations = used.filter(v => !declared.includes(v));
  const unusedDeclarations = declared.filter(v => !used.includes(v));
  const unknownVariables = uniq([...declared, ...used]).filter(v => !VARIABLE[v]);
  const r = eventRules[e.event], custom = OVERRIDE[e.id] || { facts: [], notes: [], categories: [] };
  const lexicalTemporal = uniq((e.text.match(/\b(?:ancora|torna|restituisce|primo|prima|secondo|seconda|ultimo|ultima|ultimi|ultime|nuovamente|consecutive|consecutivi|dopo|già|finora|continua|prosegue)\b/giu) || []).map(x => x.toLowerCase()));
  const requiredFacts = uniq([...r.requiredFacts, ...used.map(v => `variable.${v}.resolvedForThisEvent`), ...custom.facts]);
  const languageFlags = [];
  if (/dischetto/i.test(e.text)) languageFlags.push('metafora_calcistica_dischetto');
  if (/sembrava|sorpres|splendid|bellissim|ottim|grande qualità|delusione|protagonista|impressionante|merita|molto combattut|combattutissim|emozioni|lucidità|pazienza|molto difficile|decisiv/i.test(e.text)) languageFlags.push('valutazione_editoriale_non_provata_dal_solo_evento');
  if (e.text.length > 120) languageFlags.push('testo_lungo_per_interventi_frequenti');
  if (declared.length !== e.variables.length) languageFlags.push('variabili_dichiarate_duplicate');
  const temporalTacticalFlags = [...custom.categories];
  if (lexicalTemporal.length) temporalTacticalFlags.push('presupposto_temporale_lessicale_da_validare');
  if (e.speaker === 'analyst') temporalTacticalFlags.push('commento_analitico_richiede_contesto');
  if (lexicalTemporal.length && !SAFE_IDS.has(e.id)) requiredFacts.push('history.lexicalTemporalPresuppositionsVerified');
  if (languageFlags.includes('valutazione_editoriale_non_provata_dal_solo_evento')) requiredFacts.push('editorial.evaluationSupportedByObservedAction');
  // Alcune frasi negano il gol pur usando il nome generico save/muro: attendere esito risolto.
  if (e.event === 'save' || e.event === 'shot_blocked') requiredFacts.push('shot.finalOutcomeResolved', 'shot.finalOutcomeNoGoal');
  if (e.event === 'match_end_draw' && !/regolamentari/.test(e.text)) requiredFacts.push('match.noShootoutWillFollow');
  const unavailable = used.filter(v => VARIABLE[v]?.[0] === 'unavailable');
  const schemaIssues = [...missingDeclarations, ...unusedDeclarations, ...unknownVariables];
  let mode = r.availability === 'unsupported' || unavailable.length || schemaIssues.length ? 'disabled' : SAFE_IDS.has(e.id) ? 'allow' : 'guarded';
  if (custom.categories.includes('trigger_mismatch')) mode = 'disabled';
  const reason = mode === 'disabled'
    ? custom.categories.includes('trigger_mismatch') ? 'Trigger della categoria incompatibile con questa frase; riclassificare nella copia curata prima dell’uso.' : `Manca un fatto o una variabile affidabile nel gioco corrente. ${r.note || unavailable.map(v => VARIABLE[v][1]).join(' ')}`
    : mode === 'allow' ? 'Testo selezionabile per MVP dopo conferma dell’evento canonico, esito quando richiesto e risoluzione delle variabili; non richiede ulteriori inferenze tattiche.'
      : `Servono guardie oltre al solo nome evento. ${custom.notes[0] || r.note || 'Verificare il fatto specifico descritto e il contesto, senza inferirlo da un esito generico.'}`;
  // actor è il protagonista canonico dell'evento, il cui ruolo è documentato sotto.
  // Eccezione essenziale: in save_466/save_700 {player} indica il tiratore avversario.
  const bindings = Object.fromEntries(used.map(v => [v, v === 'player' ? (['save_466', 'save_700'].includes(e.id) ? 'shooter' : 'actor') : v]));
  if (e.id === 'substitution_062') bindings.player = 'incoming';
  perId[e.id] = { mode, reason, requiredFacts: uniq(requiredFacts), bindings };
  const concreteText = e.text.replace(/\{([^{}]+)\}/g, (_, v) => fixedValues[v] || v);
  const estimate = syllables(concreteText);
  const exact = exactDuplicates.filter(g => g.includes(e.id)).flat().filter(id => id !== e.id);
  const normalizedMatches = normalizedDuplicates.filter(g => g.includes(e.id)).flat().filter(id => id !== e.id);
  const near = similarPairs.filter(p => p.ids.includes(e.id)).map(p => ({ id: p.ids.find(id => id !== e.id), similarity: p.similarity }));
  return {
    id: e.id, event: e.event, text: e.text, speaker: e.speaker, intensity: e.intensity,
    placeholders: { declared, used, missingDeclarations, unusedDeclarations, unknownVariables, bindings, playerRole: used.includes('player') ? playerRole(e) : null, variableAvailability: Object.fromEntries(used.map(v => [v, { status: VARIABLE[v]?.[0] || 'unknown', note: VARIABLE[v]?.[1] || 'Variabile sconosciuta' }])), unavailableInCurrentGame: unavailable, requiresCollector: used.filter(v => VARIABLE[v]?.[0] === 'collector_required') },
    language: { assessment: languageFlags.length ? 'review_flagged' : 'no_issue_identified_by_screening', flags: languageFlags, humanProofread: false },
    semantic: { review: 'model_assisted_text_screening', eventAvailability: r.availability, implementedRuleReferences: r.references, eventContractNote: r.note, temporalLexicalCues: lexicalTemporal, riskCategories: uniq(temporalTacticalFlags), specificNotes: custom.notes, sourceProposedCondition: e.condition_proposed || db.event_conditions_proposed?.[e.event] || null, noAudioVerification: true },
    duplicates: { exact: exact, normalized: normalizedMatches, quasiSemanticCandidates: near },
    length: { characters: [...e.text].length, wordsLiteralExcludingPlaceholderNames: tokens(e.text.replace(/\{[^}]+\}/g, '')).length, wordsWithFixedSubstitutions: tokens(concreteText).length, estimatedSyllablesWithFixedSubstitutions: estimate, estimatedSpeechSecondsAtSixSyllablesPerSecond: round(estimate / 6), estimatedSpeechSecondsAtFourPointFiveSyllablesPerSecond: round(estimate / 4.5), syntheticSubstitutionText: concreteText },
    eligibility: perId[e.id],
  };
});

const quantile = (xs, q) => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) * q)];
const familyCounts = count(entries.map(e => e.event));
const families = Object.entries(familyCounts).map(([event, n]) => ({ event, entries: n, modes: count(audited.filter(e => e.event === event).map(e => e.eligibility.mode)), ...eventRules[event] })).sort((a, b) => b.entries - a.entries || a.event.localeCompare(b.event, 'en'));
const summary = {
  entries: entries.length, events: Object.keys(familyCounts).length, sources: db.sources.length,
  schemaProblems: audited.filter(e => e.placeholders.missingDeclarations.length || e.placeholders.unusedDeclarations.length || e.placeholders.unknownVariables.length).length,
  modes: count(audited.map(e => e.eligibility.mode)), speakers: count(entries.map(e => e.speaker)), intensities: count(entries.map(e => e.intensity)),
  variables: count(entries.flatMap(e => e.variables)),
  exactDuplicateGroups: exactDuplicates.length, exactDuplicateEntries: uniq(exactDuplicates.flat()).length,
  normalizedDuplicateGroups: normalizedDuplicates.length, normalizedDuplicateEntries: uniq(normalizedDuplicates.flat()).length,
  quasiSemanticCandidatePairs: similarPairs.length,
  languageFlaggedEntries: audited.filter(e => e.language.flags.length).length,
  explicitSemanticOverrides: Object.keys(OVERRIDE).length,
  temporalLexicallyFlaggedEntries: audited.filter(e => e.semantic.temporalLexicalCues.length).length,
  entriesWithoutSourceIndex: entries.filter(e => e.source_index == null).length,
  sourceIndexOutOfBounds: entries.filter(e => e.source_index != null && (!Number.isInteger(e.source_index) || e.source_index < 0 || e.source_index >= db.sources.length)).map(e => e.id),
  entriesWithApproximateTimestamp: entries.filter(e => e.source_timestamp_approx != null).length,
  length: { charactersMin: Math.min(...audited.map(e => e.length.characters)), charactersMedian: quantile(audited.map(e => e.length.characters), 0.5), charactersP90: quantile(audited.map(e => e.length.characters), 0.9), charactersMax: Math.max(...audited.map(e => e.length.characters)), estimatedSpeechSecondsMedianAt4point5: quantile(audited.map(e => e.length.estimatedSpeechSecondsAtFourPointFiveSyllablesPerSecond), 0.5), estimatedSpeechSecondsP90At4point5: quantile(audited.map(e => e.length.estimatedSpeechSecondsAtFourPointFiveSyllablesPerSecond), 0.9) },
};
const criteria = {
  allow: 'Frase neutra selezionata esplicitamente; usare solo dopo evento canonico confermato, ruoli/variabili corretti ed esito risolto quando richiesto. Non significa già integrata nel gioco.',
  guarded: 'Frase mantenibile soltanto con tutti i requiredFacts verificati su snapshot/sequenza; le guardie sono requisiti di progetto, non codice implementato.',
  disabled: 'Funzione/variabile assente, mismatch di trigger o schema non valido: esclusa dal MVP fino a nuova evidenza/implementazione o correzione nella copia curata.',
  missingFact: 'Un fatto mancante, sconosciuto, scaduto o fuori dal catalogo chiuso vale false e rende la frase non selezionabile; mai sostituire un fatto con l’esito generico di gol/parata/tiro. Le segnalazioni lessicali e le etichette delle categorie non costituiscono prova.',
  variables: 'La stessa variabile player cambia ruolo tra le frasi. Nessun placeholder può restare letterale o essere inventato.',
  original: 'Le 798 frasi e i byte del JSON originale sono immutati. Questo file è una proposta separata, non attiva alcuna clip.',
};
const factOntology = { closed: true, unknownFactValue: false, absentFactValue: false, lexicalCueFlagsAreEvidence: false, automaticInferenceFromTextAllowed: false, names: uniq(Object.values(perId).flatMap(e => e.requiredFacts)).sort() };
const report = {
  auditSchemaVersion: 1, source: { path: path.relative(ROOT, SOURCE), sha256: sha, bytes: bytes.length, schemaVersion: db.schema_version, language: db.language },
  reproducibility: { command: 'node strumenti/audit-telecronaca.mjs --out docs/telecronaca', deterministic: true, networkCalls: 0, newDependencies: 0, sourceMutations: 0, generatedAt: null, baseline: 'main 3cb4bee / v1.00; riferimenti da riconfermare se cambia il codice' },
  method: { automaticChecks: 'Schema/ID/placeholder/conteggi/duplicati/lessico/lunghezze su tutte le 798 entries.', modelAssistedTextReview: 'Lette tutte le 798 frasi in gruppi e riesaminate le famiglie sospette; gli override per ID rendono visibili le osservazioni specifiche. Non è revisione umana indipendente.', humanReview: 'Non svolta: nessuna delle 798 frasi è dichiarata validata da un essere umano.', audioReview: 'Non svolta: nessun audio ascoltato, TTS generato o allineamento acustico verificato.', codeReviewScope: 'Lettura dei punti di regole, statistiche e notifiche pertinenti; nessuna modifica al gioco. availability indica fatti reperibili o derivabili, non 174 hook già presenti.', uncertainty: 'Le euristiche lessicali segnalano candidati, non dimostrano equivalenza semantica o errore linguistico; le guardie non hanno esecuzione automatica in questo audit.' },
  criteria, factOntology, summary, eventPolicies: families,
  duplicateMethod: { exact: 'Identico text byte per byte dopo parsing JSON.', normalized: 'Minuscole NFC, apostrofi uniformi, punteggiatura/spazi uniformati; placeholder conservati.', quasiSemantic: 'Jaccard >= 0.60, almeno 2 token condivisi e almeno 2 token per frase, stopword rimosse e piccolo dizionario sinonimi esplicito nel CLI. Tutte le coppie, anche tra eventi diversi. Candidati di revisione, non equivalenze approvate.', exactGroups: exactDuplicates, normalizedGroups: normalizedDuplicates, candidatePairs: similarPairs },
  speechEstimateMethod: { substitutionFixtures: fixedValues, syllables: 'Testo NFD senza accenti; ogni gruppo contiguo di vocali a/e/i/o/u conta uno, minimo una sillaba per token. Non tratta iati, dittonghi o pronunce dei nomi: è una stima ortografica.', speedSyllablesPerSecond: [4.5, 6], pausesAndEmotion: 'Non inclusi; durata reale da misurare soltanto sugli audio finali. I nomi reali possono cambiare molto la durata.', noRecordedOrVerifiedAudio: true },
  expansionAssessment: { targetVariants: 2300, status: 'Fattibile come progetto editoriale successivo, non prova che servano 2300 clip e non autorizza generazione.', firstIncrement: { newCuratedVariants: 200, scope: 'Famiglie già supportate e frequenti: prima passaggi, rilascio del tiro, parate definitive, gol e sanzioni; ogni variante mantiene un contratto di verità verificabile.', generatedByThisAudit: 0 }, currentFamilies: 174, approach: 'Prima MVP ristretto e circa 200 nuove frasi curate; poi misurare in partite rappresentative frequenze, ripetizioni e quota di silenzio. Destinare 30–50 varianti curate alle famiglie davvero molto frequenti, meno alle rare e zero agli eventi indisponibili.', illustrativeBudget: [{ families: 20, variantsEach: 40, total: 800, priority: 'molto frequenti' }, { families: 40, variantsEach: 20, total: 800, priority: 'ricorrenti' }, { families: 60, variantsEach: 10, total: 600, priority: 'occasionali' }, { families: 20, variantsEach: 5, total: 100, priority: 'rare' }], budgetCaveat: 'Esempio aritmetico per 140 famiglie solo se supportate; non una lista di famiglie già integrabili. 30–50 non è un obbligo per ogni categoria.', curationGate: 'Ogni variante deve cambiare utilmente ritmo, punto di osservazione o costruzione, rispettare la stessa guardia e passare revisione umana, lettura ad alta voce e controllo duplicati. Niente migliaia di sostituzioni cosmetiche.', frequencyCaveat: '15 fonti comprendono highlight, interviste, estratti storici e contesti discontinui: non sono un campione valido per stimare frequenze live, pause o voci.' },
  perEntry: audited,
};
const eligibility = { schemaVersion: 1, sourceSha256: sha, criteria, factOntology, bindingContract: 'Le chiavi bindings sono placeholder del testo e i valori sono campi dello snapshot canonico. actor deve avere il ruolo documentato nell’audit per ID; in save_466 e save_700 usare shooter, in save_656/save_738 usare actor=portiere; substitution_062 usa incoming=entrante. Mai sostituire n.p senza classificare l’evento e il ruolo.', perId };
const eventRows = families.map(f => `| ${f.event} | ${f.entries} | ${f.modes.allow || 0} | ${f.modes.guarded || 0} | ${f.modes.disabled || 0} | ${f.availability} |`).join('\n');
const detailRows = audited.map(e => {
  const p = e.placeholders;
  const issues = [...e.semantic.specificNotes, ...e.language.flags, ...(p.missingDeclarations.length ? [`non dichiarate: ${p.missingDeclarations}`] : []), ...(p.unusedDeclarations.length ? [`non usate: ${p.unusedDeclarations}`] : [])].join('; ') || 'Contratto evento e presupposti contestuali nel JSON.';
  return `| ${e.id} | ${e.eligibility.mode} | ${e.length.characters} | ${e.length.estimatedSyllablesWithFixedSubstitutions} | ${e.length.estimatedSpeechSecondsAtSixSyllablesPerSecond}–${e.length.estimatedSpeechSecondsAtFourPointFiveSyllablesPerSecond} | ${issues.replace(/\|/g, '/')} |`;
}).join('\n');
const md = `# Audit testuale della telecronaca v0.15\n\n` +
  `Originale: \`${path.relative(ROOT, SOURCE)}\`, SHA-256 \`${sha}\`, ${bytes.length} byte. **Originale conservato integralmente.** Base del codice: main \`3cb4bee\` (v1.00).\n\n` +
  `Riproduzione senza rete, browser, audio o dipendenze nuove: \`node strumenti/audit-telecronaca.mjs --out docs/telecronaca\`. Il comando rigenera questi tre rapporti; hash inatteso o schema incompleto interrompono il lavoro. Nessuna modifica a src o mapping.\n\n` +
  `Aggiornamento v1.35. Il motore osserva ora il gol sotto il braccio e il rilascio fuori ritmo. Le due righe di questo audit descrivono il commit v1.00. [Fatti di gioco e copertura delle registrazioni](../regole/telecronaca.md#gesti-di-tiro-e-racconto-del-gol).\n\n` +
  `## Risultato e limiti\n\n` +
  `${summary.entries} frasi, ${summary.events} eventi e ${summary.sources} fonti. ${summary.schemaProblems} problemi di placeholder; ${summary.modes.allow || 0} frasi **allow**, ${summary.modes.guarded || 0} **guarded**, ${summary.modes.disabled || 0} **disabled**. ${summary.exactDuplicateGroups} gruppi di duplicati esatti (${summary.exactDuplicateEntries} frasi), ${summary.normalizedDuplicateGroups} gruppi dopo normalizzazione (${summary.normalizedDuplicateEntries} frasi) e ${summary.quasiSemanticCandidatePairs} coppie candidate quasi semantiche.\n\n` +
  `Controlli deterministici su tutte le 798 frasi e lettura semantica assistita dell’intero testo; ${summary.explicitSemanticOverrides} ID hanno osservazioni specifiche esplicite. **Nessuna revisione umana indipendente e nessuna verifica audio.** Le 15 origini in sottotitoli non verificano voce, emozione, pause, pronuncia o durata; includono highlight ed estratti. ${summary.entriesWithoutSourceIndex} frasi non hanno source_index e ${summary.entriesWithApproximateTimestamp} hanno solo timestamp indicativo. Nessuna fonte è trattata come istruzione eseguibile.\n\n` +
  `L’analisi linguistica non ha individuato frasi palesemente sgrammaticate; segnala ${summary.languageFlaggedEntries} frasi per giudizi editoriali, metafore o lunghezza. Non è una certificazione di correttezza o naturalezza. I quasi duplicati sono candidati lessicali riproducibili, non equivalenze accertate.\n\n` +
  `## Criteri di selezione\n\n` +
  `- **allow**: frase neutra scelta esplicitamente, dopo evento canonico confermato e variabili risolte. Per parate e muri attendere esito finale senza gol. È eleggibile editorialmente per MVP; non è già collegata al gioco.\n` +
  `- **guarded**: usare solo quando tutti i requiredFacts sono verificati nella stessa sequenza; richiedono un adattatore e, talvolta, un raccoglitore di storia/statistiche. Un fatto sconosciuto equivale a guardia non soddisfatta.\n` +
  `- **disabled**: funzione/dato assente o trigger incompatibile. Non creare il fatto da un esito generico. Rivedere dopo nuova implementazione o nella copia curata.\n\n` +
  `I contratti per ID sono in \`eligibilita-v015.json → perId\`; \`audit-database.json → perEntry\` contiene testo, placeholder dichiarati/usati, qualità, fatti richiesti, riferimenti, duplicati e stime per ciascuna delle 798 frasi. Le guardie qui dichiarate non sono codice eseguito.\n\n` +
  `L’ontologia è chiusa: ${factOntology.names.length} nomi di fatto enumerati in \`factOntology.names\`; fatti assenti, sconosciuti o scaduti valgono **false**. Un flag lessicale non prova mai il relativo fatto storico o tattico. I \`bindings\` per ID associano ogni placeholder a un campo dello snapshot canonico: per esempio \`save_466/save_700 → player: shooter\`, mentre \`save_656/save_738 → player: actor\` (portiere). Per rigore assegnato actor è l’attaccante che subisce il fallo; per gol è il marcatore; substitution_062 usa esplicitamente incoming=nuovo entrato. Il ruolo per ID è esplicito nel JSON, non è dedotto dal solo nome player.\n\n` +
  `## Rischi principali\n\n` +
  `- feint_008 e feint_258 raccontano anche lo scarico: selezionarle solo dopo il passaggio completato; 258 richiede due finte e allargamento. pass_633 comprende ricezione e restituzione.\n` +
  `- double_exclusion_040/280/281 descrivono due esclusi nella stessa squadra; 110–112 uno per squadra. Conteggiare i giocatori di movimento effettivi, escludendo i portieri.\n` +
  `- post_027/crossbar_028 e altre negazioni di gol devono attendere esito finale: palo o respinta possono precedere rete. Per post_inside_goal serve contatto-rete della stessa azione.\n` +
  `- shot_cross richiede posizione di partenza e bersaglio opposto; gesti, blocchi, schiacciate, doppie deviazioni, sotto-braccio e visuale coperta richiedono prove specifiche. Non derivarli da un gol o da una parata.\n` +
  `- Temporanea è falsa sull’uscita definitiva al terzo personale; un’espulsione non prova da sola un uomo in più. Il terzo personale non è un rosso. Il richiamo per simulazione, invece, è implementato.\n` +
  `- Pareggio dei regolamentari non è necessariamente fine gara; i tornei hanno rigori finali. Ultimo possesso non deriva dalla sola scarsità di tempo. Dopo autobattuta non basta essere fuori 6 m per tirare direttamente.\n` +
  `- Challenge, rossi, carriere/ex, storia dei titoli/medaglie, finali andata-ritorno e correzioni arbitrali del tempo non hanno i fatti necessari attuali. Il replay attuale riguarda i gol, non il palo del possibile pareggio.\n` +
  `- Il contatore di superiorità del motore cresce sulle espulsioni: non è automaticamente il denominatore di opportunità complete o strisce senza gol. \`player\` può indicare il portiere in alcune parate e il tiratore in altre: ruolo da risolvere per frase.\n` +
  `- “Dischetto” in penalty_goal_136 e shootout_win_180 è una metafora calcistica da rivedere nella sola copia curata. power_play_failed_430 descrive una superiorità ancora attiva: disabilitata per mismatch di trigger.\n\n` +
  `## Durata stimata e crescita a 2.300 varianti\n\n` +
  `Lunghezza caratteri min/mediana/p90/max: ${summary.length.charactersMin}/${summary.length.charactersMedian}/${summary.length.charactersP90}/${summary.length.charactersMax}. Stima durata mediana ${summary.length.estimatedSpeechSecondsMedianAt4point5} s e p90 ${summary.length.estimatedSpeechSecondsP90At4point5} s a 4,5 nuclei vocalici/s, con valori sostitutivi fissi documentati nel JSON. Il conteggio di gruppi vocalici sottostima alcuni iati: non è sillabazione fonetica. Intervallo 4,5–6 nuclei/s, senza pause o emozioni; nomi reali e audio possono variare. Nessuna clip è stata generata o verificata.\n\n` +
  `Primo incremento suggerito: **circa 200 nuove frasi curate** per famiglie supportate (passaggi, rilascio del tiro, parate definitive, gol e sanzioni), con stessa guardia verificabile. Nessuna nuova variante è generata da questo audit. Poi 2.300 varianti curate sono fattibili come successivo progetto editoriale: misurare famiglie realmente frequenti, ripetizioni e spazio di silenzio nel gioco; destinare **30–50 varianti alle molto frequenti**, non a tutti i 174 nomi evento. Esempio aritmetico: 20 famiglie ×40 =800, 40×20 =800, 60×10 =600, 20×5 =100: totale 2.300 su 140 famiglie soltanto se supportate. Non è una promessa di 140 famiglie già attive. Ogni variante deve avere costruzione/ritmo/punto di osservazione utile, stesso contratto di verità, controllo duplicati e revisione umana con lettura ad alta voce. Non sono state generate varianti cosmetiche. Le fonti discontinue non misurano la frequenza della telecronaca live.\n\n` +
  `## Famiglie e disponibilità dei fatti\n\n` +
  `direct = fatto osservabile presso un punto esistente; derived = va derivato e conservato in uno snapshot/raccoglitore; unsupported = fatto necessario non esposto o funzione assente. Non sono 174 integrazioni già implementate.\n\n` +
  `| Evento | Frasi | Allow | Guarded | Disabled | Fatti |\n| --- | ---: | ---: | ---: | ---: | --- |\n${eventRows}\n\n` +
  `## Indice per tutte le 798 frasi\n\n` +
  `Il JSON è il dettaglio normativo di questo audit (placeholder, requiredFacts, riferimenti e duplicati); la tabella consente di controllare la copertura di ogni ID. Sillabe e secondi usano i valori sostitutivi fissi.\n\n` +
  `| ID | Selezione | Caratteri | Nuclei stimati | Secondi stimati | Osservazioni specifiche |\n| --- | --- | ---: | ---: | ---: | --- |\n${detailRows}\n`;
await mkdir(out, { recursive: true });
for (const [file, value] of [['audit-database.json', JSON.stringify(report, null, 2) + '\n'], ['audit-database.md', md], ['eligibilita-v015.json', JSON.stringify(eligibility, null, 2) + '\n']]) await writeFile(path.join(out, file), value, 'utf8');
if (createHash('sha256').update(await readFile(SOURCE)).digest('hex') !== EXPECTED_SHA) throw new Error('Originale cambiato durante audit.');
console.log(JSON.stringify({ outputDirectory: out, sourceSha256: sha, ...summary }, null, 2));
