> Rettifica v1.24: le formulazioni burocratiche non erano tutte eliminate e alcune venivano pronunciate in partita. Questa revisione verificava soprattutto fatti e corrispondenze, non certificava naturalezza editoriale/acustica. Vedere [audit effettivo della regia](audit-regia-v124.md).

# Audit editoriale v1.23

Revisione del 13 dicembre 2026: **1.910 nuove frasi intere**, distribuite in **159 gruppi contestuali e 43 tipi di evento**. Ogni gruppo mantiene evento, voce e fatti richiesti; le varianti non sono frammenti da concatenare. Il piano conserva le 390 frasi già registrate e riusa le **477 chiamate nominali**, conteggiate separatamente.

| Voce | Frasi precedenti | Nuove | Obiettivo dopo importazione |
| --- | ---: | ---: | ---: |
| Algieba, descrizione dell'azione | 300 | 1.310 | 1.610 |
| Orus, commento tecnico | 90 | 600 | 690 |
| Totale frasi | 390 | 1.910 | **2.300** |

Le tre sorgenti editoriali sono congelate nel [piano audio](piano-audio-v123.json) e nel [consenso del lotto](approvazione-v123.json). I loro SHA-256 integrali sono riportati in entrambi i documenti: nessuna correzione di testo può essere applicata alle clip senza aggiornare esplicitamente il piano.

| Sorgente | Gruppi | Frasi | SHA-256, prefisso |
| --- | ---: | ---: | --- |
| [Azione](repertorio-v123-azione.json) | 44 | 640 | `d0c3e8f3d2ba6e9b` |
| [Contesto](repertorio-v123-contesto.json) | 65 | 670 | `c0f5891a3cafd2843` |
| [Tecnica](repertorio-v123-tecnica.json) | 50 | 600 | `6a157bfc8dd273b8` |

La revisione ha eliminato formulazioni burocratiche e commenti sul processo di valutazione: Orus parla di mano, gomito, busto, gambe, misura del tiro e presa del compagno. Algieba descrive ciò che è accaduto; Orus sviluppa un punto tecnico pertinente. Un principio generale, espresso con «deve», «può» o una condizione, non certifica che l'esecuzione appena vista fosse corretta in ogni dettaglio.

Questi quattro estratti sono presenti nelle sorgenti finali:

| Voce e gruppo | Testo |
| --- | --- |
| Algieba, `v123:azione:shot:polso` | «Il tiro viene via di polso.» |
| Algieba, `v123:contesto:muro-difensivo` | «Il tiro incontra il braccio del difensore.» |
| Orus, `v123:tecnica:polso` | «Nel colpo di polso, il controllo delle dita completa la spinta.» |
| Orus, `v123:tecnica:torsione` | «Nella torsione, il busto deve guidare il braccio senza trascinarlo fuori linea.» |

Le prime due chiamate richiedono rispettivamente il gesto di polso al rilascio e il contatto difensivo confermato. Le altre due spiegano un aspetto del gesto e richiedono il replay attivo del gol della stessa azione, più il gesto specifico congelato al rilascio. Il contatto del muro non viene trasformato in una conclusione fallita; l'analisi non inventa un gesto diverso da quello registrato.

La revisione semantica ha corretto questi casi concreti:

- **Contatti e recuperi:** il tocco di portiere o difensore non dimostra una parata conclusa o un tiro definitivamente respinto. L'annuncio nativo `Intercetto!` può comprendere anche un recupero dopo una respinta: le varianti non lo trasformano tutte in un passaggio avversario intercettato.
- **Cambi e rientri:** `Cambio` può provenire anche dalla gestione del pozzetto, con un giocatore escluso; annuncia la sostituzione senza inventare stanchezza o identità dei due giocatori. Un rientro confermato non basta a dichiarare automaticamente il ritorno alla parità numerica.
- **Serie di rigori:** un tentativo senza gol può dipendere anche dal tempo scaduto o da un'esecuzione interrotta. Le frasi generiche dicono che non c'è gol, senza affermare che il pallone sia stato tirato fuori o parato.
- **Mano e gesto:** destra e sinistra indicano la mano verificata al tiro, non quella con cui sarebbe stato ricevuto il passaggio. Un gesto riconosciuto non prova da solo la potenza, la precisione o l'efficacia di ogni movimento del corpo; un portiere fuori posizione non dimostra una finta subita o un salto anticipato.
- **Punteggio e statistiche:** parità, sorpasso, divario, terzo/quarto/quinto gol personale e serie di reti richiedono i fatti della stessa azione. Non si aggiungono percentuali, primati storici o confronti non disponibili. Le chiamate nominali riusano le clip esistenti, legate all'identità verificata; non si costruiscono nomi o numeri assemblando parole.

L'[originale v0.15](../../dati-sorgente/telecronaca/waterpolo7_telecronaca_v015.json) resta intatto: **798 frasi**, SHA-256 `bdf4519542bde9bbb6a0d415e74db9323c7855a238e2d27728a66fcf3f7944f3`. I suoi 15 riferimenti a sottotitoli sono fonti documentali, non attestazioni di ascolto audio o di frasi copiate da telecronache. I **174 temi storici non sono tutti coperti**: i 43 tipi del nuovo lotto descrivono il perimetro effettivamente agganciato, non l'intero archivio.

Ale ha autorizzato **circa 25 USD** per queste 1.910 clip con Algieba e Orus: [approvazione specifica](approvazione-v123.json). Il listino pubblico verificato è 0,045 USD per 1.000 caratteri; 384.193 caratteri comprensivi delle istruzioni producono il calcolo aritmetico **17,2887 USD**, che non è un preventivo finale garantito né una fattura. L'autorizzazione riguarda questo lotto e non produzioni future.

**Stato audio alla redazione: produzione in corso.** Questo audit riguarda testi, condizioni e corrispondenza delle sorgenti. Non dichiara completate le 1.910 registrazioni e non certifica naturalezza delle voci, qualità d'ascolto prolungato, resa su iPhone o risultati delle verifiche audio e di regia ancora da completare.
