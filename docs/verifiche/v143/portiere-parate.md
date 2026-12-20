# Quale mano incontra il pallone

Abbiamo ripetuto 192 tiri con il portiere del computer. Per ogni direzione di attacco abbiamo usato sei bersagli, due altezze per ciascuna delle tre posizioni (sinistra, centro, destra), e 16 semi. Il pallone parte da 6,5 m, a 13 m/s in orizzontale. Restano uguali tiratore, portiere ungherese, forza, spazio libero e semi. Per questo la prova permette di confrontare le due versioni sullo stesso tiro. La frequenza in una partita dipende dai tiri che i giocatori decidono di prendere.

| Esito del volo | Prima (e045123) | Attuale |
| --- | ---: | ---: |
| Contatto con un palmo | 112 | 128 |
| Contatto contemporaneo con entrambi i palmi | 64 | 32 |
| Solo avambraccio o altro punto del corpo | 0 | 16 |
| Nessun contatto col portiere | 16 | 16 |

I numeri si riferiscono al **primo impatto**. La sonda legge la frazione di tick restituita dalla collisione continua tra il pallone e la sagoma in movimento. Ricalcola a quell’istante la posizione delle due mani e controlla che ciascuna tocchi realmente la superficie della palla, con una tolleranza numerica di 0,001 mm. Una respinta conta anche quando il portiere non trattiene la palla. Dei 128 tiri verso i quattro angoli, 112 hanno incontrato il palmo del lato corretto e 16 sono passati. Le 32 parate a due mani avvengono tutte nella fascia centrale.

## Quando il portiere può arrivare

Altre 82 scene coprono entrambe le direzioni di attacco.

- **Quattro angoli.** Sul vero rigore, il centro del portiere parte sulla linea di porta. Un comando TUFFO diretto al settore giusto 0,12 s prima del rilascio riesce a toccare il pallone nei quattro angoli. Sugli stessi tiri, partire 0,18 s dopo il rilascio o scegliere il lato opposto lascia entrare la palla. In una partenza con 0,88 s di anticipo vediamo anche il rientro delle braccia.
- **Due mani.** Per un tiro centrale la scelta è possibile sia con il portiere del computer sia con quello umano. A parità di tiro e seme, la seconda mano resta fuori dal gesto quando il portiere ha già velocità laterale, è affaticato o sta reagendo a una finta. Sui rigori centrati di controllo si sono verificate 3 prese a due mani su 16 in ciascun verso. La sonda ha verificato il contatto di entrambi i palmi nell’istante di ognuna di quelle prese. Dopo il tuffo anticipato, per tutti i 17 passi osservati della ricaduta il portiere resta sul posto raggiunto.
- **Sopra la testa.** Il contatto del palmo avviene a 0,88 m e 1,03 m sull’acqua, sopra il centro della testa del portiere (circa 0,63 m). Un tiro diretto a 1,90 m supera la portata. È coperta anche la parata laterale a mezza altezza.
- **Uscita sullo schizzo.** Il portiere ha 1,4 s per uscire sul portatore con la normale IA. Prima del tiro avanza da 0,70 a 2,03 m dalla propria linea. Sullo schizzo centrale da 7,3 m a 14,5 m/s, prosegue fino a 2,45 m e devia con una mano a 0,300 s. Sul medesimo lancio lasciato libero il primo rimbalzo avviene a 0,317 s. Con il portiere rimasto indietro la traiettoria preparata per quella posizione tocca l’acqua a 0,400 s e la mano a 0,450 s. Sul tiro largo il pallone rimbalza ed esce. Tutti i tempi sono campionati a 60 Hz.

## Rigori giocati con il mirino

Nel browser abbiamo ripetuto i tiri del computer variando solo il comando al portiere, con stessi piani di tiro e semi. Col TUFFO ben temporizzato il portiere umano ha parato 8 tiri su 10. Partendo 0,45 s troppo presto ha subito 8 gol su 8. Partendo 0,20 s tardi ne ha subiti 6 su 6 e scegliendo il lato opposto 5 su 6. La gambata anticipata avviene lungo la linea di porta.

Per i **16 rigori centrali con la normale dispersione** il portiere ha tentato la parata a due mani 8 volte. In questa serie non ha bloccato alcun pallone fra entrambi i palmi. Nella **prova geometrica separata**, dopo il rilascio del tiratore si calibra la traiettoria a 17,5 m/s sul piano di simmetria delle mani. Si sono verificate 5 prese fisiche a due mani su 12 prove.

Nell'altra direzione di controllo il tiratore umano ha mirato negli angoli a carica piena. Si sono verificati 26 gol e 4 parate su 30 tiri. Su un tiro a +1,18 m lateralmente e 0,78 m di altezza, la CPU ha letto il settore e parato avviando il tuffo 0,30 s prima del distacco. Due tiri alti sul lato intuito sono invece entrati con tuffi iniziati 0,033 s dopo oppure 0,583 s prima del distacco. I risultati si riferiscono a questi tiri predisposti. [Prova arcade](../../../tests/rigore-arcade-v118.mjs)

Nella controfuga di prova contro lo stesso portiere, con Uscita impostata a 40 l’avanzamento è di 1,38 m dalla linea. Con Uscita 95 arriva a 2,21 m. Se il difensore si è già messo fra portatore e porta, il portiere resta a 0,70 m. La prova passa dal comando `npm run palombella`.

## Riproduzione

`npm run contatto-portiere` esegue le prove geometriche, la lettura del tiro e questi 274 lanci nel job CI esistente. `node tests/portiere-parate-v143.mjs --salva=/tmp/portiere.json` conserva l’esito di ogni lancio. Per ripetere il confronto storico, estrarre `src` dalla revisione `e045123` con `git archive` e usare `--prima=/percorso/istantanea/src` sullo stesso comando Node.
