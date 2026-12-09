// FILTRO DELLA CI (v1.15): dai file toccati rispetto a main decide quali prove fa la CI (.github/workflows/pages.yml).
//   nessuna      solo documenti (*.md, docs/ tranne i dati della telecronaca): nessuna prova di gioco
//   telecronaca  solo telecronaca: lint, prove telecronaca-* e integrazione
//   grafica      solo grafica, menu, CSS, pagina, immagini: tutte le prove e la verifica, 2 partite rapide invece delle 8
//   completa     codice del gioco o file non classificati (nel dubbio): tutte le prove, verifica e le 8 partite ITA–HUN
// Su main e con il lancio a mano (workflow_dispatch) sempre «completa». Il cambio del solo numero di versione in package.json e
// package-lock.json non conta. Scrive serie, gioco, telecronaca, partite e gruppi in $GITHUB_OUTPUT (se c'è) e stampa il perché.
// Uso: node strumenti/ci-filtro.mjs [--base=commit] [--testa=commit] [--evento=push] [--ramo=nome]   (in locale: origin/main e HEAD)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const arg = k => process.argv.find(x => x.startsWith('--' + k + '='))?.slice(k.length + 3);
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 << 20 }).trim();
const testa = arg('testa') || 'HEAD';
const evento = arg('evento') ?? process.env.GITHUB_EVENT_NAME ?? 'push', ramo = arg('ramo') ?? process.env.GITHUB_REF_NAME ?? '';

// ordine di peso: la serie è quella più ampia tra quelle dei file toccati
const PESO = { neutro: 0, nessuna: 1, telecronaca: 2, grafica: 3, completa: 4 };
const NOMI = Object.keys(PESO);
function classe(f) {
  // i due file della telecronaca chiamati dentro la partita (regole.js, tiri.js): girano nel gioco, quindi serie completa
  if (/^src\/telecronaca\/(segnali|contesto)\.js$/.test(f)) return 'completa';
  if (/^(src\/telecronaca|dati-sorgente\/telecronaca|public\/audio|docs\/telecronaca)\//.test(f) && !f.endsWith('.md')) return 'telecronaca';
  if (/^tests\/telecronaca-[^/]+\.mjs$/.test(f) || f === 'strumenti/prepara-telecronaca.mjs' || f === 'public/telecronaca-demo.html') return 'telecronaca';
  if (f.endsWith('.md') || f.startsWith('docs/')) return 'nessuna';
  // grafica e interfaccia; pose.js e corpo.js no: le giunture decidono dove sta la palla (p.ballW), cioè la partita
  if (/^src\/grafica\/(pose|corpo)\.js$/.test(f)) return 'completa';
  if (f.startsWith('src/grafica/') || /^src\/(menu|cronaca|panchinaVista|uomo-editor)\.js$/.test(f)) return 'grafica';
  if (f.endsWith('.css') || f === 'index.html' || (f.startsWith('public/') && !f.startsWith('public/audio/'))) return 'grafica';
  if (f.startsWith('tests/screenshot/riferimento/')) return 'grafica';
  return 'completa';
}
// package.json e package-lock.json con il solo numero di versione cambiato (succede a ogni PR): neutri
function soloVersione(f, base) {
  if (f !== 'package.json' && f !== 'package-lock.json') return false;
  try {
    const senza = t => { const j = JSON.parse(t); delete j.version; if (j.packages?.['']) delete j.packages[''].version; return JSON.stringify(j); };
    return senza(git('show', `${base}:${f}`)) === senza(git('show', `${testa}:${f}`));
  } catch { return false; }
}

let serie, motivo, file = [];
if (evento === 'workflow_dispatch' || ramo === 'main') { serie = 'completa'; motivo = evento === 'workflow_dispatch' ? 'lancio a mano' : 'ramo main'; }
else {
  let base = arg('base');
  try { base ||= git('merge-base', 'origin/main', testa); } catch { base = null; }
  if (!base) { serie = 'completa'; motivo = 'nessun punto in comune con main: nel dubbio tutto'; }
  else {
    file = git('diff', '--name-only', '--no-renames', base, testa).split('\n').filter(Boolean)
      .map(f => ({ f, c: soloVersione(f, base) ? 'neutro' : classe(f) }));
    const max = file.reduce((m, x) => Math.max(m, PESO[x.c]), PESO.nessuna);
    serie = NOMI[max]; motivo = `${file.length} file toccati rispetto a ${arg('base') ? base.slice(0, 7) : `main (${base.slice(0, 7)})`}`;
  }
}
const gioco = serie === 'grafica' || serie === 'completa';
const partite = serie === 'completa' ? 8 : serie === 'grafica' ? 2 : 0;
const gruppi = partite === 8 ? ['1,2', '3,4', '5,6', '7,8'] : ['1,2'];   // mai vuoto: con 0 partite il job non parte
console.log(`serie di prove: ${serie} (${motivo})`);
for (const x of file) console.log(`  ${x.c.padEnd(12)} ${x.f}`);
console.log(`prove di gioco: ${gioco ? 'sì' : 'no'} · telecronaca: ${serie !== 'nessuna' ? 'sì' : 'no'} · partite ITA–HUN: ${partite}`);
if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, [`serie=${serie}`, `gioco=${gioco}`, `telecronaca=${serie !== 'nessuna'}`,
    `partite=${partite}`, `gruppi=${JSON.stringify(gruppi)}`].join('\n') + '\n');
}
