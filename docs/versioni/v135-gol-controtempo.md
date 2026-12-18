# v1.35 — esultanze secondo il gol, sotto braccio e controtempo
Il marcatore ha gesti diversi per il pareggio, il +1 negli ultimi 30 s del quarto tempo e l’allungo di almeno quattro reti. Nei pareggi e nei sorpassi negli ultimi 30 s reagisce anche il suo portiere. Sul pareggio negli ultimi 10 s la regia mostra le sue braccia alzate e indica chi ha segnato.
Il replay conserva le tre riprese e il comando Salta. Identità e punteggio sono fotografati al gol, anche se durante il fermo un giocatore viene sostituito.
Sul tiro teso, Ale e il computer possono cercare spazio sotto il braccio alzato del portiere. Il gesto viene riconosciuto al gol se la palla attraversa il varco sotto il braccio mobile, dalla spalla alla mano.
Il controtempo può sfruttare il lato che il portiere sta lasciando, la sua ricaduta dopo una finta o una sospensione di 110 ms prima della frusta. La lettura rispetta la mira e lascia al portiere la possibilità di parare.
File principali: `varianti-tiro.js`, `tiri.js`, regia del replay, clip v12 e posa Plask. La v1.34 di Claude mantiene respinte, uscite e tap-in.
Nei dieci tiri predisposti, due gol sono passati sotto il braccio, un altro è entrato di lato, un tentativo è stato respinto e uno bloccato. Il fuori ritmo è finito in gol per il computer e in deviazione per il giocatore. [Scene in partita e misure grafiche](../verifiche/v135/README.md).
Lint, build e prove mirate superati. Su 37 fotogrammi disegnati il massimo è di 73 chiamate e 149.416 triangoli. I 14 giocatori hanno il corpo completo anche durante i due cambi.
La panchina ha sedute prive di riserve animate. Le frasi letterali sul sotto braccio e sul rilascio fuori ritmo sono disponibili in testo. Mancano le relative registrazioni con Algieba e Orus.
