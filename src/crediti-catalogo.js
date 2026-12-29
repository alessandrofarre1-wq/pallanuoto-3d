import { fontiDivise } from './crediti-divise.js';
import { sezioniSport } from './crediti-sport.js';

const progetto = 'https://github.com/alessandrofarre1-wq/pallanuoto-3d/blob/main/';
const fonte = (titolo, url) => ({ titolo, url });
const documento = (titolo, percorso) => fonte(titolo, progetto + percorso);
const voce = (nome, contributo, ...fonti) => ({ nome, contributo, fonti });

const produzione = [
  {
    titolo: 'Piscine e ambientazioni',
    voci: [
      voce('Redef87 · Sella del Diavolo', 'La fotografia del 23 febbraio 2019 dà il profilo al promontorio visto dal campo del Poetto. Il ritaglio del crinale e i colori adattati mantengono la licenza CC BY-SA 4.0.',
        fonte('Fotografia originale su Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Sella_del_Diavolo.jpg'),
        fonte('Licenza CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/deed.it'),
        fonte('Attribuzione del paesaggio del Poetto', './licenze/poetto.txt')),
      voce('Il Poetto nelle fotografie di riferimento', 'La veduta dalla spiaggia condivisa da Alessandro Farre ha guidato la disposizione della riva, del litorale alberato e della Sella del Diavolo rispetto al campo in mare.'),
    ],
  },
  {
    titolo: 'Atleti e animazioni',
    voci: [
      voce('Ale · Modello di partenza del pallanuotista', 'Ale ha generato il primo corpo dal disegno di riferimento con Hunyuan 3D Pro. Il progetto ne ha adattato proporzioni e articolazioni in Blender.',
        documento('Analisi e preparazione del modello', 'modelli-sorgente/pallanuotista/REPORT.md')),
      voce('MakeHuman Community · Mani e dita', 'La geometria delle mani, lo scheletro e i pesi di deformazione provengono dagli asset CC0 di MakeHuman.',
        fonte('Asset originali nella revisione utilizzata', 'https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data'),
        documento('Elenco dei file e licenze', 'modelli-sorgente/pallanuotista/v073/makehuman/PROVENIENZA.json')),
      voce('Volti ed esultanze · Pacchetto giocatori v12', 'Il pacchetto fornito al progetto con Claude Code ha contribuito al viso, alla bocca, ai denti e alle animazioni di esultanza.',
        documento('Modelli e movimenti originali', 'dati-sorgente/modelli/pallanuotista-v12/README.md'),
        documento('Adattamento agli atleti in acqua', 'docs/versioni/v104-viso-esultanze.md')),
      voce('Rodin · Accappatoi', 'Dal modello Rodin ottenuto tramite fal.ai provengono il tessuto e i dettagli della veste indossata dalle riserve e dagli atleti nella presentazione.',
        fonte('Hyper3D Rodin', 'https://hyper3d.ai/'),
        documento('L’accappatoio sul modello di gioco', 'docs/verifiche/v142/accappatoio.md')),
      voce('Carnegie Mellon University Graphics Lab · Saluti tra le squadre', 'Due persone sono state riprese insieme durante il cinque alto e quello basso. Le camminate e i contatti dei palmi vengono dalle loro catture di movimento. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.',
        fonte('Archivio delle catture CMU', 'https://mocap.cs.cmu.edu/'),
        fonte('Archivio CMU conservato su Internet Archive', 'https://web.archive.org/web/20261125080829/http://mocap.cs.cmu.edu/'),
        fonte('Indice delle registrazioni', 'https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/cmu-mocap-index-text.txt')),
      voce('Bruce Hahne · Conversioni delle catture CMU', 'Le conversioni in formato BVH hanno permesso di trasferire i movimenti registrati sulle articolazioni dei giocatori.',
        fonte('Note di distribuzione e condizioni d’uso', 'https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/READMEFIRST.txt#L169-L183')),
      voce('Tima Miroshnichenko · Tuffo dal bordo', 'La sua ripresa laterale su Pexels ha guidato la successione di piegamento, spinta dei piedi e ingresso delle mani.',
        fonte('A Man Diving in a Swimming Pool', 'https://www.pexels.com/video/a-man-diving-in-a-swimming-pool-6011929/')),
      voce('Riprese di riferimento di Alessandro Farre', 'La sequenza rilevata con Plask ha guidato caricamento e rilascio del tiro. Altri filmati mostrano le falcate mentre si finta e gli scambi fra le posizioni 2, 3 e 4.',
        fonte('Plask', 'https://plask.ai/'), documento('Dal movimento registrato al tiro in gioco', 'docs/versioni/v074-tiro-plask.md')),
      voce('Spectator Crowd Complete · Pubblico, arbitri e giuria', 'I modelli del pacchetto fornito al progetto animano le tribune e gli arbitri. Per la giuria sono stati adattati tre adulti, seduti al referto, al portatile e alla console dei cronometri.',
        documento('Adattamento degli spettatori per il gioco', 'docs/versioni/v097-pubblico-tridimensionale.md'),
        documento('Provenienza del modello dell’arbitro', 'public/modelli/arbitro-corpo-originale.audit.json')),
    ],
  },
  {
    titolo: 'Grafica e attrezzatura',
    voci: [
      voce('Mikasa WP550C · Pallone di gara', 'Le fotografie del pallone condivise da Ale hanno guidato il disegno dei pannelli gialli, blu e rosa.',
        documento('Il pallone in acqua e nel replay', 'docs/verifiche/v143/palla-colore.md')),
      voce('Icona di WATERPOLO 7', 'L’illustrazione scelta da Ale riprende la presa sul pallone dalla sua fotografia.',
        documento('Illustrazione usata per l’icona', 'dati-sorgente/icone/waterpolo7-approvata.png')),
    ],
  },
  {
    titolo: 'Film di apertura',
    voci: [
      voce('Google · Nano Banana 3', 'Nano Banana 3 su fal.ai ha realizzato i fotogrammi di riferimento e la baia mediterranea al tramonto visibile dalle due porte.',
        fonte('Nano Banana 3 · Modifica delle immagini', 'https://fal.ai/models/google/nano-banana-3/edit'),
        fonte('Nano Banana 3 · Panorama della baia', 'https://fal.ai/models/google/nano-banana-3')),
      voce('Alibaba · Happy-Wan Prime', 'Happy-Wan Prime ha animato su fal.ai le sequenze in vasca, compresi l’anticipo alla boa, la controfuga, i gesti del portiere e il moto dell’acqua in piscina e nella baia.',
        fonte('Happy-Wan Prime · Dall’immagine al video', 'https://fal.ai/models/alibaba/happy-wan/prime/image-to-video')),
      voce('MiniMax · H3 Max', 'H3 Max su fal.ai ha animato la risposta del portiere al tiro, l’arbitro, il personale a bordo vasca e gli spettatori della prima inquadratura.',
        fonte('H3 Max · Dall’immagine al video', 'https://fal.ai/models/minimax/h3-max/image-to-video')),
      voce('ByteDance · Seedance', 'Seedance ha animato su fal.ai i gesti del pubblico della tribuna laterale, a partire dalla fotografia della vasca.',
        fonte('Seedance 2.5 · Dall’immagine al video', 'https://fal.ai/models/bytedance/seedance-2.5/us/image-to-video')),
      voce('Flusso · Marchio di WATERPOLO 7', 'Il cartello finale riprende il marchio scelto per la home. Il suo adattamento cinematografico è stato realizzato su fal.ai.',
        documento('Marchio originale usato nella home', 'src/immagini/logo-flusso.svg')),
      voce('Sound · Colonna sonora', 'La registrazione rock originale, realizzata con Sound, accompagna l’azione e dà il ritmo alle lettere del titolo.'),
      voce('Effetti del gioco', 'Le bracciate, i battimani, l’incitamento, il boato sul gol e il colpo sul telaio provengono dagli effetti della partita.',
        fonte('Registrazioni e licenze degli effetti', './audio/effetti/LICENZA.txt')),
    ],
  },
  {
    titolo: 'Voci e suoni',
    voci: [
      voce('Algieba e Orus · Telecronaca italiana', 'Algieba racconta l’azione e Orus la commenta dal punto di vista tecnico. Le due voci scelte da Ale sono state registrate con Google Gemini TTS tramite fal.ai.',
        documento('Scelta delle voci e campione audio', 'docs/telecronaca/voci-scelte.md')),
      voce('Telecronache di riferimento · Partite e highlights', 'I sottotitoli italiani condivisi da Ale hanno fornito riferimenti per la lettura del gioco, dal raddoppio sulla boa alla serie dei rigori.',
        documento('Incontri, highlights ed episodi', 'docs/verifiche/v218/riferimenti-televisivi.md'),
        documento('Dal fischio al racconto in vasca', 'docs/verifiche/v222/fonti-telecronaca.md'),
        documento('Le voci della partita', 'docs/verifiche/v225/README.md')),
      voce('ElevenLabs Sound Effects V3 · Fischi e bordo vasca', 'Il modello, usato su fal.ai, ha fornito i campioni dei fischi arbitrali, delle prese, delle parate e delle reazioni della tribuna. Le registrazioni sono state montate e missate per la partita.',
        fonte('Modello di generazione degli effetti', 'https://fal.ai/models/elevenlabs/sound-effects/v3')),
      voce('Sound · Nuotata, tuffo e pallone in acqua', 'I suoni originali seguono l’ingresso della mano in acqua, la spinta dal bordo e i contatti diretti o radenti del pallone.',
        fonte('Provenienza dei campioni distribuiti con il gioco', './audio/effetti/LICENZA.txt')),
      voce('SoundsExciting, misjoc e qubodup · Tifo', 'Tre registrazioni di folla pubblicate su Freesound con licenza CC0 contribuiscono agli applausi e al boato dopo il gol.',
        fonte('SoundsExciting · Crowd Cheering', 'https://freesound.org/people/SoundsExciting/sounds/365132/'),
        fonte('misjoc · Medium crowd cheering 02', 'https://freesound.org/people/misjoc/sounds/400586/'),
        fonte('qubodup · Short Crowd Cheer 2.flac', 'https://freesound.org/people/qubodup/sounds/182572/'),
        fonte('CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/deed.it')),
      voce('Leon Lin · Raccolta earshot', 'Le edizioni dei tre campioni usate nel gioco provengono dalla raccolta earshot, distribuita con licenza MIT. Il montaggio per il gioco adatta durata e volume.',
        fonte('Raccolta e licenza MIT', 'https://github.com/Leonxlnx/earshot')),
    ],
  },
  {
    titolo: 'Tecnologie',
    voci: [
      voce('Three.js e Rapier · Grafica e fisica', 'Three.js disegna la scena in 3D. Rapier di Dimforge gestisce la simulazione fisica.',
        fonte('Three.js', 'https://threejs.org/'), fonte('Rapier', 'https://rapier.rs/')),
      voce('Blender, glTF Transform e meshoptimizer · Modelli 3D', 'Questi strumenti servono a lavorare su forme e articolazioni e a ridurre il peso dei modelli distribuiti sui dispositivi mobili.',
        fonte('Blender', 'https://www.blender.org/'), fonte('glTF Transform', 'https://gltf-transform.dev/'),
        fonte('meshoptimizer', 'https://github.com/zeux/meshoptimizer')),
      voce('MediaPipe e OpenCV · Lettura dei gesti', 'Gli strumenti di analisi video estraggono punti del corpo e fotogrammi dalle riprese di riferimento.',
        fonte('MediaPipe Pose Landmarker', 'https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker'),
        fonte('OpenCV', 'https://opencv.org/')),
      voce('Vite e Playwright · Distribuzione e prove', 'Vite prepara il gioco per il browser. Playwright riproduce partite e interazioni sui formati di telefono, tablet e desktop.',
        fonte('Vite', 'https://vite.dev/'), fonte('Playwright', 'https://playwright.dev/')),
      voce('Apple e Google · Installazione sulla schermata Home', 'Le guide di Safari e Chrome documentano come aprire il gioco come app su telefono e tablet.',
        fonte('Apple · Aggiungere l’icona di un sito su iPhone', 'https://support.apple.com/it-it/guide/iphone/iph42ab2f3a7/ios'),
        fonte('Google · Installare un’app web su Android', 'https://support.google.com/chrome/answer/9658361?hl=it&co=GENIE.Platform%3DAndroid'),
        fonte('Chrome for Developers · Rilevamento delle app installate', 'https://developer.chrome.com/docs/capabilities/get-installed-related-apps')),
    ],
  },
];

const perArgomento = new Map();
for (const { titolo, voci } of [...sezioniSport, ...produzione, ...fontiDivise]) {
  if (!perArgomento.has(titolo)) perArgomento.set(titolo, []);
  perArgomento.get(titolo).push(...voci);
}
export const sezioniCrediti = Array.from(perArgomento, ([titolo, voci]) => ({ titolo, voci }));
