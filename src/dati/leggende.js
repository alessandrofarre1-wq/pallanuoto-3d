// Le posizioni specifiche e i livelli per il motore sono scelte di gioco.
// Fonti delle stagioni e limiti della ricostruzione in docs/leggende.md.
const porta=0, boa=1, uno=2, cinque=3, due=4, quattro=5, centro=6;

function atleta(num, nomeProprio, cognome, ruoli, livello, dettagli={}){
  const nomeIntero=[nomeProprio,cognome].filter(Boolean).join(' ');
  return { num, nome:cognome, nomeIntero, nomeCompleto:nomeIntero, ruolo:ruoli[0], ruoli, livello,
    mano:'D', inRosa13:true, statisticheStimate:true, convocazioni:[], convocazione:null, ...dettagli };
}

function squadra(dati, rosa){
  return { competizioni:{}, archivio:[], ...dati, giocatori:rosa.map(g=>({
    nazione:dati.nazione, numDb:g.num, numStimatoDb:dati.codice!=='RN09',
    id:dati.codice+'-'+g.nomeIntero.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-'),
    club:dati.codice, ...g
  })) };
}

const pescara=squadra({
  codice:'PE88', nome:'Sisley Pescara 1987–88', citta:'Pescara', nazione:'ITA', piscina:'Le Naiadi',
  colori:['#418CC9','#FFFFFF'], forza:89, stagione:'1987–88', allenatore:'Ivo Trumbić',
  palmares:'Coppa dei Campioni maschile 1987–88',
  nota:'La squadra di Estiarte e Pomilio conquista la prima Coppa dei Campioni di Pescara. Le calotte e le posizioni sul perimetro sono assegnate per il gioco.'
},[
  atleta(1,'Piero','Ballerini',[porta],88),
  atleta(2,'Marco','D’Altrui',[centro,quattro],89),
  atleta(3,'Andrea','Papa',[cinque,quattro],83),
  atleta(4,'Nello','Rapini',[boa],85),
  atleta(5,'Manuel','Estiarte',[cinque,quattro],94,{nazione:'ESP',correzioni:{pre:3,vis:3}}),
  atleta(6,'Amedeo','Pomilio',[uno,due],89,{mano:'S'}),
  atleta(7,'Alberto','Battinelli',[quattro,cinque],82),
  atleta(8,'Fabrizio','Salonia',[due,uno],85,{mano:'S'}),
  atleta(9,'Antonio','Montanaro',[centro,quattro],82),
  atleta(10,'Paolo','Malara',[centro,quattro],86),
  atleta(11,'Dario','Bertazzoli',[quattro,cinque],87,{correzioni:{pre:3}}),
  atleta(12,'Franco','Di Fulvio',[due,quattro],84),
  atleta(13,'Enrico','Mundula',[porta],80)
]);

const posillipo=squadra({
  codice:'PS05', nome:'Posillipo 2004–05', citta:'Napoli', nazione:'ITA', piscina:'Felice Scandone', impianto:'scandone',
  colori:['#C52535','#167445'], forza:88, stagione:'2004–05', allenatore:'Giuseppe Porzio',
  palmares:'Eurolega maschile 2004–05', nota:'A Napoli supera l’Honvéd Budapest 9–8 dopo due supplementari.'
},[
  atleta(1,'Fabio','Violetti',[porta],87),
  atleta(2,'Francesco','Postiglione',[centro,quattro],89),
  atleta(13,'Giancarlo','Agrillo',[porta],77),
  atleta(4,'Fabrizio','Buonocore',[centro,quattro],84),
  atleta(5,'Christos','Afroudakis',[cinque,quattro],84,{nazione:'GRE'}),
  atleta(6,'Maurizio','Felugo',[due,centro,quattro],86,{idAspetto:'PS05-maurizio-felugo',correzioni:{pas:6,vis:6}}),
  atleta(7,'Andrea','Scotti Galletta',[centro,quattro],82),
  atleta(8,'Valentino','Gallo',[uno,due],82,{mano:'S'}),
  atleta(9,'Boris','Zloković',[boa],89,{nazione:'SCG'}),
  atleta(10,'Ratko','Štritof',[centro,quattro],85,{nazione:'CRO'}),
  atleta(11,'Luigi','Di Costanzo',[due,uno],84,{mano:'S'}),
  atleta(12,'Carlo','Silipo',[centro,quattro],91,{correzioni:{dif:4,pot:5}}),
  atleta(3,'Fabio','Bencivenga',[boa],88)
]);

const recco=squadra({
  codice:'PR07', nome:'Pro Recco 2006–07', citta:'Recco', nazione:'ITA', piscina:'Giuva Baldini, Camogli',
  colori:['#80C6E6','#FFFFFF'], forza:91, stagione:'2006–07', allenatore:'Giuseppe Porzio',
  palmares:'Eurolega maschile 2006–07', nota:'Vince la finale di Milano contro lo Jug Dubrovnik per 9–8. Kásás segna tre reti, Deserti due.'
},[
  atleta(1,'Stefano','Tempesti',[porta],92,{correzioni:{rif:2,rig:3}}),
  atleta(2,'Pietro','Figlioli',[quattro,cinque],86,{nazione:'AUS',altezza:192,peso:97,correzioni:{pot:4}}),
  atleta(3,'Norbert','Madaras',[uno,due],91,{nazione:'HUN',mano:'S'}),
  atleta(4,'Andrea','Mangiante',[centro,quattro],85),
  atleta(5,'Tamás','Kásás',[quattro,centro,cinque],93,{nazione:'HUN',altezza:200,peso:94,correzioni:{vis:4,pas:3}}),
  atleta(6,'Vladimir','Vujasinović',[centro,quattro],92,{nazione:'SRB',idAspetto:'PR07-vladimir-vujasinovic'}),
  atleta(7,'Maurizio','Felugo',[due,centro,quattro],87,{idAspetto:'PS05-maurizio-felugo',correzioni:{pas:6,vis:6}}),
  atleta(8,'Alberto','Angelini',[cinque,quattro],89),
  atleta(9,'Daniele','Bettini',[centro,quattro],82),
  atleta(10,'Alessandro','Calcaterra',[boa],91),
  atleta(11,'Leonardo','Sottani',[quattro,cinque],87),
  atleta(12,'Arnaldo','Deserti',[boa],85),
  atleta(13,'Goran','Fiorentini',[cinque,quattro],83)
]);

const partizan=squadra({
  codice:'PB11', nome:'Partizan Belgrado 2010–11', citta:'Belgrado', nazione:'SRB', piscina:'Banjica',
  colori:['#171717','#FFFFFF'], forza:90, stagione:'2010–11', allenatore:'Igor Milanović',
  palmares:'Eurolega maschile 2010–11', nota:'A Roma batte la Pro Recco 11–7 e vince il settimo titolo europeo del club.'
},[
  atleta(1,'Slobodan','Soro',[porta],91),
  atleta(2,'Theodoros','Chatzitheodorou',[cinque,boa],87,{nazione:'GRE'}),
  atleta(3,'Nikola','Rađen',[centro,quattro],86),
  atleta(4,'Miloš','Korolija',[boa],84),
  atleta(5,'Milan','Aleksić',[quattro,centro],84),
  atleta(6,'Duško','Pijetlović',[boa],91),
  atleta(7,'Andrija','Prlainović',[quattro,cinque,centro],91,{correzioni:{vis:3,pas:3}}),
  atleta(8,'Aleksandar','Radović',[due,centro],85,{nazione:'MNE'}),
  atleta(9,'Dušan','Mandić',[uno,due],77,{mano:'S',notaStorica:'Aveva sedici anni al momento della finale.'}),
  atleta(10,'Stefan','Mitrović',[cinque,quattro],87),
  atleta(11,'Vladimir','Vujasinović',[centro,quattro],90,{idAspetto:'PR07-vladimir-vujasinovic'}),
  atleta(12,'Miloš','Ćuk',[due,centro],82),
  atleta(13,'Stefan','Živojinović',[porta],79)
]);

const cagliari=squadra({
  codice:'RN09', nome:'Rari Nantes Cagliari 2009–10', citta:'Cagliari', nazione:'ITA', piscina:'Rari Nantes · Su Siccu', impianto:'su-siccu',
  colori:['#AA2435','#183F79'], forza:74, stagione:'2009–10', allenatore:'Curreli',
  palmares:'Serie A2 maschile 2009–10', nota:'Sette iniziale scelto per il gioco. Rinaldi e Stemate si alternano agli altri titolari. Dore e Loi sono alternative alla calotta 2 nel ciclo 2009–11.',
  formazione:[1,6,2,5,10,9,3],
  archivio:[
    'Ciclo 2009–11 · Christian Stevelli, marcatore di boa di grande esperienza. La stagione esatta della sua presenza non è specificata.',
    '2010–11 · Del Giudice, titolare e bomber con la 5. Riccardo Panico, attaccante in posizione 1 o 2, con la 11.',
    '2010–11 · Alessandro Guidi, mancino, e Claudio Curgiolu, centroboa di riserva, figurano in referti diversi con la 8. In alcuni referti Curgiolu è trascritto «Urgiali».'
  ]
},[
  atleta(1,'Dimitri','Dugin',[porta],76,{notaStorica:'Portiere titolare.'}),
  atleta(2,'Andrea','Diana',[uno,due],74,{nome:'A. Diana',mano:'S',notaStorica:'Mancino titolare nelle posizioni 1 e 2. Fratello di Luca.'}),
  atleta(3,'Luca','Terrosu',[centro],77,{capitano:true,notaStorica:'Capitano e titolare. Marcatore del centroboa.'}),
  atleta(4,'Andrea','Rinaldi',[centro,boa],75,{altezza:205,correzioni:{frz:4},notaStorica:'Titolare, 2,05 m. Marcatore del centroboa e viceboa.'}),
  atleta(5,'Luca','Diana',[cinque,quattro],74,{nome:'L. Diana',notaStorica:'Titolare nelle posizioni 4 e 5. Fratello di Andrea.'}),
  atleta(6,'Roberto','Angius',[boa],76,{notaStorica:'Centroboa titolare.'}),
  atleta(7,'Federico','Loddo',[centro,quattro,cinque],67,{notaStorica:'Riserva del vivaio. Marcatore, anche in posizione 4 o 5.'}),
  atleta(8,'Daniele','Calli',[centro,quattro,cinque],67,{notaStorica:'Riserva del vivaio. Marcatore, anche in posizione 4 o 5.'}),
  atleta(9,'Andrea','Mattesini',[quattro,cinque],77,{correzioni:{pre:5,pot:2},notaStorica:'Titolare, rigorista e principale realizzatore. Posizioni 4 e 5.'}),
  atleta(10,'Alessandro','Farre',[centro,uno,due,quattro,cinque],75,{correzioni:{pas:2},notaStorica:'Jolly titolare. Centrale in posizione 3 e utilizzabile nelle altre quattro posizioni del perimetro.'}),
  atleta(11,'','Nenci',[boa],65,{notaStorica:'Centroboa del vivaio. Nella rosa fornita compare con il solo cognome.'}),
  atleta(12,'Nicola','Pisano',[cinque,quattro],65,{notaStorica:'Giocatore di movimento del vivaio. La posizione specifica è una scelta di gioco.'}),
  atleta(13,'Dinel','Stemate',[uno,cinque],75,{notaStorica:'Titolare, romeno naturalizzato. Posizioni 1 e 5. Indossava anche la 12 in caso di assenze.'}),
  atleta(2,'Giammario','Dore',[due,quattro,cinque],65,{inRosa13:false,notaStorica:'Rotazioni del vivaio nel ciclo 2009–11, tra i giocatori associati alla calotta 2.'}),
  atleta(2,'Alessandro','Loi',[due,quattro,cinque],65,{inRosa13:false,notaStorica:'Rotazioni del vivaio nel ciclo 2009–11, tra i giocatori associati alla calotta 2.'})
]);

export const LEGGENDE=[pescara,posillipo,recco,partizan,cagliari];
