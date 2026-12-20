# Il pallone sullo schermo del telefono

Il giallo limone con fasce carminio prende il posto del giallo con fasce blu. Il diametro della sfera resta 22,12 cm. La prima riga della tavola mostra il pallone a metà campo allo scatto, la seconda una ricezione in attacco, la terza il pallone in volo tra due compagni. I riquadri ingrandiscono gli stessi pixel in ciascuna coppia. [Confronto prima/dopo](palla-colore.jpg) · [Freccia sottile del giocatore selezionato](stamina-selezionato.md)

## Quanto si distingue dal fondo

| Fotogramma | Diametro in pixel CSS, prima e dopo | Distanza cromatica dal fondo, prima → dopo | Contrasto di luminanza, prima → dopo |
| --- | ---: | ---: | ---: |
| In acqua, Arena | 4,20 | 40,5 → 76,9 | 1,45 → 1,67 |
| In mano, TV | 6,53 | 43,9 → 54,0 | 1,49 → 1,59 |
| Passaggio in volo, TV | 5,22 | 37,9 → 72,4 | 1,34 → 1,46 |

Per sapere cosa c’è esattamente dietro il pallone, abbiamo ridisegnato lo stesso fotogramma togliendo soltanto la sfera. Il fondale misurato coincide nelle due versioni per tutti i pixel confrontati. La tabella riporta la mediana della distanza cromatica CIE76 e del rapporto di luminanza relativa sui pixel in cui il pallone è visibile in entrambe le versioni. Il rapporto vale 1 quando le luminanze coincidono. Le tre maschere comprendono rispettivamente 33, 90 e 59 pixel del buffer grafico.

La tinta nuova si distingue meglio in tutte e tre le scene nel loro complesso. Sul quarto più chiaro del fondo della scena in mano, la mediana cromatica scende però da 45,5 a 35,1 (23 pixel). Nella ripresa Arena e nel passaggio sale rispettivamente da 68,7 a 78,7 e da 40,2 a 69,1. Questo confronto riguarda il fondo locale di queste tre azioni. La palla nella visuale Arena resta un oggetto di circa quattro pixel CSS.

## Condizioni

Partita ITA–HUN simulata con seme 1707, catturata nei fotogrammi 180, 734 e 961 sia sulla versione `e045123` sia sulla versione con il nuovo colore. Coincidono stato e cronometri, coordinate dei 14 atleti, centro della sfera, camera e proiezione. La resa è stata verificata su Chromium con WebGL e viewport touch 844 × 390, fattore pixel 1,5, senza prova su telefono fisico.

| Fotogramma | Chiamate di disegno prima → dopo | Triangoli prima → dopo |
| --- | ---: | ---: |
| In acqua, Arena | 70 → 56 | 148.049 → 148.021 |
| In mano, TV | 68 → 55 | 146.440 → 146.414 |
| Passaggio in volo, TV | 66 → 53 | 146.358 → 146.332 |

Le riduzioni includono la modifica degli indicatori degli atleti presente nella stessa revisione. Il nuovo colore usa la texture del materiale esistente.
