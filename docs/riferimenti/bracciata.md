# La bracciata a stile libero di chi gioca a pallanuoto

Che cosa fa il braccio di chi nuota a testa alta, e come è scritto nel gioco (`CRAWL` in `src/grafica/bracciata-vista.js`, dalla v2.87).

| Parte del giro | Che cosa fa il braccio | Nel gioco (mano dalla spalla, m) | Da dove viene |
|---|---|---|---|
| Ingresso | la mano entra davanti alla spalla, poco oltre la testa | 0,38 avanti, al pelo dell'acqua | video |
| Distensione | il braccio si allunga sott'acqua, quasi dritto, poco sotto il pelo, e aspetta mentre l'altro recupera | 0,59 avanti, 0,12 sotto; gomito piegato di 13-20° | video |
| Presa | la mano scende, il gomito resta più alto della mano | 0,53 avanti, 0,24 sotto | riassunti |
| Trazione | la mano passa sotto il corpo con il gomito piegato circa ad angolo retto | 0,14 avanti, 0,47 sotto | video (sotto il corpo), riassunti (l'angolo) |
| Spinta e uscita | la mano spinge indietro fino al fianco ed esce | 0,40 dietro, al pelo dell'acqua | scelta del gioco |
| Recupero | gomito alto, avambraccio e mano più in basso del gomito, la mano torna avanti bassa e di fuori | 0,33 di fuori, 5 cm sopra la spalla | video, riassunti |

A testa alta la bracciata è più corta e più frequente di quella di un nuotatore (riassunti). Nel gioco le spalle rollano poco e la palla, quando c'è, resta fra le
braccia: lì la bracciata si accorcia di un quinto. Il busto disegnato è più inclinato del vero (circa 48°; nel video 20-25°): non è stato toccato.

Misura: `npm run bracciata` (gomito con la mano davanti, strada della mano, profondità a metà trazione, gomito e mano nel recupero).

Chi nuota con la palla e deve passarla o tirare: la mano va sopra la palla e il corpo gira verso la palla (parole di Ale, 31/12; nessun video letto per questo).
Nel gioco: `PESCA_PETTO` in `src/grafica/pose.js`, regole in `docs/regole/corpo-gesti.md`.

## Da dove viene
- **Video**: un filmato di Ale di chi nuota a testa alta, letto fotogramma per fotogramma. Il filmato non è nel progetto.
- **Riassunti**: i riassunti dei risultati di una ricerca sul web (31/12/2026). Le pagine non sono state aperte, perché da questo ambiente i siti non si
  raggiungono: prima di fidarsi di un numero conviene leggerle.
  - https://www.swimoutlet.com/guides/how-to-swim-heads-up-freestyle-for-water-polo (testa alta, bracciata corta, gambe più forti)
  - https://www.usms.org/fitness-and-training/articles-and-videos/articles/from-high-elbow-to-high-shoulder (gomito più alto della mano sott'acqua)
  - https://us.humankinetics.com/blogs/excerpt/reenter-effectively-with-each-stroke (recupero a gomito alto, mano che entra verso il punto dove si distende)
  - https://www.220triathlon.com/training/swim-training/front-crawl-what-are-the-different-stages-of-the-stroke (le parti della bracciata, gomito a circa 90° a metà)
- **Scelta del gioco**: dove il video non si legge (la mano sott'acqua dietro il corpo) la strada è disegnata per continuità con il resto.
