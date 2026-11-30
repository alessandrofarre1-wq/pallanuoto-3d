# Verifiche v0.96 — PR79 estesa

Base main `6f509a69`, prima consegna `104e458`; versione0.96.0. I file in questa cartella fuori da `finale/` e le prime immagini documentano la sola protezione. **Non sono i risultati complessivi della nuova integrazione.** Dati dell’estensione in [finale](finale/), riepilogo nel [rapporto](../../versioni/v096-protezione-fluida.md).

## Movimenti, IA e controlli

- Protezione: [prima](finale/protezione-prima.json)12/36, [dopo](finale/protezione-dopo.json)36/36. Mani D/S, due versi,30/60/120Hz, attraversamento difensore/cambio uomo/fischio. J/ballW identici; massimo errore della posa assestata1,04e-7rad, quindi il filtro converge e non congela il corpo. A60Hz torace37°→1,1°/frame e palla42→meno2,5cm. Fixture del rig, non FPS reali.
- Ricezione: [prima](finale/ricezione-prima.json)0/24, [dopo](finale/ricezione-dopo.json)24/24, stessa matrice di mani/versi/frequenze/lato arrivo. Escursione massima10,99cm, velocità mano1,267m/s; ritorno entro0,6s, J/ballW invariati. La prima variante ampia da31cm è stata scartata, non è il definitivo.
- Rientro: [baseline104e](finale/rientro-prima.json)374/436→[corretto](finale/rientro-dopo.json)436/436. Posti riassegnati, entrambi i versi/squadre, palle respinte vere e ritorno al possesso. Nei96assert del6v5 il comportamento originario è preservato. Punto attuale CPU arretra0,252m in0,3s contro0prima; input umano opposto avanza0,239m, passo massimo0,0507m.
- PASSA anticipato: [49scene e8calibrazioni](finale/passaggio-ricezione.json), prese e secondo passaggio fisici, teso/morbido, D/S e due versi. Tocco valido67ms prima della presa, troppo presto300–450ms ignorato; annullamenti/nuovo comando/intercetto verificati. Una sola intenzione, nessuna catena o contrasto spontaneo. Baseline ferma al primo caso fallito:0passaggi contro1, non0/49. Errori applicativi zero; escluso soltanto l’avviso Chromium nativo esatto su touchcancel non annullabile.

20suite mirate prima del pacchetto: [20/20PASS](finale/prove-20.log),3,8minuti. Nuovo giro sull’integrazione definitiva: [7/7PASS](finale/prove-pacchetto.log),0,8minuti, lint/folla/arbitro/ambiente/materiali/PASSA/boa. Log individuali con prefisso `pacchetto-`.

## Asset ed eventi

[Provenienza e hash](finale/provenienza.json). Originale archiviato in `dati-sorgente/spectator_crowd_complete.zip` per conservare anche varianti, arbitra e clip non attivate dalle regole correnti; il gioco non scarica lo ZIP. Per riprodurre: estrarre in una cartella, passare `--pacchetto=.../spectator_crowd` allo strumento della folla e il GLB originale allo strumento dell’arbitro. Gli script del pacchetto non sono eseguiti.390impostori animati,4personaggi×9gesti×16frame, atlante3072×2592;1956tri inclusi98poggiapiedi. Un arbitro1984tri/23ossa/8clip/3materiali; fonte e texture conservate dallo strumento, nessun giocatore modificato. Arena statica1804tri contro2192: vecchie strisce e due arbitri rimossi, sedute adattate. Il confronto dei buffer identici riguarda le sole finiture **prima** di questa sostituzione, non l’arena finale.

Arbitro40casi Node PASS sul GLB reale: eventi, priorità, cammino, fine clip, cartellini, scala, fonte immutata. Folla Node PASS; finiture/shader PASS. [Integrazione WebGL](finale/ambiente.log):6segnali, fallo/espulsione dalle regole vere; rigore/giallo/inizio/gol tramite notifiche controllate. Non sono prove di assegnazione regolamentare di rigori/cartellini. Pausa e ritorno idle PASS; coordinate/stato fisico invariati durante l’animazione, zero errori GLB/shader/JS. Il rosso non ha una nuova regola: disponibile nell’asset/API, non mostrato al terzo fallo.

[Prima/dopo arena](../../immagini/v096/arena-prima-dopo.jpg), [segnali](../../immagini/v096/arbitro-segnali.jpg), [aspetto finale](../../immagini/v096/aspetto-finale.jpg). Immagini ispezionate. Primo candidato del pubblico mostrava puntini da troncamento dell’indice interpolato2,999999: arrotondamento corretto e rifotografato. Atlante iniziale64×96per cella sostituito da96×144; i numeri geometrici non cambiano. I tifosi restano uno sfondo su piani, non modelli per primi piani.

## Partita, grafica e budget

Aspetto completo per fasi PASS: [partita](finale/partita.json), [log partita/gambe](finale/aspetto.log), [sei viste finali](finale/aspetto-foto.log). Gambe fuori acqua0/7117verticale,0/5500nuoto,0/1341misto. Partita completa dopo le modifiche logiche; poi solo correzione indice shader e risoluzione dell’atlante, con sei viste rifatte senza duplicare la partita. Nessun confronto di statistiche identiche alla v095 per l’estensione: l’IA è cambiata. Non è una taratura generale.

| Scena finale | Chiamate | Triangoli |
|---|---:|---:|
| iPhone grande/piccolo |64|135940|
| Nuoto laterale |54|148948|
| Due cambi reali, vista ampia |73|142752|
| Replay, massimo campionato |54|140230|

14giocatori completi, due comparse durante i cambi, più l’arbitro. Il contatore generico degli scheletri della prova cambi ora legge17, compreso l’arbitro, non17giocatori. [Cambi](finale/budget.log), [replay](finale/replay-finale.log). Tutte le scene misurate <100/<150000; non sono gli FPS di un iPhone fisico. Arena isolata17calls/28368tri: questi numeri non sono il budget della partita.

## Verifica e CI

[Verifica locale](finale/verifica.log): qualità/tornei PASS; partite0, riservate alla sola CI finale. Cinque confronti screenshot bloccanti FAIL, tutti ispezionati: menu4,78%, scatto0,74%, azione56,60%, iPhone piccolo34,43%, grande35,26%. Menu/scatto hanno gli stessi scarti storici; l’azione inquadra una fase diversa, mentre nei telefoni cambiano anche contorno e disposizioni. [Confronti](../../immagini/v096/confronti-finali.jpg). Riferimenti/tolleranze invariati. La CI usa gli avvisi non bloccanti già presenti su main; non scambiare quel comportamento per cinque confronti identici.

Prima CI104e: [run46375752225](https://github.com/alessandrofarre1-wq/pallanuoto-3d/actions/runs/46375752225),66comandi PASS poi fixture boa FAIL. La fixture disegnava con un difensore e aggiungeva l’altro dopo: ora si prepara tutta la scena prima del primo disegno.40frame e assert conservati,48scene boa PASS. CI completa dell’estensione:91comandi npm e sei gare standard per run, **esito sull’ultimo SHA nella PR79**. Nessun merge/deploy.

Restano da Ale: naturalezza dell’insieme nelle sue partite, resa sui replay e FPS del dispositivo. Nessuna nuova prova del volto, nessuna promessa di qualità professionale già raggiunta.


Aggiornamento CI88a55c7:57comandi PASS, poi la vecchia fixture uomo-in-piu chiamava lo schema con palla già all’Ungheria (diagnosi locale confermata). Corretto solo il test: seme del gioco in window.__rnd separato dagli UUID Three e scena a possesso fermo mantenuta per frame, come uomo-v092; niente callback/replay/rigore precedente. Tutti gli assert/soglie conservati; prova uomo completa locale PASS. Produzione invariata rispetto88a55c7; nessuna nuova simulazione locale. La CI completa viene ripetuta dopo la correzione della fixture, con le sei gare previste dal workflow in ogni run; non sono una nuova taratura. Esito dell’ultimo SHA nella PR79.
