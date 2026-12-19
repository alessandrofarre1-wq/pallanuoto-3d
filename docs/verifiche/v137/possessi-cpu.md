# Possessi CPU e rientro difensivo

Italia–Ungheria, primi tempi da 180 secondi con i semi 137, 138 e 139. Ogni versione ha giocato 540 secondi. Il motore sceglie in autonomia passaggi, contrasti e tiri. Il confronto usa gli stessi semi iniziali. Le singole azioni possono divergere appena cambia una decisione.

| Misura | main 68c8dc4 | PR v1.37 |
|---|---:|---:|
| Azioni con esito | 46 | 49 |
| Conclusioni di azione, inclusi i gol | 25 | 23 |
| Lanci per azione che si conclude con un tiro | 6,76 | 4,52 |
| Servizi tentati / ricevuti al posto di boa nel corridoio centrale | 14 / 13 | 15 / 14 |
| Restituzioni immediate sul perimetro senza guadagno osservato / lanci totali | 44 / 306 | 40 / 286 |
| Metri medi di rientro di un difensore nei primi 3 s dopo un recupero vivo | 5,14 | 5,15 |
| Difensori di movimento entro i 6 m al tiro, media | 4,20 | 3,96 |
| Difensori di movimento nell’area di porta al tiro, media | 0,52 | 0,74 |

Per il servizio al centro contano l’occupante del posto tattico di boa e la sua posizione al lancio, entro 6 m dalla linea di porta e 2 m oltre ciascun palo. Una ricezione richiede che proprio quel giocatore prenda la palla dello stesso passaggio. Per il ritorno immediato contano due passaggi A→B→A ricevuti sul perimetro, senza altre revisioni della palla. Entrambi i passatori sono entro 11 m dalla porta. A guadagna meno di 0,75 m verso la porta e meno di 0,50 m di spazio dal difensore più vicino. Il conteggio resta alto in entrambe le versioni.

Il rientro misura lo spostamento longitudinale verso la propria porta di chi era in acqua al recupero ed è ancora attivo dopo 3 s. Sono 42 osservazioni di difensori in sette recuperi per main e 48 in otto recuperi per la PR. Le riprese dopo un fischio sono distinte dai recuperi a gioco vivo. L’area di porta usa il rettangolo del motore, profondo 2 m, che arriva 2 m oltre ciascun palo.

Nel seme 137 l’Italia recupera a 20,34 m dalla porta avversaria. Dopo 3,02 s i difensori sono rientrati di 4,20 m in media. A 9,67 s il numero 8 riceve al centro a 4,47 m dalla porta con il difensore a 0,80 m. A 11,50 s l’azione si chiude con un fallo in attacco. L’Ungheria riparte sul fischio, fa quattro passaggi e il numero 9 riceve al centro. Segna con una palombella 0,58 s dopo la presa, mentre il marcatore è arrivato a 1,38 m. Il file dati conserva anche la sequenza del seme 139 chiusa da un’espulsione. [Dati e cronologia](possessi-cpu.json)

## Riproduzione

Eseguire dalla radice con Node 24 e le dipendenze del progetto.

```sh
base=$(mktemp -d)
git archive 68c8dc4 src | tar -x -C "$base"
for seme in 137 138 139; do
  node strumenti/sonda-possessi-v137.mjs --seme="$seme" --src="$base/src"
  node strumenti/sonda-possessi-v137.mjs --seme="$seme"
done
```

La sonda verifica i totali delle azioni chiuse e delle conclusioni contro il registro del motore. Grafica, periferiche e interfaccia sono isolate dal test. Le mani renderizzate non sono disponibili e il motore usa il punto predefinito da cui far partire la palla. Questi tre primi tempi permettono di verificare le sequenze e confrontare scelte di gioco. Le percentuali di gol e rigori richiedono un campione più ampio.
