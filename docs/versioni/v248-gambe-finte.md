# v2.48 — Chi finta muove le gambe secondo dove va
Dal video di Ale delle finte fatte spostandosi nelle quattro direzioni (la parte rimasta fuori dalla v2.14): prima le gambe facevano lo stesso giro in ogni direzione.
**Indietro**: la gamba dalla parte del braccio che tira è lunga, in basso e indietro, e fa da appoggio; l’altra lavora con il ginocchio alto. **Dalla parte del braccio che tira**: le due gambe vanno un po’ da quella parte. **Avanti**: sforbiciata. Da fermi e dall’altra parte come prima; mancini allo specchio.
Numeri: indietro la gamba dietro va a 34° dalla verticale ed è lunga 0,70 m dall’anca al piede (prima 18° e 0,43 m); dalla parte del braccio i piedi si spostano di 12 cm (prima 7); piede al massimo 4,4 m/s, come il limite di prima (4,5).
Solo disegno: tiro, finte, velocità e partita simulata identici (`FINTA_GAMBE` e `gambeVerso` in `grafica/palla-video.js`).
Verifiche in locale: lint, build, `gambe-carica` (con le direzioni; sul disegno di prima fallisce), 95 prove del disegno e senza browser tutte passate, partita identica alla v2.47.
Prova della TV (`tests/tv-video.mjs`): nella PR 227 l’attesa del caricamento non si è svegliata per 120 secondi; lo stesso codice è passato nella PR 228. Ora guarda ogni 100 ms invece che al ritmo dei fotogrammi; limite e verifiche uguali. Il blocco non si è ripresentato qui (6 prove su 6), quindi la causa è probabile, non dimostrata.
Non fatto: il braccio libero appoggiato sull’acqua andando avanti (nel video non si legge abbastanza). Parte dalla v2.47 (PR 228), da unire prima.
