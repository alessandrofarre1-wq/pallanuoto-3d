# La sciarpa sul corpo della boa

La prova usa il modello in acqua dell’Italia contro l’Ungheria, a 2,7 m dalla porta. Bruni esegue il tiro di schiena con la destra e con la sinistra. Nelle due azioni qui sotto il portiere è spostato e il tiro a rimbalzo mira al lato libero. Il gioco assegna il gol e ne riproduce il replay. Il confronto parte da `fae76fc`.

La tabella indica la massima profondità in millimetri **prima → dopo**. Ogni colonna considera insieme petto, collo e testa con la calotta. I campioni in diretta partono dall’avvio della sciarpa e proseguono oltre la chiusura del braccio. Nella moviola la sonda legge ossa, pelle deformata e sfera al momento della chiamata di disegno, anche fra due pose registrate. La misura geometrica evita la rasterizzazione GPU.

| Mano e ripresa | Fotogrammi | Braccio | Avambraccio | Mano e dita | Pallone |
| --- | ---: | ---: | ---: | ---: | ---: |
| Destra, diretta | 59 | 125 → 0 | 121 → 0 | 11 → 0 | 144 → 0 |
| Destra, replay | 261 | 127 → 0 | 124 → 0 | 11 → 0 | 165 → 0 |
| Sinistra, diretta | 59 | 125 → 0 | 109 → 0 | 41 → 0 | 54 → 0 |
| Sinistra, replay | 261 | 124 → 0 | 110 → 0 | 41 → 0 | 75 → 0 |

La preparazione dura 0,16 s e la palla parte dopo 0,33 s. La verifica automatica copre anche il tiro con il portiere al centro. Con preparazione breve di 0,04 s e duello già attivo, altre due sequenze da 58 fotogrammi, una per mano, hanno dato 0 mm su tutti e quattro gli elementi.

La misura usa i triangoli della pelle deformata. Per braccio, avambraccio, mano e dita si controllano i vertici disegnati. Si esclude la parte del deltoide che si unisce naturalmente al petto. Per il pallone si usa la distanza della sfera intera dalla superficie. Quando il centro è interno, la misura comprende il raggio. I valori sono arrotondati al millimetro e descrivono i fotogrammi campionati. Il test ammette 1 mm al contatto tangente.

Per ripetere la verifica, eseguire `npm run build` e `npm run sciarpa`. Il banco usa Chromium e un passo di 1/60 s. Per conservare le singole misure aggiungere `-- --uscita=cartella` al secondo comando. Per misurare anche la base, eseguire il banco aggiornato contro la build della v1.43 con `node strumenti/sequenza-schiena.mjs --dist=percorso-build-v143 --contatti --replay --solo-misure --gesti=sciarpa --mano=D --uscita=misure --tag=destro`. Ripetere con `--mano=S --tag=mancino`.
