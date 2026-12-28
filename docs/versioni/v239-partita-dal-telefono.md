# v2.39 — Partita dal telefono e selezione del gamepad sulla TV
Con il QR o il codice a otto caratteri, la partita gira sul telefono. La Smart TV riceve video, audio e tabellone. Chi vuole usare il motore 3D del televisore può sceglierlo prima del collegamento.
Con il gamepad associato al telefono, sul televisore vedi la voce selezionata e dove portano la croce e la levetta. Puoi scegliere le squadre, regolare la durata dei tempi e riprendere dalla pausa guardando la TV.
Un tocco sul telefono riattiva i comandi touch. Una nuova pressione sul gamepad riprende la selezione.
In prova con due browser, la TV dotata di WebGL2 ha aperto zero contesti 3D e ha riprodotto il video del telefono. Con WebGL disabilitato si vedono la vasca e i giocatori. Sul canale audio arrivano il fischio e la telecronaca del gol.
Il tasto evidenziato in pausa coincide con quello che il gamepad conferma sul telefono. [Fotogramma ricevuto sulla TV](../verifiche/v239/selezione-gamepad.webp)
La build pubblicabile apre il QR sia dalla radice sia dal percorso di GitHub Pages senza scaricare il motore 3D. Le prove coprono anche i comandi touch e il ritorno alla stessa partita in modalità TV locale.
A 120 Hz simulati il telefono legge 120 volte il gamepad e disegna 30 immagini durante la diretta. La TV mostra risoluzione e dati disponibili sul collegamento.
Nel banco WebRTC su rete locale la mediana dal tocco al video è scesa da 106–120 a 90–97 ms nei due giri. A 950 kbit/s si sono ancora osservati ritardi superiori al secondo. [Metodo, misure e limiti della prova 3D](../verifiche/v239/sonda-diretta.md)
La fluidità sull’iPhone 14 Pro collegato a una Smart TV fisica resta da misurare.
