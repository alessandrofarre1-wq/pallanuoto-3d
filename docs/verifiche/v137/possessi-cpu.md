# Possessi CPU e rientro difensivo

Italia–Ungheria, primi tempi da 180 secondi con i semi 137, 138 e 139. Ogni versione ha giocato 540 secondi. La rilevazione della PR comprende la correzione difensiva del due contro uno. Rispetto alla rilevazione precedente cambia il seme 137. Il motore sceglie in autonomia passaggi, contrasti e tiri. Il confronto usa gli stessi semi iniziali. Le singole azioni possono divergere appena cambia una decisione.

| Misura | main 68c8dc4 | PR v1.37 |
|---|---:|---:|
| Azioni con esito | 46 | 46 |
| Conclusioni di azione, inclusi i gol | 25 | 20 |
| Lanci per azione che si conclude con un tiro | 6,76 | 5,30 |
| Servizi tentati / ricevuti al posto di boa nel corridoio centrale | 14 / 13 | 14 / 13 |
| Restituzioni immediate sul perimetro senza guadagno osservato / lanci totali | 44 / 306 | 34 / 297 |
| Metri medi di rientro di un difensore nei primi 3 s dopo un recupero vivo | 5,14 | 5,07 |
| Difensori di movimento entro i 6 m al tiro, media | 4,20 | 3,80 |
| Difensori di movimento nell’area di porta al tiro, media | 0,52 | 0,70 |

Per il servizio al centro contano l’occupante del posto tattico di boa e la sua posizione al lancio, entro 6 m dalla linea di porta e 2 m oltre ciascun palo. Una ricezione richiede che proprio quel giocatore prenda la palla dello stesso passaggio. Per il ritorno immediato contano due passaggi A→B→A ricevuti sul perimetro, senza altre revisioni della palla. Entrambi i passatori sono entro 11 m dalla porta. A guadagna meno di 0,75 m verso la porta e meno di 0,50 m di spazio dal difensore più vicino. Il conteggio resta alto in entrambe le versioni.

Il rientro misura lo spostamento longitudinale verso la propria porta di chi era in acqua al recupero ed è ancora attivo dopo 3 s. Sono 42 osservazioni di difensori in sette recuperi per main e 60 in dieci recuperi per la PR. Le riprese dopo un fischio sono distinte dai recuperi a gioco vivo. L’area di porta usa il rettangolo del motore, profondo 2 m, che arriva 2 m oltre ciascun palo.

Nel seme 139 il numero 10 italiano recupera a 20,47 m dalla porta. In 3 s i difensori rientrano di 5,23 m in media. L’Italia fa circolare la palla e dopo otto passaggi lo stesso numero 10 riceve al centro a 3,15 m, con il difensore a 0,92 m. L’azione termina con un’espulsione 0,53 s dopo la presa.

Nel seme 137 l’Ungheria serve al centro il numero 9, a 3,24 m dalla porta. Il marcatore è a 0,98 m. L’azione si chiude con un fallo in attacco. L’Italia riparte sul fischio e fa sette passaggi. Il numero 3 riceve a 3,44 m con il difensore a 1,60 m. Segna 0,85 s dopo la presa con cinque difensori entro i 6 m e il marcatore ormai a 0,86 m. [Dati e cronologia](possessi-cpu.json)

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
