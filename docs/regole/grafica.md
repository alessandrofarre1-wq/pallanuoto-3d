# Regole in vigore: grafica

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## Grafica
- Un solo modello per i pallanuotisti (il concept di Ale, v2 con espressioni; viso con i denti del pacchetto v12 dalla v1.04), colorato per squadra; aspetto dal database (pelle,
  capelli, barba, altezza, corporatura); calottine: squadra del giocatore bianca, computer blu scuro, portieri rossi; costumi con
  bandiera (nei club lo stemma disegnato dal gioco, v1.46); numero sulla cuffia; niente loghi veri di squadre o marchi.
- In partita il numero identifica l'atleta sulla calotta. Solo l'atleta controllato ha una piccola freccia avorio sopra la testa, sempre alla stessa altezza dalla testa disegnata (v1.94, `SOPRA_TESTA`). Il bordo sottile indica la stamina. La freccia scompare nelle riprese del gol e durante la mira del rigore arcade.
- Acqua unica disegnata, colori sott’acqua per profondità, contatti e scie dal movimento vero; qualità automatica che abbassa e recupera la risoluzione; riflesso della scena completa in Alta sui dispositivi senza touch. Arena con sedute, pensilina, corrimani, panchine e ufficiali, porte con pontoni/giunti e rete. Strutture in una mesh fusa e atlante 1024². Finiture v0.96 per tessera: acciaio, griglia, sedute, cimasa, pavimento, cemento e tessuti rispondono diversamente alla luce. Il solo intervento sui materiali conserva esattamente geometria, normali e UV; pubblico e arbitro aggiunti sotto sono una successiva richiesta di Ale.
- Piscina senza luogo v1.14 (Ale, 9/12: «gli striscioni vanno resi anonimi dal punto di vista geografico. Quella piscina non è un
  luogo»): nessun nome di città o località sugli striscioni (`arena.js`, `cartelloni`: «MILANO» → «FAIR PLAY»). I dintorni restano
  un'ispirazione senza nomi. Con i campionati di club (v1.47) ogni piscina ha il suo tipo d’impianto, i suoi colori di seggiolini e
  cartelloni, sempre senza nomi di città (vedi Impianti).
- Dintorni v1.00 (Ale: «sembra che sia sospesa nel vuoto»; «ispirati a quella di Recco a Punta Sant'Anna»; `grafica/dintorni.js`,
  `DINTORNI`): piscina all'aperto su una punta sul mare, ispirazione e non copia: mare, muri e scogli sotto il bordo, dietro la
  tribuna il paese ligure con campanile, viadotto e ulivi, poi l'Appennino; Portofino con Camogli a est, la costa verso Genova a
  ovest. Un solo oggetto (circa 1100 triangoli) con il cielo legato all'orizzonte, al posto di `scene.background`; nebbia 90/520 m
  (vasca, tribune e pubblico senza nebbia). Disegni con un hash fisso, mai `rndGrafica` (la sequenza di arena, corpi e acqua resta).
  Le tele si dipingono con il processore (`willReadFrequently`): con la tela accelerata il browser delle prove apriva la pagina in
  28 s invece di 4.
- Esultanza v1.00 (Ale: «nell'esultanza puoi utilizzare anche un modello con più triangoli»; `grafica/corpo-hd.js`, `ESULTANZA_HD`):
  nel solo primo piano dal vivo il marcatore è la sua maglia suddivisa dove la sagoma era spigolosa (8366 → 16.592 triangoli;
  vertici, uv, pesi e forme del viso originali, nessun file nuovo; con il viso v1.04 8365 → 16.779), solo se la scena senza pubblico
  resta sotto 136.000 triangoli con 4000 di margine; una scelta per esultanza, senza sfarfallio. Gioco e replay con il modello di sempre.
- Viso v1.04 (Ale: «il nuovo modello ha i denti e può aprire la bocca e cambiare espressione [...] si può prendere solo quella
  miglioria?»; `strumenti/viso-v12.mjs`): i modelli del pacchetto v12 non sostituiscono il nostro (più spigolosi; quello «replay»
  costa il 30% in più). Dal pacchetto solo interno della bocca e denti (423 triangoli come la bocca di prima, ogni vertice del
  pacchetto) e le forme `bocca_aperta`, `bocca_larga`, `sorriso_d`, `sorriso_s`; le altre 14 forme restano le nostre, tutte e 18 con
  le normali. Corpo, scheletro, pesi, immagine e calottine invariati; GLB SHA `599e6f2d…` (prima `8fd658a8…`). Bocca aperta al
  massimo 0,75 (`BOCCA_MAX` in `espressioni.js`). I due corpi leggeri dei cambi lasciano fuori la bocca.
- Esultanze v1.04 (Ale: «in più ci sono le esultanze»; `esultanza-registrata.js`, `ESULTANZA_REGISTRATA`, `dati/esultanze-v12.js`
  da `strumenti/estrai-esultanze-v12.mjs`): le sette esultanze del marcatore del pacchetto (braccio alzato, doppio pugno, pugno in
  alto, indica il compagno, schiaffo all'acqua, arco verso il cielo, carica e pugno; 1,6-3,4 s) sul corpo del gioco con il metodo
  del tiro Plask: ogni osso nella direzione anatomica della clip, spalle dal gioco più la salita della clip, bacino ≤ −16 cm,
  ginocchia ≤ −10, piedi ≤ −12, mancini allo specchio. Dal gol alla ripresa (rete, primo piano, replay): entrata 0,3 s dopo 0,06 s,
  uscita 0,15 s; «braccio alzato» si ripete. Scelta riproducibile per giocatore e numero del gol (hash, mai `rnd`/`rndGrafica`;
  `window.__esultanza` nelle prove). Primo piano: camera sullo spazio dei polsi di tutta la clip, stretta su testa e braccia,
  sempre sopra l'acqua. Mano che batte l'acqua a più di 1 m/s = evento `schiaffo` (gocce basse, sotto il viso). Corpi senza modello
  (`senzaCorpi`): posa calcolata di prima. Solo disegno: `p.J`, `p.ballW` e la partita invariati. Dita v1.06 (Ale: «le mani nelle esultanze sono flosce oppure hanno delle posizioni
  innaturali»; `MANI_ESULTANZA`): non quelle della clip (ventaglio rigido o pugno con il pollice lungo il polso) ma forme naturali
  con i tempi della clip: rilassata, pala nello schiaffo, pugno con il pollice sopra le dita, indice dritto quando indica; la sinistra
  chiude nel «doppio pugno» e indica nell'«arco verso il cielo». Prova `esultanza-dita` (in `tiro-registrato`), foglio
  `strumenti/mani-esultanze-foglio.mjs`.
- Esultanze secondo il gol (v1.35–1.36). Al gol si memorizzano punteggio, periodo, secondi e identità del marcatore. Nel sorpasso negli ultimi 30 s del quarto periodo può ascoltare la tribuna con la mano all’orecchio. Al pareggio può aprire le braccia e chiamare i compagni. I due tocchi sul cuore sono disponibili nel sorpasso, nell’allungo di almeno quattro reti e sui gol ordinari. Il richiamo esiste anche sui gol ordinari. Le sette clip del pacchetto v12 restano nel repertorio. La scritta «VANTAGGIO» descrive il risultato al momento della rete.
- Nei tocchi sul cuore il pugno destro ritorna due volte sul pettorale sinistro, anche per i mancini. L’ascolto della tribuna segue la mano dominante. Per quel gesto il primo piano preferisce il tre quarti dal lato della mano, oppure il fronte libero quando un altro atleta copre la visuale. Alla consegna della palla per la ripresa il marcatore esce dalla posa anche dopo Salta. Le nuove clip usano gambe in bicicletta e pose di busto, braccia, testa e dita preparate per questi gesti. Si rigenerano con `node strumenti/crea-esultanze-originali.mjs`. La prova dal gol al comando Salta è `npm run esultanze-originali` dopo la build.
- Nello schiaffo (v1.42) il gomito solleva il braccio sul fianco. Le spalle si caricano all’indietro e il busto accompagna la discesa prima della mano dominante, poi dell’altra. Ogni palma compressa sul pelo dell’onda solleva un solo ventaglio di gocce, nella direzione del colpo. L’intensità dipende dalla velocità della palma lungo la normale alla superficie. Dopo il contatto la mano frena, torna verso il pelo e riprende a remare mentre l’altra colpisce. La clip v12 resta conservata nel pacchetto sorgente.
- Viso del portiere v1.85 (Ale: «non ho capito perché il portiere sorride. L’ho notato anche nell’esercizio dei rigori»): in porta, nei
  rigori e dopo una parata resta concentrato; la gioia è solo nell’esultanza. Le espressioni a tempo finiscono anche quando `game.time` è
  fermo (`resta` in `espressioni.js`). Lo schizzo della parata nasce dove la mano tocca la palla, con poche gocce fini se è in alto (Ale:
  «non so cos’abbia davanti alla faccia»: partiva sempre a 40 cm dall’acqua, sulla bocca).
- Nei primi piani la mimica segue i tempi della singola esultanza. Nell’ascolto le labbra si raccolgono e si alzano le sopracciglia, nello schiaffo il giocatore espira sui due contatti, nel richiamo apre la bocca per chiamare. Nei tocchi sul cuore il sorriso affiora tra le battute. Le dodici clip, comprese le due del portiere, usano le 18 forme già presenti nel viso. Le espressioni sfumano al rientro della palla in gioco.
- Sul pareggio o sul +1 negli ultimi 30 s del quarto tempo reagisce anche il portiere in acqua della squadra che ha segnato. Le due clip del pacchetto v12 muovono il suo corpo in porta. Il primo piano dura 1,8 s. Sul pareggio negli ultimi 10 s del quarto tempo mostra il portiere che apre le braccia e la fascia indica «Gol di» con il nome del marcatore. Negli altri casi inquadra il marcatore. Se il soggetto è già uscito allo stacco, la regia cerca l'altro atleta della stessa squadra quando presente e coinvolto nel gol. «Salta» resta disponibile. Per le reazioni delle riserve vale la sezione «Riprese del tiro e panchine delle nazionali nella v1.42».
- Ambiente v0.97: pubblico veramente 3D dal pacchetto di Ale, massimo130persone. Cinque geometrie per modello: originale,4000,1200,300,180tri; mai sagome o piani per le persone. Originale esatto nei primi piani; il livello4000 protegge tutti i triangoli di testa/mani e il raccordo. PNG,23ossa,34clip per ciascuno dei4personaggi conservati; pose lontane su paletteHalf a60Hz (errore limitato a1,569mm, non una nuova animazione). Il dettaglio e la densità lontana si adattano al costo reale del resto della scena: nelle viste pesanti anche persone sopra38px possono scendere di dettaglio; non promettere originali a tutti. Pedate e file vuote davanti ai seduti lasciano spazio ai piedi delle pose originali. Fonti e strumenti in `dati-sorgente/` e `strumenti/prepara-pubblico-3d-v097.mjs`; atlante/impostori v096 rimossi dal runtime.
- Arbitro a bordo lontano, piedi a quota0,30m,z−13,55m, cammino verso l’azione. Gli8gesti/23ossa/materiali/cartellini del pacchetto sono conservati. Corpo1984tri da lontano,7864tri originali sopra80px (ritorno sotto72), stessa skin/mixer/texture. Dalla v1.59 il segnale non muove più la visuale TV; nessun taglio di camera in diretta. Non è sempre visibile se resta all’estremità opposta. `prepara-arbitro-dettaglio-v097.mjs` conserva la geometria originale con hash raw.
- Budget v097: corpi dei14atleti completi e rig invariati; solo sfere conservative per il normale frustum culling, dalle influenze reali delle ossa. Si aggiornano anche le due comparse storiche dei replay a cambio concluso. Preparazione di dettaglio/budget nel callback comune del draw, incluso primo fotogramma replay. Palla: stesso raggio/materiale/fisica,720tri sotto36px,1472tri nei primi piani sopra40px; scarto geometrico sotto0,3px alla soglia. Il pubblico usa il margine residuo fino149500tri; si riduce prima lo sfondo piccolo. I vincoli Ale restano stretti <100/<150000, nessuna deroga.
- Folla e arbitro ascoltano gli annunci veri della cronaca, con metadati nel terzo argomento degli ascoltatori, e modificano solo l'animazione. Il terzo fallo personale non diventa un cartellino rosso: il giallo segue l'evento reale, il rosso resta una clip disponibile senza nuova regola. Pausa/replay congelano l'ambiente. GLB, rig, pesi, clip Plask e volto del pallanuotista conservati (il viso cambia poi nella v1.04); i 23 giunti dell'arbitro appartengono al nuovo asset di contorno. Controlli e acqua conservati; la camera può rivelare il segnale dell’arbitro come indicato sopra. Verifiche e limiti nello stato corrente.

- Esultanza del portiere dopo una parata (v1.82, scelta da Ale; `grafica/esultanza-portiere.js`, `ESULTA_PARATA`): dopo una parata difficile (punteggio degli highlights da 60 in su, circa una su quattro) il portiere esulta per 2 s con le due clip registrate per lui, braccia larghe oppure pugno e urlo da 72 in su. Solo a pericolo passato: palla a un compagno lontano da lui o gioco fermo; smette se la palla torna agli avversari, se è vicina o se deve muoversi. Nei rigori finali e nelle sfide sempre. Solo disegno, partita identica (`npm run esultanza-portiere`).

## Finiture v1.25

- La luce riflessa viene precalcolata da un cielo all’aperto con bordo, tribuna e vasca. Pelle bagnata, cuffia/costume in tessuto e paraorecchie hanno risposte distinte nella stessa maglia. Le cuciture della cuffia sfumano con la distanza.
- Superficie e materiali immersi condividono le due onde lunghe. L’assorbimento dipende da profondità e angolo di vista, le caustiche sono proiettate e filtrate. Le scie hanno fronti irregolari, spezzati e meno opachi, filtrati per pixel. Su mobile il riflesso radente del bordo è analitico, mentre il riflesso della scena completa si attiva in Alta sui dispositivi senza touch.
- Le ceramiche hanno moduli da 25 cm e linee con terminali a T nello stesso materiale del fondo. Il pallone regolamentare ha pannelli gialli con fasce blu incrociate e inserti rosa, grana e solchi nella mappa RGBA della gomma. Il contrasto dei pigmenti aumenta quando la sfera occupa meno di 22 px CSS e raggiunge il massimo a 8 px. Il suo diametro resta di 22,12 cm.
- Arena con pietra, sedute e pannelli riveduti, ombre statiche dalla geometria delle strutture in una maschera 512×256 e ombra della pensilina per vertice. Le reti cedono al centro con nodi e filo intrecciato, conservando l’apertura regolamentare.
- Il cielo dipinto occupa la fascia libera dell’atlante dei dintorni, con nubi e foschia continue sul giro completo. Versanti, palme, mare e scogli hanno più profondità pittorica. La geometria dei dintorni resta identica.
- Validazione e confronti della stessa azione in `docs/verifiche/v125/`. Le misure Chromium dei limiti grafici non sostituiscono la misura degli FPS su iPhone.

### Corsie e pozzetto

Le corde laterali proseguono fino alla parete di fondo. Le corde di fondo vanno dal palo alla parete laterale e incrociano quelle laterali. Sul lato delle panchine, a entrambe le estremità il pozzetto rosso comincia sulla linea di fondo e si estende per 1,70 m dietro di essa. Il prolungamento della corsia laterale incontra le due corde rosse trasversali. Il punto di attesa dell’espulso si trova a 0,85 m dietro il proprio fondo e 1 m oltre la linea laterale.

### Pubblico, tribuna e acqua (v1.31)

- I quattro modelli del pacchetto usano i colori dei PNG originali nella luce dello stadio. L’ombra della pensilina dipende dal posto. Le varianti della tinta del tessuto lasciano visibili le stampe. Un gol fa reagire i settori secondo la squadra e la distanza dall’azione.
- Sul fondo della vasca l’ombra degli atleti segue la posa visibile, incluse le comparse dei cambi. Nel replay si proietta dalla posizione registrata di busto e arti. La palla in volo mantiene un riferimento morbido a pelo d’acqua.
- Fondo e superficie condividono la tessera ottica delle increspature. I riflessi si attenuano con la distanza e le scie si aprono nella direzione del nuoto.
- Arena. I 22 pannelli degli schienali si estendono fino alla pedata, con mensola e piastra dipinte in una cella libera dell’atlante. Le sedute larghe 52 cm e gli schienali laterali hanno le UV centrate sugli stessi posti. Sulla panchina ogni piano mostra una singola scocca. Le UV secondarie portano sulle gradinate le ombre delle sedie. La pietra bagnata riflette il cielo al bordo e i cartelloni corti mantengono le proporzioni della grafica. Arena di partita 1.772 triangoli in una mesh, maschera 512×256 e atlante 1024².

### Visuali della diretta (v1.32)

- TV della diretta (v1.59, Ale: «deve avere una vista sola nel momento in cui la squadra arriva davanti alla porta avversaria»; `TV_FERMA`, `quadroTV` in `visuali-partita.js`). In orizzontale ci sono due inquadrature ferme, una per porta, calcolate una volta dalla misura dello schermo e dallo spazio lasciato dai comandi. Dalla v1.64 (Ale: «non segue l'azione (o la segue in ritardo)», «allarga l'inquadratura e poi restringila per calcolare bene i tempi») fra una porta e l’altra c’è una terza inquadratura, larga: 0,12 s dopo un recupero nella propria metà il quadro si apre su tutta la vasca con le due porte (`ampio`, `ampiezza`) e resta fermo a metà campo; quando la palla passa di 1,2 m la metà campo (`stringi`) si stringe e arriva sulla porta. Si apre e si stringe una volta per attacco; si riapre solo se la palla torna indietro tanto da uscire dal quadro stretto (`riapri`), e allora aspetta i 3,5 m (`ristringi`). Su un lancio conta la palla, non solo il ricevente. Una palla contesa non la muove. `render.js` usa il quadro così com’è: il secondo raccordo resta solo quando cambia chi inquadra (scatto iniziale, rigore, verticale). Misura: `strumenti/sonda-tv.mjs`. Un piccolo allargamento c’è solo con la palla, o un compagno in attacco dalla parte dei comandi, sulle fasce estreme (oltre 7,4 m dal centro, ritorno sotto 5,8). In attacco schierato la camera non si muove per passaggi, passaggi all’indietro o segnali dell’arbitro. Su una ripresa da controfallo guarda la metà dove si batte. Sullo scatto iniziale, nel conto alla rovescia e in verticale resta la camera che segue. Un metro davanti alla porta occupa almeno l’8% dell’altezza dello schermo e la fascia bassa resta fuori da PASSA. Chi vuole la camera che si muove ha Regia dinamica.
- Su telefono la regia laterale riserva spazio per il portatore e per chi riceve; la TV lo ha già nella sua inquadratura ferma. Calotte e traversa restano leggibili sopra il gioco, tenendo conto delle posizioni reali della testata e dei comandi touch. Sulla fascia vicina si segue anche il polso del ricevente. Durante il volo resta libero il posto degli schemi, che ricompaiono alla presa. Dove non ci sono pulsanti si usa anche l’acqua verso il bordo inferiore. Sulla rimessa si seguono il pallone e il battitore dalla raccolta al ritorno dentro la corda. La posizione e il punto guardato seguono lo stesso raccordo. Arena comprende entrambe le porte, il camminamento dell’arbitro e le prime file della tribuna lontana.
- Dietro la porta guarda nel senso d’attacco della squadra di casa. In attacco schierato riprende la metà della porta avversaria, in difesa quella della propria porta. Sullo scatto e nel passaggio tra le due metà accompagna la palla con lo stesso orientamento.
- La regia dinamica allarga sullo scatto e sulla controfuga. In attacco tiene il quadro sullo schieramento. Su tiro e rimpallo conserva tiratore, portiere e pali fino alla presa o alla conclusione dell’azione. Il time-out in superiorità può portarla sull’asse della porta, con lo stesso taglio a metà campo della frontale. Mantiene quell’asse durante la ripresa e può tornare di lato al successivo arresto completo.
- Il rigore arcade, l’esultanza, le riprese del tiro e la reazione della panchina hanno le proprie camere. Le quattro scelte riguardano il gioco in diretta.

### Riprese degli highlights (v1.59)

A fine tempo i gol e i tiri fuori di poco si rivedono dal bordo vasca (`REGIA_REPLAY.bordo`: camera bassa sul lato della giuria), parate, pali e traverse vicino alla porta; a fine partita le due riprese si scambiano, così un’azione già vista ha un’immagine nuova. Per ogni gesto disegnato si conserva una sola copia del numero della calotta (`userData.disegno` in `corpo.js`), altrimenti ogni cambio ne aggiungeva una e le azioni dei primi tempi andavano perse. Valgono i limiti dell’iPhone: misurati al massimo 56 oggetti e 149.486 triangoli.

## Profili per telefono v1.33

In Automatica la scena parte Bilanciata. Due finestre consecutive di un secondo con fotogrammi irregolari riducono la risoluzione e chiedono un livello di dettaglio in meno. Con dodici secondi stabili la risoluzione torna a salire. La promozione di livello richiede venti secondi stabili alla risoluzione massima. Acqua e tribuna adottano la richiesta alla prima interruzione utile. Menu, replay e ritorno da un’altra app sono esclusi dal campionamento. Una scelta manuale fissa il dettaglio, mentre la risoluzione resta adattiva.
Le onde di base, il colore e la trasparenza dell’acqua sono comuni. Fluida usa una lettura filtrata, Bilanciata due, Alta tre con increspature fini. Su touch Alta riflette anche pali e traversa nel materiale. Su desktop senza touch Alta rende il riflesso della scena. In panoramica la tribuna usa fino al 58%, 82% o 100% del margine di triangoli disponibile. Quando la figura più grande cresce da 70 a 160 px, il limite complessivo torna gradualmente al 100% per proteggere i primi piani. Le figure sotto 38 px continuano a rispettare la quota dello sfondo. I quattordici atleti hanno gli stessi modelli.

## La partita Serbia–Croazia nella v1.37

La TV mantiene la zona d’attacco nell’inquadratura quando la squadra è schierata, anche su un passaggio arretrato (dalla v1.59 è ferma). La scia nasce a distanza percorsa dal nuotatore: dimensione, acqua aerata e dissolvenza crescono con la velocità effettiva. Si usa il pool esistente e si attenua la scia vicino alla palla. Gli spettatori applaudono brevemente sul largo vantaggio ed esultano più a lungo sul pareggio o sul vantaggio decisivo.

La scia del crawl si interrompe e si allarga dietro i piedi secondo lo sforzo; nello scivolamento emergono le increspature dell'appoggio. Nei primi piani del replay l'interpolazione della sfera segue la mano finché dura la presa. Dopo il distacco segue la traiettoria del tiro.


## Riprese del tiro e panchine delle nazionali nella v1.42

L’archivio registra i corpi a 30 Hz e conserva un campione intermedio per il portatore e la palla. All'ultimo istante in mano si usa la presa locale effettiva. Dopo il distacco vale la traiettoria registrata. Il primo piano del marcatore considera gli ostacoli fra obiettivo e viso.

Le riserve occupano fino a cinque scocche per squadra sul bordo lontano. In partita e nelle sue riprese ogni riserva porta la calotta con numero, paraorecchie e colori da gara. Corpo, collo, volto, dita e piedi provengono dal giocatore in acqua. A parità di posa il giocatore vestito conserva la stessa geometria di quello in costume. L’accappatoio aggiunge il tessuto ai movimenti del corpo, con i colori e lo stemma della nazionale. L’accappatoio a testa scoperta appartiene alla presentazione o al riscaldamento. Chi è in acqua o sta entrando lascia la sedia. Nella coda del replay contano squadra, lato, punteggio e riserve presenti al gol. Panchine e pubblico condividono il margine di disegno disponibile dopo i corpi in acqua. La riserva che solleva il pugno lo raccoglie al petto e poi lo riabbassa. Le altre riserve mantengono i propri tempi di reazione e applauso.

Dopo il gol la gioia della panchina si legge anche sul compagno seduto. Durante l’applauso il sorriso resta sulle guance mentre le mani si riaprono. Dopo la reazione i giocatori tornano alla posa di attesa. In acqua il portiere festeggia una parata quando il motore ne conferma l’esito.

Per il lancio liberatorio la mano ruota sotto il pelo, raccoglie davanti al corpo e accelera in alto e verso l’esterno. Ogni palma solleva un solo getto, dal punto di uscita sull’onda. Lo stesso pool di gocce serve le due mani, con il caso riservato al disegno. Nel richiamo alla curva, due levate del palmo aperto si distinguono per ampiezza; il volto anticipa il busto.
- Impianti italiani v2.01. Foro Italico coperto e Stadio del Nuoto all’aperto sono due impianti distinti. A Torino si usa la Monumentale coperta, con la torre dei tuffi fra i due finestroni. Le due tribune corrono lungo la vasca a Napoli e Torino. A Trieste la tribuna è di fronte agli oblò. Nella resa mobile bilanciata e alta, le vetrate di questi tre impianti si riflettono in acqua dall’atlante della sala. A Cagliari il campo immaginario alla Sella del Diavolo e il campo storico di Su Siccu sono due scelte distinte. Nella selezione si leggono i nomi dei luoghi. [Rapporto](../versioni/v201-rigori-piscine-leggende.md).
- Impianti v1.47 (Ale, 20/12: «creare diverse piscine così cambiano location»; scelta «6 tipi di impianto»; `dati/impianti.js`,
  `grafica/impianti.js`, `grafica/impianti-sale.js`): sei tipi, non copie di piscine vere: **Sul mare** (i dintorni v1.00, identici),
  **Di sera** (stessi dintorni al tramonto: cielo viola con stelle, mare scuro con il riflesso arancio, paese in controluce),
  **Palazzetto** (piastrelle, finestre alte, travi blu, lampade, tabellone), **Grande arena** (al buio, gradinate rosse su due anelli,
  led, anello di fari, maxischermo a quattro facce), **Stadio del nuoto** (all’aperto, tribune blu tutto intorno, tetto a sbalzo con
  26 fari, cielo) e **Piscina storica** (volta a botte con lucernario, lunette a raggiera, finestroni ad arco, pilastri, cotto).
  Ogni impianto diverso dal mare è un solo oggetto con lo stesso materiale dei dintorni (vicino illuminato, lontano dipinto, cielo):
  150-300 triangoli contro i 1033 del mare, una chiamata. Per impianto cambiano anche emisfero, sole e riempimento, luce riflessa
  (`rigeneraAmbiente`, toni come `TONI_MARE`), esposizione, foschia e sfondo, cielo e sole riflessi dall’acqua (uniform della
  superficie), le tre tinte dei seggiolini e la tavolozza dei cartelloni (stessa mesh dell’arena, testi «WATERPOLO 7» e «FAIR PLAY»).
  Le facce delle sale guardano la vasca e il materiale ne scarta il retro (`SALA`): quando la camera è fuori (visuale Arena o Porta, sul
  tablet fino a 34 m) pareti e soffitto si aprono come uno spaccato; nel palazzetto anche travi e lampade spariscono se la camera è
  sopra il tetto (`TETTO_SALA`). Il cambio si fa alla partenza della gara (`newMatch`) in meno di 0,2 s; i dintorni del mare restano
  pronti, gli altri si liberano. Misure su iPhone 667: massimo 60 chiamate e 148.033 triangoli, vasca sempre sopra il 47% del quadro
  (`npm run impianti`, job «Grafica»).
