# Verifiche v1.03 — accesso alla telecronaca

Base main `bb9da9f` (PR85/v1.02 pubblicata), branch `codex/v103-telecronaca-opzioni`. La correzione è circoscritta alla visibilità dell’opzione, con audio ancora opt-in.

## Prova mirata

[Integrazione](integrazione.json) e [log](integrazione.log): PASS. Tre stati: disabilitazione esplicita anche con preferenza salvata vera, URL normale con voce spenta e click reale di attivazione/disattivazione, voce attiva senza flag di abilitazione. Nei primi due casi nessun download prima del consenso. Simulazione30s identica:14corpi,417RNG, palla/statistiche conservati,67chiamate/148.999triangoli. Attivazione prepara26clip, spegnimento rimuove il runtime. Gol/replay e3eventi nativi senza rete, pausa/on-off, zero richieste esterne.

Foto ispezionate: [Opzioni nell’URL normale, voce spenta](opzioni-senza-parametri.png), [Opzioni attive](opzioni.png). Il test esercita Home → Opzioni senza aggiungere il parametro che nascondeva il bug.

## Suite e CI della revisione

Le verifiche generali locali e la CI del commit pubblicato sono eseguite separatamente da questa prima prova; i loro esiti finali sono indicati nella PR sull’ultimo SHA. Le sei gare standard sono eseguite una volta in CI. Il confronto immagini non va dichiarato verde se presenta gli scarti già documentati verso i riferimenti; questi e le tolleranze restano invariati. Una sola istanza Chromium pesante per ambiente.

Nessuna nuova generazione TTS, modifica ad asset o misurazione di FPS su iPhone fisico. Nessun merge/deploy.
