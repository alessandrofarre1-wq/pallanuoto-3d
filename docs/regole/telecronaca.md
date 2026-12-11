# Regole in vigore: telecronaca e audio

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## v1.21 — varietà, cognomi e replay (11 dicembre 2026)

Ale chiede una telecronaca più ricca, dinamica e imprevedibile, con i cognomi durante l'azione e analisi tecnica nei replay. Base main 13bd24b / v1.20, senza modifiche a gameplay, controlli, modelli o IA dei giocatori. Ale ha autorizzato esplicitamente 509 clip: 32 nuove frasi e 477 chiamate nominali, tutte importate e locali. 90 frasi totali e 477 nomi, 6.863.220 byte MP3; 58 clip precedenti identiche. Il consenso riguarda soltanto questo lotto, non ulteriori produzioni massive.

- Scelta delle varianti fra quelle valide meno usate; casualità privata con seed configurabile per prove ripetibili e seme di sessione separato dal caso del gioco. Fatti e cooldown restano vincolanti; il motore non deduce tattica dal testo.
- Nomi: una chiamata autonoma preregistrata, non concatenazione di parole. Abbinamento per ID nazionale + scheda congelato al lancio, alla presa o alla parata certa, distinto da calottina e corpo riutilizzato. Pausa nominale trasversale di 12 s; quota morbida del 40% quando sono disponibili sia chiamata nominale sia generica.
- Piano completo: 24 nazionali, 482 identità e 477 etichette; 47 etichette con disambiguanti usano il nome intero reale. Pronunce da ascoltare, una discrepanza su Loh esplicitamente marcata nel piano. Niente deduzioni o tronchi di nomi durante la partita.
- Catalogo e cache nominali solo dei 28 convocati della partita, compresa la panchina; il cambio rosa sostituisce motore e cache in un microtask fuori dal callback fisico, sospendendo la vecchia voce. Clip assente o ID non confermato produce silenzio o una frase generica registrata.
- Decodifica a 24 kHz mediante OfflineAudioContext se supportato, unica uscita AudioContext condivisa; il decoder alternativo conserva comunque il tetto reale di 24 MiB e segnala eventuali asset non caricati. Non aumentare il tetto per aggiungere frasi. Il controllo finale è sui byte reali dei buffer, non sui soli MP3.
- Replay: fotografia del rilascio/gol con identità stabile anche dopo acqua o muro. Gesto, mano e distanza mancanti non producono fatti; rimbalzo osservato distinto da intenzione; niente assist o finte riuscite inventati. B tecnico specifico preferito al principio generale solo quando la relativa guardia è vera e una clip esatta è disponibile.
- Una sola voce; analisi collegata alla stessa azione; replay saltato/chiuso/diverso interrompe coda e clip attiva, anche se B deriva dalla chiamata del gol. Nessuna analisi della rete precedente sulla successiva.
- File nuovi: nomi.js / catalogo-partita.js, catalogo e piani v121, generatore locale con --check; l'importer conserva subjectIds delle clip nominali. Vecchi cataloghi, MP3 e originale v015 immutati. Prove nuove nomi, replay e varietà, più controllo del piano nella CI.
- Consenso in docs/telecronaca/approvazione-v121.json, produzione misurata in generazione-v121.json: 509 job TTS univoci e completati, nessuna rigenerazione. Listino letto: 0,045 USD / 1000 caratteri; preventivo automatico non supportato e fattura totale non disponibile. Una trascrizione di controllo di Nagy Akos coincide con il testo, non certifica la fonetica di tutte le lingue.
- 25 clip sotto 0,5 s: analisi del volume su una finestra di 0,5 s estesa con silenzio, poi durata originale ripristinata prima dell'MP3. Voce non rallentata o ritagliata; sorgenti intatte. LUFS dell'asset breve dichiarati null, valori della finestra separati. Picco PCM decodificato del campione di 25 clip: massimo −1,89 dBFS, nessun clipping; non è una misura true peak sovracampionata né ascolto su iPhone.
- Integrazione finale: 118 registrazioni per ITA/HUN e CRO/SRB, 28 ID nominali giusti e cache sostituita; 15.030.720 byte entro 24 MiB; nome Alesiani pronunciato sul tiro, B tecnico dalla fotografia a 9 m anche se la palla live cambia, Salta ferma la sorgente. Confronto di 30 s: RNG 1551 e 14 corpi identici; 70 chiamate di disegno e 148.640 triangoli invariati, poll p95 0,8 ms e massimo 3,0 ms su Chromium. Offline dopo il precaricamento, 0 richieste esterne. Non equivale a PWA completamente offline o FPS fisici.
- Pagina d'ascolto rigenerata dai manifest con ricerca fra 477 nomi e tre selettori; nessun precaricamento dell'intero archivio prima di premere Play. Prova mobile 390 × 844 ispezionata. Naturalezza estesa e pronunce native restano da ascoltare con Ale.

## Telecronaca v1.05 — stato precedente conservato
- Main finale93d3ef4/PR87 conservato integralmente; solo conflitto nella consegna risolto tenendo entrambe. Package1.5.0, audio lotto v104 immutato. Misure iniziali precedenti all’unione; suite/CI finali del codice combinato nellaPR88.
- [Rapporto](docs/versioni/v105-telecronaca-continua.md), [misure per fasi](docs/verifiche/v104/README.md). Base main dec2b41/PR86, package 1.4.0.
- 58 clip locali (45 Algieba A / 13 Orus B), 26 precedenti identiche più 32 nuove. 1.075.352 byte MP3; cache osservata 14.923.272 byte, tetto 24 MiB conservato. Nessuna AI in partita o audio massivo.
- Passaggi solo dopo presa, geometria e identità congelate; circolazione dopo due ricezioni nello stesso possesso. Tiri TTL 1,1 s, passaggi 1,6 s; sola analisi generale collegata al passaggio fino a 6,5 s.
- B può rispondere anche in una finestra live tranquilla verificata; tiro, pressione, fischio o gol la interrompono. Principi tecnici, niente tattiche/statistiche inventate. Replay e pausa conservati.
- Override runtime: frase A 45 s/B 90 s, famiglie passaggi 5 s/tiri 3 s/legni 4 s/analisi 15 s/default 10 s; frequenza Normale gap 750 ms, B 1.600 ms, massimo 22/min. Default del core conservati per gli altri cataloghi.
- Flusso CPU identico 120 s, uscita temporizzata sulle durate registrate: 5 → 23 chiamate, 7,871 → 27,648 s parlati; nessuna B nel campione. Integrazione reale: dialogo gol/replay e offline PASS, 14 corpi/417 RNG identici, 67 draw/148.999 triangoli; poll p95 0,8 ms, max 7,6 ms.
- Nuove prove `telecronaca-continuita` e `telecronaca-densita` in CI; esiti completi sull'ultimo SHA nella PR. Riferimenti screenshot e assert conservati; sei gare standard una volta in CI. Non certifica FPS iPhone fisico o naturalezza con ascolto lungo.
- Superate le limitazioni runtime v1.02-v1.03 sotto: 26 clip, cooldown unico 120 s, B soltanto in pausa. Originale v015, catalogo v101 e asset v102 intatti; nessuna modifica a gameplay, controlli o grafica. Voci, preferenze, flag0 e attivazione dalle Opzioni invariati.

## Audio e telecronaca dinamica v1.03
- **Voci scelte da Ale il 4 dicembre 2026, opzione A:** `google/gemini-3.8-flash-tts`, **Algieba** cronista
  (`play_by_play`, circa70%), **Orus** tecnico (`analyst`, circa30%). [Decisione e campione](docs/telecronaca/voci-scelte.md),
  [configurazione editoriale](docs/telecronaca/voci-scelte.json). Tono sobrio e ritmo vivace; obiettivo chiamate1–3s, analisi nelle
  pause. Scelta voci/ruoli conclusa; runtime ora con26nuoveclip Gemini (19A/7B), nessun fallback Qwen. Produzione massiva non autorizzata.
- Primo incremento autorizzato da Ale: audit dei 174 eventi e delle 798 frasi originali, matrice completa, motore osservativo e
  piccolo confronto vocale prima della produzione estesa. Non alterare fisica/AI/regole per attivare battute; niente API key o
  chiamate obbligatorie a servizi AI in partita, niente clonazione di telecronisti reali. La produzione audio massiva richiede
  approvazione di Ale. Resa premium non ancora certificata.
- **Pannello sempre visibile nelle Opzioni dalla v1.03**, senza parametri nell’URL. Le voci restano spente finché l’utente non le
  attiva; preferenze già salvate conservate. Volume/frequenza e diagnosi nel menu con `?debugTelecronaca=1`. Nessun motore,
  osservatore di partita, timer o download vocale prima dell’attivazione. I flag tecnici `?telecronaca=0` o `VITE_TELECRONACA=0`
  nascondono e disabilitano tutto anche con preferenza salvata vera; ogni0 prevale sugli1 storici. Timer separato250ms e tre segnali
  in sola lettura dopo passaggio/tiro/ricezione; getter puro `replay.osservaReplay()`.
  Le eccezioni degli osservatori non devono arrivare al gioco, nessun consumo di `rnd` o riordino del ciclo fisico.
- Originale v015 byte esatto (SHA256 `bdf4519542bde9bbb6a0d415e74db9323c7855a238e2d27728a66fcf3f7944f3`), 798 frasi;
  213 aggiunte curate (149 A/64 B), totale1.011 testi, non clip. Mapping18 supported / 79 derived / 61 instrumentation / 16 unavailable.
  Originali 73 allow / 666 guarded / 59 disabled; ontologia427+21=448 fatti. Fatti mancanti falsi, niente deduzione dalla frase; binding
  per ID distinguono tiratore/portiere/uscente/entrante. Identità nazionale+scheda.id, non corpo grafico riutilizzato nei cambi.
- A descrive; B risponde nella stessa catena durante pausa regolamentare/replay (70/30 morbido). Gol precede/interrompe analisi,
  niente voci sovrapposte, TTL prima dell’avvio, contesto superato può fermare una clip già iniziata. Cooldown frase120s/famiglia10s,
  coda24/storia256/debug128; silenzio dalla fine reale del file. Respinte/legni possono ancora diventare gol: attendere esito certo.
- Pacchetto v1.02:26enunciati interi (gol/parata/falli/espulsione semplice/rigore assegnato/timeout/replay/fine periodo e partita),
  530.776B MP3, durate1,128–2,472s (totale43,512s). Sidecar `frasi-audio-v102.json`, manifest `audio-v102.json`; solo ID/voce/testo
  esatti, guardie conservate. Base1.011testi intatta più14nuovi=1.025 distinti: non1.025clip. Le4clip e2demo Qwen v1.01 restano
  archivio, non runtime. Nessuna composizione di nomi/numeri; clip assente=>silenzio con diagnosi. Preload esplicito/cache massimo24MiB,
  unico WebAudio, volume voce separato; attenuare solo effetti decorativi, non fischio/bip. Il piccolo lotto26 usa825caratteri parlati;
  listino0,045USD/1000car, stima prudenziale0,35136USD contando7.808caratteri input, non fattura. Nessuna ulteriore TTS in partita.
  Importer locale `strumenti/importa-audio-telecronaca.mjs`: dry-run di base, `--importa` per file già disponibili, durate/hash/byte
  misurati, lotti immutabili e manifest atomico. Non genera voci né usa rete/chiavi. Nessun service worker/offline garantito al primo
  accesso dell’intero gioco. Pronunce, naturalezza su sessioni lunghe e iPhone fisico ancora da verificare.
- Prove `telecronaca-catalogo`, `telecronaca-dati`, `telecronaca-core`, `telecronaca-audio`, `telecronaca-importa`, `telecronaca-runtime`, `telecronaca-integrazione`; adapter
  incluso nelle verifiche. Rapporti e limiti: [indice](docs/telecronaca/README.md), [release](docs/versioni/v101-telecronaca-dinamica.md).

- CI della telecronaca: build esplicita prima di `telecronaca-integrazione -- --no-build`. Le prove precedenti del portiere
  usano il server dei sorgenti e non producono `dist`; il test rifiuta subito una build assente. Workflow corretto100passi;
  il primo giro locale99passi resta storico. Correzione solo di pipeline/test, senza cambi al gioco.

Nota v1.21: anche il gol riceve i fatti tecnici dello stesso rilascio; una presa del portiere avversario conserva lo snapshot coerente fino all'annuncio della parata, senza ereditare tiri dopo passaggi o rilasci diversi.
