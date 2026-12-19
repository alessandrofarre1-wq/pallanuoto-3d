# Una finta, due conclusioni

[Guarda il possesso prima e dopo · 11,35 s](azione-completa.mp4). Le prime due sequenze mostrano il possesso a velocità di gioco con la visuale TV in orizzontale. Il confronto ravvicinato affianca le due finte a velocità reale, sincronizzate sull’inizio della carica. Solo il dettaglio finale della beduina è rallentato a un terzo della velocità.

| Momento del possesso | v1.37 | v1.38 |
|---|---|---|
| Finta di Ferrero | Il portiere croato reagisce a 0,32 s. | Reagisce a 0,27 s. |
| Scelta dopo la finta | Ferrero prepara il tiro di polso a 0,45 s. | A 0,38 s sceglie il servizio. La boa si è spostata di circa 11 cm verso la spalla libera. |
| Rilascio | Ferrero tira a 0,83 s. | A 0,63 s Ferrero passa sull’acqua. Bruni si è spostato di circa 20 cm lateralmente. Alla stessa altezza del cronometro, prima restava al centro. |
| Ricezione | Il portiere trattiene a 1,15 s. | A 1,03 s Bruni riceve di schiena con il marcatore alle spalle. È circa 29 cm più di lato rispetto all’inizio della carica. |
| Conclusione | Il possesso italiano è terminato. | Bruni protegge la palla e inizia la beduina a 3,22 s. Rilascia a 3,53 s e segna a 3,70 s. |

In questa scena il corridoio verso la boa era già libero. Il movimento senza palla mantiene la posizione utile e il portatore la sfrutta. Il portiere può ancora parare il tiro. Un solo possesso controllato permette di vedere la scelta, mentre la sua frequenza in partita richiede più possessi.

## Riprodurre la situazione

Si confrontano il merge `6a70f65` della v1.37 e il motore della v1.38. La scena usa l’avvio di partita e la strumentazione del gioco, come in `tests/finte-carica-v111.mjs`. Italia e Croazia sono in parità numerica, nel secondo tempo, a 0–0. Restano 102 s di periodo e 16 s di possesso. L’Italia attacca verso X crescente. Entrambe le squadre usano Arco e appoggi con difesa in pressing. Nessun movimento di schema o sostituzione è in corso. I 14 giocatori partono a velocità zero con energia piena e possono muoversi, contrastare, passare e tirare.

| Giocatore italiano (indice del motore) | Posizione X / Z in metri | Posizione iniziale del suo marcatore |
|---|---|---|
| Portiere (0) | −11,80 / 0 | Portiere croato a 11,85 / 0 |
| Bruni (1) | 9,50 / 0 | 10,45 / −0,12 |
| Ala (2) | 10,30 / 5,60 | 10,50 / 4,60 |
| Ala (3) | 10,30 / −5,60 | 10,45 / −4,55 |
| Ferrero (4) | 6,00 / 2,50 | 7,55 / 3,37 |
| Esterno (5) | 6,20 / −4,20 | 7,30 / −3,60 |
| Esterno centrale (6) | 4,40 / 0 | 5,30 / −0,25 |

Le coordinate sono quelle del mondo, con la porta avversaria a X = 12,5 m. Le marcature seguono `MARK` del motore. Bruni, calotta 3, parte con la schiena alla porta. Ferrero, calotta 5, è orientato verso il centro della porta e tiene palla da 0,70 s.

La scena inizia quando Ferrero valuta un tiro per il motivo `pazienza`. Subito prima di `aiShoot(Ferrero, .78, false)` si riporta a 41 il seme del generatore del gioco (`s = (Math.imul(s,1664525) + 1013904223) >>> 0`, valore `s / 4294967296`). La carica, la finta, la risposta del portiere, le decisioni successive e i voli della palla sono prodotti dal ciclo di partita. Per preparare la stessa presa, prima del comando si lasciano assestare gli scheletri e la TV per 95 fotogrammi a gioco in pausa. Si usa il modello del gioco, con viewport da 844 × 390 e passi da 1/60 s. Il filmato usa un fotogramma ogni tre passi. In ripresa ravvicinata la simulazione produce gli stessi eventi e lo stesso risultato della diretta. Tempi e coordinate nella tabella provengono dai passi di simulazione.

Dopo la rifinitura del richiamo ampio e del gomito piegato, il confronto sulla build finale ha restituito immagini identiche pixel per pixel in 13 fotogrammi TV e 12 ravvicinati. Nei 234 passi simulati coincidono gli eventi, la posizione della palla e la posizione proiettata della mano di Ferrero, che qui finta di polso teso.
