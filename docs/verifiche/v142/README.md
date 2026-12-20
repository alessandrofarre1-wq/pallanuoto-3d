# Replay di un gol del vantaggio, Italia–Croazia

[Guarda il confronto prima e dopo (MP4, 19,2 s, 1,83 MB)](replay-prima-dopo.mp4) · [Guarda la panchina italiana nel replay del gol (JPG)](panchina-italia.jpg)

Nel confronto le etichette «v1.40» e «v1.41» identificano la base e il primo candidato replay al momento della registrazione. Il candidato è confluito nella v1.42 dopo il merge del giro di palla di Claude.

Italia e Croazia sono sul 9–9 a 22 secondi dalla fine del quarto tempo. L’Italia ha la palla e attacca verso destra. Il passaggio dal centro del perimetro arriva a Ferrero, numero 5. Ferrero finta, tira e segna il 10–9 a 20,15 secondi dalla fine. Il punteggio e il nome del marcatore provengono dal motore.

Il confronto ripete la stessa azione in Chromium touch a 844×390. La disposizione iniziale, il punteggio, il cronometro, il passaggio, la finta e il comando di tiro sono predisposti per riprodurre la situazione. Il motore fa nuotare i giocatori, risolve la ricezione, il comportamento del portiere, il volo, l’esito e avvia il normale replay della partita. Nel campione scelto il seme casuale è 3. Con i semi 1 e 2 lo stesso comando di tiro non produce un gol.

La simulazione avanza a 60 Hz. Il filmato campiona un fotogramma ogni tre aggiornamenti dal disegno effettivo della partita, alla velocità della regia. I titoli aggiunti sotto l’immagine identificano versione e ripresa. L’esportazione del campo 3D esclude le sovrimpressioni dell’interfaccia e l’audio.

La v1.40 presenta tre riprese del tiro in 7 s, precedute da 2,4 s fra rete ed esultanza. I due riferimenti fisici della prova sono la posizione di tiro (x 7,45 m, z 2,97 m) e l’attraversamento della linea di porta del pallone (x 12,62 m, z −0,10 m al primo aggiornamento oltre la linea).

## Cosa si vede nel confronto

La v1.41 dedica a questo tiro circa 2,05 s in TV, 2 s sulla linea di tiro e 2 s dalla porta. Seguono 1,35 s sulle cinque riserve italiane in azzurro. Il tempo della partita resta quello della rete durante le riprese. La dimostrazione ripete il tiro dall’inizio per ogni versione, con la durata dei rispettivi montaggi.

Nel primo piano del marcatore, a 0,85, 1,30 e 1,95 s dalla rete, l’angolo fra il davanti della testa di Ferrero e l’obiettivo passa rispettivamente da 80,8° a 42,2°, da 78,2° a 43,8° e da 71,5° a 46,2°. Il volto si vede di tre quarti. L’avversario Butić resta in primo piano a destra.

## Misure durante il gol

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

La prova delle divise ripete lo stesso primo piano per le due nazionali a 1.000×600. [Accappatoi di Italia e Croazia](panchine-italia-croazia.jpg)

## Riferimenti dalle partite vere

- Nel primo filmato, da **1:19 a 1:24**, l’inquadratura passa dalla porta a Fatović che apre le braccia, poi ai compagni in panchina. Uno alza il pugno, un altro solleva entrambe le braccia, un terzo applaude. A 1:24 torna il campo largo. Il confronto con il gioco riguarda la durata della reazione e la varietà dei gesti fra le riserve. [Filmato della partita](https://photos.icloud.com/shared/album/0cc8ds8SS9uVAcOKB3HcGJLLg)
- Nel secondo, da **1:02 a 1:06**, uno stesso piano mostra palla in mano, distensione del tiratore, braccia del portiere e ricaduta. La regia del gioco riprende la continuità fra rilascio, volo e porta. In quel tratto gli spruzzi nascondono in parte il polso, per cui l’orientamento della mano si verifica separatamente contro il gesto del gioco in diretta. [Filmato della partita](https://photos.icloud.com/shared/album/005ZzrREDCOQ4ZH2PfXAc4ghw)
