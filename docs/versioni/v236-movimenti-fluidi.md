# v2.36 — Tutti i movimenti fluidi
Richiesta di Ale: «Quale lavoro sui tremori devi fare? Se lo devi fare fallo. Così finalmente i movimenti (tutti) saranno fluidi».
Un corpo vero non cambia velocità di colpo: ora, dopo tutti i movimenti, un ultimo passo lo garantisce per ogni parte del corpo di ogni giocatore, portiere compreso. Se un movimento ne interrompe un altro, il braccio o la gamba ci arriva in circa un decimo di secondo invece che in un fotogramma.
Dove la mano deve incontrare la palla (la fine del tiro, il tuffo e la parata alta) il gesto resta esatto.
Chi si alza dal nuoto per prendere una palla alta muove le braccia insieme al corpo: prima la mano scattava dall’acqua alla palla.
Numeri (scatti forti al minuto per giocatore, stessa partita, prima → dopo): testa 1,1 → 0,4; bacino 2,0 → 0,2; gomiti 3,7 → 0,5; ginocchia 0,8 → 0; mani 1,4 → 0,2.
Il polso dopo il rigore, quello segnalato nella v2.29: lo scatto a gesto finito si dimezza (da 24-28 a 7-15 gradi a fotogramma).
La partita non cambia: stessa simulazione, identica fino all’ultimo numero. Costa 0,4 millesimi di secondo a fotogramma.
Verifiche in locale: lint, la prova nuova `corpo-liscio`, `fluido` con soglie più strette e le altre su corpo, tiro, portiere e duello.
Non fatto: i cambi leggeri nei gesti veloci con la palla (passaggio, presa) restano: sono movimenti veri, rallentarli li farebbe sembrare finti.
