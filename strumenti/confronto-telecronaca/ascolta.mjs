// Ricostruisce un intervallo del registro dalle incisioni realmente iniziate,
// lasciando i silenzi fra un'azione e l'altra. Richiede ffmpeg nel PATH.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const [registro, assets, uscita, da, a] = process.argv.slice(2);
const inizio = Number(da), fine = Number(a), hz = 24000;
if (!registro || !assets || !uscita || !Number.isSafeInteger(inizio) || !Number.isSafeInteger(fine)
    || inizio < 0 || fine <= inizio) throw Error('Uso: node ascolta.mjs registro.json checkout/public estratto.mp3 inizio_ms fine_ms');
const dati = JSON.parse(readFileSync(registro, 'utf8'));
const campioni = ms => Math.floor(ms * hz / 1000);
const uscitaPcm = new Float32Array(campioni(fine - inizio));
for (const c of dati.calls) {
  const chiusura = c.stop ?? c.fine ?? fine;
  if (chiusura <= inizio || c.t >= fine) continue;
  for (const [i, t] of c.tempoParti.entries()) {
    if (t >= fine) continue;
    const raw = execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-i', join(assets, c.urls[i]),
      '-ac', '1', '-ar', String(hz), '-f', 'f32le', 'pipe:1'], { maxBuffer: 16_000_000 });
    const pcm = new Float32Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 4));
    const attacco = Math.max(inizio, t), offset = campioni(attacco - t), destinazione = campioni(attacco - inizio);
    const n = Math.min(campioni(Math.min(fine, chiusura) - attacco), pcm.length - offset, uscitaPcm.length - destinazione);
    const interrotta = chiusura <= fine && chiusura < t + 1000 * pcm.length / hz - 30;
    for (let j = 0; j < n; j++) {
      const sfuma = interrotta ? Math.min(1, (n - j) / campioni(25)) : 1;
      uscitaPcm[destinazione + j] += pcm[offset + j] * sfuma;
    }
  }
}
execFileSync('ffmpeg', ['-y', '-nostdin', '-v', 'error', '-f', 'f32le', '-ar', String(hz), '-ac', '1',
  '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '80k', uscita], { input: Buffer.from(uscitaPcm.buffer) });
