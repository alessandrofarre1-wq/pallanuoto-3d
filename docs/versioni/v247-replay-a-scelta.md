# v2.47 — Quanto replay dopo un gol lo scegli tu
Proposta approvata da Ale il 9/12 («Va bene tutto») e mai fatta.
**Opzioni → Visuale → Replay dei gol**: Completo, Breve o Spento. La scelta resta sul dispositivo; all’inizio è Completo, come oggi.
**Completo**: le tre riprese e, a volte, la panchina. **Breve**: una ripresa sola, dalla linea di tiro, al rallentatore. **Spento**: l’esultanza dal vivo e si riparte.
L’esultanza, il tasto Salta e gli highlights di fine tempo restano in tutti e tre i casi. La partita non cambia.
Numeri, stesso gol del vantaggio nel finale: dal gol alla ripresa del gioco 10,8 secondi con Completo, 6,5 con Breve, 3,8 con Spento (i tempi del regolamento).
Verifiche in locale: lint, `replay` (con le tre scelte sullo stesso gol), `replay-ui`, `regole-menu`, `menu`, `highlights`, `highlights-voce`, `finale`, `pagelle`, `gara-nuova`, `telecronaca-replay`, `gol-tiri-regole`, tutte passate. Le altre girano nei controlli della PR.
Non provato: il gioco sulla TV con i telefoni come comandi. Parte dalla v2.46 (PR 227), da unire prima.
