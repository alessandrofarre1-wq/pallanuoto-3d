// SEQUENZA DI BEDUINA E SCIARPA (v0.99): centroboa di spalle alla porta con il difensore dietro, gesto del computer (carica «wind»
// secondi, 0,04 = tocco breve del giocatore), cinque viste (fronte, destra, sinistra, alto, regia) ogni «passo» fotogrammi e, a ogni
// fotogramma, le misure del braccio che tira: mano e gomito rispetto alla spalla (avanti, su, destra), angolo del gomito, piega del
// polso, rotazione dell'avambraccio rispetto al gomito e sua velocità, palmo, distanza di mano e avambraccio dalla testa, giro di
// spalle e bacino, distanza palla–palmo. Un «salto» è una rotazione dell'avambraccio oltre 1500°/s o del palmo oltre 2500°/s.
// Uso: node strumenti/sequenza-schiena.mjs --dist=<build> --uscita=<cartella> [--gesti=beduina,sciarpa] [--wind=0.16] [--tag=prima]
//      [--passo=2] [--mano=D|S] [--difz=0.3] [--lotta] [--porta=4630]
// --verifica-contatti analizza in entrambe le mani la sciarpa, il volo e il replay di un gol (senza catturare immagini).
// --contatti --solo-misure aggiunge le profondità a misure.json. Con --replay la prova apre il lato di tiro.
// Scrive <uscita>/<gesto>-<tag>/<vista>-NNN.jpg e misure.json; stampa la tabella delle misure.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { preparaContattiSchiena } from './contatti-schiena.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = k => process.argv.find(x => x.startsWith('--' + k + '='))?.slice(k.length + 3);
const verifica = process.argv.includes('--verifica-contatti');
const dist = arg('dist') || 'dist', porta = +(arg('porta') || 4630), wind = +(arg('wind') || .16);
const gesti = verifica ? ['sciarpa'] : (arg('gesti') || 'beduina,sciarpa').split(',');
const mani = verifica ? ['D','S'] : [arg('mano') || 'D'];
const uscita = arg('uscita'), tag = arg('tag') || 'prima', passo = +(arg('passo') || 2), lotta = process.argv.includes('--lotta'), difz = +(arg('difz') || 0.3);
const contatti = verifica || process.argv.includes('--contatti');
const soloMisure = verifica || process.argv.includes('--solo-misure');
const server = await preview({ root: ROOT, logLevel: 'warn', build: { outDir: dist }, preview: { port: porta, host: '127.0.0.1', strictPort: true } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errori = [];
async function nuovaPagina() {
  const pg = await browser.newPage({ viewport: { width: 560, height: 420 } });
  pg.on('pageerror', e => errori.push(e.message));
  if (contatti) await pg.addInitScript({ content: 'window.preparaContattiSchiena = ' + preparaContattiSchiena.toString() });
  await pg.addInitScript(() => {
    let s = 61; window.__rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
    window.__passo = () => { now += 1000 / 60; window.__raf(now); };
  });
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 120000, polling: 100 });
  await pg.evaluate(soloMisure => {
    const H = window.__pallanuoto; if (soloMisure) { H.renderer.render = () => {}; H.renderer.info.reset(); }
    H.replay.forzaRegistrazione = false; H.scegliSquadre('ITA', 'HUN'); H.imposta('len', '480'); document.getElementById('goBtn').click();
    for (const t of H.teams) t.human = false; H.game.autoplay = true; for (let i = 0; i < 240; i++) window.__passo();
  }, soloMisure);
  return pg;
}
const modi = verifica ? [false, true] : [process.argv.includes('--replay')];
for (const gesto of gesti) for (const mano of mani) for (const conReplay of modi) {
  const pg = await nuovaPagina();
  const r = await pg.evaluate(({ gesto, wind, passo, mano, lotta, difz, soloMisure, conReplay }) => {
    const H = window.__pallanuoto, A = H.teams[0], D = H.teams[1], B = H.ball, P = H.prova, R = H.regole, C = H.camera;
    const V3 = C.position.constructor, Q = C.quaternion.constructor;
    const gx = 12.5 * A.dir, gkD = D.players[0], boa = A.players[1], dif = D.players[6];
    H.replay.interrompiReplay(); H.game.penalty = null; H.game.after = null; H.fight.active = false; H.game.state = 'play';
    boa.mano = mano;
    const attori = new Map(); const metti = (q, x, z, fx, fz) => attori.set(q, { x, z, fx, fz });
    metti(gkD, gx - A.dir * 0.6, conReplay ? 2.4 : 0, -A.dir, 0); { const bx = gx - A.dir * 2.7, bz = 0.4, L = Math.hypot(bx - gx, bz); metti(boa, bx, bz, (bx - gx) / L, bz / L); } metti(dif, gx - A.dir * 1.75, difz, -A.dir, 0);
    const tieni = () => {
      for (const q of H.allPlayers) {
        q.colpi = []; q.tackleCD = 99; q.stunUntil = 0; q.cut = null; q.excluded = false; q.pressatoUntil = 0; q.freeThrow = false; q.autobattuta = null; q.falloDa = null;
        const a = attori.get(q);
        if (a) { q.x = a.x; q.z = a.z; q.fx = a.fx; q.fz = a.fz; q.vx = q.vz = 0; q.oriz = 0; q.decideT = 99; q.reazioneT = 99; if (!q.act) q.charging = false; }
        else { const i = H.allPlayers.indexOf(q); q.x = -A.dir * (3 + (i % 7) * 1.3); q.z = -8.7 + Math.floor(i / 7) * 1.4; q.vx = q.vz = 0; q.oriz = 0; q.decideT = 99; q.act = null; q.charging = false; }
      }
      if (!lotta) H.fight.active = false; H.game.shot = 25;
      // prima del gesto da misurare il computer non deve cominciarne uno suo (con altri ritmi partiva una beduina e la sciarpa le finiva sopra)
      if (!usato) { H.fight.holdT = 0; H.fight.decT = 99; }
    };
    let usato = null;
    for (const q of H.allPlayers) { q.act = null; q.charging = false; q.J = null; q.palmi = null; q.spina = null; q.bracciaVista = null; q.inclVert = undefined; }
    tieni(); R.giveBall(boa);
    for (let i = 0; i < 60; i++) { tieni(); window.__passo(); }
    const K = boa.mesh.corpo, O = K.ossa, L = boa.mano === 'S' ? 'S' : 'D', sg = L === 'D' ? 1 : -1, Bm = K.bracci[sg].mano;
    const w = o => o.getWorldPosition(new V3()), q = o => o.getWorldQuaternion(new Q());
    const fw = new V3(boa.fx, 0, boa.fz), dx = new V3(-boa.fz, 0, boa.fx), su = new V3(0, 1, 0);
    const loc = v => [+v.dot(fw).toFixed(3), +v.y.toFixed(3), +v.dot(dx).toFixed(3)];      // avanti, su, destra (del giocatore)
    const misuraContatti = window.preparaContattiSchiena?.(boa,H.ball3d);
    let prec = null;
    const misura = (t) => {
      fw.set(boa.fx, 0, boa.fz); dx.set(-boa.fz, 0, boa.fx);
      const S = w(O['brac' + L]), E = w(O['avam' + L]), W = w(O['mano' + L]), presa = K.prese[L] ? w(K.prese[L]) : W.clone();
      const brac = E.clone().sub(S).normalize(), avam = W.clone().sub(E).normalize(), qm = q(O['mano' + L]);
      const asse = Bm.a.clone().applyQuaternion(qm).normalize(), palmo = Bm.r.clone().applyQuaternion(qm).normalize();
      const gomito = 180 - brac.angleTo(avam) * 180 / Math.PI;
      const flessione = -Math.asin(Math.max(-1, Math.min(1, palmo.dot(avam)))) * 180 / Math.PI;
      const cardine = new V3().crossVectors(brac, avam); let rot = null;
      if (cardine.length() > 0.08) { cardine.normalize(); const pp = palmo.clone().addScaledVector(avam, -palmo.dot(avam)).normalize(); rot = Math.atan2(new V3().crossVectors(cardine, pp).dot(avam), cardine.dot(pp)) * 180 / Math.PI; }
      const testa = w(O.testa); testa.y += 0.1;
      const segDist = (P0, P1, X) => { const d = P1.clone().sub(P0), u = Math.max(0, Math.min(1, X.clone().sub(P0).dot(d) / d.lengthSq())); return P0.clone().addScaledVector(d, u).distanceTo(X); };
      const manoTesta = Math.min(presa.distanceTo(testa), W.distanceTo(testa)) - 0.12, avamTesta = segDist(E, W, testa) - 0.12;
      const sR = w(O.bracD), sL = w(O.bracS), spalle = sR.clone().sub(sL); const busto = Math.atan2(-spalle.dot(fw), spalle.dot(dx)) * 180 / Math.PI;
      const cR = w(O.cosciaD), cL = w(O.cosciaS), anche = cR.clone().sub(cL); const bacino = Math.atan2(-anche.dot(fw), anche.dot(dx)) * 180 / Math.PI;
      const pallaV = boa.ballVistaW ? new V3(...boa.ballVistaW) : null, pallaPalmo = B.holder === boa && pallaV ? +pallaV.distanceTo(presa).toFixed(3) : null;
      const m = { t: +t.toFixed(3), mano: loc(presa.clone().sub(S)), gomitoPos: loc(E.clone().sub(S)), gomito: Math.round(gomito), flessione: Math.round(flessione), rot: rot == null ? null : Math.round(rot),
        palmo: loc(palmo), asse: loc(asse), manoTesta: +manoTesta.toFixed(3), avamTesta: +avamTesta.toFixed(3), busto: Math.round(busto), bacino: Math.round(bacino), pallaPalmo,
        palla3d: loc(H.ball3d.position.clone().sub(S)), stato: B.state, att: boa.act ? `${boa.act.kind} ${boa.act.t.toFixed(3)}/${boa.act.wind.toFixed(2)}+${(boa.act.frusta || 0).toFixed(3)}` : null };
      if (prec) { const dt = t - prec.t; m.vMano = +(presa.distanceTo(prec.presa) / dt).toFixed(2); m.vPalmo = Math.round(palmo.angleTo(prec.palmo) * 180 / Math.PI / dt); m.vAsse = Math.round(asse.angleTo(prec.asse) * 180 / Math.PI / dt);
        m.vRot = rot != null && prec.rot != null ? Math.round(Math.abs(((rot - prec.rot + 540) % 360) - 180) / dt) : null; m.vGomitoPos = +(E.distanceTo(prec.E) / dt).toFixed(2); }
      if (misuraContatti) m.internoMm = misuraContatti();
      prec = { t, presa, palmo, asse, rot, E };
      return m;
    };
    const camere = { fronte: [3.0, 0.7, 1.15], destra: [0.25, 3.0, 1.0], sinistra: [0.25, -3.0, 1.0], alto: [-2.0, 2.0, 2.6] };
    const scatta = () => {
      const P0 = { x: boa.x, z: boa.z }, fx = boa.fx, fz = boa.fz, rx = -fz, rz = fx, out = {};
      for (const qq of H.allPlayers) if (qq.mesh.spr) qq.mesh.spr.visible = false;
      const fov = C.fov;
      for (const [nome, [av, de, al]] of Object.entries(camere)) { C.position.set(P0.x + fx * av + rx * de, al, P0.z + fz * av + rz * de); C.fov = 44; C.updateProjectionMatrix(); C.lookAt(P0.x, 0.45, P0.z); C.updateMatrixWorld(true); H.__ridisegna(); out[nome] = H.renderer.domElement.toDataURL('image/jpeg', 0.86); }
      // vista simile alla regia: alta, di lato, da lontano
      C.position.set(P0.x - A.dir * 3, 7.5, P0.z - 13); C.fov = 16; C.updateProjectionMatrix(); C.lookAt(P0.x, 0.5, P0.z); C.updateMatrixWorld(true); H.__ridisegna(); out.tv = H.renderer.domElement.toDataURL('image/jpeg', 0.86);
      C.fov = fov; C.updateProjectionMatrix();
      for (const qq of H.allPlayers) if (qq.mesh.spr) qq.mesh.spr.visible = true;
      return out;
    };
    if (lotta) { H.fight.active = true; H.fight.boa = boa; H.fight.def = dif; }
    const righe = [], foto = []; let rilascio = null, infoGol = null;
    const totale = Math.round((wind + 0.19 + 0.6) * 60) + 8;
    // La clip del test inizia poco prima della partenza della sciarpa; esclude
    // il riposizionamento dei giocatori con cui è stata preparata la scena.
    if (conReplay) H.replay.forzaRegistrazione = true;
    for (let f = 0; f < totale; f++) {
      if (f === 6) { usato = gesto; const ok = P.startAct(boa, gesto, wind, () => conReplay ? P.doShoot(boa, .68, false, -.52, {rimbalzo:true}) : P.doShoot(boa, 0.7, false, null)); if (ok === false) return { errore: 'startAct rifiutato' }; }
      const t = (f - 6) / 60, m = misura(t); righe.push(m);
      if (rilascio == null && B.state === 'flight') rilascio = t;
      if (!soloMisure && f % passo === 0) foto.push({ t: m.t, img: scatta() });
      tieni(); window.__passo();
      infoGol ??= H.replay.statoReplay()?.info;
      if (!conReplay) H.replay.interrompiReplay();
    }
    const replay = [];
    if (conReplay && misuraContatti) {
      if (!infoGol || infoGol.uid !== boa.uid) throw Error('Il tiro del banco non ha prodotto un gol della boa: ' + JSON.stringify([infoGol, A.score, B.tiroReplay?.tipo, H.game.state, B.state]));
      const render = H.renderer.render.bind(H.renderer);
      H.renderer.render = (...args) => {
        const stato = H.replay.statoReplay();
        if (stato?.fase === 'replay') {
          replay.push({ progresso: stato.progresso, internoMm: misuraContatti() });
        }
        return render(...args);
      };
      for (let i=0; i<900 && H.replay.osservaReplay(); i++) window.__passo();
      if (replay.length < 20) throw Error('Mancano i campioni interpolati dalla regia del gol');
    }
    return { righe, foto, rilascio, replay, mano: boa.mano, nome: `${boa.team.short} #${boa.num}`, usato };
  }, { gesto, wind, passo, mano, lotta, difz, soloMisure, conReplay });
  await pg.close();
  if (r.errore) { if (verifica) throw Error(r.errore); console.log(gesto, r.errore); continue; }
  if (verifica) {
    assert.ok(r.rilascio !== null && r.righe.some(f => f.t > r.rilascio + .15), 'tiro e chiusura presenti');
    const serie = { diretta: r.righe.filter(f => f.t >= 0) };
    if (conReplay) serie.replay = r.replay;
    for (const [fase, campioni] of Object.entries(serie)) {
      const massimi = {};
      for (const f of campioni) for (const [zona, mm] of Object.entries(f.internoMm)) massimi[zona] = Math.max(massimi[zona] || 0, mm);
      console.log(`${gesto} ${mano} ${fase}: ${campioni.length} fotogrammi, penetrazione massima in mm`, massimi);
      // Tolleranza di un millimetro sul bordo triangolato e sui contatti tangenti.
      assert.equal(Object.keys(massimi).length, 8, 'quattro superfici controllate su tronco e capo');
      assert.ok(Object.values(massimi).every(mm => mm <= 1), `intersezione di ${mano} in ${fase}`);
    }
    if (!uscita) continue;
  }
  const cart = path.join(uscita, verifica ? `${gesto}-${mano}-${conReplay ? 'replay' : 'diretta'}-${tag}` : `${gesto}-${tag}`); fs.mkdirSync(cart, { recursive: true });
  r.foto.forEach((x, i) => { for (const [v, d] of Object.entries(x.img)) fs.writeFileSync(path.join(cart, `${v}-${String(i).padStart(3, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64')); });
  fs.writeFileSync(path.join(cart, 'misure.json'), JSON.stringify({ rilascio: r.rilascio, mano: r.mano, righe: r.righe, replay: r.replay, tempiFoto: r.foto.map(x => x.t) }, null, 1));
  console.log(`\n${gesto.toUpperCase()} (${r.nome}, mano ${r.mano}, gesto vero ${r.usato}) · rilascio a ${r.rilascio?.toFixed(3)} s dall'avvio · ${r.foto.length} foto in ${cart}`);
  console.log('   t     mano(av,su,dx)        gomito fless rot  palmo(av,su,dx)        manoTesta avamTesta busto bacino vMano vPalmo vRot  pallaPalmo att');
  for (const m of r.righe) if (m.t >= -0.02 && m.t <= (r.rilascio ?? 0.4) + 0.5) console.log(`${String(m.t).padStart(6)} ${JSON.stringify(m.mano).padEnd(22)} ${String(m.gomito).padStart(4)} ${String(m.flessione).padStart(5)} ${String(m.rot).padStart(5)}  ${JSON.stringify(m.palmo).padEnd(22)} ${String(m.manoTesta).padStart(6)} ${String(m.avamTesta).padStart(7)} ${String(m.busto).padStart(5)} ${String(m.bacino).padStart(5)} ${String(m.vMano ?? '').padStart(5)} ${String(m.vPalmo ?? '').padStart(6)} ${String(m.vRot ?? '').padStart(5)}  ${String(m.pallaPalmo ?? '').padStart(6)} ${m.att || ''} ${m.stato}`);
}
if (verifica) assert.deepEqual(errori, []);
else if (errori.length) console.log('errori nella pagina: ' + errori.slice(0, 3).join(' | '));
await browser.close(); server.httpServer.close();
