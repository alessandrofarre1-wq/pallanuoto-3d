# Regole in vigore: squadre, tornei, valutazioni

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## Squadre, tornei, valutazioni
- 24 nazionali; giocatori veri dal database di Ale (`npm run rose-db`, metodo in `docs/riferimenti/valutazioni.md`), nomi veri
  autorizzati; statistiche 40-99 che cambiano davvero le prestazioni. Rose v0.86 (Ale): tutti i convocati della nazionale in almeno un
  torneo del database (nessuno escluso per ritiro), doppioni uniti; in partita 14 (regole World Aquatics 2026: 12 di movimento e 2
  portieri) scelti dal gioco: titolari i più forti nel ruolo, in panchina una riserva per ogni posto (`listaPartita`, anche secondi
  ruoli); nella schermata Squadre tutti i disponibili, scambio panchina ↔ altri, «Scelta automatica»; formazione e lista ricordate per
  nazionale (per id). Tornei: 15 convocati proposti dal gioco e scelti prima della prima partita (2-3 portieri), a ogni partita i 14 tra
  i convocati. Prova `npm run rose`.
- Statistiche in partita v0.89 (riequilibrio; `taratura.js`): Velocità, Precisione e Potenza piene, con gli effetti minimi della
  specifica di Ale (v0.16: tra un 90 e un 60 +15-20% di velocità in sprint, circa il doppio dei tiri nello specchio, palla da circa 20
  a 25 m/s; prova `npm run statistiche`). Errore di mira `MIRA`: 0,52 + ((90 − Precisione)/30)^3,2 × 1,45 (piatta tra 75 e 90: un 75
  sbaglia 1,24 volte un 83; ripida sotto 70; fino a 0,15 a 99), per tutti i tiri × 1,3 (`MIRA.globale`). Le altre voci (Riflessi,
  Posizione, Uscita, Difesa, Passaggio, Forza, Resistenza, Disciplina, Visione) negli effetti continui pesano 0,6 attorno a 75
  (`STAT_PARTITA`, `pesata`); soglie, scelte tra compagni, schede e valutazioni con le statistiche vere.
- <a id="estro-v225"></a>Estro v2.25 (Ale: «ci sono giocatori che hanno più estro: quindi fanno dribbling o tiri più creativi»; `estro.js`, `ESTRO`): da 0 a 1, ricavato da Precisione (35%), Visione (25%), Velocità (15%) e gol veri a partita (25%, 2,4 = il massimo, con 4 gare in più al divisore per chi ne ha poche); senza presenze contano solo le statistiche. Nessun voto messo a mano. Da 0,70 c’è la girata di schiena da fuori: dieci giocatori su 482 (Mandic; Sanahuja, Granados, Valera, Biel, Larumbe; Argyropoulos; Manhercz, Zalanki, Nagy Akos). L’atleta della carriera e i club usano le stesse statistiche. Per tutti, quanto spesso il computer prova dribbling e torsione.
- Valutazione della squadra v0.88 (Ale: «le valutazioni delle squadre dipendono dai giocatori che le compongono»; `ratingLista`): media
  dei 14 della partita come scendono in acqua, i 7 titolari con la valutazione nel loro posto e peso doppio; scegliere tra più giocatori
  non dà mai una squadra peggiore. Le valutazioni dei giocatori sono quelle del database (tolto il riporto al ranking della v0.86); il
  ranking (`forza`) resta per le fasce e le partite simulate dei tornei. Nella partita singola si sceglie la rosa (`ROSE_TORNEI`,
  `roseTornei`): tutti i disponibili o i convocati della Coppa del Mondo 2026, degli Europei 2026 o dei Mondiali 2025 (se ce ne sono
  almeno 9 con un portiere), ognuna con la sua valutazione; la scheda della squadra e il confronto usano la valutazione.
- Mondiali (24 disponibili, 16 estratte per fasce, la scelta di Ale sempre dentro) ed Europei (16), campagna salvata tra le gare,
  bacheca e premiazione.
- Dalla v2.37, in Carriera si sceglie l’età iniziale (16–45 anni), insieme a club, nazionale, ruolo, mano forte e calottina.
  L’editor si apre alla creazione. Il profilo così configurato veste club e nazionale. Dal pulsante con il nome dell’atleta si consulta il profilo e si può iniziare una nuova carriera dopo conferma.
  Altezza, peso e definizione sono parametri distinti. La tinta delle sopracciglia è indipendente dai capelli.
  Il numero scelto dall’utente ha precedenza fra i convocati. La stagione determina l’età corrente e il mercato determina il club.
- Carriera del giocatore (v1.44, Ale 20/12: «Cominciamo a mettere su una versione base e poi ci costruiamo sopra»; scelte: da
  giocatore, nazionali di oggi, atleta da creare, stagione con calendario, crescita, obiettivi e voto; `carriera.js`, `CARRIERA`,
  schermate in `carriera-vista.js`). Atleta con nome, cognome, ruolo, mano, numero e nazionale; 18 anni; 62 nelle tre statistiche
  chiave del ruolo, 58 resistenza, 60 disciplina, 50 le altre. Stagione: la propria nazionale e le 5 più vicine per `forza`, girone
  di sola andata (5 giornate, 15 gare, punti 3/1/0), le altre gare simulate con il caso della carriera salvato nello stato. In ogni
  gara l’atleta entra nella lista dei 14 al posto del più debole del suo reparto (portieri o movimento) ed è titolare nel posto del
  suo ruolo; niente rigori sul pareggio. Voto da 4 a 10 a mezzi punti: 6 + 0,7 a gol − 0,05 a tiro sbagliato − 0,5 a fallo grave,
  + 0,4 vittoria / − 0,3 sconfitta; portiere (almeno metà gara) + 0,12 a parata − 0,15 a gol subito; niente voto sotto 2 minuti
  senza azioni. Esperienza: 25 per punto di voto sopra il 5, 8 a gol (2 a parata), 10 alla vittoria, 40 per obiettivo; ogni 100
  un livello e +2 a una statistica chiave a turno (massimo 99). Obiettivi: 5 gol (4 alla boa, 30 parate in porta), voto medio 6,5,
  primi tre posti. Una carriera alla volta, salvata nel dispositivo (`pallanuoto-carriera`); nuova stagione con un anno in più.
  Dalla v1.48 la stagione della v1.44 è sostituita dalla carriera nel club (voce seguente); il voto segue le pagelle dalla v1.67 e dalla v3.01 i punti di crescita si assegnano in Carriera. Per la scala dei voti vedi `voto.js` più avanti.
- Carriera nel club (v1.48, Ale: «chi fa la carriera sceglie un club e fa il campionato, la champions league e il mondiale o gli
  europei o le olimpiadi (queste ultime 3 dipende dall'anno)»; stato `versione: 2`). Alla creazione si sceglie anche il club, uno dei
  14 di Serie A1 (`CLUB_CARRIERA`). La stagione `anno` va da settembre 2026 (2026-27) all’estate dopo e apre i suoi tornei di `tornei.js` con
  semi presi dal seme della carriera. Serie A1 sempre. Champions se il club partecipa: nel 2026-27 i gironi veri, poi i 14 club stranieri più le
  prime 2 della A1 appena finita (`qualificateChampions`, `CARRIERA.champions`) con un nuovo sorteggio (4 fasce per forza, club della
  stessa nazione in gironi diversi). Con la nazionale (`impegniStagione`): Europei a gennaio degli anni pari (solo nazionali europee),
  d’estate Olimpiadi negli anni multipli di 4 e Mondiali negli anni dispari. Olimpiadi (`COMPETIZIONI.olimpiadi`, solo carriera): 12
  nazionali, l’ospitante dell’anno (`OSPITI_OLIMPIADI`: USA 2028, Australia 2032), quella dell’atleta e le più forti; due gironi da 6
  di sola andata, quarti A1-B4, B2-A3, B1-A4, A2-B3, semifinali, finale e bronzo; quinte e seste per i posti 9-12.
  Calendario in settimane (`settimana`): A1 giornate 1-13, pausa con gli Europei, giornate 14-26, play-off; Champions fra due giornate
  (gironi e gironi dei quarti), Final Four dopo i play-off; Mondiali e Olimpiadi alla fine. La prossima gara è sempre la prima del
  calendario fra le competizioni aperte. Si gioca da titolare nel club (A1, Champions) o nella nazionale, nella piscina della
  competizione e con i rigori sul pareggio (`game.torneoMatch`). In alternativa si simula: niente voto né esperienza. Esperienza: 25 per punto di voto
  sopra il 5, 8 a gol (2 a parata), 10 alla vittoria (anche ai rigori), 150 per obiettivo e 200 per trofeo; ogni 500 un livello.
  Dalla v3.01 ogni nuovo livello dà 2 punti da assegnare nella scheda Crescita. Si possono dividere tra le caratteristiche disponibili per il ruolo, fino a 99. La conferma salva insieme punti spesi e nuovi valori. I punti residui passano alla stagione seguente. I salvataggi precedenti conservano i miglioramenti già applicati.
  Obiettivi: 12 gol (10 alla boa, 90 parate in porta), voto medio 6,5, prime 4 della A1 a stagione conclusa. Fine stagione: esito di
  ogni competizione, trofei e medaglie in bacheca (scudetto, Champions League, oro/argento/bronzo con la nazionale), stagione nello
  storico, scelta del club per l’anno dopo. Le carriere della v1.44 continuano nel club scelto (`convertiCarriera`: livello,
  statistiche e stagioni passate restano).
- Convocazioni (v2.66, `convocazione.js`, `CONVOCAZIONE`): il giudizio dell’allenatore è valutazione + forma + età. Forma: media degli
  ultimi 5 voti meno 6,5, per 3, fra −5 e +5; una gara fuori o da infortunato conta 6,5, una simulata per scelta non conta. Età: +4 fino
  a 19 anni, poi un punto in meno all’anno. Titolare se il giudizio è almeno quello di chi gioca nel suo ruolo; in panchina se non è
  sotto il più debole della lista di oltre 12 punti (fino a 20 anni, 4 dai 26 in poi); se no è fuori. In nazionale nessun margine, e la scelta
  fatta alla prima gara del torneo vale fino alla fine. Dalla panchina si entra all’inizio del 2° tempo se mancano al massimo 5 punti al titolare,
  altrimenti del 3° (`dalTempo`, `entraDallaPanchina` in `panchina.js`); prima non si può mettere in acqua nemmeno dai Cambi. Fuori dal club
  si guadagnano 20 punti esperienza di allenamento; dopo 4 gare fuori di fila una in panchina. Un tasto solo simula fino alla prossima
  gara giocabile (`saltaAlRientro`). Le carriere salvate prima della v2.66 finiscono la stagione almeno in panchina (`garantito`).
- Valore (v2.68, `valore.js`, `CIFRE_VERE`, `VALORE`): base 49.000 € × e^(0,0995 × (valutazione − 75)), minimi quadrati su undici cifre vere.
  Moltiplicatori: età (1,65 a 18 anni, 1 a 28, 0,6 a 32, 0,15 a 38; il portiere due anni in più), voti (22% a punto sopra o sotto il 6,5, per
  intero con una quindicina di gare, fra 0,6 e 1,5), gol o parate rispetto agli attesi del ruolo (±12%), presenze (da −12% a +8%), nazionale (+15%, +5%
  a medaglia, massimo +35%), titoli (+3% l’uno, massimo +15%), mancino di movimento (+10%), anni di contratto (−30% in scadenza, +20% con quattro),
  infortuni (−2% a settimana, massimo −20%). A inizio stagione vale metà di quella passata. Per i giocatori veri: valutazione, età se
  nota, mano e nazionale. Sono stime del gioco: i pesi non hanno una fonte.
- Mercato (v2.68, `mercato.js`, `MERCATO`): solo d’estate e solo fra i 14 club di A1 (circolare FIN 2026-27, 2.7 e 2.12: chi ha gareggiato non cambia
  società in stagione, il vincolo dura quanto il contratto). Alla creazione contratto di due anni. Offerte: massimo quattro, da chi lo metterebbe almeno
  in panchina e, a contratto in corso, può pagarne il valore con un quarto del budget; almeno una da titolare se c’è. Anni: 3 fino a 23, 1 dai 33, se no 2.
  Stipendio: base del valore × (budget / budget medio)^0,4, +10% da titolare, −10% dalla panchina, al massimo il 12% del budget. Il proprio
  club rinnova se lo terrebbe in lista. Le offerte dipendono dalla carriera: ricaricare non le cambia. Chi aveva già una carriera è in scadenza
  alla fine della stagione in corso.
- Notizie (v2.79, `notizie-carriera.js`, `NOTIZIE`; Ale: «news durante la stagione»): un elenco ricavato ogni volta dalla carriera salvata, mai
  scritto a parte e mai con nomi o fatti inventati. Una notizia è una riga: sopra dove (competizione, giornata o fase), in mezzo una partita,
  una squadra, un passaggio di club o un testo già del gioco (infortunio, obiettivo), a destra il fatto. Si vedono quelle fino alla prossima gara
  dell’atleta; sono «nuove» quelle dalla settimana dell’ultima gara giocata o simulata (`notizieDa`, anche dopo più gare saltate). Serie A1 dalla
  quarta giornata: chi è prima quando cambia, prima contro seconda, la prima che perde, il club dell’atleta quando cambia fascia (1°, prime 4,
  prime 8). Ogni competizione: fase raggiunta, posto finale, vincitrice. Club: 3, 5, 8, 10… vittorie o sconfitte di fila. Atleta: posto in
  squadra quando cambia, chiamata in nazionale, 3 gol o 12 parate, voto da 8, primo gol in carriera, traguardi di stagione, obiettivo
  raggiunto, rientro dopo le gare saltate. Infortuni e ricadute dalla lista della stagione, passaggio di club dai trasferimenti dell’anno.
  Nel centro carriera le ultime tre e tutte le nuove fino a sei; le altre in «Tutte». Le righe non hanno frasi: squadre, numeri, ▲ ▼ e ✓.
- Infortuni (v2.66, `infortuni.js`, `INFORTUNI`): 2 ogni 100 gare in cui l’atleta era in lista, l’8% in più per ogni anno oltre i 30. Reale: uno con
  assenza ogni 92 presenze ai Mondiali e alle Olimpiadi 2004-2016, 11 su 100 di tre settimane o più ([studio](https://pubmed.ncbi.nlm.nih.gov/30194222/));
  parti del corpo dalle università USA ([studio](https://pubmed.ncbi.nlm.nih.gov/35898203/)). Le settimane di ogni tipo sono stime. Le settimane
  sono quelle del calendario: chi è fermo salta le gare di club e di nazionale. Nell’ultima si può rientrare subito, con 3 ricadute su 10 da
  almeno due settimane. L’esito dipende dal seme della carriera e dalla gara. A fine stagione si riparte sani.
- Le squadre Leggenda si scelgono in partita singola. Ogni scheda identifica una stagione e riporta il contesto sportivo. Nella Rari Nantes Cagliari 2009–10 i nomi attribuiti al solo 2010–11 si leggono nella scheda storica. Le valutazioni sono stime per il gioco. [Rapporto v2.01](../versioni/v201-rigori-piscine-leggende.md).
- Club e competizioni dei club (v1.46, Ale 20/12: «senza Club questa cosa non ha senso… il campionato italiano di A1 e la Champions
  League»; scelte: rose vere dal web, formato vero, a tappe). 28 club: i 14 della Serie A1 2026-27 e i 16 della Champions League
  2026-27 (European Aquatics), Recco e Brescia in entrambe; dati in `src/dati/club.json`, copia delle rose lette in
  `dati-sorgente/club-2026-27.json`, ricostruzione con `npm run club-db` (`strumenti/club-dal-web.mjs`, `--estrai=<cartella>` per
  rileggere le pagine scaricate). Rose dalle pagine Wikipedia dei club (stagione più recente disponibile, indicata in `fonte.rosa`);
  i nazionali del database (stesso nome, poi cognome e iniziale nella stessa nazionale, con i diminutivi) tengono statistiche, mano e
  valutazione; gli altri hanno statistiche stimate per ruolo dal livello del club (`57 + (livello − 60) × 0,72` più il profilo del
  ruolo, come `rosaSupplementare`), mano destra, nessun valore inventato per il singolo. Livello: 68 alla prima della A1 2025-26, −1
  a posizione, 56 alle neopromosse; in Champions 67/65/63/61 per posizione nel girone; vale il più alto. Forza del club =
  1,298 × valutazione dei 14 − 19,4 (retta delle nazionali), fra 55 e 95. Le divise documentate hanno la propria stampa. Per gli altri club l’atlante condiviso da 1024 × 1024 conserva lo stemma del gioco. Hannover senza rosa
  pubblicata: 3 nomi veri dalla nazionale tedesca e posti «Waspo N» (`senzaNome`) da completare. `squadre` resta solo le 24 nazionali
  (partita singola, Mondiali ed Europei invariati); `squadra(codice)` e `tutti(codice)` valgono anche per i club.
- Serie A1 (`COMPETIZIONI.a1`, formato `campionato`): andata e ritorno con il metodo del cerchio, 26 giornate e 182 gare; niente pareggi,
  rigori subito: 3 punti vittoria, 2 vittoria ai rigori, 1 sconfitta ai rigori; classifica con gli spareggi di World Aquatics. Play-off
  scudetto fra le prime 8 come nel 2025-26: quarti 1-8, 4-5, 2-7, 3-6 e semifinali al meglio di 3, finale al meglio di 5 (`SERIE`, in
  casa la meglio piazzata alle gare 1, 3 e 5 della finale; ai quarti gara 1 in casa della peggiore). Fuori dai play-off la stagione
  finisce con il piazzamento; la vincitrice è campione d’Italia.
- Champions League (`COMPETIZIONI.champions`, formato `champions`): 4 gironi veri da 4 ad andata e ritorno con i rigori sul pareggio
  (3/2/1/0); le prime 2 ai quarti, che sono due gironi da 4 (E: 1A, 2B, 1C, 2D; F: 1B, 2A, 1D, 2C) ad andata e ritorno; le prime 2
  di ciascuno alla Final Four (semifinali incrociate, finale e terzo posto, gara secca).
- Piscine delle gare (v1.47, `dati/impianti.js`, `impiantoPartita`): in A1 (stagione e play-off) e nei gironi e quarti di Champions si
  gioca nella piscina della squadra di casa, con il tipo d’impianto che le somiglia (`IMPIANTO_CLUB`: coperta o all’aperto, sul mare o
  in città, nuova o storica; da confermare con Ale); la Final Four è nella grande arena; Mondiali e Olimpiadi nello stadio del nuoto,
  Europei nella grande arena; la carriera (v1.48) usa la competizione e la fase della gara (fino alla v1.47 la carriera di nazionale
  dava alla squadra di casa sempre lo stesso dei sei tipi, dal codice). Nella
  partita veloce si sceglie in Impostazioni → Piscina (salvata, «Sul mare» se nessuna scelta); nelle competizioni la tendina mostra
  l’impianto deciso ed è bloccata.

## Pagelle e migliore in acqua (v1.67)

- Un solo voto per tutto il gioco (`voto.js`, `VOTO`), da 4 a 10 a mezzi punti: 6 di partenza; + 0,7 a gol, 0,3 ad assist, 0,2 a
  recupero (palla rubata o intercettata), muro ed espulsione o rigore guadagnati, 0,25 a parata; − 0,5 a fallo grave, 0,15 a fallo in
  attacco, 0,1 a palla persa, 0,05 a tiro sbagliato, 0,18 a gol subito; + 0,4 vittoria, − 0,3 sconfitta. I pesi valgono per i tempi da 3
  minuti e si riducono in quelli più lunghi, così un 8 vuol dire la stessa cosa con ogni durata. Sotto il 6% della gara senza azioni: «s.v.».
- Il tabellino sta sulla scheda dell’atleta (`scheda.tab`, `segna` in `statistiche.js`), quindi segue la persona nei cambi. Assist: ultimo
  passaggio ricevuto da non più di 3 s. La serie finale di rigori non conta, ma decide chi ha vinto. Solo osservazione: partita identica.
- Migliore in acqua (`pagelle.js`): voto pieno più alto delle due squadre; a pari merito chi ha vinto, poi gol, parate, minuti.
- Schermata finale con il riquadro oro del migliore e il tasto «Pagelle» (`pagelle-vista.js`): le due squadre dal voto più alto, con gol,
  assist, recuperi e parate; in carriera la riga dell’atleta è in evidenza. Prova: `npm run pagelle`; scala dei voti: `strumenti/sonda-pagelle.mjs`.
