# Verifiche v0.95

Base main abc41b40, codice v094 già unito e verificato; baseline riusata da [v094](../v094/sonda-finale.json), senza nuove simulazioni duplicate. Stessi semi33/40, quattro tempi da180s, RAF e rig originali, GPU solo per foto. Diagnostica di due gare per versione, non bilanciamento generale8/16.

## Scene mirate

Nuova suite:2geometrie,2ripieghi,2preparazioni con copertura selezionata/in possesso (attesa e ripresa senza salti),12chiamate P con difensori mobili,8servizi alla boa,12uscite. D/S, entrambe le direzioni, pressing/M e lettura in ritardo. Le12preparazioni possono essere chiuse dalla difesa: non sono automaticamente dodici azioni da gol.

Confronto isolato del seguito di un'uscita: stesso test sul vecchio root v094, quattro finestre aperte senza conclusione; sul nuovo codice tutte4con passaggio, presa e tiro effettivi. Otto chiusure, incluso aiuto alle spalle, restano rispettate. Quattro occasioni aperte alla boa servite con presa, quattro corridoi chiusi evitati. Nelle integrazioni fisiche non si impongono passaggi, tiri o spostamenti dopo l’avvio. Geometrie e ripieghi sono invece fixture isolate, con posizioni dichiarate: non sono presentate come sequenze di partita.

## Fasi e correzioni

Primo giro mirato4/5PASS, con6/89casi schemi falliti; successive riprove1/2 fino al finale2/2PASS. La prima geometria lasciava il bloccante ancora fuori dal punto e spostava il difensore dopo la scelta dell'uscita: ora il positivo rappresenta entrambi arrivati e la difesa già in chiusura. Quando il punto partecipa al P è ancora avanzato; il secondo schema viene testato dal mezzo (C), senza ripristinare la posizione del punto e senza ridurre il vincolo di due tentativi. Se impiegata, anche la copertura viene preparata nella fixture geometrica.

La diagnosi ha individuato anche un'uscita a6,52m, oltre la soglia utile6,5: corrette le mete e aggiunto il controllo condiviso della distanza, senza toccare precisione/potenza. La guardia del corridoio di tiro riusa quella dell'occasione larga già esistente. Revisione statica: corretto il caso che ignorava un aiuto alle spalle e il ripiego che tornava a un percorso scartato; nuove scene negative coprono entrambi. Il test anti-ritorno distingue vicinanza da pressione effettiva, aggiungendo il controllo della prima e conservando l'azzeramento nella seconda. Soglie e asserzioni storiche conservate, fixture dichiarate.

Sonda iniziale: il primo contatore dei passaggi delle scene leggeva il tempo di volo come identità e duplicava i frame; corretto sul contatore reale dei passaggi prima dei confronti finali. Nessun risultato della sonda iniziale è attribuito al finale.

## Correzione emersa in partita e chiusura

La prima serie completa è82/82PASS; il campione successivo non ha prodotto servizi del blocco. La diagnosi ha individuato una preparazione che veniva interrotta da un passaggio al preparatore o dalla ricezione dell'uomo appena mandato a coprire il centro. Ora la semplice circolazione CPU rispetta i preparatori e il bloccante durante tutta la sua durata, sosta compresa; un'occasione palese prevale comunque e la scelta umana resta libera. La copertura può ricevere e restare selezionata senza essere spostata automaticamente o annullare il P.

Riprove dopo questa correzione:7/7PASS (passaggi, mira, servizio boa, entrate reali, ritmo, schemi, coordinamento) e3/3controlli finali (gioco fermo, nuoto coerente, replay). Le82prove precedono l'ultima correzione: non sono dichiarate tutte rieseguite sul definitivo; CI completa dell'ultimoSHA nella PR. Queste fasi sono distinte nei log. Aggiunte due scene che riproducono proprio la copertura in possesso e selezionata, nei dueversi. Le ultime scene hanno38casi per categoria, oltre alle89verifiche schemi già esistenti.

## Partite, immagini e prestazioni

Il candidato precedente a P con punto/copertura e correzione anti-ritorno è separato dal definitivo. Conteneva una ricezione/tiro associati a un blocco senza contatto osservato: non dimostra un contatto causale né è il dato finale.

La sonda fotografica v095 attende un servizio reale CPU verso uno dei due partecipanti del blocco: scatti0/0,25/0,5/1/2s di RAF, con tempo di gioco separato e camera originale. Ricezione/tiro non imposti. Se non arriva un servizio, non si inventa una sequenza. Contatori del campione v094 conservati; cambia soltanto la scelta degli scatti.

## Chiusura sul runtime finale

Il candidato 3 aveva tre ricezioni ma zero tiri: le foto mostrano servizio prematuro durante la sosta, presa e scarico. Non è presentato come azione riuscita. Da qui la riserva del bloccante per tutta la durata, sprint esistente sull'uscita e riferimento conservato fino a ricezione/conclusione dopo il servizio reale. I quattro positivi isolati iniziano con scadenza del riferimento a +0,3 s, prima dell'arrivo del passaggio, e verificano anche questa correzione.

Sul definitivo **9/9 suite PASS** ([log](mirate-definitive.log): servizio boa, integrazione, nuoto coerente, gioco fermo, replay, passaggi, ritmo, schemi e coordinamento), oltre a **tre controlli Node PASS** (portiere, traiettorie, rimesse), **lint PASS** e **aspetto completo PASS**. Una ripetizione anticipata, temporaneamente sovrapposta al precedente confronto immagini, è stata interrotta a 3/9: non è conteggiata come PASS e non fornisce prestazioni. Tutti i giri finali successivi sono seriali. Le 82 prove complete precedenti non sono attribuite al runtime finale: CI intera e sei gare standard sull'ultimo SHA nella PR.

## Due gare definitive

[Dati grezzi](partite-finali.json), [confronto calcolato](confronto.json), [provenienza/hash](provenienza.json). I candidati 1/2/3 sono separati, senza commit runtime autonomi: non attribuire i loro numeri al finale.

| Misura | v094 | v095 finale |
| --- | ---: | ---: |
| Passaggi | 850 | 872 |
| Ritorni senza progresso | 197 (23,18%) | 140 (16,06%) |
| Passaggi negli ultimi 3 s | 10 | 8 |
| Possessi scaduti | 0 | 0 |
| Blocchi / contatti osservati | 32 / 19 | 26 / 15 |
| Blocchi con ricezione / tiro | 0 / 0 | 3 / 3 |
| Altre entrate / ricezioni / tiri | 71 / 3 / 2 | 72 / 2 / 1 |
| Servizi alla boa | 78 (9,18%) | 89 (10,21%) |
| Gol / tiri | 28 / 70 | 25 / 66 |
| Tempo schierato | 654,97 s | 579,43 s |
| Tempo con almeno una coppia sotto 1 m | 41,37 s (6,32%) | 28,08 s (4,85%) |
| Tempo con almeno una coppia sotto 1,6 m | 121,68 s (18,58%) | 92,68 s (16,00%) |

I tre tiri dal blocco appartengono al seme 33; nel seme 40 nessuna uscita conclude. Le altre entrate ricevono e concludono meno: risultato misto. I 26 P effettivamente partiti sono un nuovo metadato; la baseline non distingue il tipo di chiamata, quindi non consente un confronto P prima/dopo. Il contatore grezzo sperimentale `preparazioniAnnullate` è inattendibile e non usato: [errore della sonda e correzione](nota-contatore-preparazioni.md). Runtime e altre misure non ne dipendono. Hash della sonda alla cattura distinto dalla correzione successiva.

## Ispezione e budget finali

[Sequenza finale](../../immagini/v095/sequenza.jpg), [metadati](../../immagini/v095/sequenza.json): servizio a Iocchi Gratta, presa a +0,25 s, tiro entro +1 s, respinta e recupero difensivo a +2 s. Distanza al tiro 6,33 m, punteggio invariato 0–1. Nessun contatto del blocco osservato in questa specifica sequenza: non prova causalità del contatto. Il nome storico dei file contiene “entrata”, ma `ruoloSequenza` è `uscita`. La [sequenza del candidato 3](../../immagini/v095/candidato3-servizio-prematuro.jpg) è diagnostica e non contiene un tiro.

Aspetto completo PASS: gambe fuori acqua 0/7333 verticale, 0/5549 nuoto, 0/1286 misto. [Sei viste finali ispezionate](../../immagini/v095/aspetto.jpg). iPhone 844/667: 59 chiamate / 132388 triangoli; vista nuoto laterale 49/145396. Foto reali della sequenza 55–56 chiamate, massimo 146336 triangoli. Due cambi reali massimo 68/139200, 14 corpi completi più due comparse. Replay massimo 49/136678, 14 corpi completi. Tutto sotto 100/150000 nelle scene misurate; FPS su iPhone fisico non misurati.

`verifica --partite=0`: controlli funzionali PASS; cinque confronti immagini bloccanti FAIL e **ispezionati** nel [foglio finale](../../immagini/v095/confronti.jpg): menu 4,78%, scatto 0,74%, azione 56,58%, iPhone piccolo 34,26%, grande 34,95%. Menu/scatto presentano differenze di rendering già documentate; l'azione cambia anche per simulazione e momento del gol/replay. Interfaccia leggibile nelle viste iPhone. Riferimenti e tolleranze conservati; CI screenshot non bloccante già su main, invariata. Queste immagini non dimostrano qualità artistica professionale né assenza di difetti visivi preesistenti.

Nessuna nuova prova facciale, merge o deploy. Restano giudizio di Ale sul campo, FPS del telefono fisico e bilanciamento generale.
