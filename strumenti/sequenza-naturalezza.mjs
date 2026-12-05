// SEQUENZA VERA DI PARTITA (v1.09, consegna di Codex: «servono sequenze vere, non soltanto un limite numerico»). Ripete la partita
// computer contro computer della sonda della naturalezza (stesso seme, ITA–HUN, 240 s per tempo), si ferma all'istante «da» e
// fotografa da vicino il giocatore scelto ogni «passo» fotogrammi fino ad «a», con la camera ferma di lato (perpendicolare al suo
// fronte all'inizio, così si vedono inclinazione e rotazioni); a ogni fotogramma misura l'inclinazione dell'asse bacino–testa, il giro
// della linea delle spalle disegnate e la palla rispetto alla mano. Con due build (--dist e --dist2) fa le due righe «prima» e «dopo»
// nello stesso foglio (serve ffmpeg). Solo lettura: la partita non cambia.
// Uso: node strumenti/sequenza-naturalezza.mjs --dist=<prima> [--dist2=<dopo>] --sq=ITA --num=12 --da=11.30 --a=11.62 [--seme=401]
//      [--tempo=240] [--uid=8 al posto di --sq e --num] [--passo=2] [--uscita=cartella] [--lato=1|-1] [--distanza=3.2] [--porta=4660]
// I tempi sono quelli del gioco (game.time, che conta tutto il gioco vivo della partita), come nelle sonde: sonda-naturalezza usa
// --seme=401 --tempo=240 (seconda partita: --seme=420), sonda-rotazione-tiro --seme=33 --tempo=480 (seconda partita: --seme=40).
import { chromium } from 'playwright';
import { preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = k => process.argv.find(x => x.startsWith('--' + k + '='))?.slice(k.length + 3);
const dists = [arg('dist') || 'dist', arg('dist2')].filter(Boolean), sq = arg('sq'), num = +arg('num'), uid = arg('uid'), da = +arg('da'), a = +arg('a');
const tempo = arg('tempo') || '240';
const seme = +(arg('seme') || 401), passo = +(arg('passo') || 2), lato = +(arg('lato') || 1), distanza = +(arg('distanza') || 3.2);
const uscita = arg('uscita') || path.join(ROOT, 'tests', 'screenshot', 'sequenze'), porta0 = +(arg('porta') || 4660);
if (!(uid || sq && num) || !(a > da)) { console.log('Uso: --dist=<build> [--dist2=<build>] --sq=ITA --num=12 (oppure --uid=8) --da=11.3 --a=11.6'); process.exit(1); }
const nome = `${uid ? 'uid' + uid : sq + num}-s${seme}-${da.toFixed(2)}`;
fs.mkdirSync(uscita, { recursive: true });
const righe = [];
for (const [k, dist] of dists.entries()) {
  const server = await preview({ root: ROOT, logLevel: 'warn', build: { outDir: dist }, preview: { port: porta0 + k, host: '127.0.0.1', strictPort: true } });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await browser.newPage({ viewport: { width: 400, height: 400 } });
  await pg.addInitScript(s0 => {
    let s = s0; window.__rnd = () => { s = s + 0x6D2B79F5 | 0; let q = Math.imul(s ^ s >>> 15, 1 | s); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
    let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
    window.__passo = () => { now += 1000 / 60; window.__raf(now); };
  }, seme);
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 120000, polling: 100 });
  const r = await pg.evaluate(({ sq, num, uid, tempo, da, a, passo, lato, distanza }) => {
    const H = window.__pallanuoto, g = H.game, b = H.ball, C = H.camera;
    H.scegliSquadre('ITA', 'HUN'); H.imposta('len', tempo); document.getElementById('goBtn').click();
    g.autoplay = true; for (const t of H.teams) t.human = false;
    const disegna = H.renderer.render; H.renderer.render = () => {};
    for (let i = 0; i < 60 * 60 * 40 && g.state !== 'over' && !(g.state === 'play' && g.time >= da); i++) window.__passo();
    const p = H.allPlayers.find(q => uid ? q.uid === +uid : q.team.short === sq && q.num === num);
    if (!p) return { errore: 'giocatore non trovato' };
    H.renderer.render = disegna;
    const V = H.ball3d.position.constructor, O = p.mesh.corpo.ossa;
    const loc = o => { const v = new V(); o.getWorldPosition(v); p.mesh.g.worldToLocal(v); return v; };
    const mondo = o => { const v = new V(); o.getWorldPosition(v); return v; };
    // camera ferma: di lato rispetto al fronte all'inizio della sequenza, all'altezza dell'acqua, guarda il giocatore
    const fx = p.fx, fz = p.fz, cx = p.x - fz * distanza * lato, cz = p.z + fx * distanza * lato;
    const out = [], foto = [];
    for (let f = 0; g.time <= a && f < 600; f++) {
      if (f > 0) { window.__passo(); H.replay?.interrompiReplay?.(); }
      const te = loc(O.testa), ba = loc(O.bacino), asse = te.clone().sub(ba);
      const incl = Math.acos(Math.max(-1, Math.min(1, asse.y / asse.length()))) * 180 / Math.PI * (asse.x < 0 ? -1 : 1);
      const d = mondo(O.bracD), s = mondo(O.bracS), spalle = Math.atan2(d.z - s.z, d.x - s.x) * 180 / Math.PI;
      const tiene = b.holder === p && b.state === 'held', mano = mondo(p.mano === 'S' && tiene ? O.manoS : O.manoD);
      out.push({ t: +g.time.toFixed(3), oriz: +(p.oriz || 0).toFixed(2), incl: +incl.toFixed(1), spalle: +spalle.toFixed(1),
        fronte: +(Math.atan2(p.fz, p.fx) * 180 / Math.PI).toFixed(1), palla: tiene ? +H.ball3d.position.distanceTo(mano).toFixed(3) : null,
        gesto: p.act && !p.act.done ? p.act.kind : p.charging ? 'carica' : null });
      if (f % passo === 0) {
        C.position.set(cx, 1.05, cz); C.fov = 34; C.updateProjectionMatrix(); C.lookAt(p.x, 0.15, p.z); C.updateMatrixWorld(true);
        H.__ridisegna(); foto.push(H.renderer.domElement.toDataURL('image/jpeg', 0.85));
      }
    }
    return { out, foto, chi: `${p.team.short} #${p.num} ${p.scheda?.cognome || ''}`.trim() };
  }, { sq, num, uid, tempo, da, a, passo, lato, distanza });
  await browser.close(); server.httpServer.close();
  if (r.errore) { console.log(r.errore); process.exit(1); }
  const cart = path.join(uscita, `${nome}-${k ? 'dopo' : 'prima'}`); fs.rmSync(cart, { recursive: true, force: true }); fs.mkdirSync(cart, { recursive: true });
  r.foto.forEach((d, i) => fs.writeFileSync(path.join(cart, `f-${String(i).padStart(3, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64')));
  fs.writeFileSync(path.join(cart, 'misure.json'), JSON.stringify(r.out, null, 1));
  righe.push({ cart, n: r.foto.length });
  const salti = r.out.slice(1).map((m, i) => Math.abs(m.incl - r.out[i].incl));
  const giri = r.out.slice(1).map((m, i) => { let d = m.spalle - r.out[i].spalle; while (d > 180) d -= 360; while (d < -180) d += 360; return Math.abs(d) * 60; });
  console.log(`${k ? 'DOPO ' : 'PRIMA'} ${dist}: ${r.chi}, ${r.out.length} fotogrammi, inclinazione massima per fotogramma ${Math.max(...salti).toFixed(1)}°, ` +
    `giro delle spalle massimo ${Math.round(Math.max(...giri))}°/s`);
  console.log('   t      assetto  inclinazione  spalle  fronte  palla-mano  gesto');
  for (const m of r.out) console.log(`   ${m.t.toFixed(3)}  ${m.oriz.toFixed(2)}     ${String(m.incl).padStart(6)}°     ${String(m.spalle).padStart(6)}  ${String(m.fronte).padStart(6)}  ${m.palla == null ? '   -' : m.palla.toFixed(3)}       ${m.gesto || ''}`);
}
// foglio: una riga per build, al massimo 10 fotografie per riga
try {
  const n = Math.min(10, ...righe.map(x => x.n)), parti = [];
  for (const [i, x] of righe.entries()) {
    const f = path.join(uscita, `${nome}-riga${i}.jpg`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(x.cart, 'f-%03d.jpg'), '-frames:v', '1', '-vf', `scale=200:200,tile=${n}x1`, f]); parti.push(f);
  }
  const foglio = path.join(uscita, `${nome}.jpg`);
  if (parti.length > 1) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...parti.flatMap(f => ['-i', f]), '-filter_complex', `vstack=inputs=${parti.length}`, foglio]);
  else fs.copyFileSync(parti[0], foglio);
  for (const f of parti) fs.rmSync(f);
  console.log(`foglio: ${foglio} (righe: ${righe.length > 1 ? 'prima sopra, dopo sotto' : 'una'}; una foto ogni ${passo} fotogrammi)`);
} catch (e) { console.log('foglio non composto (ffmpeg): ' + e.message.split('\n')[0]); }
