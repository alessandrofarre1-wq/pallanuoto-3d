// Il passaggio precedente conserva i suoi estremi e la ricezione. Per il quarto
// uomo serve anche il mittente dello scambio che ha aperto la sequenza.
export const SVILUPPI_PASSAGGIO = Object.freeze([
  'pass.chainBackThenSwitch', 'pass.chainSwitchThenCenter', 'pass.chainCenterThenOut',
  'pass.chainKeeperThenAdvance', 'pass.chainWingThenInside', 'pass.chainSwitchThenReturn',
  'pass.chainThreePlayers', 'pass.chainFourPlayers', 'pass.chainAdvancingReturn', 'pass.chainOutOfDouble',
]);

const tiriDopoScambio = new Map([
  ['pass.chainBackThenSwitch', 'shot.afterBackThenSwitch'],
  ['pass.chainCenterThenOut', 'shot.afterCenterThenOut'],
  ['pass.chainKeeperThenAdvance', 'shot.afterKeeperThenAdvance'],
  ['pass.chainThreePlayers', 'shot.afterThreePlayers'],
  ['pass.chainAdvancingReturn', 'shot.afterAdvancingReturn'],
]);
export const SVILUPPI_TIRO = Object.freeze([...tiriDopoScambio.values()]);

export function sviluppiDellaRicezione(primo, da, a, porta, ora, fatti) {
  if (!primo || primo.ricevente !== da.identity || primo.squadra !== a.team
      || ora < primo.tempo || ora - primo.tempo > 6) return [];
  const prima = primo.fatti, sviluppi = [];
  if (prima.includes('pass.goesBack') && fatti.includes('pass.crossedWidth')) sviluppi.push('pass.chainBackThenSwitch');
  if (prima.includes('pass.crossedWidth') && fatti.includes('pass.centerForwardReceived')) sviluppi.push('pass.chainSwitchThenCenter');
  if (prima.includes('pass.centerForwardReceived') && fatti.includes('pass.returnedByCenterForward')) sviluppi.push('pass.chainCenterThenOut');
  if (prima.includes('pass.goalkeeperOutlet') && !a.isGK && fatti.includes('pass.gainsDepth')
      && Number.isFinite(primo.xPartenza) && (a.x - primo.xPartenza) * Math.sign(porta) >= 5) sviluppi.push('pass.chainKeeperThenAdvance');
  if (prima.includes('pass.wideReception') && fatti.includes('pass.fromWing') && fatti.includes('pass.centralLane')) sviluppi.push('pass.chainWingThenInside');
  if (prima.includes('pass.crossedWidth') && fatti.includes('pass.crossedWidth') && Math.sign(a.z) === primo.latoPartenza) sviluppi.push('pass.chainSwitchThenReturn');
  if (primo.mittente !== a.identity) sviluppi.push('pass.chainThreePlayers');
  if (fatti.includes('pass.directReturnToSender') && !a.isGK && a.positionKnown
      && Number.isFinite(primo.xPartenza) && (a.x - primo.xPartenza) * Math.sign(porta) >= 2) sviluppi.push('pass.chainAdvancingReturn');
  const primoDeiTre = primo.recenti?.[0];
  if (primoDeiTre && ora - primoDeiTre.tempo <= 7 && primoDeiTre.mittente
      && new Set([primoDeiTre.mittente, primo.mittente, da.identity, a.identity]).size === 4) {
    sviluppi.push('pass.chainFourPlayers');
  }
  return sviluppi;
}

export function costruzioneDopoScambi(sviluppi) {
  return sviluppi.filter(f => tiriDopoScambio.has(f)).map(f => tiriDopoScambio.get(f));
}

// Il ricevente appena nominato gioca di nuovo. Il microfono può seguirlo
// più da vicino solo se il pubblico ha sentito proprio il passaggio prima.
export function ritmoDelloScambio(evento, ultimaVoce, ritmo) {
  if (!ritmo.naturalEditorial || evento.type !== 'pass' || !evento.previousPassChainId
      || ultimaVoce?.speaker !== 'play_by_play' || ultimaVoce.eventType !== 'pass'
      || ultimaVoce.chainId !== evento.previousPassChainId) return ritmo;
  const attesa = (ritmo.meaningfulPassCooldownMs ?? 3500) * 0.7;
  return { ...ritmo, passCooldownMs: Math.min(ritmo.passCooldownMs ?? 6500, attesa),
    meaningfulPassCooldownMs: attesa, passFamilyCooldownMs: Math.min(ritmo.passFamilyCooldownMs ?? 5000, attesa) };
}
