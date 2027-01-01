// Un presupposto di regia non è necessariamente qualcosa che la voce ha detto.
// Ad esempio, ogni analisi su una presa richiede il portiere in controllo, ma
// una frase sulla palombella può spiegare solo la traiettoria.
const aspetti = new Map([
  ['pass.crossedWidth', 'cambio-lato'], ['shot.immediateAfterCrossPoolPass', 'cambio-lato'],
  ['pass.longConfirmed', 'distanza'], ['shot.actualCloseRangeOrigin', 'distanza'],
  ['shot.distanceAtReleaseAboveConfiguredLongRangeThreshold', 'distanza'],
  ['pass.shortConfirmed', 'distanza'], ['pass.attackingExtraMan', 'superiorita'],
  ['pass.shortHanded', 'inferiorita'], ['pass.fiveAgainstFive', 'cinque-contro-cinque'],
  ['pass.fromWing', 'ala'], ['pass.centralLane', 'fascia'], ['pass.wideReception', 'fascia'],
  ['pass.gainsDepth', 'profondita'], ['pass.goesBack', 'profondita'], ['pass.diagonal', 'diagonale'],
  ['pass.returnedToKeeper', 'ritorno-portiere'], ['pass.receiverFacingGoal', 'orientamento'],
  ['pass.receiverCloselyMarked', 'marcatura'], ['pass.receiverInSpace', 'marcatura'],
  ['pass.receiverDoubleMarked', 'marcatura'], ['pass.doubleCenter', 'doppio-centro'],
  ['pass.attackingHalf', 'meta-campo'], ['pass.defensiveHalf', 'meta-campo'],
  ['pass.receiverLeftHanded', 'mano'], ['pass.latePossession', 'tempo-possesso'],
  ['pass.perimeterReception', 'perimetro'], ['pass.goalkeeperOutlet', 'rilancio'],
  ['pass.directReturnToSender', 'ritorno'], ['pass.centerReception', 'boa'],
  ['pass.centerForwardReceived', 'boa'], ['shot.immediateAfterCenterFeed', 'boa'],
  ['pass.returnedOutside', 'scarico'], ['pass.returnedFromCenter', 'scarico'], ['pass.returnedByCenterForward', 'scarico'],
  ['shot.secondChanceAfterPost', 'ribattuta-dal-palo'], ['shot.secondChanceAfterCrossbar', 'ribattuta-dalla-traversa'],
  ['save.actualReboundNotHeld', 'respinta'], ['shot.secondChanceAfterSave', 'seconda-occasione'],
  ['shot.attackingNumericalAdvantage', 'superiorita'], ['shot.onePlayerAdvantageAtRelease', 'superiorita'],
  ['power_play_goal', 'superiorita'], ['shot.bounceObserved', 'rimbalzo'], ['shot.wasRegulationPenalty', 'rigore'],
  ['shot.lobFlagAtRelease', 'palombella'], ['shot.gestureIsBeduina', 'beduina'],
  ['shot.leftHandedAtRelease', 'mano'], ['shot.rightHandedAtRelease', 'mano'],
  ['shot.goalkeeperOutOfPositionAtRelease', 'posizione-portiere'],
  ['shot.goalkeeperTouchObserved', 'tocco-portiere'], ['shot.defenderTouchObserved', 'deviazione-difensore'],
  ['trajectory.ballPassedBelowActualGoalkeeperArm', 'sotto-braccio'],
  ['gesture.actualPauseThenRestartMeasured', 'controtempo'], ['shot.intoSideKeeperIsLeavingAtRelease', 'lato-libero'],
  ['shot.duringKeeperDescentAfterFeint', 'ricaduta-portiere'],
  ['player_hat_trick', 'gol-personali'], ['player_four_goals', 'gol-personali'], ['player_five_goals', 'gol-personali'],
  ['score.isLevelAfter', 'pareggio'], ['score.levelAfterMultiGoalDeficit', 'rimonta'],
  ['score.scoringTeamLeadingAfter', 'vantaggio'], ['score.leadReversed', 'sorpasso'],
  ['score.teamStillTrailingBySmallerMargin', 'distacco'], ['history.currentMarginIsNewMaximumForTeam', 'margine'],
  ['history.consecutiveGoalsSameTeam', 'parziale'], ['score.closeFinalMinute', 'tempo'],
  ['tactics.pressureToSpace', 'uscita-dalla-marcatura'], ['tactics.switchToSpace', 'spazio-sul-lato-opposto'],
  ['pass.chainAdvancingReturn', 'uno-due-in-avanzamento'], ['pass.chainOutOfDouble', 'raddoppio'],
  ['pass.chainFourPlayers', 'tre-scambi'], ['tactics.advancingReturnFree', 'spazio-dopo-uno-due'],
  ['tactics.doubleToSpace', 'ricevente-libero-dopo-raddoppio'], ['tactics.fourthPlayerFree', 'spazio-al-quarto-uomo'],
  ['tactics.thirdManFree', 'spazio-al-terzo-uomo'], ['tactics.finishAfterCenterOut', 'tiro-sullo-scarico'],
  ['tactics.repeatHeldOutside', 'prese-da-fuori'], ['tactics.repeatExtraManOutside', 'scelte-in-superiorita'],
  ['tactics.foulOnMarkedReceiver', 'marcatura-prima-del-fischio'],
  ['one_goal_gap', 'punteggio'], ['two_goal_gap', 'punteggio'],
]);

export function aspettiDellaFrase(p) {
  if (!p || p.kind === 'player_name') return [];
  const fatti = p.requiredFacts || [], temi = [];
  for (const f of fatti) {
    const tema = aspetti.get(f);
    if (tema) temi.push(tema);
    else if (f.startsWith('stats.powerPlay.goalsOfChances.') || f.startsWith('stats.penalty.goalsOfChances.')) temi.push('efficacia-di-squadra');
    else if (f.startsWith('score.afterForScorer.')) temi.push('punteggio');
    else if (f.startsWith('shot.gesture.') && f !== 'shot.gesture.shot') temi.push(f.slice('shot.gesture.'.length));
    else if (f === 'save.heldConfirmed' && (p.speaker === 'play_by_play' || p.semanticGroup === 'save:presa')) temi.push('presa');
  }
  return temi;
}

// La memoria contiene solo i frammenti realmente entrati in voce: una seconda
// frase annullata prima del suo attacco rimane disponibile per il tecnico.
export function aspettiGiaRaccontati(event, history, byId) {
  if (event.chainId == null) return null;
  const chiamate = history.filter(h => h.chainId === event.chainId && h.speaker === 'play_by_play');
  if (!chiamate.length) return null;
  const detti = new Set();
  for (const h of chiamate) for (const parte of h.parts || [h]) {
    for (const tema of aspettiDellaFrase(byId.get(parte.phraseId))) detti.add(tema);
  }
  return detti;
}

export function aggiungeUnAspetto(frase, detti) {
  return frase.speaker === 'analyst' && frase.editorialKind === 'analysis'
    && aspettiDellaFrase(frase).some(tema => !detti.has(tema));
}
