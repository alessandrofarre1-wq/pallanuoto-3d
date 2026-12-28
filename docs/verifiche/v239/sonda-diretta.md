# Ritardo della diretta sulla TV

Due finestre di Chromium 153 su una macchina con una quota di due CPU si scambiano un video WebRTC. Un tocco inviato attraverso l’interfaccia touch di Chromium cambia un codice nell’immagine sintetica della vasca. La finestra ricevente legge il codice dai pixel del video nel callback di presentazione del fotogramma. Il tempo finale è quello previsto dal compositore del browser. Il pannello fisico della TV e il collegamento Bluetooth possono aggiungere ritardo.

Si confrontano la cattura precedente e quella della v2.39. La seconda usa la cadenza del gioco, le regole del mittente e il feedback del decoder. La sorgente misura 1280 × 720 con un obiettivo di 30 fps. Un ponte UDP inoltra i pacchetti video e i messaggi di controllo. Nel profilo limitato consente 950 kbit/s dal telefono e 2 Mbit/s nel ritorno, aggiunge 35 ms per tratta e scarta i pacchetti oltre 120 ms di coda. Un ping sul canale dati verifica il ritardo durante ogni misura.

Ogni riga copre 12 secondi dopo 2,5 secondi di avvio. Il secondo giro inverte l’ordine delle politiche. La colonna dei tocchi riporta quanti sono stati riconosciuti a video sul totale inviato. Il 95º percentile è il tempo entro cui si vede il 95% dei tocchi.

| Rete | Giro | Politica | Tocchi | Mediana, ms | 95º percentile, ms | FPS presentati | Intervalli oltre 100 ms |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| locale | 1 | prima | 40/40 | 105,6 | 137,2 | 27,7 | 1 |
| locale | 1 | dopo | 38/38 | 89,6 | 262,2 | 27 | 9 |
| limitata | 1 | prima | 39/39 | 186,6 | 262,1 | 28 | 7 |
| limitata | 1 | dopo | 41/41 | 240,5 | 409,1 | 26,9 | 8 |
| locale | 2 | dopo | 39/39 | 96,7 | 256 | 26,1 | 11 |
| locale | 2 | prima | 38/38 | 119,7 | 277,7 | 25,5 | 9 |
| limitata | 2 | dopo | 29/30 | 202,4 | 1239,1 | 19 | 24 |
| limitata | 2 | prima | 28/28 | 845,2 | 1461,8 | 14,4 | 32 |

Sulla rete locale la mediana migliora in entrambe le prove. Il 95º percentile peggiora nel primo giro e migliora nel secondo. Sulla rete limitata la nuova politica impiega più tempo nel primo giro e recupera nel secondo. In quest’ultimo il 5% più lento dei tocchi supera ancora il secondo. Le risoluzioni effettivamente ricevute cambiano durante le prove.

Il file delle misure riporta separatamente il tempo dal tocco al primo disegno, dal primo disegno al video, il ping del canale dati, le dimensioni video e i pacchetti scartati. La sonda sintetica usa solo la traccia video. [Misure complete](sonda-diretta.json)

Per ripetere la matrice dalla radice del progetto si usa `node tests/sonda-tv-latenza.mjs --secondi=12 --giri=2`.

## Partita 3D

La prova separata usa una partita vera avviata dal menu, il canvas WebGL e la traccia audio del gioco. Nel primo tentativo con SwiftShader la partita ha raggiunto lo stato di gioco. Il ricevitore non ha presentato due fotogrammi entro 30 secondi. Nel secondo tentativo il telefono e la TV avevano processi browser distinti, con il dettaglio Fluida sul telefono. Dopo la negoziazione il gioco non ha raggiunto lo stato di partita entro 90 secondi. In questa seconda prova la macchina eseguiva anche un test della telecronaca.

Per la partita 3D la frequenza e il ritardo restano quindi da misurare su telefono e televisore fisici. Il comando `node tests/sonda-tv-latenza.mjs --partita --secondi=12` raccoglie la frequenza di disegno e quella di presentazione. Alla scadenza stampa lo stato del gioco e dei peer, i contatori video e lo stato del lettore.
