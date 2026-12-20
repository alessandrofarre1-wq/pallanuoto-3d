# Quando un gol diventa liberatorio

Il pareggio dopo uno 0–2 può liberare la tensione accumulata. Un pareggio dopo lo 0–1 può invece portare il marcatore a richiamare subito i compagni. Il replay conserva il punteggio, il tempo e il motivo dell’emozione nel momento esatto in cui il motore assegna il gol.

| Situazione di gioco | Lettura |
| --- | --- |
| Da due o più gol sotto al pareggio | Rimonta. Anche il successivo gol del sorpasso può completarla entro due possessi da 28 secondi. Se dopo il pareggio segnano gli avversari, riparte il conteggio dello svantaggio. |
| Prima rete della squadra dopo una lunga attesa | Primo gol che sblocca l’attacco, a patto che dopo la rete il margine sia tra −2 e +1. |
| Rete a lungo attesa dopo aver già segnato | Fine del digiuno, con lo stesso limite di punteggio. La rimonta ha la precedenza se entrambe le letture sono vere. |
| Rete che porta da +3 a +4, gol della bandiera su passivo pesante, serie di rigori | Il margine ampio conserva la sua esultanza composta. La serie finale continua a seguire la propria regia. |

La soglia scelta per il digiuno è di 90 secondi nei quarti da 2 minuti, 135 nei quarti da 3 e 180 nei quarti da 5 o 8. Si conta dal cronometro ufficiale, da un tempo al successivo. Sosta, time-out e replay non allungano l’attesa. Se mancano gol nella storia, il replay può sempre riconoscere il pareggio o il vantaggio decisivo dal tabellone e lascia aperta l’interpretazione della reazione. Si conservano solo l’ultima rete e il massimo ritardo della rincorsa per squadra.

Il replay conserva separatamente il tipo di gol e il motivo della reazione. Un pareggio in rimonta resta un pareggio, anche per la telecronaca. Il taglio sulla panchina resta riservato ai pareggi e ai vantaggi di una rete negli ultimi 30 secondi del quarto tempo.

**Verifica riproducibile.** `npm run gol-tiri-regole` esegue fra gli altri `tests/emozione-gol-v142.mjs`. La prova ha assegnato 90 reti con `goalScored` in 35 partite allestite e verificato un ulteriore rigore trasformato nella serie. Nei due pareggi dal −2 il tiro è partito da tre metri, ha superato il portiere sul lato opposto e la fisica ha assegnato la rete in entrambe le direzioni. La prova ha confrontato la notifica effettivamente ricevuta dalla cronaca con l’istantanea immutabile del replay per Italia e Ungheria. Sono coperti i quattro formati dei tempi, la soglia al quarto di secondo, il time-out, il gol sulla sirena, il sorpasso decisivo dopo il pareggio, il ritorno in svantaggio e la nuova partita. Sono prove di logica su scene controllate.

**Varietà verificata.** La prova `tests/replay-contesto.mjs` controlla per entrambe le squadre tutti i 12 gesti del marcatore e i due del portiere. Il gesto verso gli spalti può uscire sul gol decisivo. Il lancio d’acqua a due mani può uscire sul pareggio o come sfogo liberatorio insieme ai due pugni. Per il vantaggio largo rimangono il saluto, il ringraziamento all’assist e la mano al cuore. La verifica usa i totali possibili sul tabellone: i pareggi hanno sempre un numero pari di gol e i vantaggi di una rete ne hanno uno dispari. Il selettore fa avanzare di una posizione il ciclo anche passando dal 2–2 al 3–3. Rivedere lo stesso gol restituisce lo stesso gesto.

[Guarda i due gol di Ferrero affiancati](emozioni-dopo-il-gol.mp4). Nella prima azione è trascorso poco dall'inizio della partita. Nella seconda il tabellone è ancora 0–0 nel terzo tempo. La prova imposta queste due situazioni iniziali e ripete lo stesso passaggio e tiro, senza imporre il gesto. La ripresa mostra 55 fotogrammi a 30 fps per caso. Il primo vantaggio produce un saluto; lo sblocco dopo l'attesa porta il giocatore a raccogliere i pugni e gridare. Massimi rilevati nei due primi piani a 844 × 390 in Chromium: 42 chiamate e 138.908 triangoli.
