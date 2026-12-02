// Corpo ad alta definizione per il primo piano dell'esultanza (v1.00). Ale: «nell'esultanza puoi utilizzare anche un modello con
// più triangoli visto che ci sono meno oggetti inquadrati».
// È la stessa maglia del gioco suddivisa una volta, dove serve: un lato si divide quando la superficie curva che passa per i suoi
// due vertici (con le loro normali: triangoli PN, Vlachos e altri 2001) si stacca dal lato dritto più di CORPO_HD.soglia, cioè
// dove si vedeva lo scalino sulla sagoma (cuffia, spalle, braccia, gomiti); il punto nuovo sta sulla curva. Un triangolo con uno,
// due o tre lati divisi diventa due, tre o quattro triangoli. Con la soglia di 0,6 mm il marcatore passa da 8366 a 16.592
// triangoli. Vertici, uv, colori per zona, pesi delle ossa e forme del viso del modello restano quelli originali e i punti nuovi
// li prendono a metà strada: stesse espressioni. Nessun file nuovo: GLB, rig, pesi, clip Plask e viso intatti.
// Senza fessure: scelta e curva di un lato dipendono solo dalle posizioni e dalle normali «saldate» dei due estremi, uguali per i
// due triangoli che lo condividono anche lungo le cuciture delle uv; sugli spigoli vivi (normali divise oltre 30°) niente curva.
// Solo disegno: si usa per il solo marcatore e per i soli fotogrammi del primo piano; il gioco non vede mai questa geometria.
import * as THREE from 'three';

const geometrie = new WeakMap();
// soglia: scarto (in unità del modello, circa metri) tra la superficie curva e il lato dritto oltre il quale il lato si divide
export const CORPO_HD = Object.freeze({ soglia: 0.0006 });
const SPIGOLO = Math.cos(THREE.MathUtils.degToRad(30));
const SPECIALI = new Set(['position', 'normal', 'skinIndex', 'skinWeight']);

/** Geometria suddivisa per la maglia data, costruita una volta e conservata; null se la maglia non si può suddividere. */
export function geometriaAltaDefinizione(geometria, soglia = CORPO_HD.soglia) {
  if (!geometria) return null;
  if (!geometrie.has(geometria)) {
    let h = null;
    try { h = suddividi(geometria, soglia); } catch (e) { console.warn('Corpo ad alta definizione non disponibile: resta il modello normale', e); }
    geometrie.set(geometria, h);
  }
  return geometrie.get(geometria);
}

function suddividi(g, soglia) {
  const A = g.attributes, indice = g.index?.array, P = A.position?.array, N = A.normal?.array;
  if (!indice || !P || !N || A.position.itemSize !== 3 || A.normal.itemSize !== 3 || A.position.isInterleavedBufferAttribute) return null;
  const nv = A.position.count, nt = indice.length / 3;
  // normali saldate: una per posizione (le cuciture delle uv duplicano i vertici con la stessa normale)
  const gruppo = new Int32Array(nv), chiavi = new Map();
  let ng = 0;
  for (let i = 0; i < nv; i++) {
    const k = Math.round(P[3 * i] * 1e5) + ',' + Math.round(P[3 * i + 1] * 1e5) + ',' + Math.round(P[3 * i + 2] * 1e5);
    let q = chiavi.get(k);
    if (q === undefined) { q = ng++; chiavi.set(k, q); }
    gruppo[i] = q;
  }
  const NS = new Float64Array(ng * 3), vivo = new Uint8Array(ng);
  for (let i = 0; i < nv; i++) for (let c = 0; c < 3; c++) NS[3 * gruppo[i] + c] += N[3 * i + c];
  for (let q = 0; q < ng; q++) {
    const l = Math.hypot(NS[3 * q], NS[3 * q + 1], NS[3 * q + 2]) || 1;
    NS[3 * q] /= l; NS[3 * q + 1] /= l; NS[3 * q + 2] /= l;
  }
  for (let i = 0; i < nv; i++) {
    const q = gruppo[i], l = Math.hypot(N[3 * i], N[3 * i + 1], N[3 * i + 2]) || 1;
    if ((N[3 * i] * NS[3 * q] + N[3 * i + 1] * NS[3 * q + 1] + N[3 * i + 2] * NS[3 * q + 2]) / l < SPIGOLO) vivo[q] = 1;
  }
  // lati da dividere: quelli in cui la superficie curva si stacca dalla corda più della soglia (è lo scalino che si vede sulla
  // sagoma); la scelta dipende solo da posizioni e normali saldate, quindi è la stessa per i due triangoli del lato
  const scarto = (a, b, d) => {
    const ga = gruppo[a], gb = gruppo[b];
    const ex = P[3 * b] - P[3 * a], ey = P[3 * b + 1] - P[3 * a + 1], ez = P[3 * b + 2] - P[3 * a + 2];
    d[0] = d[1] = d[2] = 0;
    if (!vivo[ga]) { const w = ex * NS[3 * ga] + ey * NS[3 * ga + 1] + ez * NS[3 * ga + 2]; d[0] -= w * NS[3 * ga]; d[1] -= w * NS[3 * ga + 1]; d[2] -= w * NS[3 * ga + 2]; }
    if (!vivo[gb]) { const w = -(ex * NS[3 * gb] + ey * NS[3 * gb + 1] + ez * NS[3 * gb + 2]); d[0] -= w * NS[3 * gb]; d[1] -= w * NS[3 * gb + 1]; d[2] -= w * NS[3 * gb + 2]; }
    return Math.hypot(d[0], d[1], d[2]) / 8;
  };
  const lati = new Map(), coppie = [], tmp = [0, 0, 0];
  let nuovi = 0;
  const meta = (a, b) => {
    const k = a < b ? a * nv + b : b * nv + a;
    let m = lati.get(k);
    if (m === undefined) {
      m = scarto(a, b, tmp) > soglia ? nv + nuovi++ : -1;
      if (m >= 0) coppie.push(a, b);
      lati.set(k, m);
    }
    return m;
  };
  const nuovoIndice = [];
  for (let t = 0; t < nt; t++) {
    const v = [indice[3 * t], indice[3 * t + 1], indice[3 * t + 2]];
    const m = [meta(v[0], v[1]), meta(v[1], v[2]), meta(v[2], v[0])];
    const divisi = (m[0] >= 0) + (m[1] >= 0) + (m[2] >= 0);
    if (divisi === 0) nuovoIndice.push(v[0], v[1], v[2]);
    else if (divisi === 3) nuovoIndice.push(v[0], m[0], m[2], m[0], v[1], m[1], m[2], m[1], v[2], m[0], m[1], m[2]);
    else {
      // ruota il triangolo (stesso verso) perché il primo lato diviso sia v0-v1 e, con due lati, il secondo sia v1-v2
      let r = 0;
      if (divisi === 1) r = m[0] >= 0 ? 0 : m[1] >= 0 ? 1 : 2;
      else r = m[2] < 0 ? 0 : m[0] < 0 ? 1 : 2;
      const a = v[r], b = v[(r + 1) % 3], c = v[(r + 2) % 3], mab = m[r], mbc = m[(r + 1) % 3];
      if (divisi === 1) nuovoIndice.push(a, mab, c, mab, b, c);
      else {
        nuovoIndice.push(mab, b, mbc);
        // il quadrilatero a-mab-mbc-c si taglia sulla diagonale più corta (posizioni dei punti medi a metà corda: basta per scegliere)
        const pm = (x, y, i) => (P[3 * x + i] + P[3 * y + i]) / 2;
        const dA = (P[3 * a] - pm(b, c, 0)) ** 2 + (P[3 * a + 1] - pm(b, c, 1)) ** 2 + (P[3 * a + 2] - pm(b, c, 2)) ** 2;
        const dB = (pm(a, b, 0) - P[3 * c]) ** 2 + (pm(a, b, 1) - P[3 * c + 1]) ** 2 + (pm(a, b, 2) - P[3 * c + 2]) ** 2;
        if (dA <= dB) nuovoIndice.push(a, mab, mbc, a, mbc, c);
        else nuovoIndice.push(a, mab, c, mab, mbc, c);
      }
    }
  }
  const n = nv + nuovi;
  const h = new THREE.BufferGeometry();
  // posizioni: punto medio del lato sulla curva PN (con le normali saldate; zero contributo dagli spigoli vivi)
  const p = new Float32Array(n * 3), nn = new Float32Array(n * 3);
  p.set(P.subarray(0, nv * 3)); nn.set(N.subarray(0, nv * 3));
  for (let j = 0; j < nuovi; j++) {
    const a = coppie[2 * j], b = coppie[2 * j + 1], o = 3 * (nv + j);
    const ex = P[3 * b] - P[3 * a], ey = P[3 * b + 1] - P[3 * a + 1], ez = P[3 * b + 2] - P[3 * a + 2];
    scarto(a, b, tmp);
    p[o] = (P[3 * a] + P[3 * b]) / 2 + tmp[0] / 8; p[o + 1] = (P[3 * a + 1] + P[3 * b + 1]) / 2 + tmp[1] / 8; p[o + 2] = (P[3 * a + 2] + P[3 * b + 2]) / 2 + tmp[2] / 8;
    // normale quadratica PN con le normali del vertice (gli spigoli vivi restano vivi): (N1 + N2 + n110) / 4, poi normalizzata
    const l2 = ex * ex + ey * ey + ez * ez || 1;
    const sx = N[3 * a] + N[3 * b], sy = N[3 * a + 1] + N[3 * b + 1], sz = N[3 * a + 2] + N[3 * b + 2], v = 2 * (ex * sx + ey * sy + ez * sz) / l2;
    let hx = sx - v * ex, hy = sy - v * ey, hz = sz - v * ez;
    const lh = Math.hypot(hx, hy, hz) || 1; hx /= lh; hy /= lh; hz /= lh;
    let mx = sx + hx, my = sy + hy, mz = sz + hz;
    const lm = Math.hypot(mx, my, mz);
    if (lm > 1e-6) { mx /= lm; my /= lm; mz /= lm; } else { mx = N[3 * a]; my = N[3 * a + 1]; mz = N[3 * a + 2]; }
    nn[o] = mx; nn[o + 1] = my; nn[o + 2] = mz;
  }
  h.setAttribute('position', new THREE.BufferAttribute(p, 3));
  h.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
  // tutti gli altri attributi (uv, zone del colore, numero, bocca, sopracciglia): media dei due estremi, come li interpola già
  // la scheda grafica in quel punto del triangolo originale
  for (const [nome, att] of Object.entries(A)) {
    if (SPECIALI.has(nome)) continue;
    if (att.isInterleavedBufferAttribute) return null;
    h.setAttribute(nome, medie(att, coppie, nv, nuovi));
  }
  // ossa: le influenze dei due estremi a metà peso, le quattro più forti, somma 1
  if (A.skinIndex && A.skinWeight) {
    const SI = A.skinIndex, SW = A.skinWeight, k = SI.itemSize;
    if (k !== 4 || SW.itemSize !== 4) return null;
    const si = new SI.array.constructor(n * 4), sw = new Float32Array(n * 4);
    si.set(SI.array.subarray(0, nv * 4)); sw.set(SW.array.subarray(0, nv * 4));
    const ossa = new Int32Array(8), pesi = new Float64Array(8);
    for (let j = 0; j < nuovi; j++) {
      const a = coppie[2 * j], b = coppie[2 * j + 1];
      let m = 0;
      for (const v of [a, b]) for (let c = 0; c < 4; c++) {
        const w = SW.array[4 * v + c] / 2, o = SI.array[4 * v + c];
        if (!(w > 0)) continue;
        let q = 0; while (q < m && ossa[q] !== o) q++;
        if (q === m) { ossa[m] = o; pesi[m] = 0; m++; }
        pesi[q] += w;
      }
      const ordine = [...Array(m).keys()].sort((x, y) => pesi[y] - pesi[x]).slice(0, 4);
      const somma = ordine.reduce((s, q) => s + pesi[q], 0) || 1, o = 4 * (nv + j);
      let resto = 1;
      ordine.forEach((q, c) => {
        const w = c === ordine.length - 1 ? resto : Math.fround(pesi[q] / somma);
        si[o + c] = ossa[q]; sw[o + c] = w; resto -= w;
      });
    }
    h.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4, SI.normalized));
    h.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, SW.normalized));
  }
  // forme del viso (espressioni): spostamenti relativi, a metà strada tra i due estremi
  for (const [nome, lista] of Object.entries(g.morphAttributes)) {
    h.morphAttributes[nome] = lista.map(att => {
      const nuovo = medie(att, coppie, nv, nuovi);
      nuovo.name = att.name;
      return nuovo;
    });
  }
  h.morphTargetsRelative = g.morphTargetsRelative;
  h.setIndex(new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(nuovoIndice) : Uint16Array.from(nuovoIndice), 1));
  if (g.groups.length) return null;      // i gruppi di materiali non seguirebbero la suddivisione adattiva
  h.computeBoundingBox(); h.computeBoundingSphere();
  h.name = (g.name || 'corpo') + ' (alta definizione)';
  h.userData = { ...g.userData, altaDefinizione: true, triangoliOriginali: nt, soglia };
  return h;
}

function medie(att, coppie, nv, nuovi) {
  const k = att.itemSize, src = att.array, out = new src.constructor((nv + nuovi) * k);
  if (att.isInterleavedBufferAttribute || src.length < nv * k) throw new Error('attributo non suddivisibile');
  out.set(src.subarray(0, nv * k));
  for (let j = 0; j < nuovi; j++) {
    const a = coppie[2 * j] * k, b = coppie[2 * j + 1] * k, o = (nv + j) * k;
    for (let c = 0; c < k; c++) out[o + c] = (src[a + c] + src[b + c]) / 2;
  }
  return new THREE.BufferAttribute(out, k, att.normalized);
}
