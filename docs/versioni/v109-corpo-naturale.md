# v1.09 — Corpo più naturale: uscita dal dorso, palla dalla testa alla mano, busto protetto che si scioglie nel gesto

## Richiesta
Ale (05/12/2026):
> «Leggi la consegna di Codex, riallineati al main aggiornato e continua dalle priorità immediate. Preserva le PR #89 e #90 ed
> evita di rifare interventi già completati. Porta avanti solo il prossimo punto della lista.»

Poi: «Puoi concludere?» e «Per favore porta a termine le modifiche».

Il prossimo punto della consegna (`docs/gameplay/CONSEGNA-CLAUDE-SPUNTI.md`, ordine di lavoro, punto 1): «**Movimenti e
orientamento:** completare il corpo più naturale già individuato da Claude: giri della protezione, raccordi nuoto/verticale,
preparazione/passaggio/finta. Isolare disegno e fisica; niente ricostruzione del modello o delle clip di Ale. Servono sequenze vere,
non soltanto un limite numerico.»

Base: consegna `67f875a` sopra il main v1.07 di Codex (PR90, con dentro la v1.06 di Claude, PR89). Il codice corrisponde alla
memoria. Durante il lavoro Codex ha pubblicato la sua v1.08 (PR #91, installazione come app su Android e iPhone): l'ho unita al ramo
e questo lavoro diventa la v1.09. La v1.08 non tocca gioco, comandi e disegno, quindi i confronti «prima» fatti sulla v1.07 valgono
anche per lei. Tutto il lavoro è **solo disegno**: le giunture del gioco (`p.J`), il punto da cui parte la palla (`p.ballW`) e la
partita restano quelli della v1.07 (§8). Modello, scheletro, pesi, clip Plask e clip delle esultanze non cambiano.

## 1. Misura di partenza: dove il corpo scatta in partita
Nuova sonda `strumenti/sonda-naturalezza.mjs` (`npm run sonda-naturalezza`): due partite computer contro computer ITA–HUN (semi 401
e 420, 240 s per tempo, 24,6 minuti di gioco vivo, 12 giocatori di movimento). A ogni fotogramma conta, per il corpo **disegnato**:
- **giri** del fronte e delle spalle oltre 300°/s;
- **sfarfallio** tra disteso e dritto (l'assetto che va e torna in meno di un secondo);
- **scatti**: la velocità che cambia di colpo dell'inclinazione del corpo, della testa e della palla disegnata rispetto al corpo;
- **zigzag** del nuoto.

Sul main v1.07: 4477 scatti (181,7 al minuto). I più numerosi:

| Scatto | Quanti | Cosa succede (sequenze vere) |
|---|---:|---|
| palla con palla · passaggio | 2540 | chi nuota con la palla davanti alla testa passa: la palla salta dalla testa alla mano |
| inclinazione | 1009 | chi aspetta seduto sul dorso parte, riceve o si trova addosso l'avversario: il busto passa da 33° all'indietro a 27° in avanti in circa 0,1 s |
| palla con palla | 584 | palla tenuta da mezzo disteso |
| testa | 185 | |
| palla con palla · tiro | 115 | come nel passaggio, con il tiro |
| palla con palla · finta | 14 | |

La sonda dei tiri `sonda-rotazione-tiro` (v1.06, semi 33 e 40, 480 s per tempo) dava ancora, entro 6 m con la palla protetta prima
del tiro, spalle fino a 1374°/s (90% dei tiri) e casi peggiori a 1.500-1.600°/s: il busto girato a proteggere la palla tornava
dritto nei primi 0,08-0,2 s del gesto.

Con lo strumento nuovo `strumenti/sequenza-naturalezza.mjs` (`npm run sequenza-naturalezza`) ogni caso si rivede da vicino,
fotogramma per fotogramma, nella partita vera: stesso seme, camera ferma di lato, inclinazione, giro delle spalle e palla rispetto
alla mano scritti su ogni foto, prima e dopo nello stesso foglio (§7).

Cause nel codice:
1. **Dorso** (`computePose`): il dorso di attesa si spegne in un fotogramma quando il giocatore smette di essere «libero» (riceve,
   parte a nuotare, l'avversario riceve vicino); il disegno lo seguiva.
2. **Palla davanti alla testa**: quando parte un gesto il gioco porta la palla dalla testa alla mano in un istante. La pesca
   disegnata (v0.63) la faceva uscire dall'acqua solo mentre la mano le passava sotto, un quinto della pesca: in un passaggio partito
   nuotando 0,03 s, e la palla saltava di 27 cm in un fotogramma. La pesca partiva sempre dal punto davanti alla testa, anche quando
   la palla era disegnata altrove (fino a 20 cm).
3. **Palla protetta → gesto**: la rotazione della protezione (v0.96) si azzerava nel raccordo d'ingresso del gesto e valeva solo
   sotto 0,7 di assetto; nel tiro diretto la posa registrata Plask girava tutte le spalle nel suo ingresso (0,10-0,12 s).

I giri del fronte a 630°/s sono la velocità di rotazione della fisica (`fisica.js`) e lo sfarfallio lo decide l'assetto del gioco
(`p.oriz`): cambiarli cambia la partita, quindi restano fuori (§11).

## 2. Uscita dal dorso (`DORSO_VISTA` e `dorsoVista` in `src/grafica/pose.js`)
Il peso del dorso **disegnato** segue quello del gioco (`T.dorso`) con una velocità limitata: esce in 0,3 s anche quando il gioco
lo spegne in un fotogramma; entra al massimo in 0,25 s (il gioco lo fa già entrare più piano, quindi in entrata il disegno resta
quello di prima). Chi aspetta un passaggio in arrivo esce dal dorso mentre allunga la mano verso la palla, invece di riceverla
ancora seduto. La differenza tra corpo disegnato e corpo del gioco (bacino e gambe, petto e spalle, testa, mani) si aggiunge al solo
disegno (`Jd` in `updateRig`), smussata come le giunture del gioco.

`computePose` resta identico byte per byte: la sua regione è protetta dalle prove `gesti-fluidi` e `tiro-visuale` (impronta
`bd1833d8…`, invariata dalla v0.70). Il calcolo sta fuori, in `dorsoVista`, con le stesse formule del dorso; nel dorso del gioco usa
quelle della posa verticale del giocatore libero, quando il gioco l'ha già spento ricava la posa verticale da quella del gioco.

## 3. Palla dalla testa alla mano (`PESCA`, `DAVANTI_VISTA` in `src/grafica/pose.js`)
- La palla lascia l'acqua da quando la mano arriva sopra fino alla fine della pesca, con la curva della pesca.
- La pesca parte da dove la palla è davvero disegnata (da mezzo disteso sta tra la mano e il punto davanti alla testa, in nuotata
  la mano la spinge), e la mano va a prenderla lì.
- Quando il gioco porta la palla dalla testa alla mano in un istante (avvio del gesto) o la riporta davanti (gesto interrotto: fischio,
  il computer che rinuncia al passaggio), il disegno la sposta in 0,15 s. Con la pesca del gesto la porta soltanto la pesca: due
  spostamenti sommati la facevano accelerare e fermare di colpo.
- Conta solo la pesca disegnata nel fotogramma. Quella di un gesto interrotto restava in memoria fino al gesto dopo e teneva la
  palla nella mano mentre il giocatore nuotava: l'ha trovata la sonda in partita su una prima versione di questo lavoro (passaggi
  con salti fino a 0,86 m); ora la prova la ripete (§5, scena «gesto interrotto»).

## 4. Busto protetto che si scioglie nel gesto (`residuoProtezioneVista` in `src/grafica/gesto-vista.js`, `PROTEZIONE_TIRO` in `src/grafica/tiro-plask-vista.js`)
- Quando parte un gesto con la palla protetta, la rotazione della protezione non sparisce più nel raccordo d'ingresso: si scioglie
  con gradualità fino al rilascio (fine della carica più un quarto della frusta) o, nella carica di TIRO tenuto, in mezzo secondo.
  Parte dalla rotazione davvero disegnata nel fotogramma prima del gesto e vale per tutto il gesto, anche se nel frattempo il
  giocatore si distende. Spalle, braccia e testa girano attorno alla verticale come nella palla protetta, bacino al 40% (v1.06).
- Nel tiro diretto (computer, tiro al volo) la posa registrata Plask entra come nella v1.06, ma le spalle restano sulla strada tra
  la posa protetta e quella registrata e arrivano alla registrata al rilascio, senza superare nessuna delle due. Con una protezione
  di almeno 0,35 rad (20°) il passaggio è intero, sotto in proporzione; senza protezione il tiro è quello della v1.06.

## 5. Prova nuova `npm run naturalezza` (`tests/naturalezza-v109.mjs`, in CI)
Scene ferme nei due versi e con le due mani, senza partita: dorso → presa, nuoto o marcatura (12 casi); nuoto con la palla davanti
→ passaggio o tiro (8 casi); passaggio interrotto a metà o alla fine della pesca, un secondo di nuoto e un nuovo passaggio (8 casi);
palla protetta con l'avversario in otto posizioni attorno → tiro del computer con due cariche, tenuta di TIRO o passaggio (128 casi).
In tutte `p.J` e `p.ballW` restano quelli della posa fisica (differenza sotto 1e-10) e il gesto parte.

**SOGLIE_PRIMA**: le stesse scene con il disegno della v1.07 (`node tests/naturalezza-v109.mjs --prima=67f875a`, misure senza
soglie):

| Scena | v1.07 | v1.09 | Soglia |
|---|---:|---:|---:|
| dorso → presa (gradi in un fotogramma / velocità cambiata di colpo) | 9,0° / 2,0° | 5,7° / 1,1° | 8° / 3° |
| dorso → nuoto | 13,8° / 13,9° | 7,7° / 1,3° | 8° / 3° |
| dorso → marcatura | 15,5° / 15,5° | 4,1° / 1,8° | 8° / 3° |
| palla davanti → passaggio (palla in un fotogramma / sbalzo) | 37,6 / 35,9 cm | 23,5 / 15,0 cm | 27 / 17 cm |
| palla davanti → tiro | 28,7 / 18,4 cm | 17,7 / 6,2 cm | 20 / 8 cm |
| gesto interrotto a 0,5 della pesca → passaggio | 36,7 / 34,5 cm | 25,2 / 15,3 cm | 27 / 17 cm |
| gesto interrotto a 1,2 della pesca → passaggio | 36,5 / 34,5 cm | 25,0 / 14,9 cm | 27 / 17 cm |
| palla protetta → tiro del computer, carica 0,12 s (spalle) | 1766°/s | 881°/s | 900°/s |
| palla protetta → tiro del computer, carica 0,22 s | 1201°/s | 592°/s | 900°/s |
| palla protetta → tenuta di TIRO | 181°/s | 181°/s | 250°/s |
| palla protetta → passaggio | 1686°/s | 1367°/s | 1450°/s |

La protezione arriva fino a 62°. Con l'errore della pesca rimasta in memoria rimesso apposta nel codice la scena «gesto interrotto»
fallisce (34,7-38,2 cm, sbalzo 30,9-36,1 cm): la prova se ne accorge.

Passaggio e tiro restano sopra lo zero perché la carica del gioco è corta: il passaggio dal nuoto si carica in 0,18 s, quello con la
palla protetta in 0,08 s. È il tempo del gioco, non del disegno (§11); le soglie del passaggio sono quindi più larghe di quelle del
tiro, e quella della palla (27 cm) dipende dal momento della bracciata in cui parte il passaggio (22,5-25,2 cm misurati).

## 6. In partita (stessi semi, prima e dopo)
`npm run sonda-naturalezza -- --dist=<build> --partite=2` (semi 401 e 420, 24,6 minuti di gioco vivo, 12 giocatori di movimento),
con la build della v1.07 e con quella finale. La partita è la stessa: i giri del fronte e lo sfarfallio, che vengono dal gioco,
restano uguali al numero; cambia solo il corpo disegnato.

| In 24,6 minuti di gioco | v1.07 | v1.09 |
|---|---:|---:|
| **scatti del corpo disegnato** (al minuto) | **4477** (181,7) | **2170** (88,1) |
| · palla nel passaggio | 2540 | 1374 |
| · inclinazione del corpo (uscita dal dorso) | 1009 | 15 |
| · palla tenuta | 584 | 499 |
| · palla nel tiro | 115 | 59 |
| · palla nella finta | 14 | 1 |
| · testa | 185 | 195 |
| · altri (testa con la palla, palombella, polso, torsione, beduina) | 30 | 27 |
| giri delle spalle disegnate oltre 300°/s | 3998 | 4018 |
| giri del fronte (gioco) | 4815 | 4815 |
| sfarfallio tra disteso e dritto (gioco) | 924 | 924 |

Gli scatti si dimezzano. Gli scatti d'inclinazione quasi spariscono. Quelli della testa crescono di 10: confrontando evento per
evento, dieci dei nuovi sono scatti d'inclinazione della v1.07 (11-26° in un fotogramma) che ora restano sotto i 10°, ma con la testa
che si sposta ancora di 9-18 cm in un fotogramma, e la sonda li conta come testa. Sono attaccanti dritti con l'avversario che arriva a
0,8-1,5 m, cioè l'uscita dal dorso: migliorano, ma non sono ancora puliti (da rivedere con una sequenza). I giri delle spalle
crescono dello 0,5% (42 nuovi, 22 spariti, sparsi tra senza palla, tiro, passaggio e finta). La palla nel passaggio resta lo scatto
più frequente: sono le cariche corte del gioco (§11).

Tiri: `node strumenti/sonda-rotazione-tiro.mjs --dist=<build> --partite=2 --secondi=480` (semi 33 e 40, 154 tiri). Giro delle
spalle disegnate nel secondo prima del rilascio, in gradi al secondo: mediana / 90% dei tiri.

| Tiri | Quanti | v1.07 | v1.09 |
|---|---:|---:|---:|
| tutti | 154 | 644 / 1037 | 627 / 843 |
| entro 4 m dalla porta | 39 | 734 / 1426 | 639 / 955 |
| entro 6 m, con la palla protetta prima | 53 | 766 / 1374 | 639 / 935 |
| entro 6 m, con l'avversario a meno di 1,8 m | 62 | 734 / 1351 | 639 / 932 |
| tiro normale | 120 | 657 / 1106 | 638 / 807 |
| sciarpa | 5 | 802 / 1037 | 754 / 955 |
| tiro di polso | 12 | 290 / 1028 | 329 / 1123 |
| caso peggiore entro 6 m (palombella, la stessa) | 1 | 1629 | 1304 |

Il giro delle spalle prima del tiro scende soprattutto vicino alla porta e con la palla protetta (90%: 1374 → 935°/s). Il tiro a
1611°/s della sequenza (§7) non è più tra i peggiori; beduina uguale, torsione 889 → 676°/s. Il momento più veloce passa da dentro il
gesto a prima del gesto in 11 tiri in più (12 → 23 sui 91 entro 6 m): nel gesto il busto ora gira più piano. **Il tiro di polso
peggiora un poco** (90%: 1028 → 1123°/s; i tre peggiori 1017-1197°/s a 0,08-0,10 s dal rilascio). La sua carica del gioco dura
0,04 s, e il busto protetto ha pochissimo tempo per sciogliersi: è una delle cariche corte da decidere con Ale (§11). Dopo il rilascio
non cambia nulla.

## 7. Sequenze vere, prima e dopo
`npm run sequenza-naturalezza -- --dist=<v1.07> --dist2=<v1.09> …`: la stessa azione della partita vera con lo stesso seme, una foto
ogni due fotogrammi (30 al secondo), riga di sopra v1.07, di sotto v1.09.

**Dorso → nuoto** (ITA #5, seme 401, dalla ripresa del gioco a 21,95 s; `--sq=ITA --num=5 --da=21.951 --a=22.40`). Inclinazione
dell'asse bacino–testa: prima −51,5° → −35,7° → −22,1° → −11,4° (16° in un fotogramma); dopo −51,5° → −49,3° → −46,8° → … → −3,8°
→ 4,3°, al massimo 8,3° in un fotogramma.

![Dorso → nuoto, prima e dopo](../immagini/v109-dorso-prima-dopo.jpg)

**Passaggio partito da mezzo disteso** (HUN #14, seme 401, 146,10-146,62 s). Palla rispetto alla mano: prima 0,40 → 0,49 → 0,46 →
0,40 → 0,17 m (avanti e indietro, poi 23 cm in un fotogramma); dopo 0,40 → 0,38 → 0,34 → 0,29 → 0,23 → 0,15 → 0,13 m, al massimo
7 cm. Il passaggio parte nella settima foto.

![Passaggio da mezzo disteso, prima e dopo](../immagini/v109-passaggio-prima-dopo.jpg)

**Tiro con la palla protetta** (HUN #12, seme 40, 480 s per tempo, 911,50-911,95 s; il caso a 1611°/s della sonda dei tiri, avversario
a 0,9 m). Linea delle spalle: prima −174° → −162° → −138° → −108° → −81° → −61°, girate in 0,08 s fino a 1782°/s; dopo −174° → −169° →
−163° → −156° → −147° → −137° → −125° → −113° → −101° → −90° → −80° → −70° → −61°, in 0,2 s e al massimo 726°/s. Nelle due righe il
segno dell'inclinazione cambia quando le spalle passano da −61° (è la misura, il corpo resta inclinato di 24-25°).

![Tiro con la palla protetta, prima e dopo](../immagini/v109-palla-protetta-prima-dopo.jpg)

## 8. La partita non cambia
`node tests/aspetto.mjs … --dist=<v1.07> --salva=prima.json --solo-gioco`, poi `node tests/aspetto.mjs … --dist=<v1.09>
--confronta=prima.json`: **partita simulata identica**. Nelle scene della prova nuova `p.J` e `p.ballW` restano quelli della posa
fisica. Le parti nuove leggono lo stato del gioco e non lo scrivono (solo memorie di disegno: `p.dorsoVista`, `p.dorsoS`, `p.Jd`,
`p.davantiPalla`); nessun `rnd`.

## 9. Verifiche
Sulla build finale:
- `npm run lint`: PASS.
- `npm run naturalezza` (prova nuova, 156 casi): PASS; con l'errore della pesca in memoria rimesso apposta nel codice: FAIL (§5).
- Prove del disegno e dei gesti, tutte PASS: `gesti-fluidi` e `tiro-visuale` (impronta della regione POSE invariata),
  `protezione-palla`, `finta-fluida`, `finte-mano`, `ricezione-vista`, `rigore`, `nuoto-coerente`, `rig-mani`, `nuoto`,
  `rotazione-tiro`, `ritocchi`, `tiro-registrato`, `centroboa`, `finte`, `passaggio-ricezione`.
- `npm run aspetto`: PASS. Partita simulata identica alla v1.07 (§8); gambe fuori dall'acqua 0 su 7506 (verticali), 0 su 5121 (in
  nuotata), 0 su 1359 (a metà); iPhone grande 64 oggetti e 149.484 triangoli, piccolo 59/147.915; viste ravvicinate fino a
  39/104.622.
- `npm run verifica -- --partite=0`: PASS, cinque immagini entro la tolleranza (menu 0,00%, sprint 0,00%, azione 0,36%, iPhone
  piccolo 0,01%, iPhone orizzontale 0,01%). Confronti guardati: nell'azione cambiano di poco la posa del #9 con la palla, quella del
  portiere e la trasparenza della scritta GOL. Riferimenti della v1.00, non aggiornati.
- Sequenze vere prima e dopo (§7) con `sequenza-naturalezza`.
- Dopo l'unione con la v1.08 di Codex, sul codice finale: `lint`, `gesti-fluidi`, `tiro-visuale`, `naturalezza`,
  `verifica -- --partite=0` (stessi valori di sopra) e `installazione` (la prova di Codex) PASS.
- `npm run prove` (tutti i passi della CI, con le sei partite): una volta sola, nella CI della PR; esito nella PR.

## 10. Decisioni superate
- Dorso disegnato uguale a quello del gioco, che esce in un fotogramma → esce in 0,3 s (`DORSO_VISTA`); entrata come prima; con un
  passaggio in arrivo il dorso disegnato si scioglie mentre la mano si allunga.
- Pesca v0.63: palla che lascia l'acqua solo mentre la mano le passa sotto (un quinto della pesca) → da quando la mano arriva sopra
  fino alla fine della pesca; pesca che parte sempre dal punto davanti alla testa → da dove la palla è disegnata.
- Palla dalla testa alla mano (e ritorno) in un fotogramma all'avvio o all'interruzione del gesto → in 0,15 s (`DAVANTI_VISTA`);
  la pesca di un gesto interrotto non tiene più la palla nella mano.
- Protezione v0.96: rotazione azzerata nel raccordo d'ingresso del gesto e solo sotto 0,7 di assetto → si scioglie fino al
  rilascio, per tutto il gesto (`residuoProtezioneVista`).
- Tiro diretto Plask v1.06 con la palla protetta: la posa registrata girava tutte le spalle nel suo ingresso → spalle sulla strada
  tra posa protetta e registrata fino al rilascio (`PROTEZIONE_TIRO`).

## 11. Non fatto, proposte per Ale
- **Cariche corte del gioco**: passaggio dal nuoto 0,18 s, passaggio con la palla protetta 0,08 s, tiro di polso 0,04 s. Il
  disegno non può fare di meglio senza allungarle, e allungarle cambia la partita (ritmo, intercetti): da decidere con Ale. Nel tiro
  di polso con la palla protetta il giro delle spalle è un poco peggiorato (§6).
- **Uscita dal dorso con l'avversario che arriva**: in dieci casi delle due partite la testa si sposta ancora di 9-18 cm in un
  fotogramma (prima, negli stessi momenti, tutto il busto scattava di 11-26°). Solo disegno, da rivedere con una sequenza.
- **Giri del fronte a 630°/s** (circa 195 al minuto): è la velocità di rotazione della fisica; rallentarla cambia marcature e
  scatti. Proposta da misurare a parte.
- **Sfarfallio tra disteso e dritto** (924 nelle due partite, 37,5 al minuto): lo decide l'assetto del gioco (`p.oriz`); stesso
  discorso.
- Palla tenuta da mezzo disteso: migliorata solo dove passa dalla pesca; il resto è da rivedere con le sequenze.
- Finte: già quasi senza scatti (14 nel main); non toccate.
- Visto e non toccato: in `src/regole.js` alla riga 593 `d.J?.alzato` legge una giuntura che il gioco non scrive (sempre falso).
- Il resto della consegna: boa, passaggio e gioco senza palla (punto 2), transizioni e difesa (3), ritmo (4); la tattica in parità
  resta da proporre ad Ale.
- FPS sull'iPhone vero: da provare da Ale (`?fps`).
