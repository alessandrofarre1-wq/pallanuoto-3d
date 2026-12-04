# Verifiche v1.04

Le misure allegate appartengono al candidato finale per il runtime, prima del giro completo. Non sommare questi casi per inventare una suite unica.

- `densita.json`: una sequenza CPU di 120 s osservata da due regie; durata delle registrazioni reale, uscita temporizzata. 5 → 23 chiamate, senza sovrapposizioni; nessun intervento B in questo campione.
- `integrazione.json`: tre stati del flag/Opzioni, 30 s identici, 58 decodifiche reali, gol/replay e tre funzioni native offline, CPU dei poll. Rete esterna assente.
- `core.log`, `adapter.log`, `runtime-storico.log`, `continuita.log`, `lint.log`: esiti delle suite mirate, asset storici invariati e nuove guardie.

Le suite complete obbligatorie (`lint`, `prove`, `verifica`, `aspetto`) e l'intera CI sull'ultimo SHA sono in corso al momento della preparazione di questo registro. Gli esiti reali finali e i link ai workflow vengono aggiunti alla descrizione della PR, senza dichiarare verde un passaggio ancora pendente. Le sei gare standard si eseguono una sola volta nella CI; il confronto immagini locale usa `--partite=0`. Soglie e riferimenti screenshot restano invariati. Una sola istanza Chromium pesante in locale.

FPS e memoria su iPhone fisico, ascolto esteso e regia nelle intere competizioni restano da valutare. Le misure automatiche non certificano la resa professionale della telecronaca.
