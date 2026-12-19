# Regole in vigore: piattaforma, schermo, interfaccia

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## Piattaforma, schermo, interfaccia
- Browser, grafica 3D solo Cartoon, avversario il computer, stile simulazione. Partita solo in orizzontale (in verticale «Ruota il
  dispositivo», gioco fermo); il menu si usa anche in verticale. Margini sicuri per notch e barre di Safari.
- In Opzioni, dalla home o dalla pausa, si sceglie TV, Arena, Dietro la porta o Regia dinamica. La scelta si conserva sul dispositivo. TV è la visuale iniziale, il ritmo resta unico (SPEED 1). Eccezione v1.18 (spunto H): nel rigore con la squadra di Ale la camera passa con un taglio netto dietro il tiratore, con la porta al centro (`RIGORE_VISTA` in `grafica/render.js`: 9 m, 1,45 m d'altezza, campo visivo 22°), e torna con un taglio alla visuale scelta appena parte il tiro; mirino bianco sulla porta (più trasparente quando è largo), freccia e segno del passaggio nascosti.
- Opzioni → Qualità grafica permette di scegliere Automatica, Fluida, Bilanciata oppure Alta dalla home e dalla pausa. Automatica mostra anche il livello attivo. La preferenza si salva sul dispositivo.
- HUD: tabellone in alto a sinistra con gli espulsi (nome e tempo) sotto; giocatore, schemi e cambi a destra; pannello del
  giocatore solo per 3 s dopo un cambio manuale e a inizio partita; CAMBI in basso al centro solo con un consiglio urgente o un
  cambio in corso (area di tocco 44 px); registro degli eventi dal menu di pausa; notifiche in stile telecronaca ai margini, mai al
  centro (`cronaca.js`); colori con significato fisso (oro = tu e azioni richieste, rosso = sanzioni e urgenza, ciano = servizio).
- Nelle inquadrature frontali la barra del duello al centro si sposta sul margine sinistro, tra tabellone e levetta, per lasciare libera la zona davanti alla porta inquadrata. I pulsanti degli schemi di superiorità, quando aperti in frontale, stanno sul margine destro sotto il time-out.
- Chiamate in parità: dopo5,5s dal possesso (compreso il viaggio), se la boa non è davvero servibile, scelte touch in basso al centro (A/C/P normali, B con mano/abilità adeguate; v1.28 anche U uscita del centro e T taglio dell'ala, al massimo tre alla volta a rotazione). Una scelta le nasconde; area44px, CAMBI rapido conservato; pausa nasconde le proposte. Il testo indica appoggio e avanzamento; i passaggi restano manuali.
- Tattica in campo (v1.17, spunto C di Ale: «I cambi di tipo di difesa inseriamoli nella sezione tattica e al massimo lasciamo un
  tasto che compare per tornare a zona M o un rientro (che viene scelto nella sezione tattica) se il difensore di boa è in
  difficoltà (quindi quando la boa riesce a passare davanti). Stessa cosa per l'attacco: lascia solo la possibilità di chiamare
  schemi»): in parità in alto a destra resta solo il piano in uso («ATT: …» o «DIF: …»), che apre la scheda Tattica a gioco fermo;
  niente scelte di attacco o difesa in campo. Con l'uomo in più restano i tre schemi del 6c5 e la base. Il tasto della difesa di
  emergenza (oro, 44 px, in basso al centro, sopra CAMBI se c'è) compare quando il centroboa passa davanti al suo marcatore
  (`emergenza-boa.js`) e sparisce dopo la scelta o 1,2 s dopo la fine del pericolo.
- Menu tra i tempi e nel time-out (v1.17, spunto D di Ale: «tra un tempo e l'altro creiamo un menu di pausa che ti fa vedere le
  statistiche della partita e che ti può permettere di fare dei cambi e cambiare la tattica. Lo stesso menu lo puoi far vedere quando
  chiami il time-out»): si apre da solo a fine di ogni tempo (prima del conto alla rovescia) e 0,9 s dopo il fischio di ogni time-out,
  anche di quello del computer (in un time-out vero parlano tutti e due gli allenatori). Statistiche (tiri e tiri in porta, parate,
  superiorità e gol, rigori e gol, espulsioni, palle rubate, time-out rimasti, marcatori), Cambi, Tattica e Riprendi («Inizia il
  2° tempo»); dalla pausa lo apre «Statistiche». Non si apre nelle partite del computer da solo (`menuTempiAttivo`).
- Energia del selezionato: «#N Cognome», barra e percentuale sempre visibili durante il gioco (v0.78, richiesta di Ale; riquadro su telefono 170 px, iPhone piccoli 152); posto/ruolo e statistiche restano temporanei. Vale in attacco e difesa, senza mostrare un pannello grande permanente.
- Replay del gol v1.00 (Ale: «prima farei l'esultanza e poi farei partire i replay con una regia accattivante»; «far vedere il gesto
  tecnico almeno tre volte da tre angolature diverse»; `TEMPI_REPLAY`, `RIPRESE_REPLAY`): si può saltare dall'esultanza in poi.
  v1.35: sul pareggio negli ultimi 10 s del quarto tempo la camera mostra il proprio portiere e la fascia indica «Gol di» con il nome del marcatore.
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

## Posizione dei comandi e cambi in coda nella v1.37

La fila degli schemi rimane sopra lo spazio di CAMBI anche quando il consiglio scompare. In panchina, se tutti i sostituti consigliati sono già prenotati, compare «Nessun altro cambio consigliato». L’avviso sulla zona distingue il numero di calotta dalla posizione occupata.
