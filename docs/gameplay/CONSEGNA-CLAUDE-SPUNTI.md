# Consegna a Claude Code — spunti delle telecronache e lavoro restante

Ale chiede a Claude Code di continuare le integrazioni. Documento aggiornato il 5 dicembre 2026 dopo l'unione della PR #90.

## Punto di partenza e scopo

Repository: alessandrofarre1-wq/pallanuoto-3d. Main verificato: be8ba35aacb8f7009366f5f70b9746d915984ae4, merge della PR #90, versione 1.07/package 1.7.0. La nota storica di Claude «prossimo corpo più naturale v1.07» precede questa unione: la v1.07 è già occupata. Per la prossima PR usare la versione successiva al main effettivo, senza assegnarla in anticipo. Scaricare comunque il main più recente e leggere PR aperte/unite, diff locale e CLAUDE.md prima di modificare: Ale lavora con entrambi gli agenti. Preservare modifiche locali e lavoro concorrente.

Leggere nell'ordine:

1. CLAUDE.md aggiornato e questa consegna.
2. [PR #90](https://github.com/alessandrofarre1-wq/pallanuoto-3d/pull/90): esiti finali del codice combinato.
3. [Rapporto v1.07](../versioni/v107-portiere-parita-integrazione.md) e [rapporto Claude v1.06](../versioni/v106-mani-tiro-espulsioni.md).
4. [Audit originale dei 20 interventi](spunti-telecronache-audit-v106.md): la tabella fotografa la v1.05, non lo stato corrente; le correzioni v1.06/v1.07 sotto la aggiornano.
5. [Misure finali v1.07](../verifiche/v107/README.md).

L'obiettivo di Ale è la sensazione di giocare una vera partita, concentrandosi su movimenti, scelte dell'IA, controlli e grafica. Prima rendere credibili questi aspetti. Tornei, nuove modalità e scenette complesse sono proposte successive e non devono ritardare il nucleo del gioco. Le 15 fonti forniscono spunti: non sono misure biomeccaniche né dati sufficienti per inventare valutazioni individuali.

## Cosa è già stato fatto: conservare

- Claude, PR #89/v1.06: mani delle esultanze con forme naturali; tiro diretto dalla posa caricata Plask; bacino della protezione con segno corretto; limite di rotazione GIRO_TIRO e carica che attende l'orientamento; autore del fallo che si allontana già durante il fischio, anche umano senza levetta; interferenza solo se ostacola; motivi di espulsioni/rigori e nuova taratura arbitrale.
- Codex, PR #90/v1.07: portiere da due posizioni visibili della palla dopo il rilascio, senza destinazione finale nascosta; occlusione numerica 3D e sagoma fisica presente durante l'acquisizione; acquisizione assorbita nella reazione esistente; limite delle mani 7 m/s applicato al raccordo effettivo, dopo il sorteggio.
- Un difensore stordito non è più considerato un muro disponibile. Nessun nuovo requisito artificiale di orientamento per impedire un contatto ammesso dalla fisica.
- Superiorità/inferiorità sul confronto degli effettivi: 6v6 distinto da 5v5/4v4 e da 6v5/6v4/5v4. Statistiche e braccio del muro coerenti. Conservate marcature vive, controllo umano e intenzione del preset al rientro nello stesso possesso.
- Anche il secondo raccordo del fronte durante tiro/carica da nuoto rispetta GIRO_TIRO=6 rad/s. Nuovi 40 casi, massimo circa 344°/s, oltre alle prove di Claude conservate.
- Risolto il FAIL del test attacco: la scena spostava gli atleti ma lasciava la palla sul tiro precedente, annullando subito la ripartenza. Corretta solo la preparazione della scena, senza cambiare corsie IA o soglie. Ora distanza minima 2,11 m e compagno vicino al portatore 15/123 campioni.

Non ripristinare il vecchio crossZ perturbato per la lettura del portiere, le interferenze per sola vicinanza o il conteggio della superiorità dalla sola presenza di un escluso. Non confondere il vecchio checkpoint Codex chiamato v1.06 con la v1.06 di Claude: il primo è confluito nella v1.07.

## Ordine di lavoro consigliato

1. **Movimenti e orientamento:** completare il corpo più naturale già individuato da Claude: giri della protezione, raccordi nuoto/verticale, preparazione/passaggio/finta. Isolare disegno e fisica; niente ricostruzione del modello o delle clip di Ale. Servono sequenze vere, non soltanto un limite numerico.
   **Stato v1.09 (Claude):** fatti, solo disegno e partita identica: uscita dal dorso in 0,3 s (anche mentre la mano va incontro al passaggio), palla dalla testa alla mano lungo tutta la pesca e dal punto dove è disegnata, busto protetto che si scioglie fino al rilascio (anche nel tiro Plask diretto). Prova `npm run naturalezza` in CI, sonda `sonda-naturalezza` e sequenze vere prima/dopo con `sequenza-naturalezza`. Restano, perché cambiano il gioco e vanno decisi con Ale: cariche corte del passaggio dal nuoto (0,18 s) e con la palla protetta (0,08 s) e del tiro di polso (0,04 s), giri del fronte della fisica a 630°/s, sfarfallio tra disteso e dritto. [Rapporto v1.09](../versioni/v109-corpo-naturale.md).
2. **Boa, passaggio e gioco senza palla:** punti 4, 9 e 5 sotto, per ottenere linee utili e liberare davvero chi deve ricevere e tirare. Correggere una lacuna misurata per incremento.
3. **Transizioni e difesa coordinata:** punti 8 e 6; poi completare l'organizzazione numerica del punto 7 senza rifare quanto esiste.
4. **Ritmo e bilanciamento:** diagnosticare perché le azioni sono troppe e brevi, misurando scelte, tempi e disponibilità dei ricevitori. Non abbassare mira, potenza o arbitro per nascondere decisioni sbagliate. Proporre ad Ale una scelta concreta quando serve cambiare un comportamento tattico o un controllo già concordato.
5. Solo dopo gli aspetti del nucleo: fatica più profonda, profili specialistici e reazioni contestuali. Le modalità P2/P3 rimangono in coda.

**Aggiornamento del 7 dicembre 2026 (Ale):** nuovi spunti oltre ai 20 (finte nella carica e stili di finta, tasti TIRO/SPRINT,
tattica nella scheda Tattica e menu tra i tempi, telecronaca, tiri liberi, rigore arcade), con l'ordine proposto, in
[spunti-ale-dicembre-2026](../proposte/spunti-ale-dicembre-2026.md).

## I 20 spunti: stato, lavoro e verifica

Le priorità P0–P3 sono quelle della proposta. Non significano che il sistema sia assente o che occorra riscriverlo.

### 01 — Portiere: percezione, posizione e recupero (P0)

**Già presente:** posizione, uscita, altezza, contatto fisico, presa/respinta, reazione alle finte e recupero. La lettura post-rilascio è corretta in v1.07.
**Da fare:** partire da casi reali di seconda conclusione, uscita, visuale coperta e risposta alle finte; migliorare dove si dimostra una scelta sbagliata. La schermatura attuale usa torace/testa, senza braccia o campo visivo. La previsione non anticipa futuri urti, rimbalzi o rotazione; una revisione della traiettoria richiede nuova lettura. L'anticipo dei passaggi mantiene il percorso precedente.
**Verificare:** tiri vicini/lontani, destra/sinistra, portiere avanzato/arretrato, visuale libera/coperta, respinta e secondo tiro. Mai conoscere in anticipo il vero punto finale o rendere obbligatoria una finta per segnare.
**File:** lettura-portiere.js, parata-portiere.js, decisione-parata.js, fisica.js, ia.js.

### 02 — Varietà e biomeccanica dei tiri (P0)

**Già presente:** beduina, sciarpa, palombella, rimbalzo, diagonale e tiro di prima intenzione. Controtempo e tiro sotto braccio sono parziali; il tap-in volontario distinto manca.
**Da fare:** controllare scelta del gesto, lato del marcatore e orientamento; poi rifinire rilascio, traiettoria e controllo al volo. Beduina senza girata completa, rimbalzo vicino al portiere, palombella tesa legata all'uscita e alla preparazione. Un tap-in deve derivare da un contatto possibile, non da una correzione automatica della palla verso la rete.
**Verificare:** corpo e palla sincronizzati, mani D/S, tiri sotto pressione e liberi, tiro/sbaglio/parata/legno; stessa regola per umano e CPU. Conservare modello, rig e intera animazione Plask di Ale, senza mani rovesciate.
**File:** tiri.js, profili-traiettorie.js, palla.js, grafica/schiena-vista.js, grafica/tiro-plask-vista.js.

### 03 — Finte efficaci e fluide (P0)

**Già presente:** sei stili, lato, abbocco e rendimento decrescente. Tolta in v1.07 la lettura del punto d'arrivo nascosto.
**Da fare:** correggere raccordo iniziale troppo rapido, ritorno alla carica e torsioni residue in casi reali; collegare la scelta del rilascio allo spostamento osservabile del portiere/difensore, senza aggiungere bonus duplicati.
**Verificare:** prima finta e ripetizioni, tenuta/rilascio rapido, due mani e versi, avversario che abbocca o resta composto. Niente avvitamento, blocco infinito o obbligo di fintare da soli davanti al portiere.
**File:** finte.js, regole.js, tiri.js, grafica/pose.js, grafica/tiro-plask-vista.js, taratura.js.

### 04 — Duello centroboa–marcatore (P0)

**Già presente:** anticipo, conquista di posizione, ricezione, girata, disciplina e falli.
**Da fare:** rendere coerente l'uso degli attributi disponibili di forza, tecnica ed equilibrio nelle fasi del duello. Distinguerne identità, specialità e posto occupato. Modellare linea di passaggio, controllo e possibilità reale di girata; niente rigore automatico alla ricezione.
**Verificare:** marcatore dietro/fianco/anticipo, boa forte o non specialista, mancino/destro; ricezione, tiro, palla persa, fallo e scarico sensato. Nessuna girata nel difensore quando l'altro lato è libero; niente affollamento indiscriminato.
**File:** lotta.js, centroboa.js, entrate.js, tiri.js.

### 05 — Movimenti senza palla, entrate e blocchi (P0)

**Già presente:** tagli A/B/C/P, coperture, chiamate e blocco con uscita.
**Da fare:** rivalidare il corridoio d'uscita quando il tagliante riceve prima del termine previsto; far liberare, ricevere e concludere davvero uno dei due giocatori del blocco. Gli altri ricoprono gli spazi lasciati. Preservare entrate 3→5 dopo passaggio a2, specchio 3→1 con appoggio a4 e compatibilità della mano, 2 sul palo e mezze entrate dalle ali. Il portatore legge il vantaggio e l'aiuto difensivo, senza passaggi o gol garantiti.
**Verificare:** pressing/M/zona, entrambi i lati e mani, ricezione anticipata/tardiva, aiuto/cambio difensivo, tiro/scarico/perdita e rientro. Il cambio possesso non riordina istantaneamente gli occupanti.
**File:** entrate.js, chiamate-attacco.js, ia.js:aggiornaBlocco, difesa-coordinata.js.

### 06 — Pressing, zona M, aiuti e consegne (P0)

**Già presente:** assetti selezionabili, aiuti e cambi di marcatura, gestione del cambio volante; falso muro durante stun corretto in v1.07.
**Da fare:** raffinare lettura di entrante/uomo battuto, coordinamento di chi aiuta e copertura del lato lasciato. Nel falso centro, distinguere cambio di marcatura tempestivo da aiuto/raddoppio se ormai in ritardo. Durante sostituzione avversaria aiutare sul centro, senza seguire l'uscente alla panchina.
**Verificare:** un aiuto non trascina tutta la difesa sulla palla; nessun vuoto o doppione; recupero con tempo di nuoto reale. Pressing torna pressing quando serve, zona resta zona; non sovrascrivere permanentemente la scelta umana per un adattamento temporaneo.
**File:** difesa-coordinata.js, difesa-cambi.js, ia.js, muro.js, situazione-numerica.js.

### 07 — Superiorità: 4-2, 3-3 e numeri ridotti (P0)

**Già presente:** disposizioni, rotazioni e chiamate. V1.07 riconosce correttamente gli effettivi; 5v5/4v4 non attivano schemi che richiedono sei atleti.
**Da fare:** organizzazione specifica del 6v4, oggi basata sui posti esistenti, e relativi adattamenti difensivi; valutare doppio centro, pali, mancini e vantaggi locali senza moltiplicare pulsanti. Esclusione del portiere ancora separata dal conteggio degli uomini di movimento.
**Verificare:** 6v5, 6v4, 5v4, 5v5, 4v4, rientri simultanei e cambio possesso. Nessun sesto atleta virtuale o doppione. Il contatore storico delle superiorità conta esclusioni, non opportunità: serve una strumentazione distinta prima di interpretare quella percentuale come efficacia tattica.
**File:** uomo-in-piu.js, schemi.js, ia.js, situazione-numerica.js, statistiche.js.

### 08 — Controfughe e transizioni (P1)

**Già presente:** 1v0, aperture del portiere, corsie, rimorchio e passaggio lungo; 2v1/3v2 letti soprattutto tramite vantaggio aggregato.
**Da fare:** scelta esplicita sul vantaggio locale 2v1/2v2/3v2, occupazione delle corsie e rinuncia quando la difesa si ricompone. Il difensore deve dover scegliere; niente passaggio indietro che annulla un'occasione palese.
**Verificare:** apertura base e apertura del2, portatore di movimento o portiere, due versi, rimorchio, perdita/rientro, nessuna coppia affiancata o compagni fermi intorno al portatore. Il caso corretto nel test attacco era una fixture errata, non prova di un bug nelle corsie da riscrivere.
**File:** ia.js:contropiede/contropiedeTarget, controfuga.js, regole.js:giveBall.

### 09 — Passaggi, ricezioni e scelta del destinatario (P1)

**Già presente:** mano/acqua, lungo, scarico, anticipo del movimento e tiro al volo.
**Da fare:** allineare la velocità usata per stimare il rischio al volo reale; considerare orientamento, mano e controllo del ricevente. Rendere selezionabile la boa sul touch evitando che la mira scelga l'ala lontana sulla stessa direttrice. Valutare linea libera, pressione, distanza e intenzione del giocatore.
**Verificare:** passaggio umano alla boa da1/5 e posizioni esterne, difensore in anticipo, palla sull'acqua o sulla mano, ricevente in moto, assist al palo e intercetto. Nessuna ricezione automatica attraverso un corpo, né obbligo di premere più tasti per un passaggio normale.
**File:** tiri.js:humanPassTarget/bestPassTarget/passLaneRisk/tipoPassaggio/doPass, fisica.js, input.js.

### 10 — Attributi specialistici (P1)

**Già presente:** attributi del database con derivazioni e limiti documentati.
**Da fare:** definire quali dati già disponibili sostengono rapidità di rilascio, ricezione, elevazione, anticipo, recupero/rilancio e disciplina. Derivazioni dichiarate o dati nuovi attendibili; non assegnare nuovi rating ai singoli da una frase di telecronaca o dal nome famoso.
**Verificare:** differenze comprensibili fra specialisti a parità di situazione, senza cambiare artificialmente la velocità globale o trasformare tutto in un bonus all'overall.
**File:** strumenti/rose-dal-database.mjs, dati delle rose, docs/riferimenti/valutazioni.md.

### 11 — IA contestuale al risultato (P1)

**Già presente:** ultimi 120 s, scarto ±2, budget del possesso, timeout e pressione.
**Da fare:** utilizzare rendimento osservato, stanchezza e opportunità per scegliere rischio e sviluppo dell'azione; eventuale adattamento al portiere avversario solo dopo eventi sufficienti e confermati. Distinguere difesa di un vantaggio e ricerca di rimonta.
**Verificare:** parità, -1/-2 e +1/+2 a 2 min/30 s/ultimo possesso; niente tiro immediato senza costruzione, rinuncia a giocare o oscillazioni di schema a ogni frame. Conservare timeout validi soltanto nelle condizioni previste dal regolamento.
**File:** ritmo-attacco.js, ia.js, regole.js, partita.js.

### 12 — Fatica differenziata (P1)

**Già presente:** una stamina influenza nuoto, contrasti, tiro, pressing e portiere.
**Da fare:** progettare nuoto/gambe/affaticamento muscolare come componenti distinte soltanto se producono scelte reali; elevazione, muro, potenza e duello devono restare coerenti. Non aggiungere tre barre permanenti sul telefono. Preservare la barra sempre visibile del selezionato.
**Verificare:** pressing prolungato, sprint, portiere alto, recupero, panchina e nuova entrata; effetti progressivi, stessi principi per CPU e umano. Richiede taratura propria, non tre moltiplicatori arbitrari.
**File:** fisica.js, lotta.js, tiri.js, panchina.js, taratura.js.

### 13 — Sostituzioni e disponibilità della rosa (P1)

**Già presente:** cambi volanti, ruoli, freschezza, terzo personale; consiglio umano considera anche due personali, CPU soprattutto stamina/disponibilità.
**Da fare:** integrare rischio disciplinare, specialità e momento dell'azione nella scelta CPU senza ignorare sicurezza della sostituzione e ruolo da coprire. Conservare il lavoro di difesa durante il cambio avversario.
**Verificare:** due cambi, identità uscente/entrante, marcatore del centro, rientri fra i tempi, terzo fallo, portiere e controllo umano; nessun teletrasporto o marcatura verso il bordo. Budget grafico anche con due riserve visibili.
**File:** panchina.js, giocatori.js, pozzetto.js, difesa-cambi.js.

### 14 — Replay ed esultanze contestuali (P1)

**Già presente:** esultanza prima del replay, tre riprese e sette clip del marcatore; mani migliorate da Claude.
**Da fare:** scegliere reazione in base a gol decisivo/pareggio/ampio vantaggio; portiere e panchina se gli asset disponibili lo consentono. Ispezionare prima le clip esistenti del pacchetto, senza rifare viso o rig. Reazione a errore e recupero dopo parata sono sviluppi separati.
**Verificare:** selezione coerente con punteggio/tempo, replay saltabile, camera leggibile, palla e gesto sincronizzati, audio compatibile, limite grafico nei primi draw e durante cambi.
**File:** replay*.js, grafica/esultanza-registrata.js, dati/esultanze-v12.js, grafica/replay*.js.

### 15 — Comandi tattici dell'allenatore (P1)

**Già presente:** preset, modifiche in pausa, chiamate in azione e tre schemi di superiorità.
**Da fare:** rifinire leggibilità ed esecuzione dei comandi esistenti prima di nuovi menu. Le scelte touch durante l'azione compaiono nel momento utile e scompaiono alla chiamata; il gioco continua e i passaggi umani restano manuali.
**Verificare:** iPhone piccolo, bersagli 44 px, nessuna copertura della palla o conflitto con CAMBI, perdita possesso e pause. Non reintrodurre TAGLIO sul touch o una sequenza garantita di passaggi/gol.
**File:** chiamate-attacco.js, schemi.js, menu.js, uomo-editor.js, hud.js, input.js.

### 16 — Serie di rigori (P1)

**Già presente:** nei tornei, cinque alternati, chiusura anticipata, oltranza, eleggibilità e fisica reale.
**Da fare:** correggere solo lacune dimostrate; una modalità autonoma è un'estensione distinta e di priorità inferiore al nucleo. Non ricostruire il sistema esistente come nuova funzionalità.
**Verificare:** procedure, espulsi/sostituzioni, alternanza, parate e termine partita; conservare rigori-finali e rigori-reali.
**File:** rigoriFinali.js, partita.js, regole.js.

### 17 — Memoria storica dei tornei (P2, successivo)

**Già presente:** campagne, risultati, medaglie e salvataggi locali.
**Da fare:** archivio tra edizioni di marcatori, record, precedenti e statistiche dell'utente; formato versionato e migrazione senza perdere salvataggi. Strutture configurabili solo dopo aver verificato i formati già presenti.
**Verificare:** ripresa, esportazione/importazione, più edizioni e aggiornamento versione. Nessuna storia reale inventata delle nazionali.
**File:** tornei.js, menu.js, salvataggi.

### 18 — Premiazioni e celebrazioni (P2, successivo)

**Già presente:** premiazione illustrata nell'interfaccia.
**Da fare:** eventuale cerimonia 3D con coppa/podio/medaglie, riutilizzando gli asset e come progetto separato. Non farne dipendere la chiusura delle correzioni di partita.
**Verificare:** vincitori/sconfitti corretti, saltabile, ripresa del menu e budget iPhone.
**File:** tornei.js, menu.js, replay/presentazione e asset disponibili.

### 19 — Personalità tattica degli allenatori (P2, successivo)

**Già presente:** strategie comuni, senza profili distinti degli allenatori.
**Da fare:** preferenze leggibili per centroboa, pressing, ritmo e rischio, applicate a scelte situazionali, senza bonus nascosti ai giocatori. L'utente deve conservare il controllo del proprio schema.
**Verificare:** stesse rose e condizioni, differenze riconoscibili e adattamento al risultato senza cicli o squilibri gratuiti.
**File:** ia.js, ritmo-attacco.js, schemi e dati tattici.

### 20 — Challenge e revisione video (P3, futuro)

**Già presente:** replay del gol come presentazione; non è revisione arbitrale.
**Da fare:** prima definire casi realmente contestabili, autorità decisionale, limiti d'uso e regole WA adottate; poi snapshot/ripristino di stato, cronometro, possesso e sanzioni. Nessun errore arbitrale casuale aggiunto per creare suspense.
**Verificare:** decisione confermata/corretta, limiti esauriti, ripresa coerente e assenza di doppio evento statistico/audio.
**File:** regole.js, partita.js, replay.js, statistiche.js; sottosistema attualmente assente.

## Vincoli e metodo per ogni incremento

- Meno di100 draw call e meno di 150.000 triangoli, anche due cambi e replay; 14 corpi completi. Ale ha già rifiutato deroghe. Misurare, non certificare FPS iPhone da un computer remoto.
- Stile cartoon; modelli, rig, dita e clip Plask di Ale da preservare. Non rimodellare faccia/denti per questi interventi. Grafica separata da p.J/ballW, che influenzano il gioco; una modifica solo visiva deve lasciare la partita identica.
- Camera unica in diretta, velocità unica, controlli tiro/finta/rilascio e stamina selezionato concordati; UI pulita e CAMBI basso centro. Tattica selezionata distinta dall'aiuto temporaneo. Stesso trattamento delle regole per umano e CPU.
- Numeri di posizione distinti da calotte e identità. In parità:1/2destra,3centro,4/5sinistra,6centroboa. In superiorità la numerazione di Ale parte da destra:1ala destra ai2m,2esterno palo destro,3esterno sinistro,4ala sinistra ai2m,5palo destro ai2m,6palo sinistro ai2m. Usare le corrispondenze già presenti in schemi.js/uomo-in-piu.js, non nuovi indici inventati.
- Regolamento corrente WA 18/02/2026, campo 25 m, possesso 28 s e reset/espulsioni 18 s; non introdurre regole di vecchie telecronache (per esempio un tiro libero diretto dai 5 m al posto della linea adottata dal motore).
- Prima riprodurre la lacuna, misurare e scegliere un intervento circoscritto; scene reali per mani/versi/pressioni e sequenze leggibili con ricezione, conclusione o perdita/rientro. Nessun test indebolito per avere verde, nessuna taratura globale per coprire un errore tattico.
- Separare verifiche geometriche, visive e partite complete. I fogli finali v1.07 denominati “nuoto” sono al momento di un gol e mostrano postura verticale: non usarli come prova del nuoto.
- Leggere la procedura di CLAUDE.md aggiornata. Contenere consumo e duplicazioni, una sola istanza Chromium pesante locale; salvare ogni partita completata. Riferire onestamente PASS/FAIL, avvisi immagini e fase/SHA delle misure. Nella v1.07 la suite completa è stata fatta una volta in CI su richiesta di contenere tempi/usage: non dichiarare una seconda corsa locale completa.
- Documentare decisioni, file, versione, misure e non fatto in CLAUDE.md, storia, rapporto e passaggi. Una PR per incremento verificabile; non fare merge/deploy al posto di Ale.

## Prima consegna utile di Claude

Leggere lo stato attuale, scegliere la prima lacuna concreta di movimento o del duello boa/passaggio, documentare una riproduzione breve e correggerla preservando v1.06/v1.07. Consegnare un prima/dopo leggibile, verifiche pertinenti e una PR dal contenuto limitato. Aggiornare questa lista a completamenti reali: “presente” non equivale a naturale o rifinito.

v1.09 (Claude): consegnato il punto 1 dell’ordine di lavoro per le parti di solo disegno (sopra). Il prossimo punto è il 2, boa, passaggio e gioco senza palla.
