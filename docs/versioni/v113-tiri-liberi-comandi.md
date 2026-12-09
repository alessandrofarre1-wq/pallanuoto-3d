# v1.13 — tiro libero dopo l'espulsione, alza e tira, finte nel tiro, Comandi e testi essenziali

**Richiesta di Ale:** spunti F («dovrebbe passarla a un compagno»), G (alza e tira, «altrimenti è controfallo»), A seguito (finta nella carica più spesso, finta e passaggio solo se ha senso), L (schermata Comandi vecchia, testi essenziali, «eviterei di inserire fonti o dati non utili»).
**Cosa cambia:**
- dopo un'espulsione chi ha la palla, o chi riceve il passaggio in volo, batte un tiro libero: dentro i 6 m passa, fuori alza e tira;
- il computer fa l'alza e tira dal fallo semplice (`ALZA_TIRA`). Per Ale TIRO tenuto oltre 1,15 s è controfallo;
- la pressione del contrasto ora finisce con il fischio: prima, alla ripresa, il tiro veniva rifiutato, anche a Ale;
- più finte nella carica (`FINTA_CARICA`) e finta poi passaggio dal 30% al 15% (`FINTA_SCARICO`);
- Comandi con schede Telefono, Tastiera e Controller, una riga per comando, riquadro «i» e foto nuova. Testi dei menu senza fonti né numeri inutili.

**Numeri (sonda, 4 partite):**
- tiri diretti dopo un'espulsione tra 2 e 6 m: da 9 su 51 a 0 su 46;
- alza e tira oltre i 6 m: da 1 a 19 (2 gol);
- serie di finte nella carica: da 17 a 36.

Taratura su 16 partite, prima → dopo: gol 15,8 → 14,6, tiri 39,4 → 39,5, superiorità trasformate 46,3% → 42,9% (reale 52%).
**Verifiche:**
- `npm run lint` PASS;
- PASS anche le prove fallo-ripresa (86 casi, ora con il contrasto prima del fallo), home-v044, comandi-interfaccia, menu, tornei-menu, strategie-v041, uomo-in-piu, finte-carica-v111, gioco-fermo-v050, sezione6, espulsioni-tempi-v069 e posizioni-v050;
- la serie completa gira nella CI.

**Non fatto:** le superiorità trasformate scendono, perché il tiro diretto dentro i 6 m è stato tolto. Da guardare con la ripartenza (v1.14, K).
