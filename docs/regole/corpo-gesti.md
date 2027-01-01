# Regole in vigore: nuoto, corpo e gesti (tiro, passaggio, finta, portiere)

Testo completo spostato da `CLAUDE.md` nella v1.12, senza cambiamenti (in `CLAUDE.md` resta la sintesi). Quando una
regola cambia: aggiornare qui e la sintesi in `CLAUDE.md`, e scrivere la vecchia in `docs/decisioni-superate.md`.

## Nuoto e corpo (indicazioni di Ale, ex nuotatore)
- Tiro standard caricato/torsione v0.74: pose Plask di Ale trasferite sull’intera catena di52ossa, modello/rig/pesi invariati. Tutti gli altri gesti restano procedurali. Stile libero a testa alta, mai rana o stella; chi
  porta palla la spinge davanti alla testa. Da fermi acqua alle spalle, corpo comunque inclinato (bacino e gambe indietro, di più
  per chi marca; dritto a gioco fermo); in nuotata corpo orizzontale appena sotto la superficie con onda «a serpente» (v2.92: linea bacino-collo a 25° sull'acqua,
  piedi a 30 cm dal pelo, mai fuori).
- Alzata in 0,25 s, distensione poco di più, transizioni sempre continue; controllo preciso con una piccola inerzia; il corpo si
  piega nelle curve (testa e spalle guidano, bacino e gambe seguono); bicicletta da fermi; braccia morbide, mai «a cavalletta».
- Tiro fino al costume (v1.79, `TIRO_COSTUME` in `grafica/pose.js`, foto di Ale del 2013: «il giocatore per tirare sale fino al costume»): dai 4,5 m in su, senza un avversario entro 1 m (tutto da 1,7 m), con fiato oltre il 30-55% e, per chi gioca, carica oltre il 55-85%, il bacino sale al pelo dell’acqua; braccio che tira indietro quasi teso (140°), mano libera avanti sul pelo dell’acqua, schizzo ai fianchi (evento `costume`). La quota si decide alla partenza del gesto e non cambia. Marcati, stanchi, vicini, tiro di polso e rigore restano come prima. Solo disegno: `p.J`, `p.ballW` e lancio identici. Prova: `npm run tiro-costume`.
- Corpi e palla non si compenetrano; gambe mai fuori dall'acqua (bacino disegnato al massimo 22 cm sotto il pelo, 0 nel tiro fino al costume, 16 negli altri tiri da
  fuori). Scatto 1,47 volte il nuoto normale (v1.87, `SCATTO`; prima 1,65). Stanchezza al massimo −18% di velocità, con la palla −7%; il pressing stanca 0,008 al secondo (`PRESSING_CONSUMO`).
- Dorso di attesa v1.09 (dalla v1.90 solo per chi arretra: chi aspetta fermo sta dritto come nel video; consegna di Codex, «raccordi nuoto/verticale»; `DORSO_VISTA`, `dorsoVista` in `grafica/pose.js`, solo
  disegno): il dorso disegnato esce in 0,3 s anche quando il gioco lo spegne in un fotogramma (presa, partenza a nuoto, avversario
  che riceve vicino) ed entra al massimo in 0,25 s; con un passaggio in arrivo si scioglie mentre la mano va incontro alla palla.
  `computePose` (regione POSE, impronta controllata da `gesti-fluidi` e `tiro-visuale`) resta intatta: i ritocchi stanno fuori.
## Gesti: tiro, passaggio, finta, portiere
- Controtempo (v1.35). Nel tiro ordinario o di polso, la squadra in possesso può cercare il lato che il portiere sta lasciando o tirare sopra di lui durante la ricaduta dopo una finta. Con la mira automatica, lo scivolamento del portiere deve liberare più spazio di quello già disponibile e il corridoio deve restare aperto fra i difensori. Con la levetta decide chi tira. C'è anche il controtempo di ritmo. Se si tira durante il ritorno di una propria finta vicino alla porta, con tempo per concludere, la carica si arresta per 0,11 s. Il pallone resta nella mano fino alla frusta e il gesto riparte a piena velocità. Vale anche per il computer.
- Sotto braccio (v1.35). Con spazio per tirare e il portiere a braccio alzato, il tiratore può mirare sotto l'avambraccio. La traiettoria resta soggetta all'errore di mira e alle parate. La telecronaca riconosce il passaggio quando la palla attraversa effettivamente il varco sotto uno dei due segmenti mobili del braccio, dalla spalla al gomito o dal gomito alla mano. Il gesto e il tiro usano la stessa regola per entrambe le squadre.
- Boa v0.94: tipo di tiro e postura leggono il medesimo marcatore assegnato, anche con un secondo difensore più vicino. Di spalle resta beduina/sciarpa; la girata valuta entrambi gli archi fisici e apre solo dopo spostamento e vantaggio reale, si interrompe su un corpo nel percorso. Una girata riuscita continua nello stesso verso, senza il segno arbitrario del mezzo giro. Nessuna modifica a GLB/rig/pose artistiche; il torace del gesto resta naturalmente ruotato rispetto al fronte fisico.
- Tiro (tesi Patumi): 20-25 m/s al rilascio, frusta 166-189 ms, gomito 147-157°, il classico è il più preciso; nel tiro da fuori
  il corpo esce quasi fino ai fianchi (solo disegno). Palla tenuta alta, mano dietro la palla, gomito in fuori; rilascio come
  accompagnamento; con un avversario vicino si protegge la palla girando busto e testa; il centroboa marcato tiene la palla in acqua
  finché non fa un gesto. Mancini con i gesti allo specchio.
- Centroboa con la palla (v0.81, Ale: «poche beduine»; `CENTRO_PALLA`): con il marcatore dietro o al fianco entro 1,8 m (la lotta)
  resta di spalle alla porta, anche quello del computer mentre scivola, e il suo tiro è una beduina o una sciarpa; si gira con la
  girata, nuotando o se il marcatore è davanti (anticipo) o lontano. Vale per le due squadre.
- Lotta al centro disegnata (v1.19, Ale: «Ad oggi sono molto scattose e non si vede una vera e propria lotta, ma al massimo è il
  difensore che sta davanti alla boa o dietro ma sono praticamente immobili»; `LOTTA_VIVA`, `grafica/lotta-vista.js`, solo disegno,
  dopo `articolaVista`): nel duello attivo, anche mezzi inclinati come lottano di solito (si scioglie solo quando si nuota disteso) e fuori dai gesti, i due corpi disegnati
  si avvicinano fino a 45 cm tra i colli (mai compenetrati), si spingono a ritmo (0,55 e 1,1 colpi al secondo, più la forza del duello),
  ondeggiano di fianco e cambiano spalla. Il marcatore dietro tiene il fianco o spinge la spalla, in anticipo alza un braccio davanti
  e tiene il petto dietro, di lato fa da barra; il centroboa con il marcatore dietro allunga la mano libera sul suo petto, con il
  marcatore davanti spinge sulla schiena. Le mani mirano al corpo disegnato dell'altro (ossa del modello) e lasciano stare la mano con
  la palla e quella che riceve. La spinta della lotta sul busto è smussata (`SPINTA_SMUSSO`). Posizioni del gioco, `p.J`, `p.ballW` e
  regione POSE invariati; misura `strumenti/sonda-lotta-vista.mjs`, foglio `strumenti/lotta-sequenza.mjs`.
- Nel duello ravvicinato la spalla che regge il contatto sale mentre l'altra cede. Con il marcatore dietro e una linea di ricezione aperta, la boa può offrire la mano al compagno che la guarda. Se l'arbitro fischia la spinta della boa, si vede il braccio completare la spinta sul marcatore e il marcatore perdere e ritrovare l'appoggio. Il recupero dei due dura 0,8 s. La simulazione conserva il proprio esito e il proprio motivo nel registro.
- Gesti in acqua (v1.84; logica `gesti-acqua.js`, disegno `grafica/gesti-acqua-vista.js`, foglio `strumenti/gesti-acqua-foglio.mjs`; fonti FIN e Majoni, [sezione 5](../riferimenti/manuali-fin-e-majoni.md#sezione-5--gesti)). Il disegno sta nello strato visuale: `p.J`, `p.ballW` e regione POSE invariati.
  - Dribbling (`DRIBBLING`, `SCARTO_VISTA`): palla alta dal lato opposto all’avversario, giro sul dorso e ripartenza in 0,85 s. L’esito si decide dopo 0,22 s: se riesce l’avversario resta fermo 0,75 s (mai quello guidato da chi gioca, che continua a muoversi), se no o si perde la palla (4 volte su 10) o si resta frenati.
  - Sforbiciata (`SFORBICIATA`): colpo di gambe a forbice, mai con l’avversario a meno di 0,85 m.
  - Passaggio rovesciato (`ROVESCIATO`, `ROVESCIATO_VISTA`): il braccio va sopra la testa, busto e nuoto non si girano; arriva fino a 7 m, un po’ meno preciso e meno forte, sempre alla mano. Raro dalla v1.89: 147 a partita erano troppi (Ale).
  - Chi passa guarda il compagno (v1.89, `frontePassaggio`, `PASSAGGI.guarda`): vicino alla porta il corpo resta verso la porta se il compagno è entro 60° dal petto, altrimenti gira quanto basta per averlo lì. Busto e testa fanno il resto.
  - Stacco sul dorso (`STACCO`, `DORSO`): il centroboa spinge con le gambe a circa 1,9 m/s guardando la palla; il contatto con il marcatore non lo frena.
  - Girata di schiena da fuori (v2.25, dalle partite vere; `GIRATA_TIRO`, disegno `girataTiro` e `GIRATA_VISTA` in `grafica/schiena-vista.js`): la mano prende la palla sull’acqua, la porta di lato a braccio quasi teso, poco sopra la spalla, con il palmo verso la porta e il gomito alto; l’altro braccio si apre in alto; il corpo esce fino al costume e gira da una parte sola, quella del braccio che tira, sotto la palla ferma; la palla parte a circa 60 cm d’acqua, di lato a chi marca, con il petto ancora a 105-130° dalla porta; poi il corpo finisce il giro e il braccio scende davanti, lontano dalla testa del difensore. L’avambraccio segue il gomito disegnato (`avambraccioNaturale` in `grafica/corpo.js`, solo per questo gesto). Prova `npm run girata-tiro`.
  - Mezza rotazione (`MEZZA_ROTAZIONE`): 0,5 s, solo se il marcatore non è fra il centroboa e la porta.
- Due modi di passare (v0.79, Ale; `tipoPassaggio`, `PASSAGGI`): morbido sull'acqua 0,3 m davanti al compagno (6,5-9 m/s, errore
  ×0,6) nella circolazione tranquilla con la linea libera; alto e teso alla mano (11-15,5 m/s) con l'uomo in più, negli ultimi 8 s,
  oltre 8 m, cambiando lato, in transizione, con un avversario vicino alla linea e al compagno libero in posizione di tiro. Presa alla mano (0,55 m, portiere 0,9 m); errore
  verosimile, mai grossi sbagli su passaggi semplici; al centroboa marcato la palla arriva morbida in acqua davanti a lui, a quello
  libero in mano. Al proprio portiere si passa puntandolo, come a un compagno (v2.33, `RETROPASSAGGIO`: entro 26° e 18 m; nella propria metà vince su un compagno se è mirato meglio di 6°, oltre metà vasca solo se da quella parte non c’è nessun altro). PASSA con la levetta va al compagno puntato sullo schermo (`humanPassTarget` con camera, `MIRA_PASSAGGIO`; niente precedenza
  fissa al centroboa). La prospettiva vale anche per l’indicatore; nel solo cono ambiguo10° si preferisce un compagno almeno2m e1,5volte più vicino (v1.19: per il centroboa in parità il cono è 11° e lo scarto 9°, `conoBoa`/`scartoBoa`, ma solo quando la mira si allontana di oltre 4° dal compagno puntato, `precisoBoa`: puntato con ±10° di errore riceve l'85% delle volte invece del 77%, la mira esatta sugli altri resta all'88%; prova `mira-passaggi` a 92 su 100 come prima); con la levetta ancora nella direzione di mira chi riceve va incontro alla palla. Prova `npm run passaggi`. Nel passaggio di lato
  busto e testa girano verso il compagno e la mano non passa davanti al viso; chi riceve guarda la palla (solo disegno).
- Raccordi visuali v0.70 (`grafica/gesto-vista.js`): carica già raggiunta conservata, ingresso/uscita dalla posa precedente, curva continua al rilascio e filtro graduale. Stato solo visuale per atleta; giunture fisiche, punto/tempi del lancio e carica0,9s conservati. Nessuna nuova geometria.
  v0.90 (video di Ale: «quel movimento molto veloce che sembra quasi uno spasmo; o va rallentato o va tolto»; solo disegno): il raccordo
  dura quanto serve a non superare 3 unità del corpo al secondo con la giuntura che si sposta di più, fino a 0,4 s (`RACCORDO_VISTA`;
  prima sempre 0,08 s), l'ingresso in un gesto resta dentro la carica (non smorza accenno né frusta); alla presa il corpo raccorda la posa invece di
  azzerarla; un passaggio che arriva basso a chi è dritto lo raccoglie la mano dall'acqua (`PRESA_ACQUA`, 0,32 s) invece della palla
  che vola da sola nella mano alta.
- Chi nuota con la palla davanti alla testa, prima di tirare, passare o fintare la pesca dall'acqua e la porta di lato all'altezza
  della spalla (solo disegno, dentro i tempi del gesto). v1.09 (`PESCA`, `DAVANTI_VISTA`): la palla lascia l'acqua da quando la mano
  arriva sopra fino alla fine della pesca, la pesca parte da dove la palla è disegnata, il passaggio della palla dalla testa alla
  mano (e ritorno, gesto interrotto) dura 0,15 s e conta solo la pesca disegnata nel fotogramma (quella di un gesto interrotto non
  tiene la palla nella mano). Prova `npm run naturalezza`. v2.87: la palla sta davanti al petto disegnato, sale a ora fissa e la mano la raggiunge da sopra senza strappi
  (`PESCA_PETTO`, sezione «Bracciata a stile libero e palla presa nuotando»).
- Busto protetto → gesto v1.09 (`residuoProtezioneVista`, `PROTEZIONE_TIRO`, solo disegno): la rotazione della palla protetta
  davvero disegnata si scioglie fino al rilascio (fine della carica più un quarto della frusta; mezzo secondo nella carica di TIRO
  tenuto), per tutto il gesto; nel tiro Plask diretto le spalle vanno dalla posa protetta alla registrata entro il rilascio (intero
  da 0,35 rad di protezione). Le cariche del gioco (passaggio dal nuoto 0,18 s, con la palla protetta 0,08 s) restano quelle.
- Ricezione v0.96: il piccolo cedimento della mano dopo la presa viene applicato dopo la posa di palla protetta, così non è più sovrascritto dalla mano in attesa. Durata 0,18 s e peso 0,35 (`RICEZIONE_VISTA`); pesca e nuovi gesti prevalgono. Solo disegno: J, ballW, presa fisica e traiettoria conservati.
- Avvio finta v0.77: tenuta umana dalla posa realmente in acqua alla posa caricata Plask in 0,70 s, con rotazioni locali e prima finta sovrapposta. Bacino v0.90 (Ale: «avvitamento veloce e innaturale»; `PLASK_ANCHE`, solo disegno): nella posa Plask (tenuta, finte, tiro) il bacino tiene il 30% della sua rotazione attorno alla verticale e la schiena resta dov'era: anche 56° → 18° (fino a 42°/s), spalle 32° invariate; prova `npm run ritocchi`. Non comprimere l’intero prefisso registrato in 0,5 s. Originale/dati Plask integri, parte di rilascio conservata; tiri diretti/CPU sul percorso precedente. Cache invalidata con identità/tempo; annullamento dall’ultima posa. Solo disegno, controlli e tempi fisici invariati.
- Cadenza v1.38. Tenendo TIRO la prima finta comincia a 0,25 s. I nove stili usano la propria leva per preparazione, accenno e richiamo. A sei metri, con il portatore già verticale e l'ampiezza tipica di ciascuno, il ciclo completo fino al prossimo gesto è di 0,52–0,93 s a 60 Hz. La raffica si distingue dalla larga e nella finta dietro la testa resta l'arresto di 0,14 s. L'ingresso dalla posa in acqua dura 0,70 s e comprende il primo accenno. La piena potenza arriva a 0,90 s; si può rilasciare o passare durante il movimento.
- Dita e pallone restano solidali durante la tenuta, con la base Plask continua. La finta laterale può muovere difensore e portiere.
- Dopo la finta v0.90 (video di Ale; `FINTA_RITMO.scivolo`, `aiCarrier`): durante la finta e finché non parte il gesto dopo
  (`p.fintaPronto`) il computer con la palla resta dritto e si sposta al massimo di 1,2 m alla volta con la bicicletta; prima si
  distendeva subito a nuotare verso il suo posto con il braccio carico.
- Ripetendo le finte, il braccio completa il movimento e resta pronto per 0,08 s. In una combinazione la CPU può sfruttare il ritorno per tirare o passare. Il giocatore dirige con la levetta e può concludere al rilascio. Il marchio personale regola verso, larghezza e flessione del braccio. Vicino alla porta il giocatore raccoglie il gesto (`FINTA_AMPIEZZA`). Prova `npm run finte`, sonda `npm run sonda-finte`, foglio `npm run finte-forme`.
- Finte v0.87 (Ale: «se la palla sta dietro la testa il palmo deve essere rivolto verso l'alto, come un vassoio; se la finta supera la
  testa e va in avanti si ruota il polso e il palmo va verso il basso con la palla attaccata»; «da destra verso sinistra e da sinistra
  verso destra, oppure avanti e indietro, per tutte le finte; sotto porta un po' più veloci»; «la finta è quasi un marchio di fabbrica
  dei giocatori»). MANO (solo disegno, `grafica/mano-finta.js`, `MANO_FINTA`): il palmo segue la mano rispetto alla testa, al cielo
  dietro, in avanti sopra (la palla tenuta della v0.55 resta com'era), in giù davanti con la palla attaccata sotto; vale per la finta
  del computer, per la palla tenuta e per la tenuta di TIRO e la carica del tiro (la posa Plask si corregge di 0,8 verso questo palmo).
  La palla disegnata sta sempre sul palmo. La finta del computer va avanti e torna alla carica, dove il braccio resta fino al gesto dopo
  (`p.fintaPronto`); la finta ampia della tenuta arriva al gesto intero del disegno (braccio 0,8 + 0,2 × larghezza). MARCHIO DI
  FABBRICA (`firmaFinta`, `versoFinta`, `FINTA_FIRMA`): dal suo id ogni giocatore ha un verso preferito (da destra verso sinistra 50
  giocatori su 100, avanti e indietro 30, da sinistra verso destra 20; ogni finta nel suo verso 70 volte su 100), la sua larghezza
  (stile ± 0,25; a ogni finta ± 0,1) e il suo braccio (85 volte su 100). Stile e marchio non dipendono dal numero di calottina. La
  scheda del giocatore mostra «Finta larga · da destra a sinistra · braccio teso». Prova `npm run finte-mano`, foglio `npm run
  finte-mano-foglio`.
- Finte v1.29. Ogni atleta ha una firma e uno o due gesti complementari. La scelta considera spazio, tempo e numero di accenni già fatti nel possesso. Nella larga la mano percorre un arco verso il palo, nella raffica il gomito resta piegato, nella mista si alternano i due gesti. Dietro la testa il braccio accenna il tiro e la palla si ferma brevemente. A braccio teso il polso porta il palmo dal cielo verso l’acqua. Restano anche finta di polso, mezza finta, bomba e spalla. TIRO tenuto ripete gli accenni e il rilascio avvia il tiro dalla posa corrente.
- Finte v1.11 (Ale: «lo puoi anche far fintare nel mentre che gestisce la direzione della palla»; «chi finta in modo lento e con
  movimenti larghi [...] chi finta solo di polso con il braccio teso»; `FINTA_CARICA`, `FINTA_DIETRO`, `CARICHE` in `taratura.js`).
  FINTA NELLA CARICA (`fintaNellaCarica` in `ia.js`, `a.poi` in `updateActs`): il computer che ha deciso di tirare dal perimetro con
  tempo (fine azione con almeno 3 s, pazienza, libero, superiorità, nessuno davanti; dopo un passaggio che lo libera a metà quota), entro
  9 m, senza avversari di movimento entro 1,5 m, alla prima finta del possesso, già girato verso la porta (1,2 rad) e mai di spalle, finta
  nel suo stile (dietro la testa 85 volte su 100, mezza 55, larga, a raffica e mista 50, di polso e solo polso 40, di bomba 35, di spalla
  25) e il tiro del suo seguito parte da solo a metà del ritorno del braccio (carica almeno 0,1 s), senza una nuova decisione; viene prima
  della finta separata della v0.55, che resta (regola v0.85). Sirena (meno di 2,5 s), al volo, occasioni, entrate e centro: tiro subito.
  Giro al massimo 6 rad/s. In partita prima di questa regola 1 tiro su 164; misure nel rapporto v1.11.
  STILI di Ale (`finte.js`): larga sempre da sinistra a destra (verso l'esterno per il destro) a braccio teso; a raffica stretta,
  veloce e a braccio piegato (90 giocatori su 100); mista che alterna larga tesa e stretta piegata; dietro la testa (avanti e
  indietro, palla quasi ferma 0,14 s: il portiere abbocca una volta e mezza più spesso, salta fino a 22 cm nel disegno e ricade in
  0,6 s, per 0,9 s para 0,4 in meno); solo polso (braccio alto, accenno sull’articolazione fra mano e avambraccio). Negli stili di Ale il braccio del marchio
  vale in ogni finta (`braccioFisso`). Nove stili nelle 24 rose, dal 7 al 14% dei giocatori. CARICHE da dritti: passaggio del
  computer 0,15 s (dal nuoto 0,25), del giocatore 0,15 s, tiro di polso 0,15 s (prima 0,08, 0,18, 0,05 e 0,04; il tiro di polso 0,30 dalla v2.26). Il tocco di TIRO del
  giocatore non finta (confermato da Ale l'8/12). Prova `npm run finte-carica`, foglio `npm run finte-stili`.
  v1.13 (Ale, 8/12: «secondo me il tiro fintato è più frequente, a volte capita che si finta e poi si passa la palla anziché tirare ma
  non saprei come gestirla»): quote della finta nella carica circa ×1,4 (dietro la testa 95, mezza 75, larga, a raffica e mista 70, di
  polso e solo polso 55, di bomba 50, di spalla 35), «liberato» 0,8 e anche l'occasione palese (libero davanti al portiere tra 5 e 6,5 m)
  a 0,6. Chi ha fintato per tirare e ha fatto abboccare qualcuno non scarica più solo perché ha un difensore vicino: tira; la finta
  seguita dal passaggio resta con la «finta e scarico» dello stile, sotto pressione o verso un compagno in netto vantaggio.
- Presa alta v1.96 (`ALTA_VIDEO` in `grafica/palla-video.js`, clip `alta`): quarto video, 32,6-33,7 s, ripreso di lato, 29 fotogrammi. Vale per un passaggio
  alto (sopra 0,3 m) che arriva di lato o da dietro, dalla parte del braccio che prende (oltre 0,8 rad); da davanti resta `prende`. Il corpo sale con le gambe quanto serve perché la mano, a braccio teso, arrivi alla palla (la tocca al
  fotogramma 14), poi il gomito si piega e la palla resta sopra la spalla.
- Parte a nuoto con la palla in mano v1.96 (`RIPARTE_MANO` e `portaDavanti` in `grafica/pose.js`, `accompagnaPalla` in `grafica/palla-video.js`): la mano porta la palla dalla spalla
  all’acqua in 0,36 s girando attorno alla testa e la lascia aprendo il braccio, non tirandolo in linea retta. Se intanto comincia un gesto la palla torna alla mano in 0,08 s.
- Niente salti in un fotogramma v1.96: il giro di chi protegge la palla si scioglie fra 0,4 e 0,7 di inclinazione; chi ha passato e si gira tiene il busto dalla parte in cui era; le
  gambe disegnate seguono la velocità con 0,1 s di ritardo; la mano senza un gesto si sposta al massimo a 8 m/s (`BRACCIA_SMUSSO.svelta`, 9 fino alla v1.98). Prova: `npm run presa-alta`.
- Scivolamento di fianco v2.13 (`FIANCO_VISTA` in `grafica/scivolo-vista.js`, solo disegno; quando lo decide il gioco: `docs/regole/attacco.md`): corpo coricato di
  1,08 rad sul fianco, anche e gambe avanti verso dove va, testa indietro, dritta e fuori, girata verso la palla (collo al massimo 1,3 rad); gamba di sopra lunga poco
  sotto l’orizzontale, quella di sotto piegata che calcia ogni 0,9 s; braccio di sotto disteso sott’acqua, l’altro davanti al petto, che si scosta piano dalle braccia e
  dal busto di chi marca (`scansaMarcatore`); con la palla in volo le braccia lasciano la posa del fianco prima del busto. Si distende in 0,45 s e si rialza in 0,5 s
  (0,34 con la palla già in volo); ginocchia e piedi sempre sott’acqua. Per chi si alza dal fianco la salita alla presa del tiro al volo parte da zero e dura 0,17 s
  (`saleDalFianco`); per gli altri resta com’era. Prova: `npm run scivolo-fianco`.
- Presa in alto di chi nuota, passaggio corto (v2.13, `CATENA_VIDEO.prende.breve` e `nuota` in `grafica/palla-video.js`): se la palla arriva in meno di 0,2 s la presa
  comincia già mentre si alza, da 0,95 di assetto invece di 0,7, così la mano non sale dall’acqua alla palla in quattro fotogrammi. Prova: `npm run presa-alta`.
- Scivolamento all’indietro v2.11 (`INDIETRO_VISTA` in `grafica/indietro-vista.js`, solo disegno; quando lo decide il gioco: `docs/regole/attacco.md`): di fianco a chi
  marca, busto inclinato dalla parte della palla, palla a braccio teso sulla mano appena sopra l’acqua, testa dritta verso l’avversario (girata al massimo di 1,3 rad
  rispetto al petto), mano libera sull’acqua verso di lui, gambe sotto con una sforbiciata (lo stinco piega solo nel verso del ginocchio, la gamba lontana scende con la
  vicina); al ritorno ginocchia sotto il corpo e palla di nuovo alta, già girato verso il compagno. La palla non va mai sott’acqua. Prova: `npm run scivola-indietro`.
  Dalla v2.35, con le stature vere, le spalle di chi è più basso scendono meno, secondo la distanza vera fra spalle e testa: l’acqua arriva al mento a tutti e la testa resta fuori almeno 4 cm. Dalla v2.59 anche il limite di quanto è disteso il braccio entra e esce con la posa, e chi passa comincia a girare il busto piano (`CATENA_VIDEO.passa.avvio` e `pieno`): prima all’inizio del passaggio i gomiti scattavano di 6-7 cm.
- Tre regole del disegno dalla v2.11: un passaggio annullato al rilascio e rifatto subito si mescola dalla posa di adesso, come a ogni cambio di movimento
  (`palla-video.js`); chi difende lontano da tutti e arretra piano aspetta come gli altri, senza cambiare movimento a ogni fotogramma (`azioneVideo`); la palla che non è
  nella mano (sull’acqua davanti a chi nuota, o pescata) resta a 28 cm dal centro della testa disegnata, e durante un gesto questa guardia si spegne in 0,12 s
  (`PALLA_VISO` in `grafica/pose.js`). Prove: `alza-video`, `marca-video`, `raccoglie-video`.
- Giro con la palla v2.03 (`GIRO_PRESA_VISTA` in `grafica/giro-vista.js`, agganci in `updateRig`, `versoLocale` e `azioneVideo` di `grafica/pose.js`): chi nuota verso
  la porta e riceve alla mano da dietro (quando lo decide il gioco: `docs/regole/attacco.md`) gira tutto il corpo verso la palla mentre vola, la prende in alto di
  fronte, continua dalla stessa parte fino a un giro intero e riparte a nuoto; se alla presa ha girato meno di 1,6 rad torna indietro per la strada corta. Il giro è
  una rotazione sola e continua del corpo disegnato, sommata al fronte del gioco, che in quel tempo resta fermo: al massimo 6,5 rad/s verso la palla e 8 rad/s dopo la
  presa, accelerazione al massimo 50 rad/s², frenata dolce negli ultimi 0,67 rad; quando riparte a nuoto (0,6 s dopo la presa) mancano meno di 0,35 rad. La testa
  arriva sulla palla prima del corpo (fino a 1,1 rad). Sotto restano i movimenti dei video: alzata dal nuoto (v1.93), presa alta (v1.96), palla tenuta sopra la
  spalla, parte a nuoto (v1.97). Le gambe di chi si alza per girare seguono il busto più da vicino (`ALZA_VIDEO.segueGiro` 0,06 s al posto di 0,15, `ritmoGiro` 2,2
  al posto di 1,5) e si raccolgono sotto il corpo, come dice la nota dei video (ginocchia vicine alla pancia prima della bicicletta): con i numeri dell’alzata normale
  una gamba restava dritta di lato durante il giro. La gamba che resta indietro la sceglie il verso del giro (`giroAtteso`). Il mancino non allunga la mano verso
  la palla prima del tempo: per il fronte del gioco la palla è dietro la schiena e la mano la porta la presa del video. Un fotogramma lento non cancella il giro:
  conta al massimo per un decimo di secondo e il giro avanza a passi di due centesimi, così non passa oltre; a gioco fermo resta com’è. Con un lancio lungo il giro
  comincia quando il gioco alza il corpo (0,8 s prima dell’arrivo), non mentre nuota disteso. Se la palla viene intercettata, o chi gioca annulla il giro con il
  tiro al volo, la figura torna dov’era per la strada corta, alla stessa velocità. Per i replay non si registra niente di nuovo. Prova: `npm run giro-ricezione`
  (22 casi: portiere e compagno, due porte, destri e mancini, due lati, palla proprio dietro, 30, 60 e 120 fotogrammi al secondo; giro mai indietro e senza scatti,
  misurato sul numero del giro e sulla figura disegnata; mano a 0,35 m dalla palla alla presa e sulla palla dopo 0,12 s; palla lontana dalla testa; mani e piedi
  sotto 16 m/s rispetto al bacino; poi lancio lungo, palla intercettata, fotogrammi lenti e gioco fermo).
- Gomito mai più piegato della posa v2.05 (`grafica/arti-lisci.js`, `ARTI_LISCI.gomito` 130°, `apre`): braccio e avambraccio seguono la posa ognuno con la sua molla; quando
  la piega del gomito cambia verso l’avambraccio rimasto indietro passava per una piega più stretta (152° nel cambio di lato con le anche). La molla non piega
  più di quanto chiede la posa, o di 130° se la posa chiede meno, e un gomito troppo piegato si riapre senza scatti.
- Gambe nella carica v2.14 (video delle finte fatte spostandosi nelle quattro direzioni; `GAMBE_CARICA` e `gambeSotto` in `grafica/palla-video.js`, `carica` in
  `azioneVideo`, `npm run gambe-carica`). Chi tiene TIRO per caricare o fintare continua il giro di gambe di chi tiene la palla, a forbice se va avanti (`AVANZA_VIDEO`);
  prima le gambe restavano ferme nella posa registrata del tiro. Braccia, busto e bacino restano quelli della carica e delle finte; il corpo non gira finché
  braccia e busto si sciolgono nella carica. Ginocchia sotto −0,33 m e piedi sotto −0,53 m: il limite entra in 0,2 s, vale anche dopo la molla delle gambe
  libere (`arti-lisci.js`) e resta finché, al rilascio, le gambe non sono tornate alla gambata del tiro. Nella finta con l’addome la gambata a rana resta
  con la molla. Solo disegno.
- Gambe di chi finta secondo dove va (v2.48, stesso video; `FINTA_GAMBE` e `gambeVerso` in `grafica/palla-video.js`, `npm run gambe-carica`). Indietro: la gamba
  dalla parte del braccio che tira è lunga, in basso e indietro (30° dalla verticale) e fa da appoggio, l'altra lavora con il ginocchio alto. Dalla parte del
  braccio che tira: le due gambe vanno di 11° da quella parte. Avanti: sforbiciata al 60% già alla velocità di chi finta. Dall'altra parte e da fermi: come
  prima. Mancini allo specchio. Solo disegno. Non ancora: braccio libero in appoggio andando avanti e dall'altra parte.
- Corpo e braccio nella serie di finte (v2.57, Ale: «Parti con le finte del computer»; `grafica/corpo-finta.js`, `CORPO_FINTA`, `npm run finte-corpo`). La posa del
  gioco alza il corpo e lo porta avanti solo fino al culmine di ogni finta. Il disegno lo tiene su per tutta la serie: comincia dalla prima finta vera (mai dalla sola
  carica), cala di 0,16 unità al secondo fra una e l'altra, respira di circa 4 cm con l'accenno, e dopo l'ultima torna alla posa del gioco in modo graduale. Lo
  spostamento va su una copia delle giunture (`p.giuntiFinta`), mai su `p.J`. La gambata a rana affonda anche dal limite del bacino (`T.affondaFinta` in
  `limiteBacinoTiro`). Finito l'atto, il braccio del computer va in carica con il passo del gesto (`codaFinta` in `accompagnaBraccio`). Limiti: il corpo sale e scende di
  meno di 14 cm (17 nella bomba) e cade di meno di 3,5 cm in un fotogramma.
- Varianti delle finte dai video v2.10 (Ale, 26/12: «prendile da questi video: ce ne sono di diversi tipi quindi si può creare la giusta variabilità»;
  `grafica/finta-varianti-vista.js`, `VARIANTI_FINTA`, `PER_STILE`, `npm run finte-video`). Dentro gli stili larga, bomba, mezza, raffica e mista la finta si
  disegna in quattro modi in più, letti sul pallanuotista in primo piano del video delle finte varie: di lato (il braccio si apre di fianco a circa 40° sopra
  l’acqua e torna passando sopra la testa), larga e bassa (braccio teso di fianco fin quasi all’acqua, spalla che scende), corta (gomito piegato, palla giù
  davanti alla spalla), con l’addome (la palla scende, il corpo affonda con le ginocchia raccolte, gambata a rana, corpo su e braccio in verticale). Ogni atleta
  le alterna al disegno di sempre partendo da un punto deciso dal suo id, senza caso; la stessa variante non capita due volte di fila. Le due di lato non si usano
  quando la finta del gioco va attraverso il corpo. Di polso, di spalla, solo polso e dietro la testa restano come sono. Ogni variante parte dalla carica dello
  stile e ci torna entro l’80% del recupero; palla sempre nella presa, mano mai sotto 0,07 sull’acqua, gomito sotto la linea spalla-mano, braccio libero che rema
  in avanti sull’acqua, ginocchia e piedi sotto. Nella gambata a rana i piedi restano sotto le ginocchia o più dentro. La ricaduta del corpo del computer dopo il
  culmine si distende sul ritorno (prima tutta in un fotogramma) e a fine finta il braccio torna in carica alla velocità del gesto. Solo disegno: tempi, effetto,
  `p.ballW` e caso non cambiano.
- Finte con un motivo v2.07 (Ale, dal video del 26/12: «a volte i giocatori fintano a metà campo senza motivo»; `finta-motivo.js`, `FINTA_MOTIVO` in
  `taratura.js`). La finta è la minaccia di un tiro: il computer la comincia solo entro 8 m dalla porta (`lontano`), con il corpo verso la porta entro 69°
  (`giro`), senza avversari di movimento entro 1,5 m e non sotto contrasto (`spazio`), e se c’è qualcuno da spostare: un difensore davanti a distanza da
  muro (3,2 m in avanti, 1,1 di lato) oppure il portiere con una linea libera verso la porta. Chi deve solo passare finta soltanto con la porta in vista
  (`angolo`). A porta vuota si tira. Vale per tutte le finte del computer (nella carica, prima del tiro, prima di passare, da libero, 1 contro 0); le quote
  per stile e «finta e poi passa» a 0,15 restano. Chi è comandato da Ale finta quando vuole. Prova `npm run finte-motivo`.
- Palla ferma dove la finta non ha motivo v2.07 (`pompa` in `azioneVideo`, `grafica/pose.js`; `grafica/palla-video.js`): chi avanza con la palla in mano
  la porta avanti e indietro come nel quarto video solo dove una finta avrebbe un motivo (la stessa regola del gioco, `fintaSenzaMotivo`). Altrove il
  braccio della palla la tiene alta e ferma, o protetta dalla parte opposta all’avversario; gambe, busto e mano libera avanzano come nel video. Prima lo
  faceva ovunque: a metà campo sembrava una finta e con il difensore alle spalle la palla passava bassa davanti al viso (il secondo 40 del video di Ale).
  Prova `npm run avanza-palla`.
- Chi prende e parte subito a nuoto v2.07 (`RIPARTE_ACQUA` in `grafica/pose.js`): la palla va sull’acqua davanti alla testa partendo da dove è disegnata in
  quel momento, non dal punto della presa; prima, con la mano del video già alzata, scattava di 36 cm in un fotogramma.
- Chi marca dritto gira il corpo più svelto v2.07 (`MARCA_VIDEO.velocita` 6 rad/s, prima 3): con l’attaccante che tiene la palla ferma a un braccio il
  fronte del gioco di chi lo marca cambia in fretta, e il corpo disegnato restava girato fino a 38° dall’avversario un decimo del tempo; ora 20°.
- Marcatore di boa disteso senza scatti v2.06 (Ale, dal video del 26/12: in pressing «si muove in modo un po' scattoso»; `troncoLento`,
  `DUELLO_VIDEO.tiene`, `nuota`, `onde`, `entra`, `esce`). Disteso di fianco, bacino, schiena, clavicole e collo seguono la media del giro di gambe più
  un’onda sola per spinta: nel giro letto dal video il petto aveva uno scatto di 13° in 0,12 s, ripetuto a ogni giro. Braccia e gambe restano quelle del
  video. Il marcatore già disteso resta disteso finché lui e il centroboa sono gli stessi nella stessa azione, a meno di 2,1 m l’uno dall’altro, con il
  centroboa entro 5,5 m dalla porta e 3,6 dal centro, non girato; se si mette a nuotare (assetto oltre 0,6) torna la regola di prima. Si stende in 0,8 s
  e si rialza in 0,6 (prima 0,6 e 0,45). Con il marcatore che resta disteso, nel cambio di lato con le anche la mano appoggiata si ritira in 0,12 s (prima
  0,25, `DUELLO_VIDEO.ritira.via`) e il braccio del centroboa si apre già mentre la sua mano si ritira. Solo disegno. Prova `npm run marcatore-boa`, misura
  `strumenti/sonda-marcatore.mjs`.
- Mano che si ritira v2.05 (`DUELLO_VIDEO.ritira` in `grafica/duello-video.js`): nel duello al centro la mano appoggiata all’altro torna verso la posa del
  filmato se nemmeno girando il gomito il braccio resta fuori dal corpo dell’altro (le braccia dei due che si incrociano), e ci torna quando c’è spazio.
- Mani di chi marca dritto v2.05 (`MARCA_VIDEO.tocca` 0,5-0,75 m, prima 0,36-0,6): con l’avversario davanti a meno di un metro le mani gli arrivano addosso sei volte
  su dieci (prima una su quattro).
- Presa con un passaggio corto v2.05 (`grafica/palla-video.js`): la posa della presa entra in 0,26 s, oppure nel tempo che manca all’arrivo della palla se è
  meno (0,12-0,15 s di volo), ma mai in meno di 0,1 s (`CATENA_VIDEO.prende.svelta`): alla presa la mano è sulla palla anche lì. Chi smette di
  prenderla in alto mentre si sta ancora alzando ridà le gambe al movimento con cui si alza in 0,25 s (`stringe`), non di colpo.
- Gambe sott’acqua senza scatti v2.03 (`grafica/arti-lisci.js`): quando la molla delle gambe porterebbe un piede sopra il limite (v2.00) la gamba intera gira attorno
  all’anca solo verso il basso, quanto basta perché il piede torni al limite; di lato resta dov’è. Prima andava verso la posa esatta fino al punto in cui il piede
  tornava sotto: con la gamba rimasta indietro di lato e la posa esatta già al limite quel punto era la posa esatta intera, e la gamba ci saltava in un fotogramma
  (40 cm nel giro con la palla). Il piede resta sotto il limite in tutti i movimenti (`npm run alza-video`: −0,22 m).
- Piede che recupera v2.64 (`grafica/arti-lisci.js`, `ARTI_LISCI.piede` 9 m/s rispetto al bacino): quando le gambe passano dalla molla alla posa esatta di un video, la distanza
  che si chiude non si somma più al movimento della posa (13,2 m/s in chi si alza dal nuoto e si gira a raccogliere la palla, ora 10,3). Il resto lo recupera nei fotogrammi dopo.
- Raccoglie la palla dall’acqua v1.95 (`RACCOGLIE_VIDEO` in `grafica/palla-video.js`, clip `raccoglie`, `azioneVideo` in `grafica/pose.js`): terzo video, 11,6-12,1 s, ripreso di
  fronte, 12 fotogrammi. Vale per un passaggio che arriva sotto 0,3 m (`PRESA_ACQUA.alta`) a chi è dritto e quasi fermo (sotto 0,75 m/s), non per il lancio in acqua in
  controfuga. Il braccio si allunga da 0,36 s prima; al fotogramma 2,5 la mano è sulla palla, poi ci passa sotto e la alza. Il corpo gira perché la mano ci arrivi (al
  massimo 1,5 rad, 5 rad/s) e torna mentre la alza: finché è girato più di 0,35 rad la palla sale piano, così non passa davanti alla faccia. La mano lascia il video al
  massimo di 40 cm; il punto della presa lo ricorda il movimento, perché quello del gioco sparisce dopo un decimo di secondo. Se il corpo non è ancora nella posa del
  video vale la pesca di prima. `RIPARTE_ACQUA` in `grafica/pose.js`: chi riparte a nuoto entro 0,4 s non la alza, la palla gira attorno alla testa ad almeno 27 cm e
  arriva davanti in 0,26 s; la mano la lascia e si apre di lato per la bracciata. Una palla che scende sull’acqua non fa più alzare il braccio del tiro al volo
  (`attendeAlVolo`): il computer non la tira mai di prima. Prova: `npm run raccoglie-video`. Dalla v2.59 la palla in mano non passa davanti al viso (`attornoTesta` in `grafica/palla-video.js`): finché è a meno di 34 cm dal centro della testa la mano la porta in fuori, in pianta; vale anche per chi la alza mentre smette di nuotare, mai durante un gesto.
- Duello al centro v1.98 (`grafica/duello-video.js`, `DUELLO_VIDEO`, dati in `grafica/dati/duello-video.js`): copiato da quattro video sul difensore centrale, sopra a
  `LOTTA_VIVA`, che continua a dare ritmo, spinte e distanza fra i due. Vale finché la lotta disegnata è viva e nessuno dei due fa un gesto (tiro, girata, sciarpa,
  beduina, contrasto). Marcatore (`fianco`): disteso di fianco, testa verso il centroboa, petto verso il campo; davanti ha le gambe verso la palla, di fianco di fianco,
  dietro mai verso il portiere (`gambe`). Braccio alto (`mira`; Ale: «La mano va rivolta verso la palla, per intercettarla»): punta la palla, palmo verso di lei, polso
  piegato indietro al massimo di 54 gradi, gomito in basso, mai attraverso la testa del centroboa. Cambia lato (`cambio`) solo quando è passato davvero dall’altra parte
  e girando al largo (`largo`): mai sopra il centroboa. Centroboa (`seduto`): busto e gambe del video; restano del gioco la mano con la palla, quella che chiede il
  passaggio e la spinta prima della girata.
  **Posizione di base v2.65** (Ale, 29/12: «sta sdraiato con la faccia in acqua […] con una gamba sempre dritta anche quando si muove (non passa neanche più a fare
  bicicletta)»): la clip `fianco` è riletta dal video. Il petto guarda il campo e non il fondo, busto a circa 45 gradi; la gamba di sotto scende e il tallone le torna sotto,
  quella di sopra spinge indietro, ginocchia fra 15 e 105 gradi, mezzo giro di ritardo una dall’altra, più svelte quando si sposta (`svelte`); le spalle salgono e scendono di 3 cm
  con la loro spinta (4,6 nel video). In ogni movimento la testa resta
  fuori: l’osso della testa mai sotto 10 cm (`viso`), se serve sale tutto il corpo. Prende la posizione appena è in duello, anche se il centroboa si sposta (`prende`); accanto al
  centroboa, sotto 1,2 m/s, le gambe continuano a lavorare anche se per il gioco nuota (`MARCA_VIDEO.centro`). Braccio di sotto davanti al petto (rema sott’acqua, palmo in giù) o sul centroboa, mai piegato dietro la schiena;
  braccio alto almeno a 90 gradi dalla testa, e se la palla è più da quella parte sale invece di chiudersi davanti al viso (`mira.lati`, `alza`); la sua spalla va in su e in avanti con lui
  e l’osso non gira su se stesso oltre 49 gradi (`mira.omero`, `svolgi`): di più la pelle della spalla si accartoccia, e allora il gomito esce un po’ di lato. Gli avambracci non girano oltre
  la guida (`torce`).
  Il centroboa: la mano lontana dal marcatore va su di lui solo se lo ha quasi dritto davanti o dietro (`LOTTA_VIVA.lontana`); se no resta aperta sull’acqua come nel video, e non
  passa più attraverso il petto (Ale, con la foto: «Cos’è sta roba?»). Prova: `npm run boa-posizione`.
  **Corpi e giunture** (Ale: «Attenzione alla compenetrazione dei corpi e alle posizioni innaturali delle giunture»): il marcatore si allarga fino a 31 cm (28 fino alla v2.62) se testa, busto
  o braccia si toccano (`scosta`); le mani si fermano sulla superficie del busto dell’altro (`corpo`, `spalla`); il gomito gira dove non entra; il centroboa non porta il
  braccio dietro la schiena (`dietro`); collo e ginocchia non passano i limiti di una persona. Prova: `npm run duello-video`.
  **Cambio di lato con le anche (v1.99, `anche`)**: quando il marcatore è davanti al centroboa (`davanti`) non passa a nuoto: la testa resta dov’è e il bacino le gira
  attorno, con il tempo del video (`giroAnche`). Il marcatore gira su se stesso mentre passa (prima la nuca verso chi guarda, poi il profilo, poi il viso) e le gambe si
  raccolgono sotto il corpo; dal fotogramma `appoggia` la mano che finirà sotto sta già sul centroboa, e il braccio alto torna verso la palla dal fotogramma `mira.dal`.
  Dagli otto fotogrammi segnati da Ale (26/12: pose «innaturali», braccio «accartocciato» e che sembra «staccato dal resto del corpo»): i suoi tratti sulle braccia sono
  punti certi, da che parte è girato il bacino lo decidono i limiti delle anche e non la lettura a occhio, il corpo non affonda quando il braccio sale (`altezza`).
  Quando il centroboa lo spinge via (`chiudiSpintaCentro` in `lotta-vista.js`) il marcatore cede di spalla e va giù anche nel duello dei video: la quota del
  filmato scende con la spinta (`spintaCentroVista.quota`).
  **Cambio di lato con il salto (v2.18, `salto`)**, dal video del 27/12. Ale: «serve quando il difensore in pressing finisce dietro all'attaccante e quindi prova ad
  anticiparlo con quel movimento». Lo fa il marcatore che non è davanti al centroboa (`davanti`) quando un passaggio in volo porta la palla dall’altra parte
  (`salto.oltre`, sul punto dove arriva il passaggio); con la palla in mano a qualcuno gira a nuoto come prima, davanti passa con le anche. Raccoglie i talloni e si alza
  sul busto (spalle 0,30 m sopra l’acqua), gambata a rana, si lancia disteso a pancia sotto con le due mani fuori dall’acqua, scivola, raccoglie le ginocchia girandosi e
  ributta giù le gambe dal lato nuovo; il braccio alto torna sulla linea del passaggio dal fotogramma `mira.dal.salto`. Il corpo si mette di traverso (`salto.traverso`)
  con la testa verso il lato nuovo e passa dietro le spalle del centroboa, poi le gambe girano al lato nuovo con i tempi del video (`giro` della clip: 0-1000 di
  traverso, 1000-2000 al lato nuovo). Ricade in piedi accanto al centroboa, che ha le gambe larghe: lì contano anche le gambe dei due e si tiene almeno a
  `salto.largo[0]` (al massimo `largo[1]`), poi rientra piano. Dura 1,8 s di gioco (2,4 nel video). Il posto del marcatore resta quello deciso dal gioco.
- **Guida delle giunture v2.18** (Ale, 27/12: «sarebbe utile che avessi una guida che ti indichi quali sono i movimenti che le giunture di un corpo umano non possono
  fare»). `src/grafica/giunture.js` ha in `GIUNTURE` quanto si piega ogni giuntura di una persona (gomito e ginocchio in un verso solo fino a 150°, anca in avanti 125°,
  di lato 45° a gamba tesa e 65° a ginocchio raccolto, indietro 30°, gira su sé stessa 50°; spalla, avambraccio, polso, caviglia, collo e schiena) e misura le stesse
  giunture sullo scheletro disegnato (`leggiCorpo`, `misuraGiunture`, `fuoriGiunture`). Le gambe non si incrociano (Ale: «Queste gambe incrociate hanno poco
  senso»): ginocchio e caviglia di sinistra restano a sinistra di quelli di destra, guardando dal bacino (`gambeIncrociate`, oltre 5 cm). Tabella a parole e fonte in `docs/riferimenti/giunture.md`. Regole: ogni
  movimento nuovo passa la guida nella sua prova (nessuna giuntura oltre il limite di più di 20°, e oltre il limite solo per poco); `npm run giunture` prova la guida
  su pose note; `npm run sonda-giunture` la passa su una partita, movimento per movimento, e fotografa le pose segnate. La guida dice dove guardare, l’occhio decide:
  una posa segnata si fotografa prima di correggerla (palmo e spalla girati sono le misure più delicate). I movimenti già fatti si ripassano uno alla volta.
- **Movimenti fluidi v1.99** (Ale, 26/12: «devi evitare il "saltellamento"», «togliere i "salti" e "tremori", il movimento deve essere sempre fluido»). Regole d’oro di
  ogni movimento: niente compenetrazioni nello stesso corpo o fra corpi vicini; giunture mai oltre i limiti di una persona; niente saltellamento. Che cosa le tiene:
  - dati dei video (`fluido` in `strumenti/video/esporta.py`, usata dai tre esportatori): rotazioni filtrate con [-1 4 10 4 -1]/16, altezze e spostamenti di spalle e
    bacino con la mediana di tre e poi [1 2 1]/4; nei movimenti che ricominciano il filtro passa anche dalla fine all’inizio. Prima l’altezza andava a zig-zag fino a
    3,7 cm di media da un fotogramma all’altro (parata alta), ora al massimo 0,5;
  - fra due fotogrammi del video (`campiona` in `grafica/clip-video.js`) la posa segue una curva che passa per gli stessi fotogrammi (Catmull-Rom sui quattro vicini),
    non più una linea retta: ai fotogrammi interi è identica;
  - gomito in nuotata (`GOMITO_NUOTO` in `grafica/pose.js`; dalla v2.87 dove sta il gomito lo dice la bracciata `CRAWL`, e di `GOMITO_NUOTO` resta `segue`): dietro, dove il braccio è piegato, comincia a salire mentre la mano finisce di spingere (prima 20 cm in
    tre fotogrammi all’uscita dall’acqua); a metà recupero, dove la mano passa a due palmi dalla spalla, gira attorno alla linea spalla-mano con un piccolo ritardo
    (`segue`), senza lo scattino di 5 cm che faceva a ogni bracciata;
  - gomito nei raccordi (`gomitoGraduale`): quando una posa del disegno entra per gradi il gomito gira attorno alla linea spalla-mano quanto la mano si sposta, passando
    di fuori; prima prendeva subito il posto nuovo (40 cm in un fotogramma per chi smetteva di nuotare, gomiti che seguivano la bracciata in chi era quasi dritto);
  - giro del corpo (`GIRO_VISTA`): il corpo disegnato segue il fronte del gioco come una molla smorzata (`molla` 26 al secondo), quindi parte e si ferma piano; torna
    esatto in 0,3 s (`esatto`) per chi ha la palla, fa un gesto o carica il tiro, aspetta un passaggio, ha la palla libera entro 1,6 m (`vicino`) o sta in porta, e
    quando lo lascia la molla riparte da lì con la stessa velocità. Petto, bacino e gambe disegnati vengono dietro a questo giro (`p.spinaV`), non al fronte del
    gioco: se no scattavano dalla parte opposta. Il fronte del gioco (`p.fx`, `p.fz`), `p.piega` e `p.curva` non cambiano.
  Misura: `npm run sonda-fluido` (salti e inversioni per movimento); prova: `npm run fluido`.
- **Movimenti fluidi v2.00** (Ale, 26/12 sera: «rivedi anche i movimenti che sono già passati nel gioco»). Secondo passo, tutto nel disegno:
  - assetto disegnato (`ASSETTO_VISTA`, `assettoVista` in `grafica/pose.js`): fra in piedi e disteso il gioco passa a velocità fissa e cambia verso di colpo; il
    disegno lo segue come una molla smorzata (`molla` 26 al secondo, circa 0,08 s), così gambe, bracciata e altezza non hanno spigoli a ogni frenata;
  - pose che valgono solo da dritti (`SFUMA_DISTESO`): le mani larghe di chi sta in piedi e la palla tenuta alta si spengono fra 0,45 e 0,7 di assetto; prima
    finivano a 0,7 con ancora un quarto del loro peso e la mano faceva 10 cm in un fotogramma ogni volta che uno partiva a nuoto;
  - frenata breve (`BRACCIATA_VISTA.smette` in `grafica/bracciata-vista.js`): chi rallenta porta le mani davanti solo se scende sotto 0,5 di assetto (prima 0,97):
    chi gira stretto continua a nuotare; il braccio che è tutto dietro ci mette fino al doppio (`dietro`). Chi sta per ricevere la palla le porta davanti
    subito, come fino alla v1.99 (`pronto` 0,97, senza rallentare): la mano deve arrivare alla palla in tempo;
  - mano che gira attorno alla spalla (`MANO_ATTORNO`, `manoAttorno`): una posa che entra per gradi non porta più la mano in linea retta se la retta passa a meno
    di 24 cm dalla spalla, dove il gomito non ha una parte sua. Non vale per chi sta per ricevere la palla: quella mano va dritta, con i tempi del volo;
  - gomito che non cambia parte di colpo (`GOMITO_GIRO`, `gomitoSenzaSalti`): attorno alla linea spalla-mano il gomito gira al massimo a 16 rad/s e, se è quasi
    sulla linea, resta dalla parte dov’era; non vale per gesti, tiri, portiere;
  - palla lasciata da chi parte a nuoto (`RIPARTE_MANO.davanti`, `attesa`): la mano lascia la palla quando la bracciata di quel braccio arriva davanti (o dopo
    3,2 tempi), non più a tempo con la bracciata dietro;
  - chi marca (`grafica/palla-video.js`): la mano va sull’avversario come una molla (`MARCA_VIDEO.arriva` 16 al secondo; prima a 2,2 m/s fissi) e il gomito del
    braccio portato gira al massimo a 9 rad/s attorno alla linea spalla-mano e ricorda la sua parte (`portaPolso` con la memoria, `GOMITO_PORTATO`);
  - gomito che non cambia parte di colpo, anche nei gesti: durante tiro, passaggio, finta e carica la regola qui sopra vale per il braccio libero (prima per
    nessuno dei due); il braccio della palla resta con i suoi tempi;
  - raccordo dei gesti attorno alla spalla (`RACCORDO_ATTORNO`, `raccordoBraccia` in `grafica/pose.js`, chiamata da `raccordaGestoVista`): quando comincia o
    finisce un gesto la mano non va più in linea retta se la retta passa vicino alla spalla (chi passa nuotando, con la mano dietro al fianco e la palla davanti
    alla testa): le gira attorno di fuori e il gomito gira con lei attorno alla linea spalla-mano, sempre nello stesso verso. Prima il gomito faceva fino a 60 cm
    in un fotogramma;
  - arti lisci (`grafica/arti-lisci.js`, `ARTI_LISCI`, `lisciaArti`): penultimo passo sul modello (l'ultimo è il corpo liscio, v2.36). Un arto libero segue la posa come una molla smorzata
    (`braccia` 24 al secondo, circa 0,08 s di ritardo; `gambe` 40, circa 0,05 s), così uno scatto rimasto a monte diventa un movimento continuo. Un arto che
    deve essere esatto si muove proprio come chiede la posa, senza ritardo, e la distanza che aveva nel momento in cui è diventato esatto si chiude da sola
    (`torna` 40 al secondo: in un decimo di secondo ne resta un decimo); quando torna libero prosegue con la velocità che aveva. Esatte sono le braccia di chi
    ha la palla o sta per riceverla, fa un gesto o carica il tiro, raccoglie la palla, batte un rigore; braccia e gambe nel cambio volante, nel tuffo del
    portiere e nelle esultanze; le gambe mosse per intero da un movimento copiato dai video (peso oltre `video` 0,98: restano quelle del video; per il
    portiere quando il suo movimento è al completo). Le braccia del portiere non si toccano. Spalla, gomito e ginocchio si lisciano rispetto all’osso prima,
    la coscia rispetto alla vasca: i movimenti del video girano la figura e contro-girano le ossa, e rispetto alla figura la gamba faceva un salto finto.
    La molla non porta un piede più su di `fondo` (25 cm sotto il pelo dell’acqua), a meno che ci sia già la posa esatta: le gambe non escono dall’acqua.
    Vale anche a gioco fermo: al fischio l’arto continua come andava (prima ogni molla del disegno ripartiva da capo e la mano faceva uno scatto). Da capo
    solo se il corpo è nuovo, alla partenza, dopo 0,2 s senza disegno o se il corpo si sposta di più di `salto` (0,5 m) in un fotogramma;
  - assetto disegnato di chi deve essere puntuale (`ASSETTO_VISTA.torna`): chi ha la palla, fa un gesto o sta per riceverla ha l’assetto disegnato che si
    muove proprio come quello del gioco. Con la molla, chi riceveva il passaggio nuotando si alzava quattro fotogrammi dopo e la mano doveva recuperare
    (24 cm in un fotogramma invece di 19).
  Restano, perché lì la mano deve essere esatta: l’inizio dei passaggi e dei tiri fatti nuotando (la mano va a prendere la palla dall’acqua in un decimo di
  secondo), la presa alta e la palla raccolta. Il bacino ha ancora 47 scatti al minuto, quasi tutti quando un movimento copiato dai video entra o esce.
- Chi difende dritto v1.94 (`MARCA_VIDEO` in `grafica/palla-video.js`, clip `marca`, `marcaVideo` in `grafica/pose.js`): quinto video, 27,9-29,2 s, un giro di 23
  fotogrammi. Comincia con un avversario entro 1,5 m e finisce oltre 1,9; lontano da tutti e fermo vale `aspetta`. Il corpo si gira verso di lui al massimo di
  1,1 rad (3 rad/s); se è alle spalle (da 1,6 a 2,3 rad) torna verso la palla. Le mani arrivano sul suo busto quando sono a meno di 0,6 m, al massimo a 2,2 m/s,
  e non ci entrano. Ogni braccio che il gioco tiene sopra la spalla (muro, mano verso la palla, contrasto) resta del gioco; se il corpo salta a murare la posa sale
  con lui. Vale anche per chi arretra sotto 1 m/s. No per lotta al centro, gesti, espulso, cambio volante, rigore, chi va sul dorso. Prova: `npm run marca-video`.
  Dalla v2.41 davanti all’avversario il corpo è quasi disteso (clip `pressa`, `PRESSA_VIDEO`): vedi «Disteso sull’uomo» in `difesa.md`. Dalla v2.42 chi prova a rubare la palla da disteso si butta (clip `affondo`, `AFFONDO_VIDEO`). Dalla v2.43 ci arriva a due mani fuori dall’acqua (clip `duemani`) e, se manca la palla, torna a dorso e si gira (clip `ritorno`; dalla v2.46 solo chi marca il centroboa). Dalla v2.44 copre la linea del passaggio e salta per intercettare (clip `salta`). Dalla v2.45 si sposta restando disteso (clip `sposta`). Dritto resta quando l’altro tira.
- Parte a nuoto v1.97 (`PARTE_VIDEO` in `grafica/alza-video.js`, clip `parte`): primo video, 17,45-18,7 s. Una gamba spinge verso il fondo e indietro, le ginocchia
  si raccolgono mentre il busto va giù in avanti, poi la sforbiciata. Comincia quando l’assetto passa 0,1 venendo da dritto (sotto 0,2), dalla posa in cui il
  corpo è, a 1,4 volte il video; il petto è quello della bracciata del gioco. Se cambia idea le gambe si fermano dove sono. No con un gesto, come `alza`.
  Dalla v2.00 il busto da cui parte continua a inclinarsi come si stava inclinando nel fotogramma prima, sempre meno, per 0,12 s (`prosegue`; oltre `spinta`,
  9 rad al secondo, non era un movimento e parte fermo come prima; il conto è a tempo, uguale con pochi o tanti fotogrammi al secondo), e mentre è già partito
  non ricomincia da capo. Vale quando il movimento del video parte da zero: chi riparte mentre un altro movimento sta ancora uscendo comincia dalla posa
  disegnata, ferma, come prima. Le gambe partono ferme dalla posa in cui sono. Prova: `npm run naturalezza` (dorso → nuoto: la velocità dell’inclinazione
  non cambia di oltre 3° da un fotogramma all’altro).
- Braccia fra in piedi e nuoto v1.97 (`grafica/bracciata-vista.js`, `BRACCIATA_VISTA`; Ale, con la foto: «Attenzione qui con il braccio e il gomito»): le mani vanno
  tutte e due avanti e ogni braccio entra nella bracciata solo quando la sua mano è davanti, quindi una resta lunga e l’altra tira per prima. Chi si alza dal nuoto
  porta le mani davanti, passando di fuori. La mano dietro la spalla con il gomito in basso davanti non si deve vedere. La bracciata del gioco (`p.phase`, da cui
  dipende la palla rubata a fianco) non cambia. Prova: `npm run parte-video`.
- Si alza dal nuoto v1.93 (`grafica/alza-video.js`, `ALZA_VIDEO`, clip `alza`): quarto video, 14,4-15,3 s. Una gamba resta distesa dietro, l’altra passa piegata
  sotto il corpo e si stende; il busto si raddrizza dopo le gambe. Parte quando l’assetto scende dopo aver nuotato (oltre 0,85), dalla posa in cui il corpo è
  davvero, a 1,5 volte il video perché nel gioco ci si alza in 0,25 s. Se il corpo gira, bacino e gambe seguono le spalle in ritardo (al massimo 1,3 rad, il
  bacino il 65%) e resta dietro la gamba dalla parte in cui si gira. Cambiano solo bacino, schiena e gambe: spalle, testa e braccia restano dove le mette il gioco.
  Bacino, ginocchia e piedi restano sotto il pelo dell’acqua. Vale anche per chi prende e per chi passa; no per lotta al centro, dorso, tiro, rigore, espulso
  e cambio volante. Dopo la preparazione al tiro al volo senza tiro il corpo scende in 0,3 s (`VOLO_SCENDE` in `grafica/pose.js`). Prova: `npm run alza-video`.
- Avanza con la palla in mano v1.92 (`AVANZA_VIDEO` in `grafica/palla-video.js`, clip `avanza`): quarto video, un pallanuotista che va avanti a mezzo metro al
  secondo. Un giro di 12 fotogrammi: forbice di gambe, mano libera che tira l’acqua, palla che va e viene. Si mescola con la palla tenuta fra 0,25 e 0,45 m/s
  in avanti (almeno il 70% della velocità dove guarda), a pari gambe (`fase`), in circa 0,3 s; il ritmo delle gambe segue la velocità, 0,8-1,15 volte il video.
  Di lato la mano libera rema (v1.90), all’indietro resta la palla tenuta.
- Giocatori dai video v1.90 (Ale: «devi legare questo movimento con gli altri che sono raccolti nel video … legandoli tra loro avrai dei
  movimenti fluidi e naturali»; `grafica/palla-video.js`, `PALLA_VIDEO`, `CATENA_VIDEO`, dati in `grafica/dati/palla-video.js`). Un solo
  pallanuotista, letto fotogramma per fotogramma: aspetta → prende → tiene (`fronte` da libero, `protetta` con l’avversario vicino) → passa →
  aspetta. Vale da dritti (assetto sotto 0,4; chi arriva a nuoto comincia la presa già da 0,7, così la mano ha il tempo di salire). `azioneVideo` in
  `grafica/pose.js` dice che cosa sta facendo; `p.J`, `p.ballW`, presa, tempi e lancio non cambiano e la palla disegnata sta sul palmo.
  Correzioni di Ale: «Guarda che è messo male» sul polso (mano sotto la palla, dita all’indietro, si piega solo all’indietro); «la gamba non è dritta ma
  piegata. Solo che da questa prospettiva non lo vedi»; «Attenzione alla gamba destra» (lo stinco va indietro, non di lato); «Questi movimenti non
  sono naturali. Sia delle gambe che delle braccia» (piedi larghi al massimo come nel pezzo ripreso di fronte, mai tutte e due le gambe in fuori, dopo il
  rilascio la mano va avanti). **Vanno bene anche i pezzi con pallanuotiste** (Ale, 25/12, al posto della regola del 24/12), ma ogni movimento si mette sulle
  misure del corpo del gioco e con la forza e la velocità di un uomo: «per ora, stiamo facendo un gioco in cui giocano uomini».
  Restano del gioco: tiri, finte, nuoto, lotta al centro, chi è girato di spalle alla porta, passaggio rovesciato (la palla
  che arriva sotto 0,3 m dalla v1.95 ha il suo movimento). Quando parte un gesto del gioco la posa si scioglie nell’85% del tempo prima del rilascio (60% se la
  palla non era ancora ferma in mano: nel tiro al volo la mano deve arretrare presto) e le gambe tornano sotto in 0,22 s per spingere. A posa piena ogni osso
  riparte dalla strada più corta e la mano si mescola rispetto al suo avambraccio (se no a metà strada il polso si piegava fino a 140°): prima la tibia si srotolava di quasi un giro all’inizio del tiro. Prova: `npm run palla-video`.
- Rilancio del portiere v2.17 (video del portiere di Ale fra 32,3 e 33,5 s; `RILANCIO_PORTIERE` in `grafica/rilancio-portiere.js`, `alzaRilancio` in `pose.js`,
  `gestoRilancio` in `tiro-plask-vista.js`, `npm run rilancio-portiere`). Sul passaggio lungo il portiere esce dall’acqua fino al costume: tutto il corpo sale di
  19 cm (bacino da −0,43 a −0,22 m) e arriva in alto al lancio, la spalla che lancia arretra, la palla va indietro sopra la spalla a braccio quasi teso lungo la
  linea del passaggio, il braccio libero si allunga avanti sul pelo dell’acqua e torna giù nell’accompagnamento; dopo il lancio il corpo ridiscende in 0,6 s, anche
  a gesto finito. Niente sotto i 6 m, tutto da 10 m. Se il gesto si interrompe scende da dove si trova. Ginocchia e piedi restano sotto; schizzo ai fianchi come nel
  tiro fino al costume. Solo disegno: gesto del passaggio (0,15 + 0,09 s fino al lancio), palla e `p.ballW` invariati; nel video la salita dura circa il doppio.
- Portiere dai video v1.85 (Ale: «devi leggere anche il movimento delle mani e poi il movimento del corpo del gioco deve essere
  identico a quello del video»; `grafica/portiere-video.js`, `PORTIERE_VIDEO`, dati in `grafica/dati/portiere-video.js`): attesa, scivolata
  e tuffo sono rotazioni lette nei video, non pose scritte a mano. Vengono dopo tutte le altre pose e non toccano `p.J` né `p.ballW`.
  Il tuffo si fa intero o non si fa, uno per parata, solo se la palla arriva davvero in porta, e finisce sempre; parte guardando il campo
  (al massimo 20 gradi). Il palmo va sul volume che ferma la palla e il corpo lo accompagna.
  Il gomito sta sotto e di fuori rispetto alla linea fra spalla e mano (Ale: «il gomito è messo in modo innaturale») e il braccio che va sulla
  palla è quello dalla sua parte (`s.mano`), non sempre quello del gioco; di lato e nel tuffo nessun braccio attraversa il petto (dopo la parata centrale va bene ad Ale com’è). Se
  raccoglie una palla caduta fra sé e la porta il corpo resta verso il campo e la palla disegnata lo segue (`p.giroVista`). Fra un movimento e l’altro niente dissolvenza:
  la differenza con la posa di prima si scioglie in 0,2-0,34 s, osso per osso. Parate addosso e in uscita usano ancora le
  braccia del gioco, con le gambe del video. Correzioni di Ale: «la testa è dritta» (gira soltanto), «non è una posa naturale, guarda le
  mani» (polso al massimo a 30 gradi), «il movimento è completamente innaturale» sul portiere di spalle dopo la parata: il petto resta
  verso il campo (`spalle`), gira la testa, nessun braccio passa dietro la schiena (`apriBraccio`).
  Battuto (v1.86, `s.battuto`: la parata non riuscirà, oppure la palla lo ha già superato di lato): la mano non segue più quella del gioco, che gira
  con il portiere verso la palla in porta e finiva sulla faccia. Il braccio completa il tuffo, il busto resta com’era alla partenza e gira la testa.
  Per decidere se tuffarsi conta anche dove la palla gli passa di fianco, non solo il punto più avanti dove la legge.
  Parata alta (v1.88, clip `alta`, `PORTIERE_VIDEO.alta`): sulla palla davanti a lui sopra 0,48 m sale come nel video, gambe a forbice, spalla che sale con il braccio, l’altro
  braccio giù sull’acqua; con due mani (`s.due`) busto dritto e ogni braccio con il movimento del suo lato. La mano va sulla palla come nelle altre parate. Una palla già passata
  sopra la testa non fa partire né salita né tuffo. Finita la parata giunture e assetto tornano a quelli del gioco in 0,45 s (`PARATA_RIENTRO`) e, se riparte a nuoto verso la palla
  dietro di lui, il corpo si gira piano (`s.volge`). Limiti della prova: spalle meno di 28 gradi, testa e piedi meno di 32 cm in un fotogramma.
  Tre parate dai video del 29/12 (v2.60, prova `npm run parate-video`). `s.modo` resta quello di prima (tuffo o alta), `s.clip` dice quale movimento si disegna:
  - `due`: parata a due mani davanti a lui. Le mani escono insieme davanti al viso e si aprono ai lati della testa, busto dritto, gambe larghe. Con due mani di lato resta il tuffo.
  - `bassa`: tuffo su una palla che gli passa a meno di 0,42 m (`sotto`; conta l’altezza a cui gli passa di fianco, non dove la legge). Corpo poco fuori, avambraccio a pelo d’acqua perché la palla
    non scivoli sotto il braccio; l’altra mano resta giù a spingere e non insegue la palla parata.
  - `palombella`: solo se il gioco la legge come palombella, il portiere si è spostato di almeno 0,3 m, gliene restano meno di 0,75 e la palla arriva sopra 0,72 m (`lato`, `quota`): più in basso il braccio opposto
    gli passerebbe davanti alla faccia. La mano è quella dalla parte da cui viene e passa sopra la testa. Se è davanti a lui: due mani o parata alta.
  Il corpo va sempre verso la palla (Ale, 29/12: «Questa posizione non mi torna», il primo tentativo pendeva dall’altra parte): spalle dalla parte della palla rispetto al bacino. La testa resta dritta finché il collo ci
  arriva (`testa.collo`, 46 gradi), poi segue il petto: serve solo quando ricade sul fianco dopo la palombella. Anca, caviglia e polso si fermano ai limiti della guida delle giunture, anche in attesa (`anca`, `caviglia`, `polsiPortiere`; scivolata, tuffo e parata alta tengono le anche lette nel video): il
  polso si corregge dopo `corpo-liscio.js`, che sui tiri forti lasciava indietro la mano.
  Scivolamento lungo (v2.61, clip `lunga`, `PORTIERE_VIDEO.lunga`, `s.clipScivola`, prova `npm run portiere-scivola`), dai video con l’uomo in meno: parte quando gli mancano almeno 0,95 m (`strada`), anche a
  scivolata corta già cominciata, perché durante un passaggio capisce dopo un attimo dove arriverà la palla. Entra dalla spinta (`da`), resta disteso finché non sta per arrivare (`steso`, `frena`), poi raccoglie le
  ginocchia e torna dritto 1,3 volte più svelto del video (`torna`). La testa resta dritta. Un tiro lo interrompe e parte la parata. Sotto quella distanza resta la scivolata corta.
  Presa con una mano (v2.62, `UNA` in `grafica/due-mani-vista.js`, prova `npm run presa-acqua`), dal video in cui il polso blocca la palla: la mano che ha preso la porta giù in acqua in 0,3 s (`giu`), passando
  davanti e non sul viso (`arco`), poi verso il centro (`centra`), dove arriva l’altra mano (`altra`). Le braccia partono dalla posa della parata (`braccia`, `gomiti`). Se il braccio ha attraversato il corpo la palla
  scende diretta al centro (`incrocia`). La presa a due mani resta quella della v2.31.
- Testa sopra le spalle v2.63 (Ale: «la testa sia più avanti dell’asse delle spalle» era il difetto): nei movimenti del portiere letti dai video le scapole vanno
  indietro al massimo di 18 gradi (erano 43-46) e un braccio che passa davanti al petto si ferma ai 40 gradi della guida delle giunture. Misure in `PROPORZIONI`. Prova:
  `npm run proporzioni`.
- Portiere v1.60 «felino» (Ale: «lui sì che può essere scattoso, quasi come un gatto»; `PORTIERE_FELINO`, `portiere-movimento.js`):
  - Posto: 0,40 m dalla linea con la palla sulla fascia, fino a 1,15 m con la palla al centro, 0,8 m al massimo con un uomo in meno
    (prima sempre 0,7). Vicino alla porta si sposta di gambe, in verticale e rivolto alla palla: parte forte, frena, non nuota mai.
  - Lontano dal suo posto nuota (v2.05, Ale: «il portiere dopo lo scatto iniziale raggiunge la porta senza nuotare con le braccia
    e non è normale»): oltre 3 m (`nuota`) si distende a stile libero e guarda dove va; si rialza a 1,2 m (`arriva`) e finisce di
    gambe. Dallo scatto d'inizio sono 3,75 m: disteso in 0,3 s, al suo posto in 2,1-2,2 s (prima 2,0 s, in piedi). Fra i pali non
    cambia niente: lì non è mai a più di 2,7 m dal posto. Non vale con la palla in mano, sul tiro, sulla palombella e quando sale
    in attacco come settimo uomo (`portiereANuoto`, prova `npm run portiere-nuota`).
  - Uscita: avanza mentre l'attaccante si avvicina, tutto fuori a 5,5 m (`piena`); dura ancora 0,6 s se un difensore passa davanti
    (`tieni`). Con il tiro in volo non torna verso la linea. È «fuori dai pali» per la palombella oltre 1,5 m (prima 1,3).
  - Tuffo: scatto subito dopo la reazione; anche sulla lettura sbagliata parte dalla parte della palla, in ritardo e corto. Dalla
    parte opposta non va più nemmeno se ha abboccato (v1.77).
  - Braccia: attesa bassa con i palmi aperti. Si alzano solo quando abbocca (`abbocca`, circa 0,75 s): lì si apre il tiro sotto il
    braccio, per Ale e per il computer. Nel rigore resta la posa del rigore.
- Portiere v1.63 (Ale: «la reattività del portiere dipende dai riflessi … se il portiere scatta sempre subito finirà per parare
  qualsiasi cosa, anche ciò che è imparabile»; `decisione-parata.js`, numeri in `PARATA_PORTIERE`, prova `npm run portiere-riflessi`,
  misura `strumenti/sonda-parate.mjs`):
  - Reazione (`tempoReazione`): da 0,17 s con Riflessi 50 a 0,12 s con 78 e 0,07 s con 99, più la stanchezza (prima 0,10-0,06).
  - Tiri imparabili (`imparabilita`): conta la velocità che servirebbe al portiere per arrivare sulla palla dopo aver reagito. Fino a
    2,4 m/s ci arriva se legge bene, da 4,6 m/s in su è quasi sempre gol. Angolo, forza, distanza, posizione e Riflessi pesano insieme.
    Chi non ci arriva si tuffa lo stesso dalla parte della palla, tardi e corto (v1.60).
  - Nessuno è perfetto: sui tiri facili al massimo 84-97% (`tetto`). I tiri addosso da vicino si parano un po' di più (`vicino`).
  - Rigore e palombella hanno la loro misura. Nel rigore arcade la reazione al tuffo comandato resta quella di prima (`RIGORE_ARCADE.reazione`).
- Portiere: segue il passaggio, para in base a posizione, Riflessi, stanchezza, sorpresa e muro; para meno dopo un cambio di lato,
  in superiorità, dopo una finta o su tiri vicini; mentre l'avversario carica sale con i palmi bassi e aperti (solo disegno, v1.60). Uscita v0.88
  (`USCITA_PORTIERE`, `liberoVersoPorta`): quando chi porta palla è libero verso la porta entro 9 m (nessun difensore di movimento alla
  sua altezza o più avanti entro 2 m dalla linea palla-porta; chi insegue da dietro non conta: controfuga, entrata, difensore battuto)
  esce dai pali verso la palla di 1 m più 1,4 m × Uscita (la statistica, da 40 a 99), mai a meno di 1,6 m da chi porta palla; così
  lascia lo spazio alla palombella (circa 12 uscite a partita).
- Portiere dopo la respinta v1.34 (Ale, 18/12: «Portiere: seconda parata e uscite»; `RESPINTA.portiere` in `chiVaSullaPalla`): sulla
  palla vagante esce dai pali solo se ci arriva prima dell'attaccante più vicino, con 0,4 m di margine; se no resta in porta, pronto
  alla seconda parata sul tiro che segue (prima ci andava sempre, se era il più vicino della sua squadra entro 6,5 m). Le uscite su chi
  è libero verso la porta, misurate senza i rigori (`strumenti/sonda-respinte.mjs`), funzionano: con il tiratore libero da almeno 1 s
  il portiere è fuori di 1,8 m in media; restano come nella v0.88.
- Portiere sulla palombella v1.28 (Ale: «sulla palomba il portiere si sposta completamente dalla traiettoria, ma non deve essere
  così»; `parata-portiere.js` `disegnaTentativo`, `lob` nel tentativo): la palombella si vede salire, non c'è un lato da indovinare.
  Quando il sorteggio dice che non ci arriva, corpo e braccio vanno comunque verso la palla e restano corti (lo stesso arrivo ridotto
  del tentativo sbagliato); prima andava dalla parte opposta come su un tiro letto male. Dalla v1.60 vale anche sui tiri tesi, salvo dopo una finta riuscita. Gol
  invariati (sonda di 54 palombelle: 34/33). Prova `npm run palombella-portiere`.
- Portiere sulla palombella v1.77 (Ale, con due foto: «Tiro parabilissimo e il portiere non para anche se sta sul palo corretto»;
  `palombella-portiere.js`, `PALOMBELLA_PORTIERE`, prova `npm run portiere-palla`, misura `strumenti/sonda-palombella-portiere.mjs`):
  rilegge la palla per tutto il volo, sceglie il punto della parabola dove ci arriva meglio e alza il braccio quando la palla arriva. Conta
  dove sta: a 1 m dalla linea ne entrano da 0 a 3 su 100 di quelle nello specchio (prima 36-39), a 2,2 m da 25 a 42, a 3 m più o meno la metà. Con il
  portiere uscito oltre 1,5 m chi tira la alza quanto basta a passargli sopra la mano (`palombellaSopra`).
- Portiere spiazzato v1.77 (Ale: «anche se è spiazzato dovrebbe provare a intercettare il tiro, non lanciarsi al lato opposto»): dopo una finta,
  in controfuga o su un tiro di firma reagisce 0,09 s dopo e resta 0,35 m corto (`PARATA_PORTIERE.spiazzato`), ma va sempre dalla parte della
  palla. Il lato si sceglie solo nel rigore.
- Portiere v0.71: il sorteggio decide il tentativo, non una presa senza contatto. Sagoma numerica condivisa con il disegno, sweep3D e reazione/velocità delle mani limitate; corpo/testa respingono, le prese ravvicinate richiedono la mano e sono rare. Stesse regole per le due squadre. Proporzioni v0.72: campo25×20m, porta3×0,90m e palla22,12cm nello stesso mondo. Scala delle giuntureVIS1,45→1,10: modello base2,547→1,932m in bind, profili individuali conservati. Sagoma/mani del portiere, palla sul palmo, ombra e contatto acqua seguono il corpo. Il punto fisico di lancio segue necessariamente la nuova altezza; tempi e velocità del tiro conservati.
- Traiettorie v0.71: palombella più tesa (CPU dopo una finta, nessun nuovo obbligo umano); forte alto verso le quadrelle con rotazione da tiro, mirino nominale coerente e suono sordo solo su urto reale palo/traversa. Rimbalzo mirato prima del portiere dalla fisica dell’acqua, solo con distanza/spazio adatti. Parametri in `TRAIETTORIE_TIRO`. Il corpo del portiere segue la stessa lettura delle mani, anche sui tiri deviati ancora in arrivo; aspetta la propria reazione e non anticipa il lato vero. Fattore rigore0,41→0,7 per la sola lettura, non per assegnare una parata:188/240gol nel controllo,78,3%; coefficienti globali di precisione/potenza conservati.
- Tiro classico v0.72: gambe asimmetriche con perno controlaterale e dominante arretrata, anche che anticipano il braccio, core e mano libera (spazzata→trazione), gomito alto. Solo disegno su ossa esistenti; posa fisica, polso/frusta e tempi conservati. Fonte Solum2008 nel rapporto; non è un riferimento regolamentare.
- Tiro Plask v0.74: `grafica/tiro-plask-vista` applica solo disegno dopo `muoviCorpo`/mani; piedi/punte e dita inclusi, assi calibrati, mancino speculare senza scala negativa. Originale6,917s integro nel ramo di consegna; i dati comprendono tutta la sequenza1/60–6,917s, esclusa solo la Tpose artificiale a0;415pose/52ossa. Dalla v0.77 nella tenuta umana si raccorda la posa in acqua alla carica senza attraversare accelerato il prefisso; parte registrata di rilascio conservata, percorso CPU/diretto precedente invariato. Solo tre ossa del braccio raccordate5,9–6,1s dove la mano esce dal video; rilascio originale non misurabile. Tempi fisici e carica0,9s conservati. Esultanza: palmo davanti e polso quasi neutro, nessun cambio al modello (fino alla v1.02; dalla v1.04 palmo e polso delle clip registrate, prova `esultanza-mano`). Volto rimandato da Ale fino alla v1.04 (viso del pacchetto v12). Dettagli nel rapporto v0.74. Dalla v0.87 nella tenuta e nella carica il palmo della posa si corregge verso la regola della mano (finte v0.87).
- Beduina e sciarpa v0.99 (Ale: «totalmente scoordinati e innaturali; il braccio, il polso e la mano si muovono in modo innaturale»;
  `grafica/schiena-vista.js`, `SCHIENA_VISTA`, solo disegno): linea del tempo propria dalla presa al rilascio e alla chiusura, pose nel
  sistema del busto (il busto guida), palmo dalla rotazione naturale dell'avambraccio attorno al gomito (`palmoDaGomito`, mai
  direzioni fisse). Beduina: palla presa davanti, portata di lato a gomito alto, arco dal basso verso l'alto e rilascio sopra la
  spalla (rotazione esterna di busto e spalla). Nella sciarpa il gomito resta aperto. La mano accompagna la palla davanti al petto
  fino a superare la spalla opposta. Da una ricezione bassa il peso della raccolta sfuma prima del rilascio. Il primo tratto del volo
  prosegue all’esterno della calotta e si raccorda alla traiettoria del tiro. La lotta riprende il braccio dominante dopo
  l’accompagnamento. Dopo TIRO tenuto la frusta parte dalla posa caricata. [Verifica della sciarpa v1.45](../versioni/v145-sciarpa.md).
- Avambracci v0.99 (`corpo.js`, `ROT_VEL`, tutte le braccia): oltre ±120° l'avambraccio resta dalla parte da cui arriva e non gira
  più di 30 rad/s; mai più salti da un estremo all'altro (prima 722 in 25 s di partita, quasi tutti nella remata senza palla).

## La finta di lato e la ricezione nella v1.37

Nella finta di solo polso il braccio resta alto. L’avambraccio orienta il palmo verso la porta effettivamente attaccata, anche dall’ala o a campo invertito. La mano si piega rispetto all’avambraccio attorno all’asse trasversale delle nocche e torna in presa. La palla e le dita seguono la mano. Per misurare il gesto si confrontano gomito, polso e nocche del modello nei due lati. La rotazione della trama del pallone, presa da sola, non misura la piega del polso. Quando il marcatore abbocca, la sua posa mostra il braccio della copertura effettiva e un appoggio con la mano opposta. Il raccordo torna alla postura di difesa. In arrivo sul passaggio il mancino anticipa con la sinistra. La clip completa del tiro Plask e lo scheletro rimangono i riferimenti.

In scivolamento la remata dipende dalla velocità trasversale reale. Il giocatore orienta lo sguardo verso il passaggio e mantiene l'appoggio nel passaggio tra nuoto, presa e arresto.
Nella finta ampia palla e gomito attraversano la linea delle spalle; quella di solo polso conserva il braccio alto. L'accenno di polso e la raffica richiamano prima il braccio; ampiezza, attesa e recupero dipendono dallo stile. Il tiro da una tenuta continua dalla posa vista al rilascio del comando.
La pronazione si distribuisce sull'avambraccio. Il centro della palla resta sul palmo durante il gesto; nella presa in corso il volo parte dal punto effettivamente disegnato. Per la ripresa al rallentatore si registrano posizione e orientamento della palla rispetto alla mano quando c'è contatto.

Il polso del tiro normale, di quello rapido e di quello in torsione ha un accompagnamento laterale negli ultimi istanti della frusta. La deviazione del polso arriva gradualmente fino a 5,5° verso il bersaglio e rientra nei primi 140 ms dopo il distacco. Si misura lo scarto fra la linea di mira e il portiere alla sua profondità. La stessa geometria vale per destri e mancini, attaccando entrambe le porte. Il gesto centrale conserva la posa di rilascio della registrazione.

## Tiro frontale, ricezione al volo e rigore nella v1.43

Nel tiro frontale le spalle ruotano dalla carica fino a mettersi in asse con la porta. Se il tiratore protegge la palla con il busto girato, conserva quella posizione all’inizio della carica e si riallinea durante la frusta. Il busto accompagna in avanti mentre il braccio conclude la frusta. La posa finale ritorna per articolazione alla remata in acqua. La presa e la guida del polso restano quelle del tiratore e del bersaglio scelto.

Sul passaggio al perimetro, se il giocatore prepara un tiro di prima, il corpo si orienta verso la porta già durante il volo, le gambe spingono e la mano dominante va incontro al pallone. Sul servizio trasversale il contatto avviene quando la palla raggiunge il lato della mano. Il punto si misura sul tratto di volo compreso fra due aggiornamenti. Dopo la presa la frusta sopra la spalla parte con una preparazione breve, più lunga quando il servizio arriva basso. Il tocco di deviazione è disponibile sotto porta entro 2,2 m. La conclusione di schiena conserva il proprio gesto. Le stesse scelte valgono per il comando e per il computer.

Il rigore è quello della v2.74, più sotto.

Quando si toccano più atleti, ogni giocatore può recuperare al massimo 2,4 metri di separazione per secondo. Il battitore fermato dal fischio conserva il posto. Sul contatto ordinario o sulla lotta fra boa e marcatore rimane la ripartizione dello spostamento secondo la forza.

## Corpo fermo dopo il tiro nella v1.77

Ale, con una foto del replay: «Si ripropone ogni tanto questo avvitamento a destra o sinistra dopo il tiro». Le spalle erano già ferme dalla v1.49, ma il corpo intero partiva verso il compito successivo. Per 0,85 s dal rilascio chi ha tirato resta verso il punto del tiro (di spalle in beduina e sciarpa) e si sposta solo di gambe, al 35% della velocità; per altri 0,5 s gira piano, al massimo 3 rad/s. Finisce subito se riprende la palla o comincia un altro gesto (`DOPO_TIRO`, `p.dopoTiro` in `fisica.js`; prova `npm run attacco-v177`, misura in partite vere `strumenti/sonda-giro-tiro.mjs`: scarto massimo medio da 69° a 17° nel primo secondo).

## Tiro in avanti e tiro al volo a fionda nella v1.49

Richiesta di Ale: dopo il tiro il corpo non si chiude né a destra né a sinistra, al massimo va in avanti. Vale per ogni tiro verso la porta: normale, tenuta di TIRO, torsione, tiro di polso, al volo, palombella, colonnello e schizzo; dalla v2.74 non per il rigore, dove le spalle chiudono il tiro. Beduina, sciarpa e rovesciata, tirate di spalle, conservano il loro gesto. Dal rilascio in poi le spalle e le anche disegnate si fermano di fronte alla porta, con un margine di circa 3° (`chiusuraFrontale` e `ancheFrontali` in `grafica/tiro-plask-vista.js`). Nei tiri procedurali la torsione del busto al rilascio è quella del tiro normale, 0,035 rad (`TIRO_AVANTI` in `grafica/pose.js`). La mano che tira accompagna verso la porta e resta dal suo lato del corpo. Il giro di tutto il giocatore verso la palla, quando il gesto è finito (0,37 s dopo il rilascio), resta una regola di gioco e va verso l’apertura. A fine rigore la posa registrata non riaffiora più se chi tira aveva già tirato in azione.

Nel tiro al volo dal perimetro (`TIRO_FIONDA`) la mano va incontro al pallone come nella v1.43. Al contatto continua indietro con la palla per tutta la carica del gioco: il braccio ruota fino a 0,62 rad attorno all’asse delle spalle e la spalla che tira arretra di 0,30 rad, solo verso l’apertura. Così la mano arriva a circa 46 cm dietro la linea delle spalle, contro i 22 della carica registrata. Dal culmine il braccio torna in avanti senza fermarsi e a metà frusta è di nuovo sulla posa registrata. Tempi del gioco, punto di rilascio e partita restano quelli di prima. `npm run tiro-avanti` misura i 24 tiri dopo il rilascio e i quattro tiri al volo ricevuti da un passaggio.

## Il tiro attorno al braccio del difensore nella v2.27

Dallo stesso video della v2.26 (Ale: «serie di finte e tiro a rimbalzo»). Non ha un comando: è il tiro dopo le finte quando davanti c’è qualcuno da aggirare, per chi gioca e per il computer.

- **Quando** (`aggiraMuro` in `aggira-muro.js`, `AGGIRA` in `taratura.js`): almeno una finta da non più di 1,3 s, fra 4,5 e 8,5 m dalla porta, un difensore non spiazzato da 0,8 a 2,2 m davanti e nessuno dalla parte del braccio fino a 1,1 m. Mai con il tiro libero, in rigore o nel tocco di TIRO. Se manca una di queste cose il tiro è quello caricato della v2.26.
- **Il gesto** (`AGGIRA_VISTA` e `AGGIRA_STACCO` in `grafica/tiro-plask-vista.js`, dentro `caricaTiro` e `staccoBraccio`): il corpo si inclina di circa 20° dalla parte del braccio che tira (nel tiro normale pende di 26° dall’altra), il braccio si allarga basso con la palla sul palmo, 44-52 cm dietro la testa, poi la frusta va di lato. Testa verso la porta.
- **La palla** parte da dove la mano la lascia: circa 88 cm in fuori e 50 dall’acqua (nel tiro normale 32 e 88). Passa a più di 30 cm dal braccio alzato del difensore e tocca l’acqua a circa un metro dalla porta; da meno di 6 m non rimbalza e resta bassa.
- **Dove**: se chi gioca non sceglie con la levetta, accanto al braccio dalla parte del palo vicino, oppure in diagonale quando il portiere sta da quella parte e la palla passa lo stesso di lato al difensore (`paloAggira`).
- **Quanto rende** (stessa situazione, 330 tiri per tipo): 39 gol su 100 contro 34 del tiro normale dopo la finta; murato 3 volte contro 5. Il muro vale la metà (`AGGIRA.muro`) e l’uomo davanti disturba meno la mira (`AGGIRA.chiuso`).
- Prova `npm run aggira-muro` (destro, mancino, vicino, lontano, computer e i quattro casi in cui non deve scattare; `-- --misura` per i numeri).

## La carica del tiro nella v2.26

Richiesta di Ale: «A me il tiro attuale del gioco non piace. Soprattutto quello sotto porta dove in pratica il giocatore pur stando praticamente fermo riesce a imprimere una forza pazzesca alla palla. Il movimento dovrebbe almeno portare il pallone dietro la testa per poi far partire il tiro. Stessa cosa per un tiro con le finte da fuori». Modello: il rallentatore di una partita vera, dopo una serie di finte. Vale per tiro normale, di polso (il tocco di TIRO) e in torsione, di chi gioca e del computer.

- **La palla**: dalla mano com’è, sopra la spalla, il gomito scende all’altezza della spalla, l’avambraccio si apre indietro e la palla va dietro la testa in una curva sola, poco sopra l’acqua: 57-67 cm dietro (49-55 nel tocco), prima da 6 a 53. Poi solo in avanti, sempre nella mano. Punti `apre` e `dietro` di `CARICA_VISTA` in `grafica/tiro-plask-vista.js` (`caricaTiro`), rispetto alla spalla che tira, in lunghezze di braccio.
- **Il corpo**: anche e busto si aprono di fianco alla porta mentre la palla va indietro, la spalla libera va avanti di 29-35 cm e il braccio libero si allunga sull’acqua; la testa resta verso la porta. Nella frusta il corpo torna di fronte prima del braccio, poi vale lo stacco della v2.20.
- **Il gomito**: in fondo alla carica il braccio è lungo indietro (circa 150°, mai dritto), nella frusta si piega a 105-110° e sta davanti alla mano, allo stacco è di nuovo quasi disteso. La mano fa più strada nello stesso tempo, quindi accelera più dolce e dopo lo stacco rallenta a poco a poco (`STACCO_TIRO.carico`).
- **I tempi** (`CARICHE` in `taratura.js`, dell’orologio del gesto): tocco di TIRO 0,30 s dalla pressione e almeno 0,24 dal rilascio, TIRO tenuto 0,20 dopo il rilascio, computer 0,26-0,34, anche dopo una finta; la sua seconda conclusione da oltre 2,2 m 0,20 (`respinta`), così la palla parte entro 0,6 s dalla presa. Dal comando allo stacco passano circa 0,3 s veri; prima 0,15-0,18 con TIRO.
- **La forza**: il tocco di TIRO e il tiro di polso del computer sono un po’ più piani (`potenzaPolso` 0,30, era 0,42: 16 m/s invece di 17,5).
- **Restano come prima**: alza e tira, tiro al volo, rigore, palombella, beduina, sciarpa, girata e il tocco sulla respinta entro 2,2 m, che hanno il loro gesto. Con più di 0,12 s di carica un tiro nuovo passa da solo di qui (`eTiroCaricato`).
- Il polso resta dentro la guida delle giunture (`polsoGuida`) e l’avambraccio si gira a poco a poco, nella carica (`ritardo`) e nella frusta (`sciogliCarica`): nella prima stesura girava tutto in un fotogramma. La spalla di chi tiene la palla ferma supera la guida fino a 26° da prima di questa versione: non è peggiorata, resta da sistemare quando si ripassa quella posa.
- Prova `npm run tiro-caricato` (destro e mancino: tocco, tenuto, dopo le finte, computer, respinta; `-- --misura` per i numeri).

## Lo stacco della palla nella v2.20

Richiesta di Ale, con cinque azioni di partite vere: «vorrei che il tiro fosse più realista, non tanto per la fisica della palla ma per quando la palla si stacca dalla mano e quindi viene definita la traiettoria»; poi «Attenzione alle dita della mano». Vale per il tiro teso normale, tenuto e in torsione di chi non è portiere; tiro di polso, rigore, palombella, colonnello, schizzo, beduina, sciarpa e passaggi restano com’erano. Solo disegno (`STACCO_TIRO`, `staccoBraccio`, `manoAperta` in `grafica/tiro-plask-vista.js`): la palla del gioco, il tiro e i tempi non cambiano.

- **La strada del braccio**: dalla mano com’è disegnata all’inizio della frusta, il gomito parte per primo, la mano sale sopra e fuori dalla spalla, la palla si stacca a braccio quasi teso (mai bloccato) davanti alla testa; poi la mano prosegue verso la porta dal suo lato e scende. I punti della strada sono scritti rispetto alla spalla che tira e alla linea del tiro, in lunghezze di braccio.
- **Il tempo**: la mano parte piano e allo stacco ha la velocità massima di tutta la frusta, nella direzione della palla; dopo frena. La strada è misurata in lunghezza, così la mano non rallenta dove la curva gira. Con il controtempo (accenna, frena, riparte) l’accenno parte subito e nella pausa la mano è ferma del tutto.
- **Il palmo e le dita**: fino allo stacco il palmo è quello della registrazione di Ale; a palla partita il polso si piega appena in avanti e le dita si distendono in 0,06 s (prima restavano chiuse sulla palla che non c’era più).
- **La spalla**: la frusta non gira la spalla più che nella posa caricata della registrazione, né oltre il limite della guida delle giunture se la posa caricata sta sotto: quando succederebbe, il gomito gira attorno alla linea spalla-mano e la mano resta dov’è (`misuraBraccio` in `grafica/giunture.js`).
- Prova `npm run stacco` (senza browser, con il modello vero e le due mani); misura in partita `npm run sonda-stacco -- <secondi> <seme> [--tabella=N] [--scatta=<quadro> --foto=<prefisso>]`.

## L’alza e tira nella v2.38 (dalla v2.78 solo dei campioni con estro)

Richiesta di Ale (v2.23): «Fai un'altra versione del tiro emulando completamente il movimento […] La potremmo utilizzare come alza e tiro, quindi non come tiro normale»; poi «Guarda come gli salta la palla in mano», «il movimento del corpo aggira l'avversario», «il corpo […] si inclina molto. Non é solo il braccio a piegarsi». Correzione (v2.38): «hai fatto un errore. […] è mancino, per i destrorsi devi fare lo stesso movimento ma a specchio usando il braccio dentro». Vale per il tiro diretto di chi ha il tiro libero fuori dai 6 m: il computer (`alzaETira` in `ia.js`), chi tiene TIRO e, dalla v2.38, anche chi lo tocca soltanto. Numeri in `ALZA_TIRA_VISTA` e `ALZA_STACCO`, gesto in `alzaTira` (`grafica/tiro-plask-vista.js`).

- **Il braccio dentro**: il corpo cade da una parte e tira il braccio dell’altra, che passa alto sopra la testa. Il mancino cade a destra e tira con il sinistro; il destro fa lo stesso a specchio. Nella v2.23 il corpo cadeva dalla parte del braccio: era una lettura sbagliata del video.
- **La palla**: la mano la prende sull’acqua dalla parte del braccio, la fa passare bassa dietro la schiena fino all’altra parte, poi su sopra la spalla. Resta sempre in mano, con il palmo sotto fino alla frusta.
- **Il gomito** sale sopra la spalla mentre la palla passa dietro, e il braccio si allunga sopra la testa (97% della sua lunghezza).
- **Il corpo**: dal bacino si inclina dalla parte opposta al braccio, circa 50° a metà carica e 62-65° allo stacco, con il bacino al pelo dell’acqua; la testa resta più dritta e guarda la porta. Il braccio libero scende in acqua dalla parte in cui cade il corpo, come appoggio, con un solo movimento. Dopo il tiro il corpo si stende da quella parte, con la testa fuori.
- **Tempi**: carica 0,40 s (0,25 nella v2.23, `ALZA_TIRA.carica`), perché la palla fa più strada. Dopo lo stacco si torna alla posa d’attesa in 0,45 s (`rialza`).
- **Chi tiene TIRO**: niente finte, è già il gesto. Chi lascia prima della fine della carica la completa da dove era; chi tocca soltanto TIRO fa il gesto intero con la forza del tiro di polso. La posa di chi tiene la palla sparisce in 0,26 s (`lascia`): sfumando piano teneva la mano in alto e la palla non passava dietro.
- **Guida delle giunture**: spalla (`gomitoGuida`), avambraccio (`avambraccioGuida`), polso (`polsoGuida`) e caviglie (`cavigliaGuida` in `palla-video.js`) sono tenuti dentro i limiti anche mentre si passa da una posa all’altra; se il petto gira troppo sul bacino, girano anche le anche (`giraSchiena`).
- **La palla vera** (Ale, v2.23: «Si fallo per favore»): parte da dove la mano disegnata la lascia, 84 cm sull’acqua (74 da stanco) e 58 cm dalla parte in cui cade il corpo. Fra palla vera e mano disegnata restano 2-7 cm. Numeri in `ALZA_TIRA.stacco` (`taratura.js`), punto in `puntoStacco` (`tiri.js`); il gesto si riconosce da `act.alzaTira`, deciso una volta sola alla partenza.
- Prova `npm run alza-tira` (job `tiro`; scene: destro, mancino, stanco, TIRO tenuto, tocco, lo stesso atleta con le due mani a specchio, e il tiro normale che non cambia); con `-- --misura --quadri` stampa le misure fotogramma per fotogramma.

## L’alza e tira normale nella v2.78

Richiesta di Ale (30/12): il movimento del rigore «è uguale a quello dell'alza e tira normale (non quello di Mandic che è particolarmente difficile da effettuare). Quindi potresti utilizzare questo movimento in alternativa». Il gesto della v2.38 qui sopra resta ai campioni con estro (`alzaDaCampione` in `estro.js`: `estro` ≥ `ESTRO.girata`, gli stessi dieci della girata di schiena); tutti gli altri alzano e tirano con il movimento del rigore (`alzaNormale` in `grafica/tiro-plask-vista.js`, ramo `alza` di `fase` e `gestoRigore` in `grafica/rigore-vista.js`, numeri in `ALZA`). Lo stile si decide alla partenza del gesto (`act.alzaTira`, `act.alzaCampione`).

- **Il gesto**: le stesse tabelle del rigore, da 0,45 s prima dello stacco (`da`): il corpo sale fino al costume (bacino a 7 cm dal pelo dell’acqua, spalle fino a 47 cm; da stanchi 15 e 37, `su`), la palla va dietro la testa (73 cm), la spalla che tira passa da 23 cm dietro a 25 davanti, il braccio libero spinge sull’acqua, dopo lo stacco il corpo scende (`cala`). Il corpo resta dritto: 7-10° di inclinazione contro i 65° del campione. I mancini allo specchio.
- **L’ingresso**: non c’è la palla in acqua del rigore. Il gesto entra in 0,3 s (`entra`) dalla posa in cui l’atleta si trova, fotografata prima che il corpo venga mosso (`preparaAlza`, comprese clavicole e piedi). Le gambe restano sulla molla finché il gesto pesa meno del 20%: prese per esatte di colpo ripeterebbero in un fotogramma il ritardo della molla.
- **Chi tiene TIRO** arriva a braccio carico dietro la testa e aspetta lì; al rilascio riparte da quel punto senza salti. Chi tocca soltanto fa il gesto intero. Tenuto oltre 1,15 s veri è controfallo, come prima: il corpo torna giù senza finire il gesto.
- **Il difensore davanti**: l’allungo in avanti del rigore si riduce con lui vicino (intero da 1,8 m, un quinto a 1 m: `vicino`, `poco`); la mano che ha tirato si ferma 15 cm prima di lui e mai a meno di 35 cm da sé (`mano`, `manoMin`), arrivandoci piano (`morbido`); se lui si avvicina durante il gesto gli si lascia il posto per gradi (`stringe`). Con lui a 2,6 m la mano lascia la palla 102 cm avanti, a un metro 71.
- **La palla vera** parte dalla mano della posa come in ogni tiro (`puntoStacco` usa il punto laterale solo con `act.alzaCampione`); quella disegnata parte dalla mano disegnata e si unisce alla vera lungo il volo (`USCITA_PALLA`): piega al massimo 3,5°. Mira, forza, tempi (`ALZA_TIRA.carica`) e regole non cambiano.
- **Costume**: `quotaCostume` vale 0 per questo gesto, che sale da solo; la posa della palla dei video (`applicaPallaVideo`) è saltata mentre il gesto è in corso.
- Prova `npm run alza-tira`: le scene della v2.38 con un atleta fatto campione per la prova e sette scene con un atleta comune (destro, mancino, stanco, TIRO tenuto, tocco, difensore lontano, TIRO tenuto troppo): stile giusto, punto di partenza della palla, uscita dritta, corpo dritto e fino al costume, spalle, palla dietro la testa, scatti, guida delle giunture, specchio, distanza dal difensore.

## Il portiere sale con chi tira nella v2.24

Dalle azioni di partite vere mandate da Ale («puoi vedere […] come si comporta il portiere»): il portiere aspetta basso, con le braccia larghe e le mani in acqua, e mentre l’avversario porta la palla dietro sale insieme al suo braccio, sempre a mani basse; da lì va sulla palla. Nel gioco restava alla quota dell’attesa (testa a 10 cm sull’acqua) finché la palla non era partita, poi saliva tutto in una volta.

Dalla v2.24 (`PORTIERE_VIDEO.prepara` in `grafica/portiere-video.js`, `preparaPortiere` in `grafica/pose.js`), mentre l’avversario carica un tiro o lo esegue entro la distanza a cui il portiere si prepara (le stesse condizioni di `PREPARA_GK`), il portiere del video sale di 14 cm (`su`) in 0,25 s (`sale`): testa da 10 a circa 24 cm quando la palla parte. Le mani restano basse (la regola della v1.60 non cambia: le alza solo se abbocca a una finta). Partita la palla la quota in più se ne va in 0,3 s (`scende`) mentre comincia la parata: tolta di colpo, la testa scendeva di 5 cm e poi risaliva. Non vale nel rigore, che ha il suo modo. È solo disegno: reazione, parata e posto restano quelli di prima.

Non ancora nel gioco: sulle finte il portiere sale a poco a poco; sul tiro va con un braccio solo, lungo e basso di lato.

## Mani del portiere nella v1.43

Su un tiro angolato parte il braccio del lato letto dal portiere. La spinta delle gambe porta il palmo verso il tiro alto o basso e il braccio opposto cerca appoggio. Sul tiro centrale alto il gesto sale sopra la calotta. Solo una traiettoria che permette una chiusura centrale controllabile porta entrambe le mani sullo stesso pallone. Dopo la presa la mano di aiuto si libera gradualmente, così il portiere può rilanciare.

Quando il portiere è già uscito incontro all’attaccante, si abbassa e apre entrambi i palmi sui due lati per coprire lo schizzo. Il gesto parte dalla posizione già raggiunta in vasca. La sagoma fisica, le mani del modello e il replay seguono lo stesso tentativo. Lo spruzzo nasce nel punto del contatto registrato.

## Corpo liscio (v2.36)
Ale, 28/12: «Così finalmente i movimenti (tutti) saranno fluidi». `grafica/corpo-liscio.js` (`CORPO_LISCIO`, `lisciaCorpo`) è l'ultimissimo passo sul modello, dopo le
pose, i movimenti dei video, la molla degli arti e le esultanze. Vale per tutti, portiere compreso, e anche a gioco fermo.
- **Regola**: un corpo ha una massa, quindi in un sessantesimo di secondo la velocità di un pezzo cambia solo di poco (`scatto`, diverso per bacino, schiena, testa,
  braccio, avambraccio, mano, coscia, gamba e piede; `bacinoMetri` per la posizione). Finché la posa chiede un cambio possibile il pezzo fa esattamente quello che chiede:
  nessun ritardo e nessuna differenza. Se la posa lo sposta di colpo, il pezzo continua con la velocità che aveva e recupera la distanza in circa un decimo di secondo,
  anche lì per gradi.
- Ogni pezzo si misura **nella vasca**, come lo vede chi guarda, non rispetto all'osso prima: un busto che si inclina non trascina le braccia. La direzione del pezzo e il
  giro su sé stesso (`giro`) hanno limiti separati.
- **Tre misure** (`gesto` passato da `pose.js`): 0 corpo libero; 1 gesto (passaggio, carica, presa, palla in arrivo, scivolata del portiere,
  braccio alzato a murare, marcatore che cambia lato); 2 esatto, quando mano e palla
  devono arrivare insieme (tuffo e parata alta, tiro e finta dalla metà del caricamento). Dopo un gesto si torna severi in `dopo` secondi a misura.
- Fuori dal regime esatto braccio e avambraccio non vanno più svelti di `massimo`: chi passava e ripartiva a nuoto muoveva il gomito a 17 m/s.
- La mano **vuota** (`vuota`: palla partita, nessuna in arrivo) ha un limite suo, più stretto: a rigore finito il polso girava di 30 gradi in un fotogramma. Dalla v2.74 non vale nel rigore, dove il polso si chiude di colpo come nel video. Con la palla
  in mano no: provato, la palla passava davanti alla faccia e il polso si piegava troppo.
- Chi si alza dal nuoto e prende la palla parte dalle braccia che si vedevano (`fisse` in `palla-video.js`). Non chi la aspetta per tirarla al volo: il braccio è già
  alzato e parte subito, se no la palla gli passa a 29 cm dal centro della testa invece di 39 (`npm run scivolo-fianco`).
- La palla in mano è disegnata dopo, sul palmo: segue la mano. `p.J`, `p.ballW` e la partita non cambiano.
- Chi si alza dal nuoto per prendere la palla muove le braccia insieme al corpo (`alzata` in `palla-video.js`), partendo dalle braccia che si vedevano (`fisse`); il
  braccio che il gioco alza a murare resta sempre quello del gioco.
- **Quanto**: salti forti al minuto per giocatore (`npm run sonda-fluido`), prima → dopo: testa 1,1 → 0,4; bacino 2,0 → 0,2; gomiti 3,7 → 0,5; ginocchia 0,8 → 0; mani
  1,4 → 0,2; piedi 0,2 → 0. Quelli leggeri che restano sono quasi tutti gesti veri con la palla. Costa 0,4 millesimi di secondo a fotogramma per 14 giocatori.
- Prove: `npm run corpo-liscio` (il passo da solo) e `npm run fluido` (soglie in partita, anche per i salti forti).
- Presa alta (`palla-video.js`): le braccia salgono insieme al corpo invece di aspettare che sia dritto, e il movimento parte dalle braccia che si vedevano; prima la mano
  arrivava alla palla a 25 m/s. Una palla al limite fra presa alta e raccolta non fa più smettere e ricominciare il movimento (margine 25 cm).
- Misura: `npm run sonda-fluido` guarda i punti nella vasca (prima rispetto al giocatore, e uno spostamento di tutta la figura non si vedeva); soglie in `npm run fluido`.

## Corpo possibile: giunture, mani fuori dal corpo, palla nel palmo (v2.86)
Ale, 31/12: «Prima sistema le ossa e le giunture, in modo che qualsiasi movimento sia eseguito naturalmente. Poi pensiamo alla tecnica»; «Devi sistemare anche questo: le
giunture oltre il limite e le mani nel corpo»; «la palla che a volte sta sul dorso della mano anziché sotto il palmo». Tre passi alla fine del disegno (`updateRig` in
`grafica/pose.js`), per tutti i movimenti, in partita e nei replay. Solo disegno: `p.J` e `p.ballW` non cambiano.
- **Ordine**: corpo liscio (v2.36) → `giunturePossibili` → `maniFuori` → palla disegnata dal palmo → `manoSullaPalla` → `ordinaOssa` (v2.85, sempre l'ultimo).
- **Giunture** (`grafica/giunture-possibili.js`, `GIUNTURE_POSSIBILI`): la mano gira sull'avambraccio al massimo 90° per parte e lo stinco sull'anca 70° (la guida dice
  90 e 50). Si gira solo l'osso in fondo (mano, stinco): gomito, ginocchio, polso e caviglia restano dove sono. A gomito o ginocchio quasi distesi il giro non si può
  leggere e non si corregge.
- **Coscia** (v2.89, `GIUNTURE_POSSIBILI.coscia`, stesso file): quanto la coscia può allontanarsi dal «dritta in giù» del bacino dipende da dove va (tabella
  `GIUNTURE.anca.verso` della guida: davanti 125°, di lato 65°, dietro e verso l'altra gamba 30°, in mezzo la via di mezzo). Fino al limite non si tocca niente; oltre,
  la coscia torna verso il basso restando nella sua direzione e si avvicina a limite + 15° senza toccarlo (`tendaSu`); ginocchio e piede la seguono. La correzione
  si ricorda sull'osso come le altre (240° al secondo) e si ferma prima di alzare ginocchio o piede sopra `pelo` (`cosciaSottoIlPelo`). Si fa prima del giro dello
  stinco, che così si misura sulla coscia già a posto. Il difetto più grosso era il centroboa seduto nel duello (dai video, dove le gambe sott'acqua si leggono
  male): coscia di lato fino a 119°. Numeri (ITA–HUN del computer, 120 s, 40687 pose, v2.88 → v2.89): pose con una giuntura oltre la guida di più di 20°: 661 →
  512; coscia di lato: 74 → 5 (fino a 69° → 21° oltre); coscia dietro: 8 → 1; stinco sull'anca: 156 → 60; centroboa seduto 16,0% → 9,8% delle pose; chi marca la
  palla 3,8% → 1,9%. `FERME.coscia` serve solo alle prove e alle foto.
- **Spalla** (v2.90, `GIUNTURE_POSSIBILI.spalla`, stesso file): il braccio gira su se stesso fino al limite della guida (`GIUNTURE.spalla.gira`, 100°), misurato come
  nella guida (gomito piegato fra 30 e 165°, braccio sotto i 110° dal basso; da 110 a 125 la correzione esce). Oltre il limite non si gira la mano: il gomito gira
  attorno alla linea spalla-polso e il braccio intero lo segue (spalla e polso restano dove sono, gomito, avambraccio e polso non cambiano angolo). Il posto del gomito
  si cerca a passi di 4° fino a 120 per parte: il primo dove la spalla torna entro limite + 15° (`tendaSu`) senza mandare il braccio più dietro le spalle o più
  attraverso il petto di com'era. Sceglie la parte più vicina e poi ci resta (`gomitoLato`). Senza scatti: la correzione cambia al massimo di 240° al secondo, più
  quanto la posa stessa gira la spalla in quel fotogramma (fino a 450° al secondo, `gomitoSegue`: senza tetto i salti forti dei gomiti salivano a 1,6 al minuto).
  Non per il braccio che tiene la palla (chi carica il tiro gira la spalla più della guida). Numeri (120 s, 40687 pose, v2.89 → v2.90): pose con una giuntura oltre la
  guida di più di 20°: 512 → 404; spalla 224 → 111 (circa 50 del braccio con la palla); chi nuota 77 → 28, centroboa seduto 28 → 3, marcatore di fianco 25 → 14.
  `FERME.spalla` serve solo alle prove e alle foto.
- **Mani fuori** (`grafica/mani-fuori.js`, `MANI_FUORI`): il corpo è fatto di pezzi pieni (busto, testa, spalla, omeri, cosce); se avambraccio, polso o dita di un braccio
  ci entrano di più di 1,2 cm, il polso esce dalla parte più vicina e il gomito lo segue (`portaPolso`), con la mano girata com'era.
- **Palla nel palmo** (`grafica/palla-nel-palmo.js`, `PALLA_NEL_PALMO`): con la palla tenuta in aria il palmo va sulla palla; se il braccio non ci arriva è la palla che
  resta nel palmo, ma andando verso il palmo non si avvicina alla faccia più di com'era (`viso`, 36 cm dal centro della testa). Sull'acqua la mano è libera, ma dove la posa la porta a toccare la palla la tocca con il palmo, da sopra o da dietro: mai con il dorso, mai attraverso.
- **Quello che non si tocca**: la mano che tiene la palla non viene girata né spostata fuori dal corpo, e il suo gomito non viene spostato (sta come nei video e come l'ha corretta Ale: sotto la palla,
  dita indietro); la spalla del braccio con la palla (chi carica il tiro la gira davvero oltre la guida; le altre dalla v2.90 sì); le esultanze registrate (restano come nel filmato, `tiro-registrato`); la palla mentre un
  gesto la raccoglie dall'acqua, con due mani, nella chiusura del portiere e nel rigore.
- **Niente scatti** (regola di Ale): il limite non è uno spigolo: la giuntura comincia a frenare 15° prima (`morbido`) e si avvicina al limite senza fermarsi di colpo.
  Ogni passo ricorda sull'osso quanto ha corretto (la correzione, non l'angolo: dove il limite non conta torna a zero qualunque cosa faccia la posa), e la correzione ha
  una velocità sua che parte da ferma, cresce e frena prima di arrivare (`segue`, `versoPiano`): al massimo la mano 720° al secondo e lo stinco 240°, il polso 2 m al
  secondo fuori dal corpo e 0,9 verso la palla; gratis solo quanto serve per tenere fermo il disegno mentre la posa va oltre il limite. Tra due angoli possibili si
  passa dal mezzo, mai dall'esatto contrario. Un limite senza memoria, quando la posa passa dall'esatto contrario, girava la mano di mezzo giro in un fotogramma; un
  limite a spigolo fermava in un fotogramma lo stinco di chi scivola all'indietro; ricordando l'angolo, lo stinco del centroboa seduto restava dall'altra parte per
  quasi un secondo.
- **Gambe sott'acqua** (regola di Ale): girando lo stinco il piede fa un arco attorno alla coscia; la correzione dell'anca si ferma dove l'arco porterebbe il piede a
  meno di 15 cm dal pelo dell'acqua (`pelo`), o più su di dov'è se è già più su (`sottoIlPelo`).
- **Correzione dichiarata**: ogni limite scrive sull'osso di quanti gradi lo ha girato (`correzione()`); le prove «il corpo è quello del video» tolgono quei gradi dal
  confronto e vogliono che siano pochi (`palla-video`: meno di 25; `docs/decisioni-superate/v286-corpo-possibile.md`).
- Numeri (ITA–HUN del computer, 120 s, v2.85 → v2.86): giunture oltre il limite di più di 20°: 6,5% → 2,1% delle pose (avambraccio 5,6 → 0,6; anca 1,3 → 0,4; spalla
  0,8 → 0,8); braccia dentro il proprio corpo oltre 2 cm: 0,94% → 0,21%; palla in aria fuori dal palmo: 6,0% → 1,9% dei fotogrammi con la palla in mano (dorso 1,2 →
  0,1); sull'acqua toccata dal dorso o attraversata: 8,5% → 2,9%; salti forti dei gomiti 0,5 → 0,8 per giocatore al minuto (limite di `fluido` 1,5).
- Resta da fare nel movimento (tecnica): la bracciata con il braccio disteso (fatta nella v2.87, qui sotto); il gomito del braccio che passa la palla partendo a nuoto (fatto nella v2.88, più sotto; avambraccio girato fino a 175°: la mano è
  giusta, è il gomito a essere dalla parte sbagliata); caviglia (7,9% delle pose oltre la guida, quasi mai gravi) e anca aperta nel duello al centro (fatta nella v2.89: la coscia, qui sopra); la spalla girata oltre il limite (fatta nella v2.90 per le braccia senza palla; resta il braccio che tiene la palla, 36 pose gravi: è tecnica, da guardare con Ale); il film prepartita.
- Prova: `npm run corpo-possibile` (60 s con i passi e 40 s senza: giunture, braccia dentro, palla e palmo, scatti, piedi sott'acqua; a passi spenti il difetto deve tornare). Sonde:
  `npm run sonda-giunture`, `npm run sonda-mani-dentro`, `npm run sonda-palla-mano`.

## Bracciata a stile libero e palla presa nuotando (v2.87)
Ale, 31/12: «uno che nuota a stile libero la mano la distende. Mica nuota così»; «La mano entra dentro la spalla»; sul passaggio di chi nuota con la palla: «o la prende
con la sinistra e poi la passa alla destra, oppure ruota il corpo verso la palla»; «La mano va sopra la palla e non sotto». Solo disegno: `p.phase`, `p.J` e `p.ballW` sono del gioco.
- **Bracciata** (`CRAWL` e `crawl()` in `grafica/bracciata-vista.js`, [riferimento](../riferimenti/bracciata.md)): la strada della mano è scritta punto per punto lungo il
  giro, dal video di Ale di chi nuota a testa alta. La mano entra davanti alla spalla, il braccio si distende sott'acqua e aspetta; prende l'acqua con il gomito più alto
  della mano; passa sotto il petto a gomito piegato; spinge fino al fianco ed esce; il gomito sale per primo e la mano torna avanti bassa. Con la palla e dalla parte
  interna di una curva la bracciata si accorcia attorno a `centro`; quella esterna non si allunga più oltre il braccio.
- **Molla delle braccia di chi nuota** (`ARTI_LISCI.nuoto` 70 in `grafica/arti-lisci.js`): a ritmo pieno il ritardo della molla da 24 accorciava la bracciata; le altre
  braccia libere restano a 24. Il gomito segue quello della bracciata (`GOMITO_NUOTO.segue`).
- **Chi sta per ricevere** (`MANO_ATTORNO`): anche la sua mano gira attorno alla spalla passando di fuori; i tempi restano quelli del volo.
- **Palla presa nuotando** (`PESCA_PETTO` in `grafica/pose.js`; vale per ogni gesto che parte nuotando con la palla sull'acqua davanti alla testa, non per la palla
  ricevuta bassa, la girata e la palla già in mano sopra l'acqua): la palla resta davanti al petto disegnato com'era nel fotogramma prima del gesto e gira solo quanto
  gira il petto (`versoPetto`: la linea delle spalle vista da sopra). La palla fa la sua strada a ora fissa: in acqua fino a `alza` (0,44 della pesca: più tardi
  dovrebbe salire a più di 20 cm a fotogramma), poi su fino al posto che la posa le dà accanto alla spalla che tira, passando di fuori (prima di lato e poi indietro,
  così non passa dalla testa). All'ultimo passo, sulle ossa già mosse, il polso della mano che tira insegue il posto della palla con una molla smorzata (`molla`,
  `spinta`, `passo`), contando la strada come giro attorno alla spalla: dal fianco gira di fuori come nel recupero della bracciata e, finché gira, sta più alto
  (`arco`), così scende sulla palla da sopra, palmo in giù e dita in avanti. Parte dal braccio disegnato nel fotogramma prima, con la sua velocità. Il lato del gomito
  si porta da un fotogramma all'altro e tende in su e di fuori (`polo`, `gira`). La palla disegnata passa dalla sua strada al palmo quando la mano l'ha raggiunta
  (`presa`, `presaSotto`, `passa`); mentre sale il palmo gira in dentro. Solo a fine pesca il braccio torna quello della posa, osso per osso (`braccioConPolo`). Il
  verso della mano si decide lì e non si lascia al braccio che gira. `PESCA_PETTO.spenta` serve solo alla prova.
- Numeri (ITA–HUN del computer, 120 s, v2.86 → v2.87). Bracciata: gomito piegato a braccio disteso 42,9° → 20,9°; mano già sott'acqua quando è distesa 51,7% → 98,9%;
  strada della mano da davanti al fianco 0,80 → 0,88 m; a metà trazione 0,29 → 0,42 m sotto la spalla; pose di chi riceve con il polso a meno di 20 cm dalla propria
  spalla 5 → 0 su 2030. Palla presa nuotando (27 volte): dalla parte opposta al braccio che la prende fino a 70° → 22° dal davanti del petto; gli scivola davanti fino a
  0,15 → 0,02 m a fotogramma; fra testa e palla almeno 0,04 → 0,20 m; fra polso e altra spalla almeno 0,08 → 0,30 m; con la mano sulla palla in acqua il polso sta
  almeno 0,09 m sopra il suo centro (prima le passava sotto); la mano è sulla palla prima che salga 14 volte su 27, nelle altre la raggiunge mentre sale (fuori
  dall'acqua il polso non è mai a più di 0,26 m dal centro della palla; in mano 0,14). Salti forti al minuto per giocatore (`strumenti/sonda-fluido.mjs`): gomiti
  1,2 → 1,1, mani 0,2 → 0,3. Palla disegnata (`npm run naturalezza`): al massimo 18,0 → 17,4 cm a fotogramma nel tiro e 25,6 → 19,8 nel passaggio.
- Resta da fare: la mano sulla palla prima che salga anche nei gesti di due decimi con la mano al fianco (serve il gesto ridisegnato con il suo tempo vero); il caricamento del passaggio di chi si sta ancora alzando dalla nuotata (fatto nella v2.88, qui sotto; il corpo è ancora inclinato e il braccio è disegnato come da dritti: la palla
  finisce sopra la schiena; Ale: «Non credo che sia tanto naturale questo movimento»); la palla già in mano sopra l'acqua quando parte il gesto; il busto di chi nuota,
  più inclinato del vero (fatto nella v2.92, qui sotto).
- Prova: `npm run bracciata` (120 s: bracciata, chi riceve, palla presa nuotando; poi la stessa partita con la regola spenta, e il difetto deve tornare).
- **Il corpo di chi nuota, più piatto** (v2.92; sì di Ale, 1/1, su una foto prima/dopo). Nel video di Ale di chi nuota a testa alta il busto è a 20-25° sull'acqua
  e i piedi battono appena sotto il pelo; nel gioco la linea bacino-collo era a 42° con il bacino a 32 cm e i piedi a 65 cm. Ora `INCLINA_NUOTO` vale 0,12 (era
  0,42, scelta della v0.23): linea bacino-collo a 25°, bacino a 22 cm, piedi a 30 cm. La regola vale in proporzione per ogni corpo disteso (chi marca disteso, gli
  scivolamenti, il duello), quindi si è misurato ogni movimento: in 120 s (81.402 pose) nessun piede e nessun ginocchio sopra il pelo, nessuno a meno di 5 cm, uno solo
  a meno di 10 (prima nessuno). La testa scende di 4 cm: la bocca sta a 5 cm dal pelo (prima 9). `npm run bracciata` tiene ferme le tre misure: linea fra 20 e 30°,
  testa fuori, piedi e ginocchia sotto di almeno 8 cm.

## Chi si alza dalla nuotata e passa (v2.88)
Ale, 31/12, sui fotogrammi del caricamento del passaggio di chi nuotava con la palla: «Non credo che sia tanto naturale questo movimento»; «Anche questa non ha senso».
Misurato sulla v2.87: mentre alzava la palla e la caricava il gomito finiva dietro la spalla e sopra la mano, la mano era girata per conto suo (palmo in dentro, dita
in avanti) e la palla passava fra mano e testa, sopra la schiena: avambraccio girato oltre 110° in 29 passaggi su 30. Solo disegno (`BRACCIO_PASSA` in
`grafica/pose.js`): `p.phase`, `p.J`, `p.ballW` e i tempi del passaggio sono del gioco. Vale per chi passa partendo a nuoto con la palla in acqua (`PESCA_PETTO`),
dall'allungo fino a poco dopo il rilascio; non per il tiro e non per chi ha la palla già in mano sopra l'acqua.
- **Gomito sotto la linea spalla-mano**, come Ale l'ha corretto per la palla tenuta in alto: dal lato alto del recupero scende di lato e sotto (`sotto`) nella prima
  parte della salita della palla (`entra`) e passa avanti a guidare il lancio solo negli ultimi `lancio` secondi (`guida`). Il lato del gomito si porta da un
  fotogramma all'altro con una molla (`gira`, `giraPasso`): un lato fisso girava di colpo quando il braccio gli era in linea.
- **Polso davanti al busto disegnato** (`polsoDavanti`, `dietroMano`, `morbido`): la posa porta la mano dietro la testa come da dritti, ma chi si alza dalla nuotata
  ha il busto ancora inclinato in avanti e la spalla dovrebbe girare in fuori fino a 150° (una persona arriva a 100): la palla sale accanto alla testa.
- **La mano la decide il braccio** (`manoDalBraccio`): dita lungo l'avambraccio, palmo dal lato naturale del gomito girato al massimo di `palmo` verso la palla (in
  giù finché l'avambraccio è disteso in avanti, verso il compagno quando è dritto in su); polso indietro fino a `dietro` (54°) a palla alta, cioè la mano sotto la
  palla, e chiuso in avanti (`chiude`) negli ultimi `scatta` secondi.
- **La mano tiene la palla mentre sale** (`segue`, `segueDa`, `seguePiena`): la palla sale per la sua strada a ora fissa e il polso la segue come una molla, quindi
  in ritardo; finché la palla non è passata al palmo la mano si gira per tenerla nel palmo, ma solo dentro quello che una mano può fare (`manoPossibile`: prima il
  polso avanti e indietro, poi l'avambraccio entro `giroMax`, poi il polso di lato entro `lato`; in quest'ordine, perché con le dita girate all'indietro il palmo
  visto dall'avambraccio sembra dalla parte opposta e la mano si ribaltava per un fotogramma). La palla di chi passa finisce di salire a `alzata` (1,2 della pesca
  invece di 1): deve arrivare a una mano tenuta più di lato e in meno tempo frenava di colpo.
- **Dopo il rilascio** (`braccioPassa`, `lascia`): il braccio torna a quello della posa girando il gomito attorno alla linea spalla-polso, con il polso fermo; mai
  mescolando osso per osso due braccia piegate in modo diverso (`braccioConPolo` a peso pieno).
- Numeri (ITA–HUN del computer, 120 s, 30 passaggi dal nuoto, 1096 pose del braccio della palla; v2.87 → v2.88): avambraccio girato oltre 110° nel 17,1% → 1,2%
  delle pose, in 29 → 1 passaggi; una giuntura di quel braccio oltre il limite di più di 20° nel 19,4% → 1,4%; spalla girata in fuori oltre 105° in 58 → 8 pose;
  polso verso il dorso oltre 75° in 22 → 0 pose. Tutte le pose del passaggio di chi si alza dalla nuotata (`sonda-giunture`, 591): una giuntura oltre la guida nell'82,1% → 71,2%, di più di 20° nel 21,8% → 5,4%. Fuori dall'acqua il polso è al massimo a 0,26 → 0,16 m dal centro della palla; fra testa e palla almeno 0,20 → 0,28 m. Salti
  forti al minuto per giocatore: gomiti 1,1 → 0,8, mani 0,3 → 0,1. Palla disegnata nel passaggio (`npm run naturalezza`): al massimo 19,8 → 20,1 cm a
  fotogramma, cambio brusco di velocità 10,3 → 12,2 cm (limiti 27 e 17).
- Scartati, e perché: il gomito fermo alto davanti alla spalla come perno (il braccio restava sopra la linea spalla-mano, contro la correzione di Ale); legare il
  polso all'indietro all'altezza dell'avambraccio (45° in un fotogramma); la mano che segue la palla solo piegando il polso (non basta) o senza limiti (avambraccio
  girato oltre il possibile nel 5% delle pose); fare salire la palla più tardi (non cambia niente: la alza il polso della posa).
- Resta da fare: chi al via del gesto ha la palla già in mano sopra l'acqua (3 passaggi su 30: uno è quello rimasto con l'avambraccio girato); la mano sulla palla
  prima che salga (14 volte su 27: serve il tempo vero del gesto, che è del gioco); lo stesso per il tiro partendo a nuoto; il braccio di chi tiene la palla da fermo.
- Prova: `npm run passa-nuoto` (120 s; poi la stessa partita con `BRACCIO_PASSA.spento`, e il difetto deve tornare).

## Ossa vere e pelle attaccata (v2.85)
Ale, 31/12, su tre foto del gioco: «è come se i corpi per te fossero dei palloncini riempiti d'aria che se si arrotolano si restringono… Una spalla invece è attaccata al
resto del corpo»; «il gomito non si piega in quel modo e non si assottiglia»; «Sembra uno straccio strizzato»; «fallo per tutte le ossa, così evitiamo che tutte le parti del
corpo si muovano in modo innaturale e che il corpo si deformi»; «La mano entra dentro la spalla». Due pezzi, tutti e due solo disegno.
- **Pelle** (`grafica/pelle-atleta.js`, `PELLE`): il giro di un osso su sé stesso non lo prende tutto la pelle nel punto in cui l'osso si attacca (lì si strizzava), ma si
  distribuisce lungo l'osso: niente all'attaccatura, tutto in fondo. Vale per braccio, avambraccio (che porta anche il giro del polso), coscia e gamba, e per la stoffa
  dell'accappatoio del prepartita. La scheda grafica e `pellePunto` fanno lo stesso conto.
- **Pelle sicura su ogni scheda grafica** (v2.91; Ale, 1/1, dal tablet: i corpi erano triangoli sparsi, sull'iPhone no; `PELLE_SCHEDA`, `grafica/pelle-prova.js`). Tre
  regole. Il programma della pelle è scritto nel modo più semplice: nessun ciclo e nessun elenco (tavole scritte nel programma, elenchi locali, voci di un vettore prese
  con un indice variabile), le tavole stanno in una trama letta con `texelFetch` come le matrici delle ossa (`tramaPelle`), i quattro pesi sono scritti uno per uno. I passi
  di three restano al loro posto: la pelle sostituisce il loro risultato solo se è un numero ed è entro `PELLE.lontano` (0,30; in partita arriva a 0,15) dal punto portato
  dalle ossa da sole. All'avvio, con il primo corpo e prima di disegnarlo, `provaPelle` mette il corpo in due pose, fa fare il conto alla scheda con il programma vero e
  lo confronta con `pellePunto`: oltre 2 mm, o se la lettura non riesce, `PELLE_SCHEDA.semplice` e tutti i corpi e gli accappatoi nascono con il passo di three. L'esito
  è la riga «corpi» in Opzioni → Prova del tocco e `window.__pallanuoto.pelle`. Per le prove: `?pelle=semplice` e `?pelle=guasta` (la scheda sbaglia apposta).
  Chi cambia il programma della pelle non rimette cicli o elenchi e fa girare `npm run pelle-sicura`.
- **Ossa** (`grafica/ossa-vere.js`, `OSSA_VERE`, `ordinaOssa`): è l'ultimo passo sul modello, dopo il corpo liscio (v2.36), per tutti, in partita, nei replay e nel
  prepartita. **Non sposta niente**: spalla, gomito, polso, anca, ginocchio e caviglia restano dove li mette il gesto, e mano, piede, testa e busto restano girati come li
  mette il gesto. Guarda solo quanto omero, avambraccio, coscia e stinco sono girati su sé stessi.
- **Una posa che una persona fa esce identica a come entra.** Un osso si tocca solo se è girato più di quanto può una persona, con un margine: omero 115° per parte
  attorno a dove sta di solito (a braccio aperto 20° in fuori, lungo il fianco 15° in dentro, sopra la testa 85° in fuori), coscia 75°, stinco 55° sul ginocchio,
  avambraccio da 70° da una parte a 170° dall'altra. Dentro questi limiti stanno tutti i movimenti copiati dai video di Ale, che non cambiano.
- **Oltre il limite** l'osso sopra (omero, coscia) si ferma lì e quello che avanza passa all'osso sotto (avambraccio, stinco), fino al suo limite; quello che avanza
  ancora resta a polso e caviglia, com'è nella posa.
- **Niente ribaltamenti**: solo quando la posa chiede quasi l'esatto contrario (a meno di 30°) l'osso torna verso il mezzo, così non salta da un limite all'altro; e su sé
  stesso non gira più in fretta di mezzo giro in un decimo di secondo (`giri`), quindi un ribaltamento della posa in un fotogramma diventa un movimento.
- **Quello che questo passo non fa**: non rimette nei limiti le giunture (spalla, anca, polso, caviglia, schiena, collo) e non toglie una mano dal corpo. Dalla v2.86
  avambraccio, anca e mani dentro il corpo li correggono i tre passi della sezione qui sopra; il resto si corregge nel movimento che lo produce (`docs/riferimenti/giunture.md`). Una prima stesura lo faceva in un passo unico alla fine:
  spostava gomiti, mani e bacino e cambiava anche i movimenti copiati dai video (`docs/decisioni-superate/v285-ossa-vere.md`).
- Numeri (ITA–HUN del computer, 40 s, prima → dopo): spalla con meno dell'80% della carne attorno all'osso 46% → 0% delle pose, ginocchio 12% → 0,1%, gomito 32% → 9%;
  osso che si ribalta in un fotogramma, per giocatore al minuto: avambraccio 2 → 0, braccio 0,6 → 0, gamba 0,12 → 0; coscia girata fino a 172° → 75°, stinco fino a
  180° → 61°; il passo sposta le giunture di 0,00 mm e tocca l'11% delle braccia e lo 0,2% delle gambe.
- Limite che resta: gomiti e ginocchia molto piegati sono a spigolo, perché il modello lì ha tre anelli di punti; aggiungerne supera i 150.000 triangoli di iPhone.
- Prove: `npm run ossa-vere` (lo scheletro vero in pose note, senza browser) e `npm run ossa-partita` (40 s di partita: niente si sposta, giri, ribaltamenti, pelle letta
  dalla scheda grafica). Sonde: `npm run sonda-giunture`, `npm run sonda-pelle`. Una tecnica sbagliata (la bracciata corta) non la corregge questo passo.

## Il rigore come nei video e la palla che parte dritta (v2.74)

Richiesta di Ale, con due video di rigori: chi tira «dovrebbe stare in diagonale con il braccio disteso in acqua, pronto per raccogliere la sfera. La spalla del braccio che non tira deve essere di fronte alla porta. Quando l'arbitro fischia il giocatore si alza fino al costume caricando di gambe e fa ruotare il busto e le spalle chiudendo il movimento di tiro». Tutto il corpo è ricopiato fotogramma per fotogramma (`grafica/rigore-vista.js`: `CORPO`, `BRACCIO`, `LIBERA`, `POLSO` e gambe, con i tempi in secondi dallo stacco). Solo disegno: il lancio resta quello del gioco.

- **Attesa**: di lato, spalla libera verso la porta (circa 80°), braccio che tira disteso indietro in acqua, l'altro avanti sul pelo dell'acqua, gambe a bicicletta. La mano sta **sopra** la palla e la preme un po' sott'acqua, senza entrarci.
- **Salita** (0,82 s): le gambe spingono e il corpo esce fino al costume; per metà salita la mano resta sulla palla a braccio teso, poi la tira fuori tenendola dall'alto e la porta dietro la testa.
- **Stacco e chiusura**: le spalle girano di circa 130° e chiudono oltre la porta, con la spalla che tira davanti; tutto il corpo si butta in avanti e le gambe restano dietro; appena lasciata la palla il **polso si chiude** (80°) e la mano cade. È l'eccezione alla regola «dopo il tiro il corpo va solo in avanti» della v1.49, che resta per tutti gli altri tiri.
- Il **mancino** fa lo stesso gesto allo specchio. Chi para legge il corpo prima che la palla esca dall'acqua: spalle più o meno girate = lato, palla più premuta = tiro alto, più a galla = tiro basso.
- Il gomito non passa mai per posizioni che un braccio non può prendere (`gomitoGuida` con `indietro`).

**La palla che lascia la mano**, in ogni tiro e passaggio (Ale: «è come se colpisse uno scalino per poi proseguire»): la mano disegnata e il punto da cui parte la fisica distano 20-50 cm, e il disegno recuperava la differenza in 0,08 s. Ora la palla parte dalla mano e si unisce alla strada vera a poco a poco, prima della porta, del compagno, del portiere o di chi la può toccare (`grafica/uscita-palla.js`, `USCITA_PALLA`). Piega massima fra due fotogrammi: da 5-19° a 1°. Prove: `npm run rigore-video`, `npm run rigore`.
