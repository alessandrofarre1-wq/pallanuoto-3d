# Verifiche v0.94

Base main `db79a335` (PR76). Le fonti della build finale e i dati grezzi sono fissati in `provenienza.json`. Gli esiti completi della CI e delle prove locali sull’ultimo SHA sono riportati nella PR. Non si attribuiscono i risultati di un candidato al codice successivo.

## Prove mirate

- Mira umana: [prima](mira-prima.json), [dopo](mira-dopo.json). 56 scene di profondità e 300 puntamenti in pixel, due direzioni e schermi 844/667. Esatti 54/100→92/100; distinti con errore±7° 98/126→126/126; tutti gli errori±7° 112/200→163/200. Non è una precedenza fissa alla boa: due compagni quasi in fila restano ambigui.
- [Falli e autobattuta](fallo.json), [log](fallo.log): 38/38, nessun errore browser; nessuno spostamento al fischio, altri giocatori ancora mobili, arretramento massimo 1,051 cm per frame nel caso misurato (prima 90 cm istantanei), divieto di tiro anche fuori6m dopo autobattuta, autopresa e nuova ripresa distinte.
- [Finali](finali.json), [log](finali.log): 74/74, due squadre e timeout realmente eseguiti nel RAF con ripresa e cronometro fermo. Aumento dei contrasti del solo marcatore vicino, senza extra da dietro/palla alta, con controllo umano e schema conservati.
- [Speciali](speciali.json), [log](speciali.log): 32/32, tocchi trusted su TIRO/PALOMB con la levetta ancora attiva. Gli speciali partono anche dopo la vera verticalizzazione/riduzione di velocità; tenuta0,8s→tiro normale potenza≈0,889. Tasto oltre il confine6m, durante finta e nascosto durante passaggio; difensore rientrato può togliere lo speciale, autobattuta lo vieta.
- [Boa](boa.json), [log](boa.log): 16 geometrie, 8 girate fisiche/rig (4 con boaHold ogni frame), 4 confronti accoppiati, 8 rientri, 8 autobattute e 4 conclusioni prima della sirena (48 casi). Apertura dopo 0,32981m, massimo passo0,01579m, distanza minima0,95042m; finestra mantenuta67frame. Le prove isolate non sostituiscono una partita con difensore mobile.
- [Schemi](schemi.json), [log](schemi.log): preparazione P prima del taglio, due sbocchi, controllo e annullamenti, P anche CPU, secondo schema differente e massimo2, quattro layout con notch e tocchi/scorciatoie reali. I casi geometrici non integrano da soli il movimento.
- Ritmo: letture del piano finale, memoria alimentata da doPass, rilasci dinamici con nuovo taglio/linea chiusa, 12 scene nel RAF e confronto vivo pari/−2 a30s con difensori mobili, falli e riprese conservati. Nessun obbligo di gol, nessun aumento di potenza/velocità.

## Fasi e correzioni dei test

Le prime selezioni sono conservate nei log: 10/10 mirate e 3/3 mira finale; dopo la correzione del rilascio, 10/12 con fallimenti integrazione/ritmo, poi 2/3 (ritmo corretto). Il confronto vivo si fermava erroneamente al primo fallo: ora prosegue attraverso la ripresa senza escludere falli o cambiare il seme.

[Traccia della diagonale](candidato1/diagonale-fixture.json): nel positivo legacy il difensore della boa era immobilizzato nel vecchio corridoio dopo che la boa si era spostata. La linea era libera alla scelta ma chiusa al rilascio: guardia corretta. Si è spostato soltanto quel terzo difensore davanti alla nuova boa, mantenendola realmente marcata; nuova precondizione, vantaggio2,25m, casi chiusi e assert originali conservati. Integrazione A/B/C/D completa poi PASS.

La prima fixture multitouch ometteva il dito senza terminarlo: carica fino0,9s e finta anziché il breve tocco. Il protocollo effettivamente verificato usa touchEnd con il dito da rilasciare; gli eventi trusted e la levetta attiva sono ora asseriti. Nessun pin di velocità/assetto e nessun override di input.

Il test del busto assumeva prima coseno<−0,5, poi un asse completo identico. La posa originale protegge la palla ruotando lateralmente±1,2rad secondo il difensore vicino: un vincolo sull’asse completo avrebbe imposto un cambiamento artistico vietato da Ale. Confronto causale con/senza secondo marcatore: stesso tiro di spalle/fronte fisico−1, coseno reale verso porta−0,362357754 in entrambi; scarto di proiezione≤5e−16. Delta laterale2,4rad registrato nei dati, non nascosto. Asset/rig/pose invariati.

L’ultima selezione di sei suite aveva solo il tocco P non riuscito perché la fixture lasciava il menu sopra la partita. Si avvia ora la partita vera e si asserisce l’hit prima del tap; nessun click forzato. La riprova schemi è separata dal primo 5/6.

## Chiusura locale e correzioni

Il giro completo ha concluso 76 PASS/5 FAIL su81: tre harness isolati non importavano più tutte le dipendenze reali; gameplay ha rilevato un tiro rilasciato nonostante la pressione arrivata durante il gesto, centroboa una girata fisica che superava il vecchio limite2,4s. Aggiornati solo gli import/stub neutri dei tre harness (assert e fisica invariati); doShoot rivalida la pressione, girataDurata passa a3s senza cambi geometrici. La boa CPU vicino alla sirena conclude di spalle anziché avviare una nuova girata. Aggiunte4scene D/S×direzione con rilascio effettivo prima del termine.

Riprova della build aggiornata: **12/12 PASS**, incluse tutte le cinque suite fallite, integrazione A/B/C/D, replay, aspetto/gioco, speciali, boa, ritmo e cambi. Log separati in locale-primo/ e riprova-definitiva.log: non è un singolo81/81. Gambe finali fuori acqua0/8136verticale,0/4515nuoto,0/1461intermedio. Nessuna modifica a GLB/rig/pose o alle soglie storiche.

## Partite e immagini

Due gare accoppiate per versione, ITA–HUN, semi33/40, quattro tempi da180s. RAF originale a60Hz e rig aggiornato a ogni tick, solo GPU soppressa eccetto le foto; nessuna palla, posizione o scelta di gioco imposta. Campione diagnostico, non bilanciamento generale8/16. Le sei gare standard restano alla sola CI finale.

[Baseline](sonda-prima.json). Il [primo candidato](candidato1/confronto.json), precedente alla correzione callback e all’ampliamento richiesto da Ale, riduceva sovrapposizioni/ritorni ma la sua [sequenza](candidato1/sequenza.json) mostrava un passaggio anticipato a7,7m senza vantaggio e nuovi ritorni rischiosi. Nessun tiro in quella sequenza: non è uno schema riuscito e non è il finale.

Il [candidato2](candidato2/sonda.json) era precedente alle ultime guardie di pressione/girata; dati e provenienza conservati separatamente. Il confronto seguente usa il codice definitivo.

[Finale](sonda-finale.json), [log](sonda-finale.log), [confronto](confronto-sonda.json):

| Misura sulle due gare | Main v0.93 | Finale v0.94 |
|---|---:|---:|
| Passaggi totali | 977 | 850 |
| Ritorni senza progresso | 259 (26,51%) | 197 (23,18%) |
| Passaggi con meno di3s utili | 25 | 10 |
| Scadenze di azione | 1 | 0 |
| Coppia sotto1m, quota attacco schierato | 5,21% | 6,32% |
| Coppia sotto1,6m | 18,98% | 18,58% |
| Entrate/ricezioni/tiri associati | 73/2/1 | 71/3/2 |
| Blocchi/tocchi fisici/tiri associati | 25/0/1 | 32/19/0 |
| Servizi alla boa | 85 | 78 |
| Gol/tiri | 25/57 | 28/70 |

**Limite residuo:** i32blocchi hanno prodotto19contatti ma nessuna ricezione/tiro direttamente associati nel campione finale. Il candidato2 ne aveva2tiri: non si trasferiscono al finale né si dichiara risolto ogni blocco. La preparazione e le uscite sono verificate nelle scene mirate; efficacia e distribuzione restano da valutare con Ale.

Non tutti gli indicatori migliorano: la vicinanza sotto1m aumenta in percentuale, e i servizi alla boa diminuiscono; il campione include i nuovi blocchi ma la metrica non distingue contatti utili da affollamenti. Nessuna promessa di risolvere ogni situazione o il bilanciamento. Conversione43,86%→40,00% nel piccolo campione; non si modificano mira/potenza per farlo sembrare migliore. Semi33 e40 distinti nei dati, nessuna partita scartata.

[Cinque foto finali](../../immagini/v094/), già ispezionate: Carnesecchi entra e Ferrero tenta un blocco reale; c’è contatto al+1sRAF (0,28s di gioco per una breve ripresa), poi il blocco si scioglie. La palla va alla boa e viene scaricata, stesso possesso in tutti5gli scatti: non sono una ricezione del tagliante o un tiro riuscito. Nei dati delle due gare si osservano2tiri dopo3ricezioni in entrata e nessuno associato al blocco. Regia e rig reali, nessuna posizione/passaggio imposti. Foto diagnostiche960×540:55–56chiamate/146320–146336triangoli,14corpi.

Le foto finali seguono una vera azione senza fermare rig o imporre esiti; canvas senza HUD, camera originale. Dati, esito e costi della sequenza sono distinti dai confronti delle immagini storiche. Riferimenti e tolleranze delle immagini conservati: si ispezionano gli scarti, senza sovrascriverli per ottenere verde. La CI usa già dal main screenshot non bloccanti.

Budget vincolante: iPhone sempre<100chiamate/<150000triangoli, anche due cambi/replay,14corpi completi. Non sono FPS misurati su un iPhone fisico. Nessuna nuova prova facciale. Nessun merge/deploy.

## Aspetto, budget e immagini finali

Aspetto/gioco e sei viste PASS. iPhone844/667:59chiamate/132388triangoli; due cambi REALI simultanei68/139200 (14corpi+2comparse), replay massimo49/136678. Fotogrammi della sequenza diagnostica55–56/146320–146336,14corpi. Limiti di Ale rispettati, senza stimare FPS su telefono fisico. [Log due cambi](tiro-budget.log), [replay](riprova-replay.log), [sei viste](aspetto-foto.log).

`npm run verifica -- --partite=0` finale: qualità/tornei PASS; **confronto immagini bloccante FAIL su5/5**, tutte ispezionate. Scarti4,78%menu,0,74%scatto,56,36%azione,34,26%/34,95%iPhone. [Log](verifica-finale.log), [confronti](../../immagini/v094/confronti.jpg), [sei viste](../../immagini/v094/aspetto.jpg). Menu/scatto mostrano le differenze storiche già documentate; le azioni divergono anche per la nuova IA. Nessun riferimento/tolleranza sovrascritto, nessun aggiornamento richiesto o bypass: CI conserva l’opzione non bloccante già su main. Le sei partite standard si eseguono solo nella CI finale; esito reale dell’ultimoSHA nella PR.
