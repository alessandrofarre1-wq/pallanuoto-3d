# v1.70 — Tasti sullo schermo con controller e tastiera
Richiesta di Ale: «capire se si possano togliere i tasti dallo schermo se il programma si rende conto che è collegata la tastiera o il controller», e poi «non devono sparire tutti i tasti. La selezione dello schema di uomo in più o a uomini pari o il cambio volante devono rimanere».
Spariscono solo levetta, TIRO, PASSA, PALOMB., SPRINT e CAMBIA. Restano, e si toccano con il dito, schemi a uomini pari, uomo in più, difesa di emergenza sulla boa, CAMBI, tattica, T.O. e pausa.
Quando: al primo comando vero dato con il controller o con un tasto del gioco, perché il browser non dice prima che sono collegati. Tornano con un tocco sull’acqua, che non fa partire tiri, o se il controller si scollega. Toccare uno schema o CAMBI non li fa tornare.
Ogni schema e CAMBI mostrano il tasto che li sceglie: frecce della croce e View sul controller; Q W E (1 2 3 4 con l’uomo in più) e B sulla tastiera. La fila dell’uomo in più resta aperta. L’invito alla palombella compare dove stavano i tasti.
Nuovo sul controller: View fa il cambio consigliato, come B sulla tastiera (`comando-in-uso.js`, `input.js`, `hud.js`, `stile.css`).
Verifiche: lint, prova nuova `npm run senza-tasti` (controller finto, tastiera e tocchi veri, tre schermi e computer) e le prove di comandi, menu, schemi, tiro, rigori e replay che usano la tastiera. La serie completa gira nella CI; l’esito viene aggiunto qui quando finisce.
Non fatto: il Backbone vero lo prova Ale, compreso il tasto View, che iPhone potrebbe tenere per sé.
