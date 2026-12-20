# Le mani delle riserve nel replay

Lo stesso gol permette di confrontare le mani aperte sulla panca, il battimani e il pugno. Nella tavola ogni coppia usa lo stesso ritaglio. Il film mostra il gesto alla velocità della partita. [Tre dettagli prima e dopo](mani-panchina.jpg) · [Confronto in movimento](mani-prima-dopo.mp4)

## Dimensioni sulla superficie

La lunghezza va dal centro della piega del polso alla punta del medio. Gli stessi vertici identificano le due estremità in entrambe le versioni. Il diametro del palmo è misurato trasversalmente tra il bordo verso l’indice e quello verso il mignolo. I valori sono in centimetri, nelle coordinate del modello.

| Mano aperta in piedi | Prima | Dopo |
| --- | ---: | ---: |
| Lunghezza destra | 17,87 | 20,49 |
| Lunghezza sinistra | 17,95 | 20,56 |
| Larghezza trasversale del palmo, destra | 8,07 | 9,80 |
| Lunghezza all’estremità conservata nel modello lontano, destra | 17,76 | 20,36 |
| Lunghezza all’estremità conservata nel modello lontano, sinistra | 17,84 | 20,44 |

Sull’asset sorgente in posa a T la distanza fra giuntura del polso e punta del medio è 18,15 cm. Nel vecchio modello di panchina la stessa misura in piedi è 18,04 cm. La differenza fra i due è di circa un millimetro. La mano era quindi già corta rispetto alla testa cartoon, alta 31,72 cm con la calottina. Nel nuovo primo piano la mano aperta misura circa il 65% della testa e l’11,4% della statura di 180,07 cm. L’avambraccio del rig misura 21,05–21,09 cm tra gomito e polso.

## Polso, pugno e battimani

L’allargamento comincia 5 mm oltre la piega del polso e cresce gradualmente per 39 mm. Gli 88 vertici della piega del polso destro coincidono con il modello precedente nella seduta, in piedi e nel pugno. Nel battimani l’avambraccio sposta il polso di 3,2 cm, di cui 1,6 cm verso il centro del corpo. Per il pugno, il generatore articola le cinque dita e trasforma l’intera presa attorno al polso. Il test controlla la superficie di dita e palmo in 25 posizioni dalla seduta alla distensione. Il pollice mantiene l’appoggio su indice e medio. Nel battimani i pollici si aprono sul piano della mano. Le superfici dei palmi arrivano a 0,22 mm l’una dall’altra e le punte dei medi restano a circa 3 cm. Nessuna intersezione fra le due mani nei 13 campioni di chiusura. I vertici della mano lontana coincidono con quelli corrispondenti del primo piano in ogni posa.

Il corpo è lo stesso sotto il costume e sotto l’accappatoio. Il generatore conserva gli indici degli 8.365 triangoli e gli 8.021 vertici dell’atleta vicino. Il corpo lontano ha 556 triangoli. Il GLB del giocatore in acqua ha SHA-256 `599e6f2dc1f58c3338bf53ec7779ce0fc57bfb0d36a9c535acf996e0f1bfbc8b`.

## Riproduzione

`node strumenti/prepara-atleta-panchina.mjs` rigenera l’asset. `node tests/pugno-panchina.mjs` verifica proporzioni, contatti e corrispondenza del modello lontano. `node tests/visi-panchina.mjs` verifica i movimenti del viso.

Le immagini confrontano il modello con SHA-256 `78e116c1b97f8a8ce2e9602060c176fdf8bbe48a3b3af56d0a4310a81f53bfd3` del commit `a3121c2` con `c815a2c845c5751b27c33d3ea747b92c918b8e498861fb5008f13d7c1885eaf5`. La scena usa la regia e l’esultanza di quel commit in entrambe le versioni. La partita parte dal 9–9, un passaggio alimenta il tiro e il motore assegna il gol a 19 secondi dalla fine del quarto tempo. I due replay usano lo stesso seme 71, con Ferrero per l’Italia o Brubnjak per la Croazia. Le prove girano in Chromium WebGL con viewport touch da 844 × 390 a DPR 1,5.

| Replay sul modello finale | Fotogrammi WebGL | Massimo chiamate di disegno | Massimo triangoli |
| --- | ---: | ---: | ---: |
| Italia, gol di Ferrero | 81 a 60 Hz | 39 | 148.362 |
| Croazia, gol di Brubnjak | 27 a 20 Hz | 38 | 149.262 |

Il film affiancato usa 27 istanti comuni per squadra e dura 2,70 secondi a 20 fps. L’esportazione integrale della reazione italiana dura 1,35 secondi a 60 fps. Cronometro, punteggio, identità delle cinque riserve e istante di replay coincidono tra le due versioni. Il profilo touch è emulato, le chiamate e i triangoli provengono dal renderer.
