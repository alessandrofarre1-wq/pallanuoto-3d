# Serbia–Croazia, fascia bassa e pressing

## Portatore vicino ai comandi

Il confronto ricostruisce la situazione segnalata da Ale. Urosevic controlla il pallone sulla fascia bassa, le tre chiamate di schema sono aperte e il cambio Rasovic S. → Lazic è in corso. Il cerchio giallo indica il centro della palla proiettato sullo schermo, anche dove il pulsante lo copre. [Prima e dopo nella stessa immagine](fascia-prima-dopo.jpg)

| Schermo touch | Palla prima · x, y | Palla dopo · x, y | Inizio del menu dall'alto | Spazio fra centro palla e menu dopo |
|---|---|---|---|---|
| 844 × 390, porta a destra | 476, 361 | 479, 252 | 286 px | 34 px |
| 667 × 375, porta a sinistra | 264, 353 | 262, 243 | 271 px | 28 px |

Nel primo formato la calotta passa da y 355 a 254. La parte alta dei due pali è a y 82 e 108, e il riferimento a 75 cm sotto il portatore resta a y 280. Nel secondo formato la calotta passa da y 342 a 242.

Per riprodurre la disposizione, aprire la TV su schermo touch orizzontale. La Serbia è umana, sullo 0–2 al primo tempo, con 8 s sul cronometro, 20 s di possesso residuo e tre passaggi già completati. Applicare «Arco e appoggi», la zona croata e un cambio volante del compagno di indice 3. Usare le seguenti coordinate iniziali in metri, in ordine di indice del motore 0–6, portiere per primo. Per attaccare a sinistra invertire il solo asse x.

| Squadra | Coppie (x, z) |
|---|---|
| Serbia | (−11.8, 0), (10, 0), (9.1, 4.2), (9.3, −5.7), **(7.05, 8.7)**, (4.1, −5.4), (4.3, 0.3) |
| Croazia | (11.95, 0), (5.4, 0.4), (9.9, −4.9), (9.7, 3.8), (5.3, −4.6), (8.05, 8.05), (8.95, 1) |

Assegnare il controllo e il pallone al serbo di indice 4, Urosevic, con il 42% di stamina. Lasciare assestare la visuale per 164 aggiornamenti in pausa, quindi avanzare 12 aggiornamenti in gioco a 1/60 s. Menu e cambio vengono disegnati dall'interfaccia di partita. Per le verifiche di proiezione eseguire `node tests/visuali-partita.mjs`.

Su Chromium con touch, profilo automatico bilanciato e pixel ratio 1, i 12 fotogrammi a 844 × 390 includono i 14 corpi e un cambio volante. La v1.38 disegna 71 chiamate e 144.954 triangoli per fotogramma. La v1.39 arriva a 74 chiamate e 145.358 triangoli di picco. Nel fotogramma pubblicato sono 73 chiamate e 145.310 triangoli. Sono contatori WebGL emulati del carico di scena, senza misura degli fps su telefono fisico.

## Pressing dopo lo scatto

La lavagna riporta le posizioni restituite dal motore a 2:54,5 del secondo tempo sullo 0–2. La Croazia vince lo scatto e il giocatore umano porta il serbo n. 14 Martinovic incontro al portatore croato n. 4 Susic. La porta difesa è a sinistra. [Marcature prima e dopo](pressing-prima-dopo.png)

Nella v1.38 tre serbi arrivano entro 1,9 m da Susic. Due croati entro 8 m dal centro della porta hanno il difensore più vicino a oltre 2 m. Nella v1.39 alla stessa lettura di cronometro rimane sul portatore il solo Martinovic. Il croato n. 6 ha un difensore a 0,83 m, contro i precedenti 2,16 m. Il n. 10 conserva spazio a 8,31 m dalla porta. Le distanze servono a leggere il fotogramma e si riferiscono ai centri dei giocatori.

Riprodurre lo scatto con `npm run pressing-giocatore` e seme 139. Nei controlli aggiuntivi con semi 140 e 141 l'input è identico. Allo scatto la levetta dà un decimo di corsa verso la porta serba. Durante il possesso croato punta a 55 cm dal portatore sul lato della porta serba. Il riepilogo copre 28 s di simulazione a 60 aggiornamenti al secondo.
