# Prova dei comandi del tablet

[Confronto sulla stessa azione](comandi-tablet.jpg). Carnesecchi porta palla contro l’Ungheria a 1 minuto e 20 dalla fine del primo tempo. La finestra misura 1400 × 780 px CSS. Sopra si vede l’intera azione, sotto un dettaglio dei pulsanti alla stessa scala.

## Misure

Il diametro visibile è il riquadro di TIRO. La sua zona toccabile comprende il margine aggiuntivo. La fascia libera in basso è la minima distanza fra una delle cinque zone toccabili e il bordo. Lo spazio tra i tasti è una stima minima sulla congiungente dei centri, usando i diametri toccabili misurati dal browser con il gesto speciale disponibile. Tutte le lunghezze sono in px CSS.

| Profilo emulato | Finestra | DPR | TIRO visibile / toccabile | Leva | Fascia in basso | Spazio tra tasti |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Android installata¹ | 1400 × 876 | 2 | 106,4 / 113,0 | 175,0 | 57,3 | 14,0 |
| Android con barre | 1400 × 780 | 2 | 106,4 / 113,0 | 175,0 | 51,0 | 14,0 |
| Android, densità più alta | 1120 × 622 | 2,5 | 85,1 / 91,7 | 144,0 | 40,0 | 9,6 |
| Tablet, finestra ridotta | 960 × 540 | 2 | 84,0 / 90,8 | 144,0 | 40,0 | 8,2 |
| iPhone orizzontale | 844 × 390 | 3 | 64,0 / 77,0 | 118,0 | 1,0 | -1,9 |

Prima, sui quattro profili tablet, TIRO e PASSA avevano un diametro di 64 px, CAMBIA e SPRINT di 46 px, la leva di 118 px. La zona di SPRINT arrivava a un solo pixel dal fondo. Nel profilo Android con barre le scritte principali passano da 10 a 16 px. CAMBI e ciascuna delle tre chiamate di schema sono alte 52 px.

Il valore di −1,9 px su iPhone era già presente. Le due estensioni toccabili di PASSA e palombella si avvicinano fino a sovrapporsi nella stima circolare. Sul tablet la distanza minima passa a 8–14 px secondo il profilo.

Un pannello Galaxy Tab S7+ nominale da 12,4″ ha una larghezza di circa 267 mm. Se 1400 px CSS coprono il pannello in orizzontale, TIRO passa da circa 12 a 20 mm. La scala sul dispositivo di Ale dipende dalle sue impostazioni di visualizzazione.

## Interazioni verificate

- Un dito sposta la leva, l’altro preme TIRO. Il motore legge contemporaneamente direzione e tiro. Il tocco su PASSA arriva al motore, e al cambio di possesso il pulsante diventa CONTRASTA.
- Sul tablet un nuovo tocco nel bordo inferiore o sinistro lascia inattiva la leva. Se il movimento parte in campo, il trascinamento può proseguire fino al bordo. Prima entrambi i tocchi sui bordi attivavano la leva.
- La prova combina la palombella, tre schemi e un cambio consigliato, e in difesa il richiamo d’emergenza con CAMBI. Verifica le zone realmente raggiungibili al centro dei pulsanti e la distanza dalle zone vicine. Nel menu Pausa si può aprire Opzioni e scegliere una riga di Cambi e panchina.
- Su iPhone restano le stesse dimensioni e coordinate dei comandi e del tabellone. Su desktop con mouse il tabellone conserva la sua posizione e i pulsanti touch restano nascosti.

## Riproduzione

Eseguire `npm run comandi-tablet`. Per conservare le schermate e le misure aggiungere `-- --prove=/tmp/comandi-tablet`. Con una build esistente si possono aggiungere `--no-build --dist=<cartella>`. Con `--prima` il test archivia le misure della build precedente. `--confronta=<misure.json>` confronta direttamente iPhone e desktop. Confronto realizzato con il commit `7376245` e la modifica per tablet sullo stesso ramo.

Il test usa Chromium con WebGL, viewport e input emulati e due contatti touch distinti. Le barre riducono la finestra utile di 96 px nel profilo da 1400 × 780. L’inset Android comunicato alla pagina è zero in tutti i profili. ¹ Nel profilo installato viene emulato il segnale di visualizzazione standalone. La prova non avvia One UI e non misura su hardware Samsung. I ruoli dei due pollici sono quelli disponibili nel gioco. Il menu non offre un’inversione dei lati o una modalità a una mano.
