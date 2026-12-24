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
