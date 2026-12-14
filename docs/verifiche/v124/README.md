# v1.24 — verifiche e limiti

Base main95fe952/PR106. Tutti i risultati di consegna sotto riguardano il runtime finale v1.24; nessun nuovo TTS. [Audit](../../telecronaca/audit-regia-v124.md).

## Flusso identico controllato

[Dati completi](flusso-controllato.json), comando npm run telecronaca-flusso. Fixture pubblica50s, clock controllato, stesse azioni e seme41, durate dai frame MP3 reali;54file letti con byte/SHA verificati. Tutte le clip pronte: non è una partita, una prova di cache o una valutazione acustica.

| Misura | Regia v123 | Regia v124 |
|---|---:|---:|
| Passaggi ordinari pronunciati | 9 | 6 |
| Ritardo tiro durante passaggio | nessuna chiamata | 0ms |
| Ritardo parata | 1240ms | 240ms |
| Ritardo espulsione | 2340ms | 0ms |
| Sovrapposizioni / avvii superati / asset mancanti |0/0/0|0/0/0|

La parata dice la respinta; A chiama la superiorità reale, B sviluppa il sorpasso della stessa catena invece della mano. Le voci effettivamente ascoltabili restano quelle registrate: questo confronto dimostra scelte e tempi, non emozione o qualità del timbro.

## Partita reale registrata

[Eventi e chiamate](partita-live.json), [trascrizione](trascrizione.txt), [mix audio](partita-live.mp3). 120.04s a muro / 97.16s di gioco, punteggio 1–0. RAF e WebAudio nativi, nessun gol/replay forzato; GPU esclusa ma preparazione dei14corpi e archivio cinematico attivi. Non misura gli FPS del telefono. Il mix include gli effetti della partita, senza time-stretch intenzionale. Il file estratto dal grafo headless dura89.54s: il suo clock non segue uno-a-uno il tempo a muro. Usarlo per il contenuto, non come prova di sincronizzazione sul telefono; latenze e calendario si leggono dai log monotoni, non dalla posizione nel file.

32interventi (30A/2B), 14su passaggi, 5nomi, 31testi distinti. Tiri 2/2osservati; ritardi 17.9ms, 6.4ms. Espulsioni: 508.6/7.4ms. 1clip interrotte e 1ancora in corso alla fine della cattura: ragioni/durate nei dati, non nascoste. Nessuna chiamata nominale parziale;0avvii duplicati della stessa voce,0variabili irrisolte,0errori browser o richieste esterne.

Una prima cattura v124, precedente alle ultime rifiniture, aveva33interventi/1nome e un commento sul massimo vantaggio all'1–0: ha guidato22preferenze brevi,4archiviazioni, quota nominale sui cambi lato/lanci, soglia minima2reti, focus replay, TTL fallo1,2s e coda breve del tiro220ms. Non confondere i suoi dati con la consegna. Due catture RAF reali, anche con lo stesso seme, non sono un confronto fisico fotogramma per fotogramma.

## Browser, offline e budget

[Integrazione finale](integrazione.json):2328clip per partita (2300frasi conservate+28nomi),30s identici con telecronaca attiva/disattiva; RNG1551,14corpi,70draw call/148640triangoli. Gol/replay, eventi nativi, clip fredde offline, Salta, pausa, cambio rosa e salvataggi PASS. Rete esterna0; prima dell'attivazione0download vocali.

Cache entro12MiB compressi e24MiB PCM, archivio128MiB. L'integrazione controlla i picchi reali dei buffer. Il costo sincrono del poll sul Cloud è p954.2ms / massimo6.7ms: include un ambiente condiviso, non garantisce prestazioni su iPhone.

## Controlli e ciò che resta

Lint, build e mirate PASS: curazione8gruppi, selezione13, urgenza9, confronto di flusso; regressioni core24, cache/regia8, regia9, nomi8, argomenti10 e browser. CI completa e8gare richieste dal filtro; lo stato definitivo dell'ultimoSHA è nei controlli della PR, non dedotto da queste prove locali.

Curazione finale714preferred/835reserve/751archive:1549frasi selezionabili (1442A/107B), tutti47eventi conservati;2300frasi/477nomi originali mai cancellati. Le riserve A non sono forzate quando esiste una variante preferita valida. Rimangono ascolto umano prolungato, pronunce straniere, prosodia delle clip meno naturali e prova su iPhone. Non tutto il materiale è stato ascoltato, né tutte le situazioni sono apparse nel campione. Nessuna qualità professionale certificata dai soli numeri.
