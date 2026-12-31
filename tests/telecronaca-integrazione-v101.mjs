import { attendiArchivio } from '../strumenti/confronto-telecronaca/attendi-archivio.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import { leggiPreferenze, disponibileTelecronaca, frasiRegistrate } from '../src/telecronaca/avvio.js';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';
import { convocatiNomi } from '../src/telecronaca/nomi.js';

assert.equal(disponibileTelecronaca('', ''), true);
assert.equal(disponibileTelecronaca('?telecronaca=1', ''), true);
assert.equal(disponibileTelecronaca('', '1'), true);
assert.equal(disponibileTelecronaca('?telecronaca=0', ''), false);
assert.equal(disponibileTelecronaca('', '0'), false);
assert.equal(disponibileTelecronaca('?telecronaca=0', '1'), false);
assert.equal(disponibileTelecronaca('?telecronaca=1', '0'), false);
assert.deepEqual(leggiPreferenze({ getItem: () => '{oops' }), { enabled: false, volume: .8, frequency: 'normale' });
assert.deepEqual(leggiPreferenze({ getItem: () => '{"enabled":true,"volume":9,"frequency":"wrong"}' }), { enabled: true, volume: 1, frequency: 'normale' });
const manifest = JSON.parse(fs.readFileSync(new URL('../src/telecronaca/dati/audio-v123.json', import.meta.url), 'utf8'));
const catalog = JSON.parse(fs.readFileSync(new URL('../src/telecronaca/dati/frasi-audio-v123.json', import.meta.url), 'utf8'));
const names = JSON.parse(fs.readFileSync(new URL('../src/telecronaca/dati/nomi-audio-v121.json', import.meta.url), 'utf8'));
const leggiJSON = path => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), 'utf8'));
const diretta = leggiJSON('../src/telecronaca/dati/diretta207.json');
const bordovasca = leggiJSON('../src/telecronaca/dati/bordovasca.json');
const azioni = leggiJSON('../src/telecronaca/dati/azioni-live218.json');
const bordocampo = leggiJSON('../src/telecronaca/dati/diretta-estesa218.json');
import { azioniDecisive, nomiConAzione, vociSquadre } from '../src/telecronaca/dati/voci-di-gara.js';
const raccordi = leggiJSON('../src/telecronaca/dati/raccordi218.json');
const nomiInterpretati = leggiJSON('../src/telecronaca/dati/nomi-interpretati.json');
const storico = { schedeStoriche: leggiJSON('../src/telecronaca/dati/schede-storiche.json'),
  audioStorico: leggiJSON('../src/telecronaca/dati/audio-storico.json'),
  nazionali: leggiJSON('../src/dati/squadre.json').squadre.map(squadra => squadra.codice) };
const phrases = catalog.phrases;
const recorded = frasiRegistrate(phrases, manifest.clips);
assert.equal(recorded.length, manifest.clips.length, 'ogni registrazione runtime ha una frase intera esatta');
assert.ok(recorded.every(p => manifest.clips.some(c => c.phraseId === p.id && c.speaker === p.speaker && c.text === p.text)));
const audioKey = c => JSON.stringify([c.speaker, c.text, c.audioId ?? null]);
const risultatiRegistrati = new Map(azioniDecisive.phrases.filter(p => p.semanticGroup?.startsWith('gol:punteggio:'))
  .map(p => [p.id, p.requiredFacts.find(f => f.startsWith('score.afterForScorer.')).slice('score.afterForScorer.'.length)]));
assert.equal(risultatiRegistrati.size,1210);
const urlClip = c => new URL(c.url,server.resolvedUrls.local[0]).href;
const risposteDiStudio = new Set(storico.schedeStoriche.schede.filter(s => s.soloInDialogo).map(s => s.id));
const packFor = teams => {
  assert.equal(convocatiNomi(teams).length, 28, 'i convocati delle due nazionali comprendono i28 tra acqua e panchina');
  const selected = catalogoPartita({ catalog, manifest, diretta, bordovasca, azioni, bordocampo, raccordi, azioniDecisive, nomi: names, nomiInterpretati, nomiConAzione, vociSquadre, teams, ...storico });
  const catalogoIntero = selected.manifest.clips;
  const incisioni = new Set(catalogoIntero.map(audioKey));
  assert.equal(incisioni.size, catalogoIntero.length, 'nessun file duplicato nel catalogo');
  assert.ok([...selected.phrases,...selected.storiche].every(p => incisioni.has(audioKey(p))),
    'ogni testo ha una registrazione, comprese le risposte del prepartita');
  // Il copione indica quali risposte necessitano della domanda. La prova
  // ricava da quel dato, indipendentemente dal mixer, gli URL da scaricare.
  const studio = catalogoIntero.filter(c => risposteDiStudio.has(c.id));
  const clips = catalogoIntero.filter(c => !risposteDiStudio.has(c.id));
  const storiche = selected.storiche.filter(s => !risposteDiStudio.has(s.id));
  // Anche con una rete lenta i primi download devono coprire lo scatto e
  // gli esiti, i convocati delle due squadre e i diversi racconti sul passaggio.
  const partenza = clips.slice(0, 40);
  for (const evento of ['period_start', 'goal', 'save', 'shot', 'pass', 'sprint_won']) {
    assert.ok(partenza.some(c => c.event === evento), evento);
  }
  for (const t of teams) {
    const codice = t.codice || t.short || t.code;
    assert.ok(partenza.some(c => selected.phrases.some(p => p.clipId === c.id && p.subject?.id.startsWith(codice + ':'))), codice);
  }
  assert.ok(partenza.some(c => diretta.clips.some(p => p.id === c.id && p.event === 'pass')));
  return { ...selected, clips, storiche, studio, base:clips.filter(c => !risultatiRegistrati.has(c.id)),
    punteggi:clips.filter(c => risultatiRegistrati.has(c.id)), clubClips: clips.filter(c => c.teamCode), nameClips: clips.filter(c => c.event === 'player_name'),
    nameSubjectIds: [...new Set(selected.phrases.filter(p => p.kind === 'player_name').map(p => p.subject.id))].sort() };
};
const clipCount = new Set(manifest.clips.map(audioKey)).size;
const commonMatchClips = clipCount + diretta.clips.length + bordovasca.clips.length + azioni.clips.length + bordocampo.clips.length + raccordi.clips.length + azioniDecisive.clips.length;
assert.equal(clipCount, 2300, 'edizione completa: 390 frasi conservate e 1910 nuove registrazioni');
assert.equal(manifest.clips.length, clipCount, 'ogni enunciato ha una sola registrazione');
assert.equal(catalog.phrases.length, clipCount, 'tutti i 2300 testi entrano nel catalogo registrato');
assert.equal(recorded.length, clipCount, 'nessuna delle 2300 frasi perde la propria clip esatta');
assert.equal(names.clips.length, 477, 'lotto finale completo dei cognomi, filtrato per partita');
if (!process.argv.includes('--no-build')) await build({ logLevel: 'warn' });
assert.ok(fs.existsSync(new URL('../dist/index.html', import.meta.url)),
  'Build dist assente: eseguire npm run build prima del test con --no-build.');
const server = await preview({ logLevel: 'warn', preview: { host: '127.0.0.1', port: 4391 } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const results = {}, coldPlays = [];
const maxDecodedBytes = 24 * 1024 * 1024, maxEncodedBytes = 12 * 1024 * 1024, maxPersistentBytes = 192 * 1024 * 1024;
function checkCacheBudgets(audio) {
  assert.equal(audio.maxDecodedBytes, maxDecodedBytes); assert.equal(audio.maxEncodedBytes, maxEncodedBytes);
  assert.ok(audio.decodedBytes <= maxDecodedBytes && audio.peakDecodedBytes <= maxDecodedBytes);
  assert.ok(audio.peakReservedDecodedBytes <= maxDecodedBytes, 'anche il decode in corso rientra nei 24 MiB PCM');
  assert.ok(audio.encodedBytes <= maxEncodedBytes && audio.peakEncodedBytes <= maxEncodedBytes, 'compressi e copie temporanee rientrano nei 12 MiB RAM');
  assert.equal(audio.maxPersistentBytes, maxPersistentBytes);
  assert.ok(audio.persistentBytes <= maxPersistentBytes, 'archivio locale compresso entro 192 MiB su disco');
}
async function settleAudio(page, idAtteso = null) {
  // Durante la decodifica l’orologio guidato della prova resta fermo. Quando
  // aspettiamo un fischio, il respiro fra le voci e il TTL seguono tempo reale.
  await page.waitForFunction(id => {
    const tc = window.__pallanuoto.telecronaca, misura = window.__attesaFischio;
    if (id) {
      const ora = window.__orologioReale(), inDecode = tc.getDebug().audio.warming > 0;
      if (!misura.inDecode && !inDecode) misura.trascorso += Math.max(0, ora - misura.ultimo);
      misura.ultimo = ora;
      window.__frame = misura.fotogramma + Math.floor(misura.trascorso * 60 / 1000);
    }
    tc.poll();
    const d = tc.getDebug();
    if (id) misura.inDecode = d.audio.warming > 0;
    if (!d.audio?.prepared || d.audio.warming) return false;
    return !id || d.memory.history.some(e => e.eventId === id && e.speaker === 'play_by_play')
      || !d.engine.queue.some(q => q.event.id === id);
  }, idAtteso, { timeout: 60000, polling: 50 });
  const debug = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug());
  const active = debug.engine.active;
  if (active && debug.engine.log.some(e => e.reason === 'clip-warming'
      && e.eventId === active.eventId && e.phraseId === active.phraseId)) {
    coldPlays.push({ eventId: active.eventId, phraseId: active.phraseId,
      speaker: active.speaker, type: active.sourceEvent.type });
  }
  return debug;
}
const playedAt = (debug, eventId, speaker) => debug.engine.log.findLast(e => e.reason === 'played'
  && e.eventId === eventId && e.speaker === speaker);
function riprodottaPerEvento(debug, evento, speaker, catalogo) {
  if (!evento) return null;
  const played = playedAt(debug, evento.id, speaker);
  return played && catalogo.some(p => p.id === played.phraseId && p.event === evento.type && p.speaker === speaker) ? played : null;
}
const ripetizioniNative = Number(process.argv.find(arg => arg.startsWith('--ripetizioni-native='))?.split('=')[1] ?? 1);
assert.ok(Number.isSafeInteger(ripetizioniNative) && ripetizioniNative > 0);
async function verificaFischiNativi(page, selected) {
  const ascoltate = [];
  for (const tipo of ['timeout', 'ordinary_foul', 'exclusion']) {
    const stimolo = await page.evaluate(tipo => {
      const H = window.__pallanuoto, t = H.teams[0], c = t.players[1], d = H.teams[1].players[1];
      window.__frame += 15 * 60;
      H.replay.interrompiReplay(); Object.assign(H.game, { state: 'play', after: null, penalty: null, shot: 20 });
      c.x = -t.dir * 5; c.z = 0; d.pf = 0; d.excluded = false;
      H.regole.giveBall(c); H.telecronaca.poll();
      const prima = H.telecronaca.getDebug();
      if (tipo === 'timeout') { t.timeouts = 2; H.regole.timeout(t); }
      else if (tipo === 'ordinary_foul') H.regole.foul(d, c);
      else H.regole.exclude(d, c, 'trattenuta');
      H.telecronaca.poll();
      const dopo = H.telecronaca.getDebug(), evento = dopo.events.findLast(e => e.type === tipo);
      window.__attesaFischio = { fotogramma:window.__frame, ultimo:window.__orologioReale(), trascorso:0, inDecode:dopo.audio.warming > 0 };
      return { id:evento?.id, precedente:prima.events.findLast(e => e.type === tipo)?.id, avvii:prima.audio.played,
        tempo:performance.now(), eraInOnda:prima.engine.active?.sourceEvent.type, finestra:dopo.engine.context.historyWindow };
    }, tipo);
    assert.ok(stimolo.id && stimolo.id !== stimolo.precedente, `nuovo evento nativo ${tipo}`);
    const debug = await settleAudio(page, stimolo.id);
    const voce = debug.memory.history.findLast(e => e.eventId === stimolo.id && e.speaker === 'play_by_play');
    const traccia = debug.engine.log.filter(e => e.eventId === stimolo.id && !e.phraseId).slice(-3).map(e => e.reason);
    assert.ok(voce, `${tipo} ${stimolo.id}: nessuna voce di Algieba. ` + JSON.stringify({
      stimolo, traccia, attiva:debug.engine.active?.sourceEvent.type, ultime:debug.memory.history.slice(-3).map(e => [e.eventId, e.eventType, e.time]) }));
    if (tipo === 'ordinary_foul') assert.ok(voce.time >= stimolo.tempo && voce.time - stimolo.tempo < 1200,
      `inizio del fallo dopo ${voce.time - stimolo.tempo} ms`);
    assert.equal(voce.eventType, tipo);
    const primaBattuta = selected.phrases.find(p => p.id === voce.phraseId);
    assert.equal(primaBattuta?.event, tipo, `${tipo}: inciso iniziale ${voce.phraseId}`);
    assert.ok(debug.audio.played > stimolo.avvii, `${tipo}: la sorgente Web Audio è partita`);
    await page.waitForFunction(() => window.__pallanuoto.telecronaca.getDebug().audio.activeSources === 0,
      null, {timeout:10000, polling:100});
    const finita = await page.evaluate(id => window.__pallanuoto.telecronaca.getDebug().memory.history
      .findLast(h => h.eventId === id && h.speaker === 'play_by_play'), stimolo.id);
    // La memoria aggiunge il secondo frammento al momento del suo vero avvio.
    for (const parte of finita.parts ?? [finita]) {
      const p = selected.phrases.find(p => p.id === parte.phraseId);
      assert.ok(p && p.speaker === 'play_by_play' && p.text === parte.text, `${tipo}: incisione ${parte.phraseId}`);
      assert.ok(selected.clips.some(c => audioKey(c) === audioKey(p)), `${tipo}: MP3 di ${p.text}`);
    }
    ascoltate.push(finita);
  }
  return ascoltate;
}
async function open(enabled, search) {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  const page = await context.newPage(), errors = [], audioRequests = [], externalRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    const url = new URL(request.url());
    if (/^https?:$/.test(url.protocol) && url.origin !== new URL(server.resolvedUrls.local[0]).origin) externalRequests.push(url.href);
    if (/audio\/telecronaca/.test(url.href)) audioRequests.push(url.href);
  });
  await page.addInitScript(enabled => {
    window.__ritmo=1; // v1.56: qui un fotogramma vale 1/60 di secondo di gioco; il ritmo vero lo misura `npm run ritmo`
    // Conserva il timer reale solo per la misura della prova; il clock della
    // partita e della telecronaca resta quello deterministico dei fotogrammi.
    const nativeNow = performance.now.bind(performance);
    window.__orologioReale = nativeNow;
    window.__commentaryPollMs = [];
    let seed = 41; window.__randomCalls = 0;
    // Il caso editoriale rimane privato e ripetibile nella prova browser.
    Object.defineProperty(crypto, 'getRandomValues', { value: values => { values.fill(41); return values; } });
    window.__setSeed = () => { seed = 41; window.__randomCalls = 0; window.__commentaryPollMs = []; };
    window.__rnd = () => { window.__randomCalls++; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    window.__frame = 0; performance.now = () => window.__frame * 1000 / 60;
    window.requestAnimationFrame = callback => { window.__raf = callback; return 1; };
    window.__step = n => {
      const H = window.__pallanuoto, draw = H.renderer.render; H.renderer.render = () => {};
      try {
        for (let i = 0; i < n; i++) {
          window.__raf(++window.__frame * 1000 / 60);
          if (i % 15 === 0 && H.telecronaca) {
            const startedAt = enabled ? nativeNow() : 0;
            try { H.telecronaca.poll(); }
            finally { if (enabled) window.__commentaryPollMs.push(nativeNow() - startedAt); }
          }
        }
      }
      finally { H.renderer.render = draw; }
    };
    localStorage.setItem('waterpolo7-telecronaca-v1', JSON.stringify({ enabled, volume: .8, frequency: 'normale' }));
  }, enabled);
  await page.goto(server.resolvedUrls.local[0] + search, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => window.__pallanuoto?.modelloPronto && window.__raf, null, { timeout: 60000, polling: 100 });
  if (enabled) await page.evaluate(() => window.__pallanuoto.telecronaca?.ready());
  return { page, context, errors, audioRequests, externalRequests };
}
try {
  for (const mode of ['unavailable', 'default', 'active']) {
    const enabled = mode === 'active';
    const search = mode === 'unavailable' ? '?telecronaca=0' : enabled ? '?debugTelecronaca=1' : '';
    const { page, context, errors, audioRequests, externalRequests } = await open(mode !== 'default', search);
    if (mode === 'default') {
      await page.evaluate(() => document.querySelector('#vHome [data-va="opzioni"]').click());
      await page.locator('#vOpzioni.on').waitFor({ state: 'visible' });
      assert.equal(await page.locator('#telecronacaOpzioni').isVisible(), true, 'Opzioni visibili dall’URL normale');
      assert.equal(await page.locator('#tcAttiva').isChecked(), false, 'la voce resta una scelta esplicita');
      const save = process.argv.find(a => a.startsWith('--foto='))?.slice(7);
      if (save) await page.screenshot({ path: save.replace(/\.png$/, '-senza-parametri.png'), animations: 'disabled' });
    }
    await page.evaluate(() => {
      const H = window.__pallanuoto;
      H.scegliSquadre('ITA', 'HUN'); H.game.autoplay = true; H.teams.forEach(t => { t.human = false; });
      window.__setSeed(); document.getElementById('goBtn').click(); H.telecronaca?.poll();
    });
    // La simulazione comprime trenta secondi in un’unica chiamata sincrona.
    // Lascia lavorare IndexedDB e l’audio prima di bloccare il thread con i 1.800 frame.
    if (enabled) await attendiArchivio(page);
    const snapshot = await page.evaluate(() => {
      const H = window.__pallanuoto;
      window.__step(1800); H.telecronaca?.poll();
      H.__ridisegna();
      return { rngCalls: window.__randomCalls, state: H.game.state, clock: H.game.clock, period: H.game.period,
        score: H.teams.map(t => t.score), stats: H.statistiche,
        ball: ['x', 'y', 'z', 'vx', 'vy', 'vz', 'state', 'kind'].map(k => H.ball[k]),
        players: H.allPlayers.map(p => [p.x, p.z, p.fx, p.fz, p.stamina, p.pf, p.excluded, p.scheda.id]),
        roster: H.teams.map(t => ({ codice: t.codice, rosa: t.rosa.map(p => ({ id: p.id, nome: p.nome })) })),
        gpu: { calls: H.renderer.info.render.calls, triangles: H.renderer.info.render.triangles },
        debug: H.telecronaca ? { ...H.telecronaca.getDebug(), nativePollMs: window.__commentaryPollMs.slice() } : null };
    });
    assert.equal(snapshot.players.length, 14, 'i corpi dei giocatori restano14');
    // Seme 41, 1.800 frame. Al fischio ITA #2 (frame 1106) si chiude subito il passo di gioco vivo.
    // Se lo si lascia proseguire per gli atleti restanti tornano le 954 estrazioni della versione precedente.
    // La baseline è rilevata a telecronaca disabilitata; ogni modalità riproduce anche il medesimo stato completo.
    // v1.61: 1399 → 1367, i difensori che riprendono la posizione cambiano le scelte successive.
    // v1.65: 1367 → 672, il marcatore che nuota sul taglio cambia l'azione: l'Ungheria perde palla dopo 10 s invece di tenerla per 20.
    // v1.73: 672 → 928, il marcatore in anticipo e il lato aperto della boa: l'Italia guadagna un'espulsione dopo 12,8 s, prima tirava a 7,8.
    // v1.74: 928 → 988, l'Italia recupera palla dopo 12,6 s e riparte con l'apertura al centro.
    // v1.75: 988 → 1015, a 19 s l'Ungheria passa a zona 3: l'azione dell'Italia finisce con un fallo e un altro tiro, non con quello del 9.
    // v1.76: 1015 → 968, a 11,5 s il 2 dell'Italia è a fianco del 4 dell'Ungheria: prima il contrasto gli dava la palla, ora è un tentativo
    // sulla bracciata che non riesce e l'azione dell'Ungheria va avanti fino al tiro.
    // v1.77: 968 → 747, a 13,6 s l'Ungheria ha l'uomo in più: i pali restano scaglionati, il 3 si muove con la palla e la fa girare, prima la perdeva con un fallo in attacco.
    // v1.83: 747 → 883, a 16,6 s il 2 dell'Ungheria, marcato stretto dal pressing, va verso la porta e torna fuori: il passaggio che prima gli
    // arrivava a 17,6 s non parte e il centroboa, rimasto nei 2 metri dopo la respinta, prende controfallo. Fino a lì le due partite sono identiche.
    // v1.84: 883 → 1628, a 7,2 s il 3 dell'Ungheria riparte con un avversario vicino e valuta sforbiciata e dribbling: 4 estrazioni in più prima
    // del primo passaggio (7,8 s), che esce un po' diverso. Fino a lì le due partite sono identiche; poi l'Ungheria tiene la palla per 22 s
    // invece di tirare a 14,6 e a 24,6 il suo centroboa si stacca sul dorso.
    // v1.87: 1628 → 995, lo scatto più lento: allo scatto iniziale il 3 dell'Ungheria arriva sulla palla a 4,7 s invece che a 4,2. Le posizioni
    // sono diverse dal primo fotogramma di gioco; l'Ungheria fa girare la palla e segna con il centroboa a 17,9 s, prima aveva ancora la palla.
    // v1.89: 995 → 1212, chi passa si gira verso il compagno: la palla parte da un punto un po' diverso e le azioni dopo cambiano.
    // v2.05: 1212 → 1261, il portiere torna in porta a nuoto dopo lo scatto d'inizio: nei primi 2 s è in un punto un po' diverso e guarda lungo la
    // linea di porta; le azioni dopo cambiano.
    // v2.11: 1261 → 1018, scivolamento all'indietro con la palla protetta: chi ha la palla ed è pressato davanti tira a sorte se scivolare
    // (INDIETRO.computer): dalla prima palla tenuta sotto pressing le estrazioni cambiano e le azioni dopo vanno in un altro modo.
    // v2.77: 1018 → 1498, il posto preso: a 13,5 s il 2 che attacca resta fermo più di un secondo con la palla sul posto di un compagno e se lo
    // tiene, a 15,7 s lo fa il 4; i compagni vanno al posto rimasto libero e le azioni dopo vanno in un altro modo.
    assert.equal(snapshot.rngCalls, 1498, 'v2.77: numero di estrazioni nelle stesse 1.800 iterazioni');
    const selected = packFor(snapshot.roster);
    assert.ok(snapshot.gpu.calls < 100 && snapshot.gpu.triangles < 150000, 'budget iPhone nella sequenza di gioco');
    if (mode === 'unavailable') {
      assert.equal(snapshot.debug, null); assert.equal(audioRequests.length, 0, 'flag spento: nessun audio scaricato');
      assert.equal(await page.locator('#telecronacaOpzioni').count(), 0);
      results.baseline = snapshot;
    } else if (mode === 'default') {
      assert.equal(audioRequests.length, 0, 'pannello disponibile, voce spenta: nessun file vocale');
      assert.equal(snapshot.debug.preferences.enabled, false);
      assert.equal(snapshot.debug.engine, undefined);
      assert.equal(snapshot.debug.audio, undefined);
      assert.equal(snapshot.debug.performance.polls, 0, 'nessun timer del commento prima dell’attivazione');
      const baseline = { ...results.baseline }, inactive = { ...snapshot }; delete baseline.debug; delete inactive.debug;
      assert.deepEqual(inactive, baseline, 'pannello disponibile e voce spenta non cambiano la partita');
      await page.evaluate(() => {
        const H = window.__pallanuoto;
        H.replay.interrompiReplay(); window.__step(1);
        if (H.game.state !== 'paused') H.pausa();
        document.querySelector('#vPausa [data-va="opzioni"]').click();
        document.getElementById('tcAttiva').click();
      });
      await page.evaluate(() => window.__pallanuoto.telecronaca.ready());
      await attendiArchivio(page);
      const activated = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug());
      assert.equal(activated.audio.manifestClips, selected.clips.length);
      assert.equal(activated.audio.availableClips, activated.audio.scheduledClips);
      assert.equal(activated.audio.deferredClips,1210);
      assert.ok(activated.audio.availableClips >= selected.base.length && activated.audio.availableClips <= selected.base.length+15);
      assert.ok(activated.audio.cachedClips > 0 && activated.audio.cachedClips < activated.audio.availableClips, 'la preparazione decodifica solo una parte del repertorio');
      assert.equal(activated.rosterKey, selected.rosterKey);
      assert.equal(activated.preferences.enabled, true);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('waterpolo7-telecronaca-v1')).enabled), true);
      await page.evaluate(() => document.getElementById('tcAttiva').click());
      const stopped = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug());
      assert.equal(stopped.engine, undefined); assert.equal(stopped.audio, undefined);
      assert.equal(stopped.preferences.enabled, false);
      results.defaultOptions = { visibleWithoutQuery: true, initiallyOff: true, downloadsBeforeOptIn: 0,
        simulationUnchanged: true, optInPreparesClips: activated.audio.availableClips, initialDecodedClips: activated.audio.cachedClips, optOutDisposesRuntime: true };
    } else {
      const baseline = { ...results.baseline }, active = { ...snapshot }; delete baseline.debug; delete active.debug;
      assert.deepEqual(active, baseline, '30 secondi reali, RNG, statistiche, palla e14corpi identici con telecronaca attiva');
      const samplesMs = snapshot.debug.nativePollMs, sortedMs = samplesMs.slice().sort((a, b) => a - b);
      assert.equal(samplesMs.length, 120, 'misura reale dei120poll separati durante i30s confrontati');
      assert.ok(samplesMs.every(value => Number.isFinite(value) && value >= 0));
      const pollTiming = { clock: 'native-performance.now', scope: 'synchronous-commentary-poll', samples: samplesMs.length, samplesMs,
        p95Ms: sortedMs[Math.ceil(sortedMs.length * .95) - 1], maxMs: sortedMs.at(-1), totalMs: samplesMs.reduce((sum, value) => sum + value, 0) };
      await attendiArchivio(page);
      const prepared = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug().audio);
      assert.equal(prepared.manifestClips, selected.clips.length); assert.equal(prepared.availableClips, prepared.scheduledClips);
      assert.equal(prepared.deferredClips, 1210);
      assert.ok(prepared.cachedClips > 0 && prepared.cachedClips < prepared.availableClips, 'il repertorio completo non è tenuto tutto in PCM');
      assert.equal(prepared.errors, 0); assert.equal(prepared.decodeSampleRate, 24000);
      checkCacheBudgets(prepared);
      assert.equal(prepared.complete, true, 'tutti i file previsti per questo stato sono disponibili offline');
      assert.equal(prepared.storeStatus, 'available');
      assert.equal(prepared.persistentClips, prepared.scheduledClips, 'enunciati, nomi e risultati previsti si trovano su disco');
      assert.ok(prepared.encodedEvictions > 0, 'il libro completo supera la RAM compressa e viene gestito dal disco');
      assert.ok(prepared.decodedBytes > 0 && prepared.decodedBytes <= 24 * 1024 * 1024);
      assert.ok(prepared.peakDecodedBytes <= 24 * 1024 * 1024);
      assert.ok(prepared.encodedBytes > 0 && prepared.encodedBytes <= 12 * 1024 * 1024);
      assert.equal(audioRequests.length, prepared.availableClips, 'una richiesta per registrazione effettivamente archiviata');
      assert.ok(audioRequests.every(url => url.startsWith(new URL('audio/telecronaca/', server.resolvedUrls.local[0]).href)), 'solo registrazioni del pacchetto locale');
      const scoreByURL = new Map(selected.punteggi.map(c => [urlClip(c),risultatiRegistrati.get(c.id)]));
      const previsti = new Set();
      for (const [a,b] of [[0,0],...snapshot.debug.events.flatMap(e => Array.isArray(e.context?.score) ? [e.context.score] : []),snapshot.score]) {
        previsti.add((a+1)+'-'+b); previsti.add((b+1)+'-'+a);
      }
      assert.ok(selected.studio.length > 0, 'Italia–Ungheria ha risposte scritte per il dialogo di studio');
      const scaricati = new Set(audioRequests);
      assert.ok(selected.studio.every(c => !scaricati.has(urlClip(c))), 'la diretta non scarica le risposte di studio');
      const punteggiRichiesti = audioRequests.filter(url => scoreByURL.has(url));
      assert.ok(punteggiRichiesti.length >= 5 && punteggiRichiesti.every(url => previsti.has(scoreByURL.get(url))),
        'la partita prepara i risultati raggiungibili nelle due direzioni');
      assert.deepEqual(audioRequests.filter(url => !scoreByURL.has(url)).sort(),selected.base.map(urlClip).sort(),
        'tutti i file comuni e quelli dei convocati appartengono alla rosa selezionata');
      assert.equal(new Set(audioRequests).size,audioRequests.length);
      const initialDebug = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug());
      assert.equal(initialDebug.rosterKey, selected.rosterKey);
      assert.deepEqual(initialDebug.nameSubjectIds.slice().sort(), selected.nameSubjectIds);
      assert.equal(selected.nameSubjectIds.length, 28); assert.equal(selected.nameClips.filter(c => !c.delivery).length, 28);
      assert.equal(prepared.manifestClips, commonMatchClips + selected.clubClips.length + selected.nameClips.length + selected.storiche.length, 'solo nomi e storie pertinenti alla partita');
      assert.ok(selected.storiche.length > 0 && selected.storiche.length < storico.audioStorico.clips.length);
      // v1.81: nelle Opzioni solo le scelte; sotto compare una riga solo se le voci non si caricano
      assert.equal(await page.locator('#tcStato').isHidden(), true, 'niente messaggi di stato quando tutto funziona');
      const beforeNetwork = audioRequests.length;
      await context.setOffline(true);
      await page.waitForFunction(() => window.__pallanuoto.telecronaca.getDebug().audio.activeSources === 0,
        null, { timeout: 60000, polling: 100 });
      let spokenName;
      for (let attempt = 0; attempt < 12 && !spokenName; attempt++) {
        const action = await page.evaluate(attempt => {
          const H = window.__pallanuoto, p = H.teams[0].players[1 + attempt % 6];
          window.__frame += 15 * 60;
          H.replay.interrompiReplay(); Object.assign(H.game, { state: 'play', after: null, penalty: null, shot: 20 });
          p.x = p.team.dir * (12.5 - 6); p.z = 0; p.freeThrow = false; p.pressatoUntil = 0;
          H.regole.giveBall(p); H.telecronaca.poll(); H.prova.doShoot(p, 1); H.telecronaca.poll();
          return { expectedId: `${p.team.codice}:${p.scheda.id}`, debug: H.telecronaca.getDebug() };
        }, attempt);
        action.debug = await settleAudio(page);
        const active = action.debug.engine.active;
        const heard = active && action.debug.memory.history.findLast(entry => entry.id === active.id);
        const name = (heard?.parts ?? [heard]).find(part => part?.kind === 'player_name');
        if (name) {
          assert.equal(active.sourceEvent.type, 'shot'); assert.equal(name.subjectId, action.expectedId);
          assert.equal(active.sourceEvent.subjectIds.shooter, action.expectedId, 'il cognome appartiene al tiratore congelato, non al corpo riusato');
          assert.ok(active.sourceEvent.facts.includes('shot.actualRelease'));
          const clip = selected.nameClips.find(c => audioKey(c) === audioKey(name) && c.subjectIds.includes(action.expectedId));
          assert.ok(clip); assert.equal(name.phraseId, `${clip.phraseId}:shot:${action.expectedId}`);
          assert.equal(action.debug.audio.activeSources, 1, 'il cognome ha una sorgente WebAudio realmente avviata');
          spokenName = { eventId: active.eventId, phraseId: name.phraseId, text: name.text,
            speaker: name.speaker, subjectId: name.subjectId, sourceType: active.sourceEvent.type };
        }
        await page.waitForFunction(() => window.__pallanuoto.telecronaca.getDebug().audio.activeSources === 0,
          null, { timeout: 60000, polling: 100 });
      }
      assert.ok(spokenName, 'almeno un cognome registrato viene pronunciato durante una vera azione');
      assert.equal(audioRequests.length, beforeNetwork, 'il cognome gioca dalla cache anche offline');
      let goal,goalPlayed,replay,replayPlayed,replayEvent,distanzaRilascio;
      // La regia conserva una possibilità di silenzio anche nel replay. La
      // prova richiede una risposta vera entro otto gol, senza imporre B al motore.
      for (let attempt = 0; attempt < 8 && !replayPlayed; attempt++) {
        distanzaRilascio = await page.evaluate(() => {
          const H = window.__pallanuoto, p = H.teams[0].players[1];
          window.__frame += 130 * 60;
          H.replay.interrompiReplay(); H.game.state = 'play'; H.game.penalty = null;
          H.replay.forzaRegistrazione = true;
          // Un tiro reale da9m fornisce un fatto tecnico controllabile. Il
          // vantaggio ampio evita una seconda analisi del solo punteggio.
          H.teams[0].score = Math.max(H.teams[0].score, H.teams[1].score + 3);
          H.game.autoplay=false; p.team.human=true; H.game.shot=28;
          Object.assign(p,{x:p.team.dir*(12.5-9),z:0,vx:0,vz:0,act:null,charging:false,freeThrow:false,pressatoUntil:0});
          for(const d of H.teams[1].players) d.z=7;
          // Il commento tecnico richiede immagini del tiro. Registra la
          // preparazione e il volo prima di predisporre l’esito di questa prova.
          H.regole.giveBall(p); H.__setCtrl(p); H.telecronaca.poll(); window.__step(55);
          H.prova.doShoot(p, 1); H.telecronaca.poll(); window.__step(9);
          if(H.ball.state!=='flight'||H.ball.shooter!==p||!(H.ball.tiroReplay?.distanza>8)) throw Error('Volo del tiro da 9 m mancante');
          const distanza=H.ball.tiroReplay.distanza;
          Object.assign(H.ball,{inRete:true,x:p.team.dir*12.6,z:0,y:.45});
          H.regole.goalScored(p.team); H.telecronaca.poll();
          return distanza;
        });
        goal = await settleAudio(page);
        const goalEvent = goal.events.findLast(event => event.facts.includes('goal.confirmed'));
        assert.ok(goalEvent, 'annuncio nativo del gol tradotto');
        // La voce del tiro può ancora chiudere l'ultima sillaba. Attendiamo
        // l'annuncio di questo gol sul vero clock Web Audio, mantenendo fermo il replay.
        await page.waitForFunction(id => {
          const tc = window.__pallanuoto.telecronaca;
          tc.poll();
          return tc.getDebug().engine.log.some(e => e.reason === 'played'
            && e.eventId === id && e.speaker === 'play_by_play');
        }, goalEvent.id, { timeout: 5000, polling: 20 });
        goal = await settleAudio(page);
        goalPlayed = playedAt(goal, goalEvent.id, 'play_by_play');
        assert.ok(goalPlayed && goalPlayed.eventId === goalEvent.id, 'gol reale passa a una variante Algieba registrata');
        assert.equal(audioRequests.length, beforeNetwork, 'nessun download per commentare il gol');
        await page.waitForFunction(() => window.__pallanuoto.telecronaca.getDebug().audio.activeSources === 0, null, { timeout: 10000, polling: 100 });
        await page.evaluate(() => {
          const H = window.__pallanuoto;
          // La spiegazione deve usare il gol congelato, anche quando i valori
          // live rappresentano ormai un'altra distanza e un altro gesto.
          H.ball.tiroReplay = { ...H.ball.tiroReplay, distanza: 2, tipo: 'sciarpa' };
          window.__step(160); H.telecronaca.poll();
        });
        replay = await settleAudio(page);
        replayEvent = replay.events.findLast(event => event.type === 'replay');
        replayPlayed = riprodottaPerEvento(replay, replayEvent, 'analyst', selected.phrases);
      }
      if (!replayPlayed) console.log('DIAGNOSI replay', JSON.stringify({ phase: replay.engine.context.phase, events: replay.events.map(e => [e.id,e.type,e.context.phase]), log: replay.engine.log.slice(-15), memory: replay.memory, audio: replay.audio }));
      assert.ok(replayPlayed, 'Orus risponde durante il replay con una registrazione locale');
      assert.equal(replayPlayed.eventId, replayEvent?.id, 'risponde al replay attuale');
      assert.equal(replayPlayed.chainId, goalPlayed.chainId, 'la risposta resta collegata alla stessa azione del gol');
      assert.ok(replayEvent.facts.includes('replay.confirmedGoalAction'));
      assert.ok(replayEvent.facts.includes('shot.distanceAtReleaseAboveConfiguredLongRangeThreshold'),
        'il replay conserva il tiro da fuori: '+JSON.stringify({facts:replayEvent.facts,shot:replayEvent.shot}));
      assert.equal(replayEvent.facts.includes('shot.actualCloseRangeOrigin'), false);
      assert.equal(replayEvent.facts.includes('shot.gesture.sciarpa'), false);
      const eligibleTechnical = selected.phrases.filter(p => p.event === 'replay' && p.speaker === 'analyst' && p.requiredFacts.some(f => f.startsWith('shot.'))
        && p.requiredFacts.every(fact => replayEvent.facts.includes(fact)));
      for (const part of replay.engine.active?.parts ?? [replayPlayed]) {
        const analysis = selected.phrases.find(p => p.id === part.phraseId);
        assert.ok(analysis?.requiredFacts.every(fact => replayEvent.facts.includes(fact)),
          'ogni parte della chiamata di Orus usa soltanto fatti verificati');
      }
      assert.ok(eligibleTechnical.length > 0);
      assert.ok(eligibleTechnical.some(p => p.id === replayPlayed.phraseId), 'Orus analizza la conclusione effettiva con la nuova registrazione tecnica');
      assert.equal(replay.engine.active?.speaker, 'analyst'); assert.equal(replay.audio.activeSources, 1);
      assert.equal(replay.engine.active.sourceEvent.shot.distance, distanzaRilascio,'Orus usa la distanza effettiva al rilascio');
      assert.equal(replay.engine.context.ball.shot.distance, 2, 'i metadati live mutati non sostituiscono il tiro congelato');
      const skipped = await page.evaluate(() => {
        const H = window.__pallanuoto; H.replay.richiediSaltoReplay(); window.__step(1); H.telecronaca.poll(); return H.telecronaca.getDebug();
      });
      assert.equal(skipped.engine.active, null); assert.equal(skipped.audio.activeSources, 0, 'Salta interrompe subito la voce del replay');
      assert.ok(skipped.engine.queue.every(item => item.event.type !== 'replay' && !(item.analysis && item.event.chainId === replayPlayed.chainId)));
      const paused = await page.evaluate(() => {
        const H = window.__pallanuoto; H.pausa(); H.telecronaca.poll(); return H.telecronaca.getDebug();
      });
      assert.equal(paused.engine.active, null); assert.equal(paused.audio.activeSources, 0, 'pausa ferma la sorgente');
      // I casi aggiuntivi usano le funzioni reali delle regole. Il solo clock
      // della prova avanza tra una clip e l'altra, senza abbassare i silenzi.
      await page.evaluate(() => window.__pallanuoto.pausa());
      const nativePlayed = [];
      for (let giro = 0; giro < ripetizioniNative; giro++) {
        nativePlayed.push(...await verificaFischiNativi(page, selected));
      }
      console.log(`Voci native offline: ${nativePlayed.length} su ${3 * ripetizioniNative} (${ripetizioniNative} sequenze consecutive).`);
      assert.equal(audioRequests.length, beforeNetwork, 'gol, replay, time-out, fallo ed espulsione funzionano senza nuovi download');
      assert.ok(coldPlays.length > 0, 'almeno una clip non decodificata inizialmente viene scaldata e pronunciata offline');
      const offlineCache = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug().audio);
      checkCacheBudgets(offlineCache);
      assert.equal(offlineCache.complete, true, 'le clip effettivamente preparate restano disponibili offline');
      assert.ok(offlineCache.peakDecodedBytes <= 24 * 1024 * 1024);
      assert.ok(offlineCache.encodedBytes <= 12 * 1024 * 1024);
      assert.equal(offlineCache.errors, 0);
      await context.setOffline(false);
      await page.evaluate(() => window.__pallanuoto.telecronaca.setEnabled(false));
      const disabled = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug());
      assert.equal(disabled.engine, undefined, 'disattivazione rimuove motore e osservatori');
      await page.evaluate(() => window.__pallanuoto.telecronaca.setEnabled(true));
      await page.evaluate(() => window.__pallanuoto.telecronaca.ready());
      await attendiArchivio(page);
      assert.equal((await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug())).errors.length, 0);
      const saved = await page.evaluate(() => {
        const H = window.__pallanuoto;
        H.tornei.creaCampagna('mondiali', 'ITA', 121);
        H.telecronaca.poll();
        return { tournaments: H.tornei.esportaSalvataggi(),
          storage: Object.fromEntries(Object.keys(localStorage).filter(k => k !== 'pallanuoto-squadre').sort().map(k => [k, localStorage.getItem(k)])),
          bodyIds: H.allPlayers.map(p => p.uid), rosterKey: H.telecronaca.getDebug().rosterKey };
      });
      assert.ok(saved.tournaments.campagne.mondiali.partite.length > 0, 'la prova conserva un vero torneo salvato');
      const beforeRosterRequests = audioRequests.length;
      const nextRoster = await page.evaluate(() => {
        const H = window.__pallanuoto; H.scegliSquadre('CRO', 'SRB'); H.telecronaca.poll();
        return H.teams.map(t => ({ codice: t.codice, rosa: t.rosa.map(p => ({ id: p.id, nome: p.nome })) }));
      });
      const nextPack = packFor(nextRoster);
      assert.notEqual(nextPack.rosterKey, saved.rosterKey, 'sono cambiate entrambe le nazionali a menu');
      await attendiArchivio(page, nextPack.rosterKey);
      const changed = await page.evaluate(() => {
        const H = window.__pallanuoto;
        return { debug: H.telecronaca.getDebug(), tournaments: H.tornei.esportaSalvataggi(),
          storage: Object.fromEntries(Object.keys(localStorage).filter(k => k !== 'pallanuoto-squadre').sort().map(k => [k, localStorage.getItem(k)])),
          bodyIds: H.allPlayers.map(p => p.uid), selected: localStorage.getItem('pallanuoto-squadre') };
      });
      assert.deepEqual(changed.tournaments, saved.tournaments, 'cambiare voci e nazionali conserva il torneo');
      assert.deepEqual(changed.storage, saved.storage, 'preferenze, formazioni e salvataggi non vengono cancellati');
      assert.equal(changed.selected, 'CRO,SRB'); assert.deepEqual(changed.bodyIds, saved.bodyIds);
      assert.equal(changed.bodyIds.length, 14); assert.equal(changed.debug.audio.availableClips, changed.debug.audio.scheduledClips);
      assert.ok(changed.debug.audio.availableClips >= nextPack.base.length && changed.debug.audio.availableClips <= nextPack.base.length + 15);
      assert.equal(changed.debug.audio.manifestClips, commonMatchClips + nextPack.clubClips.length + nextPack.nameClips.length + nextPack.storiche.length); assert.ok(nextPack.nameClips.length >= 28);
      checkCacheBudgets(changed.debug.audio);
      assert.equal(changed.debug.audio.complete, true);
      assert.equal(changed.debug.audio.persistentClips, changed.debug.audio.scheduledClips);
      assert.equal(changed.debug.audio.manifestClips, nextPack.clips.length); assert.equal(changed.debug.audio.errors, 0);
      assert.equal(changed.debug.audio.decodeSampleRate, 24000);
      assert.deepEqual(changed.debug.nameSubjectIds.slice().sort(), nextPack.nameSubjectIds, 'il nuovo motore contiene soltanto le identità convocate attuali');
      assert.ok(selected.nameSubjectIds.every(id => !changed.debug.nameSubjectIds.includes(id)), 'vecchi cognomi rimossi dalla rosa attiva');
      assert.equal(changed.debug.memory.history.length, 0, 'la ricostruzione elimina la memoria delle vecchie identità');
      const newRequests = audioRequests.slice(beforeRosterRequests);
      const allowedNextURLs = new Set(nextPack.clips.map(c => new URL(c.url, server.resolvedUrls.local[0]).href));
      assert.ok(newRequests.every(url => allowedNextURLs.has(url)), 'la nuova cache non richiede cognomi di altre nazionali');
      const nextNameURLs = nextPack.nameClips.map(c => new URL(c.url, server.resolvedUrls.local[0]).href);
      const downloaded = new Set(audioRequests.slice(0, beforeRosterRequests));
      assert.deepEqual(newRequests.filter(url => nextNameURLs.includes(url)).sort(),
        nextNameURLs.filter(url => !downloaded.has(url)).sort(),
        'vengono richiesti soltanto i file dei nuovi cognomi convocati');
      if (names.clips.length) assert.equal(nextPack.nameSubjectIds.length, 28, 'i477file globali coprono soltanto i28nomi selezionati');
      else assert.equal(changed.debug.audio.cachedClips, prepared.cachedClips, 'in attesa dei nomi la nuova rosa mantiene le registrazioni disponibili');
      // Usiamo il tabellone reale e la stessa IndexedDB appena riaperta con le due nuove rose.
      // Il clock resta fermo: osserviamo con precisione quali MP3 parte il browser a chiedere.
      const impostaPunteggio = async (score, possibili) => {
        const prima = new Set(audioRequests), confine = audioRequests.length;
        await page.evaluate(score => {
          const H = window.__pallanuoto; H.replay.interrompiReplay();
          Object.assign(H.game,{state:'play',after:null,penalty:null});
          H.teams.forEach((s,i) => { s.score=score[i]; }); H.telecronaca.poll();
        },score);
        await attendiArchivio(page,nextPack.rosterKey);
        const info = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug());
        assert.deepEqual(info.engine.context.score,score);
        assert.equal(info.audio.availableClips,info.audio.scheduledClips);
        const attesi=nextPack.punteggi.filter(c => possibili.includes(risultatiRegistrati.get(c.id))).map(urlClip);
        assert.equal(attesi.length,5*possibili.length);
        const tutte = new Set(audioRequests);
        assert.ok(attesi.every(url => tutte.has(url)),'tutte le cinque incisioni per ciascun prossimo risultato sono reperibili');
        assert.deepEqual(audioRequests.slice(confine).sort(),attesi.filter(url => !prima.has(url)).sort(),
          'IndexedDB riutilizza le incisioni presenti, la rete serve solo il prossimo tabellone');
      };
      await impostaPunteggio([0,0],['1-0']);
      await impostaPunteggio([1,0],['1-0','2-0','1-1']);
      await impostaPunteggio([1,1],['1-1','2-1']);
      const rosterChange = { from: ['ITA', 'HUN'], to: ['CRO', 'SRB'], rosterKeyChanged: true,
        selectedPlayers: 28, namedSubjects: nextPack.nameSubjectIds.length, requestedNameClips: nextPack.nameClips.length,
        availableClips: changed.debug.audio.availableClips, cachedClips: changed.debug.audio.cachedClips, savedTournamentUnchanged: true, bodyCount: changed.bodyIds.length };
      results.active = { gpu: snapshot.gpu, rngCalls: snapshot.rngCalls, eventCount: snapshot.debug.events.length,
        observedTypes: [...new Set(snapshot.debug.events.map(e => e.type))], audio: goal.audio,
        selected: [spokenName, goalPlayed, replayPlayed, ...nativePlayed], spokenName, coldPlays, offlineCache, pauseStopped: true, replaySkipStopped: true,
        replayTechnicalAssetsAvailable: eligibleTechnical.length, rosterChange, offlinePlayback: true, noGameplayDifference: true,
        externalRequests: externalRequests.length, preparedClips: prepared.availableClips, initialDecodedClips: prepared.cachedClips, pollTiming };
      const save = process.argv.find(a => a.startsWith('--foto='))?.slice(7);
      if (save) {
        await page.evaluate(() => {
          const H = window.__pallanuoto;
          H.replay.interrompiReplay(); window.__step(1);
          if (H.game.state !== 'paused') H.pausa();
          document.querySelector('#vPausa [data-va="opzioni"]').click();
          H.telecronaca.poll();
          document.getElementById('telecronacaOpzioni').scrollIntoView({ block: 'center', behavior: 'instant' });
        });
        await page.locator('#vOpzioni.on').waitFor({ state: 'visible' });
        assert.equal(await page.evaluate(() => document.body.classList.contains('replay')), false, 'la foto mostra le Opzioni senza replay');
        await page.screenshot({ path: save, animations: 'disabled' });
      }
    }
    assert.deepEqual(errors, [], 'nessun errore browser');
    assert.deepEqual(externalRequests, [], 'nessuna richiesta a servizi esterni');
    await context.close();
  }
  const output = { checked: new Date().toISOString().slice(0, 10), defaultOptions: results.defaultOptions, ...results.active };
  const path = process.argv.find(a => a.startsWith('--salva='))?.slice(8);
  if (path) fs.writeFileSync(path, JSON.stringify(output, null, 2) + '\n');
  console.log(`PASS integrazione telecronaca:${results.active.preparedClips}clip locali per partita (${clipCount}frasi),30 s identici, gol/replay e 3 eventi nativi offline con riscaldamento delle clip, Salta, cambio rosa e salvataggi`, JSON.stringify(output));
} finally { await browser.close(); await server.httpServer.close(); }
