# Telecronaca italiana WATERPOLO 7 — v1.01

Primo incremento: audit completo, **1.011 testi in inventario**, motore osservativo dietro flag, quattro clip locali di prova, due confronti vocali e verifiche automatiche. La resa premium e la produzione audio completa restano da validare per incrementi.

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
| [Demo vocali](demo.md) · [metadati](demo.json) · [ASR](asr-demo.json) | Due coppie, stesso copione inventato: 72,288 e 73,104 secondi, senza imitazioni di voci reali. |

L’[originale v0.15](../../dati-sorgente/telecronaca/waterpolo7_telecronaca_v015.json) è preservato byte per byte. Il [catalogo runtime](../../src/telecronaca/dati/catalogo-v101.json) è una derivazione deterministica, non una sostituzione del sorgente. Inventario, frasi eleggibili e clip realmente disponibili sono tre quantità diverse.

## Provare il prototipo

Aprire il gioco con `?telecronaca=1`, entrare in **Opzioni** e attivare «Due voci italiane». Sono disponibili volume e frequenza Discreta/Normale/Vivace. Il pacchetto contiene soltanto gol, parata, time out e una risposta B nel replay: le altre frasi prive di audio restano silenziose. Le voci sono sperimentali e non ancora approvate da Ale.

Per la diagnosi usare `?telecronaca=1&debugTelecronaca=1`: il pannello nel menu mostra contesto, eventi, scelte, scarti, priorità, code e audio. Non aggiunge informazioni sopra palla o giocatori. Senza flag non vengono creati motore, timer o download delle voci. Il flag di build equivalente è `VITE_TELECRONACA=1`.

Il confronto delle coppie vocali si apre dal collegamento nelle Opzioni oppure dalla pagina locale `telecronaca-demo.html`. È un copione dimostrativo, non una registrazione di una partita del motore. «Nagy», naturalezza, intensità e coerenza dei timbri richiedono ascolto e approvazione.

## Controlli ripetibili

```bash
npm run telecronaca-catalogo
npm run telecronaca-dati
npm run telecronaca-core
npm run telecronaca-audio
node tests/telecronaca-adapter-v101.mjs
npm run telecronaca-integrazione
```

L’ultimo comando costruisce il gioco ed esegue il confronto browser; con una build aggiornata si può aggiungere `-- --no-build`. Usare una sola istanza Chromium pesante alla volta. Le prove generali e la CI restano necessarie: gli esiti reali dell’ultimo SHA sono nel rapporto della versione.

Per aggiornare intenzionalmente la derivazione dopo una modifica editoriale:

```bash
node strumenti/prepara-telecronaca.mjs --write
node strumenti/prepara-telecronaca.mjs --check
```

Il compilatore verifica SHA originale, copertura dei 174 eventi, 798 + 213 ID, binding, segnaposto e guardie note. Non genera audio né contatta servizi. La ricetta di montaggio delle demo è documentata in [demo.md](demo.md) e usa soltanto gli originali già scaricati.
