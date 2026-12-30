# Regole in vigore: portiere, superiorità e numeri (v1.07)

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## Portiere e numeri v1.07 — integrazione con PR89 in verifica
- Integrazione: secondo clamp da nuoto soggetto allo stesso GIRO_TIRO6rad/s,40scene nuove PASS(max344°/s). Test attacco corretto nel setup: palla recuperata ricollocata insieme agli atleti, soglie invariate; PASS2,11m e15/123campioni vicini. Nessuna nuova modifica alle corsie AI.
- Base main43b7246/v1.06 (PR89 Claude), ramo codex/v107-gioco-tattico, package1.7.0. Mani/esultanze, Plask, giro del tiro, allontanamento, motivi e taratura arbitrale conservati. [Audit20spunti](../gameplay/spunti-telecronache-audit-v106.md), [rapporto e fasi](../versioni/v107-portiere-parita-integrazione.md).
- Percezione GK da due posizioni visibili, non crossZ/crossY o destinazioni già perturbate. Acquisizione assorbita nella reazione; occlusione numerica3D torso/testa, sagoma passiva sempre fisica. Deflessione/revisione/reset invalidano la lettura.
- Muro disponibile solo se fisicamente abilitato: esclusi/storditi non giustificano il palo lasciato dal portiere. Nessuna nuova soglia orientamento.
- Superiorità/inferiorità sullo scarto degli effettivi di movimento, parità piena distinta da5v5/4v4; riferimenti vivi/ctrl conservati, nessun sesto atleta duplicato. Preset memorizzato e nuovamente eseguibile al rientro nello stesso possesso. Statistiche e braccio coerenti; denominatore storico delle superiorità non ridefinito.
- Mirate Node PASS; mani12,4008→6,6247m/s nel raccordo fallito,810raccordi max6,6486; risposta netta0,1105s invariata nei9voli diagnostici. Sono misure della fase mirata, non dei test finali: campione8gare e suite/CI finali nellaPR.
- Storico PRE-unione PR89, base v1.05 e checkpoint Codex v1.06 (non il combinato): campione accoppiato8gare da480s/tempo per versione (semi4–11): gol19,3125→18,875, tiri44,375→45,625, conversione43,52→41,37%, espulsioni22,3125→24,125. Tutte16finite; non dichiarare equilibrio risolto, falli alti persistenti e aumento osservato. Browser4tiri/6scene PASS; suite/CI finali nellaPR.
- Non fatto: copione dedicato6v4, occlusione mesh/braccia/FOV, nuove3fatiche o rating specialistici, altri interventi dell'audit. Arte/Plask/viso/esultanze/telecronaca/camera/controlli invariati; non proclamare completati tutti20punti.

## Braccia, avanzamento e raccolta del portiere nella v1.43

In azione il portiere può abbassare entrambi i palmi e allargarli verso il tiratore quando ha già lasciato la linea per chiudere una controfuga o un corridoio libero. Parte dalla posizione effettivamente raggiunta, con la stessa sagoma usata per gli urti. La capacità di uscita determina la profondità. La statura censita può modificare la profondità da −22 a +30 cm. Il portiere sfrutta una quota crescente di questa estensione con Uscita da 40 a 75. Se manca, resta valida l'uscita determinata dall'abilità.

Dopo due campioni visibili il portiere stima dove e quando incontrerà il pallone. I due lati permettono il tuffo basso o alto con una mano. Su una palla alta e centrale prova a portarla sopra la testa. La mano opposta fa appoggio. Una lettura riuscita di un tiro entro 49 cm lateralmente può impegnare entrambi i palmi se restano più di 0,15 s, il portiere è stabile e ha fiato. La selezione avviene una volta per traiettoria letta. Una deviazione richiede una nuova lettura. In caso di uscita bassa le braccia coprono i due lati e una mano va sul pallone.

Se ha già accorciato l'angolo e vede che il pallone scenderà a portata, può prendere una spinta ulteriore verso il tiratore fino a 68 cm, secondo il tempo disponibile. Il contatto prima dello schizzo richiede che mano e pallone si incontrino davvero. Altrimenti la fisica dell'acqua decide il rimbalzo e inizia la lettura del nuovo volo. Dopo la raccolta la palla può ripartire dalla mano in aria. Per registrare un nuovo schizzo occorrono un nuovo contatto con l’acqua e la successiva risalita. Per un portiere impegnato su una palombella rimane possibile una conclusione alle sue spalle.

### Rigori dai cinque metri (v2.29, tempi della v2.74, `RIGORE_ARCADE`)

La camera guarda la porta da dietro il tiratore in entrambi i ruoli e dopo l'esito resta lì 0,6 s. Il portiere controllato dal giocatore aspetta sulla linea a mani basse.

- **Cerchio**: raggio da 31 cm a 20-23,5 (`cerchioMinimo`, più largo con più Posizione); si sposta a 2,2-4,6 m/s secondo i Riflessi. Se la palla passa dentro il cerchio la mano si corregge verso la palla, fuori va dove si era scelto.
- **Gambe**: la spinta cresce dal fischio; il verde comincia 0,26 s prima che la palla lasci la mano e dura 0,16-0,38 s secondo Forza, Resistenza e fiato (`elevazione`); poi in 0,3 s il portiere ricade. Il corpo sale e scende davvero.
- **Slancio**: dato presto arriva poco lontano e in basso con il braccio lento (salva tiri piazzati e palombelle), nel verde arriva all'incrocio con il braccio più veloce, nel calo parte in ritardo e con le braccia più basse. Senza conferma parte al distacco della palla, senza la spinta in più del verde.
- **Lettura**: chi tira gira il busto verso il palo lontano (tanto = incrocio, poco = primo palo) da 0,8 a 0,45 s prima che la palla parta, con la palla ancora in acqua; palla più premuta = tiro alto, più a galla = tiro basso. Il tiratore del computer sceglie prima di sapere cosa fa chi para: angolo alto, filo d'acqua, piazzato o palombella.
- **Portiere del computer**: intuisce lato e altezza dalle stesse cose, 35-50% e 50-60% secondo i Riflessi, a volte resta al centro.

Un tuffo angolato si esegue a una mano. A due mani nel rigore: slancio nel verde con il cerchio non oltre 70 cm dal corpo (`DUE_MANI.rigore`). Una respinta può restare in gioco. Prove: `npm run rigore-arcade`, `npm run rigore-gesto`.

### Parata a due mani (v2.31, `DUE_MANI`)

Ale: «una vera e propria umiliazione per chi subisce e una goduria per chi para»; «non c'è bisogno che per forza la palla venga bloccata»; «non tutti i tiri devono essere parati a due mani … il movimento è più lento»; «questo vale per tutto e non solo per i rigori»; «è normale che il portiere pari con la testa e a volte anche con il petto».

- **Quando**: la palla arriva entro 60 cm di lato dal corpo, il portiere è fermo sulle gambe e le due braccia (12% più lente di una) arrivano in tempo; la probabilità cresce con la Posizione. Se non c'è il tempo para con una mano, con la testa o con il petto, come prima.
- **Bloccata o respinta**: sotto 10 m/s si blocca nove volte su dieci, sopra 22 una su dieci, in mezzo sempre meno al crescere della velocità. La palla respinta resta in gioco.
- **Dopo la presa**: palla al petto per 0,8 s (`mostra`, anche per il portiere del computer), poi rilancia. Se il tiro era sopra i 9 m/s esulta, ma solo quando la palla è di un compagno. Nella serie dei rigori e in «In porta» la alza sopra la testa.
- **Segnali**: notifica «Parata a due mani!» (respinta: «respinta a due mani»), pubblico in piedi, posto negli highlights di fine tempo («PARATA A DUE MANI», «RIGORE PARATO A DUE MANI»).
- **Misure** (6 partite, 82 parate): 4 bloccate e 2 respinte a due mani, parate totali uguali a prima. Prova: `npm run due-mani`.

## Deviazione ancora in gioco nella v1.37

La presa chiude subito il tiro. Sulla deviazione si conserva il portiere autore del contatto fino al recupero, all’uscita o alla fine dell’azione. Se la stessa palla entra, si registra il gol. Negli altri casi si unificano il conteggio e l’annuncio della parata, anche prima di un secondo tiro. Il muro di un uomo di movimento conserva il proprio significato.

Sotto porta anche il secondo difensore a contatto limita il lato della beduina o della sciarpa. La scelta della spalla tiene conto della mano dominante per l'utente e per la CPU.
