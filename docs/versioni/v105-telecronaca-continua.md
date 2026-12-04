## Allineamento finale v1.05 dopo PR87

Durante la chiusura è stata unita PR87 (main `93d3ef4`), mentre il candidato della telecronaca `0cb64f0` aveva già CI105/105 e suite locale104/104 verdi. Unione del nuovo main senza modificare il suo codice grafico; unico conflitto documentale in PASSAGGIO-CODEX risolto conservando entrambe le consegne. Package1.5.0 per distinguere la release1.04 di Claude. Il lotto audio v104 rimane congelato con ID, hash, byte e registrazioni identici: è il pacchetto della telecronaca incluso nella release1.05. Le misure iniziali nel rapporto e in verifiche/v104 precedono questa unione; le verifiche finali del codice combinato e la CI dell'ultimo SHA sono nella PR88. Nessun merge della PR88 o deploy da parte di Codex.

# v1.05 — più azioni raccontate

Base `main` dec2b41 (PR86 unita), ramo `codex/v104-telecronaca-continua`, package 1.4.0. Ale sentiva troppo pochi eventi. Il pacchetto passa da 26 a **58 registrazioni intere locali**, con le voci approvate Algieba e Orus: 45 chiamate A e 13 interventi B. Le 26 clip precedenti sono riusate byte per byte.

## Comportamento

Ora hanno una voce anche passaggi ricevuti, tiri al rilascio, palombella/beduina confermate, pali, traverse, inizio periodo, scatto vinto, secondo/terzo fallo personale e rigore parato. Aumentano le varianti di fallo ordinario e parata. La regia mantiene le chiamate dei gol, replay, timeout e fine partita già presenti.

Il passaggio viene raccontato solo dopo la presa effettiva. Distanza, cambio lato, ricezione al centro e ritorno fuori derivano dalle coordinate congelate ai due estremi; non da un nome di ruolo. La circolazione richiede almeno due ricezioni nello stesso possesso e periodo. Una ricezione superata da un nuovo portatore non parte dalla coda. La coda conserva soltanto l'ultima chiamata di passaggio, oltre alle eventuali analisi collegate.

Le sei nuove analisi sono principi tecnici, senza attribuire una lettura tattica non osservata. Possono seguire una chiamata A della stessa catena in una finestra live verificata: palla oltre 6,5 m dalla porta, tempo sufficiente, niente pressione immediata e niente finale equilibrato. Tiro, pressione, fischio, gol o cambio possesso possono interromperle. Le chiamate di tiro conservano il TTL di 1,1 s; soltanto l'analisi generale del passaggio ha 6,5 s per iniziare. Non si prolunga artificialmente la vita di una chiamata di tiro.

La frequenza normale usa 750 ms fra fine reale della clip e nuovo intervento, 1.600 ms per B e massimo 22 chiamate ordinarie/minuto. Discreta e Vivace restano selezionabili. Cooldown delle chiamate brevi 45 s per frase, analisi 90 s; famiglia passaggi 5 s, tiri 3 s, legni 4 s, analisi di circolazione 15 s, altre famiglie 10 s. Il core conserva i default storici per cataloghi senza override. La quota 70/30 resta una preferenza, non impone analisi nelle azioni concitate.

## Evidenza sul candidato

- Sullo **stesso flusso CPU di 120 s**, con clock deterministico e uscita temporizzata sulle durate MP3 misurate: 5 → 23 interventi, 2,5 → 11,5/minuto; parlato effettivo 7,871 → 27,648 s. Ora 14 passaggi, un tiro e un palo sono raccontati. Questo è un confronto della regia sul medesimo flusso, non due partite indipendenti né un ascolto umano. In quel campione B non è entrata: le finestre effettive non lo consentivano. Le risposte B sono verificate separatamente dopo passaggio e nel replay reale.
- Integrazione browser: 58 clip caricate, 14.923.272 byte decodificati a 44,1 kHz, tetto 25.165.824 byte. Anche il limite superiore ricavato dalle durate a 48 kHz mono resta sotto il tetto.
- 30 s di partita con telecronaca attiva/spenta: RNG (417 chiamate), statistiche, palla e 14 giocatori identici. iPhone simulato 67 draw / 148.999 triangoli. Non è una misura FPS su iPhone fisico.
- Gol → risposta di Orus nel replay della stessa catena, timeout/fallo/espulsione nativi, pausa, opzioni senza URL speciale e riproduzione dopo preload offline PASS; zero richieste esterne.
- 120 poll misurati col timer nativo del browser: p95 0,8 ms, massimo 7,6 ms, totale 44,9 ms. Non comprende il costo iniziale della decodifica né certifica il frame rate del telefono.
- Core 24 gruppi, adapter 14 scenari, runtime storico e nuova suite continuità PASS. Nuovi casi: ricezione confermata, reset possesso, geometria, finestra tecnica, interruzione sul tiro/pressione, cooldown, scadenza, integrità e riuso degli asset.

Esiti delle suite complete, confronto immagini e CI dell'ultimo SHA sono riportati nella PR e nel [registro delle fasi](../verifiche/v104/README.md).

## Asset e provenienza

32 nuove richieste completate e importate: [piano congelato](../telecronaca/piano-audio-v104.json), [generazione reale](../telecronaca/generazione-v104.json), [manifest](../../src/telecronaca/dati/audio-v104.json). Il piano conserva lo stato preventivo per mantenere l'hash verificabile; la ricevuta documenta il completamento. Totale runtime 1.075.352 byte MP3 / 88,008 s; nuove clip 544.576 byte / 44,496 s. Stima prudenziale 0,330795 USD sul listino di 0,045 USD/1.000 caratteri e 7.351 caratteri di testo più istruzioni; non è una fattura. Nessuna produzione massiva o API in partita. Originale v015, catalogo v101 e asset v102 conservati.

## File e decisioni superate

`contesto.js` riceve soltanto la semilunghezza campo da `main.js`; `adapter.js` aggiunge fatti osservativi. `engine.js`, `regia.js`, `memoria.js` e `avvio.js` gestiscono finestre, code e frequenza. Sidecar/manifest v104 e lotto MP3 nuovo; pagina di ascolto aggiornata, tre prove e CI/documentazione aggiornate. Nessuna fisica, IA, regola, modello, rig, camera o controllo modificati.

Superati: limite a 26 registrazioni, pausa obbligatoria per ogni intervento B, cooldown identico di 120 s per tutte le chiamate runtime. Conservati: voci e ruoli, flag di isolamento, attivazione nelle Opzioni, silenzi, guardie, cache e assenza di sovrapposizioni.

Non fatto: migliaia di clip, nomi/variabili vocali, statistiche pronunciate, competizioni e rigori finali completi, certificazione della naturalezza su lunghe sessioni e iPhone fisico. Nessuna promessa di parlato incessante o qualità premium certificata. Nessun merge/deploy.
