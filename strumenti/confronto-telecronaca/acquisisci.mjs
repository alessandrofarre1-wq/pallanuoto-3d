// Congela la stessa partita CPU per confrontare due regie su azioni e tempi identici.
import { createWriteStream } from 'node:fs';
import { once } from 'node:events';
import { createGzip } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { pipeline } from 'node:stream/promises';
import { avviaMotoreNode } from '../../tests/motore-node.mjs';

const [casa, ospite, uscita, opzione] = process.argv.slice(2);
const conReplay = opzione === '--replay';
if (!casa || !ospite || !uscita || opzione && !conReplay) throw Error('Uso: node acquisisci.mjs ITA HUN traccia.jsonl.gz [--replay]');
const periferiche = fileURLToPath(new URL('./periferiche.mjs', import.meta.url));
avviaMotoreNode({ 'cronaca.js': periferiche, 'menu.js': periferiche });
globalThis.window = globalThis;
let seme = 41;
window.__rnd = () => {
  seme = (Math.imul(seme, 1664525) + 1013904223) >>> 0;
  return (seme + 0.5) / 4294967296;
};
const { game, ball, teams } = await import('../../src/stato.js');
const { setPeriodLen, HL, HW } = await import('../../src/costanti.js');
const { applicaSquadre } = await import('../../src/giocatori.js');
const { update } = await import('../../src/partita.js');
const { kickoff } = await import('../../src/regole.js');
const { snapshotMatch } = await import('../../src/telecronaca/contesto.js');
const { createCommentaryAdapter } = await import('../../src/telecronaca/adapter.js');
const { osservaCentroAttacco } = await import('../../src/entrate.js');
const { ascoltatori } = await import('../../src/cronaca.js');
const replay = await import('../../src/replay.js');
const { stat, azioneAperta, azzeraStatistiche } = await import('../../src/statistiche.js');
const durataPeriodo = 180;
applicaSquadre(casa, ospite);
for (const team of teams) team.human = false;
setPeriodLen(durataPeriodo);
Object.assign(game, { period: 1, clock: durataPeriodo, time: 0, possT: 0, autoplay: true });
azzeraStatistiche();
kickoff();
const gzip = createGzip();
const scrittura = pipeline(gzip, createWriteStream(uscita));
const righe = [];
const aggiungi = oggetto => righe.push(JSON.stringify(oggetto));
aggiungi({ teams: teams.map(({ codice, short, name, rosa }) => ({ codice, short, name, rosa })), len: durataPeriodo, conReplay });
let tempo = 0, fine = null;
const adapter = createCommentaryAdapter({
  now: () => tempo,
  readState: () => snapshotMatch({ game, ball, teams, stat, centroInCampo: osservaCentroAttacco,
    azione: azioneAperta()?.tipo, periodLength: durataPeriodo, halfLength: HL, halfWidth: HW, replay: replay.osservaReplay(), generation: replay.generazioneReplay }),
  onContext: context => aggiungi({ t: tempo, context }),
  onEvent: event => aggiungi({ t: tempo, event }),
  onReplaySkipped: () => aggiungi({ t: tempo, skip: true }),
  subscribeAnnouncements: f => { ascoltatori.push(f); return () => ascoltatori.splice(ascoltatori.indexOf(f), 1); },
  onDebug: e => { if (e.reason === 'adapter-error') throw Error(e.message); },
});
for (let frame = 0; frame < 60 * 3600; frame++) {
  tempo = Math.round(frame * 1000 / 60);
  if (frame % 15 === 0) adapter.poll();
  if (fine !== null && tempo >= fine + 20000) break;
  if (game.state === 'over' && fine === null) fine = tempo;
  replay.avanzaTempoReplay(1 / 60);
  if (conReplay) {
    replay.eseguiSaltoReplay(update);
    if (replay.osservaReplay()?.fase === 'replay') replay.attivaRiproduzioneReplay();
  }
  if (!replay.trattieniMondoReplay()) update(1 / 60);
  if (righe.length >= 400 && !gzip.write(righe.splice(0).join('\n') + '\n')) await once(gzip, 'drain');
}
if (fine === null) throw Error('Partita incompleta: ' + game.state);
aggiungi({ durata: tempo, punteggio: teams.map(t => t.score) });
adapter.dispose();
gzip.end(righe.join('\n') + '\n');
await scrittura;
