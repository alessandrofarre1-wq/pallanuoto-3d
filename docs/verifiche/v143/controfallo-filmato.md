# Controfallo del centroboa

[Guarda il confronto e la TV di partita con i comandi touch](controfallo-prima-dopo.mp4)

Nel secondo tempo di Italia–Ungheria, a 1:25, Batizi (#12 HUN) commette fallo contro Iocchi Gratta (#9 ITA). Nel primo caso Burian (#2 HUN) ha la palla sul perimetro. Nicosia (#13 ITA) è in porta. Le posizioni iniziali e l’estrazione della lotta sono predisposte per ripetere l’azione. Il motore calcola il duello, fischia e gestisce la ripresa. Entrambe le versioni passano da `updateFight(1/60)`, con 3/8192 per il fischio fuori palla e 18/8192 per quello con palla.

| Palla sul perimetro | Al fischio | Possesso effettivo della difesa | Gioco ripreso |
| --- | --- | --- | --- |
| Prima · `6dfd499` | La palla disegnata cambia posizione di 6,60 m in un aggiornamento | Iocchi Gratta al fischio | 0,90 s |
| Dopo | Spostamento di 0,07 m nello stesso aggiornamento | Nicosia a 1,42 s | 1,42 s |

La nuova battuta nasce al punto del fallo o dietro la sua linea, nel verso in cui l’Italia attacca. Iocchi Gratta è oltre quella linea e resta nel duello. Si vede Burian restituire il pallone a Nicosia. Nella seconda azione Batizi commette la spinta mentre tiene già la palla e la restituisce al portiere, che ne ottiene il possesso a 0,90 s.

Il confronto largo usa un osservatore fisso identico nelle due versioni. Quattro brevi tratti gialli indicano il pallone nel montaggio. Nel dettaglio a metà velocità e nella TV, un altro compagno dell’Ungheria parte più largo. I due protagonisti, il portatore e il portiere conservano le posizioni iniziali. Il dettaglio mostra le spalle, il contatto fra i due e il ritorno di Iocchi Gratta verso la verticale. La sequenza «TV di partita» proviene dallo schermo completo a 756×404 con visuale TV selezionata e comandi touch attivi. Sulle 33 immagini della TV, pallone, boa, marcatore e portiere restano tutti dentro lo schermo e fuori dai rettangoli dei comandi. Il controllo usa i centri proiettati della palla e delle teste, i pulsanti touch e il joystick mostrati dalla pagina.

Simulazione a 60 Hz. Il filmato campiona a 15 fps, contiene 148 fotogrammi e dura 9,87 s, senza audio. I massimi WebGL della nuova sequenza fuori palla sono 74 chiamate e 147.160 triangoli. Sono misure del renderer Chromium sul campione mostrato.

[Apri i risultati delle prove delle regole](controfallo.md)
