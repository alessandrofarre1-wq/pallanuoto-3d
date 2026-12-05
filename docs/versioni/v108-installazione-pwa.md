# v1.08 — installazione come app su Android e iPhone

Ale chiede una Progressive Web App, soprattutto su Android per liberare lo spazio occupato dalla barra degli indirizzi e dagli strumenti di Chrome. Base main be8ba35/v1.07, PR90 già unita; package1.8.0. Questa integrazione riguarda l'installazione e non cambia partita, IA, modelli o controlli.

## Comportamento

Manifest con identità stabile, avvio relativo al percorso di pubblicazione, display standalone e orientamento landscape. Icone PNG192/512, icona adattiva Android nella zona sicura e apple-touch-icon180, derivate dall'SVG già in uso; generatore riproducibile con Playwright già dipendenza di sviluppo. Nessuna nuova libreria runtime.

In Informazioni ci sono istruzioni per Chrome/Android e Safari/iPhone. Se il browser offre beforeinstallprompt, compare il pulsante nativo: viene chiamato soltanto dopo un tocco. Rifiuto, errore, doppio tocco e appinstalled sono gestiti senza dichiarare falsamente completata un'installazione soltanto accettata. Nessun popup automatico o pulsante aggiunto sul campo. Una volta aperta come app, la guida all'installazione scompare.

Su Android: aprire il sito HTTPS in Chrome, menu⋮ → Installa app, oppure Aggiungi a schermata Home → Installa. Aprire poi l'icona WATERPOLO7. Il normale collegamento aperto in una scheda Chrome continua ad avere le barre del browser: il manifest non può nasconderle in una scheda ordinaria. Un vecchio semplice collegamento non equivale necessariamente alla nuova installazione.

Su iPhone: Safari → Condividi → Aggiungi alla schermata Home, con Apri come app web se mostrato. Il sistema può conservare lo storage dell'app separatamente da Safari: non promettere una migrazione automatica dei salvataggi. Questa PR non scrive, cancella o modifica i salvataggi.

La correzione preesistente del margine inferiore per la Home di iOS viene applicata soltanto quando navigator.standalone è vero. Android conserva i margini sicuri: non eredita più l'azzeramento pensato per WebKit/iOS26.

## Aggiornamenti e connessione

Prima versione installabile **online**: serve una connessione per caricare il gioco. Non introduce service worker, precache, cache di release, version checker o ricaricamenti automatici. Restano le normali richieste HTTP del sito: non promettere aggiornamenti istantanei o il superamento della cache HTTP del browser. Un futuro pacchetto offline richiede un lavoro separato su download, versioni complete, spazio disponibile e attivazione sicura degli aggiornamenti.

I browser Chromium attuali consentono l'installazione dal menu senza un service worker; la disponibilità del prompt e le etichette dipendono dal browser. Le icone sono gestite dal sistema, non sono nuove geometrie nel rendering della partita.

## Verifiche

- Lint e build locali PASS. Manifest e PNG raggiungibili dalla build sia a root sia in /pallanuoto-3d/; start_url, id e scope restano nel percorso corretto.
- Chrome DevTools Protocol: nessun errore di manifest e installabilityErrors vuoto su entrambi i percorsi.
- Test browser: dimensioni PNG e zona sicura/opaqueness dell'icona adattiva; prompt simulato, rifiuto/errore, doppio tocco, appinstalled, standalone Android/iOS e margine sicuro, salvataggi invariati, nessuna registrazione service worker/cache. Il prompt è simulato: non è un'installazione reale WebAPK/Web.app.
- Schermata Informazioni ispezionata in844×390 e390×844, contenuto leggibile e scorribile. Dati mirati in docs/verifiche/v108/installazione.json.
- La suite completa finale e gli eventuali avvisi immagini dell'ultimo SHA sono nella PR. Come concordato per contenere consumo, suite completa una volta in CI, prove locali mirate e confronti visivi; niente nuove simulazioni di taratura per questa modifica di installazione.

Da verificare su dispositivi fisici dopo pubblicazione: installazione e riapertura dall'icona Android/iPhone, assenza della UI del browser nella finestra installata, rotazione e margini con le barre di sistema reali. Standalone non equivale a garantire la scomparsa di ogni indicatore del sistema operativo. FPS iPhone fisico non certificati da Chromium.

## File e limiti

Nuovi public/manifest.webmanifest, public/pwa/*.png, src/installazione.js, strumenti/icone-pwa.mjs e tests/installazione-pwa.mjs; aggiornati index.html, il solo margine iOS e lo stile Informazioni in stile.css, script npm/CI e documentazione. Versione1.8.0. Niente nuova modalità offline, store, notifiche, account, sincronizzazione cloud o nuovo sistema di salvataggi. Regole, movimenti, IA, audio e14corpi preservati. Restano <100draw call/<150.000triangoli e il controllo umano. Nessun merge/deploy da Codex.

Riferimenti tecnici:

- https://developer.chrome.com/blog/update-install-criteria
- https://web.dev/articles/install-criteria
- https://web.dev/learn/pwa/installation
- https://web.dev/learn/pwa/web-app-manifest
