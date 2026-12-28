// FINTE DAI VIDEO (v2.10, Ale: «prendile da questi video: ce ne sono di diversi tipi quindi si può creare la giusta variabilità»).
// Quattro varianti del disegno (giro di lato, bassa, corta davanti alla spalla, con l'addome e la gambata a rana) dentro gli stili di sempre.
// La prova fissa: quando compaiono e quando no, che la partita resta identica (stessi tempi, stessa palla del gioco, stesso caso), le forme
// lette nel video e le regole d'oro di Ale con i numeri (nessuno scatto, palla nella presa e fuori dalla testa, ginocchia e piedi sott'acqua,
// mai tutte e due le gambe in fuori). Gira sul codice sorgente (server di sviluppo): non serve la build. --dist=cartella per una build.
// Uso: node tests/finte-video-v210.mjs [--porta=N] [--dist=cartella] [--misure=file.json] [--righe=N: i passi fotogramma per fotogramma della scena N]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { GESTO } from '../src/ritmo.js';

globalThis.window ??= globalThis;      // costanti.js cerca window.__rnd
const { PUNTI_FINTA, VARIANTI_FINTA, RIENTRO_VARIANTE, RANA_VISTA, MANO_SOPRA, variantiDi, varianteFinta, gestoVarianteVista } = await import('../src/grafica/finta-varianti-vista.js');
const { FINTE } = await import('../src/finte.js');
const arg = n => process.argv.find(a => a.startsWith('--' + n + '='))?.slice(n.length + 3);
const norma = v => Math.hypot(...v), dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));

// ---------- 1. il modulo, senza browser ----------
{
  const nomi = Object.keys(VARIANTI_FINTA);
  assert.deepEqual(nomi.sort(), ['bassa', 'corta', 'giro', 'rana'], 'quattro varianti dai video');
  // quali stili le mostrano: quelli a braccio lungo e a gomito piegato; polso, spalla, solo polso e dietro la testa restano come sono
  for (const [stile, attese] of Object.entries({ larga: ['giro', 'bassa'], bomba: ['rana', 'bassa'], mezza: ['corta', 'rana'], raffica: ['corta'] })) {
    const lista = variantiDi(stile, false);
    assert.ok(lista && lista.includes(null), stile + ': nel giro resta anche il disegno di sempre');
    assert.deepEqual(lista.filter(Boolean), attese, stile + ': varianti dai video');
  }
  assert.deepEqual(variantiDi('mista', false).filter(Boolean), ['giro', 'bassa'], 'mista a braccio teso come la larga');
  assert.deepEqual(variantiDi('mista', true).filter(Boolean), ['corta'], 'mista a gomito piegato: corta');
  for (const stile of ['polso', 'spalla', 'polsoTeso', 'dietro']) assert.equal(variantiDi(stile, false), null, stile + ': nessuna variante');
  for (const stile of Object.keys(FINTE)) for (const v of variantiDi(stile, false) || []) assert.ok(v === null || VARIANTI_FINTA[v], stile + ': variante sconosciuta ' + v);
  // scelta senza caso: stesso atleta = stessa serie; a ogni finta la voce dopo; atleti diversi cominciano da punti diversi
  const serie = (id, stile, n = 7) => { const g = { id }; return Array.from({ length: n }, () => varianteFinta(g, stile, false)); };
  const partenze = new Set();
  for (let id = 1; id <= 60; id++) {
    const s = serie(id, 'larga'), lista = variantiDi('larga', false), da = lista.indexOf(s[0]);
    assert.deepEqual(s, serie(id, 'larga'), 'atleta ' + id + ': la serie non dipende dal caso');
    s.forEach((v, i) => assert.equal(v, lista[(da + i) % lista.length], 'atleta ' + id + ': a ogni finta la voce dopo'));
    for (let i = 1; i < s.length; i++) assert.notEqual(s[i], s[i - 1], 'atleta ' + id + ': mai due finte uguali di fila');
    partenze.add(s[0]);
  }
  assert.equal(partenze.size, 3, 'su 60 atleti ci sono tutti e tre i punti di partenza: ' + [...partenze].join(','));
  // la strada della mano: parte dalla carica, è al culmine quando il gioco fa valere la finta, torna alla carica prima della fine
  for (const [nome, stile] of [['giro', 'larga'], ['bassa', 'larga'], ['bassa', 'bomba'], ['corta', 'mezza'], ['corta', 'raffica'], ['rana', 'bomba'], ['rana', 'mezza']]) {
    const carica = FINTE[stile].vista, g = VARIANTI_FINTA[nome], P = k => gestoVarianteVista(nome, carica, k[0], k[1], 1).mano;
    const lungo = v => { const n = norma(v), r = Math.min(n, 0.586); return v.map(x => x * r / n); };      // dove arriva davvero il braccio (ik di pose.js)
    assert.ok(dist(P([0, false]), lungo(carica)) < 1e-9, nome + '/' + stile + ': parte dalla carica');
    assert.ok(dist(P([1, false]), PUNTI_FINTA[g.culmine]) < 1e-9, nome + '/' + stile + ': al culmine del gioco è nel punto del video');
    assert.ok(dist(P([0, true]), PUNTI_FINTA[g.culmine]) < 1e-9, nome + '/' + stile + ': il ritorno comincia dal culmine');
    for (const u of [RIENTRO_VARIANTE, 0.9, 1]) assert.ok(dist(P([u, true]), lungo(carica)) < 1e-9, nome + '/' + stile + ': di nuovo in carica a ' + u + ' del recupero');
    // senza spigoli: 60 passi per l'andata e 60 per il ritorno, mai più di 5 cm per passo (un salto sarebbe di decine) e braccio mai più lungo del
    // braccio teso; il passo vero per fotogramma si misura più sotto, sul modello
    let prima = null, passo = 0, lungoMax = 0;
    for (let i = 0; i <= 120; i++) { const m = P(i <= 60 ? [i / 60, false] : [(i - 60) / 60, true]); if (prima) passo = Math.max(passo, dist(m, prima)); lungoMax = Math.max(lungoMax, norma(m)); prima = m; }
    assert.ok(passo < 0.05, nome + '/' + stile + ': strada continua, passo massimo ' + passo.toFixed(4));
    assert.ok(lungoMax <= 0.5861, nome + '/' + stile + ': mai oltre il braccio teso, ' + lungoMax.toFixed(4));
    // un gesto corto stringe la variante verso la carica (stessa forma, meno strada)
    const corto = gestoVarianteVista(nome, carica, 1, false, g.tempo * 0.5);
    assert.ok(Math.abs(corto.quanto - 0.6) < 1e-9 && dist(corto.mano, lungo(carica)) < dist(PUNTI_FINTA[g.culmine], lungo(carica)), nome + '/' + stile + ': gesto corto, meno strada');
  }
  // quattro forme davvero diverse
  for (const a of nomi) for (const b of nomi) if (a < b) assert.ok(dist(PUNTI_FINTA[VARIANTI_FINTA[a].culmine], PUNTI_FINTA[VARIANTI_FINTA[b].culmine]) > 0.25, a + ' e ' + b + ': culmini lontani almeno 25 unità su 100');
  const [ap, so, ba, da, su] = ['aperto', 'sopra', 'basso', 'davanti', 'su'].map(k => PUNTI_FINTA[k]);
  assert.ok(ap[2] > 0.40 && Math.abs(Math.atan2(ap[1], ap[2]) * 180 / Math.PI - 42) < 4, 'giro: braccio aperto di lato a circa 42° sopra l\'acqua');
  assert.ok(so[1] > 0.5 && so[0] < -0.16, 'giro: il ritorno passa sopra e dietro la testa (palmo al cielo, regola di Ale)');
  assert.ok(ba[1] <= 0 && ba[2] > 0.5, 'bassa: braccio teso di lato all\'altezza dell\'acqua');
  assert.ok(da[0] > 0.1 && da[2] >= 0.2 && norma(da) < 0.35, 'corta: gomito piegato, palla davanti alla spalla e fuori dal viso');
  assert.ok(su[1] > 0.55 && Math.hypot(su[0], su[2]) < 0.12, 'rana: al culmine il braccio è in verticale');
  // corpo: nella rana affonda a metà andata e sale al culmine, con le gambe che lavorano insieme
  const meta = gestoVarianteVista('rana', FINTE.bomba.vista, 0.5, false, 1), cima = gestoVarianteVista('rana', FINTE.bomba.vista, 1, false, 1);
  assert.ok(meta.alza < -0.07 && cima.alza > 0 && meta.gambe.peso === 1 && meta.gambe.spinta < 0.1 && cima.gambe.spinta === 1, 'rana: corpo giù e ginocchia raccolte a metà, su con la spinta');
  assert.equal(gestoVarianteVista('giro', FINTE.larga.vista, 0.5, false, 1).gambe, null, 'le altre varianti tengono la bicicletta');
  // gambata: i piedi non vanno mai più in fuori delle ginocchia (stinco mai aperto oltre 5°), ginocchio sempre piegato almeno 25°
  const R = RANA_VISTA, ang = (a, b) => Math.acos(a.reduce((s, x, i) => s + x * b[i], 0) / (norma(a) * norma(b))) * 180 / Math.PI;
  for (const st of [R.raccoltaStinco, R.frustaStinco, R.distesaStinco]) assert.ok(Math.atan2(st[2], -st[1]) * 180 / Math.PI < 5, 'rana: stinco mai aperto in fuori');
  assert.ok(ang(R.raccoltaCoscia, R.raccoltaStinco) > 60 && ang(R.distesaCoscia, R.distesaStinco) > 25, 'rana: ginocchio sempre piegato');
  assert.ok(Math.atan2(R.distesaCoscia[2], -R.distesaCoscia[1]) * 180 / Math.PI < 25, 'rana: a fine spinta le cosce sono a meno di 25° dalla verticale');
  assert.ok(MANO_SOPRA > 0.05, 'la mano della palla resta sopra l\'acqua');
}

// ---------- 2. nel gioco ----------
const checkout = path.resolve(path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const root = arg('dist') ? path.resolve(arg('dist')) : checkout;
const server = await createServer({ root, logLevel: 'warn', server: { host: '127.0.0.1', port: +(arg('porta') || 0), hmr: false, watch: null } });
await server.listen();
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
const browser = await chromium.launch({ executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const violazioni = [], misure = {}, errori = [];
const verifica = (ok, testo) => { if (!ok) violazioni.push(testo); };
// le scene uguali nelle due pagine: stessa partita, una volta con il disegno di sempre e una con la variante
const SCENE = [];
for (const [variante, stile] of [['giro', 'larga'], ['bassa', 'larga'], ['corta', 'mezza'], ['rana', 'bomba']])
  for (const via of ['computer', 'umano']) for (const [mano, dir] of [['D', 1], ['S', -1]]) SCENE.push({ variante, stile, via, mano, dir, lato: variante === 'giro' || variante === 'bassa' ? -1 : 0, fotogrammi: 230 });
async function pagina(conVarianti) {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', e => errori.push(e.message));
  await page.addInitScript(() => {
    window.__ritmo = 1;      // un fotogramma = 1/60 di secondo di gioco
    let seme = 47; window.__rnd = () => { seme = (Math.imul(seme, 1664525) + 1013904223) >>> 0; return seme / 4294967296; };
    let ora = 0; performance.now = () => ora;
    window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
    window.__pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0] };
    Object.defineProperty(navigator, 'getGamepads', { value: () => [window.__pad] });
    window.__avanza = n => { const H = window.__pallanuoto, draw = H.renderer.render; H.renderer.render = () => {}; try { for (let i = 0; i < n; i++) { ora += 1000 / 60; window.__raf(ora); } } finally { H.renderer.render = draw; } };
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(() => window.__pallanuoto?.modelloPronto && window.__raf, null, { timeout: 60000, polling: 100 });
  await page.evaluate(() => {
    const H = window.__pallanuoto; let scena = 0;
    const r4 = x => +x.toFixed(4);
    window.__fv = {
      prepara(stile, mano, dir, umano, id) {
        window.dispatchEvent(new Event('blur')); H.replay.interrompiReplay();
        window.__pad.buttons.forEach(b => { b.pressed = false; b.value = 0; }); window.__pad.axes = [0, 0];
        document.querySelector('#menu').style.display = 'none';
        const time = 100 + ++scena * 20;
        Object.assign(H.game, { state: 'play', autoplay: false, time, clock: 180, shot: 28, period: 1, after: null, fermoFallo: null, penalty: null, rigoriFinali: null, possTeam: H.teams[0], possT: time, passaggi: 0, cambiLiberi: false });
        H.fight.active = false;
        for (const t of H.teams) { t.human = umano && t.idx === 0; t.dir = t.idx === 0 ? dir : -dir; t.atkPlay = 0; t.coda = []; t.cambio = null; }
        for (const q of H.allPlayers) Object.assign(q, { x: (-9 + q.i * .1) * dir, z: q.team.idx ? 8 : -8, vx: 0, vz: 0, fx: q.team.dir, fz: 0, act: null, cut: null, girata: null, charging: false, chargeT: 0, oriz: 0, orizPrec: 0, phase: 0, J: null, palmi: null, spina: null, giuntiVista: null, bracciaVista: null, ballW: null, ballVistaW: null, excluded: false, uscendo: false, stamina: 1, pressatoUntil: 0, stunUntil: time + 100, tackleCD: 100, colpi: [], contactT: 0, turnedUntil: 0, freeThrow: false, fakeCount: 0, fintaPronto: 0, ultimoLatoFinta: 0, fintaLatoGesto: 0, fintaLato: null, voloPronto: false, voloTocco: -9, qte: null, qteDopo: time + 100, ricevutoPassaggio: false, shootNext: false, decideT: 99, reazioneT: 99 });
        const p = H.teams[0].players[4];
        Object.assign(p, { x: 4 * dir, z: 0, fx: dir, fz: 0, stunUntil: umano ? 0 : time + 100, mano, scheda: { ...p.scheda, finta: stile, ...(id != null ? { id } : {}) } });
        H.teams[1].players[0].x = 11.8 * dir; H.teams[1].players[0].z = 0;
        H.regole.giveBall(p); if (umano) H.__setCtrl(p);
        Object.assign(H.ball, { kind: null, shooter: null, afterShot: false, inRete: false, vx: 0, vy: 0, vz: 0 });
        window.__avanza(40); return p;
      },
      campiona(p, atto) {
        const R = p.mesh, C = R.corpo, O = C.ossa, s = p.mano === 'S' ? 'S' : 'D', z = s === 'S' ? -1 : 1;
        R.g.updateWorldMatrix(true, true);
        const V = O.bacino.position.constructor, Q = O.bacino.quaternion.constructor, w = o => o.getWorldPosition(new V());
        // nel sistema del giocatore: avanti verso la porta, su, di lato dalla parte del braccio che tiene la palla
        const loc = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return [r4(dx * p.fx + dz * p.fz), r4(a.y - b.y), r4((-dx * p.fz + dz * p.fx) * z)]; };
        const sp = w(O['brac' + s]), go = w(O['avam' + s]), ma = w(O['mano' + s]), te = w(O.testa), ba = w(O.bacino), pa = H.ball3d.position.clone();
        const u = go.clone().sub(sp).normalize(), v = ma.clone().sub(go).normalize(), rig = R.g.getWorldQuaternion(new Q()).invert();
        const rot = o => o.getWorldQuaternion(new Q()).premultiply(rig).normalize().toArray().map(r4);
        const gamba = l => { const gi = w(O['gamba' + l]), pi = w(O['piede' + l]), a = gi.clone().sub(ba).normalize(), b = pi.clone().sub(gi).normalize(); return { gin: loc(gi, ba), pie: loc(pi, ba), ginY: r4(gi.y), pieY: r4(pi.y), piega: r4(Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) * 180 / Math.PI), coscia: rot(O['coscia' + l]), stinco: rot(O['gamba' + l]) }; };
        const a = p.act;
        return { atto, t: a ? r4(a.t) : null, kind: a?.kind || '', done: !!a?.done, stile: a?.stileFinta, variante: a ? a.varianteVista ?? null : undefined, dur: a ? [a.wind, a.frusta, a.recupero] : null,
          mano: loc(ma, sp), gomito: r4(Math.acos(Math.max(-1, Math.min(1, -u.dot(v)))) * 180 / Math.PI), spallaY: r4(sp.y), testaY: r4(te.y), pallaY: r4(pa.y),
          pallaTesta: r4(pa.distanceTo(te)), pallaMano: r4(pa.distanceTo(ma)), ossa: { braccio: rot(O['brac' + s]), avambraccio: rot(O['avam' + s]), mano: rot(O['mano' + s]) }, D: gamba('D'), S: gamba('S'),
          // la partita: quello che non deve cambiare
          gioco: [H.game.time, p.fakeCount || 0, p.fintaPronto || 0, p.fintaLatoGesto || 0, p.chargeT || 0, a ? a.t : -1, a ? a.wind + a.frusta + a.recupero : -1, a?.largo ?? -1, ...(p.ballW || [0, 0, 0]), H.ball.x, H.ball.y, H.ball.z, p.x, p.z].map(x => +x.toFixed(6)) };
      },
      // una serie di finte: il computer ne comincia una appena può, il giocatore tiene TIRO
      corri({ stile, mano, dir, via, forma, fotogrammi, id }) {
        const umano = via === 'umano', p = this.prepara(stile, mano, dir, umano, id);
        window.__formaFinta = forma; const serie = []; let atti = 0, ultimo = null;
        if (umano) window.__pad.buttons[2] = { pressed: true, value: 1 };
        for (let f = 0; f < fotogrammi; f++) {
          if (!umano && !p.act && H.game.time >= (p.fintaPronto || 0)) H.prova.startAct(p, 'fake', 0.16, () => { p.fakeCount = (p.fakeCount || 0) + 1; });
          if (!umano) { p.x = 4 * dir; p.z = 0; p.fx = dir; p.fz = 0; p.vx = p.vz = 0; p.oriz = 0; p.decideT = 99; }
          window.__avanza(1);
          const a = p.act; if (a?.kind === 'fake' && a !== ultimo) { ultimo = a; atti++; }
          if (atti) serie.push(this.campiona(p, atti));
        }
        window.__pad.buttons[2] = { pressed: false, value: 0 }; window.__formaFinta = undefined; window.__avanza(40);
        return serie;
      }
    };
  });
  const esiti = [];
  for (const s of SCENE) esiti.push(await page.evaluate(q => window.__fv.corri(q), { ...s, forma: { stile: s.stile, variante: conVarianti ? s.variante : null, piegato: false, lato: s.lato } }));
  let liberi = null;
  if (conVarianti) {
    liberi = {};
    // la variante di lato non si usa quando la finta del gioco va dall'altra parte (attraverso il corpo)
    liberi.traverso = await page.evaluate(q => window.__fv.corri(q), { stile: 'larga', mano: 'D', dir: 1, via: 'computer', forma: { stile: 'larga', variante: 'giro', piegato: false, lato: 1 }, fotogrammi: 120 });
    // nessuna forma scelta a mano: è il gioco a scegliere, come in partita
    liberi.serie = [];
    for (const [stile, id] of [['larga', 1], ['larga', 4], ['larga', 5], ['bomba', 2], ['mezza', 3], ['raffica', 6], ['mista', 7], ['polso', 8], ['spalla', 9], ['polsoTeso', 10], ['dietro', 11]])
      liberi.serie.push({ stile, id, serie: await page.evaluate(q => window.__fv.corri(q), { stile, mano: 'D', dir: 1, via: 'computer', forma: undefined, fotogrammi: 330, id }) });
  }
  await page.close();
  return { esiti, liberi };
}
try {
  const base = await pagina(false), nuova = await pagina(true);
  assert.deepEqual(errori, [], 'nessun errore nella pagina');
  const angolo = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.reduce((s, x, i) => s + x * b[i], 0))));
  const LIMITE_OSSA = .16 * GESTO;      // lo stesso della prova finta-fluida: spalla, gomito e polso continui a 60 Hz
  for (const [i, sc] of SCENE.entries()) {
    const nome = `${sc.variante}/${sc.stile} ${sc.via} ${sc.mano}`, B = base.esiti[i], N = nuova.esiti[i];
    // 2a. partita identica fotogramma per fotogramma: tempi del gesto, conto delle finte, lato, palla del gioco, caso (la larghezza viene da rnd)
    verifica(B.length === N.length && B.length > 150, nome + ': stesso numero di fotogrammi, ' + B.length + ' e ' + N.length);
    let diversi = 0; for (let f = 0; f < Math.min(B.length, N.length); f++) if (B[f].gioco.some((x, k) => x !== N[f].gioco[k]) || B[f].kind !== N[f].kind || B[f].done !== N[f].done) diversi++;
    verifica(diversi === 0, nome + ': la partita cambia in ' + diversi + ' fotogrammi');
    // 2b. si vede la variante chiesta in ogni finta, e nel disegno di sempre nessuna
    const atti = [...new Set(N.map(c => c.atto))].map(k => N.filter(c => c.atto === k));
    verifica(atti.length >= 3, nome + ': almeno tre finte, ' + atti.length);
    verifica(N.every(c => c.kind !== 'fake' || c.variante === sc.variante), nome + ': disegnata la variante chiesta');
    verifica(B.every(c => c.kind !== 'fake' || c.variante === null), nome + ': una forma scelta a mano senza variante resta il disegno di sempre');
    // 2c. regole d'oro, su tutti i fotogrammi (anche fra una finta e l'altra); le stesse misure sul disegno di sempre restano in «prima»
    // (la prima finta parte dalla palla tenuta e non dalla carica: come nella prova finta-fluida ha un limite suo, una volta e mezza quello a regime)
    const passi = S => {
      const m = { passoMano: 0, braccio: 0, avambraccio: 0, mano: 0, gambe: 0, dove: '', avvio: { braccio: 0, avambraccio: 0, mano: 0 }, testaMin: 9, caduta: 0 };
      for (let f = 1; f < S.length; f++) {
        const c = S[f], d = S[f - 1], q = c.atto === 1 ? m.avvio : m;
        m.passoMano = Math.max(m.passoMano, dist(c.mano, d.mano)); m.caduta = Math.max(m.caduta, d.testaY - c.testaY);
        for (const o of ['braccio', 'avambraccio', 'mano']) { const x = angolo(c.ossa[o], d.ossa[o]); if (q === m && x > Math.max(m.braccio, m.avambraccio, m.mano)) m.dove = `${o} finta ${c.atto} t=${c.t}${c.done ? ' ritorno' : ''}`; q[o] = Math.max(q[o], x); }
        for (const l of ['D', 'S']) m.gambe = Math.max(m.gambe, angolo(c[l].coscia, d[l].coscia), angolo(c[l].stinco, d[l].stinco));
      }
      for (const c of S) m.testaMin = Math.min(m.testaMin, c.testaY);
      for (const k of ['passoMano', 'braccio', 'avambraccio', 'mano', 'gambe', 'caduta']) m[k] = +m[k].toFixed(3);
      for (const k of ['braccio', 'avambraccio', 'mano']) m.avvio[k] = +m.avvio[k].toFixed(3);
      return m;
    };
    const m = misure[nome] = { finte: atti.length, ...passi(N), pallaMano: [9, 0], pallaTesta: 9, ginY: -9, pieY: -9, pallaY: 9, ritorno: 0, prima: passi(B) };
    if (arg('righe') === String(i)) for (let f = 1; f < N.length; f++) { const c = N[f], d = N[f - 1]; console.log(`  ${nome} f${f} finta ${c.atto} t=${c.t} ${c.kind}${c.done ? ' R' : ''} | braccio ${angolo(c.ossa.braccio, d.ossa.braccio).toFixed(3)} avam ${angolo(c.ossa.avambraccio, d.ossa.avambraccio).toFixed(3)} mano ${angolo(c.ossa.mano, d.ossa.mano).toFixed(3)} | mano ${c.mano.join(',')} gomito ${c.gomito} testaY ${c.testaY}`); }
    for (const c of N) {
      m.pallaMano = [Math.min(m.pallaMano[0], c.pallaMano), Math.max(m.pallaMano[1], c.pallaMano)]; m.pallaTesta = Math.min(m.pallaTesta, c.pallaTesta); m.pallaY = Math.min(m.pallaY, c.pallaY);
      m.ginY = Math.max(m.ginY, c.D.ginY, c.S.ginY); m.pieY = Math.max(m.pieY, c.D.pieY, c.S.pieY);
    }
    m.testaGiu = +(m.prima.testaMin - m.testaMin).toFixed(3);
    verifica(m.passoMano < .09, nome + ': mano senza scatti, passo massimo ' + m.passoMano.toFixed(3) + ' m');
    verifica(Math.max(m.braccio, m.avambraccio, m.mano) < LIMITE_OSSA, nome + `: spalla, gomito e polso continui (${m.braccio}, ${m.avambraccio}, ${m.mano} rad per fotogramma, limite ${LIMITE_OSSA.toFixed(3)})`);
    for (const o of ['braccio', 'avambraccio', 'mano']) verifica(m.avvio[o] <= Math.max(.15, 1.5 * m[o]), nome + `: ${o} nella prima finta, dalla palla tenuta, ${m.avvio[o]} rad per fotogramma (limite ${Math.max(.15, 1.5 * m[o]).toFixed(3)})`);
    // al culmine il corpo del computer ricadeva di colpo (9-10 cm in un fotogramma); nelle varianti scende insieme al braccio: mai più di 4 cm in un
    // fotogramma. Con TIRO tenuto la testa scende di 9 cm all'inizio di ogni finta anche nel disegno di sempre: lì la variante non deve aggiungere altro
    verifica(m.caduta < (sc.via === 'computer' ? .04 : m.prima.caduta + .015), nome + ': il corpo non ricade di colpo, ' + m.caduta + ' m in un fotogramma (finta di sempre ' + m.prima.caduta + ')');
    verifica(m.gambe < .30, nome + ': gambe senza scatti, ' + m.gambe.toFixed(3) + ' rad per fotogramma');
    verifica(m.pallaMano[0] > .12 && m.pallaMano[1] < .16, nome + ': palla sempre nella presa, da ' + m.pallaMano[0] + ' a ' + m.pallaMano[1] + ' m dal polso');
    verifica(m.pallaTesta > .30, nome + ': palla mai nella testa né sul viso, minimo ' + m.pallaTesta + ' m dal centro della testa');
    verifica(m.pallaY > .12, nome + ': palla sempre sopra l\'acqua, centro ad almeno ' + m.pallaY + ' m');
    // v2.36: piedi a -0,48 (era -0,50): il corpo liscio li fa arrivare un attimo dopo e nella raffica salgono di 4 mm in più, a mezzo metro d'acqua
    verifica(m.ginY < -.30 && m.pieY < -.48, nome + ': ginocchia e piedi sott\'acqua (' + m.ginY + ', ' + m.pieY + ' m)');
    // la testa non va sott'acqua: mai più di 4 cm sotto il punto più basso della finta di sempre (la rana affonda apposta prima di salire: 10 cm)
    verifica(m.testaGiu < (sc.variante === 'rana' ? .10 : .04), nome + ': testa fuori dall\'acqua, ' + m.testaGiu + ' m sotto il punto più basso della finta di sempre (' + m.prima.testaMin + ' m)');
    // 2d. ogni finta parte dalla carica e ci torna: la mano all'inizio di una finta è dov'era all'inizio di quella prima
    for (let k = 2; k < atti.length; k++) m.ritorno = Math.max(m.ritorno, dist(atti[k][0].mano, atti[k - 1][0].mano));
    verifica(m.ritorno < .05, nome + ': torna alla carica, scarto ' + m.ritorno.toFixed(3) + ' m fra una finta e la successiva');
    // 2e. la forma letta nel video, sulla seconda finta (a regime)
    const A = atti[1].filter(c => c.t !== null), culmine = A.find(c => c.done) || A.at(-1), andata = A.filter(c => !c.done), ritorno = A.filter(c => c.done);
    const BA = B.filter(c => c.atto === 2 && c.t !== null);
    if (sc.variante === 'giro') {
      const alto = ritorno.reduce((a, c) => c.mano[1] > a.mano[1] ? c : a);
      m.forma = { lato: culmine.mano[2], quota: culmine.mano[1], gomito: culmine.gomito, sopra: alto.mano[1], sopraLato: alto.mano[2] };
      verifica(culmine.mano[2] > .33 && culmine.mano[1] > .22 && culmine.mano[1] < .45, nome + ': al culmine il braccio è aperto di lato sopra l\'acqua ' + JSON.stringify(culmine.mano));
      verifica(culmine.gomito > 140, nome + ': braccio quasi teso al culmine, gomito ' + culmine.gomito + '°');
      verifica(alto.mano[1] > culmine.mano[1] + .08 && alto.mano[2] < culmine.mano[2] - .15, nome + ': il ritorno sale sopra la testa (non rifà la strada dell\'andata) ' + JSON.stringify(alto.mano));
    }
    if (sc.variante === 'bassa') {
      const giu = A.reduce((a, c) => c.mano[1] < a.mano[1] ? c : a);
      m.forma = { lato: giu.mano[2], quota: giu.mano[1], gomito: giu.gomito, pallaY: Math.min(...A.map(c => c.pallaY)) };
      verifica(giu.mano[1] < .08 && giu.mano[2] > .42, nome + ': braccio largo e basso, mano all\'altezza della spalla o sotto ' + JSON.stringify(giu.mano));
      verifica(m.forma.pallaY < .45, nome + ': la palla scende vicino all\'acqua, centro a ' + m.forma.pallaY + ' m');
    }
    if (sc.variante === 'corta') {
      m.forma = { avanti: culmine.mano[0], quota: culmine.mano[1], lato: culmine.mano[2], gomito: culmine.gomito };
      verifica(culmine.mano[0] > .05 && culmine.mano[1] < .26 && culmine.mano[2] > .12, nome + ': palla giù davanti alla spalla, fuori dal viso ' + JSON.stringify(culmine.mano));
      verifica(culmine.gomito < 95, nome + ': gomito piegato, ' + culmine.gomito + '°');
    }
    if (sc.variante === 'rana') {
      // corpo: a metà andata più giù della finta di sempre, al culmine non più giù; braccio in verticale
      const meta = andata[Math.floor(andata.length * .55)], bMeta = BA.find(c => c.t === meta.t);
      const raccolta = andata.reduce((a, c) => c.D.piega + c.S.piega > a.D.piega + a.S.piega ? c : a);
      // il punto alto è l'ultimo fotogramma dell'andata: al culmine il corpo del gioco comincia già a ricadere (succede anche nella finta di sempre)
      m.forma = { giu: bMeta ? +(bMeta.testaY - meta.testaY).toFixed(3) : null, su: +(andata.at(-1).testaY - Math.min(...andata.map(c => c.testaY))).toFixed(3), quota: culmine.mano[1], piegaRaccolta: [raccolta.D.piega, raccolta.S.piega], piegaSpinta: [culmine.D.piega, culmine.S.piega], largoGinocchia: [raccolta.D.gin[2], raccolta.S.gin[2]], largoPiedi: [culmine.D.pie[2], culmine.S.pie[2]] };
      verifica(bMeta && bMeta.testaY - meta.testaY > .04, nome + ': a metà andata il corpo affonda, ' + m.forma.giu + ' m');
      verifica(m.forma.su > .08, nome + ': dal punto basso al culmine il corpo risale di almeno 8 cm (nel video 10), ' + m.forma.su + ' m');
      verifica(culmine.mano[1] > .42 && Math.abs(culmine.mano[2]) < .2, nome + ': al culmine il braccio è in verticale ' + JSON.stringify(culmine.mano));
      // gambe insieme: tutte e due raccolte, poi tutte e due distese (nella bicicletta una sale mentre l'altra scende)
      verifica(raccolta.D.piega > 60 && raccolta.S.piega > 60, nome + ': ginocchia raccolte insieme ' + JSON.stringify(m.forma.piegaRaccolta));
      verifica(culmine.D.piega < raccolta.D.piega - 20 && culmine.S.piega < raccolta.S.piega - 20, nome + ': tutte e due le gambe spingono ' + JSON.stringify(m.forma.piegaSpinta));
      verifica(culmine.D.piega > 15 && culmine.S.piega > 15, nome + ': a fine spinta il ginocchio resta piegato ' + JSON.stringify(m.forma.piegaSpinta));
      // mai tutte e due le gambe in fuori: un piede non sta mai a più di 20 cm in fuori del suo ginocchio mentre lo fa anche l'altro
      const fuori = (c, l) => (l === 'D' ? 1 : -1) * (sc.mano === 'S' ? -1 : 1) * (c[l].pie[2] - c[l].gin[2]);
      m.forma.piediFuori = +Math.max(...A.map(c => Math.min(fuori(c, 'D'), fuori(c, 'S')))).toFixed(3);
      verifica(m.forma.piediFuori < .20, nome + ': mai tutte e due le gambe in fuori, piedi oltre le ginocchia di ' + m.forma.piediFuori + ' m');
    }
  }
  // 3. variante di lato e finta che va dall'altra parte: resta il disegno di sempre
  { const T = nuova.liberi.traverso.filter(c => c.kind === 'fake');
    verifica(T.length > 40 && T.every(c => c.variante === null), 'finta attraverso il corpo: niente variante di lato'); }
  // 4. scelta del gioco: la voce dopo a ogni finta di quello stile, secondo l'atleta; di lato solo se la finta non va dall'altra parte
  misure.scelta = {};
  for (const { stile, id, serie } of nuova.liberi.serie) {
    const viste = []; let ultimo = 0;
    for (const c of serie) if (c.kind === 'fake' && c.atto !== ultimo) { ultimo = c.atto; viste.push({ stile: c.stile, variante: c.variante, verso: Math.sign(c.gioco[3]) }); }
    // gioco[3] = lato della finta nel gioco; per un destro che attacca verso +x il lato negativo è attraverso il corpo (verso −1 nel disegno, pose.js)
    const g = { id }, attese = viste.map(v => { const scelta = varianteFinta(g, v.stile, v.stile === 'mista' ? undefined : false); return scelta === undefined ? '?' : scelta; });
    misure.scelta[stile + '#' + id] = viste.map(v => (v.stile === stile ? '' : '(' + v.stile + ')') + (v.variante || '-')).join(' ');
    verifica(viste.length >= 4, `${stile}#${id}: almeno quattro finte, ${viste.length}`);
    // un atleta ha due o tre gesti nel repertorio: qui si guardano solo le finte dello stile chiesto
    if (!variantiDi(stile, false)) { verifica(viste.some(v => v.stile === stile) && viste.every(v => v.stile !== stile || v.variante === null), `${stile}#${id}: stile senza varianti ` + misure.scelta[stile + '#' + id]); continue; }
    if (stile === 'mista') { verifica(viste.every(v => v.variante === null || ['giro', 'bassa', 'corta'].includes(v.variante)) && viste.some(v => v.variante), `mista#${id}: varianti della mista ` + misure.scelta[stile + '#' + id]); continue; }
    viste.forEach((v, k) => {
      const attesa = attese[k] && VARIANTI_FINTA[attese[k]].diLato && v.verso < 0 ? null : attese[k];
      verifica(v.stile !== stile || v.variante === attesa, `${stile}#${id} finta ${k + 1}: attesa ${attesa}, disegnata ${v.variante}`);
    });
    verifica(new Set(viste.filter(v => v.stile === stile).map(v => v.variante)).size >= 2, `${stile}#${id}: finte successive diverse ` + misure.scelta[stile + '#' + id]);
  }
  // atleti diversi, stesso stile: cominciano da varianti diverse
  { const primi = nuova.liberi.serie.filter(s => s.stile === 'larga').map(s => { const g = { id: s.id }; return varianteFinta(g, 'larga', false) || '-'; });
    verifica(new Set(primi).size === 3, 'tre atleti con la finta larga cominciano in tre modi diversi: ' + primi.join(' | ')); }
  if (arg('misure')) fs.writeFileSync(arg('misure'), JSON.stringify({ misure, violazioni }, null, 1) + '\n');
  const massimi = {}, prima = {};
  for (const m of Object.values(misure)) if (m.finte) for (const n of ['passoMano', 'braccio', 'avambraccio', 'mano', 'gambe', 'caduta', 'ritorno']) { massimi[n] = +Math.max(massimi[n] || 0, m[n]).toFixed(3); if (n in m.prima) prima[n] = +Math.max(prima[n] || 0, m.prima[n]).toFixed(3); }
  console.log('Finte dai video v2.10: ' + JSON.stringify({ scene: SCENE.length, massimi, prima, scelta: misure.scelta, violazioni: violazioni.length }));
  assert.equal(violazioni.length, 0, 'finte dai video: ' + JSON.stringify(violazioni.slice(0, 10)) + (violazioni.length > 10 ? ' (elenco completo con --misure=file)' : ''));
} finally { await browser.close(); await server.close(); }
