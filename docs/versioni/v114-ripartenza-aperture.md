# v1.14 — ripartenza sugli schemi di apertura, piscina senza luogo

**Richiesta di Ale:** spunto K («in ripartenza i giocatori dovrebbero seguire gli schemi di apertura e dovrebbero essere meno di intralcio tra di loro»), punto 08 (2 contro 1, 3 contro 2), striscioni («la piscina non è un luogo»).
**Cosa cambia:** con un compagno che esce per il cambio volante (un istante su cinque delle ripartenze) la squadra resta nello schema d'apertura invece di ripassare ai posti per vicinanza (il centroboa finiva sull'ala); in viaggio ognuno va subito nella sua corsia (`TRANSIZIONE.anticipo`); al recupero due compagni alla stessa altezza non si scambiano il lato (`TRANSIZIONE.incrocio`); striscioni senza città.
**Numeri:**
- sonda nuova `sonda-ripartenza-partite`, 8 partite prima → dopo: compagni sotto i 2 m 0,40 → 0,29 per istante, vicini a chi porta palla 0,09 → 0,06, davanti a lui nella sua corsia 0,13 → 0,08, incroci 0,33 → 0,31. Disegni dall'alto con `traccia-ripartenze`.
- taratura 16 partite: gol 14,6 → 15,1, tiri 39,5 → 39,9, espulsioni 12,4 → 13,1, superiorità trasformate 42,9% → 42,1% (reale 52%).

**Verifiche:** `npm run lint` PASS; `npm run attacco` PASS con tre scene nuove (ala e mezzo nella stessa corsia, cambio volante, 3 contro 2): le prime due falliscono con la v1.13. PASS anche attacco coordinato, entrate, rientro posizioni, ritmo, ritocchi, nuoto, numeri/muro, cambi volanti, chiamate e rigori; la prova v0.46 della controfuga legge il posto d'arrivo e controlla che in viaggio si stia già nella sua corsia; immagini di verifica aggiornate dopo averle guardate (striscione «FAIR PLAY» al posto di «MILANO», giocatori un po' spostati); serie completa nella CI.
**Non fatto:** la prima linea arriva ai 2 metri insieme alla palla, perché scatta solo chi guadagna un vantaggio (scelta di Ale v0.67); 2 contro 2; superiorità ancora basse (punto 07, v1.20).
