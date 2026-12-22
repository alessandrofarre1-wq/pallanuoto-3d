// Finte v0.85 (Ale: «davanti alla porta finta veloce ma non troppo»; «ora quelle vicino alla porta sono troppo veloci, vanno
// rallentate»; «avanti-indietro ma più spesso destra-sinistra, larghe o strette, braccio piegato o dritto»).
// 1. Computer: dopo una finta il gesto successivo (finta, tiro o passaggio) parte solo a braccio tornato carico più
//    FINTA_RITMO.attesa (prima partiva alla fine dell'accenno, a metà del ritorno).
// 2. Giocatore che tiene TIRO: il gesto successivo riparte al termine del recupero tipico dello stile e della pausa comune.
// 3. Le finte vanno di lato nei due sensi o avanti e indietro, più spesso nel verso preferito del giocatore (v0.87, FINTA_FIRMA; nella
//    v0.85 di lato due volte su tre e sempre da destra verso sinistra); strette e veloci o ampie e lente (FINTA_AMPIEZZA), più strette
//    davanti alla porta.
// 4. Disegno: finte a braccio dritto e a braccio piegato, larghe e strette.
// Uso: node tests/finte-v085.mjs [--no-build]
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GESTO } from '../src/ritmo.js';      // v1.57: accenno, ritorno e attesa sono secondi del gesto, qui i tempi si leggono sulla partita
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (!process.argv.includes('--no-build')) await build({ root: ROOT, logLevel: 'warn' });
const server = await preview({ root: ROOT, logLevel: 'warn', preview: { port: 4343, host: '127.0.0.1' } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errori = []; pg.on('pageerror', e => errori.push(e.message));
await pg.addInitScript(() => {
  let a = 43; window.__rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
  window.__salta = n => { const R = window.__pallanuoto.renderer, d = R.render; R.render = () => {}; for (let i = 0; i < n; i++) { now += 1000 / 60; window.__raf(now); } R.render = d; };
});
await pg.goto(server.resolvedUrls.local[0]);
await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 60000, polling: 100 });
let ok = true; const prova = (bene, testo) => { console.log(`${bene ? '✓' : '✗'} ${testo}`); if (!bene) ok = false; };
await pg.evaluate(() => { const H = window.__pallanuoto; H.scegliSquadre('ITA', 'HUN'); document.getElementById('goBtn').click(); window.__salta(420); });

// scena comune: chi attacca a 6 m dalla porta, difensori lontani e fermi, nessun contrasto
const prepara = (squadra, umano, stile) => pg.evaluate(({ squadra, umano, stile }) => {
  const H = window.__pallanuoto, g = H.game, t = H.teams[squadra], d = H.teams[1 - squadra];
  H.replay?.interrompiReplay?.();
  g.autoplay = !umano; H.teams[0].human = umano; H.teams[1].human = false;
  Object.assign(g, { state: 'play', after: null, penalty: null, shot: 20 }); H.fight.active = false;
  for (const q of H.allPlayers) Object.assign(q, { act: null, excluded: false, uscendo: false, charging: false, chargeT: 0, stunUntil: 0, tackleCD: 99, colpi: [], cut: null,
    pressatoUntil: 0, freeThrow: false, oriz: 0, fakeCount: 0, ultimoLatoFinta: 0, fintaLatoGesto: 0, fintaLatoVoluto: 0, fintaLato: null, fintaPronto: 0, qte: null, qteDopo: g.time + 99 });
  const gx = 12.5 * t.dir, p = t.players[4];
  for (const q of d.players) if (!q.isGK) { q.x = -gx * 0.5; q.z = (q.i - 3) * 2.5; q.vx = q.vz = 0; q.stunUntil = g.time + 99; }
  for (const q of t.players) if (!q.isGK && q !== p) { q.x = -gx * 0.2; q.z = (q.i - 3) * 2.5; q.vx = q.vz = 0; }
  p.x = gx - t.dir * 6; p.z = 1; p.vx = p.vz = 0; p.fx = t.dir; p.fz = 0; p.mano = 'D';
  if (stile) p.scheda = { ...p.scheda, finta: stile };
  H.regole.giveBall(p); if (umano) H.__setCtrl(p);
  Object.assign(H.ball, { kind: null, shooter: null, afterShot: false, inRete: false, vx: 0, vy: 0, vz: 0 });
  window.__salta(2);
}, { squadra, umano, stile });

// 1. computer: il gesto dopo la finta aspetta il ritorno del braccio e l'attesa
const ritmo = [];
await pg.evaluate(g => { window.__gesto = g; }, GESTO);
for (let k = 0; k < 6; k++) {
  await prepara(1, false, null);
  ritmo.push(await pg.evaluate(() => {
    const H = window.__pallanuoto, g = H.game, p = H.teams[1].players[4];
    // decisione già pronta (tiro dopo la finta, nessuna pausa personale): senza la regola v0.85 il gesto dopo partirebbe a fine accenno
    Object.assign(p, { shootNext: true, decideT: 0, scaricoDopoFinta: false });
    H.prova.startAct(p, 'fake', 0.16, () => {});
    const a = p.act, t0 = g.time, attesa = (a.wind + a.frusta + a.recupero + 0.08) / window.__gesto;
    let dopo = null;
    for (let i = 0; i < 150 && !dopo; i++) {
      window.__salta(1);
      if (H.ball.holder !== p) dopo = { kind: 'palla partita', t: g.time - t0 };
      else if (p.act && p.act !== a) dopo = { kind: p.act.kind, t: g.time - t0 };
    }
    return { attesa: +attesa.toFixed(3), dopo: dopo && { kind: dopo.kind, t: +dopo.t.toFixed(3) } };
  }));
}
const conDopo = ritmo.filter(r => r.dopo);
prova(conDopo.length >= 5 && conDopo.every(r => r.dopo.t >= r.attesa - 1 / 60 - 1e-6),
  `computer: dopo la finta il gesto successivo parte a braccio tornato carico più l'attesa (${conDopo.map(r => `${r.dopo.kind} a ${r.dopo.t} s, minimo ${r.attesa}`).join('; ')})`);
prova(conDopo.every(r => r.dopo.t <= r.attesa + 0.6), `computer: il gesto dopo la finta arriva comunque (entro ${Math.max(...conDopo.map(r => r.dopo.t)).toFixed(2)} s)`);

// 2. giocatore: tenendo TIRO una finta ogni accenno + ritorno + attesa
await prepara(0, true, 'raffica');
await pg.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK' })));
const umano = await pg.evaluate(() => {
  const H = window.__pallanuoto, g = H.game, p = H.teams[0].players[4], inizi = [], inizio = g.time;
  let ultimo = null;
  for (let i = 0; i < 60 * 4 && inizi.length < 3; i++) { window.__salta(1); if (p.act && p.act !== ultimo && p.act.kind === 'fake') { ultimo = p.act; inizi.push({ t: g.time, durata: (p.act.wind + p.act.frusta + p.act.recupero) / window.__gesto }); } }
  return { tiene: H.ball.holder === p, ritardo: inizi[0]?.t - inizio, inizi: inizi.map(x => ({ t: +x.t.toFixed(3), durata: +x.durata.toFixed(3) })) };
});
await pg.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyK' })));
prova(umano.tiene && Math.abs(umano.ritardo - .25) <= 2 / 60 + 1e-6,
  `prima finta con TIRO tenuto a ${umano.ritardo?.toFixed(3)} s dalla pressione`);
const intervalli = umano.inizi.slice(1).map((x, i) => +(x.t - umano.inizi[i].t).toFixed(3));
prova(umano.inizi.length === 3 && intervalli.every((d, i) => Math.abs(d - umano.inizi[i].durata - 0.08 / GESTO) <= 2 / 60),
  `giocatore che tiene TIRO: una finta ogni ${intervalli.join(' e ')} s (accenno + ritorno del suo stile + 0,08 s di attesa, orologio del gesto)`);

// 3. v0.87: il verso di ogni finta (di lato attraverso il corpo, di lato verso l'esterno, avanti e indietro) è quello preferito dal
// giocatore FINTA_FIRMA.verso volte su 100, gli altri due le altre volte. v1.11: la regola vale per gli stili senza un verso fisso; il
// numero 4 dell'Ungheria ora finta «dietro la testa» (sempre avanti e indietro, decisione v1.11), quindi qui ha il suo stile della v1.09
await prepara(1, false, 'spalla');
const lati = await pg.evaluate(() => {
  const H = window.__pallanuoto, p = H.teams[1].players[4], attraverso = (p.mano === 'S' ? 1 : -1) * p.team.dir, conta = { traverso: 0, fuori: 0, avanti: 0 };
  for (let k = 0; k < 160; k++) { Object.assign(p, { act: null, fakeCount: 0, fintaLatoVoluto: 0 }); H.prova.startAct(p, 'fake', 0.16, () => {}); const l = p.fintaLatoGesto || 0; conta[l === attraverso ? 'traverso' : l ? 'fuori' : 'avanti']++; }
  p.act = null; return { conta, verso: H.finte.firmaFinta(p.scheda).verso, quota: H.finte.FINTA_FIRMA.verso };
});
{ const mio = lati.conta[lati.verso] / 160, altri = Object.entries(lati.conta).filter(([v]) => v !== lati.verso);
  prova(Math.abs(mio - lati.quota) < 0.12 && altri.every(([, n]) => n > 0),
    `finte nel verso del giocatore (${lati.verso}) ${Math.round(mio * 100)} volte su 100 (FINTA_FIRMA.verso ${lati.quota * 100}), le altre negli altri due (${altri.map(([v, n]) => v + ' ' + n).join(', ')} su 160)`); }

// 3b. stretta e veloce, ampia e lenta: lo stile a raffica (stretto) contro lo stile largo, e la stessa finta vicino e lontano dalla porta
const tempi = async (stile, metri) => { await prepara(1, false, stile); return pg.evaluate(metri => {
  const H = window.__pallanuoto, p = H.teams[1].players[4], gx = 12.5 * p.team.dir, out = { accenno: 0, ritorno: 0, largo: 0 };
  p.x = gx - p.team.dir * metri; p.z = 0;
  for (let k = 0; k < 60; k++) { Object.assign(p, { act: null, fakeCount: 0, oriz: 0 }); H.prova.startAct(p, 'fake', 0.04, () => {}); const a = p.act; out.accenno += (a.wind + a.frusta) / 60; out.ritorno += a.recupero / 60; out.largo += a.largo / 60; }
  p.act = null; for (const k in out) out[k] = +out[k].toFixed(3); return out;
}, metri); };
const stretta = await tempi('raffica', 8), ampia = await tempi('larga', 8), vicinoPorta = await tempi('larga', 3.5);
prova(ampia.accenno >= stretta.accenno + 0.08 && ampia.ritorno >= stretta.ritorno + 0.05 && stretta.accenno <= 0.4,
  `stretta e veloce, ampia e lenta: accenno ${stretta.accenno} contro ${ampia.accenno} s, ritorno ${stretta.ritorno} contro ${ampia.ritorno} s`);
prova(vicinoPorta.largo <= ampia.largo - 0.15 && vicinoPorta.accenno < ampia.accenno,
  `davanti alla porta più strette e veloci: larghezza ${vicinoPorta.largo} a 3,5 m contro ${ampia.largo} a 8 m (accenno ${vicinoPorta.accenno} s)`);
const cadenze=await pg.evaluate(()=>{
  const H=window.__pallanuoto,p=H.teams[1].players[4],risultato={};
  for(const stile of ['raffica','polsoTeso','larga','dietro']){
    window.__formaFinta={stile,largo:.4,lato:1};p.act=null;p.oriz=0;
    H.prova.startAct(p,'fake',.04,()=>{});
    const a=p.act;risultato[stile]={accenno:a.wind+a.frusta,prossima:a.pronto};
  }
  delete window.__formaFinta;
  return risultato;
});
prova(cadenze.polsoTeso.accenno+.09<cadenze.larga.accenno && cadenze.raffica.prossima+.2<cadenze.larga.prossima &&
  cadenze.dietro.prossima>cadenze.larga.prossima && cadenze.raffica.prossima<.55 && cadenze.larga.prossima<.78,
  `anche a pari ampiezza: accenno del polso e della larga, ritorno della raffica e arresto dietro la testa: ${JSON.stringify(cadenze)}`);

// 4. disegno (giocatore che tiene TIRO, stile a raffica). Si misura l'angolo del gomito disegnato al culmine di ogni finta (180° =
// braccio disteso) e quanto la mano va di lato: le quattro forme scelte a mano (window.__formaFinta, come nel foglio delle foto),
// tutte di lato con la levetta, poi dodici finte con le forme scelte dal gioco.
const FORME = [{ largo: 0.9, piegato: false }, { largo: 0.1, piegato: true }, { largo: 0.1, piegato: false }, { largo: 0.9, piegato: true }];
const misuraFinte = (forme, quante, tieni = false) => pg.evaluate(({ forme, quante, tieni }) => {
  const H = window.__pallanuoto, p = H.teams[0].players[4], out = []; let ultimo = null, cur = null;
  const gomito = V => { const u = [0, 1, 2].map(k => V.eR[k] - V.sR[k]), w = [0, 1, 2].map(k => V.hR[k] - V.eR[k]);
    const c = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / Math.hypot(...u) / Math.hypot(...w); return 180 - Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI; };
  // Confrontiamo l’effetto dell’ampiezza sullo stesso gesto del repertorio.
  const formaForzata = i => ({ stile: p.scheda.finta, ...forme[i % forme.length] });
  if (forme) window.__formaFinta = formaForzata(0);
  for (let i = 0; i < 60 * 45 && out.length < quante; i++) {
    if (tieni) H.game.shot = 20;      // v1.11: il possesso della scena (20 s) non scade durante la misura lunga
    window.__salta(1);
    const a = p.act, V = p.giuntiVista;
    if (a?.kind === 'fake' && a !== ultimo) { if (cur) out.push(cur); ultimo = a; cur = { stile: a.stileFinta, piegato: a.piegato, gomito: null, lato: 0, lato0: null, diLato: !!p.fintaLatoGesto }; if (forme) window.__formaFinta = formaForzata(out.length + 1); }
    if (cur && a === ultimo && V) {
      const dx = V.hR[0] - V.sR[0], dz = V.hR[2] - V.sR[2], l = -dx * p.fz + dz * p.fx;
      if (cur.lato0 === null) cur.lato0 = l;
      // Primo fotogramma al culmine dell'accenno. L'ingresso può ancora avere
      // il gomito disteso della finta precedente, soprattutto nella mista.
      if (cur.gomito === null && a.done) cur.gomito = Math.round(gomito(V));
      cur.lato = Math.max(cur.lato, Math.abs(l - cur.lato0));      // quanto la mano va di lato dalla carica
    }
  }
  window.__formaFinta = null;
  return out.map(f => ({ stile:f.stile, piegato:f.piegato, gomito: f.gomito, lato: +f.lato.toFixed(2), diLato: f.diLato }));
}, { forme, quante, tieni });
await prepara(0, true, 'raffica');
await pg.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowDown' })); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK' })); });
const forzate = await misuraFinte(FORME, 4);
await pg.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyK' })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowDown' })); });
const [dl, ps, ds, pl] = forzate;
prova(forzate.length === 4 && forzate.every(f => Number.isFinite(f.gomito)) && Math.min(dl.gomito, ds.gomito) >= Math.max(ps.gomito, pl.gomito) + 20,
  `disegno: braccio dritto disteso, piegato raccolto (gomito: dritto ${dl.gomito}° e ${ds.gomito}°, piegato ${ps.gomito}° e ${pl.gomito}°)`);
prova(forzate.length === 4 && forzate.every(f => f.diLato) && dl.lato >= ds.lato + 0.04 && pl.lato >= ps.lato + 0.04,
  `disegno: la finta di lato larga va più verso il palo della stretta (mano di lato: dritto ${dl.lato} contro ${ds.lato} m, piegato ${pl.lato} contro ${ps.lato} m)`);
// Il repertorio della mista comprende due accenni successivi con il braccio
// aperto e raccolto. Misura le ossa per il gesto realmente scelto dal gioco.
await prepara(0, true, 'mista');
await pg.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK' })));
const scelte = await misuraFinte(null, 10, true);
await pg.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyK' })));
const miste = scelte.filter(f => f.stile === 'mista' && Number.isFinite(f.gomito));
prova(scelte.length === 10 && miste.some(f => f.piegato && f.gomito <= 112) && miste.some(f => !f.piegato && f.gomito >= 125),
  `disegno: gomito alla fine dell'accenno nelle finte miste scelte dal gioco (${miste.map(f => (f.piegato ? 'raccolta ' : 'larga ') + f.gomito + '°').join(', ')})`);

prova(!errori.length, 'nessun errore nella pagina' + (errori.length ? ': ' + errori.slice(0, 2).join(' | ') : ''));
await browser.close(); await new Promise(r => server.httpServer.close(r));
console.log(ok ? '\nFinte v0.85: tutte le prove superate' : '\nFinte v0.85: prove NON superate');
process.exit(ok ? 0 : 1);
