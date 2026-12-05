# v1.07 — portiere, parità e integrazione della PR89

Base main `43b7246`, PR89 di Claude/v1.06, package1.7.0, ramo `codex/v107-gioco-tattico`. Ale autorizza gli spunti tecnici delle quindici fonti e segnala l’unione della PR89 durante le verifiche. [Audit dei20interventi](../gameplay/spunti-telecronache-audit-v106.md); [checkpoint prima dell’unione](v106-lettura-portiere-parita.md).

## Comportamento e integrazione

Il portiere legge due posizioni visibili dopo il rilascio, senza la destinazione nascosta già perturbata; acquisizione assorbita nella reazione esistente, occlusione numerica3D e corpo fisico passivo durante l’attesa. Limite mani7m/s calcolato sul raccordo effettivo, dopo il sorteggio. Un difensore stordito non costituisce un muro disponibile. Superiorità e inferiorità confrontano i giocatori di movimento effettivi:6v6 distinto da5v5/4v4 e6v5/6v4/5v4; statistiche e braccio coerenti, consegne vive, controllo umano e preset al rientro conservati.

PR89 conservata integralmente: mani delle esultanze, posa caricata Plask, giro verso la porta, allontanamento al fischio e interferenza soltanto se ostacola. Parametri arbitrali invariati dal nuovo main: ESPULSIONI5,2/0,15, palleggio0,13, RIGORI0,27/0,15/0,3. Nessuna ulteriore taratura di potenza, precisione, falli o ritmo per nascondere risultati. In statistiche conservati sia scarto reale sia espMotivi/rigMotivi e firme aggiornate. Conflitti documentali risolti mantenendo entrambe le consegne; non ripristinare lo stato prima di Claude.

## Correzioni emerse nell’integrazione

- La seconda correzione del fronte da nuoto usava ancora16rad/s e poteva aggirare GIRO_TIRO. Applica ora lo stesso tetto6rad/s. Test di Claude conservati, aggiunti40casi di tiro/carica con inerzia laterale/opposta, due versi e mani: PASS, massimo344°/s, stato finito e rilascio. Nessun nuovo limite di potenza o precisione.
- Il caso di ripartenza fallito era allestito con gli atleti spostati nella propria metà, ma la palla rimaneva alla conclusione precedente vicino alla porta avversaria. Il nuovo tempo di lettura GK ha reso visibile questa dipendenza: `contropiede` annullava l’apertura prima dell’aggiornamento della palla tenuta. Spostata anche la palla recuperata nella fixture, senza modificare produzione, assert o soglie. PASS: distanza minima2,11m (>1,6), compagno vicino al portatore15/123istanti (<20%). La diagnosi prima/dopo conserva le coordinate e l’apertura annullata nel caso errato.

## Fasi delle prove

- Storico prima di PR89: campione8+8gare basev1.05 controcheckpoint Codex, miratePASS. La corsa locale è stata interrotta dopo104passi completati, senza riepilogo finale; non dichiararla107/107. CI d2dfed0 fallita nel caso di transizione finale di attacco: minima distanza1,56m, compagno vicino al portatore84/119istanti. Tutto ciò non descrive il combinato.
- Dopo l’unione: mirate portiere/numeri/muro/contatto PASS, motivi espulsioni/rigori conservati e verificati. Rotazione e attacco PASS come sopra. Nuovo campione8gare del combinato (nessun nuovo8+8: il riferimento main di Claude è il suo campione16gare, non accoppiato), nuovo campione, suite completa, viste e CI devono riferirsi al codice combinato. Risultati definitivi e ultimo SHA nellaPR; non dedurre il bilanciamento dalle sole prove geometriche o dalle misure storiche.

## Limiti e non fatto

Proxy torace/testa senza braccia o campo visivo, previsione che non anticipa futuri urti/acqua/rotazione; nuova revisione richiede nuova lettura. Anticipo dei passaggi invariato.6v4 riconosciuto ma senza nuovo copione dedicato; esclusione del portiere e denominatore storico delle superiorità restano separati. Non sono completati tutti20interventi; il ritmo, i passaggi nervosi e il corpo più naturale indicati da Claude restano aperti. Vincoli <100chiamate/<150000triangoli e14corpi completi, modelli/rig/camera/controlli/audio conservati. FPS su iPhone fisico e qualità professionale non certificati. Nessun merge/deploy da parte di Codex.
