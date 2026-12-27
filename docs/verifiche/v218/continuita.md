# Continuità della voce in partita

Nella prima acquisizione Chromium di 125 secondi sono partite 32 registrazioni. Ventinove sono arrivate in fondo e tre si sono fermate durante il parlato. Per individuare le parole perse abbiamo confrontato la posizione di stop nel grafo Web Audio con il PCM decodificato dagli stessi MP3.

| Battuta | Uscita / durata del file | Cosa stava accadendo |
| --- | --- | --- |
| Riceve marcato. | 0,700 / 1,385 s | Arriva un’espulsione. Il rilevatore tratta come punto di uscita la pausa di circa 90 ms tra verbo e complemento. Dopo lo stop rimangono circa 0,49 s di segnale vocale. |
| C’è il provvedimento, deve uscire. | 0,895 / 1,890 s | La sanzione viene chiamata con il gioco vivo e circa sei secondi di possesso. Il cambio di punteggio richiede la voce per il gol. La dissolvenza lascia fuori circa 0,77 s di parlato. |
| Taglia la vasca con il passaggio. | 1,114 / 1,760 s | Il tiro e poi il gol seguono il passaggio. La regia cede la voce lasciando fuori circa 0,55 s di parlato. |

Il giocatore sente la registrazione già iniziata fino in fondo quando è breve e resta una coda circoscritta. Il massimo tempo audio concesso in questi casi è 1,06 s per il gol e 1,26 s per l’altro esito urgente. Per le letture lunghe continua a valere la ricerca di una pausa, con dissolvenza di ripiego per annunciare la rete. In gioco vivo, con sette secondi di possesso o meno, la regia privilegia una registrazione di sanzione pronta entro 1,4 s e applica lo stesso spazio all’eventuale secondo frammento. Il comando utente di pausa, il muto e il cambio partita conservano la precedenza immediata.

I test riproducono gli MP3 effettivi di «Riceve marcato» e «Taglia la vasca con il passaggio». Un test separato porta un gol a 510 ms dall’avvio della registrazione breve di espulsione. Il gol attende il termine del primo file, poi entra come prossimo intervento.

In Chromium i due MP3 sono arrivati entrambi all’ultimo campione, con code rispettivamente di 1,195 s e 1,030 s dopo la richiesta. Sul controllo con una frase più lunga, il gol ha ottenuto la voce dopo 295 ms di regia. Il grafo ha mantenuto una sola voce attiva. Nel test separato del mix, l’applauso è sceso al 15% della sua ampiezza e la presa della palla al 48% durante la voce. Il fischio ha conservato il proprio livello.

## Verifica su una partita avviata dalla build di produzione

Chromium ha registrato 125,05 s di orologio reale, con 107,30 s di simulazione, replay attivo e risultato 0–1. Sono partiti 40 file, 37 della prima voce e tre della seconda. L’ultimo era ancora in corso quando la registrazione è terminata ed è escluso dal denominatore.

| Esito dei 39 file osservati fino allo stop | Conteggio |
| --- | ---: |
| Riprodotti per intero | 38 |
| Cancellati nell’attacco silenzioso del file | 1 |
| Interrotti dopo l’attacco del parlato | 0 |

Il file cancellato conteneva «Prova la palombella». Dopo il rilascio sono arrivati traversa e gol. La sorgente è stata fermata a 89 ms su 1,290 s. Sul medesimo PCM il primo campione che supera il picco di ampiezza 0,025 del rilevatore cade a 253 ms. Prima dello stop il picco assoluto è 0,00545 (−45,3 dBFS) e il livello RMS è −57,0 dBFS. La finestra ha quindi registrato un’interruzione del file prima della prima parola. La chiamata di rete è entrata 53 ms dopo il segnale. Il player ha registrato sei chiusure a file intero, una su silenzio e zero dissolvenze urgenti.

Le due acquisizioni reali hanno sviluppato azioni diverse, con quattro reti nel primo campione e una nel secondo. Il confronto sui tre tagli originari usa gli MP3 e gli scenari temporali ripetibili descritti sopra. Il campione finale misura il comportamento della build in tempo reale sul dispositivo audio di Chromium.
