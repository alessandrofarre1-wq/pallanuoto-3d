# Le quattro visuali di WATERPOLO 7

Dietro la porta segue la metà in cui si gioca. La distanza si regola durante i rilanci e il verso sullo schermo resta costante al cambio di possesso. La prima tavola mostra lo stesso istante di Italia–USA nelle quattro visuali, con i comandi touch a 844×390.

![Confronto fra Arena, TV, Dietro la porta e Regia dinamica](quattro-visuali.webp)

Nel confronto seguente il primo possesso è il fotogramma 1100, lo stesso dell’immagine di Ale. Il diametro del pallone passa da 3,05 a 6,96 pixel CSS e la parte emersa del portatore da 9,95 a 22,96 pixel in altezza. Nel possesso difensivo al fotogramma 2550 si leggono la porta vicina e le ali. In entrambi i fotogrammi la porta inattiva è fuori campo e palla, portiere attivo, boa e ali sono liberi dai comandi.

![Stessa azione prima e dopo il taglio, con un possesso in difesa](frontale-meta-campo.webp)

La sequenza seguente mostra lo scatto, la ripartenza, il tiro sul palo e il recupero del rimbalzo della partita. L'ultimo fotogramma viene da una prova separata. In quella prova il portatore ottiene la superiorità e chiama time-out con i comandi del motore. La regia passa dalla laterale alla frontale durante l'interruzione, conserva l'asse quando il possesso cambia e torna alla laterale al successivo time-out della squadra avversaria.

![Scatto, ripartenza, tiro, rimbalzo e superiorità dopo il time-out](regia.webp)

Alla prima ricezione, con gli schemi del 6 contro 5 aperti, la scelta «Doppio lato» si trova sul margine destro. Palla, ali, boa e portiere restano visibili. [Confronto con i comandi a schermo](frontale-superiorita.webp)

Nel filmato il carrello parte durante il time-out con l’uomo in più. La clip mostra fotogrammi consecutivi del gioco campionati a 15 fps. [Guarda il cambio di visuale](regia-timeout.mp4)

| Visuale | Diretta | Rete, esultanza e replay | Due cambi contemporanei |
| --- | ---: | ---: | ---: |
| TV | 72 / 149.474 | 70 / 149.336 | 73 / 149.411 |
| Arena | 69 / 149.461 | 70 / 149.459 | 71 / 149.497 |
| Dietro la porta | 70 / 149.387 | 70 / 149.392 | 70 / 146.772 |
| Regia dinamica | 69 / 149.461 | 70 / 149.392 | 72 / 149.485 |

Le due cifre in ogni casella sono i massimi distinti di chiamate di disegno e triangoli. Per ciascuna visuale sono stati campionati 50 fotogrammi di diretta, 9 della presentazione del gol e 15 con le due riserve in vasca. La prova del time-out aggiunge 8 campioni. I 14 corpi completi sono presenti in tutte le scene. Gli FPS sul telefono fisico restano da misurare.

Il seme 33 riproduce Italia–USA in Chromium con WebGL software. Ai punti di controllo coincidono punteggio, palla e posizioni dei 14 giocatori nelle quattro viste e con la v1.31. Coincidono anche posizione, rotazione e focale della TV fra le due versioni. Il JSON riporta le build e i fotogrammi effettivamente misurati. [Misure](misure.json)

La registrazione precede l’integrazione della PR #113 sulla difesa. Per riprodurre gli stessi eventi e fotogrammi usare il gioco e la sonda del commit `77a1583`. Dopo la build eseguire `node strumenti/foglio-visuali.mjs --dist=dist --uscita=/tmp/visuali`. Per controllare il portiere e il riquadro nella frontale aggiungere `--solo-hud --modi=porta`.
