import { convocatiNomi, creaFrasiNomi } from './nomi.js';

export const chiaveRosa = teams => convocatiNomi(teams).map(p => p.identity).sort().join('|');

// Il catalogo editoriale non abilita audio senza una registrazione esatta.
// I nomi caricati appartengono soltanto ai convocati delle due squadre attuali.
export function catalogoPartita({ catalog, manifest, nomi, teams } = {}) {
  const keys = new Set((manifest?.clips || []).map(c => JSON.stringify([c.phraseId, c.speaker, c.text])));
  const general = (catalog?.phrases || []).filter(p => p.mode !== 'disabled' && keys.has(JSON.stringify([p.id, p.speaker, p.text])));
  const names = creaFrasiNomi({ manifest: nomi, teams });
  const nameKeys = new Set(names.map(p => JSON.stringify([p.speaker, p.text])));
  const clips = [...manifest?.clips || [], ...(nomi?.clips || []).filter(c => nameKeys.has(JSON.stringify([c.speaker, c.text])))];
  return { phrases: [...general, ...names], manifest: { ...manifest, clips }, rosterKey: chiaveRosa(teams) };
}
