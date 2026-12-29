# v2.55 — La voce sul fallo semplice

Con 600 ms ancora da ascoltare e una pausa di 650 ms, il fischio poteva superare i suoi 1.200 ms di validità prima che Algieba prendesse la parola.
Il cronista lascia finire la voce precedente e può annunciare il fallo dopo 250 ms, mentre lo stesso atleta ha ancora la battuta. Una ripresa, una nuova decisione arbitrale o la scadenza annullano l’annuncio in attesa.
La prova ripete il caso con 75 combinazioni di durata e fase del timer e controlla sette cambi di stato. Per ripetere anche l’ascolto offline delle tre voci native su Chromium usare `npm run telecronaca-integrazione -- --no-build --ripetizioni-native=15` dopo la build.
Il test controlla ID, testo e avvio Web Audio di ogni inciso. Durante la pausa fra due voci il cronometro avanza insieme all’audio e verifica l’ingresso prima della scadenza.
Le PR partono da `main` e riportano le dipendenze in descrizione. Unire questa PR dopo la #235 (v2.54).
