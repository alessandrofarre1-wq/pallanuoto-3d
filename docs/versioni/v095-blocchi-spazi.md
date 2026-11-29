# v0.95 — blocchi, spazi e occasioni

Base main `abc41b40fc49d762afb33568cba914ce30d40f46`, PR77 v0.94 unita da Ale, CI46261556373 verde. Ramo `codex/v095-blocchi-e-spazi`, versione0.95.0. Vecchi worktree preservati. Nessun merge/deploy.

## Richiesta e correzioni

Ale chiede di completare autonomamente efficacia dei blocchi, ordine dell'attacco e lettura della boa. Prima si è confrontato il codice con i dati della v094; non sono state ripetute le due gare di baseline né una taratura8/16partite.

- **Preparazione:** il blocco spontaneo richiede il compagno già vicino (1,15m anziché3,2). P può usare ala o punto disponibile; se sale il punto, un altro atleta copre realmente il centro prima della partenza. Tempi, spostamenti, controllo umano e limiti di due schemi conservati.
- **Spazi:** la copertura usa la corsia lasciata dal tagliante. Waypoint laterale1,35m, arrivo0,3m; passare il piano del blocco non basta senza1m di separazione laterale. Nessuno stun o riordino istantaneo.
- **Uscita:** pop/roll scelto una volta secondo difensori, corridoio di passaggio e corpi dei compagni, entro distanza utile6,5m. Se tutte le vie sono occupate resta fermo e rivaluta ogni0,2s; quando trova una via la conserva. Alla presa, la CPU tira con vantaggio effettivo, senza attendere un nuovo giro di circolazione. Un marcatore superato alle spalle è distinto da un aiuto: gli altri difensori vicini e il portiere restano considerati. Contrasti e controlli al rilascio conservati.
- **Ritorni:** il vecchio controllo era disattivato per la sola vicinanza del difensore; contro pressing valeva quasi sempre. L'eccezione ora richiede un contrasto effettivo. Dai-e-vai, nuovo vantaggio, scarico necessario e scelte umane restano leciti.
- **Boa:** nessun bonus arbitrario. I78servizi v094erano meno di85in assoluto, ma più frequenti sul totale (9,18%contro8,70%). Si verificano linee libere/chiuse e decisione reale: quattro casi aperti serviti con presa e quattro chiusi evitati, D/S e dueversi. Il numero assoluto da solo non dimostrava un difetto.

## Verifiche

[Misure, fasi e fonti](../verifiche/v095/README.md). Le scene isolate del seguito di un'uscita hanno0/4conclusioni sul codice precedente e4/4sul corretto, con passaggio/presa/tiro fisici; otto casi chiusi rispettati. Distinte dalle12preparazioni P a difesa mobile: nessun tiro è imposto per far riuscire lo schema.

Prove complete, campione finale accoppiato e immagini sono riportati nelle verifiche; la PR riporta la CI intera sull'ultimoSHA. Sei partite standard solo in CI, una Chromium pesante alla volta. Riferimenti e tolleranze delle immagini invariati; si ispezionano gli scarti, senza sovrascrivere baseline per ottenere verde.


Ultime correzioni emerse nelle partite: la copertura centrale può ricevere palla e restare selezionata senza annullare il P, poi mantiene il proprio compito durante il blocco. La semplice circolazione CPU rispetta preparatori e bloccante anche durante la sosta; occasione palese, boa e scelte umane prevalgono. Il bloccante usa lo sprint esistente per uscire se spazio e stamina lo permettono. Dopo un servizio effettivamente partito, il riferimento tattico resta valido fino al tempo di volo più la finestra di ricezione; nessun tempo aggiunto al possesso, intercetto/cambio possesso lo annullano normalmente.

Prove per fasi: 82/82 prima delle ultime correzioni, poi 7/7 mirate e 3/3 controlli; sul runtime definitivo 9/9 suite interessate e tre controlli Node PASS, lint e aspetto completo PASS. Due gare diagnostiche accoppiate: blocchi con ricezione/tiro 0/0 → 3/3, ritorni senza progresso 23,18% → 16,06%, tempo schierato con una coppia sotto 1 m 6,32% → 4,85%; servizi boa 78/850 → 89/872. Dati misti: altre entrate con ricezione/tiro 3/2 → 2/1; gol/tiri 28/70 → 25/66. I tre tiri dal blocco sono tutti nel seme 33. Nessun bilanciamento generale da due gare. Sequenza vera: servizio, presa, tiro respinto e recupero difensivo; nessun contatto del blocco osservato in quella specifica sequenza.

iPhone nelle scene finali: foto fino a 56 chiamate / 146336 triangoli, due cambi reali 68/139200, replay 49/136678; 14 corpi completi più due comparse nei cambi. Cinque confronti immagini bloccanti locali FAIL e ispezionati, riferimenti/tolleranze invariati; CI screenshot non bloccante già su main. CI completa dell'ultimo SHA nella PR. Nessun merge/deploy.

## File e limiti

Produzione: `ia.js`, `entrate.js`, `tiri.js`, `ritmo-attacco.js`, `taratura.js`. Nuovo test `attacco-coordinato-v095.mjs`; fixture ritmo/schemi aggiornate alle condizioni reali senza abbassare soglie. Sonda storica estesa per fotografare un servizio effettivo del blocco invece del solo avvio. Versione, CI e documenti aggiornati.

Modello, scheletro, pesi, animazioni artistiche, volto, materiali, interfaccia e controlli invariati. Nessuna nuova prova facciale né modifica globale a potenza, precisione o velocità. Difesa coordinata, superiorità, cambi e ripartenze preservati. Budget vincolante iPhone<100chiamate/<150000triangoli, anche due cambi e replay,14corpi completi. Nessuna promessa di gol da ogni blocco o di ordine perfetto; risultati misti del campione dichiarati, giudizio e FPS su telefono fisico ancora da Ale.
