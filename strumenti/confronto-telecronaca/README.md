# Confrontare due telecronache sulla stessa partita

Servono la versione Node del progetto, le sue dipendenze e `ffmpeg` nel PATH. Il primo comando gioca quattro tempi da tre minuti con entrambe le squadre sotto controllo CPU, seme 41. Salva tempi, identità ed eventi osservati. La seconda fase riproduce lo stesso file con ciascun checkout, alla frequenza «Il giusto». Ogni checkout deve avere i propri file audio disponibili in `public`.

```sh
node strumenti/confronto-telecronaca/acquisisci.mjs ITA HUN traccia.jsonl.gz
node strumenti/confronto-telecronaca/rigioca.mjs traccia.jsonl.gz ../versione-precedente prima.json
node strumenti/confronto-telecronaca/rigioca.mjs traccia.jsonl.gz . dopo.json
node strumenti/confronto-telecronaca/ascolta.mjs prima.json ../versione-precedente/public prima.mp3 504000 535000
node strumenti/confronto-telecronaca/ascolta.mjs dopo.json public dopo.mp3 504000 535000
```

Per Pro Recco–Brescia si usano i codici `PRO BRE`. Il registro salva gli eventi, l’istante di avvio di ogni frammento, le parole, i fatti richiesti, le identità verificate e i file usati. Una seconda frase entra nel registro solo se prende davvero la parola. Le incisioni sono disponibili fin dal primo istante. Il banco conserva la distanza reale tra le chiamate, le durate del catalogo e le decisioni di chiusura sul PCM degli MP3. Su tablet incidono anche cache, decodifica, volume dell’impianto e rumore ambientale.

Con l’opzione `--replay` alla fine del comando di acquisizione, il banco riproduce la durata standard della moviola del motore per ogni gol. La partita resta sospesa e i cronisti hanno la stessa finestra temporale in entrambi i confronti. Sul dispositivo la regia può modificarla in base alle riprese disponibili.

Quando si confrontano reperti già acquisiti, entrambi i checkout ricevono tutti i fatti della traccia, compresi quelli che una versione più vecchia ignora. Per provare un fatto aggiunto dopo l’acquisizione occorre rigenerare la traccia con l’adapter aggiornato.

Per controllare come si alternano i due cronisti, `node strumenti/confronto-telecronaca/dialoghi.mjs dopo.json` elenca le risposte tecniche alla chiamata immediatamente precedente, con le parole e la pausa misurata. Richiede che tutte le registrazioni avviate siano arrivate fino in fondo e riguardino la stessa azione. Segnala a parte le composizioni in cui la regia ha rinunciato a un’appendice prima di farla partire. Per i file disponibili in `public` controlla la durata decodificata effettiva in caso di differenza con il contenitore MP3. Il conteggio delle coppie distinte ignora cognomi e letture del tabellone e si può fare su più registri insieme. Questi dialoghi si misurano separatamente dalle battute di una singola voce.

Per il confronto fra tiri, parate, gol, falli e superiorità si può passare a `rigioca.mjs` un quarto argomento, il seme della regia. La fisica viene dalla traccia e resta uguale. `azioni-decisive.mjs` legge uno o più registri generati col banco aggiornato e verifica l’identità dei nomi avviati sui passaggi della prima voce. Conta i testi dopo aver escluso il solo cambio di cognome e la lettura del punteggio. La riga delle superiorità può comprendere un tiro o un gol già presente nella rispettiva categoria.

Per provare quanto entra in voce mentre il telefono sta ancora scaricando le incisioni, eseguire sul gioco costruito:

```sh
node strumenti/sonda-regia-telecronaca.mjs --archivio-freddo --casa=ITA --ospite=HUN --secondi=95 --salva=partita.json
```

La sonda apre Chromium con un profilo vuoto e la telecronaca attiva su «Il giusto». Al primo gesto avvia il caricamento e subito dopo la partita. Salva il mix registrato dall’uscita WebAudio e associa le clip iniziate alla loro impronta. La cronologia delle partite su browser segue l’orologio e i fotogrammi effettivi. Per confrontare esattamente lo stesso tiro in due versioni si usano le tracce acquisite e il banco descritto sopra.

Per acquisire un primo tempo intero, dalla partenza alla coda della battuta alla sirena, usare:

```sh
node strumenti/sonda-regia-telecronaca.mjs --tempo-intero --archivio-freddo --senza-gpu --casa=PRO --ospite=BRE --seme=41 --salva=partita.json
```

La registrazione parte al conto alla rovescia. Nel registro, `trace.native` segna il fischio di apertura e quello di fine tempo anche sull’orologio WebAudio. Per ogni voce `clips` riporta il cronometro di gara, il punteggio e gli estremi effettivi della riproduzione. Con `--senza-gpu` la partita CPU contro CPU può rivedere i gol in moviola.

Per ritrovare una voce nel mix, `python strumenti/confronto-telecronaca/riscontro-mix.py partita.json ID` confronta l’incisione con i campioni registrati all’uscita, che contengono anche pubblico e acqua. Servono NumPy e ffmpeg. L’uscita indica l’istante trovato nel mix, la correlazione normalizzata (1 per la stessa forma d’onda) e il livello stimato della voce. Il file WebM prodotto dalla sonda deve trovarsi accanto al registro, con lo stesso nome seguito da `-mix-1.webm`.
