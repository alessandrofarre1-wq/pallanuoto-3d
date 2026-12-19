# Regole in vigore: portiere, superiorità e numeri (v1.07)

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## Portiere e numeri v1.07 — integrazione con PR89 in verifica
- Integrazione: secondo clamp da nuoto soggetto allo stesso GIRO_TIRO6rad/s,40scene nuove PASS(max344°/s). Test attacco corretto nel setup: palla recuperata ricollocata insieme agli atleti, soglie invariate; PASS2,11m e15/123campioni vicini. Nessuna nuova modifica alle corsie AI.
- Base main43b7246/v1.06 (PR89 Claude), ramo codex/v107-gioco-tattico, package1.7.0. Mani/esultanze, Plask, giro del tiro, allontanamento, motivi e taratura arbitrale conservati. [Audit20spunti](docs/gameplay/spunti-telecronache-audit-v106.md), [rapporto e fasi](docs/versioni/v107-portiere-parita-integrazione.md).
- Percezione GK da due posizioni visibili, non crossZ/crossY o destinazioni già perturbate. Acquisizione assorbita nella reazione; occlusione numerica3D torso/testa, sagoma passiva sempre fisica. Deflessione/revisione/reset invalidano la lettura.
- Muro disponibile solo se fisicamente abilitato: esclusi/storditi non giustificano il palo lasciato dal portiere. Nessuna nuova soglia orientamento.
- Superiorità/inferiorità sullo scarto degli effettivi di movimento, parità piena distinta da5v5/4v4; riferimenti vivi/ctrl conservati, nessun sesto atleta duplicato. Preset memorizzato e nuovamente eseguibile al rientro nello stesso possesso. Statistiche e braccio coerenti; denominatore storico delle superiorità non ridefinito.
- Mirate Node PASS; mani12,4008→6,6247m/s nel raccordo fallito,810raccordi max6,6486; risposta netta0,1105s invariata nei9voli diagnostici. Sono misure della fase mirata, non dei test finali: campione8gare e suite/CI finali nellaPR.
- Storico PRE-unione PR89, base v1.05 e checkpoint Codex v1.06 (non il combinato): campione accoppiato8gare da480s/tempo per versione (semi4–11): gol19,3125→18,875, tiri44,375→45,625, conversione43,52→41,37%, espulsioni22,3125→24,125. Tutte16finite; non dichiarare equilibrio risolto, falli alti persistenti e aumento osservato. Browser4tiri/6scene PASS; suite/CI finali nellaPR.
- Non fatto: copione dedicato6v4, occlusione mesh/braccia/FOV, nuove3fatiche o rating specialistici, altri interventi dell'audit. Arte/Plask/viso/esultanze/telecronaca/camera/controlli invariati; non proclamare completati tutti20punti.

## Portiere del rigore arcade (v1.18)
Ale (10/12): «Studia meglio la posizione del portiere tra mani basse e alte (è una questione di riflessi). Se il portiere alza le mani troppo presto non riesce a muoversi verso il punto in cui dovrebbe impattare la palla. Se si muove troppo tardi semplicemente non para. Inoltre il portiere può parare basso o alto, sopra la testa o negli angoli. Considera che la maggior parte delle volte si tira negli angoli bassi o alti ma se il portiere intuisce l'angolo potrebbe parare anche a due mani (questa è una delle umiliazioni più grandi per il giocatore che tira).» Vale per il portiere di Ale e per quello del computer, solo nel rigore arcade (la parata in partita non cambia):
- Attesa a mani basse sull'acqua (`creaAttesaPortiere(..., {basse:true})`, mani a 0,015 m e spalle a 0,05 m): da lì può ancora spingersi.
- Tuffo (`tuffaPortiere` in `fisica.js`): lo stesso gesto fisico della parata, verso il punto scelto, con la reazione dai Riflessi e il braccio alla velocità dei portieri (`PARATA_PORTIERE`); conta il suo tempo anche prima del tiro e ferma solo la palla che incontra.
- Presto: disteso resta al massimo `tenuta` 0,25 s, poi ricade in 0,25 s con le mani alte (0,85 m) vicino al corpo (±0,45 m): non arriva più negli angoli, e il tiratore del computer che lo vede partire 0,3 s prima cambia lato l'85% delle volte.
- Tardi: la palla arriva prima delle mani. Giusto (da 0,3 a 0,02 s prima che il braccio del tiratore parta in avanti): circa 9 parate su 10; se la palla passa fra le due mani del tuffo anticipato la blocca (`presaDueMani` 0,75), annuncio «Parata!» con «a due mani!».
- Misure della sonda (20-30 rigori per caso, Ale in porta): tuffo giusto 18 parate su 20 (da 4 a 7 bloccate a due mani), nessun tuffo 8 gol su 8 (prova), lato sbagliato 27 gol su 30, lato giusto e altezza sbagliata 10 gol e 17 parate su 30, 0,45 s troppo presto 17 gol su 20, 0,2 s tardi 19 gol e 1 fuori su 20.

## Deviazione ancora in gioco nella v1.37

La presa chiude subito il tiro. Sulla deviazione si conserva il portiere autore del contatto fino al recupero, all’uscita o alla fine dell’azione. Se la stessa palla entra, si registra il gol. Negli altri casi si unificano il conteggio e l’annuncio della parata, anche prima di un secondo tiro. Il muro di un uomo di movimento conserva il proprio significato.

Sotto porta anche il secondo difensore a contatto limita il lato della beduina o della sciarpa. La scelta della spalla tiene conto della mano dominante per l'utente e per la CPU.
