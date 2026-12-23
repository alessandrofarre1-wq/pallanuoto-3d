# I due manuali di Ale confrontati con il gioco (23 dicembre 2026)

Ale: «Vorrei che te lo studiassi bene e verificassi il posizionamento in acqua. In generale tutto quello che è scritto qui dentro ha estremo valore. Non so se vuoi fare delle sezioni in cui ti studi il documento e vedi come puoi migliorare il gioco.»

- **FIN, «Dentro la pallanuoto»**: esercitazioni con la palla (Campagna), centroboa (Mistrangelo), difensore del centroboa (Porzio), controfuga (Tafuro). Era già stato letto per la v0.41 ([tecnica-v041](tecnica-v041.md)), prima che esistesse quasi tutto il gioco di oggi: qui è riletto e misurato.
- **Mario Majoni, i fondamentali**, 69 esercizi per le scuole pallanuoto, trascritti da Edoardo Osti. Letto adesso per la prima volta.

Regole a parole nostre: testo e figure restano degli autori e non sono nel deposito. Misure: `node strumenti/sonda-manuale.mjs`, partite ITA–HUN del computer da 12 minuti; la sezione 1 confronta v1.72 e v1.73 sulle stesse partite.

## Prima di tutto: vale il regolamento 2026

Ale: «Considera però che siamo nel 2026 e quel documento è di un po’ di tempo fa. Quindi non andare in contrasto con le regole del gioco del 2026.» Dai manuali si prendono movimenti e posizioni, mai le regole. Dove parlano di campo, tempi o falli vale il regolamento World Aquatics in vigore dal 18 febbraio 2026 (Parte Sei), che è quello del gioco.

| Nel manuale FIN | Regolamento 2026 (quello del gioco) | Cosa cambia per noi |
|---|---|---|
| Possesso di 35, poi 30 secondi | 28 s; 18 s dopo espulsione, angolo e rimbalzo in attacco (art. 9) | niente azioni lunghe: la controfuga si chiude o si schiera in fretta |
| Uomo in più per 20 secondi | 18 s | uguale nel gioco |
| «Fuorigioco a 2 metri» su tutta la larghezza | conta solo l’area davanti alla porta, larga 2 m oltre ogni palo: ai lati si può stare anche oltre i 2 metri (art. 8.2.8) | le ali della prima linea stanno a 1,7 m, larghe; il centroboa resta fuori dai 2 metri |
| Tiro diretto dai 5 metri dopo il fallo semplice | solo da fuori dei 6 metri | uguale nel gioco |
| Fallo per rallentare la controfuga e dare tempo di rientrare | è un fallo tattico: espulsione (art. 10.1.5) | dalla v1.74 vale anche per chi gioca, prima solo per il computer |
| Trattenere chi non ha la palla | espulsione (art. 10.1.4); da dietro dentro i 6 metri su chi tira, rigore (art. 11.1.1.4) | il marcatore del centroboa gira e spinge con il corpo, non trattiene |

La v1.73 (centroboa e marcatore) è stata ricontrollata con lo stesso metro: riguarda solo posizioni e movimenti. La spinta verso i 2 metri è con il corpo e si ferma sulla linea; quando la lotta diventa fallo decide l’arbitro del gioco, con le regole 2026.

## Le sezioni di lavoro

| Sezione | Cosa | Stato |
|---|---|---|
| 1 | Centroboa e suo marcatore | fatta nella v1.73 |
| 2 | Controfuga: due linee, partenza al centro, copertura sul tiro | fatta nella v1.74 |
| 3 | Zone 1, 2, 3 e 4: chi si abbassa secondo il lato della palla, difesa più stretta con un uomo in meno | fatta nella v1.75 |
| 4 | Palla rubata nuotando a fianco: dirottamento e levarpalla | da fare |
| 5 | Gesti: dribbling, stacco sul dorso, passaggio rovesciato, sforbiciata con l’avversario alle spalle | da fare |

## Sezione 1 — Centroboa e marcatore

| Cosa dice il manuale | Il gioco nella v1.72 | Nella v1.73 |
|---|---|---|
| In pressing il marcatore è sempre in anticipo sulla palla: scivola intorno alla boa, oppure si stacca appena e le nuota intorno per non farsi bloccare | davanti alla boa il 57% del tempo (70% in una partita tutta in pressing); le girava intorno a contatto, lentissimo | 66% (78% in una partita tutta in pressing); si stacca a 1,25 m, gira deciso e legge il passaggio mentre la palla viaggia |
| Mentre un compagno della boa entra | restava a contatto | resta a contatto: staccandosi finiva sulla strada di chi taglia e rompeva gli schemi della v1.65 |
| Presa la posizione, spinge la boa verso la linea dei 2 metri | no | sì, con la palla davanti; vince il più forte |
| Il marcatore sta orizzontale o obliquo, mai verticale, e guarda la direttrice palla-avversario | obliquo il 95% del tempo, guarda la palla il 92-98% | uguale |
| La boa sta ai 2 metri, al centro della porta | 2,8 m, al centro | uguale |
| Con il marcatore di fianco va dal lato opposto | 72-79% del tempo | 70-80% |
| Con il marcatore tutto davanti si ferma a 3-4 m e lo taglia fuori | si ferma a 3,5 m se arriva da fuori; se è già ai 2 metri ci resta | uguale |
| Aspetta di spalle alla porta | guardava la palla: di spalle il 29-40% del tempo | di spalle il 45-67% del tempo; si gira quando il passaggio è per lei |
| Gli esterni portano la palla dal lato che la boa apre | contava solo per le ali | conta per tutti, ad azione costruita |
| Marcatore tutto davanti: la palla si mette fra la boa e il portiere e la boa tira di fronte | non c’è | da fare |
| Rovesciamento sul dorso e tiro al volo quando il marcatore anticipa | non c’è | da fare |

## Sezione 2 — Controfuga

Misure con `node strumenti/sonda-controfuga.mjs --scene=40`: 160 recuperi preparati uguali (pressing, chi marca il centroboa davanti a lui), metà dopo una parata e metà dopo una palla rubata.

| Cosa dice il manuale | Il gioco nella v1.73 | Nella v1.74 |
|---|---|---|
| Chi marcava il centroboa riparte per primo, al centro, e porta la palla fino ai 4 metri | arrivava per ultimo, a 9,7 m dalla porta quando la palla è ai 7 metri, e l’aveva lui 2 volte su 100 | parte per primo, è a 5,8-6,6 m; con la superiorità la palla ai 7 metri ce l’ha lui 50 volte su 100 |
| La superiorità nasce da un avversario saltato e va tenuta | 2 recuperi su 100 diventano superiorità | 20 su 100 |
| Il portiere apre di lato, il compagno la dà in profondità | un solo ricevente fisso | nell’apertura al centro la dà al più libero che si è allargato |
| Chi ha il centroboa ancora attaccato non deve ricevere: con la palla si nuota più piano | non c’era | riceve davanti alla porta, oppure prima se si è staccato di 1,6 m |
| Cambi di direzione: non ci si ferma dietro al difensore | la prima linea si fermava | gli passa a fianco dalla parte del suo posto; se lui rientra più veloce gli nuota dietro |
| Palla avanti, non indietro, se il difensore è alle spalle | la ridava indietro | va avanti |
| Seconda linea a 4-5 m | 2 e 4 ai loro posti dell’attacco schierato | con la superiorità 2, 3 e 4 a 4,7 m |
| Sul tiro, chi ha finito il suo compito comincia a rientrare | rientravano solo punto e mezzi | tutti tranne chi ha tirato e i due sulla respinta |
| Negli ultimi 7-8 metri 3-4 giocatori già sulla linea dei 2 metri | 0,4 in media | 0,7 a uomini pari, nessuno con la superiorità: resta lontano dal manuale, perché palla e compagni arrivano insieme |

## Sezione 3 — Difesa di squadra

Misure con `node strumenti/sonda-zone.mjs`: attacchi preparati uguali per ogni difesa, 120 prima e 100 dopo, ITA–HUN.

| Cosa dice il manuale | Il gioco nella v1.74 | Nella v1.75 |
|---|---|---|
| Pressing: ognuno fra il suo uomo e la porta, vicino | 73% del tempo in generale, circa 90% se l’uomo è fermo; a 1,2 m | uguale |
| Zona 1, 2, 3 e 4: tornano a zona i difensori di 1-2-3, del 2, di 2-3-4 oppure di 3-4; nella 2 il marcatore resta davanti alla boa da quella parte | una sola zona, con un uomo «lasciato» e il marcatore sempre dietro | le quattro zone; la sceglie il gioco secondo i tiratori avversari, oppure Ale nella scheda Tattica |
| Chi torna aiuta sul centroboa e poi esce sul suo uomo | la palla arrivava al centroboa in 85 attacchi su 100, gol 26, espulsioni 37 | palla al centroboa in 14 su 100, gol 17, espulsioni 9; si tira di più da fuori (da 5,2 m, prima 2,9) |
| Lasciare libero chi tira peggio | contava solo per l’uomo «lasciato» | decide quale zona si usa e quanto si abbassa ognuno; con una zona fissa i gol sono 22-24 su 100 |
| Uomo in meno: raccolti davanti alla porta (fotogrammi di Serbia–Italia 2026, circa 4,5 m) | larghi 6,5 m | larghi 5,6 m: circa 4 con la palla ai 5 metri, 6,3 quando è all’esterno dei 2 metri |
| Zona a M | come nelle figure e come la vuole Ale (v1.61 e v1.62) | uguale |

## Sezione 4 e 5 — I fondamentali di Majoni

| Fondamentale | Nel gioco |
|---|---|
| Testa alta, palla portata fra le braccia e spinta dall’onda | c’è |
| Bicicletta, scivolamenti avanti, indietro e di lato, frenata, spinta indietro sul dorso | ci sono (la spinta indietro dopo un fallo, v1.28) |
| Colonnello e schizzo, tiro e passaggio; tocco al volo («tiro all’americana») | ci sono come tiri (v1.34 per il tocco) |
| Dirottamento: nuotando a fianco si entra con il braccio teso e si sposta la palla | non c’è: il contrasto è uguale da ogni parte |
| Levarpalla: a fianco, mano sotto la palla per farla saltare via | non c’è |
| Dribbling: tre trazioni di fianco con la palla alta, poi si gira sul dorso e riparte | non c’è |
| Rovesciata | c’è come tiro di chi è di spalle |
| Mezza rovesciata e passaggio sul dorso a chi segue | non ci sono come passaggi |
| Sforbiciata con la palla quando l’avversario è alle spalle | non c’è |
| Portiere: tensione, vigile, schizzata, parata a due mani | c’è in gran parte (v1.60 e v1.63) |

Errori che Majoni punisce in allenamento, utili come regole per il computer: servire il compagno marcato invece del libero; aspettare la palla fermi; portarla avanti invece di darla al libero; non provare dirottamento o levarpalla quando si è a fianco; andare in fuga o entrare sotto porta senza guardare la palla. Le prime tre si misurano nella sezione 2, la quarta nella 4.
