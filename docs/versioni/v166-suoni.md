# v1.66 — Suoni veri, via quelli finti
Richiesta di Ale: «Gli effetti sonori sono una porcheria. O cerchi dei veri suoni che assomigliano veramente a quello che si può sentire in una piscina … oppure è meglio che togli tutto».
Il difetto: fischi, sirena, palla, legni, battimani e note del gol erano tutti costruiti dal programma. Tolti tutti.
Cosa cambia: nove suoni ricavati da registrazioni vere. Fischietto (corto, normale, lungo; due di fila sul controfallo), tromba allo scadere dei 28 secondi e a fine tempo, palla presa in mano, parata, palla sull’acqua, palo e traversa, boato della tribuna sul gol, applausi per le parate e a fine tempo. La forza del colpo decide il volume.
Spariti senza sostituto: i «bip» degli ultimi 5 secondi (resta il numero che lampeggia) e le note musicali sul gol. Se un file non arriva c’è silenzio, mai un suono finto.
Numeri: 120 KB in tutto, scaricati una volta. In tre minuti di partita circa 42 suoni al minuto, tre su quattro sono prese di passaggio, piano. Le voci abbassano tribuna e palla come prima; i fischi no.
Fonti: registrazioni di pubblico dominio (CC0) nella raccolta «earshot» (licenza MIT), elenco in `public/audio/effetti/LICENZA.txt`.
Verifiche: lint, prova degli effetti riscritta (`telecronaca-audio`: fallisce se torna un suono costruito), telecronaca, tabellone, pubblico; partita identica a prima (stesso conteggio dei numeri a caso). `strumenti/sonda-suoni.mjs` ricostruisce la colonna sonora di una partita.
Non fatto: il rumore di fondo della piscina e il brusio della tribuna. Le registrazioni adatte esistono, ma quei siti non lasciano scaricare a un programma. I suoni vanno giudicati a orecchio da Ale: qui se ne misurano solo volume, durata e forma.
