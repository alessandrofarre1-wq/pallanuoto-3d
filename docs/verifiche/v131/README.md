# La vasca e il pubblico in partita

[Confronto fotografico](confronto.webp) · [La reazione della tribuna al gol](pubblico.mp4) · [Misure](misure.json)

Le prime due coppie di fotografie mostrano la diretta e il replay sulla linea di tiro. La partita è Italia–Stati Uniti, giocata autonomamente con lo stesso seme (33). Gli Stati Uniti segnano il primo gol a 50,1 secondi dalla fine del primo tempo. Le due coppie successive mostrano gli spettatori da due camere di verifica fisse che permettono di vedere scocche, appoggi e tessuti da vicino.

Il filmato inquadra la stessa tribuna prima nella v1.29, poi nella v1.31. Ciascuna ripresa comincia poco prima del gol e comprende la reazione dei tifosi a velocità di partita. Per mantenere la camera sulla tribuna si esclude lo stacco sul marcatore. La pausa regolamentare dopo la rete continua normalmente. I 76 fotogrammi di ciascuna ripresa corrispondono agli stessi istanti a 30 fps.

La prima versione proviene dal commit `23f9f5e`, la seconda dal codice `83aaa39` (bundle `index-BDcnTTpO.js`). Le immagini vengono dalla tela WebGL senza HUD, a 844×390 punti e rapporto pixel 1,5. I 90 campioni di giocatori, palla, camera, tempo e punteggio e i 78 campioni delle camere diagnostiche coincidono tra le due build. Le misure sono di Chromium con SwiftShader. La fluidità su un iPhone fisico resta da misurare.

Nelle dieci scene della prova sugli effetti d’acqua, la visibilità minima rispetto allo stesso fotogramma senza spruzzi è del 94,5% per la palla (tiro a schizzo) e dell’87,5% per la testa (sprint). I massimi osservati in queste scene sono 71 chiamate di disegno, 149.487 triangoli e 70 gocce attive. I dati di ogni scena sono nelle misure allegate.
