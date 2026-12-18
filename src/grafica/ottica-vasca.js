// Una sola tessera periodica per la pendenza delle increspature (RG) e la luce
// che concentrano sul fondo (B). Il calcolo avviene una volta, fuori dalla partita.
import * as THREE from 'three';

const lato = 128, periodo = 3.6;
const onde = [
  // Frequenze intere: al bordo della tessera coincidono pendenze e intensità.
  // Componenti x/z, ampiezza in metri, fase in radianti.
  [2, 1, .030, 0], [1, -3, .018, .8], [3, 4, .013, 2.3],
  [-4, 2, .014, 4.1], [5, -1, .008, 1.6], [2, 5, .007, 2.9], [6, 3, .004, .4],
];

export function creaOtticaVasca() {
  const frequenza = Math.PI * 2 / periodo;
  const energia = new Float32Array(lato * lato);
  const dati = new Uint8Array(lato * lato * 4);
  const passi = lato * 2;
  const pendenze = onde.map(([,, ampiezza, fase]) => Float32Array.from(
    { length: passi }, (_, i) => ampiezza * frequenza * Math.cos(i * 2 * Math.PI / passi + fase)
  ));
  // Cammino dei raggi dopo la rifrazione a incidenza quasi verticale (n=1,33).
  const scarto = 2.2 * (1 - 1 / 1.33) * lato / periodo;
  for (let j = 0; j < passi; j++) for (let i = 0; i < passi; i++) {
    let sx = 0, sz = 0;
    for (let k = 0; k < onde.length; k++) {
      const [x, z] = onde[k];
      const pendenza = pendenze[k][(x * i + z * j) & (passi - 1)];
      sx += x * pendenza; sz += z * pendenza;
    }
    if (!(i & 1) && !(j & 1)) {
      const n = 4 * (j / 2 * lato + i / 2);
      dati[n] = Math.round(127.5 + 127.5 * THREE.MathUtils.clamp(sx, -1, 1));
      dati[n + 1] = Math.round(127.5 + 127.5 * THREE.MathUtils.clamp(sz, -1, 1));
      dati[n + 3] = 255;
    }
    const tx = i / 2 + scarto * sx, tz = j / 2 + scarto * sz;
    const x0 = Math.floor(tx), z0 = Math.floor(tz), fx = tx - x0, fz = tz - z0;
    const x = x0 & (lato - 1), nx = (x0 + 1) & (lato - 1);
    const riga = (z0 & (lato - 1)) * lato, successiva = ((z0 + 1) & (lato - 1)) * lato;
    energia[riga + x] += (1 - fx) * (1 - fz); energia[riga + nx] += fx * (1 - fz);
    energia[successiva + x] += (1 - fx) * fz; energia[successiva + nx] += fx * fz;
  }
  // Quattro raggi per texel danno illuminazione uniforme. Si conservano anche
  // le zone meno illuminate ai lati delle caustiche, non solo il filamento chiaro.
  for (let i = 0; i < energia.length; i++) dati[4 * i + 2] = Math.min(255, Math.round(energia[i] * 25));
  const mappa = new THREE.DataTexture(dati, lato, lato);
  mappa.name = 'Ottica della vasca';
  mappa.wrapS = mappa.wrapT = THREE.RepeatWrapping;
  mappa.magFilter = THREE.LinearFilter; mappa.minFilter = THREE.LinearMipmapLinearFilter;
  mappa.generateMipmaps = true; mappa.needsUpdate = true;
  return mappa;
}

export const otticaVasca = { value: creaOtticaVasca() };

// Le onde lunghe stirano la tessera e ne variano la velocità locale.
export const UV_OTTICA = `
const float periodoOttica=${periodo.toFixed(1)};
vec2 uvOttica(vec2 p,float t){
  return p/periodoOttica+vec2(-0.027,0.016)*t+
         0.105*sin(vec2(dot(p,vec2(0.82,0.43))-0.48*t,dot(p,vec2(-0.38,0.76))+0.42*t));
}`;
