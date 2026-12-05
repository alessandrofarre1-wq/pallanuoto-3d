# Verifiche storiche del checkpoint Codex v1.06

Dati PRE-unione della PR89 di Claude: non descrivono il combinato v1.07. La consegna corrente è nel [rapporto v1.07](../../versioni/v107-portiere-parita-integrazione.md) e nella relativa PR.

## Base e riproducibilità

Base main433b2f4/v1.05; copia immutabile della build conservata durante la misura. Il primo tentativo si è interrotto per riavvio dopo tre partite, senza riepilogo: quei tre punteggi non entrano nel confronto successivo.

Campione accoppiato successivo: otto partite ITA–HUN, quattro tempi da480s, semi `4..11 ×7919`, tre pagine in **una sola istanza Chromium**. Il raccoglitore usa il gioco costruito, senza disegnare i corpi durante queste simulazioni, come `tests/bilancio.mjs`. Lo [script riproducibile](riproduci-campione.py) aggiunge solo checkpoint e semi iniziali al raccoglitore, non modifica il gioco. I checkpoint e le sintesi separano base e candidato; non mescolare risultati di build differenti.

## Fase mirata

- `portiere-percezione`: Node PASS, metadata nascosti inaccessibili, velocità interne diverse ma posizioni osservate uguali, occlusione3D/libero sopra i corpi, nuove revisioni/reset, sagoma passiva, reazione30/60/120Hz. Caso del raccordo fallito12,4008→6,6247m/s; ulteriore revisione810raccordi max6,6486m/s. I limiti sono quelli del profilo numerico, non una certificazione cinematica di ogni movimento possibile su un telefono.
- `numeri-gioco`: Node PASS, due versi, conteggi6v6/6v5/6v4/5v5/4v4/5v4, controllo e marcature vive, slot distinti, rientri, preset conservato e nuovamente eseguibile, categorie statistiche/braccio coerenti.
- `gioco-tattico`: browser con moduli reali PASS; quattro tiri fisici impostati, metadata differenti a parità di volo, tutte le sfere finite e14corpi; sei scene numeriche predisposte con coordinate/cronometri/controllo invariati. Sono scene costruite per isolare i meccanismi, non una partita spontanea né una prova di qualità artistica.
- Lint preliminare e regressioni Node del portiere, deviazioni, traiettorie Rapier, cambi e rientri PASS. Nessun parametro globale di potenza/precisione ritoccato.

## Campioni e fase finale

Riferimento completo:19,3125gol e44,375tiri per squadra; conversione43,5211%, espulsioni22,3125 e rigori3,0625. Questi sono numeri del gioco di partenza, non obiettivi da rendere veri tramite modifiche alle regole. Il denominatore storico delle superiorità conta esclusioni e non opportunità censite: la percentuale non è una misura indipendente della lettura tattica.

Il campione del candidato è concluso; le suite complete, l'aspetto e la CI sono ancora da concludere al momento della preparazione del rapporto. Gli esiti reali definitivi e il workflow sull'ultimo SHA sono nella PR. Il confronto delle immagini locale resta bloccante e viene ispezionato; non vengono abbassate soglie o alterati riferimenti per farlo passare. Le sei gare standard si eseguono una sola volta nella CI finale, usando `verifica --partite=0` in locale.

Otto incontri non dimostrano un equilibrio generale o la significatività di piccoli scarti. FPS su iPhone fisico, naturalezza osservata su lunghe sessioni e qualità professionale restano da valutare.

## Campione concluso, prima della suite finale

Otto gare per versione, sedici terminate, stessi semi: [prima](prima.json) e [dopo](dopo.json), con [registro base](prima.log) e [registro candidato](dopo.log). Gol19,3125→18,875; tiri44,375→45,625; conversione43,5211→41,3699%; espulsioni22,3125→24,125; rigori3,0625→2,9375. Non prova un equilibrio migliore: espulsioni alte persistenti e aumento osservato da non nascondere; statistiche5v5 riclassificate.

[Integrazione](integrazione.json) e [microbenchmark](cpu.json), [portiere](portiere.log), [numeri](numeri.log), [lint](lint.log) documentano la fase mirata. Il microbenchmark Node ha p95 0,057865ms e picco43,231268ms su host condiviso; non misura un telefono. Fullsuite e CI dell'ultimo SHA sono riportati nellaPR.
