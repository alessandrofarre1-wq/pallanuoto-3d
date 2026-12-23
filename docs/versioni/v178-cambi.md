# v1.78 — Schermata dei cambi: la vasca, i visi, un tasto solo
Richiesta di Ale: «Rendiamo un po' più carina e funzionale la schermata dei cambi? … facciamo vedere il viso dei giocatori oppure la loro posizione in campo … non ha neanche senso che ci sia un wall of text e che … schiaccio cambia finché non c'è più nessuno da cambiare.»
Cosa cambia: al posto degli elenchi c’è la vasca con i sette al loro posto, ognuno con il suo viso, il numero e la barra dell’energia. Accanto a chi conviene cambiare c’è, in un cerchio giallo, il viso di chi entrerebbe.
Un tasto solo: «Cambia gli stanchi» (o «Fai i cambi consigliati») con il numero dei cambi li prepara tutti in una volta e poi diventa «Riprendi». «Annulla» li toglie. Prima servivano un tocco per ogni cambio e poi il ritorno indietro.
A mano: si tocca chi esce, la panchina si mette in ordine dal più adatto (bordo giallo) e si tocca chi entra. I numeri dell’atleta compaiono solo per chi si tocca.
Dal menu di pausa e fra un tempo e l’altro il tasto Cambi dice già se serve: «3 giocatori da cambiare», «2 cambi pronti», «Nessuno da cambiare».
I visi sono quelli veri del gioco (barba, carnagione, calottina, numero), disegnati una volta sola con il modello dei giocatori e poi tenuti (`grafica/ritratti.js`). In partita non pesano nulla.
Il consiglio non cambia: stanchi sotto il 50%, chi ha due falli gravi, chi renderebbe meno di una riserva dello stesso reparto.
Prove in locale: `npm run cambi` (nuova: visi, un tocco per tutti, scelta a mano, annulla, riprendi, cinque schermi senza niente fuori o coperto) e le altre legate alla schermata. Esito della serie completa nella PR.
Non fatto: lo stesso alleggerimento nelle altre schermate; il criterio (prima l’uso, poi la completezza) è scritto nelle regole dell’interfaccia.
