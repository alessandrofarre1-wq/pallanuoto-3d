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

### Rigori con il gesto (v2.01)

Il portiere attende il distacco sulla linea con i palmi bassi. Dalla sua visuale si può aggiustare la posizione lungo la linea fino a 48 cm prima di impegnarsi nel tuffo. Chi lo controlla legge il braccio del tiratore e sceglie angolo e momento del tuffo con un gesto (`docs/regole/comandi.md`). Dopo il proprio tempo di reazione, il portiere può spingersi lateralmente sulla linea verso quel settore, fino a 38 cm prima del distacco. Se il portiere avversario è gestito dalla CPU, dopo 0,24 s di carica coglie un indizio sulla direzione del gesto in tre settori laterali e due altezze. Può anticipare su quell'indizio. Se il tiratore lo sorprende prima del tuffo, la CPU aspetta di osservare il volo con la stessa regola dei due campioni.

Una partenza troppo precoce fa terminare la tenuta di 0,34 s (0,25 fino alla v1.59) e porta il portiere in ricaduta. Il busto scende e le mani tornano alte vicino al corpo, sul posto già raggiunto. Se parte tardi può mancare completamente il tiro. Un tuffo ben preparato verso un bersaglio poco angolato può produrre una presa quando entrambi i palmi incontrano la palla e prevale la probabilità di presa del rigore (0,75). Per un solo palmo valgono distanza, velocità e tempo di volo. Torace, testa e braccio producono una respinta.

La vecchia sonda v1.18 aveva registrato 18 parate su 20 tuffi ben temporizzati e da 4 a 7 bloccate a due mani con le sue diverse serie. Quei numeri descrivono il modello precedente, che comandava le due mani per tutti i tuffi anticipati. Nella v1.43 le prove B5 e B6 del rigore distinguono il tempismo, la mano degli angoli e il contatto effettivo di due palmi su tiri più centrali. [Prova di partita](../../tests/rigore-arcade-v118.mjs)

## Deviazione ancora in gioco nella v1.37

La presa chiude subito il tiro. Sulla deviazione si conserva il portiere autore del contatto fino al recupero, all’uscita o alla fine dell’azione. Se la stessa palla entra, si registra il gol. Negli altri casi si unificano il conteggio e l’annuncio della parata, anche prima di un secondo tiro. Il muro di un uomo di movimento conserva il proprio significato.

Sotto porta anche il secondo difensore a contatto limita il lato della beduina o della sciarpa. La scelta della spalla tiene conto della mano dominante per l'utente e per la CPU.
