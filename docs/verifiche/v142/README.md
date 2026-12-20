# Il gol del vantaggio e la reazione delle panchine

[Guarda le panchine aggiornate di Italia e Croazia](panchine-replay.mp4) · [Confronta le divise nello stesso istante](panchine-italia-croazia.jpg) · [Apri il fotogramma dell’Italia](panchina-italia.jpg)

Il filmato delle panchine dura 9 s. In due azioni separate sul 9–9 nel quarto periodo, Italia e Croazia segnano il gol del vantaggio. Le posizioni iniziali e il cronometro sono predisposti. Il motore calcola passaggio, tiro ed esito del volo, rileva il gol e avvia la regia. Il montaggio conserva 0,45 s della ripresa dalla porta e passa alla panchina della nazionale che ha segnato. Dopo i due esempi a velocità di gioco si vedono di nuovo le reazioni a metà velocità. Le immagini del gioco sono a 20 fps, senza audio e senza sovrimpressioni dei comandi.

| Squadra che segna | Marcatore | Seme | Fotogrammi sulla panchina | Chiamate, massimo | Triangoli, massimo |
| --- | --- | ---: | ---: | ---: | ---: |
| Italia | Ferrero (#5) | 71 | 27 | 39 | 147.960 |
| Croazia | Brubnjak (#10) | 71 | 27 | 38 | 148.860 |

Per l’Italia sono in costume il #8 e il #15, con il #1, il #11 e il #4 in accappatoio. Per la Croazia sono in costume il #2 e il #12, con il #13, il #8 e il #3 in accappatoio. I portieri di riserva indossano la calotta rossa, con il numero 1 per l’Italia e il 13 per la Croazia.

Nei fotogrammi e nel filmato compare la geometria del giocatore in acqua. La versione in accappatoio aggiunge soltanto la stoffa sopra al corpo da gara. Mani, braccia, piedi, collo e testa appartengono allo stesso atleta. Delle cinque riserve visibili nella ripresa, quelle renderizzate al livello di dettaglio ravvicinato per fotogramma sono ITA 5, CRO 5. I valori sono letti dal renderer Chromium/WebGL sulla singola sequenza mostrata. Le condizioni della prova sono una viewport touch di 844×390 e un DPR di 1,5.

[Guarda lo stesso giocatore in costume e in accappatoio accanto al riferimento Fal](confronto-stesso-giocatore.jpg)

## Confronto della regia precedente alla revisione delle divise

[Guarda l’evoluzione delle inquadrature del gol (MP4, 19,2 s)](replay-prima-dopo.mp4)

Nel filmato storico le etichette «v1.40» e «v1.41» identificano la base e il primo candidato, confluito nella v1.42 dopo il merge del giro di palla. La sua inquadratura finale documenta il precedente modello della panchina, con testa scoperta e solo accappatoi. Il filmato all’inizio di questa pagina mostra le divise attuali.

Italia e Croazia sono sul 9–9 a 22 secondi dalla fine del quarto tempo. L’Italia ha la palla e attacca verso destra. Il passaggio dal centro del perimetro arriva a Ferrero, numero 5. Ferrero finta, tira e segna il 10–9 a 20,15 secondi dalla fine. Il punteggio e il nome del marcatore provengono dal motore.

Il confronto ripete la stessa azione in Chromium touch a 844×390. La disposizione iniziale, il punteggio, il cronometro, il passaggio, la finta e il comando di tiro sono predisposti per riprodurre la situazione. Il motore fa nuotare i giocatori, risolve la ricezione, il comportamento del portiere, il volo, l’esito e avvia il normale replay della partita. Nel campione scelto il seme casuale è 3. Con i semi 1 e 2 lo stesso comando di tiro non produce un gol.

La simulazione avanza a 60 Hz. Il filmato campiona un fotogramma ogni tre aggiornamenti dal disegno effettivo della partita, alla velocità della regia. I titoli aggiunti sotto l’immagine identificano versione e ripresa. L’esportazione del campo 3D esclude le sovrimpressioni dell’interfaccia e l’audio.

La v1.40 presenta tre riprese del tiro in 7 s, precedute da 2,4 s fra rete ed esultanza. I due riferimenti fisici della prova sono la posizione di tiro (x 7,45 m, z 2,97 m) e l’attraversamento della linea di porta del pallone (x 12,62 m, z −0,10 m al primo aggiornamento oltre la linea).

## Cosa si vede nel confronto

La v1.41 dedica a questo tiro circa 2,05 s in TV, 2 s sulla linea di tiro e 2 s dalla porta. Seguono 1,35 s sulle cinque riserve italiane in azzurro. Il tempo della partita resta quello della rete durante le riprese. La dimostrazione ripete il tiro dall’inizio per ogni versione, con la durata dei rispettivi montaggi.

Nel primo piano del marcatore, a 0,85, 1,30 e 1,95 s dalla rete, l’angolo fra il davanti della testa di Ferrero e l’obiettivo passa rispettivamente da 80,8° a 42,2°, da 78,2° a 43,8° e da 71,5° a 46,2°. Il volto si vede di tre quarti. L’avversario Butić resta in primo piano a destra.

## Misure del primo candidato durante il gol

Massimi letti da Three.js dopo il disegno su Chromium con WebGL software e viewport touch 844×390. La disposizione comprende 14 giocatori in acqua. In ciascuna colonna compare il massimo osservato, anche quando cade su un altro fotogramma. Il filmato completo contiene 384 fotogrammi a 20 fps, in H.264.

| Versione e fase | Fotogrammi nel filmato | Chiamate di disegno | Triangoli |
| --- | ---: | ---: | ---: |
| v1.40, gol ed esultanza | 48 | 70 | 145.160 |
| v1.40, tre riprese del tiro | 140 | 69 | 145.396 |
| v1.41, gol ed esultanza | 48 | 70 | 146.124 |
| v1.41, TV | 41 | 70 | 146.014 |
| v1.41, linea di tiro | 40 | 54 | 145.644 |
| v1.41, dalla porta | 40 | 51 | 136.831 |
| v1.41, panchina italiana | 27 | 42 | 139.382 |

Nella ripresa delle riserve il solo accappatoio con i giocatori in primo piano e gli altri posti visibili occupa una chiamata di disegno e 14.000 triangoli. La frequenza a cui sono campionate le immagini serve alla riproduzione del filmato. Le prestazioni su un iPhone fisico restano da misurare.

Il filmato e i due fotogrammi usano il modello `panchina-atleta.glb` con SHA-256 `e8d4a7c008c21d090a9b004e32edab6f28ea484c80b2c248aba09f1b70c07b53`.

## Riferimenti dalle partite vere

- Nel primo filmato, da **1:19 a 1:24**, l’inquadratura passa dalla porta a Fatović che apre le braccia, poi ai compagni in panchina. Uno alza il pugno, un altro solleva entrambe le braccia, un terzo applaude. A 1:24 torna il campo largo. Il confronto con il gioco riguarda la durata della reazione e la varietà dei gesti fra le riserve. [Filmato della partita](https://photos.icloud.com/shared/album/0cc8ds8SS9uVAcOKB3HcGJLLg)
- Nel secondo, da **1:02 a 1:06**, uno stesso piano mostra palla in mano, distensione del tiratore, braccia del portiere e ricaduta. La regia del gioco riprende la continuità fra rilascio, volo e porta. In quel tratto gli spruzzi nascondono in parte il polso, per cui l’orientamento della mano si verifica separatamente contro il gesto del gioco in diretta. [Filmato della partita](https://photos.icloud.com/shared/album/005ZzrREDCOQ4ZH2PfXAc4ghw)
