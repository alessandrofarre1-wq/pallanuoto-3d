# Catture di movimento del saluto prepartita

Due attori si incrociano camminando e si danno il cinque. Il Carnegie Mellon University Graphics Lab ha registrato entrambi i soggetti nello stesso spazio a 120 Hz. Il catalogo distingue il cinque alto dal cinque basso e identifica separatamente le due persone di ciascuna presa. Le camminate individuali provengono dallo stesso archivio. [Database CMU](https://mocap.cs.cmu.edu/) · [Indice delle registrazioni](https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/cmu-mocap-index-text.txt)

| Gesto | Registrazioni | Campioni utili | Tempo dal primo all’ultimo campione | Osservazione |
| --- | --- | ---: | ---: | --- |
| Cinque alto | 20_11 e 21_11 | 232 | 1,925 s | Le destre si avvicinano a circa 1,08 s e a 1,61 m di altezza. |
| Cinque basso | 20_12 e 21_12 | 246 | 2,042 s | Le destre si avvicinano a circa 0,84 s e a 0,88 m di altezza. |
| Camminata | 07_01 | 316 | 2,625 s | Due arrivi del piede sinistro ai campioni 54 e 185 delimitano una falcata di 1,49 m in 1,092 s. |
| Camminata | 35_01 | 358 | 2,975 s | Due arrivi del piede destro ai campioni 75 e 209 delimitano una falcata di 1,43 m in 1,117 s. |

Gli indici partono da zero sul primo campione acquisito. I due bacini percorrono rispettivamente 1,80 e 1,95 m nel cinque alto, 2,27 e 2,55 m in quello basso, misurati tra inizio e fine. L’istante del gesto si stima con la distanza fra le nocche destre. La conversione degli scheletri lascia circa 15 cm nel cinque alto e 30 cm in quello basso fra questi punti anatomici. L’appoggio dei palmi va quindi verificato sulle superfici delle mani dei giocatori in partita.

Il filmato di riferimento proietta gli 83 marcatori fisici dei due attori dai file Vicon C3D della CMU. Ciascuna ripresa è mostrata a velocità reale e poi al rallentatore. Il punto chiaro segue il marcatore dorsale della mano destra. Nel cinque alto i due marcatori delle mani si avvicinano a 53 mm a 1,075 s. Nel basso il marcatore di una mano passa a 64 mm da quello sul polso opposto a 0,783 s. I marcatori sono fissati sulla pelle e presentano distanze diverse dai centri articolari dei BVH usati nel gioco. [Filmato delle due catture](./riferimento-cmu.mp4) · [C3D originale del cinque alto](https://web.archive.org/web/20260613062216id_/http://mocap.cs.cmu.edu/subjects/20/20_11.c3d) · [C3D originale del cinque basso](https://web.archive.org/web/20260613054235id_/http://mocap.cs.cmu.edu/subjects/20/20_12.c3d) · [Sistema ottico della CMU](https://web.archive.org/web/20261217202808/http://mocap.cs.cmu.edu/info.php)

Nel prepartita attuale i saluti occupano sette secondi, da 0:39 a 0:46. Due file si incrociano sullo stesso tratto di sponda. Nel primo piano del cinque alto il giocatore offre il palmo mentre i piedi continuano a camminare. Il cinque basso precede un campo più largo, dove un’altra coppia si prepara mentre quella precedente sfila. Il cambio di appoggio tra camminata e presa è abbinato sulle rotazioni locali di cosce, tibie e piedi al limite della clip e 140 ms dentro il gesto. Il controllo ottico verifica pianta, sguardo e contatto sui giocatori in scena. Il saluto in fila si vede a 4:23–4:31 della finale Spagna–Ungheria fornita come riferimento. [Misure dei cinque in partita](./cinque-scena.json)

L’estratto di Italia–Ungheria della v2.09 mostra le due prese originali nei precedenti quattro secondi della presentazione. [Primi piani delle due catture sui giocatori](./saluto-mocap.mp4)

## Fonte e permesso d’uso

Bruce Hahne ha convertito i file ASF/AMC della CMU in BVH compatibili con MotionBuilder. Il Graphics Lab autorizza a includere le catture in prodotti venduti commercialmente e vieta la rivendita diretta dei dati, anche convertiti. I BVH di lavoro sono scaricati in locale. Nel gioco è incluso il movimento adattato ai giocatori. Hahne non aggiunge restrizioni nella propria conversione. Condizioni e dati verificati il 26 dicembre 2026. [Condizioni originali pubblicate da CMU, copia del 25 novembre 2026](https://web.archive.org/web/20261125080829/http://mocap.cs.cmu.edu/) · [Condizioni della distribuzione, sezione «USAGE RIGHTS»](https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/READMEFIRST.txt#L169-L183)

> The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

## Riproduzione

Dalla radice del progetto, con le dipendenze installate, eseguire il comando seguente con una cartella di lavoro. Lo script recupera i sei BVH della revisione fissata oppure riusa le copie locali e ne verifica lo SHA-256 prima della conversione.

```sh
node strumenti/importa-cinque-cmu.mjs /tmp/waterpolo7-mocap
node strumenti/retarget-incontri-cmu.mjs /tmp/waterpolo7-mocap src/grafica/dati/incontri-cmu.js
node tests/pregara-ottica.mjs
```

L’importatore applica i canali di ogni BVH lungo la gerarchia specifica dell’attore. Conserva l’origine condivisa delle due persone e usa l’asse Y verticale. Separa il primo fotogramma, la posa di calibrazione aggiunta dal convertitore. Esporta i successivi campioni a 120 Hz con coordinate mondo in millimetri e quaternioni mondo XYZW. Entrambi sono Int16 little-endian e i quaternioni sono normalizzati sulla scala 32767. Posizione e orientamento della posa di calibrazione sono disponibili separatamente per il trasferimento sul rig del gioco. [Importatore](../../../strumenti/importa-cinque-cmu.mjs) · [Conversione sul rig dei giocatori](../../../strumenti/retarget-incontri-cmu.mjs)

Il test applica il movimento agli stessi modelli usati in partita. In ciascun incontro controlla il contatto fra i palmi, l’appoggio dei piedi e lo spazio fra polso e manica. [Misure sul giocatore e sull’accappatoio](ottica.json) · [Tempi delle due inquadrature](cinque-scena.json).
