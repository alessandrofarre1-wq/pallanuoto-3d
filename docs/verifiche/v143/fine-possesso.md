# Quando scadono i 28 secondi

[Guarda le due sequenze nella TV di partita](scadenza-28-secondi.jpg) · [Leggi tempi, comandi e misure dei fotogrammi](fine-possesso-tv.md)

Se la palla è ancora in mano, il portatore la lascia sull’acqua. Se un passaggio è già partito, il pallone conserva la sua traiettoria. La squadra avversaria deve raggiungerlo. Il cronometro della partita rimane fermo anche dopo la presa, finché il giocatore si batte la palla sul posto o rilascia un passaggio.

![Traiettorie reali di palla e nuotatore, stessa scala nei due riquadri](fine-possesso.svg)

## Tempi osservati

Le scene partono con il portatore a 4,4 m da metà campo. Per l’appoggio il difensore più vicino è a 3,3 m da lui. Per lo scarico si preme PASSA verso l’angolo libero quando il tabellone indica ancora 1,3 s.

| Situazione | Dalla sirena alla presa | Dal comando alla ripresa |
| --- | ---: | ---: |
| Appoggio sul posto | 1,67 s | 0,28 s, al ritorno del palleggio |
| Passaggio ordinario già in volo | 3,32 s | 0,25 s, al rilascio del nuovo passaggio |
| Scarico in angolo | 3,65 s | 0,25 s, al rilascio del nuovo passaggio |

Il palleggio dell’autobattuta sale di 14 cm. Nei quattro scarichi specchiati, il centro della palla arriva al massimo a 10,46 m da metà campo e a 7,95 m dall’asse longitudinale, su un campo di 25 × 20 m. Il banco separato su 120 traiettorie Rapier comprende i quattro angoli, entrambe le metà campo e quote di rilascio di 0,35 e 1,30 m. Seguendo ogni pallone indisturbato fino a una velocità orizzontale inferiore a 0,08 m/s, il margine minimo tra la superficie della sfera e le corde è risultato di 1,33 m.

## Regole e comandi provati

`npm run rimesse` esegue **38 scene** in entrambe le direzioni, con il ciclo di partita e la fisica a 60 passi/s. Una prova separa rilascio e sirena a 15 fotogrammi/s. Il disegno e i dispositivi di input sono sostituiti nel banco Node. Per ottenere i campioni usati nella figura si può aggiungere `-- --traccia-fine-possesso=/tmp/fine-possesso.json`.

- L’avversario raggiunge la palla a nuoto. Una leva già inclinata o il tasto TIRO non riavviano gli orologi. Una nuova spinta della leva avvia l’autobattuta. PASSA, oppure il rilascio di D, comanda il passaggio al compagno. Le due battute riaprono il possesso a 28 s e lasciano invariato il conteggio dei tiri e dei gol.
- Il computer conclude quando trova un tiro credibile, scarica nell’angolo quando guadagna tempo per rientrare, lascia sul posto se entrambi gli angoli sono coperti. Alla presa legge la corsia prima di scegliere il compagno o l’autobattuta.
- Con PASSA un compagno sulla direttrice ha precedenza sull’acqua libera. Con più di 2 s d’azione, o se il quarto sta finendo prima del possesso, il comando resta un passaggio ordinario.
- Un tiro già rilasciato ha un esito reale anche oltre la sirena. Se il rilascio dovrebbe avvenire 6 ms dopo la scadenza, il gesto si interrompe senza registrare un tiro. Un intercetto prima del fischio apre subito un nuovo possesso. Se scadono entrambi gli orologi, finisce il periodo. Un time-out richiesto al tick della scadenza non viene consumato.
- Una palla già libera a 28 cm oltre la parete, fuori dalla portata di un giocatore in acqua, viene restituita dal bordo. Il recuperante la prende e rientra dalle corde prima di poter battere.
