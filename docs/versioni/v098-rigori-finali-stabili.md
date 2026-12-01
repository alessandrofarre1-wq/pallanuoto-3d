# v0.98 — verifica ripetibile dei rigori finali

Ale segnala `npm run rigori-finali` fallito dopo il merge della PR80. Base `main636f4bb`, stesso contenuto della PR80/c9779a2: quella CI aveva superato95/95 comandi, mentre il giro su main46532147252 si è fermato su `tentativi.length=0` anziché1. Il log è in [verifiche](../verifiche/v098/ci-main-fallita.log). Release0.98.0; nessuna modifica al gioco.

## Causa verificata

Il test usava casualità non fissata e pretendeva sempre un esito entro80frame dal rilascio, circa1,33s. Il gioco ammette respinte ancora valide, per conservare palo-gol e deviazione in rete. Una palla libera dopo la parata conclude il rigore quando rallenta sotto1m/s; il limite di sicurezza della serie è invece11s.

Dopo una scansione controllata, il seme192 riproduce il problema anche su pagina fresca: RNG iniziale1, reset a192 e partita nuova prima della fine del quarto. All’80ºframe la palla è libera, tipo rebound, velocità1,05387m/s, nessun tentativo concluso, penT2,28333s. Due frame dopo arriva la parata fisica: un tentativo, penT2,31667s. Il watchdog11s non interviene. [Traccia](../verifiche/v098/riproduzione-192.jsonl).

## Correzione

Solo `tests/rigori-finali.mjs`: inizializzazione ripetibile, partita nuova e seme192 predefinito (`--seme=` per le altre prove). Si attende l’effettiva conclusione fisica, al massimo240frame/4s dal rilascio. Restano tutti gli assert sul tiro umano reale, singolo tentativo, punteggio7–7, energia, cronometri, ordine/oltranza, parata/gol/scadenza e pausa. Si aggiungono esito fisico esplicito e penT<11: il test non può passare aspettando il watchdog. Il log conserva lo stato all’80ºframe e il frame finale.

Non è un aumento di timer del gioco: `src/`, `public/`, regole, precisione, fisica, animazioni, camera e budget sono identici a main636f4bb. Cambiano test, versione/package e documenti. Nessun aggiornamento di immagini/tolleranze o nuovo intervento artistico.

## Verifiche

Il confronto controllato usa la stessa fixture e cambia solo il limite della vecchia attesa: [80frame FAIL](../verifiche/v098/prima.log), [attesa fisica PASS](../verifiche/v098/dopo-192.log), conclusione alframe82. Ripetizione indipendente192 e semi1/8 nei log della cartella; stessi assert completi. Build e lint nei risultati. Le immagini/aspetto e le partite complete non sono ripetute localmente per una modifica al solo test; la CI completa sull’ultimoSHA è collegata nella PR, con esito reale prima della consegna. Fonte grafica/fisica invariata rispetto alla CI95/95 della v097; non dichiarare una nuova taratura.

Nessun merge/deploy. Nessuna modifica alle modalità o al comportamento dei rigori in partita.
