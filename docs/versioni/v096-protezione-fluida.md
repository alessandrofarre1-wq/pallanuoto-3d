# v0.96 — protezione della palla senza scatti

Base main `6f509a69b8418ea80568e97d8c6f766706f5ce08`, PR78 v095 unita da Ale. Ramo `codex/v096-continuita-azione`, versione 0.96.0. Worktree precedenti conservati. Nessun merge/deploy.

## Richiesta e primo intervento

Ale concentra il lavoro su movimenti, scelte IA, controlli e grafica, con la sensazione di vivere una vera partita. Questo è un primo intervento circoscritto sulla continuità del corpo; non dichiara completati tutti e quattro gli aspetti.

Difetto riprodotto: quando il difensore attraversava l'asse del braccio che protegge la palla, il calcolo dell'angolo passava da un estremo all'altro. Anche il cambio dell'avversario più vicino poteva cambiare la posa in un solo frame. Il raccordo dei gesti non interveniva perché il giocatore non aveva iniziato un nuovo gesto.

La sola posa visuale ora raggiunge la nuova rotazione con risposta graduale e velocità limitata. Spalle, braccia e mano seguono la medesima rotazione. Quando parte un gesto, si perde palla o si torna al nuoto, la memoria della protezione converge a zero. Il reset della posa ferma resta distinto dalle discontinuità vere (identità, tempo, teleport): al fischio non si riavvia continuamente la protezione. Limite di torsione precedente conservato.

Produzione: `src/grafica/gesto-vista.js`, `src/grafica/pose.js`. Test nuovo `tests/protezione-palla-v096.mjs`, comando `protezione-palla`, CI aggiornata; package/lock e documenti. GLB, rig, pesi, clip Plask di Ale, espressioni e geometrie conservati. Nessuna nuova prova del viso. IA, controlli, velocità, potenza, precisione e regole non cambiano in questo primo intervento.

## Misure e verifiche

[Prove e dati](../verifiche/v096/README.md). 36 pose controllate: tre situazioni, destri/mancini, due direzioni, 30/60/120 Hz. Prima 12/36 conformi, dopo 36/36; errori browser zero. A 60 Hz lo scatto massimo del torace scende da circa 37° a 1,1° per frame; la palla da circa 42 cm a meno di 2,5 cm. Tutte le tracce di giunture fisiche `p.J` e punti di lancio `ballW` coincidono prima/dopo, frame per frame. Sono fixture del rig, non partite né prove degli FPS di un telefono.

La variante iniziale aveva già ridotto gli scatti, ma l'audit ha trovato la memoria riavviata durante gli stop e conservata troppo a lungo fuori dalla protezione. Entrambi corretti prima della consegna. Nessuna soglia storica abbassata, nessun riferimento screenshot sovrascritto. Otto suite mirate, lint e aspetto completo PASS; partita intera identica alla baseline. iPhone59/132388, due cambi68/139200, replay49/136678. Cinque screenshot FAIL e ispezionati, stessi scarti già presenti sulla v095 e riferimenti invariati; dettagli nelle verifiche. CI completa sull'ultimo SHA nella PR.

## Limiti e seguito

Sempre meno di 100 chiamate e 150000 triangoli su iPhone nelle scene verificate, con 14 corpi completi anche durante cambi/replay. Questa correzione non aggiunge geometria o materiali. Restano qualità delle altre transizioni, efficacia/ritmo IA, intenzioni touch e resa artistica complessiva da valutare per sequenze complete; il giudizio di Ale e gli FPS sul suo telefono restano necessari. Non è una dichiarazione di qualità professionale raggiunta.
