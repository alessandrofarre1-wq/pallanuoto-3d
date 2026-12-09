// Bilanciamento: partite "computer contro computer" a durata vera (4 tempi da 8 minuti) e tabella dei numeri per squadra.
// Uso: node tests/bilancio.mjs [--partite=20] [--squadre=ITA,HUN] [--tempo=480] [--no-build] [--dist=cartella] [--porta=4175] [--paralleli=3] [--salva=file.json]
//      [--solo=1,2 --salva-partite=file.json] [--unisci=cartella]
// Il riassunto salvato con --salva è quello che legge `npm run taratura` (strumenti/taratura.mjs) per il confronto con la realtà.
// v1.15 (CI in parallelo): --solo=3,4 gioca solo quelle partite (stesso caso bloccato di sempre: seme n × 7919) e con
// --salva-partite=file.json ne salva i risultati grezzi; --unisci=cartella (o file1,file2) non gioca: rimette insieme i file salvati
// e stampa e salva lo stesso riassunto delle partite giocate qui tutte insieme.
// Obiettivi (docs/riferimenti/tattica.md): 7-13 espulsioni per squadra, superiorità trasformate 30-60%, 1-2 rigori per squadra,
// circa 40% dei tiri in gol, gol soprattutto dal perimetro e in superiorità.
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const N = +arg('partite', 20), DURATA = arg('tempo', '480'), OPZ = arg('opzioni', ''), SQ = arg('squadre', 'ITA,HUN'), ARB = arg('arbitro', '');
const SOLO = arg('solo', '') ? arg('solo', '').split(',').map(Number) : null, SALVA_PARTITE = arg('salva-partite', ''), UNISCI = arg('unisci', '');
if (SOLO && SOLO.some(n => !(Number.isInteger(n) && n >= 1 && n <= N))) { console.log(`--solo: partite da 1 a ${N}`); process.exit(1); }
const errori = [], partite = [];
const rigaPartita = (n, r) => `  partita ${n}: ${r.squadre.map(s => `${s.nome} ${s.gol}`).join(' - ')}${r.finita ? '' : '  (NON finita)'}`;
if (UNISCI) {
  const file = fs.existsSync(UNISCI) && fs.statSync(UNISCI).isDirectory() ? fs.readdirSync(UNISCI).filter(f => f.endsWith('.json')).sort().map(f => path.join(UNISCI, f)) : UNISCI.split(',');
  for (const f of file) { const d = JSON.parse(fs.readFileSync(f, 'utf8')); for (const [n, r] of Object.entries(d.partite)) partite[+n - 1] = r; errori.push(...d.errori); }
  const mancano = Array.from({ length: N }, (_, i) => i + 1).filter(n => !partite[n - 1]);
  if (mancano.length) { console.log(`--unisci: mancano le partite ${mancano.join(', ')} su ${N}`); process.exit(1); }
  partite.forEach((r, i) => console.log(rigaPartita(i + 1, r)));
} else {      // gioca le partite: tutte, o quelle di --solo (fino alla } prima delle medie)
if (!process.argv.includes('--no-build') && !arg('dist', '')) await build({ root: ROOT, logLevel: 'warn' });
const server = await preview({ root: ROOT, logLevel: 'warn', build: arg('dist', '') ? { outDir: arg('dist', '') } : {}, preview: { port: +arg('porta', 4175), host: '127.0.0.1' } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
// --paralleli=K gioca K partite insieme (una pagina ciascuna, ognuna con il suo caso bloccato): risultati identici, solo più veloce
const DA_GIOCARE = SOLO || Array.from({ length: N }, (_, i) => i + 1), PARALLELI = Math.max(1, Math.min(DA_GIOCARE.length, +arg('paralleli', 1) || 1));
let prossima = 0;
async function giocatore() { for (let i = prossima++; i < DA_GIOCARE.length; i = prossima++) await gioca(DA_GIOCARE[i]); }
async function gioca(n) {
  const pg = await browser.newPage();
  pg.on('console', m => { const t = m.text(); if (m.type() === 'error' && /Error/.test(t) && !/Failed to load resource/.test(t)) { const e = t.split('\n')[0]; if (!errori.includes(e)) { errori.push(e); console.log('  errore nel gioco:', t.slice(0, 300)); } } });
  pg.on('pageerror', e => { errori.push(e.message); console.log('  errore nella pagina:', e.message, (e.stack || '').split('\n').slice(1, 4).join(' ')); });
  await pg.addInitScript(seed => {
    let a = seed; window.__rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    performance.now = () => 0; window.__frame = 0;
    window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
    window.__step = n => { for (let i = 0; i < n; i++) { window.__frame++; window.__raf(window.__frame * 1000 / 60); } };
  }, n * 7919);
  await pg.goto(server.resolvedUrls.local[0] + (OPZ ? '?' + OPZ : ''));
  try { await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 60000, polling: 100 }); }
  catch (e) { console.log('  la pagina non parte:', await pg.evaluate(() => JSON.stringify([!!window.__pallanuoto, !!window.__raf, window.__pallanuoto && window.__pallanuoto.modelloPronto, document.readyState, performance.getEntriesByType('resource').map(r => r.name.split('/').pop() + ':' + Math.round(r.responseEnd))]))); throw e; }
  const r = await pg.evaluate(({ durata, sq, arb }) => {
    // v1.15: senzaDisegno salta la preparazione del disegno (render.js): nessuna immagine, stesse partite, quasi tre volte più veloci
    const H = window.__pallanuoto; H.renderer.render = () => {}; H.senzaCorpi = true; H.senzaDisegno = true;
    if (sq) H.scegliSquadre(...sq.split(','));
    H.game.autoplay = true; for (const t of H.teams) t.human = false;
    window.__pallanuoto.imposta('len', String(durata));
    if (arb) window.__pallanuoto.imposta('arb', String(arb));
    document.getElementById('goBtn').click();
    // palla vagante: quanto resta ferma in acqua senza che nessuno ci vada (nessuno entro un metro e mezzo né in nuotata verso di lei)
    let f = 0, sola = 0, solaMax = 0, vag = 0, vagMax = 0; const B = H.ball;
    // palla in mano prima del passaggio (v0.62): da quando un giocatore di movimento prende la palla a quando la passa, solo a gioco in corso
    let tieneChi = null, tieneDa = 0, mano = 0, nMano = 0;
    for (; f < 60 * 60 * 90 && H.game.state !== 'over'; f++) {
      window.__step(1);
      if (H.game.state !== 'play') tieneChi = null;
      else if (B.holder !== tieneChi) {
        if (tieneChi && !B.holder && B.kind === 'pass' && B.shooter === tieneChi && !tieneChi.isGK) { mano += H.game.time - tieneDa; nMano++; }
        tieneChi = B.holder; tieneDa = H.game.time;
      }
      if (H.game.state === 'play' && B.state === 'free') {
        vag++; if (vag > vagMax) vagMax = vag;
        const va = H.allPlayers.some(p => { if (p.excluded) return false; const dx = B.x - p.x, dz = B.z - p.z, d = Math.hypot(dx, dz), v = Math.hypot(p.vx, p.vz); return d < 1.5 || (v > 0.25 && (p.vx * dx + p.vz * dz) / (v * d) > 0.6); });
        sola = va ? 0 : sola + 1; if (sola > solaMax) solaMax = sola;
      } else { vag = 0; sola = 0; }
    }
    return { finita: H.game.state === 'over', secondi: Math.round(f / 60), squadre: H.statistiche, pallaSola: solaMax / 60, pallaVagante: vagMax / 60, mano, nMano };
  }, { durata: DURATA, sq: SQ, arb: ARB });
  await pg.close();
  partite[n - 1] = r;
  console.log(rigaPartita(n, r));
}
await Promise.all(Array.from({ length: PARALLELI }, giocatore));
await browser.close(); await new Promise(r => server.httpServer.close(r));
if (SALVA_PARTITE) fs.writeFileSync(SALVA_PARTITE, JSON.stringify({ partite: Object.fromEntries(DA_GIOCARE.map(n => [n, partite[n - 1]])), errori }));
// solo alcune partite: niente riassunto (lo fa --unisci con tutte), stesso esito di sempre su quelle giocate
if (SOLO) process.exit(errori.length || SOLO.some(n => !partite[n - 1].finita || partite[n - 1].pallaSola > 2) ? 1 : 0);
}      // fine delle partite giocate
// medie per squadra a partita
const tutte = partite.flatMap(p => p.squadre), M = k => tutte.reduce((s, x) => s + x[k], 0) / tutte.length, S = k => tutte.reduce((s, x) => s + x[k], 0);
const tipi = Object.keys(tutte[0].golTipo), golTot = S('gol');
const sintesi = { partite: N, tempo: +DURATA, gol: M('gol'), tiri: M('tiri'), conversione: 100 * S('gol') / S('tiri'), inPorta: 100 * S('inPorta') / S('tiri'), parate: M('parate'),
  espulsioni: M('espulsioni'), espCentro: 100 * S('espCentro') / Math.max(1, S('espulsioni')), espFuga: 100 * S('espFuga') / Math.max(1, S('espulsioni')), superiorita: M('superiorita'), superioritaTrasformate: 100 * S('superioritaGol') / Math.max(1, S('superiorita')), rigori: M('rigori'), rigoriSegnati: 100 * S('rigoriGol') / Math.max(1, S('rigori')),
  palleRubate: M('palleRubate'), falli: M('falli'), intercetti: M('intercetti'), tiriLontani: M('tiriLontani'), golLontani: M('golLontani'), tiriSoli: M('tiriSoli'), golCostruiti: 100 * S('golCostruiti') / Math.max(1, S('gol')), passaggiGol: S('passaggiGol') / Math.max(1, S('gol')), timeout: M('timeout'),
  golTipo: Object.fromEntries(tipi.map(t => [t, 100 * tutte.reduce((s, x) => s + x.golTipo[t], 0) / Math.max(1, golTot)])),
  vittorie: [0, 1].map(i => partite.filter(p => p.squadre[i].gol > p.squadre[1 - i].gol).length), nomi: partite[0].squadre.map(s => s.nome),
  golPerSquadra: [0, 1].map(i => partite.reduce((s, p) => s + p.squadre[i].gol, 0) / N), espulsioniPerSquadra: [0, 1].map(i => partite.reduce((s, p) => s + p.squadre[i].espulsioni, 0) / N),
  // v0.89: tiri, tiri in gol e parate subite per squadra (per lo scarto tra le due squadre)
  tiriPerSquadra: [0, 1].map(i => partite.reduce((s, p) => s + p.squadre[i].tiri, 0) / N),
  conversionePerSquadra: [0, 1].map(i => 100 * partite.reduce((s, p) => s + p.squadre[i].gol, 0) / Math.max(1, partite.reduce((s, p) => s + p.squadre[i].tiri, 0))),
  specchioPerSquadra: [0, 1].map(i => 100 * partite.reduce((s, p) => s + p.squadre[i].inPorta, 0) / Math.max(1, partite.reduce((s, p) => s + p.squadre[i].tiri, 0))) };
const r1 = x => x.toFixed(1);
console.log(`\nMedie per squadra a partita (${N} partite, tempi da ${DURATA / 60} minuti) — ${sintesi.nomi.join(' contro ')}: vittorie ${sintesi.vittorie.join(' - ')}`);
console.log(`  gol ${r1(sintesi.gol)} · tiri ${r1(sintesi.tiri)} · tiri in gol ${r1(sintesi.conversione)}% · tiri nello specchio ${r1(sintesi.inPorta)}% · parate ${r1(sintesi.parate)}`);
console.log('  per squadra: ' + [0, 1].map(i => `${sintesi.nomi[i]} gol ${r1(sintesi.golPerSquadra[i])}, tiri ${r1(sintesi.tiriPerSquadra[i])}, in gol ${r1(sintesi.conversionePerSquadra[i])}%, nello specchio ${r1(sintesi.specchioPerSquadra[i])}%`).join(' · '));
console.log(`  espulsioni ${r1(sintesi.espulsioni)} · superiorità trasformate ${r1(sintesi.superioritaTrasformate)}% · rigori ${r1(sintesi.rigori)} (segnati ${r1(sintesi.rigoriSegnati)}%) · palle rubate ${r1(sintesi.palleRubate)} · falli ${r1(sintesi.falli)} · time-out ${r1(sintesi.timeout)}`);
console.log(`  espulsioni per origine: lotta al centro ${r1(sintesi.espCentro)}% · fallo tattico in controfuga ${r1(sintesi.espFuga)}% · altri contrasti ${r1(100 - sintesi.espCentro - sintesi.espFuga)}%`);
// v1.06: espulsioni per motivo, a squadra a partita (interferenza sul tiro libero, fallo su chi palleggia, contrasto, lotta al centro...)
{ const m = {}; for (const x of tutte) for (const k in (x.espMotivi || {})) m[k] = (m[k] || 0) + x.espMotivi[k];
  sintesi.espMotivi = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v / tutte.length]));
  if (Object.keys(m).length) console.log('  espulsioni per motivo (a squadra a partita): ' + Object.entries(sintesi.espMotivi).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${r1(v)}`).join(' · ')); }
{ const m = {}; for (const x of tutte) for (const k in (x.rigMotivi || {})) m[k] = (m[k] || 0) + x.rigMotivi[k];
  sintesi.rigMotivi = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v / tutte.length]));
  if (Object.keys(m).length) console.log('  rigori per momento e motivo (a squadra a partita): ' + Object.entries(sintesi.rigMotivi).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${r1(v)}`).join(' · ')); }
{ const g = {}; for (const x of tutte) for (const k in x.gesti) g[k] = (g[k] || 0) + x.gesti[k]; const tt = S('tiri');
  console.log('  tiri per tipo di azione: ' + tipi.map(t => `${t} ${r1(100 * tutte.reduce((s, x) => s + x.tiriTipo[t], 0) / tt)}%`).join(' · '));
  console.log(`  tiro dopo ${r1(S('etaPossesso') / tt)} s di possesso in media · gesti: ` + Object.entries(g).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${r1(100 * v / tt)}%`).join(' · ')); }
console.log(`  intercetti ${r1(sintesi.intercetti)} · tiri da oltre 8 m ${r1(sintesi.tiriLontani)} (gol ${r1(sintesi.golLontani)}) · tiri senza difensori davanti ${r1(sintesi.tiriSoli)} · gol dopo 2+ passaggi o un cambio di lato ${r1(sintesi.golCostruiti)}% (in media ${r1(sintesi.passaggiGol)} passaggi)`);
console.log('  gol per tipo: ' + tipi.map(t => `${t} ${r1(sintesi.golTipo[t])}%`).join(' · '));
{ // esiti delle azioni per tipo (v0.45): confronto con Mondiali 2009 (Lupo, Condello, Tessitore 2012) ed Euro League (Lupo et al. 2012)
  const ES = ['gol', 'tiro', 'persa', 'falloAttacco', 'espulsione', 'rigore', 'tempo'], NOMI = { gol: 'gol', tiro: 'tiro sbagliato', persa: 'palla persa', falloAttacco: 'fallo in attacco', espulsione: 'espulsione procurata', rigore: 'rigore', tempo: 'tempo scaduto' };
  sintesi.azioni = {};
  let totAz = 0; for (const tipo of ['parita', 'controfuga', 'superiorita']) totAz += tutte.reduce((s, x) => s + x.azioni[tipo].n, 0);
  sintesi.azioniTotali = totAz / tutte.length;
  console.log(`  azioni per squadra a partita: ${r1(totAz / tutte.length)} (Euro League circa 50: 37 parità, 2 controfughe, 11 superiorità)`);
  for (const tipo of ['parita', 'controfuga', 'superiorita']) {
    const n = tutte.reduce((s, x) => s + x.azioni[tipo].n, 0), d = tutte.reduce((s, x) => s + x.azioni[tipo].durata, 0);
    const pc = Object.fromEntries(ES.map(e => [e, 100 * tutte.reduce((s, x) => s + x.azioni[tipo][e], 0) / Math.max(1, n)]));
    sintesi.azioni[tipo] = { perPartita: n / tutte.length, quota: 100 * n / Math.max(1, totAz), durata: d / Math.max(1, n), ...pc };
    const dEs = Object.fromEntries(ES.map(e => [e, tutte.reduce((s, x) => s + (x.azioni[tipo].durate?.[e] || 0), 0) / Math.max(1, tutte.reduce((s, x) => s + x.azioni[tipo][e], 0))]));
    console.log(`  ${tipo}: ${r1(n / tutte.length)} a partita (${r1(100 * n / Math.max(1, totAz))}%), durata media ${r1(d / Math.max(1, n))} s · ` + ES.map(e => `${NOMI[e]} ${r1(pc[e])}% (${r1(dEs[e])} s)`).join(' · '));
  }
  { const D = [0, 1, 2, 3].map(i => tutte.reduce((s, x) => s + (x.difesa ? x.difesa[i] : 0), 0)), tot = D.reduce((a, b) => a + b, 0) || 1;
    sintesi.difese = D.map(x => 100 * x / tot);
    console.log(`  difese in parità (tempo): ` + ['a uomo', 'zona', 'pressing', 'zona a M'].map((n, i) => `${n} ${r1(100 * D[i] / tot)}%`).join(' · ') + ' (Mondiali 2009: pressing 40-60%, zone 30-65%, zona M 6-9%)'); }
  console.log('  riferimento parità Mondiali 2009: gol 6-19% · tiro sbagliato ~32% · palla persa ~20% · fallo in attacco ~15% · espulsione ~22% · rigore ~2% · durata ~21 s');
}
if (errori.length) console.log('ERRORI nella pagina:\n  ' + [...new Set(errori)].slice(0, 10).join('\n  '));
sintesi.pallaSola = Math.max(...partite.map(p => p.pallaSola)); sintesi.pallaVagante = Math.max(...partite.map(p => p.pallaVagante));
sintesi.manoPassaggio = partite.reduce((s, p) => s + p.mano, 0) / Math.max(1, partite.reduce((s, p) => s + p.nMano, 0));
console.log(`  palla in mano prima del passaggio ${sintesi.manoPassaggio.toFixed(2)} s (giocatori di movimento, a gioco in corso; finale olimpica 0,6-1 s)`);
console.log(`  palla vagante: al massimo ${r1(sintesi.pallaSola)} s ferma senza che nessuno ci vada (limite 2 s) · al massimo ${r1(sintesi.pallaVagante)} s prima che qualcuno la prenda`);
const salva = arg('salva', ''); if (salva) fs.writeFileSync(salva, JSON.stringify(sintesi, null, 1));
process.exit(errori.length || partite.some(p => !p.finita) || sintesi.pallaSola > 2 ? 1 : 0);
