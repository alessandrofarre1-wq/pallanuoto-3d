// Un limite inferiore riproducibile, non il prodotto teorico del catalogo.
// Usa le convocazioni standard, le mani reali, i segnali dell'adapter, due MP3
// presenti, una primaria scelta dal vero selettore e una finestra di durata utile.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { createCommentaryAdapter } from '../src/telecronaca/adapter.js';
import { emettiSegnale } from '../src/telecronaca/segnali.js';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';
import { creaCompositore, indiceComposizioni } from '../src/telecronaca/composizioni.js';
import { createMemory } from '../src/telecronaca/memoria.js';
import { rilascioInDiretta, isShotOutcome, isGoalEvent, pausaFraIncisioni, compositionWindowMs, DEFAULT_CONFIG } from '../src/telecronaca/regia.js';
import { apertureDiTiroRapide } from '../src/telecronaca/argomenti.js';
import { eligiblePhrase, selectPhrase } from '../src/telecronaca/selettore.js';
import { measureMp3Frames } from '../strumenti/assembla-telecronaca-v123.mjs';
import { verificaRepertorio, esercitaRicezioni } from './repertorio-senza-nomi.mjs';
import { esercitaAzioniDecisive } from './repertorio-azioni-decisive.mjs';

const json = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url)));
const manifest = json('src/telecronaca/dati/audio-v123.json');
const nomi = json('src/telecronaca/dati/nomi-audio-v121.json'), nomiInterpretati = json('src/telecronaca/dati/nomi-interpretati.json');
const catalog = json('src/telecronaca/dati/frasi-audio-v123.json');
const diretta = json('src/telecronaca/dati/diretta207.json'), bordovasca = json('src/telecronaca/dati/bordovasca.json');
const azioni = json('src/telecronaca/dati/azioni-live218.json'), bordocampo = json('src/telecronaca/dati/diretta-estesa218.json');
import { azioniDecisive, nomiConAzione, vociSquadre } from '../src/telecronaca/dati/voci-di-gara.js';
const raccordi = existsSync(new URL('../src/telecronaca/dati/raccordi218.json',import.meta.url)) ? json('src/telecronaca/dati/raccordi218.json') : undefined;
const perId = new Map();
for (const c of [...manifest.clips, ...nomi.clips, ...nomiInterpretati.clips, ...nomiConAzione.clips, ...diretta.clips, ...bordovasca.clips, ...azioni.clips, ...bordocampo.clips, ...raccordi?.clips || [], ...azioniDecisive.clips, ...vociSquadre.clips]) {
  const bytes=readFileSync(new URL('../public/' + c.url.replace(/^\//, ''), import.meta.url));
  assert.equal(bytes.length,c.bytes,c.id);
  perId.set(c.phraseId,Math.round(measureMp3Frames(bytes,c.id).duration*1000));
}
const durata = p => perId.get(p.clipId || p.id);
const normalizza = s => s.toLocaleLowerCase('it').replaceAll('’', "'").replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
let squadre, regia;
try {
  const { rosa } = await vite.ssrLoadModule('/src/dati/rose.js');
  const {REGIA,FREQUENZE,FAMIGLIE}=await vite.ssrLoadModule('/src/telecronaca/avvio.js');
  regia = {...DEFAULT_CONFIG,...REGIA,...FREQUENZE.normale,familyCooldownMs:FAMIGLIE,replayAnalystChance:.85,nameShare:.4};
  squadre = Object.keys(json('src/dati/rose-db.json').tutti).map(codice => ({ codice, rosa: rosa(codice) }));
} finally { await vite.close(); }

const esempi = new Map();
const globale = new Set(), senzaNomi = new Set(), perTipo = new Map(), incontri = [];
let certificatore;
const soloRepertorio = process.argv.includes('--solo-repertorio');
const memoria = createMemory();
const voce = { speaker: 'play_by_play' }, analista = { speaker: 'analyst' };
assert.ok(pausaFraIncisioni(voce, { ...voce, kind: 'player_name' }) < pausaFraIncisioni(voce, voce));
assert.ok(pausaFraIncisioni(analista, analista) > pausaFraIncisioni(voce, voce));
const campione = (codice, id) => `${codice}:${id}`;
function verificaIncontro(teams, completo) {
  const frasi = applicaCurazione(catalogoPartita({ catalog, manifest, diretta, bordovasca, azioni, bordocampo, raccordi, azioniDecisive, nomi, nomiInterpretati, nomiConAzione, vociSquadre, teams }).phrases);
  if(completo)certificatore=verificaRepertorio(frasi,durata,regia);
  const alternative = indiceComposizioni(frasi), componi = creaCompositore(frasi);
  const partita = new Set(), controlli = new Set();
  const giocatori = teams.map((t, i) => t.rosa.map(p => ({ team: i, code: t.codice, identity: campione(t.codice, p.id),
    isGK: p.ruolo === 0, name: p.nome, hand: p.mano, ruolo: p.ruolo, goals: 0 })));
  let corrente, revisione = 0, notifica;
  const errori = [];
  const state = { matchId: teams.map(t => t.codice).join('-'), gameTime: 0, clock: 160, shotClock: 23, period: 1,
    possession: 0, state: 'play', phase: 'live', score: [0, 0], ball: { state: 'held', shot: {} },
    teams: teams.map((t, i) => ({ idx: i, name: t.codice, goalX: i ? -12.5 : 12.5, players: giocatori[i] })) };
  const observer = createCommentaryAdapter({ readState: () => state, now: () => state.gameTime * 1000, onEvent: e => { corrente = e; },
    subscribeAnnouncements: f => { notifica = f; return () => {}; }, onDebug: e => { if (e.reason === 'adapter-error') errori.push(e.message); } });
  let primaCoppia = false;
  function conta(tipo, soloNome = false) {
    assert.deepEqual(errori, [], 'osservazione dell’evento ' + tipo);
    assert.equal(corrente?.type, tipo);
    if(completo)certificatore.registra(corrente);
    if (soloRepertorio) { controlli.add(tipo); return; }
    const e = corrente, tipi = [e.type, ...e.alternativeTypes], speaker = tipo === 'replay' ? 'analyst' : 'play_by_play';
    let pool = frasi.filter(p => tipi.includes(p.event) && p.speaker === speaker && (!p.subject || p.subject.id === e.subjectIds[p.subject.role]));
    const centro = e.type === 'pass' && e.facts.includes('pass.centerReception');
    // Come nell'ingresso live del motore, a cache calda la prima chiamata sul
    // centro o sul rilascio è breve. La seconda ha la finestra totale del tipo.
    if (centro || tipi.includes('shot')) {
      const brevi = pool.filter(p => durata(p) <= 1400 && (!centro || p.requiredFacts.includes('pass.centerReception'))
        && eligiblePhrase(p, e, memoria, 0, regia, []).ok);
      if (brevi.length) pool = rilascioInDiretta(e,regia) ? apertureDiTiroRapide(brevi,durata) : brevi;
    }
    const possibili = new Set();
    // Scelte possibili a memoria vuota, compreso il ramo che sceglie il nome.
    // Negli altri incontri bastano i cognomi: riusiamo i casi anonimi già provati.
    for (const x of soloNome ? [0] : ['pass', 'shot'].includes(tipo) ? [0, 0.21, 0.46, 0.61, 0.75, 0.89, 0.999] : Array.from({ length: 31 }, (_, i) => i / 31)) {
      const p = selectPhrase({ phrases: pool, event: e, memory: { ...memoria, random: () => x }, now: 0, config: regia, speaker })?.phrase;
      if (p && (!soloNome || p.kind === 'player_name')) possibili.add(p);
    }
    for (const p of possibili) {
      if (rilascioInDiretta(e,regia)) {
        controlli.add(tipo); // un rilascio in diretta non monta due incisioni
        continue;
      }
      const accetta = q => Boolean(eligiblePhrase(q, e, memoria, 0, regia, [], true).ok
        && durata(p) + durata(q) + pausaFraIncisioni(p, q) <= compositionWindowMs(e));
      for (const coppia of alternative(p)) {
        const altra = coppia[0] === p ? coppia[1] : coppia[0];
        if (!accetta(altra)) continue;
        const parlato = coppia.map(q => q.text).join(' '), testo = normalizza(parlato);
        const conNome = coppia.some(q => q.kind === 'player_name');
        const chiave = tipo + (conNome ? '+nome' : '');
        if (!esempi.has(chiave)) esempi.set(chiave, parlato);
        if (!primaCoppia) {
          assert.deepEqual(componi({ phrase: p, random: () => 0, accetta: q => q === altra && accetta(q) }), coppia);
          assert.equal(componi({ phrase: p, random: () => 0, accetta: () => false }), null);
          primaCoppia = true;
        }
        if (!conNome) senzaNomi.add(testo);
        globale.add(testo); partita.add(testo);
        if (!perTipo.has(tipo)) perTipo.set(tipo, new Set());
        perTipo.get(tipo).add(testo);
        controlli.add(tipo);
      }
    }
  }
  function passaggio(team, da, a, coordinateDa, coordinateA) {
    const verso = team ? -1 : 1;
    const origine = { ...da, x: coordinateDa[0] * verso, z: coordinateDa[1] };
    const receiver = { ...a, x: coordinateA[0] * verso, z: coordinateA[1] };
    state.possession = team; state.ball = { state: 'held', holder: receiver, shot: {} };
    emettiSegnale('pass_released', { shooter: origine, revision: ++revisione });
    emettiSegnale('ball_received', { receiver, passRevision: revisione });
    conta('pass', !completo);
  }
  function tira(p, tipo, distanza, extra = {}) {
    const shot = { type: tipo, distance: distanza, revision: ++revisione, ...extra };
    state.possession = p.team; state.ball = { state: 'flight', kind: 'shot', shot };
    emettiSegnale('shot_released', { shooter: p, shot });
    return shot;
  }
  try {
    for (const [team, rosa] of giocatori.entries()) for (const p of rosa.filter(g => !g.isGK)) {
      const da = rosa.find(g => !g.isGK && g !== p);
      passaggio(team, da, p, [-2, -4.5], [5, 4.5]);  // lancio, cambio lato, ricezione fuori
      passaggio(team, da, p, [10, 0], [3, 5]);        // scarico lungo sul perimetro
      if (p.ruolo === 1) passaggio(team, da, p, [2, -5], [10, 1]); // ingresso alla boa
      // Il tiratore può rilasciare di polso sia da vicino che da fuori. I gesti di
      // schiena e la mano vengono attribuiti esclusivamente al giocatore appropriato.
      for (const d of [3.2, 8.6]) {
        tira(p, 'polso', d); conta('shot', !completo);
        tira(p, 'shot', d); conta('shot', !completo);
      }
      if (p.ruolo === 1) { tira(p, 'sciarpa', 2); conta('shot', !completo); }
    }
    if (completo) {
      // Apertura del portiere, appoggio di ritorno e nuovo rilancio. Si ascolta
      // il destinatario effettivo anche quando lo scambio cambia direzione.
      for (const team of [0, 1]) {
        const portiere = giocatori[team].find(p => p.isGK), esterno = giocatori[team].find(p => p.ruolo > 1);
        for (const lato of [-1, 1]) {
          passaggio(team, portiere, esterno, [-10, 0], [3, lato * 6]);
          assert.ok(corrente.facts.includes('pass.goalkeeperOutlet'));
          passaggio(team, esterno, portiere, [3, lato * 6], [-10, 0]);
          assert.ok(corrente.facts.includes('pass.directReturnToSender'));
        }
      }
      // Una sequenza coerente di punteggi per verificare pareggio, sorpasso e
      // massimo vantaggio attraverso le stesse notifiche native che generano i replay.
      const gesti = ['sciarpa', 'polso', 'beduina', 'torsione', 'colonnello', 'shot', 'rovesciata', 'schizzo'];
      const parziale = [0, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 0, 0,
        1, 1, 1, 0, 1, 0, 0, 0];
      for (const [i, team] of parziale.entries()) {
        state.gameTime += 22; state.clock = 180 - state.gameTime % 180; state.period = 1 + Math.floor(state.gameTime / 180);
        const gesto = gesti[i % gesti.length], boa = ['sciarpa', 'beduina', 'rovesciata'].includes(gesto);
        const p = giocatori[team].find(g => boa ? g.ruolo === 1 : g.ruolo > 1); p.goals++;
        const shot = tira(p, gesto, boa || gesto === 'schizzo' ? 3.2 : 8.6,
          { actionType: boa ? 'centroboa' : i % 3 ? 'superiorita' : 'normale', lob: gesto === 'shot',
            goalkeeperDisplacement: i % 2 === 0 ? 0.8 : 0.2 });
        state.ball = { state: 'dead', inGoal: true, shot: { ...shot, bounced: gesto === 'polso' || gesto === 'torsione',
          goalkeeperTouch: i % 3 === 0, defenderTouch: i % 3 === 1 } };
        state.state = 'goal'; state.phase = 'pause'; state.score[team]++;
        notifica('gol', null, { squadra: { idx: team } });
        assert.ok(corrente.facts.includes('goal.confirmed'), 'gol confermato sul ' + state.score.join('-'));
        conta(corrente.type);
        state.phase = 'replay'; state.replay = { phase: 'replay', id: i + 1, remainingMs: 7500 };
        observer.poll(); conta('replay');
        state.replay = null; state.state = 'play'; state.phase = 'live';
      }
      const sanzionato = teams[0].rosa.find(p => p.ruolo === 1);
      const panchina = { idx: 0, codice: teams[0].codice };
      const giocatore = { scheda: sanzionato, team: panchina, pf: 1 };
      const fischia = (tipo, titolo, atteso) => { notifica(tipo, null, { titolo, squadra: panchina, p: giocatore }); conta(atteso); };
      state.period = 3; state.clock = 0;
      fischia('fine', '', 'period_end');
      state.period = 4; state.clock = 48;
      fischia('espulsione', '', 'exclusion');
      fischia('fallo', 'Controfallo', 'offensive_foul');
      fischia('rigore', 'Rigore per ' + teams[0].codice, 'penalty_awarded');
      fischia('timeout', '', 'timeout');
      const keeper = teams[0].rosa.find(p => p.ruolo === 0);
      for (const margine of [2, 1]) {
        if (margine === 1) {
          const tiratore = giocatori[1].find(g => !g.isGK);
          const shot = tira(tiratore, 'polso', 4); tiratore.goals++;
          state.ball = { state: 'dead', inGoal: true, shot }; state.score[1]++;
          notifica('gol', null, { squadra: { idx: 1 } }); conta('deficit_reduced');
          fischia('fallo', 'Fallo', 'ordinary_foul');
        }
        assert.equal(state.score[0] - state.score[1], margine);
        for (const rebound of [false, true]) {
          tira(giocatori[1].find(g => !g.isGK), 'shot', 7);
          const p = { scheda: keeper, team: { codice: teams[0].codice, idx: 0 }, isGK: true };
          state.ball = { state: rebound ? 'loose' : 'held', holder: rebound ? null : { identity: campione(teams[0].codice, keeper.id) }, shot: {} };
          notifica('parata', null, { titolo: 'Parata!', p, dettaglio: rebound ? 'respinta' : 'presa', extra: { esitoConfermato: true } });
          conta('save');
        }
      }
      for (const tipo of ['pass', 'shot', 'equalizer', 'lead_change', 'maximum_lead', 'deficit_reduced', 'replay', 'save', 'timeout', 'period_end', 'exclusion', 'offensive_foul', 'penalty_awarded']) assert.ok(controlli.has(tipo), tipo);
    }
  } finally { observer.dispose(); }
  assert.deepEqual(errori, []);
  if (completo) {
    esercitaRicezioni(teams, certificatore.registra);
    esercitaAzioniDecisive(teams, certificatore.registra);
    const fisica = fileURLToPath(new URL('./repertorio-voli-reali.mjs', import.meta.url));
    for (const {evento,finestra,limite} of JSON.parse(execFileSync(process.execPath,[fisica],{encoding:'utf8',maxBuffer:4000000}))) {
      certificatore.registra(evento,null,finestra,false,limite);
    }
    const acquisita = JSON.parse(gunzipSync(readFileSync(new URL('./riferimenti/repertorio-ita-hun.json.gz', import.meta.url))));
    assert.deepEqual(acquisita.squadre, teams.map(t=>t.codice));
    for (const [i,{evento,finestraMs}] of acquisita.eventi.entries()) {
      // La coda breve è dimostrabile solo quando il prossimo evento è
      // proprio l’esito di quel volo e l’azione seguente lascia il tempo.
      const esito=acquisita.eventi[i+1]?.evento;
      // Le sostituzioni automatiche subito dopo la rete lasciano accesa
      // la voce A. Si misura fino al primo successivo evento di gioco.
      const successivo=acquisita.eventi.slice(i+2).find(r=>r.evento.type!=='substitution_completed')?.evento;
      const stessoTiro = esito && esito.chainId===evento.chainId && (isGoalEvent(esito)||isShotOutcome(esito))
        && Math.abs(esito.time-evento.time-finestraMs)<=2;
      const limite = stessoTiro && successivo ? successivo.time-evento.time : 0;
      certificatore.registra(evento,null,finestraMs,true,limite);
    }
  }
  incontri.push({ squadra: state.matchId, coppie: partita.size });
}
// Anche quando entrambe le clip esistono, un incipit ribattuto, una seconda
// identità o un dato non osservato devono escludere l'accostamento.
function guardieDellaCoppia() {
  const frasi = applicaCurazione(catalogoPartita({ catalog, manifest, nomi, diretta: json('src/telecronaca/dati/diretta207.json'), teams: squadre.filter(t => t.codice === 'ITA') }).phrases);
  const perId = new Map(frasi.map(p => [p.id, p]));
  const cerca = id => { assert.ok(perId.has(id), id); return perId.get(id); };
  const alternative = indiceComposizioni(frasi), componi = creaCompositore(frasi);
  const haCoda = (prima, dopo) => [...alternative(cerca(prima))].some(c => c[0].id === prima && c[1].id === dopo);
  assert.equal(haCoda('w7v122_espulsione_04', 'w7v123_v123_contesto_espulsione_04'), false);
  assert.equal(haCoda('w7v123_v123_azione_goal_superiorita_01', 'w7v123_v123_azione_goal_pareggio_01'), false);
  const phrase = cerca('w7v104_pass_play_by_play_005');
  const a = cerca('w7v123_v123_azione_pass_perimetro_03'), b = cerca('w7v123_v123_azione_pass_perimetro_08');
  const e = { type: 'pass', facts: [...phrase.requiredFacts, 'pass.perimeterReception'] };
  const accetta = q => [a, b].includes(q) && eligiblePhrase(q, e, memoria, 0, regia, [], true).ok;
  assert.deepEqual(componi({ phrase, accetta, random: () => 0, usi: q => q === b ? 0 : 1 }), [phrase, b]);
  assert.deepEqual(componi({ phrase, accetta, random: () => 0, usi: q => q === b ? 0 : 1,
    usiCoppia: coppia => coppia[1] === b ? 1 : 0 }), [phrase, a]);
  e.facts = [...phrase.requiredFacts];
  assert.equal(componi({ phrase, accetta, random: () => 0 }), null);
  const nome = frasi.find(p => p.kind === 'player_name' && p.event === 'pass');
  assert.ok(haCoda(nome.id, 'diretta207_01_2')); // «Bruni. Riceve sull'arco.»
  assert.ok(haCoda('diretta207_04_3', nome.id)); // «Scarico sul perimetro. Bruni.»
  assert.equal(haCoda(nome.id, 'diretta207_02_1'), false); // «Apre» descrive il passatore.
  const direzione = cerca('w7v104_pass_play_by_play_006');
  const passaggio = { type: 'pass', facts: direzione.requiredFacts, subjectIds: { receiver: 'ITA:altro' } };
  const soloNome = q => q === nome && eligiblePhrase(q, passaggio, memoria, 0, regia, [], true).ok;
  assert.equal(componi({ phrase: direzione, accetta: soloNome, random: () => 0 }), null);
  passaggio.subjectIds.receiver = nome.subject.id;
  assert.deepEqual(componi({ phrase: direzione, accetta: soloNome, random: () => 0 }), [direzione, nome]);
}
guardieDellaCoppia();
const coppie = ['ITA', 'HUN', ...squadre.map(t => t.codice).filter(c => !['ITA', 'HUN'].includes(c))];
for (let i = 0; i < (soloRepertorio ? 2 : coppie.length); i += 2) verificaIncontro(coppie.slice(i, i + 2).map(c => squadre.find(t => t.codice === c)), i === 0);
if (!soloRepertorio) {
  assert.ok(globale.size >= 10000, String(globale.size));
  assert.ok(senzaNomi.size >= 800, String(senzaNomi.size));
  assert.ok(perTipo.get('pass').size >= 10000);
}
if (process.argv.includes('--esempi')) console.log(Object.fromEntries(esempi));
const rapporto = certificatore.rapporto();
const destinazione = process.argv.find(arg => arg.startsWith('--rapporto='))?.slice(11);
if (destinazione) writeFileSync(destinazione, JSON.stringify(rapporto, null, 2) + '\n');
console.log('Repertorio di partita senza nomi o tabelloni', JSON.stringify({
  distinte: rapporto.distinte, composte: rapporto.composte, perEvento: rapporto.perEvento,
}));
if (!soloRepertorio) console.log(JSON.stringify({ distinte: globale.size, senzaCognomi: senzaNomi.size, italiaUngheria: incontri[0].coppie,
  eventi: Object.fromEntries([...perTipo].map(([tipo, testi]) => [tipo, testi.size])) }));
assert.ok(rapporto.distinte >= 10000, `Solo ${rapporto.distinte} battute con testi distinti su Italia–Ungheria`);
// Il totale dei passaggi non può mascherare una regressione sull’azione.
assert.ok(rapporto.distinte - rapporto.perEvento.pass >= 2000, 'Repertorio fuori dai passaggi');
for (const [evento,minimo] of Object.entries({save:70,ordinary_foul:30,offensive_foul:45,exclusion:20,player_returned:6})) {
  assert.ok(rapporto.perEvento[evento] >= minimo, 'Poche alternative realmente selezionabili per ' + evento);
}
assert.ok(rapporto.perTema['goal:superiorita'] >= 50, 'Reti in superiorità troppo ripetitive');
assert.ok(rapporto.perMomento.rilasci >= 18, 'Poche aperture interamente pronunciabili prima dell’esito e della sua breve coda');
assert.ok(rapporto.perMomentoDallaPartita.rilasci >= 12, 'La sola partita spontanea deve offrire più rilasci distinti');
for (const fatto of ['receiverCloselyMarked','receiverDoubleMarked','receiverInSpace','receiverFacingGoal','wideReception',
  'centralLane','gainsDepth','goesBack','shortConfirmed','latePossession','receiverLeftHanded','returnedToKeeper',
  'fromWing','diagonal','attackingHalf','defensiveHalf','attackingExtraMan','shortHanded','doubleCenter','fiveAgainstFive']) {
  assert.ok(rapporto.ricezioniOsservate.includes('pass.' + fatto), 'Manca uno scenario fisico per ' + fatto);
}
