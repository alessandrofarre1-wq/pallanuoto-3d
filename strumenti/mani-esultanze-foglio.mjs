// Mani nelle esultanze (v1.06). Ale: «le mani nelle esultanze sono flosce oppure hanno delle posizioni innaturali».
// Per ognuna delle sette esultanze registrate (esultanza-registrata.js) la mano del marcatore del gioco e la stessa mano del modello
// originale del pacchetto v12 (dati-sorgente/modelli/pallanuotista-v12/player_pool_celebrations_anim.glb, con la sua clip) nello
// stesso istante: foto ravvicinate da tre lati (davanti al busto, di lato, dal palmo) e, per ogni dito, la piega di ogni nocca
// verso il palmo (gradi, negativa = dito piegato all'indietro) e di lato. Così si vede se le dita flosce vengono dalla clip o dal
// passaggio sul nostro modello.
// Uso: node strumenti/mani-esultanze-foglio.mjs [--uscita=tests/screenshot/mani-esultanze] [--clip=0,3] [--mancino] [--momenti=0.8,1.4,2.0]
//   [--foto=240]: lato in pixel di ogni foto nel foglio; [--forme={"indica":{"Thumb":[...]}}]: prova altre forme di MANI_ESULTANZA
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import sharp from 'sharp';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = n => process.argv.find(a => a.startsWith('--' + n + '='))?.slice(n.length + 3);
const uscita = path.resolve(ROOT, arg('uscita') || 'tests/screenshot/mani-esultanze'), mancino = process.argv.includes('--mancino');
const forme = arg('forme') ? JSON.parse(arg('forme')) : null;
const solo = arg('clip')?.split(',').map(Number), MOMENTI = (arg('momenti') || '0.8,1.4,2.0').split(',').map(Number), LATO = 560;
fs.mkdirSync(uscita, { recursive: true });
const sorgente = { name: 'sorgente-esultanze', resolveId: id => id === '/@sorgente-esultanze' ? id : null,
  load: id => id === '/@sorgente-esultanze' ? "export * as THREE from 'three';export {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';" : null };
const server = await createServer({ root: ROOT, logLevel: 'warn', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, plugins: [sorgente] });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: LATO, height: LATO } }), errori = [];
  page.setDefaultTimeout(600000); page.on('pageerror', e => errori.push(e.message));
  await page.addInitScript(() => { let n = 74; window.__rnd = () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return (n + .5) / 4294967296; }; window.requestAnimationFrame = () => 1; });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(() => window.__pallanuoto?.modelloPronto, null, { timeout: 120000, polling: 100 });
  const risultato = await page.evaluate(async ({ solo, mancino, MOMENTI, forme }) => {
    const [S, P, W, E, { THREE, GLTFLoader }] = await Promise.all([import('/src/stato.js'), import('/src/grafica/pose.js'), import('/src/grafica/scena.js'), import('/src/grafica/esultanza-registrata.js'), import('/@sorgente-esultanze')]);
    // forme di prova: i valori sostituiscono quelli di MANI_ESULTANZA nelle stesse liste (solo in questa pagina)
    const sostituisci = (dst, src) => { for (const [k, v] of Object.entries(src)) { if (!(k in dst)) throw new Error('forma sconosciuta: ' + k); if (Array.isArray(v)) v.forEach((x, i) => { dst[k][i] = x; }); else sostituisci(dst[k], v); } };
    if (forme) sostituisci(E.MANI_ESULTANZA, forme);
    const real = W.renderer.render.bind(W.renderer); W.renderer.render = () => {};
    const gltf = await new GLTFLoader().loadAsync('/dati-sorgente/modelli/pallanuotista-v12/player_pool_celebrations_anim.glb');
    const src = gltf.scene, mixer = new THREE.AnimationMixer(src); W.scene.add(src); src.position.set(0, 0, 0);
    const V = () => new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
    const nomi = { sR: ['rightArm', 'upperarm_r'], sL: ['leftArm', 'upperarm_l'], collo: ['neck', 'neck_01'], bacino: ['hips', 'pelvis'],
      manor: ['rightHand', 'hand_r'], manol: ['leftHand', 'hand_l'], avamr: ['rightForeArm', 'lowerarm_r'], avaml: ['leftForeArm', 'lowerarm_l'] };
    const DITA = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
    const osso = (radice, nome) => { const o = radice.getObjectByName(nome); if (!o) throw new Error('osso mancante ' + nome); return o; };
    const pos = o => o.getWorldPosition(V()), asse = o => Y.clone().applyQuaternion(o.getWorldQuaternion(q)).normalize();
    // dita: il figlio di ogni osso sta lungo il suo +Y nei due modelli (convenzione di Blender); lo si controlla qui una volta
    const controllaAssi = radice => { let peggio = 0; for (const l of ['left', 'right']) for (const d of DITA) for (const k of [1, 2]) {
      const o = osso(radice, l + 'Hand' + d + k), f = osso(radice, l + 'Hand' + d + (k + 1)); peggio = Math.max(peggio, f.position.clone().normalize().angleTo(Y)); }
      return +(peggio * 180 / Math.PI).toFixed(1); };
    // sistema del busto e misure di una mano: piega (verso il palmo) e scostamento laterale di ogni nocca, in gradi
    const misuraMano = (radice, i, lato) => {
      const g = k => osso(radice, nomi[k][i]);
      const sR = pos(g('sR')), sL = pos(g('sL')), R = sR.clone().sub(sL).normalize(), Uv = pos(g('collo')).sub(pos(g('bacino')));
      const U = Uv.addScaledVector(R, -Uv.dot(R)).normalize(), F = V().crossVectors(U, R);
      const pre = lato === 'r' ? 'rightHand' : 'leftHand', mano = g('mano' + lato), h = pos(mano);
      const p1 = n => pos(osso(radice, pre + n + '1'));
      const palmo = V().crossVectors(p1('Index').sub(p1('Pinky')), p1('Middle').sub(h)).normalize().multiplyScalar(lato === 'r' ? 1 : -1);
      const dita = {};
      for (const d of DITA) {
        const ossa = [1, 2, 3].map(k => osso(radice, pre + d + k)), dirs = [p1(d).sub(h).normalize(), ...ossa.map(asse)];
        const nocche = [];
        for (let k = 0; k < 3; k++) {
          const a = dirs[k], b = dirs[k + 1], n = palmo.clone().addScaledVector(a, -palmo.dot(a)).normalize(), s = V().crossVectors(a, n);
          nocche.push([+(Math.atan2(b.dot(n), b.dot(a)) * 180 / Math.PI).toFixed(1), +(Math.asin(Math.max(-1, Math.min(1, b.dot(s)))) * 180 / Math.PI).toFixed(1)]);
        }
        dita[d] = nocche;
      }
      const lung = p1('Middle').distanceTo(h) + [1, 2].reduce((t, k) => t + pos(osso(radice, pre + 'Middle' + k)).distanceTo(pos(osso(radice, pre + 'Middle' + (k + 1)))), 0) * 1.5;
      const centro = h.clone().lerp(pos(osso(radice, pre + 'Middle2')), 0.6);
      const braccio = h.clone().sub(pos(g('avam' + lato))).normalize();
      return { R, U, F, palmo, centro, lung, braccio, dita, polso: +(asse(mano).angleTo(braccio) * 180 / Math.PI).toFixed(1) };
    };
    // foto: soltanto il corpo indicato (gli altri oggetti della scena nascosti), camera attorno alla mano
    const nascosti = [], cam = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
    const soloQuesto = obj => { nascosti.length = 0; for (const c of W.scene.children) if (!c.isLight && c.visible && c !== obj) { nascosti.push(c); c.visible = false; } obj.visible = true; };
    const ripristina = () => { for (const c of nascosti) c.visible = true; };
    const foto = (obj, m, viste) => {
      soloQuesto(obj); const out = [];
      for (const [nome, dir] of viste) {
        const d = dir(m).normalize(); cam.position.copy(m.centro).addScaledVector(d, m.lung * 2.6);
        cam.up.copy(Math.abs(d.dot(m.U)) > 0.9 ? m.F : m.U); cam.lookAt(m.centro); cam.updateProjectionMatrix();
        real(W.scene, cam); out.push({ nome, img: W.renderer.domElement.toDataURL('image/jpeg', 0.9) });
      }
      ripristina(); return out;
    };
    const VISTE = [['davanti', m => m.F.clone()], ['lato', m => m.R.clone().multiplyScalar(m.lato === 'r' ? 1 : -1).add(m.F.clone().multiplyScalar(0.3))], ['palmo', m => m.palmo.clone()]];
    const p = S.teams[0].players[4], C = p.mesh.corpo;
    const assi = { gioco: controllaAssi(C.radice), pacchetto: controllaAssi(src) };
    const righe = [];
    for (const [indice, nome] of E.ESULTANZE.entries()) {
      if (solo && !solo.includes(indice)) continue;
      const clip = gltf.animations.find(a => a.name === nome); if (!clip) throw new Error('esultanza mancante nel pacchetto: ' + nome);
      mixer.stopAllAction(); mixer.clipAction(clip).reset().play();
      window.__esultanza = indice; S.teams[0].dir = 1;
      for (const x of S.allPlayers) x.mesh.g.visible = false;
      Object.assign(p, { x: 0, z: 0, fx: 1, fz: 0, vx: 0, vz: 0, act: null, charging: false, excluded: false, oriz: 0, phase: 0, J: null, palmi: null, spina: null, giuntiVista: null, bracciaVista: null, mano: mancino ? 'S' : 'D' });
      p.mesh.g.visible = true;
      Object.assign(S.game, { state: 'stop', time: 100, timer: 2.6, penalty: null });
      Object.assign(S.ball, { holder: null, state: 'flight', inRete: true, shooter: p, tiroReplay: { uid: p.uid, numero: p.num } });
      const es = C.esultanzaRegistrata; if (es) Object.assign(es, { attivo: false, clip: -1, gol: null, peso: 0, daPeso: 0, eta: 0 });
      let f = 0;
      for (const te of MOMENTI) {
        for (; f < Math.round(te * 60); f++) { S.game.time += 1 / 60; S.game.timer -= 1 / 60; P.updateRig(p, 1 / 60, S.game.time); }
        p.mesh.g.updateWorldMatrix(true, true);
        const t = te - E.ESULTANZA_REGISTRATA.ritardo; mixer.setTime(t); src.updateMatrixWorld(true);
        const riga = { indice, nome, te, t: +t.toFixed(3), peso: +(es?.peso ?? 0).toFixed(3), mani: {} };
        for (const lato of ['r', 'l']) {
          // mancino: la mano destra del gioco fa quello che fa la sinistra della clip
          const latoClip = mancino ? (lato === 'r' ? 'l' : 'r') : lato;
          const g = misuraMano(C.radice, 1, lato), c = misuraMano(src, 0, latoClip); g.lato = lato; c.lato = latoClip;
          riga.mani[lato] = { gioco: { dita: g.dita, polso: g.polso }, pacchetto: { dita: c.dita, polso: c.polso },
            foto: { gioco: foto(p.mesh.g, g, VISTE), pacchetto: foto(src, c, VISTE) } };
        }
        righe.push(riga);
      }
    }
    window.__esultanza = null;
    return { assi, righe };
  }, { solo, mancino, MOMENTI, forme });
  if (errori.length) console.log('errori nella pagina: ' + errori.join(' | '));
  // un foglio per esultanza e mano: righe = momenti; colonne = davanti, lato, palmo (gioco | pacchetto)
  const S2 = +(arg('foto') || 240), etichetta = (testo, w, h = 26) => Buffer.from(`<svg width="${w}" height="${h}"><rect width="100%" height="100%" fill="#111"/><text x="6" y="18" font-family="sans-serif" font-size="15" fill="#fff">${testo.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></svg>`);
  const sintesi = [];
  for (const indice of [...new Set(risultato.righe.map(r => r.indice))]) {
    const righe = risultato.righe.filter(r => r.indice === indice);
    for (const lato of ['r', 'l']) {
      const W2 = S2 * 6, H = 30 + righe.length * (S2 + 26), parti = [{ input: etichetta(`${righe[0].nome} · mano ${lato === 'r' ? 'destra' : 'sinistra'}${mancino ? ' · mancino' : ''} · in ogni coppia: gioco | pacchetto`, W2, 30), top: 0, left: 0 }];
      for (const [k, r] of righe.entries()) {
        const y = 30 + k * (S2 + 26), m = r.mani[lato];
        parti.push({ input: etichetta(`${r.te.toFixed(2)} s dal gol · davanti | lato | palmo`, W2), top: y, left: 0 });
        for (const [j, vista] of ['davanti', 'lato', 'palmo'].entries()) for (const [i, chi] of ['gioco', 'pacchetto'].entries()) {
          const img = Buffer.from(m.foto[chi].find(x => x.nome === vista).img.split(',')[1], 'base64');
          parti.push({ input: await sharp(img).resize(S2, S2).toBuffer(), top: y + 26, left: (j * 2 + i) * S2 });
        }
        // differenze per nocca tra gioco e pacchetto
        let peggio = { diff: 0 };
        for (const d of Object.keys(m.gioco.dita)) for (let n = 0; n < 3; n++) for (let a = 0; a < 2; a++) {
          const diff = Math.abs(m.gioco.dita[d][n][a] - m.pacchetto.dita[d][n][a]); if (diff > peggio.diff) peggio = { diff: +diff.toFixed(1), dito: d, nocca: n + 1, asse: a ? 'lato' : 'piega', gioco: m.gioco.dita[d][n][a], pacchetto: m.pacchetto.dita[d][n][a] };
        }
        sintesi.push({ esultanza: r.nome, lato, te: r.te, peso: r.peso, polso: { gioco: m.gioco.polso, pacchetto: m.pacchetto.polso }, peggio,
          piegaGioco: Object.fromEntries(Object.entries(m.gioco.dita).map(([d, v]) => [d, v.map(x => x[0])])), piegaPacchetto: Object.fromEntries(Object.entries(m.pacchetto.dita).map(([d, v]) => [d, v.map(x => x[0])])),
          latoGioco: Object.fromEntries(Object.entries(m.gioco.dita).map(([d, v]) => [d, v.map(x => x[1])])), latoPacchetto: Object.fromEntries(Object.entries(m.pacchetto.dita).map(([d, v]) => [d, v.map(x => x[1])])) });
      }
      const file = path.join(uscita, `mani-${indice}-${lato}${mancino ? '-mancino' : ''}.jpg`);
      await sharp({ create: { width: W2, height: H, channels: 3, background: '#000' } }).composite(parti).jpeg({ quality: 85 }).toFile(file);
      console.log('foglio: ' + path.relative(ROOT, file));
    }
  }
  fs.writeFileSync(path.join(uscita, `misure${mancino ? '-mancino' : ''}.json`), JSON.stringify({ assi: risultato.assi, sintesi }, null, 1) + '\n');
  console.log(JSON.stringify({ assiDitaGradi: risultato.assi, campioni: sintesi.length, peggioreDifferenza: sintesi.reduce((a, s) => s.peggio.diff > a.peggio.diff ? s : a, sintesi[0])?.peggio }));
} finally { await browser?.close(); await server.close(); }
