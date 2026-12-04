# Primo incremento editoriale della telecronaca

Il file `src/telecronaca/dati/espansione-v101.json` aggiunge **213 frasi originali**: **149 play_by_play** (69,95%) e **64 analyst** (30,05%). Copre **35 eventi** e costituisce una tranche verificabile del percorso verso circa **2.300 frasi**, senza dichiarare già raggiunto quell’obiettivo.

Il database `dati-sorgente/telecronaca/waterpolo7_telecronaca_v015.json` resta immutato. SHA-256 verificato: `bdf4519542bde9bbb6a0d415e74db9323c7855a238e2d27728a66fcf3f7944f3`. Le frasi di questo incremento sono redazione nuova; non sono citazioni, trascrizioni o materiale attribuito a fonti audiovisive non esaminate.

## Criteri editoriali

La variazione segue fatti diversi: stato del punteggio, distanza, tecnica verificata, superiorità numerica, numero di reti personali, rendimento al tiro, tempo di gara e disponibilità del giocatore. Sostituire un verbo o invertire il nome della squadra non costituisce da solo una nuova situazione di gioco. Le formule di chiamata essenziali restano brevi; l’analista può esplicitare la conseguenza di un fatto, senza inventare la causa tecnica dell’azione.

Le 213 frasi non equivalgono a 213 situazioni distinte. Sono raggruppate in **122 famiglie informative**; le formulazioni equivalenti condividono la `family`, anche tra le due voci, per consentire al selettore di evitare ripetizioni ravvicinate. Le famiglie non sono tutte mutuamente esclusive: una rete dalla distanza e un pareggio dalla distanza possono riguardare la stessa azione. Non si aggiungono ripetizioni seriali dei passaggi per gonfiare il conteggio: `pass` contiene sette frasi, con varianti specifiche per finale, vantaggio e affaticamento.

Ogni `event` è già un fatto confermato. `requiredFacts` aggiunge soltanto condizioni della lista approvata; è una congiunzione, quindi ogni condizione deve essere vera. **112 frasi** richiedono almeno una guardia ulteriore; le altre **101** utilizzano il solo fatto dell’evento e le identità o i valori esplicitamente disponibili. Un dato assente rende la frase non selezionabile.

Si distinguono rilascio del tiro, parata con esito valido e impatto sul legno. `shot`, `shot_beduina` e `shot_lob` non anticipano il risultato; `post` e `crossbar` non dichiarano che il pallone sia rimasto fuori. `save` non attribuisce presa, numero di mani, deviazione, difficoltà o qualità del piazzamento. Le statistiche positive o negative non si ricavano dal singolo tentativo.

## Copertura

| Evento | Totale | Play by play | Analista |
| --- | ---: | ---: | ---: |
| `goal` | 24 | 16 | 8 |
| `equalizer` | 10 | 7 | 3 |
| `lead_change` | 10 | 7 | 3 |
| `deficit_reduced` | 8 | 5 | 3 |
| `scoring_run` | 6 | 4 | 2 |
| `maximum_lead` | 6 | 4 | 2 |
| `save` | 10 | 7 | 3 |
| `shot` | 10 | 7 | 3 |
| `shot_beduina` | 4 | 3 | 1 |
| `shot_lob` | 4 | 3 | 1 |
| `post` | 5 | 4 | 1 |
| `crossbar` | 5 | 4 | 1 |
| `offensive_foul` | 6 | 4 | 2 |
| `exclusion` | 6 | 4 | 2 |
| `third_personal_foul` | 5 | 3 | 2 |
| `second_personal_foul` | 4 | 3 | 1 |
| `penalty_awarded` | 6 | 4 | 2 |
| `penalty_goal` | 5 | 4 | 1 |
| `penalty_saved` | 5 | 4 | 1 |
| `timeout` | 5 | 3 | 2 |
| `period_start` | 5 | 4 | 1 |
| `period_end` | 5 | 4 | 1 |
| `match_end` | 6 | 4 | 2 |
| `match_end_draw` | 3 | 2 | 1 |
| `shootout_start` | 3 | 2 | 1 |
| `shootout_goal` | 4 | 3 | 1 |
| `shootout_save` | 4 | 3 | 1 |
| `shootout_win` | 4 | 3 | 1 |
| `replay` | 4 | 3 | 1 |
| `pass` | 7 | 5 | 2 |
| `center_entry` | 6 | 4 | 2 |
| `substitution` | 5 | 3 | 2 |
| `shot_clock_low` | 5 | 4 | 1 |
| `close_finish` | 4 | 2 | 2 |
| `last_possession` | 4 | 3 | 1 |
| **Totale** | **213** | **149** | **64** |

## Contratti dei dati

`variables` contiene esattamente i segnaposto del testo, senza valori impliciti o risoluzioni estratte da una frase del motore. I nomi ammessi sono quelli del contratto dell’incremento. Gli ID sono stabili e hanno prefisso `w7v101_`; `intensity` utilizza soltanto `low`, `medium` e `high`.

`goals` e `shots` si riferiscono a `player` nelle frasi statistiche; `run` conta le reti consecutive di `team`. `full_history` richiede la cronologia completa dall’inizio della gara, anche quando la telecronaca viene attivata dopo. Le guardie sul rendimento richiedono un campione valido stabilito dal motore, non una deduzione editoriale.

`score` riguarda la fase corrente: durante una serie di rigori è il punteggio della serie, senza confonderlo con le reti della partita. `winner`, `loser`, `score_winner` e `score_loser` devono provenire dall’esito confermato. Gli eventi di parziale, massimo vantaggio e ultimo possesso devono essere certificati dal motore. I testi di `maximum_lead` sono validi anche quando il massimo viene eguagliato: non affermano un record strettamente nuovo.

Per `substitution`, `player` è l’uscente e `receiver` l’entrante; `player_tired` riguarda l’uscente. Se il motore non fornisce entrambe le identità in modo affidabile, la frase che le richiede resta esclusa. Su `penalty_saved` e `shootout_save`, `team` identifica la squadra del tiratore e `goalkeeper` il portiere avversario. Le frasi di fine periodo non inventano quale squadra abbia il possesso alla ripresa.

`exclusion` riguarda soltanto l’espulsione temporanea prima del terzo fallo personale. Il secondo personale e il terzo personale hanno eventi distinti: non si assegna l’uscita definitiva dal solo evento generico di espulsione. Nessun testo introduce assist, rendimento percentuale in superiorità, precedenti biografici, qualificazioni, ammonizioni, cartellini o revisioni arbitrali non confermati.

## Verifiche e limite della tranche

Sono stati controllati parsing JSON, chiavi richieste, ID unici, eventi e guardie ammessi, corrispondenza tra segnaposto e `variables`, risoluzione di tutti i segnaposto con dati di prova, rapporto tra le voci e duplicati normalizzati. Non risultano duplicati testuali interni o rispetto alle 798 frasi del v015. Una seconda lettura editoriale assistita ha esaminato tutte le frasi per i fatti non coperti e la naturalezza del linguaggio; non equivale a una verifica umana indipendente, acustica o sul gameplay.

Questo incremento non genera audio, non esegue TTS e non certifica pronuncia, durata, alternanza vocale o frequenza in partita. Non sostituisce la selezione del motore e non amplia i fatti disponibili. Le tranche successive verso circa 2.300 frasi dovranno privilegiare incroci tra fatti verificati e nuove situazioni supportate, mantenendo l’informazione sul numero di frasi distinta da quella sulle famiglie e rieseguendo i controlli di risolvibilità e ripetizione.
