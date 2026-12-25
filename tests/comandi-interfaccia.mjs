// Comandi e interfaccia (v0.78, richieste di Ale): con la palla agli avversari il tasto PASSA diventa CONTRASTA (scritta, icona,
// colore e descrizione) e torna PASSA in attacco; ogni tasto ha il suo colore, diverso dall'oro (premuto/azione richiesta), dal
// rosso (sanzioni) e dal ciano (servizio); la barra dell'energia mostra numero e cognome del selezionato, barra e percentuale,
// leggibili per intero anche sull'iPhone più piccolo (667×375).
// Uso: node tests/comandi-interfaccia.mjs [--no-build]
import { chromium } from 'playwright';
import { provaFrecciaStamina } from './freccia-stamina-v143.mjs';
import { build, preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (!process.argv.includes('--no-build')) await build({ root: ROOT, logLevel: 'warn' });
const server = await preview({ root: ROOT, logLevel: 'warn', preview: { port: 4335, host: '127.0.0.1' } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let ok = true; const prova = (bene, testo) => { console.log(`${bene ? '✓' : '✗'} ${testo}`); if (!bene) ok = false; };
const RISERVATI = { oro: '#ffc93c', rosso: '#ff5b5f', ciano: '#5cc8ff' };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const distanza = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const errori = [];
for (const [nome, viewport] of [['iPhone 14', { width: 844, height: 390 }], ['iPhone SE', { width: 667, height: 375 }]]) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errori.push(e.message));
  await pg.addInitScript(() => {
    window.__ritmo=1; // v1.56: qui un fotogramma vale 1/60 di secondo di gioco; il ritmo vero lo misura `npm run ritmo`
    let a = 11; window.__rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
    window.__salta = (n, osserva = () => {}) => { const R = window.__pallanuoto.renderer, d = R.render; R.render = osserva; for (let i = 0; i < n; i++) { now += 1000 / 60; window.__raf(now); } R.render = d; };
  });
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 60000, polling: 100 });
  await pg.evaluate(() => { const H = window.__pallanuoto; H.scegliSquadre('ITA', 'HUN'); document.getElementById('goBtn').click(); window.__salta(420); });
  const stato = lato => pg.evaluate(lato => {
    const H = window.__pallanuoto; H.replay?.interrompiReplay?.();
    H.regole.giveBall((lato === 'attacco' ? H.teams[0] : H.teams[1]).players[4]); window.__salta(30);
    const b = document.querySelector('.tb[data-b="pass"]'), vis = el => !!el && getComputedStyle(el).display !== 'none' && el.getClientRects().length > 0;
    const colori = {}; for (const k of ['shoot', 'pass', 'lob', 'sprint', 'sw']) { const e = document.querySelector(`.tb[data-b="${k}"]`); if (e) colori[k] = getComputedStyle(e).getPropertyValue('--tb-c').trim(); }
    const nome = document.getElementById('stamNome'), ctrl = H.ctrl;
    return { passa: vis(b.querySelector('.et-passa')), contrasta: vis(b.querySelector('b.et-contrasta')), icPassa: vis(b.querySelector('.ic-passa')), icContrasta: vis(b.querySelector('.ic-contrasta')),
      aria: b.getAttribute('aria-label'), colori, numero: document.getElementById('stamNumero').textContent, cognome: document.getElementById('stamCognome').textContent,
      atteso: { numero: '#' + ctrl.num, cognome: ctrl.name }, nomeIntero: vis(nome) && nome.scrollWidth <= nome.clientWidth + 1, perc: document.getElementById('stamPerc').textContent,
      etichettaVecchia: !!document.querySelector('#energia .energia-label') };
  }, lato);
  const att = await stato('attacco');
  // v1.11 (Ale: «a volte mi capita di sfiorare il tasto tiro quando voglio scattare»): i tasti sono cerchi con 8 px di tocco attorno
  // (.tb::before); TIRO e SPRINT almeno 20 px lontani e con le zone di tocco separate; tutti almeno 44 px, dentro lo schermo e mai uno
  // sopra l'altro (anche con PALOMB. a comparsa)
  const geo = await pg.evaluate(() => {
    document.body.classList.add('palomba');
    const r = {};
    for (const k of ['shoot', 'pass', 'sprint', 'sw', 'lob']) {
      const b = document.querySelector(`.tb[data-b="${k}"]`).getBoundingClientRect();
      r[k] = { x: b.left + b.width / 2, y: b.top + b.height / 2, raggio: b.width / 2, lato: Math.min(b.width, b.height), dentro: b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight };
    }
    document.body.classList.remove('palomba');
    return r;
  });
  const bordo = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) - a.raggio - b.raggio, tasti = Object.keys(geo);
  const ts = bordo(geo.shoot, geo.sprint);
  prova(ts >= 20 && ts > 16, `${nome}: tra TIRO e SPRINT ${ts.toFixed(0)} px, zone di tocco separate (prima 8 px, zone sovrapposte)`);
  prova(tasti.every(k => geo[k].lato >= 44 && geo[k].dentro), `${nome}: tutti i tasti almeno 44 px e dentro lo schermo`);
  const vicini = tasti.flatMap((a, i) => tasti.slice(i + 1).map(b => [a, b, bordo(geo[a], geo[b])]));
  prova(vicini.every(([, , d]) => d > 0), `${nome}: nessun tasto sopra un altro (minimo ${Math.min(...vicini.map(v => v[2])).toFixed(0)} px)`);
  prova(att.passa && att.icPassa && !att.contrasta && !att.icContrasta && att.aria === 'Passa', `${nome}, attacco: il tasto dice PASSA (${att.aria})`);
  prova(att.numero === att.atteso.numero && att.cognome === att.atteso.cognome && /^\d+%$/.test(att.perc) && !att.etichettaVecchia, `${nome}: barra dell'energia con «${att.numero} ${att.cognome}» e ${att.perc}`);
  prova(att.nomeIntero, `${nome}: numero e cognome si leggono per intero`);
  const dif = await stato('difesa');
  prova(dif.contrasta && dif.icContrasta && !dif.passa && !dif.icPassa && /^Contrasta/.test(dif.aria), `${nome}, difesa: il tasto dice CONTRASTA (${dif.aria.slice(0, 40)}…)`);
  prova(dif.colori.pass !== att.colori.pass, `${nome}: CONTRASTA ha un colore suo (${att.colori.pass} → ${dif.colori.pass})`);
  const tutti = [...Object.values(att.colori), dif.colori.pass];
  prova(tutti.length === 6 && new Set(tutti).size === 6, `${nome}: sei colori diversi (${tutti.join(' ')})`);
  prova(tutti.every(c => /^#[0-9a-f]{6}$/i.test(c) && Object.values(RISERVATI).every(r => distanza(rgb(c), rgb(r)) > 60)), `${nome}: nessun tasto usa l'oro, il rosso o il ciano dell'interfaccia`);
  // v1.91: PORTIERE prende il posto di PALOMB. quando un avversario è scappato; il dito comanda l'uscita e il tasto sparisce
  const esce = await pg.evaluate(() => {
    const H = window.__pallanuoto, G = H.game, B = H.ball, [D, A] = H.teams, dir = A.dir, gx = 12.5 * dir, b = document.querySelector('.tb[data-b="gk"]'), lob = document.querySelector('.tb[data-b="lob"]');
    const vis = el => getComputedStyle(el).display !== 'none', r = { prima: vis(b) };
    const metti = (q, d, z, v = 0) => Object.assign(q, { x: gx - dir * d, z: z * dir, vx: dir * v, vz: 0, oriz: v ? 1 : 0, act: null, stunUntil: 0, excluded: false });
    A.players.slice(1).forEach((q, i) => metti(q, 20 + i * .6, -5 + i * 2)); D.players.slice(1).forEach((q, i) => metti(q, 21 + i * .5, -5.5 + i * 2.1));
    const m = A.players[4], p = A.players[5]; metti(A.players[0], 24.3, 0); metti(p, 18.5, -1); metti(m, 10, 2, 2); metti(D.players[2], 12.6, 2.3, 2); metti(D.players[0], .8, 0);
    G.possTeam = D; Object.assign(B, { x: p.x, z: p.z, vx: 0, vz: 0 }); H.regole.giveBall(p); p.decideT = 2; window.__salta(6);
    const q = b.getBoundingClientRect(); document.body.classList.add('palomba'); const l = lob.getBoundingClientRect(); document.body.classList.remove('palomba');
    Object.assign(r, { mostra: vis(b), stessoPosto: Math.hypot(q.x - l.x, q.y - l.y, q.width - l.width) < 1, testo: b.textContent.trim(), sopra: b.contains(document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2)), colore: getComputedStyle(b).getPropertyValue('--tb-c').trim() });
    const tocco = tipo => b.dispatchEvent(new TouchEvent(tipo, { bubbles: true, cancelable: true, changedTouches: [new Touch({ identifier: 3, target: b })] }));
    tocco('touchstart'); window.__salta(2); r.uscita = D.uscita?.p === D.players[0]; tocco('touchend'); window.__salta(2); r.sparito = !vis(b); return r;
  });
  prova(!esce.prima && esce.mostra && esce.sopra && esce.stessoPosto && esce.testo === 'PORTIERE' && esce.colore === att.colori.lob, `${nome}: con un avversario scappato compare PORTIERE, dove in attacco c'è PALOMB. (${JSON.stringify(esce)})`);
  prova(esce.uscita && esce.sparito, `${nome}: un tocco manda fuori il portiere e il tasto sparisce`);
  const ancora = await stato('attacco');
  prova(ancora.passa && !ancora.contrasta, `${nome}: tornata la palla, il tasto torna PASSA`);
  if (nome === 'iPhone 14') {
    // v1.11 (punto I, primo passo): prova dei tasti del controller nelle Opzioni, con un controller finto in mappatura standard
    await pg.evaluate(() => {
      const H = window.__pallanuoto; window.__padPremuti = new Set([2]); window.__padAssi = [0.5, 0, 0, -1];
      Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [{ id: 'Controller finto (prova)', index: 0, mapping: 'standard', connected: true,
        buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: window.__padPremuti.has(i), value: window.__padPremuti.has(i) ? 1 : 0 })), axes: window.__padAssi }] });
      window.__padPremuti.clear(); window.__salta(2);
      H.pausa(); document.querySelector('#vPausa [data-va="opzioni"]').click(); document.getElementById('vaiProvaTasti').click();
      window.__padPremuti.add(2);
    });
    await pg.waitForFunction(() => document.querySelector('#provaPadStato .pp-tasto[data-i="2"].on'), null, { timeout: 60000, polling: 100 });
    const pad = await pg.evaluate(() => {
      const t = document.querySelector('#provaPadStato .pp-tasto[data-i="2"]'), H = window.__pallanuoto;
      const r = { tasto: t.textContent, altri: document.querySelectorAll('#provaPadStato .pp-tasto.on').length, ultimi: document.querySelector('.pp-ultimi')?.textContent || '',
        asse: document.querySelector('#provaPadStato .pp-asse[data-i="0"]')?.textContent || '' };
      window.__padPremuti.add(9); window.__salta(3); r.statoStart = H.game.state;        // Start con la prova aperta: la partita resta in pausa
      document.querySelector('#vProvaTasti [data-indietro]').click(); window.__salta(2); r.statoTenuto = H.game.state;      // Start ancora tenuto: niente
      window.__padPremuti.delete(9); window.__salta(1); window.__padPremuti.add(9); window.__salta(1); r.statoDopo = H.game.state;
      window.__padPremuti.clear(); delete navigator.getGamepads; window.__salta(1);
      return r;
    });
    prova(/X/.test(pad.tasto) && /Tiro/.test(pad.tasto) && pad.altri === 1, `${nome}: prova dei tasti, il tasto 2 si accende come «X · Tiro» (${pad.tasto.replace(/\s+/g, ' ')})`);
    prova(/#2 X → Tiro/.test(pad.ultimi) && /0,50/.test(pad.asse), `${nome}: prova dei tasti, elenco degli ultimi tasti e levetta a metà corsa`);
    prova(pad.statoStart === 'paused' && pad.statoTenuto === 'paused' && pad.statoDopo !== 'paused', `${nome}: con la prova aperta Start non riprende la partita (${pad.statoStart}, ${pad.statoTenuto}); chiusa la prova, un nuovo Start sì (${pad.statoDopo})`);
    await provaFrecciaStamina(pg, process.argv.find(a => a.startsWith('--foto-stamina='))?.slice(15));
  }
  await ctx.close();
}
prova(!errori.length, 'nessun errore nella pagina' + (errori.length ? ': ' + errori.slice(0, 2).join(' | ') : ''));
await browser.close(); await new Promise(r => server.httpServer.close(r));
console.log(ok ? '\nComandi e interfaccia: tutte le prove superate' : '\nComandi e interfaccia: prove NON superate');
process.exit(ok ? 0 : 1);
