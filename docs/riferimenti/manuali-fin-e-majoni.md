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
| 4 | Palla rubata nuotando a fianco: dirottamento e levarpalla | fatta nella v1.76 |
| 5 | Gesti: dribbling, stacco sul dorso, passaggio rovesciato, sforbiciata con l’avversario alle spalle; centroboa che ruota, si stacca e tira di mezza rotazione ([sotto](#sezione-5--gesti)) | fatta, [v1.84](../versioni/v184-gesti.md) |
| 6 | Attacco contro pressing, zone e zona a M ([Litvak, 2025](#sezione-6--attaccare-pressing-zone-e-zona-a-m)) | fatta, [v1.83](../versioni/v183-attacco-difese.md) |
| 7 | Uomo in più ([Hart](#sezione-7--uomo-in-più)) | fatta nella v1.77 |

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
| Rovesciamento sul dorso e tiro al volo quando il marcatore anticipa | non c’è | fatto nella v1.84 |

**Il documento completo di Mistrangelo.** Il 23 dicembre Ale ha mandato «Il centroboa», appunti di Claudio Mistrangelo (Rari Nantes Savona, 40 pagine, 2009), convinto che fosse già stato analizzato. È quasi così: il capitolo del manuale FIN è la versione breve dello stesso testo, con le stesse posizioni e le stesse regole della tabella qui sopra, che restano valide. In più il documento completo spiega:

- la posizione si conquista **di fronte**, petto contro petto, e si tiene **di schiena**: nel gioco la lotta è già quasi tutta di schiena, la conquista di fronte non è distinta;
- chi marca può **far cadere** la boa: lei spinge, lui si sposta di colpo e le passa davanti. La boa risponde ruotando su sé stessa, oppure si stacca sul dorso e tira al volo;
- prima di ogni tiro di spalle la boa dà un **colpo di blocco** al marcatore, e la spalla d’appoggio resta in pressione mentre il braccio parte;
- con il marcatore di fianco o saltato, il tiro più frequente non è la sciarpa ma la **mezza rotazione** con la spalla libera a proteggere la palla;
- se l’espulsione arriva mentre la palla è agli esterni, la boa resta libera: va servita subito.

Stacco sul dorso e mezza rotazione sono nella sezione 5 (v1.84). Le parti sull’arbitro sono del 2009: vale il regolamento 2026.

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

Due contro due (v1.82): FIN, Majoni e Litvak non danno una soluzione. Il gioco usa i loro principi, larghezza e incrocio davanti ai difensori; distanze e tempi sono una scelta nostra.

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

## Sezione 4 — Palla rubata nuotando a fianco

Con le regole 2026: portare la palla nuotando è «dribbling», senza tenerla in mano (art. 2.18), quindi chi difende la può toccare. Impedire di nuotare a chi la porta resta espulsione (art. 10.1.4.1), e il fallo fatto solo per fermare l’azione è fallo tattico; non lo è se chi difende va davvero sulla palla (art. 10.1.5). Per questo qui conta solo la mano sulla palla: il corpo sull’avversario resta fallo.

| Cosa dice il manuale | Il gioco nella v1.75 | Nella v1.76 |
|---|---|---|
| Si nuota «pari bracciata», alla stessa altezza | il contrasto era uguale da ogni parte | la mossa c’è solo alla sua altezza, da una parte o dall’altra; da dietro no |
| Si entra al momento giusto, fra una bracciata e l’altra | non contava | la palla è scoperta quando il braccio vicino è indietro: poco più di metà del tempo; nel momento sbagliato la mano trova il braccio e si perde mezza bracciata |
| Dirottamento: braccio teso, si tocca la palla e la si sposta di lato | no | la palla va dalla parte di chi difende e resta libera: bisogna andarla a prendere |
| Levarpalla: mano sotto, scatto del polso, la palla salta e ricade davanti a chi ruba | no | sì, per chi è un po’ più avanti |
| Con la destra e con la sinistra | no | sì, con il braccio vicino |
| È un errore non provarci quando si è a fianco | se restava a fianco più di 0,8 secondi il computer rubava la palla 2 volte su 100 | 7 su 100. Ogni squadra ci prova circa 7 volte in una partita da 16 minuti, tocca la palla 2 volte e quasi sempre la riprende |

Misure con `node strumenti/sonda-fianco.mjs --partite=4`, computer contro computer: le palle rubate in tutto passano da 2,4 a 3,1 a squadra. Non sappiamo quanto spesso riesca davvero: «una volta su due a parità di bravura» è una scelta nostra, da provare con Ale.

## Sezione 5 — Gesti

Con le regole 2026: colpire l’avversario con le gambe è fallo grave, quindi la sforbiciata non parte se lui è a meno di 85 cm. Saltare l’avversario portando la palla è «dribbling» (art. 2.18) e chi difende può toccarla. La mezza rotazione usa la spalla, non la mano: trattenere resta fallo.

| Cosa dicono i manuali | Il gioco nella v1.83 | Nella v1.84 |
|---|---|---|
| Dribbling (Majoni; FIN: esterno e interno): trazioni di fianco con la palla alta, si gira sul dorso e riparte | chi portava palla girava al largo dell’avversario o passava | con l’avversario fra 0,9 e 1,9 m davanti: il lato lo sceglie chi gioca, oppure l’acqua libera. Riesce poco meno di una volta su due, secondo Velocità, Passaggio e la Difesa dell’altro |
| Sforbiciata: è un errore non farla con l’avversario alle spalle | non c’era | mezzo secondo di spinta, stacca chi insegue di circa 25 cm in più |
| Passaggio sul dorso, mezza rovesciata a chi segue | per passare indietro si girava tutto il corpo | dalla v1.89 solo in controfuga, nuotando con l’avversario addosso, verso chi arriva libero da dietro (prima partiva 147 volte a partita): il corpo resta com’è e la palla passa sopra la testa |
| Il centroboa anticipato si rovescia sul dorso verso l’acqua libera e chiude al volo (FIN, Mistrangelo) | restava dietro al marcatore | parte dopo mezzo secondo di anticipo; il marcatore, che guarda la palla, se ne accorge dopo 0,2-0,45 s secondo la sua Difesa |
| Con il marcatore di fianco, mezza rotazione con la spalla libera a proteggere la palla | si girava solo nuotando intorno al marcatore, o faceva una beduina | mezzo secondo per essere fronte alla porta; il marcatore resta un attimo bloccato dietro la spalla |
| Colpo di blocco prima del tiro di spalle | non c’è | non fatto |

Quanto spesso riescono è una scelta nostra, da provare con Ale: i manuali non lo dicono.

## I fondamentali di Majoni

| Fondamentale | Nel gioco |
|---|---|
| Testa alta, palla portata fra le braccia e spinta dall’onda | c’è |
| Bicicletta, scivolamenti avanti, indietro e di lato, frenata, spinta indietro sul dorso | ci sono (la spinta indietro dopo un fallo, v1.28) |
| Colonnello e schizzo, tiro e passaggio; tocco al volo («tiro all’americana») | ci sono come tiri (v1.34 per il tocco) |
| Dirottamento: nuotando a fianco si entra con il braccio teso e si sposta la palla | c’è dalla v1.76 |
| Levarpalla: a fianco, mano sotto la palla per farla saltare via | c’è dalla v1.76 |
| Dribbling: tre trazioni di fianco con la palla alta, poi si gira sul dorso e riparte | c’è dalla v1.84 |
| Rovesciata | c’è come tiro di chi è di spalle |
| Mezza rovesciata e passaggio sul dorso a chi segue | c’è dalla v1.84 (passaggio rovesciato) |
| Sforbiciata con la palla quando l’avversario è alle spalle | c’è dalla v1.84 |
| Portiere: tensione, vigile, schizzata, parata a due mani | c’è in gran parte (v1.60 e v1.63) |

Errori che Majoni punisce in allenamento, utili come regole per il computer: servire il compagno marcato invece del libero; aspettare la palla fermi; portarla avanti invece di darla al libero; non provare dirottamento o levarpalla quando si è a fianco; andare in fuga o entrare sotto porta senza guardare la palla. Le prime tre si misurano nella sezione 2, la quarta nella 4.

## Sezione 6 — Attaccare pressing, zone e zona a M

Nel gioco dalla v1.83 (`lettura-difesa.js`, `smarcamento.js`): due uomini davanti alla porta contro la M senza tiro dal 3; contro le zone centroboa più indietro, avanzata di chi riceve e schemi dal lato lontano dalla palla; contro il pressing lo smarcamento a tempo (FIN 3.2.1). Provata e tolta l’entrata singola dal lato opposto a chi si abbassa: 8-17 gol su 100, meno degli incroci che c’erano già. Restano fuori le zone a trappola, che nel gioco non esistono.

Dal documento di Dustin Litvak per gli allenatori universitari americani (marzo 2025), mandato da Ale il 23 dicembre. A parole nostre. Nelle sue figure l’1 è disegnato a sinistra di chi attacca: prima di usarle va controllato il verso rispetto ai nostri numeri. Vale comunque il principio: entra chi sta dalla parte opposta a chi si è abbassato.

- **Contro il pressing**: ci si smarca prima di metà campo; attacco largo e in equilibrio; il centroboa tiene i 2 metri. Gli esterni si liberano a tempo e guardandosi, per portare la palla da un lato all’altro; lo scopo è servire il centroboa dall’ala. Se non ci si libera, si entra.
- **Contro le zone**: palla alta e minaccia di tiro a ogni ricezione. Entra chi è dal lato opposto a chi si abbassa: per segnare, per spostare un difensore, o almeno per tenerlo occupato; se non è libero esce subito. Il centroboa si tira indietro contro la zona, così chi copre ha più acqua da difendere. L’altra ala resta larga e bassa. Si gioca fino in fondo ai 28 secondi: molte difese escono in fretta alla fine.
- **Contro la zona a M**: un’ala passa dall’altra parte e si guarda se il suo difensore la segue; il 2 o il 4 entra e si resta con due uomini davanti alla porta, cercando il compagno libero nei due triangoli; si sposta la difesa da una parte e si apre l’altra. Non tirare presto dal 3: finire da vicino, con qualcuno pronto a coprire.
- **Contro le zone a trappola** (lasciano la palla da una parte e chiudono lì): si porta la palla presto dove vogliono, poi si rovescia subito il lato, con movimento immediato dall’altra parte.

## Sezione 7 — Uomo in più

Da David Hart, «Power up your power play», mandato da Ale il 23 dicembre. È di qualche anno fa e parla di 20 secondi: vale il regolamento 2026, 18 secondi. Nel gioco si trasforma il 43-45% delle superiorità, nella realtà il 52%.

Nel gioco dalla v1.77 (`uomo-in-piu-movimento.js`): i primi tre punti e il tre contro due sul palo. Restano fuori i tiri a rimbalzo dalle ali, l’inganno dello sguardo e i pali a 3 metri.

- **Chi ha la palla si muove subito**, avanti, di lato o indietro: costringe il difensore a lasciare il suo posto e apre linee che la sola finta non apre.
- **Minaccia sempre il tiro**: guarda porta e portiere appena riceve, prima di passare.
- **Gli altri cinque cercano acqua libera insieme**: i due pali si spostano al nuovo centro del triangolo di difensori che li circonda.
- **Passaggio preciso**, già pronto per il tiro; **inganno**: non guardare chi riceve.
- **Tiro basso**, vicino al corpo e sotto le braccia del muro; dalle ali anche a rimbalzo.
- I pali a 3 metri invece che a 2 tengono i difensori lontani dalla porta. Si può partire in 3-3 e passare al 4-2 quando il 3 ha la palla.
- **Dove cercare il gol**: dalla parte dove si è tre contro due. Se il difensore in mezzo segue sempre la palla, tre passaggi veloci (4-1-palo lontano) lo trovano dalla parte sbagliata.
