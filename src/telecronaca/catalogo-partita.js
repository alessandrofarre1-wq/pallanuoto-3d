import { convocatiNomi, creaFrasiNomi, usaCompagno } from './nomi.js';
import { dettagliDiEsito } from './letture-esito.js';
import { selezionaSchede } from './storico.js';
import { catalogoVociSquadre, preparaVociDelleSquadre } from './squadre-in-diretta.js';

export const chiaveRosa = teams => JSON.stringify([
  (teams || []).map(t => t?.codice || t?.code || t?.short || '').sort(), convocatiNomi(teams).map(p => p.identity).sort(),
]);

// A installazione nuova i file diventano suonabili man mano che arrivano.
// Servono subito gli esiti e la partenza, quindi azioni diverse, seconda voce
// e nomi dei convocati. La coda di quattro richieste vive in audio.prepare().
const primiEventi = ['period_start', 'goal', 'save', 'shot', 'sprint_won', 'pass', 'player_name',
  'equalizer', 'lead_change', 'ordinary_foul', 'exclusion', 'historical_note', 'crossbar'];

// Il turno indica quale giocatore di movimento coinvolgere per primo fra i
// titolari convocati. Per i portieri si prende sempre il primo disponibile.
const esitiNominativiInVasca = new Map([
  ['presa_nominale', 0], ['fuori_nominale', 0], ['respinta_nominale', 0],
  ['legno_nominale', 1], ['esclusione_nominale', 2], ['rigore_parato_nominale', 0],
  ['serie_parata_nominale', 0],
]);

// Le due rose si alternano anche se hanno lunghezze diverse. La stessa
// persona passa da club a nazionale conservando la propria registrazione.
function primeVociDiRosa(nomi, teams) {
  const ricezioni = new Map(), parate = new Map(), gol = new Map();
  for (const p of nomi) {
    const id = p.subject.id;
    if (p.event === 'pass' && (!p.delivery || p.delivery === 'ricezione')
        && (p.delivery || !ricezioni.has(id))) ricezioni.set(id, p.clipId);
    if (p.delivery === 'rete_nominale' && !gol.has(id)) gol.set(id, p.clipId);
    if (p.delivery === 'parata_nominale' && !parate.has(id)) parate.set(id, p.clipId);
  }
  const squadre = (teams || []).filter(Boolean).map(team => {
    const codice = team.codice || team.code || team.short;
    const titolari = (team.players || []).map(p => codice + ':' + p?.scheda?.id);
    return [...new Set([...titolari, ...convocatiNomi([team]).map(p => p.identity)])];
  });
  const ordine = [];
  for (let i = 0; squadre.some(rosa => i < rosa.length); i++) {
    for (const rosa of squadre) if (rosa[i]) ordine.push(rosa[i]);
  }
  const file = mappa => [...new Set(ordine.map(id => mappa.get(id)).filter(Boolean))];
  const supplementari = [];
  for (const [lettura, turno] of esitiNominativiInVasca) {
    // I rigori di spareggio si preparano con il resto della rosa, dopo le
    // prime azioni disponibili durante i tempi regolamentari.
    if (lettura === 'serie_parata_nominale') continue;
    const perIdentita = new Map(nomi.filter(p => p.delivery === lettura).map(p => [p.subject.id, p.clipId]));
    const movimento = ['fuori_nominale', 'legno_nominale', 'esclusione_nominale'].includes(lettura);
    for (const rosa of squadre.slice(0, 2)) {
      const candidati = rosa.filter(id => perIdentita.has(id) && (!movimento || !parate.has(id)));
      if (candidati.length) supplementari.push(perIdentita.get(candidati[turno % candidati.length]));
    }
  }
  return { supplementari, ricevitori: file(ricezioni), esiti: [...file(parate), ...file(gol)] };
}

function alternaRegistrazioni(clips, dettagli, squadreDeiNomi, priorita, passaggioDiretta) {
  const ordinari = [], nuove = [];
  for (const clip of clips) (esitiNominativiInVasca.has(clip.delivery) ? nuove : ordinari).push(clip);
  const ordine = ordinaRegistrazioni(ordinari, dettagli, squadreDeiNomi, { ...priorita, espulsi: [] }, passaggioDiretta);
  if (!nuove.length) return ordine;
  const perId = new Map(nuove.map(c => [c.phraseId || c.id, c]));
  const pronte = [...new Set(priorita.supplementari)].map(id => perId.get(id)).filter(Boolean);
  const giaPronte = new Set(pronte);
  // Alterna il tipo di esito e la squadra anche nei successivi download.
  const gruppi = new Map();
  for (const clip of nuove) {
    if (giaPronte.has(clip)) continue;
    const squadra = squadreDeiNomi.get(clip.phraseId || clip.id);
    const chiave = squadra + ':' + clip.delivery;
    if (!gruppi.has(chiave)) gruppi.set(chiave, []);
    gruppi.get(chiave).push(clip);
  }
  for (let giro = 0, presenti = true; presenti; giro++) {
    presenti = false;
    for (const gruppo of gruppi.values()) if (gruppo[giro]) {
      pronte.push(gruppo[giro]);
      presenti = true;
    }
  }
  // I primi passaggi, gol e parate conservano esattamente il loro ordine.
  // Dopo i primi 120 entrano gli esiti di entrambe le rose, uno ogni quattro file ordinari.
  const insieme = [];
  let prossimo = 0;
  for (const [i, clip] of ordine.entries()) {
    if (i >= 120 && (i - 120) % 4 === 0 && prossimo < pronte.length) insieme.push(pronte[prossimo++]);
    insieme.push(clip);
  }
  return insieme.concat(pronte.slice(prossimo));
}

function ordinaRegistrazioni(clips, dettagli, squadreDeiNomi, { ricevitori, esiti }, passaggioDiretta) {
  const gruppi = new Map();
  for (const clip of clips) {
    const nome = squadreDeiNomi.get(clip.phraseId || clip.id);
    const dettaglio = nome ? [nome, clip.delivery || 'nome'] : dettagli.get(clip.phraseId) || [];
    const key = JSON.stringify([clip.event, clip.speaker, ...dettaglio]);
    if (!gruppi.has(key)) gruppi.set(key, []);
    gruppi.get(key).push(clip);
  }
  // Nei primi download devono esserci azioni diverse e nomi di entrambe le
  // squadre anche quando uno stesso esito ha decine di temi o punteggi incisi.
  const perEvento = new Map(primiEventi.map(evento => [evento, []]));
  const altri = [];
  for (const gruppo of gruppi.values()) {
    (perEvento.get(gruppo[0].event) || altri).push(gruppo);
  }
  const gruppiNomi = perEvento.get('player_name');
  const primoPerSquadra = new Map();
  for (const gruppo of gruppiNomi) {
    const squadra = squadreDeiNomi.get(gruppo[0].phraseId || gruppo[0].id);
    if (squadra && !primoPerSquadra.has(squadra)) primoPerSquadra.set(squadra, gruppo);
  }
  const primiNomi = new Set(primoPerSquadra.values());
  perEvento.set('player_name', [...primiNomi, ...gruppiNomi.filter(g => !primiNomi.has(g))]);
  let attivi = [];
  const priorita = [...perEvento.values()];
  const turni = Math.max(...priorita.map(elenco => elenco.length));
  for (let giro = 0; giro < turni; giro++) {
    for (const elenco of priorita) if (giro < elenco.length) attivi.push(elenco[giro]);
  }
  attivi.push(...altri);
  const ordinati = [];
  for (let giro = 0; attivi.length; giro++) {
    const seguenti = [];
    for (const gruppo of attivi) {
      ordinati.push(gruppo[giro]);
      if (giro + 1 < gruppo.length) seguenti.push(gruppo);
    }
    attivi = seguenti;
  }
  // Il primo passaggio di base copre una ricezione qualsiasi. Subito dopo
  // prepariamo anche un'azione descritta in diretta, utilizzabile con i nomi.
  const postoDiretta = ordinati.indexOf(passaggioDiretta);
  if (postoDiretta >= 0) {
    const dopoPrimoPassaggio = ordinati.findIndex(c => c.event === 'pass') + 1;
    if (postoDiretta > dopoPrimoPassaggio) {
      ordinati.splice(postoDiretta, 1);
      ordinati.splice(dopoPrimoPassaggio, 0, passaggioDiretta);
    }
  }
  if (!ricevitori.length && !esiti.length) return ordinati;
  const perId = new Map(clips.map(c => [c.phraseId || c.id, c]));
  const nomi = ricevitori.map(id => perId.get(id)), azioniConNome = esiti.map(id => perId.get(id));
  const prioritari = new Set([...nomi, ...azioniConNome]), base = ordinati.filter(c => !prioritari.has(c));
  const risultato = [];
  let prossimaBase = 0, prossimoEsito = 0, prossimoNome = 0;
  // Due interventi di gioco per ricevitore. Dopo le prime otto azioni entrano
  // anche le parate nominali dei portieri e i gol dei giocatori in acqua.
  for (let turno = 0; prossimaBase < base.length || prossimoEsito < azioniConNome.length; turno++) {
    const nominale = prossimoEsito < azioniConNome.length && (prossimaBase === base.length || turno >= 8 && turno % 2 === 1);
    risultato.push(nominale ? azioniConNome[prossimoEsito++] : base[prossimaBase++]);
    if (turno % 2 === 1 && prossimoNome < nomi.length) risultato.push(nomi[prossimoNome++]);
  }
  return risultato.concat(nomi.slice(prossimoNome));
}

// Il catalogo editoriale non abilita audio senza una registrazione esatta.
// I nomi caricati appartengono soltanto ai convocati delle due squadre attuali.
export function catalogoPartita({ catalog, manifest, diretta, bordovasca, azioni, bordocampo, raccordi, azioniDecisive, vociSquadre, nomi, nomiInterpretati, nomiConAzione, teams, schedeStoriche, audioStorico, nazionali, club, leggende, al } = {}) {
  const squadreInGara = catalogoVociSquadre(vociSquadre, teams);
  const registrazioni = [...manifest?.clips || [], ...diretta?.clips || [], ...bordovasca?.clips || [], ...azioni?.clips || [], ...bordocampo?.clips || [], ...raccordi?.clips || [], ...azioniDecisive?.clips || []];
  const frasiDiretta = [...diretta?.phrases || [], ...bordovasca?.phrases || [], ...azioni?.phrases || [], ...bordocampo?.phrases || [], ...raccordi?.phrases || [], ...azioniDecisive?.phrases || [], ...squadreInGara.phrases];
  const keys = new Set([...registrazioni, ...squadreInGara.clips].map(c => JSON.stringify([c.phraseId, c.speaker, c.text])));
  const general = [...catalog?.phrases || [], ...frasiDiretta].filter(p => p.mode !== 'disabled' && keys.has(JSON.stringify([p.id, p.speaker, p.text])));
  const nameClips = [...nomi?.clips || [], ...nomiInterpretati?.clips || [], ...nomiConAzione?.clips || []];
  const names = creaFrasiNomi({ manifest: { clips: nameClips }, teams });
  const nameKeys = new Set(names.map(p => p.clipId));
  const storie = selezionaSchede({ schedeStoriche, audioStorico, teams, nazionali, club, leggende, al });
  const recordings = nameClips.filter(c => nameKeys.has(c.phraseId || c.id))
    .map(c => c.delivery ? { ...c, audioId: c.phraseId || c.id } : c);
  const dettagli = new Map(frasiDiretta.map(p => [p.id, [p.semanticGroup || p.event]]));
  const squadreDeiNomi = new Map(names.map(p => [p.clipId, p.subject.id.split(':')[0]]));
  const passaggioDiretta = diretta?.clips?.find(c => c.event === 'pass' && c.speaker === 'play_by_play' && !usaCompagno(c));
  const clips = alternaRegistrazioni([...registrazioni, ...storie.clips, ...recordings], dettagli, squadreDeiNomi, primeVociDiRosa(names, teams), passaggioDiretta);
  return { phrases: [...general, ...dettagliDiEsito(general), ...names], storiche: storie.storiche, manifest: { ...manifest, clips: preparaVociDelleSquadre([...clips, ...squadreInGara.clips],squadreInGara.clips) }, rosterKey: chiaveRosa(teams) };
}
