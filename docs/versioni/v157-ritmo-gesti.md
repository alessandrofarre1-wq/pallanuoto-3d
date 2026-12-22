# v1.57 — Partita meno frenetica, tiro e finte sempre rapidi
Richiesta di Ale sulla v1.56: «mi sembra che il ritmo sia troppo frenetico. Ma rispetto a una partita vera è cambiato troppo?». Sì: ha scelto di rallentare la partita e tenere svelti solo tiro e finte.
Cosa cambia: la partita va a 1,1 secondi di gioco per secondo vero (1,3 nella v1.56, 1 prima). Tiri, finte e carica di TIRO restano veloci come nella v1.56 (`RITMO_GESTI` 1,3): corre l’orologio del gesto, la forma del movimento non cambia. Nuoto, passaggi, palla e cronometri vanno con la partita. I numeri stanno nel nuovo `ritmo.js`: per provare un’altra velocità basta cambiare `SPEED`, i tempi del dito nel tiro libero (1,15 s) e nel rigore (0,5 s) la seguono da soli.
Confronto con il vero (v1.55 → v1.56 → v1.57): scatto massimo sui 50 m 17 → 13 → 16 s (record del mondo circa 21); metri nuotati al minuto a testa 64 → 84 → 71 (circa 54); azione in parità 14 → 11 → 13 s (circa 21); tiro da 6 m misurato 87 km/h (102 nella v1.56; circa 82 di media nel vero).
GESTI
Prove: `npm run ritmo` controlla anche l’orologio di tiro, finta e passaggio e la velocità del tiro. PROVE
Verifiche: CI in corso.
Non fatto: la partita resta un po’ più veloce del vero; la velocità va sentita sull’iPhone di Ale.
