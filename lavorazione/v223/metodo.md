# Conteggio delle battute della telecronaca

Il traguardo della diretta usa il campo `battuteAutonomeFuoriReplay`. Una battuta entra nel conteggio quando il gioco può riprodurre da sola quella registrazione con un evento e, se presente, un protagonista compatibili. Un annuncio completo come «Deve uscire Bruni!» vale una battuta. Il solo «Bruni!» e i pezzi che completano un'altra frase rimangono nel conteggio generale degli MP3.

```sh
node strumenti/conta-mp3-telecronaca.mjs --v222 --rapporto=docs/verifiche/v223/inventario-mp3-v222.json
node strumenti/conta-mp3-telecronaca.mjs --minimo-battute=10000 --rapporto=docs/verifiche/v223/inventario-mp3.json
```

La data predefinita per il confronto delle schede è il 27 dicembre 2026. Si può impostare con `--al=AAAA-MM-GG`. L'opzione `--v222` confronta il repertorio precedente applicando gli stessi criteri del verificatore.

- **Incisioni fisiche.** Il controllo legge i byte consegnati al browser e verifica URL, dimensione e SHA-256. Una registrazione usata sia in nazionale sia nel club o per due esiti conta una sola volta.
- **Battute complete.** La prima voce o la voce tecnica deve poter scegliere l'incisione come chiamata autonoma. Il verificatore usa il catalogo della partita, la curazione, il selettore, i ruoli e i fatti richiesti, con un'ipotesi di cache nella quale la registrazione è pronta. Esclude le voci limitate all'evento replay, tutto il pacchetto dei raccordi, le letture del solo cognome e il prepartita.
- **Nomi e schede.** Le identità provengono da 24 nazionali, 28 club e cinque squadre Leggenda. Per le schede si provano gli abbinamenti della stessa categoria. Il testo, la data, la fonte e la voce devono coincidere. Una curiosità sul singolo atleta deve risultare ammessa quando è lui a tenere il pallone.
- **Tempo di gioco.** Il campo `battuteAutonomeInVasca` applica un filtro ancora più stretto. Esclude anche le pause programmate e le risposte tecniche per le quali il verificatore non identifica una finestra esplicita sul gioco. Per i rilasci si ammettono chiamate entro 1,4 secondi.
- **Composizioni e pregara.** Per il conteggio generale dei file sono ammessi i finali che possono seguire un'apertura compatibile e stare davvero nella finestra di riproduzione. Il pregara è misurato a parte attraverso le scalette prodotte con rose, referti, calendario e scenari di carriera. I risultati simulati usati dal test restano fuori dai dati del gioco.

Questi numeri descrivono le possibilità del repertorio tra tutte le rose e le situazioni. Per sapere cosa si sente in una partita bisogna guardare le chiamate effettivamente iniziate nella registrazione, con i relativi nomi, eventi e file. I tracciati delle gare e gli estratti audio sono raccolti nella [verifica della diretta](diretta/).
