# v0.99 — Beduina e sciarpa coordinate, avambracci senza salti; verifica del lavoro v0.93-v0.98

## Richiesta
Ale (01/12/2026), dopo le versioni v0.93-v0.98 di Codex:
> «Rieccoci: fai una verifica di quanto di nuovo è stato fatto. Dopodiché capiamo insieme cosa si può migliorare. Io sono sempre
> interessato a migliorare l'esperienza di gioco, evitando movimenti innaturali del corpo e migliorando l'AI dei giocatori in modo
> che simulino veramente gli spostamenti e la posizione tattica in acqua dei veri giocatori.»

> «Per favore controlla anche la beduina e la sciarpa. Entrambi i movimenti sono totalmente scoordinati e innaturali. Il braccio, il
> polso e la mano si muovono in modo innaturale.»

> «Io direi di fare la PR no? Così poi la posso mergiare.»

## 1. Verifica del lavoro di Codex (v0.93-v0.98)
Misure su `main` v0.98 (`db6cb8f`) contro la v0.92, partite computer contro computer ITA–HUN (sonde nello scratchpad, come nelle
versioni precedenti):
- **Difesa coordinata (v0.93)**: in parità gli attaccanti liberi entro 6,5 m dalla porta scendono da 7,3 a 2,0 a partita (sonda
  occasioni, 4 partite). Passo realistico.
- **Transizioni ordinate (v0.91)** conservate: coppie di compagni sotto i 2 m 0,54 → 0,47 per istante.
- **Uomo in più (v0.92)** conservato: schema avviato nel 100% delle superiorità, chi non ha palla nuota 1,01 m/s.
- **Scatti del corpo** (sonda della v0.90, 2 partite): 2920 → 2711, nessun peggioramento.
- **Espulsioni raddoppiate** (taratura, 16 partite, per squadra): 23,0 contro 10,6 della v0.92 (vero 11); dalla lotta al centro
  37,4% (vero 66%); azioni a partita 84,6 (vero 50); azioni in parità finite con un'espulsione 37,8% (vero 22%); gol 18,9 e tiri
  44,0 (veri 13,3 e 33). Causa misurata annotando ogni espulsione (4 partite per versione):

  | causa (a squadra a partita) | v0.92 | v0.98 |
  | --- | --- | --- |
  | interferenza sul tiro libero | 0 | 8,3 |
  | contrasto (soprattutto «fallo su chi palleggia») | 2,4 | 5,7 |
  | lotta al centro | 6,6 | 8,9 |
  | fallo voluto in controfuga | 1,1 | 0,6 |
  | falli semplici (non espulsioni) | 32,1 | 45,0 |

  Dalla v0.94 chi subisce fallo riparte nuotando con la palla (autopassaggio, `autoBatti` in `fisica.js`); l'autore del fallo resta
  fermo durante il fischio (`deadBall` con `fermoFallo`) e 0,18 s dopo la ripartenza `controllaInterferenza` lo trova ancora entro
  1 m: espulsione con probabilità 0,45 (`ARBITRI.interferenza`). Vale anche per il difensore comandato da Ale, che durante il fischio
  non può muoversi. **Non corretto in questa versione**: è la prima proposta per la prossima (il difensore si allontana nuotando
  durante il fischio, interferenza solo se ostacola davvero la battuta).
- **Movimenti** (sonda nuova `sonda-naturalezza`, 2 partite): giri del corpo oltre 300°/s 176 → 213 al minuto (12 giocatori),
  passaggi ripetuti tra disteso e dritto 39 → 43 al minuto; zig-zag rari (1,4 → 1,6).
- **iPhone**: con il pubblico 3D della v0.97 la scena arriva fino a circa 149.500 triangoli (limite 150.000): gli FPS vanno provati
  sul telefono di Ale (`?fps`).

## 2. Beduina e sciarpa: cosa c'era (misure prima)
Strumento `sequenza` (scratchpad): centroboa destro di spalle alla porta con il difensore dietro, gesto del computer (carica
0,16 s, frusta 0,173 s), cinque viste e misure di gomito, polso, rotazione dell'avambraccio, palmo, distanza mano/avambraccio–testa
a ogni fotogramma.
- **Avambraccio e palmo ruotavano di circa 120° in un solo fotogramma** 3-4 volte per gesto (all'avvio, a metà frusta, prima del
  rilascio e alla fine: 5000-7900 gradi al secondo). Causa: il palmo era chiesto in direzioni fisse (spesso quasi parallele
  all'avambraccio o irraggiungibili) e `corpo.js` limita la rotazione dell'avambraccio a ±120°: quando il palmo chiesto passava
  dall'altra parte, l'avambraccio saltava da un estremo all'altro.
- **Beduina**: la palla veniva tirata davanti al petto e poi «schioccata» sopra la spalla; alla fine del gesto il braccio tornava
  davanti a 13 m/s.
- **Sciarpa**: mano e avambraccio passavano **dentro la testa** per 0,17 s (fino a 5 cm), con il gomito chiuso a 48° e il braccio
  ripiegato davanti al viso.
- **In tutto il gioco** (sonda nuova `sonda-polsi`, 25 s di partita, 28 braccia): **722 salti dell'avambraccio oltre 90° in un
  fotogramma**, 653 dei quali nelle braccia di chi non ha la palla (la remata «a polpo» sta già al limite di rotazione e oscilla).

## 3. Riferimenti
Tesi del Politecnico di Torino sul tiro nella pallanuoto (2018, [PDF](https://webthesis.biblio.polito.it/7179/1/tesi.pdf),
pp. 27-28): beduina «il giocatore si trova di schiena rispetto alla porta quando la palla arriva di fronte al giocatore. Questi la
afferra e si porta in avanti con il busto. Di conseguenza il giocatore effettua una rotazione esterna del busto e della spalla,
portando il braccio indietro. La palla segue una traiettoria curvilinea e viene rilasciata»; sciarpa «riceve la palla di fronte e
prende la palla effettuando una rotazione interna del busto e della spalla. Portando quindi il braccio destro verso sinistra e
facendo leva con il braccio sinistro, il giocatore effettua una flessione del polso per indirizzare e lanciare la palla verso la
porta». Nella stessa tesi la tabella delle fasi del tiro di schiena («back shot»): palla davanti con la mano sopra; caricamento con
rotazione interna e flessione laterale del busto, palla alzata di lato mentre il braccio si apre; accelerazione con rotazione
esterna della spalla e traiettoria curva. Altre descrizioni trovate in rete (sciarpa: «movimento semicircolare verso la spalla
opposta», braccio che «passa davanti al viso e ruota dietro il giocatore») sono coerenti.

## 4. Cosa cambia (solo disegno)
Le giunture del gioco (`THROW` in `pose.js`), `p.ballW`, i tempi del gesto e il punto di rilascio non cambiano: la partita è la
stessa (verifica sotto).
1. **Linea del tempo propria** (`src/grafica/schiena-vista.js`, `SCHIENA_VISTA`): dalla palla presa (0) al rilascio (1) e alla
   chiusura (2). Il gesto del computer e il tocco breve la percorrono in tutto il tempo che il gioco concede fino al rilascio (carica
   + frusta); con TIRO tenuto il braccio si ferma caricato a metà e la frusta riparte da lì. Pose chiave nel sistema del busto, così
   il braccio segue la rotazione del busto (il busto guida, il braccio segue); interpolazione morbida tra le pose; la posa di
   rilascio si ricava dalla mano del gioco.
   - **Beduina**: palla presa davanti con la mano sopra, busto in avanti e ruotato verso l'interno, palla portata di lato con il
     gomito alto e l'avambraccio che scende verso la palla; poi rotazione esterna di busto e spalla: arco dal basso verso l'alto e
     rilascio sopra la spalla, palmo verso la porta; la chiusura riporta la mano in acqua di lato.
   - **Sciarpa**: braccio lungo verso destra (carica, busto girato a destra), spazzata davanti al corpo a braccio lungo e lontana dal
     viso, rotazione interna del busto, il braccio avvolge la testa come una sciarpa e la mano rientra davanti.
2. **Palmo dalla rotazione naturale dell'avambraccio** (`palmoDaGomito`): non si chiede più una direzione fissa; si parte dal gomito
   disegnato e si sceglie quanto l'avambraccio è ruotato (da supinato a molto pronato, mai oltre il possibile). Gomiti e rotazioni
   delle pose chiave scelti con una ricerca a tavolino: palmo verso il moto della mano e verso la porta, gomito e braccio lontani
   dalla testa, gomito che non cambia lato di colpo.
3. **Sciarpa vicino alla testa**: al rilascio la mano disegnata sta 10 cm più avanti e a sinistra del punto del gioco (il braccio gira
   attorno alla testa senza toccarla; la palla disegnata raggiunge quella vera nei primi centesimi di volo con il raccordo già
   esistente, `raccordoVista`) e la testa si gira un po' dall'altra parte.
4. **Avambracci senza salti, per tutti** (`corpo.js`, `ROT_VEL` = 30 rad/s): quando il palmo chiesto è oltre il limite, l'avambraccio
   resta dalla parte da cui arriva invece di saltare all'altro estremo, e non gira mai più veloce di circa 1700 gradi al secondo.
   Vale per tutte le braccia (gesti, palla tenuta, remata senza palla).

## 5. Numeri (prima → dopo)
Centroboa destro, difensore dietro, gesto del computer (salto = rotazione dell'avambraccio oltre 1500°/s o del palmo oltre
2500°/s in un fotogramma):

| voce | beduina prima | beduina dopo | sciarpa prima | sciarpa dopo |
| --- | --- | --- | --- | --- |
| salti dell'avambraccio/palmo | 4 | 0 | 4 | 0 |
| rotazione massima dell'avambraccio | 7886°/s | 1719°/s | 7161°/s | 1536°/s |
| tempo con mano o avambraccio nella testa | 0 | 0 | 0,17 s | 0 |
| distanza minima avambraccio–superficie della testa | 31 cm | 27 cm | −5 cm | +5 cm |
| gomito più chiuso fino al rilascio | 71° | 89° | 48° | 91° |
| palmo verso la porta al rilascio | 48° | 53° | 19°* | 49° |

\* Nella sciarpa di prima il palmo arrivava verso la porta con il salto di 120° del fotogramma precedente.

Varianti: tocco breve del giocatore (carica 0,04 s) 0 salti, mano fino a 14,3 m/s; mancino 0 salti (posa specchiata).
TIRO tenuto: vedi Verifiche.

In tutto il gioco (`sonda-polsi`, 25 s di partita, stesso seme): **722 → 0** salti dell'avambraccio oltre 90° in un fotogramma.

Immagini (righe: prima e dopo di lato, prima e dopo di fronte; otto momenti dalla presa a 0,07 s dopo il rilascio):
[beduina](../immagini/v099-beduina-prima-dopo.jpg), [sciarpa](../immagini/v099-sciarpa-prima-dopo.jpg).

## 6. Decisioni superate
- Beduina e sciarpa disegnate con la posa generica del tiro (palmo chiesto in direzioni fisse, carica `CARICA_VISTA`, rilascio e
  chiusura `THROW.R/F`, rientro verso la posa di prima) → linea del tempo propria (`SCHIENA_VISTA`), palmo dalla rotazione naturale
  dell'avambraccio, chiusura che riporta la mano alla remata; rilascio della sciarpa disegnato 10 cm più avanti e a sinistra.
- Avambraccio disegnato che, con il palmo chiesto oltre ±120°, si fermava al limite dalla parte del palmo (e saltava all'altro
  estremo quando il palmo passava dietro) → resta dalla parte da cui arriva e gira al massimo di 30 rad/s (`ROT_VEL`), per tutte le
  braccia.

## 7. Verifiche
- `npm run lint`: nessun errore.
- `npm run prove`: **94 PASS su 94** in 21,0 minuti; tra le prove ci sono quelle che usano beduina e sciarpa (`tiri-centro`,
  `boa-movimenti`, `tiro-comando`, `regia-tiro`, `replay`, `primi-piani`, `tattica`, `v046`) e `aspetto --solo-gioco`.
- **Partita identica**: `node tests/aspetto.mjs … --dist=<build v0.98> --salva=…`, poi lo stesso sulla v0.99 con `--confronta`:
  «partita simulata identica»; gambe sopra l'acqua 0/7117, 0/5500, 0/1341 campioni.
- `npm run aspetto -- --no-build --solo-foto`: «Tutto a posto», iPhone orizzontale 67 oggetti disegnati e 147.624 triangoli,
  iPhone piccolo 62 e 133.200, massimo 149.008 nelle sei viste: uguali alla v0.97-v0.98 (il cambiamento non aggiunge geometria).
- `npm run verifica -- --partite=0`: qualità e tornei superati; immagini: menu 0,01% (dentro la tolleranza), scatto 42,38%, azione
  61,16%, iPhone piccolo 34,26%, grande 36,92% fuori tolleranza. Sono gli stessi scarti misurati da Codex su `main` per la v0.97
  (42,82%, 61,42%, 35,77%, 38,10%): i riferimenti sono di prima del pubblico 3D. Confronti guardati, riferimenti non aggiornati.
- Sonde (scratchpad, ora anche in `strumenti/`): `sequenza-schiena` per beduina, sciarpa, tocco breve (carica 0,04 s) e mancino;
  `sonda-polsi` in partita (722 → 0 salti in 25 s; 0 anche in una seconda prova di 10 s).
- TIRO tenuto: la prova con un controller finto non è riuscita a mettere in scena la tenuta al centroboa (nella scena il difensore
  toglie la palla), quindi non è misurata. Dal codice: durante la tenuta resta la carica registrata del tiro normale con le finte
  (come prima); al rilascio la frusta parte dalla posa caricata (atto senza carica), non più dalla palla in acqua. Da guardare sul
  telefono.

## 8. Non fatto e prossimi passi
- Espulsioni raddoppiate dalla v0.94 (sezione 1): correzione proposta, da decidere con Ale.
- Giri del corpo troppo veloci e passaggi nervosi tra disteso e dritto (sezione 1): da misurare sul corpo disegnato e correggere.
- Tattica in parità (azioni troppo corte, movimenti senza palla, difesa sul lato debole): da decidere con Ale.
- La rovesciata (terzo tiro di spalle, oggi non scelto dal gioco) resta con il disegno di prima.
- Nessuna prova sul telefono vero da qui: gli FPS e il giudizio sul gesto spettano ad Ale.
