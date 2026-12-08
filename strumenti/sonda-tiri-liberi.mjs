// Sonda dei tiri liberi e delle finte (v1.13, spunti di Ale F, G e A).
// F: «un giocatore che ha subito fallo da espulsione può tirare in porta anche dentro i due metri e fare gol».
// G: «vedo pochi "alza e tira" dai 5 metri se il giocatore ha subito fallo semplice».
// A (8/12): «secondo me il tiro fintato è più frequente, a volte capita che si finta e poi si passa la palla anziché tirare».
// In partite computer contro computer (ITA–HUN, tempi da 8 minuti) segue chi ha la palla dopo ogni fischio a favore:
// - espulsione o fallo semplice, distanza dalla porta (entro 2 m, 2-6 m, oltre 6 m), primo gesto di chi batte (tiro, palombella,
//   passaggio, altro), quanto dopo il fischio e se il tiro diretto è gol; «vietati» = tiri diretti dentro i 6 m (devono essere 0);
// - le finte: quante a squadra a partita, quante dentro la carica, come finisce ogni serie di finte (tiro, passaggio, altro) e
//   quanti tiri del computer arrivano dopo almeno una finta nello stesso possesso.
// Uso: node strumenti/sonda-tiri-liberi.mjs [--dist=dist] [--porta=4691] [--partite=4] [--paralleli=2] [--seme=33]
import { chromium } from 'playwright';
import { preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = k => process.argv.find(x => x.startsWith('--' + k + '='))?.slice(k.length + 3);
const dist = arg('dist') || 'dist', porta = +(arg('porta') || 4691), partite = +(arg('partite') || 4), paralleli = +(arg('paralleli') || 2);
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
    const riprese = [], finte = [], tiri = [];
    const dGoal = p => Math.hypot(12.5 * p.team.dir - p.x, p.z);
    const zona = d => d < 2 ? 'entro 2 m' : d < 6 ? '2-6 m' : 'oltre 6 m';
    const espulsi = new Set(), ftPrima = new Map(), ultimoAtto = new Map();
    let aperta = null, serie = null, rev = B.revisioneTiro, attesaGol = [];
    // v1.13: le condizioni dell'alza e tira (ia.js alzaETira, ALZA_TIRA): distanza 6-9,5 m, porta di fronte, linea di tiro libera
    const linea = (p, rad) => { const gx = 12.5 * p.team.dir, dx = gx - p.x, dz = -p.z, L2 = dx * dx + dz * dz || 1;
      for (const o of H.teams.find(t => t !== p.team).players) { if (o.excluded || o.isGK) continue;
        const u = ((o.x - p.x) * dx + (o.z - p.z) * dz) / L2; if (u < 0.05 || u > 0.95) continue;
        if (Math.hypot(o.x - (p.x + u * dx), o.z - (p.z + u * dz)) < rad) return false; } return true; };
    const apri = (tipo, h) => { if (aperta && aperta.h === h) return; aperta = { h, t0: g.time, r: { tipo, d: +dGoal(h).toFixed(2), zona: zona(dGoal(h)), ft: !!h.freeThrow, esito: null, tempo: null, gol: false, finta: false } }; riprese.push(aperta.r); };
    for (let i = 0; i < 60 * 60 * 40 && g.state !== 'over'; i++) {
      window.__passo();
      // gol dei tiri diretti dopo un fischio (entro 3 s dal tiro)
      attesaGol = attesaGol.filter(a => { if (a.t.score > a.s) { a.r.gol = true; return false; } return g.time - a.t0 < 3; });
      if (B.state === 'flight' && B.revisioneTiro !== rev) { rev = B.revisioneTiro;
        if (B.kind === 'shot' && B.shooter && !B.shooter.isGK) { const fintato = (B.shooter.fakeCount || 0) > 0; tiri.push({ fintato, carica: fintato && !!B.shooter.tiroConFintaCarica }); } }
      const h = B.state === 'held' ? B.holder : null;
      // nuove espulsioni: chi ha la palla della squadra che subisce il fallo batte
      for (const p of H.allPlayers) {
        if (p.excluded && !espulsi.has(p)) { espulsi.add(p); if (h && h.team !== p.team && !g.penalty && !h.isGK) apri('espulsione', h); }
        else if (!p.excluded) espulsi.delete(p);
      }
      // fallo semplice: il segno del tiro libero compare su chi ha la palla
      for (const p of H.allPlayers) { const ft = !!p.freeThrow; if (ft && !ftPrima.get(p) && h === p && !p.isGK && !g.penalty && !(aperta && aperta.h === p)) apri('fallo', p); ftPrima.set(p, ft); }
      // la ripresa finisce al primo gesto di chi batte (o se perde la palla)
      if (aperta) {
        const a = aperta, q = a.h;
        // condizioni dell'alza e tira lette quando riparte il gioco (nel fischio chi ha fatto fallo si allontana)
        if (a.r.angolo === undefined && g.state === 'play') Object.assign(a.r, { dRipresa: +dGoal(q).toFixed(2),
          angolo: Math.abs(12.5 * q.team.dir - q.x) / Math.max(0.1, dGoal(q)) >= 0.55, linea: linea(q, 0.55), lineaStretta: linea(q, 0.35),
          fuori6: Math.abs(12.5 * q.team.dir - q.x) >= 6 });
        if (a.h.act?.kind === 'fake') a.r.finta = true;
        if (B.holder !== a.h || B.state !== 'held') {
          if (B.state === 'flight' && B.shooter === a.h) { a.r.esito = B.kind; if (B.kind === 'shot' || B.kind === 'lob') attesaGol.push({ r: a.r, t: a.h.team, s: a.h.team.score, t0: g.time }); }
          else a.r.esito = a.h.controfallo ? 'controfallo' : 'altro';
          a.r.tempo = +(g.time - a.t0).toFixed(2); aperta = null;
        }
      }
      // finte: una serie finisce al primo gesto che non è una finta o quando la palla cambia mano
      if (serie && (B.holder !== serie.h || g.state !== 'play')) { serie.r.esito = B.state === 'flight' && B.shooter === serie.h ? B.kind : 'altro'; serie = null; }
      if (!h || h.isGK) continue;
      const at = h.act;
      if (at && at !== ultimoAtto.get(h)) {
        ultimoAtto.set(h, at);
        if (at.kind === 'fake') {
          h.tiroConFintaCarica = !!at.combo;
          if (!serie || serie.h !== h) { serie = { h, r: { d: +dGoal(h).toFixed(1), combo: !!at.combo, n: 0, esito: null } }; finte.push(serie.r); }
          serie.r.n++; if (at.combo) serie.r.combo = true;
        } else if (serie && serie.h === h) { serie.r.esito = at.kind === 'pass' ? 'pass' : 'tiro'; serie = null; }
      }
    }
    return { riprese, finte, tiri, gol: H.teams.map(t => t.score) };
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
const n = partite * 2, pc = (a, b) => b ? `${(100 * a / b).toFixed(0)}%` : '-';
console.log(`\n${partite} partite (${risultati.map(r => r.gol.join('-')).join(', ')})\n`);
const riprese = risultati.flatMap(r => r.riprese);
for (const tipo of ['espulsione', 'fallo']) {
  console.log(tipo === 'espulsione' ? 'Dopo un\'espulsione (chi ha la palla):' : 'Dopo un fallo semplice (tiro libero):');
  for (const z of ['entro 2 m', '2-6 m', 'oltre 6 m']) {
    const a = riprese.filter(r => r.tipo === tipo && r.zona === z); if (!a.length) { console.log(`  ${z.padEnd(10)}  nessuno`); continue; }
    const tiro = a.filter(r => r.esito === 'shot' || r.esito === 'lob'), pass = a.filter(r => r.esito === 'pass');
    const gol = tiro.filter(r => r.gol).length, cf = a.filter(r => r.esito === 'controfallo').length;
    const tm = tiro.length ? (tiro.reduce((s, r) => s + (r.tempo || 0), 0) / tiro.length).toFixed(2) : '-';
    console.log(`  ${z.padEnd(10)}  ${String(a.length).padStart(4)}  tiro diretto ${String(tiro.length).padStart(3)} (${pc(tiro.length, a.length)}, gol ${gol}, dopo ${tm} s)` +
      `  passaggio ${pc(pass.length, a.length)}  controfallo ${cf}  altro ${pc(a.length - tiro.length - pass.length - cf, a.length)}  segno del tiro libero ${pc(a.filter(r => r.ft).length, a.length)}`);
  }
}
{ const a = riprese.filter(r => r.tipo === 'fallo' && r.d >= 6 && r.d <= 9.5), ang = a.filter(r => r.angolo && r.fuori6), lin = ang.filter(r => r.linea);
  console.log(`\nAlza e tira (fallo semplice tra 6 e 9,5 m): ${a.length}; porta di fronte e oltre la linea dei 6 m ${ang.length}; con la linea libera ${lin.length}` +
    ` (con 0,35 m: ${ang.filter(r => r.lineaStretta).length}); tiri diretti ${a.filter(r => r.esito === 'shot' || r.esito === 'lob').length}`); }
const vietati = riprese.filter(r => r.d < 6 && (r.esito === 'shot' || r.esito === 'lob'));
console.log(`\nTiri diretti dentro i 6 m dopo un fischio (devono essere 0): ${vietati.length}` + (vietati.length ? ` (${vietati.filter(r => r.gol).length} gol)` : ''));
const finte = risultati.flatMap(r => r.finte), tiri = risultati.flatMap(r => r.tiri);
const fs = finte.filter(f => f.esito);
console.log(`\nFinte: ${(finte.reduce((s, f) => s + f.n, 0) / n).toFixed(1)} a squadra a partita in ${(finte.length / n).toFixed(1)} serie; nella carica ${finte.filter(f => f.combo).length} serie`);
for (const [nome, sel] of [['tutte', () => true], ['nella carica', f => f.combo], ['separate', f => !f.combo], ['separate 5-9 m', f => !f.combo && f.d >= 5 && f.d < 9]]) {
  const a = fs.filter(sel); if (!a.length) continue;
  const tiro = a.filter(f => f.esito === 'tiro' || f.esito === 'shot' || f.esito === 'lob').length, pass = a.filter(f => f.esito === 'pass').length;
  console.log(`  ${nome.padEnd(15)} ${String(a.length).padStart(4)} serie: tiro ${pc(tiro, a.length)}, passaggio ${pc(pass, a.length)}, altro ${pc(a.length - tiro - pass, a.length)}`);
}
console.log(`Tiri del computer: ${tiri.length}; dopo almeno una finta nello stesso possesso ${pc(tiri.filter(t => t.fintato).length, tiri.length)}, con la finta nella carica ${pc(tiri.filter(t => t.carica).length, tiri.length)}`);
