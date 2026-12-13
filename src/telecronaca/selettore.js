// Solo fatti espliciti e sostituzioni risolte: nessuna deduzione dal testo della frase.
import { preferFreshTopics, topicCooldownFor } from './argomenti.js';
const own = (value, key) => value != null && Object.prototype.hasOwnProperty.call(value, key);
const placeholder = /\{([^{}]+)\}/g;
const eventTypes = event => [...new Set([event.type, ...(Array.isArray(event.alternativeTypes) ? event.alternativeTypes.filter(type => typeof type === 'string') : [])])];

function resolvedValue(event, binding) {
  if (typeof binding !== 'string' || !binding) return undefined;
  if (binding.startsWith('roles.')) return event.roles?.[binding.slice(6)];
  if (binding.startsWith('variables.')) return event.variables?.[binding.slice(10)];
  if (own(event.roles, binding)) return event.roles[binding];
  return event.variables?.[binding];
}

function usableValue(value) {
  return typeof value === 'number' ? Number.isFinite(value) : typeof value === 'string' && value.trim().length > 0 && !/[{}]/.test(value);
}

export function resolvePhrase(phrase, event) {
  if (!phrase || !event || typeof phrase.text !== 'string' || !phrase.text.trim()) return { ok: false, reason: 'invalid-phrase' };
  if (phrase.mode === 'disabled') return { ok: false, reason: 'phrase-disabled' };
  if (!eventTypes(event).includes(phrase.event)) return { ok: false, reason: 'event-mismatch' };
  if (!['play_by_play', 'analyst'].includes(phrase.speaker)) return { ok: false, reason: 'invalid-speaker' };
  if (phrase.subject && (!phrase.subject.id || !phrase.subject.role
      || event.subjectIds?.[phrase.subject.role] !== phrase.subject.id)) return { ok: false, reason: 'subject-mismatch' };
  const requiredFacts = phrase.requiredFacts ?? [];
  if (!Array.isArray(requiredFacts) || requiredFacts.some(fact => typeof fact !== 'string')) return { ok: false, reason: 'invalid-required-facts' };
  const facts = new Set(Array.isArray(event.facts) ? event.facts : []);
  const missingFact = requiredFacts.find(fact => !facts.has(fact));
  if (missingFact !== undefined) return { ok: false, reason: `missing-fact:${missingFact}` };
  let missingVariable = null;
  const text = phrase.text.replace(placeholder, (match, key) => {
    const binding = own(phrase.bindings, key) ? phrase.bindings[key] : key;
    const value = resolvedValue(event, binding);
    if (!usableValue(value)) {
      missingVariable ??= key;
      return match;
    }
    return String(value);
  });
  if (missingVariable !== null) return { ok: false, reason: `missing-variable:${missingVariable}` };
  if (/[{}]/.test(text)) return { ok: false, reason: 'unresolved-placeholder' };
  return { ok: true, text };
}

function preferredSpeaker(memory, config) {
  const ratio = Number.isFinite(config.analystRatio) ? Math.min(1, Math.max(0, config.analystRatio)) : 0.3;
  const stats = memory.getStats();
  // Correzione morbida della quota: non impone alternanza o una voce non disponibile.
  const correction = stats.total ? (ratio - stats.analyst / stats.total) * 0.5 : 0;
  const chance = Math.min(1, Math.max(0, ratio + correction));
  return memory.random() < chance ? 'analyst' : 'play_by_play';
}

export function selectPhrase({ phrases = [], event, memory, now, config = {}, speaker, onReject } = {}) {
  if (!event || !memory || !Number.isFinite(now)) return null;
  const candidates = [], types = eventTypes(event);
  for (const phrase of phrases) {
    const typeRank = types.indexOf(phrase?.event);
    if (typeRank < 0) continue;
    if (speaker && phrase.speaker !== speaker) continue;
    const result = resolvePhrase(phrase, event);
    if (!result.ok) {
      onReject?.(phrase, result.reason);
      continue;
    }
    const eligible = memory.canUse(phrase, now, config);
    if (!eligible.ok) {
      onReject?.(phrase, eligible.reason);
      continue;
    }
    candidates.push({ phrase, text: result.text, typeRank });
  }
  if (!candidates.length) return null;
  const bestRank = Math.min(...candidates.map(candidate => candidate.typeRank));
  const preferredTypes = candidates.filter(candidate => candidate.typeRank === bestRank);
  const desired = speaker || preferredSpeaker(memory, config);
  const matching = preferredTypes.filter(candidate => candidate.phrase.speaker === desired);
  let pool = matching.length ? matching : preferredTypes;
  const semantic = topicCooldownFor(config, pool[0]?.phrase.speaker) > 0;
  function chooseNames(candidates) {
    const names = candidates.filter(c => c.phrase.kind === 'player_name');
    const general = candidates.filter(c => c.phrase.kind !== 'player_name');
    return names.length && general.length ? memory.random() < (config.nameShare ?? 0.4) ? names : general : candidates;
  }
  if (semantic) {
    pool = chooseNames(pool);
    pool = preferFreshTopics(pool, memory.getHistory(), now, config);
  }
  // Fra temi freschi, il replay privilegia il gesto realmente documentato.
  // Un semplice massimo vantaggio non copre automaticamente l'analisi del tiro.
  const rank = c => (Number(c.phrase.relevance) || 0)
    + (config.preferTechnicalReplay && event.type === 'replay' && c.phrase.speaker === 'analyst'
      && c.phrase.requiredFacts?.some(f => f.startsWith('shot.')) ? 1 : 0);
  const relevance = Math.max(...pool.map(rank));
  pool = pool.filter(c => rank(c) === relevance);
  if (!semantic) pool = chooseNames(pool);
  // Sacchetto mescolato privato: prima le varianti meno usate della famiglia
  // compatibile. Le guardie restano il primo filtro; nessun fatto dal testo.
  const history = memory.getHistory();
  const uses = c => history.filter(h => h.phraseId === c.phrase.id || h.text === c.text).length;
  const fewest = Math.min(...pool.map(uses));
  pool = pool.filter(c => uses(c) === fewest);
  return pool[Math.floor(memory.random() * pool.length)];
}
