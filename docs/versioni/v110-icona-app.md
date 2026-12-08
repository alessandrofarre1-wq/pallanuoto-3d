# v1.10 — nuova icona WATERPOLO 7

Ale chiede di applicare l'ultima proposta con i crediti rimasti. Riutilizzata l'illustrazione della conversazione dopo la correzione dell'impugnatura sulla sua foto: nessun'altra generazione. Base main `e9458b0`, PR92/v1.09 di Claude già unita; package1.10.0. Il codice del corpo di Claude è preservato.

## Sorgente e formati

Originale conservata in `dati-sorgente/icone/waterpolo7-approvata.png`, 1.961.929byte, SHA256 `8a222b57824cf82346832d27ac42233e96d36a4928e4b6f773504ef3a1ed3b4d`. Rimane fuori da dist. `npm run icone-pwa` ridimensiona localmente la stessa immagine con Playwright già presente; non modifica anatomia, impugnatura, titolo o identità del personaggio e non usa servizi esterni.

| File in public/pwa | Uso | Byte |
| --- | --- | ---: |
| waterpolo7-32.png | Icona scheda browser | 3.188 |
| waterpolo7-apple-180.png | Home iPhone | 73.982 |
| waterpolo7-192.png | PWA | 82.768 |
| waterpolo7-512.png | PWA | 478.443 |
| waterpolo7-maskable-512.png | Icona adattiva Android | 247.977 |

Totale pubblicato886.358byte. La versione adattiva conserva l'illustrazione intera ridotta al68% del quadrato su sfondo opaco, con protezione nella zona sicura circolare Android (raggio39,5%, sotto il40% previsto): titolo, volto e pallone non vengono sacrificati al ritaglio del sistema. Il formato normale conserva l'inquadratura originale a pieno quadrato. In piccolo i dettagli si riducono: non dichiarare leggibile ogni lettera a32px.

Manifest e HTML puntano a nomi nuovi per distinguere l'immagine dalle vecchie icone. I quattro vecchi PNG non usati sono rimossi. `id`, `scope`, `start_url`, nome, orientamento e avvio standalone restano identici. Il logo del menu non cambia.

## Verifiche e limiti

- Lint e build locali PASS. Favicon32 verificata tra i file della build.
- `npm run installazione -- --no-build` PASS: manifest reale e PNG a root e nel percorso Pages, dimensioni corrette, opacità e zona sicura adattiva senza ridurre gli assert. Chrome `installabilityErrors=[]` su entrambi i percorsi.
- Stessa prova: prompt accettato/rifiutato/errore, doppio tocco, appinstalled, Android/iOS standalone, safe area e salvataggi invariati; nessun worker/cache aggiunto. Report in [verifiche/v110/installazione.json](../verifiche/v110/installazione.json).
- Ispezionate le esportazioni192 normale e512 adattiva: volto, pallone e titolo presenti. Nessun test automatico viene presentato come giudizio artistico o installazione fisica.
- Suite completa affidata alla CI esistente dell'ultimo SHA; leggere l'esito reale nella PR. Per contenere il lavoro non vengono duplicate localmente tutte le simulazioni per un cambiamento di file icona. Non sono nuovi numeri di gameplay o benchmark iPhone.

Nessun modulo del gioco3D è modificato: nessuna nuova geometria, texture della scena o chiamata nel loop. Limiti iPhone e14corpi restano vincolanti; i conteggi della partita non vengono attribuiti a questa prova dell'icona. Nessun intervento a controlli, modelli, animazioni, audio, IA, salvataggi o recupero della partita Android.

Le icone già installate sono gestite da browser e sistema: i nuovi URL non garantiscono aggiornamento immediato. Serve verifica su Android/iPhone dopo pubblicazione; non consigliare disinstallazione senza considerare i salvataggi. Nessun ricaricamento forzato, migrazione, merge o deploy da Codex.
