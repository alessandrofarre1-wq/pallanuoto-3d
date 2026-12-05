# Spunti delle telecronache: confronto con il gioco

**Per continuare dopo PR90 unita:** [consegna attuale a Claude, tutti i20spunti](CONSEGNA-CLAUDE-SPUNTI.md). Questa tabella resta l’audit storico della base v1.05; non va letta come elenco di bug tutti ancora presenti.

Audit del codice su `main` **433b2f4 / v1.05**, precedente alle modifiche della v1.06. La proposta di Ale autorizza un'integrazione progressiva: prima correggere lacune dimostrabili, poi misurare gli effetti. Il documento distingue ciò che esiste già dagli sviluppi ancora da fare.

Le osservazioni riportate dalle quindici fonti sono spunti tecnici; i video non sono stati analizzati qui fotogramma per fotogramma. Timestamp, frequenze, coefficienti biomeccanici e priorità proposte non diventano misurazioni scientifiche. Le regole adottate restano World Aquatics **18 febbraio 2026**: campo 25 m, possesso 28 s, reset ed espulsioni 18 s. Fonti di stagioni diverse non cambiano automaticamente questo regolamento.

## Riallineamento dopo PR89

Main43b7246/v1.06 di Claude migliora mani/esultanze, posa Plask del tiro, giro e carica, allontanamento al fallo, interferenza reale e taratura espulsioni/rigori. Sono conservati nella v1.07; la tabella seguente resta la fotografia dell’audit iniziale v1.05. Il campione Codex8+8 su quella base è storico, non il bilancio del combinato. L’incremento attuale aggiunge lettura visiva del portiere, muro disponibile, effettivi relativi e parità ridotta; [fasi e limiti v1.07](../versioni/v107-portiere-parita-integrazione.md). Nessun nuovo corpo/rig o modifica del ritmo per completare questi punti.

## I venti interventi

I riferimenti indicano il codice della base analizzata. «Presente» significa che la funzione richiesta ha già un percorso eseguibile; non certifica che il comportamento sia ottimale in ogni partita.

| # | Priorità | Intervento | Stato sulla base | Evidenza e lacuna concreta |
|---|---|---|---|---|
| 1 | P0 | IA e posizionamento del portiere | Parziale | `ia.js:gkTarget`, `parata-portiere.js`, `decisione-parata.js`: posizione, uscita, sagoma, reazione, contatto, respinta/presa e recupero esistono. `fisica.js:gkFinta` usa però `crossZ`, già perturbato dall'errore del tiro; manca percezione della palla schermata. |
| 2 | P0 | Varietà e fisica dei tiri | Parziale | `tiri.js`, `profili-traiettorie.js`, `palla.js`, `grafica/schiena-vista.js`: beduina/sciarpa, palombella, rimbalzo, diagonale e prima intenzione esistono. Tap-in come deviazione volontaria distinto assente; controtempo e tiro sotto braccio sono coperti solo in parte. |
| 3 | P0 | Finte realmente efficaci | Presenti, con lacuna nella lettura | `finte.js`, `regole.js:finta`, `taratura.js:FINTA_*`: sei stili, firma, direzione, abbocco e rendimento decrescente già attivi. Eliminare l'informazione privilegiata del punto d'arrivo; evitare altri bonus sovrapposti. |
| 4 | P0 | Duello centroboa–marcatore | Parziale | `lotta.js`, `centroboa.js`, `entrate.js`: anticipo, posizione, girata, disciplina, controllo e falli esistono. Forza/equilibrio non entrano esplicitamente in alcuni vantaggi e recuperi del duello; servono scene accoppiate prima di cambiare i coefficienti. |
| 5 | P0 | Movimenti senza palla | Presenti, da rifinire | `entrate.js`, `chiamate-attacco.js`, `ia.js:aggiornaBlocco`: tagli A/B/C/P, coperture, blocco e uscita esistono. La ricezione anticipata del tagliante può avviare l'uscita senza rivalidarne il corridoio. |
| 6 | P0 | Pressing, zona M e aiuti | Presenti, con incoerenze | `ia.js`, `difesa-coordinata.js`, `difesa-cambi.js`, `muro.js`: consegne, aiuti temporanei e controllo umano esistono. `muroSu` conta anche un difensore stordito, al quale la fisica vieta il muro: il portiere può lasciare un palo confidando in lui. |
| 7 | P0 | Schemi 4-2 e 3-3 | Presenti, numeri ridotti parziali | `uomo-in-piu.js`, `schemi.js`, `ia.js`: schemi e rotazioni già eseguibili. `manUp` guarda l'esclusione avversaria senza confrontare gli effettivi: 5 contro 5 può risultare superiorità per entrambi. Il 6 contro 4 usa ancora la struttura generale e una difesa a quattro poco adattiva. |
| 8 | P1 | Controfughe intelligenti | Parziale | `ia.js:contropiede`, `vantaggioAttacco`, `riceventeApertura`, `controfuga.js`: 1 contro 0, corsie, rimorchio e lungo già presenti. 2 contro 1 e 3 contro 2 sono letti con vantaggio aggregato; 2 contro 2 non ha una scelta dedicata. La rinuncia non valuta esplicitamente una difesa ormai ricomposta. |
| 9 | P1 | Passaggi e ricezioni | Parziale | `tiri.js:tipoPassaggio/doPass`, `fisica.js`: acqua/mano, anticipo mobile, scarico e lungo esistono. La stima del rischio usa una velocità diversa dal volo reale; la presa è prevalentemente geometrica e non distingue pienamente orientamento e tecnica del ricevente. |
| 10 | P1 | Attributi specialistici | Parziale | `strumenti/rose-dal-database.mjs`, `docs/riferimenti/valutazioni.md`: attributi già derivati da osservazioni, con limiti dichiarati. Mancano dati individuali attendibili per introdurre nuovi rating di presa o biomeccanica: non inventarli dai commenti. |
| 11 | P1 | IA contestuale al risultato | Presente, adattamento parziale | `ritmo-attacco.js`, `ia.js`: gestione degli ultimi 120 s, scarto ±2, budget dei possessi, timeout e pressione già presenti. Non esiste un allenatore che apprenda sistematicamente il rendimento avversario. |
| 12 | P1 | Fatica differenziata | Parziale | `fisica.js`, `tiri.js`, `lotta.js`: energia influenza nuoto, contatti, tiro, pressing e portiere. Le tre riserve separate per nuoto/gambe/muscoli non esistono; richiedono un progetto e una taratura propri. |
| 13 | P1 | Sostituzioni e rosa | Parziale | `panchina.js`, `giocatori.js`, `pozzetto.js`: ruolo, freschezza, cambi volanti e terzo personale esistono. Il consiglio umano considera due falli personali; l'IA preventiva usa soprattutto stamina e disponibilità. |
| 14 | P1 | Replay ed esultanze contestuali | Parziale | `replay*.js`, `grafica/esultanza-registrata.js`: tre riprese e sette esultanze del marcatore già integrate. La scelta non distingue pienamente gol decisivo, pareggio o larga vittoria; reazioni del portiere e della panchina da sviluppare. |
| 15 | P1 | Comandi tattici dell'allenatore | Presenti | `schemi.js`, `menu.js`, `chiamate-attacco.js`, `uomo-editor.js`: preset, modifiche in pausa, chiamate in azione e tre schemi di superiorità esistono. Migliorarne prima efficacia e leggibilità; non aggiungere pulsanti duplicati. |
| 16 | P1 | Serie di rigori | Presenti nei tornei | `rigoriFinali.js`, `partita.js`, `regole.js`: cinque alternati, chiusura anticipata, oltranza, eleggibilità e fisica reale. Un'eventuale modalità autonoma è distinta dalle serie già funzionanti. |
| 17 | P2 | Memoria storica dei tornei | Parziale | `tornei.js`, `menu.js`: campagne, risultati, medaglie e salvataggi locali presenti. Archivio esteso di record, marcatori e precedenti tra edizioni da progettare; non inventare una storia reale delle nazionali. |
| 18 | P2 | Premiazioni e celebrazioni | Parziale | `menu.js` e interfaccia dei tornei: premiazione illustrata dopo partita/replay. Cerimonia tridimensionale con atleti, podio e coppa assente. |
| 19 | P2 | Personalità degli allenatori | Assente | Le strategie e le regole CPU sono comuni; non sono profili di allenatori distinti. Richiede personalità leggibili e verificabili, senza modifiche arbitrarie alle capacità dei giocatori. |
| 20 | P3 | Challenge e revisione video | Assente | `replay.js` è presentazione del gol, non revisione arbitrale. Servono casi contestabili, autorità decisionale, limiti d'uso e ripristino dello stato/cronometro coerenti con il regolamento scelto. |

## Primo incremento autorizzato

La v1.06 affronta la lettura del portiere, la coerenza del muro e il riconoscimento degli effettivi dopo esclusioni. Prima della verifica questi sono **interventi in corso**, non funzionalità certificate.

- Informazioni del tiro osservabili dopo il rilascio, senza usare il punto finale già calcolato dall'errore di mira; schermatura numerica tridimensionale, senza nuovi corpi o geometria.
- Un difensore incapace di murare non deve essere considerato una copertura certa dal portiere.
- Distinguere 6 contro 6, 6 contro 5, 6 contro 4 e parità ridotta; conservare identità, posti vivi, marcature e controllo umano, senza teletrasporti. Non equivale ancora a un nuovo copione completo per il 6 contro 4.

Gli altri interventi rimangono nel backlog sopra. Nessun cambiamento a GLB, rig, Plask, viso, esultanze, telecronaca, camera o controlli è necessario per questo incremento. Restano vincolanti meno di 100 chiamate grafiche e meno di 150.000 triangoli, con 14 corpi completi, anche durante cambi e replay.

## Verifiche previste

Scenari accoppiati con stessi dati e sorteggi: variare solo metadata nascosti, schermatura, lato, esclusioni o disponibilità del muro. Controllare tempi di reazione, contatto fisico, mani finite e velocità limitata, corpi non attraversabili, rientri, assegnazioni senza duplicati e rispetto del controllo umano. Confrontare inoltre partite complete con semi comuni prima/dopo; non compensare scelte sbagliate alterando mira o potenza globali e non attribuire significato statistico a piccoli scarti senza campioni sufficienti.

Il campione iniziale è stato interrotto dal riavvio dopo tre partite, senza riepilogo completo: quei soli punteggi non costituiscono un bilancio. Il confronto successivo usa semi nuovi e un checkpoint esterno per salvare ogni partita completata, così un'eventuale ripresa non richiede di rigiocarla. Esiti e limiti reali saranno riportati nel rapporto della release e nella PR.
