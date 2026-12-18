# v1.31 — il pubblico, la tribuna e la luce in vasca
Ale chiede una grafica più appagante in partita e nei replay, soprattutto per il pubblico.
I quattro modelli originali hanno luce e ombra, maglie variate, posti sulla scocca e reazioni al gol sfalsate per settore e tifoseria. 130 spettatori, 23 ossa e 34 clip per modello.
La vasca mostra le increspature sul fondo, la scia a V del nuotatore e ombre dalle braccia e gambe in posa. Le tribune hanno sedili fissati ai gradoni, ombre di contatto, pietra bagnata e cartelloni proporzionati.
Aggiornati pubblico 3D, arena, illuminazione, superficie, immersione, effetti, scena, render e replay in `src/grafica/`, oltre alle prove di folla, materiali e qualità.
Nel test della folla passano 34 casi, con 13.056 confronti di posa sull’asset e scarto massimo di 1,081 mm. Le corde conservano i due pozzetti e i quattro incroci.
Nella partita Italia–USA i 90 campioni prima/dopo coincidono. In quattro viste reali del profilo touch 844×390 i massimi sono 68 chiamate e 149.032 triangoli con 14 corpi, senza errori WebGL.
Nelle dieci scene con spruzzi e schiuma, anche sul tiro a schizzo e in area affollata, la palla conserva almeno il 94,5% dei pixel visibili e la testa l’87,5%.
[Confronto sulla stessa azione e reazione del pubblico](../verifiche/v131/README.md).
Restano da misurare gli FPS su iPhone fisico. Il cast comprende i quattro modelli 3D del pacchetto di Ale.
