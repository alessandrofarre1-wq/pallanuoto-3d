# Le esultanze dopo il gol

[Guarda i quattro gesti in partita](esultanze.mp4) · [Confronta le versioni di ascolto e schiaffo](confronto.mp4) · [Sequenze dei movimenti](esultanze.webp) · [Primi piani del viso](volti.webp) · [Viste della mano all’orecchio](ascolto.webp) · [Misure degli otto gol](misure.json)

Nel doppio tocco sul cuore il pugno destro raggiunge il pettorale sinistro, si stacca e lo tocca di nuovo. Nell’ascolto il marcatore porta la mano dominante dietro il paraorecchi. Nel richiamo apre le braccia, chiama e invita i compagni ad avvicinarsi. Nello schiaffo la mano dominante batte l’acqua per prima e l’altra risponde. I tempi indicati nelle immagini decorrono dal gol.

Le immagini vengono da Italia–USA giocata in Chromium touch a 844 × 390, DPR 1,5, con qualità Alta. La prova prepara punteggio e disposizione, poi fa partire un tiro. La palla deve attraversare la porta e il gioco deve attribuire il gol al tiratore. Il normale selettore sceglie la clip a partire dall’identità del marcatore e dal punteggio. Il test esegue otto azioni, una per gesto e per mano dominante. **Salta** deve chiudere il primo piano, riportare il possesso agli avversari e far esaurire la posa del marcatore.

Il viso viene dal modello di gioco con le deformazioni effettivamente applicate durante ogni gesto. Il foglio dei volti usa ritagli, tutti alla stessa scala, delle immagini originali. Nel foglio dedicato all’ascolto la prima riga mostra la regia effettiva del replay. Le altre danno due punti di vista d’ispezione dello stesso istante, per vedere l’orientamento della mano, del polso e del gomito.

La misura degli schizzi confronta il tempo e il punto di emissione con la posizione interpolata del palmo che attraversa la superficie, il verso della mano e la velocità di discesa. La quota e la spazzata del palmo nei successivi 700 ms verificano il ritorno in appoggio. I valori per ogni gol sono nel file delle misure. Il test controlla anche la posizione delle gambe, la continuità del movimento dei polsi e la loro visibilità in primo piano.

Su 824 pose di primo piano sono stati disegnati 124 fotogrammi con una GPU WebGL software. I massimi sono 43 chiamate di disegno e 149.492 triangoli, con 14 corpi completi. Per lo schiaffo sono riportati i due gol ripetuti dopo la correzione del recupero delle mani. Per gli altri tre gesti sono riportati i sei gol già ripresi con la stessa animazione e la stessa mimica. Restano da misurare gli FPS su un telefono fisico.

Questi comandi riproducono le azioni dalla radice del progetto.

```sh
npm run build
npm run esultanze-originali
```

Con `-- --foto=cartella` la prova salva anche i primi piani destri a 15 fotogrammi al secondo, un fotogramma dei mancini, le viste frontale e di profilo dell’ascolto e le misure complete. `--dist=cartella` indica una build già pronta.
