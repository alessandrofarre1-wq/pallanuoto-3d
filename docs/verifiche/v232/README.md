# Come si distinguono i giocatori

Il gioco usa un solo modello articolato. Mandibola, zigomi e naso hanno forme individuali. Sulle sopracciglia variano pigmento, densità e arco. Le iridi possono essere marroni, nocciola, verdi, azzurre o grigie.

La mappa delle sopracciglia viene dalla texture incorporata nel modello HD. Per rigenerarla dagli stessi dati si esegue `python strumenti/prepara-sopracciglia.py` con NumPy, Pillow e SciPy.

Il centroboa tende ad avere un tronco più pieno in profondità e un girovita più vicino alla larghezza del torace. Un esterno può avere una silhouette più affusolata. Il ruolo abituale e le misure disponibili orientano la corporatura, con variazioni da persona a persona. Volume e definizione muscolare sono separati, così due uomini dello stesso ruolo e peso possono avere rilievi diversi.

Queste misure in centimetri vengono dalla superficie del modello, tenendo fermi statura, spalle e posa. Le colonne mostrano come varia soltanto la compattezza del tronco. Le misure sono larghezze e profondità, espresse sul modello di gioco.

| Misura | Più affusolato | Intermedio | Più compatto |
| --- | ---: | ---: | ---: |
| Vita, larghezza frontale | 23,2 | 29,3 | 35,3 |
| Vita, profondità di profilo | 17,4 | 21,0 | 24,5 |
| Fianchi, larghezza frontale | 29,5 | 33,5 | 37,4 |
| Costole, larghezza frontale | 32,1 | 37,5 | 42,9 |

### Confronto in partita

Nella stessa posa emersa di Rari Nantes Cagliari, la larghezza mediana del tronco lungo 21 righe all’altezza della vita misura 70 pixel per la boa Roberto Angius, 56 per Andrea Diana e 66 per Andrea Mattesini. Nella visuale TV completa su uno schermo da 844 × 390 la testa di un giocatore occupa circa 3–6 pixel. Il busto e la sagoma restano indizi durante il gioco. Per confrontare i volti e vedere il colore degli occhi servono i primi piani.

Sullo stesso fotogramma TV, prima e dopo, il gioco disegna 148.013 triangoli in 59 chiamate. Nella ripresa d’attacco con la regia dinamica ne disegna 148.311 in 56 chiamate. Una partita simulata con lo stesso seme produce statistiche identiche nelle due versioni.

[Volti, colori e inquadrature di gioco](identita.webp) · [Centroboa ed esterni in vasca e sul bordo](fisici.webp)

Il database delle nazionali comprende 482 schede. L’altezza è disponibile in 306, il peso in 93 e i dati d’aspetto in 58. Le fonti documentate per ogni atleta restano nella sua scheda. Per gli altri dettagli il gioco crea una fisionomia stabile. I volti generati sono interpretazioni grafiche dei giocatori.

La prova sulle rose percorre 1.059 schede fra nazionali, Serie A1, Champions League e Leggende. Verifica che ogni squadra abbia forme individuali distinte, che le 161 ricorrenze dello stesso id abbiano lo stesso profilo e che la stessa persona conservi i tratti tra una stagione e l’altra quando le due schede sono collegate. Per la carriera verifica anche la lettura del profilo precedente.

### Continuità del modello

In Italia–Ungheria Francesco Condemi conserva volto, iride e sopracciglia quando lascia la panchina ed entra in acqua. La prova verifica i valori effettivi dei due materiali durante la sostituzione. Per disegnare la panchina servono 29 chiamate e 143.202 triangoli nel fotogramma verificato. Durante la presentazione con gli accappatoi si arriva a 48 chiamate e 146.923 triangoli.

La prova WebGL percorre gli 8.021 vertici e gli 8.365 triangoli del modello in 16 combinazioni estreme di volto e spalle, con 36 espressioni e passaggi tra espressioni. Il confronto con la stessa posa di partenza rileva zero nuovi triangoli rovesciati o collassati. I punti di occhi, mani, calotta e paraorecchi restano al loro posto. Il sottogola accompagna la mandibola con un’escursione massima di 2,81 mm.

Per la corporatura si incrociano 16 combinazioni estreme di tronco e spalle con tre masse di partenza. In tutte le 48 combinazioni ogni triangolo conserva il verso e almeno il 23% dell’area di riferimento del tronco verificato.

### Gomito e avambraccio

Nella posa seduta la superficie del braccio si stringeva quando il giocatore girava il palmo. Per misurarlo, la prova taglia la pelle del modello all’altezza del gomito, segue gli stessi punti durante la piega e confronta l’area racchiusa con quella a braccio disteso. A sinistra si conservava l’11,6% dell’area, a destra il 12,0%. Con il raccordo e la rotazione distribuita in panchina si conservano rispettivamente l’89,0% e il 90,3%.

La stessa verifica sul corpo articolato comprende quattro pose su entrambi i lati. Nella posa a braccio sollevato la sezione passa dal 45% al 74% a destra e dal 50% al 79% a sinistra. Nelle sei pose della panchina i 90 gruppi di punti che formano le cuciture dei gomiti rimangono uniti. Il battimani conserva il contatto fra i palmi. [Gomiti in panchina, prima e dopo](gomiti-panchina.webp).

Nel fotogramma subito dopo il culmine di un tiro di Rari Nantes Cagliari–Canottieri Napoli, il gomito di lancio conserva l’88,3% della sezione iniziale, rispetto al 75,1% della versione precedente. A due centimetri dal gomito, verso l’avambraccio, si passa dall’80,1% al 93,9%. Polso e mano coincidono punto per punto nello stesso fotogramma. [Confronto del tiro](gomito-tiro.webp).

Vista di fronte, la piega restituiva anche un riflesso bianco accanto a una linea scura. La luce ora segue la superficie interna del gomito quando si piega. Nel dettaglio frontale la luminanza al 95° percentile del riflesso scende da 235 a 192 su 255. Lo stesso controllo sulla spalla misura 242 in entrambe le immagini. [Luce sulla piega interna](gomito-frontale.webp).
