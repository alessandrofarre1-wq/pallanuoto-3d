# Spunti di Ale del 5-7 dicembre 2026 e piano di lavoro dopo la v1.09

Ale ha mandato nuovi spunti dopo la v1.09 (PR #92), da fare **oltre ai 20 punti** della consegna di Codex
([CONSEGNA-CLAUDE-SPUNTI](../gameplay/CONSEGNA-CLAUDE-SPUNTI.md)), e ha chiesto di tenerne traccia e di organizzare il lavoro.
Si riparte martedì 8 dicembre 2026 dalle 8, quando ci sono di nuovo i crediti. Per ogni spunto qui ci sono le parole di Ale, cosa c'è
già nel gioco, cosa resta da fare e cosa tocca; in fondo c'è l'ordine proposto. Quando un punto è fatto, aggiornare la colonna
«Stato» e scriverlo nel rapporto della versione.

**8 dicembre 2026:** la v1.10 è uscita con l'icona dell'app di Codex (PR #93), quindi qui tutte le versioni scalano di uno: A, B, J
e il primo passo di I sono nella v1.11, F e G nella v1.12, e così via.

**8 dicembre, risposte di Ale sulla v1.11 (PR #94):** tocco di TIRO senza finta e sprint su S confermati; «secondo me il tiro fintato è più frequente, a volte capita che si finta e poi si passa la palla anziché tirare ma non saprei come gestirla» (punto A, seguito); «in ripartenza i giocatori dovrebbero seguire gli schemi di apertura e dovrebbero essere meno di intralcio tra di loro» (nuovo punto K). Ordine dei prossimi passi da decidere con Ale.

**8 dicembre, sera:** la v1.12 è la riduzione dei consumi chiesta da Ale (solo documenti), quindi le versioni del piano scalano
ancora di uno. Ale: dopo la v1.12 «lista dei 20 punti e analisi degli spunti che ho dato io e della nota di Codex [...] e i tuoi
punti»: si riparte da tutta la lista (20 punti della consegna, spunti A-K, nota di Codex, punti di Claude), senza perderne nessuno.

**Lista unica dall'8 dicembre:** [lista-completa](lista-completa.md), con l'ordine nuovo (v1.13 F, G e finte più frequenti; v1.14 K;
v1.15 C e D; v1.16 H; v1.19 I e J). Le versioni scritte sotto sono quelle del piano del 7 dicembre.

## Elenco

| | Spunto | Versione proposta | Stato |
|---|---|---|---|
| A | Cariche più lunghe con finte durante la carica; stili di finta per giocatore | v1.11 | fatto nella v1.11 (tocco di TIRO senza finta confermato da Ale); finta nella carica più frequente: da fare (Ale, 8/12) |
| B | TIRO e SPRINT più distanti sul touch | v1.11 | fatto nella v1.11 (da 8 a 26 px) |
| C | Tattica di attacco e difesa nella scheda «Tattica»; in campo solo schemi e un tasto a comparsa per la boa | v1.13 | da fare |
| D | Menu tra un tempo e l'altro e al time-out: statistiche, cambi, tattica | v1.13 | da fare |
| E | Telecronaca: commento tecnico che non si interrompe, più frasi, meno pause | in parallelo | da decidere con Ale |
| F | Dopo un fallo da espulsione niente tiro diretto dentro i 6 metri | v1.12 | da fare |
| G | «Alza e tira» dopo un fallo semplice fuori dai 6 metri | v1.12 | da fare |
| H | Rigore «arcade» con l'inquadratura sulla porta | v1.14 | da fare |
| I | Controller tipo Backbone (BB-02 e simili): comandi pensati per il gamepad, anche con combinazioni di tasti | v1.11 (prova dei tasti), v1.15 | prova dei tasti fatta nella v1.11 (Opzioni → Prova dei tasti); comandi nella v1.15 |
| J | Tastiera del PC: tasti da sistemare; lo sprint su Shift fa aprire al sistema la finestra dei tasti permanenti | v1.11 (Shift), v1.15 | sprint su S nella v1.11 (confermato da Ale); il resto nella v1.15 |
| K | Ripartenza: seguire gli schemi di apertura, compagni meno di intralcio tra loro (Ale, 8/12) | da decidere | da fare |

## A. Cariche più lunghe e finte durante la carica
**Ale:** «lo puoi anche far fintare nel mentre che gestisce la direzione della palla»; «attualmente il giocatore che prende la
palla in mano per tirare non finta»; «Puoi anche associare diverse finte ai giocatori - chi finta in modo lento e con movimenti
larghi e da sinistra verso destra con il braccio teso o chi fa movimenti veloci e stretti con il braccio piegato, chi mischia i due
movimenti, chi utilizza dei movimenti portando la palla dietro la testa e poi avanti (quasi bloccando la palla prima del tiro per
far "saltare il portiere"), chi finta solo di polso con il braccio teso».

**Oggi:** le cariche del gioco sono corte: passaggio dal nuoto 0,18 s (Ale 0,15 s), passaggio con la palla protetta 0,08 s (Ale
0,05 s), tiro di polso 0,04 s (`startAct` in `tiri.js`; chiamate in `ia.js` e `controllo.js`). La finta c'è con TIRO tenuto e come
gesto a sé del computer prima del tiro (`finte.js`), non dentro la carica di chi prende la palla e tira. Per ogni giocatore esistono
già il marchio di fabbrica della v0.87 (verso, larghezza, braccio teso o piegato) e i sei stili della v0.76 (larga, a raffica, di
polso, mezza, di bomba, di spalla).

**Da fare:**
1. Cariche più lunghe per le due squadre, solo dopo la misura di partenza. Prima prova: passaggio dal nuoto 0,25 s, come
   l'«alzata in 0,25 s» di Ale; passaggio e tiro di polso da dritto circa 0,15 s.
2. Dentro la carica, una finta nello stile del giocatore mentre orienta la palla (computer e TIRO toccato), senza obbligo di
   fintare e con il tiro sempre possibile al rilascio.
3. Gli stili di Ale come marchio di fabbrica:
   - lento, largo, da sinistra verso destra, braccio teso;
   - veloce, stretto, braccio piegato;
   - misto;
   - **palla dietro la testa e poi avanti, quasi ferma prima del tiro, per far saltare il portiere** (nuovo: il portiere che
     abbocca deve poter uscire dal tempo giusto);
   - solo di polso a braccio teso, da distinguere dallo stile «di polso» attuale.

**Effetti da misurare** (risposta del 5 dicembre):
- chi prepara va a un terzo della velocità;
- sui tiri il difensore entro 2 m alza il braccio;
- con la palla alzata i contrasti diventano più spesso fallo (×1,6) ed espulsione (×1,3);
- TIRO e PASSA diventano un po' meno immediati;
- forse ci saranno più palle perse.

**Misure:** `npm run taratura -- --partite=16` prima e dopo, `sonda-naturalezza`, `sonda-rotazione-tiro`, `sonda-finte`, poi la
prova di Ale sul telefono. Se Ale manda una registrazione a 60 fotogrammi al secondo di un tiro di polso o di un passaggio con
l'avversario addosso, usare i tempi veri.

**Tocca:** lo spunto 03 della consegna (finte) e le decisioni in vigore su cariche e finte (`CLAUDE.md`, «Gesti»).

## B. TIRO e SPRINT più distanti
**Ale:** «a volte mi capita di sfiorare il tasto tiro quando voglio scattare. Puoi distanziarli leggermente in modo che non abbia
questo problema?»

**Oggi:** SPRINT sta appena sotto TIRO, in basso a destra (`stile.css`, `body.touch .tb[data-b="shoot"]` e `[data-b="sprint"]`).

**Da fare:**
- più spazio tra i due, senza scendere sotto i 44 px di tocco e senza coprire la palla o i CAMBI, su iPhone piccolo e grande;
- prova `npm run comandi-interfaccia` e foto di `verifica` (aggiornare i riferimenti solo dopo averli guardati).

È un lavoro piccolo: va con A («visto che ci sei»).

## C. Tattica nella scheda «Tattica»
**Ale:** «I cambi di tipo di difesa inseriamoli nella sezione tattica e al massimo lasciamo un tasto che compare per tornare a zona
M o un rientro (che viene scelto nella sezione tattica) se il difensore di boa è in difficoltà (quindi quando la boa riesce a
passare davanti). Stessa cosa per l'attacco: lascia solo la possibilità di chiamare schemi ma la scelta tattica generale lasciala
scegliere nella scheda "Tattica".»

**Oggi:** attacco e difesa si cambiano anche durante il gioco dal pannello a destra (`hud.js`, `hum.atkPlay` e `hum.defPlay`),
oltre che nei preset prima della partita e in pausa (`menu.js`). In campo ci sono le chiamate A/B/C/P e gli schemi dell'uomo in più.

**Da fare:**
- in campo restano solo le chiamate degli schemi;
- attacco e difesa generali si scelgono solo nella scheda Tattica: prima della partita, in pausa e nel menu del punto D;
- nella scheda si sceglie anche la «difesa di emergenza» per la boa (zona M o rientro);
- in campo compare un tasto per attivarla solo quando la boa avversaria è passata davanti al suo difensore, e sparisce dopo la
  scelta o quando il pericolo finisce;
- i tasti della tastiera e del controller vanno rivisti con la stessa logica.

**Tocca:**
- gli spunti 15 (comandi dell'allenatore), 06 (difese) e 04 (duello alla boa): serve una misura affidabile di «la boa è passata
  davanti»;
- le decisioni sull'HUD: pannello a destra, tocco da 44 px, CAMBI.

## D. Menu tra i tempi e al time-out
**Ale:** «tra un tempo e l'altro creiamo un menu di pausa che ti fa vedere le statistiche della partita e che ti può permettere di
fare dei cambi e cambiare la tattica. Lo stesso menu lo puoi far vedere quando chiami il time-out.»

**Oggi:** la pausa a richiesta ha la tattica e il registro degli eventi. Tra i tempi e al time-out i cambi sono liberi. I numeri
della partita sono contati in `statistiche.js`.

**Da fare:**
- alla fine di ogni tempo e quando Ale chiama il time-out si apre da solo un menu con:
  - le statistiche della partita;
  - i cambi: chi esce e chi entra, con energia e falli personali;
  - la scheda Tattica del punto C;
- si riparte con un tasto;
- da decidere se il time-out del computer mostra lo stesso menu.

Dipende da C. **Tocca:** gli spunti 13 (sostituzioni) e 15.

## E. Telecronaca
**Ale:** «Il commento tecnico si interrompe sempre. In più ci vorrebbero decisamente più frasi da dire. Ci sono molte pause e le
frasi dette sono quasi sempre le stesse.»

**Oggi (v1.05, Codex):**
- 58 frasi registrate: 45 del cronista Algieba, 13 del tecnico Orus;
- il tecnico parla nelle pause e nei momenti tranquilli, e si ferma su tiro, pressione, fischio o gol;
- una frase non torna prima di 45 s (cronista) o 90 s (tecnico).

**Da fare:**
- misurare quante analisi del tecnico vengono interrotte e da cosa;
- farle partire solo quando c'è il tempo della frase intera, e non interromperle per eventi minori;
- registrare molte più frasi con le due voci scelte, anche varianti delle stesse;
- avere meno silenzi lunghi.

**Serve da Ale:**
- l'ok a registrare altre voci, con il costo stimato prima (per le 26 frasi della v1.02 la stima prudente era di 0,35 dollari);
- il modo di generarle (il servizio delle voci).

La telecronaca l'ha costruita Codex: si può dare a lui.

## F. Espulsione: tiro diretto anche dentro i 2 metri
**Ale:** «un giocatore che ha subito fallo da espulsione può tirare in porta anche dentro i due metri e fare gol. Per me dovrebbe
passarla a un compagno.»

**Regola** (World Aquatics 2026, già nel gioco): il tiro libero dentro i 6 metri va passato. Il gioco la applica (`controllo.js`
«Tiro libero dentro i 6 metri», `ia.js` `tiroLiberoVietato`), ma Ale vede un tiro diretto dopo un'espulsione.

**Da fare:** riprodurre il caso e correggerlo con una prova, per Ale e per il computer, dentro i 2 m e tra 2 e 6 m.

## G. «Alza e tira» dopo un fallo semplice
**Ale:** «vedo pochi "alza e tira" dai 5 metri se il giocatore ha subito fallo semplice (l'alza e tira è quando il giocatore
subisce fallo fuori dai 5 metri e a quel punto se la sente o è in buona posizione può alzarsi e tirare ma il movimento deve essere
continuo, altrimenti è controfallo - in questi casi è possibile che il difensore possa commettere fallo da espulsione perché si
avvicina o contrasta toccandolo il giocatore che attacca)»

**Oggi:**
- nel gioco la linea del tiro diretto è quella dei 6 metri (regole 2026; i 5 metri sono la linea del rigore). **Ale, 7 dicembre: si tengono i 6 metri;**
- fuori dai 6 m si può tirare subito, ma il computer con un tiro libero sembra passare quasi sempre (`ia.js`): da misurare quanti
  tiri liberi diventano un tiro;
- il controfallo per chi si ferma a braccio carico c'è solo nel rigore (`controfalloRigore`);
- il difensore è espulso per interferenza solo se ostacola (v1.06).

**Da fare:**
- il computer sceglie l'alza e tira quando è in buona posizione e «se la sente» (Potenza, Precisione, distanza, portiere);
- il movimento deve essere continuo come nel rigore: fermo a braccio carico = controfallo;
- il difensore che si avvicina o tocca durante l'alza e tira rischia l'espulsione;
- per Ale, l'alza e tira si fa premendo TIRO subito dopo il fischio;
- misurare gol ed espulsioni su 16 partite.

Si lega ad A (carica continua).

## H. Rigore «arcade»
**Ale:** «Per il rigore devi cambiare inquadratura e far vedere solo la porta. Se sono in difesa devo controllare il portiere e se
sono in attacco il tiratore. Devo usare i comandi per indicare al portiere dove parare e al tiratore dove tirare. Creiamo una
versione arcade in cui bisogna fare qualcosa per essere precisi e segnare o parare. Poi una volta effettuato il tiro la visuale
torna ad essere quella normale.»

**Oggi:** rigore in partita e nella serie finale con la regia TV di sempre; palla dall'acqua, movimento continuo e controfallo
(v0.84-v0.90); durante il rigore i comandi normali del campo sono spenti (`game.penalty`).

**Da fare:**
- inquadratura da dietro il tiratore sulla sola porta;
- in attacco si sceglie il punto nella porta, e un gesto di precisione decide quanto ci si va vicino. Il gesto è da scegliere con
  Ale; per esempio un mirino che si stringe e TIRO al momento giusto, più largo con stanchezza e poca Precisione;
- in difesa si sceglie dove e quando si tuffa il portiere; i Riflessi danno più tempo;
- il computer segue la stessa regola;
- dopo il tiro torna la regia normale: rete, parata o rimbalzo come oggi;
- vale anche nella serie finale dei tornei (deciso da Ale).

**Decisioni da segnare come superate quando si fa:** «nessun minigioco di precisione» (Comandi) e «regia unica», per il solo
rigore. La procedura regolamentare (schieramento, fischio, controfallo) resta.

**Tocca:** lo spunto 16. È grande: una versione da sola.

**Deciso da Ale il 7 dicembre:** va bene il mirino che si stringe con TIRO al momento giusto; i rigori si giocano sempre così,
anche nella serie finale dei tornei; quando tocca parare Ale comanda il portiere (dove e quando si tuffa).

## I. Controller tipo Backbone (BB-02 e simili)
**Ale:** «Vorrei che il gioco fosse compatibile anche per controller tipo Backbone Gamepad BB-02 (o affini) quindi bisogna studiare
meglio i controlli - con quel tipo di gamepad si può rendere più complesso il gioco e coprire anche combinazioni di tasti (è un
tema da affrontare, non ho la soluzione per ora)»

**Oggi:** il controller (il gamepad letto dal browser, `input.js`) usa la stessa logica della tastiera. Da qui non si può provare
un Backbone vero, e su iPhone alcuni tasti (quello del Backbone, la cattura dello schermo, forse il menu) li tiene il sistema o
l'app Backbone.

**Da fare:**
1. **v1.11, piccolo:** una «prova dei tasti» nelle Opzioni. Ale preme ogni tasto del suo Backbone e il gioco mostra cosa riceve
   (tasti, levette, grilletti), così si sa quali tasti si possono usare davvero.
2. **v1.15:** uno schema dei comandi per il gamepad da approvare con Ale, quando ci sono già le novità di C, D e H. Idee da
   studiare:
   - levetta destra per la direzione della finta e per la mira, anche nel rigore;
   - grilletti graduali per la potenza del tiro e per lo sprint;
   - un tasto tenuto premuto più un altro per le chiamate degli schemi, il tasto della boa e il time-out;
   - croce per i cambi.
3. Prova sul Backbone di Ale prima di chiudere.

## J. Tastiera del PC
**Ale:** «Anche per tastiera del pc vanno sistemati i tasti, ora per esempio lo shift schiacciato ripetutamente per gli scatti
provoca un alert per lo shortcut e da fastidio al gioco»

**Oggi:** lo sprint è su Shift, a tocchi. Premendo Shift cinque volte di fila il sistema apre la finestra dei «tasti permanenti»
(Windows; anche il Mac, se l'opzione è attiva), e il gioco non può impedirlo.

**Da fare:**
- **v1.11:** spostare lo sprint da Shift a un altro tasto (proposta: S, accanto a D del passaggio), confermato da Ale l'8 dicembre;
- **v1.15:** rivedere tutti i tasti insieme allo schema del controller, con una tabella da approvare.

## Già in lista prima (da non perdere)
- **Consegna di Codex:** fatto il punto 1 dell'ordine (movimenti e orientamento, v1.09). Restano:
  - il punto 2: boa, passaggio e gioco senza palla (spunti 4, 9, 5);
  - il punto 3: transizioni e difesa (spunti 8, 6, 7);
  - il punto 4: ritmo e bilanciamento;
  - il punto 5: fatica, profili, reazioni;
  - in coda, le modalità P2/P3.
- **Proposte aperte:**
  - tattica in parità: attacco più paziente, movimenti senza palla, lato debole;
  - esultanza del portiere dopo una parata;
  - striscione «MILANO» → «RECCO»;
  - opzione del replay: completo, breve, spento.
- **Dalla v1.09:**
  - nel disegno, dieci uscite dal dorso con la testa che si sposta ancora di 9-18 cm in un fotogramma;
  - nel gioco, lo sfarfallio tra disteso e dritto (37,5 al minuto) e i giri del fronte a 630°/s.

## Ordine di lavoro (confermato da Ale il 7 dicembre)
1. **v1.11 — A, B, J e il primo passo di I:** cariche più lunghe con le finte e gli stili di finta; TIRO e SPRINT più distanti;
   sprint fuori da Shift; prova dei tasti del controller nelle Opzioni.
2. **v1.12 — F e G:** tiri liberi: niente tiro diretto dentro i 6 m dopo un'espulsione; alza e tira con controfallo ed espulsione
   del difensore che si avvicina. Se Ale preferisce, F (un errore di regola) può passare davanti da solo.
3. **v1.13 — C e D:** scheda Tattica, tasto a comparsa per la boa, menu tra i tempi e al time-out.
4. **v1.14 — H:** rigore arcade.
5. **v1.15 — I e J:** comandi per il controller (Backbone e simili) e tutti i tasti della tastiera.
6. Poi il punto 2 della consegna, la tattica in parità, il punto 3 e il ritmo.

E (telecronaca) va in parallelo, appena Ale dà l'ok alle nuove voci; può farla Codex.

## Prima di ripartire (martedì 8 dicembre, dalle 8)
- **PR #92 (v1.09):** era già stata unita da Ale il 5 dicembre (il 7 dicembre avevo scritto per errore che andava ancora unita); la
  v1.11 (allora v1.10) parte da `main` su un ramo nuovo, `claude/v110-finte-tasti-179671412117013`.
- Scaricare `main` e i rami `codex/*` e leggere le PR aperte (regola di `CLAUDE.md`).
- Fare la misura di partenza della v1.11 prima di cambiare: `taratura` da 16 partite con `--salva`, `sonda-naturalezza`,
  `sonda-rotazione-tiro`, `sonda-finte`.

## Cosa serve da Ale
- **J:** confermare il tasto nuovo dello sprint (proposta: S).
- **I:** quando c'è la prova dei tasti, premere ogni tasto del Backbone e dire cosa compare.
- **E:** l'ok al costo delle nuove voci, e chi le fa.
- **A** (se possibile): una registrazione a 60 fotogrammi al secondo di un tiro di polso e di un passaggio con l'avversario addosso.

**Risposte di Ale del 7 dicembre:** ordine confermato; alza e tira da fuori i 6 metri; rigore arcade con il mirino, sempre (anche
nella serie finale dei tornei), con il portiere comandato da Ale quando tocca parare.
