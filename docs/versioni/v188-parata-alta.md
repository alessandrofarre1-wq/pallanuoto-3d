# v1.88 — La parata alta copiata dal video
Richiesta di Ale: «il movimento del corpo del gioco deve essere identico a quello del video», per tutti i movimenti, uno alla volta.
Cosa cambia: sulla palla alta davanti a lui il portiere sale come nel video. Spinge con le gambe a forbice, la spalla sale con il braccio e l’altro braccio va giù a premere l’acqua; con due mani il busto resta dritto. Prima la metà sotto era quella dell’attesa e il braccio libero restava largo in aria.
Corretti due scatti che c’erano da prima: finita la parata le gambe saltavano di oltre un metro in un fotogramma, ora al massimo 25 cm; quando ripartiva a nuoto si girava anche di 46 gradi in un fotogramma, ora al massimo 25. Una palla già passata sopra la testa non fa più partire un tuffo.
Trovato un caso sfuggito nella v1.86: portiere uscito di due metri e tiro sul palo lontano che gli passa a mezzo metro. L’avambraccio arrivava a 17-26 cm dal centro della testa in 10 gol su 47; ora mai sotto 35, e dopo il gol mai sotto 38.
Solo disegno: una partita simulata intera è identica alla v1.87.
Prove: `portiere-video` ha tre casi nuovi (sopra la testa, al centro, sul petto), otto gol sul palo lontano invece di quattro e il limite agli scatti di gambe, testa e spalle. Altre 19 prove di portiere, rigori e replay passate in locale. Serie completa nella PR.
Non fatto: gli altri movimenti dei video (ricezione e protezione della palla, gambe dei giocatori sott’acqua, marcatura del centroboa, passaggi).
