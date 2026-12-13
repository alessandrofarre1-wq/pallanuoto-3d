## Incremento v1.23 — repertorio registrato e integrato

Completata la produzione di1.910nuovefrasi: **2.300 registrazioni e477nomi**,47eventi,159nuovigruppi. VoceA1610/B690. Cataloghi v123, nomi v121 immutati; [produzione](generazione-v123.json) e [verifiche](../verifiche/v123/README.md). Le quantità delle sezioni seguenti sono storiche. Il piano autorizzato rimane congelato, separato dagli asset reali.

Regia e archivio implementati: gol distinti oltre il cooldown di famiglia, argomenti variati, gesto tecnico preferito nel replay e una sola analisi entro la finestra effettiva; 14nuovieventi osservativi. Cache disco128MiB, RAM12/24MiB, duegiri offline di2777MP3 e integrazione2328clip PASS. Nessuna modifica alla partita per provocare battute. L’esito CI dell’ultimoSHA è nella PR, non dedotto dai test locali.

Da verificare con Ale: ascolto prolungato, equilibrio emozionale e pronunce native/iPhone. Restano da strumentare alcuni contesti tattici, statistiche e competizioni dei174temi storici; non inventare fatti per riempire il repertorio. Altre produzioni massive richiedono un nuovo consenso. Demo dedicata:23nuoveclip in circa81s, scena dimostrativa scritta.

## Incremento v1.22 — implementato nel ramo

300 nuove clip autorizzate e importate: **390 frasi registrate**, 477 nomi riusati, 80 nuovi gruppi di alternative e tutti i 33 tipi oggi emessi coperti direttamente. Cache rotante entro 24 MiB PCM / 12 MiB compressi; candidato fermo durante warm, nessuna rete da play. Lint/build/mirate e browser PASS, esito CI sull’ultimo commit nella PR. [Rapporto](../versioni/v122-telecronaca-repertorio.md), [verifiche per fase](../verifiche/v122/README.md).

Archivio editoriale più catalogo attivo: **1.389 testi distinti**, ancora 911 verso circa 2.300. Non equivalgono a 1.389 registrazioni; nomi separati. Restano ascolto esteso, pronunce native/iPhone e collegamenti osservativi per tattica, competizioni e altri temi dei 174. Nuove produzioni richiedono consenso specifico; non alterare gameplay per provocare battute. Le sezioni sotto sono storiche.

## Incremento v1.21 — completato nel ramo

Lotto di 509 clip esplicitamente autorizzato l'11/12: 32 nuove frasi e 477 nomi per 482 identità, oltre ai 58 audio conservati; 90 frasi e 477 chiamate totali. Regia varia con casualità privata, cognomi da identità congelate e replay tecnico da dati reali; Salta e fine replay fermano anche Orus. Il browser verifica 118 clip, cognomi e Orus, riproduzione offline e cambio rosa: 15.030.720 byte entro 24 MiB, 14 corpi e caso della partita invariati. [Rapporto e limiti](../versioni/v121-telecronaca-contesto.md). Restano pronunce native, ascolto esteso, iPhone, copertura narrativa/statistica/competizioni e ulteriore espansione secondo approvazioni specifiche; il progetto completo da 2.300 testi resta aperto. Le sezioni sotto descrivono le fasi precedenti.

## Incremento v1.04 completato nel candidato

[Rapporto](../versioni/v105-telecronaca-continua.md): 58 registrazioni locali, passaggi/tiri/legni/scatto e ulteriori sanzioni; frequenza e finestre B riviste. Confronto della regia su 120 s CPU: 5 → 23 chiamate. Integrazione/offline e guardie PASS; suite completa e CI finale nella PR. Nessuna produzione massiva. Restano ascolto esteso, iPhone fisico, nomi/statistiche/competizioni, espansione editoriale/audio successiva. Le quantità dei pacchetti precedenti sotto sono storiche.

# Telecronaca — backlog verificabile

Il primo incremento consegna infrastruttura osservativa, dati auditati e un campione audio ristretto. I prossimi passi dipendono da prove concrete e approvazione delle voci, senza modificare il gameplay per provocare battute.

| Fase richiesta | Stato v1.01 | Criterio del prossimo incremento |
| --- | --- | --- |
| 1. Audit repository | Completato sulla base v1.00 | Mantenere mapping e lacune allineati quando il motore aggiunge fatti. 174 eventi: 18 supported, 79 derived, 61 instrumentation, 16 unavailable. |
| 2. Audit ed espansione | 798 originali conservati; 213 aggiunte curate v1.01 e 14 brevi aggiunte v1.02 | Inventario distinto 1.025; circa **1.275** ulteriori frasi verso 2.300. Espandere prima gli eventi frequenti già osservabili; 30–50/20–30/10–20/5–10 varianti sono obiettivi editoriali, non quote da riempire con sinonimi. |
| 3. Due personalità | Voci e ruoli scelti da Ale il 4 dicembre: Algieba cronista A, Orus tecnico B; 70/30 morbido | [Opzione A approvata](voci-scelte.md). Verificare pronunce, stabilità e intensità su più eventi, senza riaprire la selezione delle voci. Nessuna voce reale clonata. |
| 4. Motore modulare | Adapter, contesto, regia, memoria, selettore, scheduler e audio integrati dietro flag | Ampliare il sottoinsieme confermato; Competition Context ancora escluso. |
| 5. Intelligenza narrativa | Fatti elementari, alcuni esiti/punteggi derivati e continuità A→B | Episodi di superiorità, digiuni, statistiche sufficientemente campionate, letture tattiche confermate e contesto torneo. Non dedurre il merito dal preset. |
| 6. Tempi | Priorità, scadenze, interruzioni, cooldown, silenzi e pause | Valutare all’ascolto sequenze di partite reali lunghe: equilibrio silenzio/ritmo, ritorno da replay e diversità semantica. |
| 7. Audio | 26 clip locali Gemini Algieba/Orus; vecchio pacchetto Qwen archiviato, importer locale atomico | Verificare stabilità, condizioni d’uso e pronunce su più eventi. Stimare dimensioni/costi prima di chiedere approvazione della produzione estesa. |
| 8. Demo e prototipo | Pagina di ascolto delle 26 nuove registrazioni; debug e opzioni; gol→replay e tre eventi nativi offline verificati | Demo narrativa lunga ricavata da eventi reali; ascolto esteso, CPU/fluidità su iPhone fisico. Le vecchie demo lunghe sono archivio della selezione precedente. |
| 9. Validazione | Suite automatiche core/dati/audio/adapter/browser predisposte | CI verde sull’ultimo SHA e valutazione d’ascolto di Ale; prove di sessione lunga e offline del pacchetto distribuito. |

## Ordine consigliato

1. **Ascoltare il piccolo pacchetto delle voci scelte e verificare le pronunce.** Algieba cronista, Orus tecnico ([campione e decisione](voci-scelte.md)): 26 nuove registrazioni sostituiscono le quattro Qwen nel runtime. Le vecchie coppie sono archivio. «Nagy» non è certificato dall’ASR; le nuove clip non pronunciano nomi. Prima di introdurli verificare anche i cognomi delle 24 nazionali: l’inventario attuale non ha metadati fonetici. Conservare trascrizioni e parametri; non sostituire cognomi con frammenti incollati.
2. **Ampliare il pacchetto degli eventi frequenti dopo valutazione.** Oggi 26 clip su 10 tipi di evento, incluse quattro chiamate A di gol (due generiche e due contestuali), tre parate e due falli ordinari. Restano tra gli altri secondo/terzo personale, parità dopo i regolamentari e serie dei rigori finali, tiri senza esito, passaggi e statistiche/nomi dinamici. Non riempire le lacune con una frase non pertinente: 1.025 testi non equivalgono a 1.025 clip.
3. **Completare la strumentazione tattica osservativa.** Ricezione al centro, entrata e sua conseguenza, cambio di marcatura, blocco e liberazione richiedono identità e sequenze reali. Separare tentativo, ricezione, tiro ed esito; rifiutare i racconti non dimostrati. La fisica e le decisioni AI restano indipendenti.
4. **Censire opportunità e statistiche mancanti.** Un episodio unico di superiorità deve avere inizio/fine/esito prima di calcolare percentuali o serie fallite: il numero di espulsioni non è un denominatore equivalente. Assist, parate individuali e digiuni richiedono una storia affidabile; riattivare a metà gara non deve crearne una fittizia.
5. **Aggiungere Competition Context in sola lettura.** Collegare la partita al tabellone reale e a risultati consolidati per distinguere qualificazione, finale, bronzo e titolo. Non usare la bacheca locale come archivio storico reale. Andata/ritorno, VAR e carriera «ex» restano non disponibili finché non esistono nel gioco.
6. **Misurare e ascoltare sessioni lunghe.** Ripetizioni per frase e famiglia, distribuzione A/B, numero di battute al minuto, interruzioni e scarti, cache, CPU, peso del pacchetto, ritorno da background e fluidità iPhone. Nessuna deroga ai limiti grafici di Ale.

## Decisioni e parti escluse

- Non è attiva una rete generativa che inventa testo durante la partita. La regia sceglie testi verificati su fatti espliciti.
- Nessuna chiamata obbligatoria a TTS/AI durante la partita; nessuna chiave nel repository o nel client.
- Le generazioni svolte sono campioni di confronto, non approvazione della produzione massiva. Quest’ultima richiede il consenso di Ale su voce, costo e dimensioni.
- Nomi e numeri dinamici richiederanno varianti di enunciati interi o un’altra soluzione da validare. TTS nativo opzionale e concatenazione di frammenti non sono implementati; la seconda non è la strategia scelta.
- Il fallback corrente è il silenzio con diagnosi. Non usa una voce diversa o online di nascosto.
- Non sono stati aggiunti service worker, musica o rumore di pubblico inesistenti al sistema audio. La completa installazione offline resta un lavoro distinto.
- Nessun refactoring generale di gioco, nuove meccaniche arcade, nuove competizioni, modifica delle regole o della frequenza di rendering.
