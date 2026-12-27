# La telecronaca ascoltata in partita

## Due azioni da confrontare

Gli estratti cominciano nello stesso istante nelle due versioni. Conservano i silenzi, le seconde voci, i tagli e le durate delle incisioni avviate dalla regia. Qui si sente la sola telecronaca.

| Partita | Azione | v2.19 | v2.22 |
| --- | --- | --- | --- |
| Italia–Ungheria, 35,2 s | Ferrero riceve, poi arrivano un fallo dentro i sei metri, la respinta di Vogel e il gol di Kovacs. | [Ascolta prima](italia-ungheria-prima.mp3) | [Ascolta dopo](italia-ungheria-dopo.mp3) |
| Pro Recco–Brescia, 37,2 s | Dopo un fallo fuori dai sei e una ricezione di Cutajar, Del Basso segna sulla seconda palla. Baggi Necchi interviene sull’ultimo tiro. | [Ascolta prima](recco-brescia-prima.mp3) | [Ascolta dopo](recco-brescia-dopo.mp3) |

Il campione disponibile nelle Opzioni proviene dall’uscita audio di Chromium durante Italia–Ungheria e comprende acqua e pubblico. Nei suoi 18 secondi si sentono la parata di Vogel, la respinta, Batizi, la superiorità e Burian. Per ognuna delle cinque incisioni è stata ritrovata nel mix la forma d’onda del file originale. La cattura usa l’intero pacchetto v2.22 e precede l’ultima modifica alla scelta delle frasi consecutive sui falli. [Ascolta il mix](../../../../public/audio/telecronaca/diretta-in-partita.mp3) · [Avvii audio della cattura](freddo-campione.json) · [Riscontro sul suono registrato](riscontro-mix.json)

## Quante formulazioni si sentono

Due incontri completi CPU contro CPU, con quattro periodi da tre minuti e replay, sono stati riprodotti con quattro semi della regia per ogni versione. La colonna «Testi» conta le formulazioni distinte sulle otto riproduzioni della versione. Per contare due formulazioni diverse occorre che cambi qualcosa oltre al cognome, alla punteggiatura o alla lettura del punteggio. Il nome resta invece essenziale per le colonne dedicate all’identità del giocatore.

| Azione in diretta | Interventi v2.19 | Interventi v2.22 | Testi v2.19 | Testi v2.22 | Con nome v2.19 | Con nome v2.22 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Tiro, palo, traversa o muro | 182 | 190 | 44 | 46 | 49 | 31 |
| Parata | 78 | 78 | 36 | 53 | 31 | 39 |
| Gol | 122 | 131 | 86 | 105 | 25 | 48 |
| Fallo, espulsione o rigore assegnato | 194 | 189 | 42 | 91 | 0 | 0 |
| Superiorità numerica | 37 | 48 | 19 | 19 | 1 | 3 |

Le superiorità comprendono anche chiamate su un tiro o un gol con l’uomo in più. I tiri nominati sono diminuiti. Le formulazioni sulla superiorità sono rimaste 19, con un massimo di una ricorrenza per formulazione in ciascuna riproduzione v2.22. Nelle otto riproduzioni la regia ha avviato **74 nuovi MP3 distinti in 278 interventi in diretta**. Alla moviola e alle note storiche è riservato un conteggio separato. [Misure complete](misure.json)

La prima voce ha pronunciato il nome del ricevitore in **218 su 1.139** interventi sui passaggi in v2.19 (19,1%) e in **429 su 1.097** in v2.22 (39,1%). Per contarli, il file con il cognome deve essere partito e il suo identificativo deve coincidere con il ricevitore dello scambio. «Compagno» o «compagni» compare su 171 interventi della prima voce in v2.19 e su zero in v2.22. La seconda voce usa il termine in sei interventi sui passaggi in v2.19 e cinque in v2.22, per esempio per spiegare la lettura del portiere o la posizione del compagno al centro.

## Avvio dal dispositivo con archivio vuoto

La sonda ha aperto il gioco in Chromium con profilo vuoto e frequenza «Il giusto», subito dopo il gesto che attiva il suono. La build v2.22 con la rotazione finale dei falli è partita con 0 incisioni pronte su 4.058 pertinenti alla partita ed è arrivata a 1.627 dopo 125,3 secondi reali, senza errori di caricamento. Nei 47,2 secondi di gioco effettivi sono partite 24 incisioni, 23 hanno concluso e l’ultima stava ancora suonando al termine della cattura. Si contano otto chiamate col nome e zero tagli. Un avvio separato degli asset pubblicati in v2.19 ha raggiunto 9,1 secondi di gioco e due chiamate. Il carico della macchina e i fotogrammi effettivi differiscono fra le due catture. Il confronto delle occasioni equivalenti è quello della tabella precedente. Dopo la cattura è stata anticipata anche una lettura del passaggio utilizzabile con un ricevitore identificato. Nelle prove su Italia–Ungheria e Recco–Brescia «Riceve sull’arco» è pronta dal decimo download. Il disegno 3D era disattivato per la sonda e il mix è stato registrato dall’uscita WebAudio. La prova su un tablet fisico resta distinta. [Avvio v2.22](freddo-versione-finale.json) · [Avvio v2.19 pubblicata](freddo-pubblicata-v219.json)

## Riprodurre il conteggio

Le due partite finiscono 4–9 e 11–4. Al confronto delle tracce di simulazione coincidono tutti i 4.857 istanti osservati per le nazionali e i 4.935 per i club, comprese posizioni dei giocatori, palla e punteggio. Coincidono anche gli istanti dei 567 e 590 eventi condivisi. La traccia nuova delle nazionali espone in più tre rientri da un’espulsione. I semi della telecronaca sono 41, 7, 23 e 89. Il banco ha a disposizione l’archivio audio completo e registra l’effettivo avvio di ogni frammento di una composizione.

```sh
node strumenti/confronto-telecronaca/azioni-decisive.mjs docs/verifiche/v222/diretta/partite-prima.json.gz
node strumenti/confronto-telecronaca/azioni-decisive.mjs docs/verifiche/v222/diretta/partite-dopo.json.gz
```

[Registro v2.19](partite-prima.json.gz) · [Registro v2.22](partite-dopo.json.gz) · [Istruzioni del banco](../../../../strumenti/confronto-telecronaca/README.md)

Dopo la correzione dei primi download, la prova completa in Chromium ha predisposto tutti i 4.058 file di Italia–Ungheria. Senza rete si sono sentiti «Bruni!» sul tiro, il gol, la seconda voce durante la moviola, fallo ed espulsione. Il cambio di nazionale ha predisposto i 4.045 file pertinenti a Croazia–Serbia. [Risultati dell’integrazione finale](integrazione.json).
