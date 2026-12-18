// Esultanze del pacchetto v12 di Ale (v1.04): pose complete delle 52 ossa per le sette esultanze del marcatore e due reazioni del portiere, nessuna mesh.
// Ale: «è un nuovo modello che ha anche delle esultanze [...] verifica se è meglio o peggio di quello che c'è già montato»: il
// modello resta quello del gioco (più leggero e già verificato), si prendono il viso (strumenti/viso-v12.mjs) e le esultanze.
// Stesso metodo del tiro registrato (strumenti/estrai-tiro-plask.mjs): per ogni osso la sua direzione anatomica (verso il figlio,
// con il davanti del corpo come riferimento; i piedi con l'alto) nel sistema del giocatore (x avanti, y in alto, z a destra), così
// la posa passa sul modello del gioco senza toccare ossa, pesi o maglia. In più, per ogni fotogramma, quanto salgono le spalle
// rispetto alla posa in acqua del pacchetto (tread_water): il corpo che esce dall'acqua nell'esultanza; e dove stanno i polsi.
// I campioni sono quelli della clip (30 al secondo; «celebrate» a 24 è ricampionata a 30), interpolazione lineare come nel file.
// Le tracce del viso (pesi delle forme) non si usano: il viso lo fa il gioco (espressioni.js).
// Uso: node strumenti/estrai-esultanze-v12.mjs [--pacchetto=<player_pool_celebrations_anim.glb>] [--uscita=src/grafica/dati/esultanze-v12.js]
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = n => process.argv.find(a => a.startsWith('--' + n + '='))?.slice(n.length + 3);
const SHA_PACCHETTO = 'fe5e9dca122dc0440be179a766ffc5b340622ddce2349f970f7f3d2a9095d149';      // manifest.json del pacchetto v12
const FPS = 30;
// Le sette esultanze del marcatore, poi le due reazioni del portiere. La posa in acqua è il riferimento.
const CLIP = [
  ['celebrate', 'braccio alzato'],
  ['celebrate_double_fist_pump', 'doppio pugno'],
  ['celebrate_fist_pump_overhead', 'pugno in alto'],
  ['celebrate_point_assist', 'indica il compagno'],
  ['celebrate_water_slap', "schiaffo all'acqua"],
  ['celebrate_bolt_to_di_world', 'arco verso il cielo'],
  ['celebrate_charge_up_fist_pump', 'carica e pugno'],
  ['goalie_save_arms_wide', 'portiere a braccia aperte'],
  ['goalie_save_fist_roar', 'pugno del portiere'],
];
const input = path.resolve(arg('pacchetto') || path.join(ROOT, 'dati-sorgente/modelli/pallanuotista-v12/player_pool_celebrations_anim.glb'));
const output = path.resolve(arg('uscita') || path.join(ROOT, 'src/grafica/dati/esultanze-v12.js'));
const raw = fs.readFileSync(input);
const sha = createHash('sha256').update(raw).digest('hex');
if (sha !== SHA_PACCHETTO) throw new Error('Serve player_pool_celebrations_anim.glb del pacchetto v12 (sha ' + SHA_PACCHETTO.slice(0, 8) + ')');
const len = raw.readUInt32LE(12), g = JSON.parse(raw.toString('utf8', 20, 20 + len)), bin = raw.subarray(28 + len), width = { SCALAR: 1, VEC3: 3, VEC4: 4 };
function acc(id) {
  const a = g.accessors[id], v = g.bufferViews[a.bufferView], n = width[a.type], r = [];
  if (a.componentType !== 5126 || !n) throw new Error('Accessor inatteso');
  for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) r.push(bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 4 * n) + 4 * j));
  return r;
}
const nodes = g.nodes.map(n => {
  const o = new THREE.Object3D(); o.name = n.name;
  if (n.matrix) new THREE.Matrix4().fromArray(n.matrix).decompose(o.position, o.quaternion, o.scale);
  else { o.position.fromArray(n.translation || [0, 0, 0]); o.quaternion.fromArray(n.rotation || [0, 0, 0, 1]); o.scale.fromArray(n.scale || [1, 1, 1]); }
  return o;
});
g.nodes.forEach((n, i) => n.children?.forEach(c => nodes[i].add(nodes[c])));
const root = new THREE.Group(); g.scenes[g.scene || 0].nodes.forEach(i => root.add(nodes[i]));
const riposo = nodes.map(o => [o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
const named = Object.fromEntries(nodes.map(o => [o.name, o])), q = new THREE.Quaternion();
function tracce(nome) {
  const a = g.animations.find(x => x.name === nome); if (!a) throw new Error('Clip mancante nel pacchetto: ' + nome);
  return { a, tracks: a.channels.filter(c => c.target.path !== 'weights').map(c => {
    const s = a.samplers[c.sampler]; return { o: nodes[c.target.node], kind: c.target.path, step: s.interpolation === 'STEP', t: acc(s.input), v: acc(s.output) };
  }) };
}
function pose(tracks, t) {
  nodes.forEach((o, i) => { o.position.copy(riposo[i][0]); o.quaternion.copy(riposo[i][1]); o.scale.copy(riposo[i][2]); });
  for (const a of tracks) {
    let i = 0; while (i < a.t.length - 2 && a.t[i + 1] <= t) i++;
    const j = Math.min(i + 1, a.t.length - 1), k = a.step ? (t >= a.t[j] ? 1 : 0) : Math.max(0, Math.min(1, (t - a.t[i]) / (a.t[j] - a.t[i] || 1)));
    const n = a.kind === 'rotation' ? 4 : 3, da = a.v.slice(n * i, n * i + n), a2 = a.v.slice(n * j, n * j + n);
    if (a.kind === 'rotation') { a.o.quaternion.fromArray(da); q.fromArray(a2); a.o.quaternion.slerp(q, k); }
    else { const dest = a.kind === 'translation' ? a.o.position : a.o.scale; for (let c = 0; c < 3; c++) dest.setComponent(c, da[c] + (a2[c] - da[c]) * k); }
  }
  root.updateMatrixWorld(true);
}
// nomi delle ossa del modello del gioco (gli stessi del tiro registrato); le dita hanno lo stesso nome nei due modelli
const body = { hips: 'pelvis', spine: 'spine_01', spine1: 'spine_02', spine2: 'spine_03', neck: 'neck_01', head: 'head', leftShoulder: 'clavicle_l', rightShoulder: 'clavicle_r', leftArm: 'upperarm_l', rightArm: 'upperarm_r', leftForeArm: 'lowerarm_l', rightForeArm: 'lowerarm_r', leftHand: 'hand_l', rightHand: 'hand_r', leftUpLeg: 'thigh_l', rightUpLeg: 'thigh_r', leftLeg: 'calf_l', rightLeg: 'calf_r', leftFoot: 'foot_l', rightFoot: 'foot_r', leftToeBase: 'ball_l', rightToeBase: 'ball_r' };
const child = { hips: 'spine', spine: 'spine1', spine1: 'spine2', spine2: 'neck', neck: 'head' };
for (const side of ['left', 'right']) Object.assign(child, { [side + 'Shoulder']: side + 'Arm', [side + 'Arm']: side + 'ForeArm', [side + 'ForeArm']: side + 'Hand', [side + 'Hand']: side + 'HandMiddle1', [side + 'UpLeg']: side + 'Leg', [side + 'Leg']: side + 'Foot', [side + 'Foot']: side + 'ToeBase' });
const joints = g.skins[0].joints.map(i => nodes[i].name), parent = Object.fromEntries(joints.map(n => [n, named[n].parent?.name]));
if (joints.length !== 52) throw new Error('Scheletro inatteso: ' + joints.length + ' ossa');
for (const n of joints) if (!child[n]) child[n] = named[n].children.find(c => joints.includes(c.name))?.name || null;
const wp = n => named[n].getWorldPosition(new THREE.Vector3());
const spalle = () => wp('leftArm').add(wp('rightArm')).multiplyScalar(0.5);
// riferimento: la posa di riposo del pacchetto (nessuna clip applicata)
pose([], 0);
const up = new THREE.Vector3(0, 1, 0), right = wp('rightArm').sub(wp('leftArm')); right.y = 0; right.normalize();
// lunghezza del busto a riposo (dal bacino al punto tra le spalle): la salita passa sul modello del gioco in proporzione
const torsoMm = Math.round(spalle().distanceTo(wp('hips')) * 1000);
const forward = new THREE.Vector3().crossVectors(up, right).normalize();
function frame(axis, reference) {
  const x = axis.normalize(), y = reference.clone().addScaledVector(x, -reference.dot(x));
  if (y.lengthSq() < 1e-5) y.set(0, 1, 0).addScaledVector(x, -x.y);
  y.normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y).normalize()));
}
const bind = joints.map(n => named[n].matrixWorld.clone().invert());
const frames = joints.map(n => { const axis = child[n] ? wp(child[n]).sub(wp(n)) : wp(n).sub(wp(parent[n])); return frame(axis, /(Foot|ToeBase)$/.test(n) ? up : forward); });
const descriptors = joints.map(n => ({ source: n, target: body[n] || n, child: child[n] ? (body[child[n]] || child[n]) : null, parent: parent[n] ? (body[parent[n]] || parent[n]) : null, reference: /(Foot|ToeBase)$/.test(n) ? 'up' : 'front' }));
const alignment = new THREE.Matrix4().makeBasis(forward, up, new THREE.Vector3().crossVectors(forward, up).normalize()).transpose();
// quota delle spalle nella posa in acqua del pacchetto: lo zero della salita
pose(tracce('tread_water').tracks, 0);
const spalleAcqua = spalle().y;
const clips = [], quaternioni = [];
for (const [nome, descrizione] of CLIP) {
  const { a, tracks } = tracce(nome), durata = Math.max(...tracks.map(t => t.t.at(-1)));
  const count = Math.round(durata * FPS) + 1, salita = [], mani = [], offset = quaternioni.length;
  for (let f = 0; f < count; f++) {
    pose(tracks, Math.min(durata, f / FPS));
    const riga = [];
    for (let j = 0; j < joints.length; j++) {
      const delta = named[joints[j]].matrixWorld.clone().multiply(bind[j]); delta.setPosition(0, 0, 0);
      const r = new THREE.Quaternion().setFromRotationMatrix(alignment.clone().multiply(new THREE.Matrix4().extractRotation(delta))).multiply(frames[j]).normalize();
      if (f > 0) { const p = quaternioni[quaternioni.length - 1][j]; if (r.dot(p) < 0) r.set(-r.x, -r.y, -r.z, -r.w); }
      riga.push(r);
    }
    quaternioni.push(riga);
    salita.push(Math.round((spalle().y - spalleAcqua) * 1000));      // millimetri
    // polsi rispetto al punto tra le spalle, nel sistema del giocatore (avanti, alto, destra), in millimetri: l'inquadratura del
    // primo piano li usa per sapere in anticipo quanto spazio occuperanno le braccia
    for (const lato of ['rightHand', 'leftHand']) mani.push(...wp(lato).sub(spalle()).applyMatrix4(alignment).toArray().map(x => Math.round(x * 1000)));
  }
  // chiusura del giro: l'angolo più grande tra il primo e l'ultimo fotogramma (una clip che si chiude si può ripetere)
  let chiusura = 0;
  for (let j = 0; j < joints.length; j++) chiusura = Math.max(chiusura, quaternioni[offset][j].angleTo(quaternioni.at(-1)[j]));
  clips.push({ name: a.name, nome: descrizione, duration: +durata.toFixed(4), frames: count, offset, chiusuraGradi: +(chiusura * 180 / Math.PI).toFixed(1), salitaMm: salita, maniMm: mani });
}
// DITA: nel file il pugno si chiude (e si apre) da un fotogramma all'altro, fino a 75° per falange in 1/30 s: nel primo piano è uno
// scatto. Ogni falange, rispetto al suo osso padre, passa per una media mobile di 5 fotogrammi (pesi 1-2-3-2-1): il pugno si chiude
// in circa 0,13 s, la mano e il resto del corpo restano quelli della clip.
const dito = n => /Hand(Thumb|Index|Middle|Ring|Pinky)\d$/.test(n), indice = Object.fromEntries(joints.map((n, i) => [n, i]));
const profondita = n => { let d = 0; for (let x = parent[n]; x && dito(x); x = parent[x]) d++; return d; };
const dita = joints.filter(dito).sort((x, y) => profondita(x) - profondita(y)), FINESTRA = [1, 2, 3, 2, 1];
for (const clip of clips) {
  const F = clip.frames, o = clip.offset, rel = {};
  for (const n of dita) {
    const j = indice[n], pj = indice[parent[n]], r = [];
    for (let f = 0; f < F; f++) { const x = quaternioni[o + f][pj].clone().invert().multiply(quaternioni[o + f][j]); if (f && x.dot(r[f - 1]) < 0) x.set(-x.x, -x.y, -x.z, -x.w); r.push(x); }
    rel[n] = r;
  }
  for (const n of dita) {
    const j = indice[n], pj = indice[parent[n]], r = rel[n];
    for (let f = 0; f < F; f++) {
      const m = new THREE.Quaternion(0, 0, 0, 0);
      for (let k = -2; k <= 2; k++) { const x = r[Math.min(F - 1, Math.max(0, f + k))], w = FINESTRA[k + 2]; m.x += x.x * w; m.y += x.y * w; m.z += x.z * w; m.w += x.w * w; }
      const nuovo = quaternioni[o + f][pj].clone().multiply(m.normalize());
      if (f && nuovo.dot(quaternioni[o + f - 1][j]) < 0) nuovo.set(-nuovo.x, -nuovo.y, -nuovo.z, -nuovo.w);
      quaternioni[o + f][j] = nuovo;
    }
  }
}
const packed = Buffer.alloc(quaternioni.length * joints.length * 4 * 2); let off = 0;
for (const riga of quaternioni) for (const r of riga) for (const x of r.toArray()) { packed.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x)) * 32767), off); off += 2; }
const data = { source: { file: 'dati-sorgente/modelli/pallanuotista-v12/player_pool_celebrations_anim.glb', sha256: sha, note: 'Esultanze del marcatore e reazioni del portiere dal pacchetto v12 di Ale; tracce del viso escluse; dita ammorbidite su 5 fotogrammi.' },
  bones: descriptors, fps: FPS, torsoMm, clips, encoding: 'signed-int16-le-quaternions', packed: packed.toString('base64') };
fs.writeFileSync(output, '// Generato da strumenti/estrai-esultanze-v12.mjs: pose delle esultanze del pacchetto v12 di Ale, nessuna mesh.\nexport default ' + JSON.stringify(data) + ';\n');
console.log(JSON.stringify({ output: path.relative(ROOT, output), byte: fs.statSync(output).size, ossa: joints.length, fotogrammi: quaternioni.length, torsoMm,
  clip: clips.map(c => ({ nome: c.name, durata: c.duration, fotogrammi: c.frames, chiusuraGradi: c.chiusuraGradi, salitaMassimaMm: Math.max(...c.salitaMm), salitaInizioMm: c.salitaMm[0] })) }));
