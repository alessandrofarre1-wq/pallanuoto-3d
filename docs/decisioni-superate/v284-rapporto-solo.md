# v2.84 — Ogni PR scrive solo il suo rapporto

- **Versione in `package.json`** (v1.00, «`package.json` e lock unica fonte»): ogni PR la alzava di 0,01 con `npm version`. Ale (31/12): «Ma come mai ora quando mergio una PR si spaccano tutte le altre?». Ora la versione che il gioco mostra è il numero del rapporto più alto in `docs/versioni`; `package.json` resta fermo e vale solo se è più alto.
- **Riga in `docs/storia.md` e paragrafo in cima a `CLAUDE.md`** (v1.12): una per PR. Ora nessuna delle due: l’elenco delle versioni è la cartella `docs/versioni`, e in `CLAUDE.md` si aggiornano solo «Regole in vigore» e la mappa del codice.
- **`docs/decisioni-superate.md`** (un file solo, voce nuova in cima): resta come archivio fino alla v2.83. Dalla v2.84 un file per versione in questa cartella.
