# La telecronaca in partita

La v2.19 usa i 15 SRT condivisi da Ale, con 17.454 blocchi di sottotitoli. [Fonti ed esempi con il minutaggio](riferimenti-televisivi.md).

[Ascolta 44 secondi del mix della partita, dal primo possesso alla parata di Vogel](diretta-in-vasca.mp3). La registrazione proviene da Web Audio in Chromium, con le voci e il suono della vasca ai livelli del gioco. [Misura della continuità del parlato](continuita.md).

## Cosa cambia all’ascolto

- Sul tiro, «Beduina!» o «Palombella!» può identificare subito il gesto. Sulla parata, il nome è quello del portiere. Un rimbalzo della stessa palla conserva l’identità del tiro.
- Dopo una respinta che torna all’attacco, «Gol sulla ribattuta!» racconta entrambe le conclusioni. Per «Due tiri, due parate. Ora la palla è sua» serve anche la presa del portiere sul secondo tiro. Orus entra quando la prima voce ha concluso e c’è spazio prima della ripresa.
- In «gliela ridà subito», chi riceve A→B deve restituire la palla ad A entro due secondi di gioco e A deve riceverla. La boa che scarica sul perimetro è quella che occupava davvero il posto centrale al rilascio, anche dopo una rotazione.
- L’1–0 è un vantaggio. Per sentire «E sorpasso!» l’altra squadra deve essere stata avanti prima del pareggio. La lettura «C’erano almeno due palloni da recuperare» richiede l’intera sequenza di gol. Le letture del finale punto a punto richiedono l’ultimo minuto dei tempi regolamentari.

## Verifiche

Le **1.266 nuove incisioni** contengono 46 minuti e 39 secondi di voce e occupano 34.014.072 byte. Algieba ne interpreta 1.105 e Orus 161. I file sono brevi registrazioni di una battuta o di un suo elemento, con voce, soggetto e condizioni di utilizzo. Due registrazioni della stessa voce possono descrivere due aspetti della stessa azione. Ogni file MP3 è verificato per durata dei frame, frequenza, canali e integrità rispetto al WAV originale di fal.ai. [52 azioni mirate](../../../src/telecronaca/dati/azioni-live218.json) · [1.030 letture e incisi di partita](../../../src/telecronaca/dati/diretta-estesa218.json) · [184 dettagli da abbinare alla stessa azione](../../../src/telecronaca/dati/raccordi218.json).

Sul banco Italia–Ungheria sono disponibili **15.823 battute distinte**, 185 autonome e 15.638 composte. Di queste, 15.396 riguardano il passaggio e 427 gli altri eventi. Nelle finestre temporali misurate in una sola partita il banco ammette 6.723 alternative. Il conteggio prende in esame i fatti che la regia può osservare, i termini già usati nella prima parte, il soggetto, la durata effettiva dei file e il tempo utile rimasto nell’azione. I cambi di cognome, punteggiatura o punteggio sono esclusi. La prova distingue le opzioni verificate nelle finestre temporali di una partita registrata dalle ulteriori opzioni su possessi controllati. [Conteggio completo, distribuzione ed esempi](repertorio-senza-nomi.json) · [Confronti sulle stesse partite](confronto/README.md).

Gli scenari dell’osservatore includono doppia superiorità, cambio di ruolo della boa, perdita del possesso, rigori di spareggio e storia del punteggio incompleta. Nelle prove di regia tutte le 161 letture tecniche possono seguire un fatto realmente disponibile. Su sette situazioni ripetute con sette semi e col catalogo completo, ciascuna delle sette letture tecniche esaminate è uscita in tre prove. [Osservatore](../../../tests/telecronaca-adapter-v101.mjs) · [Registrazioni e dialoghi](../../../tests/diretta-registrazioni.mjs).

Nel caso controllato con Web Audio, toccando Salta circa 200 ms dopo l’inizio di «Pallone in fondo alla rete!», la voce sulla versione precedente si fermava al tocco. Ora arriva a 1.490 ms su 1.490. La stessa prova verifica che muto e pausa fermino subito la voce e misura un solo canale vocale attivo. [Prova di continuità in Chromium](../../../tests/telecronaca-chiusure-v203.mjs).
