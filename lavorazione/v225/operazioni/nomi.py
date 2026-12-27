from pathlib import Path
src=Path('src/telecronaca')
p=src/'nomi.js';s=p.read_text()
anchor="  gol,\n"
voci={
  "esclusione_nominale":"{ events: ['exclusion', 'second_personal_foul'], role: 'actor', semanticGroup: 'sanzione:espulso',\n    facts: ['sanction.exclusionConfirmed', 'sanction.playerIdentityConfirmed', 'sanction.personalFoulCountBelowThree', 'sanction.notPermanentExit'] }",
  "presa_nominale":"{ event: 'save', ...EVENTI.save, semanticGroup: 'save:presa:portiere', facts: [...EVENTI.save.facts, 'save.heldConfirmed'] }",
  "respinta_nominale":"{ event: 'save', ...EVENTI.save, semanticGroup: 'save:respinta:portiere', facts: [...EVENTI.save.facts, 'save.actualReboundNotHeld'] }",
  "rigore_parato_nominale":"{ event: 'penalty_saved', ...EVENTI.save, semanticGroup: 'rigore:parata:portiere', facts: [...EVENTI.save.facts, 'shot.wasRegulationPenalty'] }",
  "serie_parata_nominale":"{ event: 'shootout_save', role: 'goalkeeper', semanticGroup: 'serie:parata:portiere', facts: ['shootout.currentAttemptResolvedAsNoGoal', 'shootout.goalkeeperSaveConfirmed'] }",
  "fuori_nominale":"{ event: 'shot_wide', role: 'shooter', semanticGroup: 'tiro:fuori:tiratore',\n    facts: ['shot.finalOutcomeResolved', 'shot.finalOutcomeOutsideGoalFrame'] }",
  "legno_nominale":"{ events: ['post', 'crossbar'], role: 'shooter', semanticGroup: 'tiro:legno:tiratore',\n    facts: ['shot.actualGoalFrameContact', 'contact.correctGoalFramePart'] }"
}
assert s.count(anchor)==1
for key,spec in voci.items():
    if '  '+key+':' not in s: s=s.replace(anchor,anchor+'  '+key+': '+spec+',\n')
s=s.replace('const events = lettura ? [lettura.event]', 'const events = lettura ? (lettura.events || [lettura.event])')
p.write_text(s)
p=src/'selettore.js';s=p.read_text()
marker="const momentiDecisivi = new Set("
assert s.count(marker)==1
if "function famigliaEsitoNominale(" not in s:
    at=s.index('//',s.index(marker))
    helper="""// Il palo e la traversa condividono la stessa lettura «legno». Un cognome
// appena sentito su uno dei due lascia spazio alla descrizione del successivo.
function famigliaEsitoNominale(type) {
  if (isGoalEvent({ type })) return 'goal';
  if (['post', 'crossbar'].includes(type)) return 'legno';
  if (['exclusion', 'second_personal_foul'].includes(type)) return 'exclusion';
  if (['shot_wide', 'save', 'penalty_saved', 'shootout_save'].includes(type)) return type;
  return null;
}

"""
    s=s[:at]+helper+s[at:]
s=s.replace("'shootout_goal', 'shootout_save']);","'shootout_goal', 'shootout_save', 'shot_wide']);",1)
at=s.index('    let rilievo = Math.max(...pool.map(c => priorita(c.phrase)));')
before=s[:at]; after=s[at:];end=after.index('        // Il primo esito')
new="""    let rilievo = Math.max(...pool.map(c => priorita(c.phrase)));
    const rete = types.includes('goal');
    const gruppoEsito = rete ? 'goal' : famigliaEsitoNominale(event.type);
    if (decisivo && rilievo < 3 && gruppoEsito) {
      const nominali = pool.filter(c => c.phrase.kind === 'azione_con_nome');
      if (nominali.length) {
        const precedenti = history.filter(h => h.speaker === 'play_by_play'
          && famigliaEsitoNominale(h.eventType) === gruppoEsito).slice(-2);
"""
s=before+new+after[end:]
p.write_text(s)
