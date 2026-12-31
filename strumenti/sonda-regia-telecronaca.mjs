// Sonda audio dal browser reale: non accelera RAF, fisica o AudioContext.
// Non genera TTS, non cambia il runtime e non certifica l'ascolto umano.
import { attendiArchivio } from './confronto-telecronaca/attendi-archivio.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const option = (name, fallback) => process.argv.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const seconds = Number(option('secondi', '120'));
assert.ok(Number.isFinite(seconds) && seconds >= 15 && seconds <= 180, 'Durata consentita: 15–180 s reali');
// Con --tempo-intero il limite è la sirena del gioco e la coda della voce.
const wholePeriod = process.argv.includes('--tempo-intero');
const label = option('etichetta', 'regia-live');
const seed = Number(option('seme', '41'));
const fromCold = process.argv.includes('--archivio-freddo');
const squadre = [option('casa', 'ITA'), option('ospite', 'HUN')];
const porta = Number(option('porta', '4395'));
assert.ok(Number.isInteger(porta) && porta > 0 && porta < 65536, 'Porta TCP non valida');
const withoutDrawing = process.argv.includes('--senza-disegno');
const withoutGpu = withoutDrawing || process.argv.includes('--senza-gpu');
const save = path.resolve(option('salva', `/workspace/telecronaca-v123/${label}.json`));
const dist = path.resolve(option('dist', path.join(root, 'dist')));
await fs.access(path.join(dist, 'index.html'));
await fs.mkdir(path.dirname(save), { recursive: true });
// Il pubblico, i fischi e la nuotata condividono l’AudioContext con le voci.
// Identifica il file realmente decodificato anche nella seconda parte di una battuta.
const cartellaDati = path.join(root, 'src/telecronaca/dati');
const impronte = new Map(), lunghezze = new Set();
for (const nome of await fs.readdir(cartellaDati)) {
  if (!nome.endsWith('.json')) continue;
  const { clips = [] } = JSON.parse(await fs.readFile(path.join(cartellaDati, nome), 'utf8'));
  for (const clip of clips) {
    if (!clip.sha256 || !clip.text || !clip.speaker) continue;
    lunghezze.add(clip.bytes);
    const elenco = impronte.get(clip.sha256) || [];
    if (!elenco.some(c => c.id === clip.id)) elenco.push({ id: clip.id, text: clip.text, speaker: clip.speaker });
    impronte.set(clip.sha256, elenco);
  }
}
const server = await preview({ root, build: { outDir: dist }, logLevel: 'warn', preview: { host: '127.0.0.1', port: porta, strictPort: true } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ viewport: { width: 844, height: 390 } });
const page = await context.newPage();
const pageErrors = [], externalRequests = [];
page.on('pageerror', error => pageErrors.push(error.message));
page.on('request', request => { if (new URL(request.url()).origin !== new URL(server.resolvedUrls.local[0]).origin) externalRequests.push(request.url()); });
try {
  await page.addInitScript(({ seedValue, impronte, lunghezze, senzaGpu, senzaDisegno }) => {
    if (senzaGpu) {
      localStorage.setItem('pallanuoto-qualita', 'fluida');
      // Il primo fotogramma può compilare migliaia di shader nel renderer
      // software. Disattiva subito lo stesso disegno che la sonda esclude in gara.
      Object.defineProperty(window, '__pallanuoto', {
        configurable: true, set(H) {
          Object.defineProperty(window, '__pallanuoto', { value: H, configurable: true, writable: true });
          H.renderer.render = () => {};
          H.senzaDisegno = senzaDisegno;
        },
      });
    }
    const registrazioni = new Map(impronte), dimensioni = new Set(lunghezze), voci = new WeakMap();
    const originale = BaseAudioContext.prototype.decodeAudioData;
    BaseAudioContext.prototype.decodeAudioData = function (bytes, ...callbacks) {
      // digest copia i byte prima che decodeAudioData prenda possesso del buffer.
      const hash = dimensioni.has(bytes.byteLength) ? crypto.subtle.digest('SHA-256', bytes) : null;
      const decoded = originale.call(this, bytes, ...callbacks);
      if (!hash) return decoded;
      return Promise.all([decoded, hash]).then(([buffer, digest]) => {
        const chiave = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
        const letture = registrazioni.get(chiave);
        if (letture) voci.set(buffer, letture);
        return buffer;
      });
    };
    let randomSeed = seedValue;
    window.__rnd = () => {
      randomSeed = randomSeed + 0x6D2B79F5 | 0;
      let n = Math.imul(randomSeed ^ randomSeed >>> 15, 1 | randomSeed);
      n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n;
      return ((n ^ n >>> 14) >>> 0) / 4294967296;
    };
    window.__liveResetSeed = () => { randomSeed = seedValue; };
    localStorage.setItem('waterpolo7-telecronaca-v1', JSON.stringify({ enabled: true, volume: .8, frequency: 'normale' }));
    const captures = new Map(), audioEvents = [], vociSenzaBattuta = [];
    const originalConnect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (...args) {
      const result = originalConnect.apply(this, args);
      const capture = captures.get(this.context);
      if (capture && args[0] === this.context.destination) originalConnect.call(this, capture.destination);
      return result;
    };
    const Native = window.AudioContext || window.webkitAudioContext;
    const Wrapped = new Proxy(Native, { construct(target, args) {
      const ctx = Reflect.construct(target, args, target);
      const destination = ctx.createMediaStreamDestination();
      const type = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm';
      const recorder = new MediaRecorder(destination.stream, { mimeType: type, audioBitsPerSecond: 64000 });
      const capture = { ctx, destination, recorder, chunks: [], started: null };
      recorder.addEventListener('dataavailable', event => { if (event.data.size) capture.chunks.push(event.data); });
      captures.set(ctx, capture);
      const createSource = ctx.createBufferSource;
      ctx.createBufferSource = function (...sourceArgs) {
        const source = createSource.apply(this, sourceArgs);
        const start = source.start, stop = source.stop;
        let record;
        source.start = function (...startArgs) {
          const H = window.__pallanuoto;
          const current = H?.telecronaca?.getDebug().engine?.active;
          const possibili = voci.get(source.buffer);
          if (possibili) {
            const parte = (current?.parts || (current ? [current] : [])).find(p => possibili.some(c => c.text === p.text && c.speaker === p.speaker));
            if (!parte) {
              vociSenzaBattuta.push({ file: possibili.map(c => c.id), istante: ctx.currentTime });
              return start.apply(this, startArgs);
            }
            const clip = possibili.find(c => c.text === parte.text && c.speaker === parte.speaker);
            record = { sequence: audioEvents.length, clock: H.game.clock, period: H.game.period, score: H.teams.map(t => t.score), phraseId: parte.phraseId, clipId: clip.id, eventId: current.eventId,
              speaker: parte.speaker, text: parte.text, kind: parte.kind ?? null,
              chainId: current.chainId, eventType: current.sourceEvent?.type,
              subjectId: parte.subjectId ?? null, sourceEventTime: current.sourceEvent?.time,
              sourceEvent: current.sourceEvent, startedAt: performance.now(), audioStartedAt: ctx.currentTime,
              bufferDuration: source.buffer?.duration ?? null, bufferRate: source.buffer?.sampleRate ?? null,
              stoppedAt: null, audioStoppedAt: null, endedAt: null, audioEndedAt: null };
            audioEvents.push(record);
          }
          return start.apply(this, startArgs);
        };
        source.stop = function (...stopArgs) {
          if (record && record.stoppedAt == null) { record.stoppedAt = performance.now(); record.audioStoppedAt = Math.max(ctx.currentTime, Number(stopArgs[0]) || 0); }
          return stop.apply(this, stopArgs);
        };
        source.addEventListener('ended', () => {
          if (record) { record.endedAt = performance.now(); record.audioEndedAt = ctx.currentTime; }
        });
        return source;
      };
      return ctx;
    } });
    window.AudioContext = Wrapped;
    if (window.webkitAudioContext) window.webkitAudioContext = Wrapped;
    window.__liveCapture = {
      captures, audioEvents, vociSenzaBattuta,
      audioTime() { return captures.keys().next().value?.currentTime ?? null; },
      start() { for (const c of captures.values()) if (c.recorder.state === 'inactive') { c.started = performance.now(); c.audioStartedAt = c.ctx.currentTime; c.recorder.start(1000); } },
      async stop() {
        const files = [];
        for (const c of captures.values()) {
          if (c.recorder.state !== 'recording') continue;
          const end = new Promise(resolve => c.recorder.addEventListener('stop', resolve, { once: true }));
          c.recorder.stop(); await end;
          const blob = new Blob(c.chunks, { type: c.recorder.mimeType });
          const data = await new Promise(resolve => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.readAsDataURL(blob); });
          files.push({ startedAt: c.started, audioStartedAt: c.audioStartedAt, endedAt: performance.now(), mimeType: c.recorder.mimeType, bytes: blob.size, data });
        }
        return files;
      },
    };
  }, { seedValue: seed, impronte: [...impronte], lunghezze: [...lunghezze], senzaGpu: withoutGpu, senzaDisegno: withoutDrawing });
  await page.goto(server.resolvedUrls.local[0] + '?debugTelecronaca=1', { waitUntil: 'domcontentloaded', timeout: 120000 });
  console.log('Pagina caricata, attendo i modelli.');
  if (withoutGpu) {
    await page.waitForFunction(() => window.__pallanuoto?.renderer, null, { timeout: 120000, polling: 100 });
    await page.evaluate(noDrawing => {
      const H = window.__pallanuoto;
      H.renderer.render = () => {};
      H.senzaDisegno = noDrawing;
    }, withoutDrawing);
  }
  await page.waitForFunction(() => window.__pallanuoto?.modelloPronto && window.__pallanuoto?.telecronaca, null, { timeout: 120000, polling: 100 });
  console.log('Modelli pronti.');
  await page.evaluate(({ noDrawing, noGpu, squadre }) => {
    const H = window.__pallanuoto;
    if (noGpu) H.renderer.render = () => {};
    H.senzaDisegno = noDrawing;
    if (noGpu && !noDrawing) H.replay.forzaRegistrazione = true;
    H.scegliSquadre(...squadre); H.game.autoplay = true; H.teams.forEach(t => { t.human = false; });
  }, { noDrawing: withoutDrawing, noGpu: withoutGpu, squadre });
  // Il gesto vero lascia l'unlock dell'AudioContext nel percorso del gioco.
  await page.locator('#vHome [data-va="opzioni"]').click();
  if (!fromCold) {
    await attendiArchivio(page);
    const archivio = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug().audio);
    const previsti = archivio.scheduledClips ?? archivio.manifestClips;
    if (!archivio.complete || !previsti || archivio.availableClips !== previsti) {
      throw new Error(`Archivio vocale incompleto: ${archivio.availableClips}/${previsti} richiesti per la partita`);
    }
  }
  const initial = await page.evaluate(({ noDrawing, noGpu, wholePeriod }) => {
    const H = window.__pallanuoto;
    if (noGpu) H.renderer.render = () => {};
    H.senzaDisegno = noDrawing;
    const trace = { startedAt: performance.now(), events: [], logs: [], contexts: [], native: [], stateChanges: [] };
    const eventIds = new Set(), logIds = new Set(); let stateKey;
    function sample() {
      const now = performance.now(), d = H.telecronaca.getDebug();
      for (const event of d.events || []) if (!eventIds.has(event.id)) { eventIds.add(event.id); trace.events.push({ observedAt: now, ...event }); }
      for (const entry of d.engine?.log || []) {
        const key = JSON.stringify(entry);
        if (!logIds.has(key)) { logIds.add(key); trace.logs.push(entry); }
      }
      if (d.engine?.context) trace.contexts.push({ observedAt: now, clock: H.game.clock, period: H.game.period, audioTime: window.__liveCapture.audioTime(), context: d.engine.context });
      const key = JSON.stringify([H.game.state, H.game.period, H.teams.map(t => t.score), H.replay.osservaReplay()]);
      if (key !== stateKey) { stateKey = key; trace.stateChanges.push({ observedAt: now, state: H.game.state, period: H.game.period,
        gameTime: H.game.time, score: H.teams.map(t => t.score), replay: H.replay.osservaReplay() }); }
    }
    H.cronaca.ascoltatori.push((type, title, payload) => {
      if (wholePeriod && H.game.period === 1 && type === 'conto') window.__liveCapture.start();
      trace.native.push({ observedAt: performance.now(), type, clock: H.game.clock, period: H.game.period,
        audioTime: window.__liveCapture.audioTime(), title: payload?.titolo ?? title,
        player: payload?.p?.name ?? null, team: payload?.squadra?.idx ?? null, score: H.teams.map(t => t.score) });
    });
    window.__liveTrace = trace; window.__liveTraceSample = sample; window.__liveTraceTimer = setInterval(sample, 200);
    if (!wholePeriod) window.__liveCapture.start();
    window.__liveResetSeed(); document.getElementById('goBtn').click();
    sample();
    return { traceStartedAt: trace.startedAt, audio: H.telecronaca.getDebug().audio, bodyCount: H.allPlayers.length,
      drawingDisabled: noDrawing, gpuDisabled: noGpu, replayArchiveForced: H.replay.forzaRegistrazione, bodiesDisabled: H.senzaCorpi };
  }, { noDrawing: withoutDrawing, noGpu: withoutGpu, wholePeriod });
  console.log('Registrazione avviata.');
  const startedWall = Date.now();
  if (wholePeriod) {
    // Solo osservazione: la sirena e l'eventuale ultima frase sono quelle del gioco.
    let nextLog = 0;
    for (;;) {
      const progress = await page.evaluate(() => {
        const H = window.__pallanuoto, live = window.__liveCapture;
        const horn = window.__liveTrace.native.find(e => e.period === 1 && e.type === 'fine');
        return { clock: H.game.clock, period: H.game.period, state: H.game.state, score: H.teams.map(t => t.score),
          voices: live.audioEvents.length, done: !!horn && performance.now() > horn.observedAt + 2200
            && !H.telecronaca.getDebug().engine?.active
            && live.audioEvents.every(c => c.endedAt != null) };
      });
      if (Date.now() >= nextLog || progress.done) {
        console.log(JSON.stringify({ wallSeconds: (Date.now() - startedWall) / 1000, ...progress }));
        nextLog = Date.now() + 20000;
      }
      if (progress.done) break;
      if (Date.now() - startedWall > 20 * 60 * 1000) throw new Error('Sirena o fine della battuta assenti dopo 20 minuti');
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  } else {
    while (Date.now() - startedWall < seconds * 1000) {
      await new Promise(resolve => setTimeout(resolve, Math.min(10000, seconds * 1000 - (Date.now() - startedWall))));
      const progress = await page.evaluate(() => ({ state: window.__pallanuoto.game.state,
        gameTime: window.__pallanuoto.game.time, period: window.__pallanuoto.game.period,
        score: window.__pallanuoto.teams.map(t => t.score), voices: window.__liveCapture.audioEvents.length }));
      console.log(JSON.stringify({ wallSeconds: Math.round((Date.now() - startedWall) / 1000), ...progress }));
    }
  }
  const output = JSON.parse(await page.evaluate(async () => {
    clearInterval(window.__liveTraceTimer); window.__liveTraceSample();
    const H = window.__pallanuoto, endedAt = performance.now();
    const audioFiles = await window.__liveCapture.stop();
    const final = { state: H.game.state, gameTime: H.game.time, clock: H.game.clock, period: H.game.period,
      score: H.teams.map(t => t.score), bodyCount: H.allPlayers.length,
      gpu: { calls: H.renderer.info.render.calls, triangles: H.renderer.info.render.triangles },
      debug: H.telecronaca.getDebug() };
    return JSON.stringify({ trace: window.__liveTrace, audioEvents: window.__liveCapture.audioEvents, vociSenzaBattuta: window.__liveCapture.vociSenzaBattuta, audioFiles, endedAt, final });
  }));
  const audioFiles = [];
  for (let i = 0; i < output.audioFiles.length; i++) {
    const file = output.audioFiles[i], filePath = save.replace(/\.json$/, `-mix-${i + 1}.webm`);
    const data = Buffer.from(file.data.slice(file.data.indexOf(',') + 1), 'base64');
    await fs.writeFile(filePath, data); const { data: ignored, ...info } = file;
    audioFiles.push({ ...info, path: filePath, actualBytes: data.length });
  }
  const clips = output.audioEvents.map(clip => {
    const elapsed = Math.max(0, (clip.audioStoppedAt ?? clip.audioEndedAt ?? output.final.debug.audio.currentTime ?? 0) - clip.audioStartedAt);
    const duration = clip.bufferDuration ?? 0;
    const playedSeconds = clip.stoppedAt == null && clip.endedAt == null ? null : Math.min(duration, elapsed);
    const stopLog = output.trace.logs.find(e => e.eventId === clip.eventId && e.phraseId === clip.phraseId
      && e.time >= clip.startedAt && !['played', 'clip-warming', 'silence-gap', 'family-cooldown', 'phrase-cooldown'].includes(e.reason));
    return { ...clip, playedSeconds, completed: clip.endedAt != null && playedSeconds + .08 >= duration,
      cut: playedSeconds != null && playedSeconds + .08 < duration, stopReason: stopLog?.reason ?? null,
      onsetLatencyMs: Number.isFinite(clip.sourceEventTime) ? clip.startedAt - clip.sourceEventTime : null };
  });
  const summary = { label, squadre, tempoIntero: wholePeriod, partenza: fromCold ? 'durante il caricamento' : 'archivio completo', capturedWallSeconds: (output.endedAt - initial.traceStartedAt) / 1000,
    realTime: true, realAudioContext: true, nativeRafPreserved: true, drawingDisabled: withoutDrawing,
    gpuDisabled: withoutGpu, qualitaGrafica: withoutGpu ? 'fluida' : 'automatica', source: 'existing dist, no build by this probe',
    gameSeconds: output.final.gameTime, score: output.final.score, spoken: clips.length,
    voices: Object.fromEntries(['play_by_play', 'analyst'].map(voice => [voice, clips.filter(c => c.speaker === voice).length])),
    completed: clips.filter(c => c.completed).length, cut: clips.filter(c => c.cut).length,
    unfinishedAtCaptureEnd: clips.filter(c => c.playedSeconds == null).length,
    nameCalls: clips.filter(c => c.kind === 'player_name' || c.kind === 'azione_con_nome').length,
    uniqueTexts: new Set(clips.map(c => c.text)).size,
    partialNameCalls: clips.filter(c => (c.kind === 'player_name' || c.kind === 'azione_con_nome') && c.cut).length,
    cinematicReplayObserved: output.trace.stateChanges.some(s => s.replay?.fase === 'replay'),
    explicitLimits: ['Nessun ascolto umano certificato.', 'Il mix è registrato dal grafo WebAudio del browser, non da microfono o telefono.',
      'Le osservazioni degli eventi non pronunciati sono campionate ogni 200 ms; start/stop delle voci sono intercettati esattamente.',
      'Seed fisso ma RAF reale: due partite non sono automaticamente confronti fisici fotogramma per fotogramma.',
      ...(withoutDrawing ? ['La preparazione del disegno disabilitata impedisce al runtime di archiviare il replay cinematico; esultanze/diretta restano, ma questa modalità non verifica il commento tecnico del replay.'] : [])] };
  const report = { checked: new Date().toISOString(), method: `Partita CPU contro CPU con RAF nativo e clock WebAudio reale; nessun __step accelerato, nessun comando di salto replay.${withoutDrawing ? ' Renderer.render e preparazione del disegno disabilitati; corpi/fisica/IA/scelte restano attivi. Il runtime interrompe il replay cinematico privo di archivio: questa modalità verifica solo la telecronaca live e le esultanze. Non è benchmark grafico.' : withoutGpu ? ' Solo renderer.render disabilitato; preparazione dei corpi e archivio replay attivi. Non è benchmark grafico.' : ''}`,
    seed, initial, summary, clips, audioFiles, ...output, pageErrors, externalRequests };
  delete report.audioFiles; report.audioFiles = audioFiles;
  await fs.writeFile(save, JSON.stringify(report, null, 2) + '\n');
  assert.deepEqual(pageErrors, []); assert.deepEqual(externalRequests, []);
  assert.deepEqual(output.vociSenzaBattuta, [], 'File vocali riprodotti senza una battuta riconosciuta');
  assert.equal(output.final.bodyCount, 14); assert.ok(clips.length > 0);
  console.log('PASS sonda live:', JSON.stringify(summary));
  console.log('Report:', save);
} finally {
  await context.close(); await browser.close(); await server.httpServer.close();
}
