# v1.06 — lettura del portiere e parità numerica

Base `main` 433b2f4 / v1.05, ramo `codex/v106-gioco-tattico`, package 1.6.0. Ale ha autorizzato di integrare nel gameplay gli spunti delle quindici fonti di telecronaca, distinguendo proposte ed evidenze e confrontandoli con quanto già esiste.

La [mappa dei venti interventi](../gameplay/spunti-telecronache-audit-v106.md) conserva l'intero backlog. Questo è il primo incremento: corregge tre lacune dimostrabili nel codice esistente. Non introduce venti sistemi nuovi né attribuisce misure scientifiche alle ipotesi delle telecronache.

## Cambiamenti

- **Portiere:** la destinazione del tiro già perturbata dall'errore di mira non entra più nella sua lettura. Due posizioni visibili della palla forniscono una previsione del volo; l'acquisizione è assorbita nella reazione già esistente. Una schermatura numerica tridimensionale ritarda il primo avvistamento. La sagoma fisica resta presente durante l'attesa: non si può attraversare il portiere solo perché non ha ancora letto il tiro. Finte, contatto, respinta/presa e recupero restano attivi.
- **Muro:** un difensore stordito non è più considerato una copertura disponibile sulla quale il portiere possa fare affidamento. Geometria e disponibilità del muro seguono le condizioni fisiche esistenti, senza aggiungere una nuova soglia d'orientamento.
- **Effettivi:** superiorità e inferiorità dipendono dalla differenza fra i giocatori di movimento disponibili, distinguendo 6v6, 6v5, 6v4, 5v5 e 4v4. Schemi di parità che richiedono sei atleti non partono in parità ridotta; posti e marcature vive vengono conservati. Si riparano soltanto i riferimenti a esclusi quando c'è un attaccante scoperto; la consegna del controllato rimane riservata. Al rientro nello stesso possesso il preset conserva il proprio taglio.
- **Coerenza:** tipo del tiro, azione statistica, tempo trascorso in difesa alla pari e braccio del muro usano gli stessi effettivi. Non viene ridefinito il contatore storico delle superiorità, che resta legato alle esclusioni e non costituisce un censimento delle opportunità effettive.

È corretto anche un problema emerso nella revisione: la durata del movimento delle mani veniva limitata prima del sorteggio definitivo, che poteva poi trasformarlo in un gesto fallito. Ora la scansione considera direttamente il gesto effettivo, mantenendo il limite di 7 m/s.

## Evidenze già raccolte

Questi risultati sono della fase mirata, prima del campione completo e della CI finale:

- Test Node del portiere PASS: entrambi i versi e le squadre, metadata nascosti inaccessibili, velocità interne diverse a parità di osservazioni, finte, occlusione tridimensionale e tiro alto libero, nuova traiettoria, reset e sagoma passiva finita. Reazione verificata a 30/60/120 Hz.
- Nel caso riprodotto di raccordo fallito, velocità della mano 12,4008 → 6,6247 m/s; revisione indipendente di 810 raccordi, massimo 6,6486 m/s. Nessun parametro di potenza o precisione globale cambiato.
- Sonda numerica su nove voli Rapier liberi: risposta netta prima/dopo 0,1105 s; previsione verticale differente di 1–6 mm. L'acquisizione non aggiunge una seconda attesa al tiro già visibile.
- Test numerici/muro PASS: due versi, parità piena/ridotta, superiorità e rientri, slot distinti, consegne vive e controllato conservati, nessun teletrasporto, statistiche e braccio coerenti. La transizione 5v5→6v6 nello stesso possesso conserva l'entrata del preset.
- Regressioni Node già eseguite: contatto/profilo/lettura del portiere, deviazioni, traiettorie Rapier, cambi difensivi e rientri PASS. Lint preliminare PASS.

La prova browser integrata, il confronto di otto partite con semi comuni prima/dopo, le suite complete e le viste finali sono ancora da concludere al momento di questo checkpoint. Gli esiti reali finali appartengono alla PR, non vanno dedotti dai soli test mirati.

## Misure e campioni

Il primo tentativo di campione è stato interrotto dal riavvio dopo tre partite; non ha prodotto un riepilogo completo e non viene usato come bilancio. Il confronto successivo usa otto semi nuovi, dal numero 4 al numero 11 moltiplicati per 7919, tempi da 480 s, stessa coppia ITA–HUN e checkpoint esterno per conservare ogni partita completata. La base è una copia immutabile della build v1.05. Un solo Chromium pesante locale, con tre pagine per questo campione, come previsto dallo strumento del progetto.

Correggere la classificazione 5v5 cambia anche alcune categorie statistiche: non confondere un dato riclassificato con un miglioramento d'efficacia. Otto incontri sono un controllo diagnostico; scarti piccoli non provano un nuovo equilibrio generale. Nessuna taratura della mira o della potenza per compensare scelte tattiche sbagliate.

## File, decisioni e limiti

Nuovi `lettura-portiere.js` e `situazione-numerica.js`; aggiornati `fisica.js`, `parata-portiere.js`, `ia.js`, `muro.js`, `statistiche.js` e i soli parametri di lettura in `taratura.js`. Tre prove nuove e voci di CI; audit, storia e consegne aggiornati. Nessun nuovo asset o servizio a pagamento.

Superati: lettura della finta dal punto finale nascosto, muro disponibile durante stun, superiorità dedotta dalla sola presenza di un escluso avversario. Conservati: regolamento WA 18/02/2026, modelli e rig di Claude, Plask, viso/esultanze, telecronaca, controlli, camera e velocità unica.

Limiti espliciti: l'occlusione usa proxy numerici di torace/testa, non la mesh completa, le braccia o un modello del campo visivo; la previsione usa la gravità e non conosce in anticipo gli effetti successivi di aria, rotazione o acqua. Una nuova revisione della traiettoria richiede una nuova lettura. Il 6v4 viene riconosciuto ma usa ancora i posti esistenti, senza nuovo copione dedicato. Il conteggio considera i giocatori di movimento come il resto del motore; la gestione tattica di un portiere espulso rimane un tema separato. Gli altri diciassette punti del backlog non sono dichiarati completati.

Vincoli immutati: meno di 100 chiamate grafiche e meno di 150.000 triangoli, anche con due cambi e replay; 14 corpi completi. FPS su iPhone fisico e resa professionale non sono certificati da queste prove. Nessun merge della PR o deploy da parte di Codex.
