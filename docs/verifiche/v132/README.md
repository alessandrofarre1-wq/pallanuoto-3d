# Le quattro visuali di WATERPOLO 7

La prima tavola mostra lo stesso istante di Italia–USA nelle quattro visuali. È la schermata completa a 844×390, compresi i comandi touch. Nella frontale il riquadro del centroboa è sul margine sinistro e lascia libero il portiere vicino.

![Confronto fra Arena, TV, Dietro la porta e Regia dinamica](quattro-visuali.webp)

Nella seconda tavola si segue lo scatto, la ripartenza, il tiro sul palo e il recupero del rimbalzo della partita. L'ultimo fotogramma viene da una prova separata. In quella prova il portatore ottiene la superiorità e chiama time-out con i comandi del motore. La regia passa dalla laterale alla frontale durante l'interruzione, conserva l'asse quando il possesso cambia e torna alla laterale al successivo time-out della squadra avversaria.

![Scatto, ripartenza, tiro, rimbalzo e superiorità dopo il time-out](regia.webp)

Nel filmato il carrello parte durante il time-out con l’uomo in più. La clip mostra fotogrammi consecutivi del gioco campionati a 15 fps. [Guarda il cambio di visuale](regia-timeout.mp4)

| Visuale | Diretta | Rete, esultanza e replay | Due cambi contemporanei |
| --- | ---: | ---: | ---: |
| TV | 72 / 149.474 | 70 / 149.336 | 73 / 149.411 |
| Arena | 69 / 149.461 | 70 / 149.459 | 71 / 149.497 |
| Dietro la porta | 70 / 149.459 | 70 / 149.392 | 71 / 149.397 |
| Regia dinamica | 69 / 149.461 | 70 / 149.392 | 72 / 149.485 |

Le due cifre in ogni casella sono i massimi distinti di chiamate di disegno e triangoli. Per ciascuna visuale sono stati campionati 50 fotogrammi di diretta, 9 della presentazione del gol e 15 con le due riserve in vasca. La prova del time-out aggiunge 7 campioni. I 14 corpi completi sono presenti in tutte le scene. Gli FPS sul telefono fisico restano da misurare.

Il seme 33 riproduce Italia–USA in Chromium con WebGL software. Ai punti di controllo coincidono punteggio, palla e posizioni dei 14 giocatori nelle quattro viste e con la v1.31. Coincidono anche posizione, rotazione e focale della TV fra le due versioni. Il JSON riporta le build e i fotogrammi effettivamente misurati. [Misure](misure.json)

Per ripetere la partita, dopo la build eseguire `node strumenti/foglio-visuali.mjs --dist=dist --uscita=/tmp/visuali`. Per controllare il portiere e il riquadro nella frontale aggiungere `--solo-hud --modi=porta`.
