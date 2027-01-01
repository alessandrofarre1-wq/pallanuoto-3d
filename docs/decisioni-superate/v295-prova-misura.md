# v2.95 — La prova della misura

- **Attesa cambiata** (`tests/misura-v293.mjs`, v2.93): «con tutto spento le ossa disegnate all'ultima immagine sono diverse» → «le ossa disegnate cambiano in almeno 50 immagini su 900» (misurato 299). Perché: le correzioni lavorano solo quando serve, e in una singola immagine possono non cambiare niente; dopo la v2.92 l'ultima delle 900 era una di quelle e la prova falliva su `main` senza alcun difetto nel gioco.
- **Attese rafforzate**: due avvii con `?misura`, `?senza=corpi` e `?con=torsione` devono disegnare le stesse ossa a ogni immagine, non solo all'ultima.
- **Elenco degli interruttori**: con `?senza=mani,palmo` gli accesi devono essere solo quei due; prima la prova confrontava l'elenco intero, parola per parola, e si sarebbe rotta a ogni interruttore nuovo.
- **«Una PR con i controlli verdi e senza conflitti è pronta»** (`docs/regole/lavoro.md`): non basta se `main` è andato avanti. La v2.92 e la v2.93 erano verdi ognuna per conto suo e insieme hanno dato un `main` rosso.
