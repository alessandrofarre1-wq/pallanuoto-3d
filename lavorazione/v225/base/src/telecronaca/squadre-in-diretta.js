import { isGoalEvent } from './regia.js';

const ruoliPerEvento = {
  save: ['keeperTeam', 'shot.goalkeeperContactConfirmed', 'contact.playerIsGoalkeeper'],
  offensive_foul: ['sanctionedTeam', 'foul.offensiveConfirmed', 'possession.awardedToOpponent'],
  penalty_awarded: ['attackingTeam', 'penalty.officiallyAwarded', 'penalty.attackingTeamAndVictimVerified'],
  shot_wide: ['attackingTeam', 'shot.finalOutcomeOutsideGoalFrame', 'shot.finalOutcomeResolved'],
  interception: ['recoveringTeam', 'recovery.playerAndTeamVerified', 'recovery.interceptionConfirmed'],
  center_steal: ['recoveringTeam', 'recovery.playerAndTeamVerified', 'recovery.centerDuelStealConfirmed'],
  sprint_won: ['recoveringTeam', 'sprint.possessionWinnerConfirmed', 'period.openingSprint'],
  corner_awarded: ['restartTeam', 'restart.teamVerified', 'restart.cornerAwardedConfirmed'],
  goalkeeper_restart: ['restartTeam', 'restart.teamVerified', 'restart.goalkeeperThrowAwardedConfirmed'],
  timeout: ['requestingTeam', 'timeout.officiallyStarted', 'timeout.requestingTeamVerified'],
};

const tipiDiEsclusione = new Set(['exclusion', 'second_personal_foul', 'third_personal_foul']);

function codice(squadra) {
  return squadra?.codice || squadra?.code || squadra?.short;
}

// Nell'annuncio di un'esclusione team è la squadra sanzionata. Soltanto
// l'avversaria verificata può essere nominata come beneficiaria del 6 contro 5.
export function identitaSquadreEvento(type, team, opponent, facts = []) {
  const lato = codice(team);
  if (!lato) return {};
  const soggetto = 'team:' + lato;
  const verificati = new Set(facts);
  if (isGoalEvent({ type }) && verificati.has('goal.confirmed')) return { scoringTeam: soggetto };
  if (tipiDiEsclusione.has(type)) {
    if (!verificati.has('sanction.exclusionConfirmed') || !verificati.has('sanction.playerIdentityConfirmed')) return {};
    const identita = { sanctionedTeam: soggetto };
    const opposto = codice(opponent);
    if (verificati.has('sanction.sixAgainstFive') && opposto && opposto !== lato
      && (team.idx == null || opponent.idx == null || opponent.idx === 1 - team.idx)) {
      identita.advantagedTeam = 'team:' + opposto;
    }
    return identita;
  }
  const regola = ruoliPerEvento[type];
  if (!regola) return {};
  const [ruolo, ...prove] = regola;
  return prove.every(prova => verificati.has(prova)) ? { [ruolo]: soggetto } : {};
}

export function catalogoVociSquadre(manifest, teams = []) {
  const convocate = new Set((teams || []).map(codice).filter(Boolean));
  const registrazioni = new Map((manifest?.clips || [])
    .filter(c => convocate.has(c.teamCode))
    .map(c => [c.phraseId || c.id, c]));
  const phrases = [];
  const clips = [];
  for (const p of manifest?.phrases || []) {
    const c = registrazioni.get(p.id);
    if (c && c.teamCode === p.teamCode && p.subject?.id === 'team:' + p.teamCode
      && p.subject.role && p.text === c.text && p.speaker === c.speaker && p.event === c.event) {
      phrases.push(p);
      clips.push(c);
    }
  }
  return { phrases, clips };
}

// Dopo le prime azioni, prepara alternatamente anche le voci delle due squadre.
// I primi 120 download mantengono il loro ordine su una nuova installazione.
export function preparaVociDelleSquadre(clips, convocate) {
  if (!convocate.length || clips.length <= 120) return clips;
  const perSquadra = new Map();
  for (const clip of convocate) {
    if (!perSquadra.has(clip.teamCode)) perSquadra.set(clip.teamCode, []);
    perSquadra.get(clip.teamCode).push(clip);
  }
  const ordinate = clips.slice();
  const lati = [...perSquadra.values()];
  let posto = 120;
  for (let i = 0; lati.some(lato => lato.length > i); i++) {
    for (const lato of lati) {
      if (!lato[i]) continue;
      const piuTardi = ordinate.indexOf(lato[i], posto + 1);
      if (piuTardi !== -1) ordinate.splice(posto, 0, ...ordinate.splice(piuTardi, 1));
      posto += 12;
    }
  }
  return ordinate;
}
