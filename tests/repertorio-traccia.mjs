// Estrae i fatti e il tempo durante il quale rimangono veri dalla partita nativa
// acquisita con strumenti/confronto-telecronaca/acquisisci.mjs ITA HUN partita.gz --replay.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { DEFAULT_CONFIG, isUrgentEvent, prepareEvent, staleReason } from '../src/telecronaca/regia.js';

function proietta(event) {
  const { context: c } = event;
  const { teams: _teams, stats: _stats, ball, ...stato } = c;
  const { shot, ...essenziale } = event;
  return { ...essenziale, shot: shot && { type: shot.type },
    context: { ...stato, ball: { state: ball.state, kind: ball.kind, holder: ball.holder && { identity: ball.holder.identity } } } };
}

export function estraiTraccia(path) {
  const righe = gunzipSync(readFileSync(path)).toString().trimEnd().split('\n').map(l => JSON.parse(l));
  const intestazione = righe[0];
  if (!intestazione.conReplay || intestazione.teams.map(t => t.codice).join('-') !== 'ITA-HUN') {
    throw Error('Occorre la partita nativa Italia–Ungheria a replay attivo.');
  }
  const eventi = [];
  for (const [i, r] of righe.entries()) {
    if (!r.event) continue;
    const e = prepareEvent(r.event, r.event.context, r.t, DEFAULT_CONFIG, i);
    let fine = righe.at(-1).durata;
    for (let j = i + 1; j < righe.length && righe[j].t < fine; j++) {
      const dopo = righe[j], nuovo = dopo.event, contesto = dopo.context || nuovo?.context;
      if (nuovo && (nuovo.type === 'pass' || nuovo.type === 'replay' || isUrgentEvent(nuovo)) ||
          dopo.skip || contesto && staleReason(e, contesto, dopo.t, DEFAULT_CONFIG, { continuing: true })) {
        fine = dopo.t;
        break;
      }
    }
    eventi.push({ evento: proietta(e), finestraMs: Math.max(0, fine - e.time) });
  }
  return { squadre: ['ITA', 'HUN'], seme: 41, secondiPerTempo: intestazione.len, risultato: righe.at(-1).punteggio, eventi };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [origine, destinazione] = process.argv.slice(2);
  if (!origine || !destinazione) throw Error('Uso: node tests/repertorio-traccia.mjs partita.jsonl.gz eventi.json.gz');
  writeFileSync(destinazione, gzipSync(JSON.stringify(estraiTraccia(origine)), { level: 9 }));
}
