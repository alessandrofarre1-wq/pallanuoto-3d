# v1.02 — Algieba e Orus, registrazioni locali e varianti

## Richiesta e perimetro

Ale ha scelto l’opzione A: Algieba cronista principale, Orus commentatore tecnico. Chiede di sviluppare una telecronaca con registrazioni pregenerate, associate agli eventi con variabilità e senza chiamate AI durante il gioco. Ha chiesto chiarimenti sul costo: riguarda il servizio usato per creare i file, non la riproduzione delle partite. La produzione estesa a pagamento resta soggetta ad approvazione separata.

Base `2460c107d2b04ba1c399ec62b2df75840da0130a` (main v1.01, PR84), branch `codex/v102-telecronaca-voci-varianti`, package `1.2.0`. Main riallineato prima delle modifiche; la CI del merge PR84 `47280829522` è effettivamente conclusa con successo. Documenti e campione della scelta vocale già presenti nel workspace sono stati preservati.

## Implementazione

- 26 nuove registrazioni intere: **19 Algieba / 7 Orus**. Dieci tipi di evento: gol, parata confermata, fallo ordinario, controfallo, espulsione semplice, rigore assegnato, timeout, replay, fine periodo, fine partita.
- Gol: due chiamate A generiche e due contestuali (pareggio/vantaggio), con guardie sul punteggio realmente osservato. Tre parate, due falli ordinari, due controfalli, due espulsioni e due rigori; risposte B soltanto in finestre consentite e nella stessa catena narrativa. Non vengono inventati nomi, statistiche o meriti tattici.
- `avvio.js` carica soltanto il sidecar delle frasi registrate e il nuovo manifest, dietro il flag esistente. Filtra l’abbinamento esatto ID/voce/testo e conserva modalità/guardie del selettore. Il catalogo editoriale v1.01 rimane intatto; le sue frasi senza registrazione non entrano nel pool runtime.
- La regia mantiene priorità, interruzione per gol, scadenze, memoria, cooldown di 120 secondi per frase e 10 secondi per famiglia e una sola voce attiva. Le quote A/B sono morbide: 19/7 è la distribuzione degli asset, non una promessa sulla frequenza effettiva durante una partita.
- Importer locale: dry-run predefinito; importazione esplicita di WAV/MP3 già disponibili, mono 24 kHz, MP3 64/96 kbit/s, normalizzazione in due passaggi, misure reali e verifica di integrità. Lotto immutabile e sostituzione atomica del manifest; una sorgente mancante non produce un pacchetto parziale. Nessun servizio AI, rete o credenziale nello script.
- La pagina di ascolto ora presenta le nuove voci e tutte le loro varianti. Opzioni: attivazione, volume, frequenza e stato di caricamento. Il pannello di debug rimane nel menu.

Nessuna modifica a simulazione, regole, AI, controlli, corpi/rig/Plask, camera o arena. I quattro audio Qwen e le due demo precedenti restano archivio, senza rietichettatura o fallback runtime.

## Dati e misure effettive

| Voce | Riscontro |
| --- | --- |
| Originale v0.15 | 798 frasi, SHA-256 `bdf4519542bde9bbb6a0d415e74db9323c7855a238e2d27728a66fcf3f7944f3`, invariato |
| Catalogo editoriale | Base 1.011 invariata; 12 riusi esatti e 14 aggiunte nel sidecar → 1.025 testi distinti complessivi |
| Clip runtime | 26 MP3, **530.776 byte**, durata contenitore totale **43,512 s** |
| Durata singola clip | **1,128–2,472 s**, media 1,674 s |
| Codec | MP3 mono 24 kHz, 96 kbit/s; byte e hash per file nel manifest |
| Mix | Target filtro −18 LUFS / −1,5 dBTP, non promessa di identità esatta dei valori finali; output del filtro prima della codifica da −19,06 a −17,98 LUFS |
| Preload/browser | 26 file locali, **7.410.504 byte decodificati**, limite 25.165.824 byte (24 MiB) |
| Sequenza deterministica | Telecronaca spenta/accesa: stessi 14 atleti, palla, statistiche e 417 chiamate RNG |
| GPU nella sequenza iPhone 844×390 | **67 chiamate / 148.999 triangoli**, limiti <100 / <150.000 conservati |
| Riproduzione senza rete | Gol A → replay B stessa catena; timeout, fallo ed espulsione da funzioni native; nessuna richiesta esterna |
| Poll sincrono del commento | Clock nativo separato dal tempo simulato: 120 campioni, p95 **0,5 ms**, massimo **7,2 ms**, totale **38,4 ms**. Esclude decodifica/altro lavoro asincrono; non FPS iPhone |
| Build misurata | 40.122.103 byte totali; JS iniziale 6.353.575 byte, gzip livello9 2.427.575 byte. Misura della build finale locale, non memoria totale iPhone |

Il conteggio totale della build comprende anche i vecchi audio archiviati in `public/`; il nuovo preload non li carica. Queste prove certificano il riuso dei file nella sessione dopo il caricamento iniziale, non la prima apertura dell’intera applicazione a rete spenta.

## Provenienza e stima della sintesi

26 piccoli job TTS completati, preset Algieba/Orus, nessuna clonazione o nuova ASR. Gli enunciati parlati contano **825 caratteri**. Il listino consultato è 0,045 USD per 1.000 caratteri: calcolo sul solo parlato **0,037125 USD**; calcolo prudenziale contando anche istruzioni e nomi dei preset (7.808 caratteri) **0,35136 USD**. Sono stime aritmetiche, non una fattura o un addebito verificato. Il tetto stimato comunicato per questo lotto era 1 USD.

[Piano](../telecronaca/piano-audio-v102.json), [parametri e risultati reali](../telecronaca/generazione-v102.json), [manifest](../../src/telecronaca/dati/audio-v102.json). Originali WAV e ricevute integrali sono conservati nel workspace `/workspace/telecronaca-v102-generazione/`; i file MP3 distribuiti e i parametri non dipendono dalla permanenza degli URL CDN. Nessuna API key o ricevuta con dati privati dell’account nel repository.

## Verifiche

Prima fase: lint PASS; importer 13 gruppi PASS; runtime su 26 file PASS; core 24 / audio 18 / adapter 14 casi PASS. Browser integrato PASS: 30 secondi di sequenza deterministica invariata, preload locale, nessuna rete durante le chiamate, gol/replay della stessa catena, tre eventi nativi, pausa/on-off e limiti GPU.

`npm run prove`: **102 PASS / 0 FAIL**, 27,7 minuti; lint finale PASS. La successiva rifinitura riguarda soltanto la cattura delle Opzioni e la misura CPU del test: integrazione finale rieseguita PASS, con gli stessi scenari e limiti. Nessuna modifica di produzione dopo il giro completo, salvo la rimozione di una nota storica dalla pagina di ascolto.

`npm run aspetto -- --solo-gioco`: PASS, gambe fuori dall’acqua 0/7.117, 0/5.500 e 0/1.341. Le sei fotografie finali sono PASS e ispezionate: massimo **149.139 triangoli**, chiamate da 38 a 67. Pannello Opzioni ricatturato correttamente e ispezionato.

`npm run verifica -- --partite=0`: qualità e tornei superati, **confronti screenshot bloccanti FAIL**. Scarti: 4,78% / 0,59% / 1,12% / 1,70% / 1,35%. Ispezionati tutti e cinque i confronti. Sono gli scarti già documentati verso i riferimenti sulla precedente base main: menu e scatto identici nei valori; azione e telefono piccolo variano leggermente nella fase catturata. Riferimenti e tolleranze invariati. Non dichiarare questo comando PASS: la CI usa gli avvisi non bloccanti già presenti nel progetto.

CI del commit pubblicato: controllare lo stato dell’ultimo SHA nella PR; esegue anche le sei gare standard, non duplicate localmente. Gli esiti per fase e i log sono nel [registro delle verifiche](../verifiche/v102/README.md). Nessun merge/deploy automatico.

## Decisioni superate e limiti

La selezione delle voci non è più aperta; non usare Qwen come voce nascosta o cambiare i nomi dei file vecchi per presentarli come Gemini. La scelta runtime non attraversa più 1.011 testi in cerca di quattro clip disponibili: sceglie fra enunciati registrati con fatti compatibili.

Questo è un primo pacchetto integrato, non la telecronaca premium completa. Restano: ampliare le varianti dopo ascolto, circa 1.275 testi verso l’obiettivo editoriale di 2.300, cognomi e variabili numeriche in enunciati interi, secondo/terzo personale, parità dopo i regolamentari e serie di rigori finali, tiri senza esito e passaggi selezionati, strumentazione tattica mancante, statistiche narrative affidabili, contesto delle competizioni. Le analisi attuali riguardano fatti elementari o punteggio, non una lettura tattica approfondita.

Da fare: demo lunga basata su eventi reali con le voci definitive, ascolto esteso durante partite vere, stabilità dei preset e pronunce, prove di background/interruzioni su iPhone fisico, FPS e memoria del dispositivo, offline completo. Nessun merge o deploy eseguito.
