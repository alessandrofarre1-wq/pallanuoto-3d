# Esiti finali v1.07 per la consegna a Claude

Codice verificato: 8be4a90d60ba2199e1cbe4d426037d18c7ef6ed3, confluito senza differenze di contenuto in main be8ba35 tramite PR #90. Questi dati riguardano il combinato con la PR #89 di Claude.

- [PR #90 e descrizione finale](https://github.com/alessandrofarre1-wq/pallanuoto-3d/pull/90).
- [CI finale 47513573359](https://github.com/alessandrofarre1-wq/pallanuoto-3d/actions/runs/47513573359):109/109 comandi npm PASS. Include sei partite standard, rotazione, portiere, numeri, attacco, difesa, cambi e replay.
- Lint e mirate locali portiere/percezione, numeri/muro/motivi, contatto, rotazione e attacco PASS. Per contenere tempi e consumo richiesti da Ale la suite completa è stata fatta una volta in CI sul combinato. Non dichiarare109test locali; la corsa precedente si era interrotta dopo104passi prima dell'unione.
- Confronto pixel locale FAIL:4,78%/0,59%/1,06%/1,70%/1,36%, tutti e cinque ispezionati; differenze visibili soprattutto in caratteri, testi e versione. Riferimenti/tolleranze conservati. Anche CI ha avvisi immagini:4,14%/0,97%/2,98%/2,10%/1,64%, non bloccanti nel workflow esistente.
- Aspetto, sei viste locali PASS: iPhone84464chiamate/149.484triangoli, iPhone66759/147.915; massimo149.484. Sono fotogrammi durante un gol; le viste chiamate“nuoto” mostrano una postura verticale e non certificano la nuotata.
- CI gambe fuori dall'acqua:0/7506verticali,0/5121in nuotata,0/1359intermedi. Due riserve visibili:73/149.450 e74/149.477. Primo draw replay47/90.637 con16corpi. Limiti rispettati nei casi verificati; nessuna certificazione di FPS su iPhone fisico.

## Campione del combinato

[Aggregato originale](campione-8-gare.json) e [confronto con le fasce del progetto](taratura.txt). Otto gare ITA–HUN, tempi480s, semi4–11 ×7919: tutte finite, zero errori e nessuno stallo rilevato dal raccoglitore.

| Per squadra e partita | Risultato |
|---|---:|
| Gol |16,625|
| Tiri |39,8125|
| Tiri trasformati |41,76%|
| Espulsioni |15,1875|
| Quota dalla lotta al centro |63,37%|
| Rigori |1,875|
| Superiorità trasformate, denominatore storico |46,50%|
| Azioni |73,625|
| Durata azione in parità |14,23s|
| Palla in mano prima del passaggio |1,066s|

7/15voci nelle fasce: ancora alti gol, tiri, espulsioni e numero di azioni; azioni in parità brevi. Non sono stati cambiati mira, potenza o arbitro per far rientrare il campione. Il contatore storico delle superiorità conta esclusioni, non opportunità effettive.

Il riferimento mainv1.06 di Claude è il suo campione16gare in PR #89. Semi/campione diversi: non è un prima/dopo accoppiato e non prova un effetto causale o un nuovo equilibrio. Il vecchio campione Codex8+8 su mainv1.05, in verifiche/v106, è storico e non descrive questo combinato.

Riproduzione del solo raccoglitore con checkpoint, già presente nel repository:

    PLAYWRIGHT_BROWSERS_PATH=/tmp/pallanuoto-browsers python docs/verifiche/v106/riproduci-campione.py --partite=8 --tempo=480 --paralleli=3 --dist=/percorso/build --seme-da=4 --checkpoint=/percorso/casi.json --salva=/percorso/sintesi.json

Non riutilizzare checkpoint dopo cambiamenti della build. Non rigiocare il campione solo per preparare la consegna documentale.
