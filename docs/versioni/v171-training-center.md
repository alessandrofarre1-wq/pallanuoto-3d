# v1.71 — Training center con sei sfide
Richiesta di Ale: «Training center con delle sfide», da distinguere «in tecnica e tattica», e poi «Parti con le sei sfide del training center».
Dalla home, accanto a Partita singola: si tocca una sfida e si è subito in acqua. Tecnica: Rigori, In porta, Finta e tiro. Tattica: Uomo in più, Controfuga, Ultimo attacco. Tre stelle e il record personale per ognuna, che restano sul telefono.
È il gioco vero, con le stesse regole e gli stessi tasti della partita: si parte dalla scena giusta e il tentativo finisce con il gol, la palla persa o il tempo; poi si ricomincia da capo. In Finta e tiro un gol vale 1 punto, 2 se il portiere ha abboccato.
Si gioca con la squadra scelta in Partita singola, sempre a difficoltà e arbitro Normali, così i record si confrontano. In alto un pallino per ogni tentativo; niente cambi, time-out, replay e telecronaca.
Stelle misurate con dita finte e con il computer (`strumenti/sonda-sfide.mjs`): con le dita finte Rigori 5,1–7,7 su 10, In porta 2,1–3,1 su 10, Finta e tiro 5,9–8,8 su 20, Controfuga 1,3–2,7 su 6; al computer Uomo in più 2,7 su 5 e Ultimo attacco 2,1 su 5. Tre stelle si prendono con 9, 5, 14, 5, 4 e 3.
La partita normale non cambia: la telecronaca conta le stesse azioni di prima (672).
Verifiche: lint, prova nuova `npm run allenamento` e circa 90 prove vicine ai file toccati. La serie completa gira nella CI; l’esito viene aggiunto qui quando finisce.
Non fatto: le altre sfide proposte (tiro al volo, palombella, uomo in meno, contro la zona a M…). Le soglie delle stelle vanno provate da Ale con il dito vero.
