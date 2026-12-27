// Un dettaglio completa una battuta intera della stessa voce. Il fatto deve
// appartenere alla stessa azione e aggiungere un’informazione indipendente.
// La grammatica è assegnata all’incisione, mai ricostruita dalle sue parole.
const assi = new Map();
function associa(asse, fatti) {
  for (const f of fatti.split(' ')) {
    if (!assi.has(f)) assi.set(f, []);
    assi.get(f).push(...asse.split(' '));
  }
}
associa('distanzaDallaPorta', 'pass.centerReception pass.centerForwardReceived pass.perimeterReception');
associa('posizioneLaterale', 'pass.centralLane pass.wideReception');
associa('marcatura', 'pass.receiverInSpace pass.receiverCloselyMarked pass.receiverDoubleMarked');
associa('orientamento', 'pass.receiverFacingGoal');
associa('mano', 'pass.receiverLeftHanded');
associa('tempoResiduo', 'pass.latePossession');
associa('distanzaDallaPorta profondita origine ritorno', 'pass.returnedOutside pass.returnedFromCenter pass.returnedByCenterForward');
associa('ritorno ritmo', 'pass.directReturnToSender');
associa('origine portiere', 'pass.goalkeeperOutlet');
associa('portiere ritorno', 'pass.returnedToKeeper');
associa('origine', 'pass.fromWing');
associa('diagonale', 'pass.diagonal');
associa('metacampo', 'pass.attackingHalf pass.defensiveHalf');
associa('assetto', 'pass.doubleCenter');
associa('organico', 'pass.attackingExtraMan pass.shortHanded pass.fiveAgainstFive');
associa('cambioLato', 'pass.crossedWidth');
associa('lunghezza', 'pass.longConfirmed pass.shortConfirmed');
associa('profondita', 'pass.gainsDepth pass.goesBack');
associa('ritmo', 'pass.circulationEstablished shot.duringKeeperDescentAfterFeint gesture.actualPauseThenRestartMeasured');
associa('zona origine', 'shot.actualCloseRangeOrigin shot.distanceAtReleaseAboveConfiguredLongRangeThreshold');
associa('mano', 'shot.leftHandedAtRelease shot.rightHandedAtRelease');
associa('portiere', 'shot.goalkeeperOutOfPositionAtRelease shot.intoSideKeeperIsLeavingAtRelease');
associa('traiettoria', 'shot.lobFlagAtRelease shot.bounceObserved shot.defenderTouchObserved shot.goalkeeperTouchObserved trajectory.ballPassedBelowActualGoalkeeperArm');
associa('presa portiere', 'save.heldConfirmed save.actualReboundNotHeld');
associa('gesto ritmo', 'shot.firstTimeAtRelease');
associa('origine zona ritmo', 'shot.immediateAfterCenterFeed');
associa('origine traiettoria ritmo', 'shot.immediateAfterCrossPoolPass');
associa('origine portiere', 'shot.secondChanceAfterSave');
associa('origine legno', 'shot.secondChanceAfterPost shot.secondChanceAfterCrossbar');
associa('organico', 'shot.onePlayerAdvantageAtRelease shot.attackingNumericalAdvantage power_play_goal');
associa('ritmo margine', 'late_game score.closeFinalMinute');
associa('margine', 'one_goal_gap two_goal_gap team_leading team_trailing three_goal_run lead_extended');
associa('persona', 'player_hat_trick player_four_goals player_five_goals');

associa('zona', 'shot.insideSix shot.outsideSix shot.atTwoMetres foul.insideSix foul.outsideSix foul.atTwoMetres');
associa('posizioneLaterale', 'shot.centralLane shot.wideLane foul.centralLane foul.wideLane');
associa('organico', 'sanction.sixAgainstFive sanction.twoExtraPlayers');
associa('origine', 'sanction.atCenter sanction.onFastBreak');
associa('occasione organico', 'sanction.firstPowerPlay sanction.secondPowerPlay sanction.thirdPowerPlay');
associa('organico', 'reentry.backToEven reentry.backToFullStrength');
associa('esito', 'reentry.powerPlayExpiredScoreless reentry.powerPlayLostPossession');
associa('motivo', 'foul.attackPush foul.illegalScreen foul.insideTwoMetres foul.swamIntoDefender foul.stoppedArm');

const famiglieTiro = new Set(['shot', 'shot_lob', 'shot_beduina', 'shot_timing_disruption']);
const famiglieGol = new Set(['goal', 'equalizer', 'late_equalizer', 'lead_change', 'deficit_reduced', 'maximum_lead',
  'scoring_run', 'lead_extended', 'penalty_goal']);
const famiglia = p => famiglieTiro.has(p.event) ? 'shot' : famiglieGol.has(p.event) ? 'goal' : p.event;
const vietati = new Set(['player_name', 'historical_note', 'pregara']);
const ricevitoreInPrimoPiano = new Set();
for (const [prefisso, suffissi] of [
  ['w7v104_pass_', 'play_by_play_007'],
  ['w7v122_pass_', 'generico_05 centro_02 scarico_03'],
  ['w7v123_v123_azione_pass_', 'ricezione_01 ricezione_06 ricezione_09 cambio_lato_01 cambio_lato_05 lungo_02 lungo_05'],
  ['w7v123_v123_azione_pass_', 'lungo_11 lungo_12 centro_01 centro_04 centro_06 centro_07 centro_09'],
  ['w7v123_v123_azione_pass_', 'centro_12 centro_16 centro_17 centro_19 lungo_centro_02 perimetro_01 perimetro_03'],
  ['w7v123_v123_azione_pass_', 'perimetro_08 perimetro_10 circolazione_perimetro_01 ritorno_esterno_02 ritorno_esterno_lungo_08'],
  ['bordovasca_', 'riceve_fuori'],
  ['diretta207_', '01_1 01_2 03_1 03_2 03_3'],
  ['live218_', 'ritorno_tre'],
  ['v218_ps_', '010_perimetro 013_perimetro 020_perimetro 043_lancio 049_boa 050_boa 055_boa'],
  ['v218_ps_', '057_boa 063_centro 068_centro 070_boa 086_uscita 105_rilancio 115_rilancio_lungo'],
]) {
  for (const id of suffissi.split(' ')) ricevitoreInPrimoPiano.add(prefisso + id);
}

// Queste seconde battute sono già nel repertorio: le liste includono soltanto
// registrazioni che enunciano una coordinata distinta e reggono dopo una pausa.
const dettagliEditi = new Map();
function dettagli(dimensione, prefisso, suffissi) {
  for (const id of suffissi.split(' ')) dettagliEditi.set(prefisso + id, dimensione);
}
dettagli('traiettoria', 'v218_ps_', '022_cambio_lato 024_cambio_lato 026_cambio_lato 028_cambio_lato 029_cambio_lato 030_cambio_lato 031_cambio_lato 036_lancio 037_lancio 038_lancio 039_lancio 040_lancio 041_lancio 042_lancio 043_lancio');
dettagli('zona', 'v218_ps_', '010_perimetro 011_perimetro 012_perimetro 013_perimetro 014_perimetro 015_perimetro 016_perimetro 049_boa 050_boa 051_boa 052_boa 054_boa 055_boa 056_boa 057_boa 058_boa 059_boa 060_boa 061_centro 062_centro 063_centro 064_centro 066_centro 067_centro 068_centro');
dettagli('ritorno', 'v218_ps_', '088_ritorno 089_ritorno 090_ritorno 092_ritorno 093_ritorno 095_ritorno 098_ritorno 099_ritorno');
dettagli('origine', 'v218_ps_', '104_rilancio 105_rilancio 106_rilancio 107_rilancio 109_rilancio 111_rilancio 113_rilancio');
dettagli('zona', 'bordovasca_', 'riceve_fuori boa_breve palla_da_sotto');
dettagli('traiettoria', 'bordovasca_', 'traversa_vasca lungo_ricevuto');
dettagli('zona', 'diretta207_', '01_1 01_2 01_3 01_4 03_1 03_2 03_3 03_4 04_1 04_2 04_3 04_4');
dettagli('traiettoria', 'diretta207_', '02_1 02_2 02_4 06_1 06_2 06_3');
dettagli('traiettoria', 'live218_', 'laterale_uno laterale_due');
dettagli('origine', 'live218_', 'rilancio_due');
dettagli('ritorno', 'live218_', 'ritorno_uno ritorno_due');
dettagli('zona', 'live218_', 'scarico_uno scarico_due');
dettagli('presa', 'w7v123_v123_azione_save_respinta_', '03 05 10 15');
dettagli('presa', 'w7v123_v123_contesto_parata_presa_', '03 04');
dettagli('presa', 'w7v123_v123_azione_save_presa_', '04 08 19');

const azione = 'w7v123_v123_azione_', contesto = 'w7v123_v123_contesto_';
dettagli('margine', azione + 'goal_pareggio_', '01 02 06 16');
dettagli('margine', azione + 'goal_vantaggio_', '01 03 06 12 14 22');
dettagli('margine', azione + 'goal_ritardo_ridotto_', '01 02 03 05 07 08 09 10 13 17 18');
dettagli('margine', azione + 'goal_massimo_vantaggio_', '01 02 03 06 07 09 12 14');
dettagli('margine', contesto + 'fine_periodo_un_gol_', '02 04 08 10');
dettagli('margine', contesto + 'fine_periodo_due_gol_', '02 05');
dettagli('margine', contesto + 'parata_finale_avanti_un_gol_', '02 03 07 08');
dettagli('margine', contesto + 'timeout_finale_un_gol_', '01 03 06 08 09');
dettagli('margine', contesto + 'timeout_finale_avanti_due_', '04 06 09');
dettagli('margine', contesto + 'espulsione_avanti_due_', '02 05');
dettagli('margine', contesto + 'rigore_assegnato_due_gol_', '03 08');
dettagli('margine', 'w7v122_timeout_finale_stretto_', '03');
dettagli('persona', 'v218_goal_goal_tripletta_a_', '01 02');
dettagli('persona', 'live218_', 'tripletta poker cinquina');
dettagli('presa', 'w7v104_save_play_by_play_', '001 002');
dettagli('presa', 'w7v122_save_', 'presa_03 respinta_01 respinta_05 respinta_06');
dettagli('presa', 'v218_save_save_respinta_a_', '01 03');
dettagli('presa', 'live218_', 'trattiene respinge');
dettagli('gesto', 'w7v121_shot_', 'beduina sciarpa colonnello schizzo rovesciata');
dettagli('traiettoria', 'w7v121_shot_', 'lob');
dettagli('mano', 'v218_shot_shot_', 'mancino_a_01 destro_a_02');
dettagli('gesto', 'v218_shot_shot_', 'polso_a_03 beduina_a_02');
dettagli('zona', 'live218_', 'centro_tiro');
dettagli('organico', 'v218_shot_shot_superiorita_a_', '01 02');
dettagli('organico', 'vasca221_exclusion_', '07 08');
dettagli('occasione', 'vasca221_exclusion_', '09 10 11');
dettagli('organico', 'vasca221_player_returned_', '04 05');
dettagli('esito', 'vasca221_player_returned_', '07');

const classiAzione = new Set(['pass', 'shot', 'goal', 'save', 'block', 'post', 'crossbar', 'ordinary_foul', 'offensive_foul',
  'penalty_saved', 'penalty_awarded', 'exclusion', 'second_personal_foul', 'third_personal_foul', 'player_returned', 'interception', 'steal', 'center_steal', 'goalkeeper_restart',
  'shot_clock_low', 'period_start', 'period_end', 'timeout', 'match_end', 'match_end_draw', 'replay']);

// La voce pronuncia il ricevitore del passaggio e il tiratore della conclusione.
// Per una coda ellittica («È marcato stretto») serve il suo antecedente.
// Sulla parata il protagonista cambia: dopo «il portiere...» resta il portiere.
const ellissiRicevitore = new Set(('002 004 005 006 007 010 013 015 016 017 018 019 022 023 025 027 '
  + '032 033 034 035 038 073 085 129').split(' ').map(n => 'raccordo218_' + n));
// «Chi riceve ha spazio» presenta il proprio referente. «Non gli lasciano
// respiro» lo presuppone. «In profondità» descrive il percorso della palla.
function richiedeAntecedente(p) {
  if (p.raccordo?.posizione !== 'dettaglio' || p.raccordo.antecedente === false) return null;
  if (p.event === 'pass' && /^raccordo218_\d{3}$/.test(p.id) && Number(p.id.slice(-3)) <= 143) {
    // «Lo trova in fascia», «lo serve più avanti»: il ricevitore è l’oggetto.
    // Messe dopo il suo cognome, queste code gli attribuirebbero il passaggio.
    if (p.id === 'raccordo218_040' || p.id === 'raccordo218_083') return 'passatore';
    return ellissiRicevitore.has(p.id) ? 'ricevitore' : null;
  }
  return p.raccordo.riferitoA;
}
function soggettoIntrodotto(p, tipo) {
  if (p.raccordo?.posizione === 'apertura') return p.raccordo.riferitoA;
  if (tipo === 'shot') return 'tiratore';
  if (tipo === 'goal') return 'squadra';
  if (tipo === 'save' || tipo === 'penalty_saved' || tipo === 'goalkeeper_restart') return 'portiere';
  if (tipo === 'pass' && ricevitoreInPrimoPiano.has(p.id)) return 'ricevitore';
  return null;
}
function profilo(p) {
  const tipo = famiglia(p);
  const nomeRicevitore = p.kind === 'player_name' && p.event === 'pass' && p.subject?.role === 'receiver';
  if (!classiAzione.has(tipo) || p.matchEligible === false || p.mode === 'disabled' || vietati.has(p.kind) && !nomeRicevitore
      || p.semanticGroup === 'gol:tabellone' || p.requiredFacts?.some(f => f.startsWith('score.afterForScorer.'))) return null;
  const dimensioni = new Set();
  for (const f of p.requiredFacts || []) {
    if (assi.has(f)) for (const a of assi.get(f)) dimensioni.add(a);
    if (f.startsWith('score.') || f.startsWith('history.')) dimensioni.add('margine');
    if (f.startsWith('shot.gesture.') || f === 'shot.gestureIsBeduina') {
      dimensioni.add('gesto');
      if (/beduina|sciarpa|rovesciata/i.test(f)) dimensioni.add('orientamento');
    }
  }
  if (p.raccordo?.posizione === 'apertura') dimensioni.add(p.raccordo.dimensione);
  const nuovo = p.raccordo?.posizione === 'dettaglio';
  const dettaglio = nuovo ? p.raccordo.dimensione : dettagliEditi.get(p.id);
  // Nello spazio di vasca lunghezza del passaggio, cambio lato e avanzamento
  // sono misure diverse. Lo stesso vale per distanza dai pali e fascia laterale.
  const categoriaGenerale = tipo === 'pass' && dimensioni.size &&
    (dettaglio === 'zona' || dettaglio === 'traiettoria'
      || dettaglio === 'ritmo' && dimensioni.has('tempoResiduo'));
  if (dettaglio && !categoriaGenerale) dimensioni.add(dettaglio);
  return { tipo, dimensioni, dettaglio, nuovo, nomeRicevitore,
    soggetto: nomeRicevitore ? 'ricevitore' : soggettoIntrodotto(p, tipo), richiede: richiedeAntecedente(p) };
}

function compatibili(apertura, chiusa) {
  if (!chiusa.dettaglio || apertura.nuovo) return false;
  // «Di Fulvio. Ha spazio!» ha un soggetto inequivoco. Dopo il cognome
  // queste code ellittiche valgono più di un altro richiamo al «compagno».
  if (apertura.nomeRicevitore && (!chiusa.nuovo || chiusa.richiede !== 'ricevitore')) return false;
  if (chiusa.richiede && chiusa.richiede !== apertura.soggetto) return false;
  for (const asse of chiusa.dimensioni) if (apertura.dimensioni.has(asse)) return false;
  return true;
}

export function creaIndiceRaccordi(frasi) {
  const schede = new Map(), code = new Map();
  for (const p of frasi) {
    const scheda = profilo(p);
    if (!scheda) continue;
    schede.set(p, scheda);
    if (scheda.dettaglio) {
      const tipo = p.speaker + ':' + scheda.tipo;
      if (!code.has(tipo)) code.set(tipo, []);
      code.get(tipo).push(p);
    }
  }
  return function* raccordiPer(apertura) {
    const prima = schede.get(apertura);
    if (!prima || prima.nuovo) return;
    for (const p of code.get(apertura.speaker + ':' + prima.tipo) || []) {
      if (p !== apertura && compatibili(prima, schede.get(p))) yield p;
    }
  };
}
