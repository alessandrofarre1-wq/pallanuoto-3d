# Quattro gesti ripetuti in vasca

[Guarda i quattro confronti, a velocità di gioco e al rallentatore](gesti-prima-dopo.mp4)

Il confronto affianca lo stesso gesto sulla v1.42 e sulla v1.43. Il rigore è ripreso di profilo dal lato della mano, a 60 immagini al secondo. Per gli altri tre tiri la camera rimane a tre quarti e le immagini sono campionate a 20 fps. La simulazione corre sempre a 60 aggiornamenti al secondo. Il filmato mostra ogni azione prima a velocità di gioco e poi a metà velocità. I tempi delle due colonne sono sincronizzati sul comando, perciò eventuali differenze nella durata del gesto restano visibili. Comandi a schermo, anello e contrassegni dei giocatori sono nascosti per leggere le mani.

In Italia–Croazia sono predisposte le posizioni iniziali. Bruni batte un rigore dai cinque metri tenendo premuto TIRO per circa 0,67 s. Nella seconda azione il ricevente parte a 7,15 m lungo il campo. Avanza verso la porta mentre il compagno lo serve. TIRO è già premuto mentre la palla viaggia. Seguono due conclusioni da fuori con Bruni che tira di destra e Carnesecchi di sinistra. Il motore disegna il gesto e risolve il distacco nei quattro casi.

| Tiro normale | Massimo giro delle spalle dopo il rilascio, prima | Dopo |
| --- | ---: | ---: |
| Bruni | 34,8° | 0,5° |
| Carnesecchi | 72,7° | 4,0° |

La misura segue la linea tra le spalle del modello rispetto alla direzione del giocatore alla superficie. È lo scarto massimo rispetto al fotogramma del rilascio nei successivi 0,4 s, misurato prima del cambio di camera.

Sul passaggio da fuori, tra il primo fotogramma in possesso del ricevente e il distacco trascorrono 0,40 s prima e 0,32 s dopo.

Nei quattro tiri il confronto tra l’ultimo centro della palla mostrato in mano e l’origine visiva del volo restituisce uno scarto massimo inferiore a 1 mm. Dopo il distacco il pallone avanza con la velocità del tiro. Le immagini usano una camera di verifica.

Al primo contatto sul passaggio il corpo inizialmente guardava verso il passatore, a 100,1° dalla direzione della porta. Ora lo scarto è di 3,4°. Tra il centro del pallone in arrivo e il centro atteso nella mano restano 20,3 cm sul primo aggiornamento e 2,8 cm un decimo di secondo dopo.

[Rigore di profilo, dalla mano sulla palla fino al distacco](rigore-presa-bassa.jpg)

Nel filmato dei quattro gesti, ripreso prima dell’ultima correzione alla pesca, il polso si trova 10,9 cm sopra il centro del pallone ancora in acqua. Durante la raccolta la differenza diventa 10,6 cm sotto. Nel caricamento dietro la testa il centro del pallone supera la sommità della calotta di 16,6 cm. La distanza orizzontale dal centro della testa verso la schiena è 21,3 cm. La misura della calotta usa i vertici animati del modello. Da quel fotogramma al distacco passano 0,08 s.

## Pesca del rigore sul modello animato

Il test `npm run rigore` segue a 60 Hz la presa sul palmo per ogni fotogramma, dall’attesa al rilascio, e misura l’angolo tra braccio e avambraccio. Usa il comando di tiro con mirino per Bruni (destro) e Carnesecchi (mancino), entrambi come tiratori CPU verso l’altra porta, un tocco breve del mancino e un rigore CPU contro il portiere umano. La serie finale comprende un tiro comandato negli ultimi due fotogrammi utili a cronometro di gara fermo.

Nella prima versione della PR #125, pur partendo da sopra e arrivando sotto, il palmo attraversava la palla tra queste due posizioni. Con Bruni e Carnesecchi al mirino il punto di presa arrivava a 3,27 e 3,35 cm dal centro di una palla di raggio 11,06 cm. La distanza misurata sul modello corretto è 10,74 cm durante il giro, la piccola differenza corrisponde allo spessore di pelle previsto tra il punto di presa e la superficie. Il centro della palla resta a 7 cm sul piano della vasca finché la mano la sostiene da sotto.

[Il rigore dalla chiamata al replay con la leva e il tasto TIRO](rigore-arcade.md) mostra la presa definitiva, il tiro a velocità di gioco e il confronto con la regia della v1.42.

Cento millisecondi prima del distacco i due tiratori manuali avevano già il gomito aperto di 145–146°, per poi richiuderlo a 117–118° proprio al rilascio. Nella verifica finale sono a 114–115° e lo distendono fino a 160°. Nei sei tiri il gomito si apre al massimo di 15,3° in un aggiornamento a 60 Hz. La frustata fa avanzare il pallone a 9,1–10,2 m/s nell’ultimo decimo. Nel campione storico la palla sale da 7 a 65 cm nel primo mezzo secondo di pressione.
