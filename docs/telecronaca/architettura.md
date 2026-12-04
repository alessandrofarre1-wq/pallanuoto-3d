## Aggiornamento v1.04

Il [rapporto corrente](../versioni/v104-telecronaca-continua.md) supera i default runtime descritti sotto: 58 clip, cooldown distinti, famiglia passaggi a 5 s, B consentita dopo A su passaggi reali anche in finestre live tranquille verificate. In diretta un tiro interrompe B; in replay resta valido il comportamento precedente. Solo l'analisi generale di un passaggio usa una finestra di 6,5 s, senza prolungare il TTL dei tiri. Integrazione e dati originali restano osservativi; `main.js` fornisce soltanto la semilunghezza campo al contesto.

# Telecronaca dinamica — architettura del primo incremento v1.01

Il prototipo introduce una regia editoriale osservativa e un piccolo pacchetto audio locale. La qualità premium resta l’obiettivo: questo incremento verifica contratti, tempi e integrazione, senza dichiarare già raggiunte naturalezza vocale, copertura tattica o varietà definitiva.

## Confini e dati

Il gioco resta JavaScript/Three.js/Vite. Il sistema non decide passaggi, tiri, sanzioni o risultati. Non cambia fisica, AI degli atleti, camera, controlli o velocità. Tre punti emettono segnali dopo operazioni già avvenute: lancio di passaggio (`launch`), rilascio del tiro (`doShoot`) e ricezione (`giveBall`). Senza osservatori i segnali non allocano payload, non conservano eventi e non consumano il caso della partita. `cronaca.ascoltatori` fornisce gli annunci ufficiali esistenti. Il nuovo getter `replay.osservaReplay()` legge la sessione senza eseguire la pulizia che può fare il getter usato dalla regia.

L’originale [v0.15](../../dati-sorgente/telecronaca/waterpolo7_telecronaca_v015.json) conserva tutti i byte: SHA-256 `bdf4519542bde9bbb6a0d415e74db9323c7855a238e2d27728a66fcf3f7944f3`, 798 frasi, 174 eventi, 574 interventi A e 224 B. Audit e criteri stanno in file separati. La matrice fotografa la base v1.00: **18 supported, 79 derived, 61 instrumentation, 16 unavailable**; queste classi descrivono fattibilità e lacune, non 174 eventi già attivi.

L’incremento editoriale aggiunge **213 frasi**, 149 A e 64 B, su 35 eventi. Il catalogo deterministico contiene quindi **1.011 frasi**: 174 allow, 778 guarded e 59 disabled. `allow` continua a richiedere i fatti e le variabili dichiarati. Le 427 guardie dell’originale e i 21 fatti qualificanti dell’espansione formano 448 nomi noti; un fatto assente non viene dedotto dal testo. Il catalogo mantiene anche le frasi disabilitate per tracciabilità, ma il selettore le esclude.

## Moduli e responsabilità

| Componente logico | Implementazione | Stato del primo incremento |
| --- | --- | --- |
| Event Adapter | `segnali.js`, `adapter.js` | Traduce segnali e annunci confermati; isola le eccezioni degli osservatori. |
| Match Context | `contesto.js` | Snapshot immutabili di punteggio, tempi, possesso, atleti, statistiche, replay e rigori finali. |
| Commentary Director | `regia.js`, `engine.js` | Priorità, pertinenza, scelta A/seguito B, filtro del contesto superato. |
| Narrative Memory | `memoria.js` e storico osservato nell’adapter | Storia delle battute, cooldown, parziali/massimo vantaggio solo con cronologia completa. |
| Phrase Selector | `selettore.js` | Evento, fatti congiunti, ruoli e variabili risolti, famiglia semantica, variazione con caso privato. |
| Scheduler | `scheduler.js` | Una sola voce, callback protette da token, interruzione, stop e gestione degli errori. |
| Audio Engine | `audio.js` | Clip intere esatte, precaricamento esplicito, cache limitata, volume e fallback silenzioso. |
| Competition Context | Non integrato | Tornei e salvataggi sono stati auditati; qualificazioni, medaglie, titoli e precedenti restano esclusi. |

`avvio.js` collega questi componenti al menu e a un timer separato da **250 ms**. Gli eventi nativi catturano subito i fatti e possono interrompere una voce urgente; con `autoPump:false` selezione e avvio avvengono soltanto nel timer, che aggiorna contesto, transizioni e coda. Non dipende dal numero di fotogrammi e non aggiunge una fase al ciclo fisico. Il flag disattivato non crea motore, osservatori, timer o download delle voci; i piccoli helper osservativi importati dal gioco restano inerti.

## Contratti e correttezza

Un evento canonico contiene `id`, `type`, `alternativeTypes`, `time` e `ttl` in millisecondi, `chainId`, priorità, snapshot del contesto, variabili, ruoli e fatti espliciti. La stessa rete può avere un tipo specifico, per esempio `equalizer`, e `goal` come alternativa editoriale: non genera più chiamate del gol. `chainId` collega rilascio, esito e replay.

L’identità sportiva usa codice nazionale e `scheda.id`; il corpo grafico riutilizzato nei cambi non identifica il giocatore. I nomi al rilascio sono congelati, così un sostituto non eredita il gol del tiratore uscente. I binding per frase distinguono tiratore e portiere: in `save_466`/`save_700`, `{player}` è il tiratore; in altre parate è il portiere. Non esiste un binding universale di `{player}`.

Il prototipo osserva rilascio e ricezione effettiva dei passaggi; non commenta ogni lancio come passaggio riuscito. `Muro!` non diventa una parata del portiere. Una respinta resta sospesa e viene annullata su gol; un palo descrive il contatto, senza anticipare che la palla resterà fuori. Il conto alla rovescia deriva dal tempo di possesso effettivo. Il risultato finale aspetta la conclusione della serie di rigori e dell’eventuale replay. Un replay non produce una nuova rete. Durante i rigori finali, un nuovo punteggio della serie o un nuovo tentativo risolto rende obsoleta la frase precedente, anche quando il risultato dei tempi regolamentari resta invariato.

Parziali, massimo vantaggio e traguardi personali non vengono attribuiti a una cronologia incompleta. Le statistiche individuali mancanti non vengono inventate: non sono attivi assist individuali, serie di parate del singolo, percentuali di superiorità basate su opportunità non censite, meriti biomeccanici o letture tattiche dedotte dal solo preset. Gli eventi riconosciuti e i fatti emessi sono verificabili in `adapter.js`; il mapping conserva anche quelli rinviati.

## Tempi, dialogo e memoria

Le priorità principali sono gol 100, rigore assegnato 85, espulsione 75, parata 60, tiro 40 e passaggio 10. Un gol interrompe una voce meno prioritaria, comprese le analisi B, e scarta tiro/passaggi o analisi superati. Rigore ed espulsione urgenti possono interrompere una B meno prioritaria e superano anche l’analisi ancora in coda; una normale chiamata di tiro attende. L’analisi di una rete non eredita la priorità 100 della chiamata del gol. Un tiro in coda diventa obsoleto anche dopo una presa o un nuovo lancio a possesso invariato. Una frase non ancora iniziata scade al TTL; una già iniziata può finire, salvo nuovo contesto incompatibile, pausa, menu o interruzione urgente. In questo modo il TTL non tronca una parola per il solo trascorrere del tempo.

Il cooldown predefinito è 120 s per frase e 10 s per famiglia. Coda, memoria e debug hanno limiti massimi di 24, 256 e 128 record. Frequenza e silenzi cambiano con l’impostazione Discreta/Normale/Vivace; il silenzio decorre dalla fine effettiva della clip, non dall’inizio. I gol urgenti possono superare il limite ordinario di frequenza.

A chiama il fatto. B interviene soltanto in una finestra di pausa regolamentare/replay, collegata a una precedente chiamata A della stessa azione. Può rispondere anche all’evento `replay`, con un nuovo ID ma la medesima catena. Il rapporto 70/30 è una preferenza morbida: non giustifica analisi scollegate o audio inesistenti. La pausa tecnica del giocatore sospende e svuota il sistema; non va confusa con una pausa regolamentare utile al commento. Ripresa e reset non recuperano vecchi tiri dalla coda.

## Audio, iPhone e modalità degradata

Il manifest corrente contiene **quattro clip sperimentali intere**: gol, parata, time out e introduzione al replay B. La ricerca usa il testo già risolto e la voce esatta; il nome della clip da solo non basta. Non vengono concatenate parole, nomi, numeri o frammenti di cognome. Le frasi senza clip compatibile restano silenziose e producono un motivo diagnostico.

`prepare()` è l’unico percorso di download e decodifica; il gioco richiama l’unlock di Web Audio nel gesto umano, prima degli `await`. I file sono locali al pacchetto. `play()` non scarica e non contatta servizi AI. La cache decodificata ha un tetto di 24 MiB; URL estranei, timeout, abort, errori di decodifica e contesto sospeso non devono fermare il gioco. Un solo contesto Web Audio è condiviso con gli effetti esistenti. Le voci hanno volume autonomo; solo gli effetti decorativi possono attenuarsi temporaneamente, mentre fischio e segnali del tempo restano leggibili.

Questo non introduce un service worker e non promette il funzionamento offline dell’intera applicazione al primo accesso. Dopo il caricamento delle clip, la loro riproduzione non richiede rete; un futuro pacchetto installabile dovrà includere anche il resto del gioco.

Le due demo da **72,288 s e 73,104 s** confrontano coppie vocali su un copione inventato. Non sono cronaca di un incontro del motore e non entrano nel manifest degli eventi. Segmentazione ASR e controlli tecnici sono documentati in [demo.md](demo.md); naturalezza, emozione e pronuncia di «Nagy» attendono l’ascolto di Ale. Qwen Voice Design non fornisce qui un ID vocale persistente: la stabilità fra migliaia di generazioni non è certificata.

## Uso e verifica

Dalla v1.03 il pannello è disponibile nell’URL normale e la voce si attiva separatamente in **Opzioni**. Senza preferenza salvata resta spenta: nessun motore, osservatore di partita, timer o download vocale. Volume e frequenza sono salvati localmente; Safari senza storage conserva le preferenze solo nella sessione. I flag tecnici `?telecronaca=0` e `VITE_TELECRONACA=0` disabilitano anche pannello/controller, ciascuno prevalendo su un1 e sulla preferenza salvata. `?debugTelecronaca=1` aggiunge la diagnosi nel menu, senza pannelli nel campo: contesto, evento, priorità, scelta/scarto, code, errori, cache e tempi del timer. L’API di verifica è `window.__pallanuoto.telecronaca`.

Sono presenti suite isolate per core, dati, audio e adapter, più confronto browser flag spento/acceso e sequenze reali. I 24 gruppi core e 16 dati sono PASS; gli esiti completi della build, della suite browser e della CI vanno letti nel rapporto della versione, non dedotti da questa architettura. Il microbenchmark Node registra p50/p95/massimo su 150 eventi del catalogo completo: il p95 osservato è variato fra circa 0,33 e 0,43 ms, con picchi influenzati dal runtime. Non misura frame rate o memoria di un iPhone fisico.
