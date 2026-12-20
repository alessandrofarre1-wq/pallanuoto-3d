# L’atleta in accappatoio

Il modello proviene da una generazione Rodin 2.5 di fal.ai del 30 novembre 2026 già presente nell’account di Ale. È l’ultima revisione dell’atleta in piedi con accappatoio bianco chiuso dalla cintura, capelli castani, piedi scalzi e dita separate. Il file originale contiene una singola mesh in A-pose, 50.000 triangoli, tre mappe da 2.048 × 2.048 e nessuno scheletro. [Render della generazione originale](https://v3b.fal.media/files/b/0ab49533/Y1A2IYbhlvqkNV5IED41D_render.jpg)

- Richiesta fal `01a22e01-4815-78c1-b0a6-089fc55705d6`, endpoint `fal-ai/hyper3d/rodin/v2.5`.
- SHA-256 del GLB originale `f7f0edca6ecf41b77fffa6c6d71e0a1ec6b8e3b2761cf52f8359734c9fbd4a0e`.
- [GLB incorporato nel gioco](../../../public/modelli/panchina-accappatoio.glb), 635.056 byte. La mesh vicina ha 2.800 triangoli, quella lontana 560. Condividono un atlante JPEG. La versione per le riprese ravvicinate conserva le cuciture UV del volto. La trama per la versione distante è stata ricampionata dalla superficie originale.
- La posa di riposo è seduta, con i piedi al suolo e il volto verso +Z. Tre pose addizionali descrivono il compagno che si alza con le mani separate, batte le mani e solleva un braccio. I piedi restano appoggiati anche durante le transizioni. I pesi di posa possono variare per ciascun compagno.
- L’attributo `_TESSUTO` delimita l’accappatoio fino a polsi, collo e orlo. Determina dove applicare i colori della nazionale. Le coordinate secondarie del petto permettono di collocare un piccolo stemma senza estenderlo su pelle, capelli o schiena. Il personaggio originale ha la testa scoperta.

## Il giocatore in costume e la testa delle riserve

Il [modello della panchina](../../../public/modelli/panchina-atleta.glb) deriva dal pallanuotista effettivamente in acqua, inclusi texture, paraorecchie, pesi delle ossa e articolazioni delle dita. Si rigenera con `node strumenti/prepara-atleta-panchina.mjs` usando i due GLB del progetto. Elaborazione locale senza servizi esterni.

| Geometria | Primo piano | Campo lungo |
| --- | ---: | ---: |
| Atleta in costume, testa inclusa | 2.799 triangoli | 556 triangoli |
| Testa, collo e alto torace per l’accappatoio | 889 triangoli | 148 triangoli |

L’atleta siede con i piedi al suolo e le mani sulle cosce. Le tre forme aggiuntive usano palmi rivolti uno verso l’altro nell’applauso e falangi flesse nel pugno. Alle pose corrispondono le espressioni originali del modello di gioco, dall’attenzione del compagno seduto al lieve sorriso durante l’applauso e alla bocca più aperta di chi alza il pugno. Il primo piano conserva labbra e denti del modello originale.

Il corpo Rodin conserva l’accappatoio e la pelle visibile sotto il bavero. Testa e collo del pallanuotista seguono lo spostamento delle tempie e della sommità del capo Rodin in tutte e quattro le pose. Il torace del giocatore continua sotto il bavero. Il GLB fornisce maschere separate per costume, calotta, numero, sopracciglia, barba e bocca. Nei primi piani la trama mantiene le isole UV originali. Nel campo lungo viene ricampionata dalla superficie del pallanuotista sulle facce della mesh semplificata.
