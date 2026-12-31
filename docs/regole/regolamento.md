# Regole in vigore: regole del gioco e arbitro

Allo scadere dei 28 s senza tiro il pallone resta dov’è. Se un passaggio o uno scarico è già partito, continua la propria traiettoria. La squadra avversaria deve arrivarci e battere. Cronometro di gara e di possesso ripartono alla battuta sul posto o quando il passaggio lascia la mano. Il battitore umano inattivo si batte la palla dopo una breve attesa. Nel frattempo chi ha perso palla può rientrare. Un tiro già rilasciato può ancora concludersi e la fine del quarto ha precedenza sulla rimessa.

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## Regole (World Aquatics 18 febbraio 2026; FIN 2026-27 non importato)
- Ripresa dopo fallo v0.94: eliminato lo spostamento istantaneo90cm del difensore. v1.06 (proposta della v0.99 accettata da Ale): al fischio si ferma solo chi ha subito il fallo; chi l'ha fatto smette di spingere e si allontana nuotando già durante il fischio (anche il difensore di Ale senza levetta; con la levetta decide Ale), gli altri continuano. L’AI arretra col movimento normale; controllo umano e interferenza reale conservati, verifica alla battuta/rilascio dopo il tempo naturale di arretramento. Chi batte può autobattersi la palla e riprendere a nuotare, ma deve poi passare prima di tirare anche fuori6m. Il vincolo appartiene a identità/possesso/periodo, resta sull’autopresa e termina con tocco altrui o nuova ripresa. Piccolo saltello della palla nel palmo solo visuale, nessuna geometria nuova.
- Inizio di ogni tempo: scatta il giocatore di movimento disponibile con Velocità più alta, davanti al centro della propria porta; portiere temporaneamente laterale, rientro nuotato dal fischio. Countdown immobile, nessun bonus alle statistiche; input e CAMBIA del giocatore prevalgono sullo scatto assistito. Espulsioni e cambi reali conservati.
- Espulsione tra i tempi: residuo conservato, pozzetto durante lo scatto; tempo effettivo dal primo tocco. Fallo ordinario: ferma solo la vittima, l'autore si allontana (v1.06), tagli e controllo degli altri continuano; al controfallo la nuova squadra ha diritto alla battuta dal fischio. Dalla v1.50 (Ale) chi ha la palla la lascia al fischio e si allontana di poco; il difensore più vicino alla palla in quel momento la raccoglie e la passa a chi ha subito il fallo oppure al portiere, che batte il tiro libero (`restituisciSuControfallo`, `restituzione-controfallo.js`); dalla v2.33 quasi sempre al portiere, vedi sotto. Se il più vicino è proprio chi batte, la prende e batte lui. La partita riprende dalla presa effettiva. Rigore su fallo effettivo entro6m e gol probabile; ricevere davanti al marcatore non basta. Tiro giàiniziato ostacolato da dietro: attenderne l’esito, senza cancellarlo alla fine del periodo.
- Campo 25 m, porta 3 × 0,90 m; linee 2, 5 e 6 m. Possesso 28 s, 18 s dopo espulsione, angolo, rigore senza cambio o rimbalzo
  ripreso dall'attacco; dopo un tiro respinto il cronometro resta fermo finché qualcuno riprende palla. Espulsione 18 s (rientro
  anticipato su gol o palla riconquistata), terzo fallo grave = fuori per il resto della partita (entra un sostituto); cambi
  illimitati.
- Rigore v0.84 (Ale; `RIGORE_TIRO`, `controfalloRigore`): la palla parte dall'acqua e il movimento è continuo: fermo a braccio carico
  oltre mezzo secondo vero (v1.57: `RIGORE_TIRO.fermo` = 0,5 × `SPEED`) = controfallo, palla al portiere avversario (nella serie finale rigore sbagliato). Dalla v2.29 vale solo quando il rigore lo tira il computer contro il computer: per chi gioca il movimento non si ferma mai e, tenendo premuto troppo, la palla va fuori. Dalla v1.43 il pallone galleggia dal lato della mano dominante. Prima del via il braccio è quasi disteso e il palmo poggia sopra la sfera. Nel gesto la mano raggiunge la parte inferiore, alza la palla dietro la testa e si distende verso la porta. L’animazione vale anche per i rigori finali. La scelta personale della presa iniziale e la spalla già ruotata in attesa, previste nella v0.88–0.90, sono superate.
- Rigore dai 5 m. Schieramento v0.90 (Ale; `RIGORE_SCHIERA`, `setupPenalty`): sulla linea dei 6 metri, ad almeno 3 m dal tiratore, i 2
  difensori più vicini al dischetto (dentro, uno per lato) e al massimo 2 attaccanti (fuori); gli altri a coppie affiancate a metà campo,
  appena nella metà di chi tira, pronti alla controfuga se il rigore è sbagliato; nella serie finale nessuno vicino al tiratore. Tiro libero: dentro i 6 m si passa, fuori si può
  tirare subito; area di porta (2 m, fino a 2 m oltre i pali): attaccante dentro l'area davanti alla linea della palla = fallo.
  v1.13 (Ale, spunto F: «un giocatore che ha subito fallo da espulsione può tirare in porta anche dentro i due metri e fare gol. Per me
  dovrebbe passarla a un compagno»): anche dopo un'espulsione chi ha la palla batte un tiro libero (`exclude` in `regole.js`): il gesto
  in corso si ferma e dentro i 6 m, anche dentro i 2 m, deve passare, per Ale e per il computer (prima `exclude` non lo segnava).
  ALZA E TIRA v1.13 (Ale, spunto G; `ALZA_TIRA`; 7/12: si tengono i 6 m): dal fallo semplice fuori dai 6 m il computer in buona
  posizione (fino a 9,5 m, porta di fronte, linea di tiro libera) appena riparte il gioco si alza e tira in un solo movimento, senza
  finta, circa una volta su quattro (di più con Potenza e Precisione alte, di meno da lontano; sonda v1.13: 19 tiri diretti in 4
  partite, circa 2 a squadra per partita, 2 gol). La pressione del contrasto di disturbo finisce con il fischio: prima, a tempo
  fermo, alla ripresa chi batteva non poteva tirare (né il computer né Ale). Per Ale TIRO con il tiro libero
  fuori dai 6 m è un alza e tira: niente finte, e tenuto a braccio carico oltre 1,15 s veri (v1.57: `ALZA_TIRA.tenuta` = 1,15 × `SPEED`) è controfallo (palla agli avversari,
  `controfalloTiroLibero`). Il difensore che si avvicina e ostacola resta l'interferenza della v1.06 (espulsione).
  v2.23: l'alza e tira ha il suo gesto (`docs/regole/corpo-gesti.md`) e, con il sì di Ale, la palla parte dal punto in cui la mano disegnata la lascia. Dalla v2.38 il
  corpo cade dalla parte opposta al braccio che tira: 0,58 m da quella parte e 0,84 sull'acqua (0,74 da stanco; `ALZA_TIRA.stacco`, `puntoStacco` in `tiri.js`). Carica 0,40 s
  (prima 0,25); anche il tocco di TIRO è il gesto intero. Mira, forza e regole sono quelle di prima.
  v2.78: quel gesto e quel punto di partenza restano ai campioni con estro (`alzaDaCampione`); tutti gli altri fanno il movimento del rigore e la palla parte dalla mano
  come in ogni tiro. Tempi, mira, forza e controfallo non cambiano.
  I compagni che entrano troppo presto sotto i2m rientrano nuotando (v0.68), senza correzioni istantanee delle coordinate; il controllo di permanenza irregolare vale per tutti.
  Fuori dal fondo: angolo se tocca per ultimo il portiere o se lancia la squadra che difende; tiro murato da un difensore di
  movimento = rimessa del portiere; fuori di lato = tiro libero agli avversari di chi ha toccato per ultimo. Nessun tempo per
  superare la metà campo; passare indietro e al portiere è permesso; fallo per chi rinuncia apposta al possesso. Uno scarico nello spazio negli ultimi secondi resta una palla giocabile fino al fischio. Time-out 2 a
  squadra, solo in possesso, ripresa da metà campo; rigori finali nei tornei.
- Rigore di chi gioca (v2.74, `docs/regole/comandi.md` e `docs/regole/portiere-parita.md`; prima v1.18, v1.80, v2.02 e v2.29): resta la procedura del regolamento (schieramento, fischio, palla dall'acqua, movimento continuo, tiro entro i tempi). Chi tira sceglie da fermo in acqua; alzando il dito l'arbitro fischia e parte un solo movimento di 0,82 s. Chi para sceglie il punto e il momento dello slancio. Riferimento: nei tornei internazionali d'élite si segna il 77-80% dei rigori (Lupo e altri, Int. J. Performance Analysis in Sport 11(2), 2011); nel gioco chi tira negli angoli segna il 75-78% (180 tiri, rilascio fino a 0,2 s prima o dopo il momento giusto).
- Rimessa laterale (v1.50, Ale; `RIMESSA`, `rimessaDallaPanchina` in `rimessa-laterale.js`): non si nuota più a recuperare la palla. Per 0,6 s si vede la palla uscire, poi chi batte è già nel punto di uscita, sulla linea interna alla corda; batte il più vicino a quel punto e può essere anche il portiere, che resta dov'è, ma solo se è dietro il punto (verso la propria porta). Dal bordo più vicino (di lato, o dietro la porta per il portiere) la panchina gli passa la palla con un breve arco e, quando arriva nella mano, si batte il tiro libero: 1,3 s in tutto invece di 3,5-5,4. Il cronometro resta fermo; prima del taglio la levetta guida ancora chi batte e i difensori possono rientrare; il tiro libero e il nuovo possesso sono assegnati all'arrivo della palla. La decisione sull'ultimo tocco del portiere o del muro e i 18/28 secondi restano quelli della regola sulla palla fuori.
- Time-out v0.83 (Ale; `schieraTimeout`, `TIMEOUT`): alla ripresa la palla è al portiere a metà campo (nella propria metà), i compagni
  sono già nei posti dello schema di parità o superiorità scelto nella metà campo avversaria e i difensori sul loro uomo. La posizione pre-fischio della palla non sposta lo schieramento; il portiere passa al compagno libero e
  torna in porta nuotando. Il computer lo chiama dopo un break di tre gol subiti, dopo tre espulsioni in 2 minuti, all'inizio del 7
  contro 6, quando è stanco e nell'ultimo minuto e mezzo pari o sotto di un gol appena ripresa la palla.
- Arbitro: espulsioni dalla lotta al centro (crescono con l'azione; quota misurata nella sezione Stato), contrasto a tre livelli, sfondamento, vantaggio
  in controfuga, simulazione e interferenza sul tiro libero. Il semplice anticipo battuto al centroboa non è un fallo.
  Fallo tattico v1.74 (World Aquatics 2026, art. 10.1.5: un fallo fatto solo per fermare l'attacco è espulsione; `FALLO_TATTICO` e
  `contropiedeAperto` in `regole.js`, prova `npm run manuale-controfuga`): in ripartenza, con al massimo un difensore davanti a chi porta
  palla e a più di 6,5 m dalla porta, il fallo da dietro è espulsione 8 volte su 10, di lato 5, di fronte 2 (di più o di meno secondo
  Disciplina e arbitro). Stesso metro per il computer e per il terzo tocco di CONTRASTA quando non prende la palla (v2.58); prima chi giocava se la cavava quasi sempre.
  Palla a fianco v1.76: chi nuota spingendo la palla non la tiene in mano (art. 2.18), quindi toccarla è regolare; resta espulsione
  impedirgli di nuotare con il corpo (art. 10.1.4.1). Chi va davvero sulla palla non fa fallo tattico (art. 10.1.5).
  Allontanamento in dorso v1.28 (Ale: «si gira a stile per allontanarsi ... un giocatore vero si allontanerebbe utilizzando il dorso
  seduto anche perché non deve staccare gli occhi dalla palla»): chi ha fatto fallo arretra sempre con la bicicletta guardando la palla
  (`targetDopoFallo` con `indietro`, `muoviVerso`), anche se marcava chi ha la palla: prima quella regola lo faceva girare a stile
  libero, di spalle alla palla (6 casi su 8 nella prova). Il disegno lo mette nel dorso seduto mentre si allontana davvero, pieno da
  0,9 m (`arretraDopoFallo` in `grafica/pose.js`, fuori dalla regione POSE). Stessa distanza in 1,5 s (0,87-0,96 m). Prova `npm run fallo-dorso`.
  Interferenza v1.06 (`INTERFERENZA`, regole 2026 parte sesta 10.1.1 e 12.7.2.1): chi si allontana senza ostacolare non è mai espulso;
  entro 1 m l'espulsione (45 volte su 100, `ARBITRI.interferenza`) arriva solo se ostacola: davanti a chi batte nella direzione del
  gioco, a contatto sotto 0,85 m, braccio alzato, contrasto o slancio. Dietro, fermo e con il braccio giù l'arbitro lascia giocare.
  Arbitro ritarato v1.06 (16 partite): lotta al centro `ESPULSIONI.centro` 9 → 5,2, contrasti 0,21 → 0,15, `ARBITRI.palleggio`
  0,28 → 0,13, `RIGORI` 0,45/0,25/0,5 → 0,27/0,15/0,3; espulsioni 23,0 → 13,0 a squadra (66,7% dal centro, procurate nel 21,9% delle
  azioni in parità, vero 22%; il totale è alto per le troppe azioni), rigori 2,6 → 2,1.
- Espulso che nuota al pozzetto dietro il proprio fondo sul lato delle panchine e rientra solo da lì; cambio dal pozzetto senza «cinque»; cambi volanti con il cinque, immediati
  dopo gol, time-out e tra i tempi; il computer cambia chi scende sotto il 34%; consigli di cambio mai in difesa né nei primi 90 s.
- Cambio volante in transizione (v1.43, `PANCHINA`; zona e ingresso dalla v1.50). Dalla v1.50 (Ale; World Aquatics 2025, art. 18) il sostituto entra in acqua dietro la propria linea di porta (1,2 m oltre, `ingresso`) e nuota nella corsia fra parete e corda. Il cambio vale solo con il tocco delle mani fuori dall'acqua, fra la linea di porta (da 1,5 m, `zonaMin`) e la metà vasca (11,6 m, `distZona`, il limite). Il punto lo sceglie `scegliZonaCambio` secondo l'azione: quello che porta prima il giocatore fresco dove si gioca (tempi dei due nuotatori e distanza dalla palla; in difesa vicino alla porta, in attacco vicino alla metà vasca). Chi arriva prima aspetta l'altro; si danno il cinque e poi il sostituto attraversa la corda. Dalla v1.87, a parità di tempo, il punto è quello dove i due arrivano insieme (attesa al massimo 0,2 s nella prova).
  Il cambio viene proposto in transizione (palla da meno di 7 s o nella propria metà), mai ad attacco impostato né in difesa, per il
  giocatore e per il computer (che aspetta in coda); il sostituto appena entrato riceve la palla solo a 8,5 m dalla porta
  d'attacco (`sostitutoLontano`, v1.20: prima 10,5 m; vale anche per i passaggi che fanno partire uno schema); a gioco fermo con i cambi liberi il computer cambia subito fino a due giocatori sotto il 45%.

## Dopo il controfallo: palla al portiere e tutti già in movimento (v2.33, `CONTROFALLO`)

Ale: «per il controfallo la palla venga passata principalmente al portiere e non a un compagno»; «i giocatori, tutti, sia attacco sia difesa, già si muovono per impostare l'azione successiva»; «almeno un giocatore … deve battere il fallo».

- **Chi batte**: il difensore più vicino alla palla la raccoglie e la passa al portiere: quel passaggio è la battuta, quindi il portiere riceve a gioco aperto e può lanciare subito. Il portiere è scelto se è entro 14 m dal punto del fallo (`portiere`) e non è uscito più di 4 m oltre (`oltre`). Se è lui il più vicino la prende e batte lui. Più lontano batte, come prima, chi ha subito il fallo, con il tiro libero.
- **Gli altri**: autore e vittima restano fermi 0,3 s (`fermo`, prima 0,55), poi ognuno va dove andrà nell'azione dopo (`bersagliDopoControfallo` in `ia.js`: gli stessi posti dell'attacco e della difesa a gioco aperto, calcolati come se la palla fosse già di chi batte). Chi ha preso palla a più di 13 m dalla porta avversaria (`ripartenza`) parte in controfuga dal fischio, e alla ripresa la controfuga continua. Chi l'ha persa torna a difendere.
- Cronometri fermi fino alla ripresa, come prima. Prova `npm run controfallo-portiere`, misura `npm run sonda-controfallo`.

## Ripresa dopo il fallo in attacco: nessun blocco (v1.73)

Mentre il battitore va a prendere la palla in acqua, chi le sta entro 1,1 m gli fa posto, compagni e avversari (`lasciaLaPalla` in `restituzione-controfallo.js`). Dopo 4 s la raccoglie anche da più lontano, 25 cm in più ogni secondo (dalla v2.33 vale anche per il difensore che va a prenderla per passarla). Prima tre corpi intorno alla palla potevano lasciare il gioco fermo per sempre. Prova `npm run manuale-boa`. Presa la palla, chi si trova sulla strada fra lui e il punto del fallo si sposta di lato (`liberaLaStrada`, v1.76); se per 2 s non avanza può battere un po' più avanti.
