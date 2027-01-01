import { situazioneNumerica } from '../situazione-numerica.js';

// La marcatura si misura quando chi passa ha ancora il difensore addosso.
// La libertà del compagno si misura invece alla ricezione.
function formazioneNota(t) {
  return t?.players.length === 7 && t.players.every(p => p.identity && p.team === t.idx)
    && new Set(t.players.map(p => p.identity)).size === 7
    && t.players.filter(p => p.isGK).length === 1;
}

function difesaVisibile(stato, squadra) {
  const difesa = stato.teams.find(t => t.idx === 1 - squadra);
  return formazioneNota(difesa) && difesa.players.every(p => p.excluded || p.positionKnown);
}

export function osservaPartenza(stato, da) {
  const team = stato.teams.find(t => t.idx === da.team);
  if (!da.positionKnown || da.isGK || !formazioneNota(team)
      || !team.players.some(p => p.identity === da.identity && !p.excluded)
      || !difesaVisibile(stato, da.team) || stato.possession !== da.team || stato.ball.freeThrow
      || stato.phase !== 'live' || stato.state !== 'play' || stato.shootout) return null;
  const difesa = stato.teams.find(t => t.idx === 1 - da.team);
  return {
    tempo: stato.gameTime, punteggio: stato.score,
    marcatori: difesa.players.filter(p => !p.excluded && !p.isGK && Math.hypot(p.x - da.x, p.z - da.z) <= 1.2).length,
  };
}

export function leggiRicezione(stato, passaggio, a, fatti) {
  const da = passaggio.shooter, partenza = passaggio.partenzaTattica;
  const team = stato.teams.find(t => t.idx === a.team);
  if (!partenza || stato.score.some((n, i) => n !== partenza.punteggio[i])
      || stato.gameTime < partenza.tempo || stato.gameTime - partenza.tempo > 3
      || !fatti.includes('pass.receiverInSpace') || !difesaVisibile(stato, a.team)
      || !formazioneNota(team) || !team.players.some(p => !p.excluded && p.identity === a.identity)) return [];
  const letture = [];
  if (partenza.marcatori > 0) letture.push('tactics.pressureToSpace');
  if (partenza.marcatori === 2) letture.push('pass.chainOutOfDouble', 'tactics.doubleToSpace');
  if (fatti.includes('pass.chainAdvancingReturn')) letture.push('tactics.advancingReturnFree');
  if (fatti.includes('pass.chainFourPlayers')) letture.push('tactics.fourthPlayerFree');
  if (da.x * team.goalX > 0 && fatti.includes('pass.attackingHalf') && fatti.includes('pass.crossedWidth')
      && fatti.includes('pass.wideReception')) {
    letture.push('tactics.switchToSpace');
  }
  if (fatti.includes('pass.chainThreePlayers')) letture.push('tactics.thirdManFree');
  return letture;
}

export function creaLettureDelTempo() {
  let gara, periodo;
  const prese = new Map(), superiorita = new Map();
  function aggiorna(stato) {
    if (stato.matchId !== gara || stato.period !== periodo) {
      gara = stato.matchId;
      periodo = stato.period;
      prese.clear();
      superiorita.clear();
    }
    // Due tiri nello stesso sei contro cinque sono una sola occasione.
    // Per distinguerle occorre osservare anche il ritorno alla parità (o inferiorità).
    if (stato.phase !== 'live' || stato.state !== 'play' || stato.shootout || !superiorita.size) return;
    if (stato.teams.length !== 2 || !stato.teams.every(formazioneNota)) return;
    for (const [squadra, prima] of superiorita) {
      if (prima.chiusa) continue;
      const casa = stato.teams.find(t => t.idx === squadra), avversaria = stato.teams.find(t => t.idx === 1 - squadra);
      if (casa && avversaria && situazioneNumerica(casa, avversaria).scarto <= 0) prima.chiusa = true;
    }
  }

  function tiro(stato, autore, fatti) {
    if (stato.phase !== 'live' || stato.state !== 'play' || stato.shootout
        || stato.possession !== autore.team || !fatti.includes('shot.outsideSix')
        || !fatti.includes('shot.onePlayerAdvantageAtRelease')
        || stato.teams.length !== 2 || !stato.teams.every(formazioneNota)) return [];
    const campo = stato.teams.find(t => t.idx === autore.team);
    if (!campo?.players.some(p => p.identity === autore.identity && !p.isGK && !p.excluded)
        || campo.players.some(p => p.excluded)
        || stato.teams.some(t => t.players.some(p => p.isGK && p.excluded))) return [];
    const tentativi = stato.stats?.[autore.team]?.powerPlayAttempts;
    if (!Number.isSafeInteger(tentativi) || tentativi < 1) return [];
    const prima = superiorita.get(autore.team);
    if (!prima) {
      superiorita.set(autore.team, { tentativi, chiusa: false });
      return [];
    }
    return prima.chiusa && tentativi > prima.tentativi ? ['tactics.repeatExtraManOutside'] : [];
  }

  function presa(stato, portiere, rilascio) {
    if (!rilascio || rilascio.matchId !== gara || rilascio.period !== periodo
        || stato.phase !== 'live' || stato.state !== 'play' || stato.shootout
        || stato.ball.holder?.identity !== portiere.identity || !portiere.identity || !portiere.isGK
        || rilascio.shot.penalty || !Number.isSafeInteger(rilascio.shot.revision)
        || !rilascio.costruzione.includes('shot.outsideSix')
        || rilascio.shooter.team !== 1 - portiere.team || !rilascio.shooter.identity
        || !stato.teams.find(t => t.idx === portiere.team)?.players.some(p => p.identity === portiere.identity && p.isGK && !p.excluded)) return [];
    const id = rilascio.shot.revision, precedente = prese.get(portiere.identity);
    if (precedente != null && id <= precedente) return [];
    prese.set(portiere.identity, id);
    return precedente != null ? ['tactics.repeatHeldOutside'] : [];
  }
  return { aggiorna, tiro, presa };
}
