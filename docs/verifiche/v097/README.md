# Verifiche v0.97 — pubblico 3D e arbitro

Base main `75ba90f` (PR79 unita). Nessun cambiamento a IA, regole, controlli o GLB/rig/pesi/Plask/viso dei pallanuotisti. [Rapporto](../../versioni/v097-pubblico-tridimensionale.md).

## Fasi locali

1. [Primo giro](prove-primo-giro.log):14 PASS/1 FAIL su15. Unico FAIL: il totale del test costumi era ancora confrontato con69/148734, limite antecedente al pubblico3D; scene effettive74–75 calls/149498 tri già nei vincoli Ale. Non era un superamento di100/150000.
2. [Giro corretto](prove-corrette.log):4/4 PASS, lint/arbitro originale/costumi/replay. Il test conserva69/148734 sulla scena escluso il pubblico e aggiunge il totale effettivo <100/<150000. Nessuna modifica delle soglie screenshot. In questa fase sono corretti anche i due bug del replay: primo draw senza preparazione, comparse storiche ignorate a cambio concluso.
3. Solo dopo: pedate/file vuote adattate alle gambe delle pose originali,32 tri in meno sull’arena (1772). I risultati delle fasi1–2 non vanno chiamati misure di questa ultima geometria. Il dettaglio dei modelli e le animazioni restano identici. Nuove prove Node e aspetto finale nei file di questa cartella; la CI completa prova il codice finale.

## Asset e CPU/GPU

[Manifest e provenienza](../../../public/modelli/folla3d/audit.json), [audit arbitro](../../../public/modelli/arbitro-corpo-originale.audit.json). Fonte ZIP archiviata; eseguiti solo i preparatori del repository, non gli script allegati. Quattro texture2048² condivise fra tutti i livelli/copie;23 ossa e34 clip per ciascuno dei4personaggi. Cinque geometrie realmente volumetriche. Originale byte esatto, LOD4000 con testa/mani e raccordo protetti. Half60 Hz: limite conservativo1,569 mm, test13.056 vertici-posa massimo1,081 mm; boundingbox di tutte136 clip verificati su55.532.268 vertici animati nella preparazione. Il costo in memoria delle quattro texture senza mipmap è circa64 MiB, non una misura del telefono.

Pubblico Node34 casi: geometria/materiali/texture/clip, pose in CPU vs sorgente, pause/riprese/eventi,16scenari di budget. PanoramaFOV70 con base130000: esclusi24personaggi piccoli, al massimo8,91 px, nessuna figura grande eliminata. In scene pesanti il dettaglio può ridursi anche sopra38 px. Non si dichiara che ogni volto è sempre originale. Arbitro dettaglio9 casi: rawSHA esatti,23giunti/8 clip,3048 vertici animati (errore1,139e−7m), isteresi72/80 px, materiale/scheletro/tempo clip conservati in5scambi di geometria. Eventi arbitro40 casi conservati.

[Eventi WebGL](eventi.json):6 segnali,2dalle regole vere e4da annunci controllati; pausa e ritorno idle, coordinate/tempi fisici invariati, zero errori GLB/shader/JS. Le immagini dei segnali sono precedenti al solo riassetto delle pedate. Non sono una nuova prova delle regole di rigore/cartellino.

[Primo/dopo e altra angolazione](../../immagini/v097/pubblico-prima-dopo.jpg), [arbitro originale](../../immagini/v097/arbitro-dettaglio.jpg), [costi arena isolata](arena-isolata.json). Ispezionati a risoluzione nativa. La prima foto candidata con scarpe negli schienali è stata scartata. L’arena isolata non include i14 corpi e non va usata come costo della partita.

## Replay e due cambi — fase2

[Replay completo](replay.log): PASS. Primo draw della clip dopo due cambi conclusi nel presente:16 corpi e240 vertici reali contenuti nei limiti aggiornati,48 calls/89842 tri. Il controllo precedente non osservava questo frame. Sei ulteriori draw GPU fra azione/tiro/primo piano sui due telefoni,14 corpi completi, massimo148776 tri, massimo53 calls. Firme dei gesti, ripristino, pausa/skip/rotazione/reset, nessun errore di pagina e leggibilità nei due versi conservati.

[Costumi](costumi.log), [campioni](costumi.json):24nazionali, due mani e due lati, geometrie complete e bandiere originali. Due riserve reali:844×390 massimo74 calls/149498 tri,667×375 massimo75/149458. Scena senza pubblico65/133538 e64/133234, sotto i limiti storici69/148734. Resta vincolante il totale <100/<150000.

## CI e limiti

La CI finale comprende95 comandi npm e le sei gare standard; esito dell’ultimoSHA e link nella PR. Le prove locali sono mirate, non una seconda dichiarazione di95suite. Non duplicare le gare come nuova taratura. Riferimenti/tolleranze screenshot invariati, differenze da ispezionare e riportare, non mascherare aggiornando le immagini.

Nessun merge/deploy. Nessuna nuova prova del volto. FPS/memoria di un iPhone fisico non misurati; giudizio artistico e fluidità finale restano da vedere sul dispositivo di Ale. Le misure geometriche da sole non certificano qualità professionale.


Aspetto finale completo PASS: partita identica alla v096, gambe fuori acqua0/7117verticale,0/5500nuoto,0/1341misto. Sei viste: iPhone grande67 calls/147624 tri, piccolo62/133200; laterale nuoto55/133712, dall’alto38/117110, verticale54/149008, gruppo44/112542. [Immagini finali](../../immagini/v097/aspetto.jpg) nel rapporto; dati grezzi in docs/verifiche/v097. La build dell’aspetto avvisava una costante Three rimossa, eliminata poi dal solo stimatore dello sfondo: nei casi reali con texture2D il risultato non cambia, Node finalePASS. Nessuna nuova partita ripetuta per quella riga.


Verifica locale finale --partite=0: qualità/tornei PASS, cinque confronti screenshot bloccanti FAIL. Scarti reali: menu4,78%, scatto42,82%, azione61,42%, iPhone piccolo35,77%, grande38,10%. Tutti ispezionati: menu/font/versione, inquadratura e pubblico nuovi; l’azione mostra una diversa fase rispetto al riferimento storico (postgol). Il confronto della partita alla v096 sopra è identico: non attribuire questa foto alla nuova IA. Riferimenti e tolleranze conservati. La CI mantiene il comportamento non bloccante già presente su main; non chiamare gli screenshot identici. [Confronti](../../immagini/v097/confronti.jpg).


Scene finali sul telefono, azione→fallo reale→ritorno alla vista ordinaria:844×390 massimo72 chiamate/149438 tri;667×300 massimo72/149426. Sempre14 corpi completi,0 vertici campionati fuori dalle sfere. Durante il fischio testa dell’arbitro a58,1 px e44,7 px rispettivamente, nella fascia libera fra i pannelli; palla a240,8 px e185,2 px. Prima/dopo il segnale l’arbitro può essere sopra il fotogramma, comportamento dichiarato. [Sequenza sui due telefoni](../../immagini/v097/fischio-telefono.jpg). Dati grezzi telefono844.json/telefono667.json nelle verifiche. La sonda importa Three separatamente per proiettare/misurare: genera l’avviso di istanze multiple solo nello strumento, nessun errore applicativo/WebGL.


Prima CI b4b9384, run46523921063:33comandi npm PASS (comprese sei gare), poi arena-materiali FAIL per atteso1804 contro reale1772. Il riassetto delle pedate aveva rimosso32tri dei sedili nelle file vuote: il test è aggiornato al numero esatto1772, mantenendo hash/2192tri della vecchia arena senza pacchetto e tutti gli altri assert. Nessun codice di produzione modificato dopo b4b9384. Gare:0–11/19tiri,0–14/26,0–12/26; con comandi casuali1–15/58,3–19/61,2–16/53; totale93gol/243tiri. Sono le fixture standard con/senza input, non una nuova taratura delle nazionali. Screenshot CI in avviso:4,15%/42,98%/61,48%/35,88%/38,17%; riferimenti/tolleranze conservati. Estratto log in docs/verifiche/v097/ci-b4b9384.txt. La CI completa viene rilanciata sulla sola correzione di test/documenti; esito dell’ultimoSHA nella PR80.
