# Audit audio, offline e demo — WATERPOLO 7

Audit documentale del 3 dicembre 2026 sul commit `3cb4bee` (`package.json:4`, versione 1.0.0, etichetta v1.00). Nessun cambiamento a gioco, dati originali o test; nessuna generazione audio, installazione, apertura di Chromium o lettura di credenziali. Il database v0.15 è stato letto da `dati-sorgente/telecronaca/waterpolo7_telecronaca_v015.json`.

## Esito e perimetro del primo prototipo

Una demo locale di 60–90 secondi con due timbri sintetici distinti è fattibile con frasi complete prodotte prima della partita. L'applicazione attuale non ha una telecronaca sonora né un'infrastruttura offline garantita: ha quattro effetti WebAudio, un pulsante che prova a sbloccare l'audio, cronaca testuale e replay già utilizzabili come punti di osservazione. L'audit non certifica qualità vocale, disponibilità offline su Safari o FPS sul telefono: richiedono ascolto e dispositivo reale, come già ricorda `CLAUDE.md:26`.

Scelta proposta: primo campione **Italia–Ungheria, 10–12 battute complete, due voci, tre intensità e silenzi intenzionali**, riprodotto da una sequenza dimostrativa separata dalla partita. Dopo il confronto delle voci, un piccolo pacchetto di battute generiche può entrare nel gioco senza pronunciare dati mancanti. La produzione di tutte le 798 frasi con ogni cognome, coppia di giocatori e punteggio sarebbe un progetto diverso per dimensioni e controllo di qualità.

## Audio e impostazioni realmente presenti

| Elemento | Riscontro | Implicazione |
| --- | --- | --- |
| Contesto audio | `src/audio.js:2`, `:13`: singolo `actx`, creazione `AudioContext`/`webkitAudioContext`, `resume()` senza attesa/verifica dell'esito. | Riutilizzabile per file preregistrati; manca uno stato esplicito bloccato/pronto/errore. |
| Fischio | `src/audio.js:3`: onda quadra a 2.800 Hz con modulazione, volume massimo 0,035. | Gain della singola nota, non volume generale. |
| Bip/sirena | `src/audio.js:17`: sinusoide, parametri frequenza/durata/volume; `src/hud.js:46` lo chiama negli ultimi cinque secondi. `src/partita.js:270` aggiunge il segnale di scadenza possesso. | Il segnale utile al giocatore deve rimanere intelligibile mentre parla la voce. |
| Accento del gol | `src/audio.js:27`: due/tre note triangolari; chiamato una volta dopo il gol in `src/regole.js:441`. | Non confondere l'effetto con l'annuncio vocale del gol. |
| Palo/traversa | `src/audio.js:44`: due risonanze smorzate, volume 0,008–0,065; chiamata dall'urto reale in `src/fisica.js:353`. | Conservare il legame con la collisione fisica. |
| Mixer | Tutti i quattro percorsi collegano il proprio gain direttamente a `actx.destination` (`src/audio.js:8`, `:20`, `:36`, `:52`). | Mancano master, voce, effetti, ambiente/pubblico e ducking. |
| Pubblico | Nessun file audio e nessun percorso audio del pubblico trovato in `src/` o `public/`; il pubblico esistente è grafico. | Un bus pubblico è predisposizione futura, non un suono già presente da abbassare. |
| Sintesi del browser | Ricerca in sorgenti e `index.html`: nessun `speechSynthesis`, `SpeechSynthesisUtterance`, elemento `<audio>` o `new Audio`. | Nessuna voce installata o offline può essere presunta. |
| Sblocco | `src/menu.js:362`: `goBtn.onclick` chiama subito `initAudio()`; Riprendi e Riprendi tattiche passano da quel click (`:368`). | Il gesto esplicito è un buon punto di ingresso. Le riprese da tastiera in `togglePause()` (`:371`) non chiamano `initAudio()`. |
| Opzioni | `index.html:262` contiene il solo contatore FPS. Le impostazioni persistenti riguardano durata, difficoltà e arbitro (`src/menu.js:61`, `:69`). | Non esistono interruttore telecronaca, selezione voci o slider audio. Non c'è un file `settings` dedicato. |
| Stato e ciclo | `src/stato.js:19`: partita, periodo, cronometri; `src/main.js:59`: ciclo. `src/main.js:52` interrompe il replay e mette in pausa passando a un'altra app. | Audio e coda vocale devono seguire questi cicli senza modificare la simulazione. |

Le funzioni audio ignorano le eccezioni (`src/audio.js:11`, `:14`, `:22`, `:39`, `:55`): oggi il gioco può proseguire senza suono. La telecronaca dovrebbe conservare questa possibilità, ma rendere diagnosticabili blocco del contesto, file mancanti e fallimento della decodifica.

### Mixer proposto e volume indipendente

Percorso progettato, non ancora implementato:

```text
clip voce A/B → gain della clip → voiceGain ───────────────────┐
fischi/bip/palo/accento → gain esistente → effectsGain → duckFX ├→ masterGain → destination
futuro ambiente/pubblico → crowdGain → duckCrowd ──────────────┘
```

Un solo scheduler concede la parola a una voce per volta; due timbri non significano due riproduzioni sovrapposte. Il volume telecronaca modifica **solo** `voiceGain`. Il master governa l'intero mix; effetti e pubblico mantengono le proprie preferenze. I gain attuali sono inviluppi di sintesi e vanno preservati, poi instradati al bus effetti. Non correggere la voce moltiplicando tutti i singoli effetti.

Punti di partenza da ascoltare: pubblico −9 dB e soli effetti decorativi −3 dB mentre parla la voce; attacco 40 ms, rilascio 300 ms, rampa sul tempo audio. Il bip di possesso e il fischio arbitrale possono evitare l'attenuazione o limitarla a −1/−2 dB: sono segnali di gioco. Sono parametri iniziali, non misure. Usare un gain di ducking separato dal volume scelto dall'utente, così il ritorno al livello normale non sovrascrive lo slider. Su stop, errore, interruzione, cambio pagina e mute il bus deve sempre recuperare il suo livello, anche se non arriva `onended`.

Voce spenta: fermare la clip con un brevissimo fade, svuotare la coda e ripristinare il ducking; effetti continuano col proprio volume. Preferenze proposte in `localStorage`, con lettura difensiva come `src/menu.js:31`: telecronaca sì/no, volume voce 0–100, volume effetti 0–100; volume pubblico solo quando il pubblico sonoro esiste. Il valore iniziale proposto è spento; il giocatore attiva la voce con un tocco su «Ascolta demo» o sul controllo della telecronaca.

### iPhone: gesto iniziale e ripresa

1. Nel medesimo gestore del tocco su Gioca/Ascolta demo creare o riprendere il contesto, senza attendere prima fetch o decodifica. Osservare la Promise di `resume()` e verificare `actx.state`/`statechange`.
2. Scaricare e decodificare il piccolo pacchetto separatamente; «file pronto» e «uscita audio sbloccata» sono condizioni distinte. Se non è pronto, mantenere il testo e scartare battute già vecchie.
3. Se Safari rimane sospeso/interrotto dopo background, cuffie o chiamata, richiedere un nuovo tocco esplicito e riprovare al successivo gesto. Non avviare loop di `resume()` e non promettere uno sblocco universale tramite buffer silenzioso.
4. Quando `document.hidden` diventa vero, fermare voce/coda e rilasciare il ducking insieme alla pausa già esistente (`src/main.js:52`). Riprendendo la partita non pronunciare gli eventi accumulati.
5. Applicare la stessa cancellazione su menu, nuova partita (`src/menu.js:408`), fine partita e schermo verticale (`src/main.js:64`), dove il mondo smette di avanzare ma WebAudio da solo continuerebbe.

Questi comportamenti sono da verificare su Safari e dalla Home iPhone. Non sono stati eseguiti test browser o prove acustiche in questo audit.

## Eventi, replay e dati da congelare

`src/cronaca.js:43` è il punto di osservazione più economico: `annuncia()` costruisce un oggetto con tipo, giocatore, squadra, dettaglio ed extra e invoca gli `ascoltatori` a `:48`, prima di scegliere il banner. È adatto a osservare gol/falli/espulsioni/rigori/time-out, con una propria coda audio. L'array è oggi descritto come accesso per le verifiche (`:38`): usarlo in produzione richiederebbe formalizzare iscrizione/rimozione e contratto, non limitarsi ad aggiungere listener ad ogni partita.

Non leggere ad alta voce il testo HTML o il `piano` del banner: include sigle e numeri e non è il vocabolario della v0.15. Non c'è una corrispondenza uno a uno fra i tipi UI (`src/cronaca.js:19`) e i 174 eventi del database. Passaggi, tiro, ricezione e letture tattiche richiedono osservazioni dedicate; non inferirli da una notifica generica.

Al momento dell'evento congelare `matchId`, `eventId`, id del giocatore della **scheda**, squadra, periodo, tempo, punteggio, tipo e priorità. `p.name` è un'etichetta ricopiata dalla scheda (`src/giocatori.js:23`) e il corpo viene rivestito ai cambi: conservare un riferimento vivo potrebbe annunciare il giocatore appena entrato. I numeri sono riassegnati per lista (`src/dati/rose.js:77`), quindi non sono chiavi audio permanenti.

Il gol reale aggiorna risultato e statistiche prima dell'annuncio (`src/regole.js:423`) e poi fissa i dati del replay (`:440`). Usare quel risultato congelato, non lo stato quando la coda finalmente parla. Le priorità e i cooldown v0.15 sono **proposte**, non runtime già presente (`waterpolo7_telecronaca_v015.json:18`). Un massimo iniziale di una battuta in attesa, breve scadenza per azioni rapide e interruzione per gol/rigore/fine evita cronaca in ritardo; misurare gli scarti.

Il replay è osservazione grafica: diretta/esultanza fino a 2,4 s, filmato di 7 s (`src/replay.js:8`), mondo trattenuto a `:58`; non ripetere fischio o annuncio del gol a ogni ripresa. Per la prima integrazione lasciare finire la chiamata del gol, poi al massimo un commento analitico breve una sola volta entrando nella fase replay. Il filmato può essere saltato (`src/replay.js:64`): interrompere il commento di replay e scartare la coda relativa. Il salto invoca anche `update()` per il residuo dell'attesa (`:73`): non trattare gli eventi di questa accelerazione come una nuova sequenza da narrare. Annullare la sessione audio ai reset tramite una generazione propria o quella di `generazioneReplay` (`:11`, `:81`).

## Offline: asset, variabili e dimensioni

`index.html:6` abilita la presentazione da Home Apple, ma non include un manifest web app. La ricerca di `serviceWorker`, `registerSW`, `workbox`, PWA e file SW in `src/`, `public/`, configurazione Vite e dipendenze non trova un'implementazione offline. `public/modelli/folla3d/manifest.json` riguarda il modello della folla, non una PWA. `vite.config.js:10` ha soltanto base relativa, versione e build. La cache HTTP accidentale non garantisce il riavvio a rete spenta.

Occorre distinguere due risultati: **telecronaca senza chiamate TTS in partita**, ottenibile con file locali, e **gioco riapribile completamente offline**, che richiede anche applicazione, moduli, WASM, modelli e immagini. Il secondo non è risolto aggiungendo soltanto MP3 alla build.

Pacchetto vocale proposto sotto una base relativa, compatibile con `vite.config.js:11`, con un manifest dedicato e versionato. Ogni riga deve avere almeno: id clip; id/testo della frase sorgente; `renderTextHash` del testo interamente risolto e normalizzato; voce e revisione della ricetta; lingua; intensità; eventuali valori sostituiti; alias/pronunce usati e loro revisione; URL relativo con hash; SHA-256; byte; MIME/codec/canali/sample rate; durata **misurata**; livello LUFS/true peak; data di produzione e provenienza. Il manifest non è una lista di URL temporanei del fornitore: gli asset approvati devono essere esportati e serviti insieme al gioco.

Per una futura cache offline: app shell più pacchetto base verificato, download esplicito dei pacchetti aggiuntivi, avanzamento espresso in byte, verifica di tutte le risposte prima di segnare «Pronto offline», cache nuova completata prima di eliminare quella precedente, percorso sicuro senza voce se un file manca. Gestire quota/evizione e una riapertura davvero a rete spenta; `navigator.onLine` non dimostra l'integrità della cache. Nessun CDN o servizio TTS deve essere necessario durante la riproduzione.

### Nessuna concatenazione di parole o cognomi

La v0.15 contiene 798 righe: 574 del cronista e 224 dell'analista; 516 senza variabili, 282 con variabili (conteggio del JSON, `entries` in `:36`). Una frase senza variabili resta subordinata all'evento/condizione corretti. Le variabili dichiarate sono 29: `team`, `player`, `receiver`, `goalkeeper`, `assister`, `score`, `period`, `margin`, `run`, `save_count`, `goal_margin`, `power_play_goals`, `power_play_attempts`, `power_play_pct`, `shot_clock`, `shots`, `goals`, `run_goals`, `winner`, `loser`, `score_winner`, `score_loser`, `elapsed_minutes`, `shooting_percentage`, `failed_power_plays`, `seconds_left`, `aggregate_score`, `opponent`, `years_since_title`.


Strategia praticabile:

- Pacchetto universale: selezione delle frasi complete senza variabili, per esempio «Pallone in rete! Il punteggio cambia ancora.» (`goal_032`). Sottotitolo e tabellone conservano nome e punteggio veri.
- Pacchetto squadre: frase completa risolta per `team`, 24 varianti quando utili. Non accodare un file «Italia» a un file «può attaccare».
- Pacchetto demo/cognomi: generare **l'intera battuta**, già risolta, ad esempio «Di Fulvio serve Cannella». Congelare id e valore dei due giocatori nella chiave. Non incollare «Di Fulvio», «serve», «Cannella».
- Numeri e statistiche: battute generiche quando l'espansione esatta non esiste; eventuali punteggi frequenti si producono come intere frasi, con intervallo esplicito. Non leggere un punteggio inesistente o assemblare sillabe/numeri. Nel testo per il TTS usare «dodici a undici», non confidare nella lettura di `12–11`.
- Un valore mancante/non verificato rende la variante ineleggibile. Nessun segnaposto `{player}` deve raggiungere l'audio o il sottotitolo finale.

La crescita è concreta: una sola formula di passaggio con 14 convocati della stessa squadra ha fino a 182 coppie ordinate distinte; un'espansione ingenua su tutti i 482 profili supera 230.000 coppie, prima di varianti e timbri. Per l'offline completo scegliere varianti generiche e un insieme limitato di battute nominali; la sintesi dinamica durante la partita richiederebbe rete, un servizio e latenza e non risolverebbe l'offline.

### Formato, livello e memoria

Per il primo campione: conservare master PCM/WAV mono 48 kHz, poi MP3 mono 44,1 kHz 96–128 kbit/s per distribuzione. Gli schemi Fal v4 consentono esplicitamente `mp3_44100_96`/`128`, PCM e Opus; il sample rate del master va letto dal file reale o convertito una sola volta. MP3 è la prima scelta da verificare su Safari; Opus 48 kHz 64–96 kbit/s è una possibile seconda versione, senza assumere supporto identico nei percorsi scelti. La voce può restare mono e al centro.

Obiettivo iniziale di lavorazione: circa −18 LUFS integrati e picco vero massimo −1 dBTP per la voce, uniformando i due timbri e verificando i passaggi low/high. Per clip di 1–2 secondi il LUFS integrato è poco stabile: controllare anche livello a breve termine e loudness dell'intero campione. Questi sono target da misurare dopo produzione, non valori già ottenuti. Non alzare il volume degli urli per simulare l'emozione; renderla con recitazione, ritmo e testo. Lasciare margine nel master per la somma di voce, fischi ed effetti; verificare il mix finale per clipping.

Ordini di grandezza calcolati, non file prodotti: 90 s a 128 kbit/s ≈1,44 MB; PCM mono 48 kHz/16 bit ≈8,64 MB; AudioBuffer decodificato mono float32 ≈17,28 MB. Due versioni da 90 s raddoppiano questi numeri. Se tutte le 798 clip durassero in media 3 s, sarebbero circa 38,3 MB compressi a 128 kbit/s e 460 MB decodificati mono 48 kHz. Non decodificare tutto il catalogo su iPhone: piccolo set pronto, coda corta e cache LRU con budget esplicito, per esempio 20–30 MB da verificare nel primo prototipo. Memoria audio, GPU e modelli condividono il limite reale del telefono.

## Discovery TTS: disponibilità verificata e limiti

Sono stati letti i nomi/descrizioni di `ALL_TOOLS`, filtrando TTS/speech/ElevenLabs/Fal, e solo metadati del catalogo Fal il 3 dicembre 2026. È stata inoltre letta documentazione primaria ElevenLabs per lingua, voci, ID e licenza. Skill applicata: [fal:fal-media](skill://plugin_asdk_app_6a19d5012d308191a00a48780f7dcdcc/fal-media/SKILL.md), limitatamente alla discovery. Nessun `recommend_model` con selezione seguita da job, nessun submit/run/upload e nessun controllo o cambio dell'account. Non sono stati cercati o letti file `.env` o token.

| Percorso | Verificato in questa sessione | Requisiti/limiti reali |
| --- | --- | --- |
| ElevenLabs tramite Fal | `mcp__codex_apps__fal_search_models` trova `elevenlabs/tts/eleven-v4`, `elevenlabs/tts/eleven-v4-turbo`, `fal-ai/elevenlabs/tts/turbo-v2.5`. `get_model_schema` conferma `text`, `voice`, `language_code`, stabilità, output audio e timestamp opzionali. | Connessione Fal già callable per il catalogo; diritto di generare/credito residuo non verificati. Non serve inserire una chiave nel progetto per usare gli strumenti disponibili, ma un successivo job sarebbe un'azione di produzione distinta. |
| Eleven v4/v4 Turbo | Schema: testo1–5000 caratteri, tag di recitazione e IPA fra slash, `voice` stringa, esempi Roger/George/Daniel/Charlotte ecc., output MP3/PCM/Opus. | Il campo lingua è libero e descritto ISO639-1: usare `it` in una futura prova, ma lo schema da solo non certifica accento italiano o corretta pronuncia. I timestamp sono descritti in modo non uniforme fra caratteri/parole: leggere l'output reale prima di usarli per sottotitoli. Seed best effort, non identità dei bit garantita. |
| Turbo v2.5 | Schema: velocità0,7–1,2, style/stabilità, `language_code`, voci; output audio. Ha `previous_text`/`next_text`. | Non usare i campi di contesto come autorizzazione a montare parole: restano frasi complete. Il campo `output_format` non appare in questo schema compatto: non presumere lo stesso contratto dei v4. |
| OpenAI TTS nativo | Nessun tool TTS OpenAI dedicato trovato in `ALL_TOOLS`. La ricerca Fal «OpenAI text to speech» risponde esplicitamente che nessun modello TTS porta quel nome e restituisce altri task. | Il modello immagini OpenAI disponibile non è una funzione TTS. La API TTS OpenAI esterna non è stata chiamata né autenticata: per valutarla davvero servono accesso API autorizzato, modello/voce correnti e generazione in un processo di produzione/server con chiave protetta. Non è un'alternativa già pronta qui. |
| ElevenLabs diretto/Voice Design | Non c'è un tool ElevenLabs diretto né un endpoint di creazione voce ElevenLabs verificato. Qwen/MiniMax Voice Design sono verificati nella discovery estesa sotto. | API o interfaccia del fornitore sarebbero una dipendenza aggiuntiva da verificare. Non sono stati installati plugin. |
| `speechSynthesis` browser | API di piattaforma possibile, assente dal gioco. | Voci, qualità, lingue e funzionamento offline dipendono da dispositivo/browser; non è una base ripetibile per il confronto e non passa dal mixer WebAudio. |

Prezzi **solo metadati**, restituiti da `mcp__codex_apps__fal_get_pricing`: v4 $0,08/1000 caratteri; v4 Turbo $0,04/1000; Turbo v2.5 $0,05/1000. Stimare sui caratteri del testo risolto, non sui secondi. Un copione complessivo di 1200 caratteri ripartito fra le due voci vale aritmeticamente $0,096/$0,048/$0,060 per un passaggio; una seconda versione identica raddoppia la stima. Ritocchi, tag e rigenerazioni possono aggiungere testo fatturato; non è una spesa già sostenuta né un preventivo vincolante.

Lo schema riporta per Turbo v2.5 p50=1206 ms e p90=2062 ms, finestra 23–30 novembre 2026: sole esecuzioni riuscite, carichi misti, senza coda/avvio. Per i due v4 i tempi sono nulli/sconosciuti. Non usare quei numeri per promettere la durata di una generazione da 90 secondi o una risposta live.

Il gioco è statico Vite (`package.json:7`, `vite.config.js:10`) e non ha un backend TTS. Con la produzione anticipata il runtime richiede solo gli asset esportati, quindi nessuna credenziale sul telefono e nessun server TTS. Un eventuale fallback nativo va offerto separatamente e solo su scelta esplicita: richiedere una voce `localService===true` con lingua italiana; se assente, restare su variante generica o silenzio con diagnostica. Anche `localService` non certifica qualità o disponibilità persistente e richiede prova su Safari.

Qualunque successivo TTS dinamico dovrebbe stare in un processo/server protetto, con costo, coda, cache e rete; una chiave `VITE_*` incorporata nel client non sarebbe un segreto. La disponibilità degli strumenti Fal in chat non crea automaticamente un servizio utilizzabile dal gioco distribuito.

### Due timbri originali: discovery estesa e scelta concreta

«Originali» qui significa una direzione vocale propria da descrizione testuale, senza caricare l'audio di persone o imitare un telecronista identificabile. La ricerca estesa oltre ElevenLabs ha trovato opzioni utilizzabili per progettare direttamente il piccolo campione; **non occorre fermarsi perché mancano due voice ID ElevenLabs**.

| Modello canonico verificato | Contratto letto il 3 dicembre 2026 | Valore per la demo / limite |
| --- | --- | --- |
| `fal-ai/qwen-3-tts/voice-design/1.7b` | `text` e `prompt` richiesti; `language` enum comprende `Italian`; output `audio`; nessun audio di riferimento. `max_new_tokens` 1–8192, default 200, è un limite di token codec, non una durata garantita. | Prima scelta per **due timbri originali italiani da prompt**, economica. Restituisce audio, non un voice ID stabile: conservare prompt e ricetta; una nuova richiesta può cambiare identità. Per un primo campione produrre ciascun ruolo in un segmento e montare soltanto battute intere. Non usare il successivo endpoint Clone Voice suggerito nella descrizione del catalogo. |
| `fal-ai/minimax/voice-design` | `prompt` e `preview_text` 1–500 caratteri; output `audio` e `custom_voice_id`. Nessun audio di riferimento richiesto. | Offre un'identità riutilizzabile all'interno di MiniMax. Lo schema di design non ha il campo lingua: descrivere italiano nel prompt e verificare ascolto. Il costo iniziale è maggiore. Non è un voice ID ElevenLabs e non si può passarlo a quel fornitore. |
| `fal-ai/minimax/speech-2.8-hd` / `fal-ai/minimax/speech-2.8-turbo` | `prompt`, `voice_setting.voice_id`, `language_boost`, `pronunciation_dict`, impostazioni audio/normalizzazione; output audio e `duration_ms`. | Percorso successivo al design MiniMax, con voice ID effettivamente restituito. Il campo lingua è stringa libera nello schema letto, non enum italiano: non promettere la dizione prima dell'ascolto. |
| `elevenlabs/tts/eleven-v4` / `elevenlabs/tts/eleven-v4-turbo` | Confermati schema, testo, `voice`, `language_code`, tag e IPA; nessun tool Fal di creazione voce ElevenLabs trovato. | Confronto v4/Turbo possibile quando si possiedono due identità appropriate e accessibili. Non dichiarare che i nomi di esempio Roger/George/Rachel siano due originali italiane con licenza verificata. |

Prezzi Fal letti: Qwen Voice Design **$0,09/1000 caratteri**; MiniMax Voice Design **$3 per voce**, con unità del listino denominata `cloned voices` anche se il contratto di questo endpoint richiede soltanto prompt/testo. Lo schema aggiunge che il preview costa $30/milione di caratteri: non confondere preview e costo fisso di creazione. Due identità MiniMax implicano almeno $6 più il testo/preview. Speech 2.8 HD costa $0,10/1000 caratteri e Turbo $0,06/1000. Per Qwen un totale di 1200 caratteri, ripartito fra due ruoli, corrisponde a $0,108 aritmetici prima di ritocchi. Nessuna spesa eseguita.

Per Qwen il catalogo riporta p50=16572 ms/p90=41533 ms; MiniMax Design p50=19382 ms/p90=25171 ms. Finestra23–30novembre 2026, esecuzioni riuscite con carichi misti senza coda/avvio; non sono garanzie sul nostro campione. Una generazione lunga richiede limite token adeguato e controllo che il testo non sia troncato; non stimare90 secondi a partire dal default 200.

Direzione dei due prompt originali da conservare nella ricetta:

- **Cronista A**: italiano standard, voce adulta maschile chiara, registro medio, ritmo sportivo vivace ma dizione completa; calma leggibile nelle transizioni, aumento di energia sul tiro, gol sostenuto e credibile senza urlare o saturare; nessun riferimento a persone reali.
- **Analista B**: italiano standard, voce adulta femminile o maschile con registro più basso e caldo, ritmo più lento, frasi brevi e precise; tono partecipe, senza enfasi artificiale; chiaramente distinta dalla voce A, nessun riferimento a persone reali.

Opzioni di confronto: due timbri Qwen con copione alternato 60–90 s, poi un secondo rendering della medesima ricetta se serve distinguere identità/dizione da casualità; oppure coppia MiniMax progettata da prompt con ID riutilizzabili. Il confronto Eleven v4/v4 Turbo resta un'opzione separata quando le due identità originali sono già state create/accessibili, senza rimpiazzarle con default deprecati. Non variare contemporaneamente testo, velocità e mix; i campioni vanno livellati prima del confronto.

#### Voci e licenza: metadati verificati, senza login aggiuntivi

La [documentazione ufficiale ElevenLabs sui modelli](https://elevenlabs.io/docs/overview/models) include l'italiano nella famiglia v4: capacità dichiarata dal fornitore, non prova del nostro accento/cognome. Le [tipologie di voce](https://elevenlabs.io/docs/overview/capabilities/voices) distinguono Voice Design da clone e Infinity; i default scadono il 31 dicembre 2026. Non fissarli come dipendenza di produzione. La [Voice Library](https://elevenlabs.io/docs/eleven-creative/voices/voice-library) comprende voci community basate su Professional Voice Clones e disponibilità/preavviso variabili: un nome italiano nella pagina pubblica non basta a dimostrare un'identità sintetica originale.

La [guida Voice Design](https://elevenlabs.io/docs/help-center/product/voices/voice-design/what-is-voice-design) conferma creazione da descrizione e compatibilità v4, con carattere ancora sperimentale; la [guida voice ID](https://elevenlabs.io/docs/help-center/technical/how-do-i-find-the-voice-id-of-my-voices-via-the-website-and-api) rimanda a My Voices o List Voices autenticato. Nessun tool Fal qui elenca queste identità dell'account e la ricerca «ElevenLabs voice design» non trova un endpoint ElevenLabs attivo. **ID di due originali italiane ElevenLabs: non verificati**, non inventati. Qwen non ha bisogno di tali ID per il piccolo campione; MiniMax li genera come risultato di un'operazione distinta.

Per la rotta Fal la [FAQ ufficiale](https://fal.ai/docs/documentation/model-apis/faq) precisa che la licenza è specifica di ciascun modello e che i file restituiti vanno scaricati per conservarli: il CDN non è il deposito permanente del gioco. La pagina [MiniMax Voice Design su Fal](https://fal.ai/models/fal-ai/minimax/voice-design/api) reca `Commercial use` e documenta il `custom_voice_id`. La [scheda primaria Qwen su Hugging Face](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) dichiara Apache-2.0 per il modello. Il badge della specifica pagina Fal Qwen non è stato leggibile con il tool web: disponibilità tecnica, italiano e prezzo sono verificati via catalogo/schema; conservare anche le condizioni della rotta effettiva nella documentazione degli asset destinati alla pubblicazione. Questo non è un obbligo di generare o acquistare nel corso dell'audit.

La [pagina ufficiale sulle pubblicazioni](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform) dichiara licenza commerciale per i piani a pagamento salvo Beta Services e altre condizioni; il piano gratuito non la include. Questa descrive ElevenLabs diretto: un prezzo Fal non dimostra da solo il piano ElevenLabs né la licenza della voce scelta. Conservare modello, provenienza e condizioni della rotta effettiva nella ricetta prima di distribuire asset nel gioco. L'audit non ha effettuato acquisti, accesso a nuovi account o modifiche di piano.

Copione proposto per un estratto fittizio di Italia–Ungheria, non una registrazione di gara e non un evento prodotto dal motore. I secondi sono posizioni di regia da adattare alla durata misurata delle clip; non avviare una battuta se la precedente sta parlando. Tutti i valori variabili sono risolti prima del TTS.

| Inizio indicativo | Voce/intensità | Battuta completa | Fonte v0.15 |
| --- | --- | --- | --- |
| 0 s | A bassa | Comincia la partita. È l'Italia a conquistare il primo possesso. | Adattamento grammaticale di `match_start_001`. |
| 10 s | B bassa | La circolazione deve essere più rapida per aprire un varco nella difesa. | `perimeter_rotation_006`. |
| 20 s | A bassa | Di Fulvio serve Cannella. | `pass_003`, variabili risolte. |
| 26 s | A media | Cannella si solleva e conclude! | `shot_020`. |
| 31 s | A alta | Grande risposta di Vogel, che chiude lo specchio! | `save_025`. |
| 40 s | A media | L'Italia può attaccare con l'uomo in più. | `power_play_038`, adattamento grammaticale. |
| 46 s | B bassa | Serve muovere la difesa prima di cercare il tiro. | `power_play_039`. |
| 54 s | A alta | Rete di Di Fulvio! L'Italia va a segno! | `goal_030`, adattamento grammaticale. |
| 63 s | B media | Un tiro secco, preciso, che non lascia spazio alla risposta del portiere. | `goal_338`, direzione analitica per la demo. |
| 74 s | B bassa | Una pausa può aiutare a riorganizzare la fase offensiva. | `timeout_106`, soltanto dopo un time-out nell'estratto. |

Nell'estratto inserire gli effetti sintetici già esistenti, con una versione di confronto solo voce e una con effetti. Il pubblico sonoro non esiste: non dichiarare di averlo confrontato. Non usare sottofondi, musica o clip delle telecronache sorgente per riempire il campione. Misurare la durata totale; abbreviare il copione o regolare i silenzi per stare 60–90 s, senza accelerare artificialmente le parole per rientrare.

## Cognomi e pronunce: inventario delle 24 nazionali

Fonte runtime: `src/dati/rose.js:66` usa `DB.tutti`; le etichette del vecchio fallback `NOMI` a `:15` non sono l'inventario attuale. Il database corrente contiene **482 profili e 477 etichette `nome` distinte**, non 24×13 giocatori. Le liste di gara arrivano a 14 (`src/dati/lista-partita.js:17`), le convocazioni torneo a 15 (`src/menu.js:304`). L'anagrafica include ruoli, nome completo e tornei: `src/dati/rose-db.json:2`, `:7`. Non esiste un campo pronuncia, IPA, alias TTS o audio del cognome nelle 482 schede; la ricerca di questi termini nei dati e sorgenti non trova un lessico. Quindi **pronunce verificate 0/482** in questo repository, anche per nomi facili in italiano.

Ogni riga sotto riporta tutte le etichette `nome` effettive nell'ordine del JSON; contiene anche iniziali, nomi disambiguanti e forme composte. Stato pronunce di **tutte** le righe: da validare, nessun audio verificato. L'etichetta a schermo non deve automaticamente diventare il testo pronunciato.

| Nazionale | Profili | Etichette da coprire (pronunce tutte da validare) | Fonte |
| --- | ---: | --- | --- |
| Spagna (`ESP`) | 24 | Aguirre; Tahull; Valera; Biel; Sanahuja; Cabanas; Daura; De Toro; Bustos A.; Bonet; Casabella; Valls; Garcia; Bustos J.; Asensio; Granados; Larumbe; Lorrio; Rodriguez; Gomila; Munarriz; De Toro Dominguez; Gil Cedo; Perrone Rocha | `src/dati/rose-db.json:5` |
| Ungheria (`HUN`) | 26 | Csoma; Kovacs; Burian; Manhercz; Nagy Akos; Vigvari Vendel; Nagy Adam; Jansik; Fekete; Vismeg; Varga; Szalai; Gyapjas; Angyal; Batizi; Zalanki; Dala; Nemet; Lugosi; Leinweber; Vigvari Vince; Vogel; Molnar; Vamos; Tatrai; Mizsei | `src/dati/rose-db.json:1228` |
| Grecia (`GRE`) | 20 | Andreadis; Kakaris; Kalogeropoulos; Gkiouvetsis; Papanastasiou; Pouros; Skoumpakis; Nikolaidis; Argyropoulos; Alafragkis; Spachits; Chalyvopoulos; Tzortzatos; Chatzis; Papanikolaou; Gkillas; Gardikas; Kastrinakis; Genidounias; Zerdevas | `src/dati/rose-db.json:2546` |
| Serbia (`SRB`) | 27 | Misovic; Lazic; Martinovic; Jaksic N.; Lukic; Gladovic; Jaksic P.; Murisic; Trtovic; Dimitrijevic; Milojevic; Stanojevic; Glusac; Rasovic V.; Randjelovic; Vico; Pljevancic; Mandic; Rasovic S.; Drasovic; Krstic; Dedovic; Urosevic; Filipovic; Cuk; Vapenski; Dobozanov | `src/dati/rose-db.json:3583` |
| Croazia (`CRO`) | 34 | Cubranic; Dragosevic; Susic; Pavlic; Brubnjak; Dragas; Babic; Dobric; Burburan; Zilic; Toncinic; Curkovic; Batos; Vrlic; Zuvela; Kharkov; Buric; Krzic; Fajkovic; Dondivic; Butic; Akrap; Radan; Biljaka; Fatovic; Bukic; Loncar; Vukicevic; Bijac; Jerkovic; Basic; Lazic; Marcelic; Popadic | `src/dati/rose-db.json:4934` |
| Montenegro (`MNE`) | 25 | Durovic; Perkovic; Stupar; Gojkovic; Ukropina; Vuckovic; Vujovic; Radovic D.; Spaic; Macic; Matkovic; Radovic V.; Radovic I.; Moskov; Cetkovic; Janovic; Sladovic; Banicevic; Tesanovic; Obradovic; Mrsic; Kholod; Gardasevic; Andric; Popadic | `src/dati/rose-db.json:6713` |
| Italia (`ITA`) | 25 | Nicosia; Gianazza; Carnesecchi; Alesiani; Ferrero; Cannella; Iocchi Gratta; Condemi; Dolce; Del Basso; Guerrato; Balzarini; Del Lungo; Bruni; Antonucci; Cassia; Patchaliev; Campopiano; Baggi Necchi; Di Somma; Di Fulvio; Damonte; Velotto; Presciutti; De Michelis | `src/dati/rose-db.json:7981` |
| Stati Uniti (`USA`) | 20 | Weinberg; Brown; Liechty; Dodd C.; Saveljic; Dodd R.; Nelson; Larsen; Irving; Vavic; Daube; Ohl R.; Mills; Ohl C.; Woodhead; Brinkema; Taylor; Ehrhardt; Castillo; Herzer | `src/dati/rose-db.json:9342` |
| Giappone (`JPN`) | 15 | Nishimura; Araki; Inaba; Date; Ura; Watanabe; Nitta; Takata; Suzuki; Adachi; Ogihara; Lowrey; Sasano; Maeda; Moriya | `src/dati/rose-db.json:10425` |
| Romania (`ROU`) | 20 | Gavris; Vancsik; Neamtu; Prioteasa; Georgescu; Belenyesi; Oanta; Iudean; Tepelus; Lutescu; Luncan; Oltean; Tic; Colodrovschi; Gheorghe; Dinca; Fulea; Bota; Insinna; Dragusin | `src/dati/rose-db.json:11169` |
| Canada (`CAN`) | 20 | Radenovic; Djerkovic; D'Souza; Pozaric; Cote; Gerakoudis; Merrill; O'Donnell; Gardijan; Radulovic; Tanasijevic; Hachem; Mcknight; Langiewicz; Lapins; Oussadou; Blanchard; Taylor; Soleimanipak; Gavric | `src/dati/rose-db.json:12268` |
| Brasile (`BRA`) | 19 | Fernandes; Silva; Vergara R.; Oliveira; Andrade; Vergara P.; Cabral; Da Silva; Nardaci Jr; Guimaraes; Wulfhorst; Coutinho; Silveira; Pedroso; Farias; Leme; Gallozzi; Martins; Freitas | `src/dati/rose-db.json:13258` |
| Australia (`AUS`) | 20 | Porter; Constantin-Bicari; Mercep; Byrnes; Edwards; Schuler; Berehulak; Power; Negus; Lambie; Putt; Maksimovic; Barker; Krstic; Nangle; Izzard; Mcjannett; Glanznig; Grgurevic; Todic | `src/dati/rose-db.json:14209` |
| Cina (`CHN`) | 24 | Wu H.; Liu Z.; Chen Z.; Li Diheng; Cai; Ouyang; Liu Y.; Shen; Lyu; He; Zhu B.; Yang S.; Liang Z.; Chen R.; Wu Y.; Wang; Yang Y.; Peng; Liang N.; Wen; Xie; Li Deming; Zhu J.; Chen Y. | `src/dati/rose-db.json:15230` |
| Singapore (`SGP`) | 22 | Lee D.; Chan Derek; Low; Goh W.; Rajandra; Lee C.; Lee Isaac; Saik; Fong; Goh M.; Wong; Lok; Lee Ivaac; Loh Z.; Yap; Lee L.; Shmelev; Chou; See; Koh; Loh d.; Chan Dominic | `src/dati/rose-db.json:16430` |
| Sudafrica (`RSA`) | 22 | Smith; Strydom; Neser; Welton; Grimett; Van Rooyen; Flinn; Seiler; Kuperus; Macleod; Johnson; Bungane; Rajak; Emslie; Sneddon B.; Watt; Geldenhuys; Ward; Germishuys; Sneddon R.; Bowers; Sneddon D. | `src/dati/rose-db.json:17517` |
| Francia (`FRA`) | 15 | Offner; Barnat; Bouet; Vernoux; Vitrant; Marion-Vernoux; Drahe; Braise Fernandez; Guerin; Canovas; Nardon; Carpentras; Fontani; Mas; Sauton | `src/dati/rose-db.json:18603` |
| Georgia (`GEO`) | 15 | Razmadze; Adeishvili; Shushiashvili; Bitadze; Vasic; Imnaishvili; Dadvani; Tkeshelashvili; Saric; Magrakvelidze; Tankosic; Pjesivac; Gvetadze; Vlahovic; Chikovani | `src/dati/rose-db.json:19263` |
| Paesi Bassi (`NED`) | 15 | Buitenhuis; Gbadamassi; Te Riele; Van Der Weijden M.; De Mey; Hessels S.; Van Den Burg; Rouwenhorst; Hessels B.; De Weerd; Snel; Ten Broek; Spijker; Hofmeijer; Van Der Weijden J. | `src/dati/rose-db.json:19923` |
| Slovacchia (`SVK`) | 14 | Kozmer; Seman; Tkac Maros; Balaz; Caraj; Durik; Tkac Marek; Mihal; Tisaj; Molnar; Juhasz; Bielik; Balogh; Furman | `src/dati/rose-db.json:20583` |
| Slovenia (`SLO`) | 15 | Beton; Kadivec; Stefanovic; Lipnik; Stromajer N.; Canc; Cerar; Santak; Paunovic; Ficur; Troppan; Potocnik; Bulajic; Miletic; Stromajer B. | `src/dati/rose-db.json:21200` |
| Turchia (`TUR`) | 15 | Kil; Oguzcan; Acar; Naipoglu; Yutmaz; Kahraman; Ergin; Yener; Alkan; Gemalmazoglu; Alpman; Duzenli; Meral; Kuloglu; Caner | `src/dati/rose-db.json:21860` |
| Malta (`MLT`) | 15 | Tanti; Zammit M.; Nagaev; Camilleri; Cutajar; Muscat Melito; Plumpton; Galea; Cachia; Zammit N.; Zammit D.; Fenech; Grixti; Schembri; Bonavia | `src/dati/rose-db.json:22520` |
| Israele (`ISR`) | 15 | Fire; Arazi; Goldschmidt; Gros; Schlein; Rendler; Begin; Gvishi; Shafrir; Roth; Buzaglo; Klarfeld; Smirnov; Carmon; Segere Sharir | `src/dati/rose-db.json:23180` |


### Lessico di pronuncia e ambiguità da risolvere

Serve un lessico separato dai dati di gioco, indicizzato da `teamCode + playerId`, con `displayName`, `spokenName`, variante/IPA opzionale, fonte e stato (`da_ascoltare`, `approvata`, `da_correggere`). L'IPA va salvata solo se il modello la supporta e dopo verifica; non trascrivere automaticamente un intero alfabeto nazionale in fonetica italiana. Versionare il lessico e invalidare le clip il cui `renderTextHash`/pronuncia è cambiato.

Priorità concreta per la demo: Di Fulvio, Cannella e Vogel, ciascuno isolato **per controllo** e poi dentro le battute complete, a intensità bassa/media/alta. Gli eventuali file isolati di controllo non entrano nel player come frammenti da concatenare. Estendere poi a nomi composti (Del Lungo, Iocchi Gratta, Baggi Necchi), nomi ungheresi privi di accento nei dati (Zalanki, Vamos, Vigvari, Nagy) e disambiguazioni.

Da risolvere prima di un pacchetto completo:

- Le iniziali in `Bustos A.`, `Jaksic N.`, `Dodd C.`, `Wu H.`, `Zammit M.` non devono essere lette automaticamente come lettere. Il nome completo è presente: scegliere consapevolmente cognome solo o nome+cognome quando i due sono in acqua insieme.
- `Nagy Akos`/`Nagy Adam`, `Tkac Maros`/`Tkac Marek`, `Li Diheng`/`Li Deming` già mescolano cognome e nome nella UI: conservare questa disambiguazione nel lessico, senza presumere che tutto `nome` sia un cognome.
- Apostrofi e composti (`D'Souza`, `O'Donnell`, `Constantin-Bicari`, `Van Der Weijden`) richiedono un'unica resa pronunciata, senza separare i token.
- Il DB corrente perde molti accenti rispetto alle forme del fallback: `src/dati/rose.js:17` contiene per esempio `Vámos`/`Zalánki`, ma `DB.tutti` ha Vamos/Zalanki. Il fallback non prova la pronuncia del giocatore né autorizza una correzione delle identità.
- Cinque etichette sono condivise tra nazionali: Krstic, Lazic, Molnar, Popadic e Taylor. La chiave globale del solo cognome sarebbe ambigua.
- `De Toro` e `De Toro Dominguez` in Spagna hanno nome completo compatibile e la stessa data di nascita nei dati; sono un **candidato alias da verificare**, non due atleti accertati. Non unificarli durante questo lavoro. `Hessels S.` e `Hessels B.` hanno la stessa data ma nomi differenti: la data da sola non è una regola di deduplicazione.
- In Singapore compaiono `Lee Isaac`/`Lee Ivaac` e `Loh Z.`/`Loh d.`: segnalazioni di qualità del dato prima del rendering in massa, non correzioni automatiche.

Tutti i 24 pacchetti richiedono ascolto nella voce effettivamente scelta. Un modello multilingue e il codice `it` non convalidano la pronuncia ungherese, greca, cinese o il cognome personale di un atleta. Il report non inventa 482 pronunce non documentate.

## Competizioni e numeri utilizzabili senza inventare storia

| Contesto | Dati presenti e fonte | Uso possibile / limite |
| --- | --- | --- |
| Nazionali | 24 codici/nome/forza;16 da Mondiali Singapore 2025 e 8 da Europei Belgrado 2026 (`src/dati/squadre.json:2`). | Parlare di Italia/Ungheria ecc.; posizione/forza non dimostrano un palmarès. La forza è un parametro di gioco. |
| Mondiali di gioco | 24 candidate, 16 estratte per torneo, 4 gironi (`src/tornei.js:8`, `:13`, `:56`, `:75`; formula mostrata in `src/menu.js:240`). | Prepartita, girone/turno, spareggi, quarti, semifinali e finale. Non dire «24 partecipanti al torneo»: sono 24 eleggibili e 16 partecipanti. |
| Europei di gioco | 16 europee specificate in `src/tornei.js:14`; prima/seconda fase, semifinali, finale e bronzo (`src/menu.js:276`). | Battute sulla fase concreta e sui risultati già consolidati; non applicare una formula Mondiali agli Europei. |
| Gara in corso | Squadre/score, periodo/clock/shot/possesso (`src/stato.js:4`, `:19`); torneo identifica id/tipo/nazionale (`src/menu.js:412`). | Punteggio e tempo vanno congelati nell'evento. Non si può leggere la fase direttamente da `game.torneoMatch`: contiene solo id, tipo e nazionale; la fase è nella partita del calendario/stato torneo, non in una variabile globale pronta per il TTS. |
| Classifica e titolo | Risultati casa/ospite e rigori (`src/tornei.js:38`), riepilogo punti/gol (`:80`); piazzamento/campione/medaglia (`:253`). | Vincitore, qualificazione, bronzo, quarto posto e titolo quando registrati. Per una frase su primo posto da soli servono classifica aggiornata e confronto con tutte le altre righe. |
| Bacheca | Campagne completate, campione, piazzamento e percorso (`src/menu.js:337`). | È storia delle partite salvate in questo browser, non una fonte completa sui titoli reali né una carriera di giocatore. |
| Dati atleta | Nome completo/ruoli/mano/capitano e convocazioni; dati aggregati di tornei nel profilo (`src/dati/rose-db.json:7`; `src/dati/rose.js:61`, `:121`). | Presentazione del giocatore/rosa. Coppa del Mondo 2026, Europei 2026, Mondiali 2025 sono dataset di rose; solo Mondiali/Europei sono modalità torneo (`src/tornei.js:12`). Non confondere le due categorie. |
| Statistiche live | Tiri/gol/parate/superiorità e realizzazioni per squadra (`src/statistiche.js:8`, `:42`, `:45`, `:53`), scheda atleta gol/tiri di questa partita (`src/giocatori.js:53`, `src/regole.js:426`). | Medie/percentuali con denominatore valido e campione minimo; conteggio parate squadra non prova il totale personale se ci sono stati cambi del portiere. I dati stimati delle 8 aggiunte europee non sono performance individuali osservate (`src/dati/rose-db.json:3`). |
| Fine e rigori | Il gol da tiro partito in tempo viene risolto prima della fine; pareggio torneo porta ai rigori (`src/partita.js:275`). | Annuncio finale solo dopo esito confermato; nei rigori distinguere il risultato della serie da quello dei regolamentari (`src/menu.js:438`). |

Le condizioni proposte nel JSON esigono già verifiche esplicite: prima medaglia (`waterpolo7_telecronaca_v015.json:7788`), ex squadra (`:7806`), confronto andata/ritorno (`:7811`), titolo dopo anni (`:7817`). Non ci sono dati sufficienti per `years_since_title`, carriere contro ex club, primo titolo/prima medaglia o punteggio aggregato di una doppia sfida. Le competizioni nazionali attuali non hanno andata/ritorno. Le rispettive clip devono restare escluse, anche se il testo è senza variabili. Le animazioni di saluto al pubblico (`:7820`) e replay del palo del possibile pareggio (`:7821`) non sono automaticamente eventi presenti solo perché esistono pubblico 3D e replay del gol.

## Backlog e misure del primo prototipo

| Ordine | Lavoro concreto | Criterio di completamento |
| --- | --- | --- |
| P0 | Formalizzare due voci, lingua, testo risolto e piccolo set di battute. | Ricetta ripetibile, id voce reale quando disponibile, nessuna clonazione o riferimento a un telecronista identificabile; nessun segnaposto o cognome ambiguo. |
| P0 | Manifest, `renderTextHash`, file locali e pipeline per frasi intere. | Ogni asset risale a testo/voce/lessico esatti; clip assente → variante generica realmente supportata oppure silenzio con diagnostica. Nessun montaggio di nomi/numeri/parole. |
| P0 | Mixer e scheduler di un'unica voce. | Voce a 0 azzera solo la voce; effetti restano; nessuna sovrapposizione; ducking sempre rilasciato anche su cancellazione/errore/pausa. |
| P0 | Integrazione osservatori con snapshot, id evento e generazione partita. | Gol una volta, niente doppioni nei 3 angoli replay, niente nomi di sostituti o risultato successivo; eventi scaduti scartati. |
| P0 | Gesto iniziale, ritocco volume e ciclo iPhone. | Primo tocco, ritorno da background, chiamata/interruzione audio, pausa e verticale gestiti senza coda tardiva. Esito da provare su telefono; nessuna promessa da desktop. |
| P0 | Confronto due rendering 60–90 s, quando si produce il piccolo campione. | Stesso copione/mix, volume comparabile; durata/codec/byte/LUFS/true peak misurati; giudizio ascoltato su italiano, cognomi, naturalezza, differenza delle due funzioni e affaticamento. |
| P1 | Pacchetto universale con selezione per priorità/cooldown. | Copertura iniziale dichiarata; silenzio sui fatti non osservati; statistiche solo se il denominatore e il soggetto sono corretti. |
| P1 | Lessico iniziale Italia/Ungheria poi 24 nazionali. | Pronuncia approvata per ogni id realmente coperto; alias sospetti tenuti separati; rilevazione delle clip invalidate da una revisione. |
| P1 | Download/cache del solo pacchetto voce. | Integrità asset, quota, evizione e avvio senza rete misurati. Questo non certifica l'intera app offline. |
| P2 | Eventuale SW/app offline completa. | Inventario dell'intera build e prova di riapertura a rete spenta dopo una prima installazione completa; aggiornamento atomico e spazio utilizzato visibili. Fuori dal primo MVP audio. |
| P2 | Ambiente/pubblico sonoro e un eventuale fallback nativo opt-in. | Audio reale presente e mixer verificato; per sintesi locale solo voce italiana `localService`, altrimenti generico/silenzio. |

Log minimo suggerito, senza dati personali: evento/id clip, voce, `renderTextHash`, istante evento/inizio/fine audio, ritardo, motivo dello scarto/interruzione, hit/miss asset, byte scaricati, millisecondi di decodifica, memoria decodificata stimata, stato `AudioContext`, numero fonti attive e livello ducking. Target progettuali iniziali per clip già pronta: chiamata critica entro 200 ms, massimo una voce attiva, nessuna battuta d'azione più vecchia di 1,5 s, coda massimo 1; misurarli e aggiustarli dopo ascolto. Durata clip, ritmo delle battute e silenzio contato nel campione devono essere osservati, non derivati soltanto dai caratteri.

## Verifiche svolte e non svolte

Svolto: lettura dei file elencati, ricerca repository delle API/audio/PWA, parsing del database telecronaca e delle rose per conteggi/inventario, discovery dei tool e letture catalogo/schema/prezzi Fal, inclusi Qwen/MiniMaxVoice Design; lettura web di documentazione primaria ElevenLabs. La ricerca documentazione tecnica Fal su voci/licenza è andata in timeout; non equivale a contenuto assente. File audit unico creato: `docs/telecronaca/audit-audio.md`.

## Primo prototipo audio v1.01, successivo all'audit

L'inventario precedente fotografa `main` v1.00. Il nuovo modulo `src/telecronaca/audio.js` riproduce soltanto enunciati interi del manifest locale. La chiave comprende il testo esatto e lo speaker: non assembla cognomi, numeri o frammenti, e non invia richieste TTS. La factory non apre un contesto né scarica file. `prepare()` è l'unico percorso di caricamento/decodifica; `play()` usa soltanto buffer già disponibili. Asset assente, contesto sospeso o voce muta restituiscono un motivo diagnostico e silenzio.

I buffer hanno un limite rigido di **24 MiB decodificati**, controllato con lunghezza e canali reali; caricamento sequenziale, timeout e annullamento impediscono una coda di download persistente dopo la disattivazione. I file relativi vengono risolti sulla stessa origine, quindi sono compatibili con la sottocartella GitHub Pages. Questo prova il riuso dei buffer nella sessione: **non certifica la riapertura dell'intera applicazione a rete spenta** e non introduce un service worker.

`src/audio.js` espone il contesto già sbloccato da Gioca. Il nuovo bus decorativo è creato solo al primo intervento e riduce a 0,45 accenti del gol e rumore dei legni durante la voce, tornando a 1 alla fine, su stop, mute, errore e dispose. Fischi, segnali del cronometro e sirena mantengono il percorso diretto e gli inviluppi originali. A funzionalità spenta non nasce alcun nuovo nodo audio. Non vengono dichiarati musica o pubblico sonoro: tali tracce non erano presenti nel gioco.

Il primo pacchetto sperimentale contiene **4 enunciati interi**, 106.356 byte MP3 complessivi: gol, parata confermata, timeout della prima voce e introduzione al replay della seconda. Manifest con corrispondenza catalogo, testo, speaker, byte e SHA-256. Durate contenitore effettive `ffprobe`: 2,448 / 2,448 / 3,720 / 4,032 s. Le voci Qwen sono state create da descrizione, senza riferimenti vocali umani; non hanno un ID persistente e il timbro fra richieste è da convalidare. Questo pacchetto ridotto non copre tutte le frasi selezionabili: le altre producono silenzio con diagnosi.

Analisi effettiva dei quattro MP3 con FFmpeg `loudnorm` in modalità misura, senza riscrivere gli asset:

| Clip | LUFS integrati | Picco vero dBTP |
| --- | ---: | ---: |
| Gol `goal_471` | -17,11 | -3,55 |
| Parata `save_467` | -19,32 | -6,17 |
| Timeout `timeout_105` | -18,85 | -3,51 |
| Replay `w7v101_replay_182` | -20,79 | -5,02 |

Sono campioni brevi: questi numeri servono al mix e non certificano la naturalezza della voce. Il gol risulta più intenso del commento tecnico; il volume effettivo in piscina va verificato durante il gioco e sul telefono.

Verifica effettiva: `node tests/telecronaca-audio-v101.mjs` **PASS, 18 casi senza browser**; ESLint sui due moduli audio e sul test PASS. Casi: caricamento unico, corrispondenza testo/speaker, sospensione e mute, fine naturale, callback tardive, sostituzione senza sovrapposizione, ripristino ducking, errori di avvio, URL e redirect, budget memoria, rete/HTTP/decode assenti, annullamento e timeout, mixer reale con fischio/sirena non attenuati, integrità e copertura dei quattro asset reali. Prova fisica su Safari/iPhone, naturalezza delle voci e pronunce restano da ascoltare e convalidare; i mock non li dimostrano.

Non svolto: generazione/demo sonora, ascolto delle voci, chiamate TTS, upload, installazioni, consultazione di chiavi, modifiche del gioco o test. Nessuna nuova prova facciale e nessuna suite Chromium avviata. Questa è una valutazione tecnica documentata, non un risultato audio già approvato.
