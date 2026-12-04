# v1.04 — Viso con i denti e sette esultanze dal pacchetto v12

## Richiesta
Ale (04/12/2026), con il pacchetto `water-polo-player-claude-code-v12.zip`:
> «Analizza il pacchetto che ti ho allegato: è un nuovo modello che ha anche delle esultanze. Verifica se è meglio o peggio di
> quello che c'è già montato e nel caso procedi con la sostituzione.»

> «Nel pacchetto ci dovrebbero essere un modello con più alta definizione da usare nei replay e in inquadrature ravvicinate e una
> da utilizzare durante la partita. In più ci sono le esultanze.»

> «Attenzione però perché il nuovo modello ha i denti e può aprire la bocca e cambiare espressione. Puoi verificare? Nel caso si
> può prendere solo quella miglioria?»

Risposta concordata: **il modello non si sostituisce**; dal pacchetto si prendono **il viso** (bocca, denti, quattro forme della
bocca) e **le sette esultanze del marcatore**, portate sul modello del gioco. Tutto è **solo disegno**: la partita simulata è
identica alla v1.02 (§7).

## 1. Il pacchetto a confronto con il modello montato
Fotografati con la stessa luce, la stessa calottina e le stesse inquadrature (viso, spalla, busto, cuffia; da vicino e dalla
distanza della ripresa TV), insieme al modello del gioco e alla sua versione suddivisa dell'esultanza (v1.00).

| modello | triangoli | cosa si vede |
| --- | --- | --- |
| gioco (v1.02) | 8366 | superficie liscia; dita, rig e pesi verificati dalla v0.73 |
| gioco suddiviso, solo primo piano dell'esultanza (v1.00) | 16.592 | il più liscio dei quattro |
| pacchetto «replay» | 10.890 | simile al nostro, ma con linee a spigoli su avambraccio e dorso della mano (lo scrive anche il pacchetto tra i limiti noti) e il disegno della calottina meno pulito |
| pacchetto «partita» | 7546 | spigoli visibili su spalle, braccia, petto e calottina, una piega sulla cuffia e segni vicino all'occhio |

- Corpo: **non è meglio**. Il modello «partita» del pacchetto è più spigoloso del nostro; quello «replay» costa il 30% di
  triangoli in più (14 giocatori più il pubblico supererebbero i 150.000 dell'iPhone) e nei primi piani è comunque meno liscio del
  nostro corpo suddiviso. Sostituirlo vorrebbe dire rifare rig, pesi, dita, calottine, costumi e tutte le pose del gioco.
- Viso: **è meglio**. Ha denti veri (arcata di sopra e di sotto), un interno della bocca con il suo colore e quattro forme della
  bocca ritoccate (apertura, bocca larga, sorriso destro e sinistro); le altre quattordici forme sono le nostre. Preso da solo, il viso
  del pacchetto aveva delle macchie sul mento: trapiantando solo bocca e forme sul nostro modello le macchie non arrivano.
- Esultanze: **sono nuove** (il gioco ne aveva una sola, calcolata osso per osso). Sette esultanze del marcatore da 1,6 a 3,4 s,
  pose complete delle 52 ossa, comprese le dita. Le due esultanze del portiere del pacchetto restano fuori (§9).

## 2. Il viso (`strumenti/viso-v12.mjs`, nuovo; `src/grafica/modelli/pallanuotista.glb`)
- Lo strumento parte dal modello v1.02 (SHA `8fd658a8…`) e dal file del pacchetto con le esultanze (SHA `fe5e9dca…`, salvato in
  `dati-sorgente/modelli/pallanuotista-v12/` con il suo manifest). Le due teste sono la stessa testa in scala diversa (1,073116): 6032
  vertici coincidono entro 0,173 mm, 5 si prendono dai vicini.
- **Bocca**: l'interno e i denti del pacchetto (953 triangoli) prendono il posto della vecchia bocca (424), semplificati fino allo
  stesso costo (423 triangoli: interno 149, denti 274; scarto massimo dalla superficie del pacchetto 1,46 mm l'interno e 0,47 mm i
  denti, a bocca chiusa e in ogni forma piena). Ogni vertice della bocca resta un vertice del pacchetto, con la sua normale e le sue
  forme, legato a testa e collo. Colori dai materiali del pacchetto: denti avorio, interno rosso scuro che sfuma verso il fondo.
- **Forme**: le quattro della bocca (`bocca_aperta`, `bocca_larga`, `sorriso_d`, `sorriso_s`) sono quelle del pacchetto; le altre
  quattordici restano le nostre (scarto massimo 0,0016 mm). Tutte e diciotto hanno ora anche le normali (prima solo le posizioni):
  la luce segue il viso quando cambia espressione.
- Apertura massima della bocca 0,75 (`BOCCA_MAX` in `espressioni.js`; prima 1 nell'urlo del gol e nella rabbia): il pacchetto
  avverte che a 1 gli angoli della bocca si rovinano.
- Stesso corpo, scheletro (24 giunture e 30 falangi), pesi, immagine e calottine della v1.02; una sola maglia e un solo oggetto
  disegnato per giocatore. Il file scende da 4.523.896 a 2.952.384 byte perché le forme ora sono salvate solo dove si muovono.
  Il modello leggero dei due corpi dei cambi (`strumenti/riserva-leggera.mjs`) lascia fuori la bocca, che da lontano non si vede.
  Il marcatore suddiviso del primo piano (v1.00, `corpo-hd.js`) passa da 16.592 a 16.779 triangoli: la bocca nuova ha più lati
  curvi da dividere; il primo piano lo usa solo se la scena resta nel suo limite, come prima.
- Rapporto dello strumento: `modelli-sorgente/pallanuotista/v104/viso-v12.json`. Prova del modello (`tests/rig-mani-v073.mjs`):
  le quattordici forme nostre identiche vertice per vertice, le quattro del pacchetto identiche alle sue, ogni vertice della bocca
  dal pacchetto, bocca vicina alla sua entro 2 mm (interno) e 1 mm (denti), costo non superiore alla bocca della v1.02, normali
  presenti in tutte le forme.

## 3. Le esultanze (`strumenti/estrai-esultanze-v12.mjs`, `src/grafica/esultanza-registrata.js`, nuovi)
| | nome nel pacchetto | durata |
| --- | --- | --- |
| braccio alzato | `celebrate` | 1,63 s (si ripete) |
| doppio pugno | `celebrate_double_fist_pump` | 3,02 s |
| pugno in alto | `celebrate_fist_pump_overhead` | 3,36 s |
| indica il compagno | `celebrate_point_assist` | 3,36 s |
| schiaffo all'acqua | `celebrate_water_slap` | 3,02 s |
| arco verso il cielo | `celebrate_bolt_to_di_world` | 3,33 s |
| carica e pugno | `celebrate_charge_up_fist_pump` | 3,00 s |

- **Estrazione** (una volta, in `src/grafica/dati/esultanze-v12.js`, 374 KB): direzione di ogni osso a 30 fotogrammi al secondo,
  salita delle spalle rispetto alla posa a galla (da −23 a +153 mm) e la traccia dei due polsi per l'inquadratura. In alcune clip
  le dita si chiudevano a pugno in un solo fotogramma: ora la chiusura è ammorbidita su cinque fotogrammi (circa 0,13 s).
- **Sul modello del gioco**: lo stesso metodo del tiro registrato della v0.74 (`tiro-plask-vista.js`): ogni osso segue la sua
  direzione anatomica nella clip, quindi ossa, pesi e maglia restano i nostri. Le spalle restano dove le mette il gioco, più la
  salita della clip in proporzione al busto; bacino al massimo 16 cm sotto il pelo dell'acqua, ginocchia e piedi sempre sotto
  (10 e 12 cm). Mancini allo specchio, come nel tiro.
- **Quando**: dal gol finché la regia rimette le squadre a metà campo: la rete in diretta (0,6 s), il primo piano dell'esultanza
  (fino a 2,4 s), poi il replay. Entrata in 0,3 s dalla posa in acqua dopo 0,06 s di reazione; uscita in 0,15 s se il marcatore
  smette di esultare (cambio, ripresa). «Braccio alzato», più corto, si ripete con un raccordo di 0,3 s.
- **Quale**: sempre la stessa per lo stesso gol (dal giocatore, id del database o nome e numero, e dal numero del gol nella
  partita), mai a caso: lo stesso gol rivisto è uguale e due gol dello stesso giocatore di solito sono diversi. Nelle prove e negli
  strumenti `window.__esultanza` (nome o numero) la fissa.
- **Viso**: durante l'esultanza resta quello delle espressioni del gioco (`espressioni.js`, urlo e sorriso), con la bocca nuova.
- **Schizzo**: nello «schiaffo all'acqua» le mani battono sull'acqua a 4,4-4,9 m/s (sei colpi in 1,8 s); ogni mano che entra
  nell'esultanza a più di 1 m/s fa uno schizzo largo e basso con l'anello di schiuma (evento `schiaffo` in `acqua-eventi.js`, con i
  limiti di sempre: al massimo 24 gocce per colpo e 96 in tutto, sempre un solo oggetto disegnato). Le gocce salgono al massimo una
  ventina di centimetri: con la prima taratura arrivavano all'altezza del viso e lo coprivano nella foto a 1,6 s. Le altre esultanze
  toccano l'acqua piano (al massimo 0,49 m/s) e fanno solo un'increspatura, come prima.
- Il corpo senza modello vero (le prove con `senzaCorpi`) esulta ancora con la posa calcolata di prima (`pose.js`).
- Solo disegno: si aggiornano le giunture disegnate (`p.Jv`, per indicatori, scie e acqua); le giunture del gioco `p.J` e il punto
  della palla `p.ballW` non cambiano.

## 4. L'inquadratura del primo piano (`src/grafica/replay-camera.js`, `src/grafica/esultanza-vista.js`)
Con le braccia vere che si muovono molto la camera della v1.00 (testa e mano più alta) saltava:
- tra le due mani quando si scambiano la più alta (0,42 m in un fotogramma): ora il centro scivola da una mano all'altra tra 15 cm
  sotto e 15 cm sopra;
- nello «schiaffo all'acqua» le mani salgono e scendono di 70 cm in un attimo (0,23 m in un fotogramma): ora la camera inquadra fin
  dall'inizio lo **spazio che i polsi useranno** per tutto il primo piano (fino a 160 punti presi dalla clip, attorno alle spalle di
  adesso) e guarda il suo centro, che si muove solo con il corpo;
- con questo spazio la camera **stringe sull'insieme di testa e braccia** (lo stesso calcolo delle riprese del replay) invece di
  tenere la testa al centro: nello «schiaffo all'acqua», con le mani sott'acqua ai fianchi, la testa era poco più della metà di
  quella delle altre esultanze. La camera resta sempre sopra l'acqua. Le esultanze calcolate (senza modello vero) usano la camera
  della v1.00.

## 5. Misure (foglio `strumenti/esultanze-foglio.mjs`, nuovo)
Per ogni esultanza un gol vero da fuori, poi il primo piano fotografato in sei momenti e misurato a ogni fotogramma (115
fotogrammi). Destro verso la porta di destra; mancino; destro verso la porta di sinistra. Le tre varianti danno quasi gli stessi
numeri (i mancini sono allo specchio): la tabella dà il valore più alto del corpo e, per polsi e camera, il minimo e il massimo.

| esultanza | bacino più alto | ginocchia | piedi | salto più grande in un fotogramma (braccio / mano / dita) | polsi dallo spazio inquadrato | camera in un fotogramma |
| --- | --- | --- | --- | --- | --- | --- |
| braccio alzato | −0,356 m | −0,499 | −0,792 | 3,1° / 2,9° / 2,9° | 31-32 mm | 0,004-0,010 m, 0,0031-0,0066 rad |
| doppio pugno | −0,323 | −0,459 | −0,758 | 7,3° / 5,9° / 37,6° | 49-51 | 0,010-0,013 m, 0,0143-0,0145 rad |
| pugno in alto | −0,337 | −0,464 | −0,766 | 7,3° / 5,9° / 41,1° | 47-50 | 0,006-0,009 m, 0,0041-0,0101 rad |
| indica il compagno | −0,387 | −0,517 | −0,822 | 4,5° / 3,4° / 36,8° | 36-39 | 0,005 m, 0,0049-0,0051 rad |
| schiaffo all'acqua | −0,402 | −0,533 | −0,841 | 14,3° / 16,8° / 16,9° | 64-68 | 0,007 m, 0,0043-0,0044 rad |
| arco verso il cielo | −0,355 | −0,493 | −0,793 | 6,3° / 6,8° / 38,3° | 44 | 0,005-0,008 m, 0,0052-0,0092 rad |
| carica e pugno | −0,335 | −0,486 | −0,780 | 4,8° / 5,4° / 5,4° | 28-29 | 0,009-0,010 m, 0,0097-0,0139 rad |

- Corpo sempre in acqua: il punto più alto del bacino resta 32 cm sotto il pelo (il limite è 16 cm), quello delle ginocchia 46 cm,
  quello dei piedi 76 cm.
- Nessuno scatto: i salti più grandi del braccio e della mano sono nello schiaffo, dove le mani vanno davvero a 4-5 m/s; quelli
  delle dita (fino a 41°) sono le mani che si chiudono a pugno, già ammorbidite su cinque fotogrammi della clip.
- Polsi sempre entro 7 cm dallo spazio che la camera inquadra in anticipo; camera che si sposta al massimo di 1,3 cm e gira al
  massimo di 0,0145 rad (meno di un grado) da un fotogramma all'altro.
- Mani in acqua: nello schiaffo sei colpi a 4,35-4,85 m/s (a 0,95, 1,52 e 2,1 s), con lo schizzo; nelle altre esultanze al massimo
  0,49 m/s, solo l'increspatura.
- Limiti iPhone nelle 126 foto dei fogli: al massimo 51 oggetti disegnati e 149.486 triangoli.

## 6. Verifiche
Sul ramo della v1.04, prima di unire la v1.03 di Codex:
- `npm run prove` (i 102 passi della CI): 101 PASS e 1 FAIL in 25,1 minuti. Il passo fallito è `tiro-registrato`, partito con la
  vecchia prova della mano (§8): chiedeva il palmo della mano alzata oltre 0,8 in avanti, e la clip «braccio alzato» lo tiene a
  0,30. Con la prova nuova `npm run tiro-registrato` passa: tiro completo e mano dell'esultanza in 28 casi (sette esultanze, destro
  e mancino, due sensi del campo) e 3200 fotogrammi, con il palmo entro 1,63° e il polso entro 0,13° dalla clip del pacchetto; mano
  alzata sopra la testa con il polso entro 10,9°. Controprova: con la mano girata di 28,6° nel codice la prova fallisce.
- `npm run replay` (18 casi: tre schermi, due direzioni, le sette esultanze a turno): PASS. Palla almeno 4,18 px, testa
  nell'esultanza almeno 2,68 volte quella dell'azione TV, iPhone fino a 54 oggetti e 146.786 triangoli. `npm run replay-ui`: PASS.
- `npm run aspetto`: PASS. Partita simulata identica alla v1.02 (§7), gambe fuori dall'acqua 0 su 7117, 0 su 5500 e 0 su 1341.
  iPhone grande 67 oggetti e 148.641 triangoli, iPhone piccolo 62 e 134.217; nelle sei viste al massimo 149.127 triangoli.

Dopo l'unione con la v1.03 di Codex (`e0d21cf`, telecronaca nelle Opzioni; in comune con questa versione solo memoria, documenti e
versione):
- lint, le sei prove della telecronaca, build, integrazione della telecronaca nel browser, `tiro-registrato`, `home` e `menu`:
  12 PASS su 12 in 1,8 minuti.
- `npm run verifica -- --partite=0`: le cinque immagini sono entro la tolleranza (0,00%, 0,00%, 0,02%, 0,00% e 0,00% di punti
  diversi). Ho guardato i confronti e non ho aggiornato i riferimenti. Le sei partite le gioca la CI.
- La CI di GitHub sull'ultimo SHA è nella PR.

## 7. Partita identica
`node tests/aspetto.mjs <cartella> --dist=<build di main bb9da9f, v1.02> --salva=v104-prima.json`, poi
`npm run aspetto -- <cartella> --confronta=v104-prima.json`: **«partita simulata identica»**. Gambe sopra l'acqua 0 campioni su
7117 (verticale), 0 su 5500 (in nuotata), 0 su 1341 (a metà), come nella v1.02.

## 8. Decisioni superate
- Modello del pallanuotista (SHA `8fd658a8…`, conservato dalla v0.74) → nuovo file per il solo viso (SHA `599e6f2d…`): bocca,
  denti, quattro forme della bocca e normali delle forme dal pacchetto v12; corpo, rig, pesi e immagine invariati. Le prove
  `tiro-registrato` e `rig-mani-v073` controllano il nuovo file.
- Le 18 forme del viso dovevano restare quelle originali → 14 originali e 4 del pacchetto, con le normali.
- Bocca aperta al massimo 1 nell'urlo del gol e nella rabbia → 0,75.
- Esultanza del marcatore calcolata osso per osso (braccio alzato e pugno) → sette esultanze registrate del pacchetto sul corpo
  vero, scelte dal giocatore e dal gol; la posa calcolata resta per i corpi senza modello.
- Primo piano dell'esultanza: camera su testa e mano più alta → spazio dei polsi di tutta l'esultanza registrata, con l'inquadratura
  stretta su testa e braccia.
- Prova del replay: una sola esultanza (quella scelta per il marcatore) → i 18 casi passano a turno tutte e sette e controllano che
  la clip sia davvero quella in primo piano.
- Prova `esultanza-mano` (v0.74, la mano rovesciata segnalata da Ale): misurava la posa calcolata, con il palmo della mano alzata
  dritto in avanti (oltre 0,8) → misura le sette esultanze registrate contro la clip originale del pacchetto (§6). Il palmo alzato
  del «braccio alzato» guarda in avanti e un po' verso l'interno (da 0,30 a 0,67) perché così è nella clip.

## 9. Non fatto
- Le due esultanze del portiere del pacchetto (`goalie_save_arms_wide`, `goalie_save_fist_roar`): il gioco oggi non ha un momento
  di esultanza del portiere dopo una parata.
- Le altre clip del pacchetto (finte, tiri, nuoto, lotta al centro): nel gioco quei gesti sono calcolati e già tarati; il pacchetto
  stesso dice che, tranne il tiro, sono fatte a mano e più rigide di una registrazione.
- I due modelli del pacchetto (§1).
- FPS sull'iPhone vero: da provare con `?fps` durante un gol (esultanza e replay).
