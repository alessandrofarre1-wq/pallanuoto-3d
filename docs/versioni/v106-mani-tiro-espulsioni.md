# v1.06 — Mani delle esultanze, niente giro prima del tiro, chi fa fallo si allontana

## Richiesta
Ale (04/12/2026), dopo le tre proposte della v0.99 (espulsioni, corpo più naturale, tattica in parità):
> «Ok e allora cerchiamo di sistemare le cose però ho notato anche altre cose da sistemare: 1) le mani nelle esultanze sono flosce
> oppure hanno delle posizioni innaturali 2) il giocatore che tira vicino alla porta ha ancora quel movimento di rotazione prima di
> tirare e questa cosa non va bene»

Poi: «Puoi proseguire». In questa versione: le mani (§1), il giro prima del tiro (§2) e la prima delle tre proposte, le espulsioni
(§3). Il corpo più naturale (giri troppo veloci e passaggi nervosi tra disteso e dritto) è il lavoro della prossima versione; la
tattica in parità cambia il ritmo della partita e va prima proposta ad Ale (§8).

## 1. Le mani nelle esultanze (solo disegno; `src/grafica/esultanza-registrata.js`, `MANI_ESULTANZA`)
**Perché erano flosce.** Le dita delle sette clip del pacchetto v12 hanno due soli stati: la posa di riposo del modello (dita tese e
aperte a ventaglio, rigide) e un pugno con il pollice dritto che pende lungo il polso. La mano che non fa il gesto resta a ventaglio
per tutta l'esultanza, anche nel «doppio pugno» (dovrebbe chiudersi) e nell'«arco verso il cielo» (dovrebbe indicare). Il nostro
modello le riproduceva fedelmente: entro 7° per nocca (foglio `strumenti/mani-esultanze-foglio.mjs`, nuovo).

**Ora.** Le dita prendono forme naturali della mano con i tempi della clip. Quanto è chiusa la mano nella clip (la seconda nocca di
medio, anulare e mignolo, e a parte quella dell'indice) la porta dalla forma aperta al pugno:
- mano aperta **rilassata** (dita un po' piegate e vicine, non a ventaglio); nello schiaffo all'acqua mano a **pala** (dita unite e
  tese, ferme);
- **pugno** vero, con il pollice che si chiude sopra indice e medio, dentro la larghezza della mano;
- mano che **indica**: indice dritto, le altre dita a pugno e il pollice appoggiato sul medio;
- la mano sinistra fa il pugno nel «doppio pugno» e indica nell'«arco verso il cielo»;
- i mancini fanno le stesse forme allo specchio.

Le giunture del gioco (`p.J`), la palla (`p.ballW`) e la partita non cambiano: è disegno.

**Misure** (nuova prova `tests/esultanza-dita.mjs`, nella catena `npm run tiro-registrato`): sette esultanze, destro e mancino, due
sensi del campo, 3,6 s dal gol a 60 fotogrammi al secondo (6048 mani misurate).

| | prima (clip del pacchetto) | v1.06 | soglia della prova |
| --- | --- | --- | --- |
| pugno: piega delle dita, la meno chiusa | 14° | 242° | almeno 200° |
| mano che indica: indice, piega più forte | 19° | 13° | al massimo 20° |
| mano aperta: piega più forte (rilassata, non chiusa) | 40° | 101° | al massimo 110° |
| schiaffo all'acqua: piega più forte (pala) | 38° | 15° | al massimo 20° |
| nocche piegate all'indietro, la peggiore | −69° | −0,4° | non oltre −3° |
| ventaglio: dita più aperte | 36° | 9° | al massimo 20° |
| scatto più grande tra due fotogrammi | 154° | 29° | al massimo 35° |
| destro e mancino allo specchio | 0,06° | 0,001° | |

## 2. Il giro prima del tiro
Misurato prima in partita (sonda nuova `strumenti/sonda-rotazione-tiro.mjs`: per ogni tiro, nell'ultimo secondo prima del rilascio,
il fronte del giocatore, la linea delle spalle e quella delle anche del corpo disegnato) e in scene ferme (prova nuova
`tests/rotazione-tiro.mjs`). Le cause erano tre, due nel disegno e una nel gioco.

**Disegno: la carica attraversava tutta la registrazione** (`src/grafica/tiro-plask-vista.js`). Il tiro diretto (computer, tiro al
volo, rigore del computer) nella sua carica (0,12-0,3 s) ripercorreva tutto il prefisso del tiro registrato con Plask (5,9 s): lì il
busto parte girato di circa 127° dal bersaglio e arriva a 25° solo alla carica. Prima di ogni tiro le spalle giravano di 146-153°
avanti e indietro, fino a 2.600°/s. La tenuta di TIRO del giocatore non lo faceva dalla v0.77. Ora anche il tiro diretto parte dalla
posa caricata e la posa registrata entra in tutta la carica del gioco (da 0,10 a 0,30 s; prima sempre 0,10 s). Frusta e recupero
come prima.

**Disegno: il bacino della palla protetta girava al contrario** (`src/grafica/pose.js`, `GIRO_BACINO_VISTA`). Con un avversario
vicino il giocatore protegge la palla girando busto e testa; la torsione era registrata con il segno opposto al giro dato alle
spalle, così il bacino girava il doppio dalla stessa parte (−132° con le spalle a −62°) e all'avvio del tiro tornava indietro di 94°
in un fotogramma. Ora il segno è quello giusto e bacino e gambe seguono il 40% del giro delle spalle (lo stesso nel busto del
rigore).

**Gioco: tutto il corpo si girava di colpo** (`src/fisica.js`, `src/tiri.js`, `GIRO_TIRO` in `src/taratura.js`). Chi protegge la
palla volta le spalle all'avversario, spesso alla porta; quando partiva il tiro il fronte si girava verso il bersaglio alla velocità
di tutti i gesti, 16 rad/s (917°/s): fino a 173° in 0,18 s, poi il tiro. Nella sonda capitava in 8 tiri su 29 entro 4 m dalla porta.
Ora nel tiro (gesto o carica di TIRO) il corpo si gira al massimo a 6 rad/s (344°/s) e la carica dura almeno quanto serve al giro
oltre 0,5 rad (circa 30°), che fa il busto nel gesto: mezzo giro richiede circa 0,44 s, come in verticale con la bicicletta. È una
stima, non una misura. Passaggi e finte girano come prima; beduina e sciarpa mirano già di spalle e non aspettano.

**Misure nelle scene ferme** (`tests/rotazione-tiro.mjs`, in CI; vicino alla porta, con e senza un avversario a 1 m, due versi, mano
destra e sinistra; dall'inizio del gesto alla fine della carica):

| scena | prima (v1.05) spalle | v1.06 spalle | v1.06 anche |
| --- | --- | --- | --- |
| tiro del computer (44 casi in tutto) | 146-153°, fino a 2.581°/s | 38°, al massimo 732°/s | 18° |
| tiro lento | | 40°, 558°/s | |
| torsione | | 40°, 676°/s | |
| tiro al volo da disteso | | 51°, 479°/s | |
| rigore | | 19°, 252°/s | |
| tenuta di TIRO | | 6°, 58°/s | |

Con l'avversario vicino, prima, le anche giravano di 90-126° (fino a 214° in partita). Il giro di tutto il corpo verso il bersaglio
(48 casi, partenza a 90°, 135° e 175° dal bersaglio): al massimo 344°/s; al rilascio il corpo guarda il bersaglio entro 3° (tiro),
7° (polso), 3° (torsione), 0° (tenuta); la carica dura 0,18-0,43 s. Resta la carica rapida del computer, circa 38° nei suoi 0,12 s
(fino a circa 730°/s per due o tre fotogrammi): è il tempo del gioco, non del disegno; la prova lo tiene sotto 800°/s e 55°.

**Misure in partita** (sonda, 2 partite da 480 s, ITA–HUN): MISURE_SONDA

## 3. Espulsioni: chi fa fallo si allontana (`src/regole.js`, `src/partita.js`, `INTERFERENZA` in `src/taratura.js`)
**Il problema** (verifica della v0.99). Dalla v0.94 al fischio di un fallo si fermavano sia chi l'aveva subito sia chi l'aveva fatto.
Chi subisce fallo può poi battere e ripartire nuotando: 0,18 s dopo l'arbitro guardava se chi aveva fatto fallo era ancora entro
1 m e lo espelleva per interferenza 45 volte su 100. L'autore del fallo, fermo per tutto il fischio, era quasi sempre lì: 8,3
espulsioni per interferenza a squadra a partita (0 nella v0.92); in tutto 23 a squadra (vere 11). Chi si allontanava davvero era
scusato solo nei primi 0,6 s dal fallo, cioè mai, perché il fischio dura 0,8 s. Anche il difensore di Ale non poteva allontanarsi.

**Le regole** (World Aquatics 2026, parte sesta): 10.1.1 è espulsione interferire con il tiro libero, anche non allontanandosi di
almeno 1 m dalla palla o alzando il braccio prima di esserlo; 12.7.2.1 non è fallo se si batte mentre il difensore si sta
allontanando senza ritardo e senza alzare il braccio.

**Ora.**
- Al fischio si ferma chi ha subito il fallo; chi l'ha fatto smette di spingere (slancio, contrasto e gesto finiscono) e nuota via
  verso un punto a circa 1 m da lui, già durante il fischio (prima solo dopo la ripresa). Lo fa anche il difensore di Ale se non
  tocca la levetta; con la levetta decide Ale.
- Chi si sta davvero allontanando non è espulso, anche dopo il fischio (non più solo nei primi 0,6 s).
- Entro 1 m l'espulsione arriva solo se ostacola la battuta: davanti a chi batte nella direzione del gioco (passaggio, tiro o nuotata
  con la palla), a contatto (sotto 0,85 m), con il braccio alzato, un contrasto o uno slancio. Dietro, fermo e con il braccio giù,
  l'arbitro lascia giocare: è la proposta della v0.99 accettata da Ale; la regola scritta chiederebbe comunque di allontanarsi.
- Quando c'è l'interferenza l'arbitro fischia 45 volte su 100, come prima (`ARBITRI.interferenza`, per la severità scelta nelle
  Impostazioni).
- Per le misure ogni espulsione ora ha il suo motivo (`statistiche.js`; il bilancio stampa «espulsioni per motivo»); il gioco non lo
  legge.

**Prova** `tests/fallo-ripresa-v094.mjs` (di Codex, aggiornata): al fischio ferma solo la vittima, l'autore si allontana nuotando
(mai più di 8 cm in un fotogramma), interferenza: chi arretra non è espulso, chi resta davanti o è comandato e resta vicino sì; nuovi
casi dietro chi batte (fermo con il braccio giù: nessun fischio; con il braccio alzato o a contatto: espulsione). 50 casi, due
versi, PASS.

## 4. Partita: prima e dopo (16 partite ITA–HUN, `npm run taratura`)
MISURE_TARATURA

## 5. La partita non cambia per le parti di solo disegno
MISURE_IDENTICA

## 6. Verifiche
MISURE_VERIFICHE

## 7. Decisioni superate
- Dita delle esultanze come nelle clip del pacchetto v12 (v1.04) → forme naturali della mano (rilassata, pala, pugno, indica) con i
  tempi della clip; la sinistra chiude o indica dove la clip la lascia aperta.
- Tiro diretto che nella carica ripercorre il prefisso registrato (v0.74-v1.05) → parte dalla posa caricata, come la tenuta dalla
  v0.77; posa registrata che entra in tutta la carica (0,10 → 0,10-0,30 s).
- Torsione della palla protetta e del busto del rigore registrata con il segno opposto (bacino che gira il doppio e torna indietro)
  → stesso segno delle spalle, bacino al 40%.
- Nel tiro il corpo si gira a 16 rad/s come ogni gesto → al massimo 6 rad/s; la carica aspetta il giro oltre 0,5 rad.
- Ripresa dopo fallo v0.94 «autore e vittima si arrestano» → al fischio si ferma solo la vittima; l'autore si allontana nuotando già
  durante il fischio, anche il difensore di Ale senza levetta.
- Chi si allontana scusato solo entro 0,6 s dal fallo → sempre, finché si allontana senza ostacolare.
- Interferenza per la sola distanza (entro 1 m) → solo se ostacola: davanti, a contatto, braccio alzato, contrasto o slancio.

## 8. Non fatto, prossimi passi
- **Corpo più naturale** (proposta 2 della v0.99): giri del corpo oltre 300°/s per almeno 0,1 s 213 al minuto e passaggi nervosi tra
  disteso e dritto 43 al minuto (misure v0.98, due partite). Prossima versione.
- **Tattica in parità** (proposta 3): azioni di circa 12,5 s contro 21 vere, movimenti senza palla e lato debole. Cambia il ritmo
  della partita: proposta concreta ad Ale prima di svilupparla.
- La carica rapida del tiro del computer (0,12 s) resta rapida: allungarla cambierebbe il ritmo dei tiri; da decidere con Ale.
- FPS sull'iPhone vero: da provare da Ale (`?fps`).
