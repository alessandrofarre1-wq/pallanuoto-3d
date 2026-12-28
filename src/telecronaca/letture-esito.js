// Le stesse incisioni brevi possono completare un tiro oppure il suo esito.
// Si riusano solo le parole autonome sotto elencate. «Col mancino!» dopo
// «La blocca!» attribuirebbe la mano al portiere, perciò sulla parata occorre
// una frase col tiratore esplicito o una coordinata neutra del tiro.
const eventiFallo = ['ordinary_foul', 'offensive_foul'];
const sanzioni = ['exclusion', 'second_personal_foul', 'third_personal_foul'];
const conferma = {
  shot: ['shot.actualRelease', 'shot.shooterSnapshot'],
  goal: ['goal.confirmed'],
  save: ['shot.goalkeeperContactConfirmed', 'contact.playerIsGoalkeeper', 'shot.finalOutcomeResolved', 'shot.finalOutcomeNoGoal'],
  ordinary_foul: ['foul.ordinaryConfirmed'],
  offensive_foul: ['foul.offensiveConfirmed', 'possession.awardedToOpponent'],
  exclusion: ['sanction.exclusionConfirmed'],
  second_personal_foul: ['sanction.exclusionConfirmed'],
  third_personal_foul: ['sanction.exclusionConfirmed'],
};
const letture = [];
function registra(eventi, dimensione, fatto, numeri, prefisso = 'raccordo218_') {
  letture.push({ eventi, dimensione, fatto, ids: numeri.split(' ').map(n => prefisso + n) });
}

// Sul rilascio, sul gol o sul fischio il punto non è necessariamente quello
// dell’ultimo passaggio. Le coordinate arrivano di nuovo da quell’evento.
for (const [eventi, famiglia] of [[['shot'], 'shot'], [eventiFallo, 'foul']]) {
  registra(eventi, 'posizioneLaterale', famiglia + '.centralLane', '050 051 054 057');
  registra(eventi, 'posizioneLaterale', famiglia + '.wideLane', '043');
  registra(eventi, 'zona', famiglia + '.atTwoMetres', '060 062 064');
  registra(eventi, 'zona', famiglia + '.outsideSix', '068');
}
registra(['goal', 'save'], 'zona', 'shot.actualCloseRangeOrigin', '115 116 160 163');
registra(['goal', 'save'], 'zona', 'shot.distanceAtReleaseAboveConfiguredLongRangeThreshold', '103 152 153 155');
registra(['goal'], 'mano', 'shot.leftHandedAtRelease', '146');
registra(['goal'], 'mano', 'shot.rightHandedAtRelease', '150');
registra(['goal', 'save'], 'origine', 'shot.immediateAfterCenterFeed', '165');
registra(['goal', 'save'], 'origine', 'shot.immediateAfterCrossPoolPass', '169 170 171');
registra(['goal'], 'traiettoria', 'shot.bounceObserved', '187 188 190');
registra(['shot', 'goal'], 'organico', 'shot.onePlayerAdvantageAtRelease', '204 206');
// Dopo la rete, il dettaglio dice da dove ha tirato l’attaccante. «Sulla
// fascia!» da solo potrebbe invece sembrare il punto in cui è entrata.
registra(['goal'], 'zona', 'shot.actualCloseRangeOrigin', '031 032', 'esito218_');
registra(['goal'], 'zona', 'shot.distanceAtReleaseAboveConfiguredLongRangeThreshold', '033 034', 'esito218_');
registra(['goal'], 'mano', 'shot.leftHandedAtRelease', '035', 'esito218_');
registra(['goal'], 'mano', 'shot.rightHandedAtRelease', '038', 'esito218_');
registra(['goal'], 'traiettoria', 'shot.lobFlagAtRelease', '011 044', 'esito218_');
registra(['goal'], 'origine', 'shot.immediateAfterCenterFeed', '039 040', 'esito218_');
registra(['goal'], 'origine', 'shot.immediateAfterCrossPoolPass', '041 042', 'esito218_');
registra(['goal'], 'organico', 'shot.onePlayerAdvantageAtRelease', '046', 'esito218_');
registra(['goal'], 'portiere', 'shot.secondChanceAfterSave', '049', 'esito218_');
registra(['save'], 'zona', 'shot.actualCloseRangeOrigin', '055', 'esito218_');
registra(['save'], 'origine', 'shot.immediateAfterCenterFeed', '064', 'esito218_');
registra(['save'], 'origine', 'shot.immediateAfterCrossPoolPass', '065 066', 'esito218_');
registra(['save'], 'ritmo', 'shot.duringKeeperDescentAfterFeint', '077', 'esito218_');
registra(sanzioni, 'organico', 'sanction.sixAgainstFive', '020', 'esito218_');
// Tutte e tre le sanzioni possono aprire la stessa chance numerica.
// Una seconda o terza espulsione conserva la notizia personale in apertura.
for (const [dimensione, fatto, id] of [
  ['organico', 'sanction.sixAgainstFive', '07'], ['organico', 'sanction.twoExtraPlayers', '08'],
  ['occasione', 'sanction.firstPowerPlay', '09'], ['occasione', 'sanction.secondPowerPlay', '10'],
  ['occasione', 'sanction.thirdPowerPlay', '11'],
]) registra(sanzioni.slice(1), dimensione, fatto, id, 'vasca221_exclusion_');
registra([...eventiFallo, ...sanzioni], 'tempoResiduo', 'score.closeFinalMinute', '200 201 202 203');

export function dettagliDiEsito(frasi) {
  const indice = new Map(frasi.map(p => [p.id, p]));
  const dettagli = [];
  for (const {eventi, dimensione, fatto, ids} of letture) for (const id of ids) {
    const originale = indice.get(id);
    if (!originale || originale.speaker !== 'play_by_play' || originale.mode === 'disabled') continue;
    for (const event of eventi) {
      // La prima incisione conferma sempre l’azione, la seconda può indicare
      // soltanto la circostanza. La manifestazione audio resta una sola.
      if (originale.event === event && originale.requiredFacts.includes(fatto)) continue;
      dettagli.push({
        ...originale, id: event + ':' + id, clipId: originale.clipId || id, event,
        requiredFacts: [...conferma[event], fatto], family: 'diretta:' + event,
        raccordo: { dimensione, posizione: 'dettaglio', antecedente: false },
        semanticGroup: event + ':' + dimensione,
        curazione: { ...originale.curazione, semanticGroup: event + ':' + dimensione },
      });
    }
  }
  // L'entrata al centro resta la stessa se il tiro immediato finisce in rete.
  // La regia può così usare la stessa registrazione dopo il gol o dopo la presa.
  const entrata = indice.get('ed_fed_tecnica_palla_centro');
  if (entrata) dettagli.push({
    ...entrata, id: 'goal:' + entrata.id, clipId: entrata.id, event: 'goal',
    requiredFacts: ['goal.confirmed', 'shot.immediateAfterCenterFeed'],
  });
  return dettagli;
}
