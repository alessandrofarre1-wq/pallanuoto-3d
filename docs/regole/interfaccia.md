# Regole in vigore: piattaforma, schermo, interfaccia

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## Piattaforma, schermo, interfaccia
- Browser, grafica 3D solo Cartoon, avversario il computer, stile simulazione. Partita solo in orizzontale (in verticale «Ruota il
  dispositivo», gioco fermo); il menu si usa anche in verticale. Margini sicuri per notch e barre di Safari. Dalla v1.51 in verticale il
  logo sta sotto la fascia dell'orologio anche aperto dalla schermata Home; dalla v1.53 lì le schermate sono alte quanto la parte
  che si vede (`100dvh`, lo schermo meno 59 px) e la home ci sta intera; dalla v1.54 la radice chiede lo schermo intero e nelle Opzioni c’è la prova del tocco (`docs/regole/app.md`). Dalla v1.52 dietro la home e la
  pausa, che hanno un fondo opaco, la piscina si disegna solo all'apertura e quando cambiano qualità, risoluzione, piscina o misure
  dello schermo (con la regia del gol a schermo si continua): sul telefono resta tempo per lo scorrimento dei menu.
- In Opzioni, dalla home o dalla pausa, si sceglie TV, Arena, Dietro la porta o Regia dinamica. La scelta si conserva sul dispositivo. TV è la visuale iniziale, la velocità della partita è unica: dalla v1.57 1,1 secondi di gioco per secondo vero (`SPEED` in `ritmo.js`; 1,3 nella v1.56, 1 prima). Nuoto, passaggi, palla e cronometri corrono insieme, quindi regole e bilanciamento in secondi di gioco non cambiano. Tiro, finte e carica di TIRO vanno invece sempre a 1,3 (`RITMO_GESTI`): l'orologio del gesto (`act.passo` in `tiri.js`) corre di più, con la stessa forma. I tempi del dito (`ALZA_TIRA.tenuta`, `RIGORE_TIRO.fermo`) sono scritti in secondi veri × `SPEED`. Dal gol alla fine del replay il tempo è quello vero; notifiche e tocchi dello SPRINT si contano in secondi veri; a 60 fotogrammi al secondo resta un solo aggiornamento per fotogramma. `window.__ritmo` serve solo alle prove che contano i fotogrammi. Eccezione v1.18 (spunto H): nel rigore con la squadra di Ale la camera passa con un taglio netto dietro il tiratore, con la porta al centro (`RIGORE_VISTA` in `grafica/render.js`: 9 m, 1,45 m d'altezza, campo visivo 22°), e torna con un taglio alla visuale scelta appena parte il tiro; mirino bianco sulla porta (più trasparente quando è largo), freccia e segno del passaggio nascosti.
- Controfallo v1.56 (Ale: «non si capiscono molto bene i controfallo»): ogni fallo in attacco passa da `annunciaControfallo` (`regole.js`). Due fischi (`fischioControfallo`), riquadro rosso «CONTROFALLO» con chi l'ha fatto, il motivo in parole semplici e «Palla XXX», che resta anche nella riga compatta e fino alla ripresa (massimo 5 s). Sul campo (`controfallo-vista.js`, solo HTML) prima il segno rosso sopra chi l'ha fatto (1,4 s di gioco), poi quello azzurro «PALLA XXX» sopra chi batte, con le frecce verso la porta da attaccare. Il fallo semplice resta neutro, con un fischio. Prova: `npm run ritmo`.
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
- Il replay è saltabile dal primo piano dal vivo. I primi 0,6 s restano sulla rete. Fino a 2,4 s si vede il marcatore, oppure il suo portiere se il pareggio arriva negli ultimi 10 s del quarto tempo. La fascia riporta chi ha segnato. Se il soggetto è uscito, la regia conserva la diretta.
- La ripresa TV mostra preparazione, rilascio, portiere e rete. La camera mantiene l'angolo durante il volo. Seguono le due letture al rallentatore dalla linea di tiro e dalla porta quando l'archivio contiene il distacco e il volo dello stesso tiro. Con immagini parziali si mostra la sola TV. La durata delle riprese dipende dal gesto. I tagli sono netti e la sigla apre e chiude il replay.
- Sul pareggio o sul vantaggio di una rete negli ultimi 30 s del quarto tempo, la coda può mostrare per 1,35 s le riserve di chi ha segnato. Dalla v1.55 la coda compare anche negli altri gol come variazione, circa uno su tre (`panchinaVariata` in `replay-regia.js`: dal numero del gol, dal tempo e dal cronometro, senza numeri casuali). Nel primo piano la reazione è sempre l’esultanza piena delle riserve; la reazione tranquilla dei gol normali resta solo nella diretta dal campo. Occorrono riserve disponibili e modello caricato. Durante il replay l'orologio di gara è fermo. Salta torna alla rimessa anche dalla panchina. La telecronaca riceve il tempo effettivo ancora disponibile.
- Su telefono la fascia del marcatore occupa una riga. I comandi degli schemi scompaiono e Salta resta accessibile. Le prove `npm run replay` e `npm run replay-ui` controllano riprese, margini, passaggio al gioco e identità del marcatore. La dimensione minima visibile della palla nelle tre riprese tecniche è di 4 px CSS.
- Menu: home con logo C «Flusso», Partita veloce, Mondiali, Europei, Carriera (v1.44, terzo riquadro; v1.48: creazione con il club, centro carriera con la stagione, prossima gara da giocare o simulare, competizioni, obiettivi, classifica di A1, calendario, bacheca, fine stagione con il cambio di club), Club (v1.46, quarto riquadro: Serie A1 e Champions League, poi la scelta del club con città e forza, «Inizia la stagione» e il centro torneo con classifica, giornata e serie dei play-off), Comandi, Informazioni (dalla v1.51 in fondo c’è la versione del prototipo, tolta dalla home); in verticale le schede «Continua» dei tornei salvati stanno su due colonne compatte e con tre o quattro tornei i modi scendono a 64 px, così Bacheca · Comandi · Informazioni restano nello schermo (v1.52; dalla schermata Home di iPhone, dove si vedono 59 px in meno, con tre o quattro tornei la home si stringe ancora, v1.53); Squadre (v1.52: sezioni Nazionali, Champions League e Serie A1 sopra le bandiere, in orizzontale in colonna a sinistra; frecce nella sezione della squadra; nazionali e club non si incontrano: scegliendo un club contro una nazionale, o il contrario, l’altra squadra torna all’ultima scelta di quel tipo o alla prima della sezione; la striscia scorre di lato e lascia scorrere la pagina; formazione dei 7, strategie
  prepartita: sei preset e una personale, schemi dell'uomo in più) → Impostazioni (durata, difficoltà, arbitro e, dalla v1.47, piscina:
  sei impianti nella partita veloce, bloccata con la nota «Decisa dalla competizione» in tornei e carriera) → Gioca.
- Testi (v1.13, Ale 8/12: «A volte ci sono delle descrizioni molto verbose ma un gioco normalmente non è fatto così. Le descrizioni
  sono essenziali e nel caso ci sono degli overlay se vuoi dare maggiori dettagli. Inoltre eviterei di inserire fonti o dati non utili
  alla comprensione del gioco»): una riga breve per voce; i dettagli in un riquadro che si apre a richiesta («i»); niente fonti
  (libri, manuali, tornei da cui vengono i dati), percentuali o misure che non servono a giocare. Le fonti restano nel codice e in
  `docs/`.
- Comandi (v1.13, «La schermata "Comandi di gioco" ha ancora la schermata vecchia e tasti superati»): schede Touch, Tastiera e
  Controller, aperta quella del dispositivo in uso (controller collegato, schermo touch, altrimenti tastiera); foto della partita
  di oggi con i comandi a schermo (`node strumenti/foto-comandi.mjs`, poi conversione in `src/immagini/comandi.webp`);
  dettagli del tiro e degli schemi nel riquadro «i» (`comandi-vista.js`). Ogni cambio di tasti o di pulsanti aggiorna questa schermata.

## Posizione dei comandi e cambi in coda nella v1.37

La fila degli schemi rimane sopra lo spazio di CAMBI anche quando il consiglio scompare. In panchina, se tutti i sostituti consigliati sono già prenotati, compare «Nessun altro cambio consigliato». L’avviso sulla zona distingue il numero di calotta dalla posizione occupata.

## Comandi touch su tablet in orizzontale

Su uno schermo tattile con almeno 860 × 520 pixel CSS utili, TIRO e PASSA misurano da 84 a 112 px, gli altri tre tasti da 66 a 86 px e la leva da 144 a 196 px. Il primo tocco della leva parte sopra la fascia riservata alla navigazione di sistema. Una volta iniziato, il trascinamento funziona anche se il dito si avvicina al bordo. La fila degli schemi rimane sopra CAMBI e il pulsante di emergenza usa la stessa fascia. La distanza dell’ultima fila dal bordo è da 44 a 76 px oltre al margine segnalato dal sistema, sia nel browser sia quando il gioco è installato.
