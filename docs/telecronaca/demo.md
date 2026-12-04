# Confronto delle voci — primo campione v1.01

**Aggiornamento del 4 dicembre 2026:** Ale ha superato questi confronti scegliendo **Algieba cronista / Orus tecnico**, opzione A
del successivo test breve Gemini. [Decisione e campione approvato](voci-scelte.md). I dati e i file Qwen descritti sotto restano
archivio della fase precedente: non sono le nuove voci e non sono stati rietichettati o sostituiti.

Sono disponibili due montaggi dello **stesso copione**, con nove turni e due voci per montaggio. Sono un confronto da ascoltare e approvare: non dimostrano ancora la qualità premium né la sincronizzazione con una vera partita del motore.

| Campione | Voci progettate da descrizione | Durata misurata | Ascolto |
| --- | --- | --- | --- |
| Coppia 1 | Cronista uomo, baritono medio chiaro; analista uomo, voce più bassa e calma | 72,288 s | [MP3](../../public/audio/telecronaca/v101/demo/coppia1-confronto.mp3) |
| Coppia 2 | Cronista donna, mezzosoprano caldo; analista uomo, baritono medio basso | 73,104 s | [MP3](../../public/audio/telecronaca/v101/demo/coppia2-confronto.mp3) |

Le descrizioni indicano il progetto vocale richiesto al modello. Non sono identità di persone reali. Il modello usato è `fal-ai/qwen-3-tts/voice-design/1.7b`, lingua `Italian`: nessuna registrazione di riferimento, nessuna clonazione o imitazione di un telecronista. Le due coppie permettono di confrontare timbro, ritmo e intelligibilità, senza cambiare il testo o la velocità.

Il copione è una situazione **inventata** Italia–Ungheria nell’ultimo minuto: circolazione, tiro, respinta, vantaggio, time out e pareggio. Le statistiche «tre gol su sei tiri» fanno parte del copione e non provengono da una gara del gioco o da un risultato storico. I cognomi di prova sono Cannella, Di Fulvio, Varga e Nagy. I sei interventi del cronista e i tre dell’analista corrispondono al 66,7%/33,3% dei turni; il tempo parlato non è vincolato a quel rapporto.

## Montaggio e verifiche reali

I quattro originali MP3 sono stati scaricati e conservati senza modifiche; formato, canali, frequenza, byte e SHA-256 sono in [demo.json](demo.json). I file sono mono a 24 kHz. I metadati distinguono la durata riportata dal fornitore, quella del contenitore MP3 e quella effettiva decodificata.

La richiesta al TTS di lasciare 1,8 secondi fra paragrafi **non è stata rispettata**. Non sono quindi stati inventati tagli a partire dalla sola durata delle frasi. Una trascrizione ASR separata con `fal-ai/elevenlabs/speech-to-text/scribe-v2` ha restituito parole e tempi per tutti e quattro gli originali, conservati in [asr-demo.json](asr-demo.json). I confini dei paragrafi sono ancorati all’ultima parola e alla prima successiva; il punto di taglio sceglie una finestra di 5 ms a minima energia all’interno di quel divario. Le finestre misurate stanno fra −68,88 e −82,24 dBFS. Non vengono concatenate parti di parole, cognomi, numeri o frasi per fabbricare nuove battute.

Ordine del dialogo: `A1 → A2 → B1 → A3 → B2 → A4 → A5 → A6 → B3`. La normalizzazione EBU R128 viene applicata in due passaggi a ciascuna voce intera prima del montaggio, con obiettivo −18 LUFS e picco vero −1,5 dBTP; poi sono inseriti 1,2 s fra i turni. La concatenazione è sequenziale, senza sovrapposizioni delle voci. I tempi di ogni turno, le misure e i parametri sono nel JSON. Brevi sfumature di 3 ms agiscono soltanto sui confini.

Misura **dei MP3 finali**, dopo codifica e inserimento delle pause: coppia 1 **−18,47 LUFS / −1,90 dBTP**, coppia 2 **−18,48 LUFS / −1,92 dBTP**; intervallo di loudness rispettivamente 3,6 e 4,9 LU. Questi sono valori osservati con `ffmpeg loudnorm` in analisi e sono distinti dagli obiettivi del filtro. Il confronto non è falsato da una grossa differenza di volume integrato.

Riproduzione del montaggio, senza servizi AI né costi aggiuntivi:

```bash
python docs/telecronaca/ricetta-demo.py
```

Servono `ffmpeg` e `ffprobe`; la ricetta usa gli originali e i confini già documentati. Non risottomette i job TTS o ASR.

## Limiti da decidere all’ascolto

- Non è stato svolto ascolto umano né approvazione di Ale. L’ASR verifica il contenuto in modo assistito e non certifica naturalezza, intenzione emotiva o piacevolezza.
- «Nagy» viene trascritto in modi diversi (`Negri`, `Negy`, `Nagi`, `Naji`). Questo segnala una pronuncia da verificare: non è stata corretta nascondendo o risintetizzando pezzi di cognome. Le altre differenze ASR comprendono punteggiatura, allungamento di «tiro/gol» e una congiunzione; sono visibili nel rapporto.
- Qwen Voice Design non restituisce in questa rotta un ID vocale persistente. La coerenza dentro ciascuno stem è preservata usando un’unica generazione; la ripetibilità dell’identità in migliaia di job successivi non è verificata. La scelta finale del fornitore resta aperta.
- I dialoghi sono montati da copione, non sono il risultato del Commentary Director su un incontro reale. Il prototipo integrato ha una verifica separata.
- Le tracce del confronto non sono inserite nel manifest degli eventi di partita: contengono nomi e risultati fissi. Non devono essere riprodotte su eventi reali diversi.

## Provenienza e costo limitato

Sono state effettuate quattro generazioni TTS di prova e quattro trascrizioni ASR di controllo. Nessuna produzione massiva, nessuna chiave API nel repository/client e nessuna chiamata a questi servizi durante una partita. Endpoint, parametri espliciti, ID dei job, URL di origine e hash sono nei JSON; gli URL CDN non sono l’archivio permanente degli asset.

I prezzi di catalogo letti durante il lavoro erano 0,09 USD per 1.000 caratteri TTS e 0,008 USD per minuto ASR, senza keyterms aggiuntivi. Sui 1.636 caratteri delle quattro generazioni e circa 2,06 minuti di audio, la stima aritmetica combinata è circa **0,164 USD**. Non è una fattura né una conferma dell’addebito effettivo.

Per il campione si conserva la provenienza del modello Qwen e la licenza Apache-2.0 della scheda dei pesi, già citata nell’[audit audio](audit-audio.md). L’audit non aveva verificato ogni condizione commerciale della rotta Fal: prima della distribuzione definitiva vanno conservate anche le condizioni specifiche del servizio scelto. Questi file restano campioni sperimentali in attesa di approvazione.
