import { convocatiNomi, creaFrasiNomi } from './nomi.js';
import { selezionaSchede } from './storico.js';

export const chiaveRosa = teams => JSON.stringify([
  (teams || []).map(t => t?.codice || t?.code || t?.short || '').sort(), convocatiNomi(teams).map(p => p.identity).sort(),
]);

// A installazione nuova i file diventano suonabili man mano che arrivano.
// Servono subito gli esiti e la partenza, quindi azioni diverse, seconda voce
// e nomi dei convocati. La coda di quattro richieste vive in audio.prepare().
const primiEventi = ['period_start', 'goal', 'save', 'shot', 'sprint_won', 'pass', 'player_name',
  'equalizer', 'lead_change', 'ordinary_foul', 'exclusion', 'historical_note'];

function alternaRegistrazioni(clips, dettagli, squadreDeiNomi) {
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
  return ordinati;
}

// Il catalogo editoriale non abilita audio senza una registrazione esatta.
// I nomi caricati appartengono soltanto ai convocati delle due squadre attuali.
export function catalogoPartita({ catalog, manifest, diretta, bordovasca, azioni, bordocampo, raccordi, nomi, nomiInterpretati, teams, schedeStoriche, audioStorico, nazionali, club, leggende, al } = {}) {
  const registrazioni = [...manifest?.clips || [], ...diretta?.clips || [], ...bordovasca?.clips || [], ...azioni?.clips || [], ...bordocampo?.clips || [], ...raccordi?.clips || []];
  const frasiDiretta = [...diretta?.phrases || [], ...bordovasca?.phrases || [], ...azioni?.phrases || [], ...bordocampo?.phrases || [], ...raccordi?.phrases || []];
  const keys = new Set(registrazioni.map(c => JSON.stringify([c.phraseId, c.speaker, c.text])));
  const general = [...catalog?.phrases || [], ...frasiDiretta].filter(p => p.mode !== 'disabled' && keys.has(JSON.stringify([p.id, p.speaker, p.text])));
  const nameClips = [...nomi?.clips || [], ...nomiInterpretati?.clips || []];
  const names = creaFrasiNomi({ manifest: { clips: nameClips }, teams });
  const nameKeys = new Set(names.map(p => p.clipId));
  const storie = selezionaSchede({ schedeStoriche, audioStorico, teams, nazionali, club, leggende, al });
  const recordings = nameClips.filter(c => nameKeys.has(c.phraseId || c.id))
    .map(c => c.delivery ? { ...c, audioId: c.phraseId || c.id } : c);
  const dettagli = new Map(frasiDiretta.map(p => [p.id, [p.semanticGroup || p.event]]));
  const squadreDeiNomi = new Map(names.map(p => [p.clipId, p.subject.id.split(':')[0]]));
  const clips = alternaRegistrazioni([...registrazioni, ...storie.clips, ...recordings], dettagli, squadreDeiNomi);
  return { phrases: [...general, ...names], storiche: storie.storiche, manifest: { ...manifest, clips }, rosterKey: chiaveRosa(teams) };
}
