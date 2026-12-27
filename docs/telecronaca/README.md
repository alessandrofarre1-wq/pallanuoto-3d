## v2.22 — La telecronaca in partita

La prova nelle Opzioni fa ascoltare l’uscita audio del gioco durante Italia–Ungheria. I cataloghi della diretta e del prepartita contengono 9.878 MP3 distinti. I confronti fra versioni contano separatamente i file, le frasi componibili e le chiamate partite durante il gioco. [Registrazioni e verifiche](../verifiche/v222/fonti-telecronaca.md) · [Ascolta la partita](../../public/audio/telecronaca/diretta-in-partita.mp3).

## v1.24 — regia dopo la prova in partita

[Audit e correzioni](audit-regia-v124.md), [misure e limiti](../verifiche/v124/README.md). Cataloghi/2777MP3 conservati; curazione per ID separata. Il numero di registrazioni e le trascrizioni ASR non certificano la naturalezza.

# Telecronaca italiana WATERPOLO7 — v1.23

**2.300 frasi e477 cognomi preregistrati**, Algieba eOrus. Il lotto di1.910 nuove frasi è stato autorizzato e importato: [produzione](generazione-v123.json), [consenso](approvazione-v123.json), [revisione editoriale](audit-editoriale-v123.md), [verifiche](../verifiche/v123/README.md). La libreria copre47eventi con alternative legate a fatti reali; i174temi storici non sono tutti disponibili nel motore.

Cataloghi attivi `audio-v123` / `frasi-audio-v123`, nomi v121 conservati. Per partita2328clip: tutte le frasi e i28convocati. Archivio IndexedDB fino a128MiB, RAM12MiB compressi e24MiB PCM; nessuna AI durante il gioco. Regia con alternanza degli argomenti, priorità al gol e analisi collegate alla vera azione nel tempo del replay. Demo di circa81s in `telecronaca-demo-v123.html`, scena scritta con23nuoveclip, non una partita registrata. Ascolto lungo, pronunce straniere e iPhone restano da verificare con Ale.

[Piano congelato](copertura-v123.md) · [Rapporto versione](../versioni/v123-regia-archivio-telecronaca.md) · [v1.22 precedente](../versioni/v122-telecronaca-repertorio.md)

## Documenti

| Documento | Contenuto |
| --- | --- |
| [Architettura](architettura.md) | Componenti, contratti, tempi, audio, flag e limiti effettivi. |
| [Backlog](backlog.md) | Stato delle nove fasi, dipendenze e prossimi passi. |
| [Mapping leggibile](mapping-eventi.md) · [JSON](mapping-eventi.json) | Tutti i 174 eventi: supporto, trigger, guardie, variabili e falsi positivi. |
| [Audit database](audit-database.md) · [JSON](audit-database.json) | Revisione assistita delle 798 frasi originali, criticità e conteggi. |
| [Eligibilità v0.15](eligibilita-v015.json) | Guardie e binding per ID; ontologia chiusa, dati assenti falsi. |
| [Espansione editoriale](espansione-editoriale.md) | 213 aggiunte originali: 149 A, 64 B, 35 eventi. |
| [Audit audio](audit-audio.md) | Sistema esistente, provider, pronunce, budget e condizioni da verificare. |
| [Voci scelte da Ale](voci-scelte.md) · [configurazione editoriale](voci-scelte.json) | Opzione A approvata il 4 dicembre: Algieba cronista, Orus tecnico. |
| [Piano audio](piano-audio-v102.json) · [provenienza](generazione-v102.json) · [manifest](../../src/telecronaca/dati/audio-v102.json) | 26 enunciati interi, preset e parametri reali, hash, byte e durate; 530.776 byte MP3. |
| [Rapporto v1.02](../versioni/v102-telecronaca-voci-varianti.md) | Copertura, prove, decisioni superate e limiti del pacchetto integrato. |
| [Demo vocali](demo.md) · [metadati](demo.json) · [ASR](asr-demo.json) | Due coppie, stesso copione inventato: 72,288 e 73,104 secondi, senza imitazioni di voci reali. |

L’[originale v0.15](../../dati-sorgente/telecronaca/waterpolo7_telecronaca_v015.json) è preservato byte per byte. Il [catalogo editoriale v1.01](../../src/telecronaca/dati/catalogo-v101.json) è una derivazione deterministica conservata. In partita viene caricato soltanto il [sottoinsieme registrato](../../src/telecronaca/dati/frasi-audio-v104.json), con guardie conservate e abbinamento esatto ID/voce/testo. Inventario, frasi eleggibili e clip realmente disponibili sono quantità diverse.

## Provare il prototipo

Aprire normalmente il gioco, entrare in **Opzioni → Telecronaca · Algieba e Orus** e attivare «Voci registrate». Dalla v1.03 non serve un parametro nell’URL: il pannello è visibile, la voce inizialmente spenta. Sono disponibili volume e frequenza Discreta/Normale/Vivace. Copertura corrente: passaggi confermati, tiri, pali/traverse, inizio periodo, scatto vinto, falli personali e rigore parato; inoltre gol, parate definitive, falli ordinari e in attacco, espulsioni semplici, rigori assegnati, timeout, replay, fine periodo e fine partita. Gli eventi fuori dal pacchetto rimangono silenziosi. Ale ha approvato voci e ruoli; l’ascolto esteso durante vere partite e su iPhone resta da completare.

Per la diagnosi usare `?debugTelecronaca=1`: il pannello nel menu mostra contesto, eventi, scelte, scarti, priorità, code e audio. Non aggiunge informazioni sopra palla o giocatori. Con voce spenta non vengono creati motore, timer o download delle voci. Per disabilitare tecnicamente anche il pannello usare `?telecronaca=0` oppure `VITE_TELECRONACA=0`: ogni0 prevale, anche con preferenza salvata vera. I vecchi flag1 restano compatibili ma non accendono la voce da soli.

La pagina locale `telecronaca-demo.html`, raggiungibile dalle Opzioni, permette di ascoltare tutte le nuove registrazioni singolarmente. Le vecchie coppie Qwen restano archiviate in `demo.md`; non sono più le voci del runtime. Il nuovo pacchetto non pronuncia cognomi o statistiche variabili.

## Controlli ripetibili

```bash
npm run telecronaca-catalogo
npm run telecronaca-dati
npm run telecronaca-core
npm run telecronaca-audio
node tests/telecronaca-adapter-v101.mjs
npm run telecronaca-importa
npm run telecronaca-runtime
npm run telecronaca-integrazione
```

L’ultimo comando costruisce il gioco ed esegue il confronto browser; con una build aggiornata si può aggiungere `-- --no-build`. Usare una sola istanza Chromium pesante alla volta. Le prove generali e la CI restano necessarie: gli esiti reali dell’ultimo SHA sono nel rapporto della versione.

Per aggiornare intenzionalmente la derivazione dopo una modifica editoriale:

```bash
node strumenti/prepara-telecronaca.mjs --write
node strumenti/prepara-telecronaca.mjs --check
```

Il compilatore verifica SHA originale, copertura dei 174 eventi, 798 + 213 ID, binding, segnaposto e guardie note. Non genera audio né contatta servizi. La ricetta di montaggio delle demo è documentata in [demo.md](demo.md) e usa soltanto gli originali già scaricati.

## Importare registrazioni già disponibili

`strumenti/importa-audio-telecronaca.mjs` non genera voci e non usa rete o credenziali. Il default è un dry-run: segnala le sorgenti mancanti senza pubblicare un manifest incompleto. L’importazione esplicita converte frasi intere, verifica durate/hash/byte e scrive un lotto immutabile; il manifest viene sostituito soltanto quando il lotto è completo.

```bash
node strumenti/importa-audio-telecronaca.mjs --sorgenti /percorso/originali
node strumenti/importa-audio-telecronaca.mjs --importa --sorgenti /percorso/originali --ricevute /percorso/ricevute
```

Le registrazioni sono precaricate dalla stessa origine e poi riutilizzate senza rete. Questo non certifica la prima installazione offline dell’intera applicazione. Nessuna produzione estesa a pagamento è autorizzata dalla scelta delle voci.
