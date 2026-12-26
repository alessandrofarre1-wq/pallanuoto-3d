import { convocatiNomi, creaFrasiNomi } from './nomi.js';
import { selezionaSchede } from './storico.js';

export const chiaveRosa = teams => JSON.stringify([
  (teams || []).map(t => t?.codice || t?.code || t?.short || '').sort(), convocatiNomi(teams).map(p => p.identity).sort(),
]);

// Il catalogo editoriale non abilita audio senza una registrazione esatta.
// I nomi caricati appartengono soltanto ai convocati delle due squadre attuali.
export function catalogoPartita({ catalog, manifest, diretta, nomi, nomiInterpretati, teams, schedeStoriche, audioStorico, nazionali, club, leggende, al } = {}) {
  const registrazioni = [...manifest?.clips || [], ...diretta?.clips || []];
  const keys = new Set(registrazioni.map(c => JSON.stringify([c.phraseId, c.speaker, c.text])));
  const general = [...catalog?.phrases || [], ...diretta?.phrases || []].filter(p => p.mode !== 'disabled' && keys.has(JSON.stringify([p.id, p.speaker, p.text])));
  const nameClips = [...nomi?.clips || [], ...nomiInterpretati?.clips || []];
  const names = creaFrasiNomi({ manifest: { clips: nameClips }, teams });
  const nameKeys = new Set(names.map(p => p.clipId));
  const storie = selezionaSchede({ schedeStoriche, audioStorico, teams, nazionali, club, leggende, al });
  const recordings = nameClips.filter(c => nameKeys.has(c.phraseId || c.id))
    .map(c => c.delivery ? { ...c, audioId: c.phraseId || c.id } : c);
  const clips = [...registrazioni, ...storie.clips, ...recordings];
  return { phrases: [...general, ...names], storiche: storie.storiche, manifest: { ...manifest, clips }, rosterKey: chiaveRosa(teams) };
}
