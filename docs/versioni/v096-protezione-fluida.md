# v0.96 — continuità dell’azione e ambiente animato

Stessa PR79, versione **0.96.0**, base main `6f509a69` (PR78). Il primo commit `104e458` correggeva soltanto la protezione e non completava la richiesta di Ale. Questa estensione interviene sui quattro aspetti e aggiunge il pacchetto di pubblico/arbitro allegato da Ale. Nessun merge/deploy.

## Cambiamenti

- **Movimenti:** protezione della palla graduale al cambio lato, difensore e fischio; ritorno alla posa stabile verificato. La ricezione ora assorbe leggermente la presa: prima era calcolata e poi sovrascritta dal braccio d’attesa. Accenno0,18s/peso35%, interrotto da gesto o raccolta dall’acqua. Solo disegno: modello/rig/pesi/Plask/volto del giocatore conservati.
- **IA:** sul tiro rientrano gli occupanti attuali dei posti di copertura, anche dopo tagli/scambi. In superiorità resta l’indice previsto dal6contro5. Nessun riordino, teletrasporto o override umano; parametri globali conservati.
- **Controlli:** PASSA entro200ms dalla presa attesa conserva una sola intenzione per240ms e la direzione sullo schermo. Pausa, cambio controllo/identità, deviazione/intercetto, scadenza e altro comando la cancellano. Tenere il tasto non ripete passaggi.
- **Grafica:** riflessi distinti per acciaio, sedute, piastrelle, cemento e tessuti nello stesso atlante. Il pacchetto sostituisce pubblico disegnato e due arbitri statici con390tifosi animati, un arbitro3D a bordo vasca, sedute adattate e poggiapiedi.

## Pacchetto

Gli spettatori originali hanno8654–9068triangoli ciascuno:390copie complete supererebbero3milioni di triangoli. Il pacchetto originale è conservato in `dati-sorgente/spectator_crowd_complete.zip`, fuori dagli asset scaricati dal gioco. Il dimostrativo allegato non viene eseguito. `prepara-folla-v096.mjs` rasterizza4persone×9gesti×16frame in un atlante3072×2592. In partita si usano impostori animati, non390scheletri3D. Folla e98poggiapiedi:1956triangoli/2mesh. Dettaglio destinato allo sfondo, non ai primi piani. Si campiona `_p0` e si distribuiscono le fasi, invece di caricare tutte le varianti `_pN`.

`prepara-arbitro-v096.mjs` riduce l’arbitro7864→1984triangoli, conservando23ossa,8clip,3materiali, texture e cartellini. Un arbitro alto1,80m, piedi sul bordo a0,30m, segue la palla lungo il bordo lontano e si ferma per fallo, espulsione, rigore, gol/inizio. Il giallo esistente per simulazioni ripetute ha il suo gesto; il rosso resta nell’asset/API senza inventare una regola. Rigore assegnato distinto dagli esiti della serie. Pubblico: reazioni a gol, parate e inizio, poi attesa. Pausa/replay congelano l’ambiente insieme alla scena.

## Verifiche e limiti

[Dati, fasi e immagini](../verifiche/v096/README.md). Protezione36/36 contro12/36; ricezione24/24 contro0/24, escursione10,99cm/mano1,267m/s; hash J/ballW uguali prima/dopo nelle fixture visuali. Rientro436/436 contro374/436, inclusi96assert6v5 invariati. PASSA anticipato49scene+8prese di calibrazione reali, teso/morbido, D/S e due versi. Baseline fermata al primo caso fallito, non valutata su tutta la matrice.

20suite PASS prima del pacchetto; arbitro40casi Node, folla/materiali e6segnali WebGL PASS (fallo/espulsione dalle regole vere). Aspetto completo PASS: gambe0/7117,0/5500,0/1341. Scene misurate: iPhone64calls/135940tri, massimo nelle viste148948tri; due cambi73/142752, replay54/140230.14giocatori completi più comparse e arbitro. CI dell’ultimo SHA ed esiti finali nella PR/rapporto, distinti dalle fasi precedenti.

CI originale104e458:66comandi verdi, poi FAIL della fixture boa che aggiungeva il secondo difensore dopo il primo disegno. Ora entrambi sono preparati prima del disegno;40frame/assert conservati,48scene boa PASS. Riferimenti screenshot e tolleranze invariati.

Produzione: grafica/gesto-vista,pose,arena,scena,render; nuovi folla,arbitro,ambiente-animato; controllo,regole,ia,cronaca,main; public/modelli. Strumenti riproducibili, test, CI e documenti aggiornati. La cronaca offre ai nuovi ascoltatori un terzo argomento di soli metadati visuali.

Non fatto: volto/modello del giocatore, nuove modalità, pubblico interamente3D, secondo arbitro animato, taratura generale o certificazione di qualità professionale. Restano il giudizio di Ale sulle azioni umane e gli FPS sul suo iPhone; il browser di verifica non misura quel dispositivo.


Aggiornamento CI88a55c7:57comandi PASS, poi la vecchia fixture uomo-in-piu chiamava lo schema con palla già all’Ungheria (diagnosi locale confermata). Corretto solo il test: seme del gioco in window.__rnd separato dagli UUID Three e scena a possesso fermo mantenuta per frame, come uomo-v092; niente callback/replay/rigore precedente. Tutti gli assert/soglie conservati; prova uomo completa locale PASS. Produzione invariata rispetto88a55c7; nessuna nuova simulazione locale. La CI completa viene ripetuta dopo la correzione della fixture, con le sei gare previste dal workflow in ogni run; non sono una nuova taratura. Esito dell’ultimo SHA nella PR79.
