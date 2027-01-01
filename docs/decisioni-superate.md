## v2.83 — A secco esercizi veri

- Prepartita di Codex: sul bordo i tre gesti erano mobilità delle spalle con il gomito che sale e si apre, torsione con le mani davanti alle clavicole e passo a ginocchia alte, con i giocatori a coppie uno di fronte all’altro a 0,54 m. Ale (30/12): «i movimenti di riscaldamento … non hanno senso». I primi due diventano circonduzioni e slanci a braccia tese; le file stanno a 1,3 m e guardano tutte dalla stessa parte; la camera arretra di mezzo metro. Il passo a ginocchia alte resta com’era.

## v2.82 — Nel prepartita i tiri sono quelli della partita

- v2.53 (Codex): nella seconda ripresa del riscaldamento in acqua il pallone arrivava dalla sponda al tiratore, che lo prendeva, caricava e segnava all’incrocio dei pali, con la camera vicina a lui. Ale (31/12): «puoi mettere un alza e tiro con gol e poi un passaggio e tiro al volo con parata nell'inquadratura in cui ci sono i giocatori che si allenano al tiro». Dallo stacco (5 s) si vedono le due azioni registrate dalla partita e la camera sta dalla parte del braccio che tira, più indietro. La coreografia di prima vale fino allo stacco e, intera, per le rose con meno di tre tiratori (`GOL_PREGARA` resta).
- v2.15 (Codex): dal cerchio alla linea la posa seguiva la velocità dell’istante («chi avanza deve distendersi per la bracciata»), che sale e scende in due decimi: il corpo passava da dritto a disteso in un decimo di secondo. Ora ci si distende in sei decimi, cominciando prima di prendere velocità; la regola di Codex resta vera e la sua prova non cambia.
- `pregara-scena`: dopo lo stacco i palloni sono sei (palleggio e due tiri per squadra) invece di quattro, l’arco a raggio costante vale fino allo stacco, il portiere può seguire la respinta fino a 2,6 m dal centro; il controllo della regia sul tiratore (passaggio dalla sponda, presa, tiro, gol) diventa il controllo sui due tiri registrati: chi ha il pallone in ogni momento, gol, parata, attori e porta nel quadro a 4:3, 16:10 e 19,5:9. Nuovo: fuori dal riscaldamento in acqua nessun atleta porta addosso una registrazione.
- `pregara-partita`: al posto del pallone che tocca l’incrocio e resta in rete si controlla che l’alza e tira registrato entri nella porta vera all’istante atteso e resti in rete fino alla chiusura del piano, che il tiro al volo non entri mai e che il cartello resti nascosto per tutti e due i tiri.
- `pregara-bordo`: presa del servizio e frustata del tiro della coreografia si misurano nel primo giro di tiri, agli stessi istanti meno un giro (4,60 s), perché il secondo giro non si vede più. Soglie uguali.

## v2.81 — Resa del film di apertura

- La v2.54 presentava l’azione con una resa fotografica. Ale ha scelto il secondo stile cartoon e ha approvato lo storyboard, la musica e il titolo. Le scene animate con fal.ai e le riprese cartoon già approvate sono montate sullo stesso tempo.

## v2.80 — Continuità tra le chiamate dei passaggi

La pausa tra due chiamate di passaggio non considerava se il pubblico avesse già sentito il primo scambio della sequenza. Ora la regia può accorciarla quando il ricevitore appena raccontato dà a sua volta la palla. Nei momenti tranquilli la seconda voce può leggere lo spazio che quel movimento ha aperto.

## v2.78 — L’alza e tira difficile solo ai campioni

- v2.23 e v2.38: ogni tiro diretto di chi ha il tiro libero era il gesto preso dalle partite vere, con tutto il corpo che cade di lato. Ale (30/12): quel gesto «è particolarmente difficile da effettuare», quello normale è il movimento del rigore. Ora il gesto difficile è dei soli campioni con estro (`alzaDaCampione` in `estro.js`, soglia `ESTRO.girata`, gli stessi dieci della girata); tutti gli altri fanno il movimento del rigore (`alzaNormale`, `ALZA` in `grafica/rigore-vista.js`).
- v2.23: nell’alza e tira la palla vera partiva sempre dal punto in cui la mano disegnata la lascia (`ALZA_TIRA.stacco`, 58 cm di lato). Ora solo per i campioni (`act.alzaCampione`); per gli altri parte dalla mano della posa, come in ogni tiro.
- `alza-tira-v223`: le scene di sempre girano con un atleta che per la prova ha Precisione, Visione e Velocità da campione, su una copia della scheda (nell’Italia non c’è nessun campione con estro). Nella scena dello specchio anche la mira è allo specchio. Nella scena del tiro normale il difensore sta a 3 m: a un metro, secondo il caso, poteva fare fallo e annullare il tiro.
- `marca-video` e `raccoglie-video` guardano una partita vera del computer, che dal primo alza e tira normale va in un altro modo: cambiano seme (27 e 22, erano 21). Con il 21 i piedi dei difensori arrivavano a 29 cm dal pelo dell’acqua (soglia 30) e in una presa le mani entravano nel movimento a 11,4 m/s (soglia 10,5). Sono misure al limite anche senza questa versione: su main la prima passa con un seme su sei, la seconda cade con il seme 24. Le soglie restano quelle.

## v2.77 — Colonnello e schizzo solo da distesi, e il posto è di chi ci porta la palla

- v0.94: «l’occasione è fotografata al press … la verticalizzazione durante il tocco non la cancella da sola», e bastava nuotare a più di 0,9 m/s oppure avere il corpo inclinato oltre 0,35. Toccando TIRO il giocatore si alzava e poi faceva colonnello o schizzo da dritto. Ale: «il colonnello non può essere fatto se il giocatore è in posizione verticale (così come lo schizzo)». Ora serve il corpo disteso (`SPECIALI.disteso` 0,7), durante il tocco si continua a nuotare e il gesto si fa da distesi fino in fondo; lo stesso per il computer. `npm run speciali` chiedeva che il tocco avesse alzato il corpo: ora chiede il contrario, e che in verticale non parta.
- v0.91, v1.30 e v1.77: ognuno torna al posto che gli è stato assegnato, gli altri a 3 m da chi ha la palla. Se chi porta palla si metteva sul posto di un compagno, quello gli girava intorno o gli tornava addosso e l’altro posto restava vuoto. Ora il posto è di chi ci porta la palla e il compagno prende quello libero (`postoPreso`).
- Prova `difesa-chiara` (v2.72): la scena metteva gli attaccanti allo specchio rispetto ai posti dello schema (2 al posto di 3, 4 al posto di 5). Con il posto preso chi aveva la palla lo scambiava subito, e la prova chiede che i posti non cambino: ora ognuno parte dal suo posto. Le attese sono le stesse.
- Altre prove con la scena fuori posto, corrette allo stesso modo senza cambiare le attese: `senza-tasti` (v1.70: chi aveva la palla stava sul posto di un compagno, e dopo lo scambio gli schemi offerti erano altri), `scivola-indietro` (v2.11: chi ha la palla è fermo al centro a 7 m con i compagni parcheggiati a bordo vasca; lì i posti restano quelli di partenza), `palombella` (v0.88: chi era «in controfuga» aveva il corpo a 0,6; ora nuota disteso, 1).
- `palla-video` (v1.90): nel passaggio semplice chi riceve doveva fare solo «prende, tiene». Ora può essere già fermo al suo posto ad aspettare la palla: un «aspetta» prima della presa è ammesso, il resto della catena no.
- `highlights` (v1.59): la partita di prova passa dal seme 23 al seme 25. Con le partite del computer un po’ diverse nel primo tempo del seme 23 c’è una sola azione da rivedere, e la prova ne vuole da due a cinque per guardare i tagli fra un’azione e l’altra.
- `telecronaca-integrazione`: le estrazioni nelle stesse 1.800 iterazioni passano da 1018 a 1498. A 13,5 s il 2 che attacca resta fermo più di un secondo con la palla sul posto di un compagno e se lo tiene, a 15,7 s lo fa il 4: da lì le azioni vanno in un altro modo.
- `presa-alta` (v1.96, tre partite dalla v2.26): semi 101, 102 e 104 al posto di 21, 8 e 40. Nelle tre partite di prima le prese con mani o piedi oltre 13 m/s erano diventate 6 su 59 (2 su 48 prima della modifica). Su altre sei partite, semi 101-106: 7 su 116 prima, 4 su 112 dopo. In tutto 9 su 164 contro 10 su 171: lo stesso, circa una presa su venti. Il limite della prova (6%) è vicino a quel numero, quindi a ogni rimescolamento delle partite può uscirne; in quattro dei sei casi guardati la mano scatta nel fotogramma della presa mentre il corpo sta già girando per ripartire: succedeva anche prima e resta da correggere.
- v0.94, `nuoto-coerente`: con la levetta girata all’indietro durante colonnello e schizzo il corpo si rialzava a metà gesto. Ora che il gesto si fa da distesi, la levetta all’indietro frena soltanto finché la palla non è partita.

## v2.76 — Nel prepartita la tribuna si decide per inquadratura

- Fino alla v2.74 i tifosi del filmato si sceglievano a ogni fotogramma secondo i triangoli liberi in quel momento e secondo la grandezza sullo schermo: bastava che un atleta si avvicinasse e alcuni sparivano. Ale: «i tifosi che in un fotogramma ci sono e poi spariscono». Ora si decide una volta per inquadratura guardando avanti fino allo stacco (`FOLLA_PREGARA`), con un ordine dei posti che non dipende dalla camera. Nei primi piani i tifosi sono 57-70 invece di 61-85, fissi. La partita resta com'era.
- La parete della vasca arrivava a 0,30 m, nello stesso posto del frontale della cimasa (da 0,23 a 0,33): le due superfici lampeggiavano. Ale: «l'acqua vicino al bordo che sfarfalla». Ora la parete finisce a 0,23 (`CIMA_PARETE`), anche in partita.
- Nel riscaldamento in acqua le braccia dei figuranti seguivano la posa chiesta fotogramma per fotogramma, con un salto a ogni cambio di gesto. Ora passano dalla molla della partita (`lisciaArti`).

## v2.75 — Le chiamate su passaggio, recupero e tiro

La redazione precedente teneva in rotazione alcune perifrasi sul tiro, sul palo e sul cambio di possesso. Trentuno di quelle letture passano in archivio. Per la diretta e i replay il gioco seleziona le nuove incisioni sul gesto effettivo. Il prepartita di Brescia–Recco racconta il rigore di Ferrero e l’ultimo attacco del Recco.

## v2.74 — Il rigore si sceglie da fermi e il corpo fa quello del video

- v2.29: tenendo TIRO il braccio saliva subito e la mira valeva solo mentre saliva. Ale: «la scelta della direzione, della potenza e del tempismo deve avvenire in asincrono, altrimenti il rischio è che il giocatore rimanga in alto bloccando il tiro». Ora si mira anche prima, tenendo TIRO si resta in acqua e il movimento parte alzando il dito (`RIGORE_ARCADE.salita`). L'anello è stretto a 0,62 s invece di 0,95, il limite è 0,92 s invece di 1,25.
- v2.29: l'arbitro fischiava 0,3 s dopo lo schieramento. Ora fischia quando si alza il dito e per il computer quando comincia a tirare.
- v1.43 e v1.49, solo per il rigore: la mano scorreva sotto la palla e dopo il tiro le spalle non passavano la porta. Ora, come nei video e per richiesta di Ale, la mano sta sempre sopra la palla, le spalle chiudono il tiro (circa 75° oltre la porta) e il polso si chiude. `npm run tiro-avanti` tiene per il rigore i limiti del video; per gli altri tiri non cambia niente.
- v2.36: la mano vuota aveva un limite di velocità anche a rigore finito. Nel rigore non vale più: teneva il polso aperto.
- v2.29: chi para leggeva alto o basso dalle spalle mentre il braccio saliva. Ora lo legge prima, dalla palla in acqua: più premuta = alto, più a galla = basso.
- v0.79: la palla disegnata si univa a quella vera in 0,08 s dopo il rilascio. Ora lungo il volo (`USCITA_PALLA`).
- Prove aggiornate ai tempi nuovi: `rigore`, `rigore-arcade`, `rigore-gesto`, `rigori-finali`, `tiro-avanti`, `contatto-portiere`, `ritocchi`. In `rigore-arcade` i tiri centrali sono 40 (prima 16) sempre dallo stesso seme: a due mani circa 95 volte su 100 prima e dopo, con 16 capitava che lo fossero tutti.

## v2.73 — Il racconto di prepartita in una presa continua

- La v2.69 alternava due registrazioni per ogni domanda e risposta. Nelle presentazioni poteva leggere anche più precedenti e comporre il punteggio da singoli frammenti. Ora i cronisti seguono un solo episodio con un’incisione continua. I numeri degli altri confronti passano nei cartelli e la redazione conserva i precedenti originali.

## v2.72 — I compagni si dispongono attorno a chi gioca, con ogni difesa

- v1.39: la consegna a chi gioca valeva solo in pressing, un compagno alla volta, e nella zona e nella M «conservano le proprie regole». Ale: il compagno «viene a difendere con me sullo stesso uomo e perde il suo». Ora vale con ogni difesa e i cinque uomini rimasti si ridividono in una volta sola (`difesa-intorno.js`). `npm run pressing-giocatore`: nei casi «zona» e «zona M» la consegna ora è attesa; la catena a tre arriva subito al risultato finale, senza il passaggio intermedio.
- v1.43: di fianco all’avversario la levetta sceglieva la spalla libera, ma il contatto toglieva il 45% della velocità. Ora a chi gioca ne toglie l’8% mentre riprende la posizione (`RECUPERO_LEVETTA.contatto`).
- v2.46: chi difende ricordava il giro già fatto come somma che sfumava in 2,2 s, e da vicino passava sempre davanti al suo uomo. Ora conta il giro intero degli ultimi 1,74 s, e se l’uomo gli è passato alle spalle si volta dalla parte corta (`GIRO_MARCA`).
- v2.65: chi smetteva di marcare il centroboa mentre nuotava lasciava la posa disteso in un fotogramma, con la testa che scendeva di 10-20 cm. Ora in 0,3 s (`PRESSA_VIDEO.sfuma`).
- v1.94: `npm run marca-video` contava il braccio alto anche mentre il marcatore del centroboa gli cambia lato. Lì il braccio sta giù come nei video (lo prova `duello-video`): ora non si conta.
- v1.42: le riserve disegnate in panchina arrivavano fino a 149.500 triangoli. Ora fino a 148.700, sotto il massimo storico della scena senza pubblico: con due cambi insieme e tutti nell’inquadratura si passavano i 149.400.

## v2.71 — Il fisico non dipende più soprattutto dal ruolo

- Prima ogni centroboa era massiccio e ogni esterno asciutto, con il peso che spostava poco. Ale, con la foto di Kásás: «non è il fisico di un centro boa». Ora comandano altezza e peso (`FISICO` in `src/aspetto.js`); il ruolo sposta poco e serve soprattutto quando il peso non si conosce.
- v2.63: 3 cm in più per spalla uguali per tutti. Ora sono la misura del giocatore medio; da 1,6 a 3,8 cm secondo la corporatura (`SPALLE_ATLETA`).

## v2.70 — La testa all’80% era troppo piccola

- v2.63: testa all’80% del modello. Ale: «non sembra che abbia le braccia troppo grosse e la testa troppo piccola?». Ora 85% (`PROPORZIONI`) e braccia più sottili (`BRACCIO_ATLETA`).
- `npm run proporzioni`: la testa con la calotta sta fra il 14 e il 15,6% della statura (prima fra 12,5 e 15).
- `calotta-pregara` (parte di `npm run pregara`): verde contro azzurro degli occhi, da lontano, almeno 53,5 come media su sedici posizioni dei pixel; prima 56 su una posizione sola, dove lo stesso volto dava da 33 a 67.

## v2.69 — I precedenti nel prepartita

Prima, per due risultati del calendario si sentivano fino a quattro letture dei nomi e tornava lo stesso annuncio della stagione. Ora i cronisti presentano le squadre in apertura e possono conversare su un singolo episodio della sfida. Chi ascolta un punteggio sente prima chi ha vinto.

## v2.68 — Il club si sceglie fra le offerte

- v1.48: a fine stagione si sceglieva un club qualsiasi dei 14 da un elenco. Ora si resta, si rinnova o si firma con chi ha fatto un’offerta (`offerteMercato`, `firma`).
- [Piano della carriera](proposte/carriera-e-campionati.md): «Valore di mercato e stipendi: nessuna cifra pubblica trovata». Undici cifre trovate il 30/12, in `CIFRE_VERE` di `src/valore.js`.

## v2.67 — Il caricamento della home

Nella v2.54 anche il download del codice del menu aspettava la chiusura del film. Ora può cominciare quando il resto del film è già in memoria. [Prova di apertura](versioni/v267-home-durante-il-film.md)

## v2.66 — In carriera il posto si conquista

- v1.44 e v1.48: «in ogni gara l’atleta è titolare nel posto del suo ruolo». Ora può essere titolare, in panchina, non convocato o infortunato (`statoGara` in `carriera.js`).
- v1.48: la nazionale chiamava sempre. Ora si decide alla prima gara del torneo (`chiamate`); chi non è convocato non ha la medaglia in bacheca.
- v1.44: statistiche di partenza uguali a ogni età. Ora salgono fino a +10 a 26 anni e scendono dai 33 (`CARRIERA.partenzaEta`); a 18 anni sono quelle di prima.
- `npm run carriera`: la stagione vinta con l’oro mondiale parte con l’atleta già chiamato in nazionale. `npm run carriera-menu`: l’atleta di Brescia entra al suo tempo e non più dal via.

## v2.65 — Il marcatore di boa stava a pancia sotto con la faccia in acqua

- La clip `fianco` della v1.98 era letta male: visto di fronte, un arto che sembrava corto era stato preso per un arto puntato verso la camera. Il petto guardava il fondo e le cosce andavano di lato. Ora gli arti sono letti come si vedono nel video.
- Il braccio di sotto della stessa clip finiva piegato dietro la schiena; quello alto poteva chiudersi fino a 20 gradi dalla testa e passava davanti al viso, con il gomito
  sempre dritto in giù: la spalla si accartocciava. Ora il gomito esce un po’ di lato.
- `npm run marcatore-boa`: rialzarsi e ridistendersi entro due secondi conta solo se in mezzo non ha nuotato oltre 1,5 m/s dietro al centroboa.
- «Chi nuota non lotta» (`LOTTA_VIVA.disteso`): per il marcatore in duello la posizione vale anche mentre il centroboa si sposta, e accanto a lui sotto 1,2 m/s.
- Le due mani del centroboa cercavano il marcatore a turno anche se lui era da un lato (v1.19). Ora la mano lontana resta aperta sull’acqua.
- `npm run duello-video`: il busto del marcatore può stare fino a 53 gradi dal pelo dell’acqua (prima 37), perché quello vero sta a circa 45. L’altezza della testa era misurata solo nei cambi di lato: la misura per la posizione di base sta in `npm run boa-posizione`.
- `npm run marca-video`: chi marca il centroboa si conta a parte dagli altri difensori, con il limite di `duello-video` (piedi sotto di almeno 8 cm, non 10), perché ora sta su un fianco con le anche a pelo d’acqua. Lo stesso in `npm run alza-video`.
- Il limite dei piedi sott’acqua nel duello (`DUELLO_VIDEO.sotto`) entrava insieme alla posa: a metà strada fra il nuoto e il fianco un piede arrivava a 1 cm dal pelo dell’acqua. Ora vale per intero da un quarto della posa (`presto`): 14 cm sotto.

## v2.64 — Il portiere del computer con un avversario addosso non resta più fermo

- Prima, preso il pallone, il portiere del computer non si muoveva mai: aspettava un compagno anche con un avversario a un metro. Ora, se non c’è nessuno da servire, nuota circa 3 m verso l’acqua libera, torna dritto e passa (`NUOTA_PASSA`).
- Le gambe rimaste indietro tornavano sulla posa esatta in un decimo di secondo qualunque cosa facesse la posa. Ora il piede che recupera non passa i 9 m/s (`ARTI_LISCI.piede`), a meno che lo chieda la posa.

## v2.63 — La testa era troppo grande e nel portiere stava davanti alle spalle

- Le proporzioni del corpo erano quelle del modello (testa con la calotta 17% della statura). Ora testa all’80% e 3 cm in più per spalla (`PROPORZIONI`): scelta di Ale fra quattro versioni.
- I movimenti del portiere letti dai video tenevano le scapole chiuse a 43-46 gradi. Ora si fermano a 18: braccia e mani restano quelle dei video.
- Dove la mano arriva alla palla passando davanti al petto, il braccio si ferma ai 40 gradi della guida delle giunture.
- `calotta-pregara`: i pixel richiesti sul viso alla distanza del telefono sono in proporzione all’area nuova della testa (64%); la differenza di tinta richiesta è la stessa.
- Con le spalle più larghe: nell’alza e tira il bacino sta 3 cm più basso a corpo inclinato (`ALZA_TIRA_VISTA.scende`), se no la mano disegnata stava sopra la palla vera; chi difende disteso sta 1 cm più alto (`PRESSA_VIDEO.piuSu`); nel duello al centro il marcatore può scostarsi 3 cm in più (`DUELLO_VIDEO.scosta`, `salto.largo`).
- `girata-tiro`: la mano passa a più di 26 cm dal centro della testa di chi marca (prima 28): la testa è più piccola, l’acqua in mezzo è la stessa. `finte-mano`: palmo in giù da −0,45 (prima −0,5, due gradi): la mano arriva davanti alla testa un fotogramma prima.
- `dimensioni-palla`: il rapporto fra palla e testa (0,7-1) si misura sulla testa del modello. Con la testa nuova la palla, sempre di 22 cm, è larga quanto la testa con la calotta (prima quattro quinti).

## v2.62 — Presa con una mano: la palla saltava all’altra mano davanti alla faccia

- Dopo la presa le due mani andavano subito alla posa del rilancio e la palla passava in un ottavo di secondo da una all’altra. Ora la mano che ha preso la porta giù in acqua, come nel sesto video, e l’altra la raggiunge.
- La presa a due mani (v2.31) resta com’era. Tempi del possesso e del rilancio invariati.

## v2.61 — Da un palo all’altro il portiere ripeteva la scivolata corta

- Dalla v1.85 uno spostamento lungo era la stessa scivolata con una seconda spinta (`ancora`). Ora da 0,95 m in su è lo scivolamento lungo dei video; la seconda spinta resta per quelli più corti.
- I dati del 24/12 non sono più quelli di allora byte per byte: in `scivolata`, `tuffo` e `alta` sono corrette le mani, che girando il palmo superavano la guida delle giunture. Bracci, busto e gambe invariati.
- `npm run portiere-video` confronta la scivolata con il movimento che si vede (`s.clipScivola`) e conosce la clip nuova. Limiti invariati.

## v2.60 — Parata a due mani, tiro basso e palombella avevano il movimento di un’altra parata

- Con due mani si vedeva la parata alta a una mano, con l’altro braccio allo specchio (v1.88). Ora è il movimento del video a due mani.
- Il tiro basso usava il tuffo dei tiri alti con il braccio abbassato. Ora ha il suo. Sotto o sopra si decide dall’altezza a cui la palla gli passa di fianco, non da dove il portiere la legge.
- Sulla palombella di lato andava la mano dalla parte della palla; ora quella opposta, come nel video, che passa sopra la testa. La regola «nessun braccio attraversa il petto» (24/12) resta per tutto quello che è sotto la testa.
- «La testa è dritta»: resta la regola. Dopo la palombella il portiere ricade sul fianco con il petto a 80 gradi e il collo non può piegarsi tanto: oltre 46 gradi la testa segue il petto.
- `npm run portiere-video`: il tiro «alto» parte a 12 m/s e non a 10, perché quello lento il gioco lo legge come palombella e ora ha il suo movimento; il portiere lo legge sempre bene. È uscito così il polso a 45 gradi, corretto. Limiti invariati.

## v2.59 — Il braccio sbagliato, la palla davanti al viso, il passaggio che scattava

- Con CONTRASTA si allungava il braccio già alzato, quello che mura il tiro, anche con la palla dall’altra parte. Ora decide la palla. Il braccio del muro (v0.30, v0.56) resta quello di prima quando non si tocca CONTRASTA.
- `npm run contrasta` ha una terza scena, con l’altro braccio alzato, e controlla che le gambe non si incrocino. «Va verso la palla» si misura da quando la mano è in alto a quando è più vicina (almeno 12 cm): prima dalla posa ferma, ma con il braccio giusto già alzato la mano parte a 61 cm e non a 117.
- Tempi del disturbo: si alza in 0,12 s (prima 0,10), va verso la palla fra 0,15 e 0,28 s (prima 0,10-0,25), torna entro 0,62 (prima 0,60).
- I due difetti noti della v2.07 e della v2.11 sono corretti: la palla raccolta proprio sotto la testa e la partenza brusca del passaggio dopo lo scivolamento. `npm run scivola-indietro` ha i limiti dimezzati: gomiti 4,5 cm (prima 11), mani 5,5 (11), ginocchia 6 (9,5), piedi 6,5 (7), palla 4,5 (8).

## v2.58 — Il terzo tocco di CONTRASTA era sempre fallo

- Dalla v0.45 il terzo tocco in 1,5 s fermava subito il gioco con un fallo, quasi sempre. Ale (29/12): «se lo tappo per la terza volta allora fa quel salto e nel caso sia messo bene ruba la palla oppure l'arbitro fischia il fallo». Ora l’esito arriva 0,26 s dopo, quando la mano è sulla palla, e dipende da dove si trova chi difende.
- Il salto della v2.42 si vedeva a ogni tocco. Ora solo al terzo; ai primi due si muove il braccio.
- `npm run affondo` e `npm run ritorno-dorso` fanno partire il salto con il terzo tocco (`saltoPalla`) invece che con un tocco qualsiasi. `npm run manuale-fianco` chiede il fallo al terzo tocco solo con la palla coperta dal braccio e la palla rubata con il braccio indietro (sette volte su dieci chi gioca, due il computer; prima fallo in tutti e due i casi). `npm run fallo-ripresa` aspetta che la mano arrivi prima di cercare il fischio. Limiti dei movimenti invariati.
- `npm run due-contro-due` gioca 240 azioni e non 24, con lo stesso limite: con 24 il risultato cambiava da 10 a 14 secondo i semi. Su 960 azioni il due contro due si chiude nel 63% dei casi, prima 70%: chi difende ora può rubarla.
- `npm run schemi-tappe` gioca 96 azioni per schema e non 24, con gli stessi limiti. Con 240 le due versioni sono uguali: gli schemi liberano un uomo il 67% delle volte, il 41-42 se la difesa li legge.
- `npm run attacco-difese` conta i tiri del 3 contro la M solo quando il giocatore è davvero al 3. Con il doppio centroboa prende il posto del 2 o del 4 e lì può tirare: succedeva 2 volte su 360 azioni anche nella v2.57, mai nelle 72 della prova.
- Chi difende e torna di colpo verso la palla girava il corpo quasi di un giro intero in un quarto di secondo: due pezzi del disegno sceglievano parti opposte. Ora girano dalla stessa parte (`fronteMarca`) e chi è voltato di molto ci mette di più (`GIRO_VISTA.ampio`). Era così anche nella v2.57.
- Con la regola nuova la partita usata dalle prove del disegno va in un altro modo. La v2.57, provata su altre partite, non passava queste stesse prove. Ho misurato le due versioni su più partite e corretto i limiti che dipendevano da un solo momento:
  - `npm run fluido`: scatti forti dei portieri contati a parte, sotto 12 al minuto. In 14 partite arrivano a 4,3 nella v2.57 e a 7,4 qui. Con il disegno nuovo e il gioco di prima i numeri sono identici: cambiano i tiri che arrivano, non il gesto. Per gli altri giocatori limite invariato e valori uguali a prima.
  - `npm run senza-giravolte`: di spalle al proprio uomo sotto il 4% del tempo (prima 3; v2.57 2,3-2,9%, ora 3,2-3,8%). Al posto del passo più lungo conta quanti superano 21 gradi, al massimo 8 e mai oltre 60: v2.57 da 0 a 18, ora da 0 a 7.
  - `npm run marca-video`: il piede più alto resta almeno 10 cm sott’acqua (prima 15); in otto partite va da 30 a 14,7. `npm run duello-video`: nel salto del marcatore corpi uno nell’altro sotto il 40% (prima 20), perché di salti ce n’è spesso uno solo.
  - `npm run raccoglie-video`: una presa può passare a 30-36 cm dalla testa e una può muovere la palla di 24-35 cm. `npm run presa-alta`: prese oltre 13 m/s al massimo il 6% e mai 18, invece di nessuna oltre 16.
- `npm run cambi-marcatura`: nella scena del difensore comandato chi ha la palla ora la tiene sempre. Prima la passava 12 volte su 40, secondo il caso, sia nella v2.57 sia qui, e il comando andava a un altro. Limiti invariati.
- `npm run sfide`: nella sfida Contrasto i tre tocchi di fila sono fallo solo dalla parte sbagliata; prima lo erano sempre.

## v2.57 — Nelle finte il corpo ricadeva a ogni gesto

- Nel disegno la spinta che alza chi finta finiva al culmine di ogni finta e il corpo ricadeva di 18-22 cm. Ora resta alto per tutta la serie. La partita usa le stesse pose di prima.
- `npm run finta-fluida` ammette all’avvio uno scatto della mano fino a una volta e mezza quello delle finte seguenti, con un minimo di 0,15 rad. Quelle finte ora sono più morbide (picco fino a 0,08 rad, prima 0,17) e il limite si stringeva da solo, mentre l’avvio è rimasto uguale (0,195 rad, prima 0,196). Il minimo della mano è ora 0,20 rad. Prima il limite applicato era 0,26 in tutte le scene. Braccio e avambraccio restano a 0,15.
- `npm run tiro-caricato` legge il giro della spalla quando il gomito è piegato di almeno 32° (prima 30). Nel primo fotogramma del tiro dopo le finte il gomito passa da 29,8° a 30,3° con il braccio nella stessa posizione, e la lettura si accendeva. Con la soglia a 29° la stessa lettura compare anche nella v2.53, quindi il gesto non è peggiorato. Limiti invariati.

## v2.56 — La voce sul contatto con la porta

La stessa incisione nominale sul «legno» poteva seguire sia il palo sia la traversa. Ora il cronista chiama il lato orizzontale per nome e può aggiungere il cognome del tiratore. La chiamata nominale sul legno resta disponibile per il palo verticale.

## v2.55 — Pausa vocale prima del fallo semplice

Prima un fallo semplice attendeva tutta la pausa della frequenza selezionata anche quando restava da battere lo stesso tiro libero. Ora, terminata la voce precedente, il cronista può prendere la parola dopo 250 ms mentre la battuta è ancora disponibile. [Rapporto della versione](versioni/v255-fallo-semplice.md)

## v2.54 — Il film di apertura

Ale ha scelto la velocità di partita anche per il tiro finale. La prima versione prolungava il volo del pallone e la risposta della rete con il rallentatore. Sul rilancio del difensore il pallone rimbalza sull’acqua e il 7 lo insegue in sprint. Nella versione precedente scivolava fino alla presa. Le due finte hanno ciascuna il tempo per caricare il braccio. Nella ripresa verso la porta finale il pubblico occupa la tribuna a sinistra e dietro la porta si vede il mare al tramonto. [Film e prove della versione](versioni/v254-film-di-apertura.md)

## v2.52 — Collegamento fra televisore e telefono

Il browser del televisore proponeva l’abbinamento tramite QR. Il telefono poteva inviare i comandi oppure elaborare la partita e trasmettere il video. La fluidità e il ritardo segnalati da Ale hanno portato al ritiro di questa modalità. La pagina TV salvata e i QR già distribuiti aprono la home locale.

## v2.49 — Quando la seconda voce può finire il racconto

La proposta storica durava 1,1 secondi, meno della pausa fra i due cronisti. Bastava un passaggio a cancellarla. Ora un racconto può attendere 3,2 secondi se il possesso rimane tranquillo. Quando è già in voce, un tiro ordinario o una parata gli lasciano la parola. Gol e rigori conservano la precedenza.

## v2.48 — Le gambe di chi finta erano uguali in tutte le direzioni

- Dalla v2.14 chi teneva TIRO faceva lo stesso giro di gambe da fermo, all’indietro e di lato (in avanti solo un accenno di sforbiciata). Dal video delle finte nelle quattro direzioni ora cambiano secondo dove va.
- `tests/tv-video.mjs` aspettava il caricamento del gioco con il ritmo dei fotogrammi della pagina: nei controlli della PR 227 non si è più svegliata per 120 secondi (stesso codice passato nella PR 228). Ora guarda ogni 100 ms, come chiede la regola delle prove (`docs/regole/lavoro.md`). Limite e verifiche invariati.

## v2.47 — Il replay del gol era uguale per tutti

- Dalla v1.00 ogni gol aveva le sue tre riprese e si poteva solo saltarle una volta per una. Ora in Opzioni si sceglie Completo, Breve o Spento; il valore iniziale è quello di prima.
- Con una ripresa sola la scritta accanto al badge è il nome della ripresa, senza «1/1».

## v2.46 — Il giro a dorso di chi difende lo facevano tutti

- Dalla v2.43 chi mancava la palla con l’affondo faceva una bracciata a dorso e un giro intero, chiunque marcasse. Ale il 28/12: «sugli altri giocatori in difesa non la vedo una soluzione efficace e bella da vedere». Ora lo fa solo chi marca il centroboa in pressing (non a zona né a M) ed è rimasto dietro di lui. La scena di `ritorno-dorso` è la stessa: per il marcatore del centroboa chiede il giro come prima, per un altro difensore chiede che non si giri.
- Il corpo disegnato di chi difende seguiva sempre il fronte del gioco, che gira dalla parte più corta. Ora sceglie da che parte girarsi (`fronteMarca`); il fronte del gioco non cambia.
- `alza-video-v193`: chi si è appena alzato e si sposta di lato da disteso ha la gamba quasi in orizzontale (v2.45); i suoi piedi si contano a parte, sempre a più di 8 cm sotto il pelo dell’acqua, come già in `marca-video`. Per tutti gli altri restano 20 cm.
- **Provato e scartato**: vietare solo il passaggio alle spalle dell’uomo. Le giravolte restavano 9-11 al minuto, perché tre mezzi giri dalla stessa parte ne fanno uno intero; serve anche ricordare quanto si è già girato.
- **Provato e scartato**: fermare il corpo di fianco all’uomo appena il gioco vuole girarlo di spalle. Chi si sposta indietro restava più dritto; ora segue il gioco finché può.

## v2.45 — Chi difende disteso pedalava sul posto anche mentre si spostava

- Nelle v2.41-v2.44 la posa di chi è disteso era la stessa da fermo e in movimento, busto a 42-47 gradi e un giro di gambe solo un po’ più svelto. Ora si distende secondo dove va e di lato le gambe sono quelle del video.
- `palla-video-v190`: diciassette clip. `marca-video-v194`: i piedi di chi si sposta di lato da disteso si contano a parte (99 volte su 100 a più di 12 cm sotto il pelo, mai meno di 8; nel video la gamba davanti è a 14); per tutti gli altri restano 30 cm.
- **Provato e scartato**: far seguire alle gambe un terzo del busto che si distende. Andando indietro i piedi arrivavano a 6 cm dal pelo dell’acqua; nel video le cosce scendono. Girarle in giù rigide apriva l’anca di 20 gradi oltre la guida: ora ogni coscia va verso il fondo per la sua strada.
- **Provato e scartato**: leggere le gambe del video rispetto al bacino del gioco. Il bacino di chi è disteso è girato verso il braccio alto e le due cosce tornavano alla stessa altezza; ora valgono così come sono nel video e il bacino le segue.

## v2.44 — Chi difende su chi non ha la palla teneva le mani basse

- Nella v2.41 il braccio alto usciva solo se il suo uomo aveva la palla. Ora esce anche quando l’uomo è a un passaggio, dalla parte della palla e non da quella del palo coperto; con la palla al suo uomo torna quella del palo (`braccioMuro`).
- Chi intercettava un passaggio restava disteso o allungava solo il braccio del gioco. Ora salta (clip `salta`). L’intercetto è quello di prima.
- Quando l’altro scivola via di fianco il difensore resta indietro 56 cm (prima 35) e la mano di chi scivola si scansa di più (`FIANCO_VISTA`: `largo` 0,54, `sposta` 0,36, `scansa` 6, `petto` 0,14): con il braccio dell’altro lato alto, quello basso gli passava a 6 cm dalla mano.
- `palla-video-v190`: sedici clip; il salto è fra i movimenti che non ripetono il giro di gambe. `difesa-distesa-v241`: nella scena senza palla il compagno che la tiene sta dalla parte del braccio che la prova guarda.
- Con il braccio alto o su un fianco le spalle restavano a pelo d’acqua ma il collo scendeva a 1 cm: chi è disteso ora raddrizza il collo (`PRESSA_VIDEO.collo`) e con il braccio alto alza un po’ le spalle e il busto (`solleva`), così gambe e piedi restano alla loro quota. `salto-linea` controlla la testa. Scartato alzare tutto il corpo: i piedi salivano di 6 cm.
- **Provati e scartati**: girare tutto il corpo verso la palla (la mano si staccava dall’uomo e gli avambracci si toccavano); far guardare a chi scivola dove il braccio del difensore sta per arrivare (peggio dall’altro lato).

## v2.43 — Dopo l’affondo chi difendeva restava sempre lì, e arrivava addosso a stile libero

- Nella v2.42 dopo ogni affondo chi difende si raccoglieva e tornava disteso sul posto. Ora lo fa solo se la mano è arrivata a meno di 75 cm dalla palla e l’avversario non gli dà le spalle; se no torna a dorso e si gira.
- Chi arrivava su chi ha la palla nuotava a stile libero fino a 1,5 m. Ora da 3 m in giù, se gli va incontro, ci arriva a gambate con le due mani fuori dall’acqua. Il nuoto del gioco (velocità, strada) non cambia.
- Quando comincia un movimento nuovo sopra l’affondo si parte dalla figura che si vede (`daQuiAffondo`): prima si partiva dalla posa distesa e i piedi scattavano di 30 cm.
- Chi smette di nuotare lascia le gambe dell’alzata in 0,42 s invece di 0,3 (`ALZA_VIDEO.esce`): verso la marcatura i piedi arrivavano a 10 m/s.
- Chi è arrivato a gambate non fa più il movimento «si alza dal nuoto»: partiva in ritardo, quando era già disteso, e un’anca girava 24 gradi oltre la guida.
- `palla-video-v190`: quindici clip; il ritorno a dorso è fra i movimenti che non ripetono il giro di gambe.
- **Provato e scartato**: tornare a dorso ogni volta che la palla è dietro l’avversario. Succedeva dopo due affondi su tre, anche con la mano quasi sulla palla.

## v2.42 — Chi provava a rubare la palla alzava solo un braccio

- Il contrasto si vedeva solo per un braccio alzato per 0,35 s (`fintaC`). Per chi è disteso ora è l’affondo del video; chi è dritto tiene il gesto di prima, e la palla rubata nuotando a fianco (v1.76) il suo.
- La gambata letta dal video faceva scattare i piedi (22 m/s in partita): le gambe della clip `affondo` sono lisciate (`LISCIA` in `aggiungi-affondo.py`) e la salita va 1,5 volte il video invece di 1,9.
- `palla-video-v190`: tredici clip, e l’affondo è fra i movimenti che non ripetono il giro di gambe. `marca-video-v194`: «il braccio alzato resta alzato» non conta i fotogrammi dell’affondo, dove il braccio va alla palla e poi ricade.
- **Provati e scartati**: tenere la mano d’appoggio all’altezza della spalla mentre il corpo sale (finiva sul viso dell’avversario).

## v2.41 — Chi difendeva stava dritto davanti all’uomo

- Dalla v1.94 chi difende stava dritto a bicicletta, con un braccio alzato a metà se l’avversario aveva la palla. Il video della posizione di base mostra il corpo quasi disteso, anche alte, una mano sulla spalla e l’altro braccio teso. Dritto resta quando l’altro carica, tira o finta (v2.24), o quando il gioco alza il braccio a murare.
- Il braccio «a metà» del gioco (`computePose`, 34 cm sopra la spalla) ora lo fa la posa distesa. La v2.24 aveva scartato il braccio su a ogni passaggio (21 volte al minuto): qui sale 6-14 volte, perché aspetta che l’uomo abbia la palla da 0,3 s.
- `marca-video-v194`: per chi è disteso il braccio alto è quello del video (`s.alto`, `s.lato`); quello del gioco si conta quando sta dritto. `guardia-alta-v224`: il braccio di chi difende su chi tiene solo la palla può arrivare a 52 cm sull’acqua (prima 45): teso fuori dall’acqua ne misura 46. `alza-video-v193` e `parte-video-v197`: le spalle di chi difendeva disteso possono stare fino a 15 cm da quelle del gioco (gli altri 12 come prima), oltre a quanto avanza apposta per arrivare all’uomo: se riparte voltandosi gira attorno al bacino, che è più lontano. `palla-video-v190` conosce la clip `pressa`.
- **Provati e scartati**: distendersi solo su chi ha la palla (il corpo andava su e giù a ogni passaggio); raddrizzarsi sempre in 0,28 s (mani a 15 m/s quando l’uomo passa di lato); mani sul busto invece che sulla spalla (il braccio restava piegato).
- **Le braccia non si toccano**: la mano sulla spalla andava dritta alla spalla anche con le braccia dell’avversario in mezzo (6-10 cm fra gli assi). Ora ci passa sopra (`scansaMani`, `PRESSA_VIDEO.palmo`). Quando l’altro scivola via di fianco (v2.13) il difensore toglie subito le mani e resta un po’ indietro; la mano di chi scivola si scansa più svelta (`FIANCO_VISTA`: `largo` 0,48, `sposta` 0,3, `scansa` 5).

## v2.40 — La presentazione parte dagli scontri diretti

Nella v2.30 le valutazioni alimentavano il pronostico e il dossier poteva prendere un incontro, una notizia di mercato o una curiosità di una sola squadra. La v2.40 presenta le due avversarie attraverso i loro confronti documentati. Nella Carriera i calendari conclusi, in precedenza sostituiti dai nuovi, lasciano una copia dei referti del club e della nazionale nello storico della stagione. Le interviste hanno una registrazione integrale e una data di disponibilità. Un episodio già raccontato nel prepartita lascia spazio in diretta agli eventi della gara in corso.

## v2.39 — Grafica della partita sul telefono abbinato

La v2.34 preferiva il motore 3D locale su qualunque TV che esponesse WebGL2. Alcune di queste TV disegnano la partita troppo lentamente. Dalla v2.39 il QR avvia la trasmissione dal telefono. Il motore 3D locale è disponibile su richiesta. In diretta le scelte del gamepad, prima leggibili soltanto sul telefono, compaiono anche sulla TV.

## v2.38 — L’alza e tira cadeva dalla parte sbagliata

- La v2.23 inclinava il corpo dalla parte del braccio che tira. Il video è di un mancino che cade a destra e tira con il sinistro: conta il braccio **dentro**, dalla parte opposta alla caduta. Superati: palla presa al fianco e portata fuori, stacco a 75 cm dalla parte del braccio e 60 sull’acqua, caduta a fianco del difensore dalla parte del braccio.
- `ALZA_TIRA.carica` da 0,25 a 0,40 s: la palla passa dietro la schiena.
- Il tocco di TIRO con il tiro libero da fuori non è più un tiro di polso: il gesto cominciava e a metà cambiava.
- `alza-tira-v223`: i lati sono ribaltati (inclinazione, caduta e punto di stacco dalla parte opposta al braccio), l’inclinazione allo stacco è 52-70° (prima 42), la testa dopo il tiro deve stare a meno di 15 cm dall’acqua invece che «scesa di 8»: ora è già bassa allo stacco. Nuove: il tocco e lo specchio fra destro e mancino.
- Sfida «Alza e tira»: il portiere parte da 1,3 m di lato (prima 1,15), perché il gesto dura di più. Resa di chi tira subito: 116 gol su 400 prima e dopo (91 senza il ritocco).
- **Provati e scartati**: tenere il palmo della ripresa per tutta la carica (avambraccio girato fino a 80°); lasciare la posa di chi tiene la palla sfumare piano (la mano restava in alto); far passare il braccio libero dalla posa della ripresa (17 cm in un fotogramma).

## v2.37 — Età e aspetto iniziale in Carriera

L’età iniziale era fissata a 18 anni e il gioco assegnava l’aspetto. Ora chi crea un atleta sceglie l’età e i tratti del modello. Nelle versioni precedenti la bandiera o lo stemma servivano sia per lo slip sia per la toppa. Per le squadre documentate lo slip ha ora un davanti e un retro specifici.

## v2.36 — I salti «che restano dove la mano deve essere esatta»

- La v2.00 lasciava i salti dove la mano incontra la palla e dove un movimento dei video entra o esce. Ora l'ultimo passo (`corpo-liscio.js`) li copre tutti; esatti restano solo il tiro fino al rilascio, il tuffo e la parata alta.
- Il passo misura ogni parte **nella vasca**, non rispetto all'osso prima: provato il contrario, un busto che si inclinava trascinava le braccia. Anche `sonda-fluido` ora misura nella vasca.
- **Provati e scartati**: gesto esatto anche nei passaggi (il gomito peggiorava); un limite al giro del gomito dentro `gomitoSenzaSalti` (rompeva finte, tiro attorno al braccio e tiro caricato senza guadagno); smettere subito a gesto finito e un polso più lento anche con la palla in mano (la palla passava davanti alla faccia nella raccolta, il polso si piegava troppo nelle finte): la stretta sul polso vale solo a mano vuota.
- Le braccia di chi si alza dal nuoto per una palla alta aspettavano il corpo dritto: ora salgono con lui.
- `alza-video-v193` e `parte-video-v197` volevano le spalle disegnate a meno di 6 cm da quelle del gioco in ogni fotogramma. Ora fino a 12 cm per un attimo, e oltre 6 solo in quattro fotogrammi su mille: è lo spazio in cui il corpo recupera uno scatto.
- `finte-video-v210`: piedi sempre sotto i 48 cm d'acqua (prima 50): nella raffica ora salgono fino a 49,6.
- `fluido-v199`: soglie più strette e soglie nuove per i salti forti.

## v2.35 — Statura e aspetto degli atleti

Nella v2.32 il colore aggiunto all’iride svaniva quando il disco occupava pochi pixel. I nuovi peli delle sopracciglia venivano ritagliati sul contorno di quelli fotografati. La v2.35 calcola il colore medio della pupilla e dell’iride a quella distanza e usa il contorno fotografato per ricostruire la pelle sotto i nuovi peli.

Nelle versioni precedenti la statura esprimeva il 60% della differenza in centimetri, con un limite del 5%. I corpi utilizzavano sette colori di pelle e il tipo di barba cambiava soprattutto la densità su una zona comune. La v2.35 riporta in scala le altezze delle rose, disegna le ciocche sotto il bordo della calotta e distingue pelo per pelo barba e peluria sulla pelle.

## v2.33 — Il controfallo battuto da chi l'ha subito, con tutti fermi ad aspettare

- Dalla v1.50 il difensore più vicino passava la palla a chi aveva subito il fallo e solo a volte al portiere (5 volte su 30 nelle misure). Intanto le due squadre restavano dov'erano: marcavano il proprio uomo fino alla ripresa. Ora la palla va al portiere e i tredici vanno già ai posti dell'azione dopo.
- Autore e vittima fermi 0,3 s (prima 0,55). Chi riceve il passaggio non ha più il tiro libero, perché il passaggio è già la battuta; chi batte da sé lo ha ancora.
- «Mai al proprio portiere in attacco» (v0.94 e seguenti) e «il portiere solo se non c'è nessun altro nella direzione»: ora si sceglie puntandolo.
- **Provato e scartato**: il computer che torna dal portiere ogni volta che è marcato senza compagni liberi (10 volte in una partita corta): 3 volte su 10.
- `p.pesca` (la palla tirata su dall'acqua) finiva solo con la palla ancora in mano o con un gesto nuovo: chi la perdeva prima restava «occupato», senza i movimenti dei video e senza la molla delle braccia. Ora finisce quando la palla non è più sua.
- Nel salto e nel passaggio con le anche il punto d'arrivo seguiva la palla senza limiti: ora si sposta al massimo a 4,2 rad/s (`arrivo` in `duello-video.js`).
- `duello-video-v198`: dopo 220 s senza un salto intero è la prova a far partire il passaggio che lo provoca; in partita ne capitano da zero a tre ogni 5 minuti, prima e dopo questa versione.
- `highlights-v159` voleva che il primo tempo finisse con una parata. Con il controfallo nuovo la partita di prova cambia e finisce con un rigore segnato: ora controlla la battuta dell'ultima azione, qualunque sia.
- Prove adattate alla regola: `controfallo-v143`, `gioco-fermo-v050` (autore e vittima fermi dopo 0,2 s e in movimento dopo 0,5), `fallo-ripresa-v094` (tiro libero solo a chi batte da sé), `finta-v055` (la levetta verso la propria porta passa al portiere).

Nel primo confronto della v2.35 le riduzioni di spalle, vita e massa si sommavano sullo stesso busto. La correzione limita la variazione attorno al corpo atletico di base anche sui profili già creati. [Confronto di Prioteasa sul bordo](verifiche/v235/ala-prima-dopo.webp).

Nel primo fotogramma dei tre giocatori romeni il braccio in ombra perdeva quasi tutto il sottotono. La correzione ricalibra i pigmenti e conserva i riflessi dell’acqua sulle spalle. [Incarnati sullo stesso bordo vasca](verifiche/v235/incarnato-a-bordo.webp).

## v2.32 — Aspetto individuale

In precedenza tutti i giocatori avevano la stessa forma del viso. Se due compagni si assomigliavano per tinte, barba e corporatura si riassegnavano i tratti generati del secondo. Ora i lineamenti individuali permettono di mantenere il profilo della persona anche quando cambia formazione.

## v2.31 — La parata a due mani che non si vedeva mai

- Le due mani esistevano solo se la seconda era entro 1,2 cm dalla palla, e nei rigori con `RIGORE_ARCADE.presaDueMani` (tolto): in tre partite zero volte su 39 parate. Ora è una scelta del portiere con le sue regole (`DUE_MANI`).
- **Provato e scartato**: due mani su ogni tiro vicino al corpo. Le braccia arrivavano tardi e la palla finiva su testa o petto; Ale ha chiarito che testa e petto vanno bene, quindi se manca il tempo si para come prima.
- Il portiere del computer rilanciava 0,3 s dopo la presa: dopo una presa a due mani aspetta 0,8 s.
- «In porta»: una parata vale 1, a due mani 2. Le stelle restano 2/4/6: su 160 rigori di chi legge il corpo le due mani sono capitate 4 volte.
- `portiere-v071`: nella parata a due mani il contatto poteva segnare la mano lontana. Conta quella dalla parte della palla.
- `finte-motivo-v207`: la prova giocava i tempi uno dopo l'altro senza azzerare la gara, e i cronometri del tempo prima restavano negli atleti: la v2.31 sembrava tirare un quinto in meno della v2.29. Azzerando ogni tempo le due versioni sono uguali (211 e 210 tiri, 31 e 26 finte in 24 tempi). Le soglie «una finta per tempo» e «8% di tiri fintati» venivano dalla misura sporca: su 144 tempi puliti il gioco, v2.29 compresa, dà 1,14 e 7,6%. Ora la prova usa 48 tempi e chiede almeno 0,75 e 5%.
- `raccoglie-video-v195`: chi, finita la presa, riparte a nuoto non viene più misurato con le regole della presa (31 fotogrammi dopo la palla passava a 35 cm dal viso, durante la nuotata). Lo scatto della mano in quella ripartenza (10,8 m/s) è vero e va nella v2.33.
- `duello-video-v198`: il salto del marcatore può capitare tardi o finire tagliato. La prova va avanti finché ne vede uno intero (al massimo 11 minuti di gioco); le soglie sul gesto restano quelle.
- `portiere-video-v185`: il controllo «petto verso il campo» salta i pochi fotogrammi in cui il portiere si gira perché parte a nuoto verso una respinta lontana (con il nuovo ordine dei tiri la prova ci passava per la prima volta).

## v2.30 — Riscaldamento, segni regolamentari e stacco a fine tempo

La TV seguiva il segnale dell’arbitro al fischio iniziale, poi si allargava alla prima presa. Ora apre il tempo direttamente sul campo largo e lo tiene fino al primo possesso. Prima anche la Regia dinamica restava larga durante la contesa. Adesso si avvicina seguendo i nuotatori e si riallarga quando parte la prima azione.

In precedenza l’abbigliamento degli spettatori era indipendente dalla squadra per cui tifavano. Ora la maglia identifica il settore e segue le due squadre in campo.

I segni regolamentari erano parallelepipedi sovrapposti alla griglia. Adesso il pigmento segue la pietra o il legno della banchina. Nel riscaldamento il tiro inquadrato si chiudeva sulla mano del portiere. Ora il pallone entra dopo il contatto con l’incrocio.

La pausa e l’ultima sigla prima delle statistiche si aprivano a un istante fisso. Ora aspettano la registrazione già iniziata. Durante l’ingresso e l’incrocio la distanza della camera dalle file dei giocatori tiene conto dello spazio occupato dalla prima fila degli spettatori.

## v2.29 — Il cerchietto e la precisione bloccata alla pressione

- Dalla v2.02 chi tirava spostava un cerchietto con calma, bloccava la precisione premendo TIRO e dosava la forza tenendolo; una sosta a carica piena era controfallo. Chi parava sceglieva solo il punto e il tuffo partiva da solo. Ale: «Rifammi l'esperienza del rigore … unico movimento continuo di caricamento e tiro», con il cerchio del portiere, i colori della bicicletta e la conferma. Ora il movimento dura sempre uguale (`culmine`, `coda` in `RIGORE_ARCADE`) e il tuffo dipende dal momento della conferma.
- **Controfallo nel rigore di chi gioca**: non può più succedere, perché il movimento non si ferma. Tenendo premuto troppo la palla va fuori. `RIGORE_TIRO.fermo` resta per i rigori fra due squadre del computer.
- **Provato e scartato**: il corpo fermo mentre il braccio sale (toglieva uno scatto del polso di 31° all'inizio della frustata, ma chi tirava non usciva più dall'acqua): ora la frustata comincia più tardi e dura sempre 0,18 s del gesto.
- Il cerchio che si restringe di più con una buona Posizione, scritto nella richiesta, avrebbe dato meno margine: la richiesta chiedeva anche «un margine di parata più generoso», e ha vinto questo.
- Prove riscritte sulla nuova regola: `rigore-arcade-v118`, `rigore-gesto-v180`; adattate `rigore-v084` (tenendo TIRO la palla va fuori, prima controfallo), `rigori-finali`, `portiere-parate-v143` e `comandi-visuali` (la scena mette il movimento già cominciato).
- Stelle di «In porta» 2/3/5 → 2/4/6, misurate con `strumenti/sonda-sfide.mjs`: a caso 1,5 parate su 10, discreta 3, pratica 5,5.

## v2.28 — Conteggio delle battute pronunciate in partita

La v2.22 pubblicava sia la disponibilità degli MP3 sia il numero di frasi componibili. Per verificare la quantità di battute richieste da Ale ora si contano i testi autonomi diversi che la regia può selezionare fuori dai replay. Le misure conservano anche i conteggi delle singole registrazioni e delle chiamate effettivamente ascoltate. [Verifica](verifiche/v225/README.md).

## v2.27 — Dopo la finta il tiro passava sopra il braccio del difensore

- Fino alla v2.26 il tiro dopo le finte partiva dallo stesso punto di quello senza finte, sopra la spalla. Dal video mandato da Ale («serie di finte e tiro a rimbalzo»): con un uomo davanti il braccio gira largo e basso attorno al suo e la palla rimbalza (`AGGIRA`).
- **Provato e scartato**: il corpo quasi dritto con il solo braccio largo (la palla attraversava il braccio del difensore) e la mira sempre sul palo lontano (la palla passava addosso a chi difende): adesso il palo si sceglie solo se la strada è libera.
- `traiettorie-v071`: il finto gioco della prova conosce anche i tempi della carica e il tiro attorno al braccio; le richieste sono le stesse.

## v2.26 — Il tiro di polso «quasi senza caricare»

- Dalla v1.11 il tocco di TIRO partiva 0,15 s dopo la pressione e almeno 0,04 dopo il rilascio, con forza 0,42; TIRO tenuto non aveva carica dopo il rilascio e il computer caricava 0,12-0,22 s. La palla andava quasi solo in avanti. Ale: «il giocatore pur stando praticamente fermo riesce a imprimere una forza pazzesca alla palla. Il movimento dovrebbe almeno portare il pallone dietro la testa per poi far partire il tiro». Ora 0,30 e 0,24 s con forza 0,30, tenuto 0,20 s, computer 0,26-0,34 (`CARICHE`). Il tocco di beduina e sciarpa resta com’era.
- Prove che seguono la carica più lunga, con le stesse richieste di prima:
  - `finte-carica` e `finta-fluida`: tempi del tocco e del rilascio anticipato presi da `CARICHE`; `tiro-comando`: forza del tocco presa da `CARICHE`.
  - `gol-tiri-contesto`: quando la palla parte il portiere è in un altro punto. Nuovi semi del volo in tre scene; nel tiro del computer sotto il braccio il portiere resta sulla linea fino al lancio (prima non faceva in tempo a uscire); nella scena del palo lasciato parte 30 cm più in là, così allo stacco si sta ancora spostando.
  - `tiro-registrato`: la quota di torsione dell’avambraccio si legge sulla ripresa senza carica (la carica ha il suo palmo, controllato da `tiro-caricato`); la mira del polso usa i tempi veri del tocco e in più quelli della respinta.
  - `stacco`: il modello nudo riceve a ogni fotogramma le spalle del gioco, come in partita (prima si accumulavano), e la spalla si confronta con la posa caricata della ripresa letta prima della carica.
  - `gesti`: in fondo alla carica il gomito può arrivare a 155° (prima 115), perché il braccio va lungo indietro come nella foto di Ale; in cambio si controlla che nella frusta si pieghi sotto i 115.
  - `telecronaca-densita`: la partita di prova parte da un altro seme (5 invece di 41): con i tempi nuovi quella del 41 aveva tre soli tiri, due sul palo. Su sei semi i tiri raccontati sono gli stessi di prima (16 su 25, ora 18 su 30).
  - `portiere-nuota`: «fra i pali resta in verticale» non conta i passi in cui la palla è vagante e il portiere esce a prenderla (regola della v1.34): nella partita di prova ora succede.
  - `presa-alta` e `attacco`: stessi limiti su più partite (tre invece di una, trentadue ripartenze invece di sedici), perché su un campione così piccolo bastava una partita rimescolata per uscirne. Misurato: mano sulla palla quando si riparte a nuoto 113 su 116 prima e 103 su 111 adesso; squadre che finiscono schierate una su quattro, come prima.
  - `sotto-porta`: solo il commento; la seconda conclusione parte ancora entro 0,6 s, con una carica sua di 0,20 s (`CARICHE.respinta`).

## v2.25 — La girata di schiena non era nel gioco; estro uguale per tutti

- **Chi fa i tiri speciali.** Ale, alla domanda «chi la può fare?»: «Solo i campioni»; poi «ci sono giocatori che hanno più estro». Dalla v2.25 l’estro (`estro.js`) sostituisce una soglia su potenza e forza pensata all’inizio, e il computer prova dribbling e torsione da 0,5 a 1,75 volte tanto (prima la stessa probabilità per tutti).
- **Frequenza.** Ale: «Non è un tiro frequentissimo. Ci vuole coraggio per farlo, soprattutto ad alti livelli». Il computer la prova 0,2 volte al secondo nelle poche occasioni buone (provati 0,12 e 0,35).
- **`marca-video`**: la prova chiedeva i piedi di chi marca almeno 30 cm sott’acqua in ogni fotogramma, un numero preso da una partita sola. Nella partita di adesso (cambiata perché cambiano i dribbling del computer) un difensore si allontana appoggiandosi sul dorso, movimento che c’era già, e per cinque fotogrammi un piede arriva a 20 cm. Ora: 30 cm in 99 fotogrammi su 100 e mai meno di 15.
- **`attacco-parita`**: otto partite invece di quattro, stesse soglie. La quota di passaggi al centroboa di una partita va dall’1 al 21%: sui quattro semi di prima dava 5,8% (minimo 8), ma su altre otto partite è 13,2% con la v2.25 e 11,5% con la v2.24. Sulle otto partite della prova (57-64) è 8,1%, su tutte e dodici 10,4% (prima 11,2).
- **Schermata Comandi**: per fare posto alla girata senza più parole, accorciate le frasi di nuoto, tiro, dribbling, entrata e girata del centroboa.

## v2.24 — Il braccio del difensore saliva tardi e ricadeva subito; il portiere aspettava la palla alla quota dell’attesa

Ale, sulle azioni di partite vere: «puoi vedere oltre all'attaccante e al tiro: 1) come si comporta il portiere 2) come si comporta il difensore».

- **Difensore.** La posa dice «alto a murare quando l’avversario tira, a metà quando lo marca», ma in partita, fra le condizioni della posa (1,7 m, non girato) e lo smusso delle braccia, quando la palla partiva la mano era sopra i 35 cm in 2 tiri su 12, e appena partita la palla il braccio ricadeva (27 cm nei dieci fotogrammi dopo). Dalla v2.24 la guardia alta dello strato visivo (`GUARDIA_ALTA`) lo alza svelto e lo tiene su finché la palla è passata. La posa non è stata toccata.
- **Provato e scartato**: il braccio alto anche quando l’avversario tiene soltanto la palla in posizione di tiro, e, con il tiro libero fuori dai 6 metri, già prima del gesto (ma chi ha fatto fallo deve allontanarsi senza alzare il braccio). Il computer tiene la palla 0,4-0,7 s per passaggio: il braccio andava su e giù 21 volte al minuto, più di metà sotto i 0,4 s. Resta a metà altezza, come prima, finché l’avversario non carica, tira o finta.
- **Portiere.** «Aspetta a mani basse» (v1.60) resta, ma la quota non è più quella dell’attesa fino alla partenza della palla: mentre l’avversario carica sale di 14 cm. Una prima stesura toglieva la quota in più appena cominciava la parata: la testa scendeva di 5 cm e risaliva; ora se ne va in 0,3 s.

## v2.23 — L’alza e tira era il tiro normale, e la palla partiva dal punto di tutti i tiri

Fino alla v2.20 l’alza e tira (v1.13) usava il gesto del tiro teso con una carica corta. Ale: «Fai un'altra versione del tiro emulando completamente il movimento […] La potremmo utilizzare come alza e tiro, quindi non come tiro normale». Dalla v2.23 ha il suo gesto (`docs/regole/corpo-gesti.md`).

- **La palla vera parte dalla mano disegnata.** La regola «solo disegno» dice che la palla parte da `p.ballW`, deciso dalle giunture della posa, e che il disegno non tocca la partita. Nel gesto nuovo la mano disegnata lascia la palla 64 cm più in fuori e 28 più in basso di quel punto, e la palla disegnata faceva una curva nel primo metro e mezzo per raggiungere quella vera. Alla domanda se spostare il punto vero Ale ha risposto: «Si fallo per favore». Solo nell’alza e tira la palla ora parte da `puntoStacco` (`ALZA_TIRA.stacco`); per ogni altro tiro e per i passaggi la regola resta com’era.
- Stesure superate lungo la strada: la palla saltava fra l’acqua e la mano nei primi fotogrammi (Ale: «Guarda come gli salta la palla in mano»); si piegava quasi solo il braccio (Ale: «il corpo […] si inclina molto. Non é solo il braccio a piegarsi»): l’inclinazione allo stacco è passata da 25° a 42°; dopo lo stacco la testa finiva 15 cm sott’acqua per un quarto di secondo; tenendo TIRO le gambe restavano dritte sotto il bacino inclinato (anca fino a 50° oltre la guida delle giunture) e al rilascio il braccio libero scattava di 20 cm; il polso si piegava di lato fino a 49° oltre la guida.
- Chi tocca soltanto TIRO con il tiro libero tira di polso come prima: gesto e punto di partenza non cambiano.
- Dove in partita c’è un alza e tira la partita non è più identica a prima (la palla parte da un altro punto): il confronto di `aspetto` con la v2.20 non vale per questa versione.
- Prova `attacco-parita` (quattro partite contro il pressing): il limite «nessuna palla tenuta oltre 5,5 s» diventa «nessuna oltre 6 s e al massimo una oltre 5 s». La partita del seme 59, dal primo alza e tira, va in un altro modo, e una volta un giocatore tiene la palla 5,67 s senza restare fermo: la riceve, nuota verso la porta, finta, prova due volte il tiro (fermato dal contrasto) e passa. Le palle tenute non sono più lunghe di prima: media 1,16 s (prima 1,14), 95 su 100 sotto 2,71 s (2,73), oltre i 3 s 10 su 412 (9 su 436); nelle altre tre partite il massimo è lo stesso di prima o quasi.
- Prova `raccoglie-video`: il limite di velocità di mani e piedi per la palla raccolta dall’acqua passa da 10 a 10,5 m/s. La partita di prova, da quando c’è il primo alza e tira, va in un altro modo, e in due prese la mano libera entra nel movimento a 10,0 m/s (nelle altre 9,3-9,4 come prima; i fotogrammi vicini sono a 8,9-9,8, quindi non è uno scatto). Il disegno della presa non è cambiato.

## v2.22 — Il nome, l’esito e l’apertura delle storie

Nella v2.19 la preparazione alternava le squadre ma lasciava in coda molti cognomi titolari. Fra i primi candidati di un passaggio comparivano ancora «compagno» e una battuta riferita al passatore. La regia dei gol privilegiava il tabellone e alcuni rientri dopo il recupero della palla non arrivavano al cronista. La scaletta del prepartita poteva anteporre alla storia un annuncio generico. Le [regole della diretta](regole/telecronaca.md) descrivono le letture che li sostituiscono.

## v2.20 — Nella frusta il braccio seguiva solo la registrazione

Fino alla v2.18 nel tiro teso il braccio seguiva dall’inizio alla fine la registrazione di Ale, dove però il braccio che tira esce dall’inquadratura proprio attorno allo stacco: lì il gioco univa le due pose vicine. Misurato in partita, la mano toccava 12-13 m/s a metà frusta e allo stacco era già scesa a 6-7: la palla partiva da una mano che frenava, e dopo le dita restavano chiuse. Dalla v2.20 attorno allo stacco il braccio fa la strada letta al rallentatore nelle partite vere mandate da Ale (`STACCO_TIRO`); prima e dopo resta la registrazione.

- La regola della v1.49 resta: dopo lo stacco la mano sta dal suo lato e il corpo va solo in avanti. Resta anche il palmo della registrazione fino allo stacco (la prova `tiro-registrato` lo chiede entro pochi gradi).
- La prima stesura girava la spalla fino a 47° oltre il limite della guida delle giunture. Non si è allargata la guida (per il tiro della pallanuoto non si è trovato un numero): la frusta ora non gira la spalla più che nella posa caricata della registrazione. Quella posa, in alcuni tiri, è già oltre il limite (fino a 137° contro 100): la guida la segna come prima, e più spesso, perché la mano parte piano e resta lì più a lungo (22% delle pose del tiro, prima 12%).
- La prima stesura apriva la mano troppo presto e il palmo allo stacco non era più quello della registrazione (22° di scarto). Ora le dita cominciano un attimo prima, il polso solo dallo stacco.
- Nel controtempo la mano continuava a muoversi di un niente durante la pausa: ora la posa della pausa è ripetuta identica.
- La prova `palla-video` chiedeva che nessuna mano si spostasse di 18 cm in un fotogramma, tiro compreso. Con la mano più veloce proprio allo stacco quella che tira ne fa 19 (nella prova: 8, 13, 18, 19 e poi 12, 8, 6: è la frusta, non uno scatto). Per la mano che tira, durante il tiro, la prova ora chiede meno di 24 cm e una variazione sotto gli 8 cm fra un fotogramma e l’altro, così un salto vero si vede ancora; per l’altra mano, i piedi, la testa e gli altri gesti resta 18.

## v2.19 — Chiamate del tiro e salto del replay

All’inizio della gara il nome o un annuncio generico potevano avere precedenza sul gesto già riconosciuto. La regia ora può dire subito «Palombella!» o «Beduina!». Prima anche un annuncio del gol in diretta poteva spezzarsi premendo Salta sul replay. Ora il salto chiude il commento sulle immagini e lascia finire l’annuncio del gol.

## v2.18 — Da dietro il marcatore girava sempre a nuoto

Fino alla v2.17 chi marcava il centroboa, se non gli era davanti, cambiava lato solo a nuoto, girandogli al largo. Dalla v2.18, quando è un passaggio a portare la palla dall’altra parte, salta come nel video di Ale del 27/12 (`DUELLO_VIDEO.salto`); con la palla in mano a qualcuno gira ancora a nuoto.

- Nella prima stesura il salto era usato **davanti** al centroboa, al posto del passaggio con le anche. Ale, vedendo le immagini: «il difensore deve stare dietro all'attaccante. Questo movimento […] serve quando il difensore in pressing finisce dietro all'attaccante e quindi prova ad anticiparlo con quel movimento». Spostato dietro; davanti resta il passaggio con le anche della v1.99.
- La prova `duello-video` guardava 110 s di partita: lì c’era un solo cambio di lato da davanti. Ora ne guarda 220 (stesso seme), così ci sono sia il passaggio con le anche sia il salto, e chiede almeno tre cambi di lato invece di due. Le misure della v1.98 e della v1.99 restano tutte, con gli stessi limiti.
- Le altezze delle spalle lette dopo il lancio ballavano di 10 cm in un decimo di secondo (sopra l’acqua la sagoma non aiuta e i fotogrammi chiave sono ogni sei): nel gioco la testa scattava di 2,2 m/s fra due fotogrammi. Ora passano per una curva morbida (1,1). La salita del salto resta quella letta.
- Ale, vedendo l’atterraggio del salto: «Attenzione alla posizione delle gambe e delle braccia. In generale secondo me sarebbe utile che avessi una guida che ti indichi quali sono i movimenti che le giunture di un corpo umano non possono fare». Fino alla v2.17 i limiti del corpo stavano sparsi nelle singole prove (collo, ginocchia, braccio dietro la schiena). Ora c’è una guida sola, `src/grafica/giunture.js`, con i gradi di una persona per ogni giuntura ([spiegazione](riferimenti/giunture.md)); ogni movimento nuovo deve passarla nella sua prova. Nel salto trovava l’anca della gamba di sotto girata fino a 83° all’atterraggio (una persona 50): corretta nella clip, ora nel gioco resta entro il limite.
- Con la guida il salto passava, ma nel lancio le gambe si incrociavano. Ale: «Queste gambe incrociate hanno poco senso». Una persona le può incrociare, quindi i gradi non bastavano: la guida ora ha anche la regola «ginocchio e caviglia di sinistra restano a sinistra di quelli di destra», e nella clip del salto le gambe sono riportate una accanto all’altra (la lettura dava la caviglia sinistra fino a 34 cm oltre la destra).
- La guida misura anche i movimenti già fatti (36% delle pose con una giuntura oltre, 14% gravi). Non sono corretti qui: sono l’elenco per il ripasso, da confermare a occhio uno alla volta, perché palmo e spalla «girati troppo» nelle foto non si vedono.
- Le altre clip del duello non sono state riesportate: le pose da cui erano nate sono state rilette più volte e riesportarle le avrebbe cambiate (fino a 170° nella clip delle anche). `aggiungi-salto.py` aggiunge solo la clip nuova.

## v2.17 — Il portiere rilanciava restando basso

Il portiere passava come un giocatore fermo: bacino a 42 cm sotto il pelo dell’acqua, palla sopra la testa, braccio in avanti. Dalla v2.17, sul passaggio da 6 m in su (tutto da 10 m), esce dall’acqua fino al costume con la palla indietro sopra la spalla, come nel video di Ale (`RILANCIO_PORTIERE` in `grafica/rilancio-portiere.js`). Solo disegno.

- Il gesto del gioco resta di 0,24 s fino al lancio; nel video, dalla palla alta al lancio, passano circa 0,45 s. Allungare il passaggio del portiere avrebbe cambiato la partita (ripartenze più lente): non fatto. La discesa invece continua a gesto finito (0,6 s).
- Il braccio che lancia arretra di 0,22 rad lungo la linea del passaggio: con 0,5, come nel tiro fino al costume, la palla scendeva all’altezza della spalla a braccio largo.
- Il braccio libero torna giù nell’accompagnamento: lasciato alto fino alla fine si sommava alla posa d’attesa del portiere, con tutte e due le mani in alto.
- Nella lista delle proposte la frase «i prossimi sono ricevere passando con le anche, girare il difensore e tirare» era superata dalla v2.14 (movimenti comuni della preparazione dell’attacco, già nel gioco): tolta.

## v2.16 — Guida all’installazione dalla Home

Dalla v1.08 chi voleva aggiungere il gioco alla schermata Home trovava i passaggi in Informazioni. Dalla v2.16 il browser mobile li propone anche sulla Home dopo dieci secondi e conserva la scelta di chi chiude l’avviso.

## v2.15 — I sette titolari tornano in acqua

Nella v2.12 anche le riserve partecipavano al cerchio, poi la scena le faceva scomparire vicino al lato delle panchine. Ora dal rientro i cambi sono già seduti. Nel riscaldamento i tre gruppi lavorano su compiti distinti. I primi piani sostituiscono il corpo ridotto con i dettagli del replay. Nel prepartita i cronisti dedicano il tempo ai fatti sulle squadre e sui giocatori. Le notizie d’archivio passano solo in voce. I cartelli confrontano gol segnati e subiti o reti dei convocati in una stessa competizione.

## v2.14 — Con TIRO tenuto le gambe restavano ferme

Chi teneva TIRO per caricare o fintare aveva le gambe ferme nella posa registrata del tiro (la registrazione si ferma a fine carica): 2 cm di movimento in 1,3 s, da fermo e spostandosi. Dalla v2.14 continua il giro di gambe di chi tiene la palla (`carica` in `azioneVideo`, sole gambe in `applicaPallaVideo`); braccia, busto e bacino restano quelli della carica.

- Ginocchia e piedi di quel giro stanno sotto −0,33 e −0,53 m (`GAMBE_CARICA`), con il limite ripetuto in fondo al disegno, dopo la molla delle gambe libere (`gambeSotto` in `pose.js`): senza, nel tiro fino al costume il ginocchio saliva a −0,27 m e il piede a −0,44 m. I limiti di `tiro-costume` e `finte-video` (−0,30 e −0,50) restano quelli.
- Finché braccia e busto si sciolgono nella carica il corpo non gira: senza, da palla protetta a TIRO tenuto le spalle giravano a 320°/s (limite di `naturalezza`: 250, invariato).
- Nella finta con l’addome la gambata a rana resta con la molla delle gambe libere anche se sotto le gambe sono quelle del video: senza, 0,40 rad per fotogramma (limite di `finte-video`: 0,30, invariato); ora 0,28 (prima 0,27).
- Scivolamento lungo dopo la ricezione, provato per il video «riceve, scivola, si gira e passa al centro» e tolto prima di una PR: 23,5 a partita, tiri da 44,0 a 34,8. Ale (27/12): sono movimenti comuni della preparazione dell’attacco, «al massimo passaggi tra posizione 2, 3 e 4», non un modo di liberarsi di chi marca.

## v2.13 — Dopo il giro palla i movimenti partivano subito

Finito il giro palla entrate, blocchi, schemi, smarcamenti e stacco del centroboa partivano subito. Dalla v2.13 aspettano fino a 0,9 s (`SCIVOLO_FIANCO.precede`) se fuori qualcuno è marcato stretto, e finché un compagno scivola di fianco (`scivoloPrecede`). Chi ha la palla non scivola all’indietro (v2.11) mentre un compagno scivola di fianco.

- Chi marca un giocatore che scivola di fianco resta dov’era per 1,3 − 0,45 × Difesa secondi: fuori dal centroboa (stacco sul dorso, v1.84) non c’era niente di simile.
- Due cose dette prima di leggere bene il video e cambiate, da confermare con Ale: «prima la testa, le gambe seguono» → nel video vanno avanti anche e gambe e la testa resta indietro; «1,5 m in 1,5 s e 1 s per alzarsi» → 1,3 m in 1,2 s e circa 0,5 s per alzarsi.
- `telecronaca-integrazione`: le estrazioni fissate restano 1018: nelle 1.800 iterazioni della prova lo scivolamento di fianco non cambia nessuna estrazione.
- Salita alla presa del tiro al volo: per chi si alza dal fianco parte da zero e dura 0,17 s; per tutti gli altri resta com’era (parte già a metà, secondo la distanza della palla).
- `RICORDI.squadra` in `azzera-gara.js` ha anche `scivolo` e `scivoloNota`.
- Chi nuota e riceve alla mano un passaggio corto (palla in arrivo in meno di 0,2 s) cominciava la presa in alto solo quando era quasi dritto (assetto sotto 0,7): la mano saliva dall’acqua alla palla in quattro fotogrammi, a 20 m/s. Ora comincia già mentre si alza, da 0,95 di assetto (`CATENA_VIDEO.prende.breve` e `nuota`): alla presa 12 m/s. Difetto vecchio, uscito nella partita di prova che ora va in un altro modo.
- `schemi-parita` e le scene della mezza entrata di `entrate-integrazione` dicono che lo scivolamento di fianco in quell’azione ha già avuto il suo momento (`scivoloNota`): guardano gli schemi e l’entrata con una chiamata sola, e ora lo scivolamento viene prima. Senza, nella scena della mezza entrata l’esterno scivolava, riceveva e tirava al volo.
- `finte-motivo` gioca 24 tempi invece di 6: le finte del computer passano da 6,3 a 5,0 a partita (38 e 30 in 24 tempi; chi tira al volo dopo lo scivolamento non finta) e con sei tempi il conto, 3, finiva sotto la soglia per caso. Le soglie per tempo restano quelle: almeno una finta per tempo, almeno 8 tiri su 100 dopo una finta (ora 12).
- `marca-video`: se nei 110 s di partita i fotogrammi con il braccio alzato a murare non sono ancora più di 300, la prova continua fino a 170 s al massimo (nella partita di adesso erano 268, tutti con il braccio su). Le soglie restano quelle.

## v2.12 — Dal riscaldamento alla partenza

Nella v2.09 il riscaldamento in acqua durava dodici secondi su tre piani. Ora dura sei secondi su due piani. Il saluto prosegue dopo il contatto e il capitano può incitare i compagni dalla circonferenza. I cartelli di contesto sono leggibili anche con le voci spente. Prima la rotazione dei passaggi pesava gli usi delle singole registrazioni. La diretta tiene ora conto anche delle parole della chiamata che il giocatore ha effettivamente ascoltato.

## v2.11 — Palla protetta solo da fermi; tre difetti noti del disegno

Con un avversario a un braccio il computer aveva due scelte, proteggere la palla o passare (v2.07). Dalla v2.11 sono tre: può anche scivolare all’indietro di 1 m con la palla protetta e poi passare (`INDIETRO`). Lo fa solo il computer: il movimento sposta il giocatore e cambia chi ruba la palla, quindi non è solo disegno e per il giocatore comandato da chi gioca servirebbe un comando.

- `telecronaca-integrazione`: le estrazioni fissate passano da 1261 a 1018. Chi ha la palla ed è pressato davanti tira a sorte se scivolare: dalla prima palla tenuta sotto pressing la partita di prova va in un altro modo.
- `raccoglie-video`: per la distanza dal viso contano di nuovo anche le prese di chi si sta alzando dal nuoto, che la v2.07 lasciava fuori come difetto noto: la palla che non è nella mano ora resta a 28 cm dal centro della testa (`PALLA_VISO`; prima gli passava a 15-25 cm per tre o quattro fotogrammi). Resta fuori solo la palla presa proprio sotto la testa e poi alzata.
- Un passaggio annullato al rilascio e rifatto subito ripartiva dall’inizio del gesto in un fotogramma (bacino giù di 17 cm, 10 m/s; nel codice di prima 3 volte in 6 partite): ora si mescola dalla posa di adesso.
- Chi difende lontano da tutti e arretrava piano passava a ogni fotogramma dal movimento di chi marca a nessun movimento (131-276 fotogrammi a partita): ora aspetta come gli altri.

## v2.10 — Finte tutte uguali dentro lo stesso stile

Ogni stile di finta aveva un solo disegno: due atleti con lo stesso stile fintavano allo stesso modo (v0.85, v1.29). Dalla v2.10 gli stili larga, bomba, mezza, raffica e mista alternano al disegno di sempre due o tre varianti prese dai video di Ale (di lato, larga e bassa, corta, con l’addome). Solo nelle varianti: il braccio disegnato può girare a 6-7,5 rad/s (le finte di sempre 3,3-3,9); la ricaduta del corpo del computer al culmine, prima tutta in un fotogramma (8,4-9,7 cm), si distende sul ritorno (2,9-3,6 cm); a fine finta il braccio torna in carica alla velocità del gesto invece di saltarci (0,33 → 0,07 m in un fotogramma). Tempi ed effetto delle finte non cambiano.

## v2.09 — Il passaggio dal menu alla contesa

In precedenza Gioca portava direttamente al conto alla rovescia. Ora apre il prepartita. Chi vuole disputare subito la contesa può scegliere **Al fischio d’inizio** dal menu o **Salta il prepartita** durante la presentazione.

La prima prova mostrava la presentazione in costume e le due file che si incrociavano guardando avanti. Le squadre ora si presentano in accappatoio e i giocatori seguono l’avversario con lo sguardo mentre si incrociano. Le due coppie usano le traiettorie registrate di due interpreti. Nel tuffo il busto punta già verso l’acqua allo stacco. Il montaggio passa direttamente dal riscaldamento in acqua alla presentazione. Il gruppo si stringe davanti al capitano con distanze e tempi di arrivo individuali.

## v2.08 — Scelta delle battute sui passaggi

La vecchia selezione tornava alle stesse formule sul perimetro mentre altre letture, compatibili con la ricezione osservata, rimanevano fuori dalla rotazione. La regia tiene conto di quello che gli spettatori hanno già sentito durante l’intera partita.

## v2.07 — Finte del computer ovunque

Il computer poteva fintare prima di passare fino a 9,5 m dalla porta, con un difensore a 1,1 m e senza guardare dove era girato (v0.55, v1.13); nella carica del tiro fino a 9 m (v1.11); da libero e nell’1 contro 0 senza nessun controllo. In quattro partite 20 finte su 41 a partita non avevano motivo e 26 finivano in un passaggio. Ora tutte passano da una regola sola (`finta-motivo.js`, `FINTA_MOTIVO`): entro 8 m, corpo verso la porta, nessuno entro 1,5 m, qualcuno da spostare. `FINTA_CARICA.lontano` 9 → 8; `FINTA_SCARICO` resta 0,15.

Chi avanzava con la palla in mano la portava avanti e indietro in ogni punto della vasca, anche con l’avversario addosso (v1.92): ora il braccio della palla lo fa solo dove una finta avrebbe un motivo. `MARCA_VIDEO.velocita` 3 → 6 rad/s.

Chi prendeva la palla e partiva subito a nuoto la metteva sull’acqua girando attorno alla testa a partire dal punto della presa (`RIPARTE_ACQUA`, v1.09): con i movimenti dei video la mano l’aveva già alzata e la palla tornava a quel punto in tre fotogrammi, fino a 36 cm in uno. Ora il giro parte da dove la palla è disegnata in quel momento (salto più grande 23 cm).

Prove, misure corrette perché la partita di prova adesso va in un altro modo (nessuna soglia allargata):
- `azione-dopo-finta`: chi marca il portatore parte a 2,4 m da lui (prima 1,8): la finta della scena cominciava con lui a 1,26 m, dove adesso il computer non finta.
- `marca-video`: l’angolo fra il corpo e l’avversario si misura sul corpo com’è disegnato (prima sul fronte del gioco, che il disegno segue con un ritardo); il braccio alzato «resta alzato» dal terzo fotogramma, perché il braccio disegnato segue quello del gioco con uno o due fotogrammi di ritardo (33 alzate in partita, 13 fotogrammi di inizio su 474).
- `parte-video`: i piedi di chi smette di partire mentre ha addosso la posa del duello (marcatore disteso, v2.06) si misurano con il limite di `duello-video` (8 cm sotto il pelo), gli altri restano a 20.
- `raccoglie-video`: il limite di 10 m/s vale per la palla raccolta dall’acqua; una palla arrivata in mano con un passaggio ha il limite della presa (16 m/s, `presa-alta`). Non contano, per la distanza dal viso, la palla presa proprio sotto la testa e quella presa da chi si sta ancora alzando dal nuoto: sono i due difetti noti qui sotto.

Difetti di disegno noti, non di questa versione, usciti nella partita di prova e non corretti (nella lista delle proposte):
- palla raccolta proprio sotto la testa (a meno di 15 cm in pianta): sale davanti alla faccia per tre fotogrammi e la mano ha uno scatto di 10,5 m/s;
- chi la pesca mentre il corpo disegnato si sta ancora alzando dal nuoto: la palla ferma sull’acqua gli passa a 15 cm dalla testa per quattro fotogrammi.

## v2.06 — Marcatore di boa che si rialzava e si ridistendeva

Il marcatore di boa disteso di fianco prendeva la posa del video fotogramma per fotogramma (v1.98), con uno scatto del petto di 13° a ogni giro di gambe, e la lasciava appena la lotta disegnata calava o il duello del gioco si spegneva: si rialzava 9,8 volte al minuto e 4,6 volte al minuto si ridistendeva entro 2 s. Ora il busto segue un’onda sola per spinta e lui resta disteso finché i due sono vicini nella stessa azione (`DUELLO_VIDEO.tiene`); `DUELLO_VIDEO.entra` 0,6 → 0,8 s, `esce` 0,45 → 0,6. La mano appoggiata all’altro si ritirava in 0,25 s (v2.05): ora in 0,12, e il braccio del centroboa si apre già mentre la sua mano si ritira (prima solo a mano tornata).

## v2.05 — Schemi sopra i cambi, portiere che torna in piedi

I riquadri degli schemi stavano nella riga alta al centro (60 px dal fondo) e CAMBI in quella bassa (8 px), con il tasto dell’emergenza sulla boa che saliva sopra CAMBI (`sopra-cambi`). Ale, dal video del 26/12: «i riquadri degli schemi devono essere più in basso rispetto ai cambi perché sono più frequenti». Ora schemi, emergenza e lotta al centro stanno nella riga bassa e CAMBI in quella sopra; se su un telefono stretto gli schemi vanno su due righe, CAMBI sale sopra la seconda. La TV tiene libera la stessa fascia di prima. Le attese di `tests/comandi-tablet.mjs` sono cambiate di conseguenza (CAMBI sopra gli schemi e sopra l’aiuto difensivo).

Il portiere lontano dal suo posto scivolava di lato in piedi, senza mai nuotare (v1.60: «non nuota mai»): dopo lo scatto d’inizio faceva così 3,75 m lungo la linea di porta. Ale: «raggiunge la porta senza nuotare con le braccia e non è normale». Ora oltre 3 m nuota a stile libero e si rialza a 1,2 m; fra i pali resta in verticale come nella v1.60.

Disegno, difetti usciti con la partita di prova che ora va in un altro modo. La molla delle braccia (v2.00) poteva piegare il gomito più della posa: ora mai oltre la posa, o oltre 130° se la posa chiede meno (`ARTI_LISCI.gomito`, `apre`). Nel duello al centro la mano restava appoggiata all’altro anche con le braccia dei due incrociate: ora si ritira (`DUELLO_VIDEO.ritira`). A chi marca dritto la mano andava sull’avversario solo da 0,36-0,6 m: ora da 0,5-0,75 (`MARCA_VIDEO.tocca`). La posa della presa entrava sempre in 0,26 s: con un passaggio più corto entra nel tempo che c’è, mai in meno di 0,1 s. Chi smetteva di prendere la palla in alto mentre si stava ancora alzando ridava le gambe di colpo al movimento con cui si alza: ora in un quarto di secondo (`CATENA_VIDEO.prende.svelta`, `stringe`). Nelle prove: `telecronaca-integrazione` conta 1261 estrazioni (prima 1212); `raccoglie-video` gioca finché ha le prese che chiede (12 di chi resta, 9 con la palla alzata, 5 di chi riparte), al massimo 480 s (prima 240 s fissi, e chi resta ne faceva 8); una soglia cambia: il gomito sotto la mano mentre la alza passa da più di 8 a più di 7 cm, perché nella partita più lunga un mancino girato di mezzo radiante verso la palla ne ha 8,0 (gli altri 10-14) e resta comunque sotto la mano e sotto la spalla. Le altre soglie non cambiano.

## v2.04 — Diretta, tribuna e materiali degli impianti

La regia può abbinare due battute preregistrate della stessa voce a un fatto osservato. I cognomi precedentemente autonomi possono accompagnare il gesto del rispettivo giocatore. La regola audio v1.66 prevedeva soltanto registrazioni d’archivio. I campioni originali prodotti su fal.ai entrano ora nel gioco come MP3 locali con provenienza documentata.

Il doppio ambiente d’acqua provato all’inizio della v2.04 faceva sentire onde anche durante l’azione. Ora il fondo continuo è il brusio della tribuna e l’acqua si sente sui gesti. I cambi ordinari di possesso lasciano chiudere la voce iniziata. La prima prova comprendeva 27 interventi sulle nazionali e due racconti per gara. Ora le schede coprono anche le competizioni dei club e le Leggende. Entrano nei possessi tranquilli della diretta con frequenza regolabile. I cognomi precedentemente registrati con una sola intonazione possono essere recitati sul gesto effettivo. Nelle vasche coperte le aperture dell’edificio orientano i riflessi sulle superfici lucide.

## v2.03 — Chi nuotava e riceveva da dietro non si girava

Chi nuotava verso la porta e riceveva alla mano un passaggio da dietro continuava a nuotare fino a 0,3 s dall’arrivo, si alzava, prendeva la palla senza girarsi e ripartiva dopo 0,25 s. Ora, in ripartenza e a più di 10 m dalla porta, con almeno 0,4 s di volo, fa il giro con la palla (Ale, 26/12): si alza al lancio (0,8 s prima dell’arrivo), la mira del passaggio conta su 0,4 della sua velocità invece di 0,8, resta dritto 0,6 s dopo la presa e in tutto questo tempo il fronte del gioco resta fermo: il corpo lo gira il disegno. Senza questo il gioco girava il corpo da solo verso un punto d’arrivo appena dietro, e il giro disegnato tornava indietro.

Il computer che aveva appena preso la palla poteva passarla dopo 0,2 s (9 giri su 35 in quattro partite): ora finisce il giro (0,6 s), salvo con meno di 2,5 s di azione o di tempo. Anche chi gioca finisce il giro: prima PASSA o TIRO toccati appena presa la palla partivano subito, con il corpo disegnato ancora di spalle; ora PASSA e PALOMB. partono appena finito il giro e TIRO se è ancora tenuto. Sul passaggio del giro la levetta non sposta più chi riceve mentre la palla vola (prima, tenuta di lato, gli faceva perdere la palla), e il tiro al volo vale solo se TIRO è toccato subito dopo PASSA: annulla il giro.

Solo disegno, ma vale per tutti i movimenti: la regola «gambe sott’acqua» della v2.00 cercava il punto esatto in cui il piede tornava sotto il limite; ora la gamba gira attorno all’anca solo verso il basso, quanto basta (`arti-lisci.js`), perché la ricerca faceva saltare la gamba in un fotogramma. Il mancino che aspetta la palla nel giro non allunga più la mano in anticipo. Le finte dai video non sono più escluse: Ale le ha chieste il 26/12.

## v2.02 — Angolo del tuffo, direzione e precisione

Nella v2.01 il portiere vedeva il tiratore dalle spalle della porta, si spostava sulla linea e comandava il momento del tuffo. Ora entrambi guardano la porta da dietro il tiratore. La scelta del punto guida il tuffo al distacco, la pressione di TIRO fissa la precisione e la durata dosa la forza. [Rapporto v2.02](versioni/v202-rigore-angolo-precisione.md).

## v2.01 — Rigori, impianti italiani e squadre storiche

Al rigore il portiere ha una visuale dedicata e può scegliere la posizione prima della parata. Oltre ai sei scenari originali, Ale ha chiesto sette luoghi riconoscibili e un campo immaginario sotto la Sella del Diavolo. Per Torino le sei foto di Ale identificano la Monumentale coperta. La prima ricostruzione estiva col Fortino rappresentava un altro impianto. Per le stagioni storiche si conservano la provenienza delle rose e la distinzione fra dati d’archivio e valutazioni di gioco. [Rapporto v2.01](versioni/v201-rigori-piscine-leggende.md).

## v1.84 — Chi passava indietro si girava, il centroboa anticipato aspettava

Per passare a chi stava alle spalle chi portava palla girava prima tutto il corpo (v0.79); ora, se nuota o è pressato, lancia sopra la testa senza girarsi. Con un avversario davanti il computer lo aggirava al largo o passava: ora prova anche il dribbling. Il centroboa con il marcatore davanti restava fermo ad aspettare: ora si stacca sul dorso e chiude al volo. Con il marcatore di fianco si girava solo nuotandogli intorno o faceva una beduina: ora c’è anche la mezza rotazione. SPRINT con la palla, prima solo scatto, con un avversario vicino fa anche dribbling e sforbiciata.

La prima misura con il computer che puntava l’uomo in ogni momento dava azioni più corte di un secondo e 21,4 gol a squadra invece di 18,3: ora lo fa solo dopo il giro di palla o in ripartenza, e di rado. Lo stacco sul dorso ogni 5 s portava i gol del centroboa da 4 a 5,8 a partita: ora al massimo una volta ogni 12 s.

Prove aggiornate, ognuna per una scelta nuova: `allenamento` (18 sfide, 54 stelle); `sfide` (i tasti degli schemi si leggono dopo quattro fotogrammi, quando sono stati ridisegnati); `regole-menu` (la schermata dei comandi da tastiera può avere 122 parole invece di 110, per i due usi nuovi di SPRINT); `finte-carica` (il compagno sta di fianco: a uno alle spalle ora va il passaggio rovesciato); `boa-movimenti` (la girata a nuoto si misura a parte dalla mezza rotazione); `attacco-difese` (contro la M il tiro vietato al 3 è quello da fuori: chi è entrato e ha preso posto dentro può tirare); `telecronaca-integrazione` (la partita campione cambia da 7,2 s, vedi il commento nella prova).

## v1.83 — L’attacco faceva le stesse cose contro ogni difesa

Contro la zona a M il computer girava la palla fuori e tirava da 6 metri; per il gioco «Taglia e torna» era lo schema giusto contro zona e M. Misurato con un giocatore modello, contro le zone fa gol 3-14 volte su 100, meno degli incroci: contro la zona non ha più il bordo oro e la sua descrizione non dice più «Serve soprattutto contro la zona». Contro la M c’è il doppio centroboa. «L’attacco contro la M aspetta la spiegazione di Ale» (v1.65, v1.72) non vale più: Ale ha indicato il documento di Litvak.

Nella schermata delle squadre ogni giocatore era una carta con posizione, nome, ruolo, finta, tornei e tre statistiche, e la valutazione finiva sopra il testo. Ora si vedono numero, nome e valutazione; il resto si legge toccando. Tolte le frasi di istruzione e il contorno oro dei «campioni», che si confondeva con la scelta. Nei Cambi «Cambia gli stanchi» è diventato «Cambi consigliati» (Ale: «non vuol dire nulla»).

Prove aggiornate: `schemi-tappe` (bordo oro di V e W), `allenamento` (17 sfide, 51 stelle), `finte-mano` (la finta si legge toccando il giocatore), `cambi` (si contano le parole, non i numeri), `regole-menu` (una sfida in più: 240 parole); `telecronaca-integrazione` (la partita campione cambia a 16,6 s per lo smarcamento contro il pressing: 883 numeri estratti, prima 747).

## v1.82 — Tutti i passaggi arrivavano alla mano del compagno

Dalla v0.79 il passaggio «morbido» finiva vicino all’acqua ma chi riceveva lo prendeva comunque in volo: su 2.125 passaggi di due partite nessuno era preso dall’acqua, nemmeno al centroboa. Ora in tre situazioni, dette da Ale, la palla cade sull’acqua e la si prende da lì (`ACQUA`). Il passaggio morbido resta per i casi in mezzo (passaggio rapido, avversario non lontanissimo).

In controfuga il portiere e chi porta palla passavano sempre alla mano; ora, se il compagno ha un vantaggio, la palla va davanti a lui.

Nel due contro due in ripartenza i due andavano ai posti dell’attacco schierato, spesso dalla stessa parte, e la palla tornava indietro (gol 3 volte su 100). Ora si allargano, si incrociano e tira chi vede la porta.

Le due esultanze registrate del portiere si vedevano solo sui gol decisivi; ora anche dopo una parata difficile.

## v1.81 — Schermate con misure e parole diverse una dall’altra, visi nei cambi, icona con il modello del gioco

Ogni schermata aveva le sue altezze, i suoi testi e i suoi colori; ora le decide `src/menu-regole.css` e `npm run regole-menu` le controlla. Superate anche: i nomi che il gioco si era inventato per posti e piani (Mezzo destro, Mezzo sinistro, Punto, Ala, Arco e appoggi, Falso centro nelle scritte): per Ale «non ti devi inventare le cose»; i sottotitoli che dicevano lo stato («Mai provata», «Nessuno da cambiare»); il riquadro «i» di Comandi e la foto con i tasti (v1.13); le nove lavagne in pausa; le caselle con i metri; le caselle da spuntare per chi aiuta sul centroboa; i tasti Scegli e Togli dell’uomo in più, ora tre posti da riempire; «Prima stella con N», ora i punti sotto le stelle; il piano «Pali in movimento», che non faceva ciò che diceva il nome.

I visi 3D nella schermata Cambi (v1.78) erano tutti uguali e Ale lo notava. Al loro posto un tondo con il numero e l’energia intorno (una prima versione con la calottina disegnata per Ale era «brutta»), a semicerchio con la porta in alto anche con il telefono in orizzontale (prima si attaccava verso destra), con falli gravi e voto fin qui. `grafica/ritratti.js` è stato tolto.

L’icona della v1.79, il giocatore 3D nella posa della foto, lascia il posto a quella illustrata della v1.10: «in questa la posa non è plastica e sembra una marionetta».

Le prove che leggevano le vecchie scritte (`posizioni`, `schemi-parita`, `entrate`, `tornei-menu`, `carriera-menu`, `record`, `allenamento`, `cambi`, `menu`, `comandi-tablet`, `qualita-telefono`, `telecronaca-integrazione`, `tattica-campo`, `uomo`, `strategie`, `home`, `chiamate-attacco`) ora leggono le nuove; quello che controllano del gioco è rimasto uguale.

## v1.80 — Nel rigore un punto bianco si muoveva sulla porta con la levetta

Dalla v1.18 la levetta spostava un punto bianco sulla porta e si rilasciava TIRO a carica piena; in porta il punto indicava dove tuffarsi e il lato si poteva solo indovinare. Per Ale «mi sembra troppo semplice». Ora si lancia il dito verso l’angolo, il punto non c’è più e in porta si legge il braccio di chi tira (`RIGORE_GESTO`, `RIGORE_ARCADE.leggi`). Le prove `rigore-arcade`, `rigori-finali` e `freccia-stamina` aspettavano il punto bianco: ora controllano che non ci sia; con le frecce la direzione tenuta è direttamente l’angolo della porta.

## v1.79 — Nel tiro il bacino restava 16 cm sotto l’acqua; l’icona era l’illustrazione a mezzo busto

Il bacino disegnato non saliva mai oltre 16 cm sotto il pelo dell’acqua. Dalla foto di Ale del 2013: nel tiro da fuori con spazio, forza e fiato arriva al pelo dell’acqua (`TIRO_COSTUME`), ginocchia e piedi sempre sotto. Negli altri tiri il limite resta 16 cm. `npm run gesti` controllava il gomito piegato (55-115°) su ogni tiro: ora lo controlla sul tiro normale, quello pieno (125-172°) è in `npm run tiro-costume`.

L’icona scelta da Ale nella v1.10 (atleta illustrato, calottina blu, palla gialla) lascia il posto al giocatore del gioco nella posa della foto. Titolo e spruzzi in basso sono ancora quelli di allora; la vecchia resta in `dati-sorgente/icone/waterpolo7-approvata.png`.

## v1.78 — La schermata dei cambi era un elenco con un tasto per ogni cambio

«Cambi e panchina» mostrava due elenchi con numeri, ruoli, valutazioni e statistiche di tutti e un consiglio alla volta («Nessun altro cambio consigliato.» alla fine). Ora si chiama «Cambi»: vasca con i visi, un tasto per tutti i consigli che poi diventa «Riprendi». `npm run sezione5` aspettava la vecchia frase: ora controlla la riga dei cambi pronti e il tasto Riprendi. In partita non cambia nulla: il tasto CAMBI fa sempre solo il cambio consigliato.

## v1.77 — Il tiratore girava via, il portiere restava con il braccio fermo, dopo uno schema si riattraversava l’area

Dopo il tiro le spalle erano ferme dalla v1.49, ma il corpo intero partiva subito verso il compito successivo: 17 tiri su 26 finivano girati di oltre 25° entro un secondo. Ora chi ha tirato resta verso la porta per 0,85 s, si sposta solo di gambe e poi gira piano (`DOPO_TIRO`).

Sulla palombella il portiere alzava subito il braccio verso il primo punto letto e lo teneva lì mentre arretrava: 56 gol su 89 passavano a portata di mano. Ora rilegge la palla per tutto il volo e il braccio parte quando arriva. `npm run palombella-portiere` teneva la palla ferma nell’aria mentre passava il tempo: ora la fa volare davvero, le verifiche sono le stesse.

Il portiere spiazzato (finta, tiro in controfuga, tiro di firma) poteva buttarsi dalla parte opposta alla palla: era una regola della v1.60. Ora va sempre verso la palla, tardi e corto. La scelta del lato resta solo nel rigore.

Finito uno schema ognuno tornava al posto di partenza. Dopo «entrata della 2» le due ali riattraversavano l’area davanti alla porta con i marcatori in mezzo. Ora ognuno prende il posto libero più comodo (`riordinaPosti`), e chi resta bloccato davanti alla porta per 0,8 s rinuncia.

Con l’uomo in più chi riceveva stava fermo e i due ai pali aspettavano sul loro posto. Ora chi ha la palla avanza dove vede più porta e gli altri cercano acqua libera (`UOMO_MOVIMENTO`). La prova della telecronaca conta 773 estrazioni invece di 968: a 13,6 secondi l’Ungheria fa girare la palla con l’uomo in più, prima la perdeva con un fallo in attacco. `npm run numeri-gioco` prova i soli posti dello schema, senza l’acqua libera, che ha la sua prova (`npm run attacco-v177`).

## v1.76 — Nelle sfide c’erano sempre tutti e quattordici; il contrasto era uguale da ogni parte

Nel training center chi non serviva stava fermo a metà vasca e guardava. Ale: «Ma nelle sfide perché ogni volta metti tutti i giocatori se ne servono molti di meno?». Ora in acqua c’è solo chi serve; in Controfuga e Rientro rientrano due difensori invece di cinque e non ci sono più i quattro compagni che seguivano da lontano. Le prove `npm run allenamento` e `npm run sfide` contavano gli atleti fermi: ora contano quelli in acqua.

Nuotando a fianco CONTRASTA era il contrasto di sempre: ora è un tentativo sulla palla, che riesce solo nel momento giusto della bracciata. La prova della telecronaca conta 968 estrazioni invece di 1.015: a 11,5 secondi l’Italia non ruba più la palla con un contrasto da fianco e l’Ungheria arriva al tiro.

Giocando più partite senza ricaricare la pagina restavano segnati dei tempi di quella prima: il portiere «in uscita», la zona da non rivedere, i cambi del computer fermi, tutto per qualche minuto. Ora ogni gara, e ogni tentativo del training center, comincia pulita (`RICORDI` in `azzera-gara.js`, `npm run gara-nuova`).

## v1.75 — La zona era una sola, con il marcatore sempre dietro; con un uomo in meno i bassi stavano larghi

Prima nella zona tutti stavano un po’ più larghi, un uomo era «lasciato» e il marcatore del centroboa restava sempre dietro: la palla arrivava al centroboa in 85 attacchi su 100. Ora le zone sono le quattro del manuale FIN: chi torna copre la strada verso il centroboa e poi esce sul tiro, gli altri sono in pressing, e il marcatore passa davanti quando nessuno di chi torna può coprire. Si va incontro anche al tiro dell’uomo «lasciato» (resta lasciato solo nella M). Con un uomo in meno i due bassi si stringevano di più con la palla dalla loro parte: ora di più con la palla dall’altra parte, perché il loro uomo è il più lontano.

La prova `npm run difesa-coordinata` chiedeva che nella zona, dopo uno scambio di marcature, il difensore superato tornasse entro 3,6 m dal nuovo uomo. Ora può anche essere quello che copre la linea del passaggio al centroboa, più lontano dal suo uomo. La prova della telecronaca conta 1.015 estrazioni invece di 988: a 19 secondi l’Ungheria passa a zona 3 e l’azione dell’Italia finisce in un altro modo.

La prova `npm run home` cercava nella pausa la frase «un solo compagno aiuta»: con le zone 1, 3 e 4 tornano in due o tre, quindi cerca la frase nuova. `npm run inferiorita` ripete la scena se l’arbitro fischia una seconda espulsione, come faceva già per il 3-3: in quattro le posizioni dei cinque non si possono misurare.

## v1.74 — In ripartenza il marcatore del centroboa arrivava per ultimo; il terzo tocco di CONTRASTA era quasi sempre un fallo semplice

Prima, al recupero, chi marcava il centroboa prendeva il posto del 3 solo se era il più indietro e restava 3 metri dietro il proprio centroboa. Ora, se è già davanti al suo avversario, parte per primo al centro. La prima linea si fermava dietro al difensore: ora gli passa a fianco. Sul tiro rientravano solo il punto e i mezzi: in ripartenza ora rientrano tutti tranne chi ha tirato e i due sulla respinta. Il fallo di chi gioca per fermare una ripartenza era giudicato come un contrasto qualunque: ora è fallo tattico, come per il computer (art. 10.1.5 del regolamento 2026).

La prova `npm run attacco` (scena 6c, posti d’arrivo a uomini pari) giudicava una sola partita con un solo seme. Se in quella partita c’è un’espulsione o la palla si perde, la scena non è più a uomini pari: ora passa al seme dopo, al massimo quattro.

La prova `npm run attacco-parita` contava i passaggi al centroboa in due partite: 13 su 168, contro i 14 richiesti. Su sei partite prima erano l’8,8% e dopo il 10,7%: era il campione troppo piccolo. Ora le partite sono quattro, con le stesse soglie.

Chi si batteva da solo il tiro libero non passava dallo sblocco del portatore (v1.20), perché non può tirare: chiuso in un angolo restava fermo fino a 7,6 s. Ora dopo 2,8 s si libera e passa anche lui, sempre senza tirare.

## v1.73 — Il centroboa guardava sempre la palla; in pressing il marcatore gli restava a contatto

Prima il centroboa senza palla si girava verso la palla, anche se era all’ala, e il marcatore in pressing gli scivolava intorno a contatto, con il freno del corpo a corpo. Ora il centroboa aspetta di spalle alla porta e il marcatore si stacca, gli gira intorno e poi lo spinge, come nel manuale FIN; resta a contatto solo mentre un altro attaccante entra. Sul fallo in attacco non si allontana più solo chi aveva la palla, ma chiunque le stia sopra. La prova della telecronaca conta 928 estrazioni invece di 672, perché nella sua scena l’Italia guadagna un’espulsione invece di tirare.

## v1.72 — Sei sfide, tutte nello schermo; TIRO subito dopo PASSA

Il training center passa da sei a quindici sfide (otto di tecnica, sette di tattica): in orizzontale l’elenco è su tre colonne e scorre, prima le sei carte stavano tutte nello schermo. In partita TIRO toccato mentre chi passa ha ancora la palla in mano prima si perdeva; ora è il tiro al volo di chi riceve.

## v1.71 — Partita singola da sola nella prima riga della home

Prima il riquadro «Partita singola» occupava tutta la larghezza. Ora divide la riga con «Training center», così la home non si allunga e sull’iPhone in verticale restano nello schermo anche i tornei salvati e Informazioni.

## v1.70 — Tasti sempre sullo schermo del telefono

Prima su un telefono levetta e tasti restavano anche giocando con controller o tastiera, e la fila dell’uomo in più si richiudeva dopo 5 secondi. Ora con controller o tastiera i tasti dell’azione spariscono e la fila resta aperta; con il dito è tutto come prima. View sul controller, prima senza funzione, fa il cambio consigliato.

## v1.69 — La Bacheca teneva solo i trofei

Ora ha due sezioni, Trofei e Record. Nella schermata finale della partita singola la frase di circostanza («Bella partita.») lascia il posto alle novità quando ce ne sono, e dopo una sconfitta «Rigioca» si chiama «Rivincita».

## v1.68 — Tribuna e telecronaca uguali fino alla sirena

Prima l’ultimo minuto in bilico era come gli altri: tabellone uguale, tribuna ferma e la telecronaca che scartava sempre le frasi registrate per i finali stretti, perché la curazione v1.24 le tiene di riserva. Resta di riserva fuori dall’ultimo minuto in bilico. «Movimento: niente lampeggi tranne gli ultimi 5 secondi dell’azione» vale ancora: negli ultimi 10 secondi il cronometro batte (cresce e torna), non lampeggia. Il fischio finale non aveva nessuna reazione della tribuna: ora applausi.

## v1.67 — Voto della sola carriera e highlights sempre in ordine di gara

Dalla v1.44 il voto contava solo gol, tiri, falli gravi e risultato, e per il portiere 0,12 a parata e 0,15 a gol subito: un portiere nella media restava sotto il 6. Ora è lo stesso delle pagelle (`voto.js`), con assist, recuperi, muri, espulsioni guadagnate, palle perse e falli in attacco; parata 0,25, gol subito 0,18, e i pesi seguono la durata dei tempi. I falli gravi dell’atleta contavano solo dopo un cambio: era un errore. Dalla v1.59 le azioni della partita erano tutte in ordine di gara; ora l’ultima è quella del migliore in acqua. Aggiornate `carriera` (portiere con 12 parate: da 7 a 8,5) e `highlights`.

## v1.66 — Effetti sonori costruiti dal programma

Dall’inizio fischi, sirena, colpi sulla palla, legni, battimani e note del gol erano costruiti dal programma, «senza file remoti». Per Ale sono «una porcheria»: o suoni veri o niente. Ora sono registrazioni in `public/audio/effetti`; se un file manca c’è silenzio. Tolti il «bip» degli ultimi 5 secondi di possesso (resta il numero che lampeggia) e l’accento musicale sul gol, diverso secondo la firma del marcatore: al loro posto niente e il boato della tribuna. La prova `telecronaca-audio` misurava i suoni costruiti; ora pretende le registrazioni e fallisce se il programma ne costruisce uno.

## v1.65 — Schemi in parità che non liberavano nessuno

Dalla v1.28 l’uscita del centro e il taglio dell’ala andavano dritti, senza incrociare nessuno («i due non si incrociano»). Misurati con un giocatore modello, solo l’uscita del centro smarcava un uomo, e troppo (55-66% di gol), perché il marcatore seguiva l’ala sulle gambe. Tutti gli altri rendevano come una palla senza schema. Ora il marcatore nuota sul taglio e gli schemi liberano un uomo con un incrocio vero: le prove `schemi-parita`, che volevano centroboa e ala mai a meno di 0,9 m, ora vogliono che si incrocino senza attraversarsi.

Il taglio 3 → 1 (B) si poteva chiamare solo con due mancini o due atleti molto abili, cioè quasi mai; con l’incrocio rende come il 3 → 5 e si chiama sempre. Il blocco (P) esce dai tre bottoni a rotazione perché libera un uomo una volta su venti; resta sul quarto tasto. Aggiornate di conseguenza `chiamate-attacco`, `schemi-v094`, `difesa-numeri`, `difesa-spazi`, `numeri-muro`.

La prova `entrate-integrazione` voleva sempre chiuso il ritorno a chi taglia contro la difesa schierata nello schema B: ora lo chiude soprattutto chi ha letto lo schema, e la scena lo fa leggere. Nella mezza entrata il marcatore parte da 2,25 m dietro invece di 1,25, perché ora nuota e da 1,25 riprendeva l’ala.

## v1.64 — TV senza zoom e con un solo spostamento fra le porte

Dalla v1.59 la TV aveva due inquadrature e «nessuno zoom»; nella v1.62 lo spostamento partiva 0,4 s dopo il recupero e tirava la palla verso il bordo. Per Ale «non segue l'azione (o la segue in ritardo)», e la soluzione è sua: «allarga l'inquadratura e poi restringila». Ora fra le due porte c’è un quadro largo e fermo su tutta la vasca. Davanti alla porta resta la vista sola della v1.59.

La prova `visuali-partita` chiedeva «nessuno zoom durante lo spostamento» e un metro largo almeno l’8% dell’altezza dello schermo anche a metà campo. Ora chiede che il quadro si allarghi e si stringa una volta sola; l’8% vale da quando si è stretto, a quadro largo il minimo è il 6%.

## v1.63 — Portiere che scatta sempre subito e para anche l’imparabile

Dalla v1.60 il portiere reagiva dopo 0,06-0,10 s, quasi uguale per tutti, e la probabilità di parata saliva con la distanza fino al 100%. Per Ale «se il portiere scatta sempre subito finirà per parare qualsiasi cosa, anche ciò che è imparabile». Ora la reazione va da 0,07 a 0,17 s secondo i Riflessi e i tiri che non si possono raggiungere in tempo entrano quasi sempre, anche contro il più forte. Restano lo scatto, il tuffo dalla parte della palla e il posto della v1.60.

La prova `gol-tiri-contesto` chiedeva una parata su un tiro a 1,08 m dal centro, che ora è un gol: la scena usa un tiro a 0,79 m, alla portata del portiere. Nel rigore arcade la reazione resta quella di prima, perché il tuffo lo comanda il dito.

## v1.62 — Esterni della M un metro sotto la linea del passaggio

Nella v1.61 chi marcava il 2 e il 4 stava a metà strada fra il suo uomo e il 3, ma abbassato verso la porta di 1,2 m con la palla al 3 e di 1,7 m altrove: il passaggio gli correva davanti. Ale ha corretto l’immagine con due frecce («devono proprio stare in mezzo sulla linea del passaggio») e ha mandato la figura di un manuale. Ora stanno sulla linea. Con la palla al 3 sono entro 0,6 m dalla linea il 78% del tempo (prima 3%).

Nella v1.61 chi entrava era seguito a uomo da chi lo marcava, e nessuno usciva sul 3. Ora si scarica al compagno più vicino e il più vicino al 3 lo aggredisce. Il 3 del computer, che da bloccato poteva ancora tirare, serve le ali.

Nella v1.61 chi marcava il centroboa si spostava verso il palo lontano appena la palla era a 1 m dal centro, quindi spesso anche con la palla al 3, e girava stretto intorno alla boa: restava di fianco. Per Ale «deve stare proprio dietro alla boa, cioè tra la boa e il portiere». Ora cambia spalla solo con la palla a 2 o 4.

Il computer passava alla M in qualunque momento dell’azione. Il manuale mandato da Ale la descrive come difesa di fine azione: ora solo negli ultimi 12 s. La prova `entrate-integrazione`, che la chiedeva con 20 s sul cronometro, ora parte da 10.

Dalla v1.59 la TV restava sulla vecchia porta finché la palla non passava di 2,5 m la metà campo. Per Ale «si sposta troppo in ritardo nella transizione». Ora parte con il possesso. La prova `visuali-partita`, che la voleva ferma dopo un recupero fino a metà campo, ora la vuole ferma con la palla contesa e sui passaggi all’indietro, e in movimento appena qualcuno ha la palla. L’inclinazione passa da 35,4 a 35,5 gradi.

## v1.61 — Zona a M a due linee, marcatore che scivola quando è fuori posto

Dalla v0.53 la zona a M era «due linee compatte davanti alla porta»: ognuno si abbassava sul proprio uomo, il marcatore del centroboa anticipava come in pressing e si lasciava il tiratore meno pericoloso, scelto per mano e tiro. Per Ale «gli esterni di difesa non stanno tanto tra gli attaccanti, ma si incasinano». Nelle misure il marcatore stava dietro il centroboa solo il 14% del tempo e chi marcava 2 e 4 non andava mai in mezzo. Ora la M ha i cinque compiti di Ale e l’uomo lasciato è sempre il 3. L’aiuto automatico «di linea» sul centroboa nella M non serve più, perché il raddoppio è già lì.

Contro la vecchia M il centroboa tirava 26 volte su 76 e segnava 14 gol, e il 3 tirava 13 volte. Contro la nuova il centroboa tira 4 volte su 70 senza segnare. Il computer non tira più con il 3 da fuori: dà la palla ai lati e, se l’azione finisce, la appoggia nell’angolo.

In pressing e a uomo chi era fuori posto scivolava sulle gambe verso il suo punto, e da stanco lasciava lo stesso spazio che da fresco. Ora ci torna nuotando e da stanco si tiene più largo. La prova `difesa-spazi`, che con l’uomo fermo voleva sempre lo scivolamento, ora accetta il rientro a nuoto senza scatto per chi è finito dietro.

## v1.60 — Portiere sempre a 0,7 m, braccia alte nell’attesa, tuffo dalla parte sbagliata

Dalla v0.59 il portiere stava a 0,7 m dalla linea con qualunque palla e aspettava il tiro a braccia larghe e alte; dalla v0.71 una lettura sbagliata lo mandava dalla parte opposta. Per Ale «lascia scoperta la porta», «esce dai pali e poi torna indietro a nuoto» e resta «con le braccia alzate un sacco di tempo in modo innaturale». Ora il posto dipende dalla palla (da 0,40 a 1,15 m), l’attesa è a palmi bassi, la lettura sbagliata lo fa partire tardi e corto ma dalla parte della palla; dalla parte opposta va solo se ha abboccato a una finta. Rispetto alla v0.88 è «fuori dai pali» per la palombella oltre 1,5 m (prima 1,3) ed esce man mano che l’attaccante si avvicina.

Dalla v1.35 il tiro sotto il braccio era possibile su ogni portiere in attesa, perché aveva le braccia alte. Ora si apre solo per circa 0,75 s dopo che ha abboccato a una finta. Le prove `varianti-tiro`, `traiettorie` e `gol-tiri-contesto` ora mettono il portiere in quella situazione e controllano anche che a mani basse il varco non ci sia; `palombella` accetta 1,15 m per chi resta in porta; `rimesse` tocca la palla in punti diversi perché il petto è più avanti.

Nel rigore la tenuta del tuffo anticipato passa da 0,25 a 0,34 s, perché il portiere ora arriva prima sull’angolo.

## v1.59 — TV che accompagna l’azione, segnale dell’arbitro che apre l’inquadratura, statistiche subito a fine tempo

Dalla v1.32 e poi dalla v1.43 la visuale TV seguiva l’azione: apertura fino al 6% a metà campo, centro della mezza vasca ricalcolato su palla, appoggi e porta, ritorno su un passaggio all’indietro, bordo lontano aperto sul segnale dell’arbitro. Per Ale «si muove decisamente troppo» e dà «il mal di mare». Aveva anche una lieve diagonale verso la porta (da 2° a 5°, prova `regia-tiro`). Ora ci sono due inquadrature ferme e dritte, una per porta, e un solo spostamento morbido quando la palla supera di 2,5 m la metà campo (`TV_FERMA` in `visuali-partita.js`). Il segnale dell’arbitro non muove più la TV durante il gioco. La camera che si muove resta in Regia dinamica. La prova `visuali-partita` chiedeva alla TV di accompagnare l’avanzamento e di tenere sempre nel quadro la porta opposta all’azione: ora chiede che resti ferma al centesimo di pixel, che lo spostamento vada in un verso solo e che non ci sia zoom. Restano uguali i controlli su palla, giocatori, porta attaccata, pulsanti e grandezza delle figure.

Dalla v1.17 alla fine del tempo si apriva subito il menu con le statistiche. Ora prima ci sono gli highlights, se c’è qualcosa da rivedere.

## v1.58 — Controfallo in rosso con i segni sul campo, squadre in ordine di forza

Dalla v1.56 il controfallo aveva un riquadro rosso grande e due etichette sul campo («CONTROFALLO» sull’autore, poi «PALLA XXX» su chi batte). Per Ale era «troppo invasiva: nessun altro evento viene segnalato così». Ora è una riga come il fallo, e a chi va la palla lo dice anche il pallone del tabellone. Restano i due fischi. La prova `ritmo` che cercava il riquadro rosso e i segni ora controlla che non ci siano.

La striscia delle squadre e le schede dei tornei seguivano la forza (o i gironi). Ora l’ordine è alfabetico su ciò che si legge. Dalla v1.52 la striscia restava sulla sezione aperta anche dopo lo scambio delle squadre: ora segue la squadra del riquadro acceso.

## v1.57 — Tutto il gioco a 1,3

Nella v1.56 tutto il gioco andava a 1,3 secondi di gioco per secondo vero. Per Ale era «troppo frenetico». Il confronto con le partite vere gli dà ragione: già a 1,0 si nuotavano 64 m al minuto a testa (circa 54 nel vero), lo scatto massimo valeva 50 m in 17 s (record del mondo circa 21) e un'azione in parità durava 14 s (circa 21). A essere lente erano le finte. Ora la partita va a 1,1 (`SPEED`, spostato in `ritmo.js`) e solo tiro, finte e carica di TIRO restano a 1,3 (`RITMO_GESTI`). `ALZA_TIRA.tenuta` e `RIGORE_TIRO.fermo` seguono `SPEED` da soli (1,15 e 0,5 s veri). Le prove che misurano il gesto in secondi di gioco usano `GESTO` (= 1,3 / `SPEED`): in `naturalezza` le spalle nel tiro passano da 900 a 1064°/s di gioco, cioè gli stessi 1170°/s veri della v1.56; in `finta-fluida` la rotazione del braccio per fotogramma di partita da 0,16 a 0,19 rad e in `rigore` il polso da 23 a 27° e la pronazione da 6 a 7°, uguali sullo schermo. Anche il disegno del braccio (`passoGesto` in `ritmo.js`, `dtG` in `pose.js`) segue l'orologio del gesto: con quello della partita a fine finta il braccio era in ritardo.

## v1.56 — Ritmo a tempo vero, controfallo uguale al fallo semplice, tasti sotto la fascia sfocata

Dalla v0.38 il ritmo era unico e pari al tempo vero (`SPEED=1`). Su richiesta di Ale («il ritmo e la velocità del gioco mi sembrano troppo bassi», tiro e finte compresi) resta unico ma vale 1,3 secondi di gioco per secondo vero. Esultanza e replay restano al tempo vero. Le notifiche e i tocchi dello SPRINT si contano in secondi veri. Per lasciare al dito lo stesso tempo, `ALZA_TIRA.tenuta` passa da 1,15 a 1,5 s di gioco e `RIGORE_TIRO.fermo` da 0,5 a 0,65. Le prove che contano i fotogrammi (finte, tiro, rigore, telecronaca) usano il passo di prima con `window.__ritmo=1` e le stesse soglie; `regia-tiro` e `nuoto` ora si aspettano 1,3.

Il controfallo aveva lo stesso fischio e la stessa notifica neutra del fallo semplice, con il titolo «Fallo in attacco», «Simulazione» o «Controfallo», e spariva dopo 1,7 s. Ora ha sempre il titolo «Controfallo», due fischi, il riquadro rosso con il motivo e la squadra che batte fino alla ripresa, e due segni sul campo. Nel registro e nella telecronaca i titoli non cambiano.

Nell’app della schermata Home solo la home partiva sotto la fascia che iPhone sfoca (88 px, v1.51). Le altre schermate partivano da 59 px, con la freccia per tornare indietro dentro la sfocatura. Ora la regola vale per tutte.

## v1.55 — Panchina nel replay solo nel finale punto a punto

Dalla v1.42 il taglio sulle riserve chiudeva il replay solo sul pareggio o sul +1 negli ultimi 30 s del quarto tempo. Su proposta di Ale («a volte può essere una variazione») compare anche negli altri gol, circa uno su tre, con l’esultanza piena delle riserve. Nel finale punto a punto resta sempre.

## v1.54 — Pagina corta accettata nell’app della schermata Home

La v1.53 prendeva per buona la pagina corta di iOS (`100dvh`, schermo meno 59 px) e stringeva la home per starci. Dopo la foto di Ale («il tap non è preciso, come se tutto fosse shiftato di un tasto») la radice chiede invece l’altezza dello schermo intero (`min(100lvh, 100% + margine in alto)`). Altri sviluppatori riportano che iOS allunga la pagina a tutto schermo quando è alta almeno quanto lo schermo. Le schermate restano a `100dvh`, che dopo l’allungamento vale lo schermo intero.

## v1.53 — Schermate a tutto schermo dalla schermata Home di iPhone

Nella v1.51, aperto dalla schermata Home, le schermate del menu passavano da `100dvh` a `height:100%` (`html.ios-installata #menu .vista`), pensando che Safari togliesse per errore la fascia dell’orologio. Sulla foto di Ale della v1.52 la pagina si vede invece solo per `100dvh` (852 − 59 = 793 px): la striscia in fondo WebKit non la disegna. Le schermate alte 852 mettevano Bacheca · Comandi · Informazioni e il CONTINUA delle squadre nella striscia invisibile, senza poter scorrere. Ora le schermate restano a `100dvh` e la home in verticale si stringe per starci. La prova «dalla schermata Home» simulava una pagina di 852 px con le schermate a 793; ora la pagina è di 793 px e il menu di 852, come sul telefono.

## v1.52 — Piscina ridisegnata dietro il menu, striscia solo di lato, schede «Continua» a tutta riga e partita singola fra nazionali

Dietro il menu la piscina si ridisegnava a ogni fotogramma («lì si continua a disegnare la piscina dietro il menu», `main.js`), anche se il fondo del menu la copre del tutto. Ora nella home e nella pausa si disegna all’apertura e quando cambiano qualità, risoluzione, piscina o misure dello schermo; con la regia del gol ancora a schermo si continua a disegnare.

La striscia delle squadre (`.elenco-sq`, `.es`) aveva `touch-action:pan-x`: dal dito sulle bandiere la schermata non scorreva in verticale. Ora `pan-x pan-y`.

In verticale le schede «Continua» erano a tutta riga, una sotto l’altra (64 px ciascuna): con quattro tornei la home superava lo schermo. Ora sono su due colonne compatte senza la parola CONTINUA, e con tre o quattro tornei i modi scendono da 72 a 64 px.

La partita singola mostrava solo le 24 nazionali (dalla v0.44). Ora ha le sezioni Nazionali, Champions League e Serie A1; le frecce scorrono la sezione della squadra; scegliendo un club contro una nazionale cambia anche l’altra squadra.

## v1.51 — Home in verticale spinta in alto e «Scegli la nazionale»

In verticale la home allineava il contenuto in basso (`justify-content:flex-end`) con il logo a `max(20px, margine sicuro)` e il giocatore a `max(128px, margine + 114px)`; le schermate del menu erano alte `100dvh`. Aperto dalla schermata Home di iPhone, Safari toglie a `100dvh` la fascia dell’orologio: la home risultava più alta della schermata e il logo saliva sotto l’orologio (39 px dal bordo su iPhone 14 Pro, sfocato da iOS), con un vuoto in fondo. Ora dalla schermata Home le schermate usano tutto lo schermo, il contenuto parte dall’alto, il logo da almeno 80 px e il giocatore subito sotto. Il sopratitolo della home «SCEGLI LA NAZIONALE.» (dalla v0.44, quando c’erano solo nazionali) diventa «SCEGLI LA SQUADRA.». La riga «Prototipo v1.xx» in fondo alla home passa in fondo a Informazioni (idea di Ale); la prova della home controlla i collegamenti in fondo invece della versione.

## v1.50 — Restituzione dell’attaccante, cambio a metà campo e recupero a nuoto della laterale

Fallo in attacco (v1.43): l’attaccante con la palla la restituiva lui stesso al punto del fallo o a un difensore dietro la linea del fallo, verso la porta di chi batteva. Ora al fischio la lascia e si allontana di poco; il difensore più vicino alla palla la raccoglie e la passa a chi ha subito il fallo oppure al portiere, che batte. Le prove `controfallo-v143` (dentro `rimesse`) e `gioco-fermo-v050` aspettano il nuovo raccoglitore; nella scena del blocco senza palla di `gioco-fermo` il difensore e chi aveva la palla non sono più bloccati, perché ora devono muoversi.

Cambio volante (v1.43): la riserva si tuffava 2,9 m davanti alla propria linea di porta e il cinque avveniva sempre a 11,6 m dalla linea di porta, vicino alla metà vasca. Ora si tuffa 1,2 m dietro la linea di porta e il cinque, sempre fuori dall’acqua, avviene fra 1,5 e 11,6 m nel punto scelto secondo l’azione. Le prove dei cambi non chiedono più che in una scena aspetti il titolare e nell’altra la riserva, né il cinque fra 9,5 e 12,5 m: chiedono il cinque nel punto scelto, attese brevi (sotto 1,5 s) e il tuffo dietro la linea. In `gol-tiri-contesto` la riserva della squadra in attacco entra nell’inquadratura dopo circa 3,5 s di nuoto, quindi le due riserve visibili si cercano per 4 s invece di 1 s (stesso conto di disegno: 63 chiamate, 149.364 triangoli).

Rimessa laterale (v0.72-v1.43): il battitore nuotava fino alla palla, anche oltre la corda o fino al punto in cui la rilanciava il bordo asciutto, e la riportava al punto di uscita, con un tempo almeno pari alla distanza / 4 m/s e nessun salto. Ora dopo 0,6 s chi batte è messo nel punto di uscita (un solo taglio; il portiere resta dov’è se è dietro il punto) e la panchina gli passa la palla. La prova `rimesse` chiede un solo taglio, la battuta dal punto e la ripresa sotto 1,6 s.

## v1.49 — Torsione che chiude e tiro al volo di avambraccio

Il tiro in torsione (TIRO tenuto cambiando lato, oppure con SPRINT, e il 10% dei tiri del computer) finiva con il busto girato di 0,72 rad (41°) verso il braccio libero e la mano verso l’altra spalla (`ACCOMPAGNA.torsione` [0,50, 0,18, −0,20]). Il limite frontale della v1.43 valeva solo per il tiro normale. Anche il busto dei tiri procedurali chiudeva più di quello del tiro normale: polso 0,18 rad, palombella 0,2, colonnello 0,1, schizzo 0,25. Le anche tenevano il 30% della rotazione registrata anche oltre il fronte (circa 7°). Ora, dopo il rilascio, spalle e anche si fermano di fronte alla porta in tutti questi tiri, la torsione accompagna con [0,54, 0,20, −0,08] e il busto di tutti i tiri procedurali gira di 0,035 rad (`TIRO_AVANTI`).

Nel tiro al volo della v1.43, dopo la presa, la mano raggiungeva la carica registrata in 0,07 s, 22 cm dietro le spalle e con il braccio quasi verticale, e lì restava ferma fino alla frusta. Ora la mano continua indietro con la palla fino a circa 46 cm, con la spalla che arretra, e riparte senza pause (`TIRO_FIONDA`).

## v1.48 — Carriera solo con la nazionale

Nella v1.44 la stagione era un girone di sola andata fra la nazionale dell’atleta e le cinque più vicine per forza: 5 giornate, punti 3/1/0, niente rigori sul pareggio. Ora la carriera si gioca con un club di Serie A1, la Champions League e la nazionale secondo l’anno, e ogni gara segue le regole della sua competizione, anche i rigori sul pareggio. Con 30-55 gare a stagione un livello vale 500 punti esperienza invece di 100, i bonus valgono 150 per obiettivo e 200 per trofeo, e gli obiettivi sono 12 gol (10 per il centroboa, 90 parate), voto 6,5 e prime 4 in A1. Prima erano 5 gol, 30 parate e primi tre posti. Le Olimpiadi entrano fra le competizioni (solo nella carriera) e la prova dei tornei le controlla con le altre nazionali. La piscina della carriera viene dalla competizione e non più da un tipo fisso per la squadra di casa. [Rapporto](versioni/v148-carriera-club.md).

## v1.47 — Una sola piscina

Dalla v1.00 si giocava sempre nella piscina sul mare ispirata a Punta Sant’Anna, e la regola v1.14 rimandava luoghi, colori e tifoserie propri di ogni piscina ai campionati di club, «quando li attiva Ale». Con i club della v1.46 Ale li ha attivati: ora ci sono sei tipi d’impianto, scelti dalla squadra di casa o dalla fase nelle competizioni e dalla tendina Piscina nella partita veloce. Restano i tipi senza nomi di città. La regola grafica «niente loghi o stemmi» diventa «niente loghi veri»: dalla v1.46 i costumi dei club portano uno stemma disegnato dal gioco. [Rapporto](versioni/v147-piscine.md).

## v1.46 — Club nella home

La home aveva tre riquadri sotto Partita singola (Mondiali, Europei, Carriera); ora ce n’è un quarto, «04 Club», che apre la Serie A1 e la Champions League. La prova dei tornei (`tests/tornei.mjs`) ripeteva ogni competizione con le regole delle nazionali; ora vale solo per Mondiali ed Europei, mentre le competizioni dei club hanno la loro prova (`tests/competizioni-club.mjs`). L’atlante dei costumi da 768 × 768 con le sole 24 bandiere diventa da 1024 × 1024 con anche i 28 stemmi dei club.

## v1.45 — Sciarpa

Avvicinare il punto di rilascio disegnato a quello fisico tagliava la spalla durante il primo tratto di volo. Il cambio di possesso restituiva anche il gomito alla lotta col marcatore a gesto ancora in corso. Ora la palla esce oltre la spalla opposta e la lotta aspetta la fine dell’accompagnamento. [Prove in partita e in replay](versioni/v145-sciarpa.md).

## v1.44 — Carriera nella home

La home offriva soltanto la partita singola e due competizioni, i Mondiali e gli Europei. Ora un terzo riquadro apre la carriera del giocatore. Le competizioni a squadre restano invariate.

## v1.43 — Tiri, recupero della palla e gioco schierato

Per seguire meglio la palla avevamo provato una trama gialla e carminio. Ale ha poi fornito le viste del WP550C. La palla di partita ne riprende il giallo, le fasce blu e gli inserti rosa. La misura 5 vale anche nei primi piani.

I numeri sovrapposti alle calotte sono stati rimossi. In diretta l’indicatore sul giocatore comandato segnala il fiato. Sui rigori la finestra fissa della ripresa lungo la linea di tiro poteva iniziare a raccolta già avviata. Ora la finestra parte dal campione della mano in acqua. Il grande mirino a raggio variabile lascia il posto a un punto bianco. L’anticipo giusto su rigore prima imponeva l’uso di due mani. Ora si può arrivare con una sola mano, e la geometria del contatto distingue una deviazione da una presa.

La v1.41 riapriva sistematicamente il possesso della boa dopo un secondo durante il giro. Ora la ricezione apre il duello con il marcatore anche durante la costruzione. Nel tiro normale la coda della clip portava il busto oltre la linea della porta. Il rigore e le conclusioni di prima dall’esterno condividono meno pose con le deviazioni sotto porta.

La rimessa laterale assegnava il punto di battuta al giocatore allo scadere di un timer. Ora il tempo necessario dipende da dove sono usciti il pallone e il battitore. I posti al time-out vengono calcolati per la squadra schierata nei posti tattici scelti. La visuale TV accompagna l’attacco con meno rotazione entrando negli ultimi metri.
Il primo tentativo sul rigore metteva già il gomito in flessione e il palmo sotto la palla prima del comando. Ale ha precisato che la mano parte sopra la sfera galleggiante e passa sotto solo durante la raccolta.

Il controfallo lontano dal portatore assegnava la palla direttamente in mano al difensore. Ora il fischio cambia il diritto di battere e la ripresa aspetta che il pallone arrivi davvero. Allo scadere dei 28 s è stata rimossa anche la consegna al difensore dopo un secondo di attesa. Il nuovo attacco comincia all’effettiva battuta, dopo la raccolta.

Il layout touch usava gli stessi tasti piccoli anche sui tablet, a ridosso della barra di Android. In orizzontale, sui grandi schermi touch, i comandi e la levetta crescono e lasciano una fascia libera sopra la navigazione di sistema.

## v1.42 — Durata, rilascio e reazioni nel replay

Il vecchio montaggio durava sempre 7 s e faceva ruotare la TV anche durante il volo del tiro. Ora il tempo segue le immagini realmente registrate e l'angolo TV si ferma sul rilascio. I lampi fra le letture cedono il posto al taglio di camera. Nei finali stretti si può vedere la squadra che ha appena segnato. La prima prova mostrava tutti i riservisti a testa scoperta in accappatoio. In partita hanno la calotta pronta, sia in costume sia con l’accappatoio.
La prima veste riutilizzava collo e mani di un altro corpo. Il giocatore in accappatoio ora usa lo stesso pallanuotista intero che si vede in costume. La veste aggiunge soltanto tessuto. La prima correzione stringeva soltanto la cintura. Ora la caduta del davanti dipende anche dalla posizione di bacino e cosce. La mano che prima si fermava aperta sopra la testa completa una sola alzata con il pugno chiuso.

La prima versione conservava per le mani della panchina le dimensioni del modello in acqua. Nei primi piani apparivano piccole rispetto a spalle e testa. La riproporzione tiene fermo il polso e corregge il contatto fra i palmi nell’applauso.

Il battimani riportava ciclicamente il volto verso l’attesa e il compagno seduto rimaneva quasi immobile. Il volto mantiene l’emozione mentre le braccia cambiano direzione e la riserva seduta ha una reazione propria.

## v1.41 — Giro di palla prima del centro

Nell'attacco schierato del computer in parità la lotta al centro cresceva con i soli secondi d'azione, dai 12 ai 26 s (`LOTTA_FASE`): ora resta al minimo fino al giro di palla (`GIRO_PALLA`) e poi cresce in 8 s. Durante il giro il centroboa servito di spalle non tira più di beduina o di sciarpa ma riapre fuori, e l'entrata automatica non parte più dopo 6 s ma dopo il giro. Il tiro di rigore non apre più un'azione nuova nelle statistiche: conta l'azione che l'ha guadagnato.

## v1.40 — Pozzetto dietro la linea di fondo

Dalla v1.29 il pozzetto rosso occupava 1,70 m davanti alla linea di fondo e l’espulso attendeva a 0,60 m dal lato del campo. Ora la tasca e il punto di attesa sono dietro la linea, accanto alla propria porta sul lato delle panchine.

## v1.39 — Palla sulla fascia e pressing guidato

La visuale laterale verificava se la palla restava nel campo della camera anche quando sul telefono quel punto era coperto da CAMBI o dagli schemi. La ripresa considera ora la posizione dei comandi visibili e lo spazio necessario per testa, palla e ricezione.

Nel pressing guidato il vecchio marcatore poteva continuare a seguire il portatore anche quando il difensore mosso con la levetta lo aveva già preso. Questa presa, se mantenuta dal lato della porta, consente una consegna reciproca. Il compagno raggiunge a nuoto il nuovo uomo.

## v1.38 — La scelta dopo la finta

Nella combinazione di finta e carica il seguito era già un tiro. Ora la CPU può servire la boa se questa ha preso posizione; rilegge la linea mentre la palla è ancora in mano. Sul telefono il rilascio del pollice partito da TIRO teneva conto soltanto del tasto iniziale. Si può ora rilasciare quel dito su PASSA mantenendo la mira con l’altro pollice.

Il primo accenno durante la tenuta cominciava a 0,37 s, e ogni gesto completo aveva altri 0,20 s di attesa dopo il richiamo del braccio. Nella v1.38 parte a 0,25 s, il richiamo è più breve e l’attesa dura 0,08 s. La pausa volontaria dietro la testa resta distinta dal recupero.

## v1.37 — il possesso di Serbia–Croazia

- v1.37. La finta corta di solo polso in precedenza ribaltava il palmo dal cielo verso il fondo anche con il braccio fermo al lato della testa. Ale vedeva soprattutto la palla girare. Nel primo tentativo di correzione la piega diminuiva, ma il palmo puntava ancora 40° a sinistra. Ora il gomito e l’avambraccio orientano la presa verso la porta anche tra due finte; la mano originale flette attorno all’asse delle nocche. Nelle finte ampie la direzione del palmo continua a seguire la posizione raggiunta dalla palla.

- Nel tiro il palmo ripeteva la stessa uscita qualunque fosse il palo scelto. Ora mano e dita accompagnano la mira solo alla fine della frusta e nel primo tratto della chiusura.
- La prima versione del tiro mirato fissava anche per il computer il palo letto prima della frusta. La lettura iniziale guida la preparazione della mano. La CPU rivaluta il portiere al distacco, come prima della modifica.
- Il portiere poteva ricevere subito l’annuncio di parata su una palla che finiva ancora in rete. Il contatto fisico resta immediato; l’esito determina parata, gol e reazione del pubblico.
- L’ordine delle proposte e l’altezza della fila potevano cambiare durante la lettura. I posti touch sono stabili e anche la scorciatoia sceglie la proposta visibile.
- La finta laterale mostrava il vecchio braccio di muro e la ricezione anticipata tendeva la destra anche per il mancino. Il disegno ora segue la copertura e la mano del ricevente.
- Il pressing poteva trasferire tocchi già contati a un nuovo portatore o a un diverso controllore. Il conteggio ricomincia per il nuovo duello. La camera TV e la scia distinguono possesso schierato, ripartenza e scatto.

## v1.36 — gesti del marcatore

Il repertorio della v1.35 attingeva alle sette clip del pacchetto v12 di Ale. Ora comprende anche tre animazioni create sullo stesso scheletro per il primo piano dopo il gol. Lo schiaffo, prima un gesto simultaneo ripetuto a entrambe le mani, ora alterna i due palmi. Il sorriso che restava al massimo per tutta l’esultanza lascia spazio a espressioni legate alle fasi di ciascun gesto. [Rapporto v1.36](versioni/v136-esultanze.md)

## v1.34 — sotto porta: respinta, seconda parata, tap-in (Ale, 18/12)

- Sul tiro gli attaccanti restavano ai loro posti → i due più vicini alla porta entro 4,5 m vanno davanti alla porta per la
  respinta (`RESPINTA`, `vaSullaRespinta`).
- La respinta in volo la poteva prendere solo la difesa (intercetto); l'attacco aspettava che cadesse in acqua → la prende chi le
  passa a portata di mano, di tutte e due le squadre, tranne l'attaccante sulla palla che sta entrando in porta.
- Il portiere usciva sulla palla vagante ogni volta che era il più vicino della sua squadra entro 6,5 m → esce solo se arriva prima
  dell'attaccante più vicino (0,4 m di margine), se no resta in porta per la seconda parata.
- Chi riprendeva la respinta sotto porta ripartiva con la costruzione (il centroboa escluso dal tiro immediato) → tira subito con una
  linea verso un palo; entro 2,2 m è un tap-in senza forza verso il lato lontano dal portiere (`sullaRespinta`, `o.tapIn`).

## v1.35 — tiro sotto braccio, controtempo ed esultanze secondo il gol

- Prima l'identità del marcatore e il numero del gol bastavano a scegliere fra tutte e sette le esultanze. Ora il punteggio dopo la rete e il tempo residuo determinano il repertorio. Le due clip del portiere accantonate nella v1.04 entrano nei pareggi e nei sorpassi degli ultimi 30 s del quarto tempo.
- L'espressione «sotto braccio» indica il braccio alzato del portiere. La chiamata della telecronaca richiede l'attraversamento effettivo sotto il suo braccio, dalla spalla alla mano. Per «controtempo» valgono sia il tiro sul lato lasciato libero o sulla ricaduta del portiere, sia il tiro fuori ritmo dopo una breve sospensione della carica.

## v1.33 — qualità su telefono

La v1.32 adattava la risoluzione e legava il riflesso dell’acqua alla soglia di 1,75×. Dalla v1.33 i dettagli di acqua e pubblico hanno tre livelli e Automatica li sceglie in base ai tempi di disegno osservati in partita. In Alta su touch il riflesso dei telai delle porte si calcola nel materiale della vasca. [Rapporto](versioni/v133-qualita-telefono.md)

## v1.32 — visuali di partita

Ale ha scelto di aggiungere tre alternative alla ripresa TV unica. TV resta la prima scelta. Dopo la prova sul telefono Ale ha sostituito la frontale a vasca intera con la metà in cui si svolge l’azione. Il punto di vista conserva il verso della propria squadra anche quando cambia il possesso. [Rapporto](versioni/v132-visuali-partita.md)

## v1.31 — pubblico e luce in vasca

I colori emissivi degli spettatori passano al materiale illuminato. La reazione uniforme al gol lascia posto a tempi e gesti diversi per settore. L’ovale sotto ogni atleta diventa un’ombra proiettata sul fondo dai giunti del modello. [Rapporto](versioni/v131-pubblico-vasca.md)

## v1.30 — marcatura sulla diagonale, raddoppio, spazi in attacco (Ale, 18/12)

- Marcatore che punta dove il suo uomo era un attimo prima (riferimento in ritardo della Difesa) più 0,8-1 m verso la porta: con
  l'uomo che porta palla verso la porta quel punto restava dietro di lui, in scia → su chi ha la palla e nuota, dopo 0,3 s di
  reazione lo legge 0,4 s avanti e, se va verso la porta, taglia sulla diagonale uomo-porta (`MARCATURA`, `riferimentoMarcatura`).
- Raddoppio di Ale (F, B del controller): il compagno più vicino, chiunque marcasse, nuotava dritto sulla palla per 3,5 s →
  raddoppia uno solo, chi marca l'uomo meno pericoloso entro 6,5 m (mai il marcatore del portatore o del centroboa), tra la palla e
  la porta a tenaglia con il marcatore; finisce anche quando la palla cambia mano (`RADDOPPIO`, `sceltaRaddoppio`).
- In parità gli attaccanti senza compito potevano andare dove li portava il posto o l'appoggio, anche addosso a chi aveva la palla →
  chi non fa lo schema resta ad almeno 3 m dal portatore (`SPAZI`, `spaziaAttacco`); niente taglio con blocco
  mentre il centro sta ruotando.

## v1.28 — portiere sulla palombella, allontanamento dopo il fallo, schemi in parità (Ale, 18/12)

- Palombella non presa trattata come un tiro letto male: corpo e braccio del portiere dalla parte opposta alla palla → verso la palla,
  con il braccio corto (`parata-portiere.js`, `lob`). Sui tiri tesi l'errore di lato resta.
- Chi ha fatto fallo marcando chi ha la palla si allontanava a stile libero, di spalle alla palla → arretra sempre con la bicicletta
  guardando la palla, disegnato in dorso seduto (`targetDopoFallo` `indietro`, `arretraDopoFallo`).
- Chiamate in parità A, B, C e P, tutte quelle possibili sempre visibili (tre o quattro bottoni) → sei chiamate (in più U uscita del
  centro e T taglio dell'ala), al massimo tre alla volta a rotazione; Q/W/E e la croce del controller chiamano le tre mostrate, non più
  A/B/C fissi (`chiamateInRotazione`).
- Computer contro il pressing: primo schema sempre taglio con il passaggio o blocco → giro solito, uscita del centro (solo con il
  suo centroboa anticipato), taglio dell'ala (`schemaInRotazione`).

## v1.26 — difesa e superiorità (punti 06 e 07 della consegna)

- Difesa con due uomini in meno sui primi quattro (o tre) posti della difesa a cinque (`DEF_DOWN`), con le stesse regole di
  scivolamento → posti propri: quadrato con quattro (`DEF_DOWN4`), triangolo con tre (`DEF_DOWN3`), mosso da `postoRidotto`. Con i
  primi quattro posti mancava sempre quello del palo e dell'ala sinistri: con la palla all'ala sinistra era libero chi la aveva.
- Attacco con due uomini in più con gli stessi tempi del 6 contro 5 (tiro pulito dai 7 s, voglia piena da 12 s) → tiro pulito
  dai 2,5 s e voglia che sale da lì (`SUPERIORITA.doppia`).
- Aiuto sul pericolo urgente solo da chi marca un uomo oltre 7,5 m dalla porta, un'ala larga lontana o il lasciato dalla zona →
  sul centroboa battuto (a meno di 4 m) aiuta anche chi marca un tiratore oltre 6,5 m e ad almeno 4 m dalla palla (il punto), contro l'attacco schierato.
- Falso centro senza risposta della difesa (scambio solo se il marcatore era superato, aiuto solo sul centro ricevibile) → lettura
  dal nuoto: scambio in tempo o aiuto del marcatore forte se tardi (`FALSO_CENTRO`).

## v1.24 — qualità editoriale e tempi delle chiamate

Catalogo interamente equivalente e “tanti testi diversi” come prova di naturalezza → curazione esplicita separata per ID, qualità distinta da copertura. Passaggi nominali/generici con cadenze indipendenti → budget comune, nome globale12s. Nome al posto della parata → esito comprensibile. Solo gol interrompe A → anche azione urgente interrompe la descrizione ordinaria; risveglio fuori dal callback fisico, senza attendere due tick. Candidato sempre freddo possibile sul tiro brevissimo → eccezione al solo rilascio per chiamata breve locale pronta, senza allungare TTL. Bonus automatico a shot.* → fatto utile/tema fresco, non mano da sola; B evita ripetere il fatto appena detto da A nella stessa catena. Taglio immediato anche dell’ultima sillaba di “Tira!” → coda breve massimo220ms, poi gol senza pausa ordinaria. Falli ordinari tardivi → scadenza1,2s; annunci di cambi/rientri durante replay → focus all’analisi; massimo vantaggio tecnico sull’1–0 → minimo2reti reali. L'audit v123 non dimostrava l'eliminazione di tutta la prosa burocratica. [Audit](telecronaca/audit-regia-v124.md).

## v1.23 — direzione e archivio della telecronaca

Cooldown unico anche fra due gol distinti → deroga della sola famiglia per fatti decisivi, variante ancora soggetta ai propri limiti. Analisi subito dopo gol più altra sul replay → B attende il filmato nativo e massimo una per catena. Avvio senza durata residua → durata locale entro remainingMs osservato meno tempo trascorso e220ms. Scelta per sola variante → preferenza morbida anche per argomento canonico, guardie intatte. Compressi tutti in RAM12MiB → archivio IndexedDB128MiB più LRU RAM negli stessi12/24MiB; timeout45s per operazione per i lotti estesi. 390registrazioni →2.300frasi dopo1.910nuove clip autorizzate da Ale entro circa25USD;477nomi preservati. Quattro rifiniture di dizione separate dal piano congelato, con originali conservati. [Rapporto](versioni/v123-regia-archivio-telecronaca.md).

## v1.22 — ampliamento della telecronaca

Precaricamento di tutte le voci decodificate → compressi locali entro 12 MiB e cache PCM rotante entro gli stessi 24 MiB; rete solo in prepare. Scelta fra sole voci pronte → candidato fissato durante warm e rivalutato contro TTL/contesto, anche dopo eviction. Replay nuovi con relevance implicita 0 → analisi contestuali a 2 come le precedenti, principi generali a 0; piano TTS intatto. Warning sul possesso osservato anche a tiro partito → solo prima del tiro e scartato in coda dopo reset/pausa/rilascio. 90 frasi → 390 dopo consenso specifico a 300 nuove clip; 477 cognomi invariati, nessun nuovo consenso futuro. [Misure e limiti](verifiche/v122/README.md).

## v1.21 — regia della telecronaca

Sequenza privata identica a ogni reset → seme ripetibile nelle prove, seme di sessione e partita nel runtime; rotazione delle varianti valide meno usate. Catalogo nominale assente → chiamate intere per identità congelata e solo convocati. Commento tecnico generico nel replay e possibile prosecuzione dopo Salta → fatti congelati della stessa azione e chiusura esplicita di coda/voce anche per Orus derivato dal gol; decisione campionata una volta per evento. Decodifica alla frequenza della scheda → decoder offline a 24 kHz quando supportato, tetto di 24 MiB conservato. 58 clip → 90 frasi e 477 nomi dopo consenso specifico per 509 clip, 58 originali intatti. Nomi brevi normalizzati su finestra estesa dichiarata, mantenendo durata e dati originali; nessun LUFS dell'asset inventato. [Stato e limiti](versioni/v121-telecronaca-contesto.md).

## v1.20 — attacco del computer in parità con uno scopo (Ale, 10/12)

- Passaggi del computer scelti da apertura, distanza, rischio e penalità del ritorno subito a chi l'ha passata (v0.94) → in più un
  costo dello scopo (`PASSAGGI_SCOPO`): l'ala (posti 1 e 5) riceve solo se da lì tira o serve il centroboa che chi passa non può
  servire, quando l'azione è pronta per la palla al centro; un passaggio a chi è oltre 8,5 m dalla porta costa 0,9 punti per metro.
  La penalità del ritorno spingeva il 4 verso il 5 e il 2 verso l'1, unici vicini rimasti: 42% dei passaggi tra 1-2 e 4-5. Se l'ala
  senza scopo resta l'unica linea libera (pressing a uomo), chi ha la palla la tiene fino a 2,8 s invece di passarla subito.
- Sostituto del cambio volante servito da 10,5 m dalla porta (v0.82) → da 8,5 m, anche nei passaggi che fanno partire blocchi,
  entrate e appoggi degli schemi (prima solo nella circolazione). Il segno del cambio non si cancella più a 10,5 m (la difesa lo
  marca da lì come prima).
- Portatore marcato stretto senza passaggi: aspettava lo schema automatico (fino a 3,2 + 2,8 s) e poi la fine della pressione,
  fino a 6-9 s con la palla in mano → dopo 1,2 s nuota verso il perimetro e chiama un compagno d'appoggio, dopo 2,8 s tira se ha la
  linea o passa accettando più rischio (`SBLOCCO`); l'attesa degli schemi automatici è al massimo 2,2 s; trattenuto oltre 1,5 s
  lascia la palla e si prende il fallo, tranne negli ultimi 4,5 s dell'azione (lì il fallo semplice costa tempo e si tira).
- Centroboa girato fronte porta e contrastato: aspettava la fine dei contrasti (fino a 16 s contro il pressing) → scarica dopo
  0,7 s, in lotta e fuori.
- Ricezione sotto porta: il tiro si decideva dopo l'attesa degli schemi e con la pazienza della costruzione, intanto il difensore
  contrastava e la palla tornava indietro (58% dei non centroboa entro 5 m) → entro 5 m con angolo e linea libera tira dopo 0,2 s
  anche con il marcatore vicino (`SOTTO_PORTA`); con il tiro libero dentro i 6 m resta il divieto della v1.13.

## v1.19 — boa, passaggio e gioco senza palla (punti 04, 09, 05), lotta al centro disegnata

- Rischio del passaggio calcolato con una sola velocità, 8,5 + 3,5 × Passaggio (circa 10,9 m/s) → con il tempo di volo del
  passaggio che partirebbe davvero (`tempoVoloPassaggio`: teso 11-15,5 m/s, morbido 6,5-9 m/s, morbido alla boa marcata). Misura
  di partenza: tesi veri 14,6 m/s, morbidi 8,3 m/s (654 passaggi in 3 partite).
- Cono ambiguo della mira sul touch di 10° (scarto 8°) uguale per tutti → 11° (scarto 9°) per il centroboa in parità quando la mira
  si allontana di oltre 4° dal compagno puntato (`MIRA_PASSAGGIO.conoBoa`, `scartoBoa`, `precisoBoa`); gli altri compagni restano a
  10°. Coni più larghi (16°) servivano la boa ancora di più ma la prova `mira-passaggi` (mira esatta almeno 90%) scendeva sotto.
- Blocco: se il tagliante riceveva durante il blocco, il bloccante usciva verso il punto scelto all'avvio, dalla stessa parte del
  taglio → l'uscita si rilegge in quel momento (`scegliUscitaBlocco`), lontano da chi ha la palla e con la linea libera.
- Duello centroboa–marcatore fatto solo di geometria (posizione, anticipo, vantaggio della lettura): un centroboa di Forza 96 vinceva
  quanto uno di 60 → la forza (Forza, peso, equilibrio, specialità; `LOTTA_FORZA`) pesa su espulsioni guadagnate, falli in attacco,
  palle rubate e girata; nel contatto il più forte cede meno posizione (prima metà e metà) e frena l'altro. Conta la differenza dal
  duello solito (+0,34): con il vantaggio grezzo le espulsioni salivano da 11,6 a 14,0 a squadra.
- Lotta al centro disegnata con i due corpi fermi uno accanto all'altro a 0,8-0,95 m e le braccia giù (Ale: «molto scattose [...]
  sono praticamente immobili») → corpi disegnati più vicini (fino a 45 cm tra i colli), mani sul corpo dell'avversario, spinte e
  ondeggiamento (`LOTTA_VIVA`, `grafica/lotta-vista.js`); la spinta della lotta sul busto è smussata (prima saltava fino a 8 cm in
  un fotogramma tra schiena e faccia). Solo disegno: la partita non cambia.
- Due punti di Claude della v1.09 assegnati alla v1.19 (giri del fronte della fisica a 630°/s con lo sfarfallio tra disteso e dritto;
  dieci uscite dal dorso con la testa che si sposta di 9-18 cm) → spostati alle rifiniture («poi»): la v1.19 ha preso la lotta al
  centro chiesta da Ale.

## v1.18 — rigore arcade (spunto H)

- Rigore con la regia TV unica, come il resto della partita → nel rigore con la squadra di Ale la camera va dietro il tiratore con la
  porta al centro e torna alla regia TV appena parte il tiro (Ale: «per il rigore devi cambiare inquadratura e far vedere solo la
  porta [...] Poi una volta effettuato il tiro la visuale torna ad essere quella normale»). La regia unica vale ancora per tutto il resto.
- Tiro senza minigioco di precisione (anello oro e PRONTO, punto scelto dal gioco) → solo nel rigore, mirino mosso con la levetta e
  anello che si stringe tenendo TIRO; il tiro va dentro l'anello al rilascio (scelta di Ale del 7/12, anche nella serie finale). Nel
  resto della partita il tiro resta senza minigioco.
- Portiere di Ale sul rigore automatico (stessa lettura del tiro della partita) → lo comanda Ale: punto con la levetta, TUFFO con il
  tasto del tiro; attesa a mani basse, presto ricade con le mani alte, tardi non arriva, a due mani se intuisce l'angolo (Ale, 10/12).
  Il portiere del computer sul rigore di Ale non legge più il tiro: intuisce lato e altezza e sceglie quando partire. Computer contro
  computer: rigore come prima.
- Avviso «Rigore: carica e tira in un solo movimento» al rigore della squadra di Ale (`setupPenalty`) → l'avviso del mirino o del tuffo lo dà
  `rigore-arcade.js`.

## v1.17 — tattica solo nella scheda Tattica, menu tra i tempi

- Tattica in campo: la striscia in alto si apriva con attacco (Arco, Entrata, Incrocio, Palla al boa) e difesa (A uomo, Zona,
  Pressing, Zona a M) da cambiare in partita; Q/W/E/4 (croce del controller) cambiavano attacco o difesa → in campo resta solo il
  piano in uso, che apre la scheda Tattica; Q/W/E e 4 o R chiamano gli schemi A, B, C e P, e in difesa Q prende la difesa di
  emergenza quando il centroboa passa davanti (Ale: «lascia solo la possibilità di chiamare schemi ma la scelta tattica generale
  lasciala scegliere nella scheda "Tattica"»).
- Tra i tempi e nel time-out il gioco ripartiva da solo dopo il conto alla rovescia o i 2,6 s del time-out; statistiche solo nelle
  prove automatiche → si apre da solo un menu con statistiche, cambi e tattica, e si riparte con Riprendi (anche nel time-out del
  computer; non nelle partite del computer da solo).

## v1.16 — transizioni come le vuole Ale

- Ripartenza: scatta solo chi può guadagnare un vantaggio sul difensore (v0.67, scelta di Ale) e la prima linea arrivava ai 2 metri
  insieme alla palla → la prima linea (1, 6, 5) scatta fino ai 2 metri finché ha energia e non ha il difensore addosso davanti, e
  scatta anche chi resta più di 3 m dietro la palla. Ale, 9/12: «Alla fine della transizione tutti i giocatori devono essere nella
  loro posizione: 1, 6 e 5 ai 2 metri, 2 e 4 a 3/3,5 metri e 3 tra i 4 e i 5 metri» (oltre la linea dei 2 m).
- Posti dell'attacco schierato (`FORM`): mezzi a 5,8 m e punto a 7,5 m dalla porta → 5,5 e 7 m. Posti d'arrivo della transizione
  propri (ali a 2,25 m e 4 m dal centro, centroboa a 2,6 m, punto a 7 m con `RIPARTENZA.d3`) → quelli dell'attacco schierato (ali
  a 1,7 m e 6,2 m dal centro); restano i posti propri solo dove c'è il portiere con la palla (aperture) e nella superiorità.
- Fine della transizione con la palla ai 5,5 m → senza superiorità quando tutti sono entro 1 m dal posto, dopo 12 s o con la palla
  a 2 m dalla porta; con la superiorità resta 5,5 m. Chi porta palla puntava sempre i 5,2 m scattando → senza superiorità non
  scatta, aspetta la prima linea, si ferma al suo posto o scarica dalla prima linea al perimetro (se non è libero davanti alla porta). Durante la transizione il
  computer non taglia e non blocca (prima entrate e blocchi partivano appena la palla era vicina).
- Controfuga con superiorità: stessi posti dell'apertura → la prima linea va in porta su tre corsie (ali a 4 m dal centro).
- Uscita dal blocco: il bloccante libero tirava solo se la finestra era ancora aperta dopo la presa (0,08 s) → la legge quando la
  palla gli arriva e, se era aperta, tira subito (con i mezzi a 5,5 m il loro difensore entrava di 2 mm nei 1,6 m proprio allora).

## v1.15 — CI più veloce

- CI in un solo job con circa 115 passi uno dopo l'altro (media 47,5 minuti) → job paralleli con la costruzione una volta sola
  (`dist` come artefatto), prove veloci per prime e filtro dei file toccati (`strumenti/ci-filtro.mjs`): solo documenti nessuna
  prova, solo telecronaca le sue, solo grafica e interfaccia tutte le prove con 2 partite rapide, il resto e `main` tutto. Prima
  ogni push faceva sempre tutto.
- Le 8 partite ITA–HUN della taratura erano solo locali → girano anche nella CI (due per job) quando cambia il codice del gioco e su
  `main`; la tabella gioco contro realtà è nel job `partite-unione` e il riassunto nell'artefatto `screenshot`.
- Le partite simulate senza immagine preparavano comunque il disegno a ogni fotogramma (60% del tempo) → con `senzaDisegno` non lo
  preparano più: stesse partite, fotogramma per fotogramma, circa tre volte più veloci.

## v1.14 — ripartenza sugli schemi di apertura, piscina senza luogo

- Ripartenza con un compagno in uscita per il cambio volante: tutta la squadra lasciava lo schema d'apertura e tornava ai posti per
  vicinanza (regola v0.46, confermata nella v0.54 «con un uomo espulso o in uscita») → lo schema resta; i posti per vicinanza solo con
  un espulso. Anche l'assegnazione dei posti al recupero non saltava più per un cambio in corso.
- In viaggio verso il posto dell'apertura si puntava il posto lontano (corsie di viaggio v0.91 raggiunte solo all'arrivo) → un punto
  della propria corsia 4 m più avanti (`TRANSIZIONE.anticipo`).
- Assegnazione dei posti al recupero (v0.91): corsia, linea, mancino e resta, senza badare agli incroci → due compagni alla stessa
  altezza non si scambiano il lato (`TRANSIZIONE.incrocio`).
- Striscioni della piscina con il nome di una città («MILANO»; la proposta di Claude era «RECCO») → nessun nome di luogo («FAIR
  PLAY»). Ale, 9/12: «gli striscioni vanno resi anonimi dal punto di vista geografico. Quella piscina non è un luogo».

## v1.13 — tiro libero dopo l'espulsione, alza e tira, finte nel tiro più frequenti, comandi e testi

- Dopo un fallo da espulsione chi aveva la palla giocava senza il segno del tiro libero (`exclude` non lo metteva): il tiro in carica
  partiva e dentro i 6 m, anche dentro i 2 m, si poteva tirare direttamente → ora batte un tiro libero come dopo il fallo semplice
  (dentro i 6 m deve passare). Ale (spunto F): «Per me dovrebbe passarla a un compagno».
- Comandi: «tenuto = preparazione e finte continue, potenza massima in 0,9 s, tiro al rilascio» valeva sempre → con il tiro libero
  fuori dai 6 m TIRO tenuto non finta e oltre 1,15 s è controfallo (alza e tira, spunto G: «il movimento deve essere continuo,
  altrimenti è controfallo»). Prima il controfallo per chi si ferma a braccio carico c'era solo nel rigore.
- Computer con un tiro libero da fuori i 6 m: passava quasi sempre → alza e tira in buona posizione (`ALZA_TIRA`).
- Pressione del contrasto di disturbo (`CONTRASTO.pressione`, 1,1 s senza tiro): restava anche dopo il fischio e, con il tempo fermo,
  alla ripresa chi batteva non poteva tirare (né il computer né Ale con TIRO) → finisce con il fischio del fallo o dell'espulsione.
- Finta nella carica (`FINTA_CARICA`): quote dietro 0,85, mezza 0,55, larga/raffica/mista 0,5, di polso 0,4, di bomba 0,35, di spalla
  0,25, «liberato» 0,5, occasione palese esclusa → dietro 0,95, mezza 0,75, larga/raffica/mista 0,7, di polso 0,55, di bomba 0,5, di
  spalla 0,35, «liberato» 0,8, occasione palese 0,6. Dopo una finta riuscita fatta per tirare il computer scaricava anche solo per un
  difensore vicino (`press<1,25`) → tira (Ale: «il tiro fintato è più frequente»).
- Finta seguita dal passaggio (v0.55): 30% delle volte che il computer scarica → 15% (`FINTA_SCARICO`), mai con il tiro libero
  (Ale: «a volte capita che si finta e poi si passa la palla anziché tirare»).
- Espulsione con la palla in volo su un passaggio della squadra che subisce il fallo: chi riceveva giocava senza tiro libero → batte
  il tiro libero chi riceve la palla.

- Schermata «Comandi di gioco»: foto della v0.44 (squadra arancione, tasto TAGLIO, «2x finta»), testi lunghi per telefono o tastiera,
  controller in una nota («B taglio») → schede Telefono, Tastiera e Controller con una riga per comando e dettagli nel riquadro «i»,
  foto nuova (Ale: «ha ancora la schermata vecchia e tasti superati»).
- Testi dei menu: descrizioni di più frasi, fonte degli schemi dell'uomo in più (libro di Mistrangelo e manuali) sulle schede e sotto
  la lista, tornei da cui vengono le rose, «circa 80 cm» del pressing, valori dei giocatori nel consiglio dei cambi → una frase
  essenziale, senza fonti né numeri inutili (Ale: «eviterei di inserire fonti o dati non utili alla comprensione del gioco»).

## v1.12 — riduzione dei consumi (solo documenti)

- Memoria `CLAUDE.md` di 112 KB con tutte le regole per esteso e le sezioni «Stato» di ogni versione → sotto i 15 KB, con le sole
  regole in vigore in sintesi e la mappa del codice; il testo completo delle regole è in `docs/regole/<area>.md`, gli stati delle
  versioni in `docs/stati-memoria.md`, spostati senza cambiamenti (richiesta di Ale: «ridurre i consumi, senza toccare il gioco»).
- Prove prima della PR: tutta la serie anche in locale → in locale solo `npm run lint` e le prove legate ai file modificati, la
  serie completa solo nella CI di GitHub. Il testo di prima:
  > - **Prima della PR**: `npm run lint`, `npm run prove` (gli stessi passi della CI in locale), `npm run verifica` (sei partite con
  > il caso bloccato e cinque immagini: guardare sempre i confronti in `tests/screenshot/confronto/`; le sei partite si possono eseguire una sola volta nella CI finale, usando `--partite=0` per il confronto locale; aggiornare i riferimenti con
  > `npm run verifica:aggiorna -- --partite=0` solo dopo averli controllati) e `npm run aspetto`. Se gioco/gambe sono già PASS nella stessa build con `prove`, `aspetto -- --no-build --solo-foto` completa le sei viste senza duplicare la partita. Nella descrizione gli esiti veri.
- Rapporto e storia: rapporto senza limite e voce completa in `docs/storia.md` → rapporto di al massimo 10 righe, che è anche la
  descrizione della PR, e una sola riga con il link in `docs/storia.md`. Il testo di prima:
  > Ogni PR: rapporto in `docs/versioni/`, una voce
  > in cima a «Versioni dopo il riordino» in `docs/storia.md` (richiesta di Ale, cambiamenti, file, numeri misurati, decisioni
  > superate, verifiche, non fatto) e aggiornamento qui delle sezioni toccate; ogni decisione cambiata va segnalata nella PR e in
  > `docs/decisioni-superate.md`.

## v1.11 — finte nella carica, stili di finta, cariche, tasti

- Cariche da dritti: passaggio del computer 0,08 s (dal nuoto 0,18 s), del giocatore 0,05 s, tiro di polso 0,04 s → 0,15 s (dal
  nuoto 0,25 s il passaggio, `CARICHE`); TIRO toccato: braccio carico 0,04 s dopo il rilascio → 0,15 s dalla pressione, almeno
  0,04 s dopo il rilascio.
- Il computer che decide di tirare dal perimetro non finta, oppure finta come gesto a sé e poi decide di nuovo a braccio tornato
  carico più 0,2 s (v0.85), e spesso passa → finta nella carica, nel suo stile, e tiro del suo seguito a metà del ritorno del braccio,
  senza nuova decisione (`FINTA_CARICA`: fine azione con almeno 3 s, con calma, a metà quota dopo un passaggio che libera; nessuno
  entro 1,5 m); viene prima della finta separata della v0.55, che resta con la regola v0.85.
- Stile larga: verso e braccio dal marchio di fabbrica → sempre da sinistra a destra (verso l'esterno per il destro) a braccio teso;
  a raffica: braccio piegato 15 giocatori su 100 → 90; tre stili nuovi (mista, dietro la testa, solo polso) e giocatori ridistribuiti
  tra nove stili.
- Braccio della finta dal marchio di fabbrica 85 volte su 100 (v0.87) → in ogni finta negli stili descritti da Ale (`braccioFisso`).
- Portiere che abbocca a una finta: per 1,1 s para 0,25 in meno → con la finta dietro la testa abbocca una volta e mezza più spesso,
  per 0,9 s para 0,4 in meno e nel disegno salta (`FINTA_DIETRO`).
- Verso della finta: quello preferito 70 volte su 100 per tutti (v0.87) → per gli stili senza un verso fisso; la larga va sempre
  verso l'esterno, quella dietro la testa sempre avanti e indietro (le prove della v0.85 e della v0.87 misurano la regola dei 70 e
  degli 85 su 100 con gli stili «di spalla» e «mezza»).
- Sprint da tastiera su Shift → S.
- TIRO e SPRINT sul touch a 8 px l'uno dall'altro → 26 px.
- Chi punta la porta senza nessuno davanti (in vantaggio o nel 1 contro 0 della controfuga) poteva fintare e tirare con la scelta
  generica del tiro già da 6-8 m → non prima di 4,6 m in vantaggio (`VANTAGGIO.punta`) e di 5,4 m nel 1 contro 0
  (`VANTAGGIO.unoZero`), salvo un difensore che lo raggiunge da dietro entro 1,6 m (prova `npm run attacco`).
- Ripartenza: chi porta palla lontano dalla porta, aggirando un difensore, poteva scivolare nella corsia del compagno che gli nuota
  davanti → oltre 12 m dalla porta resta ad almeno 2,4 m di lato da lui (`contropiedePortatore`, `TRANSIZIONE.separa`).
- Ripartenza: scatta solo chi può guadagnare un vantaggio (v0.67, scelta di Ale) → scatta anche chi sta davanti al compagno con la
  palla, nella sua corsia ed entro 3,5 m, per lasciargli spazio (decisione v0.58: nessuno intorno a chi porta palla; `scattoUtile`). Ale (8/12): «in ripartenza i giocatori dovrebbero seguire gli schemi di apertura e dovrebbero essere meno di intralcio tra di loro»: da rifare.

## v1.10 — icona dell'app

Monogramma SVG W7 usato anche per generare i PNG iniziali → illustrazione scelta da Ale con pallanuotista, pallone e nome WATERPOLO7; cinque PNG dedicati a browser, iPhone e Android. Il logo del menu resta quello esistente. Generatore da PNG sorgente conservata, senza chiamate esterne; nuovi URL delle immagini, stessa identità dell'app e stessi salvataggi. Aggiornamento dell'icona installata non garantito immediato dal solo cambio del manifest. [Rapporto](versioni/v110-icona-app.md).

## v1.09 — corpo più naturale (solo disegno)

- Dorso disegnato uguale a quello del gioco, che esce in un fotogramma (busto da 33° all'indietro a 27° in avanti in circa 0,1 s) →
  esce in 0,3 s (`DORSO_VISTA`); entrata come prima; con un passaggio in arrivo il dorso disegnato si scioglie mentre la mano si allunga.
- Pesca v0.63: palla che lascia l'acqua solo mentre la mano le passa sotto (un quinto della pesca, 0,03 s in un passaggio partito
  nuotando) → da quando la mano arriva sopra fino alla fine della pesca; pesca che parte sempre dal punto davanti alla testa → da dove
  la palla è disegnata.
- Palla dalla testa alla mano (e ritorno) in un fotogramma all'avvio o all'interruzione del gesto → in 0,15 s (`DAVANTI_VISTA`); la
  pesca di un gesto interrotto non tiene più la palla nella mano mentre il giocatore nuota.
- Protezione v0.96: rotazione azzerata nel raccordo d'ingresso del gesto (0,08-0,2 s) e solo sotto 0,7 di assetto → si scioglie fino
  al rilascio, per tutto il gesto (`residuoProtezioneVista`).
- Tiro diretto Plask v1.06 con la palla protetta: la posa registrata girava tutte le spalle nel suo ingresso (fino a 1.600°/s) →
  spalle sulla strada tra posa protetta e registrata fino al rilascio (`PROTEZIONE_TIRO`).

## v1.08 — installazione e margine inferiore

Soli meta tag per la Home → manifest con identità, icone, avvio e scope relativi alla sottocartella GitHub Pages, display standalone e istruzioni per Android/iPhone. Il margine inferiore azzerato per qualunque display-mode standalone → azzerato soltanto per navigator.standalone iOS; Android conserva i propri margini. Nessun service worker o nuova cache; offline separato. [Rapporto](versioni/v108-installazione-pwa.md).

## v1.07 — lettura del tiro e numeri in acqua

Secondo raccordo del fronte durante tiro da nuoto a16rad/s → stesso GIRO_TIRO6rad/s. Fixture attacco con palla rimasta sul tiro precedente → palla ricollocata insieme al recuperatore; assert e corsie AI conservati.

Superati: GK che usa crossZ già perturbato per il lato della finta, muro disponibile durante lo stun, superiorità dalla sola presenza di un avversario escluso. Ora osservazioni visibili, occlusione3D numerica e confronto effettivi relativi;6v6 distinto da5v5/4v4. Slot, riferimenti vivi, controllo umano e preset conservati; la lettura non assegna una parata senza contatto. Invariati potenza/precisione,regole,asset e controlli. [Rapporto e limiti](versioni/v107-portiere-parita-integrazione.md). Conservate le decisioni v1.06 di Claude, inclusi arbitraggio, mani e giro del tiro.

## v1.05 — frequenza e finestre della telecronaca

Superati il pacchetto runtime di26clip, il cooldown unico120s e B soltanto in pausa/replay: ora58clip, chiamateA45s/analisiB90s, famiglie distinte e analisi di principio dopo passaggi reali anche in finestre live verificate. Tiro/pressione/fischio interrompono B; i tiri conservanoTTL1,1s. Voci, originalev015, assetv102 e assenza diAI in partita invariati. [Rapporto](versioni/v105-telecronaca-continua.md). DopoPR87 la release è1.05; il lotto audio congelato continua a chiamarsiv104.

# Decisioni superate

Ogni riga dice com'era prima e cosa vale dopo, dalla versione più recente. Le regole in vigore sono in `CLAUDE.md`; il contesto
completo di ogni versione è in `docs/storia.md` e, dalla v0.46, nei rapporti in `docs/versioni/`.

## v1.06 — mani delle esultanze, giro prima del tiro, espulsioni per interferenza

- Dita delle esultanze come nelle clip del pacchetto v12 (v1.04: ventaglio rigido o pugno con il pollice lungo il polso; la mano
  che non fa il gesto sempre a ventaglio) → forme naturali della mano con i tempi della clip: rilassata, pala nello schiaffo, pugno
  con il pollice sopra le dita, indice dritto quando indica; la sinistra chiude nel «doppio pugno» e indica nell'«arco verso il cielo».
- Tiro diretto (computer, tiro al volo, rigore del computer) che nella carica ripercorre il prefisso registrato del tiro Plask
  (v0.74-v1.05: busto che gira di circa 150° fino a 2.600°/s) → parte dalla posa caricata come la tenuta di TIRO dalla v0.77; la posa
  registrata entra in tutta la carica (prima sempre 0,10 s, ora 0,10-0,30 s).
- Torsione della palla protetta e del busto del rigore registrata con il segno opposto al giro delle spalle (bacino che gira il
  doppio e torna indietro di 94° all'avvio del tiro) → stesso segno delle spalle, bacino e gambe al 40% (`GIRO_BACINO_VISTA`).
- Nel tiro il corpo si gira verso il bersaglio a 16 rad/s come in ogni gesto → al massimo 6 rad/s (`GIRO_TIRO`) e la carica dura
  quanto serve al giro oltre 0,5 rad. Passaggi, finte, beduina e sciarpa come prima.
- Ripresa dopo fallo v0.94 «autore e vittima si arrestano, gli altri continuano» → al fischio si ferma solo chi ha subito il fallo;
  chi l'ha fatto smette di spingere e si allontana nuotando già durante il fischio, anche il difensore di Ale se non usa la levetta.
- Chi si allontana dal tiro libero scusato solo nei primi 0,6 s dal fallo (cioè mai: il fischio dura 0,8 s) → sempre, finché si
  allontana senza ostacolare.
- Interferenza sul tiro libero per la sola distanza (entro 1 m, anche dietro o di fianco a chi batte) → solo se ostacola: davanti
  nella direzione del gioco, a contatto (sotto 0,85 m), braccio alzato, contrasto o slancio (proposta della v0.99 accettata da Ale).
- Arbitro tarato quando c'erano le espulsioni per interferenza: lotta al centro `ESPULSIONI.centro` 9, altri contrasti 0,21, fallo
  su chi palleggia `ARBITRI.palleggio` 0,28, rigori `RIGORI` 0,45/0,25/0,5 → 5,2, 0,15, 0,13 e 0,27/0,15/0,3 (16 partite: espulsioni
  23,0 → 13,0 a squadra, dalla lotta al centro 37% → 67%, rigori 2,6 → 2,1). [Rapporto](versioni/v106-mani-tiro-espulsioni.md).

## v1.05 — frequenza e finestre della telecronaca

Superati il pacchetto runtime di26clip, il cooldown unico120s e B soltanto in pausa/replay: ora58clip, chiamateA45s/analisiB90s, famiglie distinte e analisi di principio dopo passaggi reali anche in finestre live verificate. Tiro/pressione/fischio interrompono B; i tiri conservanoTTL1,1s. Voci, originalev015, assetv102 e assenza diAI in partita invariati. [Rapporto](versioni/v105-telecronaca-continua.md). DopoPR87 la release è1.05; il lotto audio congelato continua a chiamarsiv104.

## v1.04 — viso e sette esultanze dal pacchetto v12

- Modello del pallanuotista intoccabile (SHA `8fd658a8…` dalla v0.74, «volto rimandato da Ale») → Ale chiede il viso del pacchetto
  v12: nuovo file (SHA `599e6f2d…`) con bocca, denti e quattro forme della bocca del pacchetto e le normali di tutte le forme; corpo,
  scheletro, pesi e immagine invariati. Le prove `tiro-registrato` e `rig-mani-v073` controllano il nuovo file.
- Le 18 forme del viso originali → 14 originali e 4 del pacchetto (`bocca_aperta`, `bocca_larga`, `sorriso_d`, `sorriso_s`).
- Bocca aperta fino a 1 nell'urlo del gol e nella rabbia → al massimo 0,75 (`BOCCA_MAX`), come raccomanda il pacchetto.
- Esultanza del marcatore calcolata osso per osso (si alza e agita il pugno con il braccio alzato, v0.63-v1.02) → sette esultanze registrate del pacchetto
  sul corpo del gioco, scelte dal giocatore e dal numero del gol; la posa calcolata resta per i corpi senza modello.
- Primo piano dell'esultanza inquadrato su testa e mano più alta (v1.00) → con un'esultanza registrata, sullo spazio che i polsi
  useranno per tutto il primo piano, con l'inquadratura stretta su testa e braccia; la camera della v1.00 resta per le esultanze
  calcolate.
- Prova del replay con l'esultanza scelta per il marcatore → i 18 casi passano a turno tutte e sette le esultanze registrate e
  controllano che sia davvero quella in primo piano.
- Prova `esultanza-mano` (v0.74, mano rovesciata segnalata da Ale) sulla posa calcolata: palmo della mano alzata dritto in avanti
  (prodotto con la direzione di gioco oltre 0,8) → palmo e polso fedeli alle sette clip del pacchetto, destro e mancino, nei due sensi
  del campo, confrontati con la clip originale nello stesso istante (palmo entro 4°, polso entro 2°; misurati 1,63° e 0,13°); restano
  la mano alzata sopra la testa e il polso sotto i 15° nel «braccio alzato», il cui palmo nella clip guarda in avanti e un po' verso
  l'interno (0,30-0,67). Una mano girata di 28,6° per prova viene fermata. [Rapporto](versioni/v104-viso-esultanze.md).

## v1.03 — opzione telecronaca accessibile

- Pannello nascosto senza `?telecronaca=1`/build1 → pannello presente nell’URL normale; voce spenta finché non viene attivata,
  con preferenze conservate e zero motore/timer/download vocali da spenta. I flag0 restano un veto tecnico assoluto.
- Prova browser limitata a flag assente/presente → tre casi: veto esplicito, Opzioni normali con opt-in/off e voce attiva senza
  flag di abilitazione, conservando confronto fisico, offline e budget. [Rapporto](versioni/v103-telecronaca-opzioni.md).

## v1.02 — voci scelte e registrazioni con varianti

- Scelta vocale aperta, coppie Qwen da approvare → Algieba cronista e Orus tecnico approvati da Ale nell’opzione A del test breve.
- Quattro clip Qwen nel runtime e ricerca fra1.011testi →26nuove registrazioni Gemini, selezione dal solo sidecar registrato con
  guardie conservate e corrispondenza esatta ID/voce/testo. I vecchi file e la loro provenienza restano archivio, senza fallback.
- Preparazione manuale del piccolo pacchetto → importer locale senza rete, dry-run predefinito e manifest atomico su un lotto
  completo di enunciati interi misurati. Nessuna TTS in partita e nessuna autorizzazione alla produzione massiva.
- L’inventario non diventa una promessa di copertura:1.025testi distinti e26clip. Analisi tattica approfondita, nomi, statistiche
  dinamiche, serie dei rigori finali e copertura estesa restano da realizzare/validare. [Rapporto](versioni/v102-telecronaca-voci-varianti.md).

## v1.01 — telecronaca osservativa e campioni locali

- Solo notifiche/registro testuali e quattro effetti sintetici → resta tutto disponibile, con una telecronaca sonora sperimentale
  separata e spenta di base. Si abilita tramite flag e Opzioni; nessun refactoring del gameplay per produrre battute.
- Categoria evento sufficiente per riprodurre una frase → evento canonico con fatti confermati, identità congelate, binding per
  frase, pertinenza/scadenza, priorità e memoria. Respinta e legno non provano da soli un esito senza gol; replay non è una rete nuova.
- Effetti tutti diretti alla destinazione senza distinzione → voce con volume autonomo e attenuazione dei soli effetti decorativi,
  preservando fischio e segnali del tempo. File interi locali, mancanti silenziosi; nessuna TTS obbligatoria durante la partita.
- Il database resta originale immutato; 213 aggiunte e criteri stanno in copie derivate. Inventario1.011 non significa1.011 clip:
  solo quattro clip sperimentali. Demo/voci da approvare; produzione estesa non autorizzata. [Rapporto](versioni/v101-telecronaca-dinamica.md).

## v1.00 — esultanza in diretta, replay in tre riprese, dintorni di Punta Sant'Anna

- Replay del gol di 7,6 s (1,2 s di diretta + 5,2 s di replay con l'azione TV e il primo piano registrato dell'esultanza + 1,2 s di
  ripresa, v0.63) → 10,6 s: 0,6 s di rete in diretta, esultanza dal vivo fino a 2,4 s, 7,0 s di replay a mondo fermo in tre
  riprese, 1,2 s di ripresa; si può saltare già dall'esultanza. L'attesa regolamentare del gol resta 2,6 s.
- Primo piano del marcatore che esulta registrato alla fine del replay (1,15 s registrati dopo la rete, 38% del replay) → primo
  piano dal vivo prima del replay; la clip conserva solo 0,5 s dopo la rete.
- Un'unica ripresa TV dell'azione → lo stesso gesto tre volte: TV, linea di tiro, dalla porta, ciascuna dal rilascio alla rete con
  il suo rallentatore; lampo a ogni stacco, sigla con il logo prima e dopo il replay. Le camere linea e porta usano il fit
  prospettico traslato della TV sull'intera fascia libera e restano sopra la vasca; la linea di tiro si allontana dalla
  direzione della TV (preferenza da 0,6 rad; al rilascio le tre riprese distano almeno 0,48 rad).
- Primo piano con il modello del gioco → nel solo primo piano dell'esultanza il marcatore suddiviso (16.592 triangoli invece di
  8366), se la scena resta sotto il limite `ESULTANZA_HD`.
- Sfondo: gradiente fisso sullo schermo (`scene.background`) e nebbia 70/170 m → dintorni di Punta Sant'Anna in un solo oggetto,
  cielo legato all'orizzonte, nebbia 90/520 m.
- Risultato e premiazione che aspettavano solo il replay → aspettano anche la diretta del gol sulla sirena che lo precede.
- Versione `0.xx.0` mostrata togliendo lo `.0` finale (la 1.0.0 sarebbe comparsa come «v1.0») → dalla v1.00 versione `1.N.0` (v1.01 =
  `1.1.0`) mostrata sempre con due cifre dopo il punto («v1.00», «v1.01»; `vite.config.js`).

## v0.99 — beduina, sciarpa e avambracci senza salti

- Beduina e sciarpa disegnate con la posa generica del tiro (palmo chiesto in direzioni fisse, carica `CARICA_VISTA`, rilascio e
  chiusura `THROW.R/F`, rientro verso la posa di prima) → linea del tempo propria nel disegno (`SCHIENA_VISTA` in
  `grafica/schiena-vista.js`), palmo dalla rotazione naturale dell'avambraccio (`palmoDaGomito`), chiusura che riporta la mano alla
  remata; rilascio della sciarpa disegnato 10 cm più avanti e a sinistra (la palla disegnata raggiunge quella vera con il
  `raccordoVista` già esistente). Gioco invariato: `THROW`, `p.ballW`, tempi e punto di rilascio del gioco.
- Avambraccio disegnato che, con il palmo chiesto oltre ±120°, si fermava al limite dalla parte del palmo e saltava all'altro estremo
  quando il palmo passava dietro (722 salti in 25 s di partita) → resta dalla parte da cui arriva e gira al massimo di 30 rad/s
  (`ROT_VEL` in `corpo.js`), per tutte le braccia.

## v0.98 — attesa del rigore nel test

- Superata la fixture senza seme che pretendeva la chiusura entro80frame. Una respinta valida può rallentare sotto1m/s solo dopo; caso192 chiude alframe82. Ora seed e avvio ripetibili, attesa fisica limitata4s e penT<11 per non usare il watchdog. Tutti gli assert di regole, punteggio e cronometri conservati; nessun timer o regola di produzione cambiato.

## v0.97 — pubblico 3D e regia del bordo

- Ale rifiuta i390impostori animati della v096 perché piatti e privati di dettagli. Ora massimo130persone 3D, cinque livelli di geometria e animazioni originali, dettagli protetti vicino. La densità inferiore è una scelta esplicita per i vincoli iPhone; nei piani più larghi può ridursi ancora lo sfondo piccolo. Nessun nuovo atlante raster delle persone.
- I14corpi non sono più forzati a disegnarsi anche fuori campo: il culling usa limiti conservativi della posa reale, senza cambiare geometria o visibility. Sia il primo frame replay sia le comparse storiche hanno la preparazione corretta prima del draw.
- Arbitro prima solo1984tri e spesso fuori schermo: nei primi piani torna il corpo originale7864tri; la camera TV rivela il bordo durante i segnali e rientra gradualmente. Non si sposta l’arbitro sopra l’acqua.
- La palla lontana usa720tri con raggio e materiali identici; sopra40px torna originale1472tri. Non è un cambiamento delle proporzioni.
- Il limite storico del test costumi resta per la scena escluso il nuovo pubblico; si aggiunge il limite totale vincolante di Ale. Riferimenti/tolleranze screenshot invariati.

## v0.96 — continuità dell'azione e ambiente animato, stessa PR79

- Prima il corpo applicava immediatamente il nuovo angolo di protezione quando cambiava il difensore più vicino o il calcolo attraversava ±π; ora raggiunge la posa con velocità limitata. Giunture fisiche e punto di lancio invariati.
- La memoria della protezione sopravvive ai reset ripetuti della posa ferma; identità/tempo/teleport la invalidano. Fuori dalla protezione converge a zero. Nessun cambio del modello, della clip, dei limiti di torsione o dei tempi di tiro.
- Prima il cedimento della mano dopo la presa veniva sovrascritto dalla successiva posa protetta; ora viene applicato dopo di essa, per 0,18 s con peso 0,35. Pesca e nuovi gesti prevalgono; presa fisica, J e ballW restano uguali.
- Prima PASSA toccato poco prima della presa veniva perso; ora un solo tocco entro 0,2 s dall'arrivo previsto di un passaggio del compagno può essere conservato e consumato soltanto dopo la presa reale. Direzione, identità di palla e ricevente e contesto sono verificati; altri comandi, cambio del possesso, controllo o reset lo annullano. Nessuna ripetizione tenendo il tasto.
- Prima il rientro preventivo sul tiro riconosceva punto e mezzi dal vecchio indice dell'atleta anche in parità; ora usa il posto attualmente occupato. In superiorità conserva `p.i`, perché lo schema del 6 contro 5 assegna così i propri posti. Destinazioni, velocità e esclusione di tiratore/portiere conservate.
- Prima tutte le tessere dell'arena avevano lo stesso riflesso Phong; ora un attributo per vertice distingue metallo, griglia, sedute, bordo, cemento e tessuti. Questo ritocco conserva mesh, atlante 1024², geometria, normali e UV; l'aggiunta degli asset sotto appartiene alla successiva richiesta ZIP.
- Prima il pubblico era dipinto in file statiche nell'atlante e gli arbitri a bordo erano volumi fusi nell'arena; su richiesta di Ale vengono sostituiti da 390 impostori animati ricavati da quattro GLB originali e da un arbitro animato a 1984 triangoli. L'atlante del pubblico e i suoi appoggi sono nuovi asset di contorno; il modello del pallanuotista resta originale. I vecchi conteggi delle sei mesh statiche v0.68 restano storici: va misurato il budget dell'insieme con i nuovi asset.
- Gli ascoltatori della cronaca ricevono anche i metadati dell'annuncio come terzo argomento, per animare folla e arbitro senza cambiare regole o testo delle notifiche. Terzo fallo personale ed espulsione non assegnano un rosso; le otto clip disponibili non introducono sanzioni nuove.
- L'estensione continua nella release 0.96.0 e nella stessa PR79. Il ramo locale chiamato `codex/v097-azione-completa` non comporta una release v0.97; risultati della prima consegna e prove prima degli asset non certificano l'integrazione finale.

## v0.95 — blocchi e lettura delle occasioni

- Prima blocchi spontanei fino3,2m dal preparatore e tagliante già in movimento; ora servono1,15m, mentre P conserva preparazione reale. P può usare il punto solo con copertura centrale pronta.
- Prima copertura sulla corsia del giocatore che copriva; ora sul posto vacato, oppure centro se sale il punto. Passaggio laterale effettivo prima di sciogliere il blocco.
- Prima uscita fissa e finestra esclusa da qualsiasi difensore vicino; ora uscita praticabile scelta dalla situazione e marcatore superato distinto dagli aiuti. Nessuna uscita utile: attesa/rivalutazione, nessun attraversamento di compagni.
- Prima vicinanza nel pressing annullava l'antiABA; ora l'eccezione richiede contrasto effettivo. Dai-e-vai e vantaggio reale conservati.
- La copertura P può avere palla ed essere selezionata: non è un preparatore da escludere. CPU rispetta chi sta ancora preparando/bloccando, sosta compresa; mantiene il riferimento fino alla ricezione di un servizio reale e usa lo sprint esistente per uscire; occasione palese o scelta umana possono interrompere legittimamente il piano.
- Il numero assoluto dei servizi boa non dimostra occasione ignorata: v094quota9,18%contro8,70%precedente. Nessun aumento forzato del bonus senza evidenza.


## v0.94
- PASSA confrontava la direzione sul piano dell’acqua dopo la sola rotazione della camera → i comandi e l’indicatore confrontano la direzione nella prospettiva visibile; la locomozione non cambia. Tra compagni quasi allineati si preferisce quello molto più vicino, senza una precedenza fissa alla boa o un veto al rischio scelto dall’utente.
- Ritorno al passatore penalizzato solo nei primi0,35s → memoria dei lanci reali nella stessa azione, penalità dei ritorni senza progresso anche dopo il normale tempo della circolazione; scarico sotto pressione e vantaggi reali conservati. Superiorità e scelta manuale assistita escluse dalla nuova penalità.
- Tagliante e bloccante inseguivano obiettivi mobili senza uscita → punto di blocco fermo, passaggio a lato e uscita distinta; nessuno stun automatico. Il contatto usa la separazione fisica reale, non una distanza irraggiungibile. Coperture dal posto occupato anziché dall’indice dell’atleta.
- Solo l’appoggio iniziale poteva riconoscere lo sbocco A/B/C → anche chi riceve uno scarico può leggere il vantaggio reale; boa e ala lasciano corridoi distinti. Il passaggio resta dipendente da linea, mano e vantaggio.
- Scelte basate sul solo cronometro di possesso → tempo utile minimo fra periodo e possesso, prima delle attese per uno schema. Nel quarto tempo equilibrato gli attacchi sotto di1/2gol riservano tempo per altri possessi; chi è avanti non riceve l’obbligo di affrettarsi. Potenza, mira, velocità e regole invariati.

- Passaggio CPU già preparato verso un appoggio che nel frattempo entra → nuova entrata rivalidata prima del rilascio, identità/linea/rischio ricontrollati; una ricezione ancora lontana non interrompe più il taglio per un piano ormai vecchio. La direzione manuale non subisce questo veto.
- Due/tre chiamate e blocchi solo spontanei → A/C/P normalmente disponibili, anche B con lato tecnico; P prepara il bloccante prima della partenza. Anche la CPU usa P e può tentare uno schema diverso, rispettando massimo2; la vecchia pausa12s non annulla più il secondo schema dovuto dopo7s.
- Spostamento immediato90cm del difensore al fallo → arresto senza cambiare coordinate e arretramento fisico. L’autobattuta consente di nuotare ma obbliga a passare prima di tirare, anche fuori6m; verifica d’interferenza alla battuta effettiva, senza immunità generale.
- (superata dalla v2.77: colonnello e schizzo solo da distesi) Palombella sempre prioritaria e occasione di nuoto riletta dopo la verticalizzazione → il breve tocco conserva l’occasione di schizzo/colonnello e rivalida la difesa; tenuta normale e PALOMB esplicito. Il tasto resta valido attraversando6m ed è nascosto se non può essere eseguito.
- Tipo di tiro della boa dal difensore più vicino mentre il corpo legge quello assegnato → stessa lettura per gesto e postura, senza sopprimere la protezione laterale originale del busto. Girata scelta dal corridoio e aperta soltanto dopo spostamento/vantaggio; rientro del marcatore distinto dal semplice essere vicino.
- Un solo timeout finale pari/−1 entro90s → ultimo120s scarto±2, uno per possesso, anche dal portiere; riserva dell’ultimo fino60s salvo−2. Pressione finale aumentata sul solo marcatore in contrasto, pari/sotto, con rischi regolamentari; niente aggressività extra da dietro/palla alta o alla squadra avanti.

## v0.93
- Cambio locale sul tagliante guardando solo il difensore vicino → valutazione delle due consegne, tutela della seconda minaccia e permanenza; vale anche sullo sfuggito senza `cut`.
- Aiuti indipendenti dal taglio, dalla zona e da ogni marcatore lontano → un solo aiuto di squadra; non si somma a raddoppio manuale o copertura di un cambio volante. Una semplice vicinanza non costituisce una consegna.
- Controllato escluso soltanto dai nuovi destinatari nei rientri → escluso anche come cedente. Chi rallenta il portatore mantiene il compito; uscenti esclusi.
- Vecchio indice del difensore per rientro/M → posto del suo avversario attuale; ritardo del vecchio uomo dopo il cambio → riferimento della nuova identità senza muovere il corpo.
- Bicicletta lenta anche sul proprio attaccante in nuotata → nuoto pieno su quell’entrata, recupero se superato; velocità e scivolamento tranquillo conservati.
- Fixture positive legacy che lasciavano la seconda minaccia scoperta o perdevano il vantaggio prima del taglio → preparazione con copertura reale e vantaggio persistente, tutti gli assert conservati. Nessun cambio a regole, controlli, attacco/superiorità o precisione/potenza.

## v0.92
- Il computer sceglieva tra i tre schemi di partenza e l'«Uscita del 6», compreso il «4-2 classico» di una sola fase (v0.44, v0.58: 11
  superiorità su 45 senza movimento) → solo schemi che si muovono: «4-2 che diventa 3-3», «3-3 che diventa 4-2», «4-2 → 3-3 → 4-2»,
  «Uscita del 6», «Rotazione con la tasca» (`SCELTI_COMPUTER`).
- L'ultima fase di uno schema dell'uomo in più restava fino alla fine della superiorità (v0.44) → finita la sua durata si ricomincia
  dalla prima (`UOMO_SCHEMI.ripete`); uno schema di una sola fase resta fermo.
- La squadra del giocatore restava nel 4-2 fermo finché non chiamava uno schema (v0.44) → dopo 2 s parte da sola con il primo dei suoi
  schemi che si muove; se sceglie la base no (`UOMO_SCHEMI.auto`).
- Nei cambi di fase dell'uomo in più ci si spostava scivolando sulle gambe sotto 1,8 m (v0.53) → nei primi 2 s di una fase si nuota oltre
  0,8 m (`UOMO_SCHEMI.deciso`).

## v0.91
- Il computer libero entro 6,5 m dalla porta tirava con una probabilità (nella costruzione dei primi 18 s, oltre 4,5 m, solo 0,3 della
  voglia) e poteva passare indietro (v0.64, v0.81) → libero entro 5 m (apertura 0,7, nessuno entro 2,2 m, traiettoria libera) tira
  sempre, in qualunque momento, tranne con l'uomo in più; tra 5 e 6,5 m non passa indietro né scarica per far partire uno schema: finta e
  tiro, oppure passaggio a un compagno più avanti e libero (`OCCASIONE_PALESE`).
- Circolazione con la precedenza ai vicini (v0.53, `bestPassTarget`) → il compagno libero davanti alla porta è la prima scelta.
- Controfuga organizzata con i posti per numero dell'atleta (v0.54-v0.58) → i cinque posti del perimetro vanno per vicinanza al recupero
  (corsia e linea; il centro resta al centroboa) e restano nell'attacco schierato (`TRANSIZIONE`); in viaggio ali a 6 m e mezzi a 3 m dal
  centro (prima 4 e 3,2 m: nuotavano affiancati); il punto resta 3 m dietro il centroboa; compagni a 2,4 m in transizione (prima 1,6 m).
- Chi porta palla in controfuga scivolava sempre verso il centro e aggirava il difensore da 1,9 m → resta nella sua corsia lontano dalla
  porta e aggira da 2,6 m.
- In ripartenza la palla andava avanti salvo pressione (v0.54) → con più attaccanti che difensori vicino alla porta si punta la porta e la
  palla va solo avanti, senza la costruzione dei 18 s (`VANTAGGIO`); in più il lancio lungo del portiere e di chi porta palla
  (`TRANSIZIONE.lungo`).

## v0.90
- Rigore: spalle e busto dritti verso la porta con il braccio teso indietro verso la palla (v0.88) → spalle e busto girati di circa 29°
  verso la palla, testa verso la porta (`RIGORE_VISTA.busto`, solo disegno).
- Posa registrata (Plask) della tenuta, delle finte e del tiro con tutta la rotazione del bacino (v0.74, v0.77: anche −56° in 0,7 s, fino
  a 126°/s) → il bacino tiene il 30% della sua rotazione e la schiena resta dov'era (`PLASK_ANCHE`, solo disegno).
- Entrate del computer solo con la palla al punto o al mezzo destro, il portatore pressato e un compagno smarcato (v0.68) → contro il
  pressing lo schema è dovuto dopo 6 s e 2 passaggi: la palla va dove può partire, il passaggio va anche al compagno marcato con la linea
  sicura, dopo 2,5 s entra il mezzo del lato debole, un secondo schema 7 s dopo il primo con almeno 9 s di possesso (`SCHEMI_PRESSING`).
- «Apertura del 2»: il numero 3 a 3,5 m dietro la palla del portiere, anche dentro la rete (v0.54) → mai a meno di 4 m dalla propria linea
  di porta (`CONTRO.dietroPortiere`).
- Rigore con tutti i giocatori di movimento in fila sulla linea dei 6 metri (v0.45) → 2 difensori e al massimo 2 attaccanti sulla linea
  dei 6 metri vicino al tiratore, gli altri a coppie a metà campo; nella serie finale nessuno vicino (`RIGORE_SCHIERA`).
- Il computer con la palla puntava sempre al suo posto, anche durante la finta e l'attesa prima del gesto dopo: si distendeva a nuotare
  con il braccio carico (video di Ale) → durante la finta e fino al gesto dopo resta dritto, al massimo 1,2 m alla volta con la bicicletta
  (`FINTA_RITMO.scivolo`).
- Raccordo del disegno tra due pose sempre di 0,08 s (v0.70) → proporzionale allo spostamento, 3 unità del corpo al secondo fino a 0,4 s
  (`RACCORDO_VISTA`); l'ingresso in un gesto resta dentro la carica.
- Alla presa il raccordo del disegno si azzerava (v0.70: corpo e braccio cambiavano posa in un fotogramma) → la presa raccorda la posa.
- Passaggio basso preso da chi è dritto: la palla volava da sola fino alla mano già alta in 0,12 s (v0.56, `RACCORDO_PRESA`) → la mano la
  raccoglie dall'acqua in 0,32 s come nella pesca (`PRESA_ACQUA`).

## v0.89
- Errore di mira secondo la Precisione 0,18 + ((90 − P)/30)^1,6 × 1,55 (l'errore di un 75 era il doppio di quello di un 83; un 90
  quasi infallibile) → 0,52 + ((90 − P)/30)^3,2 × 1,45 (`MIRA`): piatta tra 75 e 90 (un 75 sbaglia 1,24 volte un 83), ripida sotto 70;
  la specifica di Ale «90 contro 60 = circa il doppio dei tiri nello specchio» resta (2,10 volte, `npm run statistiche`).
- Errore di tutti i tiri × 1 → × 1,3 (`MIRA.globale`): nello specchio 85 tiri su 100 → circa 78 (nelle partite vere circa 2 su 3).
- Statistiche piene in tutti gli effetti → Riflessi, Posizione, Uscita, Difesa, Passaggio, Forza, Resistenza, Disciplina e Visione
  pesano 0,6 attorno a 75 negli effetti continui (`STAT_PARTITA`, `pesata`); Velocità, Precisione e Potenza restano piene (specifica di
  Ale); soglie, scelte tra compagni, schede e valutazioni con le statistiche vere.

## v0.88
- Tasto PALOMB. sempre visibile quando la nostra squadra ha la palla, palombella da qualunque distanza (v0.40) → tasto a comparsa solo
  fuori area (6-10 m, entro 0,6 rad dal centro della porta, nessun avversario entro 1,6 m) con il portiere fuori dai pali, per 1,2 s;
  dentro l'area la palombella è un tipo di tiro che TIRO sceglie da solo con il portiere fuori dai pali (`PALOMBELLA`, `sceltaTiroArea`).
- Palombelle del computer a caso, 12 tiri su 100 decisi oltre i 5 m → solo con il portiere fuori dai pali (dentro l'area sempre, fuori
  area con l'occasione); la finta «di bomba» finisce in palombella solo con il portiere fuori dai pali.
- Tasto a comparsa (QTE) per schizzo e colonnello nella controfuga vera, colonnello sotto 5,5 m e schizzo da 5,5 a 8 m, per tutti
  (v0.31, v0.81) → nessun tasto: dentro l'area, nella controfuga vera, il tocco di TIRO sceglie il colonnello (energia almeno 0,6) o lo
  schizzo (almeno 0,35), solo con Precisione almeno 70 (`SPECIALI`); tenuto resta il tiro normale. Il computer, con la stessa
  occasione, sceglie lo speciale 35 volte su 100 quando tira (prima 35 su 100 nel solo tiro subito dopo la ricezione, fino a 6,5 m).
- Portiere sempre a 0,7 m dalla linea di porta, Uscita mai usata in partita → esce verso chi porta palla libero verso la porta entro
  9 m (nessun difensore alla sua altezza o più avanti entro 2 m dalla linea palla-porta), di 1 m più 1,4 m × Uscita
  (`USCITA_PORTIERE`, `liberoVersoPorta`).
- Palombella con l'errore del tiro teso (con il portiere fuori dai pali entrava quasi sempre) → errore di lato × 1,5 e in lunghezza
  1,2 × 1,5 invece di 0,35 (`PALOMBELLA.errore`, `erroreAlto`).
- Rigore: palla in acqua davanti a chi tira con la mano sopra (v0.84) → palla dietro, dalla parte del braccio che tira, braccio teso
  dietro la schiena con la mano sopra o sotto la palla (abitudine del giocatore, `RIGORE_VISTA`); la carica la porta su in un solo
  movimento. Solo disegno; il controfallo resta quello della v0.84.
- «Rating» della squadra = ranking della nazionale (`forza`) → valutazione dei 14 della partita come scendono in acqua (`ratingLista`:
  titolari nel loro posto, peso doppio); confronto «equilibrata» entro 3 punti di ranking, «di molto» da 10 → entro 1 punto di
  valutazione, «di molto» da 6.
- Valutazioni dei giocatori riportate al ranking, abbassate di quanto i 14 più forti superavano i 13 della vecchia rosa (v0.86,
  `riportaAlRanking`) → valutazioni del database (la funzione resta nello strumento, non si usa).
- Titolari: sempre chi fa il ruolo, anche se più debole (v0.86) → il più forte nel posto, con 3 punti di vantaggio a chi lo fa di ruolo
  e mezzo punto in meno per ogni gradino dei ruoli vicini (`LISTA.specialista`); la panchina copre i ruoli come prima.
- Partita singola: tutti i disponibili o una lista fatta a mano (v0.86) → anche le rose dei tornei del database (Coppa del Mondo 2026,
  Europei 2026, Mondiali 2025), ognuna con la sua valutazione (`ROSE_TORNEI`).

## v0.87
- Mano nella finta: palmo dietro la palla in avanti e un po' in su durante la carica e, nel ritorno, in giù qualunque fosse la posizione
  della palla (a fine finta la palla stava davanti al viso con la mano sopra) → il palmo segue la mano rispetto alla testa: al cielo
  («vassoio») dietro, in avanti sopra, in giù davanti con la palla attaccata (`MANO_FINTA`, solo disegno).
- Ritorno della finta del computer alla palla tenuta sopra la testa → ritorno alla carica, dove il braccio resta finché non parte il
  gesto dopo (solo disegno; i tempi del gioco erano già quelli del braccio tornato carico, v0.85).
- Posa Plask della tenuta e della carica con il suo palmo (v0.74) → palmo corretto di 0,8 verso la regola della mano; la finta ampia
  della tenuta arriva al gesto intero del disegno (prima 0,8 del gesto per tutte le finte, v0.76).
- Finte di lato sempre da destra verso sinistra attraverso il corpo, 65 volte su 100 (`FINTA_LATO.quota`, v0.85) → verso preferito di
  ogni giocatore (marchio di fabbrica, `FINTA_FIRMA`): di lato nei due sensi o avanti e indietro; nel complesso 45 finte su 100 da destra
  verso sinistra, 23 da sinistra verso destra, 32 avanti e indietro.
- Larghezza della finta = tendenza dello stile ± 0,25 a caso a ogni finta (v0.85) → larghezza del giocatore (stile ± 0,25, fissa) ± 0,1
  a ogni finta. Braccio teso o piegato a caso a ogni finta con la tendenza dello stile → braccio del giocatore 85 volte su 100.
- Stile della finta ricavato da id, nome e numero di calottina (v0.55) → solo dall'id: dalla v0.86 il numero cambia da una lista
  all'altra e con lui poteva cambiare la finta.

## v0.86
- Rosa di 13 per nazionale (la convocazione più recente: 2 portieri e gli 11 con più minuti) → tutti i giocatori convocati dalla
  nazionale in almeno un torneo del database; in partita 14 (regole World Aquatics 2026: 12 di movimento e 2 portieri), scelti dal gioco
  per ruolo con una riserva per posto (`listaPartita`); il giocatore può cambiare la lista nella schermata Squadre.
- Formazione ricordata per numero di calottina → per id del giocatore (i numeri si assegnano a ogni lista, `numeriLista`).
- Valutazioni ricentrate sui 13 della rosa → su tutti i disponibili, poi riportate al ranking: tutte le voci di una nazionale scendono di
  quanto i 14 scelti superano i 13 di prima (Italia 0,41, Ungheria 0,70, Serbia 1,59 punti), così la forza della squadra resta quella
  del ranking.
- Nei tornei la stessa rosa della partita veloce → 15 convocati (proposti dal gioco, scelti prima della prima partita) e a ogni partita i
  14 tra i convocati.

## v0.85
- Dopo una finta il gesto del computer (passaggio, tiro o un'altra finta) partiva alla fine dell'accenno, a metà del ritorno del
  braccio (ritorno interrotto 82 volte su 100 tra 5 e 7 m) → parte a braccio tornato carico più 0,2 s (`FINTA_RITMO.attesa`, video di
  Varga); anche il giocatore che tiene TIRO ripete la finta dopo 0,2 s invece di 0,12 s. Il rilascio di TIRO tira sempre subito.
- La prima finta sempre dritta e, dalla seconda, di lato alternando i due pali (v0.59) → ogni finta va di lato 65 volte su 100
  (`FINTA_LATO.quota`), sempre da destra verso sinistra attraverso il corpo (per un mancino al contrario); le altre avanti e indietro;
  con la levetta il palo lo sceglie il giocatore.
- Tempi uguali per tutte le finte (v0.76: preparazione 0,16 s, accenno 0,18 s, ritorno 0,36 s) → la stretta tiene questi tempi,
  l'ampia fino a 0,10 + 0,10 + 0,12 s in più (`FINTA_AMPIEZZA`, larghezza decisa dal gioco a ogni finta, più stretta davanti alla porta).
- Un solo disegno della finta per stile → a ogni finta braccio teso o piegato (solo disegno, `FINTA_FORMA` in `grafica/pose.js`), con
  la tendenza dello stile (`piegato` in `finte.js`).

## v0.84
- Palla in mano, alta, fin dal fischio del rigore → palla in acqua davanti a chi tira, pescata all'inizio della carica (solo disegno).
- Carica del rigore tenibile fino a 7 s → fermo a braccio carico oltre mezzo secondo = controfallo, palla al portiere avversario
  (nella serie finale rigore sbagliato).

## v0.83
- Ripresa del time-out: tutti nella propria metà come a inizio tempo e il punto con la palla a metà campo → palla al portiere a metà
  campo, compagni già schierati in attacco nella metà campo avversaria, difensori sul loro uomo; il portiere passa e torna in porta.
- Time-out del computer solo dopo un break, tre espulsioni, il 7 contro 6 o la stanchezza → anche nell'ultimo minuto e mezzo, pari o
  sotto di un gol, appena ripresa la palla, per preparare l'attacco.

## v0.82
- Zona dei cambi volanti a 3,2 m dalla propria linea di porta, sostituto che compare dietro la linea di porta → zona a 11 m, vicino
  alla metà campo (regole World Aquatics 2025, art. 18), sostituto che compare sul bordo a 8,5 m.
- Cambio volante del giocatore in qualunque momento d'attacco, del computer in qualunque momento (anche in difesa) → solo in
  transizione (palla da meno di 7 s o nella propria metà), per tutti e due; il computer aspetta in coda.
- Il sostituto appena entrato era subito un appoggio → riceve la palla quando arriva a 10,5 m dalla porta d'attacco (per 10 s).
- A gioco fermo il computer cambiava un giocatore alla volta → cambia subito fino a due giocatori sotto il 45% di energia.

## v0.81
- Tasto a comparsa di schizzo e colonnello ogni volta che chi ha la palla nuota verso la porta senza nessuno davanti (v0.31) → solo
  nella controfuga vera, entro 9 s dal recupero della palla (`QTE.eta`).
- Con il tasto acceso qualunque pressione di TIRO faceva lo speciale → un tocco fa lo speciale, tenuto il tiro normale.
- Centroboa con la palla di spalle solo con il marcatore proprio dietro, e quello del computer, mentre scivolava nella lotta, sempre
  girato verso la porta → di spalle con il marcatore dietro o al fianco entro 1,8 m, per le due squadre: tira di beduina o di sciarpa.
- Centroboa del computer nella lotta: girata 35% dopo 0,6 s, tiro 15% dopo 0,8 s; girato verso la porta tirava dopo 0,12 s →
  beduina o sciarpa 30% dopo 0,4 s, girata 15% dopo 0,6 s; girato con il marcatore ancora nella lotta aspetta 0,45 s (`CENTRO_PALLA`).
- Tiro subito dopo una ricezione libera: una volta su tre, nei primi 18 s solo entro 4,5 m → le occasioni chiare (entro 5 m, di
  fronte, nessuno entro 2 m, linea libera) si tirano sempre, a qualunque secondo (`OCCASIONE_CHIARA`).
- Palla al centroboa: vantaggio che cresce dai 7 ai 15 s d'azione (v0.64) → dai 3 ai 9 s, più un vantaggio per l'ingresso classico
  con il marcatore dietro o al fianco (`CENTRO_ATTESA`).

## v0.80
- Nei rientri nessuno scambio di marcatura (ognuno inseguiva il suo uomo, `cambioMarcatura` solo sui tagli dell'attacco schierato)
  → l'attaccante più avanti lo prende il difensore meglio piazzato quando il suo marcatore è stato superato (`RIENTRO_SCAMBI`).

## v0.79
- Passaggi sempre alti e tesi alla mano (v0.55) → due modi: morbido sull'acqua vicino al compagno (circolazione tranquilla con la
  linea libera) o alto e teso (uomo in più, ultimi 8 s, oltre 8 m, cambio di lato, transizione, avversario vicino alla linea,
  compagno libero in posizione di tiro). Resta della v0.55: al centroboa libero in mano, a quello marcato in acqua.
- Palla al centroboa marcato in acqua a 0,8 volte la velocità del teso → con la velocità del morbido.
- Scelta del compagno con la levetta: direzione ×4, distanza −0,07 al metro, +0,5 con la linea libera, precedenza al centroboa
  (+1,2 entro 60° verso la porta, v0.55) → conta la direzione; la distanza decide solo gli spareggi; nessun premio.
- Con la levetta tenuta dopo il passaggio chi riceve nuotava nella direzione della levetta → va incontro alla palla finché la
  levetta resta nella direzione usata per mirare.

## v0.78
- Tasto PASSA sempre uguale, con «contrasto» scritto in piccolo → con la palla agli avversari diventa CONTRASTA (scritta, icona,
  colore); con la palla nostra o libera resta PASSA, senza scritta sotto.
- Tasti bianchi (TIRO e PASSA chiari, gli altri scuri) → bordo e icona con un colore per funzione; l'oro resta per «premuto» e
  per le azioni richieste.
- Energia «Energia #N, barra, %» (su iPhone piccoli la scritta spariva) → «#N Cognome, barra, %»; riquadro su telefono 148 → 170 px
  (iPhone piccoli 118 → 152).

## v0.77

- Quasi5,9s di preparazione Plask compressi nei primi0,5s di tenuta → raccordo0,70s dalla posa reale in acqua alla posa caricata, prima finta sovrapposta. Le415pose originali non sono alterate, ma il prefisso non viene più interamente riprodotto durante la tenuta. Rilascio registrato e percorso CPU/diretto conservati.
- Ingresso dal procedurale corrente a ogni frame, in spazio mondo → posa precedente memorizzata e raccordo delle catene in spazio locale, comprese dita/polso; annullamento dall’ultima posa disegnata.
- Misure soltanto dopo piena carica → anche primi1,2s/73campioni, più4rilasci precoci a0,4s. Soglie precedenti conservate.
- Nessun cambio a modello/rig/pesi/viso/nuoto, controlli, tempi fisici, potenza o cadenza delle finte.

## v0.76

- Finta visibile soltanto fino a done → recupero completo nel disegno, ritorno alla stessa carica.
- Accenno in0,09s e preparazioni anche da0,04s → minimo0,16s di preparazione e0,18s di accenno;0,36s di recupero conservati, ripetizione successiva dopo la chiusura.
- Spegnimento Plask e ritorno alla carica di tutto il corpo → base registrata continua nella tenuta, movimento additivo del braccio e torace limitato. Falangi solidali alla mano.
- Nessun cambiamento a modello/rig/pesi/volto o clip integrale, massimo0,9s e tiro al rilascio anche durante il recupero restano in vigore.

## v0.75

- Tocco TIRO = finta e lunga attesa nella carica → tocco/rilascio = polso, tenuta = finte continue e preparazione, rilascio = tiro. Massimo0,9s conservato; nessuna precisione assegnata da una barra oscillante.
- Barra di potenza e percentuale → anello del selezionato e PRONTO nel tasto; stamina sempre visibile, niente indicatore sopra il tiratore.
- Scattista fissato per indice e portiere già in porta → più veloce disponibile al centro porta, portiere temporaneamente laterale e rientro nuotato. Nessun bonus o teletrasporto dopo il via.
- Beduina/sciarpa/rovesciata scelte contando i tiri precedenti → beduina o sciarpa secondo assetto e lato del marcatore; ricezione al volo usa la stessa lettura. Tiro frontale normale conservato.
- Dopo rubata nello slancio manuale il vettore continuava verso il vecchio possessore e poteva causare subito sfondamento → rilegge il comando umano quando cambia holder; regole generali conservate.
- TAGLIO nel touch → pulsante rimosso; chiamate A/B/C conservate. Nessun nuovo gesto dedicato aggiunto.
- Foto dello scatto con soli spostamenti aggiornati → rig aggiornato a ogni fotogramma anche nel test; catture precedenti a1s non valide per giudicare la postura. Animazione di nuoto runtime invariata.

## v0.74

- Solo animazioni procedurali → tiro standard caricato/torsione dalla registrazione Plask di Ale, su tutte le52ossa corrispondenti e sul modello esistente. Gli altri gesti restano procedurali. Il prototipo che trasferiva solo torso/braccia e quello che usava solo gli ultimi2,117s sono superati e non vengono pubblicati: si usano tutte le415pose animate, esclusa soltanto la Tpose artificiale a0.
- Richiesta precedente di aggiungere ossa a viso/piedi → ultima istruzione: conservare il modello, correggere l’applicazione delle pose e rimandare il volto. Nessuna mesh/skin/rig modificata; caviglie/punte già disponibili e ora animate dalla clip.
- Carica agganciata al campione5,8s ancora disteso(142,42° nella sonda) → carica a5,9s prima della frusta(109,94° nella sonda). Soglia55–115° e pose originali conservate; nuova regressione dell’ancora.
- Riferimento del palmo dell’esultanza quasi parallelo all’avambraccio alzato → riferimento frontale trasversale e polso quasi neutro. Correzione della posa, nessuna inversione del modello.
- Larghezza testa sulla proiezione delloZ del campo → larghezza negli assi anatomici, in metri, per non contare anche la profondità quando la testa gira. Soglie delle proporzioni e contatto palmo conservate.

Fonte, intervallo effettivamente usato e verifiche nel [rapporto v0.74](versioni/v074-tiro-plask.md).

## v0.73

- Mani unite senza falangi → mani anatomiche con 30 falangi e polso raccordato, derivate da fonte CC0; corpo, 24 rest e 18 morph del volto v0.72 conservati.
- Undici componenti per osso nel replay → per le nuove falangi si salvano quattro componenti di rotazione; posizione, scala e visibilità locali sono costanti. Durata, campionamento e limite di 24 MiB conservati.
- Test costumi legato a 9042/2800 triangoli esatti → confronto con la geometria ufficiale del GLB e della riserva, conservando i massimi storici 9042/2800, 69 chiamate/148.734 triangoli e 14 corpi completi.
- Ale ha fermato il tentativo facciale e poi chiesto di conservare mani, polsi e movimenti validi. Questa versione esclude ogni nuovo volto; nuoto e tiro già uniti nella v0.72 restano in vigore. Il GLB Plask rimane separato.

Dati finali e limiti nel [rapporto v0.73](versioni/v073-mani-polsi.md).

## v0.72
- Preset automatico quadrella alta anche su ogni rigore≥0,8 → sui rigori potenza e scelta di bersaglio vengono separate: distribuzione naturale alta/bassa/laterale, mirino coerente, precisione/velocità/lettura0,7 conservate. Il gigante precedente mascherava237/240gol con la scala corretta; test240rigori ripetuto con soglia70–86% invariata. In azione il forte alle quadrelle resta.
- Verifica visuale sempre con nuova simulazione completa → se `prove` ha appena validato gioco/gambe sulla stessa build, `aspetto --solo-foto` completa le sei viste senza ripetere quella partita. I due esiti restano separati nei log.
- V0.71 aveva lasciatoVIS1,45 sui corpi: il GLB in bind risultava2,547m, palla22,12cm e porta3m. Dopo la segnalazione di Ale sulle proporzioni complessive, VIS1,10 dà un adulto base1,932m, con le differenze individuali esistenti. Campo25×20m, porta3×0,90m e palla22,12cm restano nella stessa unità. Non viene ripristinata la sfera39cm. La decisione «VIS/punto di lancio assoluto invariati» è quindi superata: sagomaGK e p.ballW devono seguire la nuova altezza. Posa locale, comandi, tempi e velocità nominale del tiro conservati.
- Bicicletta simmetrica durante il classico e mano libera quasi statica → gambe asimmetriche, anche/core e appoggio attivo, solo animazione sulle24ossa esistenti. Nessuna conversioneFBX/Mixamo necessaria.
- Rimessa laterale dedotta da `lastTeam` (lanciatore) → ultimo tocco reale: dopoGK l’attacco conserva palla18s; sul fondo corner. Conservata l’eccezione WA12.3.1.1: tiro murato da un giocatore di movimento e uscito lateralmente va alla difesa28s; anche sul fondo rimessaGK.

Dati, verifica e parti escluse nel [rapporto v0.72](versioni/v072-proporzioni-tiro-rimesse.md).

## v0.71
- Replay verificato sul vecchio raggio0,195m → misura del raggio effettivo0,1106m; fit prospettico più vicino solo se serve a conservare4pxCSS, FOV/orbita conservati. Margine extra del primo piano eliminato, vincoli di viso/mani/pannelli conservati.
- Tuffo laterale sempre sul `crossZ` vero → corpo e braccia seguono la medesima lettura dopo il tempo di reazione, anche sulla deviazione ancora in arrivo; il recupero della respinta uscente resta libero.
- Fattore rigore0,41 che assegnava una parata → fattore0,7 per la sola lettura corretta, che può ancora fallire per tempo/portata:78,3%su240rigori. Nessun aumento globale di precisione/potenza.
- Parata assegnata al piano del portiere dopo un sorteggio, con corpo attraversabile se il tentativo falliva → la probabilità orienta il gesto, ma un intervento sulla palla richiede l'impatto3D con la sagoma; il corpo resta un ostacolo anche dopo un tentativo fallito. Sweep relativo palla/sagoma anche nello stesso fotogramma della linea di porta.
- Mani disegnate sempre sulla traiettoria, indipendentemente dal tempo disponibile → profilo condiviso con il contatto, reazione e velocità limitate, raccordo e recupero numerici indipendenti dal renderer.
- Tiro con potenza≤0,55: ogni parata assegnata diventava una presa → presa decisa separatamente dopo contatto con la mano; corpo/testa/braccio respingono. Le finte aiutano ma non diventano un requisito obbligatorio per il tiro umano.
- Palla fisica22,12cm ma sfera visuale39cm → sfera visuale22,12cm, palmo e galleggiamento allineati. `VIS=1,45`, `BRV=0,15` e punto fisico di lancio invariati; nessun ridimensionamento globale dei giocatori.
- V0.44: tutto il pannello del selezionato scompariva dopo3s → barra/percentuale/calotta dell'energia persistenti durante il gioco, anche in difesa e a0%; nome/ruolo restano temporanei.
- Palombella molto alta, forte alto con rotazione da palombella e tiro a rimbalzo mirato sulla linea di porta → palombella più tesa, forte con rotazione da tiro, bersaglio dell'acqua prima della posizione reale del portiere. La CPU prepara la palombella con una finta se manca; il comando umano conserva l'accesso diretto.

Prove, campione finale, fasi e limiti nel [rapporto v0.71](versioni/v071-portiere-tiri-stamina.md); esito CI dello SHA finale nella PR. Budget cambi/replay rispettati nei campioni, nessuna deroga ai limiti100chiamate/150000triangoli. Bilanciamento globale ancora aperto.

## v0.70
- Entrate in parità disponibili dal preset o dall’iniziativa automatica → anche chiamata touch durante l’azione dopo5,5s se la boa non è servibile; appoggio e servizio restano manuali, scelta persistente conservata.
- Bonus al centro ritardato anche su una boa chiaramente libera → occasione reale letta subito con marcatore, aiuti, portiere e corridoio; costruzione7–15s conservata nei duelli marginali. PASSA neutro assistito distinto dalla scelta CPU.
- Cambio automatico del controllo che annulla il taglio durante il passaggio → contesto conservato con levetta neutra fino alla presa; direzione manuale prioritaria.
- Solo disegno: carica del polso ripartiva da zero, curve separate arrestavano la mano al rilascio e filtro40→14 istantaneo → carica ereditata, raccordi della posa, tangente condivisa e filtro graduale. Nessun cambiamento a giunture fisiche, lancio o comandi speciali touch.

## v0.69
- Espulsione cancellata al kickoff → sanzione residua nel pozzetto; sei allo scatto, rientro legale su possesso o fine residuo. Cronometro prima del primo tocco → tempo effettivo dal tocco.
- Ricezione che batte l’anticipo premiata casualmente con rigore/espulsione → nessuna sanzione senza infrazione; criterio comune6m/gol probabile/contatto, tiro in corso differito fino all’esito.
- Boa fronteporta solo dopo una girata marcata dal codice → orientamento e linea di tiro reali, conclusione della CPU senza scarico casuale.
- V0.50: tutti fermi sul fallo → richiesta aggiornata di Ale21/11: fermi solo autore/vittima; gli altri proseguono, con cambio possesso/rientro sul fallo in attacco. Arresti generali restano per pause regolamentari.

## v0.68
- Chiusura21/11: mezza D avviata anche se lo scatto finisce fuori dalla ricezione → endpoint legale entro4,8m, margine20cm sotto la soglia5m, sempre0,6–1,4m; esterno sul punto anche senza rotazione → conserva lo spazio laterale. Nessun aumento di precisione/potenza o modifica della soglia di ricezione.
- Difensore che segue l’uscente e poi l’entrante fino al bordo → copertura temporanea palla-centro/porta finché il sostituto torna in zona d’attacco; schema selezionato conservato.
- Posto d’attacco legato all’indice del giocatore → occupanti per posto distinti da identità, calotta, mano e specialità; coperture e rientri dalle coordinate reali.
- Cambio di marcatura che scade dopo5s → accoppiamento conservato nel gioco vivo finché una consegna successiva lo modifica. Nei riposizionamenti già previsti dopo gol/time-out o a inizio tempo, mappe e riferimenti vengono ricostruiti; i recuperi vivi non li resettano. Il marcatore specialista prende il centro effettivo.
- Solo entrate occasionali generiche → anche passaggio vicino e taglio reattivo contro pressing con lettura di entrante/ala e mano di ricezione; A/B/C dopo 6 s e 2 passaggi, controfuga conservata ed eccezione sul fallo;12s fra quelle automatiche, comandi umani conservati.
- Compagno NPC spostato istantaneamente fuori dai2m → rientro tramite nuoto e controllo di permanenza comune al giocatore.
- Cinque preset → sei con Falso centro. La sua preparazione autonoma da un piano neutro non è implementata; CPU legge lo stato già presente.
- Arena leggera precedente → dettagli finanziati recuperando facce nascoste; stesse6mesh/atlante1024², +212tri CPU. Soglia alpha rete0,035→0,35 per evitare il pannello da lontano.

## v0.67
- Dopo ogni recupero scattavano tutti verso i posti d'attacco (v0.54, v0.58) → partono tutti subito, ma scatta solo chi può
  guadagnare un vantaggio: non è dietro al difensore più vicino o non ha nessuno entro 3 m (`SCATTI`, scelta di Ale «Partono tutti,
  scatta chi serve»).
- In rientro scattava chiunque fosse più di 0,8 m lontano dal suo posto → solo chi ha il suo uomo più vicino alla propria porta o
  che gli è scappato.
- Chi aveva il posto a più di 4 m scattava sempre, fino a stamina 0,35 (`partita.js`) → non più nelle transizioni.
- «Incrocio dei lati»: i due mezzi scattavano sempre → solo finché non sono al loro posto.
- Fatica del pressing 0,012 al secondo (scritta nel codice) → 0,008 (`PRESSING_CONSUMO`).

## v0.66
- Il computer non aveva uno schema d'attacco suo: giocava sempre l'«Arco», senza tagliante, e non entrava mai → nell'8% delle sue
  azioni in parità manda in entrata un mezzo, Pos. 2 o 3 (`ENTRATA.azione`); lo schema del giocatore resta quello scelto.
- Con lo schema «Entrata» o «Incrocio» un'entrata ogni 7 s (81 a partita) → al massimo una ogni 12 s (`ENTRATA.ogni`).
- A chi entrava si poteva passare in ogni momento: di solito gli arrivava appena partito, a 7,7 m dalla porta, e il taglio finiva
  lì → solo a meno di 5 m dalla porta e con almeno 1 m di vantaggio sul difensore o 2 m di spazio (`ENTRATA.vicino`, `vantaggio`,
  `libero`); in quel momento è il passaggio preferito. Chi riceve così tira subito (`ENTRATA.tiro`).
- Era «entrata» il tiro partito entro 3 s dall'inizio del taglio → il tiro di chi ha ricevuto tagliando, entro 2,5 s.
- Un'entrata in corso continuava anche con l'uomo in più o in meno → finisce subito: si va ai posti del 6 contro 5.

## v0.65
- Con l'uomo in più le occasioni chiare (tiro al volo, tiro da liberato) si prendevano dai 9 s (v0.59), prima solo subito dopo un
  cambio di lato → dai 7 s (`SUPERIORITA.pronta`): i tiri dei primi 10 s andavano in gol il 60-65% delle volte, quelli dopo il 30%.
- Con l'uomo in più poteva tirare al volo chiunque, anche l'ala sui 2 metri con poca porta (27% di gol) → sotto un'apertura di 0,5
  (distanza dalla linea di porta divisa per la distanza dalla porta) niente tiro al volo e voglia di tirare per 0,25
  (`SUPERIORITA.stretto`, `SUPERIORITA.strettoVoglia`): la palla va a chi vede più porta.
- Portiere in superiorità: `PARATA_SUP` 0,3 (v0.60) → 0,38.

## v0.64
- La ripartenza (fino a 12 s dopo ogni recupero) toglieva il freno della costruzione e chi riceveva libero entro 7 m tirava sempre
  → la costruzione vale anche nella ripartenza alla pari; il tiro subito dopo la ricezione è sicuro solo nella controfuga con l'uomo
  in più.
- Palla al centroboa con lo stesso vantaggio in tutta l'azione → in parità il vantaggio cresce dai 7 ai 15 s d'azione
  (`CENTRO_ATTESA`).
- Costruzione 15 s (v0.60) → 18 s; tiro di fine azione negli ultimi 6 s → 4,5 s; pazienza da 24 s → 25 s.
- Palla in mano sul perimetro 0,55-0,95 s (v0.61, stile equilibrato) → 0,4-0,7 s.
- Lotta al centro piena tra 10 e 24 s (v0.60) → tra 12 e 26 s; `ESPULSIONI.centro` 6,5 → 9, contrasto 0,24 → 0,21; espulsione per
  il fallo su chi palleggia 0,35 → 0,28.
- Falli in attacco del centroboa: con la palla 0,14 → 0,45, senza palla 0,05 → 0,12; palle rubate al centroboa 0,08 → 0,14;
  intercetto 0,12 → 0,14.
- Rigore per un fallo grave su chi sta per segnare: 0,6 da dietro e 0,35 negli altri casi → 0,45 e 0,25 (fallo voluto 0,6 → 0,5).
- Bacino disegnato nel tiro da fuori fino a 14 cm sotto il pelo (v0.61) → 16 cm (con le azioni nuove un campione di coscia usciva
  di 1 cm).

## v0.63
- Replay del gol di 7 s (0,6 s di diretta + 5,2 s di replay + 1,2 s di ripresa, v0.48) → 7,6 s (1,2 s di diretta + 5,2 + 1,2); dopo
  la rete si registrano 1,15 s (prima 0,56) e il primo piano di chi esulta occupa il 38% del replay (prima il 30%).
- Esultanza: solo il braccio alzato (v0.61) → chi ha segnato si alza con la bicicletta e agita il pugno.
- Passaggio di lato: busto quasi fermo e braccio che tornava dritto già nell'accompagnamento (l'avambraccio passava davanti al viso
  e la mano finiva sulla faccia) → busto e testa girano verso il compagno, il braccio lo segue fino al rientro, poi la mano rientra
  in acqua di lato.
- Chi nuota con la palla e tira, passa o finta: la palla saltava dall'acqua alla mano → la mano la pesca dall'acqua e la porta di
  lato all'altezza della spalla (al massimo 0,32 s, dentro i tempi del gesto).
- Chi riceve guardava dritto davanti a sé → gira la testa verso la palla in arrivo. Palombella: accompagnamento a braccio teso →
  gomito appena piegato.

## v0.62
- Memoria (`CLAUDE.md`, 213 KB) con tutta la storia di 61 versioni, decisioni superate comprese → memoria corta con le sole regole
  e decisioni in vigore; la storia in `docs/storia.md`, le decisioni cambiate qui.
- Tutti i documenti allo stesso livello in `docs/` → cartelle `versioni/`, `verifiche/`, `riferimenti/`, `proposte/`.
- Numeri del bilanciamento sparsi in otto moduli (`ia.js`, `fisica.js`, `lotta.js`, `regole.js`, `tiri.js`, `partita.js`,
  `finte.js`, `panchina.js`) → tutti in `src/taratura.js` con accanto i riferimenti reali (`npm run taratura`); il gioco è identico.
- Passi della CI lanciati a mano uno per uno → `npm run prove` (stessi passi, letti dal file della CI, con il riepilogo).
- Palla in mano prima del passaggio misurata solo con la sonda della v0.53 (ogni volta che la palla lascia la mano) → anche nel
  bilancio, solo sui passaggi dei giocatori di movimento a gioco in corso.

## v0.61
- Replay: camera ferma durante ricezione e volo, sempre con lo stesso orientamento, e solo un avvicinamento dopo la rete (v0.48) →
  camera che gira di circa 35° attorno all'azione e scende, poi taglio con lampo su un primo piano a pelo d'acqua di chi esulta.
- Bacino disegnato mai sopra 22 cm sotto il pelo dell'acqua per tutti (v0.22) → fino a 14 cm sotto nel tiro da fuori.
- Palla in mano sul perimetro 1,1-1,8 s con lo stile equilibrato (v0.53) → 0,55-0,95 s (tabella `CIRCOLAZIONE`).

## v0.60
- Costruzione dell'azione in parità 11 s (v0.59) → 15 s; tiro subito dopo la ricezione in parità 40% → 30%.
- Lotta al centro piena tra 8 e 20 s d'azione (v0.59) → tra 10 e 24 s; `ESPULSIONI.centro` 5,6 (v0.56) → 6,5.
- Intercetto: base 0,09 e passaggio lungo 0,3, scritti nel codice → 0,12 e 0,36 (`INTERCETTO`).
- Parata in superiorità −0,2 (nel codice) → −0,3 (`PARATA_SUP`); tiro al volo in superiorità 85% → sempre.

## v0.59
- Tiro subito a ogni ricezione libera → deciso una volta per ricezione (in parità circa una volta su tre).
- Finte tutte verso la porta → dalla seconda finta di lato, che sposta difensore e portiere.

## v0.58
- Superiorità del computer pronta a 5 s e voglia di tiro da 5 a 9 s → (poi v0.59) pronta a 9 s e voglia da 8 a 12 s.

## v0.57
- In inferiorità braccio del muro dalla parte del palo coperto (v0.30) → a specchio del braccio di tiro; il centrale tra i pali
  copre il palo lungo invece di spostarsi solo verso la palla.
- Passaggio fuori dal fondo ripreso dal proprio portiere se nessun difensore aveva toccato → conta l'ultimo lancio (angolo agli
  avversari se a lanciare è la squadra che difende quella porta).
- Tiro murato da un difensore e uscito dal fondo = angolo (v0.28) → rimessa del portiere (art. 13.1.2.2.3).
- In ripartenza nessuno più di 4-14 m davanti alla palla (v0.18) → i compagni scattano ai posti d'attacco.
- Errore dei passaggi sotto pressione della v0.56 (fino a ×3,5) → al massimo ×1,8 e mai oltre due volte l'errore tipico.

## v0.56
- Presa del passaggio entro 0,85 m dal centro del corpo → alla mano (0,55 m; portiere 0,9 m dalla v0.57).
- Espulsioni nella lotta al centro uguali in tutta l'azione → crescono con l'azione (`LOTTA_FASE`).

## v0.55
- Doppio tocco = finta e tocco = polso (v0.16/v0.29) → tocco = finta, tenuto breve (fino a 0,36 s) = polso, più a lungo = tiro
  caricato; tocco breve di Spazio = tiro (v0.45) → finta.
- Palmo sotto la palla (v0.31/v0.49) → mano dietro la palla, gomito in fuori.
- Corpo verticale dritto (v0.12-v0.53) → sempre inclinato a gioco in corso (dritto a gioco fermo).
- Braccia che arrivano esattamente alla mano della posa → braccia più distese («non cavallette»).
- Passaggio al centroboa sempre alla mano → in acqua davanti a lui se è marcato.

## v0.54
- Stanchezza fino a −40% della velocità (v0.16) → fino a −18%; con la palla −15% → −7%.
- Controfuga organizzata con probabilità diversa per nazionale (v0.46) → ripartenza sempre, dopo ogni recupero.

## v0.52
- La v0.51 attribuiva il corpo girato al contrario a Safari → la causa era il ripristino del replay.

## v0.50
- Carica e gesti non ancora rilasciati restavano sospesi al fischio (v0.49) → si annullano allo stop.
- Nomi mezzo/punto/ala nell'interfaccia → numerazione 1-6 distinta per parità e uomo in più.
- Controfuga anche senza andare verso la porta → richiede di avanzare verso la porta.

## v0.49
- Braccia orientate solo con le direzioni nominali → piegamento calcolato sulle lunghezze vere del modello; bacino solidale alle
  spalle → torsione distribuita sulla schiena; piega del polso fissa → per fase del gesto; gesto sospeso dopo il gol → recupero
  dei soli gesti già rilasciati.

## v0.48
- Attesa dopo il gol 3,8 s (v0.47) → 7 s saltabili (0,6 diretta + 5,2 replay + 1,2 ripresa); il motore resta fermo 3,8 s come da
  regolamento, il resto è solo presentazione.
- Camera del replay che ricalcolava il quadro sui giocatori vicini (v0.47) → quadro stabile (a sua volta superato nella v0.61).

## v0.46
- Fallo su chi palleggia valutato come un contrasto qualsiasi → espulsione probabile.
- Difensori del computer sempre a uomo → cambio di marcatura sulle entrate; quasi solo pressing → anche zona.

## v0.45
- Spostamento lento e scivoloso con curve ampie (v0.17) → controllo preciso con una piccola inerzia continua.
- Tastiera WASD, Spazio passa, Q cambia, E comando → frecce, Spazio tiro/finta, D passaggio, C cambia, Q/W/E schemi, F comando.
- Logo provvisorio con il 7 dorato → logo C «Flusso» scelto da Ale.

## v0.44
- Pali in superiorità sempre centroboa e punto con un solo 4-2 fisso → posti e pali dalla fase dello schema chiamato.
- Pulsante CAMBI sempre visibile (v0.39) → solo con un consiglio urgente o un cambio in corso.
- Pannello del giocatore sempre visibile e registro accanto alla pausa → pannello per 3 s dopo un cambio manuale e a inizio
  partita, registro dal menu di pausa.

## v0.42
- Cambio in coda possibile anche in difesa lontano dalla porta (v0.34) → mai mentre la squadra difende.

## v0.41
- Lotta al centro con barra di forza e SPRINT che aumentava un numero → lettura della linea di ricezione e movimento vero.
- Girata con esito casuale e rigore → aggiramento reale senza rigore regalato; beduina decisa dal ruolo → dalla posizione vera.
- Preferenza fissa per la diagonale lunga → scelta dalla geometria; tagli casuali → entrata coordinata; schemi fissi → preset e
  editor prepartita.

## v0.39
- Pulsante CAMBI a destra (v0.38) → in basso al centro.

## v0.38
- Più visuali e zoom → una sola regia da ripresa televisiva; scelta della velocità di gioco → ritmo unico (SPEED 1).
- Tabellone al centro → in alto a sinistra; nome dell'espulso che spariva dopo il primo avviso → nome e tempo sempre visibili.
- Palla con il contorno nero → senza; carica lunga con tiro automatico → tiro al rilascio.
- Riflesso dell'acqua sempre acceso (v0.37) → solo in qualità alta; qualità che poteva solo calare → recupero graduale.

## v0.34
- Barra dei cambi in gioco (v0.33) → sul pulsante CAMBI solo il cambio consigliato, che parte subito.
- Rose e nomi generati → rose vere dal database di Ale; pulsante Panchina finito per errore in home → nel menu di pausa.

## v0.33
- L'espulso spariva → nuota fino al pozzetto e rientra solo da lì.
- Sostituzioni solo prima della partita → soprattutto durante il gioco, illimitate.

## v0.31
- Tiro a schizzo che rimbalzava apposta prima della porta e colonnello automatico in nuotata → tiri di Ale con tasto a comparsa
  in controfuga.

## v0.30
- Contrasto a tocchi della v0.29 con pochissimi falli del computer → il terzo tocco è un fallo valutato come un contrasto vero.

## v0.29
- Contrasto «tenuto = fallo voluto» (v0.17) → tre livelli a tocchi (disturbo, disturbo, fallo).

## v0.24
- Partita in verticale e in orizzontale → solo in orizzontale; messaggi al centro dello schermo → notifiche ai margini.

## v0.22
- Due grafiche (Realistica e Cartoon) → solo Cartoon; acqua con riflesso e vista sott'acqua → un'acqua disegnata sola.

## v0.18 e prima
- «Alzata (prova)» nel menu → alzata fissa a 0,25 s (v0.18); alzata di mezzo secondo → 0,25 s (v0.17).
- Italia in blu comandata dal giocatore (scelta iniziale) → la squadra del giocatore in bianco, il computer in blu, portieri in
  rosso (v0.16); nomi inventati → nomi veri autorizzati da Ale (v0.16, rose vere dalla v0.34).
- Animazioni registrate Mixamo (v0.11) → tutti i movimenti costruiti sulle ossa (v0.12).

### v1.25 — luce e finiture della vasca

Superati l’ambiente riflesso da stanza chiusa della v0.38, la finitura uniforme di pelle/cuffia/costume, le quote del pelo d’acqua indipendenti tra shader e le corsie disegnate da nove piani sopra il fondo. Il cielo a striscia verticale della v1.00 usa ora la fascia libera dell’atlante panoramico. L’arena aggiunge attributi di ombra e una maschera statica ai buffer geometrici della v0.96.

### v1.29 — repertorio delle finte

La firma personale della v1.11 resta il primo gesto del repertorio. Una o due alternative si scelgono in funzione della pressione e del tempo. La mano segue la traiettoria del gesto durante tutta la tenuta. Il tiro parte dalla posa raggiunta al rilascio.

Nella v1.37 la tenuta di TIRO non impone più la stessa cadenza a ogni finta. Il replay non interpola più in coordinate di vasca una palla che è ancora nel palmo. In ripartenza il difensore in un due contro uno aspetta il rientro effettivo del compagno prima di lasciare una delle due linee.

- v1.42, gol ed esultanze. La sola rotazione sul totale delle reti saltava metà delle varianti nei pareggi e nei vantaggi di misura. La rotazione tiene conto dei punteggi possibili e il replay conserva il motivo dello sfogo. I palmi dello schiaffo e del lancio muovono l’acqua in direzioni diverse. [Prove in partita](verifiche/v142/emozioni-gol.md)

- v1.43, guida del difensore. L’assistenza che punta al centro del portatore entro 18° bloccava il recupero sulla spalla. Al contatto, quando la levetta indica la propria porta, si segue la tangente percorribile.
- v1.43, cambio volante. Chi entrava compariva già in campo e scorreva in verticale lungo la linea. Ora si tuffa nella corsia laterale, aspetta il cinque e attraversa fisicamente la linea.

- v1.85, viso del portiere. Dalla v1.04 dopo una parata confermata il portiere faceva il sorriso largo (`euphoria`) per 1,6 s. Ale: «non ho capito perché il portiere sorride». Ora resta concentrato (`focus`) e la prova `mimica-esultanze` controlla questo.
- v1.85, corpo del portiere. Attesa, spostamento di lato e tuffo disegnati con pose scritte a mano (v1.60) sono sostituiti dai movimenti letti nei video di Ale. Regole di posizione, reazione e parata restano quelle.
- v1.85, portiere rivolto alla palla. Il corpo disegnato seguiva sempre la palla, anche dietro la porta. Ora il petto si ferma a circa 50 gradi dal campo e la testa fa il resto, anche con la palla appena raccolta in mano.
- v1.85, braccio della parata. Il disegno usava sempre la mano scelta dal gioco (`latoMano`), che guarda la palla e non il campo: il braccio poteva passare davanti al collo (Ale: «occhio al braccio destro del portiere»). Ora il disegno sceglie il braccio dalla parte della palla; il gioco e l’esito non cambiano.
- v1.86, mano del portiere battuto. Il disegno seguiva sempre la mano del gioco, che gira con il portiere rivolto alla palla: su un gol sul palo lontano finiva sulla faccia (Ale, 24/12). Ora la segue solo quando può prendere la palla; se è battuto il braccio completa il tuffo letto nel video.
- v1.87, scatto. Lo scatto moltiplicava la velocità per 1,65; ora per 1,47 (`SCATTO`), e la prova `nuoto` aspetta il nuovo valore. Ale: «il gioco ora mi sembra molto frenetico».
- v1.87, palla appena recuperata. Il computer contrastava e leggeva i passaggi sempre allo stesso modo; ora nei primi 9 secondi dell’azione lo fa la metà delle volte (`PALLA_APPENA_PRESA`), e ruba a fianco solo a chi porta la palla da almeno un secondo.
- v1.87, prove. `rigore-arcade` giudicava il tuffo troppo presto su pochi rigori, che con lo scatto nuovo cambiavano esito per caso; ora su 26. `telecronaca-integrazione` aspettava 1628 numeri casuali nella partita campione; ora 995, perché l’Ungheria arriva sulla palla mezzo secondo dopo e segna con il centroboa.
- v1.87, prove della ripartenza (`attacco`). Una sola partita decideva se un compagno restava vicino a chi porta palla e se la palla aspettava la prima linea: passava o cadeva per caso. Ora otto ripartenze per tipo, con energia piena. «Vicino» è entro 2 m, non più 2,5: i compagni tengono 2,4 m (`TRANSIZIONE.separa`) e il vecchio limite lo si passava anche stando al proprio posto (su 24 ripartenze, un compagno addosso in 2 prima, in nessuna ora). La palla che aspetta è controllata con la sua eccezione (un difensore entro 2 m) e con una scena in cui l’esterno è libero: non deve scattare finché la prima linea non è arrivata. Un rigore chiude la scena.
- v1.87, `entrate` e `tiri-centro`. Chi riceve in entrata può servire subito l’altro compagno liberato, e vale come ricevuta. Nella scena del centroboa le distanze restano fisse mentre ci si prepara: il marcatore si avvicinava e veniva espulso prima del tiro.
- v1.87, incrocio fra posizione 1 e posizione 5 (T). I due passavano a 3,6 e 2,4 m dalla porta; ora a 3,8 tutti e due, uno largo (`TAPPE_SCHEMI.ali`).
- v1.88, parata alta. Dalla v1.85 usava le gambe dell’attesa e le braccia del gioco; ora è una clip del video (`alta`). La posa della parata finiva di colpo; ora si scioglie in 0,45 s.
- v1.88, prova dei gol sul palo lontano. Quattro tiri con un solo limite (avambraccio a più di 36 cm dalla testa); ora otto, giudicati solo se il portiere non tocca la palla. Dopo il gol il limite resta 36 cm; mentre la mano cerca la palla davanti a lui è 33, perché lì il braccio passa davanti anche nel vero (nella v1.86, con il portiere uscito, arrivava a 17).
- v1.89, passaggio rovesciato. Dalla v1.84 partiva verso chiunque fosse alle spalle quando si nuotava o si era marcati (147 volte a partita); per Ale «non hanno molto senso». Ora solo in controfuga, con l’avversario addosso e un compagno libero che arriva da dietro, al massimo uno ogni due minuti per squadra. La prova `gesti-acqua` controlla la regola nuova.
- v1.89, corpo di chi passa. Dalla v0.79, entro 10 m dalla porta, restava sempre verso la porta e girava solo il busto; ora se il compagno è oltre 60° gira anche il corpo finché lo vede (`frontePassaggio`).
- v1.89, prove. `centroboa` voleva il corpo verso la porta in ogni passaggio, anche a un compagno di lato o dietro; ora vuole il compagno entro 80° dal petto (misurati 60°). `attacco-difese`: il doppio centroboa su 72 azioni, non 24 (parte nel 64% prima e nel 62% ora, si forma nel 47 e nel 43%; il vecchio limite, 67 e 50%, lo passava solo un sorteggio fortunato). `attacco`: sedici ripartenze, ognuna con il suo seme; prima il seme non arrivava al gioco. La squadra finisce di schierarsi prima dei 12 secondi in 8 su 29 prima e 7 su 30 ora. `telecronaca-integrazione`: 1212 numeri casuali nella partita campione, erano 995.
- v1.90, giocatori dritti in acqua. Attesa, presa, palla tenuta e protetta e passaggio erano pose scritte a mano; ora sono copiati dal video di Ale. Chi aspetta fermo sta dritto con le mani avanti, non più seduto sul dorso (v1.09): sul dorso resta chi arretra.
- v1.90, prove dei gesti. `naturalezza`: i casi del dorso partono da chi arretra piano, perché chi è fermo non ci sta più. `finta-fluida` e `finte`: prima della prima finta la palla è tenuta come nel video (mano sotto, polso indietro), quindi l’intervallo del polso vale da 0,06 s dopo l’inizio della finta e la tenuta è controllata a parte. `protezione-palla`: gira il corpo intero e non solo il petto, quindi la rotazione si misura nel sistema del giocatore, con il limite 3,1 rad/s che la v1.88 dà misurata allo stesso modo; al fischio il busto accompagna le gambe di circa 5 gradi. `ricezione-vista`: controlla il gesto del gioco su chi è di spalle alla porta; quello di fronte è in `palla-video`. `gesti`: il limite di 25° fra petto e bacino vale per il gesto del gioco da solo; in partita chi parte dalla posa del video gira il petto senza lo scatto dei primi fotogrammi (da 31° a 17° di picco) e dal braccio carico alla chiusura il tiro è uguale entro 1,5°, controllato nella stessa prova.
- v1.91, chi è scappato in controfuga. Dalla v1.82 sul lancio in acqua si raddrizzava 0,3 s prima dell’arrivo, come per una palla alla mano (o per preparare il tiro al volo, che dall’acqua non esiste), e la palla gli scivolava via; ora nuota disteso finché la prende (`riceve` in `fisica.js`, `preparaPrimaIntenzione` in `tiri.js`). La prova `passaggi-acqua` lo controlla.
- v1.91, uscita del portiere sul lancio in acqua. Prima la decideva sempre il gioco; ora chi gioca può mandarlo fuori con il tasto PORTIERE. Senza il tasto vale ancora la regola della v1.82.
- v1.92, chi avanza con la palla in mano. Dalla v1.90 aveva le gambe di chi sta fermo, solo più svelte (`corsa`); ora ha il movimento del quarto video. `corsa` resta per chi si sposta di lato o all’indietro.
- v1.93, chi smette di nuotare. Prima le due gambe scendevano insieme con il movimento del gioco; ora vale il movimento del quarto video. Il corpo alzato per il tiro al volo, se il tiro non parte, scende in 0,3 s e non più in un fotogramma.
- v1.94, chi difende dritto. Prima stava verso la palla con braccia e gambe larghe ai lati (movimento del gioco); ora vale il movimento del quinto video, girato verso l’avversario con le mani avanti. Chi arretra piano mentre marca resta dritto; chi arretra senza avversari vicini tiene il dorso di attesa della v1.09.
- v1.94, freccia del giocatore scelto. Prima stava 0,3 sopra il punto della testa, che con i movimenti copiati dai video è l’osso del modello, 8 cm più basso; ora sta sempre 0,38 sopra l’osso (`SOPRA_TESTA` in `grafica/pose.js`). La prova del bordo misurava una sola posizione e dava da 1,0 a 1,9 pixel secondo il pixel; ora vale la media di otto posizioni, con gli stessi limiti (0,75-1,5).
- v1.95, palla che arriva bassa. Dalla v0.90 la mano la raccoglieva con il gesto del gioco (`PRESA_ACQUA`) e dalla v1.94 si pensava servisse un altro filmato; ora vale il movimento del terzo video, dove un pallanuotista uomo la alza dall’acqua. Il gesto del gioco resta per chi arriva da nuoto e per la lotta al centro. Chi riparte subito a nuoto non la alza più fino alla mano.
- v1.95, `palla-video`: gli scatti di mani e piedi di chi riceve si misuravano solo rispetto al giocatore, che il gioco gira anche di 11 gradi in un fotogramma mentre la figura resta ferma verso la palla. Ora conta il più piccolo fra quello e lo spostamento nell’acqua, con lo stesso limite di 20 cm. La catena del passaggio sull’acqua passa da «aspetta → gesto del gioco → tiene» a «raccoglie → tiene».
- v1.96, palla in alto. Dalla v1.90 chi riceveva faceva sempre lo stesso movimento (`prende`), alzando solo il braccio; ora se la palla arriva alta di lato o da dietro vale quello del quarto video (`alta`), con il corpo che sale. `palla-video` elenca il movimento nuovo.
- v1.96, partire a nuoto con la palla in mano. Prima la mano tornava subito alla bracciata e la palla andava da sola in acqua, a 13-30 cm dalla testa; ora la mano la porta giù (`RIPARTE_MANO`) e la palla resta a circa 40 cm.
- v1.96, braccia in nuotata. Dalla v0.56 da distesi il braccio seguiva la bracciata senza ritardo, quindi chi smetteva di intercettare spostava la mano di mezzo metro in un fotogramma; ora la mano senza un gesto si sposta al massimo a 9 m/s (`BRACCIA_SMUSSO.svelta`).
- v1.97, video con pallanuotiste. Il 24/12 Ale aveva chiesto di non considerarli; il 25/12: «Ma se ci sono donne non è un problema. L'importante è che lo tari sul fatto che, per ora, stiamo facendo un gioco in cui giocano uomini». Ora si usano, con le misure, la forza e la velocità di un uomo.
- v1.97, partire a nuoto. Dalla v0.44 il corpo ruotava da dritto a disteso in 0,35 s con le gambe già lunghe e le braccia entravano a metà bracciata; ora vale il movimento del primo video (`PARTE_VIDEO`) e le mani partono davanti (`BRACCIATA_VISTA`). La durata del cambio di assetto non cambia. `palla-video` elenca il movimento nuovo.
- v1.98, lotta al centro. Dalla v1.19 i due si disegnavano in piedi, uno contro l’altro, con le mani che si davano il cambio; ora il marcatore è disteso di fianco e il centroboa seduto come nei video (`DUELLO_VIDEO`). `LOTTA_VIVA` resta per ritmo, spinte e distanza. Il marcatore disegnato può stare fino a 28 cm più in là del suo posto di gioco, per non entrare nel centroboa.
- v1.99, cambio di lato del marcatore. Nella v1.98 passava sempre a nuoto, anche da davanti; ora davanti al centroboa passa con le anche (`anche`) e a nuoto solo da dietro. `npm run duello-video` conta tutti e due i modi (prima chiedeva almeno due cambi a nuoto) e misura il passaggio con le anche.
- v1.99, movimenti copiati dai video. Dalla v1.85 i dati tenevano la lettura fotogramma per fotogramma, lisciata solo nelle rotazioni, e il gioco andava in linea retta da un fotogramma al successivo; ora altezze e rotazioni passano da `fluido` e fra i fotogrammi c’è una curva. Le pose ai fotogrammi interi cambiano di qualche grado e di pochi millimetri. `npm run palla-video` confrontava il corpo con i dati letti in linea retta: ora rifà la stessa curva dai dati, con lo stesso limite di un grado.
- v1.99, giro del corpo disegnato. Fino alla v1.98 il corpo disegnato aveva sempre il fronte del gioco; ora lo segue come una molla (`GIRO_VISTA`) e può restare indietro di qualche decimo di radiante mentre gira in fretta, tranne per chi ha la palla, fa un gesto, aspetta un passaggio o sta in porta. Petto, bacino e gambe disegnati seguono il giro disegnato (`p.spinaV`), non più il fronte del gioco.
- v1.99, gomito del disegno. Fino alla v1.98 una posa che entrava per gradi spostava per gradi la mano ma metteva subito il gomito al posto nuovo; ora gira per gradi anche lui (`gomitoGraduale`). In nuotata il gomito sale prima e più piano e a metà recupero segue con un piccolo ritardo (`GOMITO_NUOTO`).
- v1.99, mano senza un gesto. Dalla v1.96 si spostava al massimo a 9 m/s; ora a 8 (`BRACCIA_SMUSSO.svelta`): con il corpo che gira morbido la mano di chi riceve un passaggio corto faceva 20 cm in un fotogramma invece di 19.
- v2.00, braccia e gambe disegnate. Fino alla v1.99 il modello prendeva la posa così com’era a ogni fotogramma; ora braccia e gambe libere la seguono come una molla smorzata (`ARTI_LISCI`, `grafica/arti-lisci.js`), con un ritardo di 0,08 e 0,05 s. Restano esatte le braccia di chi ha la palla, fa un gesto o sta per riceverla e le gambe mosse per intero da un movimento copiato dai video. La molla resta accesa anche a gioco fermo (le altre molle del disegno ripartono da capo al fischio).
- v2.00, assetto disegnato. Fino alla v1.99 il disegno usava l’assetto del gioco (`p.oriz`) così com’è; ora lo segue come una molla (`ASSETTO_VISTA`) e nei cambi svelti resta indietro di qualche decimo, tranne per chi ha la palla, fa un gesto o sta per riceverla. L’assetto del gioco non cambia.
- v2.00, pose di chi sta dritto. Le mani larghe («braccia a polpo») e la palla tenuta alta finivano a 0,7 di assetto con ancora un quarto del loro peso; ora si spengono fra 0,45 e 0,7 (`SFUMA_DISTESO`).
- v2.00, chi frena nuotando. Dalla v1.97 portava le mani davanti appena l’assetto scendeva sotto 0,97; ora solo sotto 0,5 (`BRACCIATA_VISTA.smette`): chi gira stretto continua a nuotare. Chi sta per ricevere la palla fa come prima (`pronto`).
- v2.00, busto di chi parte a nuoto. Dalla v1.97 il movimento del video cominciava dalla posa ferma del primo fotogramma, anche per il busto, e fra 0,1 e 0,2 di assetto ricominciava da capo a ogni fotogramma; ora il busto continua a inclinarsi come si stava inclinando, sempre meno, per 0,12 s (`PARTE_VIDEO.prosegue`) e il movimento parte una volta sola. Le gambe partono ferme come prima.
- v2.00, palla lasciata da chi parte a nuoto. Dalla v1.96 la mano la lasciava a tempo; ora quando la bracciata di quel braccio arriva davanti (`RIPARTE_MANO.davanti`, al più tardi dopo `attesa`).
- v2.00, raccordo dei gesti. Dalla v0.56 quando cominciava o finiva un gesto mani e gomiti andavano in linea retta dalla posa di prima a quella nuova; ora, se la retta passa vicino alla spalla, la mano le gira attorno e il gomito gira con lei (`RACCORDO_ATTORNO`). Nei gesti il gomito del braccio libero non cambia più parte di colpo (`GOMITO_GIRO`).
- v2.00, mano di chi marca. Dalla v1.94 andava sull’avversario a 2,2 m/s fissi; ora come una molla (`MARCA_VIDEO.arriva` 16 al secondo) e il gomito del braccio portato ricorda da che parte sta (`MARCA_VIDEO.gomito`, `GOMITO_PORTATO`).
