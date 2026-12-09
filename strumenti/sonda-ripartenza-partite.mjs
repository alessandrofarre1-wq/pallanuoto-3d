// Sonda delle ripartenze in partite intere (v1.14, spunto K di Ale dell'8/12: «in ripartenza i giocatori dovrebbero seguire gli
// schemi di apertura e dovrebbero essere meno di intralcio tra di loro»; punto 08: 2 contro 1 e 3 contro 2 sul vantaggio vicino).
// In partite computer contro computer (ITA–HUN, tempi da 8 minuti) segue ogni ripartenza (cambio di possesso con la palla a più di
// 13 m dalla porta da attaccare, `t.contro`) finché la palla arriva ai 6 m, si perde o passano 12 s; ogni 0,25 s conta:
// - quale apertura (base, apertura del 2) e se resta attiva o cade (taglio di un compagno, espulsi, cambio volante);
// - le coppie di compagni a meno di 2 m, chi sta a meno di 2 m da chi porta palla, chi gli nuota davanti nella sua corsia;
// - gli incroci: due compagni che si scambiano il lato passando a meno di 2 m l'uno dall'altro;
// - chi arriva al suo posto d'apertura (p.target) e quanto ci mette;
// poi, quando la palla supera i 7 m, attaccanti e difensori entro 7 m dalla porta (2 contro 1, 3 contro 2, ...) e come finisce
// (tiro, gol, espulsione, palla persa, attacco schierato); alla fine della transizione dove sta ognuno rispetto ai posti indicati da
// Ale il 9/12 (1, 6 e 5 ai 2 metri, 2 e 4 a 5-5,5 m, 3 a 6-7 m dalla porta).
// Uso: node strumenti/sonda-ripartenza-partite.mjs [--dist=dist] [--porta=4693] [--partite=4] [--paralleli=2] [--seme=33]
//      [--salva=file.json] [--confronta=file.json]
import { chromium } from 'playwright';
import { preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = k => process.argv.find(x => x.startsWith('--' + k + '='))?.slice(k.length + 3);
const dist = arg('dist') || 'dist', porta = +(arg('porta') || 4693), partite = +(arg('partite') || 4), paralleli = +(arg('paralleli') || 2);
const seme0 = +(arg('seme') || 33);
const server = await preview({ root, logLevel: 'warn', build: { outDir: dist }, preview: { port: porta, host: '127.0.0.1', strictPort: true } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function partita(k) {
  const pg = await browser.newPage({ viewport: { width: 844, height: 390 } });
  await pg.addInitScript(seme => {
    let s = seme; window.__rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
    window.__passo = () => { now += 1000 / 60; window.__raf(now); };
  }, seme0 + k * 7);
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 120000, polling: 100 });
  const r = await pg.evaluate(() => {
    const H = window.__pallanuoto, B = H.ball, g = H.game;
    H.scegliSquadre('ITA', 'HUN'); H.imposta('len', '480'); document.getElementById('goBtn').click();
    g.autoplay = true; for (const t of H.teams) t.human = false; H.renderer.render = () => {};
    const gx = t => 12.5 * t.dir, avv = t => H.teams.find(q => q !== t);
    const campo = t => t.players.filter(p => !p.isGK && !p.excluded && !p.uscendo && !p.inPanchina);
    const dG = (p, t) => Math.hypot(gx(t) - p.x, p.z);
    const NUM = [null, 6, 1, 5, 2, 4, 3], num = (t, p) => NUM[t.occupantiAttacco?.indexOf(p)] ?? 0;      // numero del posto (schemi.js)
    const ripartenze = [];
    let cur = null, ultimoContro = [null, null], campione = 0;
    // v1.16 (Ale 9/12): alla fine della transizione del gioco (`t.contro` che si chiude con la palla ancora alla squadra; la sonda smette
    // di contare ai 6 m o dopo 12 s, la transizione può durare di più) dove sta ognuno: numero del posto, distanza dalla linea di porta,
    // lato e palla; `fineMotivo` (ia.js contropiede) dice perché è finita
    const FINE_POSTI = ['6 m', '12 s', '5,5 m', 'tempo', 'finita'], attese = [];
    const foto = (t, c, r) => { r.finePosti = campo(t).map(p => [num(t, p), +Math.abs(gx(t) - p.x).toFixed(2), +(p.z * t.dir).toFixed(2), B.holder === p ? 1 : 0]); r.fineMotivo = c.fineMotivo || '?'; };
    const chiudi = motivo => { if (!cur) return; cur.r.fine = motivo;
      if (FINE_POSTI.includes(motivo) && g.possTeam === cur.t) { if (cur.t.contro === cur.c) attese.push({ t: cur.t, c: cur.c, r: cur.r }); else foto(cur.t, cur.c, cur.r); } cur.r.durata = +(g.time - cur.t0).toFixed(2); cur.attesa = cur.r.vicino ? cur : null; finali.push(cur); cur = null; };
    const finali = [];
    for (let i = 0; i < 60 * 60 * 40 && g.state !== 'over'; i++) {
      window.__passo();
      // esito delle ripartenze arrivate vicino alla porta: primo tiro, espulsione o palla persa entro 8 s
      for (const f of finali) { if (!f.attesa) continue; const v = f.r.vicino, t = f.t;
        if (v.esito) { f.attesa = null; continue; }
        if (t.score > f.score) { v.esito = 'gol'; continue; }
        if (B.state === 'flight' && B.shooter?.team === t && (B.kind === 'shot' || B.kind === 'lob')) { v.tiro = true; v.tiroT = +(g.time - v.t).toFixed(2); }
        if (avv(t).players.some(p => p.excluded && !f.espulsiPrima.has(p))) { v.esito = v.tiro ? 'tiro' : 'espulsione'; continue; }
        if (g.possTeam !== t && g.state === 'play') { v.esito = v.tiro ? 'tiro' : 'persa'; continue; }
        if (g.time - v.t > 8) v.esito = v.tiro ? 'tiro' : 'schierata';
      }
      for (let k = attese.length - 1; k >= 0; k--) { const a = attese[k];
        if (g.possTeam !== a.t || g.state !== 'play' && g.state !== 'stop') attese.splice(k, 1);
        else if (a.t.contro !== a.c && g.state === 'play') { foto(a.t, a.c, a.r); attese.splice(k, 1); } }
      if (g.state !== 'play') { if (cur && g.state !== 'stop') chiudi('gioco fermo'); continue; }
      // una nuova ripartenza: t.contro appena creato
      for (const t of H.teams) {
        const c = t.contro;
        if (c && c !== ultoContro(t)) { ultimoContro[H.teams.indexOf(t)] = c; if (cur) chiudi('nuova');
          const h = B.holder && B.holder.team === t ? B.holder : null;
          cur = { t, c, t0: g.time, score: t.score, prev: null, arrivati: new Map(), espulsiPrima: new Set(avv(t).players.filter(p => p.excluded)),
            r: { portiere: !!h?.isGK, dPalla: +Math.abs(gx(t) - B.x).toFixed(1), campioni: 0, coppie: 0, coppiePortatore: 0, davantiPortatore: 0,
              incroci: 0, schema: 0, taglio: 0, espulsi: 0, uscendo: 0, arrivati: 0, posti: 0, tempoArrivo: [], vicino: null, fine: null, passaggi: 0, indietro: 0, tipi: {} } };
          cur.r.schemaNome = c.schema; cur.rev = B.revisioneTiro;
        }
      }
      if (!cur) continue;
      const t = cur.t, c = cur.c;
      if (g.possTeam !== t) { chiudi('persa'); continue; }
      if (t.contro !== c) { chiudi(g.time >= c.fino - 0.02 ? 'tempo' : Math.abs(gx(t) - B.x) < 5.6 ? '5,5 m' : 'finita'); continue; }
      const dB = Math.abs(gx(t) - B.x);
      // vicino alla porta: la palla supera i 7 m (distanza dalla linea di porta)
      if (!cur.r.vicino && dB < 7) {
        const a = campo(t).filter(p => dG(p, t) < 7).length, d = campo(avv(t)).filter(p => dG(p, t) < 7).length;
        cur.r.vicino = { t: g.time, att: a, dif: d, dopo: +(g.time - cur.t0).toFixed(2), esito: null, tiro: false,
          linea: Object.fromEntries(campo(t).map(p => [num(t, p), +Math.abs(gx(t) - p.x).toFixed(1)])) };
      }
      if (g.time - cur.t0 > 12 || dB < 6) { chiudi(dB < 6 ? '6 m' : '12 s'); continue; }
      if (g.time < campione) continue; campione = g.time + 0.25;
      const r = cur.r, gioc = campo(t), h = B.holder && B.holder.team === t ? B.holder : null;
      r.campioni++;
      // lo schema d'apertura comanda i posti solo senza espulsi, senza chi esce per il cambio e senza tagli (ia.js contropiedeTarget, attackTarget)
      const taglio = t.players.some(q => q.cut), usc = t.players.some(q => q.uscendo), esp = t.players.some(q => q.excluded);
      if (c.schema && !taglio && !usc && !esp) r.schema++;
      if (taglio) r.taglio++;
      if (t.players.some(q => q.excluded) || avv(t).players.some(q => q.excluded)) r.espulsi++;
      if (usc) r.uscendo++;
      // passaggi durante il viaggio: chi passa è a più di 10 m dalla porta (poi comincia la costruzione dell'attacco)
      if (B.state === 'flight' && B.revisioneTiro !== cur.rev && B.kind === 'pass') { cur.rev = B.revisioneTiro;
        if (B.shooter && (B.shooter.isGK || Math.abs(gx(t) - B.shooter.x) > 10)) { r.passaggi++;
          if (B.target && !B.shooter.isGK && Math.abs(gx(t) - B.target.x) > Math.abs(gx(t) - B.shooter.x) + 1) r.indietro++; } }
      // coppie vicine e chi ingombra chi porta palla (solo lontano dalla porta, dove si viaggia)
      for (let a = 0; a < gioc.length; a++) for (let b = a + 1; b < gioc.length; b++) {
        const p = gioc[a], q = gioc[b]; if (Math.hypot(p.x - q.x, p.z - q.z) >= 2) continue;
        if (Math.abs(gx(t) - p.x) < 7 && Math.abs(gx(t) - q.x) < 7) continue;      // ai 2 metri si sta vicini per forza
        r.coppie++; if (p === h || q === h) r.coppiePortatore++;
        const k = [p === h ? 'P' + num(t, p) : '' + num(t, p), q === h ? 'P' + num(t, q) : '' + num(t, q)].sort().join('-'); r.tipi[k] = (r.tipi[k] || 0) + 1;
      }
      if (h && !h.isGK) for (const q of gioc) { if (q === h) continue; const avanti = Math.abs(gx(t) - h.x) - Math.abs(gx(t) - q.x);
        if (avanti > 0 && avanti < 3.5 && Math.abs(q.z - h.z) < 1.6) r.davantiPortatore++; }
      // incroci: due compagni che si scambiano il lato passando vicini
      const ora = new Map(gioc.map(p => [p, { x: p.x, z: p.z }]));
      if (cur.prev) for (let a = 0; a < gioc.length; a++) for (let b = a + 1; b < gioc.length; b++) {
        const p = gioc[a], q = gioc[b], pa = cur.prev.get(p), qa = cur.prev.get(q); if (!pa || !qa) continue;
        if (Math.sign(pa.z - qa.z) !== Math.sign(p.z - q.z) && Math.abs(p.x - q.x) < 2 && Math.abs(gx(t) - p.x) > 7) r.incroci++;
      }
      cur.prev = ora;
      // arrivo al posto d'apertura (il bersaglio che il computer dà a ognuno), lontano dalla palla
      for (const p of gioc) { if (p === h || !p.target || cur.arrivati.has(p)) continue;
        if (Math.hypot(p.target.x - p.x, p.target.z - p.z) < 1.2) { cur.arrivati.set(p, g.time - cur.t0); r.tempoArrivo.push(+(g.time - cur.t0).toFixed(2)); } }
      r.arrivati = cur.arrivati.size; r.posti = gioc.length - (h && !h.isGK ? 1 : 0);
    }
    chiudi('fine');
    return { ripartenze: finali.map(f => f.r), gol: H.teams.map(t => t.score) };
    function ultoContro(t) { return ultimoContro[H.teams.indexOf(t)]; }
  });
  await pg.close();
  return r;
}
const risultati = [];
for (let k = 0; k < partite; k += paralleli) {
  const blocco = await Promise.all(Array.from({ length: Math.min(paralleli, partite - k) }, (_, j) => partita(k + j)));
  risultati.push(...blocco);
  console.log(`  partite giocate: ${risultati.length}/${partite}`);
}
await browser.close(); await new Promise(r => server.httpServer.close(r));
const pc = (a, b) => b ? `${(100 * a / b).toFixed(0)}%` : '-', med = a => a.length ? (a.reduce((s, x) => s + x, 0) / a.length).toFixed(2) : '-';
const R = risultati.flatMap(r => r.ripartenze);
const somma = (a, k) => a.reduce((s, r) => s + r[k], 0);
function riassunto(nome, a) {
  const cm = somma(a, 'campioni') || 1, v = a.filter(r => r.vicino);
  const o = { nome, n: a.length, coppie: somma(a, 'coppie') / cm, coppiePortatore: somma(a, 'coppiePortatore') / cm, davanti: somma(a, 'davantiPortatore') / cm,
    incroci: somma(a, 'incroci') / a.length, schema: somma(a, 'schema') / cm, uscendo: somma(a, 'uscendo') / cm, passaggi: somma(a, 'passaggi') / a.length, indietro: somma(a, 'indietro') / a.length, taglio: somma(a, 'taglio') / cm, espulsi: somma(a, 'espulsi') / cm,
    arrivati: somma(a, 'arrivati') / (somma(a, 'posti') || 1), tempoArrivo: +med(a.flatMap(r => r.tempoArrivo)), vicino: v.length };
  return o;
}
const gruppi = [['tutte', R], ['palla al portiere', R.filter(r => r.portiere)], ['palla a un giocatore', R.filter(r => !r.portiere)],
  ['base', R.filter(r => r.schemaNome === 'base')], ['apertura del 2', R.filter(r => r.schemaNome === 'apertura2')]];
console.log(`\n${partite} partite (${risultati.map(r => r.gol.join('-')).join(', ')}); ripartenze ${R.length} (${(R.length / partite / 2).toFixed(1)} a squadra a partita)\n`);
console.log('ogni 0,25 s, lontano dai 7 m:      coppie<2m  col portatore  davanti a lui  incroci/rip  schema seguito  cambio  taglio  espulsi  passaggi oltre 10 m (indietro)  arrivati al posto (tempo)');
const sintesi = {};
for (const [nome, a] of gruppi) { if (!a.length) continue; const s = riassunto(nome, a); sintesi[nome] = s;
  console.log(`  ${nome.padEnd(22)} ${String(a.length).padStart(4)}   ${s.coppie.toFixed(2).padStart(6)}     ${s.coppiePortatore.toFixed(2).padStart(6)}       ${s.davanti.toFixed(2).padStart(6)}      ${s.incroci.toFixed(2).padStart(5)}        ${pc(s.schema, 1).padStart(4)}          ${pc(s.uscendo, 1).padStart(4)}    ${pc(s.taglio, 1).padStart(4)}   ${pc(s.espulsi, 1).padStart(4)}     ${s.passaggi.toFixed(2)} (${(s.indietro ?? 0).toFixed(2)})     ${pc(s.arrivati, 1)} (${s.tempoArrivo} s)`); }
{ const tipi = {}; for (const r of R) for (const [k, v] of Object.entries(r.tipi)) tipi[k] = (tipi[k] || 0) + v; const tot = Object.values(tipi).reduce((a, b) => a + b, 0);
  console.log(`\ncoppie vicine per posto (P = chi porta palla): ${Object.entries(tipi).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${pc(v, tot)}`).join(', ')}`); }
for (const sc of ['base', 'apertura2']) { const a = R.filter(r => r.schemaNome === sc && r.vicino);
  const m = n => med(a.map(r => r.vicino.linea[n]).filter(x => x != null));
  console.log(`posti quando la palla passa i 7 m (${sc}): ` + [1, 6, 5, 2, 3, 4].map(n => `${n} a ${m(n)} m`).join(', ')); }
// v1.16: alla fine della transizione, ognuno nel suo posto come lo descrive Ale (1, 6 e 5 ai 2 metri; 2 e 4 a 5-5,5 m; 3 a 6-7 m),
// con un metro di tolleranza: 1, 6 e 5 entro 3,5 m, 2 e 4 tra 4 e 6,5 m, 3 tra 5 e 8 m (come tests/attacco-v091.mjs)
const IN_POSTO = { 1: d => d <= 3.5, 5: d => d <= 3.5, 6: d => d <= 3.5, 2: d => d >= 4 && d <= 6.5, 4: d => d >= 4 && d <= 6.5, 3: d => d >= 5 && d <= 8 };
const F = R.filter(r => r.finePosti && r.finePosti.length >= 5);
const fineSintesi = { n: F.length, tutti: F.filter(r => r.finePosti.every(([n, d]) => IN_POSTO[n]?.(d))).length, posti: {} };
for (const n of [1, 6, 5, 2, 4, 3]) { const a = F.flatMap(r => r.finePosti.filter(x => x[0] === n));
  fineSintesi.posti[n] = { d: +med(a.map(x => x[1])), inPosto: a.length ? a.filter(x => IN_POSTO[n](x[1])).length / a.length : 0 }; }
console.log(`
alla fine della transizione (${F.length}): tutti al posto ${pc(fineSintesi.tutti, F.length)}; ` + [1, 6, 5, 2, 4, 3].map(n => `${n} a ${fineSintesi.posti[n].d} m (${pc(fineSintesi.posti[n].inPosto, 1)})`).join(', '));
{ const m = {}; for (const r of F) m[r.fineMotivo] = (m[r.fineMotivo] || 0) + 1;
  console.log('  perché finisce (ia.js contropiede): ' + Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pc(v, F.length)}`).join(', ')); }
const fine = {}; for (const r of R) fine[r.fine] = (fine[r.fine] || 0) + 1;
console.log(`\nfine della ripartenza: ${Object.entries(fine).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pc(v, R.length)}`).join(', ')}`);
const V = R.filter(r => r.vicino && r.vicino.esito);
console.log(`\narrivate ai 7 m: ${V.length} (${pc(V.length, R.length)}), dopo ${med(V.map(r => r.vicino.dopo))} s in media`);
const sit = {};
for (const r of V) { const v = r.vicino, k = v.att > v.dif ? `${v.att} contro ${v.dif}` : v.att === v.dif ? 'parità' : 'in inferiorità';
  (sit[k] ||= []).push(v); }
const esiti = ['gol', 'tiro', 'espulsione', 'persa', 'schierata'];
console.log('  situazione (entro 7 m)    n    ' + esiti.map(e => e.padEnd(11)).join('') + 'tiro dopo');
const sitSalva = {};
for (const [k, a] of Object.entries(sit).sort((x, y) => y[1].length - x[1].length)) {
  sitSalva[k] = { n: a.length, ...Object.fromEntries(esiti.map(e => [e, a.filter(v => v.esito === e).length])) };
  console.log(`  ${k.padEnd(22)} ${String(a.length).padStart(4)}    ` + esiti.map(e => pc(a.filter(v => v.esito === e).length, a.length).padEnd(11)).join('') + `${med(a.filter(v => v.tiroT != null).map(v => v.tiroT))} s`);
}
const salva = arg('salva'), confronta = arg('confronta');
const dati = { partite, ripartenze: R.length, sintesi, fine, vicine: V.length, situazioni: sitSalva, fineSintesi };
if (salva) { fs.writeFileSync(salva, JSON.stringify(dati, null, 1)); console.log(`\nsalvato in ${salva}`); }
if (confronta) {
  const p = JSON.parse(fs.readFileSync(confronta, 'utf8'));
  console.log(`\nprima → dopo (${p.partite} → ${partite} partite): ripartenze ${p.ripartenze} → ${R.length}, arrivate ai 7 m ${p.vicine} → ${V.length}`);
  for (const k of Object.keys(sintesi)) { const a = p.sintesi[k], b = sintesi[k]; if (!a) continue;
    console.log(`  ${k.padEnd(22)} coppie ${a.coppie.toFixed(2)} → ${b.coppie.toFixed(2)}, col portatore ${a.coppiePortatore.toFixed(2)} → ${b.coppiePortatore.toFixed(2)}, davanti ${a.davanti.toFixed(2)} → ${b.davanti.toFixed(2)}, incroci ${a.incroci.toFixed(2)} → ${b.incroci.toFixed(2)}, schema seguito ${pc(a.schema, 1)} → ${pc(b.schema, 1)}, passaggi ${a.passaggi.toFixed(2)} → ${b.passaggi.toFixed(2)} (indietro ${(a.indietro ?? NaN).toFixed(2)} → ${b.indietro.toFixed(2)}), arrivati ${pc(a.arrivati, 1)} → ${pc(b.arrivati, 1)}`); }
  for (const k of new Set([...Object.keys(p.situazioni), ...Object.keys(sitSalva)])) { const a = p.situazioni[k] || { n: 0 }, b = sitSalva[k] || { n: 0 };
    const q = x => x.n ? `gol ${pc(x.gol, x.n)}, tiro ${pc((x.tiro || 0) + (x.gol || 0), x.n)}` : '-';
    console.log(`  ${k.padEnd(22)} ${a.n} → ${b.n}   ${q(a)} → ${q(b)}`); }
  if (p.fineSintesi) { const a = p.fineSintesi, b = fineSintesi;
    console.log(`  fine della transizione: tutti al posto ${pc(a.tutti, a.n)} → ${pc(b.tutti, b.n)}; ` + [1, 6, 5, 2, 4, 3].map(n => `${n} ${a.posti[n].d} → ${b.posti[n].d} m (${pc(a.posti[n].inPosto, 1)} → ${pc(b.posti[n].inPosto, 1)})`).join(', ')); }
}
