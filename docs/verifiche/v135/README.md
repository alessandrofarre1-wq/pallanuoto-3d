# Esultanze e tiri in partita

[Quattro esultanze con il tabellone](esultanze.webp) · [Otto fotogrammi dei tiri](tiri.webp) · [Stato e misure dei singoli fotogrammi](misure.json)

Le scene sono predisposte in una partita Italia–USA in Chromium touch, a 844 × 390 con DPR 1,5 e qualità Alta. Nella prima tavola il punteggio, il nome del marcatore e il gesto del pallanuotista provengono dal gioco. La verifica conta il gol soltanto quando il pallone attraversa la porta. Il comando **Salta** riporta il possesso alla squadra che ha subito la rete. Sul pareggio negli ultimi dieci secondi il primo piano mostra il portiere della squadra che ha segnato e la fascia identifica il marcatore.

Nella seconda tavola le riprese ravvicinate mostrano lo stesso istante simulato, ridisegnato con una camera di verifica. Il tiro umano usa il comando TIRO e la mira analogica. Il computer passa dalla sua scelta di tiro e, nel fuori ritmo, dalla propria finta. Le scene fissano la disposizione dei difensori, la posizione del portiere e, per la ricaduta, il tempo del suo salto precedente. Per i tentativi sotto braccio la prova posiziona il portiere a 30 cm dalla linea all’inizio della conclusione e lascia al motore il movimento successivo, la dispersione, l’urto e l’esito. La preparazione dei tiri usa semi ripetibili. La stessa azione dà sia un gol firmato **SOTTO BRACCIO**, sia un gol ordinario quando la dispersione sposta la palla all’esterno della mano. Le prove includono anche una presa e una deviazione su due tentativi di sotto braccio. Nelle due azioni laterali il portiere scivola nella stessa direzione. Quando sta per scoprire il palo il computer lo cerca. Quando è ancora in grado di coprirlo, conserva la mira sul lato opposto.

Il file delle misure riporta separatamente la variante cercata, il passaggio effettivamente confermato, la firma del replay e l’esito. Le coordinate del pallone, dei gomiti e delle mani sono in metri. I campioni GPU vengono dall’inquadratura di gioco. Le quattro esultanze sono state misurate sul commit `9b2b61f`. Gli undici tiri sono stati ripresi dopo la correzione della mira automatica. Le misure coprono la diretta con due riserve effettivamente visibili, il primo piano dell’esultanza e le tre camere del replay. La prova misura le chiamate di disegno e i triangoli su Chromium con WebGL software. Le prestazioni in fotogrammi al secondo su un iPhone fisico restano da misurare.

Su 39 fotogrammi disegnati il massimo è di 73 chiamate e 149.416 triangoli. I 14 giocatori hanno il corpo completo anche durante i due cambi. Il confronto geometrico indipendente ha dato 20.827 attraversamenti e 59.173 rigetti su 80.000 traiettorie mobili, senza discrepanze.

La prova di attacco contro pressing dura dieci minuti sul cronometro di gara. Al seme 57 misura 59 passaggi, di cui 6 al centroboa e 16 fra i posti 1–2 o 4–5. La tenuta più lunga dura 3,68 s. La prova estesa su due periodi (`npm run attacco-parita -- --prima-meta`) trova una tenuta di 8,35 s: la boa tenta più conclusioni tra contrasti ripetuti e consuma il possesso. La sequenza riproducibile è descritta nel [passaggio a Claude](../../PASSAGGIO-CLAUDE-CODE.md).

Per riprodurre le scene, eseguire questi comandi dalla radice del progetto.

```sh
npm run build
node tests/gol-tiri-contesto.mjs --no-build --foto=/tmp/waterpolo-v135
```
