# I giocatori a bordo vasca e in primo piano

## Altezza e corporatura

Prioteasa, Oanta e Vancsik indossano il costume nella stessa posa e sullo stesso piano. La prova applica i profili della rosa romena ai modelli del prepartita. In ordine da sinistra a destra, le altezze registrate sono 183, 193 e 202 cm e i pesi sono 76, 105 e 126 kg. A questa distanza si possono confrontare la larghezza della vita, la massa di braccia e cosce e il rilievo dei pettorali. [Tre atleti a bordo](fisici-a-bordo.webp)

Nella prima versione il torace di Prioteasa perdeva volume sia sulla larghezza sia sullo spessore. Sulla sezione della cassa toracica misurata a 1,24 m nel modello di riposo, la larghezza di Prioteasa passa dal 73% al 95% di quella del modello atletico di base alla stessa statura. Per Oanta passa dal 118% al 108% e per Vancsik dal 134% al 115%. La prova legge i vertici disegnati per tutti i venti convocabili della Romania e controlla anche lo spessore del torace e della vita. La tavola di Prioteasa conserva lo stesso incarnato della prima ripresa, così cambiano soltanto le proporzioni del corpo. [Prioteasa prima e dopo](ala-prima-dopo.webp)

## Occhi e sopracciglia sul telefono

La telecamera è quella della presentazione di Italia–Ungheria a 32,5 secondi, su Chromium con comandi touch a 844 × 390. Il gioco disegna 1266 × 585 pixel. Fra i centri delle due iridi intercorrono 11,8 pixel sullo schermo. [Fotogramma di gioco](presentazione-telefono.webp)

Su questo volto il confronto fissa posa, camera, luce e carnagione. Si prova un solo pigmento alla volta sullo stesso atleta. Per misurare la differenza, si contano i pixel dello schermo nei quali almeno un canale RGB cambia di almeno 12 livelli su 255. L’ingrandimento dei materiali permette di ispezionare separatamente il disegno di peli, iride e pupilla. [Prima e dopo alla scala di gioco](colori-prima-dopo.webp) · [Dettaglio del materiale](dettaglio-materiale.webp)

| Cambio di pigmento | Pixel distinti nella v2.34 | Pixel distinti nella v2.35 | Scarto massimo prima e dopo |
| --- | ---: | ---: | --- |
| Iridi marroni e verdi | 16 | 28 | 32 → 76 |
| Iridi marroni e azzurre | 26 | 28 | 56 → 122 |
| Sopracciglia nere e castane | 15 | 34 | 19 → 46 |
| Sopracciglia nere e bionde | 34 | 50 | 65 → 111 |

## Carnagione, barba, peluria e capelli

I sei campioni di carnagione e i sei tagli di barba sono applicati allo stesso volto per mettere in evidenza i tratti del materiale. I ritratti con nome usano i profili dei giocatori della rosa. Le schede di Prioteasa, Oanta e Vancsik documentano capelli, taglio e barba. Per tutti e tre il gioco assegna l’incarnato. La banca dati distingue i tagli osservati da quelli assegnati dal gioco. [Carnagioni e giocatori della Romania](carnagioni-e-rose.webp) · [Sei tagli di barba di tre quarti](barbe-tre-quarti.webp)

Nel confronto dell’incarnato, la geometria dei tre giocatori è già quella corretta. Si congelano camera, posa, illuminazione e riflessi. All’aperto si legge il valore mediano in ciascuno di nove riquadri da 5 × 5 pixel sul fotogramma a 844 × 390. Sul braccio in ombra di Oanta i valori sRGB passano da (139, 139, 138) a (141, 120, 112). Sul petto di Prioteasa passano da (216, 206, 199) a (218, 194, 180). [Incarnati prima e dopo](incarnato-a-bordo.webp) · [Gli stessi atleti alla Scandone](incarnato-scandone.webp)

Nel confronto della peluria cambia soltanto la distribuzione sul medesimo corpo. Petto, linea addominale e arti si possono osservare separatamente sul giocatore in costume. La prova dei capelli segue la radice delle ciocche dietro il paraorecchio con la testa di profilo e di tre quarti. [Peluria in costume](peluria-in-costume.webp) · [Capelli sotto la calottina](ciocche-sotto-calottina.webp)

## Riprodurre le prove

`node strumenti/confronto-volti.mjs <checkout> <cartella>` cattura la presentazione. L’opzione `--riferimento=<misure.json>` blocca la carnagione per il confronto con la versione precedente. Le opzioni `--pelle-barba` e `--fisici` riprendono i provini in costume e i volti della Romania. Con `--fisici --piscina=scandone` la stessa ripresa usa le luci della piscina di Napoli.

`node tests/calotta-pregara.mjs` controlla dove arrivano i pigmenti e segue la geometria in 36 espressioni e transizioni del volto. `node tests/pregara-bordo.mjs` controlla la presa, l’appoggio dei piedi, il tuffo e la distanza dalle corsie agli estremi di statura. `npm run leggende` confronta 1.059 schede fra club, nazionali e squadre storiche.

Con `npm run tiro-caricato` si seguono il polso, la testa e il centro della palla durante la carica e il rilascio. Una prova aggiuntiva ripete il tocco e il tiro tenuto su entrambi i lati a 171 e 205 cm. Nel tocco il polso arretra dietro la testa di 52 e 57 cm a 171 cm, di 56 e 62 cm a 205 cm. La palla resta entro 14 cm dal polso fino al rilascio.

Nel test di gioco `npm run qualita-telefono -- --no-build`, la scena sceglie il dettaglio di ogni chioma prima di calcolare lo spazio disponibile per pubblico e panchina. In Alta, su telefono simulato, la vista TV disegna 149.381 triangoli in 59 chiamate con tutti i 14 giocatori impostati sui capelli lunghi. Il primo piano conserva le ciocche complete, 872 triangoli aggiuntivi per una testa. Nelle riprese intermedie se ne usano 144.
