# Verifiche v1.01 — telecronaca

Base `3cb4bee5756e22d72863e87ed51a82cffbe390b2`, nessuna modifica a fisica, AI, pose o asset dei corpi. Una sola istanza Chromium pesante alla volta. I log testuali sono normalizzati solo negli spazi finali e nelle righe vuote terminali. I risultati si riferiscono a fasi esplicite; la CI del commit pubblicato è consultabile nella PR.

| Fase | Risultato |
| --- | --- |
| Suite generale locale, 99 passi | 97 PASS / 2 FAIL in 27,4 minuti. Log in `prove-iniziali/`. |
| Correzione del test traiettorie | Il caricamento con `new Function` eliminava gli import: iniettate le dipendenze osservatrici reali, nessun assert allentato. |
| Replay UI | Timeout del DOM durante il giro con sorgenti ancora in modifica; la ripetizione a sorgenti fermi passa senza cambi al test. |
| Giro finale mirato | 8 PASS / 0 FAIL: lint, dati, core, audio, adapter, traiettorie, integrazione e replay UI. Log in `prove-finali/`. |
| Core | 24 gruppi: priorità, code, audio esclusivo, errori, fatti/variabili, cooldown, pausa, fine, serie rigori, tiro ormai risolto, separazione dal rendering. |
| Dati / audio / adapter | 16 gruppi / 18 casi / 14 scenari PASS. |
| Integrazione | 30 s accoppiati identici, 417 chiamate RNG, 14 atleti/palla/statistiche invariati; gol A→replay B, offline dopo preload, pausa e on/off PASS. |
| Aspetto del gioco | Partita completa PASS; gambe sopra acqua: 0/7.117 verticale, 0/5.500 nuoto, 0/1.341 intermedio. |
| Fotografie dell'aspetto | PASS, sei viste; massimo osservato149.139triangoli. Dettagli nel log `aspetto-foto.log`. |

## Confronti delle immagini

`npm run verifica -- --partite=0` **FAIL nel confronto con i riferimenti**, sia sulla PR sia su main intatto nello stesso ambiente. Scarti identici: menu 4,78%, sprint 0,59%, azione 1,33%, iPhone piccolo 1,69%, iPhone orizzontale 1,35%. L'ispezione mostra differenze di resa dei caratteri e delle relative dimensioni rispetto ai riferimenti. Nessun riferimento è stato aggiornato.

Il confronto diretto **main→PR** è in [confronto-main.json](confronto-main.json): sprint, azione e iPhone orizzontale sono identici pixel per pixel; iPhone piccolo differisce al massimo di 1/255 su un canale, nessun pixel oltre24/255. Nel menu cambiano46pixel, tutti nel rettangolo della versione `v1.00→v1.01`. Le quattro scene di gioco restano entro la tolleranza preesistente. I due log conservano il FAIL originario, senza trasformarlo in un PASS del confronto con i riferimenti.

La CI usa già `--screenshot-non-bloccanti` sulla base: conserva gli avvisi, mentre le sei partite standard devono passare. Le sei partite non sono state duplicate in locale.

## Misure

- [Integrazione](integrazione.json): 67 draw / 148.999 triangoli nella scena accoppiata, invariati a flag acceso/spento; non è una misura FPS di iPhone fisico.
- [Dimensioni](dimensioni.json): confronto di due build, byte reali e gzip livello9; catalogo differito, nessun download vocale a flag spento.
- [Core](core-misure.json): 150 eventi del catalogo completo, p95 0,223 ms / massimo2,013ms nella misura finale Node. Variabilità del runtime, nessuna misura CPU totale o FPS del telefono.
- Quattro clip di partita:106.356B compressi; cache osservata2.185.528B, limite24MiB. Code24, cronologia256, debug128, campioni CPU512 e registro eventi64: limiti verificati.
- Due demo da72,288s e73,104s, ricette/hash e limiti di pronuncia in [demo](../../telecronaca/demo.md). Nessuna approvazione umana della resa vocale.

Le ulteriori guardie narrative e la diagnosi sono state chiuse con il giro mirato finale; non alterano il gioco. La verifica generale sull'ultimo commit resta quella della CI della PR. Nessun merge o deploy eseguito.

## Correzione del primo avvio CI

Il run [47219566440](https://github.com/alessandrofarre1-wq/pallanuoto-3d/actions/runs/47219566440), SHA `686ba58`, passa dati/core/audio/adapter/traiettorie/portiere ma fallisce prima di caricare l'app nel nuovo test d'integrazione. Mancava `dist`: il test precedente del portiere usa `createServer` sui sorgenti, mentre l'integrazione era stata chiamata con `--no-build`. In locale la build iniziale di `prove` nascondeva l'errore d'ordine. [Estratto del log](ci-primo-fallimento.log).

Correzione limitata a pipeline e diagnosi del test: build esplicita immediatamente prima dell'integrazione; controllo di `dist/index.html` prima di aprire server e browser. PASS: senza build l'errore è immediato; build e integrazione ripetuti con successo, invariati 30s/RNG/14atleti/GPU/audio offline/pausa. Il workflow corretto contiene100passi riconosciuti da `prove`; il precedente giro99passi è conservato con la sua fase reale. Nessuna modifica al gioco o allentamento di assert/timeout.
