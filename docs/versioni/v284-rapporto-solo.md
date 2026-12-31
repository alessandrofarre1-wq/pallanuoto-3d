# v2.84 — Ogni PR scrive solo il suo rapporto

Richiesta di Ale (31/12): «Ma come mai ora quando mergio una PR si spaccano tutte le altre?». Sì alla modifica, con un avviso per Codex.
Causa: ogni PR cambiava le stesse righe: versione in `package.json` e nel lock, riga in cima a `docs/storia.md`, paragrafo in cima a `CLAUDE.md`, voce in cima a `docs/decisioni-superate.md`. A ogni unione le altre PR aperte andavano in conflitto e rifacevano un’ora di controlli.
Ora ogni PR aggiunge solo file suoi: il rapporto `docs/versioni/vNNN-<tema>.md` e, se cambia una decisione, `docs/decisioni-superate/vNNN-<tema>.md`. Il gioco mostra il numero del rapporto più alto (`strumenti/versione.mjs`, usato da `vite.config.js`); `package.json` vale solo se è più alto.
Non si toccano più: versione in `package.json` e lock, `docs/storia.md`, la cima di `CLAUDE.md`, `docs/decisioni-superate.md`. Le regole restano in «Regole in vigore» e in `docs/regole/` (`lavoro.md` aggiornato).
`npm run versione` dice il primo numero libero guardando anche i rami non uniti; nella CI il primo job ferma una PR il cui rapporto ha un numero già preso su `main`.
Questa PR segue già la regola nuova e non tocca nessuna delle righe contese: non aggiunge conflitti alle PR aperte (260–264), che si uniscono come sono, prima o dopo di questa.
Verifiche in locale: `npm run versione:prova` (nuova, senza browser), build con «Prototipo v2.84» nel gioco, `npm run home`, lint; unione di prova con i rami delle PR 260, 263 e 264 senza conflitti; con i due di Codex (261, 262) restano gli stessi quattro file che sono già in conflitto con `main`, nessuno in più.
Non fatto: i conflitti veri (due PR sulle stesse righe del gioco) restano; i paragrafi vecchi in cima a `CLAUDE.md` non sono stati accorciati.
