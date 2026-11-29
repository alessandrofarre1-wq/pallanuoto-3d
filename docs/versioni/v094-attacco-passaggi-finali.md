# v0.94 — attacco, passaggi, riprese e finali

Base main `db79a335a60e213a92104255aeb31b6c7afca0a4` (PR76 v0.93 unita da Ale; CI75/75 e pubblicazione riuscite). Ramo `codex/v094-attacco-e-passaggi`, versione0.94.0. Riallineamento ripetuto il29novembre2026: nessuna nuova PR o modifica su main. Worktree precedenti conservati.

## Richiesta e comportamento

Ale segnala ritorni CPU ripetuti, entrate/blocchi senza sbocco e passaggi manuali che saltano la boa. Chiede finali consapevoli del tempo, timeout negli ultimi2minuti, maggiore iniziativa difensiva, autobattuta dopo fallo, tiri speciali utilizzabili, beduina senza girare nel marcatore e almeno3/4schemi in parità.

- **Mira manuale:** PASSA e indicatore leggono il compagno nella prospettiva reale della camera; il nuoto conserva la sua conversione. Nel solo cono ambiguo10° si preferisce chi è almeno2m e1,5volte più vicino. Nessuna precedenza fissa alla boa, nessun veto al passaggio rischioso voluto dall’utente.
- **Attacco CPU:** memoria dei lanci per scoraggiare ritorni senza progresso; scarico sotto pressione e vantaggi veri conservati. Linea/rischio e identità rivalutati prima del rilascio. Un nuovo taglio non viene servito a7m solo perché il ricevente era un appoggio prima che iniziasse il gesto. Boa/ala lasciano corridoi separati; lo sbocco resta leggibile anche dopo uno scarico.
- **Blocchi e chiamate:** A3→2→5, B3→4→1, C2al palo e P«Blocco e uscita». A/C/P normali, B quando mano/abilità lo rendono sensato. P prepara prima il bloccante, poi parte l’entrante; due sbocchi distinti, nessuno stun e nessun servizio/gol imposto. Touch nella barra esistente, R/5 per P, 4resta boa. CPU anche P, massimo2tentativi per possesso, secondo diverso quando utile; risolta la pausa12s riapplicata per errore al rilascio del secondo schema dovuto.
- **Falli:** nessuno spostamento istantaneo del difensore; solo autore/vittima si fermano, gli altri proseguono. Arretramento col normale movimento. Autobattuta e nuoto possibili, ma tiro diretto vietato fino al tocco di un altro giocatore, anche fuori6m. Vincolo per identità/possesso/periodo, autopresa conservata, nuova ripresa distinta. Saltello della palla nel palmo solo visuale. Interferenza al rilascio effettivo, senza grazia a chi continua a contrastare.
- **Speciali touch:** TIRO breve in controfuga conserva l’occasione iniziale di colonnello/schizzo e rivalida la difesa al rilascio; tenuta resta potente/finte. PALOMB esplicito e realmente tappabile anche attraversando6m, nascosto durante gesti incompatibili; nessun secondo pannello.
- **Boa:** postura e tipo di tiro leggono il marcatore assegnato anche con un secondo più vicino. Spalle alla porta→beduina/sciarpa; girata soltanto con arco libero e vantaggio fisico, continua nello stesso verso quando riesce. Protezione laterale originale del busto conservata: non si altera il modello per imporre una posa al test.
- **Finali:** tempo utile minimo fra possesso e periodo. Pari cerca prima un’occasione; sotto1/2gol distribuisce il tempo fra attacchi ancora necessari e recuperi. Timeout CPU entro120s con scarto±2, uno per possesso; ultimo conservato fino60s salvo−2, controllo umano preservato. Un solo difensore già a contatto aumenta l’iniziativa quando pari/sotto, con gli stessi contrasti e rischi; nessuna corsa collettiva sulla palla.

## Verifiche e misure

Esiti, dati grezzi e fasi nel [rapporto delle verifiche](../verifiche/v094/README.md). La PR è la fonte della CI intera sull’ultimo SHA. Le sei partite standard restano alla sola CI finale; una Chromium pesante alla volta in locale.

Mira:300puntamenti con camera vera,844/667 e dueversi. Bersaglio esatto54/100→92/100; compagni distinti anche con errore±7°98/126→126/126; tutti gli errori±7°112/200→163/200.56casi di profondità32→56PASS. Il cono vicino resta un compromesso esplicito per compagni quasi in fila.

Falli38/38, finali74/74, speciali32/32 con tocchi trusted e levetta mantenuta, boa48casi e schemi89/89 con tap/tastiera. Le prime selezioni e i fallimenti corretti sono distinti nelle verifiche. Campione2gare accoppiate per versione diagnostico, non bilanciamento8/16. Il primo candidato, precedente a correzione callback e ampliamento richiesto da Ale, è separato dal finale: la sua sequenza ha mostrato il passaggio anticipato, non uno schema riuscito.

Due gare finali: ritorni senza progresso259/977→197/850 (26,51%→23,18%), passaggi con meno di3s25→10, scadenze1→0; contatti di blocco0→19, tiri associati1→0. Coppie sotto1m aumentano5,21%→6,32%, sotto1,6m calano18,98%→18,58%; servizi alla boa85→78. Risultati misti dichiarati, non una promessa di ordine perfetto. Gol/tiri25/57→28/70; nessuna taratura globale. La sequenza vera fotografata mostra blocco e scarico, non un tiro del tagliante.


Chiusura: giro locale76/81 seguito da12/12riprove verdi (tre harness con import aggiornati, pressione rivalidata al rilascio, girata fisica fino3s e boa che conclude di spalle vicino alla sirena). Boa48casi. Due gare definitive:197/850ritorni senza progresso,10passaggi negli ultimi3s,0scadenze,28gol/70tiri. **Da valutare ancora l’efficacia dei blocchi:32tentativi,19contatti,0ricezioni/tiri associati nel campione finale; nessuna promessa di blocco riuscito.** Candidato2 e finale separati.


Verifiche finali aggiuntive: lint PASS; aspetto completo per fasi PASS, gambe0/8136,0/4515,0/1461; iPhone59/132388, due cambi reali68/139200, replay49/136678,14corpi completi. Cinque confronti immagini locali bloccanti FAIL e ispezionati, riferimenti/soglie conservati; CI immagini non bloccanti già su main. Esiti completi e sei gare della CI sull’ultimoSHA nella PR.

## File e limiti

Nuovo `ritmo-attacco.js`; modificati IA/entrate/chiamate, tiri/controllo/controfuga, regole/fisica/centroboa/lotta, solo quanto necessario in HUD/input/render/index/stile; parametri tattici in taratura. Nuovi test mira/ritmo/schemi/fallo/speciali/boa/finali, sonda leggibile, CI/package/documenti aggiornati.

Modello, rig, asset, animazioni artistiche e volto invariati; niente nuove prove facciali o taratura globale di precisione/potenza/velocità. Coordinatore difensivo v0.93, uomo in più e transizioni di Claude conservati. Nessuna promessa di fermare ogni entrata o di bilanciamento generale; le prestazioni su iPhone fisico e il giudizio sulla naturalezza restano di Ale. Budget vincolante<100chiamate/<150000triangoli anche2cambi/replay,14corpi completi. Nessun merge/deploy eseguito.
