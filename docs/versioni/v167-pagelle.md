# v1.67 — Pagelle e migliore in acqua
Richiesta di Ale: «Pagelle e migliore in acqua: a fine partita un voto a ogni giocatore e il migliore premiato con la sua azione più bella».
Cosa cambia: a fine partita la schermata finale mostra il migliore in acqua con il voto e quello che ha fatto. Il nuovo tasto «Pagelle» apre i voti da 4 a 10 di tutti quelli entrati in acqua, con gol, assist, recuperi e parate.
Gli highlights della partita si chiudono con la sua azione più bella (un gol o una parata), annunciata da «Migliore in acqua» e dal voto. Se non c’è una sua azione da rivedere, il filmato è quello di prima.
Il voto parte da 6. Lo alzano gol, assist, recuperi, muri, espulsioni guadagnate, parate e vittoria; lo abbassano falli gravi, falli in attacco, palle perse, tiri sbagliati e gol subiti. Tiene conto della durata dei tempi. Lo stesso voto vale nella carriera.
Corretto anche un errore della carriera: i falli gravi contavano solo se l’atleta veniva sostituito. Il portiere nella media ora prende 6 (prima meno).
Numeri: in 6 partite da 3 minuti a tempo e in 3 da 8 la media dei voti è 6,5-6,6; il migliore ha quasi sempre fra 8,5 e 10. Otto partite del computer identiche a prima, numero per numero.
Verifiche: lint, prova nuova `npm run pagelle` (numeri e schermate su cinque misure di schermo), highlights con il premio, carriera, menu, tornei, club, tabellone, telecronaca, replay.
Non fatto: la telecronaca non nomina il premio, perché non esiste una registrazione con quelle parole. I pesi del voto sono stime: li giudica Ale.
