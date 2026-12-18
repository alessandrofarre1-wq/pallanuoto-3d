// SONDA DEGLI SCHEMI IN PARITÀ (v1.28): partite computer contro computer (come `npm run bilancio`, stesso caso bloccato) e, per ogni
// possesso in parità, quali schemi partono (entrate A, B, C, mezze entrate D, uscita del centro U, taglio dell'ala T, blocchi) e come
// finisce il possesso (gol, tiro). Serve a vedere se uno schema rende più degli altri.
// Uso: node strumenti/sonda-schemi-parita.mjs --dist=cartella [--partite=8] [--paralleli=3] [--salva=file.json]
import { chromium } from 'playwright';
import { preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const N = +arg('partite', 8), PAR = Math.max(1, +arg('paralleli', 3)), DIST = arg('dist', 'dist');
const server = await preview({ root: ROOT, logLevel: 'warn', build: { outDir: path.resolve(ROOT, DIST) }, preview: { port: 0, host: '127.0.0.1' } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const risultati = [];
let prossima = 0;
async function gioca(n) {
  const pg = await browser.newPage();
  await pg.addInitScript(seed => {
    let a = seed; window.__rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    performance.now = () => 0; window.__frame = 0;
    window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
    window.__step = k => { for (let i = 0; i < k; i++) { window.__frame++; window.__raf(window.__frame * 1000 / 60); } };
  }, n * 7919);
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 60000, polling: 100 });
  const r = await pg.evaluate(() => {
    const H = window.__pallanuoto; H.renderer.render = () => {}; H.senzaCorpi = true; H.senzaDisegno = true;
    H.scegliSquadre('ITA', 'HUN'); H.game.autoplay = true; for (const t of H.teams) t.human = false;
    H.imposta('len', '480'); document.getElementById('goBtn').click();
    const G = H.game, B = H.ball, possessi = [];
    let cur = null;
    const chiudi = () => { if (!cur) return; const t = cur.t; cur.gol = t.score > cur.punti; delete cur.t; possessi.push(cur); cur = null; };
    for (let f = 0; f < 60 * 60 * 90 && G.state !== 'over'; f++) {
      window.__step(1);
      const t = G.possTeam; if (!t) continue;
      if (!cur || cur.t !== t || cur.possT !== G.possT) {
        chiudi();
        const o = H.teams.find(x => x !== t);
        cur = { t, possT: G.possT, punti: t.score, pari: true, pressing: o.defPlay === 2, schemi: [], tiro: false, visti: new Set(), ruoli: new Map(), tiratore: null, metri: null, marcatore: null, t0: null, dopo: null };
      }
      const o = H.teams.find(x => x !== t);
      if (t.players.some(p => p.excluded) || o.players.some(p => p.excluded)) cur.pari = false;
      const a = t.entrataAzione, bl = t.blocco;
      if (a && !cur.visti.has(a)) { cur.visti.add(a); cur.schemi.push(a.tipo); cur.t0 = G.time; cur.ruoli.set(a.entrante, 'entrante ' + a.tipo); if (a.uscente) cur.ruoli.set(a.uscente, 'uscente ' + a.tipo); }
      if (bl && !cur.visti.has(bl)) { cur.visti.add(bl); cur.schemi.push('blocco'); }
      if (B.state === 'flight' && B.kind === 'shot' && B.shooter?.team === t && !cur.tiro) {
        const p = B.shooter, gx = t.dir * 12.5, dif = o.players.filter(d => !d.isGK && !d.excluded).map(d => Math.hypot(d.x - p.x, d.z - p.z));
        cur.tiro = true; cur.tiratore = cur.ruoli.get(p) || 'altro'; cur.metri = +Math.hypot(gx - p.x, p.z).toFixed(1); cur.marcatore = +Math.min(...dif).toFixed(1); cur.dopo = cur.t0 == null ? null : +(G.time - cur.t0).toFixed(1);
      }
    }
    chiudi();
    return possessi.map(p => ({ pari: p.pari, pressing: p.pressing, schemi: p.schemi, gol: p.gol, tiro: p.tiro, tiratore: p.tiratore, metri: p.metri, marcatore: p.marcatore, dopo: p.dopo }));
  });
  await pg.close();
  risultati.push(...r);
  console.log(`  partita ${n}: ${r.length} possessi`);
}
await Promise.all(Array.from({ length: PAR }, async () => { for (let i = prossima++; i < N; i = prossima++) await gioca(i + 1); }));
await browser.close(); await new Promise(r => server.httpServer.close(r));
const pari = risultati.filter(p => p.pari), riga = (nome, l) => `${nome.padEnd(34)} ${String(l.length).padStart(5)}   gol ${(100 * l.filter(p => p.gol).length / Math.max(1, l.length)).toFixed(1).padStart(5)}%   tiro ${(100 * l.filter(p => p.tiro).length / Math.max(1, l.length)).toFixed(1).padStart(5)}%`;
console.log(`\n${N} partite, ${risultati.length} possessi, ${pari.length} in parità (possessi, gol nel possesso, almeno un tiro)`);
console.log(riga('parità, tutti', pari));
console.log(riga('parità contro il pressing', pari.filter(p => p.pressing)));
console.log(riga('parità contro la zona', pari.filter(p => !p.pressing)));
console.log(riga('parità senza schemi', pari.filter(p => !p.schemi.length)));
for (const s of ['A', 'B', 'C', 'D', 'U', 'T', 'blocco']) console.log(riga(`parità con ${s}`, pari.filter(p => p.schemi.includes(s))));
for (const s of ['U', 'T']) {
  const l = pari.filter(p => p.schemi.includes(s) && p.tiro), per = {};
  for (const p of l) { const k = p.tiratore.startsWith('entrante') ? 'entrante' : p.tiratore.startsWith('uscente') ? 'uscente' : 'altro'; (per[k] ??= []).push(p); }
  for (const [k, v] of Object.entries(per)) console.log(`  ${s}: primo tiro di ${k.padEnd(9)} ${v.length}, gol ${v.filter(p => p.gol).length}, a ${(v.reduce((a, p) => a + p.metri, 0) / v.length).toFixed(1)} m dalla porta, difensore più vicino a ${(v.reduce((a, p) => a + p.marcatore, 0) / v.length).toFixed(1)} m, ${v.filter(p => p.dopo != null && p.dopo < 4).length} entro 4 s dall'avvio dello schema`);
}
{ // primo tiro dei possessi in parità per distanza dalla porta: quanto rende un tiro da vicino in generale
  const l = pari.filter(p => p.tiro);
  for (const [da, a] of [[0, 3.5], [3.5, 5], [5, 7], [7, 99]]) {
    const v = l.filter(p => p.metri >= da && p.metri < a), s = v.filter(p => p.schemi.some(x => x === 'U' || x === 'T'));
    console.log(`  primo tiro da ${da}-${a === 99 ? '…' : a} m: ${String(v.length).padStart(4)}, gol ${(100 * v.filter(p => p.gol).length / Math.max(1, v.length)).toFixed(0)}% (di cui con U o T ${s.length}, gol ${(100 * s.filter(p => p.gol).length / Math.max(1, s.length)).toFixed(0)}%)`);
  }
}
const salva = arg('salva', ''); if (salva) fs.writeFileSync(salva, JSON.stringify(risultati) + '\n');
