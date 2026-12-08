# Stati della memoria (v0.92-v1.11)

Le sezioni «Stato» che stavano in fondo a `CLAUDE.md` fino alla v1.11, spostate qui nella v1.12 senza cambiamenti, nell'ordine in
cui erano. Ogni versione ha anche il suo rapporto in `docs/versioni/` e la sua voce in `docs/storia.md`.

## Stato v0.96 — continuità dell'azione e ambiente animato (Codex)

Base main `6f509a69` (PR78 v095 unita); prima consegna della protezione nella PR79, SHA `104e458`. Ale chiede di completare movimenti, IA, controlli e grafica e poi di integrare folla e arbitro dallo ZIP fornito. L'estensione resta nella **stessa PR79 e nella release 0.96.0**; il nome del ramo locale `codex/v097-azione-completa` non indica una nuova release. [Rapporto](docs/versioni/v096-protezione-fluida.md), [verifiche e fasi](docs/verifiche/v096/README.md).

Protezione: risposta graduale con velocità limitata, memoria distinta dai reset della posa ferma e convergenza a zero fuori dalla protezione verificata. 36/36 casi contro 12/36 della v095, a 30/60/120 Hz, due versi e mani D/S; J e ballW identici. Ricezione: cedimento della mano finalmente visibile dopo la posa protetta, 24/24 contro 0/24 della base `104e458`; velocità massima della mano 1,267 m/s ed escursione 10,99 cm nelle fixture, J/ballW invariati.

IA: il rientro preventivo legge il posto attuale in parità e conserva `p.i` in superiorità; 436/436 controlli contro 374/436, con 96 assert del 6 contro 5 invariati. PASSA anticipato: 49 scene più otto prese fisiche di calibrazione, passaggi tesi/morbidi, mani D/S e due versi. La baseline fallisce il primo caso con zero passaggi contro uno atteso: non è una misura di 0/49. Mira e traiettorie dei passaggi conservate; il tocco attende la presa e si consuma una sola volta.

Materiali: più di dieci finiture nella stessa mesh e atlante, con SHA dei buffer originali identico prima/dopo il ritocco. Successiva richiesta ZIP: 390 tifosi animati, quattro persone × nove gesti × 16 fotogrammi, atlante 3072×2592; 1956 triangoli con 98 poggiapiedi. Un arbitro da 1984 triangoli con 23 ossa, otto clip e tre materiali; rig, clip, cartellini, texture e vertici mantenuti verificati. Eventi collegati alla cronaca vera, senza modificare le regole. Folla Node PASS e 40 casi Node dell'arbitro PASS; provenienza e strumenti riproducibili nel rapporto.

Fasi delle prove: 20/20 suite locali PASS in circa 3,8 minuti **prima degli asset animati**. La prima CI su `104e458` ha completato 66 comandi prima di fallire la fixture della boa; corretta la preparazione dei due difensori prima del disegno, soglie e osservazione di 40 fotogrammi conservate, riprova boa 48 casi PASS. Non equivale a una CI finale verde. WebGL6segnali PASS (fallo/espulsione da regole vere), aspetto completo per fasi PASS: gambe0/7117,0/5500,0/1341. iPhone64calls/135940tri, massimo viste148948tri; due cambi73/142752 e replay54/140230. Altre7/7suite dell’integrazione PASS. Cinque confronti immagini locali FAIL ispezionati, riferimenti/tolleranze invariati; percentuali nel rapporto. CI completa91comandi e6partite sull’ultimo SHA: esito nella PR. I precedenti numeri di aspetto/budget della sola protezione non certificano i nuovi asset.

GLB del pallanuotista (SHA `8fd658a8…`), rig, pesi, clip Plask e volto conservati; nessuna nuova prova facciale. Camera, SPEED1, logo C, CAMBI e 14 corpi completi conservati. Restano vincolanti meno di 100 chiamate e 150.000 triangoli anche con due cambi e nei replay; gli FPS su iPhone fisico spettano alla prova di Ale. Screenshot di riferimento e tolleranze invariati; sei partite standard solo nella CI. Nessun merge/deploy e nessuna certificazione di qualità professionale raggiunta.


Aggiornamento CI88a55c7:57comandi PASS, poi la vecchia fixture uomo-in-piu chiamava lo schema con palla già all’Ungheria (diagnosi locale confermata). Corretto solo il test: seme del gioco in window.__rnd separato dagli UUID Three e scena a possesso fermo mantenuta per frame, come uomo-v092; niente callback/replay/rigore precedente. Tutti gli assert/soglie conservati; prova uomo completa locale PASS. Produzione invariata rispetto88a55c7; nessuna nuova simulazione locale. La CI completa viene ripetuta dopo la correzione della fixture, con le sei gare previste dal workflow in ogni run; non sono una nuova taratura. Esito dell’ultimo SHA nella PR79.

## Stato precedente v0.95 — blocchi, spazi e occasioni (Codex)

Base main `abc41b40` (PR77 v0.94 unita, CI46261556373 verde), ramo `codex/v095-blocchi-e-spazi`, versione0.95.0. Ale autorizza la chiusura autonoma dei punti residui dell'attacco, con consumo contenuto. [Rapporto](docs/versioni/v095-blocchi-spazi.md), [prove e dati](docs/verifiche/v095/README.md).

Blocchi spontanei soltanto con bloccante già entro1,15m; P prepara ala o punto attuale, con copertura centrale reale prima del taglio se sale il punto. Copertura sulla corsia vacata, waypoint laterale1,35m e superamento effettivo della spalla. Uscita scelta dalla difesa e dai compagni presenti: niente percorsi attraverso un corpo; se chiusi si aspetta e si rivaluta ogni0,2s, la prima uscita valida resta stabile. Tutte le mete entro6,5m dalla porta. Il ricevente CPU conclude nella finestra reale: solo il suo marcatore superato può essere alle spalle, gli altri aiuti e il portiere restano considerati. Nessun passaggio/gol imposto, controllo umano e due tentativi conservati.

Anti-ritorno: l'esenzione nel pressing richiede pressione effettiva (`pressatoUntil`), non semplice vicinanza. Boa: misurare occasioni realmente servibili; i servizi assoluti non dimostrano un peggioramento (v09478/850=9,18% contro precedente85/977=8,70%). Nessun aumento artificiale del bonus. Scene accoppiate delle uscite: vecchio codice0/4conclusioni, corretto4/4con presa/tiro; otto chiusure rispettate. Quattro occasioni boa servite e quattro corridoi chiusi evitati. Campione finale e CI dell'ultimoSHA nella PR, separati dai candidati. GLB/rig/asset/UI e parametri globali tiro/nuoto invariati; difesa v093, uomo in più e ripartenze conservati. Sempre<100calls/<150000triangoli,14corpi, anche2cambi/replay. Nessun merge/deploy.


Ultime correzioni emerse nelle partite: la copertura centrale può ricevere palla e restare selezionata senza annullare il P, poi mantiene il proprio compito durante il blocco. La semplice circolazione CPU rispetta preparatori e bloccante anche durante la sosta; occasione palese, boa e scelte umane prevalgono. Il bloccante usa lo sprint esistente per uscire se spazio e stamina lo permettono. Dopo un servizio effettivamente partito, il riferimento tattico resta valido fino al tempo di volo più la finestra di ricezione; nessun tempo aggiunto al possesso, intercetto/cambio possesso lo annullano normalmente.

Prove per fasi: 82/82 prima delle ultime correzioni, poi 7/7 mirate e 3/3 controlli; sul runtime definitivo 9/9 suite interessate e tre controlli Node PASS, lint e aspetto completo PASS. Due gare diagnostiche accoppiate: blocchi con ricezione/tiro 0/0 → 3/3, ritorni senza progresso 23,18% → 16,06%, tempo schierato con una coppia sotto 1 m 6,32% → 4,85%; servizi boa 78/850 → 89/872. Dati misti: altre entrate con ricezione/tiro 3/2 → 2/1; gol/tiri 28/70 → 25/66. I tre tiri dal blocco sono tutti nel seme 33. Nessun bilanciamento generale da due gare. Sequenza vera: servizio, presa, tiro respinto e recupero difensivo; nessun contatto del blocco osservato in quella specifica sequenza.

iPhone nelle scene finali: foto fino a 56 chiamate / 146336 triangoli, due cambi reali 68/139200, replay 49/136678; 14 corpi completi più due comparse nei cambi. Cinque confronti immagini bloccanti locali FAIL e ispezionati, riferimenti/tolleranze invariati; CI screenshot non bloccante già su main. CI completa dell'ultimo SHA nella PR. Nessun merge/deploy.

## Stato precedente v0.94 — attacco, passaggi e finali (Codex)

Base main `db79a335` (PR76 v0.93 unita da Ale; CI75/75 e pubblicazione riuscite), ramo `codex/v094-attacco-e-passaggi`, versione0.94.0. Richiesta: CPU meno ripetitiva, blocchi con uscita e sbocco, passaggio alla boa leggibile, urgenza nei finali equilibrati. [Rapporto](docs/versioni/v094-attacco-passaggi-finali.md), [misure e fasi](docs/verifiche/v094/README.md). Nuovi `ritmo-attacco.js`, test mira/ritmo/schemi e sonda; aiCarrier/entrate/tiri/controllo/indicatore aggiornati. Modello, rig e animazioni artistiche conservati; correzione della rotazione fisica della boa, nuovi comandi P/speciali e riprese dopo fallo. Coordinatore difensivo v0.93 conservato; niente taratura globale di tiro.

Mira misurata su300puntamenti in pixel, dueversi e844/667: esatti54/100→92/100, distinti con errore±7°98/126→126/126;56casi di profondità32→56PASS. Il cono vicino resta un compromesso fra compagni quasi allineati. Prove e numeri finali del campione, GPU, immagini e CI dell’ultimoSHA nelle verifiche e nellaPR. Campione2gare accoppiate per versione diagnostico, non bilanciamento generale; sei gare standard solo nella CI finale, una Chromium pesante alla volta. Nessuna nuova prova facciale o merge/deploy.


Chiusura: giro locale76/81 seguito da12/12riprove verdi (tre harness con import aggiornati, pressione rivalidata al rilascio, girata fisica fino3s e boa che conclude di spalle vicino alla sirena). Boa48casi. Due gare definitive:197/850ritorni senza progresso,10passaggi negli ultimi3s,0scadenze,28gol/70tiri. **Da valutare ancora l’efficacia dei blocchi:32tentativi,19contatti,0ricezioni/tiri associati nel campione finale; nessuna promessa di blocco riuscito.** Candidato2 e finale separati.


Verifiche finali aggiuntive: lint PASS; aspetto completo per fasi PASS, gambe0/8136,0/4515,0/1461; iPhone59/132388, due cambi reali68/139200, replay49/136678,14corpi completi. Cinque confronti immagini locali bloccanti FAIL e ispezionati, riferimenti/soglie conservati; CI immagini non bloccanti già su main. Esiti completi e sei gare della CI sull’ultimoSHA nella PR.

## Stato precedente v0.93 — difesa coordinata (Codex)

Base main `3e04bb5` (PR75 v0.92 unita, CI46124432130 verde), ramo `codex/v093-difesa-coordinata`, versione 0.93.0. Richiesta di Ale: consegne e aiuti ordinati invece di inseguimenti individuali e vuoti in difesa. Un coordinatore valuta i due nuovi uomini, protegge centro/palla e controllo umano, assegna un solo aiuto e conserva i preset. Tolto lo scivolamento lento mentre il proprio attaccante nuota verso porta; velocità esistenti conservate. Attacco, transizioni e superiorità di Claude preservati.

[Rapporto](docs/versioni/v093-difesa-coordinata.md), [prove e fasi](docs/verifiche/v093/README.md). Test nuovo 10/56→56/56, due direzioni/mani/preset; entrate A/B/C/D nel ciclo reale PASS. Prima serie 10/14 (3 regressioni e test attacco interrotto per disegni GPU inutilizzati), seconda 5/6, finale mirato 7/7 PASS. Nessun assert indebolito; fixture positive ora con seconda consegna copribile e vantaggio iniziale effettivo (2,25 m). Test attacco conserva RAF/rig e disattiva soltanto GPU non verificata. Gambe finali 0/7389,0/5182,0/1373. Campione accoppiato di due gare per versione a 180 s/tempo: diagnosi, non taratura generale. Minacce libere50,92%→43,99%, gruppi3+118,50→63,45s nel piccolo campione; non ogni seme migliora. Quattro foto di una consegna viva, entrambi i nuovi uomini coperti dopo3s. Aspetto6viste PASS,iPhone54/131674; due cambi68/139200. Confronto immagini locale bloccante FAIL, cinque scatti ispezionati; main originale ha già5avvisi nello stesso ambiente, menu/scatto con gli stessi scarti. Approvazione automatica ha negato l’aggiornamento: riferimenti/tolleranze conservati, nessun bypass, prove e differenze documentate. CI intera dell’ultimo SHA nella PR. Sei gare standard solo nella CI finale. Nessun merge/deploy.

Prima CI46131051913 sullo SHA1931bfc:23PASS,sei gare83gol/222tiri,FAILchiamate-attacco. Corretta solo la fixture positiva1,25→2,25m; chiamate completePASS, assert invariati e runtime identico. Coda locale52passi saltati e CI completa finale: esiti nella PR. Non considerare verde la primaCI.

Coda locale completata51/52: solo sezione3 misurava ancora il vecchio ruolo con MARK fisso dopo partita/consegne. Corretta la fixture sul marcatore effettivo con uomoDi e scena di pressing, soglie/assert originali; riprova3/3PASS(lint,sezione3,ritocchi). Ritocchi evita soltanto GPU inutilizzata, RAF/rig/controlli conservati. Tutti52passi verificati con la riprova separata, non un unico52/52. SecondaCI46132529900 annullata per evitare duplicazioni; runtime immutato da1931bfc. EsitoCI75comandi sull’ultimoSHA nellaPR.

## Stato precedente v0.92 — uomo in più che si muove; v0.91 attacco del computer più deciso, transizioni ordinate, controfuga (Claude Code)

v0.92 (dopo la PR #74 con la v0.91, unita in `main`): la parte di Ale sull'uomo in più («quasi non fanno schemi»; «lo schema non parte o se parte
i movimenti sono impercettibili»). Fatto (regole sopra; [rapporto](docs/versioni/v092-uomo-in-piu.md)): schemi del computer tutti in
movimento, rotazione che ricomincia dalla prima fase, schema automatico della squadra di Ale dopo 2 s, nuoto deciso nei cambi di fase;
nuova prova `npm run uomo-movimento`. 16 partite: superiorità trasformate 37,8% → 51,3% (vero 52%), gol 17,8 → 18,8.

v0.91 (dopo la PR #73 con la v0.90, unita in `main`): Ale (27/11/2026), dopo il primo Mondiale, chiede un'IA più avanzata («mi devono
mettere più in difficoltà quando loro attaccano»): schemi che passano dall'altra parte rispetto all'uomo libero, palesi occasioni con la
palla ripassata, controfughe che non vanno in porta, uomo in più quasi senza schemi (anche nella sua squadra), transizioni ammassate, i
modi di «portare» le controfughe dei documenti allegati; e spunti da parte mia. Fatto (regole sopra; [rapporto](docs/versioni/v091-attacco-transizioni.md)):
occasioni palesi tirate, palla all'uomo libero, libero a 5-6,5 m senza passaggi indietro, controfuga in vantaggio verso la porta, posti
della ripartenza per vicinanza e corsie separate, lancio lungo; nuova prova `npm run attacco`. 16 partite: tiri 40,9 → 42,4, gol 18,9 →
17,8, tiri in gol 46,2% → 42,1% (vero 40%), gol in controfuga 14,5% → 24,2% delle controfughe, palle perse in parità 19,6% → 15,6%;
superiorità 37,8% (dentro la variazione della v0.90). Prossimo: uomo in più (v0.92, misure già fatte: lo schema «4-2 fermo» del
computer non si muove, negli altri 1,4-2,4 m a fase; la squadra di Ale ha lo schema solo se lo chiama). Proposte ad Ale: difesa che chiude
l'uomo libero (aiuto e scalate), ritmo (azioni più lunghe, da decidere), gioco senza palla (blocchi, centroboa verso la palla).

v0.90 (dopo la PR #72 con la v0.89, unita in `main`): Ale (26/11/2026) ha mandato quattro punti con una foto del rigore e poi un video
della finta. Fatto (regole sopra; [rapporto](docs/versioni/v090-rigore-finta-schemi.md)): busto e spalle verso la palla nella posizione
del rigore; avvio della finta senza avvitamento (bacino della posa Plask al 30%); dopo la finta il computer resta dritto fino al gesto
dopo, raccordi del disegno proporzionali allo spostamento, presa senza scatto e palla raccolta dall'acqua; schemi del
computer sempre chiamati contro il pressing (e un secondo se c'è tempo); nessun giocatore dentro la propria porta nelle aperture del
portiere; rigore con 2 difensori e al massimo 2 attaccanti vicino al tiratore e gli altri a metà campo. 16 partite: gol 17,6 → 18,9 (il
computer che resta dritto dopo la finta tira di più da lì), gol su entrata 19% → 28% dei gol. Le superiorità trasformate, scese al 36% in
una prima taratura, con altri tre campioni stanno tra 37% e 45% (43% nella versione finale): tra due gruppi da 12-16 partite la stessa
versione cambia anche di 10 punti su questa voce.

v0.89 (PR #72): curva della Precisione piatta tra 75 e 90 e un po' più di errore per tutti, peso 0,6 delle voci fuori dalla specifica di
Ale; gol 19,9 → 17,6, tiri in gol 49,9% → 44,0%; [rapporto](docs/versioni/v089-riequilibrio.md).

v0.88 (PR #71): palombella senza tasto (a comparsa fuori area, tipo di tiro dentro l'area), portiere che esce su chi è libero verso
la porta, rigore con la palla dietro, Rating dai 14 della partita e rose dei tornei; [rapporto](docs/versioni/v088-palombella-rigore-rose.md).

v0.87 (PR #70): palmo che segue la mano nella finta (al cielo dietro la testa, in giù davanti), ritorno della finta alla carica,
verso/larghezza/braccio di ogni giocatore (marchio di fabbrica), scheda con la finta; [rapporto](docs/versioni/v087-finte-mano.md).

Prima (stessa giornata, PR #69): ramo ripartito da `main` v0.77 (Codex, PR #59-#68). Ale (24/11/2026) ha mandato 13 punti. Fatti:
v0.78 interfaccia (CONTRASTA in difesa, tasti colorati, energia con il cognome; [rapporto](docs/versioni/v078-comandi-interfaccia.md));
v0.79 passaggi (morbido o teso, compagno puntato, levetta tenuta; [rapporto](docs/versioni/v079-passaggi.md)); v0.80 scambi di
marcatura nei rientri (controfughe 2,5 → 1,9, gol 20,8 → 19,5, superiorità 47% → 42%; [rapporto](docs/versioni/v080-cambi-marcatura.md));
v0.81 tiri (tasto speciale solo in controfuga vera e tocco/tenuta, centroboa di spalle con beduina e sciarpa, occasioni chiare
tirate subito, più palla al centroboa; espulsioni 7,8 → 9,8, gol 19,5 → 19,3; sonda nuova `npm run sonda-centro`;
[rapporto](docs/versioni/v081-tiri.md)); v0.82 cambi volanti (solo in transizione, zona vicino alla metà campo, niente palla a chi è
appena entrato lontano, cambi liberi del computer a gioco fermo; sonda `npm run sonda-cambi`;
[rapporto](docs/versioni/v082-cambi-volanti.md)); v0.83 time-out (palla al portiere a metà campo, squadra già schierata in attacco,
time-out del computer per l'attacco finale; [rapporto](docs/versioni/v083-timeout.md)); v0.84 rigore (palla dall'acqua, fermo a
braccio carico = controfallo; [rapporto](docs/versioni/v084-rigore.md)); v0.85 finte (gesto dopo la finta a braccio tornato carico,
0,50 → 1,05 s; di lato da destra verso sinistra 65 volte su 100; strette e veloci o ampie e lente; braccio teso o piegato; equilibrio
della partita invariato; [rapporto](docs/versioni/v085-finte.md)); v0.86 rose (tutti i disponibili, 14 in partita scelti per ruolo,
15 convocati nei tornei; [rapporto](docs/versioni/v086-rose.md)). I 13 punti di Ale del 24/11 sono fatti. Nelle prove computer contro
computer l'Ungheria segna più del doppio dell'Italia: nel database le valutazioni medie sono 84 contro 76 (forza del ranking).
Prossimo: il ritmo (sotto). Da riprendere: centroboa libero o con il marcatore in anticipo che riceve girato e segna (difesa).

**Ritmo da rifare** (16 partite ITA–HUN sulla v0.92, `npm run taratura -- --partite=16`): 18,8 gol e 42,0 tiri per squadra (veri
13,3 e 33), tiri in gol 44,9% (40%), espulsioni 10,6 (dal centro 59%, vero 66%), superiorità 51% (52%), parità: gol 20,1% (6-19%), tiro
sbagliato 27,5% (32%), durata 12,9 s (21), azioni 77,0 (50) (v0.91: 17,8 gol, 42,4 tiri, 42,1% in gol, superiorità 38%). Restano troppe azioni e troppo corte: 5 s di transizione e 9,4 s di attacco; il 43% delle azioni in parità finisce in meno di
10 s (palla al centroboa che si gira e tira, entrate, palle perse ed espulsioni presto). Allungarle vuol dire un attacco del computer più
paziente, anche con meno palloni al centroboa nei primi secondi: scelta della v0.81 da decidere con Ale. Crescita per gradi: v0.67 13,7 gol e 33,5 tiri (16
partite); Codex misurava 16,1 e 41,4 nella v0.70 e 17,4 e 43,3 nella v0.71 (8 partite, passaggio di consegne v0.71); v0.77 20,5 e
42,3, v0.80 19,5 e 40,3, v0.81 19,3 e 41,4, v0.82 20,2 e 41,0, v0.83-v0.84 19,1 e 39,0, v0.85 19,3 e 39,3, v0.86 19,4 e 39,1, v0.87 19,4 e
40,1, v0.88 19,9 e 39,9, v0.89 17,6 e 39,9, v0.90 18,9 e 40,9, v0.91 17,8 e 42,4, v0.92 18,8 e 42,0 (16 partite).

Stato precedente (v0.77, Codex): avvio fluido della finta, [rapporto](docs/versioni/v077-avvio-finta.md).


## Stato v0.97 — pubblico tridimensionale e arbitro inquadrato (Codex)

Base main `75ba90f` (PR79/v096 unita). Ale rifiuta i tifosi piatti e la perdita di dettagli; chiede una regia che mostri l’arbitro sul bordo. Nuova release0.97.0, ramo `codex/v097-pubblico-tridimensionale`. [Rapporto](docs/versioni/v097-pubblico-tridimensionale.md), [verifiche](docs/verifiche/v097/README.md). Lo stato v096 sopra è storico e non descrive più la folla corrente.

Il controllo costumi conserva il limite storico69/148734 sulla scena senza il nuovo pubblico e aggiunge il totale effettivo <100/<150000. Nessuna soglia screenshot o immagine di riferimento aggiornata. Prove estese del replay mantengono gli assert precedenti e controllano il primo draw con16corpi e due comparse fisicamente nascoste nel presente. Risultati misurati e fasi nel rapporto; CI completa sull’ultimoSHA collegata nella PR. Nessun merge/deploy. Nessuna modifica a IA, regole, controlli, modello/rig/pesi/Plask/viso dei giocatori; nessuna nuova prova del volto. FPS e memoria su iPhone fisico da valutare sul dispositivo.

Misure v097: aspetto finale67calls/147624tri iPhone grande,62/133200 piccolo, massimo149008nelle sei viste; gambe0/7117,0/5500,0/1341 e partita identica alla v096. Telefono al fischio72/149438; replay fino148776e due cambi fino75/149498 (questi ultimi prima del solo riassetto pedate). CI b4b9384:33npm PASS incluse sei gare, poi attesoarena1804non aggiornato a1772; corretta solo la costante esatta del test, produzione invariata. CI finale e stato nella PR80.


## Stato v0.98 — verifica dei rigori finali (Codex)

Base main636f4bb (PR80 unita). Fallimento intermittente di rigori-finali dopo il merge: stessa produzione già95/95verde su c9779a2, ma il test casuale pretendeva esito entro80frame. Riproduzione isolata192: palla respinta libera a1,05387m/s, chiusura fisica corretta alframe82,penT2,31667s. Solo test/versione/documenti: seediniziale1, reset192 e partita nuova; attesa esito massimo4s, assert originali conservati più esito fisico/penT<11 per escluderewatchdog. Non modificare la fisica o forzare una chiusura anticipata della respinta: perderebbe palo-gol/deviazione-gol. [Rapporto](docs/versioni/v098-rigori-finali-stabili.md), [prove](docs/verifiche/v098/README.md). Baseline80FAIL0!=1→82PASS; semi192 ripetuto e1/8 nei log. CI finale/stato nella nuova PR. Nessun src/public/controlli/GLB/rig/pesi/Plask/viso modificato, nessun merge/deploy.


## Stato v0.99 — beduina, sciarpa, avambracci; verifica v0.93-v0.98 (Claude Code)

Base main `db6cb8f` (v0.98), ramo `claude/gracious-rubin-rcvklk`. [Rapporto](docs/versioni/v099-beduina-sciarpa.md). Solo disegno: partita
simulata identica alla v0.98 (`aspetto --confronta`). Beduina e sciarpa rifatte (regole sopra); salti dell'avambraccio 3-4 per gesto
→ 0, sciarpa fuori dalla testa (prima dentro per 0,17 s), in partita 722 → 0 salti in 25 s. Fonti: tesi del Politecnico di Torino
(fasi della beduina e della sciarpa, tabella del tiro di schiena), nel rapporto.

Verifica del lavoro di Codex (v0.93-v0.98): difesa coordinata buona (liberi in parità entro 6,5 m 7,3 → 2,0 a partita), transizioni
e uomo in più conservati. **Da correggere: espulsioni 23,0 a squadra** (v0.92 10,6, vero 11; dal centro 37%, vero 66%; 85 azioni a
partita, vere 50): 8,3 a squadra per interferenza sul tiro libero (0 nella v0.92), perché dalla v0.94 chi subisce fallo riparte
nuotando (`autoBatti`), l'autore del fallo resta fermo nel fischio e 0,18 s dopo `controllaInterferenza` lo trova entro 1 m (0,45);
anche il difensore di Ale non può allontanarsi. Proposte ad Ale, da scegliere insieme: 1) espulsioni (difensore che si allontana
nuotando nel fischio, interferenza solo se ostacola), 2) corpo più naturale (giri oltre 300°/s 213 al minuto, passaggi nervosi tra
disteso e dritto 43 al minuto), 3) tattica in parità (azioni di 12,5 s contro 21, movimenti senza palla, lato debole). iPhone: con il
pubblico 3D fino a circa 149.500 triangoli, FPS da provare sul telefono di Ale.


## Stato v1.00 — esultanza in diretta, replay in tre riprese, dintorni di Punta Sant'Anna (Claude Code)

Base main `7ea1979` (v0.99), ramo `claude/gracious-rubin-rcvklk`. [Rapporto](docs/versioni/v100-replay-esultanza-recco.md). Solo
disegno e regia: partita simulata identica alla v0.99 (`aspetto --confronta`), attesa regolamentare del gol invariata (2,6 s più
1,2 s di ripresa). Regole sopra: replay del gol, dintorni, esultanza. Prove `npm run replay` (18 scenari in due direzioni e tre
schermi: esultanza in vista senza scatti, tre riprese con testa, mano e palla leggibili, angolature diverse, camera sopra la vasca)
e `npm run replay-ui`. Numeri: dal gol alla ripresa 10,58 s; palla almeno 4,18 px, testa dell'esultanza almeno 2,41 volte
quella della TV, tre riprese ad almeno 0,48 rad al rilascio (18 scenari); iPhone: esultanza con il marcatore suddiviso 44/149.235,
riprese fino a 54/147.545, gioco 67/148.655 e massimo 149.139 nelle sei viste. Prove: `npm run prove` 94/94 PASS in 21,1 minuti, verifica locale e su GitHub PASS. Dopo la prima CI su GitHub corretti un errore della tastiera
con la scritta GOL (tasto inviato alla finestra dal giocatore finto della verifica) e l'avvio lento della pagina nelle prove;
riferimenti delle immagini aggiornati dopo il controllo (erano della v0.91). Versione mostrata sempre con due cifre («v1.00»;
dalla v1.01 `npm version 1.N.0`, regola sopra). I tempi della CI di GitHub cambiano con la macchina (qui una partita senza disegno
costa uguale nella v0.99 e nella v1.00). Proposte aperte ad Ale: striscione «MILANO» → «RECCO»
(`arena.js`, file di Codex, cambia le foto), opzione del replay (completo, breve, spento) e le tre proposte della v0.99 (espulsioni, corpo più naturale, tattica in
parità).


## Stato v1.03 — accesso alla telecronaca nelle Opzioni

Base mainbb9da9f/PR85(v1.02 pubblicata), ramo `codex/v103-telecronaca-opzioni`, package1.3.0.
[Rapporto](docs/versioni/v103-telecronaca-opzioni.md), [mirata e fasi](docs/verifiche/v103/README.md).
Correzione avvio.js: pannello default disponibile senza URLspeciale, audio ancora opt-in; ogni flag0 disabilita tutto anche con
preferenza salvata vera. Nessun nuovo audio, evento o refactoring. Testesteso3statiPASS:14corpi/417RNG,67draw/148.999tri,
zero audio prima dell’attivazione;26clip dal pulsante e spegnimento, offline/pause invariati. Suite complete e CI ultimoSHA nellaPR.
Pacchetto vociv1.02 invariato:26clip/530.776BMP3, AlgiebaA/OrusB, cache24MiB; backlog narrativo/nomi/statistiche/rigori finali,
ascolto lungo, offline completo e iPhonefisico conservato. Nessun merge/deploy; nessuna generazione TTS o produzione massiva.


## Stato v1.04 — viso con i denti e sette esultanze dal pacchetto v12 (Claude Code)

Base main `bb9da9f` (v1.02) con la v1.03 di Codex unita dopo (`dec2b41`, PR86, telecronaca nelle Opzioni), ramo
`claude/gracious-rubin-rcvklk`, package 1.4.0. [Rapporto](docs/versioni/v104-viso-esultanze.md). Solo disegno: partita simulata identica alla v1.02
(`aspetto --confronta`). Regole sopra (Grafica: viso ed esultanze v1.04; replay del gol). Il modello del pacchetto non sostituisce il
nostro; del pacchetto restano nel repository solo il file con le esultanze (`dati-sorgente/modelli/pallanuotista-v12/`, con manifest
e SHA) e i dati estratti. Numeri: fogli delle sette esultanze in tre varianti (destro, mancino, altra porta) con bacino almeno 32 cm
sotto il pelo, polsi entro 7 cm dallo spazio inquadrato, camera al massimo 1,3 cm e 0,0145 rad per fotogramma; replay con tutte e
sette, testa nell'esultanza almeno 2,68 volte quella dell'azione TV; iPhone fino a 51/149.486 nei fogli, 54/146.786 nel replay,
67/149.127 nelle sei viste. Verifiche: lint PASS; `prove` 101/102 (fallito solo `tiro-registrato` con la vecchia prova della mano, PASS con la nuova);
dopo l'unione con la v1.03 12/12 PASS; `verifica --partite=0` cinque immagini entro la tolleranza (al massimo 0,02%); `replay`,
`replay-ui`, `aspetto` PASS; CI nella PR. Da provare da Ale sull'iPhone: FPS con `?fps` durante un gol. Proposte
aperte ad Ale: esultanza del portiere dopo una parata (le due clip del pacchetto), striscione «MILANO» → «RECCO», opzione del
replay, le tre proposte della v0.99 (espulsioni, corpo più naturale, tattica in parità).


## Stato v1.06 — mani delle esultanze, niente giro prima del tiro, chi fa fallo si allontana (Claude Code)

Base main `433b2f4` (v1.05, PR88), ramo `claude/gracious-rubin-rcvklk`, package 1.6.0.
[Rapporto](docs/versioni/v106-mani-tiro-espulsioni.md). Regole sopra: dita delle esultanze (Grafica), giro prima del tiro (Attacco
del computer), ripresa dopo fallo, fallo ordinario, interferenza e arbitro ritarato (Regole). Mani e bacino della palla protetta
sono solo disegno (partita identica alla v1.05 per queste parti, `aspetto --confronta`); giro del tiro e falli cambiano la partita.
Numeri: dita su 6048 mani (pugno meno chiuso 14° → 242°, scatto più grande 154° → 29°); spalle prima del tiro del computer nelle
scene ferme 146-153° fino a 2.581°/s → 38°, al massimo 732°/s; in partita entro 4 m dalla porta 185°, 2.910°/s → 128°, 848°/s
(valori mediani); 16 partite ITA–HUN: espulsioni 23,0 → 13,0 a squadra (per interferenza 8,3 → 0,2; dalla lotta al centro 37% →
67%), rigori 2,6 → 2,1, gol 18,9 → 15,1, tiri 44,0 → 40,1, azioni 84,6 → 72,5, superiorità trasformate 47,9% → 44,3% (dentro la
variazione nota), voci a posto 4 → 9 su 15. Verifiche: lint PASS; `prove` 104/105 (fallita solo `traiettorie`, che non riceveva
`GIRO_TIRO`; poi PASS); `verifica --partite=0` cinque immagini entro la tolleranza (al massimo 0,02%); `aspetto` PASS, iPhone fino a
64/149.484; CI nella PR. Restano: il giro verso la porta di chi protegge la palla con il difensore addosso (casi peggiori
1.500-2.250°/s all'avvio del tiro) e il ritmo (72,5 azioni, in parità da 14,3 s, contro 50 da 21 s). Prossimo: corpo più naturale
(v1.07). Proposte aperte ad Ale: tattica in parità (attacco più paziente, movimenti senza palla, aiuti e cambi sul lato debole),
carica rapida del tiro del computer, esultanza del portiere dopo una parata, striscione «MILANO» → «RECCO», opzione del replay.


## Stato v1.09 — corpo più naturale: dorso, palla dalla testa alla mano, busto protetto (Claude Code)

Base consegna `67f875a` sopra il main v1.07 (PR90 con la PR89), poi unito il main `3f9bc4c` con la v1.08 di Codex (PR91,
installazione come app, senza cambi al gioco); ramo `claude/gracious-rubin-rcvklk`, package 1.9.0. Primo punto dell'ordine di lavoro
della consegna di Codex («movimenti e orientamento», `docs/gameplay/CONSEGNA-CLAUDE-SPUNTI.md`, stato aggiornato lì).
[Rapporto](docs/versioni/v109-corpo-naturale.md). Solo disegno: partita simulata identica alla v1.07 (`aspetto --confronta`); regione
POSE di `computePose` identica (impronta `bd1833d8…`). Regole sopra (Nuoto e corpo: dorso; Gesti: palla dalla testa alla mano e busto
protetto). Prova nuova `npm run naturalezza` (in CI); strumenti `sonda-naturalezza` e `sequenza-naturalezza`. Numeri nelle scene
ferme (v1.07 → v1.09): dorso → nuoto 13,8° → 7,7° in un fotogramma, dorso → marcatura 15,5° → 4,1°; palla davanti → passaggio
37,6 → 23,5 cm, → tiro 28,7 → 17,7 cm; palla protetta → tiro del computer 1766 → 881°/s, → passaggio 1686 → 1367°/s.
In partita (2 gare): scatti del corpo disegnato 4477 → 2170 (inclinazione 1009 → 15, palla nel passaggio 2540 → 1374); spalle
prima del tiro con la palla protetta (90%) 1374 → 935°/s, tiro di polso 1028 → 1123°/s (carica di 0,04 s); dieci uscite dal dorso
con la testa che si sposta ancora 9-18 cm in un fotogramma, da rivedere. iPhone fino a 64/149.484. Verifiche: lint, `naturalezza`, 16 prove del disegno e `aspetto` PASS; `verifica --partite=0` cinque immagini entro la
tolleranza (al massimo 0,36%), anche dopo l'unione con la v1.08 (con `installazione` PASS); CI nella PR. Restano, perché cambiano il gioco (proposte ad Ale):
cariche corte del passaggio dal nuoto (0,18 s), con la palla protetta (0,08 s) e del tiro di polso (0,04 s), giri del fronte della
fisica a 630°/s, sfarfallio tra disteso e dritto (37,5 al minuto). Idea di Ale per le cariche più lunghe: «lo puoi anche far fintare nel mentre che
gestisce la direzione della palla»; «attualmente il giocatore che prende la palla in mano per tirare non finta» (da fare più avanti,
non ora). Prossimo punto della consegna: boa, passaggio e gioco senza palla.
Spunti di Ale del 5-7 dicembre, oltre ai 20 punti (finte nella carica e stili di finta, TIRO e SPRINT più distanti, tattica nella
scheda Tattica, menu tra i tempi e al time-out, telecronaca, tiro libero dopo un'espulsione, alza e tira, rigore arcade, controller tipo Backbone, tasti della tastiera): elenco,
stato e ordine confermato da Ale in [spunti-ale-dicembre-2026](docs/proposte/spunti-ale-dicembre-2026.md) (v1.11: finte nella carica e tasti).
Proposte aperte ad Ale: tattica in parità, esultanza del portiere dopo una parata, striscione «MILANO» → «RECCO», opzione del replay.


## Stato v1.11 — finte nella carica, stili di finta di Ale, cariche più lunghe, tasti (Claude Code)

Base main `e9458b0` (PR #92, v1.09), poi unito il main `cf48cc5` con la v1.10 di Codex (PR #93, icona; nessun cambio al gioco);
ramo `claude/v110-finte-tasti-179671412117013` (nato quando questa versione era la v1.10; il ramo della sessione aveva già la v1.09
unita e non si poteva riscrivere), package 1.11.0. [Rapporto](docs/versioni/v111-finte-carica-tasti.md), [foglio degli
stili](docs/immagini/v111-stili-finta.jpg). Spunti A, B, J (Shift) e primo passo di I del
[piano](docs/proposte/spunti-ale-dicembre-2026.md); regole sopra (Comandi; Gesti: finte v1.11; Attacco del computer: controfuga e
ripartenza v1.11, emerse dal primo giro delle prove). Cambia la partita. 16 partite ITA–HUN sulla build finale (v1.09 → v1.11;
vero): gol 16,6 → 15,8 (13,3), tiri 40,3 → 39,4 (33), tiri in gol 41,2 → 40,0% (40%), parate sui tiri nello specchio 44,8 → 46,9%
(con la sola carica più lunga 50,7%), espulsioni 14,7 → 13,6 (11), superiorità 46,9 → 46,3% (52%), rigori 2,1 → 1,8 (1,8), azioni
73,9 → 72,3 (50), palla in mano prima del passaggio 1,07 → 1,14 s; voci a posto 8 → 8 su 15; gol dal perimetro 18,6 → 22,8%, dal
centroboa 23,2 → 20,8%. Sonde: finta nella carica nel 5% dei tiri del computer (6 partite;
9% nelle stesse partite senza le correzioni: cambia chi tira a fine azione, quote per stile da 0,25 a 0,85, stime), tiri dopo una
finta 3% → 7%; spalle prima del tiro di polso 90% 1123 → 695°/s, scatti del corpo disegnato 2170 → 988. Verifiche: lint PASS; `prove` 106/111 al primo giro, 111/111 sulla build finale;
iPhone fino a 76/149.480, replay 54/146.786, sei viste 68/146.756; `verifica --partite=0`: azione e viste iPhone diverse per la
partita cambiata e TIRO/SPRINT più distanti, controllate, riferimenti della v1.00 aggiornati; CI nella PR. Risposte di Ale (8/12): tocco di TIRO senza finta e sprint su S
confermati; «secondo me il tiro fintato è più frequente, a volte capita che si finta e poi si passa la palla anziché tirare ma non saprei come gestirla»;
«in ripartenza i giocatori dovrebbero seguire gli schemi di apertura e dovrebbero essere meno di intralcio tra di loro»; «vai avanti con la PR perché voglio testare
tutte queste migliorie» (unione della PR #94 dopo la CI verde). Da provare: il Backbone in Opzioni → Prova dei tasti. Prossimo:
da scegliere con Ale tra finte nella carica più frequenti, ripartenza sugli schemi di apertura e v1.12 (F e G: niente tiro diretto
dentro i 6 m dopo un'espulsione, «alza e tira» dopo un fallo semplice fuori dai 6 m). Proposte aperte: tattica in parità, esultanza del portiere
dopo una parata, striscione «MILANO» → «RECCO», opzione del replay.
