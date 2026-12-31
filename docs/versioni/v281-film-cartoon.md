# v2.81 — Lo stesso film di apertura nei colori del gioco

Il 5 anticipa la boa, il 7 insegue il rilancio, finta due volte e segna all’incrocio. Le cinque inquadrature conservano tutti i 491 fotogrammi d’azione del film approvato. [Confronta gli stessi cinque istanti](../verifiche/v281/confronto.webp).
L’acqua assume l’azzurro della vasca del gioco. Le ombre sui corpi e i riflessi si leggono per zone più ampie. Spruzzi, cuciture del pallone, numeri e dita seguono il dettaglio del fotogramma corrente.
Il titolo entra a 8,183 s sullo stesso accento. Il film dura 12,183 s a 1280 × 720, con una copia [a 60 fps](../../public/film/apertura-waterpolo7.mp4) e una [a 30 fps](../../public/film/apertura-waterpolo7-30.mp4).
Entrambe le copie hanno gli stessi 573 pacchetti audio AAC dei master. Sono stati decodificati e confrontati tutti i 731 e i 366 fotogrammi. Il download a 60 fps passa da 11,16 a 10,00 MB, quello a 30 fps da 6,75 a 6,17 MB.
Per rigenerare le due copie, estrarre `public/film/apertura-waterpolo7.mp4` dal commit `12c67729` e usare `python strumenti/film-intro/colora-film.py master.mp4 film-60.mp4 --mobile film-30.mp4`. Occorrono FFmpeg, NumPy e OpenCV contrib.
