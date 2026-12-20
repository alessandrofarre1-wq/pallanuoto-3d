# Visuale TV su telefono

A metà campo il portatore occupa più spazio. Nell’attacco schierato la diagonale passa da 11,9° a 3,5° in entrambi i versi. Sul passaggio all’ala vicina la regia lascia visibili la mano, il pallone, un appoggio e la porta attaccata. [Confronto v1.42 e v1.43](camera-tv.jpg)

## Scala nell’avanzamento e al tiro

Le due versioni riprendono le stesse posizioni dei giocatori con i comandi su schermo. Ogni misura indica quanti pixel CSS occupa un metro lungo la linea di nuoto, alla quota dell’acqua accanto al portatore.

| Schermo | Porta attaccata | A metà campo, prima → dopo | In fascia bassa, prima → dopo |
|---|---|---:|---:|
| 844 × 390 | Destra | 26,4 → 32,7 | 33,8 → 34,1 |
| 844 × 390 | Sinistra | 26,3 → 32,7 | 34,2 → 38,9 |
| 667 × 375 | Destra | 25,4 → 31,5 | 31,2 → 31,7 |
| 667 × 375 | Sinistra | 25,3 → 31,4 | 31,6 → 25,4 |

Sul formato più stretto, con attacco a sinistra, servono più metri di campo per lasciare visibili la fascia bassa e i giocatori lontani sotto al tabellone. La porta opposta resta fuori dall’inquadratura in tutti e quattro i casi di attacco schierato. Negli otto fotogrammi v1.43 il massimo è 69 chiamate e 146.116 triangoli. Sono misure del renderer in Chromium mobile emulato.

## Dal passaggio in volo alla conclusione

La scena riproducibile prepara i due schieramenti e richiede un cambio volante della squadra di casa. La simulazione esegue il passaggio, la presa e il tiro da un’ala a 8,7 m dall’asse centrale. Al lancio e alla presa sono presenti i pulsanti degli schemi e il cambio in corso. Durante il volo gli schemi scompaiono e la camera continua a tenere libero il posto in cui torneranno. [Fotogrammi del passaggio e della ricezione nei due versi](camera-comandi.jpg)

La misura usa i rettangoli dei pulsanti nel DOM e la proiezione della palla disegnata, del polso dominante e della testa. Comprende un margine per l’ingombro di mano e calotta e il raggio della sfera. In volo considera anche l’ultimo posto degli schemi.

| Schermo | Porta attaccata | Margine minimo palla | Mano | Calotta | Massimo spostamento camera in un fotogramma a 60 Hz |
|---|---|---:|---:|---:|---:|
| 844 × 390 | Destra | 29,5 px | 15,0 px | 24,1 px | 0,080 m |
| 844 × 390 | Sinistra | 33,6 px | 14,6 px | 22,1 px | 0,103 m |
| 667 × 375 | Destra | 25,5 px | 13,9 px | 21,6 px | 0,134 m |
| 667 × 375 | Sinistra | 29,6 px | 13,6 px | 20,0 px | 0,115 m |

La sequenza include chiusura e riapertura di CAMBI prima del tiro. Per riprodurla eseguire `node tests/chiamate-attacco-v070.mjs --solo-layout --foto=/tmp/camera-v143`. Le altre prove della visuale includono 7.080 proiezioni, il recupero del pallone fuori, la battuta, i due versi d’attacco e i cambi di possesso.
