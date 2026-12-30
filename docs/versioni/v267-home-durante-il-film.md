# v2.67 — La home si prepara durante il film

Da unire dopo la #247 (v2.66). Il gioco usa il tempo del film di apertura per preparare la home. Quando il resto del video è in memoria, il browser può anticipare a bassa priorità il download del codice del menu e dei suoi stili.
Il logo è disponibile dal primo caricamento. Con risparmio dati o connessione segnalata come lenta il gioco dà precedenza al film. Il 3D si avvia alla chiusura del lettore, anche se si sceglie «Salta intro».

Dietro al film si preparano anche i pulsanti «Continua», con squadra e prossima avversaria, e il conteggio dei trofei. Il primo tocco su un torneo salvato apre direttamente quel torneo.

In una prova a cache vuota su Chromium, con una rete simulata a 16 Mbit/s, i dati di codice e stili ancora da trasferire dopo la fine del film sono scesi da 3,79 MB a zero. Il tempo di avvio del 3D dipende dal dispositivo. La texture del pallone usa un canvas leggibile dalla CPU. Anche in navigazione privata WebKit può riusare i file anticipati e riprovare una richiesta fallita.

Prove locali con Chromium e WebKit su profilo iPhone 14 Pro simulato, oltre a build, lint e controlli di apertura, Home e tornei.
