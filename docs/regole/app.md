# Regole in vigore: icona e installazione come app

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## Home in verticale dalla schermata Home v1.51

- Aperto dall'icona della schermata Home di iPhone (classe `ios-installata`), Safari dà a `100dvh` l'altezza dello schermo meno la fascia dell'orologio (59 px su iPhone 14 Pro): le schermate del menu ora usano tutto lo schermo (`height:100%`). Prima la home in verticale risultava più alta della schermata, il contenuto si spingeva in alto e il logo finiva sotto l'orologio, dove iOS sfoca, con un vuoto in fondo (foto di Ale su iPhone 14 Pro).
- In verticale il logo parte da `--logo-su`: almeno 28 px o il margine sicuro più 8, e dalla schermata Home il margine più 30 px, almeno 88 px. Il giocatore parte 50 px sotto, il pulsante delle opzioni è allineato al logo; se lo spazio non basta la home scorre invece di spingere il logo in alto. Il sopratitolo è «SCEGLI LA SQUADRA.», valido anche per club e carriera. Su idea di Ale la riga «Prototipo v1.xx» non sta più in fondo alla home ma in fondo a Informazioni («Versione»; resta anche nella pausa): in verticale tutto scende di circa 30 px, in orizzontale la griglia della home ha due righe (logo, scelte). Prova: `tests/home-v044.mjs`, caso «dalla schermata Home».

## Icona app v1.10 — illustrazione scelta da Ale

- Base main e9458b0/PR92, package1.10.0. Nuova icona con pallanuotista, impugnatura corretta sulla foto di Ale e titolo WATERPOLO7, dall'ultima proposta scelta per l'integrazione. Sorgente PNG conservata in dati-sorgente/icone; nessuna nuova generazione. [Rapporto](docs/versioni/v110-icona-app.md).
- Favicon32, Apple180, PWA192/512 e Android adattiva512 in public/pwa/waterpolo7-*.png; vecchi PNG rimossi, generatore Playwright aggiornato senza nuove dipendenze. Artwork intero ridotto nell'adattiva per conservare volto, palla e titolo nella zona sicura. Totale pubblicato886.358byte, sorgente1.961.929byte esclusa dalla build.
- Cambiano gli URL delle icone; id/start_url/scope del manifest invariati. Nessun reload o intervento sui salvataggi. L'icona delle installazioni esistenti dipende dalla cache e dai tempi del sistema: non promettere aggiornamento immediato e non consigliare di disinstallare alla cieca.
- Lint/build/installazione locali PASS, Chrome installabilityErrors=[] su root e Pages, zona sicura e opacità PASS; favicon32 presente nella build, normali192 e adattiva512 ispezionate. Nessuna modifica runtime3D: i conteggi della partita non sono rimisurati da un'icona. Suite finale nella CI della PR; installazione fisica non certificata.

## Installazione app v1.08 — Android e iPhone

- Base mainbe8ba35/PR90, package1.8.0. Manifest relativo a GitHub Pages con id/scope/start_url stabili, display standalone, landscape. Le icone iniziali derivate dall'SVG sono sostituite dalla v1.10 sopra. [Rapporto](docs/versioni/v108-installazione-pwa.md).
- Informazioni: istruzioni Chrome/Android e Safari/iPhone, pulsante soltanto con prompt disponibile e tocco dell'utente; installazione accettata distinta da completata. Nessun nuovo controllo sul campo, nessun service worker/cache/offline o reload automatico. Connessione necessaria; normali cacheHTTP, niente garanzia di aggiornamento istantaneo.
- Margine inferiore speciale solo per navigator.standalone iOS, Android mantiene safe area. Storage non modificato; iPhone può separare app e Safari. Non promettere migrazione salvataggi o fullscreen in una scheda normale.
- Mirate locali/lint/build PASS: CDP installabilityErrors=[] su root e /pallanuoto-3d/, icone/zona sicura, prompt simulato e safe area. Informazioni844×390/390×844 ispezionata. Test installazione in CI; installazione fisica Android/iPhone ancora da provare dopo pubblicazione. Esiti finali dell'ultimo SHA nella PR. Gioco/IA/asset3D invariati.
