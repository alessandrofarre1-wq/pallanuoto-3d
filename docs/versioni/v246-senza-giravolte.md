# v2.46 — Chi difende non fa più giravolte
Ale il 28/12: «Quella giravolta che viene fatta per non perdere la marcatura non mi convince molto. Al massimo la lascerei sul difensore di boa quando in pressing rimane dietro la boa».
**Il giro dopo l’affondo** (v2.43) resta solo a chi marca il centroboa in pressing ed è rimasto dietro di lui. Tutti gli altri, se mancano la palla, si raccolgono e restano sull’uomo.
**Le altre giravolte**: chi difende si girava sempre dalla parte più corta, anche dando le spalle al suo uomo, e in tre volte faceva un giro intero. Ora vicino al suo uomo si gira passando davanti a lui, e lontano sceglie la parte con cui alla fine si è girato di meno.
Numeri, due partite di 90 secondi: chi difende è di spalle al suo uomo il 2,9% del tempo in cui gli è vicino (prima 24,7%); giri interi 4 (prima 16, più 4 ritorni a dorso, tutti di chi non marcava il centroboa). Quelli rimasti sono cambi di direzione a nuoto.
È solo disegno: la partita simulata è identica a prima.
Verifiche in locale: lint, la prova nuova (`senza-giravolte`), 54 collegate ai movimenti e al tiro e le 42 senza browser, tutte passate; partita simulata identica a prima. `ritorno-dorso` e `alza-video` aggiornate, il perché è in `decisioni-superate`. Le altre girano nei controlli della PR.
Non fatto: la girata del marcatore del centroboa come nel video, che è il prossimo passo. Parte dalla v2.45 (PR 226), da unire prima.
