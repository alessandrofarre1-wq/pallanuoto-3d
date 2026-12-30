# v2.74 — Il rigore come nei video e la palla che parte dritta

Richiesta di Ale (30/12), con due video: nel rigore aspettare di lato con il braccio disteso in acqua, salire fino al costume e chiudere il tiro con busto e spalle; la palla che lascia la mano sembra «colpire uno scalino»; scegliere direzione e forza separatamente dal gesto, per non restare fermi in alto.
Gesto: tutto il corpo è ricopiato dai video fotogramma per fotogramma, compresi braccio d’appoggio, gambe e polso. Mano sempre sopra la palla (prima ci entrava anche di 4 cm), corpo in avanti dopo lo stacco, polso chiuso a 80°, spalla che tira davanti alla fine. I mancini fanno lo stesso allo specchio, il computer lo fa uguale.
Comando: si mira quando si vuole, tenendo TIRO cresce la forza e si resta in acqua; alzando il dito l’arbitro fischia e il movimento parte. Dal dito alla palla sempre 0,82 s, con un tocco o tenendo a lungo.
In porta: chi para legge il lato dalle spalle e l’altezza dalla palla ancora in acqua (più premuta = tiro alto).
Palla: in tutti i tiri e passaggi parte dalla mano e segue una linea sola. Piega massima fra due fotogrammi 1° (prima 5-19°), scarto dalla retta 3-4 cm, quasi tutto peso della palla (prima 9-22).
Equilibrio dei rigori: chi mira gli angoli segna 33 su 40 (reale 77-80%); in porta parate 28% a caso, 55% leggendo il corpo.
Prova nuova `npm run rigore-video`: destro, mancino e computer, fotogrammi di durata diversa, giunture, scatti e linea della palla.
Verifiche in locale: partita simulata del computer identica a quella della v2.72; passano le prove di rigore, tiri, passaggi, palla, parate, finte, replay ed esultanze, e il lint. Nel rigore al massimo 43 oggetti e 126.448 triangoli. La serie completa gira nella CI.
Non fatto: il tiro libero «alza e tira» con questo stesso movimento, e quello difficile solo ai campioni con estro. È la prossima PR.
