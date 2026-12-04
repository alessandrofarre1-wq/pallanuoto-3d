# Voci scelte da Ale — 4 dicembre 2026

Ale ha ascoltato sei alternative, ristretto la scelta ad Algieba e Orus e approvato **l’opzione A** nel confronto con ruoli scambiati.

| Ruolo | Identificatore del motore | Preset scelto | Distribuzione indicativa |
| --- | --- | --- | --- |
| Cronista principale | `play_by_play` | **Algieba** | 70% degli interventi |
| Commentatore tecnico | `analyst` | **Orus** | 30% degli interventi |

Provider del campione: `google/gemini-3.8-flash-tts`, voci preset, nessuna clonazione. La configurazione editoriale è conservata in [voci-scelte.json](voci-scelte.json); non è un manifest runtime e non effettua chiamate a servizi.

## Campione approvato

[Ascolta l’opzione A](audizioni/opzione-a-algieba-orus.mp3), durata contenitore 5,424 secondi. MP3 mono 24 kHz, 43.628 byte, SHA-256 `cf457a88dc1e002bec064c8abcaa718d15348fbf6e908e289bff5360079bd269`.

- Algieba: «Riceve sul palo, tira: gol! È pareggio, manca un minuto.»
- Orus: «Il taglio ha aperto lo spazio per il tiro.»

Copione inventato per confrontare i ruoli, non cronaca di una partita del motore. Due enunciati interi, volume uniformato, pausa di 250 ms senza sovrapposizioni; velocità e altezza non alterate nel montaggio. Il campione contiene punteggio, tempo e osservazione tattica fissi: **non va associato a un evento generico nel gioco**.

Ale aveva giudicato le precedenti coppie Qwen poco naturali e troppo lente, con la prima voce della coppia 1 troppo sensazionalistica. Le nuove voci devono mantenere un tono sobrio, energia modulata e ritmo compatibile con l’azione. Per la produzione: chiamate d’azione brevi, circa 1–3 secondi come obiettivo da misurare; analisi nelle pause, senza accelerare artificialmente frasi lunghe. Il rapporto 70/30 rimane morbido e la priorità degli eventi prevale sulle quote.

## Stato dell’integrazione e prossimo passo

La scelta **delle voci e dei ruoli è conclusa**. In v1.02 il runtime usa 26 nuove registrazioni Algieba/Orus, con provenienza e asset propri in `audio-v102.json`. Le quattro clip Qwen del prototipo v1.01 e il loro manifest `audio-v101.json` sono conservati come archivio, senza rietichettatura o riuso come fallback. Le due demo lunghe in `demo.md` sono confronti precedenti, superati dalla scelta attuale.

Il piccolo pacchetto integrato verifica testo, durata, hash e corrispondenza agli eventi. Restano da valutare all’ascolto sessioni lunghe: cognomi, intensità su molti eventi, stabilità dei preset e resa su iPhone non sono certificati dall’approvazione di questo solo campione.

Questa scelta non autorizza la generazione a pagamento su larga scala: prima della produzione estesa servono una proposta concreta con copertura, costi e dimensioni, e l’approvazione di Ale. La registrazione iniziale della decisione non aveva generato nuovo audio; il successivo piccolo lotto autorizzato per il prototipo comprende 26 richieste, documentate in `generazione-v102.json`. Nessuna modifica al gameplay; nessun merge o deploy.
