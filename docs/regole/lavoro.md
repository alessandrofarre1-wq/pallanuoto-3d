# Come lavorare (testo completo)

Testo completo spostato da `CLAUDE.md` nella v1.12 (in `CLAUDE.md` resta la sintesi); le due regole cambiate nella v1.12
(prove in locale, rapporto per versione) sono aggiornate qui e la versione di prima è in `docs/decisioni-superate.md`.

## Come lavorare
- **Prima di ogni sviluppo**: Ale lavora anche con Codex. Scaricare `main` e i rami `codex/*`, leggere le PR aperte e il codice
  ATTUALE dei file coinvolti; se il codice non corrisponde a questa memoria, dirlo ad Ale. Non rompere il lavoro di Codex.
- **Versioni e PR (dalla v2.84: ogni PR scrive solo file suoi)**. Fino alla v2.83 ogni PR cambiava le stesse righe (versione in
  `package.json` e nel lock, riga in cima a `docs/storia.md`, paragrafo in cima a `CLAUDE.md`, voce in cima a
  `docs/decisioni-superate.md`): a ogni unione le altre PR aperte andavano in conflitto e rifacevano un’ora di controlli. Ora:
  - titolo «v2.NN: …» con il **primo numero libero**: `git fetch origin`, poi `npm run versione` (guarda `main` e i rapporti dei
    rami non ancora uniti) e l’elenco delle PR aperte;
  - **un file nuovo** `docs/versioni/vNNN-<tema>.md` di **al massimo 10 righe** (richiesta di Ale, cosa cambia, numeri misurati,
    verifiche, non fatto), che è anche la descrizione della PR. Il gioco mostra in Informazioni e in pausa il numero del rapporto
    più alto, sempre con due cifre (v284 → «v2.84»): lo calcola `strumenti/versione.mjs`, usato da `vite.config.js`. La versione
    di `package.json` resta ferma e vale solo se è più alta (PR aperte con la regola vecchia);
  - **non si toccano più**: la versione in `package.json` e `package-lock.json` (niente `npm version`), `docs/storia.md`
    (l’elenco delle versioni dalla v2.84 è la cartella `docs/versioni`, la prima riga di ogni rapporto è il titolo), la cima di
    `CLAUDE.md` (niente paragrafo «Nella [vX.YY]»; quelli che ci sono si fermano alla v2.83), `docs/decisioni-superate.md`
    (archivio fino alla v2.83);
  - regole toccate: sintesi in «Regole in vigore» di `CLAUDE.md` e testo completo in `docs/regole/`; mappa del codice se ci sono
    file nuovi. Ogni decisione cambiata va segnalata nella PR e in un **file nuovo** `docs/decisioni-superate/vNNN-<tema>.md`
    (com’era, chi l’ha chiesto, cosa vale ora);
  - una prova nuova si aggiunge a `package.json` e a `pages.yml` **accanto alle prove dello stesso argomento**, non in fondo
    all’elenco: in fondo si scontra con le righe aggiunte dalle altre PR;
  - numero doppio: nella CI il primo job (`node strumenti/versione.mjs --controlla`) ferma la PR se il suo rapporto nuovo ha un
    numero già presente su `main`; si rinomina il rapporto con il primo numero libero e si cambia il titolo. Due PR unite con lo
    stesso numero senza che la CI lo veda non rompono niente: il gioco mostra quel numero una volta sola;
  - le PR aperte prima della v2.84 con la regola vecchia si uniscono come sono. I conflitti veri (due PR sulle stesse righe del
    gioco) restano e vanno risolti unendo `main` nel ramo;
  - due PR verdi ognuna per conto suo possono dare un `main` rosso (v2.92 e v2.93, la prova della misura: sito fermo finché non è
    stata corretta, v2.95). Se `main` è andato avanti nel gioco o nella grafica dopo l'apertura di una PR, prima di dire ad Ale che è
    pronta si unisce `main` nel ramo e si rifanno in locale le prove dei file toccati; dopo ogni unione si guardano i controlli di `main`.
- Ogni PR deve avere `main` come base. Se dipende da un’altra PR, indicare nella descrizione il suo numero e l’ordine di integrazione.
- **Prove (dalla v1.12, per ridurre i consumi)**: in locale solo `npm run lint` e le prove legate ai file modificati (un solo
  `npm run build`, poi ogni prova con `-- --no-build` dove esiste; quali prove guardano un file: i passi in `tests/prove.mjs` e
  in `.github/workflows/pages.yml`, i nomi in `package.json`, le prove citate nelle regole dell'area in `docs/regole/`). La serie
  completa (`npm run prove`, `npm run verifica` con le sei partite e le cinque immagini, `aspetto`) gira solo nella CI di GitHub ai
  push del ramo della PR, quando il filtro della CI la chiede (sotto); nella descrizione gli esiti veri della CI. Le immagini nella CI non bloccano: se la modifica tocca
  disegno o interfaccia, guardare i confronti nell'artefatto `screenshot` della CI (o in locale con
  `npm run verifica -- --partite=0`) e aggiornare i riferimenti con `npm run verifica:aggiorna -- --partite=0` solo dopo averli controllati. Le misure
  della partita (`taratura`, `bilancio`, sonde) restano locali quando una modifica cambia il gioco; dalla v1.15 la CI gioca anche
  le 8 partite della taratura quando cambia il codice del gioco.
- **CI (dalla v1.15, prima un solo job di circa 47 minuti)**: `.github/workflows/pages.yml` divide le stesse prove in job che
  girano insieme. Il job `filtro` (`strumenti/ci-filtro.mjs`, in locale `node strumenti/ci-filtro.mjs`) guarda i file toccati
  rispetto a `main`: solo documenti (`*.md`, `docs/` tranne i dati di `docs/telecronaca/`) nessuna prova; solo telecronaca
  (`src/telecronaca/` tranne `segnali.js` e `contesto.js`, che girano nella partita, audio e dati della telecronaca) lint, prove
  `telecronaca-*` e integrazione; solo grafica e interfaccia (`src/grafica/` tranne `pose.js` e `corpo.js`, menu, cronaca, CSS,
  pagina, immagini) tutte le prove e la verifica con 2 partite ITA–HUN rapide; codice del gioco, file non classificati, `main` e
  lancio a mano tutto con le 8 partite ITA–HUN (taratura, due per job, poi la tabella gioco contro realtà nel job
  `partite-unione`). Il cambio del solo numero di versione non conta. Prima partono le prove veloci (`veloci`: lint e
  telecronaca; `numeri`: prove senza browser) e la costruzione (`build`, una volta sola: `dist` passa agli altri job come
  artefatto); gli altri job aspettano che siano verdi. Gruppi: `telecronaca`, `tiro`, `portiere`, `tattica`, `interfaccia`,
  `grafica`; la verifica in cinque job (`--parte=senza:1` ecc., stessi semi) con il rapporto unico in `verifica-unione`
  (`--unisci`). Gli screenshot e i file salvati da tutti i job finiscono nell'artefatto unico `screenshot` (anche
  `partite-ita-hun.json`, da usare con `npm run taratura -- --da=` o `--confronta=`); la pubblicazione su Pages solo da `main` con
  tutti i job verdi. Una prova nuova va come riga `- run: npm run …` nel job giusto: `npm run prove` le legge tutte da lì.
- **Limiti iPhone vincolanti**: meno di 100 oggetti disegnati e meno di 150.000 triangoli per fotogramma, anche durante cambi e
  replay. Se una modifica li supera, chiedere ad Ale prima di tenerla. Da qui non si misurano gli FPS di un iPhone vero: conta il
  contatore di Ale (`?fps` o menu Opzioni). **Terzo limite** (v3.00; Ale, 2/1: «mi ricordo fossero stati settati dei vincoli … entrambi i
  vincoli devono essere rispettati»): oggetti e triangoli non vedono il lavoro delle pose, che era cresciuto con pelle, giunture e mani.
  Si conta quante volte per immagine il gioco fa rifare a three la posizione di un nodo (`updateMatrixWorld`, `updateWorldMatrix`): nella
  partita fissa, 4.200 immagini con due gol e i replay, devono restare sotto `RICALCOLI_OSSA.tetto` (17.300; misurati 16.804). Il numero è
  lo stesso su ogni computer. `npm run ossa-ricalcoli` lo controlla e controlla che le scorciatoie diano le stesse matrici, cifra per
  cifra, in ogni immagine (con e senza `?senza=scorciatoie`). Se un passo nuovo supera il tetto si chiede ad Ale. Per starci sotto non si
  toglie mai una correzione dei movimenti (giunture, mani fuori dal corpo, palla nel palmo): si tolgono le ripetizioni.
- **Tempo per immagine e misura degli fps** (v2.93; Ale, 1/1: «D'ora in poi ogni versione che tocca la grafica riporta il tempo per
  immagine, prima e dopo»). Ogni versione che tocca la grafica scrive nel rapporto la riga di `npm run tempi`
  (`strumenti/sonda-tempi.mjs`): `npm run tempi -- --salva=prima.json` sulla versione di partenza (o `--dist=<gioco costruito di
  prima>`), poi `npm run tempi -- --confronta=prima.json`. Gioca la partita fissa della misura e dà i millesimi di secondo per immagine
  divisi fra partita, pose e preparazione del disegno; qui non c'è la scheda grafica, quindi dice solo se il lavoro del processore
  sale o scende. Sul telefono misura Ale: `?misura` fa partire da sola ITA–HUN del computer (caso e passo delle prove, la stessa
  immagine per immagine a ogni avvio), il contatore mostra «partita · pose · disegno · resto» e fissa una riga a 1, 2 e 5 minuti;
  `?senza=pelle,ossa,giunture,mani,palmo` (o `tutto`) spegne i passi del disegno dei corpi aggiunti dopo la v2.84, `?senza=corpi` non
  disegna i giocatori; `?con=torsione` accende una correzione candidata (la torsione della pelle una volta per osso) da misurare
  prima di farla diventare il modo normale; dalla v2.96 `?senza=leggeri` disegna sempre il modello completo dei giocatori, `?senza=ombra`
  rimette l'acqua di prima sul corpo immerso e `?senza=schiuma` toglie l'acqua mossa attorno ai giocatori; dalla v2.97 `?senza=larga` lascia a chi
  è piccolo sullo schermo la pelle attaccata alle ossa e le espressioni del viso. `npm run tempi -- --punti` (v2.97) disegna con il processore su
  una tela piccolissima: resta il lavoro per ogni punto dei modelli, quello che sul telefono pesava nel disegno dei giocatori. Dalla v3.00 `npm run tempi` dà anche i ricalcoli delle ossa per immagine e `?senza=scorciatoie` rifà tutti i ricalcoli di prima (stesso disegno). Gli interruttori servono solo a misurare, mai come soluzione: toccano il disegno e non la partita
  (`src/misura.js`, `npm run misura`). **Prova dei tempi** (v2.98, `src/prova-tempi.js`, `npm run prova-tempi`): `?prova` fa partire la partita
  della misura, all'immagine di gioco 500 la ferma e ridisegna quella scena in otto varianti (dalla v2.99: come adesso, come nella v2.98,
  lista della v2.98, tinta unita, colore semplice, senza giocatori, grafica fluida, grafica alta), a qualità 1 e alla qualità piena dello
  schermo, a tutta velocità e aspettando ogni volta la scheda grafica: i millesimi veri di un'immagine, senza gli scatti dello schermo
  (60, 30, 20). **Poi la partita riparte per cinque minuti di gioco** (v2.99; Ale, 2/1: «basterebbe aumentare la durata del tuo test
  automatico e te ne renderesti conto da solo»; `?prova=2` due minuti, `?prova=0` solo la tabella) e per ogni minuto restano immagini al
  secondo, secondo peggiore, qualità, livello di grafica e i millesimi del contatore (partita, pose, disegno, resto): una prova che guarda
  solo l'inizio non vede un gioco che rallenta dopo. Resta una tabella da fotografare. Ad Ale si dà un solo indirizzo intero; una nuova
  ipotesi da misurare si aggiunge come variante (`VARIANTI_PROVA`), non come un altro indirizzo. Finché gli fps non sono a posto accanto al gioco c'è `misura-v284.html`, la v2.84 con lo
  stesso contatore (`strumenti/misura-v284.mjs`, passo nel job `build`).
- **Caso**: nel gioco solo `rnd` (`costanti.js`); nella grafica `rndGrafica`; mai `Math.random`.
- **Solo disegno**: i ritocchi visivi vanno nello strato visuale (`posturaVista`, `articolaVista`, `p.Jv` in `grafica/pose.js`);
  le giunture del gioco `p.J` decidono `p.ballW`, il punto da cui parte la palla di chi la tiene. Per dimostrare che la partita
  non cambia: `node tests/aspetto.mjs <cartella> --dist=<build di prima> --salva=prima.json`, poi
  `npm run aspetto -- <cartella> --confronta=prima.json`.
- **Numeri**: quelli del bilanciamento stanno in `src/taratura.js` con il valore reale accanto (`npm run taratura` stampa gioco
  contro realtà); quelli della palla in `src/fisica-palla/parametri.js` con la fonte. Effetti d'acqua solo da `evento(...)` in
  `grafica/acqua-eventi.js` (con i `LIMITI`); ogni materiale che va in acqua passa da `sottAcqua()`.
- **Misurare prima di correggere**: `npm run taratura` (8 partite ITA–HUN tre alla volta, gioco contro realtà; `--salva=` e
  `--confronta=` per il prima e dopo), `npm run bilancio` (`--partite=8 --squadre=ITA,HUN --paralleli=3`, anche `--dist=` e
  `--porta=` per girare in sottofondo), sonde in `strumenti/` (`sonda-tiri` anche per gesto, `sonda-tipi-passaggio`, `sonda-azioni`, `sonda-superiorita`, `sonda-entrate`, `sonda-scatti`,
  `misura-azione-v053`, `sonda-passaggi`, `sonda-ripartenza`, `sonda-ripartenza-partite` (ripartenze in partite intere: coppie vicine,
  incroci, passaggi, 2 contro 1 e 3 contro 2, posti e motivo alla fine della transizione; `--salva=`/`--confronta=`), `traccia-ripartenze` (ripartenze disegnate dall'alto in SVG e JSON), `foglio-tiro-v061`, `sonda-polsi` per i salti dell'avambraccio in partita,
  `sequenza-schiena` per beduina e sciarpa fotogramma per fotogramma, `sonda-difesa-tiro` (v2.24: in una partita del computer, a ogni tiro, quanto è alta la mano del difensore davanti a chi tira e quanto è fuori dall’acqua il portiere, prima, allo stacco e dopo), `sonda-stacco` (`npm run sonda-stacco`, v2.20: mano, gomito, spalla e palla fotogramma per fotogramma attorno allo stacco di ogni tiro, con le misure della guida delle giunture, tabella e fotografie), la prova `alza-tira` con `-- --misura --quadri` (v2.23: palla, testa, bacino, mani, inclinazione e giunture dell'alza e tira fotogramma per fotogramma), `sonda-fluido` (`npm run sonda-fluido`, v1.99: salti, salti forti e inversioni in altezza di testa, bacino, gomiti, ginocchia, mani e piedi per ogni movimento, strappi nel giro del corpo; `--json=`/`--confronta=`), `sonda-giunture` (`npm run sonda-giunture`, v2.18: per ogni movimento quante pose hanno una giuntura oltre quello che può fare una persona, quali e di quanto; `--di=`/`--foto=` per fotografarle), `sonda-mani-dentro` (`npm run sonda-mani-dentro`, v2.86: per ogni movimento quante pose hanno un braccio dentro il proprio corpo e di quanto; `--lascia` misura senza il passo che le fa uscire), `sonda-palla-mano` (`npm run sonda-palla-mano`, v2.86: con la palla in mano, dove sta la palla rispetto al palmo: nel palmo, in arrivo, a galla, toccata dal dorso, in aria fuori dal palmo; `--spento` misura senza il passo), `sonda-naturalezza` per giri, sfarfallio e scatti del corpo
  disegnato in partita, `sequenza-naturalezza` per rivedere da vicino un momento della partita vera, prima e dopo, `sonda-difesa-numeri`
  per la difesa in ogni situazione numerica: liberi vicino alla porta e perché, doppie, falso centro, entrate, 6v5 e 6v4), `sonda-schemi-parita`
  per gli schemi in parità (quanto rende ogni schema per possesso, chi tira, da dove, `--salva=`), `sonda-schemi-giocatore` per quanto rende uno schema chiamato da un giocatore modello con i comandi veri (circa 40 secondi con
  `--prove=60 --difese=2`; `--letta=0|1`, `--radice=` per una copia di prova), `sonda-ritmo` per quanto è frenetica la partita (cambi di palla, velocità vera, azioni sotto gli 8 secondi e come finiscono, da dove arrivano le palle perse), `sonda-specchio` per una squadra contro la sua copia (scopre un vantaggio di lato), `sonda-marcature` per chi difende fra l'uomo e la porta e per i cinque
  compiti della zona a M (`--difesa=3`: distanza dalla linea del passaggio, uscite sul 3, scarichi a catena, esito delle azioni), `sonda-pagelle` per la scala dei voti di fine partita, `sonda-marcatore` per il marcatore di boa in pressing (quante volte la testa va su e giù, quante volte si rialza e si ridistende, salti del suo posto nel gioco; `--semi=`, `--umano`, `--radice=` per una copia di prova), `sonda-due-contro-due` per il 2 contro 2 in ripartenza (v1.82), `sonda-uscita` per il portiere mandato fuori sul lancio in acqua (v1.91: `--tasto=mai,oro+0.4,0.4,-9`, chi prende la palla e come finisce), `sonda-tipi-passaggio --tempo=240` per i passaggi in acqua (v1.82), `sonda-manuale` per il posizionamento confrontato con il manuale FIN, `sonda-zone` per confrontare le difese sugli stessi attacchi preparati (`--difesa=0|1|2|3|1.1|1.2|1.3|1.4`, `--meno` per l’uomo in meno: esito, da dove si tira, palla al centroboa, larghezza), `sonda-scivolo` (`npm run sonda-scivolo`, v2.13) per lo scivolamento di fianco (quanti a partita, strada e tempo, distanza di chi marca, serviti, tiri al volo e gol), `sonda-indietro` (`npm run sonda-indietro`, v2.11) per lo scivolamento all’indietro con la palla protetta (quanti a partita, strada e tempo, distanza di chi marca prima e dopo, che cosa succede dopo, palle rubate), `sonda-giro` (`npm run sonda-giro -- --partite=4 --salva=file.json`, v2.03) per i passaggi alla mano a chi nuota e li riceve da dietro e per il giro con la palla (quanti, presi, durata del volo, strada fatta nel volo, che cosa fa dopo e dopo quanto), `sonda-controfuga` per le ripartenze (`--scene=40`: 160 recuperi preparati in meno di un minuto; `--traccia=N`: posizioni ogni mezzo secondo), `sonda-sfide` per tempi e stelle del training center (`--sfide=`, `--volte=`, `--mano=` 0 prima volta, 1 discreta, 2 pratica), `sonda-suoni` per gli effetti che una partita fa sentire davvero (`--mix=` ne fa un file da ascoltare), `sonda-tv` per quanto la visuale TV segue l’azione (dopo quanto si muove e inquadra la porta, palla fuori dal quadro o sotto i tasti, velocità), `sonda-parate` per quanto para il portiere punto per punto della porta secondo
  Riflessi, distanza e velocità (venti secondi, senza browser; `--prova=vicino:0.2` prova un numero), `sonda-respinte` per quello che
  succede dopo una respinta del portiere (chi riprende, seconde conclusioni) e le uscite su chi è libero, rigori esclusi), `sonda-parita`
  per le azioni in parità (durata e rischio secondo per secondo per esito, palla in mano prima del passaggio, cambi di lato, giro di
  palla, primo servizio al centroboa, motivi delle espulsioni; `--salva=`, `--unisci=`). Tra due giri da 8 partite c'è qualche punto di variazione:
  per decidere su differenze di pochi punti servono 16 partite (`--partite=16`) o più campioni (le sonde, `--squadre=ESP,HUN`). Per i movimenti
  `npm run primi-piani` (primi piani e sequenze), `npm run gesti`, `npm run gesti-foglio` (otto gesti da tre lati in sei momenti,
  con misure di gomiti, mani, gambe e compenetrazioni) e i fogli in `strumenti/` (`gesti-acqua-foglio` per dribbling, sforbiciata, passaggio rovesciato, stacco e mezza rotazione, v1.84; `finte-foglio`, `finte-stili-foglio` per gli stili di finta di Ale e il portiere che salta, `lotta-foglio`,
  `esultanze-foglio` per le sette esultanze: bacino, gambe, salti delle ossa, camera e mani che battono l'acqua).
- **Partite simulate senza immagine**: `H.senzaCorpi` (niente scheletri) e, dalla v1.15, `H.senzaDisegno` (niente preparazione
  del disegno in `render.js`: dettaglio di palla e arbitro, limiti dei giocatori, pubblico) danno la stessa partita fotogramma per
  fotogramma (impronte di posizioni, palla, camera, `p.ballW` e giunture uguali), circa tre volte più veloce.
- **Una prova che confronta due avvii** guarda tutta la sequenza, immagine per immagine, mai una sola immagine: un passo del disegno
  che lavora solo quando serve in quell'immagine può non cambiare niente (v2.95, `tests/misura-v293.mjs`).
- **Prove nel browser** (Playwright, Chromium senza scheda grafica): il `requestAnimationFrame` è finto, quindi ogni
  `waitForFunction` vuole `{timeout:60000,polling:100}`; con il tempo finto la cattura della pagina può bloccarsi: le foto si
  prendono dalla tela (`__ridisegna()` + `toDataURL`; dalla v2.96 `__ridisegna()` disegna come il gioco, con i giocatori piccoli nel modello
  leggero: chi vuole il modello completo disegna con `renderer.render(scene,camera)` o apre la pagina con `?senza=leggeri`); un gol in una scena fa partire il replay che congela il gioco
  (`replay.interrompiReplay()`); per escludere i contrasti del computer azzerare `tackleCD` e `colpi`; se la difesa tocca palla
  l'espulso rientra subito dal pozzetto (9.3c): nelle scene con l'uomo in meno va tenuto fuori a ogni fotogramma; `cp -r dist
  cartella` su una cartella esistente copia dentro; un processo lanciato con `&` dentro un comando viene chiuso a fine comando
  (usare l'esecuzione in sottofondo dello strumento). Sul computer dei controlli il disegno lo fa il processore e la stessa scena non dà
  sempre la stessa immagine fino all'ultimo puntino (v3.00: un puntino su 408.960, diverso di un niente, tre prove fallite su quattro): una
  prova che vuole «disegna come prima» confronta identico quello che il gioco manda alla scheda grafica (l'impronta di
  `tests/prova-tempi-v298.mjs`) e lascia all'immagine pochi puntini dichiarati, mai «identica al puntino». La Home compare prima del
  motore del gioco (`avvio-gioco.js`), che appena pronto salva da solo la coppia di squadre predefinita: una prova che confronta i
  salvataggi prima e dopo aspetta `window.__pallanuoto` e `#vHome` senza `aria-busy` (v3.00, `tests/installazione-pwa.mjs`).
- **Video di Ale**: `ffprobe` per durata e risoluzione, `ffmpeg -vf "fps=4,crop=…,scale=…,tile=…"` in una cartella dello
  scratchpad, poi ingrandimenti a 8-15 fotogrammi al secondo dei momenti chiave; le registrazioni a 60 fps permettono di misurare
  tempi e velocità. YouTube da qui non si scarica: chiedere registrazioni dello schermo. WebFetch non raggiunge i siti delle
  regole, `curl` sì.
- **Movimenti copiati dai video (v1.85)**: un movimento reale non si ridisegna, si legge e si mette sulle ossa del gioco con
  `strumenti/video/` (passi in `LEGGIMI.md`); video e fotogrammi restano fuori dal progetto. Poi si guarda da più lati, anche dopo la fine
  del gesto: è lì che Ale ha trovato gli errori. Dalla v1.90: anche i pezzi con pallanuotiste (dalla v1.97), sempre tarati su un corpo da uomo, movimenti legati fra loro, e dove la
  ripresa è di fianco la larghezza di gambe e braccia si prende da un pezzo ripreso di fronte (`PRIMA` e `LARGO` nelle chiavi).
- **Ambiente**: npm funziona, cdnjs no; Blender si usa come modulo Python (`pip install bpy`) per i modelli
  (`strumenti/blender/`). Per le espressioni del viso Ale ha chiesto di non aggiungere né eseguire prove se non lo chiede lui (nella
  v1.04 l'ha chiesto per bocca e denti del pacchetto v12: prove del modello in `rig-mani-v073`, nessuna prova delle espressioni).
- **Gara nuova (v1.76)**: il cronometro (`game.time`) riparte da zero a ogni gara e a ogni tentativo del training center. Un tempo nuovo
  scritto su un atleta, una squadra, la palla o la lotta va cancellato in `src/azzera-gara.js` (`RICORDI`), altrimenti dalla seconda gara
  vale per minuti. Lo controlla `npm run gara-nuova`.
