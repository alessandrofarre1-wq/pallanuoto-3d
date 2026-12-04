# v1.01 — primo incremento della telecronaca dinamica italiana

Ale chiede una telecronaca specifica della pallanuoto, con due personalità, memoria della partita, fatti verificati e dialogo naturale, preferibilmente offline su iPhone. Questo incremento consegna audit, mapping, prototipo integrato, piccoli campioni vocali e test; non dichiara già raggiunta la resa premium o completata la produzione delle voci.

Base main `3cb4bee5756e22d72863e87ed51a82cffbe390b2` (v1.00/PR83), ramo `codex/v101-telecronaca-dinamica`, versione package **1.1.0**, etichetta **v1.01**. Il lavoro preserva le successive modifiche di Claude a esultanza, tre riprese e dintorni. Nessun merge o deploy eseguito.

## Cosa cambia

- **Audit completo.** I 174 eventi del database sono mappati a dati reali, trigger, guardie, variabili e falsi positivi: 18 supported, 79 derived, 61 instrumentation, 16 unavailable. La classificazione fotografa la base e non significa che tutti siano attivi. Audio, cronometri, statistiche, replay e competizioni hanno audit separato.
- **Originale conservato.** JSON v0.15 di 798 frasi e 15 fonti preservato byte per byte, SHA-256 `bdf4519542bde9bbb6a0d415e74db9323c7855a238e2d27728a66fcf3f7944f3`. Audit assistito: 73 allow, 666 guarded, 59 disabled; 427 fatti dichiarati, binding per frase e dati sconosciuti falsi. Non è revisione umana né verifica del tono delle registrazioni originali.
- **Espansione curata.** 213 frasi originali, 149 A e 64 B, su 35 eventi; inventario totale 1.011, non 1.011 clip. Con 21 qualificanti nuovi il catalogo riconosce 448 nomi di fatti. La selezione richiede sempre tutte le guardie e variabili, anche per `allow`.
- **Motore osservativo modulare.** Adapter, snapshot, regia, memoria, selettore, scheduler e audio. Tre segnali dopo lancio del passaggio, rilascio del tiro e ricezione; il caso e le decisioni del gioco restano invariati. Il getter `replay.osservaReplay()` legge senza pulire o interrompere una sessione, evitando effetti collaterali dell’osservazione. Timer indipendente dal rendering a 250 ms.
- **Tempi e dialogo.** Priorità, coda/scadenza, cooldown per frase e famiglia, pause dalla fine effettiva del file, interruzione per gol/sanzioni urgenti e contesto obsoleto, compresi punteggio e tentativi della serie dei rigori finali. A chiama l’azione; B risponde solo su una catena già commentata in pausa regolamentare/replay, anche con ID dell’evento diverso. Il 70/30 è una preferenza morbida. Una respinta non diventa subito «tiro sbagliato», `Muro!` non diventa parata del portiere, il replay non conta una nuova rete.
- **Prova isolata.** `?telecronaca=1` oppure build `VITE_TELECRONACA=1`, poi Opzioni → attivazione, volume e frequenza. Di base spenta. `debugTelecronaca=1` aggiunge diagnosi nel menu, senza affollare il campo. Flag spento: nessuna istanza, timer, osservatore o download vocale; i piccoli helper importati dal gioco sono inerti.
- **Audio locale ristretto.** Quattro enunciati interi: gol, parata, time out e risposta B nel replay. Ricerca per testo risolto e voce esatti, precaricamento esplicito, cache decodificata limitata a 24 MiB. Niente TTS o composizione di frammenti durante la partita; file mancante significa silenzio diagnosticabile. Volume voce separato, attenuazione dei soli effetti decorativi; fischio e bip restano intelligibili.

File principali: `src/telecronaca/`, tre hook in `tiri.js`/`regole.js`, ingresso in `main.js`, lettura replay e mixer in `audio.js`; sorgente in `dati-sorgente/telecronaca/`, clip e demo in `public/audio/telecronaca/v101/`, compilatore/audit in `strumenti/`, cinque suite `tests/telecronaca-*.mjs`, package/CI e documentazione. Nessun asset del pallanuotista, pose, AI, regola, controllo o materiale grafico modificato.

## Demo: cosa si può ascoltare

Due coppie vocali create da descrizione con Qwen Voice Design, sullo stesso copione inventato Italia–Ungheria: **72,288 s** e **73,104 s**, nove turni per coppia. Originali, ricette, tempi, ASR e hash sono conservati. La segmentazione usa parole/tempi ASR e finestre misurate fra i turni, non tagli immaginati dalle sole durate. I file dimostrativi con nomi e risultati fissi sono separati dal manifest di partita.

Non c’è approvazione umana della naturalezza o del timbro. La pronuncia di «Nagy» non è certificata; Qwen non fornisce qui un ID vocale persistente, quindi la riproducibilità fra richieste resta da validare. Non sono voci clonate. I piccoli campioni complessivi comprendono otto generazioni TTS e quattro ASR, stima aritmetica circa **0,177 USD**, non fattura o conferma di addebito. Nessuna produzione massiva autorizzata o avviata. [Demo e limiti](../telecronaca/demo.md).

## Misure della build e del prototipo

| Misura | Base v1.00 | Incremento v1.01 | Perimetro |
| --- | ---: | ---: | --- |
| Directory `dist` | 37.107.756 B | 39.907.497 B | +2.799.741 B, compresi demo e piccoli asset audio. |
| JS iniziale | 6.344.029 B | 6.353.316 B | +9.287 B; catalogo/engine vengono caricati alla successiva attivazione. |
| JS iniziale gzip livello9 | 2.423.881 B | 2.427.516 B | +3.635 B. |
| CSS iniziale | 94.326 B | 95.184 B | +858 B. |
| Quattro MP3 di partita | assenti | 106.356 B | Esclude gli audio dimostrativi. |
| Cache audio decodificata | assente | 2.185.528 B | Quattro clip precaricate nel browser della prova, tetto 25.165.824 B. |
| GPU, stessa scena iPhone simulata | 67 draw / 148.999 tri | 67 draw / 148.999 tri | Nessun nuovo oggetto grafico della telecronaca; non misura tutte le scene o FPS fisici. |
| Sequenza controllata | 30 s, 417 chiamate RNG | identica | Tutti i 14 giocatori, palla e statistiche confrontati; nessuna differenza flag spento/acceso. |

Il bundle differito del catalogo è circa 353 KB; il JSON sorgente derivato non è il peso del JS compilato. Nel microbenchmark Node con 150 eventi del catalogo completo il p95 delle misure di chiusura varia con p95 finale **0,223 ms** per evento (massimo2,013ms). Sono misure isolate e soggette al runtime, non FPS o consumo sul telefono. Le suite misurano il massimo e mantengono limiti di coda, cronologia e cache; la memoria totale e la fluidità di un iPhone fisico restano da provare.

## Verifiche per fase

| Verifica | Esito reale al momento della preparazione del rapporto |
| --- | --- |
| Catalogo riproducibile, originale, mapping e binding | **PASS**, 16 gruppi dati. |
| Core: sovrapposizioni, gol, callback tardive, TTL, fatti/variabili, cooldown, contesto, pause, fine, asset mancanti e quota voci | **PASS**, 24 gruppi. |
| Audio: cache, URL locali, budget, abort, errori, mixer, clip intere e manifest/hash | **PASS**, 18 casi mock. |
| Adapter: snapshot, passaggi, identità, gol/respinte, rigori e transizioni | **PASS**, 14 scenari e isolamento osservatori. |
| Integrazione browser | **PASS**, 30 s accoppiati identici, quattro clip precaricate, gol A → replay B, stop in pausa, on/off e riproduzione dopo blocco rete. |
| `npm run prove`, 99 passi locali | **97 PASS / 2 FAIL** nel giro generale; i due controlli chiusi nel giro finale mirato **8 PASS / 0 FAIL**, con log distinti. |
| `npm run verifica -- --partite=0` e ispezione confronti | **FAIL verso i riferimenti, identico su main**: 4,78/0,59/1,33/1,69/1,35%. Ispezione e confronto diretto main→PR senza regressione: tre scene identiche, una con massimo1/255 per canale, menu solo etichetta versione. Riferimenti conservati; sei partite standard solo in CI. |
| `npm run aspetto -- --no-build --solo-foto` | **PASS**, sei viste; massimo149.139triangoli. Partita/gambe già PASS nella suite generale: 0/7.117, 0/5.500, 0/1.341 fuori acqua. |
| CI completa sull’ultimo SHA | Da eseguire sul commit pubblicato: esito e link nella PR. Nessun merge/deploy. |

Il primo tentativo della nuova fixture replay non forzava la registrazione dell’archivio: corretto l’harness perché osservasse un vero replay. Non sono state allentate le condizioni del gioco o le verifiche di priorità. Le altre suite e i riferimenti di immagini preesistenti restano separati da questa correzione.

## Decisioni superate e non fatto

La sola cronaca testuale e i quattro effetti sintetici diventano affiancabili da una telecronaca sonora sperimentale; la cronaca UI preesistente continua a funzionare. Non basta associare una categoria a una clip: esito, identità, contesto e pertinenza vengono controllati prima della selezione. Nessuna precedente decisione di gameplay è sostituita per attivare battute.

Restano circa 1.289 testi verso l’obiettivo 2.300, la produzione audio completa, pronunce e voci finali, dialoghi tattici più ricchi, episodi unici di superiorità, digiuni e statistiche mancanti, Competition Context, qualifica/titoli/precedenti, sessioni lunghe e misure iPhone reali. Nessun service worker o promessa di offline al primo accesso dell’intera applicazione; le clip già precaricate suonano senza rete. Nessuna nuova musica o folla sonora. [Architettura](../telecronaca/architettura.md), [backlog per le nove fasi](../telecronaca/backlog.md), [indice completo](../telecronaca/README.md).

Log, fasi e confronto diretto della base: [verifiche v1.01](../verifiche/v101/README.md). Le guardie finali includono fine del tiro anche a possesso invariato e selezione soltanto nel timer, separata dai callback del gioco. La diagnosi conserva testo pronunciato, priorità e contesto anche dopo la pausa.

### Correzione della pipeline della PR84

La prima CI `47219566440` fallisce nell'avvio dell'integrazione: il checkout pulito non conteneva `dist`, perché le prove precedenti usano il server dei sorgenti. Aggiunta build esplicita prima di `--no-build` e diagnosi immediata se manca `dist/index.html`; nessun cambio al runtime. Verifica negativa senza build e nuova integrazione locale PASS prima del push correttivo. Il workflow aggiornato enumera100passi; il campione generale99passi sopra resta quello realmente eseguito. Esito della CI corretta nella PR, senza merge/deploy.
