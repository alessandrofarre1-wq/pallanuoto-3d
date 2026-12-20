# Rientrare fra un avversario e la porta

Il difensore dell’Italia parte 82 cm dietro il portatore croato. Tenendo la levetta verso la propria porta per due secondi, prima rimaneva contro la sua schiena. Con la correzione passa dalla spalla libera. Dopo **1,22 s** ha guadagnato il lato della porta e può continuare a difendere. Il croato conserva la palla e il gioco prosegue.

![Vista dall’alto dei due percorsi. A sinistra il difensore resta dietro l’attaccante. A destra gli nuota a fianco e torna verso la propria porta. Il grafico inferiore mostra in metri quando lo supera.](recupero-difensore.png)

La porta difesa è in alto, a 7,1 m dal portatore all’inizio della prova. Gli assi delle due viste hanno la stessa scala. Nel grafico in basso lo zero indica che i due centri sono alla stessa altezza lungo la direzione dall’attaccante al centro della porta. Il recupero richiede almeno 15 cm di vantaggio e una distanza dall’uomo inferiore a 1,45 m.

| Stessa levetta per 2 s | Prima | Dopo |
| --- | ---: | ---: |
| Vantaggio finale verso la porta | −0,79 m | +1,37 m |
| Minima distanza fra i centri dei giocatori | 0,80 m | 0,82 m |
| Massimo spostamento del difensore in un passo di 1/60 s | 0,6 cm | 2,7 cm |
| Falli o cambi di possesso | 0 | 0 |

Sono due simulazioni della stessa situazione preparata Italia–Croazia. Il test invia un tocco e uno spostamento sul joystick, applica il comando con la camera laterale e registra i centri dei giocatori dal motore a 60 Hz. Il portatore parte in attesa, libero di spostarsi per effetto del contatto. La prova completa comprende 74 situazioni. Con due altri avversari che chiudono entrambe le spalle, il difensore resta dietro anche dopo la correzione. Nelle quattro prove in scatto con il portatore in movimento raggiunge il lato della porta in 0,57–0,62 s. Quando invece il giocatore senza palla taglia più veloce, il difensore non riesce a recuperare la distanza di marcatura nei due secondi osservati. [Prova di regressione](../../../tests/recupero-difensore-v143.mjs)

Nello scatto di Serbia–Croazia del secondo tempo la consegna cambia mentre la palla passa da Vrlic a Susic. Dal riferimento di 2 min 54,5 s la Serbia impiega 1,03 s per avere il solo difensore selezionato sul portatore e un difensore entro due metri da ogni ricevente interno. La prova controlla che il riassetto avvenga entro la ricezione successiva. [Prova di pressing Serbia–Croazia](../../../tests/pressing-giocatore-v139.mjs)
