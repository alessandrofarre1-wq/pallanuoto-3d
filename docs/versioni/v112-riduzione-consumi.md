# v1.12 — riduzione dei consumi (solo documenti)

**Richiesta di Ale (8/12):** «ridurre i consumi, senza toccare il gioco»: `CLAUDE.md` sotto i 15 KB, prove locali solo mirate, rapporto di al massimo 10 righe, `AGENTS.md` per Codex; non modificare `src/` né i test.
**Cosa cambia:** `CLAUDE.md` 112.770 → 13.386 byte, con le sole regole in vigore in sintesi e la mappa del codice. Il testo completo, spostato senza cambiamenti, è in `docs/regole/` (12 file per area) e in `docs/stati-memoria.md` (le sezioni «Stato» dalla v0.92 alla v1.11).
**Controllo:** ogni riga della vecchia memoria è nei file nuovi, salvo l'intestazione (riscritta) e le due regole cambiate. Queste sono parola per parola in `docs/decisioni-superate.md`.
**Regole nuove:**
- in locale solo `npm run lint` e le prove dei file modificati, la serie completa solo nella CI di GitHub;
- rapporto di al massimo 10 righe, che è anche la descrizione della PR, e una sola riga in `docs/storia.md`.
**Codex e verifiche:** `AGENTS.md` rimanda a `CLAUDE.md`; package 1.12.0; `npm run lint` PASS, nessun file in `src/` o `tests/`, serie completa nella CI della PR.
**Non fatto:** i rapporti vecchi restano lunghi (si accorciano solo i nuovi). Dopo l'unione si riparte dalla lista completa in `CLAUDE.md` («Stato e prossimi passi»).
