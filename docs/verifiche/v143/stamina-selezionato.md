# Stamina del giocatore selezionato

Nella partita Croazia–Serbia, un tocco sul pulsante **CAMBIA** in difesa ha selezionato il numero 11 Butic. Per confrontare le tre fasce nello stesso tratto di gioco, la prova ha impostato la sua stamina all’85%, al 40% e al 12%. La barra ha mostrato cognome, numero e percentuale corretti in tutti e tre i fotogrammi. La freccia ha seguito la calotta con interno avorio e un bordo sottile della stessa tinta della barra.

![Croazia–Serbia in diretta e confronto prima e dopo sui tre livelli di stamina. Tutti i ritagli hanno lo stesso ingrandimento 3×.](stamina-selezionato.jpg)

| Stamina | Colore | Bordo prima | Bordo attuale | Draw call | Triangoli |
| --- | --- | ---: | ---: | ---: | ---: |
| 85% | Verde | 2,89 px | 1,17 px | 55 | 147.443 |
| 40% | Giallo | 3,12 px | 1,04 px | 55 | 147.513 |
| 12% | Rosso | 3,48 px | 1,02 px | 54 | 147.521 |

Sono screenshot WebGL di Chromium touch a 844 × 390 pixel CSS e DPR 1. Prima e dopo hanno lo stesso schieramento, giocatore e istante. Per misurare lo spessore apparente abbiamo attraversato verticalmente il centro del lato superiore della freccia. Su tre colonne adiacenti abbiamo misurato la larghezza a metà del picco del colore rispetto ai due fondi, acqua e interno chiaro. La tabella riporta la mediana delle tre misure sui PNG originali. L’ingrandimento 3× serve solo al confronto visivo. Le misure GPU riguardano questi tre fotogrammi ed erano identiche nella prima versione.

Il test controlla la calotta numerata sul modello di tutti i 14 giocatori, l’assenza dei vecchi dischi e il colore della freccia sulla texture effettivamente assegnata. Durante il replay di un gol e la mira del rigore arcade controlla la visibilità nel momento in cui il renderer disegna. La freccia scompare in entrambe le inquadrature. Durante il rigore il mirino usa il piccolo punto bianco.

Riproduzione sul bundle compilato con `npm run comandi-interfaccia -- --no-build`. Con `--foto-stamina=/tmp/stamina-v143` salva anche i tre PNG integrali e i dati dei fotogrammi. L’intero comando ha superato 27 verifiche, comprese quelle preesistenti sui comandi touch a 844 × 390 e 667 × 375.

Il confronto del pallone in acqua si trova nella [verifica del colore della palla](palla-colore.md).
