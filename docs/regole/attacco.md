# Regole in vigore: attacco del computer

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## Attacco del computer
- Contro la zona a M (v1.61, Ale: «chi attacca la zona M non dovrebbe mai tirare con il 3 perché se sbaglia prende quasi sicuramente
  contropiede»; `treNonTira` in `zona-emme.js`, `ZONA_EMME`): il computer che ha la palla al 3 da oltre 5,5 m non tira, nemmeno dopo
  una finta. La dà al 2, al 4 o a chi è libero; negli ultimi 7 s dell'azione la palla non gli torna. Se l'azione finisce e non c'è
  nessuno, la appoggia nell'angolo. Può tirare solo se il tempo di gioco finisce prima dell'azione (niente contropiede da subire), con
  l'uomo in più o in ripartenza. Dalla v1.62 non tira nemmeno quando è bloccato senza passaggi («sblocco») o con il tiro libero da fuori:
  con le due linee chiuse serve le ali. Il giocatore comandato da Ale tira quando vuole. Come si attacca la M: doppio centroboa, [sotto](#leggere-la-difesa-v183-litvak).
- Attacco in parità con uno scopo v1.20 (Ale, 10/12: «rimangono con la palla in mano per 5 o 10 secondi senza passarla, soprattutto
  1 e 5. Oppure se la passano tra 1 e 2 o 4 e 5, senza provocare nessuna reazione sulla difesa»; «passaggi a giocatori che sono appena
  entrati dal cambio con dei retro passaggi di metri»; «ricevono sotto porta e non tirano e la rimandano al compagno indietro»). Ad
  attacco schierato, nella scelta del computer (`costoScopo` in `tiri.js`, `PASSAGGI_SCOPO`): l'ala (1 e 5) che non può tirare (libera
  di 1,8 m, angolo almeno 0,4) né servire il centroboa che chi passa non può servire, quando l'azione è pronta per la palla al centro
  (vantaggio di `CENTRO_ATTESA` almeno 0,5), costa 3,5 punti, anche se chi passa è contrastato; chi è oltre 8,5 m dalla porta costa
  0,9 punti per metro, tranne che per chi esce da un contrasto; non valgono per centroboa, uomo libero davanti, taglio pronto e
  transizione. Se il passaggio scelto resta un vicolo cieco (contro il pressing a uomo è spesso l'unica linea libera), chi ha la palla
  la tiene fino a 2,8 s: si sposta, chiama il compagno o si prende il fallo (`passaggioVicolo`, `aspettaVicolo`). Sostituto del
  cambio volante: riceve solo a 8,5 m dalla porta, anche nei passaggi degli schemi (`sostitutoLontano`).
  Portatore bloccato (`SBLOCCO`, `sbloccaPortatore` in `ia.js`): dopo 1,2 s senza passaggi nuota verso il perimetro (mai dentro i
  2,3 m) e chiama il compagno più vicino, che gli va incontro a 2,8 m (`appoggioChiesto`); dopo 2,8 s tira se è entro 8 m, libero e
  con la linea, altrimenti passa con rischio fino a 0,42 (dalla v1.74 anche chi si è
  battuto da solo il tiro libero, che non può tirare: prima restava chiuso fino a 7,6 s); l'attesa degli schemi automatici (P, entrata) dura al massimo 2,2 s.
  Trattenuto (contrastato di continuo, difensore entro 1,35 m) per 1,5 s: lascia la palla e si prende il fallo (`cercaFallo`, non
  in controfuga, in superiorità né negli ultimi 4,5 s dell'azione, dove decide il tiro di fine azione). Centroboa fronte porta contrastato: scarica dopo 0,7 s (`boaFrontePorta`, `boaHold`). Sotto
  porta (`SOTTO_PORTA`, `sottoPorta`): chi non è il centroboa e riceve entro 5 m con angolo almeno 0,45 e una linea libera verso un
  palo tira dopo 0,2 s, anche con il marcatore vicino, prima degli schemi; non se è contrastato, con il tiro libero dentro i 6 m, in
  superiorità o nell'1 contro 0. Prova `npm run attacco-parita`, sonda `strumenti/sonda-decisioni-attacco.mjs`.
  v1.77: chi contrasta di continuo anche se fra un tocco e l’altro resta un attimo di vuoto non azzera più il conto (`CONTRASTO.respiro` 0,25 s in `regole.js`): un’ala chiusa teneva la palla fino a 6,5 s, ora si prende il fallo dopo 1,5.
- Sulla respinta e tap-in v1.34 (Ale, 18/12: «Portiere: seconda parata e uscite. Tiri nuovi: tap-in»; `RESPINTA`, `vaSullaRespinta`
  e `sullaRespinta` in `ia.js`, presa in volo in `fisica.js`, `o.tapIn` in `doShoot`). Sul tiro i due attaccanti più vicini alla porta
  entro 4,5 m (non chi tira, non il giocatore di Ale) vanno davanti alla porta a 1,6 m dalla linea, dal loro lato, finché la palla
  resta vagante (al massimo 2,5 s). La respinta in volo (portiere, legni, muro) la prende chi le passa a portata di mano, di tutte e
  due le squadre (prima solo la difesa); l'attaccante non ferma la palla che sta entrando in porta. Chi riprende la respinta entro
  4,5 m con una linea verso un palo tira subito (dopo 0,1 s, entro 0,8 s), anche il centroboa e anche marcato; entro 2,2 m è un
  tap-in: tocco di polso in 0,04 s verso il lato lontano dal portiere, senza forza (10-12 m/s), senza quadrella né rimbalzo. Il tiro
  al volo entro 2,2 m e fronte alla porta (anche il giocatore di Ale con TIRO toccato o tenuto mentre la respinta o il passaggio arrivano) è un tap-in. Di schiena resta possibile la conclusione dalla spalla libera.
  Prova `npm run sotto-porta`, sonda `strumenti/sonda-respinte.mjs`.
- Giro prima del tiro v1.06 (Ale: «il giocatore che tira vicino alla porta ha ancora quel movimento di rotazione prima di tirare e
  questa cosa non va bene»; `GIRO_TIRO`, `GIRO_BACINO_VISTA`): il tiro diretto sopra la spalla raggiunge la posa
  caricata come la tenuta di TIRO, senza ripercorrere nella carica il prefisso registrato; la posa registrata entra in tutta la carica
  (0,10-0,30 s). Con palla protetta bacino e gambe seguono il 40% del giro delle spalle. Nel rigore vale la raccolta dedicata descritta nelle regole del corpo. Nel tiro
  (gesto o carica di TIRO) il corpo si gira al massimo a 6 rad/s e la carica dura quanto serve al giro oltre 0,5 rad (mezzo giro circa
  0,44 s); passaggi, finte, beduina e sciarpa come prima. Prova `npm run rotazione-tiro`, sonda `strumenti/sonda-rotazione-tiro.mjs`.
- v0.94 (Ale: ritorni1–2/3–4 senza sbocco, sovrapposizioni negli schemi, finali senza urgenza): memoria dei lanci reali nella stessa azione, penalità dei ritorni senza progresso; scarico sotto pressione, compagno avanzato e occasione vera conservati. La penalità non cambia la scelta umana assistita né la superiorità. Le scelte CPU escludono linee chiuse/rischio≥0,3; `aiPass` rivaluta anche al rilascio, prima di servire chi nel frattempo è partito in taglio, è coperto o è stato sostituito. `doPass` umano resta intenzionale, anche rischioso.
- Blocchi v0.94: punto fermo, passaggio laterale del tagliante e uscita distinta del bloccante; uscita mantenuta dopo la ricezione del compagno. Nessuno stun assegnato al difensore. Contatto con distanza/separazione fisiche e `contactT`, fallo solo con avanzamento addosso; la difesa può aggirare/consegnare. Coperture e fallback dai posti occupati. Boa e ala liberano corridoi distinti, A/B/C leggono lo sbocco anche dopo scarico. Non garantire ricezioni/tiri/gol. v1.16: il bloccante che esce legge la finestra quando la palla gli arriva; se era aperta tira appena l'ha in mano. v1.19: se il tagliante riceve prima che il blocco sia fatto, il bloccante rilegge l'uscita in quel momento (`scegliUscitaBlocco`) invece di andare verso il punto scelto all'avvio, che era dalla parte del taglio.
- Tempo v0.94: minimo fra possesso e periodo, anche prima di avviare/attendere schemi o finte. Un ultimo servizio deve lasciare tempo per volo reale (morbido alla boa marcata conservato), presa e tiro. Nel quarto periodo, entro120s e scarto massimo2, pari cerca prima un’occasione; sotto1/2 distribuisce il tempo fra i gol ancora necessari e i possessi avversari. Budget fissato al recupero, non consumato due volte; chi è avanti gestisce il tempo. Nessun aumento a velocità/potenza/mira. Timeout negli ultimi120s con scarto±2 per preparare il viaggio, anche dal portiere; uno per possesso e ultimo conservato per60s salvo recupero di2reti. La squadra umana conserva la scelta manuale. In difesa pari/sotto aumenta l’iniziativa del solo marcatore già a contatto, senza avvicinare tutti alla palla né aumentare falli da dietro/palla alta. Rischi regolamentari reali, 7contro6 conservato.
- Circolazione: palla in mano 0,4-0,7 s sul perimetro (`CIRCOLAZIONE`); giro di palla
  prima del centro nell'attacco schierato del computer (v1.41, `GIRO_PALLA`, sezione in fondo); costruzione di 18 s prima di cercare il tiro da libero,
  anche nella ripartenza alla pari (il tiro subito dopo la ricezione è sicuro solo nella controfuga con l'uomo in più); palla al
  centroboa nei duelli marginali dopo la costruzione (vantaggio che cresce dai 3 ai 9 s, `CENTRO_ATTESA`, più un vantaggio per l'ingresso classico con il marcatore dietro o al fianco, v0.81); una boa chiaramente libera con corridoio sicuro può essere servita subito (`SERVIZIO_BOA`); tiro subito dopo una ricezione libera
  deciso una volta (circa 1 su 3 in parità); le occasioni chiare (ricezione entro 5 m, di fronte alla porta, nessuno entro 2 m, linea
  libera) si tirano sempre, a qualunque secondo, anche in superiorità (v0.81, Ale; `OCCASIONE_CHIARA`); pazienza fino a fine azione
  (tiro di fine azione negli ultimi 4,5 s, `FINE_AZIONE`).
- Occasioni e uomo libero v0.91 (Ale: «palesi occasioni da gol e passano la palla a un compagno e ricominciano l'azione»; «passano la
  palla dall'altra rispetto all'uomo libero»; `OCCASIONE_PALESE`): libero entro 5 m (apertura 0,7, nessun difensore entro 2,2 m,
  traiettoria libera, portiere avversario non entro 1,6 m) tira dopo 0,15 s in qualunque momento, non con l'uomo in più (lì il tiro lo
  prepara lo schema); il compagno così
  libero è la prima scelta del passaggio; libero tra 5 e 6,5 m (apertura 0,55, 2 m) non passa indietro né scarica per far partire uno
  schema: passaggio solo a un compagno più avanti e libero, altrimenti finta e tiro. Un «libero» a 6,5 m tirato subito prendeva anche i
  tiri dal perimetro contro la zona (29 in gol su 100, tiri da 41 a 50 a squadra): scartato. Prova `npm run attacco`.
- Chi porta palla in ripartenza (v1.60, `contropiedePortatore`): oltre i 12 m aggira il difensore dal lato senza compagni e, se ne ha uno davanti, resta dalla parte in cui già si trova. Prima poteva scegliere il lato occupato e nuotargli addosso.
- Controfuga con più attaccanti che difensori vicino alla porta v0.91 (`VANTAGGIO`, `vantaggioAttacco`): nei primi 10 s si punta la porta
  fino a 4,6 m, senza difensori davanti si tira lì (prima se un difensore raggiunge da dietro), la palla va solo avanti al compagno libero
  più vicino alla porta quando il difensore viene addosso; niente costruzione dei 18 s. Lancio lungo (seconda apertura del manuale FIN,
  `TRANSIZIONE.lungo`): portiere e chi porta palla in controfuga lanciano al compagno almeno 6 m più avanti, senza difensori davanti e
  libero di 2,5 m, entro 17 m. v1.11 (prova `npm run attacco`): senza nessuno davanti la scelta generica del tiro (e la sua finta) non
  parte prima di 4,6 m, nel 1 contro 0 della controfuga prima di 5,4 m (`VANTAGGIO.unoZero`), salvo un difensore che raggiunge da
  dietro entro 1,6 m; prima poteva partire per caso da 6-8 m.
- Centroboa del computer nella lotta (`CENTRO_PALLA`). Dopo il controllo rilegge la posizione del marcatore e il corridoio dalla spalla verso i pali. Di schiena sceglie beduina o sciarpa dal lato disponibile. Se il marcatore chiude il varco può provare una girata sulla spalla libera. Dopo 1,8 s un tiro ancora aperto ha precedenza. Se la girata è impraticabile e il tiro coperto può scaricare a un compagno servibile. La pressione attiva e il divieto di tiro dopo l'autobattuta conservano le proprie regole. Girato di fronte, ancora a contatto, aspetta 0,45 s per alzarsi; già libero tira subito.
- Forza nel duello al centro (v1.19, consegna punto 04: «forza, tecnica ed equilibrio nelle fasi del duello»; `LOTTA_FORZA`,
  `forzaDuello` in `lotta.js`): spinta di ciascuno da Forza, peso (85-115 kg), equilibrio (`elevazione`: Forza, Resistenza,
  stanchezza) e specialità (centroboa e difensore centrale veri); il vantaggio va da −1 a 1 e moltiplica espulsioni guadagnate e falli
  in attacco (con e senza palla), palle rubate e girata. Nel contatto il più forte cede meno posizione e frena l'altro (il marcatore
  aggira più piano un centroboa forte). In partita conta la differenza dal duello solito (`solito` 0,34: il centroboa è quasi sempre
  più forte del suo marcatore), così le medie restano tarate. Vale per le due squadre e per il centroboa comandato da Ale. Stime
  senza fonte numerica.
- Rischio del passaggio (v1.19, consegna punto 09; `passLaneRisk`, `occasioneBoa`): il corridoio si legge al tempo di volo del
  passaggio che partirebbe davvero (`tempoVoloPassaggio`), non più con una sola velocità di circa 10,9 m/s.
- Schemi in parità v1.28 e v1.65 (Ale: «vanno messi a disposizione a rotazione», «3 alla volta, di quelli che si possono chiamare in
  quel momento», «anche il computer»; 22/12: «ci sono ancora pochi schemi a uomini pari … se uno schema viene chiamato nel momento
  giusto e si passa veramente la palla al giocatore smarcato, le probabilità di fare gol aumentano»; `SCHEMI_PARITA`, `TAPPE_SCHEMI`,
  `schemi-tappe.js`). Dalla v1.65 chi si muove nuota a tappe e si libera perché incrocia un compagno o cambia direzione: i due marcatori
  si intralciano davvero, nessun difensore viene rallentato e nessun gol è deciso prima. Con il passaggio d'apertura: **A** taglio 3 → 5
  e **B** taglio 3 → 1 (l'altra ala incrocia chi taglia e sale al centro; B ora si può chiamare sempre, prima quasi mai), **C** entrata
  della 2 (attraversa l'area e si scambia con l'ala lontana). Subito al tocco: **U** uscita del centro (il centroboa esce dalla parte
  dell'ala lontana, che gli passa sotto ed entra al centro), **T** incrocio delle ali, **I** incrocio 1-2 (ala ed esterno lontani dalla
  palla), **G** giostra (ala della palla al centro, centroboa al palo lontano, l'altra ala sale), **V** taglia e torna (solo contro zona e M); dalla v1.83 **W** doppio centroboa (solo contro la M).
  Chi ha la palla la tiene; PASSA senza levetta serve chi si è liberato (`destinatarioEntrata`, `sbocchi`), dopo l'incrocio e non prima.
  Il centroboa che esce è un'esca: finché non arriva non si serve (`uscitaInCorso`). Alla fine ognuno torna al suo posto. Il blocco P
  resta sul quarto tasto, fuori dai tre bottoni: libera un uomo una volta su venti. Dalla v1.87 in **T** i due passano a 3,8 m, uno al centro e uno largo:
  a 2,4 m, con lo scatto più lento, il secondo restava fermo contro il centroboa e il suo marcatore.
- Giro largo (v2.72, Ale: «nelle entrate gli uomini tra di loro si scontrano e si crea un ammasso di corpi»; `giro-largo.js`, `GIRO_LARGO`,
  prova `npm run difesa-chiara`): in uno schema chi troverebbe il centroboa e il suo marcatore sulla strada passa ad almeno 1,7 m da loro, dalla
  parte lontana dalla porta. L’incrocio delle ali (**T**) resta com’era. Provato e scartato: spostare chi non c’entra (più ammassi); in **C** tenere il centroboa in mezzo, che riduceva gli
  ammassi ma chiudeva il passaggio a chi entra; aprire a 4 m l’ala che sale, che non veniva più servita.
- Il momento giusto (v1.65, `momentoGiusto` in `chiamate-attacco.js`): bordo oro sul bottone quando la palla è dove lo schema rende (a un
  esterno per U, T, I e G; in mano alla 3 per A e B, alla 2 per C; contro la M per V e W, e T con la palla al centro; contro le zone I, U e G, con la zona 2 e la palla al 2 solo I e T, v1.83) e
  la difesa non l'ha appena visto. Poi anello oro sul compagno liberato e «passa ora» nella scheda dello schema (`liberatoDalloSchema`).
- La difesa legge gli schemi (v1.65, contro la monotonia; `LETTURA_SCHEMI`, `difesaLegge`): alla partenza può riconoscere lo schema, più
  facilmente se i marcatori hanno una buona Difesa e se lo stesso schema è fra gli ultimi tre visti. Allora dopo 0,5 s i marcatori vanno
  dove il loro uomo riceverà (`posizioneLetta`). Vale per tutte e due le squadre; per il computer che difende conta anche la difficoltà.
- Computer: contro il pressing il primo schema di ogni possesso segue il giro solito (A, B, C o blocco) → U → T → I → G
  (`schemaInRotazione`), con la palla a un esterno; se quello di turno non si può fare parte il solito. L'uscita del centro la fa solo con
  il suo centroboa anticipato (marcatore entro 1,8 m dalla parte della palla, `SCHEMI_PARITA.anticipo`).
- Il taglio che non riesce finisce (v1.65, `scaricoSottoPressione` in `ia.js`): se chi ha la palla è bloccato da 2,8 s e il marcatore ha
  fermato chi taglia, chi tagliava si ferma e riceve. Prima la palla poteva restare in mano all'ala fino a 5,8 s (prova `attacco-parita`).
- Quanto rendono: `strumenti/sonda-schemi-giocatore.mjs` (un giocatore modello chiama, aspetta 0,35 s, serve chi si libera e tira con i
  comandi veri; `--letta=0|1`). Prove `npm run schemi-tappe` e `npm run schemi-parita`.
- Ordine e spazi v1.30 (Ale 18/12: «dobbiamo trovare una soluzione definitiva alle ammucchiate ... nelle partite di pallanuoto c'è
  ordine ... se non c'è spazio per muoversi non c'è azione»; «i blocchi ... di solito non vengono fatti insieme»; «i 3 metri vanno
  bene»; `SPAZI`, `spaziaAttacco` in `ia.js`, prova `npm run difesa-spazi`). In parità, ad attacco schierato (non in ripartenza), chi
  non fa lo schema in corso resta ad almeno 3 m da chi ha la palla: il suo punto d'arrivo si allontana dal portatore e, se non basta,
  si prende il punto libero più vicino (mai nell'area); se deve spostarsi di più di mezzo metro nuota deciso. Possono avvicinarsi chi
  riceve, chi taglia o blocca, chi fa lo schema (`inSchema` in `entrate.js`), chi va in appoggio chiesto, il centroboa (che resta al
  suo posto) e tutti quando la palla ce l'ha il centroboa o un compagno pressato (serve l'appoggio vicino). Solo dal portatore: con i
  3 m anche fra tutti i compagni la palla al centro spariva (prova `attacco-parita`: 3-4 passaggi al centro su 65-85, prima 10 su 69). Uno schema alla volta: già prima un solo taglio con il suo blocco e nessuno
  schema nuovo durante un'entrata; ora il computer non parte con taglio e blocco nemmeno mentre il centro sta ruotando (falso centro).
  Il giocatore comandato da Ale non viene mai spostato.
- Chiamate manuali v0.94 (movimenti di A, B e C dalla v1.65 qui sopra): A3→2→5, B3→4→1, C2al palo, P blocco e uscita, una per possesso. P prepara prima il bloccante (entro3,2s e6m), l’entrante aspetta e parte soltanto all’arrivo; poi tagliante e uscita sono due sbocchi distinti. La CPU usa P anche dal lato non adatto a iniziare A/C o dopo un primo taglio coperto, senza ripetere P o superare2tentativi; il secondo schema dovuto non viene respinto dalla vecchia pausa12s al rilascio. Il taglio parte al rilascio reale dell’appoggio; perdita/espulsione/scadenza annullano. Nessun cambio dello schema persistente o controllo forzato. PASSA neutro cerca appoggio chiamato, tagliante pronto, poi scelta assistita; una direzione manuale conserva la precedenza. Portiere, aiuti, linea2m e rischio reale restano nel servizio alla boa.
- La squadra sale per corsie, scaglionata per ruolo: nessuno va tutto sulla palla (richiesta di Ale).
- Rientro sul tiro v0.96: in parità anticipano il ritorno punto e mezzi secondo il posto attualmente occupato (`postoAttacco`), anche dopo scambi e tagli. In superiorità resta l'indice `p.i` usato dallo schema dell'uomo in più. Il tiratore e il portiere restano esclusi; velocità, mete e altri comportamenti conservati.
- Recupero dopo slancio manuale: se il contrasto cambia possessore, si rilegge il comando umano invece di continuare verso il vecchio portatore; niente sfondamento causato da quel bersaglio ormai superato, nessuna immunità generale ai falli.
- Portiere del computer con la palla e un avversario addosso (v2.64, settimo video del portiere; `NUOTA_PASSA`, `portiere-scappa.js`): prima prova le aperture di sempre; se
  dopo 0,35 s non c’è nessuno da servire e un avversario è entro 2,2 m, nuota 2,8 m verso il punto con più acqua attorno (fra 0,8 e 5 m dalla sua linea, entro 6 m dal centro),
  torna dritto e passa. Una volta sola per ogni palla, mai negli ultimi 6 s dell’azione né nelle sfide. Prova `npm run nuota-passa`.
- Ripartenza dopo ogni recupero: partono tutti subito verso i posti, ma scatta solo chi può guadagnare un vantaggio (non è dietro
  al difensore più vicino o non ha nessuno entro 3 m; dalla v1.16 scattano anche la prima linea e il rimorchio, vedi sotto); in rientro scatta solo chi ha il suo uomo più vicino alla porta (`SCATTI`,
  scelta di Ale v0.67); nelle transizioni niente scatto automatico da lontano; aperture del portiere («base» e «apertura2»; v0.90:
  nessun posto a meno di 4 m dalla propria linea di porta, `CONTRO.dietroPortiere`: prima il 3 dell'«apertura del 2» entrava in porta);
  controfuga organizzata in corsie. Transizione ordinata v0.91 (Ale: «in transizione i giocatori si ammassano, ma nelle partite avviene
  tutto in modo ordinato perché gli uomini sanno dove devono andare»; `TRANSIZIONE`, `assegnaPostiRipartenza`, `corsiaViaggio`): al
  recupero i cinque posti del perimetro vanno a chi è già dalla parte giusta (corsia e linea: i più avanti in prima linea, il più
  indietro fa il punto, appoggio centrale del manuale FIN; mancino a destra), il centro resta al centroboa, e i posti restano
  nell'attacco schierato (`entrate.js` `occupaPosti`); le aperture del portiere usano il posto occupato. In viaggio ali a 6 m e mezzi a
  3 m dal centro, il punto 3 m dietro il centroboa (2 m di lato se gli è alla pari), compagni a 2,4 m in transizione (fuori 1,6 m); chi
  porta palla lontano dalla porta resta nella sua corsia e aggira il difensore davanti da 2,6 m. Nessun appoggio vicino a chi porta palla
  (decisione v0.58). Sonda: coppie di compagni sotto i 2 m 0,99 → 0,54 per istante. v1.11 (prova `npm run attacco`): oltre 12 m dalla
  porta chi porta palla resta ad almeno 2,4 m di lato dal compagno che gli nuota davanti entro 6 m (`contropiedePortatore`), e chi gli
  sta davanti nella sua corsia entro 3,5 m scatta per lasciargli spazio, anche senza vantaggio sul difensore (`scattoUtile`).
- Partenza al centro v1.74 (manuale FIN, capitolo sulla controfuga; `CONTROFUGA` in `taratura.js`, prova `npm run manuale-controfuga`, sonda
  `strumenti/sonda-controfuga.mjs`): al recupero, se chi marcava il centroboa avversario è già davanti a lui di almeno 0,3 m verso la
  porta da attaccare, prende il posto del 3, passa davanti agli altri nel corridoio centrale e scatta (`marcatoreCheApre`,
  `varcoCentrale`). Finché il centroboa resta dietro (0,4 m) è superiorità (`apreAlCentro`), dovunque sia la palla. Il portiere apre di
  lato, al più libero che si è allargato (`primaApertura`). Chi parte al centro nuota senza palla: la riceve a 8,5 m dalla porta, o prima
  solo se il centroboa si è staccato di 1,6 m (`aperturaNonPronta`, `serviApertura`), perché con la palla si nuota più piano. Con la
  superiorità 2, 3 e 4 fanno la seconda linea a 4,7 m, 1, 6 e 5 restano la prima. La prima linea non si ferma dietro al difensore: gli
  passa a fianco dalla parte del suo posto; se lui rientra più veloce di 1,5 m/s gli nuota dietro. Chi porta palla con il difensore solo
  alle spalle va avanti, non la ridà indietro (`soloInseguito`). Sul tiro di una ripartenza rientrano tutti tranne chi ha tirato e i due
  sulla respinta. Le transizioni di Ale (v1.16) restano.
- Ripartenza sugli schemi di apertura v1.14 (spunto K, Ale 8/12: «in ripartenza i giocatori dovrebbero seguire gli schemi di apertura e
  dovrebbero essere meno di intralcio tra di loro»; sonda `strumenti/sonda-ripartenza-partite.mjs`, disegni dall'alto
  `strumenti/traccia-ripartenze.mjs`, prova `npm run attacco`): lo schema d'apertura resta anche con un cambio volante in corso (chi esce
  va alla zona dei cambi, gli altri restano ai loro posti; chi entra prende il posto di chi è uscito). Prima bastava un compagno in
  uscita, un istante su cinque delle ripartenze perché il computer cambia proprio all'inizio dell'attacco, e tutta la squadra ripassava
  ai posti per vicinanza: il centroboa finiva sull'ala e l'ala al centro, incrociandosi. I posti per vicinanza restano solo con un
  espulso. In viaggio si punta un punto della propria corsia 4 m più avanti (`TRANSIZIONE.anticipo`), non il posto lontano 15-20 m:
  ali larghe e mezzi all'interno subito, prima la corsia si raggiungeva solo all'arrivo e ala e mezzo dello stesso lato nuotavano
  appaiati. Al recupero due compagni alla stessa altezza (entro 3 m) non ricevono posti dall'altra parte l'uno dell'altro
  (`TRANSIZIONE.incrocio`). Sonda, 8 partite prima e dopo: compagni sotto i 2 m 0,40 → 0,29 per istante, vicini a chi porta palla
  0,09 → 0,06, davanti a lui nella sua corsia 0,13 → 0,08, incroci 0,33 → 0,31. Controfuga 3 contro 2 vicino alla porta: la palla va
  all'uomo libero e si tira (prova).
- Transizioni come le vuole Ale (v1.16, Ale 9/12: «se c'è una superiorità portare avanti in modo ordinato la superiorità con
  l'obiettivo di andare in porta e segnare; se non c'è una superiorità chiara si fanno le aperture seguendo gli schemi della
  transizione. Alla fine della transizione tutti i giocatori devono essere nella loro posizione: 1, 6 e 5 ai 2 metri, 2 e 4 a 3/3,5
  metri e 3 tra i 4 e i 5 metri», misurati oltre la linea dei 2 m; `TRANSIZIONE` in `taratura.js`, `contropiede`,
  `contropiedeTarget`, `contropiedePortatore`, `superioritaRipartenza` in `ia.js`; prova `npm run attacco`, scene 6c e 6d):
  - posti dell'attacco schierato: ali a 1,7 m, centroboa a 2,6 m, mezzi a 5,5 m (prima 5,8), punto a 7 m (prima 7,5), anche come
    arrivo della transizione (prima il punto aveva un posto suo più indietro);
  - superiorità chiara: attaccanti alla palla o più avanti (fino a 0,5 m dietro) contro difensori che possono ancora rientrare (fino a
    1,5 m dietro la palla), per almeno un istante nell'ultimo secondo; dentro i 7 m resta quella decisa prima. Con la superiorità
    la prima linea va in porta su tre corsie (ali a 4 m dal centro, centroboa al centro), chi porta palla scatta e la transizione
    finisce come prima, con la palla ai 5,5 m;
  - senza superiorità: la prima linea (1, 6, 5) scatta fino ai 2 metri finché ha energia (oltre 0,35) e non ha il difensore addosso
    davanti nella sua corsia (entro 1,6 m: lo spingerebbe senza superarlo); chi resta più di 3 m dietro la palla (il «rimorchio»,
    di solito il punto) scatta anche lui. Chi porta palla non scatta e non va oltre 4,5 m dietro un compagno della prima linea non
    ancora arrivato, salvo un difensore entro 2 m da lui; da mezzo o da punto si ferma al suo posto, dalla prima linea non torna
    indietro e scarica al compagno del perimetro più libero già al suo posto, ma non se è libero davanti alla porta (lì vale
    l'occasione chiara: con lo scarico anche da libero i gol delle transizioni in parità scendevano dal 18 al 12%). Niente tagli, blocchi o entrate del computer finché la
    transizione è in corso; la transizione finisce quando tutti sono entro 1 m dal loro posto, dopo 12 s o con la palla a 2 m dalla
    porta (prima finiva con la palla ai 5,5 m, dove ora stanno i mezzi).
  - Supera la scelta v0.67 per la prima linea e il rimorchio (prima scattava solo chi guadagnava un vantaggio sul difensore e la prima
    linea arrivava ai 2 metri insieme alla palla). Misure nel rapporto della v1.16.
- Uomo in più v1.77 (David Hart, «Power up your power play», mandato da Ale; `uomo-in-piu-movimento.js`, `UOMO_MOVIMENTO`, prova `npm run
  attacco-v177`, misura `strumenti/sonda-uomo-in-piu.mjs`): intorno ai posti dello schema, chi riceve avanza subito in verticale dove vede più porta e
  passa quando un difensore gli esce incontro (al massimo dopo 1,2 s); gli altri cinque cercano acqua libera insieme, ogni 0,25 s, dove il
  passaggio arriva; la palla va a chi può tirare meglio, anche ai due ai pali, che concludono appena la prendono. Nessuno senza palla davanti alla
  porta entro i 2 metri (regole 2026). I due ai pali restano scaglionati come dalla v0.41: esce quello dalla parte della palla, l’altro sta sulla
  linea dei 2 metri (`paloTarget`, `UOMO_MOVIMENTO.scagliona`). Al cambio di fase si arriva prima al posto nuovo e poi si cerca acqua libera. Per Ale l’anello diventa oro sul compagno con un tiro vero. Mai mosso il giocatore comandato.
- Posto preso v2.77 (Ale: «se con un giocatore in attacco che comando io va in posizione 1 anche se dovrebbe ricoprire la posizione 2, non ha senso che il giocatore di posizione 1 mi venga addosso. Ma dovrebbe rimanere in posizione 2 … oppure per quell’azione l’attacco rimane quello», «vale … sia per quando lo comando io, sia quando lo comanda l’AI»; `postoPreso` e `giraAlLargo` in `ia.js`, `POSTO_PRESO`, prova `npm run posto-preso`): a uomini pari chi porta palla e si ferma sul posto di un compagno (entro 2 m, più vicino a quello che al suo) se lo prende dopo 0,3 s; se ci resta muovendosi, dopo 3 s; in ripartenza basta nuotare 0,8 s nella corsia di quel posto, oltre i 10 m dalla porta. Il compagno va al posto rimasto libero, passando ad almeno 1,8 m da chi ha la palla, e i posti restano così per l’azione. Fermandosi su due posti di fila si scala a catena, un posto a testa. Il centroboa resta il centroboa; a schema in corso (schema chiamato, entrata, blocco con chi lo copre, 2 contro 2) e con l’uomo in più o in meno non si tocca niente. Il computer è più prudente (`POSTO_PRESO.computer`): prende il posto solo se resta fermo lì con la palla per 1,2 s, e in ripartenza no, perché la corsia la sceglie già al recupero. Con le soglie di chi gioca lo faceva decine di volte a partita e le espulsioni scendevano da 8,8 a 6,4 a squadra (8 partite ITA–HUN, falli in controfuga da 1,0 a 0,3); così fra 7,5 e 8,1. Prima il compagno tornava sul suo posto, cioè addosso a chi aveva la palla, oppure gli girava intorno a 3 m (`SPAZI`) e l’altro posto restava vuoto.
- Ordine dopo uno schema in parità v1.77 (Ale: «si crea un'ammucchiata … meglio avere ordine che casino»; `riordinaPosti`, `ORDINE`, misura
  `strumenti/sonda-ammucchiata.mjs`): finito lo schema ognuno prende il posto libero più comodo senza riattraversare l’area davanti alla porta; chi
  entra e per 0,8 s non avanza più rinuncia e lo schema finisce. Ammucchiate dall’8 all’1% del tempo ad attacco schierato.
- Superiorità: schemi a fasi (libreria di 10, il giocatore ne sceglie 3), «quick» in 3 superiorità su 10, tiro al volo dopo il cambio
  di lato; occasioni chiare dai 7 s (prima solo subito dopo un cambio di lato); chi vede poca porta (l'ala sui 2 metri) non tira al
  volo e passa a chi ne vede di più (`SUPERIORITA`). Uomo in più che si muove v0.92 (Ale: «sull'uomo in più quasi non fanno schemi e
  anche l'AI del mio attacco: lo schema non parte o se parte i movimenti sono impercettibili»; `UOMO_SCHEMI`): il computer usa solo
  schemi che si muovono («4-2 che diventa 3-3», «3-3 che diventa 4-2», «4-2 → 3-3 → 4-2», «Uscita del 6», «Rotazione con la tasca»;
  niente «4-2 classico»); dopo l'ultima fase si ricomincia dalla prima finché dura la superiorità (uno schema di una sola fase resta
  fermo); la squadra del giocatore che non chiama niente parte da sola dopo 2 s con il primo dei suoi schemi che si muove (notifica),
  non se sceglie la base; nei primi 2 s di una fase chi deve spostarsi di più di 0,8 m nuota invece di scivolare. Superiorità
  trasformate 37,8% → 51,3% (16 partite). Prove `npm run uomo` e `npm run uomo-movimento`.
- Due uomini in più (v1.26, punto 07; `SUPERIORITA.doppia`, `attesaSuperiorita` in `ia.js`): nel 6 contro 4 (e 5 contro 3) il
  tiro pulito si cerca dopo 2,5 s invece di 7 e la voglia di tirare sale da lì; il resto della superiorità (schemi, posti, ala che
  non tira al volo) è quello del 6v5.
- Entrate (`ENTRATA`): il computer, nell'8% delle azioni in parità, manda in entrata un mezzo (lo schema del giocatore resta il
  suo); al massimo un'entrata automatica ogni 12 s; a chi entra la palla arriva solo a meno di 5 m dalla porta e con almeno 1 m di vantaggio
  sul difensore (o 2 m di spazio), e chi riceve così tira subito; con l'uomo in più o in meno l'entrata finisce.
- Schemi contro il pressing v0.90 (Ale: «se la difesa è in pressing uno schema va sempre chiamato; se il primo non va a buon fine e c'è
  ancora tempo, se ne chiama un secondo»; `schemaDovuto`, `SCHEMI_PRESSING`): il computer, in parità contro il pressing, dopo 6 s e 2
  passaggi porta la palla al punto (A, B) o al mezzo destro (C) e avvia lo schema anche verso un compagno marcato con la linea sicura
  (rischio sotto 0,3) e senza la pausa tra le entrate; se dopo 2,5 s non è partito entra il mezzo del lato debole; un secondo schema 7 s
  dopo il primo, con almeno 9 s di possesso; al massimo due per possesso. Possessi lunghi senza schemi 19% → 7%.
- Entrate reattive v0.68 (`entrate.js`): contro pressing stretto3→2→taglio verso5, specchio3→4→1 con mano/abilità adeguate,2 al palo e mezze entrate1/5 solo con testa avanti e marcatore vicino poco reattivo. Il taglio parte al rilascio reale dell’appoggio; il portatore sceglie fra entrante libero, ala che sale3,25m se il suo difensore stringe, oppure circolazione. A/B/C dopo almeno6s e2passaggi, senza interrompere la controfuga; dopo fallo recente si può partire subito. Resta pausa12s fra entrate automatiche; comandi manuali conservati. Vale anche dopo un fallo e la sua ripresa. Niente premio automatico al gol o al rigore.
- Atleta, posto e accoppiamento sono distinti: `occupantiAttacco`/`postoAttacco`, `centroAttacco`, `accoppiamenti.uomini`. Dopo il taglio si coprono i posti nuotando; alla perdita palla si rientra dalle coordinate raggiunte. Preset **Falso centro**: non specialista al centro, uscita per trascinare il marcatore forte, attesa del corridoio e subentro della boa vera. La CPU legge una disposizione/situazione già presente; non costruisce da zero la preparazione del falso centro. Lo schema salvato non cambia. HUD con posto attuale e #calotta distinta.

### Scivolamento di fianco per il tiro al volo (v2.13, Ale)

Ale, 26/12: «questo è un movimento che viene usato per effettuare il tiro al volo. Il giocatore scivola per eludere la marcatura e poi riceve e tira». Regola in `scivolo-fianco.js`, numeri in `SCIVOLO_FIANCO` (`taratura.js`).

- **Parte se**: attacco schierato a uomini pari, non contro la zona a M (a uomo, in pressing e nelle zone 1-4 sì); per il computer dopo il giro palla e fuori dalla costruzione, per i compagni di chi gioca dopo 10 s d’azione (`eta`); restano almeno 5 s d’azione e di tempo (`resta`); una volta per azione e almeno 12 s dopo lo scivolamento precedente della stessa squadra (`pausa`); ci si prova in 8 azioni su 10 (`voglia`).
- **Chi**: posizioni da 1 a 5, non il centroboa, non chi ha la palla, non chi è comandato da chi gioca; a 4,5-8 m dalla porta, a 3,2-9 m da chi ha la palla, con un avversario entro 1,7 m (`stretto`).
- **Dove**: il punto d’arrivo è a 1,6 m di lato (`lato`), con la linea di passaggio libera (rischio sotto 0,32), gli altri avversari a più di 1,15 m, i compagni a più di 1,6 m, la porta in vista (`vede` 0,55 e una linea di tiro libera: 1 e 5 fermi sui 2 metri restano fuori) e la strada verso chi ha la palla (`versoPalla`).
- **Chi ha la palla**: la tiene da almeno 0,1 s, non sta facendo un gesto, non batte un tiro libero, non ha un avversario entro 1 m (`pressato`); aspetta il compagno fino a 0,3 s dopo che si è alzato (`intesa`) e non scivola all’indietro (v2.11) mentre un compagno scivola di fianco.
- **Non parte**: prima del giro palla; contro la M; con un uomo in più o in meno; in controfuga; durante entrata, blocco, schema chiamato, taglio, rotazione del centro, smarcamento, stacco del centroboa, appoggio chiesto; se fuori nessuno è marcato stretto.
- **Precedenza**: dal primo momento libero dopo il giro, per 0,9 s (`precede`) entrate, blocchi, schemi, smarcamenti e stacco aspettano, solo se fuori qualcuno è marcato stretto; aspettano anche mentre un compagno scivola (`scivoloPrecede`).
- **Come va**: disteso al massimo 1,7 s (`dura`), finisce prima se arriva a 0,3 m dal punto o se parte il passaggio; spinta 1,15 (circa 1 m/s). Si serve alla mano dagli ultimi 0,3 m (`servi`) se chi lo marca è a più di 1 m (`libero`). Aspetta dritto 1 s (`aspetta`), poi torna al posto.
- **Tiro al volo**: entro 0,5 s dalla presa (`tira`), se chi lo marca è oltre 1 m e la copertura è sotto 0,75 (`marcato`); se no tiene la palla come dopo ogni altra ricezione.
- Misure: `npm run sonda-scivolo` (4 partite fra computer), prova `npm run scivolo-fianco`.

### Scivolamento all’indietro con la palla protetta (v2.11, Ale)

Ale, 26/12: «questo movimento viene utilizzato per smarcarsi per effettuare un passaggio senza il pressing dell'avversario, in modo da avere più visuale». Regola in `puoScivolare` (`scivola-indietro.js`), numeri in `INDIETRO` (`taratura.js`).

- **Chi**: ha la palla in mano da almeno 1 s (`attesa`), è dritto, non sta facendo un gesto, una finta, uno scarto o un giro. Mai il portiere, il centroboa (chi occupa il posto al centro o è in lotta), il giocatore comandato da chi gioca, chi ha un tiro libero; mai in un rigore o in una sfida del training center.
- **Situazione**: uomini pari, attacco schierato (mai in ripartenza o controfuga), almeno 6 s sui 28 secondi e sul tempo, fra 3,5 e 10 m dalla linea di porta (`porta`).
- **Chi lo marca**: l’avversario più vicino sta fra 0,5 m (`addosso`) e 1,5 m (`vicino`, lo stesso numero sotto cui il computer non finta), dalla parte della porta e davanti al petto. Se è dietro o lontano, niente.
- **Acqua libera**: il punto d’arrivo, 1 m più indietro in linea con chi lo marca, sta a più di 0,7 m dal bordo, senza altri avversari entro 1,15 m né compagni entro 1,3 m.
- **Quante volte**: una prova per palla tenuta; quando può lo fa 3 volte su 10 (`computer`), le altre resta a proteggerla; almeno 4 s fra due nella stessa azione (`pausa`); costa il 3% di fiato. Circa 14 a partita.
- **Come**: 1 m in 0,9-1 s (punta 1,4 m/s, rallenta dal 60% della strada), sempre rivolto a chi lo marca; 0,5 s per tornare dritto (`torna`), prima non passa; poi per 0,9 s cerca il passaggio: al centroboa con rischio accettato 0,3, se no il migliore; se non c’è decide come sempre. Tira solo con le regole di sempre.
- **Palla**: finché scivola rubargliela riesce 0,12 volte il solito (`ruba`); falli ed espulsioni invariati; chi marca segue subito e non viene mai fermato. Nel video, tornando dritto, la palla viene premuta sott’acqua: nel gioco no, è fallo.
- Misure: `npm run sonda-indietro` (4 partite fra computer), prova `npm run scivola-indietro`.

### Finte del computer solo con un motivo (v2.07)

Il computer finta solo dove il tiro è una minaccia vera: entro 8 m, corpo verso la porta, nessun avversario entro 1,5 m, e un difensore davanti o il portiere da spostare; chi deve solo passare finta soltanto con la porta in vista. Con un avversario a un braccio la palla si protegge, si passa oppure si scivola all’indietro (v2.11, qui sopra). Testo completo in [corpo-gesti](corpo-gesti.md) («Finte con un motivo»), numeri in `FINTA_MOTIVO`.

### Finte contro il muro (v1.29)

La CPU può concatenare tre accenni se ha almeno cinque secondi e il difensore resta sulla linea di tiro. Dopo ogni accenno rilegge tempo, spazio e reazione del muro. Se trova il varco chiude la serie e tira.

### Dalla finta alla ricezione in parità (v1.38)

Mentre il portatore accenna il tiro, la boa può scivolare lateralmente sul fianco da cui vede la palla e può schermare il proprio marcatore. La destinazione rispetta compagni, avversari e linea dei due metri; l’atleta la raggiunge con il movimento ordinario. La chiamata di uno schema, il taglio già iniziato e le situazioni di superiorità conservano i propri movimenti.

Al ritorno della finta il computer legge la linea effettiva di tiro, la reazione del portiere e la posizione raggiunta dalla boa. Un centroboa che tiene il difensore dietro può ricevere di schiena su una linea libera. Se un secondo uomo raddoppia o il marcatore torna davanti durante la preparazione, il portatore può trattenere il passaggio. Con tempo, centro coperto e due pali chiusi cerca un appoggio. La scelta manuale resta a chi ha la palla.

### Uscita dal blocco e circolazione a difesa schierata (v1.37)

Il bloccante può staccarsi da un compagno già a contatto quando i due si allontanano. Controlla che il percorso e il punto di ricezione siano liberi anche rispetto a chi porta palla. Se il passaggio è in volo alla fine della sosta, rilegge l'uscita alla presa. Se lo scarico viene occupato, cerca una seconda linea tra quelle dello schema.

In parità il computer penalizza il ritorno immediato al passatore che è arretrato con il marcatore ancora addosso. L'avanzamento verso la porta, uno smarcamento che guadagna spazio, un tiro aperto o la pressione su chi porta palla giustificano il ritorno. In ripartenza rimane disponibile l'appoggio in movimento.

Il centroboa fronte porta ha la precedenza per tirare. Se il contrasto gli impedisce il tiro, cerca uno scarico sicuro. Solo dopo 2,8 s di palla in mano, ancora sotto pressione e a parità schierata, può chiamare un esterno in appoggio e accettare lo stesso rischio di passaggio degli altri portatori bloccati (fino a 0,42 nel modello). La linea deve essere libera e viene ricontrollata al rilascio. Il libero da battere e la ripartenza conservano le proprie scelte.

### Giro di palla prima del centro (v1.41)

Ale (19/12): «Attacco più paziente però ci deve essere circolazione di palla e non che un giocatore si tiene la palla per 10 secondi e poi la passa. Il punto è far circolare la palla per aprire gli spazi». Vale per il computer nell'attacco schierato in parità; la squadra di Ale, le transizioni e le superiorità restano come prima.

Il giro è compiuto dopo 5 passaggi con 2 cambi di lato (oltre 1,5 m dal centro del campo), oppure dopo 18 s, oppure a 9 s dalla fine dell'azione (`GIRO_PALLA`). Durante il giro la palla preferisce il compagno dall'altra parte o quello che continua il giro nello stesso verso.

Durante il giro il computer serve il centro vicino alla porta quando può ricevere davanti al marcatore, libero o con la spalla protetta e senza un aiuto vicino. Il portiere può ancora uscire e un difensore può tagliare il passaggio in volo. Una volta controllata la palla, le opzioni sono quelle del duello anche nei primi secondi del possesso. Prima del servizio la lotta lontano dalla palla resta calma e l'entrata automatica aspetta la fine del giro. Quando il pallone arriva a portata del centro, la lotta usa la normale progressione dell’azione.

Restano subito: il centroboa libero o fronte porta, l'occasione chiara e palese, il tiro sotto porta, la spalla che si apre durante la finta del compagno (v1.38), il taglio riuscito, gli schemi chiamati e il tiro di fine azione. Il tiro di rigore non conta come azione nuova nelle statistiche.

La spalla protetta rimane un’opzione per il servizio anche dopo aver completato il giro del perimetro, se il passaggio è libero e il secondo difensore non chiude.

Durante una girata, la boa del computer può arrivare fronte porta mentre il marcatore le scivola al fianco. Se ha già guadagnato spazio nuotando e vede lo specchio libero, può tirare in quell’istante. Un difensore sulla linea può chiudere la conclusione. Quando la boa è comandata dal giocatore, il momento del tiro resta manuale.

## Leggere la difesa (v1.83, Litvak)

Ale, 24/12: «Attacco contro pressing, zone e zona M: è la parte del documento di Litvak». Principi a parole nostre in [riferimenti](../riferimenti/manuali-fin-e-majoni.md#sezione-6--attaccare-pressing-zone-e-zona-a-m); numeri in `LETTURA_DIFESA` e `SMARCAMENTO`. Cambiano solo i posti: nessuna probabilità di gol aggiunta.

- **Zona a M, doppio centroboa** (W, `lettura-difesa.js`): entra il 2 o il 4 lontano dalla palla (con la palla al 3 quello dalla parte dove il centroboa non è) e si ferma a 2,5 m dalla porta; il centroboa si sposta dall’altra parte; il 3 prende il posto lasciato e non tira. Restano così fino alla fine dell’azione. Chi marca il 2 e il 4 si abbassa davanti ai due al centro, tranne quando la palla è al suo uomo. Il computer lo sceglie da solo 0,8 s dopo aver riconosciuto la M. Si serve uno dei due al centro o chi fuori è libero entro 6,6 m; PASSA senza levetta fa lo stesso.
- **Zone 1-4**: il centroboa sta ad almeno 3,2 m dalla porta; chi riceve fra 8 e 4,6 m avanza finché un difensore non gli esce (`avanzaControZona`); gli schemi I, U e G partono con la palla al 2 o al 4, finito il giro palla, al massimo due per azione. Con la zona 2 e la palla al 2 il centroboa è coperto davanti: solo I e T.
- **Pressing e a uomo** (`smarcamento.js`, FIN 3.2.1): il compagno vicino a chi ha la palla, se è marcato a meno di 1,7 m, va verso la porta per 0,45 s e poi torna fuori: è il momento del passaggio. Uno alla volta, una volta per ricezione. Il difensore ha i suoi tempi di sempre. Spazio di chi riceve fuori da 1,2 a 1,5 m.
- Bottoni: quando si aprono, contro zona e M uno dei tre è sempre uno schema utile lì; finché si possono toccare non cambiano posto.
- Misure: `strumenti/sonda-zone.mjs --difesa=1.1…1.4|2|3` (computer), `strumenti/sonda-schemi-giocatore.mjs` (chi gioca), prova `npm run attacco-difese`.

## Giro con la palla (v2.03, Ale)

Ale, 26/12: «di solito è un movimento che viene fatto da chi riceve o dal portiere o dal compagno per andare in controfuga - aumenta la precisione del passaggio perché se il giocatore non si gira rischia di non vederla». Regole in `giro-ricezione.js`, numeri in `GIRO_RICEZIONE` (`taratura.js`).

- **Quando**: un giocatore di movimento sta nuotando verso la porta avversaria (disteso, almeno 1 m/s), a più di 10 m dalla porta, in ripartenza (entro 12 s dal recupero, o con la controfuga aperta), e gli parte un passaggio teso alla mano da dietro (chi passa è oltre 2 rad dal suo fronte) con almeno 0,4 s di volo. Non il portiere, non chi ha un tiro libero, non sul passaggio in acqua, rovesciato o dopo lo stacco sul dorso, non se dell’azione o del tempo resta meno del volo più 0,6 s di giro più 2,5 s (lì valgono le regole di fine azione). Vale anche per il giocatore comandato da chi gioca.
- **Da che parte**: verso chi passa; se la palla arriva proprio da dietro (oltre 2,9 rad) dalla parte del braccio che prende.
- **Che cosa cambia nel gioco**: si alza al lancio (0,8 s prima dell’arrivo; senza giro 0,3) e va piano verso il punto d’arrivo; la mira del passaggio conta su 0,4 della sua velocità (senza giro 0,8); dopo la presa resta dritto 0,6 s (senza giro 0,25) e poi riparte a nuoto; in tutto questo tempo il fronte del gioco resta quello di prima e il corpo lo gira solo il disegno (`grafica/giro-vista.js`). Il computer finisce il giro prima di passare o tirare, salvo con meno di 2,5 s di azione o di tempo.
- **Chi gioca** (`controllo.js`): finisce il giro anche lui, perché a metà giro è di spalle al compagno e alla porta. PASSA e PALOMB. toccati durante il giro partono appena finito; TIRO comincia a caricare a giro finito se è stato premuto durante il giro ed è ancora tenuto; se ci sono tutti e due parte il passaggio, e TIRO toccato dopo PASSA vale come tiro al volo di chi riceve; il comando avanzato fa entrare il compagno subito; SPRINT non fa partire il dribbling. Il fischio di un fallo chiude il giro (`foul` in `regole.js`): alla ripresa chi batte non aspetta. Mentre la palla vola va incontro alla palla comunque sia tenuta la levetta: la mira conta sul fatto che si ferma a girarsi, e spingendo di lato o in diagonale la perdeva (16 volte su 30 nella prova). TIRO toccato subito dopo PASSA, entro 0,15 s dal lancio, annulla il giro: chi riceve prende la palla come sempre e tira al volo; più tardi sta già girando e il tiro al volo non si arma.
- La palla si prende come sempre (vicinanza): per ora chi non si gira non la prende peggio.
- Prova `npm run giro-ricezione`, misura `npm run sonda-giro -- --partite=4`: 37 giri in quattro partite (9 a partita, 3 dal portiere), palla presa 37 volte su 37; prima della regola sull’attesa 9 giri su 35 erano interrotti da un passaggio entro 0,33 s dalla presa.

## Passaggio in acqua (v1.82, Ale)

Ale, 24/12: «attualmente i passaggi avvengono sempre con il passaggio alla mano del compagno. Ma nella pallanuoto esiste anche il passaggio in acqua in tre situazioni». La palla cade sull’acqua, scivola rallentando e la si prende da lì; dopo che ha toccato l’acqua è di chi ci arriva prima, avversari e portiere compresi (`passaggio-acqua.js`, `ACQUA` in `taratura.js`, `ball.sullAcqua`).

- **Impostazione tranquilla** («ma non è sempre corretto»): ad attacco schierato, chi passa tiene la palla da almeno 0,6 s e non ha nessuno addosso, restano più di 10 s, il compagno è quasi fermo a 2,5-7,5 m. Alla mano di prima intenzione, con un avversario entro 0,9 m dalla linea, con l’uomo in più, sul tiro libero, a chi entra e a chi può tirare subito. Il computer lo fa in poco più di metà di questi casi. Per Ale vale lo stesso con PASSA: sceglie il gioco.
- **Centroboa marcato**: la palla scende davanti a lui dalla parte di chi passa e la prende dall’acqua. Se è libero di tirare resta alla mano.
- **Controfuga**: a chi nuota verso la porta senza nessuno davanti, la palla va da 1,2 a 5,2 m più avanti. Mai a meno di 4,4 m dalla porta e mai dove il portiere arriva prima («il portiere esce e la recupera»); mai così lunga da restare ferma ad aspettarlo oltre 0,9 s («il vantaggio si annulla»); mai con chi insegue a portata di braccio. Dalla v1.91 chi è scappato resta disteso e nuota sulla palla finché la prende (prima si raddrizzava 0,3 s prima dell’arrivo, scendeva da 2,3 a 1,4 m/s e la palla gli scivolava via).
- Dall’acqua niente tiro al volo. Se nessuno ci va, dopo 2,5 s è una palla vagante. Prova `npm run passaggi-acqua`, misure `strumenti/sonda-tipi-passaggio.mjs --tempo=240`.

## Due contro due in ripartenza (v1.82)

Nei manuali non c’è una soluzione scritta per il due contro due: larghezza e incrocio vengono dai principi FIN, il resto è una scelta nostra da provare con Ale (`due-contro-due.js`, `DUE_CONTRO_DUE`).

- Si riconosce entro 12 s dal recupero e fra 12 e 4,5 m dalla porta, se il terzo attaccante è almeno 2 m più indietro e il terzo difensore 1,5 m. Una volta per azione, per 6 s al massimo; finisce se la palla si perde o rientra un altro difensore.
- I due si allargano, uno per parte. A 7,5 m dalla porta si incrociano: chi è senza palla passa davanti (mai entro i 2 metri), i due difensori si intralciano.
- Tira chi vede la porta: chi ha la palla, oppure il compagno se ha superato il suo uomo. Niente palla indietro finché dura.
- Situazioni preparate uguali (`strumenti/sonda-due-contro-due.mjs`): gol 3% prima, circa 30% ora; senza incrocio 18%.

## Gesti nuovi del computer (v1.84)

Il computer usa gli stessi gesti di chi gioca (`gesti-acqua.js`), con le stesse probabilità.

- Dribbling: uno contro uno, con acqua libera da un lato (nessun altro avversario entro 2,3 m), in ripartenza oppure ad attacco schierato dopo il giro di palla, mai negli ultimi secondi. Senza questo limite le azioni si accorciavano di un secondo e i gol salivano da 18,3 a 21,4 a squadra. Se riesce va verso la porta per 0,7 s prima di decidere altro.
- Estro (v2.25, [squadre](squadre.md#estro-v225)): dribbling e tiro in torsione si provano da 0,5 a 1,75 volte tanto secondo l’estro dell’atleta (`vivacita`).
- Girata di schiena da fuori (v2.25, `girataComputer`): chi ha estro, con un uomo solo addosso dalla parte della porta, fra 4 e 6,6 m, ogni tanto si gira a proteggere la palla, porta via l’uomo a nuoto per almeno mezzo secondo e tira girandosi. Una volta per possesso, mai con l’uomo in più o in ripartenza; se in 1,8 s l’occasione non viene torna a giocare come sempre.
- Sforbiciata: quando un avversario lo insegue da dietro e davanti è libero.
- Passaggio rovesciato (dalla v1.89, `ROVESCIATO`): solo in controfuga, nuotando con un avversario entro 1,3 m, verso un compagno alle spalle senza nessuno entro 1,8 m, al massimo uno ogni 2 minuti per squadra. In tutti gli altri casi chi passa si gira e guarda il compagno.
- Stacco sul dorso del centroboa, solo a uomini pari ad attacco schierato, senza schemi o entrate in corso: anticipato da mezzo secondo e con la palla fra 3 e 8,5 m, si sposta di 1,7 m dove c’è acqua, al massimo una volta ogni 12 s (ogni 5 s i gol del centroboa salivano da 4 a 5,8 a partita). Quando è staccato di 0,95 m con il passaggio libero ha l’anello oro; chi lo serve gli passa alla mano e lui chiude al volo, prima che ricominci la lotta. Il centroboa guidato da chi gioca non parte da solo.
- Mezza rotazione: provata appena il centroboa controlla la palla, se il marcatore è di fianco. Se il marcatore la tiene, resta la girata a nuoto di prima.

## Centroboa ad attacco schierato (v1.73, manuale FIN)

Senza palla e entro 5 m il centroboa aspetta di spalle alla porta (`frontePalla` in `fisica.js`, `POSIZIONE_BOA.spalle`): si gira verso la palla solo quando il passaggio è per lui. In superiorità resta come prima. Ad azione costruita chi ha la palla preferisce il compagno da cui la boa si serve, se il marcatore gli copre la linea (`latoAperto` in `tiri.js`, `POSIZIONE_BOA.lato`): la palla va dal lato che la boa apre. Prova `npm run manuale-boa`. Confronto completo con i due manuali e sezioni ancora da fare in `docs/riferimenti/manuali-fin-e-majoni.md`.

## Passaggio indietro al portiere (v2.33, `RETROPASSAGGIO`)

Ale: «che si possa fare un retro passaggio al portiere». Il computer lo usa nella propria metà quando chi ha la palla è marcato entro 1,3 m, nessun compagno è libero (1,6 m), il portiere è libero (3 m), da 3,5 a 15 m, e la linea è pulita: una sola occasione per azione, colta 3 volte su 10. Mai con l'uomo in più né con meno di 8 s. Chi gioca lo fa puntando il portiere con la levetta e PASSA (`corpo-gesti.md`).
