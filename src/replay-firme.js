// Fatti della stessa conclusione, condivisi dalla fascia replay e dall'annuncio del gol.
const gesti = {beduina:'BEDUINA', schizzo:'SCHIZZO', colonnello:'COLONNELLO', rovesciata:'ROVESCIATA', sciarpa:'SCIARPA', girataTiro:'GIRATA'};
const controtempi = {
  controtempoRitmo: 'Lascia partire il tiro in controtempo!',
  controtempoLato: 'Tiro sul lato che il portiere sta lasciando.',
  controtempoRicaduta: 'Il tiro parte mentre il portiere ricade.'
};
export const firmeReplay = new Set([...Object.values(gesti), 'SOTTO BRACCIO', 'CONTROTEMPO', 'TIRO DA FUORI', 'RIGORE', 'GOL']);

export function rilascioDelMarcatore(ball, squadra) {
  const tiro=ball.tiroReplay, p=ball.shooter;
  return !!tiro && p?.team===squadra && tiro.uid===p.uid && tiro.squadra===squadra.short;
}

export function passatoSottoBraccio(ball) {
  return ball.sottoBraccioConfermato===true && ball.daTiro && ball.kind==='shot' &&
    !ball.rigore && !ball.tiroReplay?.rigore && !ball.toccoDifesa && !ball.toccoPortiere && !ball.skipped;
}

// Identifica la tecnica una volta sola per testo e firma. Un rigore o un gesto
// speciale mantiene la sua identità anche se passa nello stesso spazio.
function tecnicaDelGol(ball, squadra) {
  if (!ball.inRete || !ball.daTiro || !rilascioDelMarcatore(ball,squadra) ||
      ball.rigore || ball.tiroReplay.rigore || gesti[ball.tiroReplay.tipo]) return null;
  if (passatoSottoBraccio(ball)) return 'sottoBraccio';
  return Object.hasOwn(controtempi,ball.varianteTiro) ? ball.varianteTiro : null;
}

export function dettaglioGolTecnico(ball, squadra) {
  const tecnica=tecnicaDelGol(ball,squadra);
  if (tecnica==='sottoBraccio') return squadra.score%2
    ? 'Il pallone passa sotto il braccio del portiere!' : 'Trova lo spazio sotto il braccio del portiere!';
  return controtempi[tecnica] || '';
}

export function firmaDelGol(ball, squadra) {
  if (!rilascioDelMarcatore(ball,squadra)) return 'GOL';
  const tiro=ball.tiroReplay;
  if (tiro.rigore) return 'RIGORE';
  if (gesti[tiro.tipo]) return gesti[tiro.tipo];
  const tecnica=tecnicaDelGol(ball,squadra);
  if (tecnica) return tecnica==='sottoBraccio' ? 'SOTTO BRACCIO' : 'CONTROTEMPO';
  return tiro.distanza>=6 ? 'TIRO DA FUORI' : 'GOL';
}
