# v1.24 — perché il repertorio non sembrava una telecronaca

Base: main95fe952, PR106/v1.23. La richiesta di Ale riguarda il risultato in partita, non il numero di file. Nessuna nuova produzione TTS; cataloghi originali e2777MP3 conservati.

## Diagnosi verificata sul campione v1.23

Cattura reale di120s con AudioContext e RAF nativi, senza forzare gol; renderer GPU escluso, corpi/replay ancora preparati. Le conclusioni sotto derivano da eventi, testi effettivamente avviati e tempi; non sono una certificazione dell'espressività delle voci.

| Difetto | Evidenza | Causa e correzione |
|---|---|---|
| Il racconto segue gli scambi, perde le conclusioni |23/36interventi sui passaggi, zero chiamate su3tiri| Passaggi nominali/generici avevano cadenze separate. Budget comune, priorità reale del tiro, chiamata breve pronta e risveglio fuori dal callback fisico. |
| Il fatto decisivo arriva tardi | Espulsione93,49s, voce95,83s:2,34s dopo | A finiva il passaggio e attendeva il silenzio ordinario. La ricezione cede il posto all'evento urgente senza pausa artificiale. |
| Un nome sostituisce un esito | Parata annunciata soltanto con «Nicosia.» | Nomi e frasi erano alternative casuali anche sulle parate. L'esito deve restare comprensibile; nomi ancora su ricezione/tiro con pausa globale. |
| Sinonimi senza varietà narrativa | «La costruzione continua con un passaggio ricevuto»; «Il possesso conta un altro passaggio» | Correttezza fattuale non equivale a scrittura sportiva. Curazione esplicita per ID, conservando testi/audio storici. |
| Il tecnico aggiunge poco | Due replay: destra/sinistra che dà «l'ultima direzione» | Il bonus a qualsiasi fatto shot.* premiava la mano. Preferenze su meccanismi/fatti utili e temi distinti, solo se confermati dalla stessa azione. |

Le due reti del campione erano in superiorità numerica: questo fatto era disponibile ma perdeva contro la mano. Non erano documentati rimbalzi, contatti decisivi o portiere fuori posizione: non si possono aggiungere quelle spiegazioni.

## Implementazione

- `editoriale.js` e `dati/curazione-v124.js`: selezione separata dai cataloghi congelati, con fascia, valore, argomento e motivo per ID. Le frasi archiviate non vengono cancellate o riscritte; un metadato editoriale non abilita un fatto mancante.
- `selettore/memoria/argomenti`: nome globale12s; passaggio ordinario almeno6,5s, spaziale utile almeno3,5s dall'ultimo passaggio pronunciato. Perimetro e circolazione non diventano automaticamente azioni significative. Nomi corretti anche su cambi lato/lanci (quota morbida60%), centro/scarico prioritari. Esiti prima del solo cognome; scelta fra eventi principali/alternativi osservati e analisi senza bonus alla mano.
- `engine/regia/avvio`: un evento urgente interrompe la descrizione ordinaria; il controller viene risvegliato con un timer separato su evento/decodifica, mantenendo il controllo periodico250ms. Per il solo rilascio si preferisce una clip locale pronta e breve quando esiste. Per gli altri eventi resta fermo il candidato durante warm. Non si prolunga il TTL e non si recupera un tiro dopo l'esito. La coda di una chiamata breve di tiro può concludersi entro220ms dal gol, senza tagliare la sillaba; il gol parte subito dopo. Un fallo ordinario scade dopo1,2s; il replay cede il microfono all'analisi invece di accodare annunci ordinari.
- Audio, cache, limiti, fisica, RNG, IA, comandi e grafica del gioco restano invariati. Nessun servizio AI o download da play/warm.

## Come valutare la correzione

Il test di flusso confronta due regie sullo stesso calendario di eventi con durate MP3 reali: è una riproduzione controllata, non una seconda partita o un ascolto umano. La nuova cattura live verifica che gli eventi utili emergano davvero con la cache e l'uscita audio. Numeri finali e limiti in [verifiche v124](../verifiche/v124/README.md).

La prima cattura v124 ha inoltre esposto passaggi ancora prolissi, pochi nomi e un massimo vantaggio tecnico sull’1–0:22varianti brevi valorizzate,4formulazioni archiviate, quota nominale anche su lancio/cambio lato e minimo2reti per quel commento. I tre temi duplicati semplici (massimo/ritardo/rigore) sono stati uniformati.

La frase dell'audit v123 «eliminate formulazioni burocratiche» era troppo ampia: quelle frasi erano rimaste e venivano pronunciate. Questo incremento distingue copertura e correttezza semantica da qualità editoriale, sincronizzazione e qualità acustica. Una banca più grande non certifica nessuna delle ultime tre.
