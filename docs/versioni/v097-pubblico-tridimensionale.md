# v0.97 — pubblico tridimensionale e arbitro inquadrato

Base `main75ba90f` (PR79/v096 unita), release0.97.0. Ale ha rifiutato il pubblico praticamente2D e la perdita di dettagli. Chiede di mostrare l’arbitro a bordo con la visuale. Questa PR sostituisce quella soluzione; non riapre IA, controlli o animazioni dei pallanuotisti.

## Risultato

Massimo130 tifosi realmente3D, con spessore da ogni angolo. Quattro personaggi del pacchetto, PNG2048² originali,23 ossa e34 clip ciascuno. Cinque geometrie condividono texture e skin: originale8654–9068 tri,4000,1200,300,180. L’originale è identico nei buffer; il livello4000 protegge tutti i triangoli di testa/mani più la giunzione. Il pubblico lontano usa le pose originali in una paletteHalf a60 Hz: errore massimo misurato1,081 mm nel test di13.056 vertici-posa; limite conservativo1,569 mm. Nessun piano delle persone o nuovo disegno raster. Resta in scena una pedana vera per i piedi del personaggio con camicia hawaiana.

Il budget residuo decide dettaglio e densità. Prima si preserva la figura3D di tutti i presenti, poi si aumenta il dettaglio delle figure più grandi. Una panoramica estrema con costo base130000 tri esclude24 figure lontane, al massimo8,91 px, per restare entro149500 tri. In scene con14 corpi alcuni personaggi anche sopra38 px scendono di dettaglio: non tutti i volti sono originali in ogni inquadratura. Densità inferiore ai390impostori, scelta esplicita per preservare volume e vincoli. Quattro texture, circa64 MiB senza mipmap; memoria/FPS del telefono fisico non misurati.

Le pose sedute sono mantenute: nelle tre file principali occupate le pedate guadagnano52cm; le file vuote davanti lasciano spazio alle gambe senza schienali attraversati. Analogo spazio sulle tribune laterali, con allineamento al bacino nativo. Sono modifiche della singola mesh dell’arena; nessuna chiamata aggiunta. Arena1772 tri contro1804della v096.

Arbitro sul bordo lontano, piedi a quota0,30m,z−13,55m, cammino verso l’azione. Gli8gesti/23 ossa/materiali/cartellini del pacchetto sono conservati. Corpo1984 tri da lontano,7864 tri originali sopra80 px, ritorno sotto72 px. Nessuna seconda texture o skin. La camera TV rivela dolcemente il bordo durante i segnali e torna all’azione: nessun taglio in diretta, arbitro appoggiato al bordo. Se resta all’estremità opposta può uscire lateralmente; non si promette visibilità permanente.

## Budget e integrazione

14 corpi dei giocatori conservati, senza riduzione di geometria/rig/pesi. I limiti del normale frustum culling ora seguono la posa dalle influenze reali delle ossa, senza rileggere i vertici ogni frame. Anche le due comparse storiche vengono aggiornate se nel presente il cambio è già concluso. Il callback comune prepara tutto dopo camera/pose del replay, compreso il primo draw.

Palla: stesso raggio/materiale/fisica,720 tri sotto36 px, originale1472 tri sopra40 px. Errore geometrico sotto0,3 px alla soglia; proporzioni invariate. Pubblico adattato al costo effettivo della scena, obiettivo149500 tri e limite totale vincolante <100 chiamate/<150000 tri.

Il primo giro locale dà14 PASS/1 FAIL: il test costumi confrontava l’intera nuova scena con il vecchio69/148734, pur misurando74–75/149498, già nei vincoli Ale. Ora conserva69/148734 sulla scena senza il nuovo pubblico e aggiunge il totale effettivo <100/<150000; non si nasconde il nuovo costo. Giro corretto4/4 PASS. Nessuna soglia/immagine screenshot aggiornata.

## Verifiche e limiti

Dati e fasi in [verifiche](../verifiche/v097/README.md); [prima/dopo e altro angolo](../immagini/v097/pubblico-prima-dopo.jpg), [arbitro originale](../immagini/v097/arbitro-dettaglio.jpg). Immagini controllate a risoluzione nativa. Gli screenshot ravvicinati isolano l’arena: non sono il costo della partita con14giocatori. Le immagini dei segnali sono precedenti al solo riassetto delle pedate, animazioni/modelli identici.

Nuove prove Node: pubblico34 casi, arbitro dettaglio9 casi, limiti skinning e cache,408proiezioni camera, soglie/dimensioni palla. Arbitro eventi40 casi e integrazione WebGL6 segnali PASS; due dalle regole reali, gli altri da annunci controllati. Non sono nuove regole di sanzione. Replay completo PASS, esteso al primo draw con16 corpi e240 vertici reali in posa; coppia di cambi conclusa fisicamente ma ancora presente nel filmato. Fasi/finali di aspetto, screenshot e CI nei documenti collegati e nella PR sull’ultimoSHA.

File principali: `grafica/pubblico-3d.js`, `posti-pubblico.js`, `limiti-disegno.js`, `inquadratura-arbitro.js`, `dettaglio-palla.js`, `ambiente-animato.js`, `arbitro.js`, `render.js`, `arena.js`. Asset e audit in `public/modelli/folla3d/`, nuovo corpo originale dell’arbitro senza duplicare texture; preparazione riproducibile in `strumenti/prepara-*-v097.mjs` dal solo ZIP archiviato. Rimossi `folla.js` e atlante raster dal runtime; vecchio preparatore conservato come storico. Suite/CI/package/documenti aggiornati.

Non fatto: modifiche a IA/regole/controlli, nuovo volto/rig dei pallanuotisti, varianti di carriera, altra direzione artistica. Originali e animazioni di Ale conservati. Non si dichiara una qualità professionale raggiunta con i soli test: resta la valutazione nelle partite di Ale e sul suo iPhone. Nessun merge/deploy.


Aspetto finale completo PASS: partita identica alla v096, gambe fuori acqua0/7117verticale,0/5500nuoto,0/1341misto. Sei viste: iPhone grande67 calls/147624 tri, piccolo62/133200; laterale nuoto55/133712, dall’alto38/117110, verticale54/149008, gruppo44/112542. [Immagini finali](../immagini/v097/aspetto.jpg) nel rapporto; dati grezzi in docs/verifiche/v097. La build dell’aspetto avvisava una costante Three rimossa, eliminata poi dal solo stimatore dello sfondo: nei casi reali con texture2D il risultato non cambia, Node finalePASS. Nessuna nuova partita ripetuta per quella riga.


Verifica locale finale --partite=0: qualità/tornei PASS, cinque confronti screenshot bloccanti FAIL. Scarti reali: menu4,78%, scatto42,82%, azione61,42%, iPhone piccolo35,77%, grande38,10%. Tutti ispezionati: menu/font/versione, inquadratura e pubblico nuovi; l’azione mostra una diversa fase rispetto al riferimento storico (postgol). Il confronto della partita alla v096 sopra è identico: non attribuire questa foto alla nuova IA. Riferimenti e tolleranze conservati. La CI mantiene il comportamento non bloccante già presente su main; non chiamare gli screenshot identici. [Confronti](../immagini/v097/confronti.jpg).


Scene finali sul telefono, azione→fallo reale→ritorno alla vista ordinaria:844×390 massimo72 chiamate/149438 tri;667×300 massimo72/149426. Sempre14 corpi completi,0 vertici campionati fuori dalle sfere. Durante il fischio testa dell’arbitro a58,1 px e44,7 px rispettivamente, nella fascia libera fra i pannelli; palla a240,8 px e185,2 px. Prima/dopo il segnale l’arbitro può essere sopra il fotogramma, comportamento dichiarato. [Sequenza sui due telefoni](../immagini/v097/fischio-telefono.jpg). Dati grezzi telefono844.json/telefono667.json nelle verifiche. La sonda importa Three separatamente per proiettare/misurare: genera l’avviso di istanze multiple solo nello strumento, nessun errore applicativo/WebGL.


Prima CI b4b9384, run46523921063:33comandi npm PASS (comprese sei gare), poi arena-materiali FAIL per atteso1804 contro reale1772. Il riassetto delle pedate aveva rimosso32tri dei sedili nelle file vuote: il test è aggiornato al numero esatto1772, mantenendo hash/2192tri della vecchia arena senza pacchetto e tutti gli altri assert. Nessun codice di produzione modificato dopo b4b9384. Gare:0–11/19tiri,0–14/26,0–12/26; con comandi casuali1–15/58,3–19/61,2–16/53; totale93gol/243tiri. Sono le fixture standard con/senza input, non una nuova taratura delle nazionali. Screenshot CI in avviso:4,15%/42,98%/61,48%/35,88%/38,17%; riferimenti/tolleranze conservati. Estratto log in docs/verifiche/v097/ci-b4b9384.txt. La CI completa viene rilanciata sulla sola correzione di test/documenti; esito dell’ultimoSHA nella PR80.
