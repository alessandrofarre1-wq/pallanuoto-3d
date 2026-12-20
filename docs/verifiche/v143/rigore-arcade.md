# Il rigore dalla chiamata al replay

[Video affiancato della v1.42 e della v1.43](rigore-arcade-prima-dopo.mp4) · [Quattro fotogrammi della presa e del tiro](rigore-arcade-fasi.jpg)

Italia–Ungheria, primo tempo, 1:20 sul cronometro. La prova dispone l’attaccante italiano e il difensore ungherese a contatto in area e chiede al motore il rigore per intervento da dietro. Il gioco fischia e sceglie Bruni, calotta 3, destro. Lo schermo ha i comandi da telefono. La leva porta la mira a 1,42 m verso il palo e a 60 cm di altezza. Il dito tiene TIRO per 0,95 s. L’esito viene risolto dalla fisica. Le due colonne usano gli stessi contatti touch e lo stesso seme (118).

Il cartello iniziale è un fotogramma fermo. Il montaggio salta 1,83 s fra il fischio e la comparsa della mira. Si vedono poi il tiro a velocità di partita, una seconda vista di verifica a metà velocità e le due inquadrature di replay selezionate dal gioco. Il dettaglio laterale riprende la stessa esecuzione e permette di leggere le dita e il pallone durante la pesca. La simulazione avanza a 60 Hz. Le immagini della diretta sono campionate a 20 fps, il profilo a 30 fps e le riprese TV e LINEA DI TIRO a 15 fps. Il montaggio H.264 è a 30 fps.

In questa azione Bruni segna in entrambe le versioni. Il pallone lascia la mano 0,18 s dopo il rilascio del comando ed entra 0,20 s più tardi. Nel profilo della v1.43 a +0,12 s dalla pressione il palmo ha raggiunto il fianco della palla. A +0,17 s il suo punto di presa è 7,1 cm sotto il centro. A +0,70 s il centro del pallone si trova 10,4 cm sopra la sommità e 13,8 cm dietro il contorno posteriore della calotta, misurati sui vertici del giocatore in posa. Il pallone ha raggio 11,06 cm.

Si è usata una singola istanza Chromium con WebGL, comandi touch e viewport 720 × 354. Sui campioni della v1.43 il massimo in diretta è di 60 draw call e 147.995 triangoli. In replay si arriva a 52 draw call e 142.147 triangoli. I due massimi per fase sono riportati separatamente. La misura riguarda la scena acquisita, senza misurazione di FPS su un telefono fisico.

La verifica dopo la correzione della spinta laterale segue, a ogni aggiornamento, posizione del portiere, testa e due polsi. Su questo tiro il portiere è ancora al centro della porta al distacco. Nei tre fotogrammi che precedono il gol si sposta da 15 a 30 cm verso il palo. Il massimo scarto visibile a seguito dell’ultima revisione del gesto è 1,14 pixel nella ripresa LINEA DI TIRO. I sei fotogrammi sorgente della colonna v1.43 che inquadrano quel tratto sono stati acquisiti di nuovo. La presa di Bruni, la traiettoria e l’istante del gol coincidono.

## La prima immagine del replay

Il vecchio montaggio LINEA DI TIRO iniziava 0,80 s prima del distacco. Con questo tocco si perdevano circa 0,33 s all’inizio della pesca e il primo fotogramma mostrava il centro del pallone già a 54,9 cm sul piano della vasca. La v1.43 conserva il campione immediatamente precedente all’inizio della raccolta. La prima immagine della nuova ripresa mostra la mano aperta, 10,5 cm sopra il centro del pallone, ancora a 7,3 cm sul piano della vasca. Le immagini dei due replay sono allineate sull’inizio di ciascuna ripresa.

Il caso C3 di `npm run rigore-arcade` percorre anche la registrazione e la riproduzione di un gol dopo una pressione di 0,95 s. Verifica la finestra scelta e legge palla e presa nel momento in cui il renderer disegna il primo fotogramma di LINEA DI TIRO. Le misure del modello per mano destra e sinistra, tocco breve, tiratore CPU e serie finale sono raccolte nel [rapporto sui gesti](gesti.md).

## Il punto di mira nei due ruoli

La prova su viewport 844 × 390 misura un disco bianco di 7,0 pixel CSS e 9,6 pixel col bordo. Nel tiro di esempio, la leva lo porta alla coordinata orizzontale 510,1 e verticale 152,4. Nel ruolo del portiere parte al centro, con coordinata orizzontale 422,0 e verticale 178,5. Le due immagini in alto includono i comandi e tutta la porta. Sotto ciascuna compare un ritaglio della stessa immagine ingrandito due volte. [Tiratore e portiere](mirino-rigore.jpg)
