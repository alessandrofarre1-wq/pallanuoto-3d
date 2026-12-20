# Controfallo al centro e battuta del tiro libero

Nel caso riprodotto il centroboa commette una spinta a 2,8 m dalla porta. Quando la palla è sul perimetro, il suo compagno la restituisce da oltre 7 m di distanza. Un difensore si trova già vicino al pallone ma oltre il punto del fallo nel nuovo verso di attacco. La restituzione arriva al portiere, che si trova in posizione regolare. La levetta resta attiva sul difensore selezionato durante l'interruzione. Alla battuta il controllo passa al portiere.

La prova usa `npm run rimesse`, incluso nel job di verifica delle rimesse. A 60 aggiornamenti al secondo il duello passa da `updateFight`, il blocco da `aggiornaSchemi`, la rubata da `contrasto` e la ripresa da `partita.update`. Nei due casi con pallone già in movimento il motore esegue il passaggio prima dell'infrazione. I tempi indicati vanno dal fischio alla presa regolamentare nelle posizioni di prova. [Scenari verificati](../../../tests/controfallo-v143.mjs)

| Situazione | Risultato osservato | Secondi |
| --- | --- | ---: |
| Spinta senza palla, portatore sul perimetro | Il portiere n. 13 riceve dal portatore effettivo | 1,42 |
| Spinta con la palla al centroboa | Il difensore n. 2 riceve dietro il punto della spinta | 0,90 |
| Blocco irregolare con tutti i difensori oltre la linea di battuta | Il n. 9 nuota al punto e batte dopo essere rientrato | 3,92 |
| Blocco durante un passaggio che resta in vasca | La palla prosegue, viene recuperata oltre il punto e riportata dietro | 9,10 |
| Blocco durante un passaggio che oltrepassa la corda | Il pallone supera la linea laterale di 2,39 m. Il giocatore lo recupera e rientra | 9,00 |

I primi tre casi sono provati nei due sensi di attacco. Durante il fermo i cronometri della partita e dell'azione restano fermi. La nuova squadra ottiene 28 secondi alla ripresa e il battitore ha il tiro libero. Nelle sei restituzioni il massimo spostamento in un aggiornamento è stato di 27,4 cm per il pallone, misurato in tre dimensioni, e di 4,4 cm per gli atleti sul piano dell’acqua. Al fischio posizioni e velocità dei due passaggi già lanciati sono rimaste identiche, senza iniziare un secondo lancio. Nelle due rubate pulite il gioco è proseguito subito con il recuperatore in possesso.
