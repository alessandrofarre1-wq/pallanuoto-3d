# v1.25 — luce, acqua e finiture della piscina
Ale chiede un miglioramento complessivo della grafica, soprattutto durante partita e replay.
Luce all’aperto e finiture distinte per pelle, cuffie, costumi e paraorecchie; acqua con assorbimento, caustiche filtrate e scie irregolari.
Ceramiche da 25 cm, corsie smaltate, grana del pallone, ombre statiche del bordo, reti e panorama riveduti.
File in `src/grafica/`: scena, rivestimenti, superficie, sottacqua, illuminazione, corpo, arena e dintorni.
[Confronti e misure](../verifiche/v125/README.md): 4 viste reali + 2 diagnostiche, 58 campioni di partita identici, zero errori WebGL.
Diretta iPhone simulato 66 chiamate /149369 triangoli; stress con due cambi 76/149477, replay entro 53/147515.
Lint, build, qualità, arena-materiali, dettaglio-palla, limiti-disegno, costumi e replay PASS; esito CI completa nella PR.
Superati ambiente riflesso da stanza, finitura uniforme, cielo a striscia e corsie sovrapposte al fondo; dettagli nelle decisioni.
Restano da misurare gli FPS sull’iPhone reale; nessuna nuova animazione o revisione del viso in questo intervento.
