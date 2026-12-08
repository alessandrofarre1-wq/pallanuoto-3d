# v1.11 — Finte nella carica e stili di finta di Ale, cariche più lunghe, TIRO e SPRINT più distanti, sprint su S, prova dei tasti

## Richiesta
Ale (5-7 dicembre 2026), dopo la v1.09:
> «Secondo me lo puoi anche far fintare nel mentre che gestisce la direzione della palla. [...] attualmente il giocatore che prende
> la palla in mano per tirare non finta.»

> «Puoi anche associare diverse finte ai giocatori - chi finta in modo lento e con movimenti larghi e da sinistra verso destra con il
> braccio teso o chi fa movimenti veloci e stretti con il braccio piegato, chi mischia i due movimenti, chi utilizza dei movimenti
> portando la palla dietro la testa e poi avanti (quasi bloccando la palla prima del tiro per far "saltare il portiere"), chi finta
> solo di polso con il braccio teso.»

> «a volte mi capita di sfiorare il tasto tiro quando voglio scattare. Puoi distanziarli leggermente in modo che non abbia questo
> problema?»

> «Vorrei che il gioco fosse compatibile anche per controller tipo Backbone Gamepad BB-02 (o affini) [...] Anche per tastiera del pc
> vanno sistemati i tasti, ora per esempio lo shift schiacciato ripetutamente per gli scatti provoca un alert per lo shortcut e da
> fastidio al gioco.»

Gli spunti e l'ordine di lavoro, confermati da Ale («Si ok», «Si», «Si va bene»), sono in
[spunti-ale-dicembre-2026](../proposte/spunti-ale-dicembre-2026.md): questa versione fa **A** (cariche più lunghe, finta nella carica, stili
di finta), **B** (TIRO e SPRINT più distanti), **J** per lo Shift (sprint su un altro tasto) e il primo passo di **I** (prova dei
tasti del controller). La proposta delle cariche più lunghe viene dalla v1.09 (§11 del rapporto: «da decidere con Ale»).

Base: main `e9458b0` (PR #92, v1.09). Il ramo della sessione (`claude/gracious-rubin-rcvklk`) aveva già la v1.09 unita e non si
poteva riscrivere: il lavoro sta sul ramo nuovo `claude/v110-finte-tasti-179671412117013`. Il codice corrisponde alla memoria;
nessun ramo `codex/*` più recente di main. Il lavoro è nato come v1.10; l'8 dicembre Codex ha pubblicato la v1.10 con l'icona
dell'app (PR #93, main `cf48cc5`: icone, manifest e generatore, nessun cambio al gioco), quindi questa è la v1.11 (package 1.11.0)
con quel main unito. Nel piano le versioni dopo scalano di uno.

**Cambia la partita** (cariche, finta nella carica, portiere): misure prima e dopo nel §8.

## 1. Misura di partenza (v1.09)
`npm run taratura -- --partite=16` (ITA–HUN, 480 s per tempo, tre alla volta):

| Voce | v1.09 | Vero |
|---|---:|---:|
| tiri a squadra | 40,3 | 33 |
| gol a squadra | 16,6 | 13,3 |
| tiri in gol | 41,2% | 40% |
| espulsioni a squadra | 14,7 | 11 |
| espulsioni dalla lotta al centro | 65,0% | 66% |
| superiorità trasformate | 46,9% | 52% |
| rigori a partita | 2,1 | 1,8 |
| azioni a partita | 73,9 | 50 |
| parità: durata | 14,1 s | 21 s |
| parità: gol | 16,6% | 6-19% |
| parità: tiro sbagliato | 27,5% | 32% |
| parità: palla persa | 14,1% | 20% |
| parità: fallo in attacco | 13,0% | 15% |
| parità: espulsione procurata | 24,7% | 22% |
| palla in mano | 1,07 s | 0,6-1 s |

`npm run sonda-finte` (2 partite): 113 finte del computer (28,3 a squadra a partita), 98 su 100 da sole; dopo la finta tra 5 e 7 m
il computer passa l'83% delle volte e tira il 5%. **Dei 162 tiri del computer, solo il 3% arriva dopo una finta nello stesso
possesso** (è quello che ha visto Ale). Stili: mezza 35 finte, di polso 20, a raffica 20, larga 15, di spalla 12, di bomba 11.

`sonda-rotazione-tiro` (semi 33 e 40): spalle prima del tiro entro 4 m 639°/s di mediana (90%: 955), tiro di polso 329°/s (90%:
1123), i quattro tiri di polso peggiori a 1017-1197°/s con la carica di 0,04 s. `sonda-naturalezza` (semi 401 e 420): «palla con
palla · passaggio» 1374 scatti (la palla che salta nella mano all'avvio del passaggio), testa 195, zigzag 36.

## 2. Cariche più lunghe (`CARICHE`)
Tempo minimo dal comando al braccio carico, da dritti; da chi nuota disteso si aggiunge l'alzata di sempre (`startAct` in
`tiri.js`: 0,4 × 0,25 s nel passaggio, 0,25 s nei tiri):

| Gesto | Prima | v1.11 |
|---|---:|---:|
| passaggio del computer, da dritto | 0,08 s | 0,15 s |
| passaggio del computer, dal nuoto | 0,18 s | 0,25 s (l'«alzata in 0,25 s» di Ale) |
| passaggio del giocatore (PASSA, D) | 0,05 s | 0,15 s |
| tiro di polso del computer | 0,04 s | 0,15 s |
| TIRO toccato (tiro di polso del giocatore) | 0,04 s dopo il rilascio | il tempo del dito sul tasto conta: braccio carico 0,15 s dopo la pressione, almeno 0,04 s dopo il rilascio |

La frusta resta quella di prima e si aggiunge dopo (0,09 s nel passaggio, 0,11 s nel polso). Numeri in `taratura.js`
(`CARICHE`), chiamate in `ia.js` (`aiPass`, `aiShoot`, `chiudiFinta`) e `controllo.js` (PASSA, tocco di TIRO).

## 3. Finta nella carica del computer (`FINTA_CARICA`)
Prima il computer o tirava subito, o fintava come gesto a sé e poi, a braccio tornato carico più 0,2 s, decideva di nuovo: spesso
passava. Ora il computer che **ha deciso di tirare** con tempo e spazio alza la palla e finta nel suo stile, e il tiro parte da solo
a metà del ritorno del braccio, senza una nuova decisione (`fintaNellaCarica` in `ia.js`, `a.poi` in `updateActs`):
- per i tiri dal perimetro con tempo: di fine azione (gli ultimi 4,5 s del possesso, ma con almeno 3 s sul cronometro), con calma
  (pazienza, libero, superiorità, nessuno davanti) e, una volta su due rispetto agli altri, subito dopo un passaggio che ha liberato
  il tiratore (chi riceve libero spesso tira subito); entro 9 m dalla porta, nessun avversario di movimento entro 1,5 m (più vicino
  il difensore che non abbocca prova a rubare la palla, `doFake`), nessuna finta prima nello stesso possesso, già girato verso la
  porta (al massimo 1,2 rad), mai di spalle (beduina, sciarpa). Con meno di 2,5 s (sirena), al volo, sulle occasioni chiare, in
  entrata e al centro si tira subito come prima;
- quante volte dipende dallo stile (`FINTA_CARICA.quota`): dietro la testa 85 su 100, mezza 55, larga, a raffica e mista 50, di
  polso e solo polso 40, di bomba 35, di spalla 25;
- viene prima della finta separata della v0.55 («si finta molto e poi si tira, oppure si finta e si scarica»), che resta quando
  questa non si può fare o lo stile non la vuole;
- il tiro è il seguito dello stile: forte, di polso (a raffica, di polso, solo polso) o palombella (di bomba, solo con il portiere
  fuori); la seconda metà del ritorno della finta è la sua carica (almeno 0,1 s);
- durante la finta il corpo si gira come nel tiro (al massimo 6 rad/s, `GIRO_TIRO`);
- se nel frattempo il tiro non è più possibile (pressione, palla persa, tiro libero dentro i 6 m) il computer torna a decidere.

La prima versione valeva solo per i tiri «con calma», senza avversari entro 2,2 m e dopo la finta separata: nelle prove partiva,
ma in partita (`sonda-finte`, 2 partite) **1 tiro su 164**. Contando da dove nasce ogni tiro del computer (`window.__logTiri`) si
vede perché: i tiri con calma non ci sono quasi mai; dal perimetro con tempo si tira a fine azione (26 su 164) o subito dopo un
passaggio che libera (22); il resto sono tiri sulla sirena (30), del centroboa girato (17), occasioni chiare (16), al volo (13),
beduine e sciarpe (11), entrate (9). Al momento della decisione l'avversario più vicino stava a 1,44 m (mediana; 10%: 0,80 m, 90%:
2,79 m): con 2,2 m la finta restava quasi sempre fuori. Le misure dopo la correzione sono nel §8.

Il giocatore: **TIRO tenuto** fa già le finte continue (v0.76-v0.87) e tira al rilascio; il **tocco** di TIRO resta un tiro rapido
di polso. Il piano diceva «computer e TIRO toccato», ma una finta dura almeno 0,7 s e un tocco che finta non sarebbe più un tiro
rapido: Ale l'8 dicembre ha confermato (§13).

## 4. Stili di finta di Ale (`finte.js`)
Ogni giocatore ha il suo stile, sempre lo stesso (dal suo id e dalle statistiche, v0.55), e il suo marchio di fabbrica (verso,
larghezza, braccio, v0.87). Gli stili descritti da Ale:

| Ale | Stile | Come |
|---|---|---|
| «lento e con movimenti larghi e da sinistra verso destra con il braccio teso» | **larga** (rifatta) | sempre da sinistra a destra (verso l'esterno per un destro, al contrario per un mancino), sempre a braccio teso |
| «movimenti veloci e stretti con il braccio piegato» | **a raffica** (rifatta) | stretta e veloce, braccio piegato (9 giocatori su 10, poi sempre il suo) |
| «chi mischia i due movimenti» | **mista** (nuova) | alterna una finta larga a braccio teso e una stretta a braccio piegato; la prima a caso |
| «portando la palla dietro la testa e poi avanti (quasi bloccando la palla prima del tiro per far "saltare il portiere")» | **dietro la testa** (nuova) | avanti e indietro, la palla resta quasi ferma 0,14 s a fine accenno; il portiere abbocca una volta e mezza più spesso e **salta** (§5) |
| «chi finta solo di polso con il braccio teso» | **solo polso** (nuova) | il braccio resta teso, il polso va dal palmo al cielo (a vassoio) al palmo in giù e torna |

Gli stili di prima restano (di polso, mezza, di bomba, di spalla), con i giocatori ridistribuiti: nelle 24 rose (416 giocatori di
movimento) larga 13%, a raffica 13%, di polso 14%, mezza 13%, di bomba 10%, di spalla 13%, mista 10%, dietro la testa 7%, solo polso
8%. Chi ha potenza e velocità fa più spesso la mista, potenza e precisione la dietro la testa, precisione senza potenza la solo
polso. Negli stili descritti da Ale il braccio del marchio di fabbrica vale in ogni finta (`braccioFisso`; negli altri 85 volte su
100 come dalla v0.87). La scheda del giocatore li mostra («Finta mista · … · braccio teso e piegato»).

## 5. Il portiere che salta (`FINTA_DIETRO`)
Con la finta dietro la testa il portiere abbocca una volta e mezza più spesso della finta normale (0,45 × qualità × 1,5); quando
abbocca **salta**: nel disegno esce dall'acqua fino a 22 cm con le braccia alte e ricade in 0,6 s (`articolaVista`, solo disegno), e
per 0,9 s para 0,4 in meno (finta normale: 1,1 s e 0,25). Il tiro del computer parte mentre ricade (nella prova 0,72 s dopo il
salto). Stime, non misure.

Foto: [foglio degli stili](../immagini/v111-stili-finta.jpg) (`npm run finte-stili`, `strumenti/finte-stili-foglio.mjs`). Riga 1:
la finta nella carica di un tiratore «dietro la testa» a 6,5 m, in sei momenti della stessa azione (inizio, braccio carico, palla
avanti, palla quasi ferma, carica del tiro, rilascio). Riga 2: il portiere negli stessi momenti; abbocca a fine accenno e la testa
sale da 0,29 a 0,44 m, il tiro parte mentre ricade (0,8 s dopo il salto). Riga 3: solo polso da vicino (il braccio resta teso, il
palmo va dal cielo in giù e torna). Riga 4: mista (prima larga a braccio teso, poi stretta a braccio piegato, da dietro e di lato),
larga (da sinistra a destra, teso) e a raffica (stretta, piegato) al culmine dell'accenno. Nella scena un difensore sta 3 m davanti
al tiratore, di fianco alla linea del tiro: così il portiere resta tra i pali e il computer non lancia la palombella.

## 6. TIRO e SPRINT più distanti (B)
Sul touch TIRO sale di 14 px e SPRINT scende di 4 px (`stile.css`): tra i due 26 px invece di 8, e le zone di tocco (8 px attorno a
ogni tasto) non si sovrappongono più. Area di tocco 44 px conservata; prova `comandi-interfaccia` (iPhone piccolo e grande), foto di
`verifica`.

## 7. Sprint su S (J) e prova dei tasti (I, primo passo)
- **Tastiera:** lo sprint a tocchi passa da Shift a **S**, accanto a D del passaggio. Cinque Shift di fila aprono i «tasti
  permanenti» del sistema, che il gioco non può impedire. Ale può scegliere un altro tasto: il resto della tastiera è nella v1.15.
- **Controller:** nelle Opzioni c'è **Prova dei tasti** (`prova-tasti.js`): per ogni controller collegato mostra in diretta i tasti
  (si accendono in oro, con il valore dei grilletti), le levette e gli ultimi tasti premuti, con il nome nella mappatura standard e
  il comando che oggi usa quel tasto. Serve a sapere quali tasti del Backbone arrivano davvero al gioco (alcuni li tiene il sistema).
  Mentre è aperta il controller non comanda il gioco.

## 8. Misure dopo
`npm run taratura -- --partite=16` sulla build finale, stessi semi della misura di partenza (ITA–HUN, 480 s per tempo). Nella
colonna «prima prova» la build con la prima versione della finta nella carica (§3: quasi mai in partita), in «senza §10» la build
con la finta nella carica che funziona ma senza le correzioni emerse nelle prove (§10: controfuga, vantaggio e ripartenza):

| Voce | v1.09 | prima prova | senza §10 | v1.11 | Vero |
|---|---:|---:|---:|---:|---:|
| tiri a squadra | 40,3 | 39,0 | 38,6 | 39,4 | 33 |
| gol a squadra | 16,6 | 14,3 | 15,7 | 15,8 | 13,3 |
| tiri in gol | 41,2% | 36,5% | 40,7% | **40,0%** | 40% |
| tiri nello specchio | 74,6% | 74,1% | 74,1% | 75,3% | |
| parate a squadra | 13,5 | 14,7 | 12,9 | 13,9 | |
| parate sui tiri nello specchio | 44,8% | 50,7% | 45,1% | 46,9% | |
| espulsioni a squadra | 14,7 | 12,5 | 12,7 | 13,6 | 11 |
| espulsioni dalla lotta al centro | 65,0% | 68,1% | 67,2% | 64,1% | 66% |
| superiorità trasformate | 46,9% | 47,4% | 49,9% | 46,3% | 52% |
| rigori a squadra | 2,1 | 2,3 | 2,2 | **1,8** | 1,8 |
| azioni a partita | 73,9 | 70,8 | 71,7 | 72,3 | 50 |
| parità: durata | 14,1 s | 14,5 s | 14,4 s | 14,3 s | 21 s |
| parità: gol | 16,6% | 13,8% | 15,9% | 16,0% | 6-19% |
| parità: tiro sbagliato | 27,5% | 32,2% | 29,1% | 28,8% | 32% |
| parità: palla persa | 14,1% | 12,5% | 15,1% | 13,7% | 20% |
| parità: fallo in attacco | 13,0% | 15,2% | 13,7% | 14,4% | 15% |
| parità: espulsione procurata | 24,7% | 21,4% | 21,4% | 23,0% | 22% |
| palla in mano prima del passaggio | 1,07 s | 1,15 s | 1,15 s | 1,14 s | 0,6-1 s |

Voci a posto 8 su 15, le stesse della v1.09 (nella build senza §10 erano 9: anche la palla persa in parità, al 15,1%, era dentro
i limiti; ora è al 13,7%, troppo bassa come nella v1.09). Italia 13,4 → 13,4 gol, Ungheria 19,8 → 18,1. Con la prima prova
i tiri nello specchio erano gli stessi ma il portiere ne parava di più (50,7% contro 44,8%) e i tiri in gol erano scesi al 36,5%,
probabilmente perché il tiro di polso non parte più dopo 0,04 s e il portiere ha il tempo di mettersi. Con la finta nella carica
che funziona il portiere torna a parare come nella v1.09 (45,1% senza §10 e 46,9% nella finale): tiri in gol 40,0%, come nelle
partite vere. La finta nella carica (dal 5 al 9% dei tiri, sotto) ne spiega forse una parte; il resto è dentro la variazione tra
due gruppi di 16 partite. Tra la build senza §10 e la finale le differenze (superiorità 49,9 → 46,3%, parate 12,9 → 13,9, espulsioni 12,7
→ 13,6) sono dentro la variazione nota tra due gruppi di 16 partite: le correzioni del §10 toccano solo controfughe e ripartenze.
I gol restano alti (15,8 contro 13,3) perché si tira troppo (39,4 contro 33) in troppe azioni (72,3 contro 50): è il ritmo
dell'attacco, la proposta della tattica in parità ancora da decidere con Ale. Nessuna nuova taratura. La palla in mano prima
del passaggio si allunga di 0,07 s (le cariche).

Nei gol, per tipo (16 partite, v1.09 → v1.11): perimetro 18,6% → 22,8%, centroboa 23,2% → 20,8%, superiorità 41,4% → 39,9%,
entrate 8,9% → 8,3%, rigori 7,9% → 7,7%, controfuga 0 → 0,4%. Più gol dal perimetro, dove parte la finta nella carica, e meno dal
centroboa (anche senza §10: 20,3%), forse perché il passaggio al centro parte 0,07 s più tardi: da tenere d'occhio.

**Sonde in partita** (stessi semi delle misure di partenza; la partita cambia, quindi i momenti non sono gli stessi): `sonda-finte`
sulla build finale con 6 partite (v1.09 con 2), rotazione e naturalezza con 2 partite sulla build senza §10 (il §10 non tocca il
disegno):
- `sonda-finte`: finte del computer 28,3 → 29,0 a squadra a partita. **Tiri del computer dopo almeno una finta nello stesso possesso
  3% → 7%, con la finta nella carica 0 → 5%**, circa uno su venti (26 finte nella carica, 96% finite in tiro; dal via della finta al
  tiro in media 0,63 s). Per motivo del tiro (`window.__logTiri`, 6 partite): fine azione 13 su 87, dopo un passaggio che libera 2 su
  41, superiorità 8 su 18, sulla sirena 0 su 90 (come deciso). Dopo una finta tra 5 e 7 m il computer tira il 12% delle volte (v1.09
  5%) e passa il 76% (v1.09 83%); tra 7 e 9 m tira il 9% (3%). Il «recupero interrotto» (4-11% per stile, v1.09 0) sono le finte
  nella carica: il tiro parte a metà del ritorno del braccio, come deciso. Stili in partita: di spalla 104 finte, di bomba 55, mista
  49, mezza 47, a raffica 30, solo polso 20, larga 18, di polso 16, dietro la testa 9.
  Sulla build senza §10, nelle stesse 6 partite, le finte nella carica erano 46 su 506 tiri (9%; la prima misura con 2 partite dava
  il 12%). Con un contatore temporaneo dei motivi di scarto (solo nello scratchpad, non nel progetto; le partite restano identiche)
  le due build si fermano sugli stessi controlli: un avversario che ha appena contrastato, meno di 3 s, un avversario entro 1,5 m. La
  differenza è nel sorteggio della quota dello stile: nei tiri di fine azione lo supera il 57% delle volte nella build senza §10 e il
  24% nella finale, quindi a fine azione hanno tirato più spesso giocatori con le quote più basse (di spalla 25%, di bomba 35%). Le
  correzioni del §10 non toccano questa scelta: la frequenza dipende da chi arriva a tirare e dalle quote, che sono stime (§13).
- `sonda-rotazione-tiro`, spalle nel secondo prima del rilascio (mediana / 90%, gradi al secondo):

  | Tiri | v1.09 | v1.11 |
  |---|---:|---:|
  | tutti | 627 / 843 (154) | 590 / 844 (152) |
  | **tiro di polso** | **329 / 1123** (12) | **261 / 695** (16) |
  | entro 6 m dopo una finta | 477 (1) | 420 / 536 (13) |
  | oltre 6 m | 623 / 731 (63) | 420 / 709 (61) |
  | entro 4 m dalla porta | 639 / 955 (39) | 712 / 1010 (40) |
  | caso peggiore entro 6 m | 1304 | 1033 |

  Il tiro di polso, che nella v1.09 peggiorava per la carica di 0,04 s (busto protetto che non aveva tempo di sciogliersi), ora
  gira meno di tutti. Entro 4 m dalla porta va un po' peggio: in queste due partite ci sono più tiri dopo la girata (27 contro 17)
  e meno beduine (1 contro 9), con il fronte del corpo che gira di 108° invece di 56° (mediana) alla velocità della fisica, 630°/s:
  sono i giri del fronte già nella lista della v1.09 (cambiano il gioco, da decidere con Ale), qui più frequenti perché nel
  campione ci sono più girate; due partite sono poche per dire se le girate vicino alla porta aumentano davvero.
- `sonda-naturalezza` (24,7 minuti di gioco vivo): **scatti del corpo disegnato 2170 → 988** (88,1 → 40,0 al minuto), soprattutto
  la palla che salta nella mano all'avvio del passaggio, **1374 → 248**: con la carica di 0,15 s la pesca della v1.09 ha il tempo di
  portare la palla alla mano. Palla tenuta 499 → 446, palla nel tiro 59 → 49, tiro di polso 6 → 0, testa 195 → 197, inclinazione
  15 → 19, testa con la palla 15 → 26. Giri del fronte (4815 → 4762), giri delle spalle (4018 → 4056) e sfarfallio tra disteso e
  dritto (924 → 929) vengono dal gioco e restano quelli della v1.09.

## 9. Prova nuova
`npm run finte-carica` (`tests/finte-carica-v111.mjs`, in CI):
1. cariche: passaggio del computer 0,15 s da dritto e 0,25 s dal nuoto, del giocatore 0,15 s; TIRO toccato per 1, 3 e 9 fotogrammi:
   tempo sul tasto più carica 0,15 s, almeno 0,04 s dopo il rilascio;
2. finta nella carica (stile dietro la testa): finta e tiro in un solo gesto senza nuove decisioni, palla quasi ferma 0,14 s, il
   tiro parte dopo; il portiere salta (testa più in alto di almeno 12 cm), para 0,4 in meno e il tiro parte entro 0,9 s dal salto;
   il corpo gira al massimo a 6 rad/s finché la palla è in mano;
3. a raffica: il tiro dopo la finta è di polso; con un difensore a 1,2 m niente finta; a fine azione con 4,2 s sul cronometro e il
   difensore a 1,8 m il computer (aiCarrier, come in partita) finta nella carica e tira prima della sirena; con 2,2 s tira subito;
4. stili nelle 24 rose: tutti e nove almeno al 3%; larga sempre da sinistra a destra a braccio teso, a raffica a braccio piegato
   almeno 8 su 10, dietro la testa sempre avanti e indietro; mista che alterna larga a braccio teso e stretta a braccio piegato;
   solo polso: la mano si sposta meno di 12 cm rispetto alla spalla e il palmo gira da su a giù.

Nella prima prova la finta nella carica non partiva mai: `startAct` non risponde «fatto», risponde solo «rifiutato» (`false`), e
il controllo `!startAct(...)` la scambiava per un rifiuto. Corretto con `=== false`, come fanno tutte le altre chiamate.

## 10. Correzioni emerse nelle prove
Il primo giro di `npm run prove` sulla v1.11: 106 passi riusciti e 5 falliti su 111, in 23 minuti (`attacco`, `finte`,
`finte-mano`, `ritmo-attacco`, `telecronaca-densita`). Nessuna asserzione è stata cambiata o allentata.

**`attacco` (v0.91): due correzioni del gioco.**
- *Controfuga 1 contro 0* («va in porta e tira da vicino, o di palombella se il portiere esce»): il computer fintava e tirava da
  6,7 m dopo 2,53 s. Senza nessuno davanti, a ogni fotogramma poteva partire per caso la scelta generica del tiro (sotto gli 8,5 m,
  con la finta separata della v0.55 prima), prima della finta e del tiro del 1 contro 0 sotto i 5,4 m. Ora chi punta la porta senza
  nessuno davanti non usa quella scelta prima di 4,6 m (in vantaggio, `VANTAGGIO.punta`) o di 5,4 m (nel 1 contro 0 della
  controfuga, `VANTAGGIO.unoZero`: il numero che prima stava nel codice), salvo un difensore che lo raggiunge da dietro (entro 1,6 m,
  `VANTAGGIO.raggiunto`). Nella prova ora: palombella da 6,8 m dopo 1,48 s, con il portiere uscito (v0.88).
- *Ripartenza* («nessuno resta intorno a chi porta palla», decisione v0.58): un compagno entro 2,5 m in 28 istanti su 123 (il
  limite è uno su cinque). Due cause: chi portava palla, aggirando un difensore, scivolava verso il centro, nella corsia del
  centroboa che gli nuotava davanti, e lo raggiungeva; il centroboa, con un difensore vicino, non scattava (v0.67: scatta solo chi
  può guadagnare un vantaggio) e restava davanti a lui. Ora chi porta palla lontano dalla porta (oltre 12 m) si tiene ad almeno
  2,4 m di lato (`TRANSIZIONE.separa`) dal compagno che gli nuota davanti entro 6 m, e chi gli sta davanti nella sua corsia entro
  3,5 m scatta per lasciargli spazio. Nella prova ora 0 istanti su 123, coppie di compagni ad almeno 3,04 m (prima 2,13 m). Su 30
  semi la scena falliva 19 volte, ora 0; nella v1.09 15 volte su 30: passava per caso già prima di questa versione.

**`finte` (v0.85) e `finte-mano` (v0.87): le prove usavano giocatori che hanno cambiato stile** (§4). Il numero 4 dell'Ungheria ora
finta «dietro la testa», sempre avanti e indietro: la regola dei 70 su 100 nel verso preferito vale per gli stili senza un verso
fisso, quindi nella scena ha il suo stile della v1.09 («di spalla»). La finta «a raffica» ora tiene sempre il braccio del giocatore
(`braccioFisso`): la regola degli 85 su 100 si misura con la «mezza» finta, la più vicina alla raffica di prima, con 30 finte
invece di 20 e il cronometro dell'azione fermo durante la misura (l'azione di 20 s finiva dopo 18 finte). Con la mezza finta le
prime 18 sono uscite tutte con il braccio del giocatore: capita circa 5 volte su 100 (0,85 alla diciottesima), anche nella v1.09;
con 30 finte meno di una volta su 100. La scheda della finta mista dice «braccio teso e piegato» e la prova ora lo accetta.

**`ritmo-attacco` (v0.94): il confronto tra i due finali non partiva dallo stesso stato.** La prova gioca due volte la stessa
scena, con lo stesso seme: nel terzo tempo in parità e nel quarto sotto di due; nel secondo caso il computer deve tirare entro il
tempo che si è dato (7,7 s più 0,8) lasciando almeno 18 s sul cronometro. Nella v1.11 perdeva palla dopo 13,4 s senza tirare. La
scena però non ripartiva uguale: nella prima un difensore italiano era stato espulso e sostituito dal pozzetto, e la seconda si
giocava con un altro atleta nello stesso corpo (altre statistiche), con il portiere ancora nella parata e la lotta al centro di
prima, che la preparazione della scena non azzera. Ora prima di ognuno dei due finali parte una partita nuova (come in
`rigori-finali` dalla v0.98): la coppia differisce solo per periodo e punteggio. Così la v1.11 tira dopo 6,0 s con 24 s sul
cronometro; la v1.09, con la stessa prova, dopo 12,9 s (fallirebbe). Un solo seme dipende dal caso: su 40 semi, ognuno con la sua
partita nuova, il computer sotto di due conclude in tempo 29 volte nella v1.11 e 32 nella v1.09 (tiro a metà dei casi entro 6,8 s
contro 6,5 s): la differenza sta nel margine del caso (circa 3 su 40). Gli 0,3 s in più sono in linea con le cariche più lunghe
dei passaggi (0,07 s ciascuno); il tiro di chiusura di chi deve recuperare non parte da una finta (motivo «recuperare nel finale»)
e la finta nella carica non parte quando al piano restano meno di 3 s (`FINTA_CARICA.tempo`). Con i semi uno dopo l'altro, senza
partita nuova, avevo misurato 19 su 25 contro 16: anche quella misura aveva lo stesso difetto. La scena resta un solo
campione di un fatto che riesce tre volte su quattro: una prova su più semi sarebbe più solida (proposta, non fatta).

**`telecronaca-densita` (v1.04): una sola partita di 120 s.** La prova chiede almeno una frase su un passaggio e una su un tiro
in 120 s di una partita computer contro computer (seme 41). Nella prima build della v1.11 su cinque tiri uno era raccontato come
beduina e nessuno come «tiro»: la voce era occupata da un passaggio, la parata subito dopo prendeva il loro posto o la frase
scadeva (i tiri valgono 1,1 s, regola della v1.05). Con le correzioni dell'attacco la partita cambia e la prova passa (3 frasi sui tiri, 13 sui passaggi, 29
chiamate contro 7 della telecronaca di prima). Nessuna modifica alla telecronaca né alla prova.

## 11. Verifiche
- `npm run lint`: PASS.
- `npm run prove`: primo giro 106 passi su 111 in 23 minuti (§10); sulla build finale **111 su 111 in 24,0 minuti**. Nessuna
  asserzione cambiata o allentata; adattate `finte`, `finte-mano` (giocatori che hanno cambiato stile) e `ritmo-attacco` (partita
  nuova prima di ogni finale); nuova `finte-carica`, anche nella CI.
- Gambe mai fuori dall'acqua (`aspetto`, partita nella stessa build): 0 campioni su 7395 da dritti, 0 su 5343 in nuotata, 0 su
  1304 a metà.
- iPhone, vincoli di Ale (meno di 100 oggetti e 150.000 triangoli): con i due corpi dei cambi 76 / 149.480 (schermo grande) e
  76 / 149.477 (piccolo); replay del gol al massimo 54 / 146.786; sei viste dell'`aspetto` (`--no-build --solo-foto`) PASS, al
  massimo 68 / 146.756.
- `npm run verifica -- --partite=0`: qualità (13) e tornei (17) PASS; menu e sprint iniziale entro la tolleranza (0,01% e
  0,00%); azione, iPhone piccolo e iPhone orizzontale diversi dal riferimento (46%, 23%, 25%). Controllati uno per uno: stessi
  istanti con i giocatori in altri punti, perché la partita cambia già nella prima ripartenza (nella foto dell'azione, a 2:45,
  nel riferimento l'Ungheria aveva appena segnato, ora è 0-0 con l'azione in corso), e TIRO e SPRINT più distanti (CAMBIA e
  CONTRASTA fermi). I riferimenti, della v1.00, sono stati aggiornati con `npm run verifica:aggiorna -- --partite=0`; rifatta la
  verifica, cinque immagini identiche ai nuovi riferimenti.
- Le sei partite standard della verifica girano una volta sola, nella CI della PR.

## 12. Decisioni superate
- Cariche: passaggio del computer 0,08 s (dal nuoto 0,18 s), del giocatore 0,05 s, tiro di polso 0,04 s → 0,15 s da dritti (dal
  nuoto 0,25 s il passaggio); TIRO toccato 0,04 s dopo il rilascio → 0,15 s dalla pressione, almeno 0,04 s dopo il rilascio.
- Il computer che decide di tirare dal perimetro non finta (o finta come gesto a sé e poi decide di nuovo, e spesso passa) → finta
  nella carica, nel suo stile, e tiro senza nuova decisione (`FINTA_CARICA`), prima della finta separata della v0.55.
- Stile larga: verso e braccio dal marchio di fabbrica → sempre da sinistra a destra a braccio teso; a raffica: braccio piegato
  15 giocatori su 100 → 90; tre stili nuovi (mista, dietro la testa, solo polso) e giocatori ridistribuiti tra nove stili.
- Braccio della finta dal marchio di fabbrica 85 volte su 100 (v0.87) → sempre negli stili descritti da Ale.
- Portiere che abbocca: per 1,1 s para 0,25 in meno → con la finta dietro la testa per 0,9 s 0,4 in meno, abbocca una volta e mezza
  più spesso e salta (disegno).
- Sprint da tastiera su Shift → S.
- TIRO e SPRINT sul touch a 8 px → 26 px.
- Verso della finta preferito 70 volte su 100 per tutti (v0.87) → per gli stili senza un verso fisso (larga sempre verso l'esterno,
  dietro la testa sempre avanti e indietro).
- Chi punta la porta senza nessuno davanti poteva fintare e tirare con la scelta generica già da 6-8 m → non prima di 4,6 m in
  vantaggio e di 5,4 m nel 1 contro 0 della controfuga, salvo un difensore che lo raggiunge da dietro (§10).
- Ripartenza: chi porta palla poteva scivolare nella corsia del compagno che gli nuota davanti → oltre 12 m dalla porta resta ad
  almeno 2,4 m di lato da lui (§10).
- Ripartenza: scatta solo chi può guadagnare un vantaggio (v0.67, scelta di Ale) → scatta anche chi sta davanti a chi porta palla,
  nella sua corsia ed entro 3,5 m, per lasciargli spazio (decisione v0.58; Ale vuole la ripartenza sugli schemi di apertura, §13).

## 13. Non fatto, domande per Ale
**Risposte di Ale (8 dicembre, dopo l'apertura della PR #94):** 1) tocco di TIRO senza finta: sì; 2) «secondo me il tiro fintato è più frequente, a volte capita che si finta e poi si passa la palla anziché tirare ma non saprei come gestirla»; 3) sprint su S: «Va bene»; 4) «in ripartenza i giocatori dovrebbero seguire gli schemi di apertura e dovrebbero essere meno di intralcio tra di loro»; «Per il resto vai avanti con la PR perché voglio testare tutte queste migliorie che hai realizzato». Quindi: tocco e sprint confermati; finta nella carica più frequente e ripartenza sugli schemi di apertura (le aperture del portiere e i posti della transizione ordinata della v0.91 ci sono già: va capito dove i compagni si intralciano) nelle prossime versioni, da ordinare con Ale; la PR va unita dopo la CI verde per provarla. Le domande qui sotto sono quelle della PR.

- **Tocco di TIRO**: resta un tiro rapido di polso, senza finta. Una finta dura almeno 0,7 s: un tocco che finta non sarebbe più un
  tiro rapido. Le finte del giocatore restano con TIRO tenuto, nello stile del giocatore selezionato (tempi, verso, braccio; con la
  finta dietro la testa la palla resta quasi ferma e il portiere può saltare), sopra la posa registrata della tenuta. *Domanda: va
  bene così, o vuole che anche il tocco finti?*
- **Sprint su S**: *va bene, o preferisce un altro tasto?* Il resto della tastiera (spunto J) è nella v1.15.
- **Backbone**: *aprire Opzioni → Prova dei tasti con il controller collegato e dire (o mandare una foto) quali tasti si
  accendono.* I comandi del controller sono nella v1.15 (spunto I).
- **Quante finte nella carica**: nella versione finale il computer finta nella carica in circa 1 tiro su 20 (5%; nei tiri di fine
  azione 1 su 7). Le quote per stile sono stime (dietro la testa 85%, mezza 55%, larga, a raffica e mista 50%, di polso 40%, di bomba
  35%, di spalla 25%) e gli stili più frequenti in partita sono proprio di spalla e di bomba. *Domanda: le vuole più frequenti?*
  Basta alzare le quote, per esempio tutte almeno al 50%.
- Le quote delle finte per stile, il salto del portiere e quanto para meno sono stime, non misure di partite vere.
- La finta nella carica non vale sui tiri sulla sirena (meno di 2,5 s), al volo, sulle occasioni chiare, in entrata e del
  centroboa: lì si tira subito come prima.
- **Scatto in ripartenza** (§10): chi sta davanti al compagno con la palla nella sua corsia ora scatta per lasciargli spazio, anche
  se il difensore vicino gli toglie il vantaggio (prima, scelta di Ale della v0.67, scattava solo chi poteva guadagnarlo). *Va bene?*
- Il finale sotto di due di `ritmo-attacco` è un solo seme di un fatto che riesce tre volte su quattro: una prova su più semi sarebbe
  più solida (non fatta, è una prova di Codex).
- FPS su iPhone vero: da provare con `?fps` (gli oggetti disegnati non cambiano).
- Prossimo: v1.12 (spunti F e G: niente tiro diretto dentro i 6 m dopo un'espulsione, «alza e tira» dopo un fallo semplice fuori
  dai 6 m).
