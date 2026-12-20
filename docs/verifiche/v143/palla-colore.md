# Il pallone sullo schermo del telefono

Il pallone riprende il Mikasa WP550C della foto di Ale. Il fondo è giallo caldo, con bande blu marine, inserti fucsia, un disco rosa con la valvola e uno blu sul lato opposto. Il diametro in gioco è 22,12 cm. [Primi piani e confronto in partita](palla-colore.jpg)

## Le proporzioni nel replay del gol

La seconda tavola conserva due fotogrammi interi, senza ingrandimenti, della ripresa LINEA DI TIRO dopo il rigore segnato da Bruni contro l’Ungheria. Il gioco ha registrato il tiro durante l’esecuzione con i comandi touch e lo sta riproducendo con la propria camera. A 0,08 s dal distacco, la mano e la calotta sono vicine al pallone nell’immagine. Il diametro proiettato è 29,7 pixel CSS su viewport 720 × 354. Il punto di presa della mano dista 10,7 cm dal centro della sfera, di raggio 11,06 cm. La seconda immagine è 0,18 s dopo il distacco. Verso la linea di porta lo stesso pallone occupa 13,7 pixel CSS. [Palla, mano e calotta nel replay di Bruni](palla-colore-replay.jpg)

### Misure dei giocatori in posa

| Misura sul modello animato | Bruni | Carnesecchi |
| --- | ---: | ---: |
| Diametro della palla, uguale sui tre assi | 22,12 cm | 22,12 cm |
| Larghezza della testa con stoffa e protezioni alle orecchie | 29,07 cm | 28,80 cm |
| Larghezza della testa con stoffa, escluse le protezioni | 24,53 cm | 24,30 cm |
| Dal polso alla punta del medio, lungo le articolazioni | 19,57 cm | 19,38 cm |

Nella misura della testa si usano i vertici animati con peso dominante sull’osso della testa. Il secondo valore esclude i 111 vertici delle protezioni laterali e include i 3.691 restanti. Il medio è misurato dal polso alla nocca e lungo le falangi fino al vertice terminale della pelle. Per Bruni la palla misura il 90% della larghezza della testa con la sola stoffa e il 76% della larghezza con le protezioni. Le proporzioni del modello cartoon contribuiscono quindi alla percezione del pallone.

La posizione del punto di presa e la distanza fra le superfici descrivono due cose diverse. Nella verifica separata `dimensioni-palla`, sulla posa di carica, la superficie del pallone si trova a 0,40 mm dalla pelle della mano destra e a 0,39 mm dalla sinistra. La prova passa su entrambi i formati di schermo.

La larghezza in centimetri usa l’asse anatomico destra–sinistra. Sullo schermo conta anche l’angolo con cui si vedono palla e giocatore. Per esempio, nello stesso replay il fotogramma TV 487 proietta 11,89 pixel di pallone e 14,19 di testa completa. Nella LINEA DI TIRO al fotogramma 591 i valori diventano 26,27 e 31,49 pixel. Le misure usano le sagome proiettate, compresa la parte del pallone coperta dalle dita.

**I due dettagli ingranditi a destra vengono dallo stesso passaggio di Italia–Ungheria.** Nel primo, il centro della palla è a 95 cm sul piano della vasca. Nel secondo è a 1,00 m. In quegli 0,083 s il pallone ruota di 39,7°. Una camera di verifica si porta a 1,04 m dalla sfera sulla stessa scena WebGL. Posizione, rotazione e dimensioni del pallone, illuminazione e atleti provengono dal gioco. Nel primo fotogramma si vede il foro della valvola sul disco rosa. Nel secondo si distinguono il marchio sul pannello giallo, le fasce e il disco blu all’estremità inferiore.

## Quanto si distingue durante il gioco

Le tre colonne in basso mostrano la versione giallo/blu del commit `e045123`, quella intermedia giallo/carmine e il nuovo pallone. In campo aperto o in volo si distingue soprattutto la massa di colore. Scritta e valvola si leggono nel primo piano. I riquadri sovrapposti alle riprese Arena e TV ingrandiscono i pixel originali.

| Situazione | Diametro in pixel CSS | Distanza cromatica dal fondo, originale / intermedia / nuova | Contrasto di luminanza, originale / intermedia / nuova |
| --- | ---: | ---: | ---: |
| In acqua, Arena | 4,20 | 40,5 / 76,9 / 68,3 | 1,45 / 1,67 / 1,71 |
| In mano, TV | 6,53 | 43,9 / 54,0 / 48,9 | 1,49 / 1,59 / 1,64 |
| Passaggio in volo, TV | 5,22 | 37,9 / 72,4 / 66,2 | 1,34 / 1,46 / 1,46 |

La distanza cromatica dal fondo cresce rispetto al pallone originale in tutti e tre i casi. La versione intermedia giallo/carmine conserva il distacco cromatico più alto. Il nuovo pallone ha il maggior contrasto di luminanza nei fotogrammi in acqua e in mano. In volo la differenza di luminanza fra le ultime due versioni è inferiore a 0,01.

Fra 8 e 22 pixel CSS il renderer attenua in modo graduale la correzione cromatica che separa il pallone dall’acqua a grande distanza. I pannelli conservano il disegno su tutte le scale. Nei tre fotogrammi della tabella, senza questa correzione, il nuovo pallone al naturale aveva distanze cromatiche di 62,9, 35,3 e 58,4. Nel replay di Bruni la correzione è zero sul pallone in mano a 29,7 pixel e raggiunge il 63% in volo a 13,7 pixel. Nei due dettagli ingranditi è zero.

## Condizioni e costi

Simulazione con seme 1707, fotogrammi 180, 734 e 961. Stato di gara, cronometri, coordinate dei 14 atleti, centro della palla, camera e proiezione coincidono nelle tre riprese. Per misurare il colore isolatamente abbiamo riapplicato texture e trattamento a distanza alla scena intermedia e ridisegnato ogni fotogramma anche senza sfera. Così il fondo coincide al pixel nelle tre misure, compresa la mano del portatore. Le mediane CIE76 e del rapporto di luminanza relativa usano 33, 90 e 59 pixel visibili nelle tre versioni. Un rapporto di luminanza pari a 1 indica la stessa luminosità del fondo.

| Inquadratura | Chiamate di disegno originale / intermedia / nuova | Triangoli originale / intermedia / nuova |
| --- | ---: | ---: |
| In acqua, Arena | 70 / 56 / 56 | 148.049 / 148.021 / 148.021 |
| In mano, TV | 68 / 55 / 55 | 146.440 / 146.414 / 146.414 |
| In volo, TV | 66 / 53 / 53 | 146.358 / 146.332 / 146.332 |

Le riduzioni fra originale e versione intermedia comprendono le modifiche agli indicatori dei giocatori. Fra intermedia e nuova, il cambio di texture conserva i contatori delle tre inquadrature. Le due camere diagnostiche, con meno campo visibile, hanno richiesto rispettivamente 28 e 25 chiamate, 52.583 e 43.826 triangoli. La cattura usa Chromium WebGL su viewport touch 844 × 390 con fattore pixel 1,5. Si tratta di contatori del renderer, senza misura di fluidità su un telefono fisico.
