// Certifica i testi che possono uscire dai sorteggi di produzione su un evento
// osservato. Ogni scenario è un'alternativa, non un elenco di battute consecutive.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { creaCompositore, golDiSoloPunteggio } from '../src/telecronaca/composizioni.js';
import { createMemory } from '../src/telecronaca/memoria.js';
import { codaDiRilascioIntera, rilascioInDiretta, analystAllowed, compositionWindowMs, isGoalEvent, isShotRelease, pausaFraIncisioni, regiaDelMomento, sanzioneConPocoTempo, speechDelay } from '../src/telecronaca/regia.js';
import { eligiblePhrase, selectPhrase } from '../src/telecronaca/selettore.js';
import { aspettiGiaRaccontati } from '../src/telecronaca/dialogo.js';
import { apertureDiTiroRapide, topicForPhrase } from '../src/telecronaca/argomenti.js';
import { createCommentaryAdapter } from '../src/telecronaca/adapter.js';
import { snapshotMatch, snapshotPlayer, snapshotShot } from '../src/telecronaca/contesto.js';
import { emettiSegnale } from '../src/telecronaca/segnali.js';

const numerali = /\b(?:zero|un[oa]?|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|tredici|quattordici|quindici|sedici|diciassette|diciotto|diciannove|vent[\p{L}]*|trent[\p{L}]*|prim[oaie]|second[oaie]|terz[oaie]|quart[oaie]|quint[oaie]|\d+)\b/gu;
const canonico = testo => testo.toLocaleLowerCase('it').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(numerali, '#');
const soloCifre = /^(?:(?:#|a|ad|pari|per|ora|siamo|sul|sull|è|e|il|risultato|tabellone|gol|reti|vantaggio|di|in|rete|pareggio|svantaggio|lunghezze)\s*)+$/u;
const numerica = p => p.semanticGroup === 'gol:tabellone' || p.requiredFacts?.some(f => f.startsWith('score.afterForScorer.'));
const ammissibile = p => p.kind !== 'player_name' && !p.subject && !p.variables?.length && !numerica(p) && !soloCifre.test(canonico(p.text));
const ruoliAmmessi = ['pass', 'save', 'penalty_saved', 'ordinary_foul', 'offensive_foul', 'exclusion', 'penalty_awarded', 'timeout', 'period_end', 'period_start', 'sprint_won', 'goalkeeper_restart', 'corner_awarded', 'replay', 'second_personal_foul', 'third_personal_foul', 'player_returned'];

export function verificaRepertorio(frasi, durata, config) {
  const ammissibili = new Map(frasi.map(p => [p, ammissibile(p)]));
  const metadati = new Map();
  const aperture = new Map(), perVoce = new Map(), dallaPartita = new Set(), daCasiGuidati = new Set();
  const eventiSpontanei = new Map();
  const momenti = new Map(), momentiSpontanei = new Map(), nomiTiroGuida = new Set(), nomiTiroPartita = new Set();
  const diceSuperiorita = f => f === 'power_play_goal' || f.startsWith('shot.') && /[Aa]dvantage/.test(f)
    || /^sanction\.(?:sixAgainstFive|twoExtraPlayers|firstPowerPlay|secondPowerPlay|thirdPowerPlay)$/.test(f)
    || /^reentry\.(?:backToEven|backToFullStrength|powerPlayExpiredScoreless|powerPlayLostPossession)$/.test(f);
  function aggiungi(gruppi, chiave, testo) {
    if (!gruppi.has(chiave)) gruppi.set(chiave,new Set());
    gruppi.get(chiave).add(testo);
  }
  function momentoDi(e) {
    if (isShotRelease(e)) return 'rilasci';
    if (isGoalEvent(e)) return 'gol';
    if (e.type==='save' || e.type==='penalty_saved') return 'parate';
    if (e.type==='ordinary_foul') return 'falli ordinari';
    if (e.type==='offensive_foul') return 'falli in attacco';
    if (['exclusion','simultaneous_exclusions','second_personal_foul','third_personal_foul'].includes(e.type)) return 'espulsioni';
    if (e.type==='player_returned') return 'rientri';
  }
  const cataloghi = new Map();
  function candidati(voce, tipi) {
    const chiave = [voce, ...tipi].join('|');
    if (!cataloghi.has(chiave)) cataloghi.set(chiave, frasi.filter(p => p.speaker === voce && tipi.has(p.event)));
    return cataloghi.get(chiave);
  }
  const nessunAscolto = () => 0;
  const perId = new Map(frasi.map(p => [p.id, p]));
  const compose = creaCompositore(frasi), note = new Map(), viste = new Set(), perTipo = new Map(), perTema = new Map();
  const esempi = new Map(), controllati = new Map(), ultimaAzione = new Map(), geometria = new Set();
  function registra(e, sequenza, finestraOsservata, daPartitaRegistrata = false, finoAlProssimoEvento = 0) {
    if (!e || e.highlight || !ruoliAmmessi.includes(e.type) && !isGoalEvent(e) && !Number.isFinite(finestraOsservata)) return;
    const cfg = regiaDelMomento(config, e.context), tipi = new Set([e.type, ...e.alternativeTypes]);
    // Sul tiro in volo non si promette la seconda clip prima che sopraggiunga l'esito.
    if (isShotRelease(e) && !Number.isFinite(finestraOsservata)) return;
    const chiave = JSON.stringify([daPartitaRegistrata, finestraOsservata, finoAlProssimoEvento, e.type, e.alternativeTypes, e.facts.slice().sort(), e.context.phase, e.context.score, e.context.period,
      e.context.tightFinish, e.context.shotClock, e.context.replay?.remainingMs, e.context.quietAnalysisAllowed, e.context.quietKeeperOutlet,
      e.subjectIds, e.context.ball?.holder?.identity]);
    const mem = sequenza?.memoria ?? createMemory({ seed: 17 });
    const storiaA = mem.getHistory();
    // Una coppia già in voce conserva la sua durata completa. Nel possesso
    // simulato questi passaggi ravvicinati possono restare senza telecronaca.
    if (sequenza && (sequenza.fermata || e.time < sequenza.fine || speechDelay('play_by_play', e.time, storiaA, cfg, 0, sequenza.fine))) return;
    if (!sequenza && viste.has(chiave)) return;
    viste.add(chiave);
    for (const f of e.facts) if (f.startsWith('pass.')) geometria.add(f);
    controllati.set(e.type, (controllati.get(e.type) || 0) + 1);
    const scelteA = contaVoce('play_by_play', mem, e.time);
    if (sequenza) {
      if (scelteA) {
        ricorda(mem, scelteA, e.time);
        sequenza.fine = e.time + scelteA.ms;
      }
      // Percorso percorribile in cui il sorteggio non richiede un seguito di B.
      return;
    }
    if (isGoalEvent(e) && scelteA) ultimaAzione.set(e.chainId, scelteA);
    const precedente = e.type === 'replay' ? ultimaAzione.get(e.chainId) : scelteA;
    if (!precedente) return;
    const analisi = createMemory({ seed: 17 });
    ricorda(analisi, precedente, 0);
    const fine = precedente.ms, adesso = fine + cfg.analystGapMs;
    if (!analystAllowed(e, e.context, analisi.getHistory()) || speechDelay('analyst', adesso, analisi.getHistory(), cfg, 0, fine)) return;
    // In diretta le risposte hanno il TTL del fatto o 6,5 secondi per la presa/passaggio.
    const attesaReplay = e.type === 'replay' ? Math.max(0, e.time - precedente.evento.time) : 0;
    const ritardoRisposta = Math.max(0, adesso - attesaReplay);
    const scadenza = ['pass', 'save'].includes(e.type) ? 6500 : e.ttl;
    if (ritardoRisposta >= scadenza) return;
    if (isGoalEvent(e) && cfg.preferReplayAnalysis && e.context.replay?.phase !== 'diretta') return;
    contaVoce('analyst', analisi, adesso);

    function ricorda(memory, proposta, ora) {
      const parti = proposta.parti.map(p => ({ phraseId: p.id, speaker: p.speaker, text: p.text, topic: topicForPhrase(p),
        family: p.family, intensity: p.intensity, kind: p.kind, subjectId: p.subject?.id }));
      const origine = proposta.evento, intervento = { ...parti[0], id: origine.id, eventType: origine.type,
        context: origine.context, eventId: origine.id, chainId: origine.chainId, parts: parti.length > 1 ? parti : undefined };
      memory.record(intervento, ora);
      if (parti.length > 1) memory.recordPart(intervento, 1, ora + durata(proposta.parti[0]) + pausaFraIncisioni(...proposta.parti));
    }

    function contaVoce(voce, memory, time) {
      if (e.type === 'replay' && voce === 'play_by_play') return;
      const hist = memory.getHistory(), centro = e.type === 'pass' && e.facts.includes('pass.centerReception');
      let pool = candidati(voce, tipi)
        .filter(p => !p.subject || p.subject.id === e.subjectIds?.[p.subject.role]);
      if (voce === 'analyst' && isGoalEvent(e) && cfg.preferReplayAnalysis) {
        pool = pool.filter(p => p.editorialKind === 'analysis' && p.requiredFacts?.includes('goal.confirmed') && p.requiredFacts.length > 1);
      }
      if ((centro || isShotRelease(e) || sanzioneConPocoTempo(e)) && voce === 'play_by_play') {
        const brevi = pool.filter(p => durata(p) <= 1400 && (!centro || p.requiredFacts.includes('pass.centerReception')) && eligiblePhrase(p, e, memory, time, cfg, hist).ok);
        if (brevi.length) pool = rilascioInDiretta(e,cfg) ? apertureDiTiroRapide(brevi,durata) : brevi;
      }
      const prime = new Set();
      const dettiDaA = voce === 'analyst' ? aspettiGiaRaccontati(e, hist, perId) : null;
      const sceltaCronologica = sequenza ? selectPhrase({ phrases: pool, event: e, speaker: voce, now: time, config: cfg, memory, dettiDaA })?.phrase : null;
      for (const sceltaDiRamo of [0, .999999]) selectPhrase({ phrases: pool, event: e, speaker: voce, now: time, config: cfg,
        memory: { ...memory, random: () => sceltaDiRamo }, dettiDaA, onChoices: ps => ps.forEach(p => prime.add(p)) });
      let testimone;
      const requisiti = new Map();
      function ammessaCoda(p) {
        if (!requisiti.has(p)) requisiti.set(p, eligiblePhrase(p, e, memory, time, cfg, hist, true).ok);
        return requisiti.get(p);
      }
      const ritardo = voce === 'analyst'
        ? Math.max(0, time - (e.type === 'replay' ? Math.max(0, e.time - precedente.evento.time) : 0)) : 0;
      // Il sorteggio vede solo il tempo noto alla regia. La verifica della
      // durata realmente disponibile avviene dopo il sorteggio: anticipare
      // l'arrivo del prossimo avversario cambierebbe le opzioni del motore.
      const inReplay = e.type === 'replay' || voce === 'analyst' && isGoalEvent(e);
      let finestra = Infinity;
      if (Number.isFinite(e.maxDurationMs)) finestra = Math.min(finestra, e.maxDurationMs - ritardo);
      if (inReplay) finestra = Math.min(finestra, (e.context.replay?.remainingMs || 0) - cfg.replayMarginMs - ritardo);
      const finestraRegia = Math.min(compositionWindowMs(e), finestra);
      if (Number.isFinite(finestraOsservata)) finestra = Math.min(finestra, finestraOsservata - ritardo);
      else if (e.context.phase === 'live' && ['pass', 'save'].includes(e.type)) {
        const secondiRimasti = Math.min(e.context.clock, e.context.shotClock);
        finestra = Math.min(finestra, secondiRimasti * 1000 - ritardo);
      } else finestra = Math.min(finestra, finestraRegia);
      if (!Number.isFinite(finestra) || finestra <= 0) return;
      for (const primario of prime) {
        const singola = rilascioInDiretta(e,cfg) && voce === 'play_by_play';
        const finisceSulContatto = singola && finoAlProssimoEvento >= durata(primario) &&
          codaDiRilascioIntera(durata(primario),finestra);
        const spazio = finisceSulContatto ? Math.min(finoAlProssimoEvento,finestra + 700) : finestra;
        if (!Number.isFinite(durata(primario)) || durata(primario) <= 0 || durata(primario) > spazio) continue;
        if (golDiSoloPunteggio(primario) && e.facts.some(f => f.startsWith('score.afterForScorer.')) && pool.some(p => numerica(p) && eligiblePhrase(p, e, memory, time, cfg, hist).ok)) continue;
        const accetta = altro => ammessaCoda(altro) && durata(primario) + durata(altro) + pausaFraIncisioni(primario, altro) <= finestraRegia;
        let gruppi;
        const scelta = singola || durata(primario) >= finestraRegia ? null : compose({ phrase: primario, event: e, accetta, random: primario === sceltaCronologica ? memory.random : () => .31,
          usi: hist.length ? p => memory.timesHeard(voce, [p.text]) : nessunAscolto,
          usiCoppia: hist.length ? ps => memory.timesHeard(voce, ps.map(p => p.text)) : nessunAscolto,
          onChoices: g => {gruppi = g;} });
        if (scelta) {assert.ok(gruppi?.some(g => g.some(c => c === scelta)), 'la scelta effettiva appartiene al sorteggio');}
        const opzioni = gruppi || [[[primario]]];
        for (const gruppo of opzioni) for (const parti of gruppo) {
          const ms = parti.reduce((n, p, i) => n + durata(p) + (i ? pausaFraIncisioni(parti[i - 1], p) : 0), 0);
          if (!Number.isFinite(ms) || ms <= 0 || ms > spazio) continue;
          // La preparazione finale della regia può sostituire un passaggio già
          // ripetuto. Contiamo solo il ramo che conserva esattamente il sorteggio.
          if (hist.length && voce === 'play_by_play' && e.type === 'pass' && (memory.chiamateAscoltate(voce, parti.map(p => p.text)) > 0
              || parti.length > 1 && memory.chiamateAscoltate(voce, [parti[0].text]) >= 2)) {
            if (sequenza && primario === sceltaCronologica && (!scelta || scelta === parti)) sequenza.fermata = true;
            continue;
          }
          if (sequenza ? primario === sceltaCronologica && (!scelta || scelta === parti) : !testimone || ms < testimone.ms) testimone = { evento: e, parti, ms };
          if (singola && primario.kind === 'player_name' && primario.subject?.role === 'shooter') {
            (daPartitaRegistrata ? nomiTiroPartita : nomiTiroGuida).add(canonico(primario.text));
          }
          if (!parti.every(p => ammissibili.get(p))) continue;
          const codice = parti.map(p => p.id).join('|');
          if (!metadati.has(codice)) {
            const testo = parti.map(p => p.text).join(' ');
            metadati.set(codice, { parlato: testo, key: canonico(testo) });
          }
          const { parlato, key } = metadati.get(codice);
          if (soloCifre.test(key)) continue;
          if (!note.has(key)) note.set(key, parti.length);
          const momento=momentoDi(e);
          const esplicita=parti.some(p=>p.requiredFacts?.some(diceSuperiorita)
            && /superiorità|inferiorità|(?:uomo|uomini|giocat[oi]r[ei]|difensore) in (?:più|meno)|(?:sei|cinque) contro (?:sei|cinque|quattro)|parità numerica/iu.test(p.text));
          if (momento) aggiungi(momenti,momento,key);
          if (esplicita && e.type!=='pass') aggiungi(momenti,'superiorità esplicita',key);
          if (daPartitaRegistrata) {
            if (momento) aggiungi(momentiSpontanei,momento,key);
            if (esplicita && e.type!=='pass') aggiungi(momentiSpontanei,'superiorità esplicita',key);
          }
          if (daPartitaRegistrata) {
            dallaPartita.add(key);
            if (!eventiSpontanei.has(e.type)) eventiSpontanei.set(e.type, new Set());
            eventiSpontanei.get(e.type).add(key);
          } else daCasiGuidati.add(key);
          if (!perVoce.has(voce)) perVoce.set(voce, new Set());
          perVoce.get(voce).add(key);
          const tema = topicForPhrase(primario) || e.type;
          if (!aperture.has(tema)) aperture.set(tema, new Set());
          aperture.get(tema).add(primario.id);
          for (const [mappa, chiave] of [[perTipo, e.type], [perTema, tema]]) {
            if (!mappa.has(chiave)) mappa.set(chiave, new Set());
            mappa.get(chiave).add(key);
          }
          if (!esempi.has(tema)) esempi.set(tema, { tipo: e.type, voce, frase: parlato, incisioni: parti.map(p => p.id), durataMs: ms, finestraMs: Math.round(spazio), ...(finisceSulContatto ? {voloMs: Math.round(finestra)} : {}), evento: e.id, tempoMs: Math.round(e.time),
            condizioni: [...new Set(parti.flatMap(p => p.requiredFacts))] });
        }
      }
      return testimone;
    }
  }
  const dimensioni = mappa => Object.fromEntries([...mappa].map(([k, v]) => [k, v.size]).sort((a, b) => b[1] - a[1]));
  return { registra, rapporto: () => ({ profilo: 'Normale', incontro: 'ITA-HUN', condizione: 'cache calda, frequenza e finestre di produzione',
    esclusioni: ['cognomi e identificativi giocatore', 'testo variabile', 'lettura del tabellone', 'equivalenze di numeri, maiuscole e punteggiatura'],
    dallaPartitaRegistrata: dallaPartita.size, perEventoDallaPartita: dimensioni(eventiSpontanei),
    perMomento: dimensioni(momenti), perMomentoDallaPartita: dimensioni(momentiSpontanei),
    tiratoriNominabiliNeiVoliMisurati: {spontanei:nomiTiroPartita.size,guidati:nomiTiroGuida.size},
    daCasiGuidati: daCasiGuidati.size, soloDaCasiGuidati: note.size - dallaPartita.size, perVoce: dimensioni(perVoce),
    improntaTesti: createHash('sha256').update([...note.keys()].sort().join('\n')).digest('hex'),
    distinte: note.size, composte: [...note.values()].filter(n => n > 1).length, autonome: [...note.values()].filter(n => n === 1).length,
    scenari: Object.fromEntries(controllati), ricezioniOsservate: [...geometria].sort(), perEvento: dimensioni(perTipo), aperturePerTema: dimensioni(aperture), perTema: dimensioni(perTema), esempi: Object.fromEntries(esempi) }) };
}

// Stessi giocatori e stessa direzione di attacco. Cambiano la geometria dello
// scambio, l'avversario più vicino, l'orientamento e il tempo di possesso.
// Le guardie arrivano da pass_released/ball_received e snapshotMatch.
export function esercitaRicezioni(selezione, visita) {
  const sede = 12.5, halfWidth = 10; // dimensioni regolamentari effettive della partita
  const squadre = selezione.map((t, idx) => ({ idx, dir: idx ? -1 : 1, score: idx ? 3 : 4, codice: t.codice, name: t.codice, players: [] }));
  for (const [idx, t] of selezione.entries()) {
    const team = squadre[idx];
    team.players = t.rosa.slice(0, 7).map((scheda, i) => ({ scheda, team, uid: idx * 20 + i, isGK: scheda.ruolo === 0,
      name: scheda.nome, mano: scheda.mano, x: (idx ? -1 : 1) * (-8 + i), z: 0, fx: team.dir, fz: 0, num: i + 1, stamina: 1 }));
  }
  const att = squadre[0], avv = squadre[1], boa = att.players.find(p => p.scheda.ruolo === 1), portiere = att.players.find(p => p.isGK);
  const fuori = att.players.filter(p => p !== boa && !p.isGK);
  const mancino = selezione[0].rosa.find(p => p.mano === 'S' && p.ruolo > 1);
  const sinistroInAcqua = att.players.find(p => p.scheda.id === mancino?.id);
  const sinistro = sinistroInAcqua || (mancino ? { ...fuori[2], scheda: mancino, mano: 'S', name: mancino.nome } : null);
  const gioco = { state: 'play', period: 2, clock: 110, shot: 22, time: 10, possTeam: att };
  const palla = { kind: null, state: 'held', holder: null, x: 0, z: 0 };
  const stato = () => snapshotMatch({ game: gioco, ball: palla, teams: squadre, halfLength: sede, halfWidth, periodLength: 180, generation: 1,
    azione: avv.players.some(p => p.excluded) && !att.players.some(p => p.excluded) ? 'superiorita' : 'parita', centroInCampo: t => t.players.find(p => p.scheda.ruolo === 1) });
  let revisione = 0;
  const schemi = [
    [portiere, fuori[0], [-11, 0], [-6, 4]], [portiere, fuori[0], [-11, 1], [3, -5]],
    [fuori[0], fuori[1], [-3, 5], [-2, 3]], [fuori[0], fuori[1], [-5, 4], [1, -5]],
    [fuori[0], fuori[1], [0, 2], [5, 4]], [fuori[0], fuori[1], [4, 5], [2, 2]], [fuori[0], fuori[1], [5, 4], [4, -5]],
    [fuori[0], fuori[1], [4, -4], [2, 5]], [fuori[0], fuori[1], [4, 0], [6, -4]],
    [fuori[0], fuori[1], [2, 3], [5, 1]], [fuori[0], fuori[1], [5, -5], [8, 5]],
    [fuori[0], boa, [3, -5], [10, 1]], [fuori[0], boa, [8, 4], [10, 1]], [boa, fuori[0], [10, 1], [4, 5]],
    [boa, fuori[0], [10, -1], [4, 0]], [boa, fuori[0], [10, 1], [3, -5]],
    [fuori[0], fuori[1], [5, 4], [9, 0]], [fuori[0], fuori[1], [9, 0], [4, -4]],
    [fuori[0], fuori[1], [2, 5], [4, 7]], [fuori[0], fuori[1], [-1, -6], [5, 7]],
    [boa, fuori[0], [10, 1], [5, -7]], [fuori[0], boa, [5, 7], [10, 1]]
  ];
  if (sinistro) {
    schemi.push([fuori.find(p => p !== sinistro), sinistro, [3, -4], [7, 7]], [boa, sinistro, [10, 1], [4, -7]]);
  }
  // Un terzo giocatore può fissarsi vicino alla boa. In inferiorità e
  // superiorità la rosa resta di sette corpi e uno è realmente escluso.
  for (const assetto of ['superiorita', 'inferiorita', 'cinque', 'doppio-centro']) {
    schemi.push([fuori[0], fuori[1], [2, 5], [5, -7], assetto],
      [fuori[0], boa, [3, -7], [10, 1], assetto], [boa, fuori[0], [10, 1], [4, 7], assetto],
      [portiere, fuori[1], [-11, 0], [-5, 4], assetto]);
  }
  for (const [mittente, ricevente, da, a, assetto = 'parita'] of schemi)
    for (const marcatori of [0, 1, 2]) for (const fronte of [false, true]) for (const ultimoTratto of [false, true]) {
    const secondi = ultimoTratto ? 5 : ['superiorita', 'inferiorita', 'cinque'].includes(assetto) ? 18 : 22;
    gioco.shot = secondi;
    gioco.time = 10;
    gioco.clock = 110;
    if (sinistro && !sinistroInAcqua) att.players[att.players.findIndex(p => p.uid === fuori[2].uid)] = ricevente === sinistro ? sinistro : fuori[2];
    for (const p of [...att.players, ...avv.players]) p.excluded = false;
    for (const [indice, p] of att.players.entries()) {
      p.x = p.isGK ? -11 : 1 + indice;
      p.z = p.isGK ? 0 : (indice % 2 === 0 ? -1 : 1) * (1 + indice * .7);
    }
    const terzo = att.players.find(p => !p.isGK && p !== mittente && p !== ricevente);
    if (assetto === 'inferiorita' || assetto === 'cinque')terzo.excluded = true;
    if (assetto === 'superiorita' || assetto === 'cinque')avv.players[6].excluded = true;
    if (assetto === 'doppio-centro')Object.assign(terzo, { x: 10, z: -1.6 });
    const posizioniDifesa = [[12, 0], [7, 5], [5, -5], [6, 1], [9, -4], [2, 4], [4, -1]];
    for (const [indice, p] of avv.players.entries()) {
      const [x, z] = posizioniDifesa[indice];
      p.x = x;
      p.z = z;
      if (!p.isGK && Math.hypot(p.x - a[0], p.z - a[1]) < 3.2) p.x = a[0] - 3.4 - (indice * .2);
    }
    if (marcatori > 0) Object.assign(avv.players[1], { x: a[0] - .7, z: a[1] + .5 });
    if (marcatori > 1) Object.assign(avv.players[2], { x: a[0] + .8, z: a[1] - .7 });
    Object.assign(mittente, { x: da[0], z: da[1] });
    const lunghezza = Math.hypot(sede - a[0], a[1]);
    Object.assign(ricevente, { x: a[0], z: a[1], fx: (sede - a[0]) / lunghezza * (fronte ? 1 : -1), fz: -a[1] / lunghezza * (fronte ? 1 : -1) });
    let permanenza;
    const errori = [], sequenza = { memoria: createMemory({ seed: 17 + revisione }), fine: null };
    const adapter = createCommentaryAdapter({ readState: stato, now: () => gioco.time * 1000,
      onEvent: e => {
        // Prima possibilità: il ricevitore trattiene la palla e lascia finire
        // la voce. Nella serie cronologica vale invece il prossimo rilascio.
        visita(e);
        if (secondi >= 20) visita(e, sequenza, permanenza);
      },
      onDebug: e => errori.push(e),
    });
    try {
      function passa(da, a, permanenzaMs) {
        permanenza = permanenzaMs;
        Object.assign(palla, { state: 'flight', kind: 'pass', holder: null, shooter: da, target: a });
        emettiSegnale('pass_released', { shooter: snapshotPlayer(da), revision: ++revisione });
        gioco.time += .45;
        gioco.shot = secondi - (gioco.time - 10);
        gioco.clock = 110 - (gioco.time - 10);
        Object.assign(palla, { state: 'held', kind: null, holder: a });
        emettiSegnale('ball_received', { receiver: snapshotPlayer(a), passRevision: revisione });
      }
      passa(mittente, ricevente, 380);
      gioco.time += .38; passa(ricevente, mittente, 440);
      gioco.time += .44; passa(mittente, ricevente, 3800);
      if (secondi >= 20) {
        // Gli stessi giocatori si restituiscono la palla con tempo sufficiente
        // per chiamate complete. Sono 6 appoggi nell'arco di un possesso.
        gioco.time += 3.8; passa(ricevente, mittente, 4200);
        gioco.time += 4.2; passa(mittente, ricevente, 4700);
        gioco.time += 4.7; passa(ricevente, mittente, 3600);
      }
      assert.deepEqual(errori, []);
    } finally {
      adapter.dispose();
    }
  }
  // Il portiere può trattenere una presa pulita, permettendo a B di spiegare
  // il tiro appena fermato prima dell'apertura di un nuovo contropiede.
  const estremi = selezione[1].rosa.filter(p => p.ruolo > 1);
  const mani = ['D', 'S'].map(m => estremi.find(p => p.mano === m)).filter(Boolean);
  for (const scheda of mani) for (const distanza of [3.3, 8.7]) for (const lob of [false, true]) for (const uomoInPiu of [false, true]) {
    const tiratore = avv.players.find(p => p.scheda.id === scheda.id) || { ...avv.players[1], scheda, mano: scheda.mano, name: scheda.nome };
    if (!avv.players.includes(tiratore)) avv.players[1] = tiratore;
    for (const [indice, p] of avv.players.entries())Object.assign(p, { excluded: false, x: 1 + indice, z: indice - 3 });
    for (const p of att.players)p.excluded = false;
    att.players.at(-1).excluded = uomoInPiu;
    Object.assign(tiratore, { x: -sede + distanza, z: 0 });
    Object.assign(portiere, { x: -11.8, z: 0 });
    Object.assign(gioco, { time: 80, clock: 85, shot: 24, possTeam: avv });
    Object.assign(palla, { state: 'flight', kind: 'shot', holder: null, shooter: tiratore, daTiro: true, lob, skipped: false,
      toccoPortiere: false, tipoTiro: uomoInPiu ? 'superiorita' : 'perimetro', revisioneTiro: ++revisione,
      tiroReplay: { uid: tiratore.uid, nome: tiratore.name, numero: tiratore.num, squadra: avv.codice,
        tipo: lob ? 'shot' : 'polso', distanza, rigore: false } });
    let notifica;
    const esiti = [];
    const osservatore = createCommentaryAdapter({ readState: stato, now: () => gioco.time * 1000,
      subscribeAnnouncements: ascolta => {notifica = ascolta; return () => {};},
      onEvent: e => {if (e.type === 'save')esiti.push(e);} });
    try {
      emettiSegnale('shot_released', { shooter: snapshotPlayer(tiratore), shot: snapshotShot(palla) });
      gioco.time += .7;
      Object.assign(palla, { state: 'held', kind: null, holder: portiere, toccoPortiere: true });
      notifica('parata', null, { titolo: 'Parata!', squadra: att, p: portiere, dettaglio: 'presa', extra: { esitoConfermato: true } });
      assert.equal(esiti.length, 1);
      assert.ok(esiti[0].context.quietKeeperOutlet);
      // Il portiere controlla ancora il pallone a dieci secondi dalla parata.
      Object.assign(gioco, { possTeam: att, time: gioco.time + 10, clock: 75, shot: 14 });
      assert.ok(stato().quietKeeperOutlet);
      visita(esiti[0], null, 10000);
    } finally { osservatore.dispose(); }
  }

}
