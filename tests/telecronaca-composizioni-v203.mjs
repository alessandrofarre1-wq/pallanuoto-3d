// Un limite inferiore riproducibile, non il prodotto teorico del catalogo.
// Usa le convocazioni standard, le mani reali, i segnali dell'adapter, due MP3
// presenti, una primaria scelta dal vero selettore e una finestra di durata utile.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { createServer } from 'vite';
import { createCommentaryAdapter } from '../src/telecronaca/adapter.js';
import { emettiSegnale } from '../src/telecronaca/segnali.js';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';
import { creaCompositore, indiceComposizioni } from '../src/telecronaca/composizioni.js';
import { createMemory } from '../src/telecronaca/memoria.js';
import { pausaFraIncisioni, compositionWindowMs } from '../src/telecronaca/regia.js';
import { eligiblePhrase, selectPhrase } from '../src/telecronaca/selettore.js';

const json = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url)));
const manifest = json('src/telecronaca/dati/audio-v123.json');
const nomi = json('src/telecronaca/dati/nomi-audio-v121.json');
const catalog = json('src/telecronaca/dati/frasi-audio-v123.json');
const perId = new Map(), nomiRegistrati = new Map();
for (const c of [...manifest.clips, ...nomi.clips]) {
  assert.equal(statSync(new URL('../public/' + c.url.replace(/^\//, ''), import.meta.url)).size, c.bytes);
  perId.set(c.phraseId, Math.round(c.duration * 1000));
  if (c.event === 'player_name') nomiRegistrati.set(c.text, perId.get(c.phraseId));
}
const durata = p => p.kind === 'player_name' ? nomiRegistrati.get(p.text) : perId.get(p.id);
const normalizza = s => s.toLocaleLowerCase('it').replaceAll('’', "'").replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
let squadre, regia;
try {
  const { rosa } = await vite.ssrLoadModule('/src/dati/rose.js');
  regia = (await vite.ssrLoadModule('/src/telecronaca/avvio.js')).REGIA;
  squadre = Object.keys(json('src/dati/rose-db.json').tutti).map(codice => ({ codice, rosa: rosa(codice) }));
} finally { await vite.close(); }

const esempi = new Map();
const globale = new Set(), senzaNomi = new Set(), perTipo = new Map(), incontri = [];
const memoria = createMemory();
const voce = { speaker: 'play_by_play' }, analista = { speaker: 'analyst' };
assert.ok(pausaFraIncisioni(voce, { ...voce, kind: 'player_name' }) < pausaFraIncisioni(voce, voce));
assert.ok(pausaFraIncisioni(analista, analista) > pausaFraIncisioni(voce, voce));
const campione = (codice, id) => `${codice}:${id}`;
function verificaIncontro(teams, completo) {
  const frasi = applicaCurazione(catalogoPartita({ catalog, manifest, nomi, teams }).phrases);
  const alternative = indiceComposizioni(frasi), componi = creaCompositore(frasi);
  const partita = new Set(), controlli = new Set();
  const giocatori = teams.map((t, i) => t.rosa.map(p => ({ team: i, code: t.codice, identity: campione(t.codice, p.id),
    isGK: p.ruolo === 0, name: p.nome, hand: p.mano, ruolo: p.ruolo, goals: 0 })));
  let corrente, revisione = 0, notifica;
  const errori = [];
  const state = { matchId: teams.map(t => t.codice).join('-'), gameTime: 0, clock: 160, shotClock: 23, period: 1,
    possession: 0, state: 'play', phase: 'live', score: [0, 0], ball: { state: 'held', shot: {} },
    teams: teams.map((t, i) => ({ idx: i, name: t.codice, goalX: i ? -12.5 : 12.5, players: giocatori[i] })) };
  const observer = createCommentaryAdapter({ readState: () => state, onEvent: e => { corrente = e; },
    subscribeAnnouncements: f => { notifica = f; return () => {}; }, onDebug: e => { if (e.reason === 'adapter-error') errori.push(e.message); } });
  let primaCoppia = false;
  function conta(tipo, soloNome = false) {
    assert.equal(corrente?.type, tipo);
    const e = corrente, tipi = [e.type, ...e.alternativeTypes], speaker = tipo === 'replay' ? 'analyst' : 'play_by_play';
    let pool = frasi.filter(p => tipi.includes(p.event) && p.speaker === speaker && (!p.subject || p.subject.id === e.subjectIds[p.subject.role]));
    const centro = e.type === 'pass' && e.facts.includes('pass.centerReception');
    // Come nell'ingresso live del motore, a cache calda la prima chiamata sul
    // centro o sul rilascio è breve. La seconda ha la finestra totale del tipo.
    if (centro || tipi.includes('shot')) {
      const brevi = pool.filter(p => durata(p) <= 1400 && (!centro || p.requiredFacts.includes('pass.centerReception'))
        && eligiblePhrase(p, e, memoria, 0, regia, []).ok);
      if (brevi.length) pool = brevi;
    }
    const possibili = new Set();
    // Scelte possibili a memoria vuota, compreso il ramo che sceglie il nome.
    // Negli altri incontri bastano i cognomi: riusiamo i casi anonimi già provati.
    for (const x of soloNome ? [0] : ['pass', 'shot'].includes(tipo) ? [0, 0.21, 0.46, 0.61, 0.75, 0.89, 0.999] : Array.from({ length: 31 }, (_, i) => i / 31)) {
      const p = selectPhrase({ phrases: pool, event: e, memory: { ...memoria, random: () => x }, now: 0, config: regia, speaker })?.phrase;
      if (p && (!soloNome || p.kind === 'player_name')) possibili.add(p);
    }
    for (const p of possibili) {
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
      // Una sequenza coerente di punteggi per verificare pareggio, sorpasso e
      // massimo vantaggio attraverso le stesse notifiche native che generano i replay.
      const gesti = ['sciarpa', 'polso', 'beduina', 'torsione', 'colonnello', 'shot', 'rovesciata', 'schizzo'];
      const parziale = [0, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 0, 0];
      for (const [i, team] of parziale.entries()) {
        state.gameTime += 27; state.clock = 180 - state.gameTime % 180; state.period = 1 + Math.floor(state.gameTime / 180);
        const gesto = gesti[i % gesti.length], boa = ['sciarpa', 'beduina', 'rovesciata'].includes(gesto);
        const p = giocatori[team].find(g => boa ? g.ruolo === 1 : g.ruolo > 1); p.goals++;
        const shot = tira(p, gesto, boa || gesto === 'schizzo' ? 3.2 : 8.6,
          { actionType: boa ? 'centroboa' : i % 3 ? 'superiorita' : 'normale', lob: gesto === 'shot',
            goalkeeperDisplacement: i % 2 === 0 ? 0.8 : 0.2 });
        state.ball = { state: 'dead', inGoal: true, shot: { ...shot, bounced: gesto === 'polso' || gesto === 'torsione',
          goalkeeperTouch: i % 3 === 0, defenderTouch: i % 3 === 1 } };
        state.state = 'goal'; state.phase = 'pause'; state.score[team]++;
        notifica('gol', null, { squadra: { idx: team } }); conta(corrente.type);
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
for (let i = 0; i < coppie.length; i += 2) verificaIncontro(coppie.slice(i, i + 2).map(c => squadre.find(t => t.codice === c)), i === 0);
assert.ok(globale.size >= 10000, String(globale.size));
assert.ok(senzaNomi.size >= 800, String(senzaNomi.size));
// Un tiro può essere interrotto dal suo esito: anche senza contare i tiri
// esistono diecimila combinazioni su passaggi che si possono tenere in acqua.
assert.ok(perTipo.get('pass').size >= 10000);
if (process.argv.includes('--esempi')) console.log(Object.fromEntries(esempi));
console.log(JSON.stringify({ distinte: globale.size, senzaCognomi: senzaNomi.size, italiaUngheria: incontri[0].coppie,
  eventi: Object.fromEntries([...perTipo].map(([tipo, testi]) => [tipo, testi.size])) }));
