# La guida delle giunture

Ale, 27/12: «Attenzione alla posizione delle gambe e delle braccia. In generale secondo me sarebbe utile che avessi una guida che
ti indichi quali sono i movimenti che le giunture di un corpo umano non possono fare.»

Questa è la guida. I numeri stanno in `src/grafica/giunture.js` (`GIUNTURE`), che misura le stesse giunture sullo scheletro
disegnato nel gioco. Ogni movimento nuovo ci passa prima di arrivare ad Ale.

## Cosa non può fare un corpo

| Giuntura | Cosa può fare | Cosa non può fare |
|---|---|---|
| Gomito | si piega in un verso solo, fino alla mano sulla spalla (150°) | piegarsi all'indietro o di lato |
| Ginocchio | lo stinco va solo indietro, fino al tallone sul sedere (150°) | lo stinco in avanti oltre la gamba tesa, o di lato |
| Anca, coscia in avanti | fino al ginocchio sul petto (125°) | oltre |
| Anca, coscia di lato | 45° a gamba tesa, 65° a ginocchio raccolto (gambata a rana) | la spaccata |
| Anca, coscia indietro | 30° | il tallone dietro la schiena a gamba tesa |
| Anca, verso l'altra gamba | 30° | le gambe incrociate strette |
| Anca che gira su se stessa | 50° per parte: è lei che decide dove va lo stinco | lo stinco che parte di lato a ginocchio piegato |
| Spalla, braccio indietro | 60° da basso, 40° all'altezza della spalla, 20° sopra la testa | il gomito dietro la schiena con il braccio alto |
| Spalla, attraverso il petto | 40° oltre il davanti | la mano dietro la spalla opposta |
| Spalla che gira su se stessa | 100° in tutto | la mano dietro la spalla con il gomito basso davanti |
| Avambraccio | il palmo gira di mezzo giro in tutto (90° per parte) | il palmo che fa un giro intero |
| Polso | 80° verso il palmo, 70° verso il dorso, 30° di lato | la mano piegata ad angolo retto di lato |
| Caviglia | punta tirata verso lo stinco di 25°, punta tesa libera | il piede piegato sullo stinco |
| Collo | mento al petto 50°, indietro 70°, orecchio alla spalla 45°, gira 80° | la testa girata all'indietro |
| Schiena | in avanti 80°, indietro 30°, di lato 35°, gira 45° | il busto girato di spalle rispetto al bacino |
| Le due gambe | ognuna dalla sua parte: ginocchio e caviglia di sinistra a sinistra di quelli di destra | incrociarsi (Ale: «Queste gambe incrociate hanno poco senso») |

Su ogni numero c'è una tolleranza di 5° (5 cm per le gambe incrociate). «Grave» vuol dire oltre il limite di più di 20°.

Le gambe incrociate non sono una cosa impossibile, una persona lo può fare: sono nella guida perché in acqua non servono a niente e si
vedono subito. Lo stesso vale per le altre regole di Ale sulle pose (mano sotto la palla, testa dritta, niente davanti al viso…), che
restano nelle prove dei singoli movimenti.

## Da dove vengono i numeri

Sono i valori medi di una persona adulta usati in ortopedia e fisioterapia (tabella dell'American Academy of Orthopaedic
Surgeons, come la riportano le tabelle pubbliche: [Physiopedia](https://www.physio-pedia.com/Range_of_Motion_Normative_Values),
[studio CDC](https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html),
[tabella australiana](https://clik.dva.gov.au/book/export/html/78034)). La tabella originale non l'ho trovata: dove quelle
pubbliche non sono d'accordo (ginocchio 135-150, gomito 140-150, collo che gira 60-80) ho preso il numero più largo, così la guida
segnala solo quello che è impossibile davvero.

Tre numeri sono più larghi apposta, perché qui giocano nuotatori: l'anca che si apre a ginocchio raccolto (gambata a rana e
bicicletta), la punta del piede tesa, il collo all'indietro di chi nuota a testa alta. Se ad Ale un numero sembra sbagliato, si
cambia lì.

## Come si usa

- `npm run giunture`: prova che la guida legga bene (9 pose possibili passano, 21 da evitare sono segnate alla giuntura giusta).
- `npm run sonda-giunture -- 220 33`: gioca una partita del computer e dice, movimento per movimento, quante pose hanno una
  giuntura fuori, quali e di quanto. Con `--di=<movimento> --foto=<prefisso>` fotografa le pose segnate da tre lati.
- Un movimento nuovo deve passare la guida nella sua prova (per il salto del marcatore: `npm run duello-video`).
- La guida dice dove guardare, **l'occhio decide**: una posa segnata si fotografa e si guarda prima di correggerla.
- Dalla v2.85 l'ultimo passo sul modello (`grafica/ossa-vere.js`) non lascia girare su sé stesse le ossa di braccia e gambe più di quanto può una persona, senza
  spostare nessuna giuntura (`npm run ossa-vere`, `npm run ossa-partita`). Le giunture di questa guida non le rimette nei limiti lui.
- Dalla v2.86 tre passi prima di lui fermano avambraccio e anca al limite (`grafica/giunture-possibili.js`), portano mani e avambracci fuori dal proprio corpo
  (`grafica/mani-fuori.js`) e tengono il palmo sulla palla (`grafica/palla-nel-palmo.js`), senza scatti (`npm run corpo-possibile`). Spalla, caviglia, anca aperta e
  schiena restano da correggere nel movimento che le produce.

## Cosa trova oggi nel gioco

Partita di 220 s del computer, 81.000 pose: il 36% ha almeno una giuntura oltre il limite, il 14% in modo grave. È l'elenco da
cui partire quando si ripassano i movimenti già fatti, uno alla volta:

| Movimento | Pose gravi | Giuntura |
|---|---|---|
| Marcatore con la palla lontana (`palla marca`) | 71% | palmo girato troppo (dalle foto non si vede: da confermare a occhio) |
| Marcatore del centroboa che passa con le anche | 61% | spalla e palmo girati, anca |
| Palombella | 60% | palmo girato |
| Marcatore del centroboa disteso di fianco | 41% | spalla girata del braccio alto |
| Chi raccoglie la palla | 28% | palmo girato |
| Passaggio | 26% | palmo girato |
| Marcatore del centroboa che gira a nuoto | 23% | palmo girato |
| Chi tiene la palla | 19% | palmo girato |
| Centroboa seduto | 16% | gamba troppo aperta e anca girata |
| Portiere in attesa | 15% | punta del piede tirata troppo su |
| Tiro | 22% (12% fino alla v2.18) | spalla girata: dalla v2.20 la frusta resta più a lungo nella posa caricata della registrazione di Ale, senza mai superarla; nelle foto non si vede niente di storto |
| **Alza e tira (v2.23)** | prova `alza-tira` | braccia e busto dentro la guida; le gambe, sott’acqua, la passano di al massimo 14° per qualche fotogramma mentre il corpo si inclina tenendo TIRO |
| **Salto del marcatore (v2.18)** | **1%** | palmo, per un momento, uscendo dalla posa distesa |
| Nuoto | 2% | — |

Il palmo e la spalla «girati troppo» sono le misure più delicate: a braccio quasi teso il giro dell'avambraccio e quello della
spalla si confondono, e nelle foto delle pose segnate non si vede niente di strano. Prima di correggerle vanno confermate.

Gambe incrociate: 2 pose su 81.000 (prima della correzione, nel salto erano 10 fotogrammi su 58).
