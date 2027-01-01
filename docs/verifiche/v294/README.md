# Prepartita e telecronaca in acqua

## Durata del prepartita

Sono gli stessi sei abbinamenti prima e dopo, con i file del gioco misurati con ffprobe. Nella versione precedente la partita iniziava a 66 s per tutti. Nella prova a 60 Hz il prepartita commentato dura in media 18,75 s, di cui 18,49 s di parlato. Il fischio segue la fine della voce.

| Partita | Parlato | Durata prepartita |
| --- | ---: | ---: |
| Pro Recco–Brescia | 18,17 s | 18,43 s |
| Pro Recco–Savona | 14,09 s | 14,35 s |
| Ferencváros–Pro Recco | 19,73 s | 20,00 s |
| Italia–Ungheria | 19,63 s | 19,90 s |
| Italia–Croazia | 21,48 s | 21,75 s |
| Spagna–Grecia | 17,81 s | 18,07 s |

Con la telecronaca disattivata il riscaldamento dura 33,6 s e si può saltare.

Il tempo dal tocco sul menu comprende anche i caricamenti e varia con il dispositivo. Nel percorso completo Pro Recco–Savona in Chromium, con un servizio su Cannella, la coda dopo la voce è stata di 0,18 s.

## Passaggi e cinque alto

![Il passaggio dal caricamento alla presa e l’incontro sul bordo con cinque alto e basso](passaggi-e-cinque.webp)

I sei fotogrammi vengono dalla partita in Chromium. I tre del palleggio mostrano un dettaglio della ripresa.

Nel gruppo che palleggia ci sono sei passaggi nei primi cinque secondi. Fra le stazioni la palla viaggia a circa 12 m/s. La prova separa il tempo per ricevere e caricare dal tempo di volo.

Nel cinque alto il bacino oscillava di 7,16–7,33 cm. Ora l’escursione è di 2,15–2,32 cm. I palmi arrivano a meno di 1,5 cm l’uno dall’altro. Il banco locale sui due modelli, otto serie da 420 pose per versione a 60 Hz, misura 0,312 ms prima e 0,327 ms dopo per elaborare le pose di un fotogramma. Questa misura esclude il disegno su GPU.

La prova di partita fissa `npm run tempi` ha ripercorso 3.600 fotogrammi di Italia–Ungheria col medesimo punteggio di 1–1. I millisecondi per fotogramma, dalla v2.93 alla v2.94, passano da 103,59 a 33,88. Per la sola partita si passa da 6,16 a 2,32, per le pose da 72,39 a 23,36 e per la preparazione del disegno da 18,23 a 5,59. La macchina condivideva più lavoro durante la prima misura, quindi il confronto risente del carico. Gli FPS sul telefono restano da misurare sul dispositivo.

## Nuovi precedenti

[Ascolta il prepartita di USA–Giappone dal gioco](usa-giappone.mp3). Il mixer ha riprodotto per intero i 13,872 s del servizio su Ben Hallock ai due metri. Dal menu al countdown sono trascorsi 37,19 s sul banco software a freddo, compreso il caricamento. La coda dopo la voce è stata di 0,10 s.

I 26 servizi riguardano 18 confronti. In 16 di questi il gioco non aveva ancora un servizio registrato a due voci. I cinque duelli richiedono entrambi i protagonisti convocati. Per le cinque interviste i cronisti riportano l’episodio con parole proprie. I 34 collegamenti ad articoli e referti sono nei Crediti. Le incisioni di fal.ai durano complessivamente 7 min 5 s. Nella verifica di rotazione la regia ha scelto tutti i 479 servizi di archivio, compresi i 26 nuovi, tra 315 confronti.

## Dai filmati di Ale alla diretta

In Roma Vis Nova–Ortigia (22:21–22:35) la seconda voce spiega chi si è mosso per il raddoppio e quale spazio si è aperto. In Pro Recco–Brescia (7:13–7:32) la prima voce segue il ricevente, il primo difensore e il secondo uomo prima del passaggio seguente. I tempi si riferiscono ai sottotitoli condivisi da Ale.

Il gioco osserva chi passa e chi riceve. Per chiamare il raddoppio conta i due difensori entro 1,2 m al rilascio e lo spazio di almeno 3 m alla ricezione. Per chiamare l’uno-due in avanzamento il primo passatore deve riprendere la palla almeno 2 m più vicino alla porta. Per i tre passaggi di fila occorrono quattro giocatori diversi nello stesso possesso. Sono condizioni verificate contro entrambe le direzioni di attacco in `tests/telecronaca-adapter-v101.mjs`.

## Un tempo intero nel browser

[Ascolta Pro Recco–Brescia (4:19)](pro-recco-brescia.mp3) · [Segui le battute con i tempi del mix](cronologia.md).

Il primo tempo CPU contro CPU, da tre minuti di gioco, è terminato 0–0. La sonda ha registrato l’uscita WebAudio di Chromium dal countdown alla coda della sirena, con i rumori della vasca. La telecronaca era su «Il giusto» e l’archivio vocale partiva a freddo. Il banco ha disattivato il disegno per misurare l’audio.

Tutte le 69 incisioni avviate sono arrivate in fondo. Il confronto con gli MP3 ha ritrovato ogni voce nel mix, con una correlazione minima di 0,907. Un secondo controllo ha trascritto l’intera registrazione. A 1:37 Orus spiega la marcatura sul ricevente. A 4:06 si sente la nuova chiamata di Algieba «Dà palla e la ritrova più avanti». La correlazione di questa battuta è 0,974. Nel tratto da 1:02 a 1:23 si sentono ancora più cognomi di fila.
