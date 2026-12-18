// La matrice appartiene al fotogramma visto da chi gioca. Sul piano della vasca
// +x del comando è destra sullo schermo e +y è il basso. Nessun uso del possesso.
function ruota(camera, x, y, uscita, inversa) {
  const e = camera.matrixWorld.elements;
  const lunghezza = Math.hypot(e[0], e[2]) || 1;
  const cos = e[0] / lunghezza;
  const sin = e[2] / lunghezza * (inversa ? -1 : 1);
  uscita.x = x * cos - y * sin;
  uscita.z = x * sin + y * cos;
  return uscita;
}

export function direzioneSulCampo(camera, destra, basso, uscita) {
  return ruota(camera, destra, basso, uscita, false);
}

// Restituisce gli assi della levetta in x e z (destra e basso, come in input.js).
export function direzioneSulloSchermo(camera, x, z, uscita) {
  return ruota(camera, x, z, uscita, true);
}
