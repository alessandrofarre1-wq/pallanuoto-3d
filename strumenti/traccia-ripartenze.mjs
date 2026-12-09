// Disegno dall'alto delle ripartenze (v1.14, spunto K di Ale): in una partita computer contro computer (ITA–HUN) salva le prime
// ripartenze (cambio di possesso con la palla a più di 13 m dalla porta da attaccare) come SVG: scie degli attaccanti con il numero del
// posto (1-6, P = chi porta palla), difensori in grigio, palla a puntini, un pallino ogni secondo. Serve a vedere chi intralcia chi.
// Uso: node strumenti/traccia-ripartenze.mjs [--dist=dist] [--porta=4694] [--seme=33] [--quante=12] [--cartella=tracce] [--dopo=0]
//      (--dopo = minuti di gioco da saltare prima di cominciare a registrare)
import { chromium } from 'playwright';
import { preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = k => process.argv.find(x => x.startsWith('--' + k + '='))?.slice(k.length + 3);
const dist = arg('dist') || 'dist', porta = +(arg('porta') || 4694), seme = +(arg('seme') || 33), quante = +(arg('quante') || 12);
const cartella = arg('cartella') || 'tracce', dopo = +(arg('dopo') || 0);
fs.mkdirSync(cartella, { recursive: true });
const server = await preview({ root, logLevel: 'warn', build: { outDir: dist }, preview: { port: porta, host: '127.0.0.1', strictPort: true } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await browser.newPage({ viewport: { width: 844, height: 390 } });
await pg.addInitScript(s0 => {
  let s = s0; window.__rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
  window.__passo = () => { now += 1000 / 60; window.__raf(now); };
}, seme);
await pg.goto(server.resolvedUrls.local[0]);
await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 120000, polling: 100 });
const tracce = await pg.evaluate(({ quante, dopo }) => {
  const H = window.__pallanuoto, B = H.ball, g = H.game;
  H.scegliSquadre('ITA', 'HUN'); H.imposta('len', '480'); document.getElementById('goBtn').click();
  g.autoplay = true; for (const t of H.teams) t.human = false; H.renderer.render = () => {};
  const NUM = [null, 6, 1, 5, 2, 4, 3], gx = t => 12.5 * t.dir;
  const out = [], visti = new Set(); let cur = null, prossimo = 0;
  for (let i = 0; i < 60 * 60 * 40 && g.state !== 'over' && out.length < quante; i++) {
    window.__passo();
    if (g.time < dopo * 60) continue;
    for (const t of H.teams) { const c = t.contro; if (c && !visti.has(c)) { visti.add(c);
      if (cur) out.push(cur);
      cur = { squadra: t.codice || t.nome, dir: t.dir, schema: c.schema, t0: g.time, portiere: !!(B.holder?.team === t && B.holder.isGK), fotogrammi: [], fine: null }; prossimo = 0; } }
    if (!cur) continue;
    const t = H.teams.find(q => (q.codice || q.nome) === cur.squadra);
    if (g.state === 'play' && (g.possTeam !== t || g.time - cur.t0 > 12 || Math.abs(gx(t) - B.x) < 5)) {
      cur.fine = g.possTeam !== t ? 'persa' : g.time - cur.t0 > 12 ? '12 s' : '5 m'; out.push(cur); cur = null; continue; }
    if (g.time < prossimo) continue; prossimo = g.time + 0.2;
    const avv = H.teams.find(q => q !== t), h = B.holder;
    cur.fotogrammi.push({ t: +(g.time - cur.t0).toFixed(2), palla: [+B.x.toFixed(2), +B.z.toFixed(2)],
      att: t.players.filter(p => !p.excluded).map(p => ({ id: p.i, n: p.isGK ? 'G' : NUM[t.occupantiAttacco?.indexOf(p)] ?? '?', h: p === h,
        x: +p.x.toFixed(2), z: +p.z.toFixed(2), sp: !!p.sprinting, taglio: !!p.cut, esce: !!p.uscendo,
        tg: p.__tg ? [+p.__tg.x.toFixed(1), +p.__tg.z.toFixed(1), p.__tg.sprint ? 1 : 0] : null })),
      contro: !!t.contro, schema: !!(t.contro && t.contro.schema && !t.players.some(q => q.excluded || q.uscendo) && !t.players.some(q => q.cut)),
      dif: avv.players.filter(p => !p.excluded).map(p => ({ id: p.i, x: +p.x.toFixed(2), z: +p.z.toFixed(2) })) });
  }
  if (cur) out.push(cur);
  return out;
}, { quante, dopo });
await browser.close(); await new Promise(r => server.httpServer.close(r));
// SVG: la squadra che riparte attacca sempre verso destra (x specchiato se dir < 0); campo 30 × 20 m, 30 px al metro
const S = 30, W = 30 * S, Hh = 20 * S, X = (x, dir) => (15 + x * Math.sign(dir)) * S, Z = (z, dir) => (10 + z * Math.sign(dir)) * S;
const colori = { 1: '#e6194b', 2: '#f58231', 3: '#3cb44b', 4: '#4363d8', 5: '#911eb4', 6: '#111', G: '#888', '?': '#aaa' };
tracce.forEach((tr, k) => {
  const d = tr.dir, F = tr.fotogrammi; if (!F.length) return;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Hh + 40}" font-family="sans-serif"><rect width="${W}" height="${Hh + 40}" fill="#cfe8f5"/>`;
  for (const m of [2, 5, 6]) for (const sg of [-1, 1]) s += `<line x1="${(15 + sg * (12.5 - m)) * S}" y1="${0.5 * S}" x2="${(15 + sg * (12.5 - m)) * S}" y2="${19.5 * S}" stroke="${m === 2 ? '#d33' : m === 5 ? '#ee0' : '#3a3'}" stroke-width="1.5"/>`;
  s += `<rect x="${2.5 * S}" y="${0.5 * S}" width="${25 * S}" height="${19 * S}" fill="none" stroke="#333" stroke-width="2"/>`;
  s += `<rect x="${27.5 * S}" y="${8.5 * S}" width="${0.9 * S}" height="${3 * S}" fill="#fff" stroke="#333"/>`;
  const ids = [...new Set(F.flatMap(f => f.dif.map(p => p.id)))];
  for (const id of ids) { const pts = F.map(f => f.dif.find(p => p.id === id)).filter(Boolean);
    s += `<polyline points="${pts.map(p => `${X(p.x, d)},${Z(p.z, d)}`).join(' ')}" fill="none" stroke="#999" stroke-width="2" stroke-dasharray="4 3"/>`;
    const u = pts.at(-1); s += `<circle cx="${X(u.x, d)}" cy="${Z(u.z, d)}" r="7" fill="#bbb" stroke="#666"/>`; }
  s += `<polyline points="${F.map(f => `${X(f.palla[0], d)},${Z(f.palla[1], d)}`).join(' ')}" fill="none" stroke="#fc0" stroke-width="3" stroke-dasharray="2 4"/>`;
  const aid = [...new Set(F.flatMap(f => f.att.map(p => p.id)))];
  for (const id of aid) { const pts = F.map(f => ({ f, p: f.att.find(p => p.id === id) })).filter(o => o.p); const n = pts.at(-1).p.n, col = colori[n] || '#aaa';
    for (let j = 1; j < pts.length; j++) { const a = pts[j - 1].p, b = pts[j].p;
      s += `<line x1="${X(a.x, d)}" y1="${Z(a.z, d)}" x2="${X(b.x, d)}" y2="${Z(b.z, d)}" stroke="${col}" stroke-width="${b.h ? 6 : b.sp ? 3.5 : 2}" stroke-linecap="round"/>`; }
    for (const o of pts) if (Math.abs(o.f.t - Math.round(o.f.t)) < 0.1) s += `<circle cx="${X(o.p.x, d)}" cy="${Z(o.p.z, d)}" r="3" fill="${col}"/>`;
    const u = pts.at(-1).p, i0 = pts[0].p;
    s += `<circle cx="${X(i0.x, d)}" cy="${Z(i0.z, d)}" r="5" fill="#fff" stroke="${col}" stroke-width="2"/>`;
    s += `<circle cx="${X(u.x, d)}" cy="${Z(u.z, d)}" r="11" fill="${col}"/><text x="${X(u.x, d)}" y="${Z(u.z, d) + 5}" text-anchor="middle" font-size="14" fill="#fff">${n}</text>`; }
  s += `<text x="10" y="${Hh + 28}" font-size="18">${k + 1}. ${tr.squadra} ${tr.schema} ${tr.portiere ? '(palla al portiere)' : ''} · ${F.at(-1).t} s · fine: ${tr.fine} · scia spessa = palla in mano, media = scatto, pallini = 1 s</text></svg>`;
  fs.writeFileSync(path.join(cartella, `ripartenza-${String(k + 1).padStart(2, '0')}.svg`), s);
});
fs.writeFileSync(path.join(cartella, 'tracce.json'), JSON.stringify(tracce));
console.log(`${tracce.length} ripartenze in ${cartella}`);
