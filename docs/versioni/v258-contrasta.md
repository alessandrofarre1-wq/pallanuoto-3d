# v2.58 — CONTRASTA: due tocchi di braccio, il terzo salta

Richiesta di Ale (29/12): «Non mi piace tanto il saltello che fa un giocatore in difesa per attaccare la palla, perché se lo faccio tante volte, salta sempre».
**Primi due tocchi**: il corpo resta fermo, si alza solo il braccio e scende verso la palla. **Terzo di fila**: chi difende salta e, quando la mano arriva, ruba la palla se è messo bene, altrimenti è fallo. Se l’altro l’ha già data via il salto va a vuoto, senza fallo.
**Messo bene** vuol dire dalla parte della mano che tiene la palla, non da davanti né da dietro. Dopo due tocchi il bordo del tasto e l’anello sulla palla diventano oro.
Numeri: messo bene chi gioca la ruba 7 volte su 10, da davanti 1-3 su 100, da dietro mai. Il computer ha la stessa regola ma ci riesce 2 volte su 10: con 7 rubava 14 palle a partita invece di 6.
Otto partite simulate, per squadra, prima e ora: palle rubate 5,9 e 8,0; espulsioni 8,8 e 8,0; falli 41 e 32; gol 16,4 e 17,3; azioni in parità perse 18% e 21% (reale 20%).
Verifiche in locale: lint pulito e 120 prove superate, fra cui `npm run contrasta` (nuova). La serie completa gira su GitHub.
Corretto anche un difetto vecchio: chi tornava di colpo verso la palla girava il corpo quasi di un giro intero in un attimo. Dieci prove dipendevano da poche azioni o da un solo momento: precisate, con i numeri di prima e di ora in [decisioni](../decisioni-superate.md).
Non fatto: il salto usa sempre il braccio già alzato, anche quando la palla è dall’altro lato.
