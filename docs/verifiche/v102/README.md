# Verifiche v1.02 — fasi distinte

Base main `2460c10`, lavoro su `codex/v102-telecronaca-voci-varianti`. Nessuna partita duplicata per taratura: gameplay invariato, sei gare standard riservate alla CI finale. Una sola istanza Chromium pesante alla volta.

## Prototipo integrato

[Risultati browser](integrazione.json): PASS su 26 asset locali. Sequenza deterministica di 30 secondi con stessi 14 corpi, palla, statistiche e 417 chiamate RNG a telecronaca spenta/accesa. iPhone 844×390: 67 chiamate / 148.999 triangoli. Cache voce 7.410.504 byte, 26 file; zero richieste esterne. Gol A e replay B collegati, timeout/fallo/espulsione nativi senza rete, pausa e on/off verificati.

Importer: 13 gruppi PASS, conversione di file locali reali e gestione di errori/atomicità. Runtime Node: varianti ripetibili con seme locale indipendente dal gioco, cooldown 120s/10s, guardie/catene, download solo nel preload e massimo una sorgente.

La prima immagine `--foto` mostrava il replay invece di Opzioni: la vecchia fixture forzava `style.display` e ignorava la navigazione a viste `.on`. Corretta solo la cattura: chiusura del replay e apertura di Opzioni tramite la navigazione reale. [Foto finale](opzioni.png) ricatturata e ispezionata: PASS, non è una modifica del gioco. Il test finale usa il clock nativo per misurare 120 poll sincroni (p95 0,5 ms, massimo 7,2 ms, totale 38,4 ms), conservando il tempo finto del gioco. I numeri non misurano il lavoro asincrono o gli FPS iPhone.

## Giro generale concluso

[`npm run prove`](prove.log): **102 PASS / 0 FAIL**, 27,7 minuti, sei gare standard escluse. Include importer/runtime e tutte le precedenti regressioni. Lint finale PASS. Dopo la rifinitura della sola diagnostica del test, [integrazione finale](integrazione.log) PASS con gli stessi scenari e limiti, nuova foto e misura CPU reale.

[`aspetto` gioco](aspetto-gioco.log) PASS: 0/7.117, 0/5.500 e 0/1.341 campioni con gambe fuori acqua. [Sei foto finali](aspetto/) ispezionate, [log](aspetto-foto.log) PASS: massimo149.139triangoli e67chiamate, nessuna deroga ai limiti di Ale.

[`verifica --partite=0`](verifica.log): qualità/tornei superati, confronto immagini bloccante **FAIL** (4,78 / 0,59 / 1,12 / 1,70 / 1,35%). Tutti e cinque i confronti sono stati ispezionati: font/menu e fase di cattura già diversi dai riferimenti, senza nuove modifiche a piscina/giocatori. Riscontri precedenti: [main v1.00](../v101/verifica-immagini-main.log), [v1.01](../v101/verifica-immagini-v101.log); 4,78 / 0,59 / 1,33 / 1,69 / 1,35%. Non significa identità pixel per pixel della nuova cattura. Nessun riferimento/tolleranza aggiornato e nessuna nuova eccezione nella CI.

CI: esito dell’ultimo SHA nei controlli della PR. Lo stesso workflow esegue anche le sei gare standard e mantiene la scelta preesistente di screenshot non bloccanti; un esito relativo a un altro commit non certifica questo lavoro. Nessun merge o deploy eseguito.

Le prove automatiche e i codec non dimostrano naturalezza vocale o fluidità di un iPhone fisico. Ale ha approvato timbri e ruoli sul campione breve; non è un’approvazione di tutte le nuove intonazioni o della resa premium completa.
