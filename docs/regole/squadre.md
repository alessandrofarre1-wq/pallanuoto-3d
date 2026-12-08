# Regole in vigore: squadre, tornei, valutazioni

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## Squadre, tornei, valutazioni
- 24 nazionali; giocatori veri dal database di Ale (`npm run rose-db`, metodo in `docs/riferimenti/valutazioni.md`), nomi veri
  autorizzati; statistiche 40-99 che cambiano davvero le prestazioni. Rose v0.86 (Ale): tutti i convocati della nazionale in almeno un
  torneo del database (nessuno escluso per ritiro), doppioni uniti; in partita 14 (regole World Aquatics 2026: 12 di movimento e 2
  portieri) scelti dal gioco: titolari i più forti nel ruolo, in panchina una riserva per ogni posto (`listaPartita`, anche secondi
  ruoli); nella schermata Squadre tutti i disponibili, scambio panchina ↔ altri, «Scelta automatica»; formazione e lista ricordate per
  nazionale (per id). Tornei: 15 convocati proposti dal gioco e scelti prima della prima partita (2-3 portieri), a ogni partita i 14 tra
  i convocati. Prova `npm run rose`.
- Statistiche in partita v0.89 (riequilibrio; `taratura.js`): Velocità, Precisione e Potenza piene, con gli effetti minimi della
  specifica di Ale (v0.16: tra un 90 e un 60 +15-20% di velocità in sprint, circa il doppio dei tiri nello specchio, palla da circa 20
  a 25 m/s; prova `npm run statistiche`). Errore di mira `MIRA`: 0,52 + ((90 − Precisione)/30)^3,2 × 1,45 (piatta tra 75 e 90: un 75
  sbaglia 1,24 volte un 83; ripida sotto 70; fino a 0,15 a 99), per tutti i tiri × 1,3 (`MIRA.globale`). Le altre voci (Riflessi,
  Posizione, Uscita, Difesa, Passaggio, Forza, Resistenza, Disciplina, Visione) negli effetti continui pesano 0,6 attorno a 75
  (`STAT_PARTITA`, `pesata`); soglie, scelte tra compagni, schede e valutazioni con le statistiche vere.
- Valutazione della squadra v0.88 (Ale: «le valutazioni delle squadre dipendono dai giocatori che le compongono»; `ratingLista`): media
  dei 14 della partita come scendono in acqua, i 7 titolari con la valutazione nel loro posto e peso doppio; scegliere tra più giocatori
  non dà mai una squadra peggiore. Le valutazioni dei giocatori sono quelle del database (tolto il riporto al ranking della v0.86); il
  ranking (`forza`) resta per le fasce e le partite simulate dei tornei. Nella partita singola si sceglie la rosa (`ROSE_TORNEI`,
  `roseTornei`): tutti i disponibili o i convocati della Coppa del Mondo 2026, degli Europei 2026 o dei Mondiali 2025 (se ce ne sono
  almeno 9 con un portiere), ognuna con la sua valutazione; la scheda della squadra e il confronto usano la valutazione.
- Mondiali (24 disponibili, 16 estratte per fasce, la scelta di Ale sempre dentro) ed Europei (16), campagna salvata tra le gare,
  bacheca e premiazione.
