// Foto della schermata «Comandi» (v1.13): la partita su iPhone in orizzontale con i comandi a schermo di oggi, la squadra di Ale
// (ITA, bianca) con la palla poco dopo la partenza. Rifà src/immagini/comandi.webp quando cambiano i tasti o l'interfaccia.
// Uso: node strumenti/foto-comandi.mjs [--dist=cartella] [--uscita=file.png] [--fotogrammi=420]
// Poi: python3 -c "from PIL import Image; Image.open('file.png').convert('RGB').resize((1280,592)).save('src/immagini/comandi.webp', quality=72)"
import { chromium } from 'playwright';
import { preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const a = process.argv.find(x => x.startsWith(`--${n}=`)); return a ? a.split('=').slice(1).join('=') : d; };
const DIST = arg('dist', null), USCITA = arg('uscita', path.join(ROOT, 'comandi.png')), F = +arg('fotogrammi', 420);
const server = await preview({ root: ROOT, logLevel: 'warn', build: DIST ? { outDir: DIST } : {}, preview: { port: +arg('porta', 4337), host: '127.0.0.1' } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const pg = await ctx.newPage(); const errori = [];
pg.on('pageerror', e => errori.push(e.message));
await pg.addInitScript(() => {
  try { localStorage.setItem('pallanuoto-stile', 'cartoon'); } catch (e) { /* senza memoria del browser vale lo stile predefinito */ }
  let a = 7; window.__rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  performance.now = () => 0; window.__frame = 0;
  window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
  window.__salta = n => { const R = window.__pallanuoto.renderer; if (!window.__dis) window.__dis = R.render; R.render = () => {}; for (let i = 0; i < n; i++) { window.__frame++; window.__raf(window.__frame * 1000 / 60); } R.render = window.__dis; };
  window.__vai = n => { window.__salta(n - 1); window.__frame++; window.__raf(window.__frame * 1000 / 60); };
});
await pg.goto(server.resolvedUrls.local[0]);
await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 60000, polling: 100 });
await pg.addStyleTag({ content: '#fps{display:none!important}' });
const info = await pg.evaluate(f => {
  const H = window.__pallanuoto; H.scegliSquadre('ITA', 'HUN'); document.getElementById('goBtn').click();
  window.__salta(f); H.replay?.interrompiReplay?.();
  // poco dopo la partenza: tutti in acqua e ben visibili, la palla a un giocatore di Ale (le attese più lunghe finivano su inquadrature
  // vicino a una porta con pochi giocatori)
  H.regole.giveBall(H.teams[0].players[3]); window.__vai(40);
  const inf = H.renderer.info.render; return { calls: inf.calls, tri: inf.triangles, chi: H.ball.holder && `${H.ball.holder.team.short} #${H.ball.holder.num}` };
}, F);
await pg.screenshot({ path: USCITA, timeout: 120000 });
console.log(`foto in ${USCITA}: palla a ${info.chi}; ${info.calls} oggetti disegnati, ${info.tri} triangoli`);
if (errori.length) console.log('errori: ' + errori.slice(0, 3).join(' | '));
await browser.close(); await server.close();
