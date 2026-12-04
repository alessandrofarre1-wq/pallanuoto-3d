# v1.03 — Telecronaca visibile nelle Opzioni

## Problema e comportamento corretto

Ale segnala «Non risulta niente nelle opzioni» dopo il merge della PR85. Main `bb9da9f1dc8535f44cea7eab761969eecc737afc` è pubblicato: CI323 `47333551886`, verifica e pubblicazione entrambe SUCCESS; l’HTML pubblico serve `index-N150KjUh.js`, come la build v1.02. Il pannello era nascosto dal requisito tecnico `?telecronaca=1`/`VITE_TELECRONACA=1`: non era un ritardo di pubblicazione.

Dalla v1.03 il pannello **Telecronaca · Algieba e Orus** compare nell’URL normale, dalle Opzioni della home o della pausa. Le voci restano spente se l’utente non le ha attivate; preferenze salvate conservate. A voce spenta non nascono motore, osservatori della partita, timer o download vocali. I normali effetti del gioco restano indipendenti.

I flag tecnici `?telecronaca=0` e `VITE_TELECRONACA=0` sono mantenuti come disabilitazione esplicita: ciascuno prevale anche su un1 e su una preferenza salvata vera. I vecchi1 restano compatibili senza attivare da soli la voce. La pagina di ascolto torna al gioco con l’indirizzo normale.

Base main `bb9da9f`/PR85, ramo `codex/v103-telecronaca-opzioni`, package `1.3.0`. Nessun nuovo audio, costo TTS, cambiamento di catalogo/clip, regole, AI, controlli, corpi, camera o arena.

## Verifica mirata prima della suite generale

Lint PASS. Integrazione browser estesa e PASS su tre casi:

1. Disabilitazione esplicita con preferenza salvata vera: nessun controller, pannello o download.
2. URL normale, preferenza iniziale falsa: pannello visibile da Home → Opzioni; checkbox spenta; zero download, motore/audio assenti e zero poll del timer. La simulazione di30s resta identica alla disabilitazione esplicita. Click sul controllo reale prepara tutte26le clip e salva la preferenza; spegnimento rimuove motore/audio.
3. Preferenza attiva nell’URL senza flag di abilitazione:26clip locali, gol→replay stessa catena e3eventi nativi offline, pausa e on/off conservati. Rimane il solo parametro diagnostico nel caso di prova attivo.

Tutti i casi conservano14corpi,417chiamate RNG, palla/statistiche e budgetiPhone; nella scena67chiamate/148.999triangoli. Cache26clip/7.410.504B, zero richieste esterne. [Dati e foto](../verifiche/v103/README.md).

Il test ora copre il percorso normale che mancava in v1.02: le precedenti prove di isolamento imponevano invece l’assenza del pannello senza flag. Il confronto fisico e gli assert sui limiti restano attivi; non sono stati allentati.

## Chiusura delle verifiche

Le suite complete e la CI vengono eseguite su questa revisione. Il risultato finale dell’ultimo SHA, le sei gare standard e i confronti/aspetto sono riportati nella PR: non attribuire a questa versione gli esiti della precedente v1.02. Per gli screenshot resta la distinzione tra scarti verso i riferimenti e nuove regressioni; nessun riferimento o tolleranza modificato.

## File e decisioni

Produzione: `src/telecronaca/avvio.js` (disponibilità predefinita e veto0), collegamento in `public/telecronaca-demo.html`. Verifica: `tests/telecronaca-integrazione-v101.mjs`, tre stati anziché due e prova del click nelle Opzioni senza query. Documenti, passaggi e versione aggiornati.

Superato: flag positivo nell’URL obbligatorio per scoprire l’opzione. Conservato: opt-in della voce, caricamento differito, disabilitazione tecnica esplicita, volume/frequenza persistenti. Rimangono i limiti del pacchetto v1.02:26clip, nessuna nuova produzione estesa o funzionalità narrativa. Nessun merge/deploy eseguito.
