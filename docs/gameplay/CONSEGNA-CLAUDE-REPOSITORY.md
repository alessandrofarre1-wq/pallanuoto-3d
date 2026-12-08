# Nota per Claude Code — repository utili a WATERPOLO 7

8 dicembre 2026. Ale chiede che continui Claude Code: valutare questi strumenti per migliorare movimenti, IA, controlli e grafica. Questa nota documenta una ricerca, non strumenti già integrati o risultati già misurati. Nessun nuovo sviluppo del gioco viene eseguito da Codex con questa consegna.

## Riallineamento prima di lavorare

- Repository: `alessandrofarre1-wq/pallanuoto-3d`. Main controllato: `cf48cc56960a509f398e8c1da561b815db4eb34e`, PR93 unita, versione1.10.0. Nessuna PR aperta al momento della verifica. Scaricare comunque main/PR aggiornati, controllare diff locale e leggere CLAUDE.md: questo è un riferimento temporale, non una base da ripristinare sopra modifiche successive.
- Conservare PR92/v1.09 di Claude: raccordi del dorso, pesca e passaggio della palla dalla testa alla mano, protezione del busto. Conservare PR93/v1.10: nuova icona illustrata Android/iPhone/browser. Non rigenerare l'icona.
- Leggere anche [consegna generale e stato dei 20 spunti](CONSEGNA-CLAUDE-SPUNTI.md), [rapporto v1.09](../versioni/v109-corpo-naturale.md) e [consegna corrente](../PASSAGGIO-CODEX.md). Questa nota aggiunge strumenti possibili, senza sostituire il backlog esistente.
- Obiettivo di Ale: sensazione di una vera partita di pallanuoto, soprattutto movimenti, decisioni dell'IA, controlli e grafica. Procedere per un problema visibile alla volta, preservando il lavoro funzionante.

## 1. Three.js / CCDIKSolver — contatto mano-palla e limiti articolari

Repository: https://github.com/mrdoob/three.js

Modulo: https://github.com/mrdoob/three.js/blob/master/examples/jsm/animation/CCDIKSolver.js

**Già disponibile come tecnologia:** Three.js è tra le dipendenze (`^0.187.0`). Nella ricerca non sono emersi import di CCDIKSolver nei sorgenti/strumenti del gioco: la presenza di Three non significa che l'IK sia già applicata. Controllare il modulo della versione effettivamente installata prima di copiare API dal ramo main esterno.

Possibile uso: correzioni locali della catena spalla-gomito-mano per incontrare il pallone durante presa e preparazione del tiro. Il solver calcola la catena; orientamento del palmo, dita e limiti anatomici richiedono un'impostazione specifica sul nostro rig. Non presumere che raggiungere una posizione risolva automaticamente l'impugnatura.

Lavoro concreto:

1. Verificare assi locali, posa di riposo e corrispondenza delle ossa di spalla/braccio/avambraccio/polso. Confrontare destra e sinistra, senza specchiare arbitrariamente i segni dei quaternioni.
2. Partire da una ricezione o da un tiro completo già esistente. Conservare animazione originale e modello; applicare, solo se utile, una correzione limitata e graduale della posa disegnata.
3. Riferimenti: `src/grafica/pose.js`, `corpo.js`, `gesto-vista.js`, `tiro-plask-vista.js` e prove esistenti di mani/tiro registrato/naturalezza. Leggere il codice attuale prima di decidere dove intervenire.
4. Conservare sincronizzazione tra mano visibile, palla e rilascio reale. Non cambiare traiettoria o potenza per nascondere una discontinuità grafica. Distinguere le giunture della simulazione da quelle disegnate, come richiesto da CLAUDE.md.
5. Misurare il costo con14corpi e nei replay: iterazioni e catene attive devono restare limitate. Nessuna promessa di prestazioni mobile prima delle misure.

Questi sono punti da verificare, non la dichiarazione che il main attuale abbia necessariamente tutti i difetti elencati.

## 2. Rokoko / plugin Blender — trasferimento e verifica delle animazioni

Repository: https://github.com/Rokoko/rokoko-studio-live-blender

Il plugin documenta retargeting tra un'armatura sorgente già animata e una destinazione, con mappatura delle ossa, scala e posa iniziale. È uno strumento di preparazione sul computer, non una libreria da caricare durante la partita. Lo streaming da Rokoko Studio è una funzione distinta; questa proposta riguarda prima le clip esistenti.

Possibile uso: importare in Blender l'animazione Plask di Ale e verificarne il trasferimento sul modello del gioco, correggendo mappature o assi che producono polsi invertiti, piedi innaturali o torsioni errate.

- Ale ha chiesto di usare **tutta l'animazione del tiro** e di preservare il modello. Conservare sorgenti e tracce originali: non tagliare il gesto per far tornare una misura o rifare arbitrariamente rig, mani, faccia e proporzioni.
- Verificare se il trasferimento già implementato è corretto: il plugin è un candidato, non una ragione per rifare la pipeline funzionante. Confrontare anche il modello animato sorgente con il risultato attuale.
- Controllare posa di riposo, scala, assi e mapping; esportare il risultato leggero e verificarlo nel caricatore del gioco. Non confondere un buon risultato nell'anteprima Blender con un'integrazione riuscita.
- Nuove espressioni facciali, rifacimento del volto e hardware/servizi mocap non fanno parte di questa nota. Rispetto delle istruzioni specifiche di Ale sul modello e sulle prove del viso.

## 3. Yuka e Kickoff — decisioni, appoggi e organizzazione di squadra

Libreria: https://github.com/Mugen87/yuka

Esempio sportivo: https://github.com/Mugen87/kickoff

Yuka offre stati e obiettivi degli agenti, percezione e comportamenti di movimento in JavaScript. Kickoff è un esempio semplice di calcio con Yuka e Three.js. In `src/states/TeamStates.js` distingue attacco e difesa; in `src/etc/SupportSpotCalculator.js` valuta posizioni di appoggio in base a sicurezza del passaggio, possibilità di tiro e distanza dal portatore. Il calcolo è regolato nel tempo, senza ricalcolarlo necessariamente a ogni fotogramma.

**Uso consigliato: riferimento progettuale o piccoli moduli verificabili.** Non sostituire in blocco `ia.js` né importare regole e geometrie del calcio. Nel gioco esistono già entrate, coperture, marcature, ripartenze e schemi di Claude: auditarli prima di aggiungere un secondo sistema concorrente.

Un primo caso utile, se ancora problematico nel main: portatore, ricevitore e appoggio scelgono spazi distinti in un attacco schierato. Valutare linea di passaggio reale, pressione, mano/orientamento del ricevente, tempo residuo e possibilità di concludere; evitare scambio sterile e sovrapposizioni. La valutazione deve poter scegliere anche scarico, attesa o rinuncia.

Per la difesa: scambi di marcatura coordinati e copertura del posto liberato, senza attirare tutti sulla palla. Conservare lo schema scelto dall'utente, distinguendo adattamento temporaneo e cambio permanente. Nessun riordino istantaneo al cambio possesso e nessuna violazione del controllo umano.

Confrontare prima/dopo su una scena deterministica con riferimento video e poi su azione reale. Una squadra che si muove di più non è necessariamente più intelligente: verificare spazi, ricezioni, conclusioni, coperture e rientro dopo perdita palla.

## 4. glTF Transform — dettaglio grafico entro i limiti del telefono

Repository: https://github.com/donmccurdy/glTF-Transform

**Già presente e già usato:** `@gltf-transform/core`, `extensions` e `functions` sono dipendenze di sviluppo. Import trovati negli strumenti di preparazione di pubblico, arbitro, riserve e altri asset. Non presentarlo come una nuova integrazione o una funzione mancante per definizione.

Possibile uso: ottimizzare duplicati, materiali, texture e dati delle animazioni per conservare più dettaglio a parità di budget. La compressione del file non riduce necessariamente triangoli, chiamate di disegno o memoria a runtime: misurare separatamente byte, geometria e costo della scena.

- Preservare silhouette, dettaglio, rig e forme richiesti da Ale. Evitare semplificazioni indiscriminate del protagonista e non appiattire di nuovo il pubblico in2D.
- Operazioni come prune, dedup o resample vanno verificate su ossa, animazioni e forme del viso; conservare la sorgente originale e confrontare il risultato nell'app.
- La resa artistica dipende anche da asset, materiali, illuminazione e composizione: questo strumento ne facilita la gestione e non la produce automaticamente.

## Controlli touch e priorità

Per levetta, mira e pulsanti partire dal nostro input esistente: identificare il problema su telefono prima di introdurre un'altra libreria di joystick. Conservare aree di tocco, comandi concordati, annullamenti e controllo umano. La PWA e la nuova icona non hanno aggiunto l'autosalvataggio della partita Android: resta un punto separato già documentato.

Ordine consigliato: prima verifica di un tiro completo e del trasferimento sul rig; poi eventuale correzione IK locale; quindi un caso preciso di appoggio/coordinamento IA. Ottimizzazioni degli asset soltanto quando permettono un miglioramento visivo misurabile. NeDO rimane secondario per tessuti/deformabili, non prioritario per questi problemi.

## Verifiche e consegna del prossimo incremento

- Rispettare14corpi completi, stile cartoon, camera/velocità/controlli concordati. Su iPhone sempre **meno di100draw call e meno di150.000triangoli**, anche nei replay e durante due cambi; nessuna deroga automatica.
- Per il gesto: ripresa vera e confronto prima/dopo, destro/mancino, da fermo e in movimento; mano/palla, palmo, gomito, polso, piedi, rilascio e raccordi. Usare le prove esistenti pertinenti e quelle richieste da CLAUDE.md. Un solo Chromium pesante alla volta, senza duplicare simulazioni già valide sulla stessa build.
- Per l'IA: esiti leggibili contro pressing e zona, nessun passaggio/tiro/gol garantito, coperture e perdita palla/rientro coerenti. Conservare e riportare i fallimenti reali; non modificare precisione globale o assert per far risultare riuscito l'intervento.
- Prima di incorporare codice esterno, verificare versione effettiva, licenza e compatibilità. La ricerca ha letto documentazione e alcuni sorgenti, senza installare questi candidati o misurarne le prestazioni nel gioco.
- Consegnare un incremento piccolo e verificato con versione, file, misure reali, limiti e backlog aggiornati secondo CLAUDE.md. Nessun merge/deploy. La sola aggiunta di una dipendenza non completa un miglioramento.
