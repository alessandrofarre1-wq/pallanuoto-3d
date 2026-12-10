# Regole in vigore: difesa

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## Difesa
- Coordinamento v0.93 (`difesa-coordinata.js`, prova `npm run difesa-coordinata`): consegne a coppie anche vicino alla porta e senza `cut`; valutare entrambi i nuovi uomini, non solo il compagno più vicino al primo pericolo. Marcatore superato/lontano, guadagno reale e seconda minaccia copribile; permanenza 2,5 s. Non cambiare consegne di `ctrl`, né in entrata né in uscita; riservati anche il raddoppiante manuale e chi rallenta il portatore. Coordinate del corpo conservate; riferimento alla nuova identità aggiornato, niente inseguimento del vecchio bersaglio.
- Un solo aiuto automatico di squadra, senza sommarlo a raddoppio manuale o copertura del cambio volante. Non sottrarre il marcatore alla boa o al portatore; un compagno semplicemente vicino non è una consegna. Concedere solo il perimetro lontano/lasciato dalla zona o, su pericolo urgente, l’ala larga sul lato debole. Usare anche la distanza reale dalla porta. Bersaglio ricalcolato sulle posizioni attuali durante il fallo ordinario; schema pressing/zona/M selezionato conservato.
- Movimento difensivo v0.93: rientro e M dal posto dell’avversario assegnato, non dal vecchio indice del difensore. Uscente escluso dal rallentamento, incarico mantenuto brevemente se resta utile. Chi segue un avversario che nuota verso la porta usa il nuoto pieno anche a bersaglio vicino, e recupera in sprint se superato; nessun aumento di velocità. Nei movimenti tranquilli resta lo scivolamento.
- Accoppiamenti iniziali da `MARK`, con il marcatore specialista sul centro effettivo; consegne per identità conservate finché si riorganizza la difesa, senza ritorno automatico dopo5s in gioco vivo. Quando le regole ricollocano le squadre dopo gol/time-out o a inizio tempo, si ricostruiscono posti, marcature, riferimenti e memoria del cambio; nessun reset sui recuperi vivi. Pressing, zona e M scelgono chi lasciare sul perimetro usando i posti attuali. Un aiuto tardivo sul taglio può coprire temporaneamente a M o raddoppiare, conservando la scelta persistente del giocatore.
- Cambio volante AVVERSARIO (`difesa-cambi.js`): il difensore non segue l’uscente verso la panchina. Copre palla-centroboa/porta; due coperture si dividono centro e lato debole. Il sostituto si marca quando è davvero rientrato nella zona d’attacco (entro10,5m dalla porta), anche dopo la fine del percorso visuale. Pressing ripreso se selezionato, zona conservata; mai spostamenti del difensore comandato dal giocatore.
- Muro: braccio dalla parte del palo coperto in parità; con l'uomo in meno braccio a specchio del braccio di tiro e centrale tra i
  pali sul palo lungo; contro il 3-3 i due davanti ai pali stanno a metà tra il loro tiratore e il 6 e saltano su chi ha palla.
- Difesa di emergenza sul centroboa (v1.17, spunto C di Ale, `emergenza-boa.js`, prova `npm run tattica-campo`): la difesa della
  squadra di Ale si sceglie solo nella scheda Tattica (prima della gara, in pausa, tra i tempi, nel time-out). Nella stessa scheda si
  sceglie la difesa di emergenza: zona a M o rientro (la zona «aiuta e torna»: un compagno rientra sul centroboa). Il tasto compare
  quando il marcatore del centroboa è in difficoltà da almeno 0,3 s: il centroboa ha la palla o si gira verso la porta, oppure, in
  pressing, ha superato l'anticipo ed è servibile (a uomo e a zona il marcatore sta dietro per scelta: lì conta solo la palla al
  centro). Toccato (o Q, croce su), vale fino al cambio di possesso o all'inizio del tempo, poi si torna alla difesa scelta; dalla
  zona a M di emergenza si riparte comunque in controfuga. Finché non si tocca è solo lettura: le partite del computer non cambiano.
