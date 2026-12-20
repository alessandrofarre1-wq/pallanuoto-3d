# v1.44 — Carriera del giocatore (versione base)
Richiesta di Ale: un percorso di carriera da giocatore con le nazionali di oggi, una base su cui costruire. Nella home c’è «03 Carriera».
Si crea l’atleta: nome, cognome, ruolo, mano, numero e nazionale. A 18 anni parte da una valutazione di circa 59, con 62 nelle tre statistiche chiave del ruolo.
La stagione è un girone all’italiana di sola andata con la propria nazionale e le 5 più vicine per forza: 5 giornate, 15 gare, 3 punti alla vittoria e 1 al pareggio. Le altre gare sono simulate con un caso proprio della carriera.
Ogni gara è una partita normale, con l’atleta titolare nel suo ruolo. Alla fine arrivano il voto (da 4 a 10, a mezzi punti), l’esperienza e le crescite. Il voto parte da 6, poi +0,7 per gol, −0,05 per tiro sbagliato, −0,5 per fallo grave, +0,4 per la vittoria e −0,3 per la sconfitta. Al portiere +0,12 per parata e −0,15 per gol subito. Sotto i 2 minuti in acqua senza azioni il voto non c’è.
Ogni 100 punti di esperienza si sale di livello e una statistica chiave guadagna 2 punti, a turno. I tre obiettivi della stagione (5 gol, 4 alla boa, 30 parate in porta; voto medio 6,5; primi tre posti) valgono 40 punti ciascuno. Nella prova un mezzo destro passa da 59 a 62 in una stagione.
La carriera, una alla volta, è salvata sul dispositivo. A fine stagione se ne apre una nuova con un anno in più.
Verifiche locali: lint, logica (`npm run carriera`, anche dentro `verifica`), menu nel browser (`npm run carriera-menu`, aggiunto al job «Menu, interfaccia e app»), home e desktop. Nuovo riferimento 1-menu con il terzo riquadro. CI: in corso alla consegna.
Non fatto: comandare solo il proprio atleta, aspetto su misura, convocazioni, coppe, trasferimenti e ritiro.
