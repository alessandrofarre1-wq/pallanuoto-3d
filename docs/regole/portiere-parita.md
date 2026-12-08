# Regole in vigore: portiere, superiorità e numeri (v1.07)

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## Portiere e numeri v1.07 — integrazione con PR89 in verifica
- Integrazione: secondo clamp da nuoto soggetto allo stesso GIRO_TIRO6rad/s,40scene nuove PASS(max344°/s). Test attacco corretto nel setup: palla recuperata ricollocata insieme agli atleti, soglie invariate; PASS2,11m e15/123campioni vicini. Nessuna nuova modifica alle corsie AI.
- Base main43b7246/v1.06 (PR89 Claude), ramo codex/v107-gioco-tattico, package1.7.0. Mani/esultanze, Plask, giro del tiro, allontanamento, motivi e taratura arbitrale conservati. [Audit20spunti](docs/gameplay/spunti-telecronache-audit-v106.md), [rapporto e fasi](docs/versioni/v107-portiere-parita-integrazione.md).
- Percezione GK da due posizioni visibili, non crossZ/crossY o destinazioni già perturbate. Acquisizione assorbita nella reazione; occlusione numerica3D torso/testa, sagoma passiva sempre fisica. Deflessione/revisione/reset invalidano la lettura.
- Muro disponibile solo se fisicamente abilitato: esclusi/storditi non giustificano il palo lasciato dal portiere. Nessuna nuova soglia orientamento.
- Superiorità/inferiorità sullo scarto degli effettivi di movimento, parità piena distinta da5v5/4v4; riferimenti vivi/ctrl conservati, nessun sesto atleta duplicato. Preset memorizzato e nuovamente eseguibile al rientro nello stesso possesso. Statistiche e braccio coerenti; denominatore storico delle superiorità non ridefinito.
- Mirate Node PASS; mani12,4008→6,6247m/s nel raccordo fallito,810raccordi max6,6486; risposta netta0,1105s invariata nei9voli diagnostici. Sono misure della fase mirata, non dei test finali: campione8gare e suite/CI finali nellaPR.
- Storico PRE-unione PR89, base v1.05 e checkpoint Codex v1.06 (non il combinato): campione accoppiato8gare da480s/tempo per versione (semi4–11): gol19,3125→18,875, tiri44,375→45,625, conversione43,52→41,37%, espulsioni22,3125→24,125. Tutte16finite; non dichiarare equilibrio risolto, falli alti persistenti e aumento osservato. Browser4tiri/6scene PASS; suite/CI finali nellaPR.
- Non fatto: copione dedicato6v4, occlusione mesh/braccia/FOV, nuove3fatiche o rating specialistici, altri interventi dell'audit. Arte/Plask/viso/esultanze/telecronaca/camera/controlli invariati; non proclamare completati tutti20punti.
