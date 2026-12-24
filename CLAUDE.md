# WATERPOLO 7 (pallanuoto-3d) — memoria del progetto

Gioco di pallanuoto 3D nel browser, «una sorta di FIFA per la pallanuoto», giocato soprattutto da iPhone in orizzontale con i
comandi touch (anche tastiera e controller). Proprietario: Ale, ex nuotatore agonista, non programmatore: spiega in italiano
semplice, senza gergo tecnico; risposte brevi con cosa è cambiato e cosa provare; conferma prima di grossi cambi di
direzione. Gli screenshot e i video di Ale sono la verità. Sul progetto lavora anche Codex (`AGENTS.md` rimanda qui).

Nella [v1.80](docs/versioni/v180-rigore-gesto.md) il rigore si gioca con un gesto: niente punto bianco sulla porta (Ale: «mi sembra troppo semplice»). Chi tira tiene il dito, attorno si riempie l’anello, poi lo lancia verso l’angolo; svelto e dritto è preciso, fermarsi a metà è controfallo. In porta si legge il braccio di chi tira (palla e spalle dalla parte del tiro, mano bassa = tiro alto, prima con più Riflessi) e si lancia il dito da quella parte. Controller: levetta destra indietro e poi verso l’angolo; tastiera: freccia e tasto. I risultati restano quelli di prima (`gesto-rigore.js`, `RIGORE_GESTO`, `RIGORE_ARCADE.leggi`, `npm run rigore-gesto`).

Nella [v1.79](docs/versioni/v179-tiro-costume.md) chi tira da fuori con spazio, forza e fiato esce dall’acqua fino al costume, come Ale nella sua foto del 2013: bacino al pelo dell’acqua (prima 16 cm sotto), braccio indietro quasi teso, mano libera avanti sull’acqua, schizzo ai fianchi. Marcati, stanchi, vicini, tiro di polso e rigore restano bassi. Solo disegno: palla e lancio identici. L’icona è il giocatore del gioco in quella posa, con il titolo di prima; la foto non è nel progetto (`TIRO_COSTUME` in `grafica/pose.js`, `COSTUME_VISTA` in `grafica/tiro-plask-vista.js`, `strumenti/icone-pwa.mjs`, `npm run tiro-costume`).

Nella [v1.78](docs/versioni/v178-cambi.md) la schermata dei cambi è la vasca con i visi: i sette al loro posto con l’energia, accanto a chi conviene cambiare il viso di chi entrerebbe, un tasto solo che prepara tutti i cambi e poi diventa «Riprendi» (prima un tocco per ogni cambio). A mano si tocca chi esce e poi chi entra; i numeri solo per chi si tocca. Il criterio vale per tutte le schermate: prima l’uso, poi la completezza (`panchinaVista.js`, `grafica/ritratti.js`, `cambiConsigliati`, `npm run cambi`).

Nella [v1.77](docs/versioni/v177-ordine-e-portiere.md) quattro correzioni dalle foto di Ale. Dopo il tiro il corpo intero resta verso la porta per 0,85 s e poi gira piano: prima partiva subito e sembrava avvitarsi (`DOPO_TIRO`, `strumenti/sonda-giro-tiro.mjs`). Il portiere segue la palombella per tutto il volo e la prende se ci arriva; spiazzato va tardi e corto, ma sempre verso la palla (`palombella-portiere.js`, `npm run portiere-palla`). Finito uno schema ognuno prende il posto libero più comodo e chi è bloccato rinuncia: ammucchiate dall’8 all’1% (`riordinaPosti`, `ORDINE`). Uomo in più dal documento di Hart: chi riceve avanza dove vede più porta, gli altri cercano acqua libera, anello oro sul compagno con un tiro vero; superiorità trasformate dal 43 al 55%, reale 52 (`uomo-in-piu-movimento.js`, `UOMO_MOVIMENTO`, `npm run attacco-v177`).

Nella [v1.76](docs/versioni/v176-palla-a-fianco.md) si ruba la palla nuotando a fianco (Majoni: dirottamento e levarpalla): alla stessa altezza di chi la porta, quando il suo braccio vicino è indietro, bordo di CONTRASTA e anello sulla palla diventano oro; un tocco la sposta di lato o la fa saltare davanti a chi ruba, poi va presa. Riesce una volta su due a pari statistiche; nel momento sbagliato si perde mezza bracciata. Lo fa anche il computer. Il corpo sull’avversario resta fallo (regole 2026). Sedicesima sfida: Palla a fianco. Nel training center, come ha chiesto Ale, in acqua c’è solo chi serve. Corretto un difetto vecchio: dalla seconda gara senza ricaricare restavano dei tempi della prima; un tempo nuovo va aggiunto a `RICORDI` in `azzera-gara.js` (`palla-a-fianco.js`, `FIANCO`, `fuoriDallAcqua`, `npm run manuale-fianco`, `npm run gara-nuova`, `strumenti/sonda-fianco.mjs`).

Nella [v1.75](docs/versioni/v175-zone.md) la zona è diventata le quattro zone del manuale FIN: chi torna copre la strada fra palla e centroboa e poi esce sul tiro (1: tornano 1, 2 e 3; 2: solo il 2; 3: 2, 3 e 4; 4: 3 e 4), gli altri in pressing, il marcatore davanti quando nessuno può coprire. La palla arriva al centroboa in 14 attacchi su 100 (prima 85). Quale zona la sceglie il gioco secondo i tiratori avversari, oppure Ale nella scheda Tattica. Con un uomo in meno i cinque stanno raccolti: 5,6 m (prima 6,5), circa 4 con la palla ai 5 metri (`zona-mista.js`, `ZONA_MISTA`, `INFERIORITA`, `npm run manuale-zone`, `strumenti/sonda-zone.mjs`).

Nella [v1.74](docs/versioni/v174-controfuga.md) la controfuga segue il manuale FIN con le regole 2026 (Ale: «non andare in contrasto con le regole del gioco del 2026»). Al recupero chi marcava il centroboa, se gli è davanti, parte per primo al centro e riceve davanti alla porta con lui alle spalle; con la superiorità 2, 3 e 4 fanno la seconda linea a 4,7 m; la prima linea passa a fianco del difensore; sul tiro rientra chi non serve. Il terzo tocco di CONTRASTA che ferma una ripartenza è fallo tattico, quasi sempre espulsione da dietro, come per il computer. Dai manuali si prendono movimenti, mai regole ([tabella](docs/riferimenti/manuali-fin-e-majoni.md)). Restano zone 1-4, palla rubata a fianco, gesti (`CONTROFUGA`, `apreAlCentro`, `contropiedeAperto`, `npm run manuale-controfuga`, `strumenti/sonda-controfuga.mjs`).

Nella [v1.73](docs/versioni/v173-manuale-boa.md) comincia lo studio a sezioni dei due manuali di Ale, FIN «Dentro la pallanuoto» e fondamentali di Majoni ([confronto](docs/riferimenti/manuali-fin-e-majoni.md)). Prima sezione: in pressing chi marca il centroboa si stacca, gli gira intorno, sta davanti il 66% del tempo (era 57) e lo spinge verso i 2 metri, ma resta addosso mentre un altro entra; il centroboa aspetta di spalle alla porta e gli esterni portano la palla dal lato che apre. Corretto un blocco: dopo un fallo in attacco il gioco poteva restare fermo per sempre (`POSIZIONE_BOA`, `anticipoTarget`, `latoAperto`, `npm run manuale-boa`, `strumenti/sonda-manuale.mjs`).

Nella [v1.72](docs/versioni/v172-altre-sfide.md) le sfide del Training center sono quindici. Nove nuove: Tiro al volo, Palombella, Alza e tira, Beduina e sciarpa, Contrasto (tecnica); Uomo in meno, Rientro in difesa, Schemi, Palla alla boa (tattica). Il gol con il gesto chiesto vale 2, senza 1. Manca quella contro la zona a M, che aspetta la spiegazione di Ale. In partita TIRO toccato subito dopo PASSA vale come tiro al volo di chi riceve (`voloDopoPassa` in `controllo.js`, `npm run sfide`).

Nella [v1.71](docs/versioni/v171-training-center.md) dalla home si entra nel Training center: sei sfide con tre stelle e il record, Tecnica (Rigori, In porta, Finta e tiro) e Tattica (Uomo in più, Controfuga, Ultimo attacco). È il gioco vero con le sue regole e i suoi comandi: `sfide.js` mette tutti al posto, dà la palla e guarda come finisce. Difficoltà e arbitro sempre Normali; niente cambi, time-out, replay, telecronaca e record di partita. Fuori dalle sfide `game.sfida` è null e la partita non cambia (`allenamento.js`, `allenamento-vista.js`, `ALLENAMENTO`, `npm run allenamento`, `strumenti/sonda-sfide.mjs`).

Nella [v1.70](docs/versioni/v170-tasti-schermo.md) con controller o tastiera spariscono dallo schermo solo la levetta e i tasti dell’azione. Ale: «La selezione dello schema di uomo in più o a uomini pari o il cambio volante devono rimanere». Schemi, uomo in più, emergenza, CAMBI, tattica, T.O. e pausa restano toccabili e mostrano il tasto che li sceglie (croce e View, Q W E e B). Conta l’ultimo comando usato: un tocco sull’acqua rimette tutto, un tocco su uno schema no (`comando-in-uso.js`, `body.senza-tasti`, `npm run senza-tasti`).

Nella [v1.69](docs/versioni/v169-record.md) la Bacheca ha la sezione «Record»: vittorie di fila, gol e parate in una partita, vittoria più larga, marcatori di tutte le partite e le squadre da battere, con il tasto Rivincita. Nella schermata finale al massimo due novità; dopo una sconfitta in partita singola «Rigioca» diventa «Rivincita». Contano le gare giocate fino in fondo, mai le simulate (`record.js`, `record-vista.js`, `npm run record`).

Nella [v1.68](docs/versioni/v168-finale.md) c’è il finale punto a punto: nell’ultimo minuto del quarto tempo, pari o a un gol, il riquadro del tempo diventa bianco con numeri più grandi e una riga che si consuma (decimi negli ultimi 10 secondi), la tribuna si alza a ondate sempre più forti a ogni attacco e la telecronaca incalza con le frasi già registrate per i finali stretti, prima quasi mai usate. Al fischio finale la tribuna applaude in tutte le partite. La partita non cambia (`finale.js`, `ondataTribuna`, `tightFinish`, `npm run finale`, `strumenti/sonda-suoni.mjs --finale=60`).

Nella [v1.67](docs/versioni/v167-pagelle.md) a fine partita ci sono le pagelle: voto da 4 a 10 a chi è entrato in acqua e migliore in acqua nella schermata finale (tasto «Pagelle»). Gli highlights della partita si chiudono con la sua azione più bella. Il voto è uno solo, anche per la carriera: gol, assist, recuperi, muri, espulsioni guadagnate, parate, falli, palle perse, secondo la durata dei tempi. Il tabellino segue l’atleta nei cambi e non tocca la partita (`voto.js`, `pagelle.js`, `segna` in `statistiche.js`, `npm run pagelle`, `strumenti/sonda-pagelle.mjs`).

Nella [v1.66](docs/versioni/v166-suoni.md) gli effetti sonori sono solo registrazioni vere (Ale: «o cerchi dei veri suoni … oppure è meglio che togli tutto»): fischietto, tromba, palla in mano e sull’acqua, legni, boato e applausi, nove file in `public/audio/effetti` con le fonti in `LICENZA.txt`. Mai suoni costruiti dal programma: se un file manca, silenzio. Spariti il bip degli ultimi 5 secondi e le note sul gol. Manca il rumore di fondo della piscina (`audio.js`, `VOLUME`, `npm run telecronaca-audio`, `strumenti/sonda-suoni.mjs`).

Nella [v1.65](docs/versioni/v165-schemi.md) gli schemi a uomini pari liberano davvero un compagno, perché due atleti si incrociano e i marcatori si intralciano. Sono otto, tre alla volta: tagli 3 → 5 e 3 → 1, entrata della 2, uscita del centro, incrocio delle ali, incrocio 1-2, giostra, taglia e torna. Bordo oro sul bottone nel momento giusto, anello oro sul compagno libero e «passa ora». La difesa può leggere lo schema, più facilmente se si ripete. Chi marca nuota anche quando il suo uomo corre di lato verso la porta. L’attacco contro la M aspetta la spiegazione di Ale (`schemi-tappe.js`, `TAPPE_SCHEMI`, `LETTURA_SCHEMI`, `momentoGiusto`, `npm run schemi-tappe`, `strumenti/sonda-schemi-giocatore.mjs`).

Nella [v1.64](docs/versioni/v164-tv-allarga.md) la TV segue subito l’azione, come ha chiesto Ale («allarga l'inquadratura e poi restringila»): al recupero nella propria metà il quadro si apre in circa un secondo su tutta la vasca con le due porte e resta fermo; quando la palla passa la metà campo si stringe, e davanti alla porta c’è la vista ferma di sempre. Una volta per attacco; si riapre solo se la palla torna indietro fuori dal quadro (`TV_FERMA.ampio`, `stringi`, `riapri`, `npm run visuali-partita`, `strumenti/sonda-tv.mjs`).

Nella [v1.63](docs/versioni/v163-riflessi-portiere.md) la reazione del portiere dipende davvero dai Riflessi (0,07 s con 99, 0,17 s con 50, prima quasi uguale per tutti) e i tiri imparabili entrano: conta se, dopo aver reagito, ha il tempo di arrivare sulla palla. Nessuno para tutto nemmeno da lontano; lo scatto e il tuffo della v1.60 restano. Il rigore arcade tiene i suoi tempi (`tempoReazione`, `imparabilita` in `decisione-parata.js`, `PARATA_PORTIERE.imparabile`, `npm run portiere-riflessi`, `strumenti/sonda-parate.mjs`).

Nella [v1.62](docs/versioni/v162-linea-emme.md) nella zona a M chi marca 2 e 4 sta a metà della linea del passaggio con il 3, come nel disegno di Ale; con la palla al suo uomo gli va incontro. Chi entra si accompagna e si scarica al compagno più vicino, a catena, mentre il più vicino al 3 lo aggredisce. Chi marca il centroboa sta proprio dietro di lui e cambia spalla solo con la palla a 2 o 4; chi raddoppia davanti guarda sempre la palla. Il computer usa la M solo negli ultimi 12 s dell’azione. Il 3 del computer non tira nemmeno da bloccato (`scaricaEmme`, `aggressore` in `zona-emme.js`, `vogliaEmme` in `ia.js`, `npm run difesa-posizione`). La TV non aspetta più la metà campo: parte appena la nuova squadra ha la palla, va solo in avanti e si ferma sulla porta (`TV_FERMA`). Corretta la palla che allo scatto iniziale, circa una volta su otto, schizzava via da metà campo (`palla.js`, `SALTO`).

Nella [v1.61](docs/versioni/v161-difesa.md) chi difende a uomo o in pressing torna sempre fra il suo uomo e la porta: se è fuori posto nuota invece di scivolare, da stanco si tiene più largo; solo chi marca il centroboa anticipa. La zona a M ha i cinque compiti di Ale: il centroboa coperto dietro (tiro incrociato) e davanti da chi marcava il 3, chi marca 2 e 4 in mezzo a fare la spola, 1 e 5 stretti o sul palo. Contro la M il computer non tira con il 3 (`zona-emme.js`, `POSIZIONE_DIFESA`, `ZONA_EMME`, `npm run difesa-posizione`).

Nella [v1.60](docs/versioni/v160-portiere.md) il portiere è «quasi un gatto»: posto secondo la palla (0,40-1,15 m dalla linea, prima sempre 0,7), vicino ai pali si muove di gambe in verticale e rivolto alla palla, esce man mano che l’attaccante si avvicina e non torna indietro con il tiro in volo, si tuffa dalla parte della palla anche quando legge male (tardi e corto). Aspetta a mani basse: alza le braccia solo se abbocca a una finta, e lì si apre il tiro sotto il braccio. In ripartenza chi porta palla aggira il difensore dal lato senza compagni (`PORTIERE_FELINO`, `portiere-movimento.js`, `parata-portiere.js`, `npm run portiere-felino`).

Nella [v1.59](docs/versioni/v159-highlights.md) a fine tempo, prima delle statistiche, si rivedono da una a cinque azioni (gol, parate difficili, pali, tiri fuori di poco); dopo il quarto tempo il meglio della partita. Una ripresa per azione, rallentatore, commento con le registrazioni già presenti, Salta con un tocco; mondo fermo e scena identica (`highlights.js`, `highlights-regia.js`, `grafica/replay-deposito.js`, `npm run highlights`, `npm run highlights-voce`). La visuale TV, che dava ad Ale «il mal di mare», ha due inquadrature ferme, una per porta, e un solo spostamento morbido a metà campo (`TV_FERMA` in `grafica/visuali-partita.js`); la camera che si muove è Regia dinamica.

Nella [v1.58](docs/versioni/v158-riquadri-squadre.md) i riquadri di «Nuova partita» hanno sempre la stessa grandezza e le squadre sono in ordine alfabetico (`perSigla`, `perNome` in `menu.js`; per forza solo nei sorteggi). La striscia scorre col dito anche dalle bandiere e il dito sul riquadro cambia squadra. Il controfallo, per Ale «troppo invasivo», torna una riga come il fallo, senza rosso né scritte sul campo; un piccolo pallone nel tabellone mostra sempre chi ha la palla.

Nella [v1.57](docs/versioni/v157-ritmo-gesti.md) la partita rallenta da 1,3 a 1,1 secondi di gioco per secondo vero: a 1,3 per Ale era «troppo frenetico». Tiro, finte e carica di TIRO restano rapidi come nella v1.56 (`RITMO_GESTI` 1,3, orologio del gesto `act.passo` in `tiri.js`); passaggio, nuoto e palla vanno con la partita. I numeri stanno in `ritmo.js`: per cambiare la velocità basta `SPEED`, i tempi del dito la seguono da soli.

Nella [v1.56](docs/versioni/v156-ritmo-controfallo.md) la partita corre più veloce: 1,3 secondi di gioco per secondo vero (`SPEED`), con nuoto, tiri, finte e cronometri insieme; esultanza e replay restano al tempo vero. Il controfallo si riconosce: due fischi, riquadro rosso con chi, perché e a chi va la palla, sul campo prima il segno rosso sull’autore e poi «PALLA» con le frecce su chi batte (`annunciaControfallo`, `controfallo-vista.js`, `npm run ritmo`). Nell’app della schermata Home, in verticale, tutte le schermate cominciano sotto la fascia che iPhone sfoca, come la home (`--zona-su`).

Nella [v1.55](docs/versioni/v155-panchina-variazione.md) la panchina nei replay diventa una variazione. Nel finale punto a punto c’è sempre, negli altri gol circa una volta su tre, sempre con l’esultanza piena delle riserve di Codex (da vicino quella tranquilla della diretta sembrava ferma). La scelta viene dal gol stesso, senza numeri casuali (`panchinaVariata` in `replay-regia.js`).

Nella [v1.54](docs/versioni/v154-tocco-app.md) Ale segnala dall’app della schermata Home il tocco spostato «di un tasto». Nell’app la radice chiede l’altezza dello schermo intero (`min(100lvh, 100% + margine in alto)`), perché iOS allunga la pagina corta solo se la pagina è alta almeno quanto lo schermo; se la pagina scorre torna in cima. Nelle Opzioni la «Prova del tocco» mostra dove arriva il dito e le misure dello schermo (`prova-tocco.js`, `stile.css`, `installazione.js`).

Nella [v1.53](docs/versioni/v153-schermo-app.md) i tasti in fondo tornano in vista dall’app della schermata Home di iPhone: lì la pagina si vede solo per `100dvh` (schermo meno 59 px, la striscia in fondo iOS non la disegna) e la v1.51 allungava le schermate sotto quella striscia. Le schermate restano a `100dvh`; la home in verticale ci sta intera con 0-4 tornei salvati, Bacheca · Comandi · Informazioni compresi, e il CONTINUA delle squadre è sopra la striscia (`stile.css`, `html.ios-installata`).

Nella [v1.52](docs/versioni/v152-menu-sezioni.md) i menu scorrono meglio: dietro home e pausa la piscina 3D non si ridisegna più a ogni fotogramma, solo all’apertura e quando cambiano qualità, risoluzione, piscina o misure; la striscia delle bandiere lascia scorrere anche la pagina. In verticale le schede «Continua» stanno su due colonne, così con quattro tornei salvati Informazioni resta nello schermo. La partita singola ha le sezioni Nazionali, Champions League e Serie A1; nazionali e club non si incontrano (`main.js`, `menu.js`, `stile.css`).

Nella [v1.51](docs/versioni/v151-home-verticale.md) la home in verticale aperta dalla schermata Home di iPhone parte dall’alto (l’altezza a tutto schermo è superata dalla v1.53) e il logo parte almeno 88 px sotto il bordo, fuori dalla zona che iOS sfoca. Il giocatore sta subito sotto il logo; il sopratitolo è «SCEGLI LA SQUADRA.». La versione del prototipo passa dalla home a Informazioni (`stile.css`, `html.ios-installata`, `#sub`).

Nella [v1.50](docs/versioni/v150-fallo-cambi-rimessa.md) cambiano tre riprese del gioco, al posto delle regole della v1.43. Sul fallo in attacco chi ha la palla la lascia; il difensore più vicino la raccoglie e la passa a chi ha subito il fallo o al portiere, che batte. Nel cambio volante la riserva entra in acqua dietro la propria linea di porta e il cinque, fuori dall’acqua, avviene fra la linea di porta e la metà vasca nel punto che porta prima il giocatore fresco nell’azione (`scegliZonaCambio`). Sulla palla fuori di lato chi batte è già nel punto di uscita (o il portiere, se è dietro) e la panchina gli passa la palla: 1,3 s invece di 3,5-5,4 (`RIMESSA`, `rimessa-laterale.js`, `restituzione-controfallo.js`, `corsia-cambi.js`).

Nella [v1.49](docs/versioni/v149-tiro-avanti.md) dopo il rilascio il corpo va solo in avanti: in nessun tiro, torsione compresa, spalle e anche girano verso il braccio libero, e la mano resta dal suo lato. Nel tiro al volo, dopo la presa, la mano continua indietro con la palla fino a 46 cm dietro le spalle e scarica senza pause, come una fionda. È corretto anche uno scatto del busto a fine rigore. Solo disegno (`TIRO_AVANTI` in `grafica/pose.js`, `TIRO_FIONDA` in `grafica/tiro-plask-vista.js`, `npm run tiro-avanti`).

Nella [v1.48](docs/versioni/v148-carriera-club.md) la carriera si gioca nel club: alla creazione si sceglie uno dei 14 club di A1. La stagione va da settembre all’estate con la A1 e la Champions se il club è qualificato (dal secondo anno le prime due della A1). Con la nazionale si giocano gli Europei a gennaio degli anni pari, i Mondiali negli anni dispari e le Olimpiadi nel 2028 e ogni 4 anni (12 squadre). Le gare vanno in ordine di calendario, giocate da titolare con i rigori sul pareggio, oppure simulate. A fine stagione arrivano trofei in bacheca e il cambio di club. Un livello vale 500 punti esperienza (`carriera.js`, `carriera-vista.js`, `COMPETIZIONI.olimpiadi`).

Nella [v1.47](docs/versioni/v147-piscine.md) si gioca in sei impianti: sul mare (la piscina di sempre), di sera, palazzetto, grande arena, stadio del nuoto e piscina storica. Ogni club gioca in casa nel suo tipo d’impianto. La Final Four e gli Europei vanno nella grande arena, Mondiali e Olimpiadi nello stadio del nuoto. Nella partita veloce si sceglie da Impostazioni → Piscina. Cambiano dintorni, luci, riflessi, seggiolini e cartelloni, sempre con un solo oggetto e una sola chiamata. Se la camera è lontana, pareti e soffitto si aprono come in uno spaccato (`dati/impianti.js`, `grafica/impianti.js`, `grafica/impianti-sale.js`, `npm run impianti`).

Nella [v1.46](docs/versioni/v146-club.md) la home offre «04 Club» con la Serie A1 e la Champions League 2026-27. Ci sono 28 club con le rose prese da Wikipedia (`src/dati/club.json`, `strumenti/club-dal-web.mjs`): i nazionali del database tengono le loro statistiche, gli altri le hanno stimate per ruolo e livello del club. La A1 si gioca con andata e ritorno, rigori sul pareggio (3/2/1/0) e play-off scudetto fra le prime 8 al meglio di 3 gare (finale al meglio di 5). La Champions parte dai gironi veri, prosegue con i quarti a gironi e termina con la Final Four. Il costume porta lo stemma del club. Seguono le piscine (v1.47) e la carriera nel club (v1.48).

Nella [v1.45](docs/versioni/v145-sciarpa.md) il centroboa porta la sciarpa davanti al petto e libera la palla oltre la spalla opposta. La lotta con il marcatore riprende il controllo del braccio alla fine del gesto. `npm run sciarpa` misura i contatti sul modello animato in diretta e nei replay di gol su entrambi i lati.

Nella [v1.44](docs/versioni/v144-carriera.md) la home offre la Carriera del giocatore. Si crea l’atleta (nome, ruolo, mano, numero, nazionale) e si gioca una stagione di 5 giornate contro le 5 nazionali più vicine per forza. In ogni gara l’atleta è titolare nel suo ruolo. Al termine riceve un voto da 4 a 10 ed esperienza: ogni 100 punti +2 a una statistica chiave. Tre obiettivi di stagione: gol o parate, voto medio 6,5, primi tre posti. Logica in `carriera.js`, schermate in `carriera-vista.js`, salvataggio locale.

Nella [v1.43](docs/versioni/v143-gesti-riprese-boa-tv.md) il tiro normale chiude in avanti. Il rigore ha una raccolta continua e la volée esterna usa le gambe e la spalla. Alla rimessa laterale il battitore raggiunge la palla e torna alla corda. Sul fallo in attacco la palla viaggia fino al punto del fallo o a un ricevente dietro la sua linea. A 28 s scaduti senza tiro, la palla può restare sul posto oppure arrivare nell’angolo dopo uno scarico. Entrambi gli orologi aspettano il recupero e la battuta. Dopo il time-out i giocatori di movimento sono schierati nella metà offensiva. La visuale TV segue il possesso con meno diagonale sotto porta. Sui tablet in orizzontale i comandi touch sono più grandi e lasciano una fascia libera sopra la navigazione di sistema. Nel cambio volante la riserva si tuffa nella corsia e attende il cinque a metà campo. In difesa la levetta può guidare il recupero sul fianco dell’avversario. Il pallone riprende il WP550C fotografato da Ale, con fondo giallo, fasce blu incrociate, inserti rosa e valvola sul disco rosa. I numeri si leggono sulle calotte. Il sottile contorno della freccia del giocatore selezionato ha gli stessi colori della barra del fiato. Nella moviola del rigore la ripresa lungo la linea di tiro comincia con la mano sul pallone in acqua. Ai 5 metri il tondino bianco indica il punto scelto con la levetta. Il portiere sceglie la mano e l’assetto in base a lato, altezza e tempo disponibile. In azione può uscire basso sul tiro a rimbalzo.

Nella [v1.42](docs/versioni/v142-replay-panchina.md) il replay tiene nello stesso piano tiro e risposta del portiere. La finta e il distacco usano la posa realmente disegnata della mano del tiratore. Negli ultimi 30 s del quarto tempo, dopo un pareggio o un gol del vantaggio di una rete, può seguire un breve taglio sulle riserve della nazionale che ha segnato. In partita indossano la calotta numerata. Sotto l’accappatoio si vede lo stesso modello completo del giocatore in vasca, con le sue mani e il suo viso. La veste segue la seduta fra le cosce. Nei primi piani della panchina palmi e dita sono dimensionati per il corpo cartoon. Il compagno in costume alza e riabbassa il pugno. Gli altri sorridono o applaudono con tempi diversi, anche chi rimane seduto. Il risultato e la storia delle reti cambiano il tono del marcatore. Due nuovi gesti chiamano la curva e lanciano l’acqua con entrambe le mani. Nel doppio schiaffo le gocce partono all’impatto.

Nella [v1.41](docs/versioni/v141-giro-palla.md) il computer, in parità ad attacco schierato, fa girare la palla prima di cercare il centro: 5 passaggi con 2 cambi di lato, oppure 18 s. Le entrate automatiche aspettano il giro. Dalla v1.43 un buon ingresso alla boa apre subito il duello. Il tiro di rigore non conta più come azione.

Nella [v1.40](docs/versioni/v140-pozzetto.md) il pozzetto inizia dietro ciascuna linea di fondo sul lato delle panchine. L’espulso raggiunge a nuoto il punto di attesa a 0,85 m oltre il fondo e rientra dallo stesso angolo.

Nella [v1.39](docs/versioni/v139-fascia-pressing.md) la regia laterale sul telefono riserva lo spazio dei comandi per tenere visibili palla, ricevente e porta. In pressing, se chi difende prende stabilmente il portatore con la levetta, il compagno rileva l’uomo liberato. Per un aiuto automatico deve poter tornare sul proprio uomo.

Nella [v1.38](docs/versioni/v138-azione-completa.md) la prima finta comincia dopo 0,25 s di pressione e le successive hanno un richiamo più breve, diverso secondo lo stile. La boa cerca una spalla libera durante la finta del compagno. Al ritorno il portatore valuta la linea di passaggio e lo spazio per il tiro. Sul telefono si può concludere la finta rilasciando dentro PASSA il pollice partito da TIRO. La mano accompagna lo scarico dall’ultima posa della finta.

Sintesi delle regole in vigore nella [v1.37](docs/versioni/v137-gesti-e-ritmo.md). Nella finta corta l’avambraccio orienta il palmo verso la porta, il polso si piega e le dita accompagnano la palla sul modello originale. Al distacco, nel tiro normale, rapido o in torsione, il polso accompagna il lato scelto rispetto al portiere. La finta larga ha una cadenza e una posa distinte; il pallone resta nella presa anche al rallentatore. Il servizio alla boa, il blocco, il gesto sotto porta e la copertura del due contro uno seguono spazio e distanze reali. La visuale TV conserva porta e perimetro durante la circolazione. Le proposte tattiche mantengono il proprio posto mentre sono tappabili. Una deviazione resta viva fino all’esito e il pubblico reagisce al punteggio. Il conteggio dei contrasti appartiene al duello corrente. **Prima di toccare un’area leggere `docs/regole/<area>.md`.**
`docs/README.md` indicizza storia, archivi, decisioni superate, rapporti, riferimenti, proposte e passaggi Codex–Claude Code.

## Come lavorare (testo completo in `docs/regole/lavoro.md`)
- **Prima di ogni sviluppo**: scaricare `main` e i rami `codex/*`, leggere le PR aperte e il codice attuale dei file coinvolti; se
  non corrisponde a questa memoria, dirlo ad Ale. Non rompere il lavoro di Codex.
- **Versioni e PR**: ogni PR alza la versione di 0,01 (`npm version 1.N.0 --no-git-tag-version`: v1.13 = `1.13.0`; `package.json`
  e lock unica fonte, il gioco la mostra con due cifre) e ha il titolo «v1.xx: …». Rapporto in `docs/versioni/` di **al massimo
  10 righe** (richiesta, cosa cambia, numeri, verifiche, non fatto), usato come descrizione della PR; una riga con il link in cima
  a «Versioni dopo il riordino» in `docs/storia.md`; regole toccate aggiornate qui (sintesi) e in `docs/regole/` (completo); ogni
  decisione cambiata nella PR e in `docs/decisioni-superate.md`.
- **Prove**: in locale solo `npm run lint` e le prove legate ai file modificati (un `npm run build`, poi `-- --no-build`; i passi
  sono in `tests/prove.mjs` e nella CI). La serie completa (`prove`, `verifica` con sei partite e cinque immagini, `aspetto`) gira
  solo nella CI di GitHub, in job paralleli scelti dai file toccati (`strumenti/ci-filtro.mjs`): solo documenti nessuna
  prova, telecronaca le sue, grafica e interfaccia tutto con 2 partite ITA–HUN rapide, gioco, file non classificati e `main` tutto
  con le 8 partite; una prova nuova va nel job giusto di `pages.yml`. Nella PR gli esiti veri. Immagini: confronti nell'artefatto `screenshot`; riferimenti
  aggiornati con `npm run verifica:aggiorna -- --partite=0` solo dopo averli guardati.
- **Limiti iPhone vincolanti**: meno di 100 oggetti disegnati e meno di 150.000 triangoli per fotogramma, anche con cambi e replay;
  se una modifica li supera, chiedere ad Ale. Gli FPS li misura Ale (`?fps` o Opzioni).
- **Caso**: nel gioco solo `rnd` (`costanti.js`), nella grafica `rndGrafica`, mai `Math.random`.
- **Solo disegno**: i ritocchi visivi vanno nello strato visuale (`posturaVista`, `articolaVista`, `p.Jv` in `grafica/pose.js`);
  le giunture `p.J` decidono `p.ballW`. Partita identica: `node tests/aspetto.mjs <cartella> --dist=<build di prima>
  --salva=prima.json`, poi `npm run aspetto -- <cartella> --confronta=prima.json`. La regione POSE di `computePose` non si tocca.
- **Numeri**: bilanciamento in `src/taratura.js` con il valore reale accanto (`npm run taratura`), palla in
  `src/fisica-palla/parametri.js` con la fonte; effetti d'acqua solo da `evento(...)` (`grafica/acqua-eventi.js`, `LIMITI`);
  ogni materiale che va in acqua passa da `sottAcqua()`.
- **Misurare prima di correggere**: `npm run taratura` (8 partite ITA–HUN, `--salva=`/`--confronta=`; per differenze di pochi punti
  `--partite=16`), `npm run bilancio`, sonde e fogli in `strumenti/` (elenco in `docs/regole/lavoro.md`).
- **Prove nel browser** (Playwright, Chromium senza GPU): `requestAnimationFrame` finto, ogni `waitForFunction` con
  `{timeout:60000,polling:100}`, foto dalla tela (`__ridisegna()` + `toDataURL`); altre trappole in `docs/regole/lavoro.md`.
  Processi lunghi in sottofondo con lo strumento, mai con `&`.
- **Ambiente**: npm sì, cdnjs no; video di Ale con `ffprobe`/`ffmpeg` nello scratchpad; YouTube non si scarica; `curl` per i siti
  delle regole; Blender come modulo Python (`strumenti/blender/`). Viso: niente prove delle espressioni se Ale non le chiede.

## Mappa del codice (`src/`)
- Partita e regole: `ritmo.js` (velocità della partita e dei gesti), `partita.js` (ciclo di gioco), `regole.js` (falli, espulsioni, rigori, possesso, `giveBall`), `stato.js`,
  `costanti.js`, `statistiche.js` (contatori ed esiti delle azioni), `gioco-fermo.js`, `pozzetto.js`, `panchina.js`, `rigore-arcade.js`, `gesto-rigore.js` (dito e levetta destra nel rigore), `carriera.js` (carriera del giocatore), `voto.js` e `pagelle.js` (voti di fine partita), `finale.js` (ultimo minuto in bilico), `record.js` (record personali), `sfide.js` e `allenamento.js` (training center), `azzera-gara.js` (gara da capo).
- Numeri del bilanciamento: `taratura.js` (con i riferimenti reali; i moduli li importano e riesportano con lo stesso nome).
- Movimento e palla: `fisica.js` (nuoto, parata, muro, intercetto, presa, uscite), `palla.js` (Rapier), `fisica-palla/`; `portiere-movimento.js`/`contatto-portiere.js`/`parata-portiere.js`/`palombella-portiere.js`/`decisione-parata.js` e `deviazione-tiro.js`; `profili-traiettorie.js`.
- Computer: `ia.js` (attacco `aiCarrier`, posti, marcature, difese, ripartenza), `entrate.js`, `schemi-tappe.js`, `chiamate-attacco.js`, `difesa-cambi.js`, `difesa-coordinata.js`, `zona-emme.js`, `zona-mista.js` (zone 1-4), `palla-a-fianco.js` (dirottamento e levarpalla), `lotta.js` (centroboa), `centroboa.js`,
  `tiri.js` (gesti, tiri, passaggi), `finte.js`, `muro.js`, `controfuga.js`, `uomo-in-piu.js`, `uomo-in-piu-movimento.js` e `schemi.js`.
- Comandi: `input.js`, `comando-in-uso.js` (dito, tastiera o controller), `controllo.js`, `prova-tasti.js` e `prova-tocco.js` (Opzioni). Interfaccia: `hud.js`, `cronaca.js`, `menu.js`, `panchinaVista.js`, `tattiche-*.js`,
  `uomo-editor.js`, `replay*.js`, `highlights*.js`, `tornei.js`, `carriera-vista.js`, `pagelle-vista.js`, `record-vista.js`, `allenamento-vista.js`, `rigoriFinali.js`, `index.html`, `stile.css`.
- Grafica (`grafica/`): `scena.js`, `pose.js` (giunture e gesti), `corpo.js` (ossa del modello), `modello.js`, `espressioni.js`,
  `replay.js`, `ritratti.js` (visi dei giocatori per i menu), `replay-deposito.js`, `replay-camera.js`, `visuali-partita.js`, `esultanza-vista.js`, `corpo-hd.js`, `esultanza-registrata.js` con `dati/esultanze-v12.js`
  (primo piano ed esultanze), `dintorni.js`, `impianti.js` e `impianti-sale.js` (sei piscine), `sottacqua.js`, `acqua-eventi.js`, `arena.js`, `costumi.js`, `render.js`, `qualita.js`;
  `ambiente-animato.js`, `pubblico-3d.js`, `limiti-disegno.js`, `inquadratura-arbitro.js` e `arbitro.js` (asset di contorno di Ale).
- Telecronaca: `telecronaca/` (dal contesto ai segnali, regia, audio); catalogo in `telecronaca/dati/` (originale in
  `dati-sorgente/telecronaca/`), documenti in `docs/telecronaca/`, clip in `public/audio/`.
- Dati: `dati/squadre.json`, `dati/rose-db.json` (da `npm run rose-db`), `dati/club.json` (28 club, da `npm run club-db`), `dati/bandiere.js` (anche gli stemmi dei club), `dati/impianti.js` (sei impianti, piscina di casa dei club).

## Regole in vigore (sintesi; testo completo nel file indicato)
### Piattaforma e interfaccia (`docs/regole/interfaccia.md`, `docs/regole/app.md`)
- Browser, 3D solo Cartoon, contro il computer, stile simulazione. Partita solo in orizzontale («Ruota il dispositivo», gioco
  fermo), menu anche in verticale; margini sicuri per notch e Safari. Visuali TV (iniziale, ferma davanti alla porta dalla v1.59, si allarga al recupero e poi si stringe dalla v1.64), Arena, Dietro la porta e Regia dinamica. Rigore da dietro il tiratore, partita a 1,1, tiro e finte a 1,3 (v1.57, `ritmo.js`).
- HUD: tabellone ed espulsi in alto a sinistra; giocatore, schemi e cambi a destra; energia «#N Cognome» del selezionato sempre
  visibile; CAMBI in basso al centro solo con un consiglio urgente (44 px); notifiche ai margini (`cronaca.js`); colori fissi:
  oro = tu e azioni richieste, rosso = sanzioni, ciano = servizio. Controfallo come il fallo, con motivo e «palla XXX»; pallone nel tabellone accanto a chi ha la palla (v1.58); ultimo minuto in bilico con il tempo in chiaro (v1.68). Testi essenziali, una riga per voce, dettagli nel riquadro «i»,
  niente fonti (v1.13). Comandi: schede Telefono, Tastiera, Controller, aggiornate a ogni cambio.
  Chiamate in parità (tre a rotazione su otto, bordo oro nel momento giusto, v1.65) dopo 5,5 s se la boa non è libera. Tattica solo nella sua scheda: in campo piano in uso (tocco
  = scheda) e schemi (v1.17). Highlights a fine tempo e a fine partita, saltabili (v1.59); a fine partita chiude l’azione del migliore in acqua, poi schermata finale con «Pagelle» (v1.67). Menu con statistiche, cambi e tattica a fine tempo e nei time-out, si riparte con Riprendi. Schermata Cambi con vasca e visi, un tasto per tutti i consigli (v1.78).
- Il replay del gol si può saltare dall’esultanza. Il marcatore reagisce al punteggio. Il suo portiere esulta al pareggio o al +1 negli ultimi 30 s del quarto tempo. Sul pareggio negli ultimi 10 s la camera mostra il portiere e la fascia indica chi ha segnato. La regia mostra TV, linea di tiro e porta se dispone di un volo effettivamente registrato. La reazione della panchina chiude la sequenza: sempre nel finale punto a punto, negli altri gol circa una volta su tre, con l’esultanza piena (v1.55).
- Menu: home con logo C «Flusso», Partita veloce, Training center (v1.71, sedici sfide dalla v1.76, in acqua solo chi serve), Mondiali, Europei, Carriera (v1.44, nel club dalla v1.48), Club (v1.46: A1 e Champions), Bacheca (Trofei e Record, v1.69), Comandi, Informazioni (con la versione dalla v1.51); Squadre (v1.52: sezioni Nazionali, Champions League, Serie A1; nazionali e club non si incontrano; v1.58: riquadri di grandezza fissa, ordine alfabetico) → Impostazioni (durata, difficoltà, arbitro, piscina v1.47) → Gioca.
- App: installabile da Android e iPhone (istruzioni in Informazioni), senza service worker né offline; dalla schermata Home la home
  in verticale ha il logo sotto l’orologio (v1.51) e sta nella parte che si vede, `100dvh` (v1.53); tutte le schermate partono sotto la fascia sfocata (v1.56); la radice chiede lo schermo intero e Opzioni → Prova del tocco misura il dito (v1.54);
  icona con il giocatore del gioco nella posa della foto di Ale (v1.79, `public/pwa/`).
### Comandi (`docs/regole/comandi.md`)
- Touch: levetta a sinistra. TIRO toccato = tiro rapido di polso senza finta (carica 0,15 s); tenuto = finte continue nel proprio
  repertorio, potenza piena in 0,9 s, tiro al rilascio; anello oro e PRONTO, nessuna barra né minigioco, nessun tiro automatico.
  PASSA (in difesa CONTRASTA: il terzo tocco ravvicinato è fallo; oro = momento giusto per rubare a fianco, v1.76), PALOMB. solo quando compare, SPRINT a tocchi, CAMBIA al più
  vicino; tasti colorati per funzione; TIRO e SPRINT a 26 px. Con il tiro libero fuori dai 6 m TIRO tenuto non finta: oltre 1,15 s veri
  è controfallo (alza e tira). Tiro al volo (TIRO mentre la palla arriva o subito dopo PASSA, v1.72), PASSA anticipato negli ultimi 0,2 s, colonnello e
  schizzo in controfuga, beduina/sciarpa alla boa di spalle. Rigore arcade (v1.18, anche nella serie;
  `RIGORE_ARCADE`) con il gesto (v1.80, `RIGORE_GESTO`): si tiene il dito e lo si lancia verso l'angolo; in porta si legge il braccio e si lancia il dito da quella parte.
- Tastiera: frecce; Spazio/K tiro; D passa/contrasto; L palombella; S sprint; C cambia; F comando avanzato; Q/W/E chiamate mostrate
  (Q in difesa: emergenza sulla boa); 4 e R/5 blocco; T time-out; B cambio consigliato; P/Esc pausa. Controller con la stessa logica, View = cambio consigliato; Opzioni → Prova dei tasti. Con tastiera o controller via levetta e tasti dell’azione, mai schemi e cambi (v1.70).
### Nuoto, corpo e gesti (`docs/regole/corpo-gesti.md`)
- Stile libero a testa alta, palla spinta davanti alla testa; da fermi corpo inclinato, in nuotata orizzontale con onda; alzata in
  0,25 s; transizioni continue; bicicletta da fermi; corpi e palla non si compenetrano; gambe mai fuori dall'acqua; stanchezza al
  massimo −18% (con palla −7%).
- Tiro 20-25 m/s, frusta 166-189 ms, gomito alto, mancini allo specchio; posa Plask di Ale per tiro standard e tenuta (bacino al
  30%); nel tiro il corpo gira al massimo a 6 rad/s; beduina e sciarpa con la loro linea del tempo; rigore con la palla in acqua
  dietro.
- Tiro fino al costume (v1.79, `TIRO_COSTUME`): da fuori, con spazio e fiato, il bacino sale al pelo dell’acqua; ginocchia e piedi sempre sotto.
- Tiro in avanti (v1.49, `TIRO_AVANTI`): dopo il rilascio spalle e anche non passano il fronte verso il braccio libero, mano dal
  suo lato; dalla v1.77 anche il corpo intero resta verso la porta 0,85 s (`DOPO_TIRO`); tiro al volo a fionda (`TIRO_FIONDA`): dopo la presa la mano arretra con la palla e riparte senza pause.
- Tiro teso di Ale e del computer: si può sfruttare il lato lasciato dal portiere, la ricaduta dopo una finta o sospendere il caricamento prima del rilascio. Il gol sotto braccio si riconosce dove la palla passa effettivamente sotto un tratto del braccio alzato (dalla v1.60 solo dopo una finta a cui il portiere abbocca).
- Passaggio morbido sull'acqua o teso alla mano (`PASSAGGI`), al compagno puntato sullo schermo (boa: cono 11°); presa alla mano.
- Finte: 0,16 + 0,18 + 0,36 s minimi; 2–3 gesti per atleta, nove stili, cinque di Ale
  (larga, a raffica, mista, dietro la testa, solo polso); palmo al cielo dietro la testa, in giù davanti; dopo una finta il gesto
  parte a braccio carico più 0,2 s; il computer finta nella carica del tiro dal perimetro con tempo (`FINTA_CARICA`),
  dopo una finta riuscita tira; finta e poi passa solo il 15% delle volte che scarica (`FINTA_SCARICO`).
- Disegno: raccordi senza scatti (`RACCORDO_VISTA`), pesca della palla, busto protetto, dorso d'attesa, avambracci senza salti,
  lotta al centro viva (`LOTTA_VIVA`).
- Portiere: posto secondo la palla e movimenti in verticale (v1.60, `PORTIERE_FELINO`), mani basse salvo quando abbocca; parte prima o dopo secondo i Riflessi e non arriva sui tiri imparabili (v1.63); contano anche posizione, stanchezza, sorpresa e muro; esce su chi è libero verso la porta (`USCITA_PORTIERE`);
  legge il tiro da posizioni visibili; salta sulla finta dietro la testa; segue la palombella fino alla mano e spiazzato va comunque verso la palla (v1.77); sulla palla vagante esce solo se
  arriva prima dell'attaccante, se no resta per la seconda parata (`RESPINTA`). Nel rigore arcade mani basse; tuffo presto
  = ricade, tardi = non arriva, angolo intuito = due mani.
### Attacco del computer (`docs/regole/attacco.md`)
- Circolazione con 0,4-0,7 s di palla in mano, giro sul perimetro (`GIRO_PALLA`), servizio al centroboa con linea utile anche durante la costruzione, occasioni chiare
  tirate subito, uomo libero servito per primo; tiro di fine azione negli ultimi 4,5 s; finali con urgenza e time-out.
- Ripartenza e controfuga per corsie e posti (`TRANSIZIONE`): schema d'apertura anche con un cambio volante, corsie prese subito,
  senza scambi di lato tra compagni alla stessa altezza. Transizioni di Ale (v1.16): con una superiorità chiara si va in
  porta su tre corsie; senza, prima linea che scatta ai 2 m, palla che la aspetta, fine con tutti ai posti dell'attacco schierato
  (1, 6, 5 ai 2 m; 2 e 4 a 5,5 m; 3 a 7 m), niente tagli prima; partenza al centro di chi marcava la boa e seconda linea a 4,7 m (v1.74, `CONTROFUGA`); lancio lungo, 1 contro 0 fino a 5,4 m; superiorità con schemi che si
  muovono (`UOMO_SCHEMI`) e acqua libera intorno ai posti (v1.77, `UOMO_MOVIMENTO`); entrate; schemi a tappe con incrocio (v1.65: A, B, C, U, T, I, G, V; `TAPPE_SCHEMI`; alla fine posti riordinati, v1.77) e blocco P, uno alla volta, gli
  altri a 3 m da chi ha la palla (`SPAZI`); blocchi con uscita; centroboa di spalle nella lotta; forza nel duello (`LOTTA_FORZA`).
- Parità (v1.20): ala servita solo se tira o serve la boa (`PASSAGGI_SCOPO`); il marcato stretto va al perimetro, un compagno
  gli va incontro (`SBLOCCO`), trattenuto 1,5 s prende fallo; boa fronte porta contrastata
  scarica; contro la M il 3 non tira da fuori (v1.61); sotto porta si tira (`SOTTO_PORTA`); sostituto servito da 8,5 m. 6v4: tiro dai 2,5 s. v1.34: sul tiro i due più
  vicini vanno sulla respinta, presa in volo anche dall'attacco, seconda conclusione subito, tap-in entro 2,2 m (`RESPINTA`).
### Difesa (`docs/regole/difesa.md`)
- Consegne a coppie e un solo aiuto di squadra (`difesa-coordinata.js`), mai sul giocatore comandato da Ale; marcature da `MARK`;
  pressing (marcatore della boa davanti, v1.73), zone 1-4 (v1.75, `ZONA_MISTA`); M con i cinque compiti di Ale (v1.61, `ZONA_EMME`), 2 e 4 marcati sulla linea del passaggio, scarico a catena, marcatore proprio dietro la boa (v1.62); chi è fuori posto nuota fra l'uomo e la porta
  (`POSIZIONE_DIFESA`); cambio volante avversario coperto; muro con il braccio dalla parte del palo coperto. Centroboa davanti:
  tasto a comparsa per Zona a M o Rientro (scelta nella scheda Tattica) fino al cambio di palla (`emergenza-boa.js`).
  Falso centro: scambio o aiuto (`FALSO_CENTRO`); uno in meno: raccolti in circa 5,6 m (v1.75); due in meno: quadrato o triangolo. v1.30: su chi porta palla verso la porta si
  taglia la diagonale (`MARCATURA`); raddoppia solo chi marca l'uomo meno pericoloso. v1.76: palla rubata nuotando a fianco (`FIANCO`).
### Regolamento (`docs/regole/regolamento.md`, `docs/regole/portiere-parita.md`)
- World Aquatics 18/2/2026: campo 25 m, porta 3 × 0,90 m, linee 2, 5 e 6 m; possesso 28 s (18 dopo espulsione, angolo, rigore);
  espulsione 18 s, terzo fallo grave fuori; cambi volanti solo in transizione, con la riserva in acqua dietro la linea di porta e il cinque
  fuori dall’acqua fra la linea di porta e la metà vasca secondo l’azione (v1.50); rigore dai 5 m; tiro libero;
  time-out 2 a squadra con palla al portiere a metà campo. Dopo l'espulsione tiro libero anche a chi riceve il passaggio in volo:
  dentro i 6 m niente tiro diretto; fuori alza e tira in un solo movimento (`ALZA_TIRA`), se si ferma è controfallo. Al fischio chi fa fallo arretra in dorso; sul fallo in attacco la palla la raccoglie il difensore più vicino e la passa a chi l’ha subito o al portiere; alla laterale chi batte è già sul punto (o il portiere dietro) e la palla arriva dalla panchina (v1.50); interferenza solo se
  ostacola; fallo tattico in ripartenza = espulsione anche per chi gioca (v1.74); arbitro in `taratura.js`. Superiorità contata sugli effettivi.
### Grafica (`docs/regole/grafica.md`)
- Un solo modello di pallanuotista colorato per squadra (bianca la squadra di Ale, blu scuro il computer, portieri rossi), viso
  con i denti (v1.04), aspetto dal database; acqua unica; arena in una mesh; pubblico 3D (massimo 130) e arbitro dal pacchetto di
  Ale; dintorni anonimi, dieci esultanze del marcatore, due del portiere e 14 corpi completi. Le tre aggiunte nella v1.36 sono due tocchi sul petto, l’ascolto della tribuna e il richiamo dei compagni. Nello schiaffo rivisto i palmi colpiscono l’acqua uno dopo l’altro. La mimica segue i tempi di ogni esultanza. v1.31: spalti illuminati, reazioni per settore, ombre
  degli atleti sulle piastrelle e caustiche dalle increspature. v1.33: Opzioni → Qualità grafica, Automatica iniziale oppure Fluida,
  Bilanciata, Alta. In Automatica acqua e tribune cambiano a gioco fermo. Su touch i riflessi si calcolano nel materiale dell’acqua.
- Impianti v1.47 (`IMPIANTI`, `GRAFICA_IMPIANTI`): sul mare, di sera, palazzetto, grande arena, stadio del nuoto, piscina storica; tipi
  senza nomi di città. Vasca, arena, pubblico e acqua restano; cambiano dintorni (un oggetto, stesso materiale), luci, luce riflessa,
  foschia, cielo nell’acqua, seggiolini e cartelloni. Si monta alla partenza; «Sul mare» è identico a prima. Da fuori le sale si aprono.
### Telecronaca (`docs/regole/telecronaca.md`)
- Algieba/Orus: archivio2.300frasi+477nomi conservato; nessuna nuova produzione v124. Curazione separata per ID: qualità editoriale distinta da numero di registrazioni. Opzioni/flag invariati, nessuna AI in partita.
- Regia v124: esiti chiari, passaggi/nomi con cadenza comune, nomi globali12s; urgenze fuori dal callback fisico, clip breve pronta per il tiro; analisi utile e nuova nella stessa catena entro il replay. Fatti/ID/RNG privato invariati.
- Effetti (v1.66): solo registrazioni libere in `public/audio/effetti`, nessun suono costruito; fischi e tromba non si abbassano sotto le voci. Finale in bilico (v1.68): tifo a ondate e frasi `late_game` per prime.
- IndexedDB128MiB, RAM12/24MiB; rete solo prepare, warm locale. DurateMP3 dai frame senzaInfo/Xing, SHA/byte rigorosi. [Audit](docs/telecronaca/audit-regia-v124.md); qualità acustica e iPhone da validare con Ale.
### Squadre e tornei (`docs/regole/squadre.md`)
- 24 nazionali con i giocatori veri del database di Ale (`npm run rose-db`); statistiche 40-99 che contano (`STAT_PARTITA`,
  `MIRA`); 14 in partita scelti per ruolo; valutazione della squadra dai 14; Mondiali ed Europei con campagna salvata; carriera
  del giocatore (v1.44, `CARRIERA`; nel club dalla v1.48): atleta con club di A1 e nazionale, stagione con A1, Champions se qualificato e
  Europei/Mondiali/Olimpiadi secondo l’anno, gare giocate da titolare o simulate, voto, esperienza (500 a livello), obiettivi, bacheca.
- Club (v1.46): 28 club di A1 e Champions 2026-27 con rose da Wikipedia, statistiche del database per i nazionali e stimate per gli
  altri, forza dalla valutazione dei 14; A1 andata e ritorno (3/2/1/0) e play-off scudetto a serie; Champions gironi, quarti a gironi,
  Final Four. `squadre` resta solo nazionali; `squadra()` e `tutti()` valgono anche per i club.
- Piscine (v1.47, `impiantoPartita`): in A1 e nei gironi di Champions la piscina della squadra di casa (`IMPIANTO_CLUB`), Final Four ed
  Europei nella grande arena, Mondiali e Olimpiadi nello stadio del nuoto; la carriera (v1.48) usa la competizione della gara.

## Stato e prossimi passi
Lista unica: `docs/proposte/lista-completa.md`. Finte e pozzetto v1.29. Restano I/J. Ale prova il Backbone.
