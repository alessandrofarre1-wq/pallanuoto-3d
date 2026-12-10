# WATERPOLO 7 (pallanuoto-3d) — memoria del progetto

Gioco di pallanuoto 3D nel browser, «una sorta di FIFA per la pallanuoto», giocato soprattutto da iPhone in orizzontale con i
comandi touch (anche tastiera e controller). Proprietario: Ale, ex nuotatore agonista, non programmatore: spiega in italiano
semplice, senza gergo tecnico; risposte brevi con cosa è cambiato e cosa provare; chiedi conferma prima di cambiamenti grossi di
direzione. Gli screenshot e i video di Ale sono la verità. Sul progetto lavora anche Codex (`AGENTS.md` rimanda qui).

Qui solo le regole in vigore, in sintesi, e la mappa del codice (versione di lavoro: v1.19). Il testo completo di ogni regola, con
numeri, prove e parole di Ale, è in `docs/regole/<area>.md`: **prima di toccare un'area leggere il suo file**. Il resto è in
`docs/`: `README.md` (indice), `storia.md` (ogni versione), `stati-memoria.md` (le vecchie sezioni «Stato» di questa memoria),
`decisioni-superate.md` (com'era e cosa vale ora), `versioni/` (rapporti), `riferimenti/`, `proposte/` (piani e spunti),
`PASSAGGIO-CLAUDE-CODE.md` e `PASSAGGIO-CODEX.md` (consegne tra Claude Code e Codex).

## Come lavorare (testo completo in `docs/regole/lavoro.md`)
- **Prima di ogni sviluppo**: scaricare `main` e i rami `codex/*`, leggere le PR aperte e il codice attuale dei file coinvolti; se
  non corrisponde a questa memoria, dirlo ad Ale. Non rompere il lavoro di Codex.
- **Versioni e PR**: ogni PR alza la versione di 0,01 (`npm version 1.N.0 --no-git-tag-version`: v1.13 = `1.13.0`; `package.json`
  e lock unica fonte, il gioco la mostra con due cifre) e ha il titolo «v1.xx: …». Rapporto in `docs/versioni/` di **al massimo
  10 righe** (richiesta, cosa cambia, numeri, verifiche, non fatto), usato come descrizione della PR; una riga con il link in cima
  a «Versioni dopo il riordino» in `docs/storia.md`; regole toccate aggiornate qui (sintesi) e in `docs/regole/` (completo); ogni
  decisione cambiata nella PR e in `docs/decisioni-superate.md`.
- **Prove**: in locale solo `npm run lint` e le prove legate ai file modificati (un `npm run build`, poi `-- --no-build`; i passi
  sono in `tests/prove.mjs` e nella CI). La serie completa (`prove`, `verifica` con sei partite e cinque immagini, `aspetto`) gira
  solo nella CI di GitHub, in job paralleli scelti dai file toccati (`strumenti/ci-filtro.mjs`): solo documenti nessuna
  prova, telecronaca le sue, grafica e interfaccia tutto con 2 partite ITA–HUN rapide, gioco, file non classificati e `main` tutto
  con le 8 partite; una prova nuova va nel job giusto di `pages.yml`. Nella PR gli esiti veri. Immagini: confronti nell'artefatto `screenshot`; riferimenti
  aggiornati con `npm run verifica:aggiorna -- --partite=0` solo dopo averli guardati.
- **Limiti iPhone vincolanti**: meno di 100 oggetti disegnati e meno di 150.000 triangoli per fotogramma, anche con cambi e replay;
  se una modifica li supera, chiedere ad Ale. Gli FPS li misura Ale (`?fps` o Opzioni).
- **Caso**: nel gioco solo `rnd` (`costanti.js`), nella grafica `rndGrafica`, mai `Math.random`.
- **Solo disegno**: i ritocchi visivi vanno nello strato visuale (`posturaVista`, `articolaVista`, `p.Jv` in `grafica/pose.js`);
  le giunture `p.J` decidono `p.ballW`. Partita identica: `node tests/aspetto.mjs <cartella> --dist=<build di prima>
  --salva=prima.json`, poi `npm run aspetto -- <cartella> --confronta=prima.json`. La regione POSE di `computePose` non si tocca.
- **Numeri**: bilanciamento in `src/taratura.js` con il valore reale accanto (`npm run taratura`), palla in
  `src/fisica-palla/parametri.js` con la fonte; effetti d'acqua solo da `evento(...)` (`grafica/acqua-eventi.js`, `LIMITI`);
  ogni materiale che va in acqua passa da `sottAcqua()`.
- **Misurare prima di correggere**: `npm run taratura` (8 partite ITA–HUN, `--salva=`/`--confronta=`; per differenze di pochi punti
  `--partite=16`), `npm run bilancio`, sonde e fogli in `strumenti/` (elenco in `docs/regole/lavoro.md`).
- **Prove nel browser** (Playwright, Chromium senza GPU): `requestAnimationFrame` finto, ogni `waitForFunction` con
  `{timeout:60000,polling:100}`, foto dalla tela (`__ridisegna()` + `toDataURL`); altre trappole in `docs/regole/lavoro.md`.
  Processi lunghi in sottofondo con lo strumento, mai con `&`.
- **Ambiente**: npm sì, cdnjs no; video di Ale con `ffprobe`/`ffmpeg` nello scratchpad; YouTube non si scarica; `curl` per i siti
  delle regole; Blender come modulo Python (`strumenti/blender/`). Viso: niente prove delle espressioni se Ale non le chiede.

## Mappa del codice (`src/`)
- Partita e regole: `partita.js` (ciclo di gioco), `regole.js` (falli, espulsioni, rigori, possesso, `giveBall`), `stato.js`,
  `costanti.js`, `statistiche.js` (contatori ed esiti delle azioni), `gioco-fermo.js`, `pozzetto.js`, `panchina.js`, `rigore-arcade.js`.
- Numeri del bilanciamento: `taratura.js` (con i riferimenti reali; `ia.js`, `fisica.js`, `lotta.js`, `regole.js`, `tiri.js`,
  `partita.js`, `finte.js` e `panchina.js` li importano e li riesportano con lo stesso nome).
- Movimento e palla: `fisica.js` (nuoto, parata, muro, intercetto, presa, uscite), `palla.js` (Rapier), `fisica-palla/`; `contatto-portiere.js`/`parata-portiere.js`/`decisione-parata.js` e `deviazione-tiro.js`; `profili-traiettorie.js`.
- Computer: `ia.js` (attacco `aiCarrier`, posti, marcature, difese, ripartenza), `entrate.js`, `chiamate-attacco.js`, `difesa-cambi.js`, `lotta.js` (centroboa), `centroboa.js`,
  `tiri.js` (gesti, tiri, passaggi), `finte.js`, `muro.js`, `controfuga.js`, `uomo-in-piu.js` e `schemi.js`.
- Comandi: `input.js`, `controllo.js`. Interfaccia: `hud.js`, `cronaca.js`, `menu.js`, `panchinaVista.js`, `tattiche-*.js`,
  `uomo-editor.js`, `replay*.js`, `tornei.js`, `rigoriFinali.js`, `index.html`, `stile.css`.
- Grafica (`grafica/`): `scena.js`, `pose.js` (giunture e gesti), `corpo.js` (ossa del modello), `modello.js`, `espressioni.js`,
  `replay.js` e `replay-camera.js`, `esultanza-vista.js`, `corpo-hd.js` ed `esultanza-registrata.js`
  con `dati/esultanze-v12.js` (primo piano ed esultanze), `dintorni.js`, `sottacqua.js`,
  `acqua-eventi.js`, `arena.js`, `costumi.js`, `render.js`, `qualita.js`;
  `ambiente-animato.js`, `pubblico-3d.js`, `limiti-disegno.js`, `inquadratura-arbitro.js` e `arbitro.js` (asset di contorno di Ale).
- Telecronaca dinamica (v1.01): `telecronaca/` (avvio, adapter, contesto, segnali, engine, regia, memoria, selettore, scheduler,
  audio); catalogo derivato in `telecronaca/dati/`, originale intatto
  in `dati-sorgente/telecronaca/`, documenti in `docs/telecronaca/`, clip locali in `public/audio/`.
- Dati: `dati/squadre.json`, `dati/rose-db.json` (da `npm run rose-db`), `dati/bandiere.js`.

## Regole in vigore (sintesi; il testo completo è nel file indicato)
### Piattaforma e interfaccia (`docs/regole/interfaccia.md`, `docs/regole/app.md`)
- Browser, 3D solo Cartoon, contro il computer, stile simulazione. Partita solo in orizzontale («Ruota il dispositivo», gioco
  fermo), menu anche in verticale; margini sicuri per notch e Safari. Regia TV unica (rigore di Ale: la porta), ritmo unico.
- HUD: tabellone ed espulsi in alto a sinistra; giocatore, schemi e cambi a destra; energia «#N Cognome» del selezionato sempre
  visibile; CAMBI in basso al centro solo con un consiglio urgente (44 px); notifiche ai margini (`cronaca.js`); colori fissi:
  oro = tu e azioni richieste, rosso = sanzioni, ciano = servizio. Testi essenziali, una riga per voce, dettagli in un riquadro «i»;
  niente fonti né dati inutili per giocare (v1.13). Comandi: schede Telefono, Tastiera, Controller, aggiornate a ogni cambio.
  Chiamate A/B/C/P in parità dopo 5,5 s se la boa non è servibile. Tattica solo nella sua scheda: in campo piano in uso (tocco
  = scheda) e schemi (v1.17). Menu con statistiche, cambi e tattica a fine tempo e nei time-out, si riparte con Riprendi.
- Replay del gol: rete 0,6 s, esultanza registrata in primo piano fino a 2,4 s, replay a mondo fermo di 7 s in tre
  riprese (TV, linea di tiro, porta), 1,2 s di ripresa; 10,6 s, saltabili dall'esultanza.
- Menu: home con logo C «Flusso», Partita veloce, Mondiali, Europei, Comandi, Informazioni; Squadre → Impostazioni → Gioca.
- App: installabile da Android e iPhone (manifest, istruzioni in Informazioni), nessun service worker né offline;
  icona illustrata scelta da Ale (`public/pwa/`).
### Comandi (`docs/regole/comandi.md`)
- Touch: levetta a sinistra. TIRO toccato = tiro rapido di polso senza finta (carica 0,15 s); tenuto = finte continue nel proprio
  stile, potenza piena in 0,9 s, tiro al rilascio; anello oro e PRONTO, nessuna barra né minigioco, nessun tiro automatico.
  PASSA (in difesa CONTRASTA: il terzo tocco ravvicinato è fallo), PALOMB. solo quando compare, SPRINT a tocchi, CAMBIA al più
  vicino; tasti colorati per funzione; TIRO e SPRINT a 26 px. Con il tiro libero fuori dai 6 m TIRO tenuto non finta: oltre 1,15 s
  è controfallo (alza e tira). Tiro al volo, PASSA anticipato negli ultimi 0,2 s, colonnello e
  schizzo in controfuga, beduina/sciarpa alla boa di spalle. TAGLIO tolto dal touch. Rigore arcade (v1.18, anche nella serie;
  `RIGORE_ARCADE`): levetta = mirino, TIRO tenuto stringe l'anello, si rilascia stretto; in porta TIRO è TUFFO.
- Tastiera: frecce; Spazio/K tiro; D passa/contrasto; L palombella; S sprint; C cambia; F comando avanzato; Q/W/E/4 schemi A/B/C/P
  (Q in difesa: emergenza sulla boa); R/5 blocco; T time-out; B cambio consigliato; P/Esc pausa. Controller con la stessa logica; Opzioni → Prova dei tasti.
  Resto della tastiera e comandi del gamepad nella v1.21.
### Nuoto, corpo e gesti (`docs/regole/corpo-gesti.md`)
- Stile libero a testa alta, palla spinta davanti alla testa; da fermi corpo inclinato, in nuotata orizzontale con onda; alzata in
  0,25 s; transizioni continue; bicicletta da fermi; corpi e palla non si compenetrano; gambe mai fuori dall'acqua; stanchezza al
  massimo −18% (con palla −7%).
- Tiro 20-25 m/s, frusta 166-189 ms, gomito alto, mancini allo specchio; posa Plask di Ale per tiro standard e tenuta (bacino al
  30%); nel tiro il corpo gira al massimo a 6 rad/s; beduina e sciarpa con la loro linea del tempo; rigore con la palla in acqua
  dietro.
- Passaggio morbido sull'acqua o teso alla mano (`PASSAGGI`), al compagno puntato sullo schermo (boa: cono 11°); presa alla mano.
- Finte: 0,16 + 0,18 + 0,36 s minimi; marchio di fabbrica per giocatore (verso, larghezza, braccio); nove stili, cinque di Ale
  (larga, a raffica, mista, dietro la testa, solo polso); palmo al cielo dietro la testa, in giù davanti; dopo una finta il gesto
  parte a braccio carico più 0,2 s; il computer finta nella carica del tiro dal perimetro con tempo (`FINTA_CARICA`),
  dopo una finta riuscita tira; finta e poi passa solo il 15% delle volte che scarica (`FINTA_SCARICO`).
- Disegno: raccordi senza scatti (`RACCORDO_VISTA`), pesca della palla, busto protetto, dorso d'attesa, avambracci senza salti,
  lotta al centro viva (`LOTTA_VIVA`).
- Portiere: para per posizione, Riflessi, stanchezza, sorpresa e muro; esce su chi è libero verso la porta (`USCITA_PORTIERE`);
  legge il tiro da posizioni visibili (v1.07); salta sulla finta dietro la testa. Nel rigore arcade mani basse; tuffo presto
  = ricade, tardi = non arriva, angolo intuito = due mani.
### Attacco del computer (`docs/regole/attacco.md`)
- Circolazione con 0,4-0,7 s di palla in mano, costruzione di 18 s, palla al centroboa nei duelli marginali, occasioni chiare
  tirate subito, uomo libero servito per primo; tiro di fine azione negli ultimi 4,5 s; finali con urgenza e time-out.
- Ripartenza e controfuga per corsie e posti (`TRANSIZIONE`): schema d'apertura anche con un cambio volante, corsie prese subito,
  nessuno scambio di lato tra compagni alla stessa altezza (v1.14). Transizioni di Ale (v1.16): con una superiorità chiara si va in
  porta su tre corsie; senza, prima linea che scatta ai 2 metri, palla che la aspetta, fine con tutti ai posti dell'attacco schierato
  (1, 6, 5 ai 2 m; 2 e 4 a 5,5 m; 3 a 7 m), niente tagli prima; lancio lungo, 1 contro 0 fino a 5,4 m; superiorità con schemi che si
  muovono (`UOMO_SCHEMI`); entrate; schemi A/B/C/P contro il pressing; blocchi con uscita; centroboa di spalle nella lotta; forza nel duello (`LOTTA_FORZA`).
### Difesa (`docs/regole/difesa.md`)
- Consegne a coppie e un solo aiuto di squadra (`difesa-coordinata.js`), mai sul giocatore comandato da Ale; marcature da `MARK`;
  pressing, zona, M; cambio volante avversario coperto; muro con il braccio dalla parte del palo coperto. Centroboa davanti:
  tasto a comparsa per Zona a M o Rientro (scelta nella scheda Tattica) fino al cambio di palla (`emergenza-boa.js`, v1.17).
### Regolamento (`docs/regole/regolamento.md`, `docs/regole/portiere-parita.md`)
- World Aquatics 18/2/2026: campo 25 m, porta 3 × 0,90 m, linee 2, 5 e 6 m; possesso 28 s (18 dopo espulsione, angolo, rigore);
  espulsione 18 s, terzo fallo grave fuori; cambi volanti nella zona a 11 m solo in transizione; rigore dai 5 m; tiro libero;
  time-out 2 a squadra con palla al portiere a metà campo. Dopo l'espulsione tiro libero anche a chi riceve il passaggio in volo:
  dentro i 6 m niente tiro diretto; fuori alza e tira in un solo movimento (`ALZA_TIRA`), se si ferma è controfallo. Al fischio chi fa fallo si allontana; interferenza solo se ostacola;
  arbitro tarato in `taratura.js`. Superiorità contata sugli effettivi di movimento.
### Grafica (`docs/regole/grafica.md`)
- Un solo modello di pallanuotista colorato per squadra (bianca la squadra di Ale, blu scuro il computer, portieri rossi), viso
  con i denti (v1.04), aspetto dal database; acqua unica; arena in una mesh; pubblico 3D (massimo 130) e arbitro dal pacchetto di
  Ale; dintorni di Punta Sant'Anna, ma la piscina non è un luogo (striscioni senza città, v1.14); sette esultanze registrate con dita naturali; 14 corpi completi.
### Telecronaca (`docs/regole/telecronaca.md`)
- Voci Algieba (cronista) e Orus (tecnico) scelte da Ale, 58 clip locali; spenta finché non si attiva dalle Opzioni; `?telecronaca=0`
  la toglie; nessuna AI in partita, niente produzione audio massiva senza Ale; osservatori in sola lettura, senza `rnd`.
### Squadre e tornei (`docs/regole/squadre.md`)
- 24 nazionali con i giocatori veri del database di Ale (`npm run rose-db`); statistiche 40-99 che contano (`STAT_PARTITA`,
  `MIRA`); 14 in partita scelti per ruolo; valutazione della squadra dai 14; Mondiali ed Europei con campagna salvata.

## Stato e prossimi passi
**Lista unica del lavoro: `docs/proposte/lista-completa.md`** (consegna, spunti A-K, Codex, punti di Claude, ordine e stato);
aggiornarla a ogni versione. Fino alla v1.18 tutto unito (PR #101); v1.19 04/09/05 in PR. Ordine di Ale (9/12): v1.20
tattica in parità, v1.21 I/J, v1.22 06/07, poi rifiniture (anche replay breve ed esultanza del portiere), E in parallelo
con l'ok alle voci. Da Ale: provare il Backbone.
