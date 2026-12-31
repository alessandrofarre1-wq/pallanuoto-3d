// Un fatto tecnico breve può proseguire una ricezione già narrata da A.
const incisioni = new Set(['live218_ritorno_orus', 'v218_ps_143_ritorno',
  'bordovasca_scivola_difesa', 'diretta207_13_2', 'diretta207_13_3']);

// Solo queste incisioni descrivono al passato il passaggio appena visto.
// «Chi riceve adesso» cesserebbe di essere vero alla ricezione seguente.
export const concludeScambio = p => [
  'acqua280_pass_pressure-to-space_02', 'acqua280_pass_pressure-to-space_04',
  'acqua280_pass_switch-to-space_03', 'acqua280_pass_switch-to-space_05',
].includes(p.id);

export function fraseDiConsegna(p) {
  return (p.event === 'pass' || p.event === 'ordinary_foul' && p.requiredFacts?.includes('tactics.foulOnMarkedReceiver')) && p.speaker === 'analyst' && p.editorialKind === 'analysis'
    && (p.editorialReason === 'replica-breve-sul-possesso' || incisioni.has(p.id) || p.requiredFacts?.some(f => f.startsWith('tactics.')
      || f === 'pass.directReturnToSender' || f === 'pass.crossedWidth'));
}

export function finestraScambioBreve(stato) {
  return stato.phase === 'live' && stato.state === 'play' && !stato.shootout && !stato.tightFinish
    && stato.ball?.state === 'held' && !stato.ball.freeThrow && (stato.quietAnalysisAllowed || stato.shortPassAnalysisAllowed);
}

export function eIlTurnoDelTecnico(evento, stato, ultima, ora) {
  if (evento.highlight || ultima?.eventType !== 'pass' || ultima.speaker !== 'play_by_play'
      || !ultima.chainId || ora < ultima.time || ora - ultima.time > 7000) return false;
  const giaRaccontato = ultima.chainId === evento.previousPassChainId || evento.recentPassChainIds?.includes(ultima.chainId);
  if (!giaRaccontato) return false;
  if (evento.type === 'ordinary_foul') return finestraFalloMarcato(evento, stato);
  return evento.type === 'pass' && finestraScambioBreve(stato) && !!evento.subjectIds?.receiver
    && stato.ball.holder?.identity === evento.subjectIds.receiver;
}

// Se A ha chiamato il fischio, B può ricordare com'era marcato il ricevente.
// Il tempo fermo non basta: deve essere proprio la sua punizione, oppure la
// primissima fase della ripresa, con gli stessi giocatori ed il pallone sicuro.
export function finestraFalloMarcato(evento, stato) {
  if (evento.type !== 'ordinary_foul' || !evento.facts?.includes('tactics.foulOnMarkedReceiver')) return false;
  const prima=evento.context, vittima=prima.ball?.holder, delta=stato.gameTime-prima.gameTime;
  if (!vittima?.identity || stato.possession !== vittima.team || prima.period !== stato.period
      || delta < 0 || delta > 2 || stato.shootout
      || !stato.teams?.find(t=>t.idx===vittima.team)?.players.some(p=>!p.excluded&&p.identity===vittima.identity)) return false;
  const palla=stato.ball;
  if(palla?.state==='held' && palla.freeThrow && palla.holder?.identity===vittima.identity){
    return ['stop','play'].includes(stato.state) && ['live','pause'].includes(stato.phase);
  }
  if (palla?.state === 'flight') return palla.kind === 'pass' && palla.shooter?.identity === vittima.identity
    && stato.phase === 'live' && stato.state === 'play' && stato.quietAnalysisAllowed === true;
  return !palla?.freeThrow && finestraScambioBreve(stato);
}
