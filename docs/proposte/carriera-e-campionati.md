# Carriera e altri campionati (richiesta di Ale, 29/12/2026)

> «Dopo queste modifiche al movimento del portiere secondo me dobbiamo pensare a quattro cose, che impattano principalmente la sezione "Carriera": mercato dei giocatori (non conosco quali siano le finestre di mercato e il valore effettivo di mercato dei giocatori) - per adesso il trade del giocatore in carriera può essere fatto solo con un altra squadra del campionato italiano di A1; infortuni (tipologia e recupero); news durante la stagione; gestione della convocazione sia nella squadra che in nazionale. Credo che abbia senso rappresentare anche altri campionati rilevanti: Croazia, Spagna, Montenegro, Serbia, USA, Francia, Grecia, Germania.»

## Che cosa dicono le fonti
- **Finestre con l'estero**: dal 1° giugno al 30 settembre e dal 1° al 30 gennaio ([circolare normativa FIN 2026-27](https://www.federnuoto.it/home/federazione/norme-e-documenti-federazione/11610-circolare-normativa-2026-2027/file.html), 2.14).
- **Fra società italiane**: chi ha già gareggiato in stagione non può interrompere il tesseramento (2.7) né andare in prestito (2.12). Quindi da A1 ad A1 si cambia d'estate. Tesserati entro il venerdì prima del campionato (2.4). I regolamenti dei singoli campionati, che possono aggiungere altro, non li ho letti.
- **Contratto**: il vincolo dura quanto il contratto (2.7). **Under 26**: la nuova società paga un premio di formazione, 600 euro a stagione di A1, moltiplicato per le convocazioni in nazionale e le medaglie (2.8, 2.9).
- **Valore di mercato e stipendi**: non c’è un listino; undici cifre vere trovate il 30/12, con le fonti in `CIFRE_VERE` di `src/valore.js`.
- **Infortuni**: Olimpiadi e Mondiali 2004-2016: 57% da contatto con un altro giocatore, 25,4% con assenza da allenamenti o gare, 2,9% tre settimane o più ([studio](https://pubmed.ncbi.nlm.nih.gov/30194222/)). Università USA: spalla 20,6%, testa e viso 18,8%, mano, polso e avambraccio 11,7%. Letti nei riassunti, non negli studi completi.
- **Campionati**: agli otto di Ale mancano l'Ungheria (Ferencváros, primo del suo girone di Champions) e la Romania (Oradea e Steaua, in Champions quest'anno). Negli USA non c'è un campionato come il nostro: università e una [lega di club](https://usawaterpolo.org/news/2026/1/16/mens-senior-national-team-national-league-expanding-in-2026-competition-begins-february-6.aspx) in sei fine settimana.

## Ordine proposto (da confermare con Ale)
1. **Convocazioni e infortuni** (fatti, [v2.66](../versioni/v266-convocazioni-infortuni.md))**.** Oggi l'atleta gioca sempre da titolare e la nazionale lo chiama sempre. Titolare, riserva o fuori secondo valutazione, voti recenti e condizione; da riserva si gioca da quando si entra. Infortuni rari, con la parte del corpo e le giornate di stop vere; chi è fermo non viene convocato.
2. **Mercato in A1** (fatto, [v2.68](../versioni/v268-mercato.md))**.** D'estate, a contratto finito, offerte di altre squadre di A1 con il ruolo promesso (titolare o riserva) e gli anni.
3. **News** (fatte, [v2.79](../versioni/v279-notizie.md))**.** Solo fatti della carriera: risultati, convocazioni, infortuni, mercato. Frasi brevi, nessun nome inventato.
4. **Campionati.** Prima Ungheria, Serbia, Croazia, Montenegro, Grecia e Spagna, poi Francia, Germania e Romania, per ultimi gli USA. Rose da Wikipedia come per i 28 club di oggi; dove la rosa non è pubblicata il club non entra. Con loro si apre il mercato con l'estero, anche a gennaio.

Deciso da Ale (30/12): il valore in euro c’è, calcolato con un algoritmo dalle cifre vere.
