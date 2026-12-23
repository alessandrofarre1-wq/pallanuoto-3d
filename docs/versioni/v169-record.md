# v1.69 — Record personali
Richiesta di Ale: «record personali: serie di vittorie, gol in una partita, miglior marcatore, rivincita contro chi ti ha battuto».
Dove: Bacheca, che ora ha due sezioni, Trofei e Record. Finché non ci sono trofei si apre sui record.
Cosa c’è: partite vinte, pareggiate e perse; vittorie di fila; gol e parate di un atleta in una partita; vittoria più larga; i primi cinque marcatori di tutte le partite. Accanto a ogni primato la gara, il giorno e la durata dei tempi.
Rivincita: chi ti batte resta in «Da battere» finché non lo batti, con il tasto che prepara la partita con le stesse squadre. Dopo una sconfitta in partita singola «Rigioca» diventa «Rivincita».
Schermata finale: un riquadro con al massimo due novità («Rivincita!», «Record di gol in una partita», «3 vittorie di fila»). La prima partita non annuncia nulla.
Contano tutte le gare giocate fino in fondo, anche di tornei e carriera; con i rigori vince chi vince la serie. Le gare simulate no.
Verifiche: lint, prova nuova `npm run record` (conti, sei schermi, salvataggio, rivincita), tornei, carriera, club, home, pagelle, rigori finali. La serie completa gira nella CI; l’esito viene aggiunto qui quando finisce.
Non fatto: le partite giocate prima di questa versione non ci sono, perché il gioco non ne teneva il conto. I record restano sul telefono dove si gioca.
