// Conta botta e risposta realmente iniziati e completamente ascoltabili nelle tracce.
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { aspettiDellaFrase } from '../../src/telecronaca/dialogo.js';

const files = process.argv.slice(2);
if (!files.length) throw Error('Uso: node dialoghi.mjs partita.json [altra-partita.json ...]');

const publicDir = fileURLToPath(new URL('../../public', import.meta.url));
const durateDecodificate = new Map();
function completa(c) {
  const fine = c.fine ?? c.stop;
  if (!Number.isFinite(fine) || !c.tempoParti.length) return false;
  const voceMs = fine - c.tempoParti.at(-1), durata = c.durate.at(-1);
  // Primo confronto con la durata del catalogo, tolleranza di un tick del banco.
  if (voceMs + 10 >= durata) return true;
  if (durata - voceMs > 160) return false;
  // La regia può arrivare esattamente all'ultimo campione decodificato. La
  // durata del contenitore MP3 include anche il padding esterno al parlato.
  const path = join(publicDir, c.urls.at(-1));
  if (!existsSync(path)) return false;
  if (!durateDecodificate.has(path)) {
    const pcm = execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-i', path,
      '-ac', '1', '-ar', '24000', '-f', 's16le', 'pipe:1']);
    durateDecodificate.set(path, pcm.length / 48);
  }
  return voceMs + 10 >= durateDecodificate.get(path);
}

function paroleDiGioco(c) {
  return c.parole.filter((_, i) => c.kinds[i] !== 'player_name' && c.temi[i] !== 'gol:tabellone'
    && !c.guardie[i].some(f => f.startsWith('score.afterForScorer.')))
    .join(' ').toLocaleLowerCase('it').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function aspettiPronunciati(c) {
  return c.guardie.flatMap((fatti, i) => aspettiDellaFrase({ requiredFacts: fatti, speaker: c.speaker,
    semanticGroup: c.temi[i], kind: c.kinds[i] }));
}

const varianti = new Set(), gare = [];
for (const file of files) {
  const { calls, summary } = JSON.parse(readFileSync(file, 'utf8'));
  const dialoghi = [], fattiPerAzione = new Map();
  for (let i = 1; i < calls.length; i++) {
    const a = calls[i - 1], b = calls[i];
    if (a.catena != null && a.speaker === 'play_by_play') {
      const aspetti = fattiPerAzione.get(a.catena) || new Set();
      for (const fatto of aspettiPronunciati(a)) aspetti.add(fatto);
      fattiPerAzione.set(a.catena, aspetti);
    }
    if (a.speaker !== 'play_by_play' || b.speaker !== 'analyst' || b.catena == null
        || a.catena !== b.catena || b.event === 'historical_note' || !completa(a) || !completa(b)) continue;
    const pausaMs = b.t - (a.fine ?? a.stop);
    if (pausaMs <= 0) continue;
    const apertura = paroleDiGioco(a), risposta = paroleDiGioco(b);
    if (apertura && risposta) varianti.add(JSON.stringify([apertura, risposta]));
    dialoghi.push({ idA: a.idEvento, idB: b.idEvento, eventoA: a.event, eventoB: b.event,
      pausaMs, aggiungeAspettoVerificato: aspettiPronunciati(b).some(f => !fattiPerAzione.get(a.catena).has(f)),
      tutteLePartiPreviste: a.parole.length === a.coppia.length && b.parole.length === b.coppia.length,
      a: a.parole.join(' '), b: b.parole.join(' ') });
  }
  gare.push({ squadre: summary.squadre, tabellone: summary.punteggio, dialoghi });
}
console.log(JSON.stringify({ dialoghiCompleti: gare.reduce((tot, g) => tot + g.dialoghi.length, 0),
  conAspettoAggiuntivoVerificato: gare.reduce((tot, g) => tot + g.dialoghi.filter(c => c.aggiungeAspettoVerificato).length, 0),
  conTutteLePartiPreviste: gare.reduce((tot, g) => tot + g.dialoghi.filter(c => c.tutteLePartiPreviste).length, 0),
  dialoghiDiGiocoDistinti: varianti.size, gare }, null, 2));
