# v1.81 — Schermate più semplici, con le stesse misure
Richiesta di Ale: «alleggerisci le schermate Tattica, Opzioni e Comandi ma stai attento al copy», «non ti devi inventare le cose», «la proporzione dei tasti nelle schermate … devono essere le stesse», «si devono capire in modo intuitivo e non perché le spieghi».
Regole uniche per i menu (`src/menu-regole.css`): due altezze per ciò che si tocca (52 e 44), quattro misure di testo, un solo tasto pieno per schermata. `npm run regole-menu` le controlla su tutte le schermate, in piedi e in orizzontale, insieme al numero di parole.
Tattica, Uomo in più, Comandi e Opzioni rifatte: si vede il disegno, una frase intera solo dove serve. Via i nomi inventati (Mezzo, Punto, Arco e appoggi, Falso centro): restano quelli del manuale FIN e di Ale, o il numero della posizione.
Cambi: niente visi uguali, i sette a semicerchio con la porta in alto e il portiere più indietro. Ognuno è un tondo con il numero: intorno l’energia, sotto i falli gravi, nell’angolo il voto della partita fin qui (verde bene, rosso male). Si sceglie chi esce oppure chi entra. Uomo in più: tre posti da riempire al posto della frase. Chi aiuta sul centroboa si tocca sulla lavagna. Training center: sotto ogni stella i punti che servono.
Comandi: il tasto F (B sul controller) è spiegato per quello che fa, «Fai entrare un compagno» e «Fai girare il centroboa».
Icona: torna l’illustrazione di prima («sembra una marionetta»). Su iPhone cambia solo togliendo il gioco dalla schermata Home e rimettendolo.
La partita non cambia. Tolti dallo schermo: caselle con i metri (i giocatori si trascinano) e il piano «Pali in movimento», che non faceva ciò che diceva il nome.
Prove in locale: `regole-menu` (nuova), `uomo`, `cambi`, `allenamento` e le altre legate alle schermate; serie completa nella PR.
Non fatto: ritmo «molto frenetico» e passaggi in acqua, nelle prossime versioni.
