# v1.61 — Posizione in difesa e zona a M
Richiesta di Ale: «alcuni giocatori in difesa, soprattutto quando sono stanchi, non guadagnano la posizione […] deve stare sempre tra l'attaccante e la porta»; nella zona a M gli esterni «si incasinano», con i compiti spiegati uno per uno.
A uomo e in pressing: chi è fuori posto torna nuotando fra il suo uomo e la porta invece di scivolare sulle gambe, e se è superato punta davanti a lui. Da stanco si tiene fino a 0,7 m più largo. Solo chi marca il centroboa anticipa.
Zona a M: il centroboa è coperto da dietro, sul tiro incrociato, e da davanti da chi marcava il 3. Chi marca 2 e 4 sta in mezzo e fa la spola con la palla. Chi marca 1 e 5 sta stretto, oppure scende sul palo se il suo uomo è lontano.
Contro la M il computer non tira con il 3 da fuori: dà la palla ai lati e, se l'azione finisce, la appoggia nell'angolo.
Misure della M in 3 partite, prima → dopo: marcatore dietro il centroboa 15 → 83% del tempo; tiri del centroboa 26 (14 gol) → 4 (nessun gol); gol sui tiri contro la M 28 → 16%; tiri del 3 13 → 3.
Posizione in pressing in 8 partite, tempo fuori posto prima → dopo: tutti 18 → 14%, stanchi 26 → 19%, uomo con la palla 16 → 11%, uomo fermo 12 → 7%.
Equilibrio in 16 partite: gol a squadra 16,0 → 15,1 (reale 13,3), superiorità trasformate 41,5 → 45,5% (reale 52%), 10 voci su 15 nella fascia reale (prima 9).
Verifiche: in locale lint, prova nuova `difesa-posizione` e circa 45 prove collegate verdi; la serie completa con le otto partite è nella CI della PR.
Non fatto: chi marca un uomo che taglia senza palla resta spesso di fianco o dietro (circa metà del tempo del taglio). Un recupero più pronto spegneva la mezza entrata e non è entrato. Gli altri modi di attaccare la M sono nella v1.62.
