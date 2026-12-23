# v1.68 — Finale punto a punto
Richiesta di Ale: «nell’ultimo minuto, se il risultato è in bilico, pubblico più forte, telecronaca più tesa e tabellone che lo sottolinea».
Quando: ultimo minuto del quarto tempo con le squadre pari o a un gol. A +2 finisce subito, se si riapre ricomincia.
Tabellone: il riquadro del tempo diventa bianco, con numeri più grandi e una riga che si consuma; negli ultimi 10 secondi segna i decimi e batte. All’inizio compare «Ultimo minuto».
Pubblico: a ogni attacco si alza un’ondata di tifo, sempre più forte; negli ultimi 10 secondi non si ferma più. Boato del gol più forte. Al fischio finale applausi in tutte le partite, e un boato se era in bilico: prima finiva nel silenzio.
Telecronaca: pause più corte e quasi 80 frasi già registrate per i finali stretti («Fischio sul finale di una gara in bilico»), che la regia non sceglieva quasi mai. Nessuna nuova registrazione.
Numeri: falli e parate dell’ultimo minuto con frasi da finale stretto dallo 0% al 100%; da 17 a 20 frasi al minuto. Volume di picco −6 dB, senza distorsioni. Otto partite del computer identiche a prima.
Verifiche: lint, prova nuova `npm run finale` (regole, tribuna, frasi, tabellone su quattro schermi), suoni, telecronaca, tabellone, pubblico. La serie completa gira nella CI; l’esito viene aggiunto qui quando finisce.
Non fatto: la voce non dice «ultimo minuto», perché non esiste quella registrazione. Il tifo usa sempre la stessa registrazione, presa da punti diversi.
