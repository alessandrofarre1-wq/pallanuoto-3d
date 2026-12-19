## v1.34 — sotto porta (Claude Code)

Base v1.33, unita dopo la v1.35 (versione 1.35.0 invariata). Respinta, seconda parata e tap-in in `RESPINTA` (`taratura.js`), `vaSullaRespinta` e `sullaRespinta` (`ia.js`), presa della respinta in volo (`fisica.js`) e `o.tapIn` in `doShoot`. Con la v1.35: il tap-in è un tiro di polso con `power=0` (10-12 m/s) e `ball.tiroReplay.tipo==='tapin'`, utile per una scritta del replay; le varianti sotto braccio e controtempo del tiro teso non devono cambiarne la forza. Prova `npm run sotto-porta`, sonda `strumenti/sonda-respinte.mjs`. Il caso della boa fronte porta che tiene palla 8 s resta aperto. In `attacco-parita` la partita contro il pressing ora sono due (semi 57 e 58, stesse soglie): su un seme solo la quota dei passaggi al centroboa cambiava con il caso tra il 6,7% e il 12,5%. [Rapporto v1.34](versioni/v134-sotto-porta.md)

## v1.35 — esultanze e tiri sul movimento del portiere

In `src/varianti-tiro.js` vengono letti il movimento del portiere e le posizioni fisiche del braccio. Entrambi i tiratori usano lo stesso percorso in `src/tiri.js`. Per integrare la v1.34 di Claude, mantenere la sua gestione di respinte, uscite e tap-in. Le varianti della v1.35 riguardano il tiro teso ordinario. La prova in browser è `npm run gol-tiri-contesto`, le regole pure sono in `npm run gol-tiri-regole`. [Rapporto e immagini](versioni/v135-gol-controtempo.md)

## v1.33 — qualità sul telefono

Base v1.32, PR #114. I livelli grafici si scelgono in Opzioni. Il regolatore è in `src/grafica/qualita.js`. Le prove riproducibili sono `npm run qualita`, `npm run folla` e, dopo la build, `npm run qualita-telefono -- --no-build`. Rimane la verifica della fluidità su telefoni fisici. [Rapporto v1.33](versioni/v133-qualita-telefono.md)

## v1.32 — quattro visuali di partita

Base v1.31, PR #112. Le preferenze si cambiano da Opzioni anche in pausa. Il rapporto raccoglie inquadrature, casi di gioco, misure e verifica su telefono ancora aperta. [Rapporto v1.32](versioni/v132-visuali-partita.md)

## v1.31 — pubblico e vasca

La v1.31 nasce dal merge della PR #110. Il confronto visivo, la scena del gol e le misure sono nel [rapporto della versione](versioni/v131-pubblico-vasca.md). Resta la prova di fluidità su telefono fisico.

## v1.29 — Finte

Riallineata alla v1.28 di Claude (PR #111). Repertorio personale, muro e gesto del tiro sono descritti nel [rapporto v1.29](versioni/v129-finte.md). Restano i comandi I/J e la prova sul telefono.

## v1.25 — grafica della vasca

Da main v1.24 / PR107. Materiali, acqua, ombre statiche, ceramiche, reti e dintorni riveduti. Confronti ripetibili in `docs/verifiche/v125/`, rapporto in `docs/versioni/v125-grafica-vasca.md`. Il modello GLB di Ale è quello della v1.24. Misurare gli FPS sull’iPhone reale prima di attribuire miglioramenti di prestazioni. Leggere main e CI aggiornati prima di riprendere.

## v1.24 — correzione della regia dopo la prova di Ale

Base main95fe952/PR106 unita, branch `codex/v124-telecronaca-naturale`, package1.24.0. [Audit](telecronaca/audit-regia-v124.md), [verifiche](verifiche/v124/README.md), [rapporto](versioni/v124-telecronaca-naturale.md). Nessun nuovo TTS:2300frasi+477nomi originali conservati; curazione714preferred/835reserve/751archive,1549selezionabili su47eventi.

Proseguire da questo codice, non rigenerare il lotto v123. Runtime: budget comune passaggi/nomi, pausa nominale globale, esiti espliciti, timer esterno tempestivo per urgenze/finewarm e clip breve pronta per il solo rilascio; B preferisce un fatto nuovo della stessa catena e lascia perdere le parafrasi già dette da A. Cataloghi, MP3, identità, guardie, cache e gameplay invariati. Nessun merge/deploy.

I test di flusso usano eventi controllati e durate MP3 reali: non sono una partita o ascolto umano. L'integrazione prova invariabilità della partita/offline e la cattura live prova le scelte/tempi reali; leggere risultati e fase nel rapporto. Restano ascolto lungo/pronunce/iPhone, revisione delle riserve e la verifica degli argomenti composti; non attribuire qualità professionale ai soli numeri. Il piano principale di Claude (finte/I-J/06-07) resta intatto.

## v1.23 — 2.300 frasi registrate, regia e archivio offline

Base main2118074/PR105 unita. Branch `codex/v123-regia-telecronaca`, package1.23.0. Ale ha autorizzato circa25USD:1.910 nuove clip Algieba/Orus importate,2300frasi+477nomi; sorgenti/receipt/jobhandle privati in `/workspace/telecronaca-v123-generazione`, non rigenerare. Cataloghi v123, vecchi390+477 eoriginalev015 immutati. [Produzione](telecronaca/generazione-v123.json), [verifiche](verifiche/v123/README.md), [rapporto](versioni/v123-regia-archivio-telecronaca.md). La produzione incontrò il saldo esaurito:109vecchi job rifiutati al dispatch sono stati recuperati dopo che Ale ha ricaricato, preservando tutti gli output riusciti.

Regia: argomenti/varianti meno recenti, gol distinti protetti dal limite di famiglia, una sola analisi per catena nel tempo effettivo del replay, preferenza al gesto documentato. Quattordici eventi nativi nuovi, sempre osservativi. Archivio IndexedDB128MiB + RAM12MiB compressi/24MiB PCM; prepare soltanto scarica, warm legge locale. Test archivio2777MP3/duegiri offline e integrazione2328clip PASS; RNG1551,14corpi,70calls/148640tri invariati. Demo circa81s,23clip nuove, scena scritta. Report ASR distingue campioni e revisioni, non è ascolto umano.

La CI finale, i numeri dopo le rifiniture di dizione e lo stato merge vanno letti dalla PR dell’ultimoSHA. Nessun merge/deploy. Non ripartire da v0.50 né riaprire grafica/rig/IA. Restano ascolto lungo/pronunce/iPhone, altri agganci tattici/statistici/competizioni; niente nuove clip senza consenso e niente fatti dedotti dal testo.

## v1.22 — repertorio registrato e cache offline

Base e5b0adb / PR #104, ramo `codex/v122-telecronaca-repertorio`. Ale ha autorizzato 300 nuove clip (239 A / 61 B), tutte prodotte una volta/importate; 390 frasi registrate e 477 nomi riusati. [Rapporto](versioni/v122-telecronaca-repertorio.md), [misure per fase](verifiche/v122/README.md), [consenso](telecronaca/approvazione-v122.json), [produzione](telecronaca/generazione-v122.json). Vecchie 90 e JSON v0.15 intatti; nessun cambiamento a gioco/IA/controlli/grafica.

File principali: audio.js (compressi offline + LRU PCM), engine.js (candidato fissato durante warm), avvio.js (v122/cache), adapter.js/regia.js (avviso sul possesso pertinente), manifest/cataloghi v122, assembler, demo. Le nuove analisi replay contestuali ricevono relevance 2 nell’assembler, piano TTS congelato. Tutti i 33 tipi oggi emessi hanno audio proprio; altri temi dei 174 richiedono osservazioni ulteriori.

Lint/build/mirate e browser PASS: 418 file disponibili/72 PCM iniziali, cinque cold→played offline sullo stesso ID, nuovo Orus a 9 m, cognome, Salta, rosa e salvataggi. RNG 1551/14 corpi e 70 draw/148.640 triangoli identici. Stress di due giri offline: 697 eviction, PCM con riserva 25.164.864 byte entro 24 MiB, compressi/copia 8.627.908 entro 12 MiB. Stesso flusso CPU 120 s: 42 chiamate/39 testi contro 42/30. Non è ascolto umano o FPS iPhone; CI finale nella PR.

Sorgenti e ricevute private: /workspace/telecronaca-v122-generazione; **non rigenerare**. Piani/editoriale congelati prima della produzione; i rapporti distinguono fasi e misure. Restano ascolto lungo/pronunce/iPhone, crescita verso 2.300 (archivio+runtime 1.389 testi distinti), collegamenti tattici/competizioni. Nuovi lotti richiedono consenso. Non fare merge/deploy. Il commit iniziale 5d2127d era sola preparazione con CI esclusa; la PR finale include codice/audio e richiede CI verde sull’ultimo commit.

## v1.21 — telecronaca contestuale

Base main 13bd24b/v1.20; 32 frasi (16 A e 16 B) e 477 nomi generati dopo l'approvazione delle 509 clip, più 58 asset intatti. Sorgenti e ricevute private in `/workspace/telecronaca-v121-generazione`; manifest pubblici e [rapporto di produzione](telecronaca/generazione-v121.json). Nessuna API o chiave nel client.

Nuove guardie `subjectIds` e snapshot tecnici stabili dopo rimbalzo o muro. La chiusura del replay invalida anche il commento B del gol. Il selettore privilegia le frasi meno usate e usa un seme privato, senza toccare `rnd`. All'avvio di una nuova rosa si ricreano cache e motore con decodifica offline a 24 kHz: 118 clip e 15.030.720 byte, entro 24 MiB. Per i 25 nomi sotto 0,5 s, l'importer analizza una finestra estesa con silenzio e poi ripristina la durata originale; i LUFS dell'asset sono dichiarati null. Sorgenti preservate.

[Rapporto di 10 righe](versioni/v121-telecronaca-contesto.md), [verifiche distinte prima dell'audio, finali e di densità](verifiche/v121/README.md); esiti della CI sull'ultimo SHA nella PR. La demo per cercare i 477 nomi è verificata su mobile; la verifica ASR di un nome non certifica la fonetica nativa. Conservare tutto il lavoro di Claude v1.11–v1.20 e l'icona; nessun merge o deploy.

## Passaggio v1.11 — finte nella carica, stili di finta, cariche, tasti (Claude Code)

Base main `e9458b0` (v1.09), poi unito il main `cf48cc5` con la v1.10 di Codex (icona) senza toccarla; package 1.11.0 (il lavoro
era nato come v1.10). Cambia la partita (cariche più lunghe, finta nella carica del computer, portiere che abbocca alla finta
dietro la testa): misure e domande per Ale nel [rapporto](versioni/v111-finte-carica-tasti.md). Da conservare: `CARICHE`,
`FINTA_CARICA` e `FINTA_DIETRO` in `taratura.js`; `fintaNellaCarica` e la finta separata dopo di lei in `ia.js`; `a.poi` in
`updateActs` (`tiri.js`, il tiro del seguito parte a metà del ritorno del braccio); gli stili `mista`, `dietro` e `polsoTeso` e il
`braccioFisso` in `finte.js`; `prova-tasti.js` (mentre è aperta il controller non comanda il gioco); sprint su S; TIRO e SPRINT a
26 px. `startAct` risponde solo `false` (rifiutato): controllare `=== false`, non `!startAct`. Prova `npm run finte-carica` in CI.
Dalle prove della CI: in `aiCarrier` il blocco `versoPorta` (niente scelta generica del tiro prima di `VANTAGGIO.punta` o
`VANTAGGIO.unoZero` senza nessuno davanti), in `contropiedePortatore` la distanza di lato dal compagno che nuota davanti e in
`scattoUtile` lo scatto di chi sta davanti a chi porta palla (prova `attacco`). Prove adeguate, asserzioni invariate: `finte`
(scene con gli stili «di spalla» e «mezza», perché la regola dei 70 e degli 85 su 100 vale per gli stili senza verso o braccio
fisso), `finte-mano` («braccio teso e piegato» della mista), `ritmo-attacco` (partita nuova prima di ognuno dei due finali, come
`rigori-finali`: prima il secondo ereditava i cambi del primo). Il finale sotto di due è un solo seme di un fatto che riesce tre
volte su quattro (29/40 nella v1.11, 32/40 nella v1.09): una prova su più semi sarebbe più solida.
Nel piano (`proposte/spunti-ale-dicembre-2026.md`) le versioni scalano di uno: prossimo v1.12 (F e G, tiri liberi).

## v1.10 — icona illustrata

Base main e9458b0/PR92, versione1.10.0. Solo icone/manifest/riferimenti HTML e generatore; nessun cambiamento runtime3D. Ultima proposta con presa corretta dalla foto di Ale conservata in dati-sorgente/icone, esportata localmente in cinque PNG (886.358byte pubblicati). URL nuovi, identità PWA invariata; source non inclusa in dist. Lint/build/installazione PASS, immagini normali/adattive ispezionate; [rapporto](versioni/v110-icona-app.md), CI finale nella PR. Conservare integralmente la v1.09 sotto. Icone esistenti soggette ai tempi del sistema, nessun nuovo autosalvataggio o reload. Nessun merge/deploy.

## Passaggio v1.09 — corpo più naturale: dorso, palla dalla testa alla mano, busto protetto (Claude Code)

Spunti di Ale del 5-7 dicembre 2026, oltre ai 20 della consegna, con l'ordine proposto:
[spunti-ale-dicembre-2026](proposte/spunti-ale-dicembre-2026.md). Se Ale lo decide, la telecronaca (punto E) può farla Codex.

Punto 1 della consegna (`gameplay/CONSEGNA-CLAUDE-SPUNTI.md`, stato aggiornato lì), solo disegno: partita identica alla v1.07 e
regione POSE di `computePose` invariata (impronta `bd1833d8…`). Base consegna `67f875a`, poi unito il main `3f9bc4c` con la v1.08
di Codex (installazione come app) senza toccarla; package 1.9.0. Da conservare: `dorsoVista`/`DORSO_VISTA` fuori dalla regione POSE
in `grafica/pose.js` (il dorso disegnato esce in 0,3 s; memorie `p.dorsoVista`, `p.dorsoS`, `p.Jd`), la pesca con
`PESCA`/`DAVANTI_VISTA` (palla fuori dall'acqua lungo tutta la pesca, dalla testa alla mano in 0,15 s, `T.pescaGesto`),
`residuoProtezioneVista` in `grafica/gesto-vista.js` e `PROTEZIONE_TIRO` in `grafica/tiro-plask-vista.js`. Prova
`npm run naturalezza` in CI (soglie e prima/dopo nel [rapporto](versioni/v109-corpo-naturale.md)); strumenti `sonda-naturalezza` e
`sequenza-naturalezza`. Restano, perché cambiano il gioco: cariche corte (passaggio dal nuoto 0,18 s, con la palla protetta 0,08 s,
tiro di polso 0,04 s), giri del fronte della fisica a 630°/s, sfarfallio tra disteso e dritto. Prossimo punto della consegna: boa,
passaggio e gioco senza palla.

## v1.08 — installazione PWA online, senza cambi al gioco

Ale richiede installazione Android/iPhone per togliere la UI di Chrome nella finestra dell'app. Base mainbe8ba35/v1.07 (PR90unita), ramo codex/v108-installazione-pwa, package1.8.0. Manifest standalone relativo, icone e Informazioni con istruzioni/prompt; margine speciale iOS circoscritto, Android safe area preservata. Nessun worker, cache, offline, reload, migrazione salvataggi o modifica a gioco/IA/audio/modelli. [Rapporto](versioni/v108-installazione-pwa.md); mirate/lint/build PASS, CI finale nellaPR. Installazione fisica Android/iPhone da verificare dopo pubblicazione. Conservare separatamente il lavoro gameplay e la consegna20spunti sul ramo codex/consegna-spunti-claude-20261205. Nessun merge/deploy Codex.

## Allineamento v1.07 dopo PR89

Main43b7246/v1.06 di Claude integrato nel ramo codex/v107-gioco-tattico, package1.7.0. Conservare integralmente mani/esultanze, Plask, giro tiro, allontanamento/interferenza e taratura arbitrale. Unico conflitto funzionale in statistiche risolto tenendo sia scarto effettivi sia motivi espulsioni/rigori. Vecchio campione16gare su v1.05 e CI d2dfed0 (fallita transizione attacco) NON sono verifiche finali. Leggere [rapporto v1.07](versioni/v107-portiere-parita-integrazione.md) e PR per misure sul combinato. Nessun merge/deploy.

## Passaggio v1.06 — primo incremento dagli spunti tecnici

Base main433b2f4/v1.05; branchcodex/v106-gioco-tattico, package1.6.0. [Audit20spunti](gameplay/spunti-telecronache-audit-v106.md), [rapporto](versioni/v106-lettura-portiere-parita.md). GK da osservazioni visibili, occlusione3D e sagoma passiva; muro fisicamente disponibile, numeri relativi e parità ridotta coerenti, ctrl e rientri preservati. Nuovi test portiere-percezione/numeri-gioco/gioco-tattico. Mirate Node PASS, integrazione/campioni/suite finali da leggere nellaPR, senza confondere fasi. Base8gare interrotta dopo3senza riepilogo; nuovo campione accoppiato semi4–11 con checkpointesterno e buildv1.05 immutabile. Non aggiungere asset o fingere fatti tutti20interventi: limiti e backlog nell'audit. Nessun merge/deploy.

## Allineamento finale v1.05 dopo PR87

Durante la chiusura è stata unita PR87 (main `93d3ef4`), mentre il candidato della telecronaca `0cb64f0` aveva già CI105/105 e suite locale104/104 verdi. Unione del nuovo main senza modificare il suo codice grafico; unico conflitto documentale in PASSAGGIO-CODEX risolto conservando entrambe le consegne. Package1.5.0 per distinguere la release1.04 di Claude. Il lotto audio v104 rimane congelato con ID, hash, byte e registrazioni identici: è il pacchetto della telecronaca incluso nella release1.05. Le misure iniziali nel rapporto e in verifiche/v104 precedono questa unione; le verifiche finali del codice combinato e la CI dell'ultimo SHA sono nella PR88. Nessun merge della PR88 o deploy da parte di Codex.

## Passaggio v1.05 — telecronaca più presente

Base main dec2b41 / PR86 unita, package 1.4.0, ramo `codex/v104-telecronaca-continua`.
[Rapporto](versioni/v105-telecronaca-continua.md), [fasi e numeri](verifiche/v104/README.md).
58 clip locali Algieba/Orus: 26 riusate identiche, 32 nuove; 1.075.352 byte MP3, cache browser 14.923.272 byte.
Nuovi passaggi confermati e tiri/legni/scatto/sanzioni, frequenza normale più presente, B dopo A in finestre tranquille.
Stesso flusso CPU 120 s: 5 → 23 chiamate, 7,871 → 27,648 s di parlato temporizzato; in quel campione nessuna B.
Integrazione reale gol/replay/offline e tre stati Opzioni PASS, 14 corpi/417 RNG identici, 67 draw/148.999 triangoli.
Core, adapter, runtime storico e continuità PASS; suite complete e CI finale nella PR. Gameplay/GLB/rig/viso invariati.
Non fatto: nomi/statistiche/competizioni pronunciate, audio massivo, ascolto lungo e iPhone fisico. Nessun merge/deploy.
## Passaggio v1.04 — viso con i denti e sette esultanze dal pacchetto v12 (Claude Code)

Base `bb9da9f` (main v1.02), ramo `claude/gracious-rubin-rcvklk`, package 1.4.0: la v1.03 è la PR86 di Codex (telecronaca nelle
Opzioni), unita in main prima di questa e poi in questo ramo (`dec2b41`); i due rami si toccano solo in versione e documenti. [Rapporto](versioni/v104-viso-esultanze.md). Solo
disegno: `aspetto --confronta` dà la partita simulata identica alla v1.02. Il modello del pacchetto v12 **non** sostituisce il nostro.

- `src/grafica/modelli/pallanuotista.glb` nuovo, SHA `599e6f2d…` (prima `8fd658a8…`), da `strumenti/viso-v12.mjs` (file v1.02 +
  pacchetto in `dati-sorgente/modelli/pallanuotista-v12/`, con manifest e SHA): cambiano solo interno della bocca e denti (dato
  `_bocca`, 423 triangoli), le forme `bocca_aperta`, `bocca_larga`, `sorriso_d`, `sorriso_s` e le normali di tutte le 18 forme (forme
  sparse: file da 4,5 a 2,95 MB). Corpo, rig, pesi, immagine invariati. `tiro-registrato` e `rig-mani-v073` controllano SHA e
  provenienza; `riserva-indici.json` rigenerato (`riserva-leggera.mjs` lascia fuori la bocca). `corpo.js` colora denti e interno,
  `espressioni.js` `BOCCA_MAX=0.75`. Il corpo suddiviso dell'esultanza (`corpo-hd.js`) passa da 16.592 a 16.779 triangoli.
- `src/grafica/esultanza-registrata.js` con `dati/esultanze-v12.js` (da `strumenti/estrai-esultanze-v12.mjs`): sette esultanze del
  marcatore, applicate da `pose.js` sulle sole ossa disegnate e su `p.Jv` mentre `statoReplay()` è in diretta o replay del gol;
  scelta con un hash di giocatore e numero del gol (mai `rnd`), `window.__esultanza` nelle prove. `esultanza-vista.js` passa
  l'inviluppo dei polsi (`inviluppoEsultanza`) ad `applicaPrimoPiano` di `replay-camera.js`, che con l'inviluppo usa
  `posizioneMinima` (nuova opzione `sicurezza`); senza corpo vero resta la posa e la camera della v1.00. `acqua-eventi.js`: evento
  `schiaffo` (mano sull'acqua a più di 1 m/s nell'esultanza, stessi `LIMITI`).
- Prove: `replay-v048` fa girare le sette esultanze nei 18 casi e controlla che in primo piano ci sia davvero la clip scelta.
  `esultanza-mano` (dentro `npm run tiro-registrato`) non misura più la posa calcolata con il palmo alzato oltre 0,8 in avanti: confronta
  palmo e polso delle sette esultanze, destro e mancino nei due sensi, con la clip del pacchetto caricata nel browser (entro 4° e 2°;
  misurati 1,63° e 0,13°), e tiene la mano alzata sopra la testa con il polso sotto i 15° nel «braccio alzato». Foglio
  `node strumenti/esultanze-foglio.mjs [--mancino] [--dir=-1] [--clip=N]` (sei foto e misure per esultanza, in
  `tests/screenshot/esultanze/`, ignorata da git).
- Non toccati: regole, IA, controlli, fisica, telecronaca, arena, pubblico, arbitro, clip Plask del tiro.

## Passaggio v1.03 — telecronaca visibile nell’URL normale

Ale non vedeva l’opzione dopo il merge85. Mainbb9da9f/v1.02 è pubblicata (CI323verifica+pubblicaSUCCESS): era il flag1 a nascondere
il pannello. Ora default disponibile, voci opt-in; zero runtime/osservatori/timer/download vocali prima dell’attivazione. Flag0
come veto assoluto, preferenze conservate. Versione1.3.0, ramo `codex/v103-telecronaca-opzioni`.
[Rapporto](versioni/v103-telecronaca-opzioni.md), [prove](verifiche/v103/README.md). Mirata browser3statiPASS: URLnormale+checkbox
spenta, veto con preferenzavera, voceattivasenzaflag;14corpi/417RNG identici,67draw/148.999tri,26clip da pulsante e offline.
Suite e CI complete sull’ultimoSHA nellaPR. Nessuna nuova TTS, modifica al gameplay o asset; nessun merge/deploy.

## Passaggio v1.02 — Algieba e Orus registrati, varianti locali

Ale ha approvato **opzione A: Algieba cronista / Orus tecnico**, preset `google/gemini-3.8-flash-tts`.
[Decisione e campione](telecronaca/voci-scelte.md), [rapporto v1.02](versioni/v102-telecronaca-voci-varianti.md),
[registro prove](verifiche/v102/README.md). Base main2460c10/PR84, ramo `codex/v102-telecronaca-voci-varianti`, package1.2.0.
Runtime ora con26nuoveclip (19A/7B),530.776B MP3/43,512s, sidecar con guardie e abbinamento ID/voce/testo esatti; vecchi4Qwen solo
archivio. Originale798 e base1.011 integri;14testi nuovi=1.025distinti. Importer offline dry-run/atomico, nessuna generazione in gioco.
Browser PASS:26preload,7.410.504B decodificati,67draw/148.999tri,417RNG e14corpi identici su30s; gol→replay stessa catena e3eventi
nativi offline, zero richieste esterne. Generati26piccoli job,825caratteri; stima prudenziale0,35136USD non fattura, produzione massiva
non autorizzata. Suite102/102PASS in27,7min; lint finale e integrazione dopo rifinitura diagnosticaPASS. CPU120poll:p95 0,5ms,
max7,2ms; foto Opzioni corretta. Aspetto giocoPASS0/7117,0/5500,0/1341;6fotoPASS max149.139tri. Verifica immagini localeFAIL
4,78/0,59/1,12/1,70/1,35%, già nella classe di scarti nota su main; ispezionati, riferimenti/tolleranze invariati. CI ultimoSHA nellaPR.
Nessun merge/deploy.

## Passaggio v1.01 — primo incremento telecronaca dinamica (Codex)

PR84: prima CI47219566440 fallita all'avvio dell'integrazione per build `dist` assente (portiere usa createServer).
Pipeline corretta con build esplicita prima di `--no-build`; preflight del test rifiuta subito dist mancante.
Verifica negativa e build+integrazione locale PASS. Workflow ora100passi; giro99passi documentato come fase precedente.
Runtime invariato; esito del nuovo SHA nella PR. Nessun merge/deploy.

Base main `3cb4bee5756e22d72863e87ed51a82cffbe390b2` (v1.00/PR83), ramo `codex/v101-telecronaca-dinamica`, package **1.1.0**.
Leggere [rapporto](versioni/v101-telecronaca-dinamica.md), [architettura](telecronaca/architettura.md) e [backlog](telecronaca/backlog.md).
Esultanza dal vivo, tre riprese e dintorni v1.00 di Claude sono conservati.

- Originale di 798 frasi / 174 eventi intatto: SHA-256 `bdf4519542bde9bbb6a0d415e74db9323c7855a238e2d27728a66fcf3f7944f3`.
  Audit: 73 allow, 666 guarded, 59 disabled. Mapping: 18 supported, 79 derived, 61 instrumentation, 16 unavailable.
  Aggiunte 213 frasi (149 A / 64 B), inventario 1.011 testi e 448 fatti noti: non sono tutte clip o categorie attivate.
- `src/telecronaca/`: adapter, snapshot, memoria, regia, selettore, scheduler e audio. Timer da 250 ms separato dal rendering;
  tre hook in sola lettura in tiri/regole, nessun consumo RNG. Il getter puro `replay.osservaReplay()` evita la pulizia del getter
  della regia. Eccezioni isolate. A chiama; B risponde alla stessa catena in pausa/replay. Gol e sanzioni urgenti interrompono B;
  serie dei rigori controllata separatamente da risultato regolare. TTL, cooldown e nessuna sovrapposizione.
- `?telecronaca=1`, poi Opzioni per attivazione, volume e frequenza; `debugTelecronaca=1` mostra la diagnosi nel menu.
  Flag spento: nessun motore, timer o download vocale. Quattro clip intere (gol, parata, time out, replay B), testo e voce esatti,
  senza frammenti di nomi/numeri o TTS in partita. Clip mancante silenziosa; volume voce separato, fischio/bip preservati, cache 24 MiB.
- Verifiche specifiche: 24 core / 16 dati / 18 audio / 14 adapter PASS. Browser: 30 s identici su 14 atleti, palla e statistiche,
  417 chiamate RNG, 67 draw / 148.999 triangoli nella stessa scena, quattro clip da 106.356 B / cache da 2.185.528 B.
  Gol A → replay B senza rete, pausa e on/off verificati. La prima fixture replay non forzava la registrazione: corretto solo
  l’harness, senza allentare assert o cambiare regole.
- Build: dist 37.107.756 → 39.907.497 B; JS iniziale 6.344.029 → 6.353.316 B, gzip 2.423.881 → 2.427.516 B;
  CSS 94.326 → 95.184 B. Catalogo differito circa 353 KB. p95 Node dei giri di chiusura 0,231–0,341 ms su 150 eventi:
  non FPS iPhone. Vincoli Ale invariati: meno di 100 chiamate e meno di 150.000 triangoli, anche con due cambi e replay.
- Due demo da 72,288 / 73,104 s su copione inventato, con ASR, ricette e hash. Otto piccoli job TTS e quattro ASR,
  stima circa 0,177 USD, non fattura. Voci originali da descrizione, non clonate né approvate. Pronunce, compreso Nagy,
  e identità vocale persistente non certificate. La produzione audio massiva richiede approvazione di Ale.

**Verifiche locali:**99passi attraversati:97PASS/2FAIL; i due fallimenti sono chiusi nel giro finale mirato8/8PASS.
Confronto immagini verso riferimenti FAIL anche su main, con gli stessi scarti; confronto diretto senza regressione (tre scene identiche,
una differenza massima1/255, menu solo versione). Nessun riferimento aggiornato. Dettagli/log: [verifiche](verifiche/v101/README.md).
Aspetto fotografie PASS: sei viste, massimo149.139triangoli. CI del commit pubblicato: esito nella PR; sei partite standard una volta in CI.
Una sola Chromium pesante locale. Non dichiarare verdi i confronti verso riferimenti: il FAIL di base è documentato separatamente.

**Rinviato:** circa 1.289 testi verso 2.300, clip/voci e pronunce definitive, letture tattiche aggiuntive, episodi unici di superiorità,
digiuni, Competition Context, qualificazioni/titoli/precedenti, installazione offline completa e misure iPhone. Non usare il conteggio
delle espulsioni come denominatore delle opportunità di superiorità, né inventare statistiche individuali o meriti da preset tattico.
Fisica, AI, controlli, camera, SPEED, 14 corpi, rig, Plask, viso, logo C e CAMBI invariati. Nessun merge/deploy.

---

## Passaggio v1.00 — esultanza in diretta, replay in tre riprese, dintorni di Punta Sant'Anna (Claude Code)

Base `7ea1979` (main v0.99), ramo `claude/gracious-rubin-rcvklk`. [Rapporto](versioni/v100-replay-esultanza-recco.md). Solo disegno e
regia: `aspetto --confronta` dà la partita simulata identica alla v0.99.

- `replay.js`: `TEMPI_REPLAY={gol:0.6,diretta:2.4,clip:7.0,attesaGol:2.6}`; `statoReplay()` ha anche `eta` ed `esultanza`
  (diretta dopo 0,6 s); `richiediSaltoReplay` vale già nell'esultanza. Il mondo continua nella diretta (dentro i 2,6 s regolamentari),
  si ferma solo nelle riprese (`trattieniMondoReplay`, invariato).
- `replay-regia.js`: clip fissata allo stacco dell'esultanza (`preparaClipReplay` se l'ultimo campione è entro 120 ms), primo piano
  dal vivo (`grafica/esultanza-vista.js`), poi le riprese con lampo a ogni stacco e sigla (`siglaReplay`) prima e dopo il replay.
  Un buco nella registrazione svuota solo l'archivio circolare (`svuotaArchivioReplay`), mai la clip fissata.
- `grafica/esultanza-vista.js` (nuovo): camera del primo piano per il solo fotogramma disegnato, numeri e mirini nascosti e
  ripristinati; marcatore suddiviso (`grafica/corpo-hd.js`, nuovo: 8366 → 16.592 triangoli, stessi vertici/uv/pesi/forme del viso)
  solo se la scena senza pubblico resta sotto `ESULTANZA_HD` (136.000 − 4000 di margine), una scelta per esultanza.
- `grafica/replay.js` e `grafica/replay-camera.js`: `RIPRESE_REPLAY` (tv 2,8 s, linea 2,2 s, porta 2,0 s di schermo) con
  rallentatore per ripresa; `preparaVistaReplay`/`applicaVistaReplay` scelgono angolo e quota liberi dai corpi per linea e porta,
  camera sempre sopra la vasca, fit prospettico traslato (`posizioneMinima` con `giuria:false`); la linea evita la direzione della TV
  (`direzioneTV`: sotto `diversa` 0,6 rad costa `pesoDiversa` per radiante, è una preferenza; al rilascio la prova chiede
  almeno 0,4 rad tra le tre riprese, misurati almeno 0,48). `ripreseReplay()` e `ultimaRegiaReplay()` per prove e interfaccia.
- `replay-ui.js`/`stile.css`: `mostraReplay(info,modo,riprese)` con modo `gol` (badge GOL dorato, niente barra) o `replay` (badge,
  «2/3 · LINEA DI TIRO», tacche); `#replaySigla` fuori dal dialogo, z-index 36, senza tocchi. Il filtro dei tasti in cattura
  controlla `e.target instanceof Node` prima di `el.contains`: la scritta GOL compare anche nelle partite senza disegno della
  verifica e il giocatore finto manda i tasti a `window` (prima della correzione «Failed to execute 'contains' on 'Node'»).
- `grafica/dintorni.js` (nuovo) e `scena.js`: un oggetto per mare, scogli, paese, Appennino, Portofino e cielo (circa 1100 triangoli,
  prende il posto di `scene.background`); nebbia 90/520 m; hash fisso al posto del caso (la sequenza di `rndGrafica` non cambia).
  Le tre tele si dipingono con il processore (`pennello()`, `willReadFrequently`): con la tela accelerata da SwiftShader l'atlante
  lontano costava circa 25 s a ogni apertura della pagina nelle prove (apertura 3,6 → 28 s; ora 4,0 s).
- `menu.js`: il risultato a fine partita aspetta anche la diretta del gol sulla sirena che precede il replay.
- Prove: `tests/replay-v048.mjs` riscritta per il nuovo ordine (esultanza, tre riprese, leggibilità in 18 scenari, budget anche
  nell'esultanza con il modello suddiviso); `tests/replay-ui-v047.mjs` estesa ai due modi, alle tacche, alla sigla e al tasto
  inviato alla finestra; `tests/gioco-fermo-v050.mjs` aspetta l'inizio del replay invece di 1,2 s fissi. `arena.js` (striscione
  «MILANO») non toccato.
- Immagini di riferimento di `npm run verifica` aggiornate dopo il controllo dei confronti (erano della v0.91, prima del pubblico 3D,
  dell'arbitro e dei dintorni), il menu di nuovo dopo l'etichetta «v1.00»: ora la verifica locale le trova identiche (nell'azione
  può restare qualche decimo di punto per la notizia «GOL!» che sfuma con l'orologio vero). Nella CI di GitHub, senza i caratteri aggiuntivi, il menu
  differisce già del 4% (anche nella v0.99): lì restano avvisi non bloccanti.
- Le partite della verifica con il giocatore finto non sono più uguali a quelle della v0.99: la scritta GOL dell'esultanza azzera e
  ferma i suoi tasti come prima il replay. Le partite senza comandi sono identiche.
- Tempi della CI: le macchine di GitHub cambiano da una corsa all'altra (sul commit `6f69fec` ogni passo era 1,5-1,8 volte più
  lento della CI della v0.99, sul `32e6f82` la verifica ha impiegato 13,0 minuti contro 10,4). Prima di cercare un rallentamento
  nel gioco confrontare un passo semplice come `portiere`; qui una partita intera senza disegno costa 81,7 s nella v0.99 e 80,2 s
  nella v1.00.
- Versioni dalla v1.00: `npm version 1.N.0 --no-git-tag-version` (v1.01 = `1.1.0`, v1.10 = `1.10.0`: semver non ammette lo zero
  davanti). `vite.config.js` mostra sempre due cifre dopo il punto («v1.00», «v1.01»; prima toglieva solo lo `.0` finale e la
  1.0.0 sarebbe comparsa come «v1.0»).

---

## Passaggio v0.99 — beduina, sciarpa e avambracci senza salti (Claude Code)

Base `db6cb8f` (main v0.98), ramo `claude/gracious-rubin-rcvklk`. [Rapporto](versioni/v099-beduina-sciarpa.md). Solo disegno:
`aspetto --confronta` dà la partita simulata identica alla v0.98.

- `grafica/schiena-vista.js` (nuovo): linea del tempo di beduina e sciarpa (0 presa, 1 rilascio, 2 fine chiusura), pose chiave nel
  sistema del busto, palmo dalla pronazione attorno al gomito disegnato (`palmoDaGomito`). `THROW.beduina/sciarpa`, `p.ballW`, tempi e
  punto di rilascio del gioco invariati; nella sciarpa la mano disegnata al rilascio è spostata di 10 cm (`scarto`) e il
  `raccordoVista` già esistente unisce la palla disegnata a quella vera. Con TIRO tenuto (atto senza carica) la frusta parte dalla
  posa caricata. La rovesciata resta sul percorso generico.
- `grafica/pose.js`: in `articolaVista` i due gesti prendono giro del busto, mano, gomito, palmo, polso, busto in avanti e testa da
  `posaSchiena`; niente rientro verso la posa precedente (la chiusura torna da sé alla remata).
- `grafica/corpo.js` (tutte le braccia): oltre ±120° l'avambraccio resta dalla parte da cui arriva e gira al massimo di
  `ROT_VEL` = 30 rad/s (`B.angolo`, `dt` passato a `braccio`). Prima saltava da un estremo all'altro: 722 salti in 25 s di partita,
  ora 0.
- Verifica del lavoro v0.93-v0.98 nel rapporto: **espulsioni 23,0 a squadra** (v0.92 10,6, vero 11); 8,3 a squadra per
  interferenza sul tiro libero: `autoBatti` (v0.94) fa ripartire chi batte appena si muove, l'autore del fallo è fermo nel fischio
  (`fermoFallo`) e `controllaInterferenza` 0,18 s dopo lo trova entro 1 m (probabilità 0,45). Non corretto: proposta ad Ale.

---

## Passaggio v0.98 — rigori-finali ripetibile

Base636f4bb dopo mergePR80. [Rapporto](versioni/v098-rigori-finali-stabili.md), [prove](verifiche/v098/README.md). Il fallimento successivo è del test casuale80frame; stessa produzione c9779a2 già95/95verde. Freshseed192 (RNG iniziale1, reset192 e nuova partita) riproduce respinta libera1,05387m/s all80, chiusura fisica al82/penT2,31667. Solo tests/rigori-finali.mjs, versione0.98.0 e documenti; src/public invariati. Attesa esito max4s, vecchi assert conservati, esito fisico/penT<11 escludono watchdog. Non anticipare la chiusura nel gioco: palo-gol/deviazioni restano valide. BaselineFAIL→PASS e altri semi nei log; CI completa dell’ultimoSHA nella PR. Nessun merge/deploy.

---

## Passaggio v0.97 — pubblico 3D e arbitro inquadrato (Codex)

Leggere prima [rapporto](versioni/v097-pubblico-tridimensionale.md) e [verifiche/fasi](verifiche/v097/README.md). Base main `75ba90f` (PR79/v096 unita), ramo `codex/v097-pubblico-tridimensionale`, release0.97.0. Questa è una nuova PR dopo79, non una riapertura di096. Ale rifiuta i tifosi piatti e la perdita di dettagli; autorizza una regia utile per l’arbitro. Il testo v096 più sotto resta storico.

Sostituiti i390impostori con massimo130personaggi3D, quattro GLB originali, cinque livelli di dettaglio,23ossa/34clip per ciascuno, PNG originali condivisi. Il livello4000 protegge tutti i triangoli di testa/mani e raccordo; l’originale è byte esatto e torna da molto vicino. PaletteHalf/60Hz per le figure lontane, errore conservativo≤1,569mm. Budget dinamico: i personaggi possono perdere dettaglio nelle scene pesanti e le figure lontane piccole possono essere escluse. Non reintrodurre planes o densità390 per riempire le tribune. Pedate/file vuote adattate alle gambe delle pose originali, non viceversa.

Arbitro sul bordo lontano a y0,30/z−13,55: 1984tri da lontano,7864originali da vicino, stessi23giunti/8clip/materiali/cartellini. Camera TV unica con apertura graduale ai segnali, ritorno all’azione, palla entro fascia utile. Può uscire lateralmente all’estremità opposta. Nessuna visuale tagliata in diretta, nessun arbitro sospeso sopra l’acqua.

14corpi dei giocatori/rig/pesi/Plask/viso conservati. Sfere conservative per il normale culling dalle influenze ossee, cache condivisa senza scan dei vertici perframe. Callback comune di disegno applica LOD/budget dopo le pose del replay ANCHE al primo draw; aggiorna le due comparsePerReplay anche se c.visibile fisico è giàfalse. Non sostituire con comparseVisibili nel draw storico. La regressione controlla16corpi e240vertici in questo caso. Palla: stesso raggio/materiale/fisica,720tri se piccola, originale1472 nei primi piani, isteresi36/40px. Non ridimensionarla.

Vincoli Ale invariati: <100chiamate/<150000tri iPhone, due cambi e replay compresi,14corpi. Nessuna deroga. Il test costumi mantiene69/148734 sulla scena escluso il nuovo pubblico e aggiunge il totale effettivo100/150000. Nessuna baseline/tolleranza screenshot modificata. Un solo Chromium locale pesante; sei gare standard una volta nella CI finale, verifica locale --partite=0. Test selettivi e risultati CI distinti nei documenti. FPS/memoria sul telefono fisico non misurati. Nessun merge/deploy. Nessuna modifica IA/regole/controlli né nuovi esperimenti sul volto.

---

## Passaggio v0.96 — continuità dell’azione e ambiente animato (Codex)

È un’estensione della **stessa PR79, versione 0.96.0**. Base originaria `6f509a69`; prima consegna della PR sullo SHA `104e458`. Preparazione nel worktree locale `codex/v097-azione-completa`, pubblicazione nel ramo della PR `codex/v096-continuita-azione`: non è una release v0.97. Ale autorizza movimenti, IA, controlli e grafica, poi aggiunge il pacchetto ZIP di tifosi e arbitri. Leggere [rapporto](versioni/v096-protezione-fluida.md) e [verifiche](verifiche/v096/README.md) per fasi, SHA ed esiti finali.

Protezione visuale: 36/36 casi contro 12/36 della v0.95, con convergenza verificata e `J`/`ballW` invariati. Ricezione visuale: 24/24 contro 0/24 della base `104e458`; mano a 1,267 m/s, escursione 10,99 cm, `J`/`ballW` invariati. Queste misure riguardano le scene controllate, non certificano la naturalezza di ogni azione.

IA: rientro sul posto attuale in parità, conservando `p.i` in superiorità; 436/436 contro 374/436, con 96 assert del 6 contro 5 invariati. PASSA anticipato: 49 scene e 8 calibrazioni fisiche per passaggi tesi/morbidi, mani D/S e due versi. La base fallisce il **primo caso**, con 0 passaggi contro 1 atteso: non dichiarare 0/49.

Materiali: oltre 10 finiture differenziate sulla stessa mesh e sullo stesso atlante. Il controllo dei buffer conferma la geometria originale prima dell’integrazione degli asset. Il nuovo pubblico usa 390 impostori ricavati da 4 GLB, 9 gesti e 16 fotogrammi per gesto: un atlante 3072 × 2592, 1.956 triangoli comprese 98 pedane. Non integrare direttamente il `crowd.js` allegato: supererebbe 400.000 triangoli. Preparazione riproducibile con `strumenti/prepara-folla-v096.mjs`, con hash delle fonti; prova Node della folla PASS.

Un arbitro: 1.984 triangoli, skin da 23 ossa, 8 clip, 3 materiali e PNG 2048² con byte originali identici. Preparazione con `strumenti/prepara-arbitro-v096.mjs` e hash della fonte. L’animazione ascolta il vero wrapper `cronaca.annuncia` e riceve i metadati come terzo argomento del listener, senza cambiare le regole. Prova Node dell’arbitro: 40 controlli PASS.

Prima dei nuovi asset: 20/20 suite PASS in 3,8 minuti. Prima CI su `104e458`: 66 PASS, poi fallimento della fixture boa; corretta preparando due difensori prima del disegno, con soglie e 40 fotogrammi invariati, poi 48 casi boa PASS. Estensione:7/7suite PASS,6segnali WebGL PASS; aspetto completo per fasi PASS, gambe0/7117,0/5500,0/1341. iPhone64/135940, viste fino148948tri, due cambi73/142752, replay54/140230. Cinque screenshot locali FAIL ispezionati (riferimenti/tolleranze invariati); CI91comandi e6gare sull’ultimo SHA nella PR. Non trasferire alla nuova estensione i vecchi risultati di aspetto o budget della sola protezione.

Giocatore GLB SHA256 `8fd658a8a89ad0dd242100133daf920eb6cfa492af8f39e95f6ff92124ba6745`, rig, pesi, Plask e volto invariati; nessuna nuova prova facciale. Camera unica, SPEED 1, logo C e CAMBI conservati. Vincoli: 14 corpi completi, meno di 100 chiamate e meno di 150.000 triangoli anche durante due cambi e replay. FPS su iPhone fisico da Ale; qualità professionale non certificata. Riferimenti e tolleranze screenshot invariati; sei partite standard solo nella CI finale, una Chromium pesante alla volta. Nessun merge o deploy.


Aggiornamento CI88a55c7:57comandi PASS, poi la vecchia fixture uomo-in-piu chiamava lo schema con palla già all’Ungheria (diagnosi locale confermata). Corretto solo il test: seme del gioco in window.__rnd separato dagli UUID Three e scena a possesso fermo mantenuta per frame, come uomo-v092; niente callback/replay/rigore precedente. Tutti gli assert/soglie conservati; prova uomo completa locale PASS. Produzione invariata rispetto88a55c7; nessuna nuova simulazione locale. La CI completa viene ripetuta dopo la correzione della fixture, con le sei gare previste dal workflow in ogni run; non sono una nuova taratura. Esito dell’ultimo SHA nella PR79.

---

# Passaggio WATERPOLO7 — v0.95 blocchi e spazi (Codex)

Base main abc41b40(PR77v094 unita, CI46261556373 verde), ramo codex/v095-blocchi-e-spazi, versione0.95.0. Leggere main/PR/CI/diff prima di altro lavoro. [Rapporto](versioni/v095-blocchi-spazi.md), [verifiche](verifiche/v095/README.md). Preservare vecchi worktree.

Correzioni mirate: blocco spontaneo solo già vicino, P anche col punto e copertura reale preventiva, corsia vacata e passaggio laterale del tagliante, uscita con spazio/linea realmente praticabili e ripiego fermo che rivaluta. Ricezione del bloccante conclude se marcatore davvero superato; aiuti e portiere conservati. AntiABA escluso soltanto per contrasto effettivo, non marcatura vicina. Boa già corretta nelle occasioni aperte; nessun bonus per gonfiare il numero dei servizi. Quattro uscite con passaggio/presa/tiro contro0sul codice precedente, otto chiusure rispettate; scene distinte dal campione in partita.

GLB/rig/pose/UI/controlli e parametri globali tiro/velocità invariati. Sempre<100calls/<150000triangoli anche2cambi/replay,14corpi. Nessuna nuova prova facciale. Riferimenti/tolleranze screenshot invariati. Campione e CI effettivi dell'ultimoSHA nelle verifiche/PR, nessun risultato del candidato trasferito al finale. Una sola Chromium pesante, sei gare standard solo nella CI finale. Nessun merge/deploy.

Ultime correzioni emerse nelle partite: la copertura centrale può ricevere palla e restare selezionata senza annullare il P, poi mantiene il proprio compito durante il blocco. La semplice circolazione CPU rispetta preparatori e bloccante anche durante la sosta; occasione palese, boa e scelte umane prevalgono. Il bloccante usa lo sprint esistente per uscire se spazio e stamina lo permettono. Dopo un servizio effettivamente partito, il riferimento tattico resta valido fino al tempo di volo più la finestra di ricezione; nessun tempo aggiunto al possesso, intercetto/cambio possesso lo annullano normalmente.

Prove per fasi: 82/82 prima delle ultime correzioni, poi 7/7 mirate e 3/3 controlli; sul runtime definitivo 9/9 suite interessate e tre controlli Node PASS, lint e aspetto completo PASS. Due gare diagnostiche accoppiate: blocchi con ricezione/tiro 0/0 → 3/3, ritorni senza progresso 23,18% → 16,06%, tempo schierato con una coppia sotto 1 m 6,32% → 4,85%; servizi boa 78/850 → 89/872. Dati misti: altre entrate con ricezione/tiro 3/2 → 2/1; gol/tiri 28/70 → 25/66. I tre tiri dal blocco sono tutti nel seme 33. Nessun bilanciamento generale da due gare. Sequenza vera: servizio, presa, tiro respinto e recupero difensivo; nessun contatto del blocco osservato in quella specifica sequenza.

iPhone nelle scene finali: foto fino a 56 chiamate / 146336 triangoli, due cambi reali 68/139200, replay 49/136678; 14 corpi completi più due comparse nei cambi. Cinque confronti immagini bloccanti locali FAIL e ispezionati, riferimenti/tolleranze invariati; CI screenshot non bloccante già su main. CI completa dell'ultimo SHA nella PR. Nessun merge/deploy.

---

# Passaggio WATERPOLO7 — v0.94 attacco, riprese e finali (Codex)

Base main `db79a335` (PR76 v0.93 unita da Ale, CI75/75). Ramo `codex/v094-attacco-e-passaggi`, worktree `/workspace/pallanuoto-v094`, versione0.94.0. Riallineato il29novembre2026: main invariato, vecchi worktree preservati. Prima di altro lavoro leggere main/PR/CI/diff e [CLAUDE](../CLAUDE.md), [rapporto](versioni/v094-attacco-passaggi-finali.md), [verifiche](verifiche/v094/README.md). Esiti completi dell’ultimo SHA nella PR; nessun merge/deploy.

Mira manuale sullo schermo per controlli/indicatore, cono ambiguo vicino; CPU memoria dei passaggi e rilascio rivalidato. Quarta chiamata P con preparazione reale e due sbocchi, anche CPU e massimo2tentativi; secondo schema dovuto corretto. Foul senza teleport90cm, autobattuta e divieto di tiro fino al tocco altrui; interferenza alla battuta effettiva. TIROtap conserva colonnello/schizzo dell’avvio nuotato, tiene la lettura difensiva; TIROtenuto potente, PALOMB tappabile attraversando6m. Boa usa assegnato per gesto/postura, girata fisica e verso coerente. Finali120s con scarto±2, budget di possesso, timeout senza viaggio e contrasti del solo difensore vicino (niente extra da dietro/palla alta/leader o controllo umano).

Misure: mira esatta54/100→92/100, distinti±7°98/126→126/126;38casi fallo,74finali,32speciali multitouchtrusted,48boa,89schemi. Non sommare le fixture a una simulazione completa. Due gare accoppiate per versione180s/tempo, semi33/40: ritorni259/977→197/850, ultimi3s25→10, scadenze1→0. Vicinanze sotto1m5,21→6,32%, sotto1,6m18,98→18,58%; servizi boa85→78. Dati misti dichiarati, non bilanciamento generale; gol/tiri25/57→28/70. Foto vere mostrano blocco e scarico, non tiro del tagliante. Primo candidato e suo errore al rilascio sono separati dal finale.

Nessun asset/rig/pose artistica/viso cambiato; niente nuove prove facciali. Il busto conserva la protezione laterale originale (±1,2rad) letta sul più vicino, mentre il gesto fisico usa il marcatore assegnato: non irrigidire il modello per una soglia del test. Le fixture corrette e i fallimenti originali sono nelle verifiche, assert storici e casi chiusi conservati. Sempre<100chiamate/<150000triangoli iPhone anche2cambi/replay,14corpi completi; camera unica/SPEED1/logoC/CAMBI basso e controllo umano preservati. Riferimenti screenshot/tolleranze conservati (precedente rifiuto di sovrascrittura automatica); ispezione e risultati reali nella PR. Una sola Chromium pesante; sei gare standard solo nella CI finale. Restano iPhone fisico, giudizio di Ale e bilanciamento generale.

Chiusura: giro locale76/81 seguito da12/12riprove verdi (tre harness con import aggiornati, pressione rivalidata al rilascio, girata fisica fino3s e boa che conclude di spalle vicino alla sirena). Boa48casi. Due gare definitive:197/850ritorni senza progresso,10passaggi negli ultimi3s,0scadenze,28gol/70tiri. **Da valutare ancora l’efficacia dei blocchi:32tentativi,19contatti,0ricezioni/tiri associati nel campione finale; nessuna promessa di blocco riuscito.** Candidato2 e finale separati.

Verifiche finali aggiuntive: lint PASS; aspetto completo per fasi PASS, gambe0/8136,0/4515,0/1461; iPhone59/132388, due cambi reali68/139200, replay49/136678,14corpi completi. Cinque confronti immagini locali bloccanti FAIL e ispezionati, riferimenti/soglie conservati; CI immagini non bloccanti già su main. Esiti completi e sei gare della CI sull’ultimoSHA nella PR.

---

# Passaggio WATERPOLO7 — v0.93 difesa coordinata (Codex)

Base main `3e04bb5`, PR75 v0.92 unita e CI46124432130 verde. Ramo `codex/v093-difesa-coordinata`, worktree `/workspace/pallanuoto-v093`, versione 0.93.0. Prima di continuare riallineare main, PR/CI e diff: preservare Claude e i worktree precedenti. Nessun merge/deploy.

Ale chiede cambi difensivi con copertura dell’altro uomo e forma ordinata. Nuovo `difesa-coordinata.js`: valutare entrambe le consegne, non rubare il marcatore a boa/portatore, niente cambi da/verso `ctrl`, raddoppiante manuale o chi rallenta il portatore. Una consegna stabile vale 2,5 s; coordinate del corpo invariate e riferimento alla nuova identità aggiornato. Un solo aiuto automatico, senza aggiungerlo a raddoppio manuale o copertura cambi; distanza reale e ala larga sul lato debole. Non considerare un compagno vicino una copertura già consegnata. Bersaglio dinamico anche nel fallo ordinario, preset conservato.

Rientro/M dal posto dell’uomo effettivo, non dall’indice del difensore. Chi segue una nuotata verso porta nuota, anziché restare nella bicicletta lenta; velocità immutate. Scivolamento tranquillo, attacco/transizioni/superiorità di Claude e modello/animazioni/UI conservati. Numeri tattici dichiarati in taratura, nessun ritocco a precisione/potenza/regole.

Test56situazioni:10→56PASS; integrazione reale A/B/C/D PASS. Prove locali per fasi nel [rapporto](versioni/v093-difesa-coordinata.md) e nelle [verifiche](verifiche/v093/README.md): prima10/14 con3regressioni e1interruzione GPU, seconda5/6, finale7/7. Tutti gli assert conservati; fixture con seconde consegne raggiungibili e vantaggio iniziale2,25m. Attacco test ora senza GPU inutile, RAF/rig sempre attivi. Gambe0/7389,0/5182,0/1373. Sonda2gare per versione, semi33/40,4×180s: diagnostica, non bilanciamento generale; clock verificato, metadato60 iniziale corretto senza ripetere baseline. Esiti finali, foto e costi nel rapporto; CI intera dell’ultimo SHA nella PR.

Limiti iPhone <100 chiamate/<150000 triangoli anche2cambi/replay,14corpi. Nessuna nuova prova facciale o modifica a modello/mani/animazione del nuoto/tiro, logoC/camera unica/SPEED1/CAMBI basso44px/riflesso alta conservati. Sei gare standard soltanto nella CI finale, una Chromium pesante alla volta. Restano giudizio di Ale sul campo, iPhone fisico e ritmo/bilanciamento generale v0.92.

Finale: minacce libere50,92%→43,99%, gruppi3+118,50→63,45s,3sulla palla32,07→19,10s; campione limitato, abbandoni del seme33 peggiorano. Sequenza vera con entrambe le consegne coperte dopo3s. Foto6viste/aspetto PASS,iPhone54/131674;2cambi68/139200. Verifica immagini locale bloccante FAIL:5confronti ispezionati, main originale nello stesso ambiente mostra già5avvisi con identici scarti menu/scatto;3–5 cambiano anche per la nuova IA. Aggiornamento riferimenti negato dall’approvazione automatica, NON eseguito; nessun bypass o tolleranza cambiata. Conservare i riferimenti e leggere il confronto documentato. CI finale dell’ultimo SHA nella PR.

Prima CI46131051913 (1931bfc):23PASS,sei gare83gol/222tiri,FAILchiamate-attacco. Stessa fixture positiva che perdeva vantaggio:1,25→2,25m anche qui, prova completaPASS senza abbassare assert. Runtime invariato; avviate coda locale52passi e CI intera definitiva. Leggere esiti finali nella PR; primaCI non verde.

Coda locale completata51/52: solo sezione3 misurava ancora il vecchio ruolo con MARK fisso dopo partita/consegne. Corretta la fixture sul marcatore effettivo con uomoDi e scena di pressing, soglie/assert originali; riprova3/3PASS(lint,sezione3,ritocchi). Ritocchi evita soltanto GPU inutilizzata, RAF/rig/controlli conservati. Tutti52passi verificati con la riprova separata, non un unico52/52. SecondaCI46132529900 annullata per evitare duplicazioni; runtime immutato da1931bfc. EsitoCI75comandi sull’ultimoSHA nellaPR.

---

# Passaggio WATERPOLO7 — v0.92 uomo in più che si muove (Claude Code)

Ramo `claude/gracious-rubin-rcvklk` ripartito da `main` dopo la PR #74 (v0.91), versione 0.92.0.
- `uomo-in-piu.js`: `SCELTI_COMPUTER` senza `u42` (`u42-33`, `u33-42`, `u42-33-42`, `u6esce`, `utasca`); `team.uomo` ha `prec` (fase di
  prima) e `giri`; `avanzaUomo` dopo l'ultima fase torna a 0 se `UOMO_SCHEMI.ripete` (schemi di una sola fase fermi); `postiUomoDi`
  usa `u.prec` per il ritardo di `ritardoSchema` (prima `fase - 1`). `uomo-editor.js`: nota dell'ultima fase.
- `ia.js`: `aggiornaSchemi` registra `t.uomoT0` all'inizio della superiorità e, per la squadra umana senza `autoplay`, dopo
  `UOMO_SCHEMI.auto` s senza chiamata (`t.uomoScelta !== t.uomoT0`) avvia il primo di `schemiUomo(t)` con più fasi (`t.uomo.auto`) e
  notifica; `chiamaUomo` segna `t.uomoScelta` (anche la base). `attackTarget` con l'uomo in più restituisce `deciso` nei primi
  `UOMO_SCHEMI.deciso` s della fase oltre 0,8 m; `partita.js` `muoviVerso` non scivola con `tg.deciso`.
- Prova nuova `npm run uomo-movimento` (`tests/uomo-v092.mjs`, anche nella CI); in `tests/uomo-in-piu.mjs` cambiato solo il testo del
  primo controllo. [Rapporto](versioni/v092-uomo-in-piu.md).

---

# Passaggio WATERPOLO7 — v0.91 attacco del computer più deciso, transizioni ordinate, controfuga come nel manuale FIN (Claude Code)

Ramo `claude/gracious-rubin-rcvklk` ripartito da `main` dopo la PR #73 (v0.90), versione 0.91.0.
- `tiri.js`: `liberoDavanti(m, O = OCCASIONE_PALESE)` (entro `distanza` m dalla porta, apertura `|gx − x|/d` ≥ `angolo`, nessun
  avversario di movimento entro `spazio` m, `laneClear` verso il centro della porta con `corridoio`); `bestPassTarget` dà +4 e salta i
  filtri del perimetro (vicini, taglio non pronto) al compagno `palese` (linea libera, `passLaneRisk` < `OCCASIONE_PALESE.rischio`).
- `ia.js` `aiCarrier`: tiro «occasione palese» (non con `manUp`, non nell'1 contro 0 della controfuga, non su un tiro libero dentro i 6 m)
  e passaggio subito al compagno palese; `liberoTiro` = `liberoDavanti(p, OCCASIONE_PALESE.largo)` blocca `preparaEntrata` e
  `appoggioPerSchema`, e al posto del passaggio della circolazione fa finta (`shootNext`) e tiro, salvo un compagno più vicino alla porta
  e libero; `vantaggioAttacco(t)` (più attaccanti entro 9 m che difensori entro 10,5 m, primi `VANTAGGIO.eta` s, niente uomo in più o in
  meno) toglie la costruzione (`inCostruzione`) e porta il portatore verso `VANTAGGIO.punta`; `avantiInVantaggio(p)` sceglie il passaggio
  solo in avanti; `lancioLungo(p)` (`TRANSIZIONE.lungo`) per il portiere con `t.contro` e per chi porta palla in `contropiede(t)`.
- Transizione: `contropiede(t)` chiama una volta per controfuga `assegnaPostiRipartenza(t)` (solo in parità, nessuno fuori o in uscita,
  posto del centro = 1): costo = |z − corsia del posto| + `lineaPeso` × (linea − 1) × (profondità media − profondità) − `mancino` −
  `resta`, le 120 permutazioni dei cinque posti del perimetro, poi `entrate.js` `occupaPosti(t, coppie)`. `contropiedeTarget` e
  `riceventeApertura` usano il posto occupato (`postoAttacco`, `occupanteAttacco`) al posto di `numeroPosizione(p.i)`; `corsiaViaggio`
  (solo con la palla a un giocatore di movimento): corsie `corsiaAla`/`corsiaMezzo` raccordate al posto entro `avvicina` + 3 m, punto
  almeno `dietroCentro` m dietro `centroAttacco(t)` e di lato `latoCentro` m se alla pari. `contropiedePortatore`: z del portatore
  invariata oltre 12 m (prima ×0,8 a ogni fotogramma), aggiramento del difensore davanti entro `aggira` m. `steer`: raggio della
  separazione dai compagni `TRANSIZIONE.separa` con `t.contro` in possesso o `inRientro(t)`, 1,6 m altrimenti (avversari invariati).
- `liberoDavanti` esclude anche chi ha il portiere avversario entro `OCCASIONE_PALESE.portiere` m; `gkTarget` usa `ball.tx/tz` di un
  passaggio solo se finiti. Le tue `tests/entrate-v068.mjs` ed `entrate-integrazione-v068.mjs` ora mettono il marcatore del centroboa
  (di fianco, dalla parte opposta al taglio; nell'integrazione fermo con `stunUntil` 1,4 m davanti al centro verso il campo), perché con
  il centroboa libero a 2,6 m la palla andrebbe a lui (occasione palese); controlli invariati. In `tests/sezione1.mjs` la scena del
  passaggio fuori dal fondo imposta `ball.tx/tz` e le scene di CAMBIA e del contatto interrompono il replay.
- Prova nuova `npm run attacco` (`tests/attacco-v091.mjs`, anche nella CI): libero a 4,6 m, libero a 6,2 m nella costruzione, compagno
  libero dall'altra parte, 2 contro 1, 1 contro 0 (anche palombella con il portiere fuori, v0.88), ripartenza dopo una zona (nessuno
  attraversa la vasca, niente coppie affiancate, nessuno intorno a chi porta palla). [Rapporto](versioni/v091-attacco-transizioni.md).

---

# Passaggio WATERPOLO7 — v0.90 rigore, finta senza avvitamento e senza scatti, schemi contro il pressing, giocatore in porta (Claude Code)

Ramo `claude/gracious-rubin-rcvklk` ripartito da `main` dopo la PR #72 (v0.89), versione 0.90.0.
- Solo disegno: `grafica/pose.js` (`RIGORE_VISTA.busto`: nel rigore spalle, gomiti e mani ruotano attorno al petto di `lato × busto`,
  `T.torsioneVista` aumenta e `T.testaGiro = 0`); `grafica/tiro-plask-vista.js` (`PLASK_ANCHE.quota`: dopo la posa registrata il bacino
  ruota attorno alla verticale di −(1 − quota) × l'angolo della linea delle anche nel riferimento di `R.g`, e `spine_01` torna alla sua
  rotazione nel mondo con `mondo`).
- Gioco: `regole.js` `setupPenalty` (`RIGORE_SCHIERA`: i più vicini al dischetto sulla linea dei 6 metri, gli altri a coppie a metà
  campo; nessuno vicino se `game.rigoriFinali`); `ia.js` `postoApertura`/`contropiedeTarget` (`CONTRO.dietroPortiere`); `entrate.js`
  `schemaDovuto(t)`, `attesaSchema(t)`, `segnaSchema(t)`, `appoggioPerSchema(p, sicuro)` e `preparaEntrata` con lo schema dovuto (senza la
  pausa `entrataDopo`, profondità `SCHEMI_PRESSING.profondita`); `ia.js` `aiCarrier` (passaggio «sicuro» per lo schema dovuto) e
  `aggiornaSchemi` (entrata del mezzo del lato debole dopo `SCHEMI_PRESSING.attesa` s, `startCut(q, true)`).
- Video di Ale della finta («quasi uno spasmo; o va rallentato o va tolto»): `ia.js` `aiCarrier` limita `p.target` a
  `FINTA_RITMO.scivolo` (1,2 m, sotto la soglia dello scivolamento di `muoviVerso`) durante la finta e finché `game.time < p.fintaPronto`
  (gioco, solo computer). Solo disegno: `grafica/gesto-vista.js` `RACCORDO_VISTA` (al primo fotogramma del raccordo `raccordaGestoVista`
  misura la giuntura che si sposta di più tra `s.da` e la posa nuova e porta `raccordoD` a spostamento / 3 u/s, tra 0,08 e 0,4 s, entro
  `raccordoLimite` = min(0,55 × (wind + frusta − t), max(0,08, 0,8 × (wind − t))) per i gesti: il raccordo resta dentro la carica e non
  smorza l'accenno della finta) e la presa (`hold && !s.hold`) che apre un raccordo invece del reset;
  `grafica/pose.js` `PRESA_ACQUA` (alla prima presa di una palla sotto 0,3 m davanti a chi è dritto, `p.pesca = {presa:true}` dal punto della presa; il ramo della palla tenuta di `articolaVista` la porta alla posizione
  della palla tenuta; annullata se l'assetto supera 0,25).
- Prove: nuova `npm run ritocchi` (`tests/ritocchi-v090.mjs`, anche nella CI). Adattata la tua `tests/tiro-registrato.mjs` (v0.74): le
  gambe seguono il bacino, quindi la direzione caviglia-punta si confronta con quella della clip girata di `s.giroAnche` attorno alla
  verticale (la rotazione tolta al bacino, salvata da `applicaTiroRegistrato`); soglia invariata (> 0,99999, errore misurato 2e-16),
  palmi invariati. [Rapporto](versioni/v090-rigore-finta-schemi.md).

---

# Passaggio WATERPOLO7 — v0.89 riequilibrio: mira e peso delle statistiche (Claude Code)

Ramo `claude/gracious-rubin-rcvklk` ripartito da `main` dopo la PR #71 (v0.88), versione 0.89.0.
- `taratura.js`: `MIRA` (base, scala, curva, sopra, globale) per la funzione `mira` di `tiri.js` e il fattore globale nell'`errBase` di
  `doShoot`; `STAT_PARTITA` e `pesata(v)` (riferimento + (v − riferimento) × peso, nessun import).
- `pesata` negli effetti continui delle voci senza effetto minimo nella specifica di Ale: `valoriMotore` (pas, def, frz; spd e sht
  pieni), `elevazione` e Visione dei passaggi in `tiri.js`, Resistenza, Difesa e intercetti in `fisica.js`, `pos01`/`rif01` e Uscita in
  `ia.js`, Riflessi in `parata-portiere.js`, Disciplina in `lotta.js`, `partita.js` e `regole.js` (anche Difesa contro Forza/Passaggio nel
  contrasto), Visione nella palombella del computer (`controfuga.js`) e in `ritardoSchema` (`uomo-in-piu.js`). Restano con le statistiche
  vere: Velocità, Precisione, Potenza, tutte le soglie (`SPECIALI.qualita`, `atletico`, `difensoreForte`, `forte` del centroboa), gli
  ordinamenti, le schede e le valutazioni.
- `tests/bilancio.mjs`: per squadra tiri, tiri in gol e nello specchio (`tiriPerSquadra`, `conversionePerSquadra`,
  `specchioPerSquadra` nel riassunto). [Rapporto](versioni/v089-riequilibrio.md).

---

# Passaggio WATERPOLO7 — v0.88 palombella senza tasto, scelta del tiro, rigore, valutazione delle squadre (Claude Code)

Ramo `claude/gracious-rubin-rcvklk` ripartito da `main` dopo la PR #70 (v0.87), versione 0.88.0.
- Tiro: `controfuga.js` ha `portiereFuori(t)` (portiere della squadra che difende oltre `PALOMBELLA.portiereFuori` m dalla linea o
  `fuoriLato` m di lato, o assente), `sceltaTiroArea(p)` (entro `PALOMBELLA.area` m: `'lob'` con il portiere fuori e il tiratore non di
  spalle, altrimenti `occasioneControfuga(p)`), `occasioneControfuga(p)` (controfuga vera v0.81, dentro l'area, Precisione ≥
  `SPECIALI.qualita`: colonnello con energia ≥ `SPECIALI.colonnello`, schizzo ≥ `SPECIALI.schizzo`), `occasionePalombella(p)` (fuori area
  entro `max` m, angolo, nessun avversario entro `libero` m, portiere fuori), `aggiornaQte(p)` (ora solo `p.qte = {tipo:'lob'}` per
  `durata`, poi `pausa`), `palombella(p, aimZ)`, `aiPalombella(p, dt)`. `controllo.js`: al rilascio di TIRO `'lob'` sempre, gli speciali
  solo con il tocco (`carica < TIRO_POLSO`); L/Y solo con `p.qte?.tipo === 'lob'`. `ia.js`: `aiShoot` usa `sceltaTiroArea` (speciale con
  probabilità `SPECIALI.computer`), il tiro rapido dopo la ricezione non tira più lui lo speciale, `lob` a caso tolto, `chiudiFinta`
  «di bomba» in palombella solo con l'occasione. `hud.js`: `body.palomba` mostra il tasto PALOMB. (CSS), pillola «Palombella! (L)»,
  scritta sotto TIRO da `sceltaTiroArea`.
- Portiere: `gkTarget` esce verso chi porta palla quando `liberoVersoPorta(h, t, ogx)` (nessun difensore di movimento con proiezione
  sulla linea palla-porta oltre −`USCITA_PORTIERE.dietro` m e distanza dalla linea sotto `corridoio` m) ed è entro `da` m:
  `base + extra × (usc − 40)/59`, mai a meno di `distanza` m dal portatore (prima sempre a 0,7 m). Palombella in `doShoot`: errore × 
  `PALOMBELLA.errore`, in lunghezza con `erroreAlto` al posto di 0,35.
- Rigore (solo disegno): `RIGORE_VISTA` in `grafica/pose.js`, palla dietro e braccio dietro la schiena, mano sopra/sotto da
  `abitudine(scheda, 'rigore', quota)` (nuova in `finte.js`); la pesca del rigore parte da lì (`pe.rigore`, `pe.sotto`).
- Rose: `ratingLista(L)` (titolari 0-6 con `ovr(s, posto)` e peso 2, panchina con `ovr` e peso 1), `ratingSquadra`, `ROSE_TORNEI` e
  `roseTornei(codice)` in `dati/rose.js`; `lista-partita.js` sceglie i titolari con `perPosto` (`LISTA.specialista`); `menu.js`
  `valutazione(t)` dai giocatori in acqua e dalla panchina, bottoni `.fm-rose`; `strumenti/rose-dal-database.mjs` non chiama più
  `riportaAlRanking` (la funzione resta esportata), `rose-db.json` rigenerato.
- Prove: nuova `npm run palombella` (`tests/palombella-v088.mjs`, anche nella CI); adattate `rigore` (palla dietro), `sezione4`
  (speciali senza tasto), `gameplay` (palombella anticipata con il portiere fuori dai pali) e `nuoto-coerente` (energia e Precisione per
  lo schizzo). Sonda `npm run sonda-palombella`. Riferimenti della verifica 2-5 aggiornati dopo il controllo (stesso momento, formazioni
  diverse). [Rapporto](versioni/v088-palombella-rigore-rose.md).

---

# Passaggio WATERPOLO7 — v0.87 finte: mano e marchio di fabbrica (Claude Code)

Ramo `claude/gracious-rubin-rcvklk` ripartito da `main` dopo la PR #69 (v0.78-v0.86), versione 0.87.0.
- Solo disegno: `src/grafica/mano-finta.js` (`MANO_FINTA`, `palmoFinta(u)`: palmo e piega del polso dalla posizione della mano rispetto
  alla testa, in unità del corpo). `grafica/pose.js`: nella finta `n`/`flex` da `palmoFinta`; la finta torna alla carica (`ritorno`,
  `chiudeV = 0`) e `attoDisegnato` tiene l'ultima finta finché `game.time < p.fintaPronto`; il braccio di lato segue la preparazione
  di questa finta (`quanto`); con la palla tenuta il palmo segue la mano disegnata (`p.bracciaVista`). `grafica/tiro-plask-vista.js`:
  `correggiPalmo` ruota solo l'osso della mano verso `palmoFinta` (peso `MANO_FINTA.plask` × `s.pesoPalmo`, entra ed esce in 0,05 s)
  nella tenuta (`p.charging && hold`) e nella carica di un gesto (`atto.t < atto.wind`); finta ampia: `ampiezza = impulso × (braccio +
  (1 − braccio) × largo)`. Partita identica (aspetto `--confronta`) con le sole modifiche del disegno.
- Gioco: `FINTA_FIRMA` in `taratura.js` (tolto `FINTA_LATO.quota`; `FINTA_AMPIEZZA.varia` 0,5 → 0,2); `finte.js` `firmaFinta(scheda)`
  (verso, largo, piegato dall'id, WeakMap) e `versoFinta(scheda, r)`; `stileFinta` usa solo l'id (`chiave`). `tiri.js` `startAct`:
  `largo` dalla firma, lato da `versoFinta` (`window.__formaFinta.lato` −1/0/1 nelle prove). `menu.js` scheda con verso e braccio.
  `window.__pallanuoto.finte` per le prove.
- Prove: nuova `npm run finte-mano` (`tests/finte-v087.mjs`, anche nella CI); adattate `finta` (tenuta 4 s, verso del giocatore, scena
  dell'anticipo senza lotta al centro), `finte` (verso del giocatore), `traiettorie` (contesto con `firmaFinta`/`versoFinta`) e
  `desktop` (Spazio tenuto 2,5 s: una finta ampia dura fino a 1,22 s).
  Strumento `npm run finte-mano-foglio`; `sonda-finte` conta versi e larghezze. [Rapporto](versioni/v087-finte-mano.md).

---

# Passaggio WATERPOLO7 — v0.86 rose (Claude Code)

Stesso ramo (`claude/gracious-rubin-rcvklk`), versione 0.86.0. Cambiano le rose (chi gioca), la schermata Squadre e i tornei.
- `strumenti/rose-dal-database.mjs`: `DISPONIBILI` (tutti i convocati, riga della convocazione più recente; chi era nei 13 tiene la sua),
  doppioni uniti (stessa nazionale e data di nascita, stesso nome o iniziale + cognome in comune), stesse medie di ricentraggio dei 13
  (`medie`), `ruoli` dall'anagrafica, `convocazioni`, `inRosa13`; `riportaAlRanking` (con `listaPartita` di `src/dati/lista-partita.js`,
  funzione pura condivisa con il gioco) toglie a tutte le voci della nazionale quanto la valutazione media dei 14 supera quella dei 13 di
  prima, sui valori con i decimali (`_grezzo`). Uscita `tutti` al posto di `rose` in `src/dati/rose-db.json`.
- `src/dati/rose.js`: `tutti(codice)`, `listaPartita(giocatori,n=14)` (titolari più forti nel ruolo con `ovr` del ruolo, panchina una
  riserva per posto), `numeriLista` (numeri unici: `numDb`), `liste` e `convocati` (id, li mette il menu), `rosa(codice)`.
  `src/aspetto.js`: `profiliSquadra` prima `inRosa13`. `src/giocatori.js`: formazione per id.
- `src/menu.js`: `disegnaRosa` (in acqua, panchina, `data-altro`; `salvaLista`), chiavi `pallanuoto-formazione3-` e `pallanuoto-lista-`;
  tornei: `t.convocati` (15, `convocatiAutomatici`), `t.lista`, vista `convocazione` (`vConvocazione`), riquadro `torneoConvocati`;
  `preparaGaraTorneo` mette `convocati`/`liste` della nazionale, `preparaSingola` li toglie. `window.__pallanuoto.rose` per le prove.
- Prova nuova `npm run rose` (anche nella CI); `tests/sezione5.mjs` con 7 riserve e il pulsante della riserva che porta l'id del
  giocatore; `tests/azione.mjs`: `fermi()` azzera anche `colpi` (con le rose nuove il terzo tocco del computer fischiava un fallo e
  fermava il cronometro, come già previsto in `sezione1`/`sezione3`). `tests/finta-fluida-v076.mjs`: ogni scena fissa anche il lato
  della finta (`window.__formaFinta.lato`: 0 avanti e indietro, 1 di lato; letto in `startAct`, mai impostato in partita), perché dalla
  v0.85 il lato è a caso e la prova falliva a caso (finta dell'avvio avanti, cicli di confronto di lato). [Rapporto](versioni/v086-rose.md).

---

# Passaggio WATERPOLO7 — v0.85 finte (Claude Code)

Stesso ramo (`claude/gracious-rubin-rcvklk`), versione 0.85.0. Cambia la partita (ritmo, lato e tempi delle finte) e il disegno della
finta. Rispetta la v0.76/v0.77: i tempi minimi (`FINTA_MOVIMENTO`) restano quelli della finta stretta; tenuta Plask e rilascio libero
invariati.
- `src/taratura.js`: `FINTA_RITMO.attesa` (0,2 s), `FINTA_LATO.quota` (0,65), `FINTA_AMPIEZZA` (varia, vicino, stretta, preparazione,
  accenno, ritorno). `startAct` (`src/tiri.js`) per la finta: larghezza `a.largo` (stile `largo` di `FINTE` ± caso, più stretta vicino
  alla porta; `window.__formaFinta.largo` la forza negli strumenti e nelle prove), `wind`/`frusta`/`a.recupero` dalla larghezza, lato
  `(mano==='S'?1:-1)*team.dir` (attraverso il corpo) con probabilità `quota` o quello della levetta, `a.pronto` e `p.fintaPronto`.
- Il ritorno di ogni gesto è `a.recupero` (0,36 se manca): `updateActs`/`updateRecuperi`, `impulsoFinta`, `chiude` in `pose.js`,
  `smussoGestoVista`. `aiCarrier` (`src/ia.js`): nessun gesto nuovo finché `game.time < p.fintaPronto`; la palombella dopo la finta del
  computer ha `wind` ≥ `a.pronto - a.t`. `controllo.js`: cadenza della tenuta con `a.recupero + FINTA_RITMO.attesa`.
- Solo disegno (`src/grafica/pose.js`): `formaFinta(p,a)` (WeakMap sull'atto) prende `a.largo` e sceglie il braccio teso/piegato con
  `rndGrafica` (tendenza `piegato` di `FINTE`); `FINTA_FORMA` decide arrivo della mano, torsione e angolo della finta di lato.
- Prove: `tests/traiettorie-v071.mjs` (costanti nuove nel contesto, palombella dopo il ritorno), `tests/finta-fluida-v076.mjs` (ogni
  scena forza una delle quattro forme a rotazione, così avvio e cicli si confrontano a parità di forma), `tests/finta-v055.mjs` (lato
  attraverso il corpo). Prova nuova `npm run finte` (anche nella CI); sonda `npm run sonda-finte`; foglio `npm run finte-forme`.
  [Rapporto](versioni/v085-finte.md).

---

# Passaggio WATERPOLO7 — v0.84 rigore (Claude Code)

Stesso ramo (`claude/gracious-rubin-rcvklk`), versione 0.84.0. Cambia la partita (controfallo del rigore) e il disegno del rigore.
- `RIGORE_TIRO.fermo` (0,5 s, `src/taratura.js`); in `partita.js`, nel rigore della partita e nella serie finale, `s.fermoRigore`
  conta i secondi a carica piena con TIRO tenuto: oltre la soglia `controfalloRigore(s)` (nuova, `src/regole.js`: palla al portiere
  avversario con `freeThrow`, `chiudiAzione('persa')`) o `concludiRigoreFinale(false,'controfallo')` (testo «Controfallo»).
- `src/grafica/pose.js` (solo disegno): con `game.penalty===p` e nessun gesto la mano va sulla palla in acqua (`BOA_ACQUA`,
  `T.pallaInAcqua`); `T.rigoreAcqua` imposta `p.davantiVista`/`p.pallaDavantiLocale` così la carica parte con la `PESCA` della v0.63.
- Prova nuova `npm run rigore` (anche nella CI; `--foto` salva le due immagini). [Rapporto](versioni/v084-rigore.md).

---

# Passaggio WATERPOLO7 — v0.83 time-out (Claude Code)

Stesso ramo (`claude/gracious-rubin-rcvklk`), versione 0.83.0. Cambia la partita (ripresa del time-out, time-out del computer).
- `schieraTimeout(t)` (`src/regole.js`, esportata), chiamata dalla callback del `timeout` dopo `placeHalves`: palla al portiere
  (o al più vicino alla metà campo se è espulso) a `-t.dir*0,4`, `freeThrow`; compagni su `attackTarget`; difensori a un metro dal
  loro uomo verso la propria porta (non `markTarget`, che con la palla a metà campo legge un rientro); `riallineaRiferimenti`.
- `TIMEOUT` (`src/taratura.js`): `finale` 90 s, `eta` 4 s, `recupero` 0,4. In `aiCarrier` (decisione periodica) il computer chiama
  il time-out nell'ultimo tempo, pari o sotto di uno, appena ripresa la palla; `t.timeoutFinale` (azzerato in `menu.js`).
- Prova nuova `npm run timeout` (anche nella CI). [Rapporto](versioni/v083-timeout.md).

---

# Passaggio WATERPOLO7 — v0.82 cambi volanti (Claude Code)

Stesso ramo (`claude/gracious-rubin-rcvklk`), versione 0.82.0. Cambia la partita (cambi volanti).
- `PANCHINA` (`src/taratura.js`): `distZona` 3,2 → 11 m, nuovi `ingresso` (8,5 m: dove compare il sostituto), `transizione` (7 s),
  `appena`/`zona` (10 s, 10,5 m), `stancoLibero`/`liberiMax` (0,45, 2).
- `momentoUtile` (`src/panchina.js`): oltre a «in attacco e lontano dalla palla», possesso da meno di `transizione` s o palla nella
  propria metà. `cambiDelComputer` mette in coda con `attesa`, come i cambi del giocatore (prima partiva subito, anche in difesa).
  Nuova `cambiLiberiDelComputer` chiamata da `aggiornaPanchina` quando i cambi sono liberi.
- `sostitutoLontano(p)` (`src/difesa-cambi.js`, stessa mappa `rientri` della copertura difensiva): `bestPassTarget` salta il
  sostituto appena entrato finché non è a `zona` m dalla porta d'attacco.
- Ganci: `window.__pallanuoto.panchina` espone anche `momentoUtile`, `zonaCambi`, `PANCHINA`. Sonda nuova `npm run sonda-cambi`;
  prova nuova `npm run cambi-volanti` (anche nella CI). [Rapporto](versioni/v082-cambi-volanti.md).

---

# Passaggio WATERPOLO7 — v0.81 tiri: controfuga vera, centroboa di spalle, occasioni chiare (Claude Code)

Stesso ramo (`claude/gracious-rubin-rcvklk`), versione 0.81.0. Cambia la partita (tiri e centroboa) e un comando (tasto a comparsa).
- `occasioneControfuga` (`src/controfuga.js`): solo entro `QTE.eta` (9 s) da `game.possT`. `QTE` è passato in `src/taratura.js`
  (riesportato da `controfuga.js` con lo stesso nome).
- `controllo.js`: con il tasto a comparsa acceso lo speciale parte al rilascio di un tocco (in `aggiornaTiroTenuto`, carica sotto
  `TIRO_POLSO`); tenuto resta il tiro normale. Prima `pressed('legacyShoot')` faceva subito lo speciale. Testi in `hud.js` e nella
  pagina Comandi.
- `leggiCentro` (`src/centroboa.js`) restituisce anche `addosso` (marcatore entro `CENTRO_PALLA.addosso` = 1,8 m e non davanti);
  `fisica.js` tiene di spalle alla porta il centroboa con la palla se `spalle||addosso` anche nel ramo dello scivolamento
  (`p.scivolaAI`), che prima lo girava sempre verso la porta; `shotKind` (`src/tiri.js`) dà beduina o sciarpa anche con `addosso`.
- `boaHold` (`src/lotta.js`): decisioni del computer da `CENTRO_PALLA`; girato con il marcatore entro 1,8 m aspetta
  `CENTRO_PALLA.girarsi` (0,45 s) prima del tiro «boa fronte porta». La decisione v0.69 (girato e libero tira) resta.
- `occasioneChiara` (`src/ia.js`, `OCCASIONE_CHIARA`): tiro subito dopo la ricezione, prima della scelta delle entrate; esclusa
  quando c'è un'occasione di controfuga vera.
- `bestPassTarget` (`src/tiri.js`): `CENTRO_ATTESA` 3-9 s e `CENTRO_ATTESA.ingresso` per il centroboa marcato dietro o al fianco.
- Ganci di misura in `window.__pallanuoto.prova`: `centroAttacco`, `boaFrontePorta`, `difensoreCentro`, `leggiCentro`,
  `occasioneControfuga`. Sonda nuova `npm run sonda-centro`; `sonda-rientri` conta anche i tasti con la regola del gioco.
- Prova nuova `npm run tiri-centro` (anche nella CI); `sezione4` con due controlli nuovi. [Rapporto](versioni/v081-tiri.md).

---

# Passaggio WATERPOLO7 — v0.80 cambi di marcatura nei rientri (Claude Code)

Stesso ramo (`claude/gracious-rubin-rcvklk`), versione 0.80.0. Cambia la partita (difesa nei rientri).
- `scambiRientro(t)` in `src/ia.js`, chiamata all'inizio di `aggiornaDifesa` prima di `cambioMarcatura`; numeri in `RIENTRO_SCAMBI`.
  Con la palla a più di 9,2 m dalla porta difesa (come `inRientro`) e nessuna espulsione: per gli attaccanti più avanti della palla, se il marcatore è
  superato (oltre 1,5 m più lontano dalla porta o a più di 5 m) e un altro difensore costa almeno 3 m meno, si scambiano gli uomini
  in `t.accoppiamenti.uomini` (come fanno le consegne). `p.scambiatoFino` tiene lo scambio 2,5 s (azzerato a inizio partita in
  `menu.js`); `t.scambiRientro` li conta. Il difensore comandato (`ctrl`) e chi rallenta il portatore non prendono uomini nuovi.
- Prova nuova `npm run cambi-marcatura` (anche nella CI); sonda `npm run sonda-rientri`.
- Misure (16 partite): gol 20,8 → 19,5, controfughe 2,5 → 1,9, superiorità 47% → 42% (da ritarare). Con la soglia a 6 m gli scambi
  entravano nell'attacco schierato e fallivano `chiamate-attacco`, `entrate-integrazione` e `sezione3`: la soglia è quella del
  rientro (9,2 m). [Rapporto](versioni/v080-cambi-marcatura.md).

---

# Passaggio WATERPOLO7 — v0.79 passaggi (Claude Code)

Stesso ramo della v0.78 (`claude/gracious-rubin-rcvklk`), versione 0.79.0. Cambia la partita (solo i passaggi).
- `tipoPassaggio(p,m,d)` in `src/tiri.js` e `PASSAGGI` in `src/taratura.js`: morbido sull'acqua 0,3 m davanti al compagno
  (6,5-9 m/s, errore ×0,6) nella circolazione tranquilla con la linea libera; teso come prima con l'uomo in più, ultimi 8 s, oltre
  8 m, cambio di lato, transizione (passatore a oltre 10 m dalla porta), avversario entro 0,9 m dalla linea, compagno libero in
  posizione di tiro (entro 6,5 m, nessuno entro 1,5 m). Al centroboa marcato: in acqua davanti a lui con la velocità del morbido;
  a quello libero in mano (v0.55). `tests/finta-v055.mjs`: la scena del tiro al volo ora ha il ricevente libero. `ball.tipoPassaggio` dice il tipo del passaggio in volo.
- `humanPassTarget`: conta la direzione (`MIRA_PASSAGGIO`, esposto anche in `window.__pallanuoto.prova`); tolta la precedenza al
  centroboa (`BOA_PREFERITO`): su 379 scene vere il 31% dei passaggi gli arrivava senza volerlo. Il PASSA neutro (chiamate,
  tagliante, scelta assistita) non cambia.
- `aiutoGuida` in `src/controllo.js`: con la levetta ancora nella direzione di mira (`ball.levettaMira`) chi riceve va incontro
  alla palla; va anche sul morbido caduto appena fuori portata.
- Prova nuova `npm run passaggi` (anche nella CI); sonda `npm run sonda-tipi-passaggio`; la sonda dei tiri conta il gesto
  (`window.__logTiri` ha `g` e `boa`). Equilibrio della partita uguale alla v0.77 (16 partite). [Rapporto](versioni/v079-passaggi.md).

---

# Passaggio WATERPOLO7 — v0.78 comandi e interfaccia (Claude Code)

Base `main` `7527d46` (PR #68 unita). Ramo `claude/gracious-rubin-rcvklk`, versione 0.78.0. Ale ha mandato 13 punti dopo la v0.77;
questa versione fa solo i due sull'interfaccia: la partita non cambia (posizioni identiche nelle immagini della verifica).
- PASSA → CONTRASTA con la palla agli avversari: classe `in-difesa` sul body (`src/hud.js`); in `index.html` le parti
  `.et-passa/.et-contrasta` e `.ic-passa/.ic-contrasta`; stesso comando di prima.
- Colori dei tasti con la variabile `--tb-c` per `data-b` (`src/stile.css`): TIRO #ff8a1f, PASSA #6d86ff, CONTRASTA #ff7cc8,
  PALOMB. #c7a0ff, SPRINT #4fe393, CAMBIA #e9eef5; oro, rosso e ciano restano riservati come prima.
- Energia: `#stamNome` (`#stamNumero` + `#stamCognome`) al posto di `.energia-label`; riquadro su telefono 170 px (iPhone piccoli 152).
- Prova nuova `npm run comandi-interfaccia`, anche nella CI.
- Riferimenti delle immagini rifatti sulla macchina di Claude Code: il gioco usa i caratteri di sistema (`system-ui`), diversi tra
  le due macchine, quindi in locale le immagini possono differire solo per il tipo di carattere. Guardare le posizioni.
- Misura di partenza v0.77 (16 partite ITA–HUN, `npm run taratura -- --partite=16`): 20,5 gol e 42,3 tiri per squadra, 48,3% in
  gol; gol per tipo: perimetro 28%, centroboa 27%, entrata 20%, superiorità 17%, rigore 8%; controfughe 2,9 a partita (v0.67: 1,5).
- Prossime versioni di Claude Code, nell'ordine: passaggi, tiri, cambi di marcatura, cambi volanti, time-out, rigore, finte, rose.
  [Rapporto](versioni/v078-comandi-interfaccia.md).

---

# Passaggio WATERPOLO7 — v0.77 avvio della finta

Base main `7218d09`, PR67 unita e CI45246753540 verde. Ramo `codex/v077-avvio-finta`, workspace `/workspace/pallanuoto-v077`, versione0.77.0. Prima di proseguire riallineare main/PR/CI/diff; preservare Claude e i worktree precedenti. Nessun merge/deploy.

Il nuovo video mostra un tratto iniziale ancora accelerato. Ora raccordo dalla posa realmente disegnata in acqua alla posa caricata Plask in0,70s, prima finta sovrapposta; gerarchia locale coerente anche su dita/polso. **Decisione superata:** non riprodurre più il prefisso registrato5,9s in0,5s prima delle finte. Originale e dati415pose/52ossa integri, rilascio registrato conservato; percorso CPU/diretto precedente invariato. Non ripristinare la vecchia compressione per sostenere che tutta la preparazione venga attraversata nella tenuta.

Nessun cambio a GLB/rig/pesi/viso/nuoto. Controlli, massimo0,9s, prima finta0,45s e cadenza0,16+0,18+0,36s conservati. Rilascio durante l’ingresso immediato; cache per atleta invalidata da identità/tempo, annullamento dall’ultima posa.

Test ora include primi1,2s e4rilasci a0,4s:24scene,120→0violazioni,48cicli/28rilasci PASS,8pose iniziali ispezionate, soglie invariate. [Rapporto](versioni/v077-avvio-finta.md), [prove con fasi/costi](verifiche/v077/README.md). Esito CI completa dell’ultimo SHA nella PR. Non dichiarare qualità professionale o FPS misurati su iPhone. Limiti <100call/<150000tri anche2cambi/replay,14corpi, logoC/camera unica/SPEED1/CAMBI basso44px e riflessoalta conservati. Nessun nuovo bilanciamento o prova facciale; sei gare standard solo nella CI finale, una Chromium pesante alla volta.

---

# Passaggio WATERPOLO7 — v0.76 finta fluida

Base main6b0d2b9, PR66 unita e CI45200501806 verde. Ramo `codex/v076-finta-fluida`, workspace `/workspace/pallanuoto-v076`, versione0.76.0. Prima di proseguire riallineare GitHub e diff; preservare Claude. Nessun merge/deploy.

Corretti finta troppo rapida e avvitamento dei video: recupero visuale completo, tempi minimi0,16+0,18+0,36s e ripetizione dopo la chiusura. Plask rimane base continua durante la tenuta; braccio dominante additivo, torace limitato0,10rad, dita solidali. Non cambiare GLB/rig/pesi/volto/nuoto o clip integrale di Ale. Massimo0,9s e tiro al rilascio anche nel recupero conservati.

24scene/48cicli:120→0violazioni,24rilasci reali; dati/fasi e8pose nel [rapporto](versioni/v076-finta-fluida.md) e nelle [verifiche](verifiche/v076/README.md). Esito CI e SHA finale nella PR. Non vendere i test come qualità professionale o FPS di un iPhone. Meno100call/150000tri anche2cambi/replay,14corpi; logoC/camera unica/SPEED1/CAMBI basso e riflessoalta conservati. Nessuna nuova taratura estesa, nessun lavoro sul viso. Sei gare standard nella sola CI finale, una Chromium pesante alla volta.

---

# Passaggio WATERPOLO7 — v0.75 tiro continuo, scatto e boa

Base main1ec69ca(PR65 unita, CI45058084563 verde), ramo `codex/v075-tiro-fintee-anello`, worktree `/workspace/pallanuoto-v075`, versione0.75.0. Prima di altro lavoro riallineare main/PR/CI e diff; preservare tutto. Non fare merge/deploy. La PR riporta lo SHA e l’esito finale; non riaprire il vecchio lavoro v068–v074.

TIRO tocco/rilascio=polso; tenuta=preparazione e finte continue, massimo0,9s e tiro al rilascio anche dalla propria finta. Un solo contesto per touch/tastiera/controller e annullamenti robusti; anello oro/PRONTO senza barra di potenza. Controfuga speciale e rigori conservati. Alla boa gesto secondo assetto, anche su ricezione; TAGLIO tolto dal touch, chiamate A/B/C conservate. Scatto: più veloce disponibile al centro della porta; GK laterale prima del via e rientro nuotato. Nessun bonus o teletrasporto dopo il via; controllo umano prioritario. Rubata da slancio: corretto il bersaglio vecchio che causava subito sfondamento, senza immunità ai falli.

**Nuoto e modello invariati**: la foto a L segnalata da Ale era un errore del test (60passi fisici e un solo aggiornamento del rig). Corretto il test e rifatte le foto; non alterare il crawl per replicare quella cattura sbagliata. GLB SHA2568fd658a8… invariato; clip Plask completa415pose/52ossa, volto/rig/pesi conservati. Nessuna nuova prova facciale.

PrimaCI45069119661 sullo SHA b5aae8d:6partite PASS, poi arresto sul vecchio assert del controllato al kickoff in entrate-integrazione. Corretto soltanto il test, regressione locale PASS; runtime invariato. Nuova CI completa necessaria per terminare i passi saltati; l’idea di un solo giro standard è superata da questo arresto. Esito finale nella PR.

SecondaCI45070404033: integrazionePASS,6gare identiche108gol/257tiri; poi errore del foglio inferiorità (ctrl3 residuo anche in autoplay annullava la carica). Corretta solo fixture con selezionato nullo e precondizione carica effettiva. Runtime invariato; coda9passi locale prima della CI finale per evitare altri controlli saltati. La PR riporta la CI finale, le due precedenti non sono verdi.

Coda locale8/9PASS: Pausa nel test cronaca era visibile, ma locator.tap attendeva la stabilità sul RAF finto. Corretto solo test con visibilità/hit espliciti e tocco touchscreen reale; bloccoA ripristinato, nessun force/clickJS. Riprova completa cronaca PASS; con gli8PASS precedenti, tutti9i controlli della coda sono verificati. Lint/diff-check PASS, runtime sempre invariato. CI completa finale nelle verifiche/PR.

Leggere [CLAUDE.md](../CLAUDE.md), [rapporto](versioni/v075-tiro-scatto-boa.md), [verifiche](verifiche/v075/README.md) e [decisioni superate](decisioni-superate.md). Misure con fase esplicita: non attribuire il primo13/13 o le foto precedenti al codice finale. Sei partite soltanto nella CI; confronto locale0partite. Una sola Chromium pesante. Limiti iPhone<100call/<150000tri sempre,14corpi completi, logoC, camera/SPEED1, CAMBI centro basso44px, riflessoalta. Restano giudizio di Ale, iPhone fisico e bilanciamento generale già aperto. Nessun nuovo sviluppo artistico in questa consegna.

---

# Passaggio WATERPOLO7 — v0.74 tiro Plask, modello invariato

Base main `9e95c00` (PR64 unita, CI45014844635 verde), ramo `codex/v074-tiro-plask`, worktree `/workspace/pallanuoto-v074`. Versione0.74.0. Prima di altro lavoro riallineare main/PR/CI e diff; preservare Claude. Esito CI finale e SHA nella PR, nessun merge/deploy.

**Ultima istruzione di Ale:** il modello è già corretto e non va stravolto. Correggere la mano rovesciata applicando bene le pose; il viso si vedrà dopo. Questo supera il vecchio incarico di aggiungere ossa a viso/piedi. Non riaprire il prototipo facciale `/workspace/pallanuoto-v073`, non toccare mesh/rig/pesi/proporzioni. GLB runtime SHA256 `8fd658a8a89ad0dd242100133daf920eb6cfa492af8f39e95f6ff92124ba6745`, identico alla v0.73.

Il tiro fornito da Ale è trasferito su tutte le52ossa corrispondenti, incluse30falangi/caviglie/punte;415pose dall’inizio animato1/60s alla fine6,917s. Solo Tpose artificiale a0 esclusa; traslazione radice adattata alla vasca, nessun salto/spostamento sul campo. Controller solo visuale dopo `muoviCorpo` e mani. Calibrazione anatomica/rest, D/S senza scala negativa, tempi dei comandi conservati. Tiro standard caricato/torsione; gesti rapidi/speciali non convertiti. Tre ossa del braccio destro raccordate5,9–6,1s per perdita tracking fuori dal video; non inventare distacco o fattore slowmotion. OriginaleSHA41c8bebc… e videoSHAfc44fb47… nei dati generati. Originale integrale sul [ramo di consegna](https://github.com/alessandrofarre1-wq/pallanuoto-3d/tree/655a30fa6236de6edc78190134b6b2e812370b86/animazioni/tiro-plask-01); video locale, non pubblicato.

PrimaCI45053104867 sullo SHA02d0a0d:34comandiPASS,FAILgomito in carica(142,42°). Corretta soltanto l’ancora `loadEnd`5,8→5,9s della stessa clip; prova gestiPASS109,94°D/S, assert55–115°/polso/torsione conservati. Nessuna modifica al rig. Esiti finali nellaPR.

La mano alzata dell’esultanza usa ora il palmo trasversale davanti e polso quasi neutro. Test60campioni/due direzioni, foto confrontate; nessuna modifica al file della mano. Tutte le giunture/palla del motore conservate: confronto fisico4casiD/S×dueversi identico,rilascio175,031ms,errore0. Prove, foto e numeri finali con fase in [rapporto](versioni/v074-tiro-plask.md) e [verifiche](verifiche/v074/README.md). Non attribuire al finale i numeri dei prototipi parziali o quelli che usavano solo2,117s: superati.

Vincoli invariati: iPhone<100draw/<150000tri anche2cambi/replay,14corpi completi; logoC,cameraunica,SPEED1,controlli/carica0,9s/rilascio,riflessoalta,CAMBI basso centro44px. Non fare nuove partite di bilancio: modifica visuale verificata con tracce fisiche accoppiate. Sei partite standard una volta nellaCI completa finale; localeprove mirate/verifica immagini0partite/aspetto. Una solaChrome pesante. Nessuna nuova prova o modifica facciale. Restano giudizio di Ale sulla naturalezza, iPhone fisico e bilanciamento già aperto.

---

# Passaggio WATERPOLO 7 — v0.73 mani e polsi

Ramo `codex/v073-mani-polsi`, worktree `/workspace/pallanuoto-v073-mani`, base main `1452f1a` (PR #63 unita), versione 0.73.0. Prima di altri interventi controllare main, PR, CI e modifiche locali: preservare il lavoro di Claude Code.

Ale ha fermato il tentativo sul volto, poi ha chiesto di conservare mani, polsi e movimenti validi. Questo ramo integra soltanto mani/polsi: 30 falangi aggiunte alle 24 giunture originali. Il volto, le 18 morph e il controller delle espressioni sono quelli della v0.72. Le migliorie a nuoto e tiro già pubblicate restano. Il prototipo facciale locale `/workspace/pallanuoto-v073` è sospeso, non pronto e non fa parte della PR.

Leggere [CLAUDE.md](../CLAUDE.md), [rapporto v0.73](versioni/v073-mani-polsi.md) e [verifiche](verifiche/v073/README.md). Lo SHA e l'esito della CI finale si leggono nella PR. Nessun merge o deploy eseguito.

Rigenerazione: `node strumenti/rigenera-mani-v073.mjs`, con Blender 4.3.2, Python numpy/Pillow e dipendenze npm. Fonte MakeHuman CC0 inclusa e fissata a commit. GLB finale: 8366 triangoli, 8599 vertici, 54 joint. Le 24 rest/IBM e le 18 morph originali sono conservate. Dita solo visuali: `J` e `ballW` fisici invariati. Marker di presa 3 mm oltre il palmo; palla 22,12 cm. Il replay registra soltanto le rotazioni delle nuove falangi perché posizione, scala e visibilità locali sono costanti; il limite storico di 24 MiB è conservato.

Non attribuire al modello il nuovo volto o la qualità artistica del concept. Non fatto: rifacimento viso, clip Plask importate, revisione generale di movimenti/IA o bilanciamento, FPS su iPhone fisico. Sempre meno di 100 chiamate e 150.000 triangoli anche con due cambi e replay, 14 corpi completi. Camera unica, SPEED 1, controlli, logo C, riflesso solo in alta e CAMBI basso al centro restano.

---

# Passaggio WATERPOLO7 — v0.72

Branch `codex/v072-proporzioni-tiro-rimesse`, worktree `/workspace/pallanuoto-v072`, base main7827854(PR62unita), versione0.72.0. Prima di altro lavoro riallineare main/PR/CI e preservare le modifiche; non ripartire dai vecchi checkpoint. Nessun merge/deploy di questa versione.

Leggere [CLAUDE.md](../CLAUDE.md), [rapporto v0.72](versioni/v072-proporzioni-tiro-rimesse.md), [verifiche](verifiche/v072/README.md) e [decisioni superate](decisioni-superate.md).

Ale ha chiesto coerenza di **tutto**: non ingrandire la sola palla. Corpi VIS1,45→1,10 (base bind2,547→1,932m); campo25×20m, porta3×0,90m e palla22,12cm conservati. SagomaGK, punti di lancio, ombre/contatti acqua seguono l'atleta. Questo cambia necessariamente ballW assoluto: non dichiarare identità delle partite conVIS1,45. Test gesto prima/dopo usa scala1,10 in entrambe le fasi e isola solo pose/corpo:4casi, frusta175,031ms, erroreJ/ballW0, traccia identica. Il GLB ha già24joints pesati: niente conversioneFBX/Mixamo necessaria. Migliorato solo tiro classico, non tutti gli speciali.

RimessaGK laterale ora attacco18s, fondo corner18s; eccezione muro di movimento conservata (difesa28s).56voli reali con riprese da partita.update PASS. Non abbassare assert;5suiteNodekeeperPASS e limite mani7m/s conservato con scansione dei picchiIK affinata al lancio.

Gli esiti finali sono riportati nella PR e nel rapporto. Locale: lintPASS, primo prove49/53 con4passi poi corretti e ripetutiPASS, verifica bloccantePASS e aspetto completo in due metà sulla stessa buildPASS. Due cambi66/148150,14corpi; rigori190/240=79,17% dopo esclusione del solo preset automaticoquadrella sui rigori, stessa velocità/precisione/lettura. La CI INTERA dell’ultimo SHA nellaPR è la fonte finale; sei partite una sola volta lì. Il bilanciamento0.71 è solo baseline storica: dopo cambio scala non venderlo come nuova misura. Non eseguire altre8+8gare senza diagnosi/scopo; sei partite standard una volta nellaCI. Nuova foto annunciata non allegata nel messaggio attuale: datiGLB/articolo/riferimenti precedenti disponibili. Nessuna nuova prova facciale. Una solaChrome pesante, browser `/tmp/pallanuoto-browsers`; localhost richiede permesso rete dello strumento.

Restano iPhone fisico/FPS e giudizio di Ale, bilanciamento generale già aperto e nuovi comandi touch speciali ancora da concordare.14corpi completi, sempre<100draw/<150000tri su iPhone anche2cambi/replay; logoC, camera unica/SPEED1, controlli e maxcarica0,9s, riflesso soloalta, CAMBI basso centro44px. Non aggiungere `node_modules`.

Nuovo incarico successivo autorizzato: **prima consegnare questa PR**, poi esportare un GLB con rig più completo/dita e giunture per Plask da video. Asset separato, non sostituire automaticamente quello iPhone. Verificare skin/pesi reali e requisiti del retargeting.

---

# Passaggio WATERPOLO 7 — v0.71: portiere, tiri e stamina

Repository `alessandrofarre1-wq/pallanuoto-3d`, branch `codex/v071-portiere-palla`, worktree `/workspace/pallanuoto-v071`, versione0.71.0, base main `dbf20b61024ca9609e6715abd1aa6e7a59899590` (PR60/61 unite). Le verifiche locali sono chiuse; CI completa e SHA definitivo si leggono nella PR associata al ramo. Nessun merge/deploy eseguito. Prima di altro lavoro riallineare main, PR, CI e diff: preservare Claude e Codex, non riaprire gli archivi sotto.

Leggere [CLAUDE.md](../CLAUDE.md), [rapporto](versioni/v071-portiere-tiri-stamina.md), [dati e fonte](verifiche/v071/provenienza.json), [decisioni cambiate](decisioni-superate.md). Tutto il codice di questa versione deve stare su questo ramo; i vecchi checkpoint non sono la base.

## Cosa contiene

- Contatto continuo della palla con26sfere di torso/testa/braccia/mani del portiere, posa condivisa e reazione/portata limitate. Il sorteggio decide una lettura, non una parata. Corpo e braccia seguono lo stesso bersaglio, anche quando è letto male; nessun tuffo laterale sempre sul vero crossZ. In arrivo anche un tiro deviato ha precedenza sul recupero della palla vagante; le respinte uscenti restano contendibili. Controllo umano preservato.
- Prese solo sulle mani, rare sui colpi ravvicinati; deviazioni oblique ancora verso porta e statistiche coerenti. Nessun obbligo di finta per segnare. Fattore rigori0,41→0,7: ora è la sola lettura corretta e può non bastare fisicamente.240rigori senza finta:188gol,78,3%,22,7±0,7m/s,170ms. Non toccati globalmente mira/potenza per nascondere problemi.
- Porta già3×0,90m; palla disegnata39→22,12cm come quella fisica, palmo e galleggiamento allineati. VIS1,45/BRV0,15/origine fisica di lancio conservati. Stamina compatta sempre,0%compreso, dettagli temporanei. Palomba tesa/CPU prima finta; forti alle quadrelle/spin da tiro; rimbalzo davantiGK e rumore sordo su urto vero.
- Replay adattato alla palla reale: fit prospettico più vicino solo se serve, almeno4pxCSS nei casi provati, primo piano≥2×, testa/mano/porta liberi; orbita/FOV/tempi invariati.18scene/558frame PASS, foto reali in `docs/immagini/v071/`.

## Esiti reali e limiti

Cinque suite Node PASS;51scene sweep30/60/120Hz/2versi; mani max6,8586m/s su50bersagli. Browser:14/14 traiettorie sulla sagoma primaGOL→respinte,24varchi ancoraGOL,4muri reali con seguito (striscio entra, pieno torna). I320tiri a22m/s imposti sono primo esito diagnostico, NONpercentuali di partita. Stamina60stati, palla4scene D/S e667/844 PASS. Traiettorie22scene/42voli Rapier: palomba8m1,396→1,021s/picco3,168→2,076m; bounce1,434m dietro→1,248m primaGK.

Lint PASS. `prove` primo48/51: replay,rigori,statistiche corretti e verificati successivamente con soglie conservate; per Precisione il tiro standard0,7 è distinto dalla nuova quadrella≥0,8, confronto casuale accoppiato e rapporto2,25. La CI INTERA definitiva resta la fonte per lo SHA pubblicato. Aspetto completo PASS: gambe0/7502,0/5300,0/1198; iPhone56/142102 e55/142100. Due cambi61/145944; replay48/146426,14corpi. Cinque confronti immagini ispezionati, riferimenti2–5aggiornati con SHA, menu lasciato entro tolleranza; verifica bloccante indipendente PASS(menu0,01%,3identici,orizzontale0,00%entro tolleranza). Sei partite standard una sola volta nella CI finale. Foglio tiro opzionale interrotto per rendering software superfluo; sei foto replay reali già ispezionate.

**Bilanciamento non risolto:** finale8gare ITA–HUN480s/stessi semi,17,375gol/43,25tiri per squadra,40,17%conversione,32,09%superiorità; Italia10,625–Ungheria24,125,4/15voci in fascia. Baseline8gare0.70:16,125gol/41,375tiri,38,97%/40,32%,11,75–20,50,5/15voci. Divario cresciuto e superiorità ancora bassa. Il precedente candidato15,375gol/23,13% non è il finale: archivi e fasi distinti. Prima di ulteriore taratura leggere i dati e diagnosticare la scelta dei tiri/spazi, non nerfare precisione/potenza globale e non abbassare assert. Non è un campione contro un utente umano o tutte le nazionali.

Non fatto: iPhone fisico/FPS reali, giudizio di Ale sulla naturalezza professionale, riequilibrio generale, nuovi comandi touch speciali ancora proposta0.70. Non ampliare lo scopo da soli. Vincoli sempre<100calls/<150000tri su iPhone anche2cambi/replay,14corpi interi, logoC, camera unica diretta/SPEED1, controlli/carica0,9s correnti, riflesso soloalta, CAMBI basso centro44px. Nessuna nuova prova facciale. Browser `/tmp/pallanuoto-browsers`, una sola istanza pesante; rete localhost/git richiede il permesso dello strumento. Non aggiungere il symlink `node_modules`.


---

# Archivio delle consegne precedenti

> **Dalla v0.62 (riordino)**: la memoria `CLAUDE.md` contiene solo le regole e le decisioni in vigore; la storia completa è in
> `docs/storia.md`, le decisioni cambiate in `docs/decisioni-superate.md`, l'indice in `docs/README.md`. I numeri del
> bilanciamento stanno in `src/taratura.js` (i moduli li importano e li riesportano con lo stesso nome; `npm run taratura` per
> gioco contro realtà) e `npm run prove` esegue in locale gli stessi passi della CI.

> Archivio v0.50: checkpoint per Claude Code conservato sotto la consegna v0.68 in [PASSAGGIO-CLAUDE-CODE.md](PASSAGGIO-CLAUDE-CODE.md). Il testo v0.49 sotto è storico; non usarlo per riprendere il lavoro corrente.

# Archivio — WATERPOLO 7 v0.49

```text
Continua alessandrofarre1-wq/pallanuoto-3d, branch
codex/v049-gesti-articolati, versione0.49. Prima controlla main, PR recenti,
diff locale, CLAUDE.md e CI: Claude e Codex lavorano in parallelo.
Base19c213d dopo PR44 v0.48. Non duplicare o sovrascrivere lavoro altrui.
Leggi docs/verifiche/verifiche-v049.md e docs/verifiche/misure-gesti-v049.json.

Ale chiedeva di correggere i manichini: gomiti/polsi/busto e gesti in acqua.
Implementato: bind corretto del rig, asse mano anatomico separato dalla
presa, basi ortonormali/rotazioni unitarie, IK sulle lunghezze GLB reali,
limite gomito30°, polso per fase e torsione bacino→tre spine→torace.
Layer VISUALE separato in pose.js: carica, frustata, chiusura, ricezione
interrompibile e nuoto a gomito alto/ingresso disteso. J e ballW fisici
conservati. Palla nel palmo reale e raccordo grafico al lancio≤80ms.
Dopo gol avanzano solo gesti già done, senza callback o tempo di gioco;
non estendere ai falli: cambierebbe la disponibilità delle azioni alla ripresa.
Nessun nuovo GLB, triangolo/materiale o modifica alle espressioni facciali.

Prove: npm run gesti (nuovo, in CI),8casi×91campioni D/S sul GLB vero;
carica classica136,67→88,88°, torace/bacino0→−48,10..+26,72°,
polso nel piano del palmo−1,05..+1,27→−26,36..+30,91°.
Errore norma rotazioni0,186→4,44e−16. Nuoto e replay PASS locali,
558fotogrammi della regia ancora leggibili. Due cambi max62/147652,
replay max49/146360 su entrambe le viste,14corpi completi.
Aspetto PASS:0gambe fuori; iPhone59/142480 e58/142224.

Video prima/dopo in docs/filmati/v049-confronto-gesti.mp4 e tavola
in docs/immagini/v049-gesti-confronto.jpg. Sono sequenze controllate
ai tempi startAct, non una partita completa;30fps acquisizione non sono
una misura delle prestazioni su iPhone. Baseline costruita prima dei cambi.

Prima di PR lint/verifica/aspetto e CI INTERA verde sull'ultimo SHA;
sei partite complete una sola volta in CI, per sole PNG verifica --partite=0.
Ispeziona prima di aggiornare riferimenti e non indebolire assert.
Esiti/link definitivi nella PR; non dichiarare PASS una prova solo avviata.
PLAYWRIGHT_BROWSERS_PATH=/tmp/pallanuoto-browsers nel workspace cloud.

Conserva limiti iPhone <100call/<150000tri ANCHE con due cambi,14corpi
interi, nuoto rapido, IA/regole v0.46, regia/replay v0.48 (7s saltabili),
SPEED1, sprint a tocchi, riflesso solo alta, MAX0,9s/tiro al rilascio,
logo C e CAMBI in basso. Ogni PR aggiorna CLAUDE con file/misure/non fatto
ed evidenzia decisioni superate. Nessun merge/deploy.
NON FATTO: dita indipendenti, nuovo rig/GLB, nuove tecniche o comandi,
telecronaca e altri sistemi arcade. Non ampliare lo scopo senza richiesta.
```

## Storico dopo la v0.41

Testo da incollare in Codex per continuare il lavoro dopo la sessione di Claude Code del 15 novembre 2026.

```text
Continua alessandrofarre1-wq/pallanuoto-3d per Ale (non programmatore:
spiegazioni in italiano semplice, brevi, con cosa è cambiato e cosa provare).

PRIMA DI TUTTO, CONTROLLA LO STATO REALE (non fidarti di questo testo):
- git fetch; guarda se la PR 37 (v0.41 completa, ramo
  claude/gracious-rubin-rcvklk) è stata unita in main. La PR 36 (tua bozza
  v0.41) è SUPERATA dalla 37: non riaprirla e non ripartire dal suo ramo.
- Se la 37 è unita: nuovo ramo da main aggiornato. Se non è unita: chiedi
  ad Ale se unirla prima, non duplicare il lavoro.
- Leggi CLAUDE.md (memoria del progetto), docs/verifiche/verifiche-v041.md (sezione
  finale «Chiusura dei punti aperti») e il codice ATTUALE dei file che tocchi
  e di chi li usa. Anche Claude Code lavora sul progetto: il codice può essere
  cambiato rispetto a quanto ricordi.

COSA HA FATTO CLAUDE CODE SULLA v0.41 (nessuna modifica al codice del gioco):
1. sezione3 «centrale destro a 1,71 m»: era un difetto della PROVA. Per
   escludere i contrasti azzerava solo tackleCD, ma il terzo tocco di
   contrasto() in regole.js (regola v0.29) azzera tackleCD apposta e diventa
   fallo; con la nuova sequenza di rnd della v0.41 il computer ci arrivava per
   caso e foul() spostava il difensore di 0,9 m. Ora tests/sezione3.mjs azzera
   anche d.colpi. Soglia INVARIATA a 1,7 m (il tuo passaggio diceva 1,3: nel
   file è 1,7).
   LEZIONE: se una prova fallisce solo nella sequenza completa e passa da
   sola, cerca uno stato rimasto dalla prova precedente o un evento casuale
   (fallo, contrasto, lotta) prima di toccare il comportamento.
2. Riferimenti grafici ispezionati e aggiornati (posizioni della nuova IA,
   «Prototipo v0.41», caratteri). ATTENZIONE: computer diversi (tuo, Claude
   Code, GitHub) disegnano i caratteri in modo diverso; i riferimenti fatti
   su uno danno scarti di qualche % sugli altri. In CI gli screenshot non
   bloccano. Se vedi solo scarti di caratteri, non è un errore del gioco.
3. CI completa PASS su tutti i passi (esecuzione 43693430326).

MISURE DI PARTENZA (8 partite ITA–HUN, per squadra; Mondiali 2025 tra
parentesi): gol 17,4 (13,3), tiri 44,2 (33), espulsioni 7,7 (11), rigori 2,3
(1,8), superiorità trasformate 63% (52%), controfuga 8,6% dei tiri (3%).
Dettagli in docs/verifiche/verifiche-v041.md. Corretta anche la home su iPhone (fascia
in fondo, versione nascosta, immagine tagliata): non rimettere #menu a
inset:0 senza 100lvh/100dvh.

v0.42 (Claude Code): consigli di cambio mai nei primi 90 s e mai in difesa
(anche i cambi scelti in pausa aspettano il possesso); il computer libero
entro 7,5 m tira senza aspettare i 23 s di «pazienza» (npm run occasioni);
menu che sfuma verso #07131d in basso per nascondere la striscia di iOS 26
nelle app aggiunte alla Home. Dettagli in CLAUDE.md.

v0.44 (Claude Code): SCHEMI DELL'UOMO IN PIÙ a fasi (src/uomo-in-piu.js,
src/uomo-editor.js, docs/riferimenti/uomo-in-piu.md). In superiorità i pali NON sono
più fissi (ruoli 1 e 6): sono chi nella fase in corso sta davanti alla porta
(paloUomo in ia.js). Prova: npm run uomo.

REGOLE FISSE DI ALE (da rispettare sempre):
- Ogni PR alza la versione di 0.01 (package.json) e la scrive nel titolo
  («v0.42: …»). Le correzioni di una PR aperta vanno nella STESSA PR.
- Ogni PR aggiorna CLAUDE.md: cosa è cambiato, file, numeri misurati
  davvero, cosa NON è fatto; segnala ogni decisione precedente cambiata.
- Prima della PR: npm run lint, npm run verifica, npm run aspetto, più le
  prove dei file toccati; risultati veri nella descrizione. Mai scrivere PASS
  per una prova non eseguita o fallita. Controlla la CI COMPLETA sull'ultimo
  commit prima di dire che è pronta.
- Non indebolire una prova per farla passare: trova la causa.
- iPhone: sempre meno di 100 oggetti disegnati e 150.000 triangoli, anche
  con due cambi in corso. Nessuna deroga senza ok esplicito di Ale.
- Restano fissi: stile cartoon, 14 corpi completi, camera unica, SPEED=1,
  sprint a tocchi, riflesso completo solo in qualità alta, ombra
  dell'espulso, palla senza contorno, carica 0,9 s e tiro al rilascio, CAMBI
  in basso al centro con area di tocco 44 px (dalla v0.44 visibile SOLO con
  un consiglio urgente o un cambio in corso), regolamento World Aquatics
  18 febbraio 2026. Cosa si vede in partita e quando: docs/riferimenti/hud-priorita.md.
- Il caso del gioco passa solo da rnd(); la grafica usa rndGrafica().
- Nessun merge o pubblicazione senza istruzione di Ale. Prima di cambiare
  direzione in modo grosso, chiedi ad Ale.

COSA RESTA APERTO (scegli con Ale da dove partire):
- Prova di Ale su iPhone fisico della v0.41 (centroboa, strategie
  prepartita, carte tattiche in pausa) e suo giudizio sul gameplay.
- Bilanciamento verso i Mondiali 2025 (per squadra: ~33 tiri, ~13 gol,
  ~11 espulsioni, ~1,8 rigori, controfuga 3% dei tiri): rimisurare con
  npm run bilancio dopo la v0.41 prima di tarare.
- Limiti dichiarati v0.41: un solo slot personale di strategia, niente
  sequenze multi-fase, arbitraggio dei contatti semplificato, niente vero
  sette di movimento con sostituzione del portiere.
- Da verificare con Ale: mano di Tommaso Gianazza (database mancino, file
  dell'aspetto destro); giudizio sul logo.
```
