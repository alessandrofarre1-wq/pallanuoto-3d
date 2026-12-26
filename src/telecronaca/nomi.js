// Una chiamata autonoma preregistrata: mai ritagli, sillabe o testo da pronunciare.
// La calottina e il corpo cambiano. Il binding usa la squadra e la scheda del convocato.
const EVENTI = Object.freeze({
  pass: { role: 'receiver', facts: ['pass.receptionConfirmed', 'pass.sameSequenceIdentity'] },
  shot: { role: 'shooter', facts: ['shot.actualRelease', 'shot.shooterSnapshot'] },
  save: { role: 'goalkeeper', facts: ['shot.goalkeeperContactConfirmed', 'contact.playerIsGoalkeeper', 'shot.finalOutcomeResolved', 'shot.finalOutcomeNoGoal'] },
});
const LETTURE = {
  ricezione: { event: 'pass', ...EVENTI.pass },
  pericolo: { event: 'pass', role: 'receiver', facts: [...EVENTI.pass.facts, 'pass.centerReception'] },
  tiro: { event: 'shot', ...EVENTI.shot },
  gol: { event: 'goal', role: 'shooter', facts: ['goal.confirmed', 'goal.correctScoringTeamAndScorer'] },
};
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
    const events = lettura ? [lettura.event] : clip.event == null || clip.event === 'player_name' ? Object.keys(EVENTI) : [clip.event];
    const subjects = Array.isArray(clip.subjectIds) ? clip.subjectIds : [clip.subjectId];
    for (const event of events) {
      if (typeof event !== 'string' || !lettura && !Object.hasOwn(EVENTI, event)) continue;
      const config = lettura || EVENTI[event];
      if (!config || (clip.subjectRole != null && clip.subjectRole !== config.role)) continue;
      for (const identity of new Set(subjects.flatMap(subject => bindings.get(subject) || []))) {
        const id = `${clipId}:${event}:${identity}`;
        if (seen.has(id)) continue;
        seen.add(id);
        phrases.push(Object.freeze({
          id, event, speaker: clip.speaker, text: clip.text, mode: 'guarded',
          kind: 'player_name', clipId, ...(lettura ? { audioId: clipId, delivery, relevance: delivery === 'ricezione' ? 1 : 2 } : {}), family: `v121:nome:${event}`, cooldownMs: 12000,
          subject: Object.freeze({ role: config.role, id: identity }),
          requiredFacts: Object.freeze([...config.facts]),
        }));
      }
    }
  }
  return Object.freeze(phrases);
}
