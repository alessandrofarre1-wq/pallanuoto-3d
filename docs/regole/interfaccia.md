# Regole in vigore: piattaforma, schermo, interfaccia

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## Piattaforma, schermo, interfaccia
- Browser, grafica 3D solo Cartoon, avversario il computer, stile simulazione. Partita solo in orizzontale (in verticale «Ruota il
  dispositivo», gioco fermo); il menu si usa anche in verticale. Margini sicuri per notch e barre di Safari.
- Regia unica da ripresa TV (alta, di lato, verso la porta dove si gioca, più larga in ripartenza); ritmo unico (SPEED 1).
- HUD: tabellone in alto a sinistra con gli espulsi (nome e tempo) sotto; giocatore, schemi e cambi a destra; pannello del
  giocatore solo per 3 s dopo un cambio manuale e a inizio partita; CAMBI in basso al centro solo con un consiglio urgente o un
  cambio in corso (area di tocco 44 px); registro degli eventi dal menu di pausa; notifiche in stile telecronaca ai margini, mai al
  centro (`cronaca.js`); colori con significato fisso (oro = tu e azioni richieste, rosso = sanzioni e urgenza, ciano = servizio).
- Chiamate in parità: dopo5,5s dal possesso (compreso il viaggio), se la boa non è davvero servibile, scelte touch A/B/C/P in basso al centro (A/C/P normali, B con mano/abilità adeguate). Una scelta le nasconde; area44px, CAMBI rapido conservato; pausa nasconde le proposte. Il testo indica appoggio e avanzamento; i passaggi restano manuali.
- Energia del selezionato: «#N Cognome», barra e percentuale sempre visibili durante il gioco (v0.78, richiesta di Ale; riquadro su telefono 170 px, iPhone piccoli 152); posto/ruolo e statistiche restano temporanei. Vale in attacco e difesa, senza mostrare un pannello grande permanente.
- Replay del gol v1.00 (Ale: «prima farei l'esultanza e poi farei partire i replay con una regia accattivante»; «far vedere il gesto
  tecnico almeno tre volte da tre angolature diverse»; `TEMPI_REPLAY`, `RIPRESE_REPLAY`): 10,6 s, saltabili dall'esultanza in poi.
  Rete in diretta 0,6 s; esultanza dal vivo fino a 2,4 s (dentro i 2,6 s regolamentari del gol: il mondo continua) in primo piano a
  pelo d'acqua davanti al viso del marcatore, che esulta con una delle sette esultanze registrate (v1.04, sotto in Grafica; niente
  primo piano se è stato sostituito o a partita finita); replay a mondo fermo di
  7 s in tre riprese dello stesso gesto, ognuna dal rilascio alla rete: TV 2,8 s (orbita di circa 32° che scende), linea di tiro
  2,2 s (bassa dietro il tiratore, lontana dall'angolatura della TV), dalla porta 2,0 s (camera sempre sopra la vasca); lampo a ogni stacco,
  sigla con il logo prima e dopo il replay; poi 1,2 s di ripresa. Sovrimpressione GOL nell'esultanza, REPLAY con «2/3 · LINEA DI
  TIRO» e tacche nel replay. Risultato e premiazione aspettano diretta e replay. Prove `npm run replay` (i 18 casi passano a turno le sette esultanze) e `npm run replay-ui`. La
  camera misura il raggio grafico effettivo: palla almeno 4 px CSS in ogni ripresa, testa, mano e palla fuori dalle
  sovrimpressioni, viso dell'esultanza almeno 2× rispetto all'azione TV. La scala cartoon comune di palla e corpi viene dalle
  proporzioni, non dal test del replay; FOV conservato.
- Menu: home con logo C «Flusso», Partita veloce, Mondiali, Europei, Comandi, Informazioni; Squadre (formazione dei 7, strategie
  prepartita: sei preset e una personale, schemi dell'uomo in più) → Impostazioni (durata, difficoltà, arbitro) → Gioca.
- Testi (v1.13, Ale 8/12: «A volte ci sono delle descrizioni molto verbose ma un gioco normalmente non è fatto così. Le descrizioni
  sono essenziali e nel caso ci sono degli overlay se vuoi dare maggiori dettagli. Inoltre eviterei di inserire fonti o dati non utili
  alla comprensione del gioco»): una riga breve per voce; i dettagli in un riquadro che si apre a richiesta («i»); niente fonti
  (libri, manuali, tornei da cui vengono i dati), percentuali o misure che non servono a giocare. Le fonti restano nel codice e in
  `docs/`.
- Comandi (v1.13, «La schermata "Comandi di gioco" ha ancora la schermata vecchia e tasti superati»): schede Telefono, Tastiera e
  Controller, aperta quella del dispositivo in uso (controller collegato, schermo touch, altrimenti tastiera); foto della partita
  di oggi con i comandi a schermo (`node strumenti/foto-comandi.mjs`, poi conversione in `src/immagini/comandi.webp`);
  dettagli del tiro e degli schemi nel riquadro «i» (`comandi-vista.js`). Ogni cambio di tasti o di pulsanti aggiorna questa schermata.
