// Livelli della barra HUD e del bordo della freccia sul giocatore controllato.
export const coloriStamina = ['#ef4444', '#facc15', '#4ade80'];
export function fasciaStamina(energia) {
  if (!Number.isFinite(energia) || energia <= 0.25) return 0;
  return energia <= 0.5 ? 1 : 2;
}
