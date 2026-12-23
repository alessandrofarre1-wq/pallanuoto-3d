# v1.72 — Training center: altre nove sfide
Richiesta di Ale: «Procedi con le altre sfide del training center». Da sei diventano quindici, sempre con tre stelle e il record. Resta fuori la sfida contro la zona a M, che aspetta la spiegazione di Ale.
Tecnica: Tiro al volo (1, 2 se tiri mentre la palla arriva), Palombella (1, 2 se scavalchi il portiere), Alza e tira (tiri liberi da fuori dei 6 metri), Beduina e sciarpa (gol 2, espulsione guadagnata 1), Contrasto (1 se non tira, 2 se rubi la palla).
Tattica: Uomo in meno, Rientro in difesa (1 contro 2 e 2 contro 3), Schemi (1, 2 se il gol nasce dallo schema), Palla alla boa (gol passando dal centroboa 2, espulsione 1).
Comandi uguali per tutti, quelli della partita. L’elenco è su tre colonne in orizzontale e si riapre sulla sfida appena giocata.
Cambia anche la partita, in un punto: TIRO toccato subito dopo PASSA, con la palla ancora in mano a chi passa, ora vale come tiro al volo di chi riceve. Prima si perdeva.
Stelle misurate con dita finte alla prima volta, discrete e pratiche (`strumenti/sonda-sfide.mjs`): Tiro al volo 7,8/14,3/13,8 su 20, Palombella 5,0/10,0/12,7 su 20, Alza e tira 2,6/2,4/4,6 su 10, Beduina e sciarpa 9,5/11,3/12,7 su 20, Contrasto 3,0/10,7/12,2 su 20, Schemi 1,1/1,9/3,3 su 10, Palla alla boa 2,8/6,2/7,2 su 12; con il computer al posto del dito Uomo in meno 1,7 su 5 e Rientro 2,7 su 6.
La partita del computer non cambia: la telecronaca conta le stesse azioni di prima (672).
Verifiche: lint, prova nuova `npm run sfide`, `npm run allenamento` e altre 23 prove vicine ai file toccati. La serie completa gira nella CI; l’esito viene aggiunto qui quando finisce.
Non fatto: la sfida contro la zona a M. Le soglie delle stelle vanno provate da Ale con il dito vero.
