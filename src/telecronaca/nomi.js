// Una chiamata autonoma preregistrata: mai ritagli, sillabe o testo da pronunciare.
// La calottina e il corpo cambiano. Il binding usa la squadra e la scheda del convocato.
const EVENTI = Object.freeze({
  pass: { role: 'receiver', facts: ['pass.receptionConfirmed', 'pass.sameSequenceIdentity'] },
  shot: { role: 'shooter', facts: ['shot.actualRelease', 'shot.shooterSnapshot'] },
  save: { role: 'goalkeeper', facts: ['shot.goalkeeperContactConfirmed', 'contact.playerIsGoalkeeper', 'shot.finalOutcomeResolved', 'shot.finalOutcomeNoGoal'] },
});
const gol = { event: 'goal', role: 'shooter', facts: ['goal.confirmed', 'goal.correctScoringTeamAndScorer'] };
const LETTURE = {
  ricezione: { event: 'pass', ...EVENTI.pass },
  pericolo: { event: 'pass', role: 'receiver', facts: [...EVENTI.pass.facts, 'pass.centerReception'] },
  tiro: { events: ['shot', 'crossbar'], ...EVENTI.shot },
  gol,
  legno_nominale: { event: 'post', role: 'shooter', semanticGroup: 'tiro:legno:tiratore',
    facts: ['shot.actualGoalFrameContact', 'contact.correctGoalFramePart'] },
  fuori_nominale: { event: 'shot_wide', role: 'shooter', semanticGroup: 'tiro:fuori:tiratore',
    facts: ['shot.finalOutcomeResolved', 'shot.finalOutcomeOutsideGoalFrame'] },
  serie_parata_nominale: { event: 'shootout_save', role: 'goalkeeper', semanticGroup: 'serie:parata:portiere', facts: ['shootout.currentAttemptResolvedAsNoGoal', 'shootout.goalkeeperSaveConfirmed'] },
  rigore_parato_nominale: { event: 'penalty_saved', ...EVENTI.save, semanticGroup: 'rigore:parata:portiere', facts: [...EVENTI.save.facts, 'shot.wasRegulationPenalty'] },
  respinta_nominale: { event: 'save', ...EVENTI.save, semanticGroup: 'save:respinta:portiere', facts: [...EVENTI.save.facts, 'save.actualReboundNotHeld'] },
  presa_nominale: { event: 'save', ...EVENTI.save, semanticGroup: 'save:presa:portiere', facts: [...EVENTI.save.facts, 'save.heldConfirmed'] },
  esclusione_nominale: { events: ['exclusion', 'second_personal_foul'], role: 'actor', semanticGroup: 'sanzione:espulso',
    facts: ['sanction.exclusionConfirmed', 'sanction.playerIdentityConfirmed', 'sanction.personalFoulCountBelowThree', 'sanction.notPermanentExit'] },
  rete_nominale: { ...gol, semanticGroup: 'goal:marcatore' },
  parata_nominale: { event: 'save', ...EVENTI.save, semanticGroup: 'save:portiere' },
};
// La lettura di tiro può identificare l’autore dopo l’annuncio completo della traversa.
const nomeDopoTraversa = { role: 'shooter', facts: ['shot.actualGoalFrameContact', 'contact.correctGoalFramePart'],
  raccordo: { posizione: 'dettaglio', dimensione: 'tiratore', antecedente: false } };
// Incisioni della diretta in cui si sente «compagno/compagni». Restano
// disponibili per le ricezioni anonime. Vale anche per il secondo frammento.
const passaggiAnonimi = new Set();
for (const [prefisso, numeri] of [
  ['w7v104_pass_play_by_play_', '002'],
  ['w7v122_pass_', 'generico_01 generico_03 generico_04 generico_05 lungo_01 lungo_03 scarico_03'],
  ['w7v123_v123_azione_pass_ricezione_', '01 03 05 07 08 09 12 13 14 15 16 20'],
  ['w7v123_v123_azione_pass_circolazione_', '02 04 08 10 11'],
  ['w7v123_v123_azione_pass_cambio_lato_', '01 05 12 15 20'],
  ['w7v123_v123_azione_pass_lungo_', '03 05 10 11 12 13 14 17'],
  ['w7v123_v123_azione_pass_centro_', '04 06 12 16 19'],
  ['w7v123_v123_azione_pass_lungo_centro_', '02 04 09'],
  ['w7v123_v123_azione_pass_perimetro_', '01 05 07 10'],
  ['w7v123_v123_azione_pass_circolazione_perimetro_', '01 03 10'],
  ['w7v123_v123_azione_pass_ritorno_esterno_', '02 05 07 10'],
  ['w7v123_v123_azione_pass_ritorno_esterno_lungo_', '02 08'],
  ['diretta207_', '01_1 06_3'],
  ['live218_', 'rilancio_due'],
  ['v218_ps_', '002_circolazione 029_cambio_lato 048_lancio 083_uscita 091_ritorno 095_ritorno 097_ritorno'],
  ['v218_ps_', '105_rilancio 106_rilancio 107_rilancio 109_rilancio 114_rilancio_lungo 118_rilancio_lungo 175_rilancio_lungo'],
  ['apertura218_', '001 003 004 011 016 023 032 033 044 045 073 092 095 104 109'],
  ['raccordo218_', '003 045 124 125 134'],
]) {
  for (const n of numeri.split(' ')) passaggiAnonimi.add(prefisso + n);
}

export function usaCompagno(frase) {
  return frase.event === 'pass' && passaggiAnonimi.has(frase.id);
}

const STESSA_PERSONA = new Map([
  ['PB11:PB11-dusan-mandic', 'SRB:p_faddb620ba708f7f'],
  ['PB11:PB11-milos-cuk', 'SRB:p_4a7322a90c290702'],
]);
const testo = value => typeof value === 'string' && value.trim() === value && value.length > 0 && !/[{}]/.test(value);

/** Solo i convocati reali, compresa la panchina. `players` sono corpi riutilizzati
 * e non bastano a ricostruire la rosa. Il nome breve del database conserva già
 * particelle, iniziali e disambiguanti: non viene ricavato dal nome completo. */
export function convocatiNomi(teams = []) {
  const found = new Map();
  for (const team of Array.isArray(teams) ? teams : []) {
    const code = team?.codice || team?.code || team?.short;
    if (typeof code !== 'string' || !/^(?:[A-Z]{3}|[A-Z]{2}\d{2})$/.test(code)) continue;
    const roster = Array.isArray(team.rosa) ? team.rosa : team.roster;
    if (!Array.isArray(roster)) continue;
    for (const player of roster) {
      const id = player?.id;
      const identity = id != null && String(id).trim() ? `${code}:${id}` : player?.identity;
      const name = player?.nome || player?.name;
      if (typeof identity !== 'string' || !identity.startsWith(`${code}:`) || identity === `${code}:` || !testo(name)) continue;
      if (player.senzaNome) continue;
      // Nei club il database riusa la scheda originale del nazionale. Una
      // calottina o un cognome uguali non identificano la persona.
      const nazionale = player.club === code && /^[A-Z]{3}$/.test(player.nazione) && player.id
        ? `${player.nazione}:${player.id}` : null;
      if (!found.has(identity)) found.set(identity, Object.freeze({ identity, name, ...(nazionale ? { nazionale } : {}) }));
    }
  }
  return Object.freeze([...found.values()]);
}

/** Manifest locale con `subjectId` o `subjectIds` espliciti. Una clip condivisa
 * da omonimi rimane lo stesso file, ma ogni frase ha una guardia per identità.
 * Una clip mancante o fuori rosa non produce candidati né richieste di rete. */
export function creaFrasiNomi({ manifest, teams = [] } = {}) {
  const roster = convocatiNomi(teams), bindings = new Map();
  for (const player of roster) {
    for (const key of new Set([player.identity, player.nazionale, STESSA_PERSONA.get(player.identity)].filter(Boolean))) {
      if (!bindings.has(key)) bindings.set(key, []);
      bindings.get(key).push(player.identity);
    }
  }
  const phrases = [], seen = new Set();
  for (const clip of Array.isArray(manifest?.clips) ? manifest.clips : []) {
    if (!clip || clip.speaker !== 'play_by_play' || !testo(clip.text) || !testo(clip.url)) continue;
    const clipId = clip.phraseId || clip.id;
    if (!testo(clipId)) continue;
    const delivery = clip.delivery;
    const lettura = delivery && Object.hasOwn(LETTURE, delivery) ? LETTURE[delivery] : null;
    if (delivery && !lettura) continue;
    const events = lettura ? (lettura.events || [lettura.event]) : clip.event == null || clip.event === 'player_name' ? Object.keys(EVENTI) : [clip.event];
    const subjects = Array.isArray(clip.subjectIds) ? clip.subjectIds : [clip.subjectId];
    for (const event of events) {
      if (typeof event !== 'string' || !lettura && !Object.hasOwn(EVENTI, event)) continue;
      const config = event === 'crossbar' && delivery === 'tiro' ? nomeDopoTraversa : lettura || EVENTI[event];
      if (!config || (clip.subjectRole != null && clip.subjectRole !== config.role)) continue;
      for (const identity of new Set(subjects.flatMap(subject => bindings.get(subject) || []))) {
        const id = `${clipId}:${event}:${identity}`;
        if (seen.has(id)) continue;
        seen.add(id);
        phrases.push(Object.freeze({
          id, event, speaker: clip.speaker, text: clip.text, mode: 'guarded',
          kind: lettura?.semanticGroup ? 'azione_con_nome' : 'player_name', clipId,
          ...(config.raccordo ? { raccordo: config.raccordo } : {}),
          ...(lettura ? { audioId: clipId, delivery, relevance: delivery === 'ricezione' ? 1 : 2 } : {}),
          ...(lettura?.semanticGroup ? {
            semanticGroup: lettura.semanticGroup,
            curazione: { matchEligible: true, editorialTier: 'preferred', editorialKind: 'outcome', editorialValue: 9,
              editorialReason: 'esito-e-protagonista', semanticGroup: lettura.semanticGroup },
          } : {}),
          family: lettura?.semanticGroup || `v121:nome:${event}`, cooldownMs: 12000,
          subject: Object.freeze({ role: config.role, id: identity }),
          requiredFacts: Object.freeze([...config.facts]),
        }));
      }
    }
  }
  return Object.freeze(phrases);
}
