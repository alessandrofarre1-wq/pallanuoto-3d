// PROVA DELLA VERSIONE (v2.84): il numero che il gioco mostra viene dal rapporto più alto in docs/versioni, non più da una riga
// di package.json che ogni PR doveva cambiare (e che metteva in conflitto tutte le PR aperte a ogni unione).
// Senza browser: node tests/versione.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { versioneProgetto, numeroRapporto, numeriDoppi, PRIMA_VERSIONE_DAL_RAPPORTO } from '../strumenti/versione.mjs';

// 1. Il nome del file dice il numero.
assert.equal(numeroRapporto('v284-rapporto-solo.md'), 284);
assert.equal(numeroRapporto('docs/versioni/v209-pregara.md'), 209);
assert.equal(numeroRapporto('v1000-domani.md'), 1000);
for (const nome of ['avanzamento-v040.md', 'v28-corto.md', 'v284.md', 'v284-foto.png', 'README.md'])
  assert.equal(numeroRapporto(nome), null, `${nome} non è un rapporto di versione`);

// 2. Progetti finti: package.json più alto, rapporti più alti, cartella assente.
const progetto = (version, rapporti) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'versione-'));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ version }));
  if (rapporti) { fs.mkdirSync(path.join(dir, 'docs/versioni'), { recursive: true }); for (const r of rapporti) fs.writeFileSync(path.join(dir, 'docs/versioni', r), '# prova\n'); }
  const v = versioneProgetto(dir);
  fs.rmSync(dir, { recursive: true, force: true });
  return v;
};
assert.deepEqual(progetto('2.79.0', ['v277-a.md', 'v279-b.md']), { numero: 279, etichetta: '2.79', fonte: 'package.json' });
assert.deepEqual(progetto('2.79.0', ['v279-b.md', 'v284-c.md', 'v283-d.md']), { numero: 284, etichetta: '2.84', fonte: 'docs/versioni' });
// una PR aperta con la regola vecchia alza package.json e aggiunge il suo rapporto: stesso numero, stessa etichetta
assert.equal(progetto('2.83.0', ['v283-d.md']).etichetta, '2.83');
assert.equal(progetto('2.83.0', ['v284-c.md']).etichetta, '2.84');
assert.equal(progetto('1.1.0', null).etichetta, '1.01', 'senza rapporti vale package.json, sempre con due cifre');
assert.equal(progetto('1.0.0', []).etichetta, '1.00');
assert.equal(progetto('0.99.2', []).etichetta, '0.99.2');
assert.equal(progetto('2.79.0', ['v300-e.md']).etichetta, '3.00');
assert.equal(progetto('2.79.0', ['v305-e.md', 'nota.md', 'v999.txt']).etichetta, '3.05');

// 3. Numeri doppi: conta solo il rapporto nuovo del ramo, e solo dalla v2.84 (i doppioni vecchi restano com'erano).
assert.deepEqual(numeriDoppi(['docs/versioni/v285-mio.md'], ['docs/versioni/v284-altro.md']), []);
assert.deepEqual(numeriDoppi(['docs/versioni/v285-mio.md'], ['docs/versioni/v285-altro.md', 'docs/versioni/v284-x.md']),
  [{ nuovo: 'v285-mio.md', numero: 285, gia: 'v285-altro.md' }]);
assert.deepEqual(numeriDoppi(['docs/versioni/v285-mio.md'], ['docs/versioni/v285-mio.md']), [], 'lo stesso file già su main non è un doppione');
assert.deepEqual(numeriDoppi(['docs/versioni/v285-a.md', 'docs/versioni/v285-b.md'], []).length, 2, 'due rapporti nuovi con lo stesso numero');
assert.deepEqual(numeriDoppi(['docs/versioni/v106-vecchio.md'], ['docs/versioni/v106-altro.md']), [], `prima della v${PRIMA_VERSIONE_DAL_RAPPORTO} non si controlla`);

// 4. Il progetto vero: la versione non scende mai sotto package.json e, dalla v2.84, viene dai rapporti.
const vera = versioneProgetto();
const pacchetto = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version.split('.');
assert.match(vera.etichetta, /^\d+\.\d{2}(\.\d+)?$/);
assert.ok(vera.numero >= Number(pacchetto[0]) * 100 + Number(pacchetto[1]), 'la versione mostrata non è mai più bassa di package.json');
assert.ok(vera.numero >= PRIMA_VERSIONE_DAL_RAPPORTO && vera.fonte === 'docs/versioni', `versione ${vera.etichetta} da ${vera.fonte}: dalla v2.84 la dà il rapporto più alto`);
// la build usa questa stessa funzione
const vite = fs.readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');
assert.ok(/versioneProgetto\(/.test(vite) && !/package\.json/.test(vite.split('\n').filter(r => !r.trim().startsWith('//')).join('\n')),
  'vite.config.js prende la versione da strumenti/versione.mjs e non legge più package.json da solo');
// i rapporti dalla v2.84 hanno numeri tutti diversi
const dir = new URL('../docs/versioni/', import.meta.url), visti = new Map();
for (const f of fs.readdirSync(dir)) {
  const n = numeroRapporto(f); if (n === null || n < PRIMA_VERSIONE_DAL_RAPPORTO) continue;
  if (visti.has(n)) console.log(`ATTENZIONE: ${f} e ${visti.get(n)} hanno lo stesso numero (il gioco mostra comunque ${vera.etichetta})`);
  visti.set(n, f);
}

console.log(`OK  versione ${vera.etichetta} dal rapporto più alto in docs/versioni; ${visti.size} rapporti dalla v2.84`);
