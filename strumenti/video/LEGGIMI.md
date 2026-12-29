# Dal video al giocatore del gioco (v1.85)

Il movimento non si ridisegna: si legge nel video e si mette sulle ossa del gioco. Ordine dei passi, in una copia di questa cartella con i
video `v1.mp4`…`v5.mp4` (registrazioni di Ale: **mai nel progetto**, nemmeno un fotogramma):

1. `node strumenti/video/scheletro.mjs <copia>/out/scheletro.json`: scheletro e pelle del giocatore del gioco.
2. `leggi2.py v3 27.4 29.7`: sagoma pulita e prime articolazioni. Serve MediaPipe con il modello `modelli/heavy.task`. `pulisci.py` e
   `lente.py` tolgono lo sfondo e tirano il contrasto sott’acqua.
3. `chiavi_v3.py`, `chiavi_v2.py`: articolazioni corrette a occhio sui fotogrammi ingranditi, mani comprese. È il passo che conta: il
   programma da solo sott’acqua sbaglia. `PIEGA` = ginocchio che dalla ripresa sembra dritto e non lo è (Ale). La testa è dritta.
4. `adatta.py v3 27.4 chiavi_v3`: trova la posa dello scheletro che combacia con punti, sagoma e fotogrammi vicini → `out/posa-*.npz`.
5. `mostra.py`: il corpo del gioco sopra al video e da altri lati, con la sovrapposizione delle sagome. `filmato.py` lo mette in movimento.
6. `esporta.py src/grafica/dati/portiere-video.js`: rotazioni per il gioco, polsi al massimo a 28 gradi, giro dell’attesa chiuso.

`out/posa-*.npz` sono le due letture usate (solo numeri). Python: numpy, scipy, opencv, jax, mediapipe. Nel gioco si controlla con
`npm run portiere-video` e si guarda con `strumenti/portiere-foglio.mjs`.

## La catena dei giocatori (v1.90)

Stesso metodo, con uno sfondo che cambia e una ripresa di fianco. Dal 25/12 vanno bene anche i pezzi con pallanuotiste (Ale): i punti si leggono in proporzione e la posa si
trova sulle misure del corpo del gioco, che è un uomo; anche forza e velocità sono quelle di un uomo. Primo video 3,0-8,6 s
(palla in mano) e 9,35-14,5 s (due compagni che si passano la palla: aspetta, prende, tiene, passa, aspetta).

1. `leggi3.py` (con `sagoma3.py`, `lente3.py`): sagoma e prime articolazioni con lo sfondo preso da altri tratti dello stesso video.
2. `chiavi_v1a.py` (fronte), `chiavi_v1b.py` (protetta), `chiavi_v1c.py` (catena): articolazioni corrette a occhio, mani comprese.
3. `adatta3.py` per le prime due, `adatta4.py` per la catena. Di fianco non si vede quanto si aprono gambe e braccia: `PRIMA` prende la larghezza dal
   pezzo ripreso di fronte e `LARGO` non lascia ginocchia e piedi più larghi di lì; `LISCIO` tiene lontani gli scatti.
4. `mostra3.py` e `mostra4.py`: corpo del gioco sopra al video. `larghezza.py` e `gambe-lato.py`: larghezza e salti delle gambe, in numeri.
5. Avanza con la palla in mano (v1.92): quarto video da 5,4 s, `chiavi_v4a.py`, `adatta4.py v4 5.4 chiavi_v4a 2500`; il giro va dal fotogramma 9 al 21 e la strada
   fatta si toglie. La palla copre la mano: il polso si ricava dalla palla.
6. Si alza dal nuoto (v1.93): quarto video da 14,4 s, l’uomo con la calotta blu. `chiavi_v4b.py`, `prepara_v4b.py` (ritaglio ingrandito e sagoma), poi
   `adatta4.py v4b 14.4 chiavi_v4b 2500`; vanno nel gioco i fotogrammi 2-21. La scala va presa da cosce e tibie che si vedono intere e tenuta ferma
   (`S0`, `PESO_S`, `K0`, `PESO_K`): se cresce, le gambe sembrano aprirsi verso chi guarda e non è vero.
7. Chi difende (v1.94): quinto video da 27,9 s, l’uomo con la calotta gialla, fotogrammi specchiati. `griglia5.py` li ingrandisce con una griglia per leggere i punti,
   `chiavi_v5a.py`, `prepara_v5a.py` (sagoma dallo sfondo piatto dell’acqua), poi `adatta4.py v5 27.9 chiavi_v5a 2500`; il giro va dal fotogramma 8 al 31.
   `FUORI` nelle chiavi dice quanto possono uscire di lato gli stinchi: di fianco non si vede.
8. Raccoglie la palla dall’acqua (v1.95): terzo video da 11,6 s, il portiere ripreso di fronte. `chiavi_v3b.py` rilegge braccio e mani con la profondità (di fronte
   non si vede: la mano parte mezzo metro avanti e finisce appena dietro la testa) e prende le gambe da `chiavi_su.py`; la sagoma è quella di `v3-11.6`, copiata con il
   nome `sagoma2-v3b-11.6.npz`. Poi `adatta4.py v3b 11.6 chiavi_v3b 1800`; vanno nel gioco i fotogrammi 0-11.
9. Presa alta (v1.96): quarto video da 32,4 s, l’uomo che arriva a nuoto. `chiavi_v4c.py` (la mano libera è frenata: letta un fotogramma sì e uno no scattava),
   `prepara_v4c.py`, poi `adatta4.py v4c 32.4 chiavi_v4c 1800`; vanno nel gioco i fotogrammi 4-32 (tocca la palla al 18 del video, 14 del movimento).
10. Parte a nuoto (v1.97): primo video da 17,45 s, fotogrammi specchiati. `griglia6.py` li ingrandisce con la griglia, `chiavi_v1d.py` (`FONDO_F`: di fianco non si
    vede quanto ginocchia e piedi vengono verso chi guarda, si danno a mano), `prepara_v1d.py`, poi `adatta4.py v1d 17.45 chiavi_v1d 1500`; vanno nel gioco i
    fotogrammi 5-27. Le braccia non si copiano dalla posa: la regola letta dal video sta in `src/grafica/bracciata-vista.js`.
11. `esporta-palla.py src/grafica/dati/palla-video.js`: rotazioni per il gioco. Prova: `npm run palla-video`.
12. Duello al centro (v1.98), dai video del 25/12 sul difensore centrale (qui `c2.mp4`, marcatura davanti, e `c4.mp4`, cambio di lato a nuoto): `chiavi_c2a.py` (centroboa di
    fronte, 7,11-9,44 s), `chiavi_c2b.py` (marcatore di fianco, 17,33-18,67 s), `chiavi_c4a.py` (cambio di lato, 16,29-18,62 s). `prepara_c.py <video> <chiavi> <nome>` fa
    ritaglio e sagoma, `adatta6.py` è `adatta4.py` più `BUSTO` (verso della testa e della spalla destra, per chi è sdraiato) e accetta le anche incerte (`'?'`).
    `esporta-duello.py src/grafica/dati/duello-video.js`: chiude i giri di gambe, liscia, apre le ginocchia troppo chiuse e riporta davanti al petto le braccia del centroboa
    (di fronte, un braccio avanti e uno dietro hanno la stessa sagoma). Il giro su sé stesso del marcatore si toglie: lo decide il gioco. Prova: `npm run duello-video`.
    La posizione di base del marcatore (`fianco`) è poi stata riletta (v2.65) con `rifai-fianco.py src/grafica/dati/duello-video.js`, che riscrive solo quella clip: un arto che
    si vede corto non punta per forza verso la camera; prima si guarda dove va sul piano dell'immagine e se la posa sta in piedi (petto verso il campo, testa fuori).
13. Cambio di lato con le anche (v1.99), stesso video `c2.mp4` da 4,24 s, con gli otto fotogrammi segnati da Ale (verde il marcatore, rosso il centroboa).
    `fogli-da-segnare.py` prepara i fogli da mandare ad Ale quando una lettura è incerta, `tratti.py` legge i suoi tratti colorati e dà i punti in pixel.
    `chiavi_c2c.py`: i polsi dai tratti di Ale sono punti certi; `GIRO` dice da che parte guarda la testa (letto sulle teste ingrandite); `PESO_ROLLIO` basso lascia
    decidere ai limiti delle anche da che parte è girato il bacino; `COMPATTO` piega gli arti che si vedono corti invece di puntarli verso chi guarda; `LIMITI`
    stringe anca e spalla. `adatta7.py c2c 4.24 chiavi_c2c 2200` (`SUF` = suffisso dei file scritti) è `adatta6.py` con questi limiti; il risultato è
    `out/posa-c2c-4.24.npz`. Va nel gioco con `esporta-duello.py`.
14. Lisciatura (v1.99): `fluido(R,X,giro)` in `esporta.py` toglie lo zig-zag fra un fotogramma e il vicino da rotazioni e altezze; la usano `esporta.py`,
    `esporta-palla.py` e `esporta-duello.py` su ogni movimento (`giro` per quelli che ricominciano). Prova: `npm run fluido`.
15. Giro con la palla (v2.03): video «nuota, riceve da dietro e gira per proteggere la palla» (uno dei quattordici del 26/12), due ripetizioni fra 1,9 e 10,9 s.
    Non è stato adattato lo scheletro: dal video si sono letti i tempi e l’ordine dei gesti (si ferma e raccoglie le ginocchia 0,5-0,7 s prima della presa, la testa
    gira per prima, mezzo giro in circa 0,5 s, presa in alto, il giro continua dalla stessa parte, riparte a nuoto 0,6 s dopo la presa). Nel gioco il giro è una
    rotazione continua del corpo (`src/grafica/giro-vista.js`) sopra i movimenti già copiati: alzata dal nuoto (v1.93), presa alta (v1.96), parte a nuoto (v1.97).
    Quando farlo lo decide il gioco (`src/giro-ricezione.js`), come ha spiegato Ale. Prova: `npm run giro-ricezione`; misura: `npm run sonda-giro`.
16. Cambio di lato con il salto (v2.18), video del 27/12 ripreso a pelo d’acqua, metà sopra e metà sotto: sopra, il pelo dell’acqua dei giocatori sta 18 pixel più
    in alto di dove comincia la parte sott’acqua (`SALTO_Y` in `chiavi_salto.py`); i punti letti sotto salgono di tanto e `prepara_salto.py` (è `prepara_c.py`) fa
    salire allo stesso modo l’immagine prima di cercare la sagoma. Un punto letto solo in qualche fotogramma (le punte dei piedi) viene tirato su tutti gli altri e
    disegna arti falsi nella sagoma: o in tutti i fotogrammi chiave o in nessuno (qui in fila con lo stinco, come dubbio). `adatta7.py salto a chiavi_salto 2200`,
    poi `aggiungi-salto.py src/grafica/dati/duello-video.js` aggiunge la clip senza toccare le altre (riesportarle le cambierebbe): toglie il giro su sé stesso,
    liscia busto, braccia e gambe, e dopo il lancio fa passare l’altezza delle spalle per una curva morbida (fra un fotogramma chiave e l’altro ballava di 10 cm).
    Alla fine passa la guida delle giunture (`src/grafica/giunture.js`): dove l’anca gira su sé stessa più di quanto può (all’atterraggio la sagoma non dice
    da che parte va lo stinco) riporta coscia, stinco e piede attorno alla coscia, e lo stesso per la punta del piede tirata troppo su. Attenzione agli assi: le
    clip sono in «x avanti, y su, z a destra», lo scheletro del gioco in «x sinistra, y su, z avanti». Prima ancora rimette le gambe una accanto all’altra
    (`scrocia`): dopo la gambata a rana la lettura le incrociava; ogni gamba gira intera attorno alla sua anca, con l’angolo lisciato nel tempo.
17. Chi difende disteso (v2.41), primo video della difesa del 28/12 (qui `f1a.mp4`), di fianco a pelo d’acqua, da 33,7 s: `chiavi_f1a.py`, `prepara_c.py f1a chiavi_f1a f1a-a`,
    `adatta7.py f1a a chiavi_f1a 2200`, poi `aggiungi-pressa.py src/grafica/dati/palla-video.js` aggiunge la clip `pressa` (un giro di gambe, 19 fotogrammi) senza toccare le
    altre. Servono i punti di tutte e due le anche: quella che non si vede si dà come dubbio (`'?'`). Chi si allena è una donna: la sagoma combacia al 71%, i punti a 0,9 cm.
18. L’affondo sulla palla (v2.42), terzo video della difesa del 28/12 (qui `f3a.mp4`), di fianco a pelo d’acqua, da 15,6 s: `chiavi_f3a.py`, `prepara_c.py f3a chiavi_f3a f3a-a`,
    `adatta7.py f3a a chiavi_f3a 2200`, poi `aggiungi-affondo.py src/grafica/dati/palla-video.js` aggiunge la clip `affondo` (67 fotogrammi) senza toccare le altre. Il primo e
    l’ultimo fotogramma sfumano nella clip `pressa`; le gambe si lisciano (`LISCIA`), perché fra un punto letto e l’altro il piede scattava. Sagoma al 70%, punti a 0,9 cm.
19. Il ritorno a dorso (v2.43), settimo video della difesa del 28/12 (qui `f7a.mp4`), di fianco: `chiavi_f7a.py`, `prepara_c.py f7a chiavi_f7a f7a-a`, `adatta7.py f7a a chiavi_f7a 2200`,
    poi `aggiungi-ritorno.py src/grafica/dati/palla-video.js` aggiunge la clip `ritorno` (55 fotogrammi, un giro intero). Il palmo della bracciata era letto girato oltre mezzo
    giro: ne torna indietro 24 gradi (`PALMO`). Sagoma al 65%, punti a 1,8 cm.
20. Le due mani fuori dall’acqua (v2.43), quarto video (qui `f4a.mp4`), di fianco: `chiavi_f4a.py`, `prepara_c.py f4a chiavi_f4a f4a-a`, `adatta7.py f4a a chiavi_f4a 2200`, poi
    `aggiungi-duemani.py src/grafica/dati/palla-video.js` aggiunge la clip `duemani` (una gambata, 24 fotogrammi). La gamba e il braccio dietro si vedono male: la gamba è per tre
    quarti quella davanti allo specchio, il braccio alto si dà rispetto al petto (`BRACCIO`, `AVAMBRACCIO`). Sagoma al 69%, punti a 1,4 cm.
21. Il salto in avanti (v2.44), quinto video (qui `f5a.mp4`), di fianco: `chiavi_f5a.py`, `prepara_c.py f5a chiavi_f5a f5a-a`, `adatta7.py f5a a chiavi_f5a 2200`, poi
    `aggiungi-salta.py src/grafica/dati/palla-video.js` aggiunge la clip `salta` (un salto, 20 fotogrammi). Sagoma al 74%, punti a 1,7 cm. La linea del passaggio (sesto video) non ha
    una clip sua: è la posa `pressa` girata sulle anche, con le ginocchia del ritorno a dorso mentre cambia lato.
22. Gli spostamenti da disteso (v2.45), secondo video (qui `f2a.mp4`), di fronte a pelo d’acqua: `chiavi_f2a.py`, `prepara_c.py f2a chiavi_f2a f2a-a`, `adatta7.py f2a a chiavi_f2a 2200`, poi
    `aggiungi-sposta.py src/grafica/dati/palla-video.js` aggiunge la clip `sposta` (un giro di gambe verso la sua destra, 16 fotogrammi; nel gioco se ne usano gambe e bacino). Di fronte la
    profondità non si vede: viene dal pezzo di fianco dello stesso video (`FONDO`). Sagoma al 77%, punti a 0,8 cm. Avanti e indietro non hanno una clip: è la posa `pressa` con il busto più
    disteso, agli angoli letti di fianco.
23. Tre parate del portiere (v2.60), video del 29/12 (qui `p1a.mp4`, `p2a.mp4`, `p3a.mp4`): due mani di fianco, angolo basso e palombella dal campo. `chiavi_p1a.py`, `chiavi_p2a.py`, `chiavi_p3a.py`; `prepara_portiere.py p1a chiavi_p1a p1a-a`
    riprende i fotogrammi a 24 al secondo, perché la registrazione li ha a distanze diverse (i tempi segnati sono giusti); `adatta7.py p1a a chiavi_p1a 2200`, poi `aggiungi-parate.py src/grafica/dati/portiere-video.js` aggiunge
    `due` (30 fotogrammi), `bassa` (42) e `palombella` (39) senza toccare le altre. Di fianco il braccio lontano non si vede: la parata a due mani è la media fra la posa e la stessa allo specchio (`pari`), gambe escluse. Il palmo del
    braccio sott’acqua era letto girato fino a 178 gradi: `palmo` lo riporta entro la guida (`braccia_guida.py` misura il braccio come `giunture.js`). `bassa` è letta con il braccio sinistro, `palombella` con il destro. Punti a 1,0, 0,6 e 0,9 cm.
24. Scivolamento lungo del portiere (v2.61), quinto video del 29/12 (qui `p5a.mp4`, da palo a palo; il quarto, dal 4 all’1, mostra lo stesso gesto e serve da confronto): `chiavi_p5a.py`, `prepara_portiere.py`, `adatta7.py p5a a chiavi_p5a 2200`, poi
    `aggiungi-lunga.py src/grafica/dati/portiere-video.js` aggiunge `lunga` (48 fotogrammi; punti a 0,6 cm). `girabraccio` limita il giro su se stesso del braccio che spinge, sott’acqua e poco visibile (letto fino a 160 gradi). Lo stesso script passa
    `palmo` sulle mani di `scivolata`, `tuffo` e `alta`.
