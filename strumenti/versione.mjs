// VERSIONE DEL GIOCO (v2.84). Il numero che il gioco mostra in Informazioni e in pausa è quello del rapporto più alto in
// docs/versioni (v284-….md → 2.84). Ogni PR aggiunge un rapporto nuovo, cioè un file suo: nessuna riga in comune da cambiare,
// quindi unire una PR non mette più in conflitto le altre (prima tutte alzavano la stessa riga di package.json). La versione di
// package.json resta quella della v2.79 e vale solo se è più alta dei rapporti (PR aperte prima di questa regola).
//   node strumenti/versione.mjs              versione di questo ramo e primo numero libero (guarda anche i rami non ancora uniti)
//   node strumenti/versione.mjs --controlla  nella CI: il rapporto nuovo di questo ramo non deve avere un numero già preso su main
// Nessuna dipendenza: lo usano vite.config.js e il primo job della CI, prima di `npm ci`.
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAPPORTO = /^v(\d{3,})-[^/]+\.md$/;
// Dalla v2.84 il numero del rapporto è la versione: i doppioni più vecchi (uno, la v1.06) restano com'erano.
export const PRIMA_VERSIONE_DAL_RAPPORTO = 284;

/** Numero di un rapporto dal nome del file (v284-tema.md → 284), null se non è un rapporto di versione. */
export function numeroRapporto(nome) {
  const m = RAPPORTO.exec(String(nome).split('/').pop());
  return m ? Number(m[1]) : null;
}
const dueCifre = n => `${Math.floor(n / 100)}.${String(n % 100).padStart(2, '0')}`;

/** Versione del progetto: { numero, etichetta, fonte }. `radice` è la cartella del progetto (URL o percorso). */
export function versioneProgetto(radice = new URL('..', import.meta.url)) {
  const base = radice instanceof URL ? radice : new URL(`file://${String(radice).replace(/\/?$/, '/')}`);
  const { version = '0.0.0' } = JSON.parse(readFileSync(new URL('package.json', base), 'utf8'));
  // v1.00: sempre due cifre dopo il punto, come nei titoli delle pull request: 0.99.0 → 0.99, 1.0.0 → 1.00, 1.1.0 → 1.01
  const [maggiore, minore = '0', correzione] = version.split('.');
  const daPacchetto = Number(maggiore) * 100 + Number(minore);
  let rapporti = [];
  try { rapporti = readdirSync(new URL('docs/versioni/', base)).map(numeroRapporto).filter(n => n !== null); } catch { /* cartella assente */ }
  const daRapporti = rapporti.length ? Math.max(...rapporti) : -1;
  if (daRapporti > daPacchetto) return { numero: daRapporti, etichetta: dueCifre(daRapporti), fonte: 'docs/versioni' };
  return { numero: daPacchetto, fonte: 'package.json',
    etichetta: `${maggiore}.${minore.padStart(2, '0')}${correzione && correzione !== '0' ? '.' + correzione : ''}` };
}

/** Rapporti nuovi con un numero già usato da un altro rapporto: [{ nuovo, numero, gia }]. Conta dalla v2.84. */
export function numeriDoppi(nuovi, esistenti) {
  const doppi = [];
  for (const nuovo of nuovi) {
    const numero = numeroRapporto(nuovo);
    if (numero === null || numero < PRIMA_VERSIONE_DAL_RAPPORTO) continue;
    const nome = nuovo.split('/').pop();
    const gia = [...esistenti, ...nuovi].map(f => f.split('/').pop()).find(f => f !== nome && numeroRapporto(f) === numero);
    if (gia) doppi.push({ nuovo: nome, numero, gia });
  }
  return doppi;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const righe = t => t.split('\n').map(x => x.trim()).filter(Boolean);
  const v = versioneProgetto();
  if (process.argv.includes('--controlla')) {
    // Qualsiasi problema con git (storia assente, ramo senza main) non ferma la CI: il controllo è un aiuto, non una barriera.
    let nuovi, suMain;
    try {
      const base = git('merge-base', 'origin/main', 'HEAD');
      nuovi = righe(git('diff', '--name-only', '--diff-filter=A', base, 'HEAD', '--', 'docs/versioni'));
      suMain = righe(git('ls-tree', '--name-only', 'origin/main', 'docs/versioni/'));
    } catch (e) { console.log(`versione ${v.etichetta}: numeri non controllati (${String(e.message).split('\n')[0]})`); process.exit(0); }
    const doppi = numeriDoppi(nuovi, suMain);
    for (const d of doppi) console.error(`NUMERO GIÀ PRESO: ${d.nuovo} ha lo stesso numero di ${d.gia}. Rinomina il rapporto con il primo numero libero (npm run versione) e cambia il titolo della PR.`);
    if (doppi.length) process.exit(1);
    console.log(`versione ${v.etichetta} (${v.fonte}); rapporti nuovi di questo ramo: ${nuovi.map(f => f.split('/').pop()).join(', ') || 'nessuno'}`);
  } else {
    // Primo numero libero: il più alto fra questo ramo, main e i rapporti aggiunti nei rami del remoto non ancora uniti.
    let presi = [v.numero], aperti = [];
    try {
      aperti = righe(git('log', '--remotes', '--not', 'origin/main', '--diff-filter=A', '--name-only', '--format=', '--', 'docs/versioni'));
      presi = presi.concat(aperti.map(numeroRapporto).filter(n => n !== null),
        righe(git('ls-tree', '--name-only', 'origin/main', 'docs/versioni/')).map(numeroRapporto).filter(n => n !== null));
    } catch { /* senza git vale solo questo ramo */ }
    const libero = Math.max(...presi) + 1;
    console.log(`Versione di questo ramo: ${v.etichetta} (da ${v.fonte}).`);
    console.log(`Primo numero libero: v${dueCifre(libero)} → rapporto docs/versioni/v${libero}-<tema>.md, titolo della PR «v${dueCifre(libero)}: …».`);
    if (aperti.length) console.log(`Rapporti nei rami non ancora uniti: ${[...new Set(aperti.map(f => f.split('/').pop()))].sort().slice(-6).join(', ')}.`);
    console.log('Prima di scegliere: git fetch origin, e guardare anche le PR aperte.');
  }
}
