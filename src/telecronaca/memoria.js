// Memoria privata della telecronaca: non legge né consuma il caso della partita.
import { isMeaningfulPassPhrase } from './argomenti.js';
const DEFAULT_HISTORY_LIMIT = 256;

function seedNumber(value) {
  if (Number.isFinite(value)) return value >>> 0;
  let seed = 2166136261;
  for (const character of String(value ?? 1)) {
    seed ^= character.charCodeAt(0);
    seed = Math.imul(seed, 16777619);
  }
  return seed >>> 0;
}

function cooldownForFamily(config, family) {
  const value = config.familyCooldownMs ?? 10000;
  if (Number.isFinite(value)) return Math.max(0, value);
  const specific = value && typeof value === 'object' ? value[family] ?? value.default ?? 10000 : 10000;
  return Number.isFinite(specific) ? Math.max(0, specific) : 10000;
}

export function createMemory({ historyLimit = DEFAULT_HISTORY_LIMIT, seed = 1 } = {}) {
  const limit = Number.isFinite(historyLimit) ? Math.max(1, Math.min(DEFAULT_HISTORY_LIMIT, Math.floor(historyLimit))) : DEFAULT_HISTORY_LIMIT;
  let heardCounts;
  let history = [], initialSeed = seedNumber(seed), randomState = initialSeed;

  function random() {
    randomState = (randomState + 0x6D2B79F5) >>> 0;
    let value = randomState;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  }

  function record(utterance, now) {
    if (!utterance || !Number.isFinite(now)) return false;
    const first = utterance.parts?.[0] ?? utterance;
    heardCounts = null;
    history.push(Object.freeze({
      id: utterance.id,
      eventId: utterance.eventId,
      eventType: utterance.eventType ?? utterance.sourceEvent?.type ?? utterance.event,
      phraseId: first.phraseId,
      text: first.text,
      priority: utterance.priority,
      period: utterance.context?.period,
      family: first.family,
      speaker: first.speaker,
      intensity: first.intensity,
      topic: typeof first.topic === 'string' ? first.topic : null,
      ...(utterance.parts ? { parts: Object.freeze([Object.freeze({ ...first, time: now })]) } : {}),
      kind: first.kind,
      ...(first.audioId ? { audioId: first.audioId, delivery: first.delivery } : {}),
      subjectId: first.subjectId,
      chainId: utterance.chainId,
      time: now,
    }));
    if (history.length > limit) history.splice(0, history.length - limit);
    return true;
  }

  // L'output conferma l'attacco della seconda clip. Un fischio, una pausa o
  // un gol nella cesura non consumano la variante in coda.
  function recordPart(utterance, index, now) {
    const last = history.at(-1), part = utterance.parts?.[index];
    if (!part || !last?.parts || last.id !== utterance.id || last.parts.length !== index) return;
    heardCounts = null;
    const parts = Object.freeze([...last.parts, Object.freeze({ ...part, time: now })]);
    history[history.length - 1] = Object.freeze({ ...last, parts, text: parts.map(item => item.text).join(' ') });
  }

  // L'indice conta l'MP3 effettivamente ascoltato, incluse due frasi
  // editoriali diverse che puntano allo stesso testo della stessa voce.
  const heardKey = (speaker, texts) => JSON.stringify([speaker, ...texts]);
  const parole = testo => testo.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  function indicizzaAscolti() {
    if (heardCounts) return;
    heardCounts = { parti: new Map(), chiamate: new Map() };
    const conta = (indice, chiave) => indice.set(chiave, (indice.get(chiave) ?? 0) + 1);
    for (const call of history) {
      const parti = call.parts ?? [call], testi = parti.map(p => p.text);
      for (const testo of testi) conta(heardCounts.parti, heardKey(call.speaker, [testo]));
      if (testi.length > 1) conta(heardCounts.parti, heardKey(call.speaker, testi));
      conta(heardCounts.chiamate, heardKey(call.speaker, testi.map(parole)));
    }
  }
  function timesHeard(speaker, texts) {
    indicizzaAscolti();
    return heardCounts.parti.get(heardKey(speaker, texts)) ?? 0;
  }
  // Il cognome pronunciato da solo e quello dentro una frase sono chiamate
  // distinte. Cambiare l'intonazione non cambia le parole già ascoltate.
  function chiamateAscoltate(speaker, testi) {
    indicizzaAscolti();
    return heardCounts.chiamate.get(heardKey(speaker, testi.map(parole))) ?? 0;
  }

  function canUse(phrase, now, config = {}, inComposition = false, passaggioRapido = false) {
    if (!phrase || !Number.isFinite(now)) return { ok: false, reason: 'invalid-cooldown-query' };
    const phraseWait = Number.isFinite(phrase.cooldownMs) ? Math.max(0, phrase.cooldownMs)
      : Number.isFinite(config.phraseCooldownMs) ? Math.max(0, config.phraseCooldownMs) : 120000;
    const family = phrase.family || phrase.event;
    const pass = config.naturalEditorial && phrase.event === 'pass' && phrase.speaker === 'play_by_play';
    const familyWait = pass && Number.isFinite(config.passFamilyCooldownMs)
      ? Math.min(cooldownForFamily(config, family), config.passFamilyCooldownMs) : cooldownForFamily(config, family);
    // La finestra breve appartiene al passaggio realmente osservato. Anche una
    // lettura alternativa deve poterla usare quando «palla di ritorno» è già passata.
    const passWait = pass
      ? passaggioRapido || isMeaningfulPassPhrase(phrase) ? config.meaningfulPassCooldownMs ?? 3500 : config.passCooldownMs ?? 6500 : 0;
    for (let index = history.length - 1; index >= 0; index--) {
      const previous = history[index], elapsed = now - previous.time;
      if (previous.eventType === 'pass' && previous.speaker === 'play_by_play'
          && elapsed < passWait) return { ok: false, reason: 'pass-cadence' };
      for (const part of previous.parts ?? [previous]) {
        const sincePart = now - part.time;
        // «Tira!» e l'esito appartengono alla stessa azione: dopo il gol il
        // nome può risuonare in esultanza anche se era stato appena chiamato.
        const primaDelGol = phrase.delivery === 'gol' && part.kind === 'player_name' && part.delivery !== 'gol';
        const pericoloDopoAppoggio = phrase.delivery === 'pericolo' && previous.eventType === 'pass' && part.kind === 'player_name'
          && (!part.delivery || part.delivery === 'ricezione');
        const intervallo = config.nameCooldownMs ?? 12000;
        const altroRicevitore = inComposition && pass && previous.eventType === 'pass'
          && part.subjectId && phrase.subject?.id && part.subjectId !== phrase.subject.id;
        // Al tiro nominato può rispondere il portiere avversario. La normale
        // pausa sui cognomi continua a valere per lui e per i suoi compagni.
        const avversario = inComposition && phrase.event === 'save' && phrase.subject?.role === 'goalkeeper'
          && part.kind === 'player_name' && part.subjectId?.includes(':') && phrase.subject.id?.includes(':')
          && part.subjectId.split(':', 1)[0] !== phrase.subject.id.split(':', 1)[0]
          && (previous.eventType === 'pass' || previous.eventType === 'shot' || previous.eventType?.startsWith('shot_'));
        const attesaNome = altroRicevitore ? Math.min(intervallo, config.passCooldownMs ?? 6500) : intervallo;
        if (!primaDelGol && !avversario && phrase.kind === 'player_name' && part.kind === 'player_name'
            && (config.naturalEditorial || part.subjectId === phrase.subject?.id)
            && sincePart < (pericoloDopoAppoggio ? Math.min(2700, attesaNome) : attesaNome)) return { ok: false, reason: 'name-cooldown' };
        if ((part.phraseId === phrase.id || !primaDelGol && !pericoloDopoAppoggio && part.text === phrase.text && part.speaker === phrase.speaker)
            && sincePart < phraseWait) return { ok: false, reason: 'phrase-cooldown' };
        if (part.family === family && sincePart < familyWait) return { ok: false, reason: 'family-cooldown' };
      }
    }
    return { ok: true, reason: null };
  }

  function getStats() {
    const playByPlay = history.filter(item => item.speaker === 'play_by_play').length;
    const analyst = history.filter(item => item.speaker === 'analyst').length;
    return Object.freeze({ total: history.length, playByPlay, analyst,
      lastSpeaker: history.at(-1)?.speaker ?? null, lastAt: history.at(-1)?.time ?? null });
  }

  function reset(nextSeed = initialSeed) {
    initialSeed = seedNumber(nextSeed);
    randomState = initialSeed;
    history = []; heardCounts = null;
  }

  return Object.freeze({ record, recordPart, canUse, timesHeard, chiamateAscoltate, getHistory: () => Object.freeze(history.slice()), getStats, reset, random });
}
