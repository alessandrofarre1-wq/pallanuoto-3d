# Regole in vigore: difesa

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## Difesa
- Palla rubata a fianco v1.76 (fondamentali di Majoni, regole 2026; `palla-a-fianco.js`, prova `npm run manuale-fianco`, misura `strumenti/sonda-fianco.mjs`): chi difende nuota alla stessa altezza di chi porta palla (`affiancato`), aspetta che il braccio vicino sia indietro (`pallaScoperta`) e tocca la palla. Riesce circa una volta su due a pari statistiche: contano Difesa contro Forza e Passaggio. Dirottamento: palla libera dalla parte di chi difende; levarpalla, se è più avanti: la palla salta e gli ricade davanti. Chi l’aveva non la riprende per un attimo. Il computer ci prova quando la palla è scoperta e, a fianco, fa meno falli tattici (`FIANCO.fallo`). Dalla v1.87 ci prova solo su chi porta la palla da almeno un secondo (`FIANCO.attesa`) e un po’ meno spesso: rubava 7 palle a partita appena recuperate dall’altra squadra. Il merito della palla rubata va a chi l’ha toccata, anche se la prende un compagno entro 3 s.
- Palla appena presa v1.87 (Ale, con Barceloneta e Ferencváros: «il gioco ora mi sembra molto frenetico»; `PALLA_APPENA_PRESA`): nei primi 9 secondi dell’azione i giocatori mossi dal computer contrastano e leggono i passaggi la metà delle volte, così chi ha recuperato palla riesce a schierarsi. Il contrasto e l’intercetto di Ale restano pieni.
- Coordinamento v0.93 (`difesa-coordinata.js`, prova `npm run difesa-coordinata`): consegne a coppie anche vicino alla porta e senza `cut`; valutare entrambi i nuovi uomini, non solo il compagno più vicino al primo pericolo. Marcatore superato/lontano, guadagno reale e seconda minaccia copribile; permanenza 2,5 s. La consegna del controllato resta riservata, salvo la presa effettiva del portatore nel pressing guidato descritta sotto. Sono riservati anche il raddoppiante manuale e chi rallenta il portatore. Coordinate del corpo conservate; riferimento alla nuova identità aggiornato, niente inseguimento del vecchio bersaglio.
- Un solo aiuto automatico di squadra, senza sommarlo a raddoppio manuale o copertura del cambio volante. Non sottrarre il marcatore alla boa o al portatore; un compagno semplicemente vicino non è una consegna. La zona e il computer possono concedere il perimetro lontano o, su pericolo urgente, l’ala larga sul lato debole. Il pressing della squadra guidata richiede invece che il difensore conservi la copertura del proprio uomo. Usare anche la distanza reale dalla porta. Bersaglio ricalcolato sulle posizioni attuali durante il fallo ordinario; schema pressing/zona/M selezionato conservato.
- Movimento difensivo v0.93: rientro e M dal posto dell’avversario assegnato, non dal vecchio indice del difensore. Uscente escluso dal rallentamento, incarico mantenuto brevemente se resta utile. Chi segue un avversario che nuota verso la porta usa il nuoto pieno anche a bersaglio vicino, e recupera in sprint se superato; nessun aumento di velocità. Nei movimenti tranquilli resta lo scivolamento.
- Marcatura che anticipa (v1.30, Ale 18/12: «non bisogna inseguire la palla ma sapere dove la palla andrà per chiudere gli spazi
  ... se un giocatore in posizione 1 riceve la palla i difensori non devono andargli dietro in scia ma devono tagliare rispetto alla
  diagonale immaginaria tra l'attaccante e la porta»; `MARCATURA`, `riferimentoMarcatura` in `ia.js`, prova `npm run difesa-spazi`).
  Il marcatore vede il suo uomo con il ritardo della sua Difesa, come prima. Se l'uomo ha la palla e nuota (almeno 0,5 m/s), dopo
  0,3 s di reazione (di nuovo a ogni cambio di direzione) il marcatore lo legge 0,4 s avanti nel suo nuoto; se porta palla verso la
  porta va nel punto della diagonale uomo-porta dove arriva prima di lui (al massimo 3 m oltre l'uomo, mai a meno di 1,2 m dalla
  porta) e ci va nuotando deciso; se è dietro taglia dentro invece di seguirlo in scia. Fermo, o senza palla, si marca come prima
  (dalla v1.61 chi è fuori posto riprende la posizione, vedi sotto):
  con la lettura anche su chi entra senza palla le entrate ricevute passavano da 50 a 16 in 8 partite.
- Posizione (v1.61, Ale: «un giocatore in difesa in pressione o a uomo deve stare sempre tra l'attaccante e la porta, fatta eccezione
  del marcatore di boa che deve sempre anticipare»; `POSIZIONE_DIFESA`, `riprendePosto` in `ia.js`, prova `npm run difesa-posizione`,
  misura `strumenti/sonda-marcature.mjs`). Chi marca sul perimetro è fuori posto quando fra la linea uomo-porta e la linea
  uomo-difensore ci sono più di 60°, o quando è rimasto dietro. Dopo 0,3 s nuota verso la linea della porta invece di scivolare sulle
  gambe; se è stato superato punta davanti al suo uomo, fino a 1,6 m, mai alle sue spalle. Chi entra nuotando senza palla si
  segue come nella v1.30: il mezzo corpo guadagnato resta il premio di un'entrata fatta bene. Sotto 0,6 di
  energia il marcatore a uomo e in pressing lascia fino a 0,7 m in più: chi non può inseguire parte già fra l'uomo e la porta. In
  pressing chi marca il centroboa resta fra lui e la palla.
- Sul taglio si nuota (v1.65, `aiTarget`): il marcatore nuota quando il suo uomo corre verso la porta, anche di lato. Prima contava solo
  la corsa in avanti e l'ala che entrava lungo i 2 metri veniva seguita sulle gambe: ogni uscita del centro lasciava un uomo solo. Se la
  difesa ha letto lo schema va dove il suo uomo riceverà (`LETTURA_SCHEMI`, vedi `attacco.md`).
- Marcatore del centroboa in pressing (v1.73, manuale FIN; `anticipoTarget` in `centroboa.js`, `POSIZIONE_BOA`, prova `npm run manuale-boa`,
  misura `strumenti/sonda-manuale.mjs`). Sta sulla linea fra la palla e la boa. Se ne è fuori di oltre 0,35 rad si stacca a 1,25 m e le
  gira intorno deciso, senza il freno pieno del corpo a corpo. Legge dove arriva un passaggio fra esterni 0,1-0,4 s dopo il lancio,
  prima se la sua Difesa è alta. Conquistata la posizione la spinge verso i 2 metri quando la palla è davanti e la boa è oltre 2,3 m.
  Mentre un compagno della boa entra (`cut`) non si stacca e non spinge: finiva sulla strada di chi taglia e gli schemi non liberavano
  più nessuno. Davanti alla boa passa dal 57 al 66% del tempo. Nella M resta dietro; nella zona dipende dalla palla (qui sotto).
- Zone 1, 2, 3 e 4 (v1.75, manuale FIN; `zona-mista.js`, `ZONA_MISTA`, prova `npm run manuale-zone`, misura `strumenti/sonda-zone.mjs`).
  Alcuni difensori «tornano»: si abbassano verso il centroboa e poi escono sul loro uomo. Gli altri restano in pressing. Zona 1: tornano
  quelli di 1, 2 e 3; zona 2: solo quello del 2; zona 3: 2, 3 e 4; zona 4: 3 e 4.
  - La linea fra la palla e il centroboa è sempre coperta: dal più vicino di chi torna, a 1,3 m davanti al centroboa, oppure dal
    marcatore che gli passa davanti (palla alle ali, sempre nella zona 2, palla al 2 nella zona 1 e al 4 nella zona 4).
  - Chi torna si abbassa di un quarto della strada con la palla al vicino e di metà con la palla lontana, un po’ di più se il suo uomo
    tira peggio degli altri. Esce a nuoto appena il passaggio parte per il suo uomo e va incontro al tiro, anche sull’uomo «lasciato».
  - Chi si è infilato davanti alla porta (entro 4,6 m e 4,2 m dal centro) si marca e basta.
  - Quale zona: quella che lascia più liberi i tiratori meno pericolosi; con un centroboa forte ne tornano di più (`scegliZona`, rivista
    ogni 4 s). Nella scheda Tattica si può scegliere: «La sceglie il gioco», 1, 2, 3 o 4 (`zonaScelta`, nella strategia salvata `zona`).
  - Vale anche per il Rientro di emergenza e per il computer. Le figure del manuale mostrano solo i posti: distanze e tempi sono nostri.
- Zona a M (v1.61, Ale; `zona-emme.js`, `ZONA_EMME`, stessa prova). «L'obiettivo della M è dare supporto al marcatore di boa quando la
  boa passa davanti.» I compiti seguono il posto dell'attaccante marcato:
  chi marca il centroboa sta proprio dietro, fra lui e il portiere; cambia spalla, verso il palo lontano, solo con la palla al 2 o al 4
  (oltre 2,5 m dal centro), per parare il tiro incrociato (v1.62, Ale il 23/12; prima bastava 1 m). Se si trova di fianco o davanti gli
  gira intorno largo e deciso (`giro`): dietro entro 45° il 94% del tempo con la palla al 3 (prima 77%);
  chi marca il 3 arretra a 1,15 m davanti al centroboa, sulla linea del passaggio, anche quando il 3 ha la palla: il 3 è l'uomo
  lasciato e ci si torna solo se entra oltre i 5,5 m. Dalla v1.62 guarda sempre la palla, anche mentre si sposta (`guardaPalla`): Ale,
  «deve sempre guardare la palla in modo da intercettare l'eventuale passaggio alla boa»;
  chi marca il 2 e il 4 sta in mezzo fra il suo uomo e il 3, proprio sulla linea del passaggio (v1.62, disegno di Ale del 23/12: «devono
  proprio stare in mezzo sulla linea del passaggio»), e fa la spola: a metà strada con la palla al 3 o dall'altra parte, al 35% con la
  palla sull'ala del suo lato; quando la palla arriva al suo uomo gli va incontro, fra lui e la porta (1,1 m), e gli copre il tiro;
  chi marca l'1 e il 5 sta stretto (1,4 m, 2 m con la palla dall'altra parte) e scende sul palo se il suo uomo è lontano dalla porta.
  Chi taglia o porta palla verso la porta si marca a uomo finché non si ferma. Dalla v1.62 (figura mandata da Ale il 23/12, manuale di
  difesa a zona) l'uomo che entra si accompagna e si scarica al compagno più vicino, a catena (`scaricaEmme`): lo scambio parte se in due
  si risparmiano almeno 0,8 m, chi riceve è dalla parte della porta ed entro 2,4 m; una consegna alla volta, poi 1,2 s con il nuovo
  uomo. Con la palla al 3, durante un'entrata, il più vicino dei due che stanno in mezzo lo aggredisce a 0,95 m sulla linea verso chi
  entra (`aggressore`) e torna in mezzo 0,6 s dopo la fine. Mai il giocatore comandato da Ale. L'uomo che entra verticale può essere
  preso da chi raddoppia sulla boa, anche con la palla al 3 (figura 11a del manuale). Il computer passa alla M solo negli ultimi 12 s
  dell'azione, una volta per possesso, più volentieri se chi marca la boa non è un difensore di ruolo o ha due falli gravi, o se la boa
  è forte (`vogliaEmme` in `ia.js`): 7% del tempo, ai Mondiali 2009 fra 6 e 9%. Con il raddoppio al suo posto il centroboa non è
  servibile (`leggiCentro`). Niente altro aiuto automatico finché nessuno è superato. A palla riconquistata si riparte subito (era già
  così). Prima della v1.61 la M era «due linee»: il marcatore del centroboa stava davanti e 2 e 4 non andavano mai in mezzo.
- Raddoppio (v1.30, Ale: «i raddoppi non funzionano bene ... entrambi i giocatori che marcano 1 e 2 si mettono a rincorrere 1, tra
  l'altro lasciando 2 libero»; `RADDOPPIO`, `sceltaRaddoppio`, `bersaglioRaddoppio`). Il comando di raddoppio di Ale (F, B del
  controller) non manda più il compagno più vicino a nuotare sulla palla per 3,5 s: raddoppia uno solo, chi marca l'uomo meno
  pericoloso entro 6,5 m (lontano dalla porta e dalla palla; mai il marcatore del portatore, chi marca il centroboa o il giocatore
  comandato da Ale). Si mette tra la palla e la porta, 0,9 m davanti al portatore e 1 m di lato, dalla parte opposta al marcatore che
  copre il palo (a tenaglia, senza stargli sopra); gli altri restano sul loro uomo. Finisce dopo 3,5 s o appena la palla cambia mano,
  e torna sul suo uomo. Intanto niente consegne né aiuto automatico (`difesa-coordinata.js`).
- Accoppiamenti iniziali da `MARK`, con il marcatore specialista sul centro effettivo; consegne per identità conservate finché si riorganizza la difesa, senza ritorno automatico dopo5s in gioco vivo. Quando le regole ricollocano le squadre dopo gol/time-out o a inizio tempo, si ricostruiscono posti, marcature, riferimenti e memoria del cambio; nessun reset sui recuperi vivi. Pressing, zona e M scelgono chi lasciare sul perimetro usando i posti attuali. Un aiuto tardivo sul taglio può coprire temporaneamente a M o raddoppiare, conservando la scelta persistente del giocatore.
- Cambio volante AVVERSARIO (`difesa-cambi.js`): il difensore non segue l’uscente verso la panchina. Copre palla-centroboa/porta; due coperture si dividono centro e lato debole. Il sostituto si marca quando è davvero rientrato nella zona d’attacco (entro10,5m dalla porta), anche dopo la fine del percorso visuale. Pressing ripreso se selezionato, zona conservata; mai spostamenti del difensore comandato dal giocatore.
- Falso centro (v1.26, punto 06 della consegna; `FALSO_CENTRO` in `taratura.js`, `falsoCentro` in `difesa-coordinata.js`, prova
  `npm run difesa-numeri`): quando dal centro esce un non specialista marcato dal difensore più forte ed entra il centroboa vero
  marcato da uno più debole (almeno 6 punti di Difesa in meno), la difesa lo legge dal nuoto dei due attaccanti, non dalle intenzioni
  dell'attacco. Se il forte è ancora entro 2,4 m da chi entra (e il debole entro 3,6 m da chi esce) i due si scambiano gli uomini; se
  è tardi niente scambio: il forte può aiutare sul centro a M per 1,6 s, appena il suo uomo è uscito oltre i 5 m dalla porta. Nel pressing guidato vale anche il limite di recupero del proprio uomo (mai lasciato
  libero sotto porta). Su un taglio qualunque o sull'uscita del centroboa vero il marcatore della boa non la lascia.
- Centroboa battuto (v1.26, punto 06; `DIFESA_COORDINATA.sottoPorta/esternoUrgente/vicinoPalla`): chi ha battuto il suo uomo a meno
  di 4 m dalla porta, con la zona o contro la difesa del computer, può ricevere il raddoppio anche da chi marca un tiratore oltre 6,5 m (di solito il punto), purché quello non abbia la
  palla né sia entro 4 m da lei: meglio concedere un tiro da fuori. Solo contro l'attacco schierato: mentre l'attacco arriva in
  ripartenza il punto sta ancora nuotando verso il suo posto e non si lascia. Prima aiutava solo chi marcava un uomo oltre 7,5 m, quindi quasi
  mai il punto (a 7 m): nella sonda il centroboa restava libero sotto porta, con il marcatore dietro, per il 6% del tempo schierato.
- Muro: braccio dalla parte del palo coperto in parità; con l'uomo in meno braccio a specchio del braccio di tiro e centrale tra i
  pali sul palo lungo; contro il 3-3 i due davanti ai pali stanno a metà tra il loro tiratore e il 6 e saltano su chi ha palla.
- Difesa di emergenza sul centroboa (v1.17, spunto C di Ale, `emergenza-boa.js`, prova `npm run tattica-campo`): la difesa della
  squadra di Ale si sceglie solo nella scheda Tattica (prima della gara, in pausa, tra i tempi, nel time-out). Nella stessa scheda si
  sceglie la difesa di emergenza: zona a M o rientro (la zona, v1.75: chi torna copre il centroboa). Il tasto compare
  quando il marcatore del centroboa è in difficoltà da almeno 0,3 s: il centroboa ha la palla o si gira verso la porta, oppure, in
  pressing, ha superato l'anticipo ed è servibile (a uomo e a zona il marcatore può stare dietro per scelta: lì conta solo la palla
  al centro). Toccato (o Q, croce su), vale fino al cambio di possesso o all'inizio del tempo, poi si torna alla difesa scelta; dalla
  zona a M di emergenza si riparte comunque in controfuga. Finché non si tocca è solo lettura: le partite del computer non cambiano.
- Un uomo in meno (v1.75, `DEF_DOWN`, `INFERIORITA`): i due bassi stanno poco fuori dai pali, a 2,2 m dal centro con la palla dalla loro
  parte e a 1,7 m con la palla dall’altra (prima 3,5 e 3), ed escono solo quando la palla arriva all’esterno dei 2 metri dal loro lato.
  I cinque passano da 6,5 a 5,6 m di larghezza (circa 4 con la palla ai 5 metri); nei fotogrammi di Serbia–Italia stanno in circa 4,5 m.
- Due uomini in meno (v1.26, punto 07; `DEF_DOWN4`, `DEF_DOWN3` in `costanti.js`, `RIDOTTA` e `postoRidotto` in `ia.js`, prova
  `npm run difesa-numeri`): con quattro difensori un quadrato davanti alla porta (due bassi ai 2 m davanti ai pali, due alti a
  4,2 m) che scivola verso la palla. Palla all'esterno dei 2 metri: il basso di quel lato esce su di lei, l'altro copre i due pali.
  Palla ai 5 metri: esce l'alto di quel lato (al centro il più vicino), l'altro affonda a 3,3 m. Con tre difensori un triangolo (due
  bassi, uno alto). Prima la difesa a quattro usava i primi quattro posti di quella a cinque e lasciava sempre scoperto il lato
  sinistro, anche chi aveva la palla all'ala.

## Contrasti e ripresa nella v1.37

I tre tocchi ravvicinati devono riferirsi al medesimo duello. Si ricomincia a contarli alla ricezione di un altro portatore, dopo un fischio e al passaggio di controllo fra utente e IA. La difesa automatica aspetta la battuta del libero e il difensore che arretra completa il proprio movimento. Restano applicabili il disturbo manuale della battuta e le sue sanzioni.

Se un solo difensore deve contenere due attaccanti su corsie distinte, resta sull'interno. Quando il secondo rientrante copre davvero un avversario, il primo può chiudere sull'altro. Vale anche sulle diagonali lunghe: se un compagno è già dalla parte della porta e vicino al portatore, il difensore vicino al ricevitore ne protegge la corsia. La scelta rispetta la posizione fisica e il giocatore comandato.


## I compagni attorno a chi gioca (v2.72)

Ale 30/12: «io comando un giocatore in difesa che attacca l’uomo con la palla e il difensore comandato dall’AI viene a difendere con me sullo stesso uomo e perde il suo» (`difesa-intorno.js`, `INTORNO` in `taratura.js`, prova `npm run difesa-chiara`, misura `strumenti/sonda-difesa-giocatore.mjs`). Vale con pressing, zone e M.

- **Quando un uomo è di chi gioca**: ha la palla, o la sta ricevendo, e chi gioca è dalla parte della porta entro 1,55 m, oppure ci arriva deciso entro 1 s; conferma dopo 0,25 s. Un altro uomo, dopo 0,6 s. Conta la strada verso la porta, così vale anche per chi attacca dal lato.
- **Gli altri cinque** si dividono i cinque uomini rimasti in una volta sola, anche a catena: la somma delle strade più corta, con un vantaggio per chi resta sul suo e una penalità per chi lascia il centroboa. Il nuovo uomo si raggiunge a nuoto, senza scivolare piano.
- **Se chi gioca si allontana** oltre 3,2 m dal suo uomo pericoloso per 0,7 s, i compagni si ridistribuiscono solo se conviene davvero.
- **Nella M** chi esce sul 3 con la palla fa l’aggressore e il compagno davanti al centroboa resta lì. Raddoppio chiesto, tiro libero e incrocio breve non cambiano le consegne.
- **Ripassare davanti** (`recupero-difensore.js`, `RECUPERO_LEVETTA`): di fianco o dietro a un avversario vicino, con la levetta verso la propria porta, il contatto toglie l’8% della velocità invece del 45, finché chi gioca non è davvero fra l’uomo e la porta. Appena la spalla è libera la levetta porta sul punto davanti a lui, mai a più di 60° da dove si spinge.

## Pressing della squadra guidata nella v1.39

(Le consegne di questa sezione sono sostituite dalla v2.72, qui sopra; restano le regole degli aiuti.)

Quando il difensore comandato resta sul portatore avversario per almeno 0,25 s, entro 1,55 m e dal lato della porta (tolleranza longitudinale 0,35 m), può far propria la marcatura. Se il suo precedente uomo è ormai oltre 2 m, il vecchio marcatore del portatore nuota a coprirlo. Se è ancora lontano, un altro compagno meglio piazzato può rilevarlo alla lettura successiva, purché il primo possa coprire il nuovo uomo. Un incrocio breve, un tiro libero e un raddoppio comandato preservano le consegne. In rientro, il controllato già sul portatore può anche rallentarlo, liberando un compagno per l’altra corsia.

In pressing guidato, la sola possibilità di un passaggio alla boa non fa partire un aiuto automatico. Se un attaccante ha superato la marcatura, oppure il falso centro è stato letto tardi, il compagno può chiudere se resta dal lato della porta e a distanza di recupero (2 m) dal proprio avversario sia all’inizio sia al punto di arrivo. Un avversario che taglia mantiene il suo marcatore. La zona, la zona a M, la copertura dei cambi volanti e il comando di raddoppio conservano le proprie regole.

La prova `npm run pressing-giocatore` ripete lo scatto del secondo periodo Serbia–Croazia e verifica consegne, aiuti e ricezione dopo un passaggio nei due versi del campo.

Quando il difensore umano spinge la levetta verso la propria porta e ha un attaccante addosso sulla traiettoria, il comando segue la spalla percorribile. Questo vale sia lontano dalla palla sia sul portatore. Il giocatore tiene la scelta del lato, l’intensità e lo sprint. Contatti, velocità e recupero dipendono dalla partita.

## Chi scivola all’indietro con la palla (v2.11)

Chi marca un avversario che scivola all’indietro con la palla protetta lo segue subito e non viene mai fermato. Finché l’altro scivola la palla è dalla parte lontana e rubarla riesce 0,12 volte il solito (`INDIETRO.ruba`, lo stesso numero di chi contrasta da dietro); falli ed espulsioni invariati. Quando e come si scivola: [attacco](attacco.md).

## Chi scivola di fianco (v2.13)

Chi marca un giocatore che scivola di fianco per il tiro al volo guardava la palla: resta dov’era per 1,3 − 0,45 × Difesa secondi (`SCIVOLO_FIANCO.reagisce`, circa 0,9 s per i difensori delle nazionali più forti; per lo stacco del centroboa 0,4 − 0,25 × Difesa), poi lo insegue. Non vale per il giocatore comandato da chi gioca. Nel video chi marca collabora: il tempo non si può misurare, è scelto perché il tiro al volo ci sia. Quando e come si scivola: [attacco](attacco.md).

## Disteso sull’uomo (v2.41)

Dal primo video della difesa mandato da Ale il 28/12: la posizione di base di chi fa pressing è **quasi distesa**, con le anche alte, una mano sulla spalla dell’avversario e l’altro braccio teso fuori dall’acqua per fermare passaggio o tiro. Prima chi difendeva stava dritto con un braccio alzato a metà.

È solo disegno (`PRESSA_VIDEO` in `grafica/palla-video.js`, `PRESSA` e `marcaVideo` in `grafica/pose.js`, clip `pressa`): posti, muro e contrasti restano quelli di prima e la partita è identica.

- **Chi**: ogni difensore con un avversario davanti entro 1,5 m (1,9 se lo sta già marcando), non solo chi marca il portatore: il corpo non si alza e si abbassa a ogni passaggio. Fra due vicini sceglie chi ha la palla o chi stava già marcando (`resta`, 35 cm di vantaggio).
- **Braccio alto**: esce quando il suo uomo ha la palla da 0,3 s (`attesa`) e resta 0,25 s dopo che l’ha lasciata. È quello della parte del palo coperto (`braccioMuro`), lo stesso che poi mura.
- **Quando si raddrizza**: l’avversario carica, tira o finta (guardia alta, v2.24), oppure il gioco alza il braccio a murare: in 0,28 s. Se l’avversario gli passa di lato (oltre 1,4 rad, 1,8 se è già disteso) si raddrizza con calma, in 0,6 s. Le anche risalgono in 0,55 s.
- **Mano e distanza**: le spalle vanno fin dove la mano arriva alla spalla dell’avversario (da 25 cm indietro a 30 avanti, `sporge`), così non gli finisce addosso.
- **Si sposta da disteso** finché non parte davvero a nuoto (`nuota`), e si volta al massimo a 3,2 rad/s: i piedi sono a un metro dalle spalle e un giro svelto li farebbe volare.
- **Le sue braccia passano sopra quelle dell’avversario**, che remano lì davanti (almeno 12 cm fra gli assi). Se l’altro si spinge via di fianco toglie subito le mani e resta un po’ indietro.

Numeri in partita: chi marca il portatore è disteso nell’80% dei fotogrammi circa, con il braccio alto in uno su due. Prova `npm run difesa-distesa`.

## Affondo sulla palla (v2.42)

Dal terzo video della difesa: chi è disteso e prova a rubare la palla si butta. Raccoglie le ginocchia, sale con una gambata a rana e il braccio teso alla palla, ricade in avanti, si raccoglie e torna disteso (`AFFONDO_VIDEO` in `grafica/palla-video.js`, clip `affondo`, `marcaVideo` in `grafica/pose.js`). Dalla v2.58 (Ale: «se lo faccio tante volte, salta sempre») il salto si vede solo al terzo tocco di CONTRASTA; ai primi due si muove solo il braccio. Dalla v2.59 il braccio è quello dalla parte della palla (`marca.tocca`, `s.perPalla` in `posaPressa`): se era alzato l’altro, che mura il tiro, al tocco si scambiano in `DISTURBO_VIDEO.scambia` (0,48 s, con le anche raccolte come nella linea di passaggio) e quello resta su finché l’avversario ha la palla. Mai durante il salto.

- **Primi due tocchi** (`DISTURBO_VIDEO`, `fintaC`): il corpo resta disteso com’è. Il braccio fuori dall’acqua si alza in un decimo di secondo, scende teso verso la palla e torna; un altro tocco lo fa ripartire da dov’è. Al massimo mezzo metro dalla posa distesa, mai sulla testa dell’avversario. Prova `npm run contrasta`.
- **Quando salta**: al terzo tocco di chi è disteso davanti a chi ha la palla, di Ale o del computer (`saltoPalla`). La riuscita dipende da dove si trova: regola in [comandi](comandi.md). In volo un altro tocco non lo fa ricominciare; conta di nuovo dal fotogramma 42 (`riparte`), quando si è già raccolto.
- **Braccio**: quello alto della posizione distesa va fino a 40 cm verso la palla vera e si ferma a 20 cm dal suo centro; passa ad almeno 24 cm dal centro della testa dell’avversario. L’altra mano resta sulla sua spalla, 10 cm più in basso mentre il corpo sale.
- **Corpo**: le spalle vanno avanti fino a 60 cm e si fermano a 36 cm dalla spalla dell’avversario più il polso. Sale di circa 30 cm, dura 1,1 s.
- **Se lui carica il tiro o riparte** mentre l’altro è in volo, il corpo si raddrizza come sempre (v2.41). Se la palla è rubata prende subito la posa di chi tiene la palla.

Prova `npm run affondo`.

## Due mani fuori dall’acqua e ritorno a dorso (v2.43, dalla v2.46 solo sul centroboa)

Dal quarto e dal settimo video della difesa. Solo disegno: distanza, falli e riuscita del contrasto non cambiano.

- **Si avvicina a due mani** (`DUEMANI_VIDEO`, clip `duemani`, `avvicinaVideo` in `grafica/pose.js`): chi difende, fra 3 e 1,9 m da chi ha la palla, che gli va incontro da almeno un decimo di secondo e ce l’ha davanti, lascia lo stile libero. Gambate a rana, un braccio avanti e l’altro alto (quello che sceglie il muro), tutti e due fuori dall’acqua: così non è fallo. Una gambata ogni 1,1 m di strada. A 1,45 m, quando non nuota più, si distende su di lui (v2.41). Non se l’altro nuota via, e mai contro il portiere.
- **Torna a dorso** (`RITORNO_VIDEO`, clip `ritorno`): dalla v2.46 solo chi marca il centroboa, in pressing, quando è dietro di lui (`torna` in `marcaVideo`); gli altri dopo l’affondo si raccolgono e restano sull’uomo. Al fotogramma 20 dell’affondo, se l’avversario gli dà le spalle o la mano è rimasta a più di 75 cm dalla palla. Una bracciata sopra l’acqua, 30 cm indietro, ginocchia raccolte, un giro intero e di nuovo disteso davanti a lui. Dura 1,1 s, il doppio più svelto del video, come ha chiesto Ale.
- **La testa** resta sull’uomo all’inizio e arriva prima delle spalle, senza che il collo giri più di quanto può.
- **Se nel gioco riparte a nuoto** a metà giro, finisce di girarsi (un po’ più svelto) e poi nuota: prima busto e gambe si torcevano.

Prova `npm run ritorno-dorso`.

## Chi difende non fa giravolte (v2.46)

Ale il 28/12: la giravolta per non perdere la marcatura non è efficace né bella; al massimo per chi marca il centroboa. Solo disegno (`GIRO_MARCA`, `fronteMarca` in `grafica/pose.js`): il fronte del gioco (`p.fx`, `p.fz`) resta quello, il corpo sceglie da che parte arrivarci.
Dalla v2.58, mentre il corpo passa al fronte esatto perché la palla è lì vicino, `fronteMarca` gira dalla stessa parte da cui `giroVista` chiude lo scarto (prima uno per parte: quasi un giro intero in ¼ di secondo). Chi è voltato oltre `GIRO_VISTA.ampio` (1,3 rad) ci mette più di 0,3 s, in proporzione.

- **Vicino al suo uomo** (2,2 m, non a nuoto): non gli dà mai le spalle, si ferma al massimo di fianco (105 gradi) e per cambiare lato passa davanti a lui.
- **Altrove**: ricorda quanto si è già girato e fra le due parti prende quella con cui il giro totale è più piccolo. Tre mezzi giri dalla stessa parte non fanno più un giro intero. Dalla v2.72 conta tutto il giro degli ultimi 1,74 secondi, dal punto più lontano (prima una somma che sfumava, e ne scappavano).
- **Se il suo uomo gli passa alle spalle** (v2.72): per averlo sempre davanti gli girava attorno quasi per intero. Oltre `GIRO_MARCA.quasi` si volta dalla parte corta.
- **Quando non vale**: portiere, chi attacca, il marcatore nel duello al centro, chi esce.

Prova `npm run senza-giravolte` (due partite vere: tempo di spalle, giri interi, nessuno scatto).

## Linea del passaggio e salto per intercettare (v2.44)

Dal sesto e dal quinto video della difesa. Solo disegno: chi intercetta e quanto spesso lo decide il gioco come prima (`fisica.js`).

- **Copre la linea** (`LINEA_VIDEO`, `lineaPassaggio` in `grafica/pose.js`): chi è disteso su un uomo che non ha la palla ma può riceverla (palla fra 1,5 e 7 m da lui) gira le anche verso la palla, tiene una mano sulla sua spalla e alza l’altro braccio dalla parte della palla. Se la palla è dritta davanti (meno di 0,25 rad) resta com’è.
- **Cambia lato** quando la palla gira: passa sopra le anche in 0,55 s, con le ginocchia raccolte e aperte. Il braccio che era alto scende solo a metà del passaggio, da sopra: prima passava attraverso le braccia dell’uomo.
- **Salta sul passaggio** (`SALTA_VIDEO`, clip `salta`, `saltaVideo`): se il passaggio degli avversari passa fra 25 cm e 1,8 m da lui, davanti, ad altezza di mano, raccoglie le ginocchia, dà una gambata a rana e si allunga con la mano alla palla, avanti fino a 60 cm; poi ricade con uno schizzo e torna disteso. Una volta per passaggio. Se fra lui e la palla c’è un avversario non salta.
- **Chi scivola via di fianco** (v2.13): il difensore resta indietro 56 cm invece di 35, perché ora il braccio dalla parte della palla è un altro e gli spazzava la mano.

Numeri in partita: da 2 a 4 salti al minuto, su 25-30 passaggi. Prova `npm run salto-linea`.

## Spostamenti da disteso (v2.45)

Dal secondo video della difesa. Solo disegno: dove va e quanto in fretta lo decide il gioco.

- **Quando** (`SPOSTA_VIDEO`, `versoDove` in `grafica/palla-video.js`): chi è disteso sul suo uomo e si muove. Si comincia a vedere da 0,1 m/s ed è tutto così da mezzo metro al secondo; conta la direzione rispetto a come è girata la figura, e il passaggio da un verso all’altro dura 0,22 s. Chi riparte a nuoto la lascia subito (`nuota`), se no le spalle si spostavano di 16 cm mentre si girava.
- **Busto**: da fermo a 42-47 gradi; di lato e in avanti si distende di 11-13 gradi, indietro di 24. Le anche salgono da 36 a 16-28 cm sotto il pelo dell’acqua. Avanti e indietro le cosce restano sotto di lui, a 50-60 gradi (`cosce`, `scendeGamba`), come nel video.
- **Gambe di lato** (clip `sposta`, piedi a 14 cm sotto il pelo dell’acqua): la coscia dalla parte in cui va è quasi in orizzontale e più aperta, l’altra scende; un giro ogni 16 fotogrammi, a specchio dall’altra parte. Il bacino va con le gambe per sei decimi, se no l’anca girava 19 gradi oltre la guida.
- **Testa** fuori dall’acqua: le spalle salgono di un paio di centimetri quando il busto si distende.

Prova `npm run sposta`.

## Guardia alta davanti a chi tira (v2.24)

Dalle azioni di partite vere mandate da Ale («puoi vedere […] come si comporta il difensore»): chi difende su chi tira sta dritto, fra lui e la porta, con un braccio teso in alto per tutto il caricamento, e lo abbassa solo quando la palla è passata. Nel gioco il braccio saliva tardi e ricadeva subito: in una partita del computer, quando la palla partiva, la mano era sopra i 35 cm in 2 tiri su 12 (in media a 11 cm).

È solo disegno (`GUARDIA_ALTA` e `guardiaAlta` in `grafica/pose.js`): la probabilità di murare resta quella di `fisica.js`, e la partita è identica.

- **Quando**: il difensore è entro 1,7 m (`vicino`) da chi ha la palla, dalla parte della porta (`fianco`: può stare anche un po’ di lato), e l’avversario carica, tira o finta, è dritto (`dritto`), guarda la porta (`verso`), è entro 8 m dalla porta (`entro`; 9,5 con il tiro libero, `libero`) e ha la palla in mano e non sull’acqua (`acqua`). Vale per tutto il tempo in cui chi gioca tiene TIRO e per le finte del computer nella carica.
- **Quando no**: su chi tiene soltanto la palla (provato: il braccio andava su e giù a ogni passaggio, 21 volte al minuto contro 1,2); sul portiere; da espulsi o uscendo; nella lotta con un attaccante (lì le braccia sono del duello); mentre chi ha la palla la raccoglie dall’acqua; da distesi a nuoto; mentre chi ha fatto fallo si allontana in dorso (regole 2026: si allontana senza alzare il braccio).
- **Quale braccio**: quello che sceglie il muro (`braccioMuro` in `muro.js`), dalla parte del palo coperto. Se il difensore si gira e il braccio cambia, il nuovo sale da capo.
- **Tempi**: sale in 0,3 s (`sale`), resta alto 0,3 s dopo l’ultimo momento valido se la palla è in volo verso la porta (`dopo`), scende in 0,4 s (`scende`). A braccio già alto tutti i limiti sono più larghi di `tiene`, così non va su e giù quando la situazione è al limite.
- **Corpo**: con il braccio in guardia il busto sta dritto e la mano è aperta (come nel muro); la mano va 74 cm sopra la spalla (`mano`).
- Lo stato `guardiaVista` del giocatore si azzera a ogni gara (`RICORDI` in `azzera-gara.js`).

Numeri dopo: mano sopra i 35 cm allo stacco in 4 su 12 tiri, in media a 27 cm; negli altri il difensore arriva a nuoto e si sta ancora alzando, è nella lotta con un altro attaccante, o il tiro è di polso da sotto. Nella scena di prova, con il difensore già al suo posto: 63 cm allo stacco del tiro, 60 nell’alza e tira. Prova `npm run guardia-alta`, sonda `strumenti/sonda-difesa-tiro.mjs`.

Non ancora nel gioco: dopo lo stacco il difensore va con la mano verso la palla; il secondo difensore arriva con il braccio già alto.
