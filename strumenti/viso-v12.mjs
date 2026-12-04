// Viso del pacchetto v12 di Ale sul modello del gioco (v1.04). Ale: «il nuovo modello ha i denti e può aprire la bocca e
// cambiare espressione [...] si può prendere solo quella miglioria?». Si prende solo il viso: corpo, scheletro, pesi, immagine
// dei colori e le 14 forme del viso che il pacchetto non ha cambiato restano quelle del modello v1.02.
//  1. Interno della bocca e denti del pacchetto al posto di cavità e denti del modello v2, nella stessa maglia e con lo stesso
//     materiale (sempre una sola chiamata di disegno per giocatore). Il dato _bocca dice al disegno che colore dare: da 1 a 1,4
//     l'interno, dal fondo scuro al bordo delle labbra (i colori dei vertici del pacchetto); 2 denti di sopra, 3 denti di sotto.
//     Nel pacchetto sono 953 triangoli, contro i 424 della bocca del v1.02: semplificati (meshoptimizer) fino a 424, perché i
//     circa 7400 triangoli in più dei 14 giocatori sarebbero stati tolti al pubblico e al primo piano dell'esultanza. Restano
//     solo vertici del pacchetto; il bordo dell'interno attaccato alle labbra non si tocca; i lati da togliere si scelgono
//     guardando anche le forme piene (la bocca aperta non si rompe). Scarto massimo nel rapporto (circa 1,4 mm l'interno, 0,5
//     i denti).
//  2. Le quattro forme della bocca ritoccate nel pacchetto: bocca_aperta, bocca_larga, sorriso_d, sorriso_s.
//  3. Per tutte le 18 forme, le normali: quando il viso cambia la luce segue la forma nuova (la palpebra chiusa prende la luce
//     come la pelle invece di restare in ombra). Sono calcolate qui dalla forma: nel pacchetto alcune sono rovesciate (macchie
//     scure sul mento con la bocca aperta).
// Le forme sono scritte «sparse» (solo i vertici che si muovono): il file è più leggero da scaricare.
// Uso: node strumenti/viso-v12.mjs [--base=<modello v1.02>] [--pacchetto=<player_pool_celebrations_anim.glb>]
//      [--uscita=src/grafica/modelli/pallanuotista.glb] [--rapporto=modelli-sorgente/pallanuotista/v104/viso-v12.json]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = n => process.argv.find(a => a.startsWith('--' + n + '='))?.slice(n.length + 3);
const sha = b => createHash('sha256').update(b).digest('hex');
const SHA_BASE = '8fd658a8a89ad0dd242100133daf920eb6cfa492af8f39e95f6ff92124ba6745';      // modello del gioco v0.97-v1.02
const SHA_PACCHETTO = 'fe5e9dca122dc0440be179a766ffc5b340622ddce2349f970f7f3d2a9095d149';  // manifest.json del pacchetto v12
const COMMIT_BASE = 'bb9da9f';                                                                // main con la v1.02
const MODELLO = 'src/grafica/modelli/pallanuotista.glb';
const CAMBIATE = ['bocca_aperta', 'bocca_larga', 'sorriso_d', 'sorriso_s'];
const OSSA = { hips: 'pelvis', spine: 'spine_01', spine1: 'spine_02', spine2: 'spine_03', neck: 'neck_01', head: 'head' };
const TOLLERANZA = 0.0005;      // 0,5 mm: stessa posizione nei due modelli (il pacchetto è lo stesso viso, scalato)
// Triangoli dopo la semplificazione: 150 + 274 = 424, quanti la bocca del modello v1.02. Peso delle forme nella scelta dei lati
// da togliere (1 = quanto la posizione a bocca chiusa): l'interno si apre e si allarga con la bocca e lo si guarda molto nelle
// forme (con 20 lo scarto a bocca aperta scende da 2,5 a 1,4 mm), i denti quasi non cambiano forma. Il bordo dell'interno,
// attaccato alle labbra, resta fermo.
const SEMPLIFICA = { interno: { triangoli: 150, pesoForme: 20, bordoFermo: true }, denti: { triangoli: 274, pesoForme: 1, bordoFermo: false } };
function distanzaTriangolo(p, a, b, c) {     // distanza punto-triangolo (Ericson, Real-Time Collision Detection 5.1.5)
  const sub = (x, y) => [x[0] - y[0], x[1] - y[1], x[2] - y[2]], dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  const lungo = (o, d, s) => Math.hypot(...sub(p, [o[0] + s * d[0], o[1] + s * d[1], o[2] + s * d[2]]));
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return Math.hypot(...ap);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return Math.hypot(...bp);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return lungo(a, ab, d1 / (d1 - d3));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return Math.hypot(...cp);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return lungo(a, ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return lungo(b, sub(c, b), (d4 - d3) / ((d4 - d3) + (d5 - d6)));
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
  return Math.hypot(...sub(p, [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w]));
}

function leggiBase() {
  if (arg('base')) return fs.readFileSync(path.resolve(arg('base')));
  const qui = fs.readFileSync(path.join(ROOT, MODELLO));
  if (sha(qui) === SHA_BASE) return qui;
  // il modello del gioco è già quello nuovo: si riparte dal v1.02 conservato nella storia
  return execFileSync('git', ['show', COMMIT_BASE + ':' + MODELLO], { cwd: ROOT, maxBuffer: 64 << 20 });
}
const rawB = leggiBase();
const rawP = fs.readFileSync(path.resolve(arg('pacchetto') || path.join(ROOT, 'dati-sorgente/modelli/pallanuotista-v12/player_pool_celebrations_anim.glb')));
if (sha(rawB) !== SHA_BASE) throw new Error('Serve il modello del gioco v1.02 (sha ' + SHA_BASE.slice(0, 8) + ')');
if (sha(rawP) !== SHA_PACCHETTO) throw new Error('Serve player_pool_celebrations_anim.glb del pacchetto v12 (sha ' + SHA_PACCHETTO.slice(0, 8) + ')');

const io = new NodeIO().setVertexLayout(VertexLayout.SEPARATE);
const docB = await io.readBinary(new Uint8Array(rawB)), docP = await io.readBinary(new Uint8Array(rawP));
const meshB = docB.getRoot().listMeshes()[0], primB = meshB.listPrimitives()[0];
const meshP = docP.getRoot().listMeshes()[0], primsP = meshP.listPrimitives();
if (docB.getRoot().listMeshes().length !== 1 || meshB.listPrimitives().length !== 1) throw new Error('Modello del gioco inatteso');
const nomi = meshB.getExtras().targetNames;
if (JSON.stringify(meshP.getExtras().targetNames) !== JSON.stringify(nomi)) throw new Error('Forme del viso diverse nel pacchetto');
const A = (p, n) => p.getAttribute(n).getArray();
const T = p => p.listTargets().map(t => t.getAttribute('POSITION').getArray());

// ---- modello del gioco
const PB = A(primB, 'POSITION'), NB = A(primB, 'NORMAL'), UB = A(primB, 'TEXCOORD_0'), JB = A(primB, 'JOINTS_0'), WB = A(primB, 'WEIGHTS_0');
const BB = A(primB, '_BOCCA'), ZB = A(primB, '_ZONA'), NUB = A(primB, '_NUMERO'), SB = A(primB, '_SCURO');
const IB = primB.getIndices().getArray(), TB = T(primB), nvB = PB.length / 3;
// ---- pacchetto: 0 corpo, 3 interno della bocca, 4 denti (materiali bocca_interno e denti)
const corpoP = primsP[0], P0 = A(corpoP, 'POSITION'), T0 = T(corpoP);
if (primsP[3].getMaterial().getName() !== 'bocca_interno' || primsP[4].getMaterial().getName() !== 'denti') throw new Error('Parti della bocca non trovate nel pacchetto');
const altezza = q => { let m = -1e9; for (let i = 1; i < q.length; i += 3) m = Math.max(m, q[i]); return m; };
const scala = altezza(P0) / altezza(PB);       // il pacchetto è alto 1,932 m, il modello del gioco 1,801 (il gioco lo riscala)

// ---- corrispondenza dei vertici del corpo (griglia di 1 mm)
const cella = 0.001, griglia = new Map(), chiaveCella = (x, y, z) => Math.floor(x / cella) + ',' + Math.floor(y / cella) + ',' + Math.floor(z / cella);
for (let j = 0; j < P0.length / 3; j++) {
  const k = chiaveCella(P0[3 * j] / scala, P0[3 * j + 1] / scala, P0[3 * j + 2] / scala);
  if (!griglia.has(k)) griglia.set(k, []); griglia.get(k).push(j);
}
const cambiate = CAMBIATE.map(n => nomi.indexOf(n)), uguali = nomi.map((_, i) => i).filter(i => !cambiate.includes(i));
function vicini(x, y, z, raggio) {
  const out = [], r = Math.ceil(raggio / cella), cx = Math.floor(x / cella), cy = Math.floor(y / cella), cz = Math.floor(z / cella);
  for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) {
    for (const j of griglia.get((cx + a) + ',' + (cy + b) + ',' + (cz + c)) || []) {
      const d = Math.hypot(P0[3 * j] / scala - x, P0[3 * j + 1] / scala - y, P0[3 * j + 2] / scala - z);
      if (d <= raggio) out.push([j, d]);
    }
  }
  return out.sort((p, q) => p[1] - q[1]);
}
const tieni = new Int32Array(nvB).fill(-1); let nTieni = 0;
for (let i = 0; i < nvB; i++) if (BB[i] < 0.5) tieni[i] = nTieni++;
const nuoveForme = cambiate.map(() => new Float32Array(nTieni * 3));
const misure = { coincidenti: 0, interpolati: 0, distanzaMassima: 0, scartoFormeUguali: 0, spostamentoMassimoCambiate: {} };
for (let i = 0; i < nvB; i++) {
  if (tieni[i] < 0) continue;
  const x = PB[3 * i], y = PB[3 * i + 1], z = PB[3 * i + 2];
  let c = vicini(x, y, z, TOLLERANZA);
  if (c.length) {
    // tra i doppioni sulle cuciture sceglie quello con le 14 forme più simili (sono tutte uguali, ma non si dà per scontato)
    const scarto = j => uguali.reduce((s, t) => s + Math.hypot(T0[t][3 * j] / scala - TB[t][3 * i], T0[t][3 * j + 1] / scala - TB[t][3 * i + 1], T0[t][3 * j + 2] / scala - TB[t][3 * i + 2]), 0);
    c = c.map(([j, d]) => [j, d, scarto(j)]).sort((p, q) => p[2] - q[2] || p[1] - q[1]);
    const [j, d, s] = c[0];
    misure.coincidenti++; misure.distanzaMassima = Math.max(misure.distanzaMassima, d);
    for (const t of uguali) for (let k = 0; k < 3; k++) misure.scartoFormeUguali = Math.max(misure.scartoFormeUguali, Math.abs(T0[t][3 * j + k] / scala - TB[t][3 * i + k]));
    cambiate.forEach((t, q) => { for (let k = 0; k < 3; k++) nuoveForme[q][3 * tieni[i] + k] = T0[t][3 * j + k] / scala; });
    void s;
  } else {
    // nessun vertice uguale (cuffia rifatta nel pacchetto, spalle in un'altra posa): media pesata dei quattro più vicini entro
    // 2 cm se lì le forme della bocca muovono qualcosa, altrimenti resta fermo come nel modello v1.02 (zero)
    const v = vicini(x, y, z, 0.02).slice(0, 4);
    if (!v.length) continue;
    const pesi = v.map(([, d]) => 1 / Math.max(d, 1e-5)), somma = pesi.reduce((a, b) => a + b, 0);
    let mosso = false;
    cambiate.forEach((t, q) => {
      for (let k = 0; k < 3; k++) {
        const val = v.reduce((a, [j], n) => a + pesi[n] * T0[t][3 * j + k] / scala, 0) / somma;
        nuoveForme[q][3 * tieni[i] + k] = val; if (Math.abs(val) > 1e-7) mosso = true;
      }
    });
    if (mosso) misure.interpolati++;
  }
}
if (misure.scartoFormeUguali > 2e-5) throw new Error('Le 14 forme non cambiate non coincidono: ' + misure.scartoFormeUguali);

// ---- interno della bocca e denti del pacchetto, semplificati fino al costo della bocca del v1.02 (vedi SEMPLIFICA): i
// vertici rimasti sono vertici del pacchetto, con la loro posizione, normale, pesi, colore e forme (nessun punto nuovo)
const giuntiB = docB.getRoot().listSkins()[0].listJoints().map(n => n.getName());
const giuntiP = docP.getRoot().listSkins()[0].listJoints().map(n => n.getName());
await MeshoptSimplifier.ready;
let triBoccaVecchia = 0;
for (let t = 0; t < IB.length; t += 3) if (BB[IB[t]] >= 0.5 && BB[IB[t + 1]] >= 0.5 && BB[IB[t + 2]] >= 0.5) triBoccaVecchia++;
if (SEMPLIFICA.interno.triangoli + SEMPLIFICA.denti.triangoli > triBoccaVecchia) throw new Error('La bocca nuova costerebbe più di quella del v1.02: ' + triBoccaVecchia);
const parti = [];
for (const [k, nome] of [[3, 'interno'], [4, 'denti']]) {
  const p = primsP[k], P = A(p, 'POSITION'), N = A(p, 'NORMAL'), J = A(p, 'JOINTS_0'), W = A(p, 'WEIGHTS_0'), I = p.getIndices().getArray(), Tp = T(p);
  const C = p.getAttribute('COLOR_0'), Ca = C.getArray(), Cmax = C.getNormalized() ? (Ca instanceof Uint16Array ? 65535 : 255) : 1;
  const n = P.length / 3, pv = [];
  for (let i = 0; i < n; i++) {
    const ossa = [], pesi = [];
    for (let q = 0; q < 4; q++) {
      const w = W[4 * i + q]; if (!(w > 1e-6)) continue;
      const g = OSSA[giuntiP[J[4 * i + q]]]; if (!g) throw new Error('Osso inatteso nella bocca del pacchetto: ' + giuntiP[J[4 * i + q]]);
      ossa.push(giuntiB.indexOf(g)); pesi.push(w);
    }
    const somma = pesi.reduce((a, b) => a + b, 0), v = {
      p: [P[3 * i] / scala, P[3 * i + 1] / scala, P[3 * i + 2] / scala], n: [N[3 * i], N[3 * i + 1], N[3 * i + 2]],
      j: [0, 0, 0, 0], w: [0, 0, 0, 0], c: Ca[4 * i] / Cmax, f: Tp.map(t => [t[3 * i] / scala, t[3 * i + 1] / scala, t[3 * i + 2] / scala]),
    };
    ossa.forEach((o, q) => { v.j[q] = o; v.w[q] = pesi[q] / somma; });
    pv.push(v);
  }
  // 1. saldatura per posizione: i doppioni del pacchetto (cuciture delle uv, spigoli) hanno stessi pesi, colore e forme
  const perPunto = new Map(), punto = new Int32Array(n), membri = [];
  for (let i = 0; i < n; i++) {
    const chiave = P[3 * i] + ',' + P[3 * i + 1] + ',' + P[3 * i + 2];
    let u = perPunto.get(chiave); if (u === undefined) { u = membri.length; perPunto.set(chiave, u); membri.push([]); }
    punto[i] = u; membri[u].push(i);
  }
  const firma = v => [...v.j, ...v.w.map(x => x.toFixed(6)), v.c.toFixed(4), ...v.f.flat().map(x => x.toFixed(9))].join('|');
  for (const m of membri) if (m.some(i => firma(pv[i]) !== firma(pv[m[0]]))) throw new Error('Doppioni diversi nella bocca del pacchetto (' + nome + ')');
  const np = membri.length, Fp = new Float32Array(np * 3);
  membri.forEach((m, u) => { for (let c = 0; c < 3; c++) Fp[3 * u + c] = pv[m[0]].p[c]; });
  const idx = Uint32Array.from(I, i => punto[i]);
  // 2. semplificazione: si tolgono i lati che cambiano meno la forma, a bocca chiusa e in ogni forma piena che muove la parte
  const regola = SEMPLIFICA[nome], mosse = nomi.map((_, t) => t).filter(t => membri.some(m => pv[m[0]].f[t].some(x => Math.abs(x) > 1e-6)));
  const misura = MeshoptSimplifier.getScale(Fp, 3), na = mosse.length * 3, att = new Float32Array(np * na);
  membri.forEach((m, u) => mosse.forEach((t, q) => { for (let c = 0; c < 3; c++) att[u * na + 3 * q + c] = (Fp[3 * u + c] + pv[m[0]].f[t][c]) / misura; }));
  const [out] = MeshoptSimplifier.simplifyWithAttributes(idx, Fp, 3, att, na, new Array(na).fill(regola.pesoForme / mosse.length), null,
    regola.triangoli * 3, 0.05, regola.bordoFermo ? ['LockBorder'] : []);
  if (out.length / 3 > regola.triangoli || out.length / 3 < regola.triangoli * 0.9) throw new Error('Semplificazione inattesa (' + nome + '): ' + out.length / 3);
  // scarto: distanza massima di un punto del pacchetto dalla bocca semplificata, a bocca chiusa e in ogni forma piena
  let scarto = 0;
  for (const t of [-1, ...mosse]) {
    const q = u => [0, 1, 2].map(c => Fp[3 * u + c] + (t < 0 ? 0 : pv[membri[u][0]].f[t][c]));
    const tri = []; for (let s = 0; s < out.length; s += 3) tri.push([q(out[s]), q(out[s + 1]), q(out[s + 2])]);
    for (let u = 0; u < np; u++) { const x = q(u); scarto = Math.max(scarto, Math.min(...tri.map(([a, b, c]) => distanzaTriangolo(x, a, b, c)))); }
  }
  // 3. ogni angolo dei triangoli rimasti prende il vertice del pacchetto in quel punto con la normale più vicina a quella del
  // triangolo (sugli spigoli dei denti le normali sono due o più), poi si saldano gli angoli uguali
  const mappa = new Map(), vert = [], tri = [];
  for (let s = 0; s < out.length; s += 3) {
    const [a, b, c] = [out[s], out[s + 1], out[s + 2]];
    const e1 = [0, 1, 2].map(q => Fp[3 * b + q] - Fp[3 * a + q]), e2 = [0, 1, 2].map(q => Fp[3 * c + q] - Fp[3 * a + q]);
    const fn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    for (const u of [a, b, c]) {
      let scelto = membri[u][0], meglio = -Infinity;
      for (const i of membri[u]) { const v = pv[i], d = (v.n[0] * fn[0] + v.n[1] * fn[1] + v.n[2] * fn[2]) / (Math.hypot(...v.n) || 1); if (d > meglio) { meglio = d; scelto = i; } }
      const v = pv[scelto], chiave = [...v.p.map(x => x.toFixed(7)), ...v.n.map(x => x.toFixed(5)), firma(v)].join('|');
      if (!mappa.has(chiave)) { mappa.set(chiave, vert.length); vert.push(v); }
      tri.push(mappa.get(chiave));
    }
  }
  const cs = pv.map(v => v.c);
  parti.push({ nome, vert, tri, verticiPacchetto: n, triangoliPacchetto: I.length / 3, punti: np, triangoli: out.length / 3, scartoMm: +(scarto * 1000).toFixed(2),
    formeConsiderate: mosse.map(t => nomi[t]), colore: [Math.min(...cs), Math.max(...cs)] });
}
// denti: la fila più alta è quella di sopra (2), l'altra quella di sotto (3); interno: da 1 (fondo) a 1,4 (bordo delle labbra)
{
  const d = parti[1], radice = d.vert.map((_, i) => i), trova = a => { while (radice[a] !== a) a = radice[a] = radice[radice[a]]; return a; };
  for (let t = 0; t < d.tri.length; t += 3) { const a = trova(d.tri[t]); radice[trova(d.tri[t + 1])] = a; radice[trova(d.tri[t + 2])] = a; }
  const gruppi = new Map(); d.vert.forEach((v, i) => { const r = trova(i); if (!gruppi.has(r)) gruppi.set(r, []); gruppi.get(r).push(v.p[1]); });
  if (gruppi.size !== 2) throw new Error('Le file di denti dovrebbero essere due: ' + gruppi.size);
  const quota = new Map([...gruppi].map(([r, y]) => [r, y.reduce((a, b) => a + b, 0) / y.length]));
  const alta = [...quota].sort((a, b) => b[1] - a[1])[0][0];
  d.vert.forEach((v, i) => { v.b = trova(i) === alta ? 2 : 3; });
  const [cmin, cmax] = parti[0].colore;      // estremi di tutto l'interno del pacchetto, non solo dei vertici rimasti
  parti[0].vert.forEach(v => { v.b = 1 + 0.4 * (v.c - cmin) / Math.max(cmax - cmin, 1e-6); });
}

// ---- nuova maglia: corpo del v1.02 senza la vecchia bocca, poi interno e denti
const nb = parti.reduce((s, p) => s + p.vert.length, 0), nv = nTieni + nb;
const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), J = new (JB.constructor)(nv * 4), W = new (WB.constructor)(nv * 4);
const Bo = new Float32Array(nv), Z = new Float32Array(nv * 3), Nu = new Float32Array(nv), Sc = new Float32Array(nv);
const F = nomi.map(() => new Float32Array(nv * 3));
for (let i = 0; i < nvB; i++) {
  const o = tieni[i]; if (o < 0) continue;
  for (let k = 0; k < 3; k++) { P[3 * o + k] = PB[3 * i + k]; N[3 * o + k] = NB[3 * i + k]; Z[3 * o + k] = ZB[3 * i + k]; }
  for (let k = 0; k < 2; k++) U[2 * o + k] = UB[2 * i + k];
  for (let k = 0; k < 4; k++) { J[4 * o + k] = JB[4 * i + k]; W[4 * o + k] = WB[4 * i + k]; }
  Bo[o] = BB[i]; Nu[o] = NUB[i]; Sc[o] = SB[i];
  nomi.forEach((_, t) => { const q = cambiate.indexOf(t); for (let k = 0; k < 3; k++) F[t][3 * o + k] = q >= 0 ? nuoveForme[q][3 * o + k] : TB[t][3 * i + k]; });
}
const indici = [];
let misti = 0;
for (let t = 0; t < IB.length; t += 3) {
  const a = tieni[IB[t]], b = tieni[IB[t + 1]], c = tieni[IB[t + 2]];
  if (a >= 0 && b >= 0 && c >= 0) indici.push(a, b, c); else if (a >= 0 || b >= 0 || c >= 0) misti++;
}
if (misti) throw new Error('Triangoli a cavallo tra pelle e vecchia bocca: ' + misti);
const triCorpo = indici.length / 3;
let o = nTieni;
for (const parte of parti) {
  const inizio = o;
  for (const v of parte.vert) {
    for (let k = 0; k < 3; k++) { P[3 * o + k] = v.p[k]; N[3 * o + k] = v.n[k]; }
    U[2 * o] = 0; U[2 * o + 1] = 1;      // come la bocca del v1.02: il colore lo decide _bocca
    for (let k = 0; k < 4; k++) { J[4 * o + k] = v.j[k]; W[4 * o + k] = v.w[k]; }
    Bo[o] = v.b; v.f.forEach((d, t) => { for (let k = 0; k < 3; k++) F[t][3 * o + k] = d[k]; });
    o++;
  }
  for (const i of parte.tri) indici.push(inizio + i);
}

// ---- normali delle forme: per gruppi di vertici nello stesso punto con normali simili (le cuciture restano morbide, gli
// spigoli dei denti restano spigoli), si ruota la normale del modello come ruota la superficie quando la forma è piena
const gruppo = new Int32Array(nv), rappresentanti = [], perPunto = new Map();
for (let i = 0; i < nv; i++) {
  const k = P[3 * i].toFixed(6) + ',' + P[3 * i + 1].toFixed(6) + ',' + P[3 * i + 2].toFixed(6) + ',' + (Bo[i] > 1.5 ? 2 : Bo[i] > 0.5 ? 1 : 0);
  const lista = perPunto.get(k) || []; perPunto.set(k, lista);
  let g = -1;
  for (const [r, id] of lista) if (N[3 * r] * N[3 * i] + N[3 * r + 1] * N[3 * i + 1] + N[3 * r + 2] * N[3 * i + 2] > 0.9) { g = id; break; }
  if (g < 0) { g = rappresentanti.length; rappresentanti.push(i); lista.push([i, g]); }
  gruppo[i] = g;
}
const ng = rappresentanti.length;
function normaliGruppi(D) {
  const acc = new Float64Array(ng * 3);
  for (let t = 0; t < indici.length; t += 3) {
    const [a, b, c] = [indici[t], indici[t + 1], indici[t + 2]];
    const q = i => [P[3 * i] + (D ? D[3 * i] : 0), P[3 * i + 1] + (D ? D[3 * i + 1] : 0), P[3 * i + 2] + (D ? D[3 * i + 2] : 0)];
    const pa = q(a), pb = q(b), pc = q(c);
    const u = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], v = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) acc[3 * gruppo[i] + k] += n[k];
  }
  for (let g = 0; g < ng; g++) { const l = Math.hypot(acc[3 * g], acc[3 * g + 1], acc[3 * g + 2]) || 1; for (let k = 0; k < 3; k++) acc[3 * g + k] /= l; }
  return acc;
}
function ruota(a, b, n) {      // ruota n come la rotazione più breve che porta a su b (a, b unitari)
  const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const x = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (c < -0.999) return null;
  const k = 1 / (1 + c), d = x[0] * n[0] + x[1] * n[1] + x[2] * n[2];
  const xn = [x[1] * n[2] - x[2] * n[1], x[2] * n[0] - x[0] * n[2], x[0] * n[1] - x[1] * n[0]];
  return [0, 1, 2].map(i => n[i] * c + xn[i] + x[i] * d * k);      // formula di Rodrigues
}
const base = normaliGruppi(null), FN = [], misureNormali = {};
const tocca = new Uint8Array(ng);
for (let t = 0; t < nomi.length; t++) {
  const D = F[t], dn = new Float32Array(nv * 3), def = normaliGruppi(D);
  tocca.fill(0);
  for (let tr = 0; tr < indici.length; tr += 3) {
    const mosso = [0, 1, 2].some(q => { const i = indici[tr + q]; return D[3 * i] || D[3 * i + 1] || D[3 * i + 2]; });
    if (mosso) for (let q = 0; q < 3; q++) tocca[gruppo[indici[tr + q]]] = 1;
  }
  let cambiateN = 0, opposte = 0, massimo = 0;
  for (let i = 0; i < nv; i++) {
    const g = gruppo[i]; if (!tocca[g]) continue;
    const n = [N[3 * i], N[3 * i + 1], N[3 * i + 2]];
    const r = ruota([base[3 * g], base[3 * g + 1], base[3 * g + 2]], [def[3 * g], def[3 * g + 1], def[3 * g + 2]], n);
    if (!r) { opposte++; continue; }
    const d = [r[0] - n[0], r[1] - n[1], r[2] - n[2]], l = Math.hypot(...d);
    if (l < 1e-4) continue;
    for (let k = 0; k < 3; k++) dn[3 * i + k] = d[k];
    cambiateN++; massimo = Math.max(massimo, l);
  }
  FN.push(dn); misureNormali[nomi[t]] = { normaliCambiate: cambiateN, scartoMassimo: +massimo.toFixed(3), rovesciateEscluse: opposte };
}

// ---- scrittura: stessi nodi, scheletro, materiale e immagine; nuovi dati della maglia
const buffer = docB.getRoot().listBuffers()[0];
const vecchi = [...primB.listAttributes(), primB.getIndices(), ...primB.listTargets().flatMap(t => t.listAttributes())];
const nuovo = (arr, tipo, sparse = false, normalizzato = false) => docB.createAccessor().setType(tipo).setArray(arr).setBuffer(buffer).setSparse(sparse).setNormalized(normalizzato);
primB.setAttribute('POSITION', nuovo(P, 'VEC3')).setAttribute('NORMAL', nuovo(N, 'VEC3')).setAttribute('TEXCOORD_0', nuovo(U, 'VEC2'))
  .setAttribute('JOINTS_0', nuovo(J, 'VEC4')).setAttribute('WEIGHTS_0', nuovo(W, 'VEC4', false, primB.getAttribute('WEIGHTS_0').getNormalized()))
  .setAttribute('_BOCCA', nuovo(Bo, 'SCALAR')).setAttribute('_ZONA', nuovo(Z, 'VEC3')).setAttribute('_NUMERO', nuovo(Nu, 'SCALAR')).setAttribute('_SCURO', nuovo(Sc, 'SCALAR'));
primB.setIndices(nuovo(nv < 65536 ? Uint16Array.from(indici) : Uint32Array.from(indici), 'SCALAR'));
for (const t of primB.listTargets()) { primB.removeTarget(t); t.dispose(); }
nomi.forEach((nome, t) => primB.addTarget(docB.createPrimitiveTarget(nome).setAttribute('POSITION', nuovo(F[t], 'VEC3', true)).setAttribute('NORMAL', nuovo(FN[t], 'VEC3', true))));
for (const a of vecchi) if (!a.listParents().some(p => p.propertyType !== 'Root')) a.dispose();
docB.getRoot().getAsset().generator = 'WATERPOLO 7 strumenti/viso-v12.mjs (glTF-Transform)';
const uscita = await io.writeBinary(docB);
const fileUscita = path.resolve(arg('uscita') || path.join(ROOT, MODELLO));
fs.writeFileSync(fileUscita, uscita);

const rapporto = {
  base: { sha256: SHA_BASE, vertici: nvB, triangoli: IB.length / 3 },
  pacchetto: { file: 'dati-sorgente/modelli/pallanuotista-v12/player_pool_celebrations_anim.glb', sha256: SHA_PACCHETTO, scala: +scala.toFixed(6) },
  uscita: { sha256: sha(uscita), byte: uscita.length, vertici: nv, triangoli: indici.length / 3 },
  boccaVecchia: { vertici: nvB - nTieni, triangoli: IB.length / 3 - triCorpo },
  boccaNuova: parti.map(p => ({ parte: p.nome, verticiPacchetto: p.verticiPacchetto, triangoliPacchetto: p.triangoliPacchetto, punti: p.punti,
    obiettivo: SEMPLIFICA[p.nome].triangoli, triangoli: p.triangoli, vertici: p.vert.length, scartoMassimoMm: p.scartoMm,
    pesoForme: SEMPLIFICA[p.nome].pesoForme, bordoFermo: SEMPLIFICA[p.nome].bordoFermo, formeConsiderate: p.formeConsiderate })),
  meshoptimizer: JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules/meshoptimizer/package.json'), 'utf8')).version,
  formeCambiate: CAMBIATE, formeUguali: uguali.map(i => nomi[i]),
  corrispondenza: { verticiCoincidenti: misure.coincidenti, verticiInterpolati: misure.interpolati, distanzaMassimaMm: +(misure.distanzaMassima * 1000).toFixed(3), scartoMassimoFormeUgualiMm: +(misure.scartoFormeUguali * 1000).toFixed(4) },
  normaliDelleForme: misureNormali,
};
const fileRapporto = path.resolve(arg('rapporto') || path.join(ROOT, 'modelli-sorgente/pallanuotista/v104/viso-v12.json'));
fs.mkdirSync(path.dirname(fileRapporto), { recursive: true });
fs.writeFileSync(fileRapporto, JSON.stringify(rapporto, null, 1) + '\n');
console.log(JSON.stringify({ uscita: rapporto.uscita, boccaVecchia: rapporto.boccaVecchia, boccaNuova: rapporto.boccaNuova, corrispondenza: rapporto.corrispondenza }));
