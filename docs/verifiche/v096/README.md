# Verifiche v0.96

Base main6f509a69, PR78 unita; ramo codex/v096-continuita-azione. Fonte precedente nella v095 locale conservata, stesso albero del merge. Non riutilizzare numeri dei candidati come esiti del definitivo.

## Diagnosi del rig

Stesso test sul codice prima e dopo: 36 scene controllate, con difensore che attraversa il lato palla, scambio dell'uomo più vicino, fischio/fermo/ripresa. Mani D/S, due direzioni, 30/60/120Hz. Il moto del difensore è imposto nella fixture: non si tratta di una partita completa o di una prova della scelta difensiva dell'IA. Nessuna verifica nuova di espressioni facciali.

[Prima](prima.json):12/36 conformi; [dopo](dopo.json):36/36. Limiti indipendenti sul moto osservato di torace, braccia, palla e spalle. Tutti gli hash delle tracce fisiche J/ballW coincidono. A60Hz torace circa37°→1,1° per frame e palla42→meno2,5cm; le frequenze sono simulate, non FPS su iPhone. Massimo sulle frequenze: torace78,05→1,11rad/s, braccio300,45→5,36rad/s, palla43,71→1,49m/s. Le foto sono fixture isolate con due corpi, non misure del budget della partita.

Primo candidato: scatto già ridotto, ma reset ripetuto al fermo e memoria congelata fuori dalla protezione trovati dall'audit. Corretti separando la discontinuità dal reset della posa e facendo convergere la memoria a zero nei gesti/perdita/nuoto/parata. Il prima aveva12positivi; la prima diagnosi minima a60Hz comprendeva soltanto8casi, distinta dai36finali.

## Verifiche di consegna

Partita completa ITA–USA sulla build v095 conservata: PASS; sulla v096: PASS e statistiche identiche byte per byte ([baseline](partita-prima.json), [log](aspetto.log)). Gambe fuori acqua 0/7333 verticale, 0/5549 nuoto, 0/1286 misto. Si tratta di un confronto di regressione della stessa partita, non di taratura generale.

Otto suite locali del definitivo PASS: tiro visuale, finta fluida, gesti fluidi, nuova protezione, nuoto coerente, gioco fermo, replay e ritocchi ([riepilogo](prove.log)). Lint PASS. La restante suite completa e sei partite standard sono demandate a una sola CI finale sull'ultimo SHA, per evitare duplicazioni; esito nella PR. Nessun assert storico abbassato.

Aspetto completo e sei viste PASS, immagini ispezionate: [foglio](../../immagini/v096/aspetto.jpg). iPhone grande/piccolo59chiamate/132388triangoli; vista nuoto laterale49/145396. Due cambi reali PASS: massimo68/139200,14corpi completi più due comparse. Replay PASS,14corpi, massimo49/136678. Sono scene misurate, non FPS di un telefono reale; geometria/materiali invariati. Limiti vincolanti sempre<100/<150000.

`verifica --partite=0` funzionale PASS; cinque confronti immagini bloccanti FAIL, ispezionati nel [foglio](../../immagini/v096/confronti.jpg): menu4,78%, scatto0,74%, azione56,58%, iPhone piccolo34,26%, grande34,95%. Stesse percentuali già documentate sulla v095 nel medesimo ambiente; riferimenti e tolleranze non cambiati, avvisi CI non bloccanti già presenti su main. Nessuna baseline sovrascritta. Questo controllo non dichiara raggiunta la qualità artistica professionale.

[Prima/dopo della protezione](../../immagini/v096/protezione-prima-dopo.jpg): frame59/60/66/90, stessa traiettoria controllata del difensore; la sequenza mostra il cambiamento graduale invece del salto. Gli otto PNG originali sono nella stessa cartella. Le prime catture diagnostiche erano prive della posizione aggiornata della palla: sono state scartate; quelle consegnate usano il render del gioco e mostrano la palla sul palmo.

Non fatto: nessuna nuova modalità, modifica IA/controlli/regole o revisione artistica del modello. L'obiettivo dei quattro aspetti resta un lavoro per interventi successivi, non è dichiarato completato da questa PR. Resta da giudicare su iPhone una sequenza umana completa circolazione→ricezione→finta→tiro→rientro. Nessuna nuova prova facciale. Nessun merge/deploy.
