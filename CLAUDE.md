# WATERPOLO 7 (pallanuoto-3d) — memoria del progetto

Gioco di pallanuoto 3D nel browser, «una sorta di FIFA per la pallanuoto», giocato soprattutto da iPhone in orizzontale con i
comandi touch (anche tastiera e controller). Proprietario: Ale, ex nuotatore agonista, non programmatore: spiega le scelte in
italiano semplice, senza gergo tecnico; risposte brevi con cosa è cambiato e cosa provare; chiedi conferma prima di cambiamenti
grossi di direzione. Gli screenshot e i video di Ale sono la verità.

Questa memoria contiene solo regole e decisioni **in vigore** (versione di lavoro: v1.11). Il resto è in `docs/`:
- `docs/storia.md`: tutta la storia versione per versione (fino alla v0.61 il testo originale della vecchia memoria, 213 KB);
- `docs/decisioni-superate.md`: com'era e cosa vale ora, per ogni decisione cambiata;
- `docs/versioni/`: il rapporto di ogni versione; `docs/riferimenti/`: tattica, tecnica, fisica, valutazioni, ecc.;
- `docs/README.md`: l'indice; `docs/PASSAGGIO-CLAUDE-CODE.md` e `docs/PASSAGGIO-CODEX.md`: consegne tra Claude Code e Codex.

## Come lavorare
- **Prima di ogni sviluppo**: Ale lavora anche con Codex. Scaricare `main` e i rami `codex/*`, leggere le PR aperte e il codice
  ATTUALE dei file coinvolti; se il codice non corrisponde a questa memoria, dirlo ad Ale. Non rompere il lavoro di Codex.
- **Versioni e PR**: ogni PR alza la versione di 0,01 (`npm version 1.N.0 --no-git-tag-version`: dalla v1.00 la v1.01 è `1.1.0`,
  la v1.10 è `1.10.0`, perché il numero non può cominciare con zero; `package.json` e lock sono l'unica fonte, il gioco la mostra in
  home e in pausa sempre con due cifre, «v1.01») e ha il titolo «v1.xx: …». Ogni PR: rapporto in `docs/versioni/`, una voce
  in cima a «Versioni dopo il riordino» in `docs/storia.md` (richiesta di Ale, cambiamenti, file, numeri misurati, decisioni
  superate, verifiche, non fatto) e aggiornamento qui delle sezioni toccate; ogni decisione cambiata va segnalata nella PR e in
  `docs/decisioni-superate.md`.
- **Prima della PR**: `npm run lint`, `npm run prove` (gli stessi passi della CI in locale), `npm run verifica` (sei partite con
  il caso bloccato e cinque immagini: guardare sempre i confronti in `tests/screenshot/confronto/`; le sei partite si possono eseguire una sola volta nella CI finale, usando `--partite=0` per il confronto locale; aggiornare i riferimenti con
  `npm run verifica:aggiorna -- --partite=0` solo dopo averli controllati) e `npm run aspetto`. Se gioco/gambe sono già PASS nella stessa build con `prove`, `aspetto -- --no-build --solo-foto` completa le sei viste senza duplicare la partita. Nella descrizione gli esiti veri.
- **Limiti iPhone vincolanti**: meno di 100 oggetti disegnati e meno di 150.000 triangoli per fotogramma, anche durante cambi e
  replay. Se una modifica li supera, chiedere ad Ale prima di tenerla. Da qui non si misurano gli FPS di un iPhone vero: conta il
  contatore di Ale (`?fps` o menu Opzioni).
- **Caso**: nel gioco solo `rnd` (`costanti.js`); nella grafica `rndGrafica`; mai `Math.random`.
- **Solo disegno**: i ritocchi visivi vanno nello strato visuale (`posturaVista`, `articolaVista`, `p.Jv` in `grafica/pose.js`);
  le giunture del gioco `p.J` decidono `p.ballW`, il punto da cui parte la palla di chi la tiene. Per dimostrare che la partita
  non cambia: `node tests/aspetto.mjs <cartella> --dist=<build di prima> --salva=prima.json`, poi
  `npm run aspetto -- <cartella> --confronta=prima.json`.
- **Numeri**: quelli del bilanciamento stanno in `src/taratura.js` con il valore reale accanto (`npm run taratura` stampa gioco
  contro realtà); quelli della palla in `src/fisica-palla/parametri.js` con la fonte. Effetti d'acqua solo da `evento(...)` in
  `grafica/acqua-eventi.js` (con i `LIMITI`); ogni materiale che va in acqua passa da `sottAcqua()`.
- **Misurare prima di correggere**: `npm run taratura` (8 partite ITA–HUN tre alla volta, gioco contro realtà; `--salva=` e
  `--confronta=` per il prima e dopo), `npm run bilancio` (`--partite=8 --squadre=ITA,HUN --paralleli=3`, anche `--dist=` e
  `--porta=` per girare in sottofondo), sonde in `strumenti/` (`sonda-tiri` anche per gesto, `sonda-tipi-passaggio`, `sonda-azioni`, `sonda-superiorita`, `sonda-entrate`, `sonda-scatti`,
  `misura-azione-v053`, `sonda-passaggi`, `sonda-ripartenza`, `foglio-tiro-v061`, `sonda-polsi` per i salti dell'avambraccio in partita,
  `sequenza-schiena` per beduina e sciarpa fotogramma per fotogramma, `sonda-naturalezza` per giri, sfarfallio e scatti del corpo
  disegnato in partita, `sequenza-naturalezza` per rivedere da vicino un momento della partita vera, prima e dopo). Tra due giri da 8 partite c'è qualche punto di variazione:
  per decidere su differenze di pochi punti servono 16 partite (`--partite=16`) o più campioni (le sonde, `--squadre=ESP,HUN`). Per i movimenti
  `npm run primi-piani` (primi piani e sequenze), `npm run gesti`, `npm run gesti-foglio` (otto gesti da tre lati in sei momenti,
  con misure di gomiti, mani, gambe e compenetrazioni) e i fogli in `strumenti/` (`finte-foglio`, `finte-stili-foglio` per gli stili di finta di Ale e il portiere che salta, `lotta-foglio`,
  `esultanze-foglio` per le sette esultanze: bacino, gambe, salti delle ossa, camera e mani che battono l'acqua).
- **Prove nel browser** (Playwright, Chromium senza scheda grafica): il `requestAnimationFrame` è finto, quindi ogni
  `waitForFunction` vuole `{timeout:60000,polling:100}`; con il tempo finto la cattura della pagina può bloccarsi: le foto si
  prendono dalla tela (`__ridisegna()` + `toDataURL`); un gol in una scena fa partire il replay che congela il gioco
  (`replay.interrompiReplay()`); per escludere i contrasti del computer azzerare `tackleCD` e `colpi`; se la difesa tocca palla
  l'espulso rientra subito dal pozzetto (9.3c): nelle scene con l'uomo in meno va tenuto fuori a ogni fotogramma; `cp -r dist
  cartella` su una cartella esistente copia dentro; un processo lanciato con `&` dentro un comando viene chiuso a fine comando
  (usare l'esecuzione in sottofondo dello strumento).
- **Video di Ale**: `ffprobe` per durata e risoluzione, `ffmpeg -vf "fps=4,crop=…,scale=…,tile=…"` in una cartella dello
  scratchpad, poi ingrandimenti a 8-15 fotogrammi al secondo dei momenti chiave; le registrazioni a 60 fps permettono di misurare
  tempi e velocità. YouTube da qui non si scarica: chiedere registrazioni dello schermo. WebFetch non raggiunge i siti delle
  regole, `curl` sì.
- **Ambiente**: npm funziona, cdnjs no; Blender si usa come modulo Python (`pip install bpy`) per i modelli
  (`strumenti/blender/`). Per le espressioni del viso Ale ha chiesto di non aggiungere né eseguire prove se non lo chiede lui (nella
  v1.04 l'ha chiesto per bocca e denti del pacchetto v12: prove del modello in `rig-mani-v073`, nessuna prova delle espressioni).

## Mappa del codice (`src/`)
- Partita e regole: `partita.js` (ciclo di gioco), `regole.js` (falli, espulsioni, rigori, possesso, `giveBall`), `stato.js`,
  `costanti.js`, `statistiche.js` (contatori ed esiti delle azioni), `gioco-fermo.js`, `pozzetto.js`, `panchina.js`.
- Numeri del bilanciamento: `taratura.js` (con i riferimenti reali; `ia.js`, `fisica.js`, `lotta.js`, `regole.js`, `tiri.js`,
  `partita.js`, `finte.js` e `panchina.js` li importano e li riesportano con lo stesso nome).
- Movimento e palla: `fisica.js` (nuoto, parata, muro, intercetto, presa, uscite), `palla.js` (Rapier), `fisica-palla/`; `contatto-portiere.js`/`parata-portiere.js`/`decisione-parata.js` e `deviazione-tiro.js`; `profili-traiettorie.js`.
- Computer: `ia.js` (attacco `aiCarrier`, posti, marcature, difese, ripartenza), `entrate.js`, `chiamate-attacco.js`, `difesa-cambi.js`, `lotta.js` (centroboa), `centroboa.js`,
  `tiri.js` (gesti, tiri, passaggi), `finte.js`, `muro.js`, `controfuga.js`, `uomo-in-piu.js` e `schemi.js`.
- Comandi: `input.js`, `controllo.js`. Interfaccia: `hud.js`, `cronaca.js`, `menu.js`, `panchinaVista.js`, `tattiche-*.js`,
  `uomo-editor.js`, `replay*.js`, `tornei.js`, `rigoriFinali.js`, `index.html`, `stile.css`.
- Grafica (`grafica/`): `scena.js`, `pose.js` (giunture e gesti), `corpo.js` (ossa del modello), `modello.js`, `espressioni.js`,
  `replay.js` e `replay-camera.js`, `esultanza-vista.js`, `corpo-hd.js` ed `esultanza-registrata.js`
  con `dati/esultanze-v12.js` (primo piano e sette esultanze registrate), `dintorni.js`, `sottacqua.js`,
  `acqua-eventi.js`, `arena.js`, `costumi.js`, `render.js`, `qualita.js`;
  `ambiente-animato.js`, `pubblico-3d.js`, `limiti-disegno.js`, `inquadratura-arbitro.js` e `arbitro.js` per gli asset di contorno forniti da Ale.
- Telecronaca dinamica (prova v1.01): `telecronaca/avvio.js`, `adapter.js`, `contesto.js`, `segnali.js`, `engine.js`,
  `regia.js`, `memoria.js`, `selettore.js`, `scheduler.js`, `audio.js`; catalogo derivato in `telecronaca/dati/`, originale intatto
  in `dati-sorgente/telecronaca/`, audit/mapping/architettura/backlog in `docs/telecronaca/`, clip locali in `public/audio/`.
- Dati: `dati/squadre.json`, `dati/rose-db.json` (da `npm run rose-db`), `dati/bandiere.js`.

## Decisioni in vigore
### Piattaforma, schermo, interfaccia
- Browser, grafica 3D solo Cartoon, avversario il computer, stile simulazione. Partita solo in orizzontale (in verticale «Ruota il
  dispositivo», gioco fermo); il menu si usa anche in verticale. Margini sicuri per notch e barre di Safari.
- Regia unica da ripresa TV (alta, di lato, verso la porta dove si gioca, più larga in ripartenza); ritmo unico (SPEED 1).
- HUD: tabellone in alto a sinistra con gli espulsi (nome e tempo) sotto; giocatore, schemi e cambi a destra; pannello del
  giocatore solo per 3 s dopo un cambio manuale e a inizio partita; CAMBI in basso al centro solo con un consiglio urgente o un
  cambio in corso (area di tocco 44 px); registro degli eventi dal menu di pausa; notifiche in stile telecronaca ai margini, mai al
  centro (`cronaca.js`); colori con significato fisso (oro = tu e azioni richieste, rosso = sanzioni e urgenza, ciano = servizio).
- Chiamate in parità: dopo5,5s dal possesso (compreso il viaggio), se la boa non è davvero servibile, scelte touch A/B/C/P in basso al centro (A/C/P normali, B con mano/abilità adeguate). Una scelta le nasconde; area44px, CAMBI rapido conservato; pausa nasconde le proposte. Il testo indica appoggio e avanzamento; i passaggi restano manuali.
- Energia del selezionato: «#N Cognome», barra e percentuale sempre visibili durante il gioco (v0.78, richiesta di Ale; riquadro su telefono 170 px, iPhone piccoli 152); posto/ruolo e statistiche restano temporanei. Vale in attacco e difesa, senza mostrare un pannello grande permanente.
- Replay del gol v1.00 (Ale: «prima farei l'esultanza e poi farei partire i replay con una regia accattivante»; «far vedere il gesto
  tecnico almeno tre volte da tre angolature diverse»; `TEMPI_REPLAY`, `RIPRESE_REPLAY`): 10,6 s, saltabili dall'esultanza in poi.
  Rete in diretta 0,6 s; esultanza dal vivo fino a 2,4 s (dentro i 2,6 s regolamentari del gol: il mondo continua) in primo piano a
  pelo d'acqua davanti al viso del marcatore, che esulta con una delle sette esultanze registrate (v1.04, sotto in Grafica; niente
  primo piano se è stato sostituito o a partita finita); replay a mondo fermo di
  7 s in tre riprese dello stesso gesto, ognuna dal rilascio alla rete: TV 2,8 s (orbita di circa 32° che scende), linea di tiro
  2,2 s (bassa dietro il tiratore, lontana dall'angolatura della TV), dalla porta 2,0 s (camera sempre sopra la vasca); lampo a ogni stacco,
  sigla con il logo prima e dopo il replay; poi 1,2 s di ripresa. Sovrimpressione GOL nell'esultanza, REPLAY con «2/3 · LINEA DI
  TIRO» e tacche nel replay. Risultato e premiazione aspettano diretta e replay. Prove `npm run replay` (i 18 casi passano a turno le sette esultanze) e `npm run replay-ui`. La
  camera misura il raggio grafico effettivo: palla almeno 4 px CSS in ogni ripresa, testa, mano e palla fuori dalle
  sovrimpressioni, viso dell'esultanza almeno 2× rispetto all'azione TV. La scala cartoon comune di palla e corpi viene dalle
  proporzioni, non dal test del replay; FOV conservato.
- Menu: home con logo C «Flusso», Partita veloce, Mondiali, Europei, Comandi, Informazioni; Squadre (formazione dei 7, strategie
  prepartita: sei preset e una personale, schemi dell'uomo in più) → Impostazioni (durata, difficoltà, arbitro) → Gioca.
### Telecronaca v1.05 — stato corrente
- Main finale93d3ef4/PR87 conservato integralmente; solo conflitto nella consegna risolto tenendo entrambe. Package1.5.0, audio lotto v104 immutato. Misure iniziali precedenti all’unione; suite/CI finali del codice combinato nellaPR88.
- [Rapporto](docs/versioni/v105-telecronaca-continua.md), [misure per fasi](docs/verifiche/v104/README.md). Base main dec2b41/PR86, package 1.4.0.
- 58 clip locali (45 Algieba A / 13 Orus B), 26 precedenti identiche più 32 nuove. 1.075.352 byte MP3; cache osservata 14.923.272 byte, tetto 24 MiB conservato. Nessuna AI in partita o audio massivo.
- Passaggi solo dopo presa, geometria e identità congelate; circolazione dopo due ricezioni nello stesso possesso. Tiri TTL 1,1 s, passaggi 1,6 s; sola analisi generale collegata al passaggio fino a 6,5 s.
- B può rispondere anche in una finestra live tranquilla verificata; tiro, pressione, fischio o gol la interrompono. Principi tecnici, niente tattiche/statistiche inventate. Replay e pausa conservati.
- Override runtime: frase A 45 s/B 90 s, famiglie passaggi 5 s/tiri 3 s/legni 4 s/analisi 15 s/default 10 s; frequenza Normale gap 750 ms, B 1.600 ms, massimo 22/min. Default del core conservati per gli altri cataloghi.
- Flusso CPU identico 120 s, uscita temporizzata sulle durate registrate: 5 → 23 chiamate, 7,871 → 27,648 s parlati; nessuna B nel campione. Integrazione reale: dialogo gol/replay e offline PASS, 14 corpi/417 RNG identici, 67 draw/148.999 triangoli; poll p95 0,8 ms, max 7,6 ms.
- Nuove prove `telecronaca-continuita` e `telecronaca-densita` in CI; esiti completi sull'ultimo SHA nella PR. Riferimenti screenshot e assert conservati; sei gare standard una volta in CI. Non certifica FPS iPhone fisico o naturalezza con ascolto lungo.
- Superate le limitazioni runtime v1.02-v1.03 sotto: 26 clip, cooldown unico 120 s, B soltanto in pausa. Originale v015, catalogo v101 e asset v102 intatti; nessuna modifica a gameplay, controlli o grafica. Voci, preferenze, flag0 e attivazione dalle Opzioni invariati.

### Audio e telecronaca dinamica v1.03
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

### Portiere e numeri v1.07 — integrazione con PR89 in verifica
- Integrazione: secondo clamp da nuoto soggetto allo stesso GIRO_TIRO6rad/s,40scene nuove PASS(max344°/s). Test attacco corretto nel setup: palla recuperata ricollocata insieme agli atleti, soglie invariate; PASS2,11m e15/123campioni vicini. Nessuna nuova modifica alle corsie AI.
- Base main43b7246/v1.06 (PR89 Claude), ramo codex/v107-gioco-tattico, package1.7.0. Mani/esultanze, Plask, giro del tiro, allontanamento, motivi e taratura arbitrale conservati. [Audit20spunti](docs/gameplay/spunti-telecronache-audit-v106.md), [rapporto e fasi](docs/versioni/v107-portiere-parita-integrazione.md).
- Percezione GK da due posizioni visibili, non crossZ/crossY o destinazioni già perturbate. Acquisizione assorbita nella reazione; occlusione numerica3D torso/testa, sagoma passiva sempre fisica. Deflessione/revisione/reset invalidano la lettura.
- Muro disponibile solo se fisicamente abilitato: esclusi/storditi non giustificano il palo lasciato dal portiere. Nessuna nuova soglia orientamento.
- Superiorità/inferiorità sullo scarto degli effettivi di movimento, parità piena distinta da5v5/4v4; riferimenti vivi/ctrl conservati, nessun sesto atleta duplicato. Preset memorizzato e nuovamente eseguibile al rientro nello stesso possesso. Statistiche e braccio coerenti; denominatore storico delle superiorità non ridefinito.
- Mirate Node PASS; mani12,4008→6,6247m/s nel raccordo fallito,810raccordi max6,6486; risposta netta0,1105s invariata nei9voli diagnostici. Sono misure della fase mirata, non dei test finali: campione8gare e suite/CI finali nellaPR.
- Storico PRE-unione PR89, base v1.05 e checkpoint Codex v1.06 (non il combinato): campione accoppiato8gare da480s/tempo per versione (semi4–11): gol19,3125→18,875, tiri44,375→45,625, conversione43,52→41,37%, espulsioni22,3125→24,125. Tutte16finite; non dichiarare equilibrio risolto, falli alti persistenti e aumento osservato. Browser4tiri/6scene PASS; suite/CI finali nellaPR.
- Non fatto: copione dedicato6v4, occlusione mesh/braccia/FOV, nuove3fatiche o rating specialistici, altri interventi dell'audit. Arte/Plask/viso/esultanze/telecronaca/camera/controlli invariati; non proclamare completati tutti20punti.

### Icona app v1.10 — illustrazione scelta da Ale

- Base main e9458b0/PR92, package1.10.0. Nuova icona con pallanuotista, impugnatura corretta sulla foto di Ale e titolo WATERPOLO7, dall'ultima proposta scelta per l'integrazione. Sorgente PNG conservata in dati-sorgente/icone; nessuna nuova generazione. [Rapporto](docs/versioni/v110-icona-app.md).
- Favicon32, Apple180, PWA192/512 e Android adattiva512 in public/pwa/waterpolo7-*.png; vecchi PNG rimossi, generatore Playwright aggiornato senza nuove dipendenze. Artwork intero ridotto nell'adattiva per conservare volto, palla e titolo nella zona sicura. Totale pubblicato886.358byte, sorgente1.961.929byte esclusa dalla build.
- Cambiano gli URL delle icone; id/start_url/scope del manifest invariati. Nessun reload o intervento sui salvataggi. L'icona delle installazioni esistenti dipende dalla cache e dai tempi del sistema: non promettere aggiornamento immediato e non consigliare di disinstallare alla cieca.
- Lint/build/installazione locali PASS, Chrome installabilityErrors=[] su root e Pages, zona sicura e opacità PASS; favicon32 presente nella build, normali192 e adattiva512 ispezionate. Nessuna modifica runtime3D: i conteggi della partita non sono rimisurati da un'icona. Suite finale nella CI della PR; installazione fisica non certificata.

### Installazione app v1.08 — Android e iPhone

- Base mainbe8ba35/PR90, package1.8.0. Manifest relativo a GitHub Pages con id/scope/start_url stabili, display standalone, landscape. Le icone iniziali derivate dall'SVG sono sostituite dalla v1.10 sopra. [Rapporto](docs/versioni/v108-installazione-pwa.md).
- Informazioni: istruzioni Chrome/Android e Safari/iPhone, pulsante soltanto con prompt disponibile e tocco dell'utente; installazione accettata distinta da completata. Nessun nuovo controllo sul campo, nessun service worker/cache/offline o reload automatico. Connessione necessaria; normali cacheHTTP, niente garanzia di aggiornamento istantaneo.
- Margine inferiore speciale solo per navigator.standalone iOS, Android mantiene safe area. Storage non modificato; iPhone può separare app e Safari. Non promettere migrazione salvataggi o fullscreen in una scheda normale.
- Mirate locali/lint/build PASS: CDP installabilityErrors=[] su root e /pallanuoto-3d/, icone/zona sicura, prompt simulato e safe area. Informazioni844×390/390×844 ispezionata. Test installazione in CI; installazione fisica Android/iPhone ancora da provare dopo pubblicazione. Esiti finali dell'ultimo SHA nella PR. Gioco/IA/asset3D invariati.

### Comandi
- Touch: levetta a sinistra; TIRO toccato e rilasciato = tiro rapido di polso, meno potente (v1.11, `CARICHE`: braccio carico 0,15 s dopo la pressione, almeno 0,04 s dopo il rilascio; il tocco non finta); tenuto = preparazione e finte continue, potenza massima in0,9s, tiro al rilascio anche durante la propria finta. Nessun tiro automatico normale e nessun minigioco di precisione. L’anello del selezionato diventa oro chiaro e il tasto indica PRONTO; nessuna barra sopra l’atleta o barra di potenza. Mira, stanchezza, pressione e abilità restano determinanti.
- PASSA; con la palla agli avversari lo stesso tasto diventa CONTRASTA (v0.78: scritta, icona a mano, rosa, «3° = fallo»): 1-2 tocchi in 1,5 s disturbano, il terzo ravvicinato è fallo. Tasti colorati per funzione su bordo e icona (TIRO arancione, PASSA blu, CONTRASTA rosa, PALOMB. viola, SPRINT verde, CAMBIA bianco), lontani da oro/rosso/ciano; premuto e azioni richieste restano oro; prova `npm run comandi-interfaccia`. SPRINT a tocchi, CAMBIA al più vicino alla palla. TIRO e SPRINT a 26 px l'uno dall'altro (v1.10, Ale: «a volte mi capita di sfiorare il tasto tiro quando voglio scattare»; prima 8 px), zone di tocco separate. TAGLIO tolto dal touch su richiesta di Ale; chiamate A/B/C conservate. T.O. e pausa conservati. TIRO durante un passaggio in arrivo conserva il tiro al volo; alla boa spalle alla porta sceglie beduina/sciarpa dalla situazione. Procedura dei rigori conservata.
- PASSA v0.96: un solo tocco negli ultimi 0,2 s di un passaggio realmente diretto al controllato può essere conservato fino alla presa fisica. La direzione scelta resta valida; un nuovo comando può sostituirla. Palla mancata, possesso o atleta diversi, pausa/reset degli input e altri comandi annullano l'intenzione. Nessun passaggio prima della presa, ripetizione tenendo il tasto o secondo pulsante; regole di tiro al volo e autobattuta conservate.
- Tiri speciali v0.94: TIRO breve in una vera controfuga in avanzamento sceglie colonnello con energia≥0,6 o schizzo con energia≥0,35 e Precisione≥70, prima dell’automatismo palombella. L’occasione è fotografata al press e rivalidata al rilascio (possesso, difensori, direzione, energia): la verticalizzazione durante il tocco non la cancella da sola. TIRO tenuto resta potente e teso con finte; alla boa spalle alla porta beduina/sciarpa. PALOMB. è una scelta esplicita quando il portiere è fuori: il tasto resta tappabile anche attraversando i6m, può chiudere una propria finta ed è nascosto durante passaggi/tiri impegnati. Fuori6m resta la finestra1,2s/pausa2s, entro10m/0,6rad/libero1,6m; dentro6m disponibile finché l’occasione è lecita. Nessun secondo overlay touch. Dopo autobattuta sono vietati tutti i tiri diretti, anche speciali, fino al tocco di un compagno. La palombella conserva traiettoria/errore reali; nessun gol garantito.
- Tastiera: frecce; Spazio/K stessa tenuta-finte-rilascio (K anche al volo in arrivo, Spazio tenuto prima della presa non tira da solo); D passaggio al rilascio/contrasto; L palombella (solo quando compare); S sprint a tocchi (v1.11, confermato da Ale: con Shift cinque tocchi di fila aprono i «tasti permanenti» del sistema; il resto della tastiera nella v1.15); C cambia; F comando avanzato taglio/girata/raddoppio conservato; Q/W/E o1/2/3 schemi A/B/C, R/5 blocco e uscita,4 boa, T time-out,B cambio consigliato,P/Esc pausa. Controller con la stessa logica; Opzioni → **Prova dei tasti** (v1.11, `prova-tasti.js`) mostra in diretta tasti, grilletti e levette di ogni controller con il nome standard e il comando attuale, e intanto il controller non comanda il gioco (per sapere quali tasti del Backbone arrivano al gioco; comandi del gamepad nella v1.15). Annullamenti per pausa/blur/touchcancel/perdita possesso o controllo; un tasto fisicamente ancora premuto dopo reset deve prima essere rilasciato.
### Nuoto e corpo (indicazioni di Ale, ex nuotatore)
- Tiro standard caricato/torsione v0.74: pose Plask di Ale trasferite sull’intera catena di52ossa, modello/rig/pesi invariati. Tutti gli altri gesti restano procedurali. Stile libero a testa alta, mai rana o stella; chi
  porta palla la spinge davanti alla testa. Da fermi acqua alle spalle, corpo comunque inclinato (bacino e gambe indietro, di più
  per chi marca; dritto a gioco fermo); in nuotata corpo orizzontale appena sotto la superficie con onda «a serpente».
- Alzata in 0,25 s, distensione poco di più, transizioni sempre continue; controllo preciso con una piccola inerzia; il corpo si
  piega nelle curve (testa e spalle guidano, bacino e gambe seguono); bicicletta da fermi; braccia morbide, mai «a cavalletta».
- Corpi e palla non si compenetrano; gambe mai fuori dall'acqua (bacino disegnato al massimo 22 cm sotto il pelo, 16 nel tiro da
  fuori). Stanchezza al massimo −18% di velocità, con la palla −7%; il pressing stanca 0,008 al secondo (`PRESSING_CONSUMO`).
- Dorso di attesa v1.09 (consegna di Codex, «raccordi nuoto/verticale»; `DORSO_VISTA`, `dorsoVista` in `grafica/pose.js`, solo
  disegno): il dorso disegnato esce in 0,3 s anche quando il gioco lo spegne in un fotogramma (presa, partenza a nuoto, avversario
  che riceve vicino) ed entra al massimo in 0,25 s; con un passaggio in arrivo si scioglie mentre la mano va incontro alla palla.
  `computePose` (regione POSE, impronta controllata da `gesti-fluidi` e `tiro-visuale`) resta intatta: i ritocchi stanno fuori.
### Gesti: tiro, passaggio, finta, portiere
- Boa v0.94: tipo di tiro e postura leggono il medesimo marcatore assegnato, anche con un secondo difensore più vicino. Di spalle resta beduina/sciarpa; la girata valuta entrambi gli archi fisici e apre solo dopo spostamento e vantaggio reale, si interrompe su un corpo nel percorso. Una girata riuscita continua nello stesso verso, senza il segno arbitrario del mezzo giro. Nessuna modifica a GLB/rig/pose artistiche; il torace del gesto resta naturalmente ruotato rispetto al fronte fisico.
- Tiro (tesi Patumi): 20-25 m/s al rilascio, frusta 166-189 ms, gomito 147-157°, il classico è il più preciso; nel tiro da fuori
  il corpo esce quasi fino ai fianchi (solo disegno). Palla tenuta alta, mano dietro la palla, gomito in fuori; rilascio come
  accompagnamento; con un avversario vicino si protegge la palla girando busto e testa; il centroboa marcato tiene la palla in acqua
  finché non fa un gesto. Mancini con i gesti allo specchio.
- Centroboa con la palla (v0.81, Ale: «poche beduine»; `CENTRO_PALLA`): con il marcatore dietro o al fianco entro 1,8 m (la lotta)
  resta di spalle alla porta, anche quello del computer mentre scivola, e il suo tiro è una beduina o una sciarpa; si gira con la
  girata, nuotando o se il marcatore è davanti (anticipo) o lontano. Vale per le due squadre.
- Due modi di passare (v0.79, Ale; `tipoPassaggio`, `PASSAGGI`): morbido sull'acqua 0,3 m davanti al compagno (6,5-9 m/s, errore
  ×0,6) nella circolazione tranquilla con la linea libera; alto e teso alla mano (11-15,5 m/s) con l'uomo in più, negli ultimi 8 s,
  oltre 8 m, cambiando lato, in transizione, con un avversario vicino alla linea e al compagno libero in posizione di tiro. Presa alla mano (0,55 m, portiere 0,9 m); errore
  verosimile, mai grossi sbagli su passaggi semplici; al centroboa marcato la palla arriva morbida in acqua davanti a lui, a quello
  libero in mano; mai al proprio portiere in attacco. PASSA con la levetta va al compagno puntato sullo schermo (`humanPassTarget` con camera, `MIRA_PASSAGGIO`; niente precedenza
  fissa al centroboa). La prospettiva vale anche per l’indicatore; nel solo cono ambiguo10° si preferisce un compagno almeno2m e1,5volte più vicino; con la levetta ancora nella direzione di mira chi riceve va incontro alla palla. Prova `npm run passaggi`. Nel passaggio di lato
  busto e testa girano verso il compagno e la mano non passa davanti al viso; chi riceve guarda la palla (solo disegno).
- Raccordi visuali v0.70 (`grafica/gesto-vista.js`): carica già raggiunta conservata, ingresso/uscita dalla posa precedente, curva continua al rilascio e filtro graduale. Stato solo visuale per atleta; giunture fisiche, punto/tempi del lancio e carica0,9s conservati. Nessuna nuova geometria.
  v0.90 (video di Ale: «quel movimento molto veloce che sembra quasi uno spasmo; o va rallentato o va tolto»; solo disegno): il raccordo
  dura quanto serve a non superare 3 unità del corpo al secondo con la giuntura che si sposta di più, fino a 0,4 s (`RACCORDO_VISTA`;
  prima sempre 0,08 s), l'ingresso in un gesto resta dentro la carica (non smorza accenno né frusta); alla presa il corpo raccorda la posa invece di
  azzerarla; un passaggio che arriva basso a chi è dritto lo raccoglie la mano dall'acqua (`PRESA_ACQUA`, 0,32 s) invece della palla
  che vola da sola nella mano alta.
- Chi nuota con la palla davanti alla testa, prima di tirare, passare o fintare la pesca dall'acqua e la porta di lato all'altezza
  della spalla (solo disegno, dentro i tempi del gesto). v1.09 (`PESCA`, `DAVANTI_VISTA`): la palla lascia l'acqua da quando la mano
  arriva sopra fino alla fine della pesca, la pesca parte da dove la palla è disegnata, il passaggio della palla dalla testa alla
  mano (e ritorno, gesto interrotto) dura 0,15 s e conta solo la pesca disegnata nel fotogramma (quella di un gesto interrotto non
  tiene la palla nella mano). Prova `npm run naturalezza`.
- Busto protetto → gesto v1.09 (`residuoProtezioneVista`, `PROTEZIONE_TIRO`, solo disegno): la rotazione della palla protetta
  davvero disegnata si scioglie fino al rilascio (fine della carica più un quarto della frusta; mezzo secondo nella carica di TIRO
  tenuto), per tutto il gesto; nel tiro Plask diretto le spalle vanno dalla posa protetta alla registrata entro il rilascio (intero
  da 0,35 rad di protezione). Le cariche del gioco (passaggio dal nuoto 0,18 s, con la palla protetta 0,08 s) restano quelle.
- Ricezione v0.96: il piccolo cedimento della mano dopo la presa viene applicato dopo la posa di palla protetta, così non è più sovrascritto dalla mano in attesa. Durata 0,18 s e peso 0,35 (`RICEZIONE_VISTA`); pesca e nuovi gesti prevalgono. Solo disegno: J, ballW, presa fisica e traiettoria conservati.
- Avvio finta v0.77: tenuta umana dalla posa realmente in acqua alla posa caricata Plask in 0,70 s, con rotazioni locali e prima finta sovrapposta. Bacino v0.90 (Ale: «avvitamento veloce e innaturale»; `PLASK_ANCHE`, solo disegno): nella posa Plask (tenuta, finte, tiro) il bacino tiene il 30% della sua rotazione attorno alla verticale e la schiena resta dov'era: anche 56° → 18° (fino a 42°/s), spalle 32° invariate; prova `npm run ritocchi`. Non comprimere l’intero prefisso registrato in 0,5 s. Originale/dati Plask integri, parte di rilascio conservata; tiri diretti/CPU sul percorso precedente. Cache invalidata con identità/tempo; annullamento dall’ultima posa. Solo disegno, controlli e tempi fisici invariati.
- Finte v0.76: almeno 0,16 s preparazione + 0,18 s accenno + 0,36 s recupero, ripetizione dopo il recupero. Durante la tenuta la base Plask resta continua, braccio additivo e torace limitato a 0,10 rad; niente spegnimento/riaccensione di tutto il corpo. Dita solidali alla mano. Massimo 0,9 s e rilascio durante finta/recupero conservati; sei stili personali (larga, a raffica, di polso, mezza, di bomba, di spalla) con un piccolo vantaggio sul
  seguito tipico; la finta di lato sposta difensore e portiere.
- Dopo la finta v0.90 (video di Ale; `FINTA_RITMO.scivolo`, `aiCarrier`): durante la finta e finché non parte il gesto dopo
  (`p.fintaPronto`) il computer con la palla resta dritto e si sposta al massimo di 1,2 m alla volta con la bicicletta; prima si
  distendeva subito a nuotare verso il suo posto con il braccio carico.
- Finte v0.85 (Ale: «vicino alla porta troppo veloci, vanno rallentate»; «avanti e indietro ma, più frequentemente, da destra verso
  sinistra; stretti e veloci o più ampi e lenti; braccio teso o piegato»): dopo ogni finta il gesto successivo (finta, tiro o passaggio)
  parte a braccio tornato carico più 0,2 s (`FINTA_RITMO`, video di Varga), per il computer e per la tenuta di TIRO; il rilascio di
  TIRO tira sempre subito. Verso, larghezza e braccio dal marchio di fabbrica del giocatore (v0.87, sotto); con la levetta il palo lo
  sceglie il giocatore. Larghezza (`FINTA_AMPIEZZA`) più stretta davanti alla porta: la stretta ha i tempi minimi della v0.76, l'ampia è
  più lenta in andata e ritorno (`a.recupero`). Braccio teso o piegato solo nel disegno (`FINTA_FORMA`). Prova `npm run finte`, sonda
  `npm run sonda-finte`, foglio `npm run finte-forme`; nelle prove e negli strumenti `window.__formaFinta` fissa larghezza, braccio e
  lato (0 avanti e indietro, 1 attraverso il corpo, −1 verso l'esterno).
- Finte v0.87 (Ale: «se la palla sta dietro la testa il palmo deve essere rivolto verso l'alto, come un vassoio; se la finta supera la
  testa e va in avanti si ruota il polso e il palmo va verso il basso con la palla attaccata»; «da destra verso sinistra e da sinistra
  verso destra, oppure avanti e indietro, per tutte le finte; sotto porta un po' più veloci»; «la finta è quasi un marchio di fabbrica
  dei giocatori»). MANO (solo disegno, `grafica/mano-finta.js`, `MANO_FINTA`): il palmo segue la mano rispetto alla testa, al cielo
  dietro, in avanti sopra (la palla tenuta della v0.55 resta com'era), in giù davanti con la palla attaccata sotto; vale per la finta
  del computer, per la palla tenuta e per la tenuta di TIRO e la carica del tiro (la posa Plask si corregge di 0,8 verso questo palmo).
  La palla disegnata sta sempre sul palmo. La finta del computer va avanti e torna alla carica, dove il braccio resta fino al gesto dopo
  (`p.fintaPronto`); la finta ampia della tenuta arriva al gesto intero del disegno (braccio 0,8 + 0,2 × larghezza). MARCHIO DI
  FABBRICA (`firmaFinta`, `versoFinta`, `FINTA_FIRMA`): dal suo id ogni giocatore ha un verso preferito (da destra verso sinistra 50
  giocatori su 100, avanti e indietro 30, da sinistra verso destra 20; ogni finta nel suo verso 70 volte su 100), la sua larghezza
  (stile ± 0,25; a ogni finta ± 0,1) e il suo braccio (85 volte su 100). Stile e marchio non dipendono dal numero di calottina. La
  scheda del giocatore mostra «Finta larga · da destra a sinistra · braccio teso». Prova `npm run finte-mano`, foglio `npm run
  finte-mano-foglio`.
- Finte v1.11 (Ale: «lo puoi anche far fintare nel mentre che gestisce la direzione della palla»; «chi finta in modo lento e con
  movimenti larghi [...] chi finta solo di polso con il braccio teso»; `FINTA_CARICA`, `FINTA_DIETRO`, `CARICHE` in `taratura.js`).
  FINTA NELLA CARICA (`fintaNellaCarica` in `ia.js`, `a.poi` in `updateActs`): il computer che ha deciso di tirare dal perimetro con
  tempo (fine azione con almeno 3 s, pazienza, libero, superiorità, nessuno davanti; dopo un passaggio che lo libera a metà quota), entro
  9 m, senza avversari di movimento entro 1,5 m, alla prima finta del possesso, già girato verso la porta (1,2 rad) e mai di spalle, finta
  nel suo stile (dietro la testa 85 volte su 100, mezza 55, larga, a raffica e mista 50, di polso e solo polso 40, di bomba 35, di spalla
  25) e il tiro del suo seguito parte da solo a metà del ritorno del braccio (carica almeno 0,1 s), senza una nuova decisione; viene prima
  della finta separata della v0.55, che resta (regola v0.85). Sirena (meno di 2,5 s), al volo, occasioni, entrate e centro: tiro subito.
  Giro al massimo 6 rad/s. In partita prima di questa regola 1 tiro su 164; misure nel rapporto v1.11.
  STILI di Ale (`finte.js`): larga sempre da sinistra a destra (verso l'esterno per il destro) a braccio teso; a raffica stretta,
  veloce e a braccio piegato (90 giocatori su 100); mista che alterna larga tesa e stretta piegata; dietro la testa (avanti e
  indietro, palla quasi ferma 0,14 s: il portiere abbocca una volta e mezza più spesso, salta fino a 22 cm nel disegno e ricade in
  0,6 s, per 0,9 s para 0,4 in meno); solo polso (braccio teso, palmo dal cielo in giù). Negli stili di Ale il braccio del marchio
  vale in ogni finta (`braccioFisso`). Nove stili nelle 24 rose, dal 7 al 14% dei giocatori. CARICHE da dritti: passaggio del
  computer 0,15 s (dal nuoto 0,25), del giocatore 0,15 s, tiro di polso 0,15 s (prima 0,08, 0,18, 0,05 e 0,04). Il tocco di TIRO del
  giocatore non finta (confermato da Ale l'8/12). Prova `npm run finte-carica`, foglio `npm run finte-stili`. Ale (8/12): «secondo me il tiro fintato è più frequente, a volte capita che si finta e poi si passa la palla anziché tirare ma non saprei come gestirla»: finta nella carica più frequente, da fare.
- Portiere: segue il passaggio, para in base a posizione, Riflessi, stanchezza, sorpresa e muro; para meno dopo un cambio di lato,
  in superiorità, dopo una finta o su tiri vicini; mentre l'avversario carica sale a braccia larghe (solo disegno). Uscita v0.88
  (`USCITA_PORTIERE`, `liberoVersoPorta`): quando chi porta palla è libero verso la porta entro 9 m (nessun difensore di movimento alla
  sua altezza o più avanti entro 2 m dalla linea palla-porta; chi insegue da dietro non conta: controfuga, entrata, difensore battuto)
  esce dai pali verso la palla di 1 m più 1,4 m × Uscita (la statistica, da 40 a 99), mai a meno di 1,6 m da chi porta palla; così
  lascia lo spazio alla palombella (circa 12 uscite a partita). Prima stava sempre a 0,7 m dalla linea.
- Portiere v0.71: il sorteggio decide il tentativo, non una presa senza contatto. Sagoma numerica condivisa con il disegno, sweep3D e reazione/velocità delle mani limitate; corpo/testa respingono, le prese ravvicinate richiedono la mano e sono rare. Stesse regole per le due squadre. Proporzioni v0.72: campo25×20m, porta3×0,90m e palla22,12cm nello stesso mondo. Scala delle giuntureVIS1,45→1,10: modello base2,547→1,932m in bind, profili individuali conservati. Sagoma/mani del portiere, palla sul palmo, ombra e contatto acqua seguono il corpo. Il punto fisico di lancio segue necessariamente la nuova altezza; tempi e velocità del tiro conservati.
- Traiettorie v0.71: palombella più tesa (CPU dopo una finta, nessun nuovo obbligo umano); forte alto verso le quadrelle con rotazione da tiro, mirino nominale coerente e suono sordo solo su urto reale palo/traversa. Rimbalzo mirato prima del portiere dalla fisica dell’acqua, solo con distanza/spazio adatti. Parametri in `TRAIETTORIE_TIRO`. Il corpo del portiere segue la stessa lettura delle mani, anche sui tiri deviati ancora in arrivo; aspetta la propria reazione e non anticipa il lato vero. Fattore rigore0,41→0,7 per la sola lettura, non per assegnare una parata:188/240gol nel controllo,78,3%; coefficienti globali di precisione/potenza conservati.
- Tiro classico v0.72: gambe asimmetriche con perno controlaterale e dominante arretrata, anche che anticipano il braccio, core e mano libera (spazzata→trazione), gomito alto. Solo disegno su ossa esistenti; posa fisica, polso/frusta e tempi conservati. Fonte Solum2008 nel rapporto; non è un riferimento regolamentare.
- Tiro Plask v0.74: `grafica/tiro-plask-vista` applica solo disegno dopo `muoviCorpo`/mani; piedi/punte e dita inclusi, assi calibrati, mancino speculare senza scala negativa. Originale6,917s integro nel ramo di consegna; i dati comprendono tutta la sequenza1/60–6,917s, esclusa solo la Tpose artificiale a0;415pose/52ossa. Dalla v0.77 nella tenuta umana si raccorda la posa in acqua alla carica senza attraversare accelerato il prefisso; parte registrata di rilascio conservata, percorso CPU/diretto precedente invariato. Solo tre ossa del braccio raccordate5,9–6,1s dove la mano esce dal video; rilascio originale non misurabile. Tempi fisici e carica0,9s conservati. Esultanza: palmo davanti e polso quasi neutro, nessun cambio al modello (fino alla v1.02; dalla v1.04 palmo e polso delle clip registrate, prova `esultanza-mano`). Volto rimandato da Ale fino alla v1.04 (viso del pacchetto v12). Dettagli nel rapporto v0.74. Dalla v0.87 nella tenuta e nella carica il palmo della posa si corregge verso la regola della mano (finte v0.87).
- Beduina e sciarpa v0.99 (Ale: «totalmente scoordinati e innaturali; il braccio, il polso e la mano si muovono in modo innaturale»;
  `grafica/schiena-vista.js`, `SCHIENA_VISTA`, solo disegno): linea del tempo propria dalla presa al rilascio e alla chiusura, pose nel
  sistema del busto (il busto guida), palmo dalla rotazione naturale dell'avambraccio attorno al gomito (`palmoDaGomito`, mai
  direzioni fisse). Beduina: palla presa davanti, portata di lato a gomito alto, arco dal basso verso l'alto e rilascio sopra la
  spalla (rotazione esterna di busto e spalla); sciarpa: braccio lungo a destra, spazzata davanti lontana dal viso, rotazione
  interna del busto, braccio che avvolge la testa; rilascio disegnato 10 cm più in là del punto del gioco (`raccordoVista` esistente)
  e testa girata dall'altra parte. Dopo TIRO tenuto la frusta parte dalla posa caricata. `THROW`, `p.ballW` e tempi invariati.
- Avambracci v0.99 (`corpo.js`, `ROT_VEL`, tutte le braccia): oltre ±120° l'avambraccio resta dalla parte da cui arriva e non gira
  più di 30 rad/s; mai più salti da un estremo all'altro (prima 722 in 25 s di partita, quasi tutti nella remata senza palla).
### Attacco del computer
- Giro prima del tiro v1.06 (Ale: «il giocatore che tira vicino alla porta ha ancora quel movimento di rotazione prima di tirare e
  questa cosa non va bene»; `GIRO_TIRO`, `GIRO_BACINO_VISTA`): il tiro diretto (computer, al volo, rigore del computer) parte dalla posa
  caricata come la tenuta di TIRO, senza ripercorrere nella carica il prefisso registrato; la posa registrata entra in tutta la carica
  (0,10-0,30 s). Palla protetta e busto del rigore: bacino e gambe seguono il 40% del giro delle spalle, con lo stesso segno. Nel tiro
  (gesto o carica di TIRO) il corpo si gira al massimo a 6 rad/s e la carica dura quanto serve al giro oltre 0,5 rad (mezzo giro circa
  0,44 s); passaggi, finte, beduina e sciarpa come prima. Prova `npm run rotazione-tiro`, sonda `strumenti/sonda-rotazione-tiro.mjs`.
- v0.94 (Ale: ritorni1–2/3–4 senza sbocco, sovrapposizioni negli schemi, finali senza urgenza): memoria dei lanci reali nella stessa azione, penalità dei ritorni senza progresso; scarico sotto pressione, compagno avanzato e occasione vera conservati. La penalità non cambia la scelta umana assistita né la superiorità. Le scelte CPU escludono linee chiuse/rischio≥0,3; `aiPass` rivaluta anche al rilascio, prima di servire chi nel frattempo è partito in taglio, è coperto o è stato sostituito. `doPass` umano resta intenzionale, anche rischioso.
- Blocchi v0.94: punto fermo, passaggio laterale del tagliante e uscita distinta del bloccante; uscita mantenuta dopo la ricezione del compagno. Nessuno stun assegnato al difensore. Contatto con distanza/separazione fisiche e `contactT`, fallo solo con avanzamento addosso; la difesa può aggirare/consegnare. Coperture e fallback dai posti occupati. Boa e ala liberano corridoi distinti, A/B/C leggono lo sbocco anche dopo scarico. Non garantire ricezioni/tiri/gol.
- Tempo v0.94: minimo fra possesso e periodo, anche prima di avviare/attendere schemi o finte. Un ultimo servizio deve lasciare tempo per volo reale (morbido alla boa marcata conservato), presa e tiro. Nel quarto periodo, entro120s e scarto massimo2, pari cerca prima un’occasione; sotto1/2 distribuisce il tempo fra i gol ancora necessari e i possessi avversari. Budget fissato al recupero, non consumato due volte; chi è avanti gestisce il tempo. Nessun aumento a velocità/potenza/mira. Timeout negli ultimi120s con scarto±2 per preparare il viaggio, anche dal portiere; uno per possesso e ultimo conservato per60s salvo recupero di2reti. La squadra umana conserva la scelta manuale. In difesa pari/sotto aumenta l’iniziativa del solo marcatore già a contatto, senza avvicinare tutti alla palla né aumentare falli da dietro/palla alta. Rischi regolamentari reali, 7contro6 conservato.
- Circolazione: palla in mano 0,4-0,7 s sul perimetro (`CIRCOLAZIONE`); costruzione di 18 s prima di cercare il tiro da libero,
  anche nella ripartenza alla pari (il tiro subito dopo la ricezione è sicuro solo nella controfuga con l'uomo in più); palla al
  centroboa nei duelli marginali dopo la costruzione (vantaggio che cresce dai 3 ai 9 s, `CENTRO_ATTESA`, più un vantaggio per l'ingresso classico con il marcatore dietro o al fianco, v0.81); una boa chiaramente libera con corridoio sicuro può essere servita subito (`SERVIZIO_BOA`); tiro subito dopo una ricezione libera
  deciso una volta (circa 1 su 3 in parità); le occasioni chiare (ricezione entro 5 m, di fronte alla porta, nessuno entro 2 m, linea
  libera) si tirano sempre, a qualunque secondo, anche in superiorità (v0.81, Ale; `OCCASIONE_CHIARA`); pazienza fino a fine azione
  (tiro di fine azione negli ultimi 4,5 s, `FINE_AZIONE`).
- Occasioni e uomo libero v0.91 (Ale: «palesi occasioni da gol e passano la palla a un compagno e ricominciano l'azione»; «passano la
  palla dall'altra rispetto all'uomo libero»; `OCCASIONE_PALESE`): libero entro 5 m (apertura 0,7, nessun difensore entro 2,2 m,
  traiettoria libera, portiere avversario non entro 1,6 m) tira dopo 0,15 s in qualunque momento, non con l'uomo in più (lì il tiro lo
  prepara lo schema); il compagno così
  libero è la prima scelta del passaggio; libero tra 5 e 6,5 m (apertura 0,55, 2 m) non passa indietro né scarica per far partire uno
  schema: passaggio solo a un compagno più avanti e libero, altrimenti finta e tiro. Un «libero» a 6,5 m tirato subito prendeva anche i
  tiri dal perimetro contro la zona (29 in gol su 100, tiri da 41 a 50 a squadra): scartato. Prova `npm run attacco`.
- Controfuga con più attaccanti che difensori vicino alla porta v0.91 (`VANTAGGIO`, `vantaggioAttacco`): nei primi 10 s si punta la porta
  fino a 4,6 m, senza difensori davanti si tira lì (prima se un difensore raggiunge da dietro), la palla va solo avanti al compagno libero
  più vicino alla porta quando il difensore viene addosso; niente costruzione dei 18 s. Lancio lungo (seconda apertura del manuale FIN,
  `TRANSIZIONE.lungo`): portiere e chi porta palla in controfuga lanciano al compagno almeno 6 m più avanti, senza difensori davanti e
  libero di 2,5 m, entro 17 m. v1.11 (prova `npm run attacco`): senza nessuno davanti la scelta generica del tiro (e la sua finta) non
  parte prima di 4,6 m, nel 1 contro 0 della controfuga prima di 5,4 m (`VANTAGGIO.unoZero`), salvo un difensore che raggiunge da
  dietro entro 1,6 m; prima poteva partire per caso da 6-8 m.
- Centroboa del computer nella lotta (v0.81, `CENTRO_PALLA`): ogni 0,45-0,85 s, dopo 0,4 s beduina o sciarpa (30%), dopo 0,6 s
  girata (15%), dopo 1,8 s scarico; girato verso la porta con il marcatore ancora nella lotta aspetta 0,45 s prima di tirare (se il
  marcatore rientra si torna alla lotta); girato e libero tira subito (decisione v0.69 conservata).
- Chiamate manuali v0.94: A3→2→5, B3→4→1 (mano/abilità adeguate), C2al palo, P blocco e uscita, una per possesso. P prepara prima il bloccante (entro3,2s e6m), l’entrante aspetta e parte soltanto all’arrivo; poi tagliante e uscita sono due sbocchi distinti. La CPU usa P anche dal lato non adatto a iniziare A/C o dopo un primo taglio coperto, senza ripetere P o superare2tentativi; il secondo schema dovuto non viene respinto dalla vecchia pausa12s al rilascio. Il taglio parte al rilascio reale dell’appoggio; perdita/espulsione/scadenza annullano. Nessun cambio dello schema persistente o controllo forzato. PASSA neutro cerca appoggio chiamato, tagliante pronto, poi scelta assistita; una direzione manuale conserva la precedenza. Portiere, aiuti, linea2m e rischio reale restano nel servizio alla boa.
- La squadra sale per corsie, scaglionata per ruolo: nessuno va tutto sulla palla (richiesta di Ale).
- Rientro sul tiro v0.96: in parità anticipano il ritorno punto e mezzi secondo il posto attualmente occupato (`postoAttacco`), anche dopo scambi e tagli. In superiorità resta l'indice `p.i` usato dallo schema dell'uomo in più. Il tiratore e il portiere restano esclusi; velocità, mete e altri comportamenti conservati.
- Recupero dopo slancio manuale: se il contrasto cambia possessore, si rilegge il comando umano invece di continuare verso il vecchio portatore; niente sfondamento causato da quel bersaglio ormai superato, nessuna immunità generale ai falli.
- Ripartenza dopo ogni recupero: partono tutti subito verso i posti, ma scatta solo chi può guadagnare un vantaggio (non è dietro
  al difensore più vicino o non ha nessuno entro 3 m); in rientro scatta solo chi ha il suo uomo più vicino alla porta (`SCATTI`,
  scelta di Ale v0.67); nelle transizioni niente scatto automatico da lontano; aperture del portiere («base» e «apertura2»; v0.90:
  nessun posto a meno di 4 m dalla propria linea di porta, `CONTRO.dietroPortiere`: prima il 3 dell'«apertura del 2» entrava in porta);
  controfuga organizzata in corsie. Transizione ordinata v0.91 (Ale: «in transizione i giocatori si ammassano, ma nelle partite avviene
  tutto in modo ordinato perché gli uomini sanno dove devono andare»; `TRANSIZIONE`, `assegnaPostiRipartenza`, `corsiaViaggio`): al
  recupero i cinque posti del perimetro vanno a chi è già dalla parte giusta (corsia e linea: i più avanti in prima linea, il più
  indietro fa il punto, appoggio centrale del manuale FIN; mancino a destra), il centro resta al centroboa, e i posti restano
  nell'attacco schierato (`entrate.js` `occupaPosti`); le aperture del portiere usano il posto occupato. In viaggio ali a 6 m e mezzi a
  3 m dal centro, il punto 3 m dietro il centroboa (2 m di lato se gli è alla pari), compagni a 2,4 m in transizione (fuori 1,6 m); chi
  porta palla lontano dalla porta resta nella sua corsia e aggira il difensore davanti da 2,6 m. Nessun appoggio vicino a chi porta palla
  (decisione v0.58). Sonda: coppie di compagni sotto i 2 m 0,99 → 0,54 per istante. v1.11 (prova `npm run attacco`): oltre 12 m dalla
  porta chi porta palla resta ad almeno 2,4 m di lato dal compagno che gli nuota davanti entro 6 m (`contropiedePortatore`), e chi gli
  sta davanti nella sua corsia entro 3,5 m scatta per lasciargli spazio, anche senza vantaggio sul difensore (`scattoUtile`). Ale (8/12): «in ripartenza i giocatori dovrebbero seguire gli schemi di apertura e dovrebbero essere meno di intralcio tra di loro»: ripartenza sugli schemi di apertura, da fare.
- Superiorità: schemi a fasi (libreria di 10, il giocatore ne sceglie 3), «quick» in 3 superiorità su 10, tiro al volo dopo il cambio
  di lato; occasioni chiare dai 7 s (prima solo subito dopo un cambio di lato); chi vede poca porta (l'ala sui 2 metri) non tira al
  volo e passa a chi ne vede di più (`SUPERIORITA`). Uomo in più che si muove v0.92 (Ale: «sull'uomo in più quasi non fanno schemi e
  anche l'AI del mio attacco: lo schema non parte o se parte i movimenti sono impercettibili»; `UOMO_SCHEMI`): il computer usa solo
  schemi che si muovono («4-2 che diventa 3-3», «3-3 che diventa 4-2», «4-2 → 3-3 → 4-2», «Uscita del 6», «Rotazione con la tasca»;
  niente «4-2 classico»); dopo l'ultima fase si ricomincia dalla prima finché dura la superiorità (uno schema di una sola fase resta
  fermo); la squadra del giocatore che non chiama niente parte da sola dopo 2 s con il primo dei suoi schemi che si muove (notifica),
  non se sceglie la base; nei primi 2 s di una fase chi deve spostarsi di più di 0,8 m nuota invece di scivolare. Superiorità
  trasformate 37,8% → 51,3% (16 partite). Prove `npm run uomo` e `npm run uomo-movimento`.
- Entrate (`ENTRATA`): il computer, nell'8% delle azioni in parità, manda in entrata un mezzo (lo schema del giocatore resta il
  suo); al massimo un'entrata automatica ogni 12 s; a chi entra la palla arriva solo a meno di 5 m dalla porta e con almeno 1 m di vantaggio
  sul difensore (o 2 m di spazio), e chi riceve così tira subito; con l'uomo in più o in meno l'entrata finisce.
- Schemi contro il pressing v0.90 (Ale: «se la difesa è in pressing uno schema va sempre chiamato; se il primo non va a buon fine e c'è
  ancora tempo, se ne chiama un secondo»; `schemaDovuto`, `SCHEMI_PRESSING`): il computer, in parità contro il pressing, dopo 6 s e 2
  passaggi porta la palla al punto (A, B) o al mezzo destro (C) e avvia lo schema anche verso un compagno marcato con la linea sicura
  (rischio sotto 0,3) e senza la pausa tra le entrate; se dopo 2,5 s non è partito entra il mezzo del lato debole; un secondo schema 7 s
  dopo il primo, con almeno 9 s di possesso; al massimo due per possesso. Possessi lunghi senza schemi 19% → 7%.
- Entrate reattive v0.68 (`entrate.js`): contro pressing stretto3→2→taglio verso5, specchio3→4→1 con mano/abilità adeguate,2 al palo e mezze entrate1/5 solo con testa avanti e marcatore vicino poco reattivo. Il taglio parte al rilascio reale dell’appoggio; il portatore sceglie fra entrante libero, ala che sale3,25m se il suo difensore stringe, oppure circolazione. A/B/C dopo almeno6s e2passaggi, senza interrompere la controfuga; dopo fallo recente si può partire subito. Resta pausa12s fra entrate automatiche; comandi manuali conservati. Vale anche dopo un fallo e la sua ripresa. Niente premio automatico al gol o al rigore.
- Atleta, posto e accoppiamento sono distinti: `occupantiAttacco`/`postoAttacco`, `centroAttacco`, `accoppiamenti.uomini`. Dopo il taglio si coprono i posti nuotando; alla perdita palla si rientra dalle coordinate raggiunte. Preset **Falso centro**: non specialista al centro, uscita per trascinare il marcatore forte, attesa del corridoio e subentro della boa vera. La CPU legge una disposizione/situazione già presente; non costruisce da zero la preparazione del falso centro. Lo schema salvato non cambia. HUD con posto attuale e #calotta distinta.
### Difesa
- Coordinamento v0.93 (`difesa-coordinata.js`, prova `npm run difesa-coordinata`): consegne a coppie anche vicino alla porta e senza `cut`; valutare entrambi i nuovi uomini, non solo il compagno più vicino al primo pericolo. Marcatore superato/lontano, guadagno reale e seconda minaccia copribile; permanenza 2,5 s. Non cambiare consegne di `ctrl`, né in entrata né in uscita; riservati anche il raddoppiante manuale e chi rallenta il portatore. Coordinate del corpo conservate; riferimento alla nuova identità aggiornato, niente inseguimento del vecchio bersaglio.
- Un solo aiuto automatico di squadra, senza sommarlo a raddoppio manuale o copertura del cambio volante. Non sottrarre il marcatore alla boa o al portatore; un compagno semplicemente vicino non è una consegna. Concedere solo il perimetro lontano/lasciato dalla zona o, su pericolo urgente, l’ala larga sul lato debole. Usare anche la distanza reale dalla porta. Bersaglio ricalcolato sulle posizioni attuali durante il fallo ordinario; schema pressing/zona/M selezionato conservato.
- Movimento difensivo v0.93: rientro e M dal posto dell’avversario assegnato, non dal vecchio indice del difensore. Uscente escluso dal rallentamento, incarico mantenuto brevemente se resta utile. Chi segue un avversario che nuota verso la porta usa il nuoto pieno anche a bersaglio vicino, e recupera in sprint se superato; nessun aumento di velocità. Nei movimenti tranquilli resta lo scivolamento.
- Accoppiamenti iniziali da `MARK`, con il marcatore specialista sul centro effettivo; consegne per identità conservate finché si riorganizza la difesa, senza ritorno automatico dopo5s in gioco vivo. Quando le regole ricollocano le squadre dopo gol/time-out o a inizio tempo, si ricostruiscono posti, marcature, riferimenti e memoria del cambio; nessun reset sui recuperi vivi. Pressing, zona e M scelgono chi lasciare sul perimetro usando i posti attuali. Un aiuto tardivo sul taglio può coprire temporaneamente a M o raddoppiare, conservando la scelta persistente del giocatore.
- Cambio volante AVVERSARIO (`difesa-cambi.js`): il difensore non segue l’uscente verso la panchina. Copre palla-centroboa/porta; due coperture si dividono centro e lato debole. Il sostituto si marca quando è davvero rientrato nella zona d’attacco (entro10,5m dalla porta), anche dopo la fine del percorso visuale. Pressing ripreso se selezionato, zona conservata; mai spostamenti del difensore comandato dal giocatore.
- Muro: braccio dalla parte del palo coperto in parità; con l'uomo in meno braccio a specchio del braccio di tiro e centrale tra i
  pali sul palo lungo; contro il 3-3 i due davanti ai pali stanno a metà tra il loro tiratore e il 6 e saltano su chi ha palla.
### Regole (World Aquatics 18 febbraio 2026; FIN 2026-27 non importato)
- Ripresa dopo fallo v0.94: eliminato lo spostamento istantaneo90cm del difensore. v1.06 (proposta della v0.99 accettata da Ale): al fischio si ferma solo chi ha subito il fallo; chi l'ha fatto smette di spingere e si allontana nuotando già durante il fischio (anche il difensore di Ale senza levetta; con la levetta decide Ale), gli altri continuano. L’AI arretra col movimento normale; controllo umano e interferenza reale conservati, verifica alla battuta/rilascio dopo il tempo naturale di arretramento. Chi batte può autobattersi la palla e riprendere a nuotare, ma deve poi passare prima di tirare anche fuori6m. Il vincolo appartiene a identità/possesso/periodo, resta sull’autopresa e termina con tocco altrui o nuova ripresa. Piccolo saltello della palla nel palmo solo visuale, nessuna geometria nuova.
- Inizio di ogni tempo: scatta il giocatore di movimento disponibile con Velocità più alta, davanti al centro della propria porta; portiere temporaneamente laterale, rientro nuotato dal fischio. Countdown immobile, nessun bonus alle statistiche; input e CAMBIA del giocatore prevalgono sullo scatto assistito. Espulsioni e cambi reali conservati.
- Espulsione tra i tempi: residuo conservato, pozzetto durante lo scatto; tempo effettivo dal primo tocco. Fallo ordinario: ferma solo la vittima, l'autore si allontana (v1.06), tagli e controllo degli altri continuano; fallo in attacco cambia subito il possesso. Rigore su fallo effettivo entro6m e gol probabile; ricevere davanti al marcatore non basta. Tiro giàiniziato ostacolato da dietro: attenderne l’esito, senza cancellarlo alla fine del periodo.
- Campo 25 m, porta 3 × 0,90 m; linee 2, 5 e 6 m. Possesso 28 s, 18 s dopo espulsione, angolo, rigore senza cambio o rimbalzo
  ripreso dall'attacco; dopo un tiro respinto il cronometro resta fermo finché qualcuno riprende palla. Espulsione 18 s (rientro
  anticipato su gol o palla riconquistata), terzo fallo grave = fuori per il resto della partita (entra un sostituto); cambi
  illimitati.
- Rigore v0.84 (Ale; `RIGORE_TIRO`, `controfalloRigore`): la palla parte dall'acqua e il movimento è continuo: fermo a braccio carico
  oltre 0,5 s = controfallo, palla al portiere avversario (nella serie finale rigore sbagliato). Posizione iniziale v0.88 (Ale: «palla
  in acqua e braccio dietro la schiena con mano o sopra la palla o sotto»; `RIGORE_VISTA`, solo disegno): la palla galleggia dietro,
  dalla parte del braccio che tira, il braccio teso dietro la schiena con la mano sopra (60 giocatori su 100, abitudine fissa dall'id)
  o sotto la palla; la carica la porta su in un solo movimento fino al braccio caricato. Busto v0.90 (Ale: «deve ruotare un po' il busto
  e le spalle verso la palla»; `RIGORE_VISTA.busto`): spalle e busto girati di circa 29° verso la palla, testa verso la porta.
- Rigore dai 5 m. Schieramento v0.90 (Ale; `RIGORE_SCHIERA`, `setupPenalty`): sulla linea dei 6 metri, ad almeno 3 m dal tiratore, i 2
  difensori più vicini al dischetto (dentro, uno per lato) e al massimo 2 attaccanti (fuori); gli altri a coppie affiancate a metà campo,
  appena nella metà di chi tira, pronti alla controfuga se il rigore è sbagliato; nella serie finale nessuno vicino al tiratore. Tiro libero: dentro i 6 m si passa, fuori si può
  tirare subito; area di porta (2 m, fino a 2 m oltre i pali): attaccante dentro l'area davanti alla linea della palla = fallo.
  I compagni che entrano troppo presto sotto i2m rientrano nuotando (v0.68), senza correzioni istantanee delle coordinate; il controllo di permanenza irregolare vale per tutti.
  Fuori dal fondo: angolo se tocca per ultimo il portiere o se lancia la squadra che difende; tiro murato da un difensore di
  movimento = rimessa del portiere; fuori di lato = tiro libero agli avversari di chi ha toccato per ultimo. Nessun tempo per
  superare la metà campo; passare indietro e al portiere è permesso; fallo per chi rinuncia apposta al possesso. Time-out 2 a
  squadra, solo in possesso, ripresa da metà campo; rigori finali nei tornei.
- Time-out v0.83 (Ale; `schieraTimeout`, `TIMEOUT`): alla ripresa la palla è al portiere a metà campo (nella propria metà), i compagni
  sono schierati ai posti d'attacco nella metà campo avversaria e i difensori sul loro uomo; il portiere passa al compagno libero e
  torna in porta nuotando. Il computer lo chiama dopo un break di tre gol subiti, dopo tre espulsioni in 2 minuti, all'inizio del 7
  contro 6, quando è stanco e nell'ultimo minuto e mezzo pari o sotto di un gol appena ripresa la palla.
- Arbitro: espulsioni dalla lotta al centro (crescono con l'azione; quota misurata nella sezione Stato), contrasto a tre livelli, sfondamento, vantaggio
  in controfuga, simulazione e interferenza sul tiro libero. Il semplice anticipo battuto al centroboa non è un fallo.
  Interferenza v1.06 (`INTERFERENZA`, regole 2026 parte sesta 10.1.1 e 12.7.2.1): chi si allontana senza ostacolare non è mai espulso;
  entro 1 m l'espulsione (45 volte su 100, `ARBITRI.interferenza`) arriva solo se ostacola: davanti a chi batte nella direzione del
  gioco, a contatto sotto 0,85 m, braccio alzato, contrasto o slancio. Dietro, fermo e con il braccio giù l'arbitro lascia giocare.
  Arbitro ritarato v1.06 (16 partite): lotta al centro `ESPULSIONI.centro` 9 → 5,2, contrasti 0,21 → 0,15, `ARBITRI.palleggio`
  0,28 → 0,13, `RIGORI` 0,45/0,25/0,5 → 0,27/0,15/0,3; espulsioni 23,0 → 13,0 a squadra (66,7% dal centro, procurate nel 21,9% delle
  azioni in parità, vero 22%; il totale è alto per le troppe azioni), rigori 2,6 → 2,1.
- Espulso che nuota al pozzetto e rientra solo da lì; cambio dal pozzetto senza «cinque»; cambi volanti con il cinque, immediati
  dopo gol, time-out e tra i tempi; il computer cambia chi scende sotto il 34%; consigli di cambio mai in difesa né nei primi 90 s.
- Cambi volanti v0.82 (Ale; `PANCHINA`, regole 2025 art. 18): zona dei cambi a 11 m dalla propria linea di porta, vicino alla metà
  campo; si cambia solo in transizione (palla da meno di 7 s o nella propria metà), mai ad attacco impostato né in difesa, per il
  giocatore e per il computer (che aspetta in coda); il sostituto appena entrato riceve la palla solo a 10,5 m dalla porta
  d'attacco (`sostitutoLontano`); a gioco fermo con i cambi liberi il computer cambia subito fino a due giocatori sotto il 45%.
### Grafica
- Un solo modello per i pallanuotisti (il concept di Ale, v2 con espressioni; viso con i denti del pacchetto v12 dalla v1.04), colorato per squadra; aspetto dal database (pelle,
  capelli, barba, altezza, corporatura); calottine: squadra del giocatore bianca, computer blu scuro, portieri rossi; costumi con
  bandiera; numero sulla cuffia; niente loghi o stemmi.
- Acqua unica disegnata, colori sott’acqua per profondità, contatti e scie dal movimento vero; qualità automatica che abbassa e recupera la risoluzione; riflesso completo solo in qualità alta. Arena con sedute, pensilina, corrimani, panchine e ufficiali, porte con pontoni/giunti e rete. Strutture in una mesh fusa e atlante 1024². Finiture v0.96 per tessera: acciaio, griglia, sedute, cimasa, pavimento, cemento e tessuti rispondono diversamente alla luce. Il solo intervento sui materiali conserva esattamente geometria, normali e UV; pubblico e arbitro aggiunti sotto sono una successiva richiesta di Ale.
- Dintorni v1.00 (Ale: «sembra che sia sospesa nel vuoto»; «ispirati a quella di Recco a Punta Sant'Anna»; `grafica/dintorni.js`,
  `DINTORNI`): piscina all'aperto su una punta sul mare, ispirazione e non copia: mare, muri e scogli sotto il bordo, dietro la
  tribuna il paese ligure con campanile, viadotto e ulivi, poi l'Appennino; Portofino con Camogli a est, la costa verso Genova a
  ovest. Un solo oggetto (circa 1100 triangoli) con il cielo legato all'orizzonte, al posto di `scene.background`; nebbia 90/520 m
  (vasca, tribune e pubblico senza nebbia). Disegni con un hash fisso, mai `rndGrafica` (la sequenza di arena, corpi e acqua resta).
  Le tele si dipingono con il processore (`willReadFrequently`): con la tela accelerata il browser delle prove apriva la pagina in
  28 s invece di 4.
- Esultanza v1.00 (Ale: «nell'esultanza puoi utilizzare anche un modello con più triangoli»; `grafica/corpo-hd.js`, `ESULTANZA_HD`):
  nel solo primo piano dal vivo il marcatore è la sua maglia suddivisa dove la sagoma era spigolosa (8366 → 16.592 triangoli;
  vertici, uv, pesi e forme del viso originali, nessun file nuovo; con il viso v1.04 8365 → 16.779), solo se la scena senza pubblico
  resta sotto 136.000 triangoli con 4000 di margine; una scelta per esultanza, senza sfarfallio. Gioco e replay con il modello di sempre.
- Viso v1.04 (Ale: «il nuovo modello ha i denti e può aprire la bocca e cambiare espressione [...] si può prendere solo quella
  miglioria?»; `strumenti/viso-v12.mjs`): i modelli del pacchetto v12 non sostituiscono il nostro (più spigolosi; quello «replay»
  costa il 30% in più). Dal pacchetto solo interno della bocca e denti (423 triangoli come la bocca di prima, ogni vertice del
  pacchetto) e le forme `bocca_aperta`, `bocca_larga`, `sorriso_d`, `sorriso_s`; le altre 14 forme restano le nostre, tutte e 18 con
  le normali. Corpo, scheletro, pesi, immagine e calottine invariati; GLB SHA `599e6f2d…` (prima `8fd658a8…`). Bocca aperta al
  massimo 0,75 (`BOCCA_MAX` in `espressioni.js`). I due corpi leggeri dei cambi lasciano fuori la bocca.
- Esultanze v1.04 (Ale: «in più ci sono le esultanze»; `esultanza-registrata.js`, `ESULTANZA_REGISTRATA`, `dati/esultanze-v12.js`
  da `strumenti/estrai-esultanze-v12.mjs`): le sette esultanze del marcatore del pacchetto (braccio alzato, doppio pugno, pugno in
  alto, indica il compagno, schiaffo all'acqua, arco verso il cielo, carica e pugno; 1,6-3,4 s) sul corpo del gioco con il metodo
  del tiro Plask: ogni osso nella direzione anatomica della clip, spalle dal gioco più la salita della clip, bacino ≤ −16 cm,
  ginocchia ≤ −10, piedi ≤ −12, mancini allo specchio. Dal gol alla ripresa (rete, primo piano, replay): entrata 0,3 s dopo 0,06 s,
  uscita 0,15 s; «braccio alzato» si ripete. Scelta fissa dal giocatore e dal numero del gol (hash, mai `rnd`/`rndGrafica`;
  `window.__esultanza` nelle prove). Primo piano: camera sullo spazio dei polsi di tutta la clip, stretta su testa e braccia,
  sempre sopra l'acqua. Mano che batte l'acqua a più di 1 m/s = evento `schiaffo` (gocce basse, sotto il viso). Corpi senza modello
  (`senzaCorpi`): posa calcolata di prima. Solo disegno: `p.J`, `p.ballW` e la partita invariati. Le due esultanze del portiere e le
  altre clip del pacchetto restano fuori. Dita v1.06 (Ale: «le mani nelle esultanze sono flosce oppure hanno delle posizioni
  innaturali»; `MANI_ESULTANZA`): non quelle della clip (ventaglio rigido o pugno con il pollice lungo il polso) ma forme naturali
  con i tempi della clip: rilassata, pala nello schiaffo, pugno con il pollice sopra le dita, indice dritto quando indica; la sinistra
  chiude nel «doppio pugno» e indica nell'«arco verso il cielo». Prova `esultanza-dita` (in `tiro-registrato`), foglio
  `strumenti/mani-esultanze-foglio.mjs`.
- Ambiente v0.97: pubblico veramente 3D dal pacchetto di Ale, massimo130persone. Cinque geometrie per modello: originale,4000,1200,300,180tri; mai sagome o piani per le persone. Originale esatto nei primi piani; il livello4000 protegge tutti i triangoli di testa/mani e il raccordo. PNG,23ossa,34clip per ciascuno dei4personaggi conservati; pose lontane su paletteHalf a60Hz (errore limitato a1,569mm, non una nuova animazione). Il dettaglio e la densità lontana si adattano al costo reale del resto della scena: nelle viste pesanti anche persone sopra38px possono scendere di dettaglio; non promettere originali a tutti. Pedate e file vuote davanti ai seduti lasciano spazio ai piedi delle pose originali. Fonti e strumenti in `dati-sorgente/` e `strumenti/prepara-pubblico-3d-v097.mjs`; atlante/impostori v096 rimossi dal runtime.
- Arbitro a bordo lontano, piedi a quota0,30m,z−13,55m, cammino verso l’azione. Gli8gesti/23ossa/materiali/cartellini del pacchetto sono conservati. Corpo1984tri da lontano,7864tri originali sopra80px (ritorno sotto72), stessa skin/mixer/texture. Camera TV unica: al segnale apre dolcemente il bordo lontano e torna all’azione, palla entro la fascia utile; nessun taglio di camera in diretta. Non è sempre visibile se resta all’estremità opposta. `prepara-arbitro-dettaglio-v097.mjs` conserva la geometria originale con hash raw.
- Budget v097: corpi dei14atleti completi e rig invariati; solo sfere conservative per il normale frustum culling, dalle influenze reali delle ossa. Si aggiornano anche le due comparse storiche dei replay a cambio concluso. Preparazione di dettaglio/budget nel callback comune del draw, incluso primo fotogramma replay. Palla: stesso raggio/materiale/fisica,720tri sotto36px,1472tri nei primi piani sopra40px; scarto geometrico sotto0,3px alla soglia. Il pubblico usa il margine residuo fino149500tri; si riduce prima lo sfondo piccolo. I vincoli Ale restano stretti <100/<150000, nessuna deroga.
- Folla e arbitro ascoltano gli annunci veri della cronaca, con metadati nel terzo argomento degli ascoltatori, e modificano solo l'animazione. Il terzo fallo personale non diventa un cartellino rosso: il giallo segue l'evento reale, il rosso resta una clip disponibile senza nuova regola. Pausa/replay congelano l'ambiente. GLB, rig, pesi, clip Plask e volto del pallanuotista conservati (il viso cambia poi nella v1.04); i 23 giunti dell'arbitro appartengono al nuovo asset di contorno. Controlli e acqua conservati; la camera può rivelare il segnale dell’arbitro come indicato sopra. Verifiche e limiti nello stato corrente.
### Squadre, tornei, valutazioni
- 24 nazionali; giocatori veri dal database di Ale (`npm run rose-db`, metodo in `docs/riferimenti/valutazioni.md`), nomi veri
  autorizzati; statistiche 40-99 che cambiano davvero le prestazioni. Rose v0.86 (Ale): tutti i convocati della nazionale in almeno un
  torneo del database (nessuno escluso per ritiro), doppioni uniti; in partita 14 (regole World Aquatics 2026: 12 di movimento e 2
  portieri) scelti dal gioco: titolari i più forti nel ruolo, in panchina una riserva per ogni posto (`listaPartita`, anche secondi
  ruoli); nella schermata Squadre tutti i disponibili, scambio panchina ↔ altri, «Scelta automatica»; formazione e lista ricordate per
  nazionale (per id). Tornei: 15 convocati proposti dal gioco e scelti prima della prima partita (2-3 portieri), a ogni partita i 14 tra
  i convocati. Prova `npm run rose`.
- Statistiche in partita v0.89 (riequilibrio; `taratura.js`): Velocità, Precisione e Potenza piene, con gli effetti minimi della
  specifica di Ale (v0.16: tra un 90 e un 60 +15-20% di velocità in sprint, circa il doppio dei tiri nello specchio, palla da circa 20
  a 25 m/s; prova `npm run statistiche`). Errore di mira `MIRA`: 0,52 + ((90 − Precisione)/30)^3,2 × 1,45 (piatta tra 75 e 90: un 75
  sbaglia 1,24 volte un 83; ripida sotto 70; fino a 0,15 a 99), per tutti i tiri × 1,3 (`MIRA.globale`). Le altre voci (Riflessi,
  Posizione, Uscita, Difesa, Passaggio, Forza, Resistenza, Disciplina, Visione) negli effetti continui pesano 0,6 attorno a 75
  (`STAT_PARTITA`, `pesata`); soglie, scelte tra compagni, schede e valutazioni con le statistiche vere.
- Valutazione della squadra v0.88 (Ale: «le valutazioni delle squadre dipendono dai giocatori che le compongono»; `ratingLista`): media
  dei 14 della partita come scendono in acqua, i 7 titolari con la valutazione nel loro posto e peso doppio; scegliere tra più giocatori
  non dà mai una squadra peggiore. Le valutazioni dei giocatori sono quelle del database (tolto il riporto al ranking della v0.86); il
  ranking (`forza`) resta per le fasce e le partite simulate dei tornei. Nella partita singola si sceglie la rosa (`ROSE_TORNEI`,
  `roseTornei`): tutti i disponibili o i convocati della Coppa del Mondo 2026, degli Europei 2026 o dei Mondiali 2025 (se ce ne sono
  almeno 9 con un portiere), ognuna con la sua valutazione; la scheda della squadra e il confronto usano la valutazione.
- Mondiali (24 disponibili, 16 estratte per fasce, la scelta di Ale sempre dentro) ed Europei (16), campagna salvata tra le gare,
  bacheca e premiazione.

## Stato v0.96 — continuità dell'azione e ambiente animato (Codex)

Base main `6f509a69` (PR78 v095 unita); prima consegna della protezione nella PR79, SHA `104e458`. Ale chiede di completare movimenti, IA, controlli e grafica e poi di integrare folla e arbitro dallo ZIP fornito. L'estensione resta nella **stessa PR79 e nella release 0.96.0**; il nome del ramo locale `codex/v097-azione-completa` non indica una nuova release. [Rapporto](docs/versioni/v096-protezione-fluida.md), [verifiche e fasi](docs/verifiche/v096/README.md).

Protezione: risposta graduale con velocità limitata, memoria distinta dai reset della posa ferma e convergenza a zero fuori dalla protezione verificata. 36/36 casi contro 12/36 della v095, a 30/60/120 Hz, due versi e mani D/S; J e ballW identici. Ricezione: cedimento della mano finalmente visibile dopo la posa protetta, 24/24 contro 0/24 della base `104e458`; velocità massima della mano 1,267 m/s ed escursione 10,99 cm nelle fixture, J/ballW invariati.

IA: il rientro preventivo legge il posto attuale in parità e conserva `p.i` in superiorità; 436/436 controlli contro 374/436, con 96 assert del 6 contro 5 invariati. PASSA anticipato: 49 scene più otto prese fisiche di calibrazione, passaggi tesi/morbidi, mani D/S e due versi. La baseline fallisce il primo caso con zero passaggi contro uno atteso: non è una misura di 0/49. Mira e traiettorie dei passaggi conservate; il tocco attende la presa e si consuma una sola volta.

Materiali: più di dieci finiture nella stessa mesh e atlante, con SHA dei buffer originali identico prima/dopo il ritocco. Successiva richiesta ZIP: 390 tifosi animati, quattro persone × nove gesti × 16 fotogrammi, atlante 3072×2592; 1956 triangoli con 98 poggiapiedi. Un arbitro da 1984 triangoli con 23 ossa, otto clip e tre materiali; rig, clip, cartellini, texture e vertici mantenuti verificati. Eventi collegati alla cronaca vera, senza modificare le regole. Folla Node PASS e 40 casi Node dell'arbitro PASS; provenienza e strumenti riproducibili nel rapporto.

Fasi delle prove: 20/20 suite locali PASS in circa 3,8 minuti **prima degli asset animati**. La prima CI su `104e458` ha completato 66 comandi prima di fallire la fixture della boa; corretta la preparazione dei due difensori prima del disegno, soglie e osservazione di 40 fotogrammi conservate, riprova boa 48 casi PASS. Non equivale a una CI finale verde. WebGL6segnali PASS (fallo/espulsione da regole vere), aspetto completo per fasi PASS: gambe0/7117,0/5500,0/1341. iPhone64calls/135940tri, massimo viste148948tri; due cambi73/142752 e replay54/140230. Altre7/7suite dell’integrazione PASS. Cinque confronti immagini locali FAIL ispezionati, riferimenti/tolleranze invariati; percentuali nel rapporto. CI completa91comandi e6partite sull’ultimo SHA: esito nella PR. I precedenti numeri di aspetto/budget della sola protezione non certificano i nuovi asset.

GLB del pallanuotista (SHA `8fd658a8…`), rig, pesi, clip Plask e volto conservati; nessuna nuova prova facciale. Camera, SPEED1, logo C, CAMBI e 14 corpi completi conservati. Restano vincolanti meno di 100 chiamate e 150.000 triangoli anche con due cambi e nei replay; gli FPS su iPhone fisico spettano alla prova di Ale. Screenshot di riferimento e tolleranze invariati; sei partite standard solo nella CI. Nessun merge/deploy e nessuna certificazione di qualità professionale raggiunta.


Aggiornamento CI88a55c7:57comandi PASS, poi la vecchia fixture uomo-in-piu chiamava lo schema con palla già all’Ungheria (diagnosi locale confermata). Corretto solo il test: seme del gioco in window.__rnd separato dagli UUID Three e scena a possesso fermo mantenuta per frame, come uomo-v092; niente callback/replay/rigore precedente. Tutti gli assert/soglie conservati; prova uomo completa locale PASS. Produzione invariata rispetto88a55c7; nessuna nuova simulazione locale. La CI completa viene ripetuta dopo la correzione della fixture, con le sei gare previste dal workflow in ogni run; non sono una nuova taratura. Esito dell’ultimo SHA nella PR79.

## Stato precedente v0.95 — blocchi, spazi e occasioni (Codex)

Base main `abc41b40` (PR77 v0.94 unita, CI46261556373 verde), ramo `codex/v095-blocchi-e-spazi`, versione0.95.0. Ale autorizza la chiusura autonoma dei punti residui dell'attacco, con consumo contenuto. [Rapporto](docs/versioni/v095-blocchi-spazi.md), [prove e dati](docs/verifiche/v095/README.md).

Blocchi spontanei soltanto con bloccante già entro1,15m; P prepara ala o punto attuale, con copertura centrale reale prima del taglio se sale il punto. Copertura sulla corsia vacata, waypoint laterale1,35m e superamento effettivo della spalla. Uscita scelta dalla difesa e dai compagni presenti: niente percorsi attraverso un corpo; se chiusi si aspetta e si rivaluta ogni0,2s, la prima uscita valida resta stabile. Tutte le mete entro6,5m dalla porta. Il ricevente CPU conclude nella finestra reale: solo il suo marcatore superato può essere alle spalle, gli altri aiuti e il portiere restano considerati. Nessun passaggio/gol imposto, controllo umano e due tentativi conservati.

Anti-ritorno: l'esenzione nel pressing richiede pressione effettiva (`pressatoUntil`), non semplice vicinanza. Boa: misurare occasioni realmente servibili; i servizi assoluti non dimostrano un peggioramento (v09478/850=9,18% contro precedente85/977=8,70%). Nessun aumento artificiale del bonus. Scene accoppiate delle uscite: vecchio codice0/4conclusioni, corretto4/4con presa/tiro; otto chiusure rispettate. Quattro occasioni boa servite e quattro corridoi chiusi evitati. Campione finale e CI dell'ultimoSHA nella PR, separati dai candidati. GLB/rig/asset/UI e parametri globali tiro/nuoto invariati; difesa v093, uomo in più e ripartenze conservati. Sempre<100calls/<150000triangoli,14corpi, anche2cambi/replay. Nessun merge/deploy.


Ultime correzioni emerse nelle partite: la copertura centrale può ricevere palla e restare selezionata senza annullare il P, poi mantiene il proprio compito durante il blocco. La semplice circolazione CPU rispetta preparatori e bloccante anche durante la sosta; occasione palese, boa e scelte umane prevalgono. Il bloccante usa lo sprint esistente per uscire se spazio e stamina lo permettono. Dopo un servizio effettivamente partito, il riferimento tattico resta valido fino al tempo di volo più la finestra di ricezione; nessun tempo aggiunto al possesso, intercetto/cambio possesso lo annullano normalmente.

Prove per fasi: 82/82 prima delle ultime correzioni, poi 7/7 mirate e 3/3 controlli; sul runtime definitivo 9/9 suite interessate e tre controlli Node PASS, lint e aspetto completo PASS. Due gare diagnostiche accoppiate: blocchi con ricezione/tiro 0/0 → 3/3, ritorni senza progresso 23,18% → 16,06%, tempo schierato con una coppia sotto 1 m 6,32% → 4,85%; servizi boa 78/850 → 89/872. Dati misti: altre entrate con ricezione/tiro 3/2 → 2/1; gol/tiri 28/70 → 25/66. I tre tiri dal blocco sono tutti nel seme 33. Nessun bilanciamento generale da due gare. Sequenza vera: servizio, presa, tiro respinto e recupero difensivo; nessun contatto del blocco osservato in quella specifica sequenza.

iPhone nelle scene finali: foto fino a 56 chiamate / 146336 triangoli, due cambi reali 68/139200, replay 49/136678; 14 corpi completi più due comparse nei cambi. Cinque confronti immagini bloccanti locali FAIL e ispezionati, riferimenti/tolleranze invariati; CI screenshot non bloccante già su main. CI completa dell'ultimo SHA nella PR. Nessun merge/deploy.

## Stato precedente v0.94 — attacco, passaggi e finali (Codex)

Base main `db79a335` (PR76 v0.93 unita da Ale; CI75/75 e pubblicazione riuscite), ramo `codex/v094-attacco-e-passaggi`, versione0.94.0. Richiesta: CPU meno ripetitiva, blocchi con uscita e sbocco, passaggio alla boa leggibile, urgenza nei finali equilibrati. [Rapporto](docs/versioni/v094-attacco-passaggi-finali.md), [misure e fasi](docs/verifiche/v094/README.md). Nuovi `ritmo-attacco.js`, test mira/ritmo/schemi e sonda; aiCarrier/entrate/tiri/controllo/indicatore aggiornati. Modello, rig e animazioni artistiche conservati; correzione della rotazione fisica della boa, nuovi comandi P/speciali e riprese dopo fallo. Coordinatore difensivo v0.93 conservato; niente taratura globale di tiro.

Mira misurata su300puntamenti in pixel, dueversi e844/667: esatti54/100→92/100, distinti con errore±7°98/126→126/126;56casi di profondità32→56PASS. Il cono vicino resta un compromesso fra compagni quasi allineati. Prove e numeri finali del campione, GPU, immagini e CI dell’ultimoSHA nelle verifiche e nellaPR. Campione2gare accoppiate per versione diagnostico, non bilanciamento generale; sei gare standard solo nella CI finale, una Chromium pesante alla volta. Nessuna nuova prova facciale o merge/deploy.


Chiusura: giro locale76/81 seguito da12/12riprove verdi (tre harness con import aggiornati, pressione rivalidata al rilascio, girata fisica fino3s e boa che conclude di spalle vicino alla sirena). Boa48casi. Due gare definitive:197/850ritorni senza progresso,10passaggi negli ultimi3s,0scadenze,28gol/70tiri. **Da valutare ancora l’efficacia dei blocchi:32tentativi,19contatti,0ricezioni/tiri associati nel campione finale; nessuna promessa di blocco riuscito.** Candidato2 e finale separati.


Verifiche finali aggiuntive: lint PASS; aspetto completo per fasi PASS, gambe0/8136,0/4515,0/1461; iPhone59/132388, due cambi reali68/139200, replay49/136678,14corpi completi. Cinque confronti immagini locali bloccanti FAIL e ispezionati, riferimenti/soglie conservati; CI immagini non bloccanti già su main. Esiti completi e sei gare della CI sull’ultimoSHA nella PR.

## Stato precedente v0.93 — difesa coordinata (Codex)

Base main `3e04bb5` (PR75 v0.92 unita, CI46124432130 verde), ramo `codex/v093-difesa-coordinata`, versione 0.93.0. Richiesta di Ale: consegne e aiuti ordinati invece di inseguimenti individuali e vuoti in difesa. Un coordinatore valuta i due nuovi uomini, protegge centro/palla e controllo umano, assegna un solo aiuto e conserva i preset. Tolto lo scivolamento lento mentre il proprio attaccante nuota verso porta; velocità esistenti conservate. Attacco, transizioni e superiorità di Claude preservati.

[Rapporto](docs/versioni/v093-difesa-coordinata.md), [prove e fasi](docs/verifiche/v093/README.md). Test nuovo 10/56→56/56, due direzioni/mani/preset; entrate A/B/C/D nel ciclo reale PASS. Prima serie 10/14 (3 regressioni e test attacco interrotto per disegni GPU inutilizzati), seconda 5/6, finale mirato 7/7 PASS. Nessun assert indebolito; fixture positive ora con seconda consegna copribile e vantaggio iniziale effettivo (2,25 m). Test attacco conserva RAF/rig e disattiva soltanto GPU non verificata. Gambe finali 0/7389,0/5182,0/1373. Campione accoppiato di due gare per versione a 180 s/tempo: diagnosi, non taratura generale. Minacce libere50,92%→43,99%, gruppi3+118,50→63,45s nel piccolo campione; non ogni seme migliora. Quattro foto di una consegna viva, entrambi i nuovi uomini coperti dopo3s. Aspetto6viste PASS,iPhone54/131674; due cambi68/139200. Confronto immagini locale bloccante FAIL, cinque scatti ispezionati; main originale ha già5avvisi nello stesso ambiente, menu/scatto con gli stessi scarti. Approvazione automatica ha negato l’aggiornamento: riferimenti/tolleranze conservati, nessun bypass, prove e differenze documentate. CI intera dell’ultimo SHA nella PR. Sei gare standard solo nella CI finale. Nessun merge/deploy.

Prima CI46131051913 sullo SHA1931bfc:23PASS,sei gare83gol/222tiri,FAILchiamate-attacco. Corretta solo la fixture positiva1,25→2,25m; chiamate completePASS, assert invariati e runtime identico. Coda locale52passi saltati e CI completa finale: esiti nella PR. Non considerare verde la primaCI.

Coda locale completata51/52: solo sezione3 misurava ancora il vecchio ruolo con MARK fisso dopo partita/consegne. Corretta la fixture sul marcatore effettivo con uomoDi e scena di pressing, soglie/assert originali; riprova3/3PASS(lint,sezione3,ritocchi). Ritocchi evita soltanto GPU inutilizzata, RAF/rig/controlli conservati. Tutti52passi verificati con la riprova separata, non un unico52/52. SecondaCI46132529900 annullata per evitare duplicazioni; runtime immutato da1931bfc. EsitoCI75comandi sull’ultimoSHA nellaPR.

## Stato precedente v0.92 — uomo in più che si muove; v0.91 attacco del computer più deciso, transizioni ordinate, controfuga (Claude Code)

v0.92 (dopo la PR #74 con la v0.91, unita in `main`): la parte di Ale sull'uomo in più («quasi non fanno schemi»; «lo schema non parte o se parte
i movimenti sono impercettibili»). Fatto (regole sopra; [rapporto](docs/versioni/v092-uomo-in-piu.md)): schemi del computer tutti in
movimento, rotazione che ricomincia dalla prima fase, schema automatico della squadra di Ale dopo 2 s, nuoto deciso nei cambi di fase;
nuova prova `npm run uomo-movimento`. 16 partite: superiorità trasformate 37,8% → 51,3% (vero 52%), gol 17,8 → 18,8.

v0.91 (dopo la PR #73 con la v0.90, unita in `main`): Ale (27/11/2026), dopo il primo Mondiale, chiede un'IA più avanzata («mi devono
mettere più in difficoltà quando loro attaccano»): schemi che passano dall'altra parte rispetto all'uomo libero, palesi occasioni con la
palla ripassata, controfughe che non vanno in porta, uomo in più quasi senza schemi (anche nella sua squadra), transizioni ammassate, i
modi di «portare» le controfughe dei documenti allegati; e spunti da parte mia. Fatto (regole sopra; [rapporto](docs/versioni/v091-attacco-transizioni.md)):
occasioni palesi tirate, palla all'uomo libero, libero a 5-6,5 m senza passaggi indietro, controfuga in vantaggio verso la porta, posti
della ripartenza per vicinanza e corsie separate, lancio lungo; nuova prova `npm run attacco`. 16 partite: tiri 40,9 → 42,4, gol 18,9 →
17,8, tiri in gol 46,2% → 42,1% (vero 40%), gol in controfuga 14,5% → 24,2% delle controfughe, palle perse in parità 19,6% → 15,6%;
superiorità 37,8% (dentro la variazione della v0.90). Prossimo: uomo in più (v0.92, misure già fatte: lo schema «4-2 fermo» del
computer non si muove, negli altri 1,4-2,4 m a fase; la squadra di Ale ha lo schema solo se lo chiama). Proposte ad Ale: difesa che chiude
l'uomo libero (aiuto e scalate), ritmo (azioni più lunghe, da decidere), gioco senza palla (blocchi, centroboa verso la palla).

v0.90 (dopo la PR #72 con la v0.89, unita in `main`): Ale (26/11/2026) ha mandato quattro punti con una foto del rigore e poi un video
della finta. Fatto (regole sopra; [rapporto](docs/versioni/v090-rigore-finta-schemi.md)): busto e spalle verso la palla nella posizione
del rigore; avvio della finta senza avvitamento (bacino della posa Plask al 30%); dopo la finta il computer resta dritto fino al gesto
dopo, raccordi del disegno proporzionali allo spostamento, presa senza scatto e palla raccolta dall'acqua; schemi del
computer sempre chiamati contro il pressing (e un secondo se c'è tempo); nessun giocatore dentro la propria porta nelle aperture del
portiere; rigore con 2 difensori e al massimo 2 attaccanti vicino al tiratore e gli altri a metà campo. 16 partite: gol 17,6 → 18,9 (il
computer che resta dritto dopo la finta tira di più da lì), gol su entrata 19% → 28% dei gol. Le superiorità trasformate, scese al 36% in
una prima taratura, con altri tre campioni stanno tra 37% e 45% (43% nella versione finale): tra due gruppi da 12-16 partite la stessa
versione cambia anche di 10 punti su questa voce.

v0.89 (PR #72): curva della Precisione piatta tra 75 e 90 e un po' più di errore per tutti, peso 0,6 delle voci fuori dalla specifica di
Ale; gol 19,9 → 17,6, tiri in gol 49,9% → 44,0%; [rapporto](docs/versioni/v089-riequilibrio.md).

v0.88 (PR #71): palombella senza tasto (a comparsa fuori area, tipo di tiro dentro l'area), portiere che esce su chi è libero verso
la porta, rigore con la palla dietro, Rating dai 14 della partita e rose dei tornei; [rapporto](docs/versioni/v088-palombella-rigore-rose.md).

v0.87 (PR #70): palmo che segue la mano nella finta (al cielo dietro la testa, in giù davanti), ritorno della finta alla carica,
verso/larghezza/braccio di ogni giocatore (marchio di fabbrica), scheda con la finta; [rapporto](docs/versioni/v087-finte-mano.md).

Prima (stessa giornata, PR #69): ramo ripartito da `main` v0.77 (Codex, PR #59-#68). Ale (24/11/2026) ha mandato 13 punti. Fatti:
v0.78 interfaccia (CONTRASTA in difesa, tasti colorati, energia con il cognome; [rapporto](docs/versioni/v078-comandi-interfaccia.md));
v0.79 passaggi (morbido o teso, compagno puntato, levetta tenuta; [rapporto](docs/versioni/v079-passaggi.md)); v0.80 scambi di
marcatura nei rientri (controfughe 2,5 → 1,9, gol 20,8 → 19,5, superiorità 47% → 42%; [rapporto](docs/versioni/v080-cambi-marcatura.md));
v0.81 tiri (tasto speciale solo in controfuga vera e tocco/tenuta, centroboa di spalle con beduina e sciarpa, occasioni chiare
tirate subito, più palla al centroboa; espulsioni 7,8 → 9,8, gol 19,5 → 19,3; sonda nuova `npm run sonda-centro`;
[rapporto](docs/versioni/v081-tiri.md)); v0.82 cambi volanti (solo in transizione, zona vicino alla metà campo, niente palla a chi è
appena entrato lontano, cambi liberi del computer a gioco fermo; sonda `npm run sonda-cambi`;
[rapporto](docs/versioni/v082-cambi-volanti.md)); v0.83 time-out (palla al portiere a metà campo, squadra già schierata in attacco,
time-out del computer per l'attacco finale; [rapporto](docs/versioni/v083-timeout.md)); v0.84 rigore (palla dall'acqua, fermo a
braccio carico = controfallo; [rapporto](docs/versioni/v084-rigore.md)); v0.85 finte (gesto dopo la finta a braccio tornato carico,
0,50 → 1,05 s; di lato da destra verso sinistra 65 volte su 100; strette e veloci o ampie e lente; braccio teso o piegato; equilibrio
della partita invariato; [rapporto](docs/versioni/v085-finte.md)); v0.86 rose (tutti i disponibili, 14 in partita scelti per ruolo,
15 convocati nei tornei; [rapporto](docs/versioni/v086-rose.md)). I 13 punti di Ale del 24/11 sono fatti. Nelle prove computer contro
computer l'Ungheria segna più del doppio dell'Italia: nel database le valutazioni medie sono 84 contro 76 (forza del ranking).
Prossimo: il ritmo (sotto). Da riprendere: centroboa libero o con il marcatore in anticipo che riceve girato e segna (difesa).

**Ritmo da rifare** (16 partite ITA–HUN sulla v0.92, `npm run taratura -- --partite=16`): 18,8 gol e 42,0 tiri per squadra (veri
13,3 e 33), tiri in gol 44,9% (40%), espulsioni 10,6 (dal centro 59%, vero 66%), superiorità 51% (52%), parità: gol 20,1% (6-19%), tiro
sbagliato 27,5% (32%), durata 12,9 s (21), azioni 77,0 (50) (v0.91: 17,8 gol, 42,4 tiri, 42,1% in gol, superiorità 38%). Restano troppe azioni e troppo corte: 5 s di transizione e 9,4 s di attacco; il 43% delle azioni in parità finisce in meno di
10 s (palla al centroboa che si gira e tira, entrate, palle perse ed espulsioni presto). Allungarle vuol dire un attacco del computer più
paziente, anche con meno palloni al centroboa nei primi secondi: scelta della v0.81 da decidere con Ale. Crescita per gradi: v0.67 13,7 gol e 33,5 tiri (16
partite); Codex misurava 16,1 e 41,4 nella v0.70 e 17,4 e 43,3 nella v0.71 (8 partite, passaggio di consegne v0.71); v0.77 20,5 e
42,3, v0.80 19,5 e 40,3, v0.81 19,3 e 41,4, v0.82 20,2 e 41,0, v0.83-v0.84 19,1 e 39,0, v0.85 19,3 e 39,3, v0.86 19,4 e 39,1, v0.87 19,4 e
40,1, v0.88 19,9 e 39,9, v0.89 17,6 e 39,9, v0.90 18,9 e 40,9, v0.91 17,8 e 42,4, v0.92 18,8 e 42,0 (16 partite).

Stato precedente (v0.77, Codex): avvio fluido della finta, [rapporto](docs/versioni/v077-avvio-finta.md).


## Stato v0.97 — pubblico tridimensionale e arbitro inquadrato (Codex)

Base main `75ba90f` (PR79/v096 unita). Ale rifiuta i tifosi piatti e la perdita di dettagli; chiede una regia che mostri l’arbitro sul bordo. Nuova release0.97.0, ramo `codex/v097-pubblico-tridimensionale`. [Rapporto](docs/versioni/v097-pubblico-tridimensionale.md), [verifiche](docs/verifiche/v097/README.md). Lo stato v096 sopra è storico e non descrive più la folla corrente.

Il controllo costumi conserva il limite storico69/148734 sulla scena senza il nuovo pubblico e aggiunge il totale effettivo <100/<150000. Nessuna soglia screenshot o immagine di riferimento aggiornata. Prove estese del replay mantengono gli assert precedenti e controllano il primo draw con16corpi e due comparse fisicamente nascoste nel presente. Risultati misurati e fasi nel rapporto; CI completa sull’ultimoSHA collegata nella PR. Nessun merge/deploy. Nessuna modifica a IA, regole, controlli, modello/rig/pesi/Plask/viso dei giocatori; nessuna nuova prova del volto. FPS e memoria su iPhone fisico da valutare sul dispositivo.

Misure v097: aspetto finale67calls/147624tri iPhone grande,62/133200 piccolo, massimo149008nelle sei viste; gambe0/7117,0/5500,0/1341 e partita identica alla v096. Telefono al fischio72/149438; replay fino148776e due cambi fino75/149498 (questi ultimi prima del solo riassetto pedate). CI b4b9384:33npm PASS incluse sei gare, poi attesoarena1804non aggiornato a1772; corretta solo la costante esatta del test, produzione invariata. CI finale e stato nella PR80.


## Stato v0.98 — verifica dei rigori finali (Codex)

Base main636f4bb (PR80 unita). Fallimento intermittente di rigori-finali dopo il merge: stessa produzione già95/95verde su c9779a2, ma il test casuale pretendeva esito entro80frame. Riproduzione isolata192: palla respinta libera a1,05387m/s, chiusura fisica corretta alframe82,penT2,31667s. Solo test/versione/documenti: seediniziale1, reset192 e partita nuova; attesa esito massimo4s, assert originali conservati più esito fisico/penT<11 per escluderewatchdog. Non modificare la fisica o forzare una chiusura anticipata della respinta: perderebbe palo-gol/deviazione-gol. [Rapporto](docs/versioni/v098-rigori-finali-stabili.md), [prove](docs/verifiche/v098/README.md). Baseline80FAIL0!=1→82PASS; semi192 ripetuto e1/8 nei log. CI finale/stato nella nuova PR. Nessun src/public/controlli/GLB/rig/pesi/Plask/viso modificato, nessun merge/deploy.


## Stato v0.99 — beduina, sciarpa, avambracci; verifica v0.93-v0.98 (Claude Code)

Base main `db6cb8f` (v0.98), ramo `claude/gracious-rubin-rcvklk`. [Rapporto](docs/versioni/v099-beduina-sciarpa.md). Solo disegno: partita
simulata identica alla v0.98 (`aspetto --confronta`). Beduina e sciarpa rifatte (regole sopra); salti dell'avambraccio 3-4 per gesto
→ 0, sciarpa fuori dalla testa (prima dentro per 0,17 s), in partita 722 → 0 salti in 25 s. Fonti: tesi del Politecnico di Torino
(fasi della beduina e della sciarpa, tabella del tiro di schiena), nel rapporto.

Verifica del lavoro di Codex (v0.93-v0.98): difesa coordinata buona (liberi in parità entro 6,5 m 7,3 → 2,0 a partita), transizioni
e uomo in più conservati. **Da correggere: espulsioni 23,0 a squadra** (v0.92 10,6, vero 11; dal centro 37%, vero 66%; 85 azioni a
partita, vere 50): 8,3 a squadra per interferenza sul tiro libero (0 nella v0.92), perché dalla v0.94 chi subisce fallo riparte
nuotando (`autoBatti`), l'autore del fallo resta fermo nel fischio e 0,18 s dopo `controllaInterferenza` lo trova entro 1 m (0,45);
anche il difensore di Ale non può allontanarsi. Proposte ad Ale, da scegliere insieme: 1) espulsioni (difensore che si allontana
nuotando nel fischio, interferenza solo se ostacola), 2) corpo più naturale (giri oltre 300°/s 213 al minuto, passaggi nervosi tra
disteso e dritto 43 al minuto), 3) tattica in parità (azioni di 12,5 s contro 21, movimenti senza palla, lato debole). iPhone: con il
pubblico 3D fino a circa 149.500 triangoli, FPS da provare sul telefono di Ale.


## Stato v1.00 — esultanza in diretta, replay in tre riprese, dintorni di Punta Sant'Anna (Claude Code)

Base main `7ea1979` (v0.99), ramo `claude/gracious-rubin-rcvklk`. [Rapporto](docs/versioni/v100-replay-esultanza-recco.md). Solo
disegno e regia: partita simulata identica alla v0.99 (`aspetto --confronta`), attesa regolamentare del gol invariata (2,6 s più
1,2 s di ripresa). Regole sopra: replay del gol, dintorni, esultanza. Prove `npm run replay` (18 scenari in due direzioni e tre
schermi: esultanza in vista senza scatti, tre riprese con testa, mano e palla leggibili, angolature diverse, camera sopra la vasca)
e `npm run replay-ui`. Numeri: dal gol alla ripresa 10,58 s; palla almeno 4,18 px, testa dell'esultanza almeno 2,41 volte
quella della TV, tre riprese ad almeno 0,48 rad al rilascio (18 scenari); iPhone: esultanza con il marcatore suddiviso 44/149.235,
riprese fino a 54/147.545, gioco 67/148.655 e massimo 149.139 nelle sei viste. Prove: `npm run prove` 94/94 PASS in 21,1 minuti, verifica locale e su GitHub PASS. Dopo la prima CI su GitHub corretti un errore della tastiera
con la scritta GOL (tasto inviato alla finestra dal giocatore finto della verifica) e l'avvio lento della pagina nelle prove;
riferimenti delle immagini aggiornati dopo il controllo (erano della v0.91). Versione mostrata sempre con due cifre («v1.00»;
dalla v1.01 `npm version 1.N.0`, regola sopra). I tempi della CI di GitHub cambiano con la macchina (qui una partita senza disegno
costa uguale nella v0.99 e nella v1.00). Proposte aperte ad Ale: striscione «MILANO» → «RECCO»
(`arena.js`, file di Codex, cambia le foto), opzione del replay (completo, breve, spento) e le tre proposte della v0.99 (espulsioni, corpo più naturale, tattica in
parità).


## Stato v1.03 — accesso alla telecronaca nelle Opzioni

Base mainbb9da9f/PR85(v1.02 pubblicata), ramo `codex/v103-telecronaca-opzioni`, package1.3.0.
[Rapporto](docs/versioni/v103-telecronaca-opzioni.md), [mirata e fasi](docs/verifiche/v103/README.md).
Correzione avvio.js: pannello default disponibile senza URLspeciale, audio ancora opt-in; ogni flag0 disabilita tutto anche con
preferenza salvata vera. Nessun nuovo audio, evento o refactoring. Testesteso3statiPASS:14corpi/417RNG,67draw/148.999tri,
zero audio prima dell’attivazione;26clip dal pulsante e spegnimento, offline/pause invariati. Suite complete e CI ultimoSHA nellaPR.
Pacchetto vociv1.02 invariato:26clip/530.776BMP3, AlgiebaA/OrusB, cache24MiB; backlog narrativo/nomi/statistiche/rigori finali,
ascolto lungo, offline completo e iPhonefisico conservato. Nessun merge/deploy; nessuna generazione TTS o produzione massiva.


## Stato v1.04 — viso con i denti e sette esultanze dal pacchetto v12 (Claude Code)

Base main `bb9da9f` (v1.02) con la v1.03 di Codex unita dopo (`dec2b41`, PR86, telecronaca nelle Opzioni), ramo
`claude/gracious-rubin-rcvklk`, package 1.4.0. [Rapporto](docs/versioni/v104-viso-esultanze.md). Solo disegno: partita simulata identica alla v1.02
(`aspetto --confronta`). Regole sopra (Grafica: viso ed esultanze v1.04; replay del gol). Il modello del pacchetto non sostituisce il
nostro; del pacchetto restano nel repository solo il file con le esultanze (`dati-sorgente/modelli/pallanuotista-v12/`, con manifest
e SHA) e i dati estratti. Numeri: fogli delle sette esultanze in tre varianti (destro, mancino, altra porta) con bacino almeno 32 cm
sotto il pelo, polsi entro 7 cm dallo spazio inquadrato, camera al massimo 1,3 cm e 0,0145 rad per fotogramma; replay con tutte e
sette, testa nell'esultanza almeno 2,68 volte quella dell'azione TV; iPhone fino a 51/149.486 nei fogli, 54/146.786 nel replay,
67/149.127 nelle sei viste. Verifiche: lint PASS; `prove` 101/102 (fallito solo `tiro-registrato` con la vecchia prova della mano, PASS con la nuova);
dopo l'unione con la v1.03 12/12 PASS; `verifica --partite=0` cinque immagini entro la tolleranza (al massimo 0,02%); `replay`,
`replay-ui`, `aspetto` PASS; CI nella PR. Da provare da Ale sull'iPhone: FPS con `?fps` durante un gol. Proposte
aperte ad Ale: esultanza del portiere dopo una parata (le due clip del pacchetto), striscione «MILANO» → «RECCO», opzione del
replay, le tre proposte della v0.99 (espulsioni, corpo più naturale, tattica in parità).


## Stato v1.06 — mani delle esultanze, niente giro prima del tiro, chi fa fallo si allontana (Claude Code)

Base main `433b2f4` (v1.05, PR88), ramo `claude/gracious-rubin-rcvklk`, package 1.6.0.
[Rapporto](docs/versioni/v106-mani-tiro-espulsioni.md). Regole sopra: dita delle esultanze (Grafica), giro prima del tiro (Attacco
del computer), ripresa dopo fallo, fallo ordinario, interferenza e arbitro ritarato (Regole). Mani e bacino della palla protetta
sono solo disegno (partita identica alla v1.05 per queste parti, `aspetto --confronta`); giro del tiro e falli cambiano la partita.
Numeri: dita su 6048 mani (pugno meno chiuso 14° → 242°, scatto più grande 154° → 29°); spalle prima del tiro del computer nelle
scene ferme 146-153° fino a 2.581°/s → 38°, al massimo 732°/s; in partita entro 4 m dalla porta 185°, 2.910°/s → 128°, 848°/s
(valori mediani); 16 partite ITA–HUN: espulsioni 23,0 → 13,0 a squadra (per interferenza 8,3 → 0,2; dalla lotta al centro 37% →
67%), rigori 2,6 → 2,1, gol 18,9 → 15,1, tiri 44,0 → 40,1, azioni 84,6 → 72,5, superiorità trasformate 47,9% → 44,3% (dentro la
variazione nota), voci a posto 4 → 9 su 15. Verifiche: lint PASS; `prove` 104/105 (fallita solo `traiettorie`, che non riceveva
`GIRO_TIRO`; poi PASS); `verifica --partite=0` cinque immagini entro la tolleranza (al massimo 0,02%); `aspetto` PASS, iPhone fino a
64/149.484; CI nella PR. Restano: il giro verso la porta di chi protegge la palla con il difensore addosso (casi peggiori
1.500-2.250°/s all'avvio del tiro) e il ritmo (72,5 azioni, in parità da 14,3 s, contro 50 da 21 s). Prossimo: corpo più naturale
(v1.07). Proposte aperte ad Ale: tattica in parità (attacco più paziente, movimenti senza palla, aiuti e cambi sul lato debole),
carica rapida del tiro del computer, esultanza del portiere dopo una parata, striscione «MILANO» → «RECCO», opzione del replay.


## Stato v1.09 — corpo più naturale: dorso, palla dalla testa alla mano, busto protetto (Claude Code)

Base consegna `67f875a` sopra il main v1.07 (PR90 con la PR89), poi unito il main `3f9bc4c` con la v1.08 di Codex (PR91,
installazione come app, senza cambi al gioco); ramo `claude/gracious-rubin-rcvklk`, package 1.9.0. Primo punto dell'ordine di lavoro
della consegna di Codex («movimenti e orientamento», `docs/gameplay/CONSEGNA-CLAUDE-SPUNTI.md`, stato aggiornato lì).
[Rapporto](docs/versioni/v109-corpo-naturale.md). Solo disegno: partita simulata identica alla v1.07 (`aspetto --confronta`); regione
POSE di `computePose` identica (impronta `bd1833d8…`). Regole sopra (Nuoto e corpo: dorso; Gesti: palla dalla testa alla mano e busto
protetto). Prova nuova `npm run naturalezza` (in CI); strumenti `sonda-naturalezza` e `sequenza-naturalezza`. Numeri nelle scene
ferme (v1.07 → v1.09): dorso → nuoto 13,8° → 7,7° in un fotogramma, dorso → marcatura 15,5° → 4,1°; palla davanti → passaggio
37,6 → 23,5 cm, → tiro 28,7 → 17,7 cm; palla protetta → tiro del computer 1766 → 881°/s, → passaggio 1686 → 1367°/s.
In partita (2 gare): scatti del corpo disegnato 4477 → 2170 (inclinazione 1009 → 15, palla nel passaggio 2540 → 1374); spalle
prima del tiro con la palla protetta (90%) 1374 → 935°/s, tiro di polso 1028 → 1123°/s (carica di 0,04 s); dieci uscite dal dorso
con la testa che si sposta ancora 9-18 cm in un fotogramma, da rivedere. iPhone fino a 64/149.484. Verifiche: lint, `naturalezza`, 16 prove del disegno e `aspetto` PASS; `verifica --partite=0` cinque immagini entro la
tolleranza (al massimo 0,36%), anche dopo l'unione con la v1.08 (con `installazione` PASS); CI nella PR. Restano, perché cambiano il gioco (proposte ad Ale):
cariche corte del passaggio dal nuoto (0,18 s), con la palla protetta (0,08 s) e del tiro di polso (0,04 s), giri del fronte della
fisica a 630°/s, sfarfallio tra disteso e dritto (37,5 al minuto). Idea di Ale per le cariche più lunghe: «lo puoi anche far fintare nel mentre che
gestisce la direzione della palla»; «attualmente il giocatore che prende la palla in mano per tirare non finta» (da fare più avanti,
non ora). Prossimo punto della consegna: boa, passaggio e gioco senza palla.
Spunti di Ale del 5-7 dicembre, oltre ai 20 punti (finte nella carica e stili di finta, TIRO e SPRINT più distanti, tattica nella
scheda Tattica, menu tra i tempi e al time-out, telecronaca, tiro libero dopo un'espulsione, alza e tira, rigore arcade, controller tipo Backbone, tasti della tastiera): elenco,
stato e ordine confermato da Ale in [spunti-ale-dicembre-2026](docs/proposte/spunti-ale-dicembre-2026.md) (v1.11: finte nella carica e tasti).
Proposte aperte ad Ale: tattica in parità, esultanza del portiere dopo una parata, striscione «MILANO» → «RECCO», opzione del replay.


## Stato v1.11 — finte nella carica, stili di finta di Ale, cariche più lunghe, tasti (Claude Code)

Base main `e9458b0` (PR #92, v1.09), poi unito il main `cf48cc5` con la v1.10 di Codex (PR #93, icona; nessun cambio al gioco);
ramo `claude/v110-finte-tasti-179671412117013` (nato quando questa versione era la v1.10; il ramo della sessione aveva già la v1.09
unita e non si poteva riscrivere), package 1.11.0. [Rapporto](docs/versioni/v111-finte-carica-tasti.md), [foglio degli
stili](docs/immagini/v111-stili-finta.jpg). Spunti A, B, J (Shift) e primo passo di I del
[piano](docs/proposte/spunti-ale-dicembre-2026.md); regole sopra (Comandi; Gesti: finte v1.11; Attacco del computer: controfuga e
ripartenza v1.11, emerse dal primo giro delle prove). Cambia la partita. 16 partite ITA–HUN sulla build finale (v1.09 → v1.11;
vero): gol 16,6 → 15,8 (13,3), tiri 40,3 → 39,4 (33), tiri in gol 41,2 → 40,0% (40%), parate sui tiri nello specchio 44,8 → 46,9%
(con la sola carica più lunga 50,7%), espulsioni 14,7 → 13,6 (11), superiorità 46,9 → 46,3% (52%), rigori 2,1 → 1,8 (1,8), azioni
73,9 → 72,3 (50), palla in mano prima del passaggio 1,07 → 1,14 s; voci a posto 8 → 8 su 15; gol dal perimetro 18,6 → 22,8%, dal
centroboa 23,2 → 20,8%. Sonde: finta nella carica nel 5% dei tiri del computer (6 partite;
9% nelle stesse partite senza le correzioni: cambia chi tira a fine azione, quote per stile da 0,25 a 0,85, stime), tiri dopo una
finta 3% → 7%; spalle prima del tiro di polso 90% 1123 → 695°/s, scatti del corpo disegnato 2170 → 988. Verifiche: lint PASS; `prove` 106/111 al primo giro, 111/111 sulla build finale;
iPhone fino a 76/149.480, replay 54/146.786, sei viste 68/146.756; `verifica --partite=0`: azione e viste iPhone diverse per la
partita cambiata e TIRO/SPRINT più distanti, controllate, riferimenti della v1.00 aggiornati; CI nella PR. Risposte di Ale (8/12): tocco di TIRO senza finta e sprint su S
confermati; «secondo me il tiro fintato è più frequente, a volte capita che si finta e poi si passa la palla anziché tirare ma non saprei come gestirla»;
«in ripartenza i giocatori dovrebbero seguire gli schemi di apertura e dovrebbero essere meno di intralcio tra di loro»; «vai avanti con la PR perché voglio testare
tutte queste migliorie» (unione della PR #94 dopo la CI verde). Da provare: il Backbone in Opzioni → Prova dei tasti. Prossimo:
da scegliere con Ale tra finte nella carica più frequenti, ripartenza sugli schemi di apertura e v1.12 (F e G: niente tiro diretto
dentro i 6 m dopo un'espulsione, «alza e tira» dopo un fallo semplice fuori dai 6 m). Proposte aperte: tattica in parità, esultanza del portiere
dopo una parata, striscione «MILANO» → «RECCO», opzione del replay.
