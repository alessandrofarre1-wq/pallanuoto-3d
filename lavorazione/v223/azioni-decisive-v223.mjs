// Ricostruzione dell'analisi v2.23 dai registri di rigioca.mjs; la fonte originaria v2.22 è in azioni-decisive.mjs.
// Legge le sole parti effettivamente iniziate nella riproduzione delle partite.
// Il conteggio delle formulazioni ignora cognomi, numeri di tabellone e punteggiatura.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { isGoalEvent } from '../../src/telecronaca/regia.js';

const files = process.argv.slice(2);
if (!files.length) throw Error('Indicare uno o più registri di rigioca.mjs (json o json.gz).');
const dati = nome => JSON.parse(readFileSync(new URL('../../src/telecronaca/dati/' + nome + '.json', import.meta.url), 'utf8'));
const lotti = ['tiri-e-parate', 'gol-in-diretta', 'falli-e-superiorita', 'esclusioni-con-nome'];
const carica = nome => {
  try { return dati(nome).clips || []; }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
};
const nuove = new Map(lotti.flatMap(lotto => carica(lotto).map(c => [c.id, lotto])));
const nominali = [...carica('nomi-e-azioni'), ...carica('esclusioni-con-nome')];
const firme = new Map(nominali.map(c => [c.id, c.spokenName]));
const registri = files.flatMap(file => {
  const dati = readFileSync(file);
  return JSON.parse(file.endsWith('.gz') ? gunzipSync(dati) : dati);
});
const categorie = {
  tiri: c => c.fact.includes('shot.actualRelease') || ['post', 'crossbar', 'block'].includes(c.event),
  tiriFuori: c => c.event === 'shot_wide',
  parate: c => ['save', 'penalty_saved', 'shootout_save'].includes(c.event),
  gol: c => isGoalEvent({ type: c.event }),
  falli: c => c.event.includes('foul') || ['exclusion', 'penalty_awarded'].includes(c.event),
  superiorita: c => c.guardie.some(g => g.some(f => /power.?play|numericalAdvantage|sixAgainstFive|twoExtraPlayers|advantageStarted/i.test(f)))
    || /uom[oi] in (?:più|meno)|(?:sei|6) (?:contro|a|su) (?:cinque|5)|superiorità|inferiorità/i.test(c.parole.join(' ')),
};
const nuoveIncisioniInVoce = new Set();
const distintePerLotto = new Map(lotti.map(l => [l, new Set()]));
let chiamateConNuoveIncisioni = 0, partiNuoveAvviate = 0;
const misure = Object.fromEntries(Object.keys(categorie).map(k => [k, { chiamate: 0, formulazioni: new Set(), composte: 0, conNome: 0, massimoStessoTestoInUnaGara: 0 }]));
let passaggiPrimaVoce = 0, riceventiNominati = 0, compagno = 0, compagnoSecondaVoce = 0;
for (const { calls } of registri) {
  const perGara = Object.fromEntries(Object.keys(categorie).map(k => [k, new Map()]));
  for (const c of calls) {
    for (const [i, tipo] of c.kinds.entries()) {
      if (tipo !== 'azione_con_nome' && tipo !== 'player_name') continue;
      const ruolo = categorie.gol(c) ? 'shooter' : categorie.parate(c) ? 'goalkeeper'
        : (['exclusion', 'second_personal_foul', 'third_personal_foul'].includes(c.event) ? 'actor' : null);
      if (!ruolo && tipo === 'azione_con_nome') throw Error('Esito sconosciuto per la chiamata nominale ' + c.idEvento);
      if (ruolo && (!c.soggetti?.[i] || c.soggetti[i] !== c.identita[ruolo])) throw Error('Nome senza ruolo corretto su ' + c.idEvento);
    }
    const anonimo = c.event === 'pass' && c.parole.some(p => /\bcompagn[oi]\b/i.test(p));
    if (anonimo && c.speaker === 'analyst') compagnoSecondaVoce++;
    if (c.event === 'pass' && c.speaker === 'play_by_play') {
      passaggiPrimaVoce++;
      if (anonimo) compagno++;
      for (const [i, tipo] of c.kinds.entries()) {
        if (tipo !== 'player_name') continue;
        if (c.soggetti?.[i] !== c.identita.receiver) throw Error('Identità del ricevitore non riscontrata su ' + c.idEvento);
        riceventiNominati++;
      }
    }
    if (['replay', 'historical_note'].includes(c.event)) continue;
    const effettive = c.clip.filter(id => nuove.has(id));
    for (const id of effettive) {
      nuoveIncisioniInVoce.add(id);
      distintePerLotto.get(nuove.get(id)).add(id);
    }
    partiNuoveAvviate += effettive.length;
    if (effettive.length) chiamateConNuoveIncisioni++;
    const testo = c.parole.flatMap((p, i) => {
      if (c.kinds[i] === 'player_name' || c.guardie[i].some(f => f.startsWith('score.afterForScorer.'))) return [];
      if (c.kinds[i] === 'azione_con_nome') {
        const nome = firme.get(c.clip[i]);
        if (!nome || !p.includes(nome)) throw Error('Nome mancante nel file vocale ' + c.clip[i]);
        return [p.replace(nome, '{nome}')];
      }
      return [p];
    }).join(' ').normalize('NFC').toLocaleLowerCase('it').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    for (const [tipo, contiene] of Object.entries(categorie)) {
      if (!contiene(c)) continue;
      const m = misure[tipo];
      m.chiamate++;
      if (testo) {
        m.formulazioni.add(testo);
        const volte = 1 + (perGara[tipo].get(testo) ?? 0);
        perGara[tipo].set(testo, volte);
        m.massimoStessoTestoInUnaGara = Math.max(m.massimoStessoTestoInUnaGara, volte);
      }
      if (c.parole.length > 1) m.composte++;
      if (c.kinds.some(k => k === 'player_name' || k === 'azione_con_nome')) m.conNome++;
    }
  }
}
const diretta = Object.fromEntries(Object.entries(misure).map(([k, m]) => [k, { ...m, formulazioni: m.formulazioni.size }]));
console.log(JSON.stringify({ riproduzioni: registri.length, passaggiPrimaVoce, riceventiNominati, compagnoPrimaVoce: compagno, compagnoSecondaVoce,
  chiamateConNuoveIncisioni, partiNuoveAvviate, nuoveIncisioniDistinte: nuoveIncisioniInVoce.size,
  nuovePerLotto: Object.fromEntries([...distintePerLotto].map(([lotto, ids]) => [lotto, ids.size])), diretta }, null, 2));
