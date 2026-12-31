// Solo fatti espliciti e sostituzioni risolte: nessuna deduzione dal testo della frase.
import { usaCompagno } from './nomi.js';
import { isGoalEvent } from './regia.js';
import { aggiungeUnAspetto } from './dialogo.js';
import { descriveRitornoORilancio, isMeaningfulPassPhrase, lettureDiScambio, letturaDiPassaggioRicorrente, preferFreshTopics, prioritaRaccontoEsito, prioritaRaccontoTiro, ritornoORilancioVerificato, topicCooldownFor, topicForPhrase } from './argomenti.js';
const own = (value, key) => value != null && Object.prototype.hasOwnProperty.call(value, key);
const placeholder = /\{([^{}]+)\}/g;
const eventTypes = event => [...new Set([event.type, ...(Array.isArray(event.alternativeTypes) ? event.alternativeTypes.filter(type => typeof type === 'string') : [])])];

const momentiDecisivi = new Set(['shot', 'goal', 'save', 'block', 'post', 'crossbar', 'ordinary_foul', 'offensive_foul',
  'exclusion', 'simultaneous_exclusions', 'second_personal_foul', 'third_personal_foul', 'player_returned',
  'penalty_awarded', 'penalty_goal', 'penalty_saved', 'shootout_goal', 'shootout_save', 'shot_wide']);

function famigliaEsitoNominale(type) {
  if (isGoalEvent({ type })) return 'goal';
  if (['exclusion', 'second_personal_foul'].includes(type)) return 'exclusion';
  if (['post', 'shot_wide', 'save', 'penalty_saved', 'shootout_save'].includes(type)) return type;
  return null;
}

// Temi che rimangono identici passando dal rilascio all’esito nella
// stessa catena. «Gol sulla ribattuta» resta invece una notizia nuova.
const circostanzeDelTiro = new Set(['boa', 'superiorita', 'polso', 'beduina', 'sciarpa', 'rovesciata', 'colonnello',
  'schizzo', 'palombella', 'mancino', 'destro', 'lontano', 'distanza', 'ravvicinato', 'ravvicinata', 'cambio:lato']);
function circostanza(topic) {
  const chiave = topic?.split(':').slice(1).join(':');
  if (chiave === 'distanza') return 'lontano';
  if (chiave === 'ravvicinata') return 'ravvicinato';
  return circostanzeDelTiro.has(chiave) ? chiave : null;
}

// Cronista e seconda voce condividono l’ultima superiorità già detta. Il
// testo comprende anche le code effettivamente iniziate nella diretta.
const superioritaDetta = testo => /superiorità|inferiorità|(?:uomo|uomini|difensore) in (?:più|meno)|(?:sei|cinque) contro (?:sei|cinque|quattro)|vantaggio numerico/iu.test(testo);
function superioritaRecente(event, history, now) {
  const capienza=isGoalEvent(event)?2:1;
  let dette=0;
  for(let i=history.length-1;i>=0;i--){
    const ultima=history[i];
    if(now-ultima.time>12000)break;
    if((ultima.parts||[ultima]).some(p=>superioritaDetta(p.text)) && ++dette>=capienza)return true;
  }
  return false;
}

function resolvedValue(event, binding) {
  if (typeof binding !== 'string' || !binding) return undefined;
  if (binding.startsWith('roles.')) return event.roles?.[binding.slice(6)];
  if (binding.startsWith('variables.')) return event.variables?.[binding.slice(10)];
  if (own(event.roles, binding)) return event.roles[binding];
  return event.variables?.[binding];
}

const letturaTattica = ({ phrase }) => phrase.speaker === 'analyst'
  && phrase.requiredFacts?.some(f => f.startsWith('tactics.'));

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

// Il valore editoriale distingue le formulazioni riuscite. Per ammettere
// una riserva al loro posto occorrono lo stesso contenuto e la stessa enfasi.
function equivalentInformation({ phrase: p }) {
  return JSON.stringify([p.event, p.speaker, topicForPhrase(p), p.editorialKind, p.relevance ?? 0,
    p.editorialMinLead ?? 0, p.intensity, p.subject?.role, p.subject?.id, [...(p.requiredFacts ?? [])].sort()]);
}

function preferredSpeaker(memory, config) {
  const ratio = Number.isFinite(config.analystRatio) ? Math.min(1, Math.max(0, config.analystRatio)) : 0.3;
  const stats = memory.getStats();
  // Correzione morbida della quota: non impone alternanza o una voce non disponibile.
  const correction = stats.total ? (ratio - stats.analyst / stats.total) * 0.5 : 0;
  const chance = Math.min(1, Math.max(0, ratio + correction));
  return memory.random() < chance ? 'analyst' : 'play_by_play';
}

// Anche la seconda registrazione deve essere giustificata dall'azione reale.
export function eligiblePhrase(phrase, event, memory, now, config, history, inComposition = false) {
  if (config.naturalEditorial && event.type === 'pass' && event.subjectIds?.receiver
      && (event.ricevitoreConVoce ?? event.roles?.receiver) && usaCompagno(phrase)) return { ok: false, reason: 'known-receiver' };
  if (config.rotateDecisiveCalls && inComposition && superioritaDetta(phrase.text)
      && superioritaRecente(event,history,now)) return {ok:false,reason:'numerical-situation-already-heard'};
  if (!inComposition && phrase.raccordo?.posizione === 'dettaglio') return { ok: false, reason: 'needs-action-opener' };
  if (config.naturalEditorial && phrase.matchEligible === false) return { ok: false, reason: 'editorial-archive' };
  if (config.naturalEditorial && !inComposition && phrase.kind === 'player_name'
      && !['pass', 'shot'].includes(event.type)
      && !(event.type.startsWith('shot_') && event.alternativeTypes?.includes('shot'))) {
    return { ok: false, reason: 'name-without-outcome' };
  }
  if (config.naturalEditorial && Number.isFinite(phrase.editorialMinLead)) {
    const score = event.context?.score;
    if (!Array.isArray(score) || score.length !== 2 || !score.every(value => Number.isFinite(value) && value >= 0)
        || Math.abs(score[0] - score[1]) < phrase.editorialMinLead) return { ok: false, reason: 'editorial-min-lead' };
  }
  // Sul rigore l’attore principale è il tiratore. Solo il secondo pezzo può
  // riusare il nome di parata, con l’identità del portiere e la prova dell’esito.
  const nomeSuRigore = inComposition && event.type === 'penalty_saved' && phrase.event === 'save'
    && phrase.kind === 'player_name' && phrase.subject?.role === 'goalkeeper' && event.facts?.includes('shot.wasRegulationPenalty');
  const result = resolvePhrase(phrase, nomeSuRigore ? { ...event, alternativeTypes: ['save'] } : event);
  if (!result.ok) return result;
  if (config.naturalEditorial && phrase.speaker === 'analyst' && event.chainId != null
      && ['observed_fact', 'match_context'].includes(phrase.editorialKind)) {
    const topic = topicForPhrase(phrase);
    if (topic && history.some(previous => previous.speaker === 'play_by_play'
        && previous.chainId === event.chainId && (previous.topic === topic || previous.parts?.some(part => part.topic === topic)))) {
      return { ok: false, reason: 'editorial-repeat-fact' };
    }
  }
  const passaggioRapido = event.type === 'pass' && ritornoORilancioVerificato(event.facts);
  const eligible = memory.canUse(phrase, now, config, inComposition, passaggioRapido);
  return eligible.ok ? result : eligible;
}

export function selectPhrase({ phrases = [], event, memory, now, config = {}, speaker, onReject, onChoices, relevance, dettiDaA } = {}) {
  if (!event || !memory || !Number.isFinite(now)) return null;
  const candidates = [], types = eventTypes(event), history = memory.getHistory();
  for (const phrase of phrases) {
    const typeRank = types.indexOf(phrase?.event);
    if (typeRank < 0) continue;
    if (speaker && phrase.speaker !== speaker) continue;
    const result = eligiblePhrase(phrase, event, memory, now, config, history);
    if (!result.ok) {
      onReject?.(phrase, result.reason);
      continue;
    }
    candidates.push({ phrase, text: result.text, typeRank });
  }
  if (!candidates.length) return null;
  const bestRank = Math.min(...candidates.map(candidate => candidate.typeRank));
  const preferredTypes = config.naturalEditorial ? candidates : candidates.filter(candidate => candidate.typeRank === bestRank);
  const desired = speaker || preferredSpeaker(memory, config);
  const matching = preferredTypes.filter(candidate => candidate.phrase.speaker === desired);
  let pool = matching.length ? matching : preferredTypes;
  // A ha già chiamato il fatto. Fra letture compatibili B ne spiega prima una
  // parte ancora inedita; se manca, può approfondire quella appena annunciata.
  if (dettiDaA) {
    const complementari = pool.filter(c => aggiungeUnAspetto(c.phrase, dettiDaA));
    if (complementari.length) pool = complementari;
  }
  const semantic = topicCooldownFor(config, pool[0]?.phrase.speaker) > 0;
  const decisivo = config.rotateDecisiveCalls && config.naturalEditorial && pool[0]?.phrase.speaker === 'play_by_play'
    && types.some(tipo => momentiDecisivi.has(tipo));
  function chooseNames(candidates) {
    const names = candidates.filter(c => c.phrase.kind === 'player_name');
    const general = candidates.filter(c => c.phrase.kind !== 'player_name');
    const share = config.naturalEditorial && event.type === 'pass' ? config.passNameShare ?? config.nameShare ?? 0.4 : config.nameShare ?? 0.4;
    if (config.rotatePassCalls && event.type === 'pass' && share > 0 && share < 1 && names.length && general.length) {
      // Quando sono veri sia il nome sia un appoggio ordinario, alterna anche
      // ciò che l'ascoltatore ha già sentito da solo. Un nome appena usato
      // in una frase non equivale a una seconda chiamata del solo cognome.
      const sviluppi = general.filter(c => isMeaningfulPassPhrase(c.phrase));
      if (!sviluppi.length) {
        const meno = gruppo => Math.min(...gruppo.map(c => memory.chiamateAscoltate(c.phrase.speaker, [c.text])));
        const nomi = meno(names), azioni = meno(general);
        if (nomi !== azioni) return nomi < azioni ? names : general;
      }
    }
    return names.length && general.length ? memory.random() < share ? names : general : candidates;
  }
  // v1.68: nell'ultimo minuto in bilico vengono prima le registrazioni nate per il finale stretto («Niente pareggio su questo tiro
  // nel finale»), che la curazione tiene di riserva perché in una partita normale sono troppo cariche.
  function preferTightFinish(candidates) {
    if (!event.context?.tightFinish) return candidates;
    const late = candidates.filter(candidate => candidate.phrase.requiredFacts?.includes('late_game'));
    return late.length ? late : candidates;
  }
  function preferEditorialValue(candidates) {
    const value = candidate => Number.isFinite(candidate.phrase.editorialValue) ? candidate.phrase.editorialValue : 0;
    const bestValue = Math.max(...candidates.map(value));
    const migliori = candidates.filter(candidate => value(candidate) === bestValue);
    // Le guardie hanno già deciso *cosa* è successo. Fra letture curate
    // dello stesso episodio, un nove non deve cancellare tutti gli otto.
    if (decisivo && bestValue >= 7) return candidates.filter(c => value(c) >= Math.max(7, bestValue - 2));
    if (!config.rotateEquivalentCalls || bestValue < 8 || migliori[0]?.phrase.speaker !== 'play_by_play') return migliori;
    // «Otto» e «nove» sono entrambe letture di prima scelta. Se raccontano
    // proprio lo stesso fatto e con la stessa enfasi possono già alternarsi
    // alla prima occasione, anche in una gara dove quel fatto avverrà una volta.
    const informazioni = new Set(migliori.map(equivalentInformation));
    return candidates.filter(c => value(c) === bestValue || (value(c) >= bestValue - 1
      && c.phrase.editorialTier === 'preferred' && informazioni.has(equivalentInformation(c))));
  }
  function preferEditorialTier(candidates) {
    const tier = candidate => candidate.phrase.editorialTier === 'preferred' ? 1 : 0;
    const bestTier = Math.max(...candidates.map(tier));
    return candidates.filter(candidate => tier(candidate) === bestTier);
  }
  if (config.naturalEditorial) {
    if (config.rotateDecisiveCalls && history.length && superioritaRecente(event,history,now)) {
      const altro = pool.filter(c=>!superioritaDetta(c.text));
      if (altro.length) pool=altro;
    }
    if (decisivo && (event.type === 'ordinary_foul' || event.type === 'offensive_foul')) {
      // La prima spinta o il primo fallo fuori dai sei meritano la causa.
      // Se il fallo si ripete, ruota anche sulle altre chiamate del fischio
      // prima di spiegare di nuovo, parola per parola, la stessa regola.
      const usi = c => memory.timesHeard(c.phrase.speaker,[c.text]);
      const minimo=Math.min(...pool.map(usi));
      pool=pool.filter(c=>usi(c)===minimo);
    }
    if (types.includes('shot') && event.previousPassChainId) {
      const presa = history.findLast(c => c.chainId === event.previousPassChainId && c.speaker === 'play_by_play');
      if (presa) {
        const temi = new Set((presa.parts || [presa]).map(p => p.topic));
        const altre = pool.filter(c => !temi.has(topicForPhrase(c.phrase)?.replace(/^shot:scambio:/, 'pass:scambio:')));
        if (altre.length) pool = altre;
      }
    }
    if (event.chainId != null && (event.type === 'save' || event.facts?.includes('goal.confirmed'))) {
      // «Dalla boa!» seguito da «Dalla boa, ma c’è il portiere!» descrive due
      // volte lo stesso istante. A può spendere la seconda battuta su ciò che
      // è cambiato: esito, autore, punteggio. Il solo esito disponibile rimane.
      const appenaDetti = new Set();
      for (const call of history) if (call.chainId === event.chainId && now - call.time < 3000) {
        for (const p of call.parts || [call]) {
          if (!p.topic?.startsWith('shot:')) continue;
          const tema = circostanza(p.topic);
          if (decisivo ? tema : tema === 'boa' || tema === 'superiorita') appenaDetti.add(tema);
        }
      }
      if (appenaDetti.size) {
        const nuove = pool.filter(c => !appenaDetti.has(circostanza(topicForPhrase(c.phrase))));
        if (nuove.length) pool = nuove;
      }
    }
    if (event.type === 'pass') {
      // Avanzare, trovarsi marcati o chiudere l’uno-due sono fatti veri che
      // avvengono spesso. Dopo due letture uguali cambia prospettiva sulla
      // giocata, anche quando resta solo un nome o un appoggio più semplice.
      const usi = c => memory.timesHeard(c.phrase.speaker, [c.text]);
      const soglia = Math.max(2, Math.min(...pool.map(usi)) + 1);
      const varianti = pool.filter(c => !letturaDiPassaggioRicorrente(c.phrase) || usi(c) < soglia);
      if (varianti.length) pool = varianti;
    }
    if (config.rotatePassCalls && event.type === 'pass' && pool[0]?.phrase.speaker === 'play_by_play') {
      const diScambio = c => topicForPhrase(c.phrase)?.startsWith('pass:scambio:');
      if (pool.some(diScambio)) {
        const ultima = history.findLast(c => c.eventType === 'pass' && c.speaker === 'play_by_play');
        const giaSuScambio = ultima && now - ultima.time < 8000
          && (ultima.parts || [ultima]).some(p => p.topic?.startsWith('pass:scambio:'));
        const nuove = lettureDiScambio(pool, history, now);
        const altre = pool.filter(c => !diScambio(c));
        if (nuove.length && !giaSuScambio) pool = nuove;
        else if (altre.length) pool = altre;
      }
    }
    // Una ricezione identificata ha diritto al suo nome anche nell’uno-due
    // e nelle aperture del portiere. Il gesto tecnico conserva il suo turno.
    if (config.rotatePassCalls && event.type === 'pass' && pool[0]?.phrase.speaker === 'play_by_play'
        && pool.some(c => isMeaningfulPassPhrase(c.phrase))
        && pool.some(c => c.phrase.subject?.role === 'receiver' && c.phrase.kind === 'player_name')) {
      const nomi = pool.filter(c => c.phrase.kind === 'player_name');
      const azioni = pool.filter(c => c.phrase.kind !== 'player_name');
      if (azioni.length) {
        const quota = config.passNameShare ?? config.nameShare ?? 0.4;
        const ultima = history.findLast(c => c.eventType === 'pass' && c.speaker === 'play_by_play');
        const senzaProtagonista = ultima && !(ultima.parts || [ultima]).some(p => p.kind === 'player_name');
        pool = quota > 0 && (senzaProtagonista || memory.random() < quota) ? nomi : azioni;
      }
    }
    // Centro e scarico danno lo sviluppo davanti alla porta; sugli altri
    // passaggi il ricevitore corretto compete anche con cambio lato e lancio.
    const nearGoal = pool.some(candidate => candidate.phrase.event === 'pass'
      && candidate.phrase.requiredFacts?.some(fact => ['pass.centerReception', 'pass.returnedOutside'].includes(fact)));
    const priorita = types.includes('shot') || ['shot_beduina', 'shot_lob'].includes(event.type)
      ? prioritaRaccontoTiro : prioritaRaccontoEsito;
    if (decisivo && types.includes('shot')) {
      // Il destro è la mano abituale di quasi tutta la rosa. Sul tiro
      // ordinario il protagonista è più utile, specie se il gesto è già
      // passato. Palombella, ribattuta, origine e tiro in più restano notizie.
      const diceDestro = c => c.phrase.requiredFacts?.includes('shot.rightHandedAtRelease')
        && !prioritaRaccontoTiro(c.phrase);
      if (pool.some(diceDestro)) {
        const alternative = pool.filter(c => !diceDestro(c));
        const nominabili = alternative.filter(c => c.phrase.kind === 'player_name' && c.phrase.subject?.role === 'shooter');
        const tecnico = alternative.some(c => prioritaRaccontoTiro(c.phrase) > 0 || c.phrase.requiredFacts?.some(f =>
          f === 'shot.actualCloseRangeOrigin' || f === 'shot.distanceAtReleaseAboveConfiguredLongRangeThreshold'
          || f.startsWith('shot.gesture.') || f === 'shot.centralLane' || f === 'shot.wideLane'));
        const giaDetto = pool.some(c => diceDestro(c) && memory.timesHeard(c.phrase.speaker, [c.text]));
        if (nominabili.length && !tecnico) pool = nominabili;
        else if (alternative.length && (nominabili.length || giaDetto)) pool = alternative;
      }
    }
    let rilievo = Math.max(...pool.map(c => priorita(c.phrase)));
    const rete = types.includes('goal');
    const gruppoEsito = rete ? 'goal' : famigliaEsitoNominale(event.type);
    if (decisivo && rilievo < 3 && gruppoEsito) {
      const nominali = pool.filter(c => c.phrase.kind === 'azione_con_nome');
      if (nominali.length) {
        const precedenti = history.filter(h => h.speaker === 'play_by_play'
          && famigliaEsitoNominale(h.eventType) === gruppoEsito).slice(-2);
        // Il primo esito può spendere la voce sul protagonista oppure sul
        // gesto. Dopo due esiti senza nome si identifica chi ha concluso
        // l’azione, purché non sia prioritario un gol decisivo o personale.
        const nominato = precedenti.some(h => (h.parts || [h]).some(p => p.kind === 'azione_con_nome' || p.kind === 'player_name'));
        const altroFatto = pool.some(c => c.phrase.kind !== 'azione_con_nome' && c.phrase.kind !== 'player_name'
          && c.phrase.requiredFacts?.some(f => f.startsWith('shot.') || f.startsWith('save.') || f.startsWith('score.') || f === 'power_play_goal'));
        if (!nominato && (precedenti.length === 2 || !altroFatto || memory.random() < .6)) {
          pool = nominali;
          rilievo = Math.max(...pool.map(c => priorita(c.phrase)));
        } else {
          const tecniche = pool.filter(c => c.phrase.kind !== 'azione_con_nome');
          if (tecniche.length) pool = tecniche;
        }
      }
    }
    const sviluppi = event.type === 'pass' ? pool.filter(c => isMeaningfulPassPhrase(c.phrase)) : [];
    if (sviluppi.some(c => descriveRitornoORilancio(c.phrase))) {
      // Fra un vero uno-due e «passaggio» viene prima lo sviluppo. Se il tema
      // è appena passato e la stessa azione ne offre un altro, cambia lettura.
      const freschi = semantic ? preferFreshTopics(pool, history, now, config) : pool;
      const specifici = freschi.filter(c => descriveRitornoORilancio(c.phrase));
      const altriSviluppi = freschi.filter(c => isMeaningfulPassPhrase(c.phrase));
      pool = specifici.length ? specifici : altriSviluppi.length ? altriSviluppi : chooseNames(freschi);
    } else if (decisivo && (rilievo || types.includes('goal'))) {
      const descrivono = pool.filter(c => c.phrase.kind !== 'player_name' && c.phrase.semanticGroup !== 'gol:tabellone');
      const migliori = descrivono.filter(c => priorita(c.phrase) === rilievo);
      // Prima occorrenza di un sorpasso o di una doppia parata: chiama la
      // notizia. Se tutte le sue letture sono passate, cambia punto di vista
      // sullo stesso tiro prima di ripetere la battuta più enfatica.
      const gruppo = migliori.length ? migliori : descrivono;
      const fatta = c => memory.timesHeard(c.phrase.speaker, [c.text]);
      const inedite = gruppo.filter(c => !fatta(c));
      if (inedite.length) pool = inedite;
      else if (gruppo.length) {
        const dettaglioNuovo = descrivono.filter(c => !fatta(c) && c.phrase.editorialTier === 'preferred'
          && (priorita(c.phrase) > 0 || c.phrase.requiredFacts?.some(f => f.startsWith('shot.') || f.startsWith('score.'))));
        pool = dettaglioNuovo.length ? dettaglioNuovo : gruppo;
      }
    } else if (rilievo) {
      // Un cognome da solo non racconta la beduina; una parata generica
      // perde la seconda occasione. Alterna le letture ugualmente precise.
      const precise = pool.filter(c => priorita(c.phrase) === rilievo);
      const usi = c => memory.timesHeard(c.phrase.speaker, [c.text]);
      const minimo = Math.min(...precise.map(usi));
      pool = precise.filter(c => usi(c) === minimo);
    } else if (nearGoal) {
      const pericolo = pool.filter(c => c.phrase.delivery === 'pericolo');
      if (pericolo.length) pool = pericolo;
    } else pool = chooseNames(pool);
    if (!rilievo && event.type === 'save' && !event.context?.tightFinish && event.subjectIds?.goalkeeper) {
      // Una presa ordinaria è anche l’occasione di riconoscere chi l’ha fatta.
      // Dopo il suo nome si torna all’intero repertorio; una seconda occasione
      // o un esito nel finale mantengono la precedenza.
      const giaNominato = history.some(h => now - h.time < 90000 && ['save', 'penalty_saved'].includes(h.eventType)
        && h.parts?.some(p => (p.kind === 'player_name' || p.kind === 'azione_con_nome') && p.subjectId === event.subjectIds.goalkeeper));
      const conSoggetto = pool.filter(c => c.phrase.editorialReason === 'parata-soggetto-sottinteso');
      if (!pool.some(c=>c.phrase.kind==='azione_con_nome') && !giaNominato && conSoggetto.length && phrases.some(p => p.kind === 'player_name'
          && p.subject?.id === event.subjectIds.goalkeeper && eligiblePhrase(p, event, memory, now, config, history, true).ok)) pool = conSoggetto;
    }
    if (config.rotatePassCalls && event.type === 'pass' && pool[0]?.phrase.speaker === 'play_by_play'
        && pool.every(c => c.phrase.kind !== 'player_name')) {
      // Sullo stesso possesso possono essere veri più dettagli. Fra le letture
      // verificate dello sviluppo usa prima quelle sentite meno, anche quando
      // una era di riserva. Un appoggio generico non copre il servizio al centro.
      const tecniche = pool.filter(c => isMeaningfulPassPhrase(c.phrase));
      const alCentro = tecniche.filter(c => c.phrase.requiredFacts.some(f => f === 'pass.centerReception' || f === 'pass.returnedOutside'));
      // Due ricezioni consecutive libere non richiedono due sinonimi di
      // «smarcato». Anche un semplice passaggio è una lettura alternativa
      // quando tutti i rilievi tattici disponibili sono appena passati.
      const fresche = semantic ? preferFreshTopics(pool, history, now, config) : pool;
      const sviluppiFreschi = fresche.filter(c => isMeaningfulPassPhrase(c.phrase));
      const coerenti = alCentro.length ? alCentro : sviluppiFreschi.length ? sviluppiFreschi : fresche;
      const usi = c => memory.timesHeard(c.phrase.speaker, [c.text]);
      const minimo = Math.min(...coerenti.map(usi));
      pool = coerenti.filter(c => usi(c) === minimo);
      const autonome = c => memory.chiamateAscoltate(c.phrase.speaker, [c.text]);
      const menoDaSole = Math.min(...pool.map(autonome));
      pool = pool.filter(c => autonome(c) === menoDaSole);
      if (semantic) pool = preferFreshTopics(pool, history, now, config);
    }
    if (pool[0]?.phrase.speaker !== 'analyst') pool = preferEditorialTier(preferTightFinish(pool));
    const preferredPasses = pool.filter(candidate => isMeaningfulPassPhrase(candidate.phrase)
      || candidate.phrase.event === 'pass' && letturaTattica(candidate));
    if (preferredPasses.length) pool = preferredPasses;
    if (pool[0]?.phrase.speaker !== 'analyst') pool = preferEditorialValue(pool);
  }
  if (semantic) {
    if (!config.naturalEditorial) pool = chooseNames(pool);
    pool = preferFreshTopics(pool, history, now, config);
  }
  if (config.naturalEditorial && pool[0]?.phrase.speaker === 'analyst') {
    // B sviluppa un altro fatto della stessa azione prima di ripetere il tema
    // appena annunciato da A, anche se la variante fresca è di riserva.
    const letture = pool.filter(letturaTattica);
    pool = preferEditorialValue(preferEditorialTier(letture.length ? letture : pool));
  }
  // Fra temi freschi, il replay privilegia il gesto realmente documentato.
  // Un semplice massimo vantaggio non copre automaticamente l'analisi del tiro.
  const rank = c => (Number(relevance ? relevance(c.phrase) : c.phrase.relevance) || 0)
    + (!config.naturalEditorial && config.preferTechnicalReplay && event.type === 'replay' && c.phrase.speaker === 'analyst'
      && c.phrase.requiredFacts?.some(f => f.startsWith('shot.')) ? 1 : 0);
  const bestRelevance = Math.max(...pool.map(rank));
  pool = pool.filter(c => rank(c) === bestRelevance);
  if (!semantic && !config.naturalEditorial) pool = chooseNames(pool);
  if (config.naturalEditorial && !decisivo) {
    const bestType = Math.min(...pool.map(candidate => candidate.typeRank));
    pool = pool.filter(candidate => candidate.typeRank === bestType);
  }
  // Sacchetto mescolato privato: prima le varianti meno usate della famiglia
  // compatibile. Le guardie restano il primo filtro; nessun fatto dal testo.
  const uses = c => history.filter(h => h.parts ? h.parts.some(p => p.phraseId === c.phrase.id || p.text === c.text)
    : h.phraseId === c.phrase.id || h.text === c.text).length;
  if (config.naturalEditorial && config.rotateEquivalentCalls && pool.every(c => c.phrase.editorialTier === 'preferred'
      && c.phrase.kind !== 'player_name' && memory.timesHeard(c.phrase.speaker, [c.text]) > 0)) {
    const information = new Set(pool.map(equivalentInformation));
    const menoUsata = Math.min(...pool.map(c => memory.timesHeard(c.phrase.speaker, [c.text])));
    const menoAscoltate = candidates.filter(c => c.phrase.matchEligible === true && c.phrase.kind !== 'player_name'
      && ['preferred', 'reserve'].includes(c.phrase.editorialTier) && information.has(equivalentInformation(c))
      && memory.timesHeard(c.phrase.speaker, [c.text]) < menoUsata);
    if (menoAscoltate.length) pool = preferEditorialValue(preferEditorialTier(menoAscoltate));
  }
  const fewest = Math.min(...pool.map(uses));
  pool = pool.filter(c => uses(c) === fewest);
  onChoices?.(pool.map(c => c.phrase));
  return pool[Math.floor(memory.random() * pool.length)];
}
