# v1.58 — Scelta delle squadre più ordinata, controfallo discreto
Richieste di Ale: il nome su due righe «cambia la grandezza del riquadro, è molto brutto»; «metterei le squadre in ordine alfabetico»; «non funziona molto bene lo swap delle squadre»; la segnalazione del controfallo «è troppo invasiva», «non con claim rossi in mezzo allo schermo».
Riquadri: in «Nuova partita» il nome ha uno spazio fisso e centrato, due righe in verticale e una in orizzontale. Su sei schermi e con tutte le 52 squadre l’altezza sull’iPhone in verticale passa da 185 o 209 punti a 190 fissi, la larghezza da 143-158 a 150,5; nessun nome esce.
Ordine: striscia e frecce per sigla, schede dei tornei per nome. L’ordine per forza resta ai sorteggi e all’avversaria proposta la prima volta. La squadra scelta entra da sola in vista.
Scelta col dito: partendo da una bandiera o da una sigla la striscia non scorreva (difetto della v1.52), ora sì. Il dito passato sul riquadro cambia squadra come le frecce. Dopo ⇄ la striscia va alla sezione della squadra nel riquadro acceso.
Controfallo: via il riquadro rosso e le scritte sul campo (`controfallo-vista.js` tolto). Resta una riga uguale a quella del fallo, «Controfallo · HUN #12 · simulazione · palla ITA», con i due fischi. Novità: un piccolo pallone nel tabellone accanto a chi ha la palla, che passa all’altra squadra al fischio e a ogni cambio di possesso.
Prove: `menu` misura riquadri, nomi, ordine, dito e scambio su tre telefoni; `ritmo` controlla che il controfallo abbia lo stesso aspetto del fallo; `tornei-menu` l’ordine delle schede.
Verifiche: lint pulito; CI tutta verde su 937f269 (prove, otto partite, verifica e immagini). Il dito vero va sentito sull’iPhone di Ale.
Non fatto: nella striscia restano le sigle, i nomi interi non ci stanno.
