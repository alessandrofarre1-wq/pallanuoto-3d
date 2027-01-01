import { creaAttesaPunteggi } from './attesa-punteggi.js';
// L'ingresso resta piccolo: catalogo, osservatori e audio si caricano soltanto
// quando la voce viene attivata nelle Opzioni, visibili anche senza parametri URL.
import { initAudio, getAudioContext, mixerTelecronaca } from '../audio.js';
import { isUrgentEvent } from './regia.js';
import { memoriaEpisodi, preferenzaStorica, selezionaSchede } from './storico.js';
import { creaScalettaPregara, dataArchivioGara } from './pregara.js';

export const FREQUENZE = Object.freeze({
  discreta: { historyFrequency: 'discreta', passCooldownMs: 6500, meaningfulPassCooldownMs: 3500, passFamilyCooldownMs: 5000, nameCooldownMs: 12000, minGapMs: 1700, analystGapMs: 2800, maxPerMinute: 12 },
  normale: { historyFrequency: 'normale', minGapMs: 650, analystGapMs: 1350, maxPerMinute: 25, passCooldownMs: 3900, meaningfulPassCooldownMs: 2600, passFamilyCooldownMs: 3000, nameCooldownMs: 8500 },
  vivace: { historyFrequency: 'vivace', minGapMs: 450, analystGapMs: 1050, maxPerMinute: 30, passCooldownMs: 2800, meaningfulPassCooldownMs: 1900, passFamilyCooldownMs: 2300, nameCooldownMs: 6500 },
});
export const FAMIGLIE = Object.freeze({ default: 10000, 'v104:pass': 5000, 'v104:shot': 3000, 'v104:frame': 4000, 'v104:analysis-pass': 15000,
  'v121:nome:pass': 5000, 'v121:nome:shot': 3000, 'v121:nome:save': 4000 });
export const REGIA = Object.freeze({
  composeCalls: true, rotateEquivalentCalls: true, rotatePassCalls: true, rotateDecisiveCalls: true, naturalEndings: true,
  protectCriticalEvents: true, preferReplayAnalysis: true, preferTechnicalReplay: true, maxAnalysesPerChain: 1,
  fitReplayWindow: true, replayMarginMs: 220,
  topicCooldownMs: Object.freeze({ analyst: 45000, play_by_play: 8000, default: 0 }),
  naturalEditorial: true, urgentGapMs: 0, passCooldownMs: 6500, meaningfulPassCooldownMs: 3500, passNameShare: 0.6,
});
const CHIAVE = 'waterpolo7-telecronaca-v1';
export function leggiPreferenze(storage) {
  let saved;
  try { saved = JSON.parse(storage?.getItem(CHIAVE) || '{}'); } catch { saved = {}; }
  return {
    enabled: saved?.enabled === true,
    volume: Number.isFinite(saved?.volume) ? Math.min(1, Math.max(0, saved.volume)) : 0.8,
    frequency: Object.hasOwn(FREQUENZE, saved?.frequency) ? saved.frequency : 'normale',
  };
}
export function disponibileTelecronaca(search = globalThis.location?.search || '', buildFlag = import.meta.env?.VITE_TELECRONACA) {
  return new URLSearchParams(search).get('telecronaca') !== '0' && buildFlag !== '0';
}
// Il catalogo storico resta editoriale: in partita si possono scegliere solo
// frasi intere abbinate esattamente a una registrazione del pacchetto locale.
export function frasiRegistrate(phrases = [], clips = []) {
  const keys = new Set(clips.map(clip => JSON.stringify([clip.phraseId, clip.speaker, clip.text])));
  return phrases.filter(phrase => phrase.mode !== 'disabled'
    && keys.has(JSON.stringify([phrase.id, phrase.speaker, phrase.text])));
}

export function installaTelecronaca({ readState, subscribeAnnouncements, clock = () => performance.now() } = {}) {
  if (!disponibileTelecronaca()) return null;
  let storage;
  try { storage = localStorage; } catch { /* Safari privato: preferenze soltanto in memoria. */ }
  const preferences = leggiPreferenze(storage);
  const diagnostic = new URLSearchParams(location.search).get('debugTelecronaca') === '1';
  let runtime = null, loading = null, disposed = false, timer = null, wakeTimer = null, token = 0;
  let status = 'Spenta', events = [], errors = [], polls = 0, cpuMs = 0, maxCpuMs = 0;
  const perf = [];
  let memoriaStorica, pregara = null, numeroPregara = 0;
  let introduzione;
  try { numeroPregara = Math.max(0, parseInt(storage?.getItem('waterpolo7-pregara-rotazione'), 10) || 0); } catch { /* rotazione in memoria */ }
  const panel = document.createElement('section');
  panel.id = 'telecronacaOpzioni'; panel.className = 'tc-opzioni op-blocco';
  panel.innerHTML = `<label class="op-riga"><span><b>Telecronaca</b></span><input class="op-si" id="tcAttiva" type="checkbox" role="switch"></label>
    <div id="tcScelte" hidden>
      <label class="op-riga" for="tcVolume"><span><b>Volume</b></span><input id="tcVolume" type="range" min="0" max="100" step="5"></label>
      <label class="op-riga" for="tcFrequenza"><span><b>Quanto parlano</b></span><span class="tendina"><select id="tcFrequenza"><option value="discreta">Poco</option><option value="normale">Il giusto</option><option value="vivace">Molto</option></select></span></label>
      <p id="tcStato" role="status" aria-live="polite"></p>
    </div>
    <a class="azione-secondaria" href="./audio/telecronaca/diretta-in-partita.mp3">Ascolta la telecronaca in partita</a>`;
  document.querySelector('#opAudio')?.append(panel);
  const scelte = panel.querySelector('#tcScelte');
  const toggle = panel.querySelector('#tcAttiva'), volume = panel.querySelector('#tcVolume');
  const frequency = panel.querySelector('#tcFrequenza'), note = panel.querySelector('#tcStato');
  toggle.checked = preferences.enabled; scelte.hidden = !preferences.enabled; volume.value = String(preferences.volume * 100); frequency.value = preferences.frequency;
  let debugEl;
  if (diagnostic) {
    const details = document.createElement('details');
    const summary = document.createElement('summary'); summary.textContent = 'Diagnosi telecronaca';
    debugEl = document.createElement('pre'); debugEl.id = 'tcDebug';
    details.append(summary, debugEl); panel.append(details);
    details.addEventListener('toggle', renderDebug);
  }
  function report(error) { errors.push(String(error?.message || error)); errors = errors.slice(-12); }
  function save() { try { storage?.setItem(CHIAVE, JSON.stringify(preferences)); } catch { /* Non blocca il gioco. */ } }
  // Sotto le scelte compare solo quello che non va: lo stato di sempre resta nella diagnosi.
  function show(message, problema = false) { status = message; note.textContent = problema ? message : ''; note.hidden = !problema; }
  function renderDebug() {
    if (!debugEl?.parentElement.open) return;
    const debug = runtime?.engine.getDebug();
    debugEl.textContent = JSON.stringify({ status, context: debug?.context,
      active: debug?.active, queue: debug?.queue?.length || 0,
      recentSpoken: runtime?.engine.getMemory().history.slice(-6),
      events: events.slice(-4), decisions: debug?.log?.slice(-10), errors,
      audio: runtime?.audio.getMetrics(), polls, cpuMs, maxCpuMs }, null, 2);
  }
  function poll() {
    if (!runtime || !preferences.enabled || disposed) return;
    const start = performance.now();
    try {
      runtime.adapter.poll();
      if (!runtime.updating && !pregara) {
        const contesto = runtime.adapter.getSnapshot(), ora = clock();
        const dato = runtime.prestazioni.proponi(contesto, ora);
        if (dato) runtime.prestazioni.prepara(dato, runtime.audio);
        const proposta = dato || runtime.proponiStoria(contesto, ora);
        if (proposta) runtime.engine.push(proposta);
        runtime.engine.pump();
      }
    }
    catch (error) { report(error); runtime.engine.setPaused(true); show('Telecronaca sospesa: consulta la diagnosi.'); }
    const cost = performance.now() - start;
    polls++; cpuMs += cost; maxCpuMs = Math.max(maxCpuMs, cost);
    perf.push(cost); if (perf.length > 512) perf.shift();
    renderDebug();
  }
  // Fuori dal callback fisico, ma senza attendere fino a due tick per una
  // conclusione breve. Il timer periodico conserva pause e manutenzione.
  function requestPump() {
    if (wakeTimer !== null || disposed || !preferences.enabled) return;
    wakeTimer = setTimeout(() => { wakeTimer = null; poll(); }, 0);
  }
  async function activate() {
    if (disposed || !preferences.enabled) return;
    if (runtime) { runtime.engine.setEnabled(true); return; }
    if (loading) return loading;
    const generation = ++token;
    show('Caricamento delle voci…');
    loading = (async () => {
      const [{ createCommentaryEngine }, { createCommentaryAudio }, { createCommentaryAdapter }, { snapshotMatch }, catalog, manifest, diretta, bordovasca, azioni, bordocampo, raccordi, { azioniDecisive, nomiConAzione, vociSquadre }, names, nomiInterpretati, { catalogoPartita, chiaveRosa }, { applicaCurazione }, { creaProposteStoriche }, schedeStoriche, audioStorico, nazionali, club, { LEGGENDE }, {creaPrestazioni}] = await Promise.all([
        import('./engine.js'), import('./audio.js'), import('./adapter.js'), import('./contesto.js'),
        import('./dati/frasi-audio-v123.json'), import('./dati/audio-v123.json'), import('./dati/diretta207.json'), import('./dati/bordovasca.json'), import('./dati/azioni-live218.json'), import('./dati/diretta-estesa218.json'), import('./dati/raccordi218.json'), import('./dati/voci-di-gara.js'), import('./dati/nomi-audio-v121.json'), import('./dati/nomi-interpretati.json'), import('./catalogo-partita.js'),
        import('./editoriale.js'), import('./storico.js'), import('./dati/schede-storiche.json'),
        import('./dati/audio-storico.json'), import('../dati/squadre.json'), import('../dati/club.json'), import('../dati/leggende.js'), import('./prestazioni.js'),
      ]);
      if (disposed || generation !== token || !preferences.enabled) return;
      const seed = globalThis.crypto?.getRandomValues(new Uint32Array(1))[0] ?? `${Date.now()}:${clock()}`;
      memoriaStorica ??= memoriaEpisodi(storage);
      function bundle() {
        const stato = readState(), al = stato?.game?.archivioAl;
        const selected = catalogoPartita({ catalog: catalog.default, manifest: manifest.default, diretta: diretta.default, bordovasca: bordovasca.default, azioni: azioni.default, bordocampo: bordocampo.default, raccordi: raccordi.default, azioniDecisive, vociSquadre, nomi: names.default, nomiInterpretati: nomiInterpretati.default, nomiConAzione, teams: stato?.teams, al,
          schedeStoriche: schedeStoriche.default, audioStorico: audioStorico.default, nazionali: nazionali.default.squadre.map(s => s.codice),
          club: club.default.club.map(s => s.codice), leggende: LEGGENDE });
        const prestazioni = creaPrestazioni(selected.manifest.clips, selected.phrases);
        const punteggi = creaAttesaPunteggi(selected.manifest, selected.phrases);
        // Le repliche di studio si scaricano insieme alla domanda scelta per
        // questa presentazione. Il riscaldamento della diretta non le richiede.
        const soloInStudio = new Set(selected.storiche.filter(s => !s.matchEligible).map(s => s.id));
        const manifestDiretta = {...selected.manifest, clips:selected.manifest.clips.filter(c => !soloInStudio.has(c.id))};
        const audio = createCommentaryAudio({ differitiPerPunteggio:punteggi.ids, ...mixerTelecronaca,
          manifest: manifestDiretta, volume: preferences.volume, rotatingCache: true, prepareTimeoutMs: 45000, onDebug: entry => { if (entry.type === 'play-error') report(entry.reason); } });
        const storieInDiretta = selected.storiche.filter(s => s.matchEligible);
        const engine = createCommentaryEngine({ phrases: [...applicaCurazione(selected.phrases), ...storieInDiretta], clock, output: audio, onWake: requestPump,
        // Il callback del gioco cattura i fatti e può fermare una voce urgente;
        // selezione e avvio avvengono solo nei timer indipendenti.
          config: { onPrestazione:prestazioni.ascoltata, autoPump: false, recentHistoryEpisodes: memoriaStorica.recenti, onHistoricalNote: memoriaStorica.ascoltata, familyCooldownMs: FAMIGLIE, seed, seedPerMatch: true, ...REGIA,
            replayAnalystChance: 0.85, nameShare: 0.4, ...FREQUENZE[preferences.frequency] } });
        const introdotta = p => introduzione?.generazione === runtime?.generazione && !!introduzione?.date.has(p.storia.data);
        // Al primo avvio il download generale può avere ancora centinaia di
        // cognomi davanti all’articolo. Prepariamo il solo contributo pertinente.
        const articoli = new Set(storieInDiretta.filter(s => s.storia.genere).map(s => s.id));
        const editoriali = new Map(selected.manifest.clips.filter(c => articoli.has(c.id)).map(c => [c.id,c]));
        // Pronte già dal primo possesso anche le chiamate più corte: aspettare il
        // download del catalogo intero faceva ripetere sempre lo stesso tiro.
        const fattiDiTiro = new Map(azioniDecisive.phrases.filter(p => p.event === 'shot' && p.speaker === 'play_by_play'
          && p.requiredFacts.includes('shot.actualRelease')).map(p => [p.id, p.requiredFacts]));
        const tiriBrevi = manifestDiretta.clips.filter(c => fattiDiTiro.has(c.id) && c.duration <= 1.4)
          .sort((a,b) => a.duration-b.duration);
        const tiriDiBase = tiriBrevi.filter(c => fattiDiTiro.get(c.id).length === 2).slice(0,4);
        const sviluppi = new Map();
        for (const clip of tiriBrevi) {
          const fatto = fattiDiTiro.get(clip.id).find(f => f.startsWith('shot.after'));
          if (fatto && !sviluppi.has(fatto)) sviluppi.set(fatto,clip);
        }
        const primeStorie = storieInDiretta.filter(s => articoli.has(s.id) && !s.storia.giocatore)
          .sort((a,b) => memoriaStorica.recenti.lastIndexOf(a.family) - memoriaStorica.recenti.lastIndexOf(b.family))
          .slice(0,2).map(s => editoriali.get(s.id));
        const inCaricamento = new Set();
        function preparaStoria(valide, contesto) {
          const ordinate = valide.filter(p => editoriali.has(p.id)).sort((a,b) =>
            preferenzaStorica(b,contesto,[],memoriaStorica.recenti) - preferenzaStorica(a,contesto,[],memoriaStorica.recenti));
          const clip = editoriali.get(ordinate[0]?.id);
          if (!clip || inCaricamento.has(clip.id) || audio.canPlay(clip) === true) return;
          inCaricamento.add(clip.id);
          void audio.preparaClip(clip).finally(() => inCaricamento.delete(clip.id));
        }
        return { engine, audio, punteggi, prestazioni, primeVoci: [...tiriDiBase, ...sviluppi.values(), ...primeStorie], proponiStoria: creaProposteStoriche(storieInDiretta, introdotta, preparaStoria), rosterKey: selected.rosterKey, archivioAl: al, matchId: null,
          nameSubjectIds: [...new Set(selected.phrases.filter(p => p.kind === 'player_name').map(p => p.subject.id))] };
      }
      const adapter = createCommentaryAdapter({ onReplaySkipped: () => runtime?.engine.skipReplay(), now: clock, readState: () => snapshotMatch(readState()), subscribeAnnouncements,
        onContext(context) {
          if (!runtime) return;
          if (pregara) return;
          const stato = readState();
          runtime.generazione = stato?.generation;
          if (runtime.rosterKey !== chiaveRosa(stato?.teams) || runtime.archivioAl !== stato?.game?.archivioAl) {
            runtime.engine.setPaused(true);
            if (!runtime.updating) {
              const changing = runtime; changing.updating = true;
              // Fuori dal callback del gioco: scarta cache/identità della rosa
              // precedente prima di preparare quella nuova, panchina compresa.
              queueMicrotask(() => {
                if (disposed || generation !== token || runtime !== changing) return;
                try {
                  changing.punteggi.dispose(); changing.engine.dispose(); changing.audio.dispose();
                  Object.assign(changing, bundle(), { updating: false });
                  changing.adapter.poll(); prepare();
                } catch (error) { changing.updating = false; report(error); show('Le voci non si sono caricate.', true); }
              });
            }
            return;
          }
          const engine = runtime.engine;
          if (context.matchId !== runtime.matchId) { runtime.matchId = context.matchId; engine.reset(context.matchId); }
          engine.setContext(context);
          if (!document.hidden && preferences.volume && getAudioContext()) runtime.punteggi.aggiorna(context,runtime.audio);
          const stopped = document.hidden || innerHeight > innerWidth || context.phase === 'menu' || context.state === 'pregara' || context.state === 'paused';
          engine.setPaused(stopped);
        },
        onEvent(event) {
          if (pregara || event.context?.state === 'pregara') return;
          events.push({ id: event.id, type: event.type, priority: event.priority, facts: event.facts, variables: event.variables, context: event.context });
          events = events.slice(-64); if (runtime && !runtime.updating) runtime.engine.push(event);
          if (isUrgentEvent(event) || event.highlight) requestPump();
        },
      });
      function archivioPregara(dati, intro) {
        const selected = selezionaSchede({ teams: dati.teams, al: dataArchivioGara(dati),
          schedeStoriche: schedeStoriche.default,
          audioStorico: audioStorico.default, nazionali: nazionali.default.squadre.map(s => s.codice),
          club: club.default.club.map(s => s.codice), leggende: LEGGENDE });
        const byId = new Map(selected.clips.map(c => [c.id, c]));
        const storiche = selected.storiche.map(s => ({ ...s, clip: byId.get(s.id) }));
        return { storiche, clips: intro.clips.map(c => ({ ...c, audioId: c.id })) };
      }
      runtime = { ...bundle(), adapter, archivioPregara }; poll();
      timer = setInterval(poll, 250);
      show('Le voci sono pronte.');
      prepare();
    })().catch(error => { report(error); show('Le voci non si sono caricate.', true); }).finally(() => {
      loading = null;
      if (!disposed && preferences.enabled && generation !== token && !runtime) activate();
    });
    return loading;
  }
  function prepare() {
    if (!runtime || !getAudioContext()) return;
    const audio = runtime.audio;
    for (const clip of runtime.primeVoci.splice(0)) void audio.preparaClip(clip);
    audio.prepare().then(metrics => {
      if (!disposed && preferences.enabled && runtime?.audio === audio) show(metrics.cachedClips
        ? `${metrics.complete === false ? 'Audio parzialmente pronto' : 'Algieba e Orus pronti'}: ${metrics.availableClips ?? metrics.cachedClips} registrazioni.`
        : 'Le voci non si sono caricate.', !metrics.cachedClips);
    }).catch(error => { if (runtime?.audio === audio) { report(error); show('Le voci non si sono caricate.', true); } });
  }
  function preparaVociPregara() {
    const sessione = pregara;
    if (!sessione || sessione.caricamento || sessione.voci || !preferences.enabled || !preferences.volume || !getAudioContext()) return;
    sessione.caricamento = true;
    Promise.all([activate(), import('./voci-pregara.js'), import('./dati/audio-pregara.json')]).then(([, mod, intro]) => {
      if (pregara !== sessione || !runtime || !preferences.enabled || !preferences.volume || disposed) return;
      const archivio = runtime.archivioPregara(sessione.dati, intro.default);
      Object.assign(sessione.piano, creaScalettaPregara(sessione.dati, archivio));
      sessione.voci = mod.creaVociPregara({ piano: sessione.piano, audio: runtime.audio,
        frequenza: preferences.frequency, clock, onCue: sessione.onCue, onAlternativa:memoriaStorica.alternativaAscoltata,
        onSaluto:(codici,id) => memoriaStorica.salutoAscoltato(codici,id), onEpisodio: (p,dialogo) => {
          memoriaStorica.ascoltata(p,dialogo);
          introduzione.date.add(p.storia.data);
        } });
    }).catch(report).finally(() => { sessione.caricamento = false; });
  }
  function apriVociPregara(dati, { onCue } = {}) {
    chiudiVociPregara();
    introduzione = { generazione: readState()?.generation, date: new Set() };
    memoriaStorica ??= memoriaEpisodi(storage);
    const codici = (dati.teams || []).map(t => t.codice || t.short);
    const progetto = { ...dati, variante: numeroPregara++, ultimoDialogo: memoriaStorica.ultimoDialogo(codici),
      ultimoSaluto:memoriaStorica.ultimoSaluto(codici),
      episodiRecenti:memoriaStorica.recenti.slice() };
    if (preferences.enabled) {
      try { storage?.setItem('waterpolo7-pregara-rotazione', String(numeroPregara)); } catch { /* rotazione in memoria */ }
    }
    const piano = creaScalettaPregara(progetto);
    pregara = { dati: progetto, piano, onCue, voci: null, caricamento: false };
    runtime?.engine.setPaused(true);
    preparaVociPregara();
    return piano;
  }
  function pausaVociPregara() { pregara?.voci?.pausa(); }
  function chiudiVociPregara() {
    if (!pregara) return;
    const sessione = pregara; pregara = null;
    sessione.voci?.chiudi();
    requestPump();
  }
  function aggiornaVociPregara(istante) {
    if (!pregara || !preferences.enabled || !preferences.volume) return 'spenta';
    if (document.hidden || innerHeight > innerWidth) return 'attesa';
    return pregara.voci?.aggiorna(istante) ?? 'attesa';
  }
  function changeEnabled() {
    preferences.enabled = toggle.checked; scelte.hidden = !toggle.checked; save();
    if (preferences.enabled) { initAudio(); activate(); preparaVociPregara(); }
    else {
      pregara?.voci?.chiudi(); if (pregara) pregara.voci = null;
      token++; clearInterval(timer); timer = null;
      clearTimeout(wakeTimer); wakeTimer = null;
      runtime?.adapter.dispose(); runtime?.punteggi.dispose(); runtime?.engine.dispose(); runtime?.audio.dispose(); runtime = null;
      show('Spenta');
    }
  }
  toggle.addEventListener('change', changeEnabled);
  volume.addEventListener('input', () => { preferences.volume = Number(volume.value) / 100; save(); runtime?.audio.setVolume(preferences.volume); if (preferences.volume) preparaVociPregara(); else pausaVociPregara(); });
  frequency.addEventListener('change', () => { preferences.frequency = frequency.value; save(); runtime?.engine.configure(FREQUENZE[preferences.frequency]); });
  // Capture mantiene l'unlock dentro il gesto umano, prima di ogni await/import.
  function unlock(event) {
    if (!preferences.enabled || !(event.target instanceof Element) || !event.target.closest('button,input,select,a')) return;
    initAudio(); prepare(); preparaVociPregara();
  }
  function suspend() { if (document.hidden || innerHeight > innerWidth) { pausaVociPregara(); runtime?.engine.setPaused(true); runtime?.audio.stop(); } }
  function pagehide() { pausaVociPregara(); runtime?.engine.setPaused(true); runtime?.audio.stop(); }
  document.addEventListener('click', unlock, true);
  document.addEventListener('visibilitychange', suspend);
  window.addEventListener('resize', suspend);
  window.addEventListener('pagehide', pagehide);
  if (preferences.enabled) activate(); else show('Spenta');
  return Object.freeze({
    ready: () => loading || Promise.resolve(), poll,
    catturaVoceInOnda: () => runtime?.audio.catturaVoceInOnda(),
    voceHighlightInCorso(id) {
      if(!runtime || !preferences.enabled || !preferences.volume || document.hidden
        || innerHeight>innerWidth || getAudioContext()?.state!=='running')return false;
      return runtime.engine.highlightInAttesa(id) || runtime.audio.voceHighlightInOnda(id);
    },
    apriVociPregara, aggiornaVociPregara, pausaVociPregara, chiudiVociPregara,
    setEnabled(enabled) { toggle.checked = !!enabled; changeEnabled(); return loading || Promise.resolve(); },
    getDebug() { return { available: true, preferences: { ...preferences }, status, events: events.slice(), errors: errors.slice(),
      engine: runtime?.engine.getDebug(), memory: runtime?.engine.getMemory(), audio: runtime?.audio.getMetrics(), punteggiInAttesa:runtime?.punteggi.inAttesa(), rosterKey: runtime?.rosterKey,
      pregara: pregara?.voci?.getDebug() || null, nameSubjectIds: runtime?.nameSubjectIds.slice(),
      performance: { polls, cpuMs, maxCpuMs, samples: perf.slice() } }; },
    dispose() {
      if (disposed) return; disposed = true; chiudiVociPregara(); token++; clearInterval(timer);
      clearTimeout(wakeTimer); wakeTimer = null;
      runtime?.adapter.dispose(); runtime?.punteggi.dispose(); runtime?.engine.dispose(); runtime?.audio.dispose(); runtime = null;
      document.removeEventListener('click', unlock, true); document.removeEventListener('visibilitychange', suspend);
      window.removeEventListener('resize', suspend); window.removeEventListener('pagehide', pagehide); panel.remove();
    },
  });
}
