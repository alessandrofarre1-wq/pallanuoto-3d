# v1.00 — Esultanza in diretta, replay in tre riprese, dintorni di Punta Sant'Anna

## Richiesta
Ale (02/12/2026), dopo la v0.99:
> «Possiamo lavorare un po' sul replay: secondo me devi lavorare sull'inquadratura; per me devi far vedere il gesto tecnico almeno
> tre volte da tre angolature diverse in modo che si capisca cosa è successo. Inoltre sposterei l'ordine temporale: prima farei
> l'esultanza e poi farei partire i replay con una regia accattivante.»

> «Aggiungo che secondo me nell'esultanza puoi utilizzare anche un modello con più triangoli visto che ci sono meno oggetti
> inquadrati.»

> «Possiamo mettere uno sfondo più reale alla piscina. Ora sembra che sia sospesa nel vuoto.»

> «Ma le piscine di solito non sono all'aperto. Se vuoi farla all'aperto allora ispirati a quella di Recco a Punta Sant'Anna.»

> «Puoi proseguire e concludere?»

Tutto è **solo disegno e regia**: la partita simulata è identica alla v0.99 (§6), il tempo di gioco fermo dopo il gol resta quello
regolamentare (2,6 s più 1,2 s di ripresa) e il replay continua a non consumare cronometri, recuperi o cambi.

## 1. Nuovo ordine: rete, esultanza, replay
| momento | v0.61-v0.99 | v1.00 |
| --- | --- | --- |
| rete in diretta TV | 0-1,2 s | 0-0,6 s |
| esultanza | registrata, alla fine del replay (primo piano al 38%, circa 2 s) | **dal vivo**, 0,6-2,4 s, primo piano del marcatore |
| replay a mondo fermo | 1,2-6,4 s (5,2 s): azione TV + primo piano | 2,4-9,4 s (7,0 s): **tre riprese del gesto** |
| ripresa del gioco | 1,2 s | 1,2 s |
| totale | 7,6 s | 10,6 s, saltabile dall'esultanza in poi |

- `TEMPI_REPLAY={gol:0.6,diretta:2.4,clip:7.0,attesaGol:2.6}` (`src/replay.js`). La diretta e l'esultanza stanno dentro i 2,6 s di
  attesa del gol: il mondo continua come prima (giocatori che tornano, cambi immediati). Al termine il replay ferma il mondo per
  7 s; poi resta il pezzetto di attesa non giocato (circa 0,2 s), consumato subito, e la ripresa di 1,2 s.
- **Salta** funziona già nell'esultanza (`richiediSaltoReplay`): si salta l'attesa rimasta del gol, la callback della rimessa parte
  una volta sola e restano gli 1,2 s di ripresa; durante le riprese si salta il resto come prima.
- La clip del replay si fissa all'inizio dell'esultanza (`preparaClipReplay` a 0,6 s): l'archivio circolare di 4,2 s conserva così
  3,6 s di azione prima del gol anche con 2,4 s di diretta. Mentre si disegna il primo piano l'archivio non registra; alla ripresa
  riparte vuoto (`svuotaArchivioReplay`: un buco nella registrazione non deve unire due azioni), la clip già fissata resta.
- Gol sulla sirena finale: niente primo piano (a partita finita il marcatore non esulta), sovrimpressione GOL e poi il replay. La
  schermata del risultato e la premiazione aspettano anche la diretta che precede il replay (`menu.js`, `mostraFine`): prima
  aspettavano solo il replay, che con la diretta di 1,2 s partiva prima del loro primo controllo a 1,5 s.

## 2. Esultanza dal vivo (`src/grafica/esultanza-vista.js`, nuovo)
- Allo stacco (0,6 s) si sceglie una volta l'angolo davanti al viso del marcatore senza corpi in mezzo (`preparaPrimoPiano`, la
  stessa ripresa quasi a pelo d'acqua che chiudeva il replay dalla v0.61), con angoli fino a 1,35 rad quando un difensore copre il
  viso. Poi, per 1,8 s, ogni fotogramma disegna il presente da quella camera che gira e scende piano (`applicaPrimoPiano`).
- Solo disegno: camera, frecce/mirini e numeri sopra le teste cambiano per il solo fotogramma disegnato e tornano come prima.
- Se il marcatore esce con un cambio immediato o non è più in acqua, lampo e ritorno alla diretta TV (mai il primo piano del nuovo
  entrato con l'identità del vecchio). Rimpallo, autogol, sirena finale: resta la diretta TV con la sovrimpressione GOL.
- **Modello con più triangoli** (Ale): nel primo piano il marcatore usa la sua maglia suddivisa (`src/grafica/corpo-hd.js`, nuovo):
  un lato si divide dove la superficie curva (triangoli PN, Vlachos e altri 2001) si stacca dal lato dritto più di 0,6 mm, cioè sulla
  sagoma di cuffia, spalle, braccia e gomiti; 8366 → 16.592 triangoli. Vertici, uv, colori, pesi delle ossa e forme del viso sono
  quelli originali (i punti nuovi li prendono a metà strada): stesse espressioni, nessun file nuovo, GLB/rig/pesi/Plask/viso intatti.
  Senza fessure: scelta e curva di un lato dipendono solo dai due estremi saldati. Costruito una volta al via della partita
  (`preparaAltaDefinizione`).
- Limite iPhone: il modello suddiviso si accende solo se la scena senza pubblico resta sotto 136.000 triangoli con 4000 di margine
  (`ESULTANZA_HD`); una sola scelta per esultanza (se la scena supera il limite a metà, il modello normale resta fino alla fine:
  nessuno sfarfallio). Il pubblico 3D usa come sempre il margine fino a 149.500.

## 3. Replay in tre riprese (`src/grafica/replay.js`, `src/grafica/replay-camera.js`)
`RIPRESE_REPLAY`: lo stesso gesto tre volte, ciascuna con il suo tempo di schermo e il suo rallentatore (`pesoRipresa`: volo della
palla, attorno al rilascio, attorno alla rete), sempre dal rilascio alla rete compresi.

| ripresa | schermo | registrato | camera |
| --- | --- | --- | --- |
| 1/3 · TV | 2,8 s (0-40%) | da poco prima della ricezione (al massimo 2,4 s prima del rilascio) a 0,4 s dopo la rete | regia TV della v0.61: alta, dal lato della giuria, gira di circa 32° e scende verso il tiro |
| 2/3 · LINEA DI TIRO | 2,2 s (40-71%) | 0,8 s prima del rilascio → 0,25 s dopo la rete | bassa, dietro le spalle del tiratore verso la porta, si avvicina (carrello) |
| 3/3 · DALLA PORTA | 2,0 s (71-100%) | 0,6 s prima del rilascio → 0,35 s dopo la rete | dalla linea di porta verso il tiratore, la palla arriva in camera |

- Linea e porta: tra molti angoli e quote candidati (`REGIA_REPLAY.linea/porta`) si sceglie quello con tiratore, mano e palla
  liberi dai corpi in mezzo; la camera resta sopra la vasca (mai sulle tribune) e la distanza viene dal fit prospettico sull'intera
  fascia libera dello schermo (`posizioneMinima`, la stessa della TV, ora traslato). La linea di tiro preferisce stare ad almeno 0,6 rad
  dalla direzione della TV allo stesso istante (`diversa`: sotto costa, ma una vista libera dai corpi può prevalere): nei tiri
  dall'ala vicina alla giuria avrebbe avuto la stessa angolatura della TV, solo più vicina. Al rilascio le tre riprese distano
  almeno 0,48 rad l'una dall'altra (la prova ne chiede 0,4).
- A ogni stacco il lampo bianco della v0.61; la sigla con il logo (banda inclinata che attraversa lo schermo) copre il passaggio
  dall'esultanza al replay e dal replay alla ripresa.
- Sovrimpressione (`src/replay-ui.js`, `src/stile.css`): nell'esultanza badge **GOL** dorato senza barra; nel replay badge REPLAY,
  indicazione «2/3 · LINEA DI TIRO» accanto al punteggio e due tacche nella barra all'inizio della seconda e della terza ripresa.

## 4. Dintorni di Punta Sant'Anna (`src/grafica/dintorni.js`, nuovo)
La vasca resta all'aperto (sole, cielo e acqua erano già tarati per la luce del giorno) e diventa una punta sul mare, come la
piscina di Recco: mare a sud, a est e a ovest, muri e scogli sotto il bordo; a nord, dietro la tribuna, il paese con le case liguri,
il campanile, il viadotto della ferrovia, le fasce di ulivi e l'Appennino; lontano, a est, il promontorio di Portofino con Camogli e,
a ovest, la costa verso Genova. È un'ispirazione, non una copia.
- Un solo oggetto disegnato (circa 1100 triangoli, due atlanti disegnati su tela, un materiale con mare animato e nebbia), cielo
  compreso: prende il posto dello sfondo di Three.js, che era anch'esso una chiamata. Il cielo ora è legato all'orizzonte vero (prima
  un gradiente fisso sullo schermo, che nei primi piani bassi finiva sotto l'acqua).
- Nebbia 70/170 m → 90/520 m: vasca, tribune e pubblico restano senza nebbia (entro 90 m) e i dintorni sfumano verso l'orizzonte.
- Nessun caso: i disegni usano un hash fisso, così la sequenza di `rndGrafica` di arena, corpi e acqua non si sposta.
- Lo striscione «MILANO» dell'arena (file di Codex `arena.js`) non è cambiato: proposta ad Ale di scrivere «RECCO».

## 5. Misure
- **Partita identica alla v0.99**: `node tests/aspetto.mjs <cartella> --dist=<build v0.99> --salva=prima.json --solo-gioco`,
  poi `npm run aspetto -- <cartella> --confronta=prima.json`: «OK partita simulata identica a quella di prima.json». Gambe sopra
  l'acqua 0 su 7117 campioni (verticale), 0 su 5500 (in nuotata), 0 su 1341 (a metà), come nella v0.99.
- **Tempi** (`npm run replay`): dal gol alla ripresa del gioco 10,58 s. Il primo piano parte a 0,6 s, il replay a 2,4 s, le riprese
  a 0, 0,4 e 0,714 della barra. Salta nell'esultanza (1,23 s dopo il gol) consuma subito 1,37 s di attesa del gol e lascia 1,2 s
  di ripresa; Salta nel replay consuma solo l'attesa non ancora giocata (0,18 s). Cronometro, possesso (28 s) e punteggio come prima.
- **Leggibilità** (`npm run replay`): 18 scenari (tiro da fuori, dall'ala e palombella, nelle due direzioni, su 844×390, 667×300 e
  667×300 con le barre di Safari). Esultanza misurata a ogni fotogramma (109 fotogrammi su 1,8 s); replay in 61 campioni, uno ogni
  1/60 della sua durata (circa 0,12 s di schermo).

  | | esultanza | 1/3 TV | 2/3 linea di tiro | 3/3 dalla porta |
  | --- | --- | --- | --- | --- |
  | testa (px) | minimo 27,3-74,4 secondo lo scenario | 5,7-20,2 | 12,7-33,5 | 5,6-13,2 |
  | palla (px, minimo) | — | 4,18 | 6,92 | 5,03 |
  | spostamento massimo della camera per campione (m) | ≤ 0,08 per fotogramma (limite della prova) | 0,91 (limite 1,6) | 0,29 (limite 1) | 0,25 (limite 1) |
  | rotazione massima per campione (rad) | ≤ 0,02 per fotogramma (limite della prova) | 0,048 (limite 0,16) | 0,023 (limite 0,1) | 0,016 (limite 0,1) |

  La testa del marcatore nell'esultanza è almeno 2,41 volte la più grande dell'azione TV (la prova chiede 2); la linea di tiro mostra
  il tiratore almeno 1,73 volte più grande della TV (la prova chiede 1,5). La camera TV gira in tutto di 0,616 rad (32° attorno al
  tiratore più la discesa). Al rilascio le tre riprese distano almeno 0,48 rad l'una dall'altra (la prova chiede 0,4). Testa, mano
  che tira e palla sono fuori dalle sovrimpressioni e non coperte dai corpi in ogni campione.
- **Limiti iPhone** (meno di 100 oggetti disegnati e di 150.000 triangoli; il pubblico 3D usa come sempre il margine fino a 149.500):

  | scena | 844×390 | 667×300 |
  | --- | --- | --- |
  | esultanza, marcatore suddiviso acceso | 44 / 149.235 | 43 / 147.129 |
  | replay 1/3 TV | 50 / 95.349 | 54 / 104.621 |
  | replay 2/3 linea di tiro | 50 / 147.545 | 47 / 138.745 |
  | replay 3/3 dalla porta | 46 / 117.325 | 41 / 100.567 |
  | primo disegno del replay dopo due cambi (16 corpi, due comparse nascoste) | 47 / 90.645 | |

  Gioco (`npm run aspetto`, sei viste): iPhone grande 67 / 148.655, iPhone piccolo 62 / 134.231, nuoto di lato 55 / 134.743, nuoto
  dall'alto 38 / 118.141, verticale di lato 54 / 149.139, gruppo dall'alto 44 / 113.573 (v0.97: 67 / 147.624, 62 / 133.200, massimo
  149.008). I dintorni (un oggetto, circa 1100 triangoli) prendono il posto della chiamata dello sfondo di prima, quindi nessuna
  chiamata in più; il pubblico, che usa il margine che resta, ha circa 1100 triangoli in meno.

## 6. Verifiche
- `npm run lint`: PASS.
- `npm run prove` (i 94 passi della CI in locale, sul codice del commit `6f69fec`; dopo sono cambiati solo l'etichetta della
  versione e un commento): 94 PASS, 0 FAIL in 21,1 minuti (il primo giro, prima delle correzioni sotto, 93 PASS in 59 minuti più
  `uomo-movimento` PASS a parte).
- `npm run aspetto`: «Tutto a posto», partita identica alla v0.99, sei viste nei limiti (§5).
- `npm run verifica -- --partite=1` (una partita normale e una con il giocatore finto, dopo le correzioni sotto): nessun errore
  nella pagina; la partita normale è identica alla v0.99 (0-11, 19 tiri, 830 s), quella con il giocatore finto finisce 1-20 con
  50 tiri (v0.99: 1-15, 58). La differenza viene dai comandi: durante l'esultanza la scritta GOL azzera e ferma i tasti del
  giocatore finto come prima faceva il replay; senza comandi la partita è la stessa.
- Immagini (`npm run verifica -- --partite=0`): menu 0,01% (dentro la tolleranza), scatto 42,38%, azione 60,95%, iPhone piccolo
  34,36%, grande 37,47% fuori tolleranza: i riferimenti erano della v0.91. Le differenze guardate nei confronti sono il pubblico 3D
  e l'arbitro (v0.97), le finiture dei materiali (v0.96), un momento di gioco diverso nell'azione (il gioco è cambiato dalla v0.91)
  e, ai bordi, i dintorni. Riferimenti aggiornati con `npm run verifica:aggiorna -- --partite=0`; ripetuta la verifica, le cinque
  immagini sono identiche al riferimento. Dopo l'etichetta «v1.00» (sotto, §7): nel menu cambiano 34 punti, la scritta «v1.0» →
  «v1.00», e ho aggiornato il solo riferimento del menu; nell'azione 0,25% (dentro la tolleranza) è la notizia «GOL!» in alto a
  sinistra che sta sfumando, un'animazione della pagina che segue l'orologio vero: riferimento lasciato com'era.
- **Due correzioni dopo la prima CI su GitHub** (la CI era sul commit `2bcd900`, le correzioni sono nel commit `6f69fec`):
  1. La CI è fallita nella verifica: «Failed to execute 'contains' on 'Node'». Il giocatore finto delle sei partite manda i tasti
     alla finestra (il bersaglio non è un elemento della pagina) e, con la scritta GOL visibile durante l'esultanza, il filtro della
     tastiera del replay andava in errore. Ora un bersaglio che non è un elemento si ferma come gli altri (`src/replay-ui.js`);
     nuovo controllo in `replay-ui-v047` (prima FAIL: il tasto arrivava al gioco con l'errore; ora PASS). Con la tastiera vera il
     bersaglio è sempre un elemento: nel gioco l'errore non si vedeva.
  2. Le prove erano circa due volte più lente (qui il giro completo 21 → 59 minuti; su GitHub `scatto-inizio` 5 → 22 s e la
     verifica 10,4 → 20,7 minuti). Causa: l'apertura della pagina era passata da 3,6 a 28 s nel browser delle prove, 25 s solo per
     dipingere l'atlante lontano dei dintorni (2048×1024, migliaia di forme) sulla tela accelerata da una scheda grafica simulata.
     Le tre tele dei dintorni ora si dipingono con il processore (`willReadFrequently`): apertura 4,0 s, giro completo di nuovo
     21,1 minuti, `scatto-inizio` su GitHub 5 s. I fotogrammi costano come nella v0.99: una partita intera senza disegno, qui,
     81,7 s nella v0.99 e 80,2 s nella v1.00 (stesso risultato, 0-13). Un telefono vero dipinge comunque queste tele in pochi
     millisecondi.
- CI su GitHub del commit `2bcd900` (prima delle correzioni): le tre partite senza comandi uguali a quelle della v0.99 (0-11 con
  19 tiri, 0-14 con 26, 0-12 con 26), le tre con il giocatore finto diverse per il motivo detto sopra; esito FAIL per l'errore nella
  pagina.
- CI su GitHub del commit `6f69fec`: stesse sei partite, interrotta durante le immagini dal commit successivo (si ferma sempre la
  CI vecchia). Quella macchina era più lenta in tutto (`portiere` 22 s contro 12,5 s della CI della v0.99), quindi anche la verifica
  (circa 18 minuti).
- CI su GitHub del commit `32e6f82`: verifica superata in 13,0 minuti (v0.99 10,4 su una macchina più veloce), nessun errore nella
  pagina. CI finale sull'ultimo commit: nella PR.

## 7. Decisioni superate
- Replay del gol 7,6 s (1,2 diretta + 5,2 replay con primo piano registrato dell'esultanza + 1,2 ripresa) → 10,6 s (0,6 rete +
  1,8 esultanza dal vivo + 7,0 replay in tre riprese + 1,2 ripresa), saltabile già nell'esultanza.
- Primo piano dell'esultanza registrato alla fine del replay (38%, 1,15 s registrati dopo la rete) → primo piano dal vivo prima del
  replay; nella clip solo 0,5 s registrati dopo la rete.
- Una ripresa TV dell'azione → tre riprese dello stesso gesto (TV, linea di tiro, dalla porta) con lampi agli stacchi e sigla.
- Primo piano con il modello del gioco → nel solo primo piano dell'esultanza il marcatore suddiviso (16.592 triangoli) se la scena
  resta nel limite; nel gioco e nel replay il modello di sempre.
- Sfondo: gradiente fisso sullo schermo e nebbia 70/170 m → dintorni di Punta Sant'Anna con il cielo legato all'orizzonte e nebbia
  90/520 m.
- Risultato e premiazione dopo il solo replay → anche dopo la diretta e l'esultanza che lo precedono.
- Versione `0.xx.0` mostrata togliendo lo `.0` finale (la 1.0.0 sarebbe comparsa come «v1.0») → versione `1.N.0` dalla v1.00 (la
  v1.01 sarà `1.1.0`, perché il numero non può cominciare con zero), mostrata in home e in pausa sempre con due cifre: «v1.00»
  (`vite.config.js`).

## 8. Non fatto
- Striscione «MILANO» → «RECCO» (file di Codex, cambia le foto): da decidere con Ale.
- Opzione del replay (completo, breve, spento) nel menu: proposta.
- Proposte della v0.99 ancora aperte: espulsioni per interferenza sul tiro libero, giri del corpo troppo veloci, tattica in parità.
- FPS e memoria su un iPhone vero: da provare sul telefono di Ale (contatore `?fps`).
