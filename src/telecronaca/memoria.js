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
    history.push(Object.freeze({
      id: utterance.id,
      eventId: utterance.eventId,
      eventType: utterance.eventType ?? utterance.sourceEvent?.type ?? utterance.event,
      phraseId: utterance.phraseId,
      text: utterance.text,
      priority: utterance.priority,
      family: utterance.family,
      speaker: utterance.speaker,
      intensity: utterance.intensity,
      topic: typeof utterance.topic === 'string' ? utterance.topic : null,
      kind: utterance.kind,
      subjectId: utterance.subjectId,
      chainId: utterance.chainId,
      time: now,
    }));
    if (history.length > limit) history.splice(0, history.length - limit);
    return true;
  }

  function canUse(phrase, now, config = {}) {
    if (!phrase || !Number.isFinite(now)) return { ok: false, reason: 'invalid-cooldown-query' };
    const phraseWait = Number.isFinite(phrase.cooldownMs) ? Math.max(0, phrase.cooldownMs)
      : Number.isFinite(config.phraseCooldownMs) ? Math.max(0, config.phraseCooldownMs) : 120000;
    const family = phrase.family || phrase.event;
    const familyWait = cooldownForFamily(config, family);
    const passWait = config.naturalEditorial && phrase.event === 'pass' && phrase.speaker === 'play_by_play'
      ? isMeaningfulPassPhrase(phrase) ? config.meaningfulPassCooldownMs ?? 3500 : config.passCooldownMs ?? 6500 : 0;
    for (let index = history.length - 1; index >= 0; index--) {
      const previous = history[index], elapsed = now - previous.time;
      if (phrase.kind === 'player_name' && previous.kind === 'player_name'
          && (config.naturalEditorial || previous.subjectId === phrase.subject?.id)
          && elapsed < (config.nameCooldownMs ?? 12000)) return { ok: false, reason: 'name-cooldown' };
      if (previous.eventType === 'pass' && previous.speaker === 'play_by_play'
          && elapsed < passWait) return { ok: false, reason: 'pass-cadence' };
      if (previous.phraseId === phrase.id && elapsed < phraseWait) return { ok: false, reason: 'phrase-cooldown' };
      if (previous.family === family && elapsed < familyWait) return { ok: false, reason: 'family-cooldown' };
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
    history = [];
  }

  return Object.freeze({ record, canUse, getHistory: () => Object.freeze(history.slice()), getStats, reset, random });
}
