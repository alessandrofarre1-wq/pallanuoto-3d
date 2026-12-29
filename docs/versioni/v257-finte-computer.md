# v2.57 — Nelle finte il corpo resta alto e il braccio non scatta

Richiesta di Ale (29/12): «Parti con le finte del computer». Erano i due difetti misurati nella v2.10 e mai toccati.
**Corpo**: a ogni finta chi ha la palla saliva e ricadeva di 18-22 cm. Ora resta su per tutta la serie, come chi si tiene alto con le gambe, e cala piano fra una finta e l’altra. Vale anche per chi gioca con TIRO tenuto.
**Braccio**: a fine finta il braccio del computer saltava di 15 cm in un fotogramma. Ora arriva in carica con la velocità del gesto.
Numeri (13 scene, dieci stili del computer e tre di chi gioca): il corpo sale e scende di 6-10 cm (14 nella «bomba», dove il corpo affonda apposta); la mano cambia velocità al massimo di 3,5 m/s in un fotogramma (prima 9-15), il bacino di 1,3 (prima 3,3-3,8).
Solo disegno: tempi, effetto delle finte, palla e partita sono gli stessi (`grafica/corpo-finta.js`, `CORPO_FINTA`; braccio in `grafica/tiro-plask-vista.js`).
Verifiche in locale: lint, build, nuova prova `finte-corpo` (sul disegno di prima trova 40 errori), 96 prove del disegno e della partita passate (65 rifatte sul codice finale, 31 lontane dalle finte su una stesura precedente). Partita simulata identica alla v2.53. Due letture delle prove `finta-fluida` e `tiro-caricato` precisate, con il motivo in [decisioni](../decisioni-superate.md).
Non fatto: il braccio libero appoggiato sull’acqua andando avanti.
