// Sonda (v1.41, taratura): perché le azioni in parità finiscono presto. Partite intere computer contro computer (ITA–HUN, tempi da
// 8 minuti, stessi semi di tests/bilancio.mjs: n × 7919). Per ogni azione in parità registra come comincia (dopo che cosa), quando
// la palla arriva entro 10 m dalla porta avversaria, quanto dura, come finisce e, se finisce con un tiro, il motivo del tiro.
// Uso: node strumenti/sonda-parita.mjs [--dist=dist] [--porta=4483] [--partite=4] [--paralleli=2] [--salva=file.json]
//      node strumenti/sonda-parita.mjs --unisci=a.json,b.json   (riassunto di più file salvati)
// Nota: il motore in Node (tests/motore-node.mjs) non basta per le partite intere, perché parate e prese usano le giunture del modello.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const opzione = k => process.argv.find(s => s.startsWith('--' + k + '='))?.slice(k.length + 3);
const media = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
const r1 = x => x.toFixed(1);

function riassunto(az, partite, totali = []) {
  const v = az.filter(a => a.tipo === 'parita');
  if (totali.length) { const m = k => r1(totali.reduce((s, x) => s + x[k], 0) / totali.length / 2);
    console.log(`per squadra a partita: gol ${m('gol')} · tiri ${m('tiri')} · espulsioni ${m('espulsioni')} · falli semplici ${totali[0].falli != null ? m('falli') : '-'} · azioni ${m('azioni')}`); }
  console.log(`azioni in parità: ${r1(v.length / partite / 2)} per squadra a partita · durata media ${r1(media(v.map(a => a.d)))} s`);
  const gruppo = (nome, chiave) => {
    const g = {};
    for (const a of v) { const k = chiave(a); (g[k] ||= []).push(a); }
    console.log(`\n${nome}:`);
    for (const [k, w] of Object.entries(g).sort((a, b) => b[1].length - a[1].length))
      console.log(`  ${k.padEnd(30)} ${String(w.length).padStart(4)} (${r1(100 * w.length / v.length).padStart(4)}%) · durata ${r1(media(w.map(a => a.d)))} s`);
  };
  gruppo('come comincia', a => a.inizio);
  gruppo('come finisce', a => a.esito);
  gruppo('tiri: motivo', a => (a.esito === 'tiro' || a.esito === 'gol') ? a.motivo || '?' : '(nessun tiro)');
  gruppo('palle perse: ultimo annuncio', a => a.esito === 'persa' ? a.motivo : '(non persa)');
  gruppo('espulsioni e falli in attacco: annuncio', a => a.annuncio ? a.esito + ': ' + a.annuncio : '(altro esito)');
  const fasce = [[0, 5], [5, 10], [10, 15], [15, 20], [20, 25], [25, 40]];
  console.log('\ndurate: ' + fasce.map(([a, b]) => `${a}-${b} s ${v.filter(x => x.d >= a && x.d < b).length}`).join(' · '));
  { const w = v.filter(a => a.x0 >= 10 && a.schierata != null);
    console.log(`fine della transizione (squadra schierata o tempo scaduto) dopo ${r1(media(w.map(a => a.schierata)))} s, poi ${r1(media(w.map(a => a.d - a.schierata)))} s d'attacco (${w.length} azioni partite lontano)`); }
  const lontane = v.filter(a => a.arrivo != null && a.x0 >= 10);
  console.log(`partite lontano: ${lontane.length} · arrivo in attacco dopo ${r1(media(lontane.map(a => a.arrivo)))} s · poi attacco ${r1(media(lontane.map(a => a.d - a.arrivo)))} s`);
  const conBoa = v.filter(a => a.boa != null);
  console.log(`palla al centroboa in ${conBoa.length} azioni su ${v.length} (${r1(100 * conBoa.length / v.length)}%) · prima volta dopo ${r1(media(conBoa.map(a => a.boa)))} s · azione finita ${r1(media(conBoa.map(a => a.d - a.boa)))} s dopo · passaggi per azione ${r1(media(v.map(a => a.passaggi || 0)))}`);
  { const tr = conBoa.filter(a => a.boaInTransizione);
    console.log(`  prima palla al centroboa ancora in transizione: ${tr.length} (dopo ${r1(media(tr.map(a => a.boa)))} s) · ad attacco schierato: ${conBoa.length - tr.length} (dopo ${r1(media(conBoa.filter(a => !a.boaInTransizione).map(a => a.boa)))} s) · passaggi prima ${r1(media(conBoa.map(a => a.boaPassaggi || 0)))}`); }
  { const e = {}; for (const a of conBoa) e[a.esito] = (e[a.esito] || 0) + 1;
    console.log('  esiti con la palla passata dal centroboa: ' + Object.entries(e).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${r1(100 * n / conBoa.length)}%`).join(' · ')); }
  for (const [nome, f] of [['prima di 10 s', a => a.d < 10], ['tra 10 e 18 s', a => a.d >= 10 && a.d < 18], ['da 18 s', a => a.d >= 18]]) {
    const w = v.filter(f), e = {};
    for (const a of w) { const k = a.esito + (a.motivo ? ' (' + a.motivo + ')' : ''); e[k] = (e[k] || 0) + 1; }
    console.log(`  finite ${nome}, ${w.length}: ` + Object.entries(e).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, n]) => `${k} ${n}`).join(' · '));
  }
}

const unisci = opzione('unisci');
if (unisci) {
  const file = unisci.split(',').map(f => JSON.parse(fs.readFileSync(f, 'utf8')));
  riassunto(file.flatMap(f => f.azioni), file.reduce((s, f) => s + f.partite, 0), file.flatMap(f => f.totali || []));
  process.exit(0);
}

const { chromium } = await import('playwright');
const { preview } = await import('vite');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = opzione('dist') || 'dist', porta = +(opzione('porta') || 4483), partite = +(opzione('partite') || 4), paralleli = +(opzione('paralleli') || 2);
const server = await preview({ root, logLevel: 'warn', build: { outDir: dist }, preview: { port: porta, host: '127.0.0.1', strictPort: true } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const tutte = [], totali = []; let prossima = 1;
async function giocatore() {
  while (prossima <= partite) {
    const n = prossima++;
    const pg = await browser.newPage({ viewport: { width: 844, height: 390 } });
    await pg.addInitScript(seme => {
      let s = seme; window.__rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      performance.now = () => 0; window.__frame = 0; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
      window.__passo = () => { window.__frame++; window.__raf(window.__frame * 1000 / 60); };
    }, n * 7919);
    await pg.goto(server.resolvedUrls.local[0]);
    await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 120000, polling: 100 });
    const r = await pg.evaluate(() => {
      // come tests/bilancio.mjs: niente disegno, stesse partite
      const H = window.__pallanuoto; H.renderer.render = () => {}; H.senzaCorpi = true; H.senzaDisegno = true;
      H.scegliSquadre('ITA', 'HUN'); H.game.autoplay = true; for (const t of H.teams) t.human = false;
      H.imposta('len', '480'); document.getElementById('goBtn').click();
      window.__logTiri = [];
      const out = []; let cur = null, rec = null, chiusaPrima = null, tiri = 0, annuncio = null, annuncioT = 0;
      for (let i = 0; i < 60 * 60 * 60 && H.game.state !== 'over'; i++) {
        window.__passo();
        { const e = H.cronaca.registro?.at(-1); if (e !== annuncio) { annuncio = e; annuncioT = H.game.time; } }
        const az = H.v046.azioneAperta();
        if (az !== cur) {
          const u = H.v046.ultimaAzioneChiusa();
          if (rec && u && u.a === cur) {
            rec.d = u.d; rec.esito = u.esito; rec.tipo = cur.tipo; rec.shot1 = H.game.shot; rec.clock1 = H.game.clock; rec.passaggi = Math.max(0, (H.game.passaggi || 0) - rec.p0);
            const t = window.__logTiri.slice(tiri).find(x => x.tipo === cur.tipo);
            if ((u.esito === 'tiro' || u.esito === 'gol') && t) rec.motivo = t.m;
            if (u.esito === 'espulsione' || u.esito === 'falloAttacco') rec.annuncio = annuncio && H.game.time - annuncioT < 1.5 ? [annuncio.testo, annuncio.dettaglio].filter(Boolean).join(' · ').slice(0, 50) : 'senza annuncio';
            if (u.esito === 'persa') rec.motivo = annuncio && H.game.time - annuncioT < 1.5 ? String(annuncio.testo || annuncio.tipo).slice(0, 40) : 'senza annuncio';
            out.push(rec); chiusaPrima = { t: cur.t, esito: u.esito };
          }
          tiri = window.__logTiri.length; cur = az;
          rec = az ? { t0: az.t0, x0: null, arrivo: null, boa: null, p0: H.game.passaggi || 0, shot0: H.game.shot, clock0: H.game.clock,
            inizio: !chiusaPrima ? 'inizio tempo' : (chiusaPrima.t === az.t ? 'stessa squadra dopo ' : 'avversari: ') + chiusaPrima.esito } : null;
        }
        if (rec && az) {
          const h = H.ball.holder;
          if (rec.schierata == null && !az.t.contro) rec.schierata = H.game.time - rec.t0;
          if (h && h.team === az.t) {
            const dx = Math.abs(az.t.dir * 12.5 - h.x);
            if (rec.x0 === null) rec.x0 = dx;
            if (rec.arrivo === null && dx < 10) rec.arrivo = H.game.time - rec.t0;
            if (rec.boa === null && h === H.prova.centroAttacco(az.t)) { rec.boa = H.game.time - rec.t0; rec.boaInTransizione = !!az.t.contro; rec.boaPassaggi = Math.max(0, (H.game.passaggi || 0) - rec.p0); }
          }
        }
      }
      const st = H.statistiche, somma = k => st.reduce((x, q) => x + (q[k] || 0), 0);
      const tot = { gol: somma('gol'), tiri: somma('tiri'), espulsioni: somma('espulsioni'), falli: somma('falli'), azioni: st.reduce((x, q) => x + q.azioni.parita.n + q.azioni.controfuga.n + q.azioni.superiorita.n, 0) };
      return { out, tot, punteggio: H.teams.map(t => t.short + ' ' + t.score).join(' - '), finita: H.game.state === 'over' };
    });
    console.error(`partita ${n}: ${r.punteggio}${r.finita ? '' : ' (NON finita)'} · ${r.out.length} azioni`);
    tutte.push(...r.out); totali.push(r.tot); await pg.close();
  }
}
await Promise.all(Array.from({ length: paralleli }, giocatore));
await browser.close(); server.httpServer.close();
const salva = opzione('salva');
if (salva) fs.writeFileSync(salva, JSON.stringify({ partite, azioni: tutte, totali }));
riassunto(tutte, partite, totali);
