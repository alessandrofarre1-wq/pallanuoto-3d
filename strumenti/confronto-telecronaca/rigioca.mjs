// Rigioca una traccia con il catalogo e la regia del checkout richiesto. Salva solo i
// pezzi effettivamente iniziati. I tempi vengono dalle registrazioni e dal player.
import { readFileSync, writeFileSync, existsSync, createReadStream } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createGunzip } from 'node:zlib';
import { createInterface } from 'node:readline';
import { execFileSync } from 'node:child_process';

const [traccia, directory, uscita, seme = '41'] = process.argv.slice(2);
if (!Number.isSafeInteger(Number(seme))) throw Error('Il seme della regia deve essere un intero.');
if (!traccia || !directory || !uscita) throw Error('Uso: node rigioca.mjs traccia.jsonl.gz checkout registro.json [seme-regia]');
const root = resolve(directory), base = join(root, 'src', 'telecronaca');
const codice = nome => import(pathToFileURL(join(base, nome + '.js')));
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const dati = nome => json(join(base, 'dati', nome + '.json'));
const opzionale = nome => existsSync(join(base, 'dati', nome + '.json')) ? dati(nome) : undefined;
const { createCommentaryEngine } = await codice('engine');
const { REGIA, FAMIGLIE, FREQUENZE } = await codice('avvio');
const { catalogoPartita } = await codice('catalogo-partita');
const { applicaCurazione } = await codice('editoriale');
const { fineRegistrazione } = await codice('chiusura');
const { pausaFraIncisioni } = await codice('regia');
const { creaProposteStoriche } = await codice('storico');
const { LEGGENDE } = await import(pathToFileURL(join(root, 'src/dati/leggende.js')));
const righe = createInterface({ input: createReadStream(traccia).pipe(createGunzip()) })[Symbol.asyncIterator]();
const { value: prima } = await righe.next();
const info = JSON.parse(prima);
const attuali = existsSync(join(base, 'dati/voci-di-gara.js')) ? await codice('dati/voci-di-gara') : {
  azioniDecisive: opzionale('azioni-decisive'), nomiConAzione: opzionale('nomi-e-azioni'),
};
const archivio = catalogoPartita({
  catalog: dati('frasi-audio-v123'), manifest: dati('audio-v123'), diretta: dati('diretta207'), bordovasca: dati('bordovasca'),
  azioni: opzionale('azioni-live218'), ...attuali, bordocampo: opzionale('diretta-estesa218'), raccordi: opzionale('raccordi218'),
  nomi: dati('nomi-audio-v121'), nomiInterpretati: dati('nomi-interpretati'), teams: info.teams,
  schedeStoriche: dati('schede-storiche'), audioStorico: dati('audio-storico'), leggende: LEGGENDE,
  nazionali: json(join(root, 'src/dati/squadre.json')).squadre.map(s => s.codice),
  club: json(join(root, 'src/dati/club.json')).club.map(s => s.codice),
  ...(info.al ? { al: info.al } : {}),
});
const chiave = p => JSON.stringify(p.audioId ? [p.speaker, p.text, p.audioId] : [p.speaker, p.text]);
const clips = new Map(archivio.manifest.clips.map(c => [chiave(c), c]));
const descrizioni = new Map(archivio.phrases.map(p => [p.id, p]));
const storie = creaProposteStoriche(archivio.storiche);
const calls = [], eventi = {}, segnaliPcm = new Map();
let ora = 0, attiva = null, risveglio = false, gara = null, contesto, punteggio;
const parti = u => u.parts || [u];
function durata(u) {
  return parti(u).reduce((somma, p, i, tutte) => somma + (clips.get(chiave(p))?.duration || 0) * 1000
    + (i ? pausaFraIncisioni(tutte[i - 1], p) : 0), 0);
}
function segnale(clip) {
  if (!segnaliPcm.has(clip.id)) {
    const wav = execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-i', join(root, 'public', clip.url),
      '-ac', '1', '-ar', '24000', '-f', 'f32le', 'pipe:1'], { maxBuffer: 16_000_000 });
    const pcm = new Float32Array(wav.buffer, wav.byteOffset, Math.floor(wav.length / 4));
    segnaliPcm.set(clip.id, { duration: pcm.length / 24000, sampleRate: 24000, numberOfChannels: 1, getChannelData: () => pcm });
  }
  return segnaliPcm.get(clip.id);
}
function registraParte(r, p) {
  const c = clips.get(chiave(p));
  r.clip.push(c.id); r.parole.push(c.text); r.kinds.push(p.kind || 'phrase'); r.urls.push(c.url);
  r.temi.push(p.topic); r.guardie.push(descrizioni.get(p.phraseId)?.requiredFacts || []);
  r.durate.push(c.duration * 1000); r.tempoParti.push(ora); r.soggetti.push(p.subjectId || null);
}
const output = {
  supportsCompositions: true, durationMs: durata,
  canPlay: u => parti(u).every(p => clips.has(chiave(p))),
  play(u, cb) {
    const pezzi = parti(u), e = u.sourceEvent;
    const r = { t: ora, event: u.eventType, period: u.context?.period, speaker: u.speaker, catena: e?.chainId,
      fact: e?.facts, identita: e?.subjectIds, idEvento: u.eventId, coppia: pezzi.map(p => p.text),
      clip: [], parole: [], kinds: [], urls: [], temi: [], guardie: [], durate: [], tempoParti: [], soggetti: [] };
    calls.push(r); registraParte(r, pezzi[0]);
    const a = { r, cb, pezzi, indice: 0, da: ora, fine: ora + durata(u), prossimo: Infinity };
    if (pezzi.length > 1) a.prossimo = ora + durata(pezzi[0]) + pausaFraIncisioni(pezzi[0], pezzi[1]);
    attiva = a;
    return {
      stop() { if (attiva === a) { r.stop = ora; attiva = null; } },
      finishAtBoundary(priorita) {
        if (attiva !== a) return;
        const clip = clips.get(chiave(pezzi[a.indice]));
        const passato = ora - a.da;
        a.fine = passato >= clip.duration * 1000 ? ora : Math.min(a.fine,
          a.da + fineRegistrazione(segnale(clip), passato / 1000, priorita).posizione * 1000);
        a.prossimo = Infinity;
      },
    };
  },
};
const engine = createCommentaryEngine({ phrases: [...applicaCurazione(archivio.phrases), ...archivio.storiche],
  clock: () => ora, output, onWake: () => { risveglio = true; },
  config: { ...REGIA, ...FREQUENZE.normale, autoPump: false, familyCooldownMs: FAMIGLIE, seed: Number(seme),
    seedPerMatch: true, replayAnalystChance: .85, nameShare: .4 } });
function termina(a) { attiva = null; a.r.fine = ora; a.cb.onEnd(); }
function avanza() {
  if (attiva && ora >= attiva.prossimo) {
    const a = attiva, indice = a.indice + 1;
    a.prossimo = Infinity;
    if (a.cb.allowPart(indice)) {
      a.cb.onPart(indice); a.indice = indice; a.da = ora; registraParte(a.r, a.pezzi[indice]);
      if (indice + 1 < a.pezzi.length) a.prossimo = ora + durata(a.pezzi[indice]) + pausaFraIncisioni(a.pezzi[indice], a.pezzi[indice + 1]);
    } else termina(a);
  }
  if (attiva && ora >= attiva.fine) termina(attiva);
  if (ora % 250 === 0) { const nota = storie(contesto, ora); if (nota) engine.push(nota); }
  if (risveglio || ora % 250 === 0) { risveglio = false; engine.pump(); }
}
for await (const riga of righe) {
  const r = JSON.parse(riga);
  for (; ora < (r.t ?? r.durata); ora += 10) avanza();
  if (r.context) {
    if (gara !== r.context.matchId) { gara = r.context.matchId; engine.reset(gara); }
    contesto = r.context; engine.setContext(contesto); engine.setPaused(contesto.phase === 'menu' || contesto.state === 'paused');
  }
  if (r.event) { eventi[r.event.type] = (eventi[r.event.type] || 0) + 1; engine.push(r.event); }
  if (r.skip) engine.clear('replay-skipped');
  if (r.punteggio) punteggio = r.punteggio;
}
engine.dispose();
const frequenze = new Map();
const nuovi = new Set([attuali.azioniDecisive, attuali.nomiConAzione, attuali.vociSquadre, opzionale('azioni-live218'), opzionale('diretta-estesa218'), opzionale('raccordi218')]
  .flatMap(manifest => manifest?.clips.map(c => c.id) || []));
const nuoveIncisioni = new Set();
let conNuoveIncisioni = 0, portieriNominati = 0, tabelloniLetti = 0, dueParti = 0;
for (const c of calls) {
  const testo = c.parole.join(' ').toLocaleLowerCase('it').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  frequenze.set(testo, (frequenze.get(testo) || 0) + 1);
  const iniziate = c.clip.filter(id => nuovi.has(id));
  if (iniziate.length) conNuoveIncisioni++;
  for (const id of iniziate) nuoveIncisioni.add(id);
  if (['penalty_saved', 'save', 'shootout_save'].includes(c.event) && c.kinds.some(k => k === 'player_name' || k === 'azione_con_nome')) portieriNominati++;
  if (c.guardie.some(g => g.some(f => f.startsWith('score.afterForScorer.')))) tabelloniLetti++;
  if (c.clip.length > 1) dueParti++;
}
const summary = { seme: Number(seme), squadre: info.teams.map(t => t.codice), punteggio, eventi, calls: calls.length, diverse: frequenze.size,
  dueParti, portieriNominati, tabelloniLetti, conNuoveIncisioni, nuoveIncisioniDiverse: nuoveIncisioni.size,
  nomiSoli: calls.filter(c => c.kinds.length === 1 && c.kinds[0] === 'player_name').length,
  piu: [...frequenze].sort((a, b) => b[1] - a[1]).slice(0, 22) };
writeFileSync(uscita, JSON.stringify({ summary, calls }, null, 2));
console.log(JSON.stringify(summary));
