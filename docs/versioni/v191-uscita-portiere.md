# v1.91 — Il portiere esce a comando sulla palla in acqua
Richiesta di Ale: «Forse ha senso prevedere un tasto per far uscire il portiere nel caso di passaggio in acqua in controfuga».
Cosa cambia: quando un avversario è scappato compare il tasto PORTIERE, dove in attacco c’è PALOMB. (L da tastiera, Y dal controller). È viola se si può uscire, oro se uscendo adesso il portiere arriva primo.
Le tre possibilità: al momento giusto prende la palla; tardi la porta resta scoperta; troppo presto chi passa lo vede e può non lanciare.
Senza toccarlo il portiere fa come prima. Il computer rischia di più quel lancio solo contro chi gioca, se no il tasto non servirebbe mai.
Corretto un difetto della v1.82: chi è scappato si raddrizzava all’arrivo della palla, rallentava e la palla gli scivolava via davanti. Ora ci nuota sopra.
Numeri (controfughe preparate): il tasto diventa oro in circa 3 lanci su 10 e lo resta 0,8 s; toccato entro 0,4 s la prende il portiere 9 volte su 10, dopo 0,6 s 8 su 10; se non è oro 2 su 10. Senza toccarlo i gol sono 44 ogni 100 controfughe, prima 42. In partita il tasto compare da 2 a 5 volte in quattro tempi da 4 minuti.
Equilibrio in 12 partite fra computer: gol 16,9 a squadra (prima 18,0), tiri in gol 38% (42), superiorità trasformate 46% (52), palle perse in parità 16% (20): differenze nella variazione normale di 12 partite.
Prove: nuova `npm run uscita-portiere`; `passaggi-acqua` controlla anche la nuotata sulla palla, `comandi-interfaccia` il tasto sullo schermo. La serie completa gira nella CI della PR.
Non fatto: una sfida nel Training center per provarlo quando si vuole; in «Rientro in difesa» il tasto non compare, perché lì la palla arriva sempre alla mano.
