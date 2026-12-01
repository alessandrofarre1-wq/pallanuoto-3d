# Verifiche v0.98 — rigori finali

Base main636f4bb dopo mergePR80. [Rapporto](../../versioni/v098-rigori-finali-stabili.md).

- [CI main fallita](ci-main-fallita.log), run46532147252/job142248574540: assert del singolo tentativo,0 invece1, dopo80frame. La precedente CI della stessa produzione c9779a2 era95/95 PASS; non era un esito inventato.
- [Riproduzione isolata192](riproduzione-192.jsonl): palla free/rebound a1,05387m/s dopo80frame, termina parata dopo altri2frame. penT2,28333→2,31667, senza watchdog11s.
- [Baseline controllata](prima.log): stessa preparazione deterministica della correzione, vecchio limite80frame, FAIL0!=1.
- [Correzione192](dopo-192.log): PASS,82frame, un solo tentativo; punteggio, tempi e tutti gli altri casi della serie conservati. [Ripetizione](dopo-192-ripetuto.log), [seme1](dopo-1.log), [seme8](dopo-8.log) per la ripetibilità e altri esiti fisici. [Lint](lint.log).

Il test attende l’esito reale entro4s dal rilascio e richiede penT<11 e risultato fisico. Non si può nascondere la mancata chiusura usando il watchdog. Nessuna sorgente di gioco o asset cambiata: tutte le misure grafiche v097 restano della fase precedente, non sono nuove misure v098. Nessuna immagine di riferimento/tolleranza modificata. CI completa sull’ultimoSHA ed esito nella PR; nessun merge/deploy.
