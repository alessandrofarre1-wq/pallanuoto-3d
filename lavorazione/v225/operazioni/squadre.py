"""Applica a un checkout le sole integrazioni relative alle voci delle due squadre."""
from pathlib import Path
import sys

repo = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.cwd()

def inserisci(testo, prima, dopo):
    if dopo in testo:
        return testo
    if testo.count(prima) != 1:
        raise ValueError(f'Punto di integrazione ambiguo o mancante: {prima!r}')
    return testo.replace(prima, dopo, 1)

file = repo / 'src/telecronaca/adapter.js'
s = file.read_text()
s = inserisci(s, "import { frozen, snapshotPlayer } from './contesto.js';",
    "import { frozen, snapshotPlayer } from './contesto.js';\nimport { identitaSquadreEvento } from './squadre-in-diretta.js';")
s = inserisci(s, 'receiver:receiver?.identity??null,goalkeeper:goalkeeper?.identity??null};',
    'receiver:receiver?.identity??null,goalkeeper:goalkeeper?.identity??null,\n      ...identitaSquadreEvento(type,t,t ? teamOf(state,1-t.idx) : null,facts)};')
file.write_text(s)

file = repo / 'src/telecronaca/catalogo-partita.js'
s = file.read_text()
s = inserisci(s, "import { selezionaSchede } from './storico.js';", "import { selezionaSchede } from './storico.js';\nimport { catalogoVociSquadre, preparaVociDelleSquadre } from './squadre-in-diretta.js';")
s = inserisci(s, 'azioniDecisive, nomi,', 'azioniDecisive, vociSquadre, nomi,')
s = inserisci(s, '  const registrazioni = [...manifest?.clips', '  const squadreInGara = catalogoVociSquadre(vociSquadre, teams);\n  const registrazioni = [...manifest?.clips')
s = s.replace('...azioniDecisive?.clips || [], ...squadreInGara.clips];', '...azioniDecisive?.clips || []];')
s = inserisci(s, 'const keys = new Set(registrazioni.map(',
    'const keys = new Set([...registrazioni, ...squadreInGara.clips].map(')
s = inserisci(s, '...azioniDecisive?.phrases || []];','...azioniDecisive?.phrases || [], ...squadreInGara.phrases];')
s = s.replace('clips: preparaVociDelleSquadre(clips,squadreInGara.clips)', 'clips: preparaVociDelleSquadre([...clips, ...squadreInGara.clips],squadreInGara.clips)')
s = inserisci(s, 'manifest: { ...manifest, clips }, rosterKey', 'manifest: { ...manifest, clips: preparaVociDelleSquadre([...clips, ...squadreInGara.clips],squadreInGara.clips) }, rosterKey')
file.write_text(s)
