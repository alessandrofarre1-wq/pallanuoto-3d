// v2.57: IL CORPO E IL BRACCIO DURANTE LE FINTE. Il computer, finita la spinta di ogni finta, ricadeva di 18-22 cm e risaliva con quella dopo, e il braccio
// passava alla posa di attesa in un fotogramma (15 cm). Ora il corpo resta alto per tutta la serie e il braccio finisce la sua strada (corpo-finta.js,
// accompagnaBraccio). Uso: npm run finte-corpo [-- --radice=<altra copia del gioco>] [-- --misure]
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const arg = n => process.argv.find(a => a.startsWith('--' + n + '='))?.slice(n.length + 3), qui = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = arg('radice') ? path.resolve(arg('radice')) : qui, cm = x => Math.round(x * 100);

// 1. LA REGOLA, senza browser: un gioco che spinge il corpo e lo lascia cadere a ogni finta
if (!arg('radice')) {
  const { corpoFinta, CORPO_FINTA } = await import('../src/grafica/corpo-finta.js');
  const p = { num: 5, scheda: {} }, dt = 1 / 60;
  assert.equal(corpoFinta(p, 0, -.54, { finta: false, dt }), null, 'chi non finta resta com\'è nel gioco');
  assert.equal(corpoFinta(p, 0, -.54, { finta: false, carica: true, dt }), null, 'la carica di TIRO senza finte non cambia');
  const y = [], x = []; let gx = 0, gy = -.54;
  const passo = (su, finta) => { const k = 1 - Math.exp(-dt * 34); gy += ((su ? -.35 : -.54) - gy) * k; gx += ((su ? .07 : -.05) - gx) * k; const d = corpoFinta(p, gx, gy, { finta, dt }); y.push(gy + (d?.y || 0)); x.push(gx + (d?.x || 0)); return d; };
  for (let f = 0; f < 4; f++) for (let i = 0; i < 36; i++) passo(i < 18, i !== 35);      // un fotogramma senza gesto fra una e l'altra
  const serie = y.slice(36), salto = v => Math.max(...v.slice(1).map((q, i) => Math.abs(q - v[i])));
  assert.ok(Math.max(...serie) - Math.min(...serie) < .10, 'nella serie il corpo oscilla di meno di 10 unità su 100: ' + (Math.max(...serie) - Math.min(...serie)).toFixed(3));
  assert.ok(Math.max(...y) < -.33, 'non sale più del gioco: ' + Math.max(...y).toFixed(3));
  assert.ok(salto(serie) < .02 && salto(x) < .035, 'niente gradini: ' + salto(serie).toFixed(3) + ' in alto, ' + salto(x).toFixed(3) + ' in avanti');
  let fine = 0; while (fine < 120 && passo(false, false)) fine++;
  assert.ok(fine > 10 && fine < 90, 'finita la serie torna piano alla posa del gioco: ' + fine + ' fotogrammi');
  assert.equal(corpoFinta(p, gx, gy, { finta: false, dt }), null);
  passo(true, true); assert.equal(corpoFinta(p, gx, gy, { finta: true, dt, reset: true }), null, 'da capo: nessun ricordo');
  assert.ok(CORPO_FINTA.cala > 0);
}

// 2. SUL MODELLO DISEGNATO, nel gioco vero
const server = await createServer({ root, logLevel: 'warn', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errori = [], misure = {}, guai = [];
const LARGHE = [['larga', 1, 'D'], ['larga', 5, 'S'], ['bomba', 2, 'D'], ['mezza', 3, 'S'], ['raffica', 6, 'D'], ['mista', 7, 'S'], ['polso', 8, 'D'], ['spalla', 9, 'S'], ['polsoTeso', 10, 'D'], ['dietro', 11, 'S']];
const SCENE = [...LARGHE.map(([stile, id, mano]) => ({ stile, id, mano, via: 'computer', poi: 'passa' })), { stile: 'larga', id: 1, mano: 'D', via: 'umano' }, { stile: 'mista', id: 7, mano: 'S', via: 'umano' }, { stile: 'spalla', id: 9, mano: 'D', via: 'umano' }];
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } }); page.setDefaultTimeout(180000);
  page.on('pageerror', e => errori.push(e.message));
  await page.addInitScript(() => {
    window.__ritmo = 1; let seme = 47; window.__rnd = () => { seme = (Math.imul(seme, 1664525) + 1013904223) >>> 0; return seme / 4294967296; };
    let ora = 0; performance.now = () => ora; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
    window.__pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0] };
    Object.defineProperty(navigator, 'getGamepads', { value: () => [window.__pad] });
    window.__avanza = n => { const H = window.__pallanuoto, draw = H.renderer.render; H.renderer.render = () => {}; try { for (let i = 0; i < n; i++) { ora += 1000 / 60; window.__raf(ora); } } finally { H.renderer.render = draw; } };
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(() => window.__pallanuoto?.modelloPronto && window.__raf, null, { timeout: 60000, polling: 100 });
  await page.evaluate(() => {
    const H = window.__pallanuoto; let scena = 0;
    window.__corri = ({ stile, id, mano, via, poi }) => {
      const umano = via === 'umano', dir = mano === 'S' ? -1 : 1, time = 100 + ++scena * 20, premi = b => { window.__pad.buttons[2] = { pressed: b, value: +b }; };
      window.dispatchEvent(new Event('blur')); H.replay.interrompiReplay(); premi(false); document.querySelector('#menu').style.display = 'none';
      Object.assign(H.game, { state: 'play', autoplay: false, time, clock: 180, shot: 28, period: 1, after: null, fermoFallo: null, penalty: null, rigoriFinali: null, possTeam: H.teams[0], possT: time, passaggi: 0, cambiLiberi: false });
      H.fight.active = false;
      for (const t of H.teams) { t.human = umano && t.idx === 0; t.dir = t.idx === 0 ? dir : -dir; t.atkPlay = 0; t.coda = []; t.cambio = null; }
      for (const q of H.allPlayers) Object.assign(q, { x: (-9 + q.i * .1) * dir, z: q.team.idx ? 8 : -8, vx: 0, vz: 0, fx: q.team.dir, fz: 0, act: null, cut: null, girata: null, charging: false, chargeT: 0, oriz: 0, orizPrec: 0, phase: 0, J: null, palmi: null, spina: null, giuntiVista: null, bracciaVista: null, ballW: null, ballVistaW: null, excluded: false, uscendo: false, stamina: 1, pressatoUntil: 0, stunUntil: time + 100, fintaPronto: 0, fakeCount: 0 });
      const p = H.teams[0].players[4], amico = H.teams[0].players[2];
      Object.assign(p, { x: 4 * dir, z: 0, fx: dir, fz: 0, stunUntil: umano ? 0 : time + 100, mano, scheda: { ...p.scheda, finta: stile, id } });
      H.teams[1].players[0].x = 11.8 * dir; H.teams[1].players[0].z = 0;
      H.regole.giveBall(p); if (umano) H.__setCtrl(p);
      Object.assign(H.ball, { kind: null, shooter: null, afterShot: false, inRete: false, vx: 0, vy: 0, vz: 0 });
      window.__avanza(40);
      const O = p.mesh.corpo.ossa, s = mano === 'S' ? 'S' : 'D', V = O.bacino.position.constructor, w = o => o.getWorldPosition(new V()).toArray(), serie = [];
      let n = 0, ultimo = null, dato = false; premi(umano);
      for (let f = 0; f < 200; f++) {
        if (!umano) {
          if (!p.act && !dato && H.game.time >= (p.fintaPronto || 0)) {
            if (n < 4) H.prova.startAct(p, 'fake', 0.16, () => { p.fakeCount = (p.fakeCount || 0) + 1; });
            else if (poi) { dato = true; Object.assign(amico, { x: p.x + 1.5 * dir, z: 4.5, vx: 0, vz: 0 }); H.prova.startAct(p, 'pass', 0.22, () => {}, [amico.x, amico.z]); }
          }
          Object.assign(p, { x: 4 * dir, z: 0, fx: dir, fz: 0, vx: 0, vz: 0, oriz: 0, decideT: 99 });
        }
        window.__avanza(1); H.game.shot = 28;
        if (p.act && p.act !== ultimo) { ultimo = p.act; n++; }
        if (!n) continue;
        p.mesh.g.updateWorldMatrix(true, true);
        serie.push({ n, finta: p.act?.kind === 'fake' || !p.act && !dato, bacino: w(O.bacino), testa: w(O.testa)[1], gomito: w(O['avam' + s]), mano: w(O['mano' + s]) });
      }
      premi(false); window.__avanza(30); return serie;
    };
  });
  for (const S of SCENE) {
    const nome = `${S.stile}#${S.id} ${S.via} ${S.mano}`, serie = await page.evaluate(q => window.__corri(q), S), m = misure[nome] = { finte: Math.max(...serie.map(c => c.n)), sale: 0, cade: 0 };
    // quanto il corpo sale e scende dalla seconda finta in poi, e quanto scende al massimo in un fotogramma
    for (let n = 2; n < m.finte; n++) { const q = serie.filter(c => c.n === n && c.finta).map(c => c.bacino[1]); if (q.length > 8) m.sale = Math.max(m.sale, Math.max(...q) - Math.min(...q)); }
    for (let i = 1; i < serie.length; i++) if (serie[i].finta) m.cade = Math.max(m.cade, serie[i - 1].bacino[1] - serie[i].bacino[1]);
    // quanto cambia la velocità in un fotogramma (m/s): uno scatto si vede da circa 4 in su
    for (const k of ['mano', 'gomito', 'bacino']) { let v = null, max = 0; for (let i = 1; i < serie.length; i++) { const u = serie[i][k].map((x, j) => (x - serie[i - 1][k][j]) * 60); if (v && serie[i].finta) max = Math.max(max, Math.hypot(...u.map((x, j) => x - v[j]))); v = u; } m[k] = +max.toFixed(1); }
    const verifica = (ok, testo) => { if (!ok) guai.push(`${nome}: ${testo}`); };
    verifica(m.finte >= 4, `almeno quattro gesti, ${m.finte}`);
    verifica(m.sale < (S.stile === 'bomba' ? .17 : .14), `fra una finta e l'altra il corpo sale e scende di ${cm(m.sale)} cm`);
    verifica(m.cade < .035, `il corpo scende di ${(m.cade * 100).toFixed(1)} cm in un fotogramma`);
    verifica(m.mano < 4.5 && m.gomito < 4.8, `il braccio scatta (mano ${m.mano}, gomito ${m.gomito} m/s in un fotogramma)`);
    verifica(m.bacino < 2, `il bacino scatta (${m.bacino} m/s in un fotogramma)`);
  }
} finally { await browser.close(); await server.close(); }
if (process.argv.includes('--misure') || guai.length) for (const [n, m] of Object.entries(misure)) console.log(n.padEnd(24), `gesti ${m.finte} | sale e scende ${cm(m.sale)} cm | cade ${(m.cade * 100).toFixed(1)} cm | mano ${m.mano} gomito ${m.gomito} bacino ${m.bacino}`);
assert.deepEqual(errori, []);
assert.equal(guai.length, 0, 'finte: ' + guai.join(' · '));
const max = k => Math.max(...Object.values(misure).map(m => m[k]));
console.log(`OK corpo nelle finte · ${SCENE.length} scene: sale e scende al massimo di ${cm(max('sale'))} cm, scatto massimo della mano ${max('mano')} m/s, del bacino ${max('bacino')}`);
