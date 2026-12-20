# Il cambio volante in partita

Nel [filmato](cambio-volante.mp4) entra il numero 4 dell’Italia, Cannella, ed esce il numero 2, Cassia. I due triangoli colorati permettono di seguire ciascuna calotta quando gli atleti si incrociano. Ferrero mantiene la palla e il controllo del giocatore per tutta l’azione.

| Tempo del filmato | Azione |
| --- | --- |
| 0,00–0,85 s | Cannella si spinge dal bordo davanti alla panchina. Le mani entrano per prime, seguite dalla testa e dai piedi. |
| 0,85–6,20 s | Cannella nuota per circa 8,4 m all’esterno della corda. Cassia raggiunge la linea dalla vasca e lo aspetta. |
| 6,20–6,80 s | Si danno il cinque su un solo palmo ciascuno, entrambi all’esterno del campo. |
| 6,80–9,93 s | Cannella si sposta lungo la corsia per avere spazio, poi attraversa la linea a fianco di Cassia. Cassia riparte verso la panchina. |

## Che cosa cambia

Allo stesso cambio, nel commit `6dfd499`, Cannella compariva a 55 cm all’interno della corda e raggiungeva Cassia restando quasi verticale. Nel filmato aggiornato parte dal bordo a 9,60 m da metà campo. Entra in acqua prima della linea e poi nuota in uno spazio largo 2,30 m tra bordo e corda. La ripresa termina quando i due nuotano in direzioni diverse.

## Verifica

Scenario riproducibile con Italia–Ungheria, secondo periodo, 1:42. La chiamata immediata usa `chiediCambio` mentre Ferrero ha palla. Dopo la richiesta, la partita fa avanzare i giocatori senza interventi sulla loro posizione. L’inquadratura ravvicinata e i contrassegni identificativi servono alla ripresa di verifica. Il film mostra 9,93 secondi di partita. La simulazione gira a 60 Hz e il film contiene 149 immagini WebGL, riprodotte a velocità reale a 15 fotogrammi al secondo.

Il rig delle mani è stato misurato a ogni aggiornamento durante il cinque. Per sei aggiornamenti consecutivi i punti di contatto sulle due mani coincidono entro 0,01 mm, a 55 cm dal pelo dell’acqua. Il prodotto scalare delle normali dei palmi è −0,995, quindi si affrontano. La distanza minima tra i centri dei nuotatori nella successiva fase di ingresso è 75 cm. Nel primo fotogramma campionato con Cannella oltre la corda c’è ancora uno spazio di 93 cm tra i centri. I quattordici giocatori in rosa attiva restano presenti e il cronometro continua a scorrere.

Nel filmato a 720 × 384 pixel di campo si misurano al massimo 33 chiamate e 116.200 triangoli per fotogramma. Il conteggio proviene da `renderer.info.render` in Chromium.

La prova `npm run cambi-volanti` ha misurato anche la diretta con due cambi simultanei, nel profilo iPhone orizzontale a 852 × 393. I massimi sono 64 chiamate e 140.280 triangoli per fotogramma. I due punti d’incontro sono distanti 2,10 m e i centri di atleti appartenenti a coppie diverse restano ad almeno 1,79 m. Queste misure verificano il carico della scena in Chromium. La fluidità su un iPhone fisico richiede una misura sul dispositivo.
