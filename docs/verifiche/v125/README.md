# Confronto grafico v1.25

[Partita e replay prima/dopo](confronto-vasca.webp) · [Bordo e panorama prima/dopo](confronto-arena.webp) · [Misure](confronto-vasca.json).

Italia–Stati Uniti, seme 33, profilo touch 844×390 CSS, DPR 1,5. La partita autonoma produce un gol senza forzature. Le quattro immagini usano le camere reali del gioco, con lo stesso istante e lo stesso stato nelle due versioni. I 58 campioni di posizioni, orientamento, palla, camera e consumo del caso hanno la stessa impronta. Le immagini sono estratte dalla tela WebGL e presentano il campo senza HUD.

Le due camere aggiuntive per bordo e panorama sono diagnostiche. Le loro posizioni sono esplicitate nel JSON, non rappresentano l’inquadratura in diretta. Ciascuna mostra gli stessi oggetti e lo stesso stato prima e dopo.

Le immagini prima sono da main v1.24, commit ef88de8. Il dopo contiene esclusivamente le finiture v1.25. Il modello di Ale conserva lo SHA256 599e6f2dc1f58c3338bf53ec7779ce0fc57bfb0d36a9c535acf996e0f1bfbc8b.

Le misure sono da Chromium con SwiftShader. Contatori di oggetti e triangoli verificati, FPS e costo dei nuovi shader su iPhone fisico ancora da misurare. Nessuna certificazione di qualità professionale deriva da questi numeri.

Le prove `costumi` (24 nazionali, due mani e due lati, due cambi visibili) e `replay` (gol fisico, esultanza, tre riprese, identità, pausa e salto) sono PASS. Il massimo tra i campioni dei cambi e dell’azione è 76 chiamate /149477 triangoli a 844×390 e 76/149447 a 667×375. Le otto immagini di stress esultanza/replay su 844×390 e 667×300 raggiungono massimi separati di 53 chiamate e 147515 triangoli. Dopo questi stress sono state sfumate le montagne e ritoccato il solo shader delle scie, con fronti irregolari e alfa ridotta, senza aggiungere geometria o eventi. Le immagini comparative allegate sono della build definitiva.
