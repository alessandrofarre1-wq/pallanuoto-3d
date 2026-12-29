import referti from './telecronaca/dati/precedenti-documentati.json';
import indice from './dati/crediti-referti.json';

function voce(nome, contributo, ...riferimenti) {
  return { nome, contributo, fonti:riferimenti.map(([titolo,url]) => ({titolo,url})) };
}

const normeFin = 'https://www.federnuoto.it/home/pallanuoto/norme-e-documenti-pallanuoto/pallanuoto-norme-e-documenti-2026-2027';
const singapore = 'https://resources.fina.org/fina/document/2026/01/29/d065bb42-328a-4922-874e-291f9f8fea36/2025_Singapore_WP_Report_F.pdf';
const euro = 'https://ea.microplustimingservices.com/EWPC2026_Belgrade/assets/export/EWPC/pdf/WPOMTEAM7-------------------------_33%204.0.pdf';
const itWiki = 'https://it.wikipedia.org/wiki/';
const enWiki = 'https://en.wikipedia.org/wiki/';
const fin = 'https://www.federnuoto.it/';
const wpd = 'https://www.wpdworld.com/';

const regole = [
  voce('World Aquatics', 'Il regolamento internazionale del 18 febbraio 2026, parte VI, è il riferimento per campo, tempi di possesso, cambi, espulsioni e rigori.',
    ['Competition Regulations, parte VI', 'https://resources.fina.org/fina/document/2026/02/18/e6815ecc-06d9-4f0b-98e9-4c441cf5e6a3/2026-02-18_World-Aquatics_CR-Final.pdf#page=214'],
    ['Indice dei regolamenti', 'https://www.worldaquatics.com/rules/competition-regulations']),
  voce('Federazione Italiana Nuoto', 'Il regolamento e le norme organizzative 2026–27 documentano le particolarità delle gare italiane.',
    ['Regolamento tecnico', normeFin+'/11721-regolamento-tecnico-17/file.html'],
    ['Norme organizzative dei campionati', normeFin+'/11722-norme-organizzative-generali-dei-campionati-di-pallanuoto-6/file.html']),
  voce('Alessandro Campagna, Claudio Mistrangelo, Pino Porzio e Massimo Tafuro', 'Nel manuale FIN «Dentro la pallanuoto» trattano rispettivamente esercizi con la palla, centroboa, marcatore del centroboa e controfuga.'),
  voce('Mario Majoni ed Edoardo Osti', 'I 69 esercizi per le scuole di pallanuoto di Majoni, trascritti da Osti, hanno guidato lo studio dei fondamentali.'),
  voce('Claudio Mistrangelo · Rari Nantes Savona', 'La serie «Pali in superiorità numerica» descrive gli spostamenti ai pali, la ricezione e le rotazioni dal 4–2 al 3–3.',
    ['Pali in superiorità numerica, seconda puntata','https://www.rarinantes.sv.it/576/area-tecnica/pallanuoto-area-tecnica-pali-in-superiorita-numerica-seconda-puntata']),
  voce('Bruno Cufino', '«Criteri difensivi delle squadre italiane» per pressing, raddoppi e zona a M. L’articolo sul tiro analizza la spinta delle gambe e il gesto del polso.',
    ['Da dove nasce la capacità di tiro?',wpd+'area-tecnica/nasce-la-capacita-tiro/']),
  voce('Waterpolo Development World', 'Analisi di Giannouris e interviste a Di Cecca, Tempestini, Caorsi, Sattolo e Bertazzoli per il gioco ai due metri, le ali, l’uno contro uno e la collaborazione fra difensore e portiere.',
    ['Giannouris · Singapore e le nuove regole',wpd+'area-tecnica/nuove-regole-piu-lotta-2-metri-gol-perimetro-crollano-reti-dinamiche/'],
    ['Di Cecca · Il ruolo delle ali',wpd+'news/cecca-ali-piu-importanti-le-nuove-regole/'],
    ['Tempestini · L’uno contro uno',wpd+'news/tempestini-azzurrini-un-buon-livello-luno-uno-va-migliorato/'],
    ['Caorsi · Il braccio del difensore',wpd+'area-tecnica/portiere-claudio-caorsi/'],
    ['Sattolo · Il portiere',wpd+'area-tecnica/sattolo-un-portiere-lo-si-vede-dalla-testa/'],
    ['Bertazzoli · La formazione dei giovani',wpd+'news/bertazzoli-ai-giovani-servono-tecnici-curiosi/'],
    ['Il portiere in attacco',wpd+'area-tecnica/portiere-attacco-cambia-la-pallanuoto/'],
    ['Introduzione dell’area di porta',wpd+'news/nuove-regole-la-pallanuoto-la-fina-vara-larea-porta/'],
    ['Attività fisica in partita',wpd+'area-tecnica/consigli-nutrizionali-per-i-pallanuotisti/']),
  voce('u/broken_hand · r/waterpolo', 'L’esempio didattico sul sei contro cinque ha contribuito al confronto fra schieramenti e linee di passaggio.',
    ['Water Polo Basics, Part 6 · Man Up','https://www.reddit.com/r/waterpolo/comments/lk63p/water_polo_basics_part_6_man_up/']),
  voce('USA Water Polo, Monte Nitzkowski e Swiss Aquatics', 'Il Coaching Manual 2021 tratta difesa, superiorità e controfuga. «Learning and Teaching the Basics» di Nitzkowski riguarda i fondamentali individuali. Il programma tecnico svizzero 2022 ordina gli esercizi per età.'),
  voce('FINA · Manuale arbitri 2019–2021', 'Riferimento storico per i criteri di vantaggio, la lotta al centro e le simulazioni, riletti alla luce del regolamento internazionale 2026.'),
  voce('Carlo Lupo, Gabriele Condello, Antonio Tessitore e coautori', 'Le analisi dei Mondiali 2009, dell’Euro League e dei campionati italiani documentano esiti dei possessi, durata delle azioni e peso del centroboa.',
    ['Mondiali 2009 · Differenze per margine di vittoria','https://pmc.ncbi.nlm.nih.gov/articles/PMC3737947/'],
    ['Il centroboa ai diversi livelli di competizione','https://doi.org/10.1080/02640414.2012.679673']),
  voce('Botonis, Melchiorri e altri studi sul gioco', 'Le letture di Botonis sulla difesa e di Melchiorri sui minuti in acqua per posizione integrano il confronto fra simulazione e partita reale. Per le letture di Canossa e Napolitano sono stati consultati i riassunti.',
    ['Melchiorri e coautori · Minuti in acqua per ruolo','https://pmc.ncbi.nlm.nih.gov/articles/PMC7386146/']),
  voce('Riprese di gara fornite da Alessandro Farre', 'La finale olimpica maschile di Parigi 2024, la finale europea Croazia–Spagna del 2024 e Serbia–Italia a Belgrado nel 2026 hanno fornito esempi di ritmo, posizione del portiere, pressing e disposizione in superiorità.'),
  voce('Waterpolo Development World · Cronache del Settebello', 'Le letture delle gare dell’Italia forniscono esempi di pressing, zona a M ed espulsioni ottenute.',
    ['Waterpolo Development World · Preparazione Italia–Spagna',wpd+'news/amichevole-settebello-spagna-napoli/'],
    ['Analisi di gara · Italia–Stati Uniti',wpd+'news/world-cup-2a-giornata-settebello-stati-uniti/'],
    ['Belgrado · Italia–Slovacchia',wpd+'news/europei-belgrado-2026-4a-giornata-settebello-slovacchia/'],
    ['Belgrado · Grecia–Italia',wpd+'news/europei-belgrado-2026-10a-giornata-grecia-settebello/']),
];
const scienza = [
  voce('Francesca Patumi · Politecnico di Torino', 'La tesi del 2018 studia il gesto di tiro di atlete semiprofessioniste. Posizione di rilascio, velocità iniziale e perdita di velocità nei primi cinque metri servono da confronto per i tiri del gioco.',
    ['Tesi e scheda bibliografica','https://webthesis.biblio.polito.it/7179/']),
  voce('N. J. de Mestre', '«Bouncing a water polo ball», atti della settima Mathematics and Computers in Sport Conference, 2004. Le misure in vasca sono la base del modello di galleggiamento, immersione e rimbalzo della palla.'),
  voce('Belden, Hurd, Truscott, Techet e coautori', 'Studi sperimentali sull’impatto delle sfere con l’acqua, la deformazione, la rotazione e l’angolo di rimbalzo. Le prove su sfere diverse dal pallone sono confronti qualitativi.',
    ['Belden e coautori · Rimbalzo delle sfere elastiche','https://pmc.ncbi.nlm.nih.gov/articles/PMC4743002/'],
    ['Hurd e coautori · Water walking','https://doi.org/10.1038/s41598-019-42453-x'],
    ['Truscott e Techet · Water entry of spinning spheres','https://doi.org/10.1017/S0022112008005533']),
  voce('Gabor e coautori', 'Studi del 2023 e 2026 sulla struttura superficiale e la bagnabilità dei palloni da pallanuoto.',
    ['Struttura della superficie','https://doi.org/10.3390/ma16083048'],
    ['Angoli di contatto e bagnabilità','https://doi.org/10.3390/app16136686']),
  voce('NASA Glenn, Mayme e Mungan', 'I dati sulla resistenza di una sfera aiutano a delimitare il comportamento in aria e in acqua. Gli studi di Lyu, Yun e Wei (2021) e l’anteprima di Zhang, Ren e Zhao (2022) completano i confronti sugli impatti obliqui.',
    ['NASA Glenn · Drag of a Sphere','https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-of-a-sphere/'],
    ['Mayme e Mungan · Galleggiamento e resistenza','https://doi.org/10.1088/1361-6404/adca14']),
  voce('Sanders, Oliveira, Kawai e Zinner', 'Studi sulla bicicletta, sull’orientamento del piede e sull’elevazione degli atleti. Gli studi di Pereira sulla nuotata con e senza palla e il riassunto di Fernandes sui tre stili di crawl completano il riferimento tecnico.',
    ['Sanders · Mantenere l’altezza con la bicicletta','https://doi.org/10.1123/jab.15.3.284'],
    ['Oliveira e coautori · Spinta verticale','https://doi.org/10.1080/02640414.2014.1003590'],
    ['Kawai e coautori · Movimento e forza del piede','https://doi.org/10.3389/fspor.2026.1829900'],
    ['Zinner e coautori · Elevazione e velocità di tiro','https://pmc.ncbi.nlm.nih.gov/articles/PMC4415827/']),
];
const squadre = [
  voce('Archivio dei giocatori fornito da Alessandro Farre', 'Per 16 nazionali riunisce convocazioni, presenze e statistiche dei Mondiali di Singapore 2025, degli Europei di Belgrado 2026 e della Coppa del Mondo 2026. Le fonti del database sono World Aquatics, Microplus e OMEGA.'),
  voce('European Aquatics e Microplus', 'Il rapporto di Belgrado identifica i convocati delle otto nazionali europee aggiunte, con calottina, mano e ruolo. Le valutazioni di queste rose sono stimate per ruolo e forza della nazionale.',
    ['Belgrado 2026 · Team Roster',euro]),
  voce('World Aquatics', 'Il rapporto di Singapore documenta le prestazioni individuali e di squadra. La tabella maschile a pagina 30 fornisce i gol dei giocatori mostrati nel prepartita.',
    ['Singapore 2025 · Water Polo Results Report',singapore+'#page=30']),
  voce('Valutazioni dei giocatori', 'Il gioco traduce gol, tiri, minuti, assist, palle recuperate e parate in attributi per ruolo. Dove i dati individuali mancano, usa stime. La valutazione della squadra tiene conto dei convocati e pesa maggiormente i sette titolari.'),
  voce('Wikipedia · Nazionali', 'Rose, piazzamenti, marcatori e premi delle due edizioni utilizzate per verificare i dati.',
    ['Singapore 2025 · Rose',enWiki+'Water_polo_at_the_2025_World_Aquatics_Championships_%E2%80%93_Men%27s_team_rosters'],
    ['Singapore 2025 · Torneo maschile',enWiki+'Water_polo_at_the_2025_World_Aquatics_Championships_%E2%80%93_Men%27s_tournament'],
    ['Belgrado 2026 · Rose',enWiki+'2026_Men%27s_European_Water_Polo_Championship_squads'],
    ['Belgrado 2026 · Torneo maschile',enWiki+'2026_Men%27s_European_Water_Polo_Championship']),
  {nome:'Wikipedia · Club italiani ed europei', contributo:'Le pagine in italiano e tedesco, consultate il 20 dicembre 2026, documentano nomi, impianti e rose nella stagione indicata da ciascuna società.',fonti:indice.club},
];
const storia = [
  voce('European Aquatics e LEN', 'L’albo d’oro identifica le edizioni vinte da Sisley Pescara, Posillipo, Pro Recco e Partizan. Internet Archive conserva la versione LEN del giugno 2024.',
    ['Albo d’oro della Champions League','https://web.archive.org/web/20240616180222/https://championsleague.len.eu/history/']),
  voce('Sisley Pescara 1987–88 · Water Polo Legends e Il Centro', 'Didascalia della squadra campione e testimonianze dell’incontro delle vecchie glorie per rosa, nomi e ruoli.',
    ['La squadra campione nel 1988','https://waterpololegends.blogspot.com/2007/12/1988-champions-of-pescara.html'],
    ['L’incontro delle vecchie glorie','https://www.ilcentro.it/sport/domenica-festa-con-le-vecchie-glorie-della-sisley-1.1618284']),
  voce('Posillipo 2004–05 e Pro Recco 2006–07 · FIN', 'Le guide stagionali e i tabellini delle finali di Napoli e Milano identificano i tredici convocati e i loro ruoli.',
    ['Posillipo · Finale europea 2005',fin+'home/pallanuoto/news-pallanuoto/70-news-pallanuoto-precedenti/27044-eurolega-al-posillipo%20successo-storico.html'],
    ['Guida FIN 2004–05',fin+'images/pdf/guid_camp_04_05.pdf'],
    ['Recco · Finale europea 2007',fin+'home/pallanuoto/news-pallanuoto/70-news-pallanuoto-precedenti/26085-eurolega-2007%20recco-campione-d-europa.html'],
    ['Guida FIN 2006–07',fin+'images/pdf/guid_camp_06-07.pdf']),
  voce('Partizan Belgrado 2010–11 · Pianeta Sport, Swimbiz e Wikipedia', 'Cronache della finale di Roma, tabellino e nomi dei giocatori.',
    ['Pianeta Sport · La finale, copia d’archivio','https://web.archive.org/web/20111025190625/http://www.pianeta-sport.net/2011/06/partizan-il-settimo-sigillo/'],
    ['Swimbiz · La finale del 2011','https://www.swimbiz.it/portal/il-recco-cede-lo-scettro-europeo/'],
    ['Elenco dei campioni',itWiki+'LEN_Euroleague_2010-2011#Campioni']),
  voce('Rari Nantes Cagliari 2009–10 · Alessandro Farre', 'Rosa di Serie A2, tecnico Curreli, numeri di calottina, ruoli e rotazioni comunicati da Alessandro Farre. Le valutazioni delle squadre Leggenda sono stime di gioco.',
    ['Storia della società',itWiki+'Rari_Nantes_Cagliari']),
];
const campionati = [
  voce('Serie A1 e Champions League', 'Partecipanti, gironi e formule del 2026–27 dalla FIN, da European Aquatics e dalle pagine delle competizioni. Il calendario della carriera e i risultati delle partite disputate sono generati dal gioco.',
    ['FIN · Norme e documenti 2026–27',normeFin+'.html'],
    ['Serie A1 maschile 2026–27',itWiki+'Serie_A1_2026-2027_(pallanuoto_maschile)'],
    ['European Aquatics Champions League 2026–27',enWiki+'2026%E2%80%9327_European_Aquatics_Champions_League']),
  voce('Olimpiadi, Mondiali ed Europei', 'Regolamenti e risultati delle competizioni maschili sono il riferimento per gironi, fasi finali e qualificazioni. La modalità olimpica riprende la formula di Parigi.',
    ['Parigi 2024 · Torneo maschile',enWiki+'Water_polo_at_the_2024_Summer_Olympics_%E2%80%93_Men%27s_tournament']),
];
const piscine = [
  voce('Foro Italico e Stadio del Nuoto · Roma', 'La scheda FIN del complesso e le fotografie della sala storica documentano vetrate, trampolini, mosaici e tribune. Le foto di riferimento della piscina interna sono state fornite anche da Alessandro Farre.',
    ['FIN · Complesso natatorio',fin+'home/centri-federali/c-f-complesso-natatorio-foro-italico.html'], ['FIN · Sala storica',fin+'templates/ifrit/images/foro-italico-2.jpg'],['Storia del complesso',itWiki+'Complesso_natatorio_del_Foro_Italico']),
  voce('Bruno Bianchi · Trieste', 'La scheda del centro federale e le foto fornite da Alessandro Farre documentano la vasca, gli oblò, la copertura e la zona tuffi.',
    ['FIN · Centro federale Bruno Bianchi',fin+'home/centri-federali/c-f-trieste-bruno-bianchi.html']),
  voce('Stadio Monumentale · Torino', 'Documentazione della Città di Torino, MuseoTorino e fotografie fornite da Alessandro Farre per torre dei tuffi, volta e gradinate.',
    ['Città di Torino · Piscina Stadio Monumentale','https://www.comune.torino.it/vivere-comune/luoghi/piscina-stadio-monumentale'], ['MuseoTorino · Storia e fotografie','https://www.museotorino.it/view/s/d52a0097f4e047b9ac8d59d5f2455553']),
  voce('Felice Scandone · Napoli', 'Fotografie e progetto di adeguamento per gradinate, testata vetrata e tabellone, con le vedute fornite da Alessandro Farre.',
    ['FIN · Interno della Scandone',fin+'templates/ifrit/images/napoli-3.jpg'], ['Sport&Impianti · Il progetto','https://www.sporteimpianti.it/principale/tsport/impianti-per-il-nuoto/napoli-adeguamento-della-piscina-scandone/']),
  voce('La Sciorba · Genova', 'Liguria Notizie e la scheda del centro polisportivo documentano la vasca, la copertura telescopica e la valle circostante.',
    ['Centro polisportivo · Le piscine',itWiki+'Stadio_La_Sciorba#Le_piscine'],['Liguria Notizie · Vista aerea','https://www.ligurianotizie.it/wp-content/uploads/2023/01/Sciorba-.jpg'],['Liguria Notizie · Vista interna','https://www.ligurianotizie.it/wp-content/uploads/2025/11/nuoto-sciorba-sapio.jpeg']),
  voce('Su Siccu e Sella del Diavolo · Cagliari', 'La Rari Nantes e Casteddu Online documentano la piscina sul porto. Il campo in mare al Poetto è immaginario e si ispira al promontorio descritto da Sardegna Turismo.',
    ['Rari Nantes Cagliari · Storia del club','https://www.rarinantescagliari.it/la-nostra-storia/'],['Rari Nantes Cagliari · Vasca storica','https://www.rarinantescagliari.it/wp-content/uploads/2026/11/home-hero-1920x923-1.jpg'],['Casteddu Online · Il club al porto','https://www.castedduonline.it/la-dedica-alla-gloriosa-societa-cagliaritana-al-porto-arriva-piazza-rari-nantes/'],['Sardegna Turismo · Sella del Diavolo','https://www.sardegnaturismo.it/it/esplora/sella-del-diavolo']),
];
const cronaca = [
  voce('Water Polo Planet · Tecnica in partita', 'I fondamentali del passaggio al centroboa e del piazzamento del portiere guidano le letture tecniche della seconda voce.',
    ['Il passaggio al centroboa', 'https://www.waterpoloplanet.com/good-water-polo-entry-pass-fundamentals/'],
    ['Il posizionamento del portiere', 'https://www.waterpoloplanet.com/becoming-a-goalkeeper-part-6-6-2-2-6-2-4/']),
  voce('Telecronaca italiana del gioco', 'Il repertorio fornito per WATERPOLO7, i cognomi dei convocati e le schede storiche alimentano la telecronaca. Risultati, classifiche e precedenti della carriera provengono dal salvataggio della partita.'),
  {nome:'Total Waterpolo · Trasferimenti', contributo:'Le notizie di mercato confermate documentano gli arrivi nei club durante la stagione 2026–27.',fonti:indice.mercato},
];

export const sezioniSport = [
  {titolo:'Regole e tecnica',voci:regole},
  {titolo:'Biomeccanica e fisica del pallone',voci:scienza},
  {titolo:'Squadre e giocatori',voci:squadre},
  {titolo:'Squadre Leggenda e albi d’oro',voci:storia},
  {titolo:'Campionati e risultati',voci:campionati},
  {titolo:'Piscine e ambientazioni',voci:piscine},
  {titolo:'Storie della telecronaca',voci:cronaca},
];

// Le schede di rosa e gli articoli sulle Leggende compaiono anche nelle fonti
// della voce. Il collegamento resta nel tema più specifico, una sola volta.
const citate = new Set(sezioniSport.flatMap(s=>s.voci.flatMap(v=>v.fonti.map(f=>f.url))));
// Ogni rapporto consultabile dalla scheda della partita è rintracciabile
// anche dai Crediti. Le cronache di giornata possono coprire più incontri.
const nomiArchivio = {a1:'Serie A1 · FIN', champions:'Champions League · European Aquatics',
  europei:'Europei · European Aquatics / Microplus', mondiali:'Mondiali · World Aquatics / Omega'};
const fasiMondiali = {
  'group-a':'Girone A', 'group-b':'Girone B', 'group-c':'Girone C', 'group-d':'Girone D',
  'round-of-16':'Spareggi per i quarti', quarterfinals:'Quarti di finale', semifinals:'Semifinali', finals:'Finali',
  classification:'Partite di piazzamento',
};
function titoloRisultatiMondiali(url) {
  if (url.startsWith('https://api.worldaquatics.com/fina/events/')) return 'Risultati e formazioni di tutto il torneo';
  if (url.startsWith('https://www.worldaquatics.com/competitions/')) return fasiMondiali[new URL(url).searchParams.get('unit')];
}
const annate = new Map();
for (const gara of referti) {
  const nome = nomiArchivio[gara.competizione] + ' · ' + gara.stagione;
  if (!annate.has(nome)) annate.set(nome, new Map());
  const voci = annate.get(nome);
  for (const url of gara.fonti) {
    if (citate.has(url)) continue;
    const fase = gara.competizione === 'mondiali' && titoloRisultatiMondiali(url);
    if (fase) {
      voci.set(url,{titolo:fase,url});
    } else if (voci.has(url)) {
      voci.get(url).titolo = gara.data + ' · Risultati della giornata';
    } else {
      const tipo = /\.json$/i.test(url) ? ' · dati ufficiali' : '';
      voci.set(url,{titolo: gara.data + ' · ' + gara.casa + ' – ' + gara.ospite + tipo, url});
    }
  }
}
for (const [nome, voci] of annate) {
  if (!voci.size) continue;
  for (const url of voci.keys()) citate.add(url);
  cronaca.push({nome, contributo:'Precedenti fra le squadre e prestazioni individuali riportate nei referti.',
    fonti:[...voci.values()].sort((a,b) => b.titolo.localeCompare(a.titolo))});
}

for (const v of indice.archivio) {
  const fonti = v.fonti.filter(f=>!citate.has(f.url));
  if (fonti.length) cronaca.push({...v,fonti});
}
