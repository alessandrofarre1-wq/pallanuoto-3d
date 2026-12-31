// ================= TARATURA: I NUMERI DEL BILANCIAMENTO IN UN POSTO SOLO (v0.62) =================
// Qui stanno i numeri che decidono QUANTO succede in partita (quanto si tira, quante espulsioni, quante palle perse, quanto dura
// un'azione), ognuno con il motivo e la versione in cui è cambiato; in fondo (REALE) le misure delle partite vere a cui puntiamo.
// I moduli del gioco li importano da qui e li riesportano con lo stesso nome (ia.js, fisica.js, lotta.js, regole.js, tiri.js,
// partita.js, finte.js, panchina.js): cambiare un valore qui fa esattamente quello che faceva prima nel modulo d'origine.
// Come si lavora: (1) misurare con `npm run taratura` (8 partite ITA–HUN: gioco contro realtà, con i numeri da guardare per ogni
// voce); (2) cambiare un numero alla volta, scrivendo accanto com'era e perché; (3) misurare di nuovo con
// `npm run taratura -- --confronta=prima.json` (tra due giri da 8 partite c'è qualche punto di variazione); (4) segnare il
// cambio in docs/decisioni-superate.md.
// Restano nei loro moduli i numeri di posizione e di geometria (posti, corsie, distanze: TRE_TRE, INFERIORITA, CONTRO in ia.js),
// quelli dei gesti (grafica/pose.js, finte.js) e quelli della palla (fisica-palla/parametri.js, con le fonti).
// Questo file importa solo il ritmo della partita (ritmo.js, senza browser), così si legge anche da Node (strumenti/taratura.mjs).
import { SPEED } from './ritmo.js';

// ---------- ATTACCO DEL COMPUTER (ia.js) ----------
// CIRCOLAZIONE: secondi di palla in mano sul perimetro prima di passare, [minimo, variazione casuale], per ritmo della squadra
// («rapidi», «equilibrati», «vicini») e in superiorità. Reale 0,6-1 s (finale olimpica Parigi 2024, video di Ale).
// v0.61: prima 0,55+0,5 / 0,8+0,4 / 1,1+0,7 / 1,3+0,9. v0.64: rapidi 0,4+0,25 → 0,32+0,18, equilibrati 0,55+0,4 → 0,4+0,3,
// vicini 0,7+0,45 → 0,55+0,35 (palla in mano prima del passaggio 1,07 → 1,01 s).
export const CIRCOLAZIONE={ superiorita:[0.4,0.35], rapidi:[0.32,0.18], equilibrati:[0.4,0.3], vicini:[0.55,0.35] };
// COSTRUZIONE (v0.56): nelle partite vere un'azione in parità dura circa 21 s (Mondiali 2009) e se ne giocano circa 50 a partita
// (Euro League). Nei primi COSTRUZIONE.secondi di un'azione in parità non si tira al volo e il tiro «da libero» si cerca meno
// (COSTRUZIONE.libero) oltre COSTRUZIONE.vicino metri dalla porta; restano il tiro senza difensori davanti e quello vicinissimo.
// v0.59: 7 → 11 s; v0.60: 11 → 15 s (circa 5,5 s di transizione + 9,5 s di attacco schierato); v0.64: 15 → 18 s, e vale anche
// nella ripartenza alla pari (prima la ripartenza la toglieva per 12 s: tiri «da libero» a 11 s di media).
export const COSTRUZIONE={ secondi:18, libero:0.3, vicino:4.5 };
// TIRO SUBITO DOPO LA RICEZIONE (v0.59): si decide una volta per ricezione; in parità si tira subito in TIRO_LIBERATO.parita casi,
// altrimenti si continua a far girare palla; in superiorità TIRO_LIBERATO.superiorita; quick = quota delle superiorità in cui si
// cerca il tiro nei primi 3 s. v0.60: parità 0,4 → 0,3, superiorità 0,85 → 1.
export const TIRO_LIBERATO={ parita:0.3, superiorita:1, quick:0.3 };
// OCCASIONE CHIARA (v0.81, Ale: «le occasioni chiare, passaggio con l'uomo davanti alla porta, si tirano indipendentemente dai
// secondi trascorsi»): chi riceve un passaggio entro «distanza» m dalla porta, con apertura almeno «angolo» (distanza dalla linea di
// porta divisa per la distanza dalla porta: 1 = di fronte), nessun avversario entro «spazio» m e la traiettoria libera («corridoio»),
// tira subito, entro «entro» s dalla ricezione: anche nei primi 18 s (COSTRUZIONE) e in superiorità. Prima tirava subito solo una
// volta su tre (TIRO_LIBERATO.parita) e, nei primi 18 s, solo entro 4,5 m.
export const OCCASIONE_CHIARA={ distanza:5, angolo:0.7, spazio:2, corridoio:0.7, entro:0.6 };
// OCCASIONE PALESE (v0.91, Ale dopo il primo Mondiale: «a volte ci sono palesi occasioni da gol e passano la palla a un compagno e
// ricominciano l'azione»; «a volte partono degli schemi e passano la palla dall'altra rispetto all'uomo libero»): chi ha la palla entro
// «distanza» m dalla porta, con apertura almeno «angolo», nessun difensore di movimento entro «spazio» m e la traiettoria libera
// («corridoio» m) tira subito, in qualunque momento dell'azione (non solo appena ricevuto come OCCASIONE_CHIARA), dopo «reazione» s
// con la palla; se è un compagno a trovarsi così, la palla va a lui per primo (linea libera, rischio di intercetto sotto «rischio»).
// Misura prima (sonda-occasioni, 4 partite): il libero entro 6,5 m tirava 50 volte su 100 e passava 42 (15 su 20 indietro, a chi
// era più lontano e meno libero di lui). Una prima prova con 6,5 m, apertura 0,55 e 2 m di spazio prendeva anche i normali tiri dal
// perimetro contro la zona (9,9 tiri a squadra a partita da 5,9 m, 29 in gol su 100: sonda-tiri-esito, 6 partite): ora valgono le stesse
// misure dell'occasione chiara (5 m, apertura 0,7), con 2,2 m di spazio.
// «largo»: libero tra 5 e 6,5 m (apertura 0,55, 2 m di spazio): passava indietro 12 volte su 44 (sonda-occasioni, 4 partite); ora
// niente passaggio indietro: la palla va solo a un compagno più vicino alla porta e libero, altrimenti finta e tiro.
// Il portiere avversario uscito a meno di «portiere» m toglie l'occasione (il passaggio lo prenderebbe lui).
export const OCCASIONE_PALESE=Object.freeze({ distanza:5, angolo:0.7, spazio:2.2, corridoio:0.7, rischio:0.22, reazione:0.15, portiere:1.6,
  largo:Object.freeze({ distanza:6.5, angolo:0.55, spazio:2, corridoio:0.6 }) });
// CONTROFUGA CON L'UOMO IN PIÙ DAVANTI (v0.91, Ale: «soprattutto quando partono in controfuga dovrebbero andare in porta»): nei primi
// «eta» s del possesso, con più attaccanti che difensori vicino alla porta (entro 9 m contro entro 10,5 m), chi ha la palla punta la
// porta fino a «punta» m; senza difensori davanti tira arrivato a «punta» m (entro «tiro» m se un difensore lo raggiunge da dietro, a
// meno di «raggiunto» m); con un difensore davanti tira entro «punta» m dopo 0,5 s; passa solo in avanti (compagno più vicino alla porta
// di almeno «avanti» m e libero di almeno «libero» m) quando il difensore gli viene addosso (entro «attacca» m), mai indietro.
// Misura prima: in queste situazioni tirava 2 volte su 7; i passaggi andavano a chi stava a 8,9 m, più lontano di lui (7,8 m).
// v1.11 (prova `npm run attacco`): senza nessuno davanti la scelta generica del tiro (e la finta che la precede) non parte prima di
// «punta» m, nel 1 contro 0 della controfuga (`contropiedePortatore` in ia.js: finta e tiro) prima di «unoZero» m, salvo un difensore
// che raggiunge da dietro (entro «raggiunto» m); prima poteva partire per caso già da 6-8 m.
export const VANTAGGIO=Object.freeze({ eta:10, tiro:7, avanti:1, libero:1.8, attacca:2.5, punta:4.6, raggiunto:1.6, unoZero:5.4 });
// UOMO IN PIÙ CHE SI MUOVE (v0.92, Ale: «sull'uomo in più quasi non fanno schemi e anche l'AI del mio attacco: lo schema non parte o se
// parte i movimenti sono impercettibili»). Misura prima (sonda-schemi-uomo, 4 partite, 48 superiorità): il «4-2 classico», uno dei
// quattro schemi del computer, non ha fasi (9 superiorità ferme); negli altri a ogni fase ci si spostava in media di 1,4-2,4 m e dopo
// l'ultima fase si restava fermi fino alla fine (superiorità di 8,7 s, ultima fase dai 3-5 s); la squadra del giocatore restava nel
// 4-2 fermo se non chiamava uno schema. auto = secondi dopo i quali, senza una chiamata, la squadra del giocatore parte da sola con il
// primo dei suoi schemi che ha più fasi; ripete = dopo l'ultima fase si ricomincia dalla prima finché dura la superiorità; deciso = per
// questi secondi dall'inizio di una fase chi deve spostarsi di più di 0,8 m nuota invece di scivolare sulle gambe a metà velocità.
export const UOMO_SCHEMI=Object.freeze({ auto:2, ripete:true, deciso:2 });
// MOVIMENTO CON L'UOMO IN PIÙ (v1.77, David Hart «Power up your power play»; uomo-in-piu-movimento.js). Misura prima
// (`strumenti/sonda-uomo-in-piu.mjs --scene=400`): chi ha la palla faceva 0,45 m (almeno 1 m in 3 tocchi su 100), i due ai pali avevano la linea
// dalla palla aperta il 30% del tempo e ricevevano 3 passaggi su 100, un tiro su cinque finiva sul muro. passi/raggi/raggiPalo = metri intorno
// al posto dello schema dove si cerca (chi ha la palla, perimetro, pali); avanti = quanto conta avvicinarsi alla porta con la palla; slancio =
// quanto è più svelto lo spostamento in verticale con la palla (0,7 → 1,2 m/s); impegna = a questa distanza il difensore è impegnato e la palla
// parte; tieni = secondi massimi in mano prima di passare; vicino = metri dalla porta sotto cui non si entra con la palla;
// scagliona = quanto i due pali possono cambiare profondità cercando acqua (uno esce, l'altro resta sulla linea);
// rivede = secondi fra due scelte; tiro, spazio, linea, compagni, resta = pesi della scelta; corridoio = larghezza che serve al tiro;
// passaggio/alPalo = quanto pesa nel passaggio il tiro che trova chi riceve; palo = valore del tiro da cui il palo conclude subito;
// segnale = valore del tiro da cui il compagno ha l’anello oro (Ale in superiorità).
export const UOMO_MOVIMENTO=Object.freeze({ passi:Object.freeze([1,1.8]), avanti:.3, slancio:1.7, impegna:1.15, tieni:1.2, raggi:Object.freeze([.7,1.4]), raggiPalo:Object.freeze([.7,1.5]), scagliona:.3, vicino:3, rivede:.25,
  tiro:2, spazio:.5, linea:1.8, compagni:2, resta:.25, corridoio:.6, lontano:9, passaggio:4, alPalo:3, palo:.4, segnale:.55 });
// TRANSIZIONE ORDINATA (v0.91, Ale: «a volte in transizione i giocatori si ammassano, ma nelle partite avviene tutto in modo piuttosto
// ordinato anche perché gli uomini sanno dove devono andare»; manuale FIN pp.51-63: la prima apertura allarga e aiuta a portare la palla,
// la seconda dà profondità, il marcatore del centro fa da appoggio centrale). Al recupero lontano dalla porta (controfuga organizzata)
// i cinque posti del perimetro vanno a chi è già dalla parte giusta: costo = metri di lato fino alla corsia del posto, più «lineaPeso»
// per metro di differenza di profondità (i più avanti in prima linea, il più indietro fa il punto), meno «mancino» per un mancino a
// destra, meno «resta» per chi occupa già quel posto. In viaggio le ali nuotano larghe («corsiaAla» m dal centro), i mezzi all'interno
// («corsiaMezzo»), e si va al posto vero entro «avvicina» m (+3 m di raccordo); nessun appoggio vicino a chi porta palla (decisione v0.58:
// prima apertura e appoggio centrale sono quelli delle due aperture del portiere). Lancio lungo (seconda apertura): al compagno almeno
// «avanti» m più avanti, senza difensori davanti, libero di «libero» m, entro «massimo» m, rischio di intercetto sotto «rischio». Misura prima (sonda-transizioni, 4 partite, 394 transizioni): con la controfuga organizzata 0,99 coppie di
// compagni a meno di 2 m e una coppia sotto i 2 m nel 65% degli istanti (senza: 0,49 e 49%): ali e mezzi dello stesso lato nuotavano
// affiancati (corsie a 4 e 3,2 m dal centro) e chi andava al posto del suo numero attraversava la vasca.
// Il punto viaggia almeno «dietroCentro» m dietro il centroboa e, se gli è alla pari, a «latoCentro» m di lato; in transizione i compagni
// si tengono a «separa» m (fuori dalle transizioni 1,6 m). Chi porta palla lontano dalla porta resta nella sua corsia e aggira il
// difensore che gli sta davanti entro «aggira» m (prima scivolava verso il centro e aggirava solo da 1,9 m).
// v1.14 (K): «anticipo» = in viaggio verso il posto dell'apertura si punta un punto della propria corsia a questi metri davanti a sé
// (prima il posto lontano: la corsia si raggiungeva solo all'arrivo e ala e mezzo dello stesso lato nuotavano appaiati).
// «incrocio» = costo, nell'assegnazione dei posti al recupero, di due compagni che si scambierebbero il lato nuotando a meno di
// «incrocioD» m di distanza dalla porta l'uno dall'altro (sonda: incroci per ripartenza 0,33 con la v1.13, 0,43 con le sole corsie).
// v1.16 (Ale 9/12: «se c'è una superiorità portare avanti in modo ordinato la superiorità con l'obiettivo di andare in porta e segnare;
// se non c'è una superiorità chiara si fanno le aperture seguendo gli schemi della transizione. Alla fine della transizione tutti i
// giocatori devono essere nella loro posizione»): «primaStamina» = la prima linea (1, 6, 5) scatta fino ai 2 metri finché ha almeno
// questa energia (prima scattava solo con un vantaggio sul difensore, scelta v0.67, e arrivava insieme alla palla); «primaArrivo» = oltre
// questi metri dalla porta la prima linea non è ancora ai 2 metri; «primaDavanti» = senza superiorità chi porta palla non scatta e non
// va oltre questi metri dietro il compagno della prima linea non ancora arrivato (con la palla ai 7 m la prima linea è ai 2,5 m);
// «inseguito» = salvo un difensore entro questi metri da lui; chi porta palla da ala o da centroboa non torna indietro e scarica a un
// compagno arrivato al suo posto; superiorità chiara = attaccanti alla palla o più avanti (entro «supAtt» m dietro) contro difensori che possono ancora
// rientrare (entro «supDif» m dietro la palla), portieri, espulsi e chi esce per il cambio esclusi; resta per «supTiene» s dopo l'ultimo
// istante in cui c'era (con 1,5 e 0,5 m, la prima prova, un compagno appena dietro la palla bastava a vedere una superiorità che non c'era)
// e con la palla entro «supFino» m dalla porta resta quella di quando li ha passati;
// «finePalla» = senza superiorità la transizione finisce quando la squadra è schierata (ognuno entro «schierata» m dal suo posto),
// dopo 12 s o con la palla a meno di questi metri dalla porta, non dalla linea (ali e centroboa ai loro posti non la chiudono)
// (prima con la palla ai 5,5 m, dove ora stanno i mezzi: la transizione finiva appena un mezzo riceveva al suo posto, con il punto
// ancora a 12 m); «rimorchio» = chi è più di questi metri dietro la palla scatta verso il suo posto, con la stessa energia minima;
// «addosso» = nessuno dei due scatta con un difensore davanti nella sua corsia entro questi metri (lo spingerebbe senza superarlo)
export const TRANSIZIONE=Object.freeze({ lineaPeso:0.6, mancino:0.8, resta:0.5, corsiaAla:6, corsiaMezzo:3, avvicina:5,
  dietroCentro:3, latoCentro:2, separa:2.4, aggira:2.6, anticipo:4, incrocio:4, incrocioD:3, lungo:{ avanti:6, libero:2.5, massimo:17, rischio:0.2 },
  primaStamina:0.35, primaArrivo:4, primaDavanti:4.5, inseguito:2, finePalla:2, schierata:1, rimorchio:3, addosso:1.6, supAtt:0.5, supDif:1.5, supTiene:1, supFino:7 });
// CONTROFUGA (v1.74, capitolo di Tafuro nel manuale FIN mandato da Ale; tempi, linee e falli restano quelli del regolamento 2026).
// APERTURA CENTRALE: il marcatore del centroboa che al recupero è già davanti a lui di almeno «apre» m (con almeno «energia») parte per
// primo al centro, riceve in corsa e porta la palla; i compagni davanti si allargano. Il centroboa alle sue spalle di almeno «battuto» m
// è saltato: 6 contro 5. Al portiere e a chi ha rubato palla basta che sia libero di «servito» m, davanti a lui o al massimo «dietro» m più
// indietro, entro «lungo» m.
// SUPERIORITÀ SU DUE LINEE: 1, 6 e 5 ai 2 metri, 2 e 4 a «seconda» m (a «lato» m dal centro), il 3 a «ultimo» m; prima 2, 4 e 3 andavano ai
// posti dell'attacco schierato (5,5 e 7 m). In triangolo, così nessun difensore ne marca due.
export const CONTROFUGA=Object.freeze({ apre:0.3, energia:0.35, battuto:0.4, servito:0.8, dietro:1.5, stacco:1.6, arrivo:8.5, lungo:14, primaLibera:1.1, primaLato:2, seconda:4.7, lato:2.4, ultimo:6.3, varco:1.7, largo:4.4, eta:12, lineaPeso:2, incrocioD:1.6, rientra:1.5, aggiraDa:6, aggiraLato:1.5 });
// DUE CONTRO DUE IN RIPARTENZA (v1.82, due-contro-due.js). Si riconosce entro «eta» s dal recupero, con la palla fra «fino» e «da» m dalla porta,
// il terzo attaccante almeno «terzo» m e il terzo difensore almeno «terzoDifende» m dietro la palla. Larghi «largo» m dal centro; a «incrocia» m si
// scambiano il lato: chi ha la palla arriva a «conclude» m e a «stretto» dal centro, l'altro a «sottoPorta» m e «palo» dal centro. Tira chi vale
// di più (valoreTiro, 0-1): da solo sopra «basta», negli ultimi «ultimo» s sopra «bastaFine»; si passa se il compagno vale «meglio» in più.
export const DUE_CONTRO_DUE=Object.freeze({ eta:12, da:12, fino:4.5, terzo:2, terzoDifende:1.5, durata:6, largo:2.8, incrocia:7.5, conclude:4.6, stretto:1.2,
  sottoPorta:3, palo:2, tiro:6.8, corridoio:0.5, basta:0.55, bastaFine:0.35, ultimo:1.2, meglio:0.05, riceve:0.8, superato:0.3, riceveSuperato:0.45, rischio:0.3 });
// TIRI SPECIALI IN CONTROFUGA (v0.31, prima scritti in controfuga.js): tasto a comparsa per il giocatore e scelta del computer.
// durata e pausa del tasto (s); sotto «vicino» m colonnello, sopra schizzo; tra «min» e «max» m dalla porta; il computer arriva fino a
// «maxComputer». v0.81 (Ale: «troppi tiri a schizzo e colonnello»): solo nella controfuga vera, entro «eta» s dal recupero della
// palla. Prima bastava nuotare verso la porta senza nessuno davanti, anche a metà dell'attacco schierato.
export const QTE={ durata:1.4, pausa:2.5, vicino:5.5, min:2.5, max:8, maxComputer:6.5, eta:9 };
// v0.88 (Ale: «se è in controfuga può scegliere anche lo schizzo (se non è troppo stanco e se ha qualità nel gioco) o il colonnello (se è
// meno stanco e qualità nel gioco)»): niente più tasto a comparsa per schizzo e colonnello. Dentro l'area (PALOMBELLA.area), nella
// controfuga vera, il tocco di TIRO li sceglie da solo: colonnello con energia almeno «colonnello», schizzo con energia almeno «schizzo»,
// se la Precisione è almeno «qualita»; altrimenti il polso. Tenuto resta il tiro normale (v0.81). Il computer, con la stessa occasione,
// sceglie lo speciale «computer» volte su uno quando tira (come la v0.81 nel tiro subito dopo la ricezione), altrimenti il tiro classico.
// Prima: colonnello sotto QTE.vicino m, schizzo sopra, fino a QTE.max m, per tutti.
// v2.77 «disteso»: quanto il corpo deve essere orizzontale (0 = in verticale, 1 = disteso a nuotare) per colonnello e schizzo.
// Ale: «il colonnello non può essere fatto se il giocatore è in posizione verticale (così come lo schizzo)». Prima 0,35 oppure 0,9 m/s.
export const SPECIALI=Object.freeze({ colonnello:0.6, schizzo:0.35, qualita:70, computer:0.35, disteso:0.7 });
// PALOMBELLA (v0.88, Ale: «puoi anche togliere il tasto della palomba»). Il portiere è «fuori dai pali» oltre «portiereFuori» m dalla
// sua linea di porta (di norma sta a 0,7 m) o oltre «fuoriLato» m di lato dal centro della porta, oppure se non c'è. Dentro «area» m
// dalla porta la palombella è un tipo di tiro: TIRO la sceglie da solo quando il portiere è fuori dai pali. Fuori area compare il tasto
// PALOMBELLA se il portiere è fuori dai pali e il tiratore è in buona posizione: entro «max» m, non oltre «angolo» rad dal centro della
// porta, nessun avversario entro «libero» m; dura «durata» s, poi «pausa» s prima di ricomparire. Il computer la tira con la stessa
// occasione, ogni secondo con probabilità «computer». Non è detto che sia gol: precisione, distanza e rientro del portiere decidono.
// La palombella è un gesto di misura (tiri.js doShoot): errore di lato × «errore», in lunghezza × «errore» con il fattore «erroreAlto» al
// posto di 0,35 del tiro teso; la Precisione del tiratore lo riduce come per gli altri tiri.
// v1.60: portiereFuori 1,3 → 1,5 m. Al centro il portiere ora sta normalmente fino a 1,15 m dalla linea (prima 0,7): non è «fuori».
export const PALOMBELLA=Object.freeze({ area:6, max:10, angolo:0.6, libero:1.6, durata:1.2, pausa:2, portiereFuori:1.5, fuoriLato:2.2, computer:1.4,
  errore:1.5, erroreAlto:1.2 });
// IL PORTIERE SULLA PALOMBELLA (v1.77, Ale: «tiro parabilissimo e il portiere non para anche se sta sul palo corretto»). La vede salire e
// la segue: arretra a «indietro» m/s e si sposta di lato a «lato» m/s (Posizionamento 40 e quanto si aggiunge a 99); spalla, braccio e
// fianco = metri sull'acqua, portata della mano e mezza larghezza delle spalle; la prende con «avanti» m di spazio davanti al petto, mai a meno di «linea» m dalla porta.
// Se ci arriva la para con probabilità «presa», che scende a zero quando mancano «margine» m. Scavalcarlo resta possibile solo se è
// davvero uscito, o con una palla sul palo lontano. corto = quanto allunga il braccio chi la valuta male; anticipo = secondi fra mano
// pronta e palla; la palla che va fuori di oltre «lascia» m la guarda uscire.
// Chi arretra non riesce ad alzarsi: dopo «pieno» m all'indietro la spalla sta «basso» m più giù e la presa cala di «perdita». Prima si sorteggiava con una penalità fissa e il braccio restava fermo: 56 gol su 89 passavano a portata di mano.
export const PALOMBELLA_PORTIERE=Object.freeze({ indietro:[.9,.6], lato:[1.1,.8], spalla:.46, braccio:.82, fianco:.18, comoda:1.05, avanti:.35, linea:.3,
  mano:.8, quotaMano:.7, pesoDietro:.6, presa:.95, margine:.35, corto:.6, anticipo:.1, lascia:.3, basso:.22, pieno:1, perdita:.35 });
// USCITA DEL PORTIERE (v0.88): quando chi porta palla è libero verso la porta (nessun difensore di movimento alla sua altezza o più
// avanti, fino a «dietro» m indietro, entro «corridoio» m dalla linea palla-porta: controfuga, entrata, difensore battuto che insegue)
// ed è entro «da» m dalla porta, il portiere esce dai pali verso la palla per chiudere l'angolo: base + extra × Uscita (statistica del
// portiere da 40 a 99, prima mai usata) metri dalla linea di porta, mai più vicino di «distanza» m a chi porta palla. Prima restava
// sempre a 0,7 m dalla linea.
// v1.60: «tieni» = secondi per cui l'uscita continua se un difensore entra per un attimo nel corridoio (prima usciva e rientrava);
// «piena» = distanza dell'attaccante a cui il portiere è fuori del tutto: fra «da» e «piena» avanza un po' alla volta.
export const USCITA_PORTIERE=Object.freeze({ da:9, base:1.0, extra:1.4, distanza:1.6, corridoio:2, dietro:0.5, tieni:0.6, piena:5.5 });
// PORTIERE FELINO (v1.60, Ale: «esce dai pali e poi torna indietro a nuoto … ha dei movimenti che sono puro riflesso, lui sì che può
// essere scattoso, quasi come un gatto»). Riferimento: fotogrammi di Serbia–Italia 2026 (docs/riferimenti/).
// - posto: metri dalla linea con la palla all'ala e con la palla al centro (fotogrammi: 0,4 e 0,9-1,4; prima sempre 0,7);
//   uomoInMeno = al centro con un compagno espulso: più vicino ai pali, la palla cambia fascia in fretta (fotogrammi: 0,8);
//   «angolo» = profondità della palla / distanza dalla porta a cui comincia e finisce il passaggio dall'uno all'altro; con la palla
//   vicina resta più indietro: al massimo «vicino» volte la distanza oltre il primo metro;
// - porta: entro questi metri dalla linea si muove sempre in verticale guardando la palla, mai a nuoto;
// - spinta e frena: accelerazione di gambe in m/s² quando si piazza e quando parte il tiro; tuffo = velocità di lato
//   in m/s con Riflessi 40 e quanto si aggiunge a 99 (prima 1,6 + 2,2). Stime di gioco, non misure.
// v2.05 (Ale, video del 26/12: «il portiere dopo lo scatto iniziale raggiunge la porta senza nuotare con le braccia e non è normale»): nuota = metri
// dal suo posto oltre i quali ci va a stile libero come gli altri, anche di lato (dallo scatto iniziale sono 3,75 m; fra un palo e l'altro, nel
// gioco, non più di 2,7: lì resta in verticale); arriva = metri dal posto a cui si rialza e finisce di gambe.
export const PORTIERE_FELINO=Object.freeze({ posto:[0.4,1.15], uomoInMeno:0.8, angolo:[0.3,0.75], vicino:0.35, porta:3.4, lato:3.2,
  spinta:9, frena:9, spintaTuffo:60, frenaTuffo:40, tuffo:[2,2.4], nuota:3, arriva:1.2 });
// PAZIENZA in parità: secondi di possesso (su 28) prima di cominciare a cercare il tiro anche senza occasioni, e secondi per
// arrivare alla piena voglia di tirare. v0.64: [24, 3] → [25, 2,5].
export const PAZIENZA=[25,2.5];
// FINE_AZIONE (v0.64, prima scritti in ia.js): negli ultimi «secondi» del possesso si tira con probabilità «voglia» a ogni decisione,
// negli ultimi «ultimi» secondi con probabilità «ultima» (qualunque sia l'occasione). v0.64: secondi 6 → 4,5.
export const FINE_AZIONE={ secondi:4.5, voglia:0.35, ultimi:2.5, ultima:0.9 };
// v0.94, Ale: niente palleggio senza sbocco e finali giocati con il cronometro.
// Scelte tattiche in secondi/metri, non aumenti di velocità, mira o potenza.
export const RITMO_ATTACCO=Object.freeze({ ritorno:3.2, penalitaRitorno:1.8, penalitaRipetuto:3.4,
  progresso:1, pressione:1.25, chiusura:4.5, preparazione:0.65, rischioPassaggio:0.3 });
export const FINALE=Object.freeze({ da:120, recuperoAvversario:8, minimo:6, massimo:16,
  prepara:3, pariCostruzione:14, rischio:0.28, ritmoDifesa:0.75, insisteDifesa:0.18, riservaTimeout:60 });
// PASSAGGI CON UNO SCOPO (v1.20, Ale 10/12: «se la passano tra 1 e 2 o 4 e 5, senza provocare nessuna reazione sulla difesa»; sonda
// strumenti/sonda-decisioni-attacco.mjs, 8 partite tra computer: il 42% dei passaggi ad attacco arrivato in parità era tra 1 e 2 o tra
// 4 e 5, chi riceveva aveva il difensore a 1,6 m e un secondo dopo a 1,4 m; il centroboa riceveva un passaggio su 25). Nella scelta del
// computer (tiri.js bestPassTarget), ad attacco schierato: l'ala (posti 1 e 5) che da dove si trova non può tirare (libera di
// «tiroSpazio» m con angolo almeno «tiroAngolo») né servire il centroboa riceve solo se non c'è di meglio («vicolo» punti in meno, anche
// quando chi passa è contrastato: con 2,2 punti e lo sconto ai contrastati la quota restava al 41%). Il centroboa conta solo se dall'ala
// si serve e da chi passa no, e l'azione è già al punto in cui la palla va al centro (vantaggio di CENTRO_ATTESA almeno «boa»): con
// «servibile dall'ala» e basta la quota restava al 40% (47% contro il pressing) e le ali servivano il centroboa 1 volta su 15, ridandola
// indietro le altre. Un passaggio a chi è più lontano di
// «lontano» m dalla linea di porta costa «indietro» punti per metro, tranne per chi esce da un contrasto (prima nessun limite: il
// retropassaggio di 6 m valeva quanto un appoggio). Stime, non misure.
export const PASSAGGI_SCOPO=Object.freeze({ vicolo:3.5, tiroSpazio:1.8, tiroAngolo:0.4, boa:0.5, lontano:8.5, indietro:0.9 });
// CHI È MARCATO STRETTO NON RESTA FERMO (v1.20, Ale 10/12: «rimangono con la palla in mano per 5 o 10 secondi senza passarla,
// soprattutto 1 e 5»; sonda con un «Ale simulato» che marca stretto chi ha la palla: le ali tenevano fino a 7-9 s, nel 94% di quei
// momenti senza un compagno a cui passare; contrastando ogni 1,2 s, il centroboa girato verso la porta aspettava fino a 16 s perché da
// contrastato non si tira). Ad attacco schierato in parità, dopo «muovi» s di palla in mano senza un passaggio sicuro, chi la tiene nuota
// con la palla fino a «metri» m verso il perimetro libero (via dal difensore e dall'angolo) e il compagno vicino del perimetro gli va
// incontro fino a «appoggio» m da lui; dopo «forza» s passa anche con un rischio fino a «rischio» oppure, entro «tiro» m con la linea
// libera, tira. Il centroboa girato verso la porta e contrastato scarica dopo «centro» s. Chi è contrastato senza respiro da «fallo» s
// (un contrasto prima che finisca l'effetto del precedente, CONTRASTO.pressione 1,1 s) con il difensore addosso lascia la palla
// sull'acqua e si prende il fallo semplice (regole WA: si contrasta chi tiene la palla, non si trattiene chi l'ha lasciata), ma non negli ultimi FINE_AZIONE.secondi dell'azione, dove si tira. Il blocco o
// l'entrata chiamati in automatico si aspettano al massimo «attesa» s di palla in mano (prima 3,2 s per preparare il blocco più 2,8 s per
// l'entrata). Stime: nelle partite vere il perimetro tiene la palla 0,6-1 s per tocco (v0.61).
export const SBLOCCO=Object.freeze({ muovi:1.2, metri:2.2, appoggio:2.8, forza:2.8, rischio:0.42, tiro:8, centro:0.7, fallo:1.5, attesa:2.2 });
// SOTTO PORTA SI TIRA (v1.20, Ale 10/12: «ricevono sotto porta e non tirano e la rimandano al compagno indietro per ricostruire
// l'azione»; sonda, 8 partite tra computer: chi riceveva entro 5 m dalla porta, escluso il centroboa, la ridava indietro 58 volte su 100
// e tirava 19). Chi riceve entro «distanza» m con angolo almeno «angolo» e la linea di tiro libera (corridoio «corridoio» m verso uno dei
// due pali) tira dopo «reazione» s, anche marcato e nei secondi della costruzione (prima il riflesso del passaggio sotto pressione
// partiva a 0,18 s); senza linea libera passa come prima. Non con l'uomo in più (lo schema), non il centroboa (lotta e girata), non con
// il tiro libero dentro i 6 m (regolamento). Stime.
export const SOTTO_PORTA=Object.freeze({ distanza:5, angolo:0.45, corridoio:0.6, reazione:0.2 });
// SULLA RESPINTA E TAP-IN (v1.34, Ale 18/12: «Portiere: seconda parata e uscite. Tiri nuovi: tap-in»; sonda strumenti/sonda-respinte.mjs,
// 8 partite tra computer: 251 respinte del portiere, l'attacco riprendeva la palla 33 volte, dopo 1,7 s, e le seconde conclusioni
// entro 3 s erano 4; i tiratori che seguono il tiro non c'erano e la respinta in volo la poteva prendere solo la difesa).
// - Sul tiro i «quanti» attaccanti più vicini alla porta entro «raggio» m (non chi tira, non il giocatore di Ale) vanno sulla respinta:
//   a «davanti» m dalla linea di porta, dal loro lato entro «lato» m dal centro, finché la palla resta vagante (al massimo «durata» s).
// - La respinta in volo si prende a portata di mano (PRESA.raggio) da tutte e due le squadre, non più solo dalla difesa.
// - Chi riprende la respinta entro «tiro» m dalla porta tira subito (dopo «reazione» s, entro «finestra» s) se ha una linea verso un
//   palo (corridoio «corridoio» m), anche il centroboa; entro «tapIn» m è un tap-in: tocco subito verso la porta (CARICHE.tocco),
//   senza forza (metà della velocità massima: 10-12 m/s), lontano dal portiere. Anche il tiro al volo entro «tapIn» m è un tap-in.
// - Il portiere va sulla palla vagante solo se ci arriva prima dell'attaccante più vicino («portiere» m di margine); se no resta in porta
//   per la seconda parata (prima andava sempre, se era il più vicino della sua squadra entro 6,5 m).
// Misure tattiche del gioco (stime), non regolamento.
export const RESPINTA=Object.freeze({ raggio:4.5, quanti:2, davanti:1.6, lato:1.4, durata:2.5, tiro:4.5, reazione:0.1, finestra:0.8,
  corridoio:0.45, tapIn:2.2, portiere:0.4 });
export const MOVIMENTI_ATTACCO=Object.freeze({ bloccoVicino:1.15, bloccoDurata:3.2, bloccoSosta:0.6,
  bloccoScarto:1.35, bloccoArrivo:.3, bloccoLatoMin:1, uscitaDurata:2.2, uscitaProfondita:4.15, uscitaLato:3.1, spazioCentro:1.25,
  preparaBlocco:3.2, preparaBloccoMetri:6, riprovaUscita:.2, usciteAlternative:[[5,3.8],[4.3,4.8],[3.8,3.4]] });
// SUPERIORITÀ del computer (v0.58): pronta = secondi prima di cercare il tiro; dopoCambio = per quanti secondi dopo un passaggio
// che ha cambiato lato si tira subito (da cambioDa secondi in poi); libero = da quando si tira se davvero liberi; attesa/rampa = la
// voglia di tirare cresce da «attesa» ad «attesa + rampa» secondi. Reale: 52% di superiorità trasformate (Mondiali 2025).
// v0.58: pronta 5 → 7 s, voglia da 5-9 a 9-13 s; v0.59: pronta 9 s, voglia da 8 a 12 s.
// v0.65 (`strumenti/sonda-superiorita.mjs`): i tiri dei primi 10 s andavano in gol il 60-65% delle volte, quelli dopo i 10 s il
// 30% (difesa e portiere ormai piazzati) → pronta 9 → 7 s; le ali sui 2 metri facevano quasi metà dei tiri con il 27% di gol (i
// tiri frontali il 57%) → sotto «stretto» di apertura (distanza dalla linea di porta divisa per la distanza dalla porta: 1 = di
// fronte, 0,35 = ala sui 2 metri) non si tira al volo e la voglia si moltiplica per «strettoVoglia»: la palla va a chi vede più porta.
// v1.26 (punto 07): con due uomini in più (6 contro 4) il tiro pulito si cerca dopo «doppia» secondi (non 7) e la voglia di tirare sale
// da lì: la difesa a quattro non può coprire sei attaccanti e due restano sempre liberi.
export const SUPERIORITA={ pronta:7, dopoCambio:1.6, cambioDa:3, libero:8, attesa:8, rampa:4, stretto:0.5, strettoVoglia:0.25, doppia:2.5 };
// RIPARTENZA con la palla a un giocatore di movimento (v0.58): arrivato = sotto questa distanza dal posto non si scatta più;
// transizione = finché la palla è oltre questi metri dalla porta avversaria i compagni vanno dritti ai loro posti d'attacco scattando
// (fuori dalla controfuga organizzata). v1.16: tolto d3 (il 3 andava a 7 m), ora il posto d'arrivo è quello dell'attacco schierato.
export const RIPARTENZA={ arrivato:2.5, transizione:10 };
// SCATTI (v0.67, punto 5 di Ale: «il computer scatta troppo e si stanca»; `strumenti/sonda-scatti.mjs`): dopo ogni cambio di
// possesso partono tutti subito (richiesta della v0.54), ma scatta solo chi serve (scelta di Ale, 20/11/2026). Prima i giocatori
// di movimento scattavano per il 27% del tempo, due scatti su tre nelle transizioni (ripartenza e rientro), e passavano il 37% del
// tempo sotto la soglia dei cambi: in partita.js chi aveva il posto a più di 4 m scattava comunque fino a stamina 0,35.
// ripartenza = in ripartenza scatta chi non è più di questi metri dietro al difensore più vicino (rispetto alla porta avversaria) o
// non ha nessun difensore entro «spazio» metri; gli altri nuotano senza scatto. rientro = in rientro scatta chi ha il suo uomo più
// vicino alla propria porta di lui (o meno di questi metri dietro), o che gli è scappato.
// Prove su 16 partite: −0,5 / 4 m: controfughe da 3,5 a 0,9 a partita (reale circa 2); 0 / 3 m: 1,5 a partita.
export const SCATTI={ ripartenza:0, spazio:3, rientro:0 };
// CENTRO_ATTESA (v0.64): in parità la palla entra al centroboa dopo la costruzione: il vantaggio di passarla al centro cresce da
// «da» ad «a» secondi d'azione (prima c'era subito, e l'azione finiva presto con espulsione, girata o fallo). v0.81 (Ale: «pochi
// passaggi al centroboa»): da 7-15 a 3-9 s; «ingresso» = vantaggio in più per l'ingresso classico, con il marcatore dietro o al
// fianco (palla in acqua davanti al centroboa, poi lotta): prima la palla gli arrivava quasi solo da libero o con il marcatore
// davanti, e lui si girava e tirava.
export const CENTRO_ATTESA={ da:3, a:9, ingresso:1.2 };
// GIRO_PALLA (v1.41, Ale 19/12: «attacco più paziente però ci deve essere circolazione di palla e non che un giocatore si tiene la palla
// per 10 secondi e poi la passa. Il punto è far circolare la palla per aprire gli spazi»; sonda `strumenti/sonda-parita.mjs`, 6 partite
// ITA–HUN, v1.40: azioni in parità di 13,9 s contro circa 21 s nelle partite vere, Mondiali 2009; 0,8 cambi di lato e 5,6 passaggi per
// azione). Nell'attacco schierato del computer in parità il giro è compiuto dopo «passaggi» passaggi tra giocatori di movimento e
// «cambi» cambi di lato della palla (oltre «lato» m dal centro del campo), oppure dopo «secondi» d'azione, oppure agli ultimi «chiusura»
// secondi del possesso. «verso» premia il cambio lato o la prosecuzione del giro. L'entrata automatica aspetta.
// La lotta lontano dal servizio resta a LOTTA_FASE.minimo e dopo il giro cresce in «lotta» s. Su un servizio
// in arrivo o controllato, la difesa reagisce alla minaccia reale.
// Sonda, 6 partite, variante più vicina: azioni in parità 13,9 → 14,5-15,0 s, passaggi per azione 5,3 → 6,4-6,7, cambi di lato
// 1,5 → 1,8-1,9. Stime da partite viste, senza fonte numerica.
export const GIRO_PALLA={ passaggi:5, cambi:2, lato:1.5, secondi:18, chiusura:9, verso:1, lotta:8 };
// CENTROBOA CON LA PALLA (v0.81, Ale: «poche beduine e pochi passaggi al centroboa»). Studio su 11 partite d'élite maschili (7 di
// campionato italiano, 4 di Champions League; «Elite water polo: a technical and tactical analysis of the centre forward role»): delle
// azioni del centroboa, gol 6,7%, tiro senza gol 7,2%, espulsione procurata 41,4%, fallo in attacco 17,9%, palla rubata 16,6%,
// passaggio sbagliato al centro 10,1%; il centroboa procura il 67,6% delle espulsioni. Prima della v0.81 il centroboa con la palla si
// girava da solo verso la porta appena il marcatore non gli stava proprio dietro, e tirava di fronte (nessuna beduina).
// addosso = entro questi metri (la distanza della lotta) il marcatore al fianco o dietro non lo lascia girare: tiene la palla di
// spalle alla porta (con 1,3 m bastava che il marcatore si staccasse di poco perché si girasse da solo e tirasse); ogni
// decisione (0,45-0,85 s), dopo «tiroDa» s di lotta tira di beduina o di sciarpa con probabilità «tiro», dopo «girataDa» s prova a
// girarsi nuotando attorno al marcatore con probabilità «girata». Dopo «scarico» s cerca l’appoggio se entrambe le uscite sono chiuse. girarsi = secondi di palla
// in mano prima del tiro quando riceve già girato verso la porta con il marcatore ancora nella lotta (prima 0,12 s: tirava subito).
// girataDurata: il giro reale da dietro richiede circa 2,6 s con l'inerzia ordinaria; 2,4 s lo interrompeva prima del vantaggio.
export const CENTRO_PALLA={ addosso:1.8, tiroDa:0.4, tiro:0.3, girataDa:0.6, girata:0.15, girataDurata:3, scarico:1.8, girarsi:0.45 };
// ENTRATA, il taglio verso la porta (v0.66, punto 4 di Ale: «gol su entrata quasi zero»; `strumenti/sonda-entrate.mjs`): il
// computer non entrava mai (giocava sempre l'«Arco», che non ha tagliante) e, con lo schema «Entrata», a chi entrava la palla
// arrivava appena partito, a 7,7 m dalla porta, e il taglio finiva lì (una entrata su 25 finiva con un tiro).
// azione = quota delle azioni in parità in cui il computer manda in entrata un mezzo (Pos. 2 o 3; prove: 0,35 → 24% dei gol su
// entrata; 0,15 → 7%, ma espulsioni da 10,5 a 9,2 e superiorità dal 46 al 40% su 16 partite; 0,08 → 6%, il resto come prima);
// ogni = secondi tra due entrate
// della stessa squadra (prima 7: 81 entrate a partita con lo schema «Entrata»); vicino = metri dalla porta entro cui chi entra
// riceve, se ha almeno «vantaggio» metri sul difensore più vicino (che gli resta alle spalle) o almeno «libero» metri di spazio;
// tiro = secondi dalla ricezione in cui tira subito.
export const ENTRATA={ azione:0.08, ogni:12, vicino:5, vantaggio:1.0, libero:2.0, tiro:1.2 };

// Entrate reattive v0.68: indicazioni tecniche di Ale (20/11/2026), passaggio al vicino e taglio 3→5/1,
// 2 al palo e mezze entrate solo con la testa avanti. Metri e secondi; nessuna probabilità di gol/fallo aggiunta.
// Lato a mano sfavorevole: coppia mancina oppure media velocità/precisione/forza almeno 84.
// I tempi generali COSTRUZIONE/PAZIENZA e la quota ENTRATA.azione restano invariati.
// SCHEMI CONTRO IL PRESSING (v0.90, Ale; entrate.js `schemaDovuto`): il computer chiama sempre uno schema contro il pressing in parità,
// al massimo «massimo» per possesso; un secondo «intervallo» s dopo l'inizio del primo, solo con almeno «tempo» s di possesso ancora. Il
// passaggio che avvia lo schema va anche a un compagno marcato, purché la linea sia sicura (rischio di intercetto sotto «rischio») e il
// portatore non sia oltre «profondita» m dalla porta; se dopo «attesa» s lo schema con il passaggio non è partito, entra il mezzo del
// lato debole.
export const SCHEMI_PRESSING=Object.freeze({ massimo:2, intervallo:7, tempo:9, rischio:0.3, profondita:10, attesa:2.5 });
export const ENTRATE_REATTIVE={ pressing:1.55, attacco:8.5, appoggio:6.8, fondo:2.35, palo:1.7,
  diagonale:4.6, corridoio:2.7, alaSale:3.25, stringe:2.05, testa:0.65, manoAbile:84,
  durata:6.4, attesaAppoggio:2.8, centro:4.3, difensoreForte:80, divario:8,
  // Una risposta alla circolazione contro pressing, senza interrompere la ripartenza al primo tocco.
  // Margine per arresto/arrivo: il corpo si ferma poco prima dell'obiettivo (12 cm),
  // senza restare appena fuori dai 5 m richiesti per decidere il passaggio.
  circolazione:6, passaggi:2, mezzaMetri:1.4, mezzaMin:0.6, mezzaMargine:0.2 };
// SCHEMI IN PARITÀ v1.28 (Ale: «bisogna aumentare il numero di schemi a uomini pari ... vanno messi a disposizione a rotazione», «3 alla
// volta, di quelli che si possono chiamare in quel momento», «anche il computer»; entrate.js e chiamate-attacco.js; i movimenti stanno in
// TAPPE_SCHEMI). Ala «larga»: entro alaProfondita m dalla porta e oltre alaLargo m dal centro; il lato debole lo decide la palla oltre
// latoPalla m dal centro. offerte = chiamate mostrate insieme ad Ale; dalLato = m di lato da cui la palla rende di più a U, I, T e G
// (v1.65, «momento giusto»). Il computer fa l'uscita del centro solo con il centroboa anticipato: marcatore entro anticipo m, dalla
// parte della palla (sonda-schemi-parita, 8 partite: prima partiva in uno schema su tre, 33 possessi con il 55% in gol; così 16).
export const SCHEMI_PARITA=Object.freeze({ alaProfondita:3.7, alaLargo:3, latoPalla:0.8, offerte:3, anticipo:1.8, dalLato:2.2 });

// SCHEMI A TAPPE v1.65 (schemi-tappe.js; Ale: «ci sono ancora pochi schemi a uomini pari ... se uno schema viene chiamato nel momento
// giusto e si passa veramente la palla al giocatore smarcato, le probabilità di fare gol aumentano»). Ogni coppia è [metri dalla porta,
// metri di lato dalla parte dello schema]; tempi in secondi. Geometria scelta con strumenti/sonda-schemi-giocatore.mjs (un giocatore
// modello che chiama, serve chi si libera dopo 0,35 s e tira). «tappa» = tempo massimo per un punto intermedio; «durata» = dopo quanto
// lo schema finisce da quando tutti sono arrivati.
export const TAPPE_SCHEMI=Object.freeze({ tappa:2.4, arrivo:.55, fermo:.65, durata:1.6,
  taglio:Object.freeze({ dentro:6, fuori:3, dove:[4,2.5], spalla:.55, metaDentro:[2.5,2.2], metaFuori:[4.8,.6], attesaFuori:.2 }),
  palo:Object.freeze({ sopra:4, sotto:2.6, profondita:2.6, lato:2.5, arrivo:.8 }),
  incrocio:Object.freeze({ dentro:2, fuori:4, dove:[4.2,3.6], spalla:.55, metaDentro:[3.4,.6], metaFuori:[2.6,3.4], attesaDentro:.4 }),
  uscita:Object.freeze({ sotto:[2.4,2.2], sopra:[3.9,2.2], centro:[2.7,.2], fuori:[3.6,4.4] }),
  // v1.87: 3,6 e 2,4 → 3,8 tutti e due, chi passa davanti largo «oltre» 1,2 m dalla mezzeria. Con lo scatto più lento quello che passava a 2,4 m
  // restava fermo contro il centroboa e il suo marcatore. Gol per chiamata su 200: in pressing 34 → 29%, contro la zona 15 → 21%
  ali:Object.freeze({ sopra:3.8, sotto:3.8, oltre:1.2, profondita:2.6, lato:2.4, arrivo:.8 }),
  giostra:Object.freeze({ entra:[3.6,2.2], scivola:[2.4,-1.8], centro:[2.7,-.4], palo:[2.6,-3], sale:[5,-3.4] }),
  torna:Object.freeze({ entro:9, vicino:2.5, lontano:9, ideale:5, dentro:3.6, fuori:5.4, stringe:.4, finta:1.8 }) });
// ORDINE DOPO LO SCHEMA (v1.77, entrate.js `riordinaPosti`; Ale: «meglio avere ordine che casino»). Ognuno va al posto più vicino:
// attraversare l'area davanti alla porta (entro «davanti» m) costa «traversa» m in più, il posto che aveva già vale «resta» m, un mancino
// preferisce il lato destro («mancino» m). Chi entra e
// per «bloccato» s non avanza di «avanza» m, vicino alla porta, rinuncia: lo schema finisce e si torna in ordine.
export const ORDINE=Object.freeze({ davanti:5.2, traversa:4, resta:.8, mancino:1.2, bloccato:.8, avanza:.3 });
// LA DIFESA LEGGE LO SCHEMA (v1.65, contro la monotonia): quanto è probabile che chi difende lo riconosca alla partenza. «base» più
// «bravura» per la Difesa media dei marcatori (40-99 → 0-1), più «ripetuto» per ogni volta che lo stesso schema è fra gli ultimi
// «memoria» di quella squadra. Se lo legge, dopo «reazione» s i marcatori vanno dove il loro uomo riceverà: «porta» m verso la porta e
// «palla» m verso chi passa. La difficoltà vale per il computer che difende.
export const LETTURA_SCHEMI=Object.freeze({ base:.16, bravura:.2, ripetuto:.3, memoria:3, massimo:.92, reazione:.5, porta:.45, palla:.5 });

// L'ATTACCO LEGGE LA DIFESA (v1.83, lettura-difesa.js; principi dal documento di Litvak mandato da Ale, distanze e tempi del gioco). La difesa
// si riconosce dopo «legge» s; «lato» = m dal centro oltre cui la palla è da una parte; al massimo «massimo» schemi per azione, uno ogni
// «ogni» s, con almeno «tempo» s da giocare e la palla entro «palla» m dalla porta; «contro» = schemi in ordine di preferenza. Coppie [metri
// dalla porta, metri di lato]. Doppio centroboa, contro la M: chi entra passa accanto al marcatore («spalla») e si ferma davanti alla porta
// («porta»), il centroboa si sposta dall'altra parte («centro»), il 3 dopo «attesa» s prende il posto lasciato («tre») e i due fuori stanno in
// «esterno»; si serve uno dei due al centro oppure chi fuori è libero da «libero» m ed entro «tiro» m dalla porta. «centro» in alto = metri
// dalla porta del centroboa contro la zona (contro il pressing 2,6). «avanza»: chi riceve contro la zona fra «finoA» e «da» m va avanti di
// «passo» m per volta finché un difensore non è a meno di «spazio» m davanti a lui.
export const LETTURA_DIFESA=Object.freeze({ legge:.8, lato:1.2, tempo:5.5, ogni:6, massimo:2, palla:8.5, centro:3.2,
  contro:Object.freeze({ zona:'IUG', zona2:'IT', emme:'W' }),
  doppio:Object.freeze({ spalla:[4,3.6], porta:[2.5,1.6], tre:[5.6,2.9], centro:[2.7,-1.3], esterno:[5.6,2.9], attesa:.2, tiro:6.6, libero:2 }),
  avanza:Object.freeze({ da:8, finoA:4.6, passo:1, spazio:1.6 }) });

// SMARCAMENTO CON IL CONTROMOVIMENTO (v1.83, smarcamento.js; manuale FIN 3.2.1). Chi è marcato a meno di «stretto» m, entro «lontano» m da
// chi ha la palla e a più di «dentro» m dalla porta, va di «passo» m verso la porta per «dentroT» s e poi torna fuori di «fuori» m oltre il
// punto di partenza, al massimo «fuoriT» s. Si parte fra «attesa» e «oltre» s dopo la ricezione del compagno. «premio» = quanto pesa nella scelta del passaggio.
export const SMARCAMENTO=Object.freeze({ stretto:1.7, lontano:7.5, dentro:3.4, palla:10, attesa:.05, oltre:1.2, passo:1.2, dentroT:.45, fuori:.9, fuoriT:.95, premio:1.2 });

// Servizio alla boa v0.70: qualifiche geometriche del gioco, non dati di frequenza
// reale. Nessun bonus nuovo al gol: si riusano i punteggi del passaggio già libero.
// Il portiere resta un rischio sulla presa: raggio PRESA.portiere + margine, poi
// proiezione della sua velocità verso la boa sul tempo di volo (massimo 0,8 m).
export const SERVIZIO_BOA={ passaggio:8.5, porta:6, spazio:2.1, fronte:.65,
  corridoio:.55, rischio:.18, dietroNonCopre:.25, areaLaterale:3.58, lineaPalla:.05,
  portiereMargine:.35, portiereAnticipo:.8, voloMinimo:.25 };

// ---------- PASSAGGI, INTERCETTI E PALLE PERSE (fisica.js, tiri.js) ----------
// INTERCETTO: probabilità che un difensore sulla linea legga il passaggio (base, più «lungo» per i passaggi che volano a lungo).
// Reale: palla persa in circa il 20% delle azioni in parità (Mondiali 2009). v0.60: 0,09/0,3 → 0,12/0,36; v0.64: base 0,12 → 0,14.
export const INTERCETTO={ base:0.14, lungo:0.36 };
// SCATTO e PALLA_APPENA_PRESA (v1.87, Ale con Barceloneta e Ferencváros: «il gioco ora mi sembra molto frenetico»).
// SCATTO: quanto lo scatto è più veloce del nuoto normale (prima 1,65: il più veloce faceva 50 metri in 17 secondi veri, il primato del
// mondo è circa 21; ora in 19). PALLA_APPENA_PRESA: nei primi «secondi» dell'azione il computer contrasta e legge i passaggi la metà delle
// volte, perché una azione su tre finiva entro 8 secondi con la palla già ripersa. Quando è Ale a contrastare non cambia niente.
export const SCATTO=1.47;
export const PALLA_APPENA_PRESA={ secondi:9, contrasto:0.5, linea:0.5 };
// ERRORE_PASSAGGIO (v0.57, Ale: «sono aumentati a dismisura i passaggi sbagliati, anche semplici: qui c'è il meglio del meglio;
// l'errore può capitare ma deve essere verosimile»): base 1,5 → 1,0, pressione 2,5 → 0,8, disteso 0,6 → 0,3; errore limitato a
// «limite» deviazioni tipiche.
export const ERRORE_PASSAGGIO={ base:1.0, pressione:0.8, disteso:0.3, limite:2 };
// SCAMBI NEI RIENTRI (v0.80, Ale: «non funzionano molto i cambi di marcatura in difesa. Sembra che ogni giocatore guardi solo il
// proprio giocatore. Così facendo però si generano diverse controfughe che in realtà non esisterebbero»). Mentre la difesa rientra
// (palla a più di «schierata» m dalla propria porta, come in inRientro; più vicino la difesa è schierata e scambia sui tagli,
// cambioMarcatura), ogni «ogni» secondi: gli attaccanti più avanti della palla (fino a «davanti» m
// dietro di lei) li prende, dal più vicino alla porta, il difensore meglio piazzato: costo = distanza + «dietro» per ogni metro in cui
// il difensore è più lontano dalla porta di lui. Si scambia solo se il marcatore è stato superato (più lontano dalla porta del suo
// uomo di oltre «battuto» m, o a più di «lontano» m da lui) e costa almeno «guadagno» più del migliore; chi ha appena scambiato
// tiene il nuovo uomo per «tieni» secondi (senza queste due regole, 381-650 scambi a squadra per partita: avanti e indietro). Il
// difensore comandato dal giocatore e chi rallenta il portatore non prendono un uomo nuovo (ma il loro può prenderlo un compagno).
export const RIENTRO_SCAMBI={ ogni:0.3, schierata:9.2, davanti:1, dietro:2, battuto:1.5, lontano:5, guadagno:3, tieni:2.5 };
// FALSO CENTRO (v1.26, punto 06 della consegna di Codex): l'attacco mette al centro un non specialista marcato dal difensore più forte,
// poi lo fa uscire di lato e fa entrare il centroboa vero, che si ritrova un marcatore più debole (entrate.js ruotaCentro). La difesa lo
// legge dal nuoto: chi lascia il centro (entro «zona» m dal punto del centro, a più di «nuota» m/s in allontanamento) e chi ci entra
// (entro «zona» m, a più di «nuota» m/s in avvicinamento, non ancora arrivato: oltre «arrivato» m). Se il marcatore forte è ancora a
// «raggio» m da chi entra (e l'altro a «raggio»+«cedente» da chi esce) i due si scambiano gli uomini in tempo; se la differenza di
// Difesa tra i due è sotto «divario» non serve. Se è ormai tardi (il centroboa vero è già al centro), niente scambio: il marcatore
// forte aiuta sul centro per «aiuto» secondi, anche se il suo uomo è appena uscito a 5-7 m. Misure tattiche del gioco, non regolamento.
export const FALSO_CENTRO={ zona:4.5, nuota:0.35, arrivato:1.0, raggio:2.4, cedente:1.2, divario:6, aiuto:1.6 };
// v0.93, Ale: consegne a due e un solo aiuto, senza lasciare un secondo uomo
// pericoloso. Distanze/tempi tattici del gioco (non misure regolamentari).
// La consegna conserva un guadagno complessivo e protegge soprattutto centro e palla.
export const DIFESA_COORDINATA={ zona:8, battuto:.65, vicino:1.2, nuoto:.8, libero:2.6, lontano:3.8,
  prende:2.65, rientro:6, davanti:.35, proteggi:5, copre:2.6, copreDietro:1,
  guadagno:1.25, saldo:1, aiutoZona:6.5, latoDebole:5.5, esterno:7.5,
  alaLarga:5.3, pallaLontana:6.5, raggioAiuto:4.5, tieniAiuto:1,
  // Pressing guidato: presa effettiva del portatore (metri, secondi) e distanza
  // massima dal proprio uomo quando si esce per aiutare senza una consegna.
  presaPortatore:1.55, recuperaUomo:2,
  // v1.26 (punto 06): chi ha battuto il suo uomo a meno di «sottoPorta» m dalla porta può ricevere l'aiuto anche di chi marca un
  // tiratore oltre «esternoUrgente» m, se non è entro «vicinoPalla» m dalla palla (prima solo oltre 7,5 m: il punto, a 7 m, mai);
  // solo contro l'attacco schierato, non mentre arriva in ripartenza
  sottoPorta:4, esternoUrgente:6.5, vicinoPalla:4 };
// GIRO LARGO (v2.72, Ale 30/12; giro-largo.js). Misure tattiche del gioco. Chi si muove in uno schema e troverebbe il centroboa e il suo marcatore sulla
// strada passa ad almeno «largo» m da loro, dalla parte lontana dalla porta: 1,7 perché con lui passa anche chi lo marca, più vicino alla porta. Si
// gira attorno a tutti e due se stanno a meno di «insieme» m, altrimenti solo al centroboa.
export const GIRO_LARGO=Object.freeze({ largo:1.7, insieme:1.6 });
// INTORNO A CHI GIOCA (v2.72, Ale 30/12; difesa-intorno.js). Misure tattiche del gioco. L'uomo è di chi gioca quando gli sta entro «presa» m dalla parte
// della porta (fino a «davanti» m oltre), da «conferma» s se ha la palla o da «fermo» s se non ce l'ha; oppure quando ci arriva deciso (oltre «deciso» m/s)
// entro «arrivo» s. Non conta se il suo uomo di prima è entro «lascia» m: li tiene tutti e due. Se il suo uomo è entro «zona» m dalla porta e a più di
// «perso» m da lui da «via» s, e non ci sta tornando entro «torna» s, lo prende chi è più vicino, se si guadagna davvero («guadagno»). Nella divisione chi è
// rimasto dietro paga «dietro» m per metro, chi tiene il suo uomo ha un vantaggio («resta») e chi marca il centroboa ci rimane («centro»).
export const INTORNO=Object.freeze({ presa:1.55, davanti:.35, conferma:.25, fermo:.6, deciso:.9, arrivo:1, lascia:2, zona:8, perso:3.2, via:.7, torna:1.2,
  dietro:2, resta:1.2, centro:4, guida:.6, guadagno:3, tieni:2.5, arrivato:1.1, nuota:3 });
// ORDINE E SPAZI (v1.30, Ale 18/12: «non bisogna inseguire la palla ma sapere dove la palla andrà per chiudere gli spazi ... tagliare
// rispetto alla diagonale immaginaria tra l'attaccante e la porta, altrimenti non ci arrivano più»; «i raddoppi non funzionano bene»;
// «dobbiamo trovare una soluzione definitiva alle ammucchiate ... nelle partite di pallanuoto c'è ordine»; «i 3 metri vanno bene»).
// Misure tattiche del gioco, non regolamento. Sonda: strumenti/sonda-difesa-numeri.mjs (doppie, mucchi, difensore in scia).
// MARCATURA: quando il suo uomo ha la palla e nuota (almeno «verso» m/s) il marcatore se ne accorge dopo «reazione» s e lo legge
// «lettura» s avanti nel suo nuoto (dal riferimento in ritardo della sua Difesa); se porta palla verso la porta va nel punto della
// diagonale uomo-porta dove arriva prima di lui (al massimo «avanti» m oltre l'uomo, non più vicino di «porta» m alla porta): se è
// dietro taglia dentro invece di inseguirlo in scia. Chi entra senza palla si marca come prima: un'entrata fatta bene guadagna ancora
// mezzo corpo (con la lettura anche senza palla le entrate ricevute passavano da 50 a 16 in 8 partite).
export const MARCATURA=Object.freeze({ reazione:0.3, lettura:0.4, verso:0.5, avanti:3, porta:1.2 });
// POSIZIONE (v1.61, Ale: «alcuni giocatori in difesa, soprattutto quando sono stanchi, non guadagnano la posizione ... deve stare
// sempre tra l'attaccante e la porta»). Chi marca un uomo sul perimetro è fuori posto quando l'angolo fra la linea uomo-porta e la
// linea uomo-difensore ha il coseno sotto «angolo» (0,5 = 60°) o quando è rimasto dietro: dopo «reazione» s nuota per riprendere il
// posto invece di scivolare sulle gambe, e se è stato superato taglia fino a «taglio» m davanti al suo uomo. Chi entra
// nuotando senza palla si segue come prima: un recupero anche lì spegneva la mezza entrata (prova entrate-integrazione) senza
// migliorare la posizione. Sotto «fiato» di energia lascia più spazio, fino a «largo» m in più: chi è stanco non può inseguire, quindi
// parte già fra l'uomo e la porta.
// Sonda strumenti/sonda-marcature.mjs, 8 partite, pressing, prima → dopo: fuori posto 18,3 → 14,2% del tempo; sotto 0,4 di energia
// 26,2 → 19,1%; con l'uomo fermo 11,9 → 7,2%; con l'uomo che ha la palla 16,2 → 11,4%.
export const POSIZIONE_DIFESA=Object.freeze({ angolo:0.5, reazione:0.3, taglio:1.6, entro:8, fiato:0.6, largo:0.7 });
// ZONA A M (v1.61, zona-emme.js): «davanti» = metri davanti alla boa di chi marcava il 3; «dietro» = metri dietro la boa di chi la marca,
// dritto fra lei e il portiere; con la palla oltre «spalla» m dal centro (2 e 4) verso il palo lontano («incrocio», parte della mezza
// porta); «giro» = se è di fianco o davanti di più di «oltre» rad le gira intorno a «largo» m, «passo» rad per volta; «spola» = quota della
// strada fra il 2 (o il 4) e il 3, sulla linea del passaggio, con la palla al suo uomo, all'ala del suo lato, al 3, sul lato opposto; «giu»
// = metri verso la porta, solo con la palla al suo uomo (v1.62; prima 1,2 m con la palla al 3 e 1,7 m altrove); «ala» = distanza dall'1 o
// dal 5, più «debole» con la palla dall'altra parte e fino a «palo» m in più se l'uomo è oltre «vicina»-«lontana» m dalla porta; «basso» =
// mai più vicino di così alla porta; «boaFuori» e «fuori» = oltre questi metri la boa non è al centro e il 3 è un tiratore da lontano;
// «entra» = m/s verso la porta oltre i quali si marca a uomo. «aggredisce» (v1.62) = con la palla al 3, su un'entrata, chi dei due in mezzo
// è entro «raggio» m va a «davanti» m da lui e ci resta «tiene» s dopo. «catena» = chi accompagna un uomo che entra (o è a più di «lontano»
// m dal suo posto) lo scarica al compagno entro «prende» m, dalla parte della porta («davanti»), se in due risparmiano almeno «guadagno» m;
// «dietro» = quanto pesa essere superati; «boa» = quanto conta di più chi entra se lo prende chi raddoppia sulla boa; chi ha appena
// scambiato tiene il nuovo uomo «tieni» s. Il computer passa alla M solo negli ultimi «finale» s dell'azione, con probabilità «voglia»
// sommate: centroboa forte, chi lo marca non è un difensore di ruolo, chi lo marca ha due falli gravi (manuale mandato da Ale, v1.62;
// Mondiali 2009: M 6-9% del tempo). Chi attacca la M: il 3 non tira da oltre «fuori» finché restano più di «sirena» s, dà la palla ai lati,
// e negli ultimi «scarico» s la palla non gli torna.
export const ZONA_EMME=Object.freeze({ davanti:1.15, dietro:0.9, incrocio:0.7, spalla:2.5, giro:{oltre:0.35, passo:0.9, largo:1.1},
  spola:[0.1,0.35,0.5,0.5], giu:1.1, basso:3.4, ala:{stretto:1.4, debole:0.6, vicina:6.5, lontana:8.5, palo:1.8}, boaFuori:5, fuori:5.5, entra:0.8, sirena:1, scarico:7,
  aggredisce:{raggio:4.5, davanti:0.95, tiene:0.6}, catena:{lontano:2, prende:2.4, davanti:0.35, dietro:1.5, guadagno:0.8, boa:2, tieni:1.2},
  finale:12, voglia:{boaForte:0.3, nonDiRuolo:0.35, dueFalli:0.5} });
// ZONA (v1.75, manuale FIN, zone 1-4; zona-mista.js). Le figure del manuale danno solo i posti: distanze e tempi sono del gioco, misurati con
// strumenti/sonda-zone.mjs. «torna» = quota di strada dal proprio uomo al centroboa: con la palla al vicino, con la palla lontana, con la
// palla al centroboa; fino a «dipiu» in più o in meno secondo quanto il suo uomo tira peggio o meglio degli altri («divario» punti); mai a
// meno di «boa» m dal centroboa. «linea» = chi copre il passaggio sta a questi metri dal centroboa, davanti. Con la palla al proprio uomo
// si esce a «fuori» m (a «lasciato» m da chi si lascia tirare), a nuoto se mancano più di «esce» m. «boaFuori» = oltre, il centroboa non è
// al centro; «dentro» = [metri dalla porta, metri dal centro] in cui un attaccante si marca e basta; la zona si rivede ogni «rivede» s.
// «voglia» = quanto pesa un centroboa forte (media di Forza e Potenza da «da» in su, in «fino» punti) per ogni difensore in più che torna,
// quanto si tiene la zona in corso («tiene») e quanto pesa il più forte fra i tiratori lasciati («forte»).
export const ZONA_MISTA=Object.freeze({ torna:[0.26,0.5,0.7], dipiu:0.12, divario:10, boa:1.35, linea:1.3, fuori:0.95, lasciato:1.25, esce:0.5,
  boaFuori:5, dentro:[4.6,4.2], rivede:4, voglia:{da:66, fino:20, uomo:3, tiene:3, forte:0.5} });
// CENTROBOA E SUO MARCATORE (v1.73, FIN «Dentro la pallanuoto», capitoli di Mistrangelo e Porzio). In pressing il marcatore sta sempre
// sulla linea fra la palla e la boa: «lettura» = secondi dopo il passaggio in cui legge chi riceve (primo numero, meno il secondo ×
// Difesa); «giro» = se è fuori linea di più di «oltre» rad le gira intorno a «largo» m, «passo» rad per volta, con lo «scatto» delle
// gambe; davanti a lei la spinge verso la porta («spinta» = distanza cercata, meno dello spazio fra due corpi) finché è oltre «finoA» m
// e la palla sta davanti («versoPorta»). Prima la inseguiva a contatto e in anticipo ci stava il 60% del tempo.
// La boa aspetta di spalle: «spalle» = quanto conta la porta alle spalle contro la palla davanti (0 guarda la palla, prima 0). Il
// perimetro porta la palla dal lato che la boa apre: «lato» = punti in più al compagno da cui è servibile quando da chi passa non lo è.
export const POSIZIONE_BOA=Object.freeze({ lettura:[0.4,0.3], giro:{oltre:0.35, passo:0.9, largo:1.25, scatto:2.6, contatto:0.8}, spinta:0.72, finoA:2.3, versoPorta:0.35,
  spalle:0.5, lato:1.6 });
// RADDOPPIO (tasto di Ale): uno solo, chi marca l'uomo meno pericoloso (lontano dalla porta e dalla palla, mai il centroboa) entro
// «raggio» m da chi ha la palla; si mette tra la palla e la porta, «davanti» m dal portatore e «lato» m dalla parte opposta al suo
// marcatore; dura al massimo «durata» s e finisce appena la palla cambia mano.
export const RADDOPPIO=Object.freeze({ raggio:6.5, davanti:0.9, lato:1, durata:3.5 });
// SPAZI: in attacco a uomini pari, ad attacco schierato, chi non fa lo schema in corso (taglio, blocco, entrata, appoggio chiesto) resta
// ad almeno «portatore» m da chi ha la palla: si sposta il suo punto d'arrivo. Il centroboa tiene il suo posto; vicino al centroboa con
// la palla o a chi è contrastato si può andare per lo scarico.
export const SPAZI=Object.freeze({ portatore:3 });
// POSTO PRESO (v2.77, ia.js `postoPreso`; Ale: «se con un giocatore in attacco che comando io va in posizione 1 anche se dovrebbe ricoprire
// la posizione 2, non ha senso che il giocatore di posizione 1 mi venga addosso … dovrebbe rimanere in posizione 2 … per quell'azione
// l'attacco rimane quello»). Chi porta palla prende il posto di un compagno quando è entro «raggio» m da quel posto e almeno «margine» m più
// vicino a quello che al suo: dopo «attesa» s se si è fermato (sotto «lento» m/s), dopo «resta» s se continua a muoversi lì intorno (chi
// passa soltanto non prende niente). In ripartenza quando nuota entro «corsia» m dalla corsia di quel posto, oltre «viaggio» m dalla porta,
// per «attesaCorsia» s. Dopo uno scambio se ne riparla dopo «pausa» s. Chi cede il posto, per «cede» s, passa ad almeno «largo» m da chi
// ha la palla invece di andargli contro. «computer»: il computer prende il posto solo da fermo, dopo questi secondi che è lì, e mai per
// corsia. Con le soglie di chi gioca lo faceva decine di volte a partita e le espulsioni scendevano da 8,8 a 6,4 a squadra (8 partite
// ITA–HUN): chi portava palla in ripartenza cambiava posto e si fermava prima, e i falli in controfuga passavano da 1,0 a 0,3. Così 8,1 e 1,25.
export const POSTO_PRESO=Object.freeze({ raggio:2, margine:.6, attesa:.3, lento:.7, resta:3, corsia:1.2, viaggio:10, attesaCorsia:.8, pausa:1.5, cede:4, largo:1.8, computer:1.2 });
// PASSAGGI (v0.79, Ale: «i passaggi possono essere di due modi: o morbido sull'acqua vicino al compagno (di solito quando il ritmo
// è più rilassato sul perimetro o quando la si passa al centro boa) oppure alto e teso (di solito durante l'uomo in più o quando si
// palleggia prima della chiusura dell'azione o per cambiare velocemente area del campo)»).
// MORBIDO: velocità morbido[0] + morbido[1]×Passaggio m/s, arriva sull'acqua (altezza) «davanti» m dal compagno verso chi passa,
// errore × «errore» (corto e lento: più facile da mettere giusto). TESO: quello di prima, 11-15,5 m/s alla mano alzata.
// Si passa teso con l'uomo in più, negli ultimi «ultimi» secondi del possesso, oltre «lungo» m, cambiando lato (oltre «lato» m
// di differenza), in transizione (chi passa a più di «transizione» m dalla porta avversaria), con un avversario entro «corridoio»
// m dalla linea del passaggio e al compagno libero in posizione di tiro (entro «tiro» m dalla porta, nessun avversario entro
// «libero» m: la palla gli arriva in mano e può tirare subito, anche al volo; vale anche per il centroboa che si è liberato, v0.55).
// Al centroboa marcato il passaggio resta in acqua davanti a lui, con la velocità del morbido.
// guarda (v1.89): gradi dal petto entro cui chi passa vicino alla porta ha il compagno; se è più indietro si gira finché lo vede (frontePassaggio).
export const PASSAGGI={ morbido:[6.5,2.5], altezza:0.12, davanti:0.3, errore:0.6, ultimi:8, lungo:8, lato:6, transizione:10, corridoio:0.9, tiro:6.5, libero:1.5, guarda:60 };
// USCITA A COMANDO (v1.91, Ale: «un tasto per far uscire il portiere nel caso di passaggio in acqua in controfuga»; uscita-portiere.js).
// rischio = secondi in meno di vantaggio sul portiere che bastano al computer per lanciare quando in porta c'è quello di Ale (i gol a chi
// non tocca il tasto restano quasi quelli di prima: 44 contro 42 su 100 controfughe preparate); vede = dopo quanti secondi chi passa si accorge che il
// portiere è uscito; incontro = metri dalla linea a cui arriva se la palla non è ancora partita, e attesa = per quanti secondi; fuori = massimo in
// metri dalla linea; spinta = quanto in fretta parte (1/s, gli altri 2,2); resta = secondi di tasto dopo l'occasione; eta = secondi dal recupero.
// TASTO ORO: portata = metri dal punto in cui la palla tocca l'acqua entro i quali chi è scappato la prende subito (sonda: sotto 1,6 quasi sempre lui).
export const USCITA_COMANDO=Object.freeze({ rischio:0.55, vede:0.35, incontro:3, attesa:1.6, fuori:7, spinta:8, resta:0.35, eta:14, portata:1.75 });
// PASSAGGIO IN ACQUA (v1.82, Ale 24/12; passaggio-acqua.js). La palla cade sull'acqua e scivola ancora 1-1,5 m rallentando (misurato con la
// fisica del gioco). «velocita» = base + ×Passaggio m/s, più lento di quello alla mano perché il ritmo è tranquillo; «lancio» in controfuga.
// CALMA: almeno «tempo» s da giocare, lungo «metri», chi passa entro «schierato» m dalla porta e con «chiPassa» m liberi (Ale «chiPassaUomo»), chi riceve quasi
// fermo («fermo» m/s) con «riceve» m; Ale non lo riceve in acqua dove può tirare (libero di «puoTirare» entro «tiro» m); il computer lo fa
// «volte» su uno. CORSA: nessun difensore a meno di «strada» m dalla linea fra lui e la porta; punto davanti a chi nuota, da «poco» a «avanti» m, mai a meno di «porta» m dalla porta; lui ci arriva prima dei
// difensori di «margine» s e del portiere di «margineGK», al massimo «attesa» s dopo la palla. «fronte»: m dalla palla entro cui chi la
// raccoglie non gira più il corpo.
export const ACQUA=Object.freeze({ velocita:[5.4,1.6], lancio:[7.5,2.5], fronte:1.3,
  calma:Object.freeze({ tempo:10, metri:[2.5,7.5], schierato:10, chiPassa:0.7, chiPassaUomo:1.3,tenuta:.6, fermo:1.2, riceve:0.75, puoTirare:1.5, tiro:6.5, volte:0.55, scivola:1.1 }),
  boa:Object.freeze({ scivola:0.8 }),
  corsa:Object.freeze({ strada:2.2, corpo:0.85, discesa:2.6, porta:4.4, nuota:0.7, minimo:3, lungo:18, dietro:1, eta:14, avantiDi:2.5, avanti:5.2, poco:1.2, attesa:0.9, stringe:0.6, margine:0.15,
    margineGK:0.4, braccia:0.9, legge:0.35, uscita:7.5, scivola:1.1, errore:0.8 }) });
// GIRO CON LA PALLA (v2.03, giro-ricezione.js; video di Ale del 26/12). Chi nuota verso la porta e riceve alla mano da dietro, in ripartenza, si gira verso
// la palla, la prende e finisce il giro prima di ripartire. dietro: rad fra il suo fronte e chi passa oltre cui la palla «arriva da dietro» (2 rad = 115°);
// proprioDietro: oltre, gira dalla parte del braccio che prende; volo: secondi minimi di volo perché ci sia il tempo di girarsi (nel video 0,5 s per il
// mezzo giro prima della presa; con 0,4 s sono circa 9 passaggi a partita, misurati con strumenti/sonda-giro.mjs); disteso e nuota: assetto e m/s verso la
// porta di chi «sta nuotando»; lontano: m dalla porta (più vicino il gioco lo gira già verso la porta); eta: secondi dal recupero entro cui è una ripartenza;
// prima: secondi prima dell'arrivo a cui si alza (senza giro 0,3: nel video si ferma 0,5-0,7 s prima della presa); dopo: secondi dopo la presa in cui resta
// dritto per finire il giro (nel video riparte a nuoto 0,6 s dopo la presa; senza giro 0,25); anticipo: parte della sua velocità su cui conta la mira del
// passaggio (senza giro 0,8: lì nuota fino a 0,3 s dall'arrivo; chi fa il giro si alza al lancio e nel volo fa meno di metà della strada: 0,39 in media su
// 37 giri di quattro partite, strumenti/sonda-giro.mjs); fretta: secondi d'azione o di tempo sotto cui valgono le regole di fine azione (FINE_AZIONE.ultimi):
// il giro non si fa se alla fine ne resterebbero meno, e sotto il computer passa o tira anche a giro non finito (sopra, aspetta «dopo»: prima 9 giri su 35
// erano interrotti da un passaggio entro 0,33 s dalla presa); volante: secondi dal lancio entro cui il tiro al volo chiesto da chi gioca annulla il giro.
export const GIRO_RICEZIONE=Object.freeze({ dietro:2, proprioDietro:2.9, volo:0.4, disteso:0.5, nuota:1, lontano:10, eta:12, prima:0.8, dopo:0.6, anticipo:0.4, fretta:2.5, volante:0.15 });
// PRESA del passaggio: distanza orizzontale massima dal corpo (braccio teso verso la palla) e altezza massima della palla.
// v0.56: alla mano 0,5 m (prima 0,85 m dal centro del corpo); v0.57: 0,5 → 0,55, il portiere arriva più lontano (due mani, tuffo).
export const PRESA={ raggio:0.55, portiere:0.9, alto:1.5 };
// GIRO NEL TIRO (v1.06, Ale: «il giocatore che tira vicino alla porta ha ancora quel movimento di rotazione prima di tirare»): nel tiro
// (gesto o carica di TIRO) il corpo si gira verso il bersaglio al massimo di «velocita» rad/s, circa 340°/s (prima 16 rad/s, la rotazione
// di tutti i gesti), e la carica dura almeno quanto serve al giro oltre «libero» rad, circa 30°, che fa il busto nel gesto. Prima chi
// proteggeva la palla di spalle vicino alla porta si girava fino a 173° in 0,18 s e tirava: 8 tiri su 29 entro 4 m
// (strumenti/sonda-rotazione-tiro.mjs). Stima, non una misura: in verticale, con la bicicletta, mezzo giro richiede circa mezzo secondo.
export const GIRO_TIRO=Object.freeze({ velocita:6, libero:0.5 });
// DOPO IL TIRO (v1.77, Ale con una foto del replay: «Si ripropone ogni tanto questo avvitamento a destra o sinistra dopo il tiro»). Le spalle
// erano già ferme (v1.49), ma appena partita la palla il gioco mandava chi aveva tirato verso il suo compito e tutto il corpo girava: 17 tiri
// su 26 oltre 25° entro un secondo, in media fino a 66° (strumenti/sonda-giro-tiro.mjs). Ora per «tiene» s resta verso la porta (di spalle in
// beduina e sciarpa) e si sposta solo di gambe, a «spinta» della velocità; poi per «raccordo» s gira piano, al massimo «giro» rad/s.
// Finisce prima se riprende la palla o comincia un altro gesto.
export const DOPO_TIRO=Object.freeze({ tiene:.85, raccordo:.5, giro:3, spinta:.35 });
// CARICHE DEL PASSAGGIO E DEL TIRO DI POLSO (v1.11, proposta della v1.09 accettata da Ale nell'ordine di lavoro del 7 dicembre): tempo
// minimo dal comando al braccio carico, da dritti (s). Prima: passaggio del computer 0,08 s, del giocatore 0,05 s, tiro di polso 0,04 s;
// il braccio scattava (v1.09, sonda-naturalezza: 1374 scatti della palla nel passaggio in due partite). Da chi nuota disteso si aggiunge
// l'alzata (tiri.js startAct: 0,4 × ALZATA nel passaggio, ALZATA nei tiri): passaggio dal nuoto 0,25 s, come l'«alzata in 0,25 s» di
// Ale, tiro di polso dal nuoto 0,40 s. Con TIRO toccato il tempo del dito sul tasto conta già nella carica, ma il braccio parte almeno
// «tocco» secondi dopo il rilascio (come prima). La frusta (tesi Patumi: 166-189 ms nel tiro; 0,09 s nel passaggio, 0,11 s nel polso)
// resta e si aggiunge dopo. Stime: la carica di un passaggio teso vero dura 0,25-0,4 s, il video di Mandić circa 0,5 s dalla presa.
// v2.26 LA CARICA DEL TIRO (Ale: «il giocatore pur stando praticamente fermo riesce a imprimere una forza pazzesca alla palla. Il movimento dovrebbe almeno
// portare il pallone dietro la testa per poi far partire il tiro. Stessa cosa per un tiro con le finte da fuori»). Prima dal comando allo stacco passavano
// 0,2 s e la palla andava solo in avanti. Ora ogni tiro ha il tempo di portarla dietro la testa: «polso» il tocco di TIRO (almeno «rilascio» s dopo aver
// alzato il dito), «tenuta» TIRO tenuto (dopo il rilascio), «tiro» il computer (base e parte a caso). Nel rallentatore di una partita vera, dal braccio alto
// allo stacco passano circa 0,25 s, di cui 0,1 di frusta. Restano veloci il tocco sulla respinta («tocco»), la
// seconda conclusione del computer («respinta», la palla parte entro 0,6 s dalla presa) e il tiro al volo, che si carica con la presa.
// «potenzaPolso» (0-1): forza del tocco di TIRO e del tiro di polso del computer; era 0,42, cioè 17,1 m/s da tre metri: ora 16. «potenzaSchiena»: il
// tocco di beduina e sciarpa, che restano com'erano.
export const CARICHE=Object.freeze({ passaggio:0.15, polso:0.30, rilascio:0.24, tenuta:0.20, tiro:Object.freeze([0.26,0.08]), respinta:0.20, tocco:0.04, potenzaPolso:0.30, potenzaSchiena:0.42 });
// FINTA NELLA CARICA (v1.11, Ale: «lo puoi anche far fintare nel mentre che gestisce la direzione della palla»; «attualmente il
// giocatore che prende la palla in mano per tirare non finta»). Il computer che ha deciso di tirare con tempo e spazio (uno dei
// «motivi», entro «lontano» m dalla porta, nessun avversario di movimento entro «spazio» m, almeno «tempo» s di possesso e di periodo,
// nessuna finta prima nel possesso, giro verso la porta sotto «giro» rad) alza la palla e finta nel suo stile «quota» volte su cento
// (per stile, finte.js) per il peso del motivo; il tiro parte da solo a metà del ritorno del braccio («ritorno»; dopo la pausa a palla
// ferma della finta dietro la testa), senza una nuova decisione né FINTA_RITMO.attesa: la seconda metà del ritorno è la carica del tiro
// (almeno «tiro» s). Durante questa finta il corpo si gira come nel tiro (GIRO_TIRO). Viene prima della finta separata seguita da una
// nuova decisione (aiCarrier), che resta quando questa non si può fare o lo stile non la vuole. Motivi: in partita (sonda-finte, 2
// partite) quasi tutti i tiri dal perimetro con tempo sono di «fine azione» (ultimi 4,5 s del possesso: 26 tiri su 164 più 32 decisioni
// di tiro su 40 nel ramo della pazienza) o subito dopo un passaggio che ha liberato il tiratore («liberato», 22 su 164: qui a metà quota,
// perché chi riceve libero spesso tira subito); con i soli «pazienza», «libero», «superiorita» e «nessuno davanti» e «spazio» 2,2 m la
// finta nella carica partiva in 1 tiro su 164. «spazio» 1,5 m come la finta (regole.js doFake: chi è più vicino di 1,5 m e non abbocca
// prova a rubare). Non sono misure reali.
// v1.13 (Ale, 8/12: «secondo me il tiro fintato è più frequente»): nella v1.11 solo il 5% dei tiri del computer partiva da una finta
// nella carica (7% con le finte separate). Quote circa ×1,4 (prima dietro 0,85, mezza 0,55, larga/raffica/mista 0,5, di polso 0,4, di
// bomba 0,35, di spalla 0,25), «liberato» 0,5 → 0,8 e nuovo motivo «occasione palese» 0,6 (libero davanti al portiere tra 5 e 6,5 m:
// la finta fa saltare il portiere). Restano fuori l'occasione chiara dopo il passaggio (si tira subito, v0.81) e la controfuga.
// LA FINTA HA UN MOTIVO (v2.07, Ale dal video del 26/12: «a volte i giocatori fintano a metà campo senza motivo»; «un giocatore finta
// portando la palla davanti alla testa ma non ha alcun senso»). La finta è la minaccia di un tiro: il computer la fa solo se il tiro è
// credibile e c'è qualcuno da spostare. Vale per ogni finta del computer (nella carica, separata, prima dello scarico, da libero, 1 contro
// 0: finta-motivo.js); chi è comandato da Ale finta quando vuole.
//  - lontano: oltre questa distanza dalla porta (m) non si finta. 8 m = il posto più lontano dell'attacco schierato (il 3 a 7 m) più un
//    metro. Nella misura di prima (4 partite ITA-HUN, 364 tiri) da oltre 8 m partiva il 6% dei tiri del computer (21) e nessuna delle 12
//    finte da oltre 9 m era seguita da un tiro. Prima: 9 m nella carica, 9,5 m prima dello scarico.
//  - spazio: il braccio è libero se nessun avversario di movimento è più vicino di così (m). 1,5 m = la distanza entro cui il difensore che
//    non abbocca prova a rubare la palla (regole.js doFake): un braccio più lo slancio. Prima dello scarico bastavano 1,1 m: in 4 partite
//    62 finte con un difensore fra 1,0 e 1,5 m, seguite da 14 palle perse o fischi e da un solo tiro. Più vicino la palla si protegge o
//    si passa. Vale anche per chi è sotto contrasto.
//  - giro: il corpo è verso la porta entro questo angolo (rad, 69°), come già nella finta nella carica.
//  - angolo: la finta che non viene da una scelta di tiro (prima dello scarico) vuole anche la porta in vista: distanza in lunghezza
//    divisa per la distanza dalla porta almeno questo (0,5 = 60° dall'asse, come il tiro di fine azione). L'ala sui 2 metri che deve
//    solo passare non minaccia nessuno.
//  - muroAvanti, muroLato: chi si sposta con la finta è un difensore davanti entro questi metri in avanti e di lato (distanza da muro,
//    gli stessi della serie di finte nella carica) oppure il portiere.
//  - palo, corridoio: il portiere si sposta se è libera una linea verso il centro della porta o verso un punto a «palo» m dal centro
//    (mezzo metro dentro il palo, porta di 3 m), larga «corridoio» m per parte (come nell'alza e tira).
// Stime dal gioco, non misure di partite vere.
export const FINTA_MOTIVO=Object.freeze({ lontano:8, spazio:1.5, giro:1.2, angolo:0.5, muroAvanti:3.2, muroLato:1.1, palo:1, corridoio:0.55 });
export const FINTA_CARICA=Object.freeze({ motivi:Object.freeze({ pazienza:1, libero:1, superiorita:1, 'nessuno davanti':1, 'fine azione':1, liberato:0.8, 'occasione palese':0.6 }),
  lontano:FINTA_MOTIVO.lontano, spazio:FINTA_MOTIVO.spazio, tempo:3, tempoSerie:5, muroAvanti:FINTA_MOTIVO.muroAvanti, muroLato:FINTA_MOTIVO.muroLato, giro:FINTA_MOTIVO.giro, ritorno:0.5, tiro:0.1,
  quota:Object.freeze({ dietro:0.95, mista:0.7, raffica:0.7, larga:0.7, polsoTeso:0.55, polso:0.55, mezza:0.75, bomba:0.5, spalla:0.35 }) });
// FINTA CON LA PALLA DIETRO LA TESTA (v1.11, Ale: «chi utilizza dei movimenti portando la palla dietro la testa e poi avanti (quasi
// bloccando la palla prima del tiro per far "saltare il portiere")»; stile «dietro» in finte.js): il braccio va avanti come nel tiro e
// resta «ferma» secondi a palla quasi ferma prima di tornare; il portiere abbocca «portiere» volte più spesso della finta normale e salta
// (solo disegno: fuori dall'acqua fino a «salto» m, ricade in «aria» s), poi per «durata» secondi (finta normale 1,1 s) para «parata» in
// meno (finta normale 0,25): il tiro deve partire mentre ricade. Stime, non misure.
export const FINTA_DIETRO=Object.freeze({ ferma:0.14, portiere:1.5, durata:0.9, parata:0.4, salto:0.22, aria:0.6 });
// ALZA E TIRA (v1.13, spunto G di Ale: «l'alza e tira è quando il giocatore subisce fallo fuori dai 5 metri e a quel punto se la sente o
// è in buona posizione può alzarsi e tirare ma il movimento deve essere continuo, altrimenti è controfallo - in questi casi è possibile
// che il difensore possa commettere fallo da espulsione perché si avvicina o contrasta toccandolo»; 7/12: si tengono i 6 m del
// regolamento 2026). Il computer con un tiro libero per fallo semplice da fuori i 6 m, fino a «fino» m, con la porta abbastanza di
// fronte (rapporto tra distanza in lunghezza e distanza dalla porta almeno «angolo») e la linea libera, tira entro «entro» s dalla
// ripresa «quota» volte su uno (di più con Potenza e Precisione alte, di meno da lontano): stima da confrontare con le partite vere, non
// una misura. Il gesto dura «carica» s, senza finta. Per Ale: TIRO con il tiro libero da fuori i 6 m è un alza e tira, niente finte;
// tenuto oltre «tenuta» s (carica piena 0,9 s più un attimo; 1,15 s veri qualunque sia il ritmo, v1.57)
// è controfallo. Il difensore che ostacola resta controllaInterferenza.
// FINTA PRIMA DELLO SCARICO (v0.55, aiCarrier): chi sta per passare vicino alla porta (entro 9,5 m, con almeno 1,1 m di spazio) prima
// finta «FINTA_SCARICO» volte su uno. v1.13 (Ale, 8/12: «secondo me il tiro fintato è più frequente, a volte capita che si finta e poi
// si passa la palla anziché tirare»): 0,3 → 0,15, e mai durante un tiro libero (il gesto va fatto senza fermarsi).
// v2.07 (FINTA_MOTIVO): la quota resta 0,15, ma solo dove il tiro è una minaccia vera (entro 8 m, corpo verso la porta, nessuno entro
// 1,5 m, porta in vista, portiere o muro da spostare). Prima, in 4 partite, 105 finte su 164 (26 a partita) nascevano qui, 25 da oltre
// 8 m e 62 con un difensore a meno di 1,5 m, e 76 su 100 finivano in un passaggio.
export const FINTA_SCARICO=0.15;
// v2.23 (Ale: «Si fallo per favore»): nell'alza e tira la palla parte davvero dalla mano disegnata, non dal punto di tutti i tiri.
// v2.38 (Ale: «[…] è mancino, per i destrorsi devi fare lo stesso movimento ma a specchio usando il braccio dentro»): il corpo si inclina dalla parte
// OPPOSTA al braccio che tira, che passa alto sopra la testa; nella v2.23 cadeva dalla parte del braccio. `stacco`: avanti e fuori = metri in più rispetto
// al punto di sempre, lungo il tiro e dalla parte del braccio (negativo = dall'altra); su = metri sull'acqua da stanco + quelli che aggiunge il fiato
// (fiato = come TIRO_COSTUME). Misurata sul modello: 0,35 m avanti, 0,58 dalla parte in cui cade il corpo e 0,84 sull'acqua (0,74 da stanco).
// carica (0,25 → 0,40 s): la palla fa più strada, bassa dietro la schiena. Vale anche per chi tocca TIRO e basta (controllo.js).
export const ALZA_TIRA=Object.freeze({ fino:9.5, angolo:0.55, quota:0.25, entro:0.6, carica:0.40, tenuta:1.15*SPEED,
  stacco:Object.freeze({ avanti:-0.10, fuori:-0.71, su:[0.74,0.10], fiato:[0.3,0.55] }) });

// ESTRO (v2.25, Ale: «ci sono giocatori che hanno più estro: quindi fanno dribbling o tiri più creativi»). Da 0 a 1, dai dati veri che ci sono:
// Precisione, Visione e Velocità (da «da» a «a») e gol segnati a partita nei tornei del database («gol» a partita vale il massimo; «poche» gare in più
// al denominatore, perché tre partite buone non bastano). Chi non ha gare nel database (club, squadre storiche, carriera) conta solo le statistiche.
// Su 416 giocatori di movimento il primo è Mandic (0,81), dieci arrivano a `girata`: SRB 1, ESP 5, GRE 1, HUN 3. vivace: quanto spesso il computer tenta
// dribbling e tiri di torsione, [fisso, per l'estro]: 1 con estro 0,4. riesce: quanto l'estro aiuta un dribbling (± attorno a 0,4).
export const ESTRO=Object.freeze({ pesi:Object.freeze({pre:0.35,vis:0.25,vel:0.15,gol:0.25}), da:60, a:90, gol:2.4, poche:4,
  girata:0.7, vivace:Object.freeze([0.5,1.25]), riesce:0.2 });
// GIRATA DI SCHIENA DA FUORI (v2.25, da una partita vera mandata da Ale: «è un tiro speciale», «power move», «non è così frequente»). Chi ha estro
// (ESTRO.girata), con l'uomo attaccato alla schiena, porta la palla di lato a braccio teso e gira tutto il corpo dalla parte di quel braccio.
// da-a: metri dalla porta; spalle: quanto deve darle la schiena (coseno); giro: rad da girare dalla parte del braccio, almeno e al massimo; addosso e
// dietro: metri e coseno (verso la porta) dell'uomo sulla schiena; fiato: energia minima, costo: quella che toglie; carica e recupero: s del gesto.
// fronte: [quota del gesto fino al rilascio, rad che mancano alla porta] con «t» = tutto il giro; dopo: [s dal rilascio, rad che mancano].
// stacco: da dove parte la palla: metri dalla parte del braccio, verso la porta e sull'acqua (misurati sul modello). forza: del tiro classico; errore:
// di mira in più; chiuso: quanto conta l'uomo addosso (la palla gli passa di lato); sorpresa: per portiere e muro; basso: quote del bersaglio, m.
// computer: volte al secondo quando può; prova: volte al secondo che, marcato stretto davanti alla porta, si gira a portare via l'uomo, per `via` s al
// massimo. Una volta per possesso. Rara apposta (Ale: «Non è un tiro frequentissimo. Ci vuole coraggio per farlo, soprattutto ad alti livelli»): fra
// Spagna e Ungheria, le due squadre con più estro, circa una ogni due partite.
export const GIRATA_TIRO=Object.freeze({ da:4.5, a:7.5, spalle:-0.35, giro:Object.freeze([2.1,3.9]), addosso:1.5, dietro:0.35, fiato:0.25, costo:0.08,
  carica:0.48, recupero:0.62, potenza:0.9, fronte:Object.freeze([[0,'t'],[0.45,-0.10],[0.75,-0.50],[1,2.05]]), dopo:Object.freeze([[0.25,0.98],[0.60,0]]),
  stacco:Object.freeze({ fuori:0.68, avanti:0.3, su:0.57 }), forza:0.92, errore:1.05, chiuso:0.4, sorpresa:0.24, basso:Object.freeze([0.12,0.42]), computer:0.9, prova:0.2, via:1.8 });
// ATTORNO AL BRACCIO DEL DIFENSORE (v2.27, aggira-muro.js; dalle partite vere mandate da Ale: «serie di finte e tiro a rimbalzo»). entro: secondi
// dall'ultima finta; da-a: metri dalla porta; davanti: a quanti metri sta l'uomo da aggirare; lato: quanto può essere spostato (+ = dalla parte del
// braccio che tira); libero: metri senza nessuno da quella parte; stacco: dove la mano lascia la palla (metri dal corpo); braccio: a quanti metri
// di lato dal difensore deve passare la palla per il tiro in diagonale; muro: quanto mura ancora chi è stato aggirato; chiuso: quanto pesa la sua
// marcatura sulla mira. Misurato, stessa situazione dopo una finta, 330 tiri per tipo: gol 39% (tiro normale 34%), murati 3% (5%)
export const AGGIRA=Object.freeze({ entro:1.3, da:4.5, a:8.5, davanti:Object.freeze([0.8,2.2]), lato:Object.freeze([-0.6,0.4]), libero:1.1,
  stacco:Object.freeze({ fuori:0.88, avanti:0.48, su:0.49 }), braccio:0.48, muro:0.5, chiuso:0.6 });

// ---------- PORTIERE (fisica.js) ----------
// PARATA_SUP: in superiorità il portiere para meno, la difesa in cinque lascia più spazio. Reale: 52% di superiorità trasformate
// (Mondiali 2025). v0.60: 0,2 → 0,3 (prima il gioco era al 32-40%). v0.65: 0,3 → 0,38 (sonda della superiorità: sui tiri nello
// specchio con l'uomo in più il portiere ne parava il 47%; provato anche 0,46, ma il portiere parava solo l'11% dei tiri).
// v1.60: 0,38 → 0,62 con il portiere felino, che senza ritocco faceva scendere le superiorità trasformate dal 41% al 29%.
export const PARATA_SUP=0.62;
// STATISTICHE IN PARTITA (v0.89, riequilibrio; Ale: «una volta fatto queste modifiche puoi anche riequilibrare le partite»): gli effetti
// continui delle voci SENZA un effetto minimo nella specifica di Ale (v0.16) usano la statistica pesata attorno a «riferimento»:
// riferimento + (statistica − riferimento) × peso. Sono Riflessi, Posizione e Uscita del portiere, Difesa, Passaggio, Forza,
// Resistenza, Disciplina e Visione: quanto para ed esce il portiere, quanto difende, passa e lotta, quanto resiste, quanto è
// disciplinato, quanto sceglie bene. Velocità, Precisione e Potenza restano piene (specifica: tra un 90 e un 60 +15-20% di velocità in
// sprint, circa il doppio dei tiri nello specchio, palla da circa 20 a 25 m/s; prova `npm run statistiche`). Le soglie (chi può fare
// cosa), le scelte tra compagni, le schede e le valutazioni usano le statistiche vere. Con peso 1 tutto come prima. Perché: le differenze
// tra le squadre si sommavano in tutte le voci (l'Ungheria è circa +8 in ognuna rispetto all'Italia) e nelle 16 partite della v0.88
// l'Ungheria vinceva sempre segnando il doppio (26,5 a 13,4); tra due squadre vicine nel ranking le partite vere finiscono più spesso
// con pochi gol di scarto.
export const STAT_PARTITA=Object.freeze({ riferimento:75, peso:0.6 });
export const pesata=v=>STAT_PARTITA.riferimento+(v-STAT_PARTITA.riferimento)*STAT_PARTITA.peso;
// MIRA (tiri.js): errore di mira secondo la Precisione: base + ((90 − Precisione)/30)^curva × scala sotto 90, base − (Precisione −
// 90)/9 × sopra oltre 90; «globale» moltiplica l'errore di tutti i tiri. Fino alla v0.88: base 0,18, scala 1,55, curva 1,6, globale 1
// (l'errore di un 75 era il doppio di quello di un 83 e 85 tiri su 100 arrivavano in porta, nelle partite vere circa 2 su 3).
// v0.89: curva piatta tra 75 e 90 (un 75 sbaglia 1,24 volte un 83) e ripida sotto 70, così resta la specifica di Ale (Precisione 90
// contro 60: circa il doppio dei tiri nello specchio, `npm run statistiche`); oltre 90 l'errore scende fino a 0,15 a 99 (nel database
// nessun giocatore di movimento supera 89: conta per le prove e per le correzioni a mano).
export const MIRA={ base:0.52, scala:1.45, curva:3.2, sopra:0.37, globale:1.3 };

// ---------- ARBITRO (regole.js, lotta.js, partita.js) ----------
// ESPULSIONI (indicazione di Ale, 13/11/2026: circa il 70% dalla lotta tra centroboa e marcatore, il resto da falli tattici o
// interventi irruenti): moltiplicatori della probabilità di espulsione nella lotta al centro e negli altri contrasti. Reale: circa
// 11 espulsioni per squadra a partita, 66% dal centroboa (Mondiali 2025). v0.56: centro 7 → 5,6; v0.60: 5,6 → 6,5; v0.64: centro
// 6,5 → 9 (la lotta piena arriva ancora più tardi), contrasto 0,24 → 0,21. v1.06 (senza le espulsioni per interferenza si gioca di
// più in parità: 18,0 espulsioni a squadra, 10,0 dal centro e 2,0 dai contrasti, 16 partite): centro 9 → 5,2, contrasto 0,21 → 0,15;
// con palleggio e rigori sotto, 16 partite: espulsioni 18,0 → 13,0 a squadra, 66,7% dal centro, procurate nel 21,9% delle azioni in
// parità (vero 22%). Il totale resta sopra 11 perché le azioni sono 73 invece di 50 (il ritmo, da decidere con Ale).
// v1.87: centro 5,2 → 6,6, perché con meno contrasti a inizio azione le espulsioni scendevano da 8,6 a 7,7 a squadra.
export const ESPULSIONI={ centro:6.6, contrasto:0.15 };
// LOTTA_FASE (v0.56): nei primi secondi di un'azione in parità la squadra si sta schierando e il centroboa non ha preso posizione:
// espulsioni e falli al centro partono da «minimo» e arrivano al pieno tra «da» e «a» secondi d'azione.
// v0.59: 5-16 → 8-20 s; v0.60: 10-24 s (espulsioni procurate a 11,8 s di media); v0.64: minimo 0,15 → 0,1, pieno tra 12 e 26 s.
export const LOTTA_FASE={ minimo:0.1, da:12, a:26 };
// CENTRO_SENZA_PALLA (v0.45): lotta al centro mentre il centroboa non ha la palla, probabilità al secondo: espulsione = trattenere
// o affondare chi non ha palla; inArrivo = affondarlo mentre il passaggio gli arriva; fallo = fallo semplice (tiro libero);
// contro = spinta all'indietro del centroboa (fallo in attacco). v0.64: contro 0,05 → 0,12 (falli in attacco 8,5% → 14%, reale 15%).
export const CENTRO_SENZA_PALLA={ espulsione:0.07, inArrivo:0.9, fallo:0.18, contro:0.12 };
// LOTTA_PALLA (v0.64, prima scritti in lotta.js): lotta al centro con la palla al centroboa, probabilità al secondo (per la fase
// della lotta e l'aggressività del difensore): espulsione + vantaggio × lettura della posizione; fallo semplice; contro + spinta ×
// svantaggio = fallo in attacco del centroboa; ruba + spinta × svantaggio = palla rubata dal difensore. v0.64: contro 0,14 → 0,45,
// ruba 0,08 → 0,14.
export const LOTTA_PALLA={ espulsione:0.42, vantaggio:0.5, fallo:0.5, contro:0.45, controSpinta:0.3, ruba:0.14, rubaSpinta:0.25 };
// Una correzione di contatto può accompagnare al massimo uno scatto di 2,4 m/s
// per atleta (4 cm a 60 Hz), anche quando si toccano tre giocatori insieme.
export const PASSO_CONTATTO=2.4;
// Distanze fra i centri dei corpi. La guida della levetta deve usare gli
// stessi ingombri della fisica quando sceglie la spalla che può superare.
export const DISTANZA_CORPI={avversari:.80,compagni:.75};
// v2.72: «contatto» = velocità che resta a chi gioca mentre ripassa fra il suo uomo e la porta (gli altri 0,55), per «tiene» s dopo il comando; «davanti» m
// oltre l'uomo e «legge» s avanti nel suo nuoto il punto dove gli chiude la strada; «guida» quanto la levetta viene accompagnata.
export const RECUPERO_LEVETTA={vicino:1.55,spazioBracciata:.06,contatto:.92,tiene:.12,davvero:.82,davanti:.9,legge:.35,guida:.6};

// LOTTA_FORZA (v1.19, consegna punto 04: «forza, tecnica ed equilibrio nelle fasi del duello»; prima la lotta era solo geometria e
// un centroboa di Forza 96 vinceva quanto uno di 60). Spinta di ciascuno, 0-1: Forza pesata («forza»), peso del corpo tra 85 e 115 kg
// («peso»), equilibrio = elevazione di tiri.js (Forza, Resistenza, stanchezza; «equilibrio»), più «specialista» per il centroboa
// vero e per il difensore centrale vero (ruolo nel database). Il vantaggio di forza è la differenza × «scala», tra −1 e 1, e
// moltiplica: espulsioni guadagnate e falli in attacco (con e senza palla), palle rubate, probabilità di girata; nel contatto il più
// forte cede meno posizione («posizione»: quota della spinta di separazione) e frena l'altro («aggira»: il marcatore che gira attorno
// a un centroboa forte, il centroboa che si sposta o si gira contro un marcatore forte). Stime, non misure: nessuna fonte dà questi
// numeri. «solito» = vantaggio medio del centroboa sul suo marcatore in partita (+0,34: il centroboa è quasi sempre più forte e più
// pesante; 3 partite ITA–HUN): in partita conta la differenza da quel duello solito, così la media resta quella tarata (senza, le
// espulsioni salivano da 11,6 a 14,0 a squadra; reale 11).
export const LOTTA_FORZA={ forza:0.5, peso:0.25, equilibrio:0.25, specialista:0.08, scala:2.5, solito:0.34,
  espulsione:0.5, contro:0.5, ruba:0.6, girata:0.5, posizione:0.35, aggira:0.3 };
// ARBITRI (v0.45, manuale arbitri FINA 2019-21 adattato al regolamento World Aquatics 2026): palleggio = probabilità di espulsione
// per il fallo su chi palleggia; interferenza = per chi resta entro 1 m da chi batte il tiro libero. v0.64: palleggio 0,35 → 0,28.
// v1.06: palleggio 0,28 → 0,13 (5,1 espulsioni a squadra per fallo su chi palleggia, più di tutte quelle non al centro reali, 3,7;
// ora 2,3, 16 partite).
export const ARBITRI={ palleggio:0.13, interferenza:0.45 };
// v1.06: quando chi ha fatto fallo ostacola davvero il tiro libero (controllaInterferenza): davanti a chi batte se il coseno tra la
// direzione del gioco e la direzione verso di lui supera «davanti» (circa 70°), a contatto sotto «contatto» metri
export const INTERFERENZA={ davanti:0.35, contatto:0.85 };
// ANTICIPO BATTUTO al centroboa (v0.55, Ale: «se la palla dovesse passare e arrivare davanti al centroboa sarebbe rigore»): entro
// «distanza» metri dalla porta rigore in ANTICIPO.rigore casi, poi espulsione in ANTICIPO.espulsione casi, altrimenti palla libera.
export const ANTICIPO={ rigore:0.45, espulsione:0.35, distanza:5 };
// RIGORI (v0.64, prima scritti in regole.js): probabilità di rigore per un fallo grave su chi sta per segnare entro i 6 m (dietro =
// fallo da dietro, altri = di lato o davanti, voluto = fallo voluto). Reale: 1,8 rigori per squadra a partita (Mondiali 2025).
// v0.64: 0,6/0,35/0,6 → 0,45/0,25/0,5 (con l'attacco più paziente i falli vicino alla porta erano saliti a 3,7 rigori a partita).
// v1.06: 0,45/0,25/0,5 → 0,27/0,15/0,3 (chi fa fallo ora si allontana invece di essere espulso per interferenza e si gioca di più
// in parità vicino alla porta: rigori 2,6 → 3,3 a squadra, 16 partite; ora 2,1, segnati 73,5%).
export const RIGORI={ dietro:0.27, altri:0.15, voluto:0.3 };
// CONTR_AI: contrasto del computer (sezione 2): ritmo = tentativi al secondo, insiste = moltiplicatore dopo un tocco recente,
// fallo + indisciplina × (1 − Disciplina) = probabilità di arrivare al terzo tocco ravvicinato, che è fallo.
export const CONTR_AI={ ritmo:1.5, insiste:2.0, fallo:0.2, indisciplina:0.4 };
// SALTO_PALLA (v2.58, Ale 29/12: «se lo tappo per la terza volta allora fa quel salto e nel caso sia messo bene ruba la palla oppure l'arbitro fischia il
// fallo»; contrasto e chiudiSalto in regole.js): arriva = secondi dal terzo tocco a quando la mano è sulla palla (come nell'affondo disegnato); nuota = m
// davanti al petto della palla di chi nuota, dietro e fianco = dove la tiene chi è fermo e marcato (misurati sulla palla disegnata, 85 volte su 100 giusti);
// mano = m di portata del salto; oltre = m oltre cui l'avversario è scappato e il salto va a vuoto; vuoto = secondi fermo dopo un salto a vuoto; ruba e bravura = quante volte
// riesce a chi è messo bene a pari statistiche e quanto conta la differenza (chi è messo male fa fallo, come prima); computer = la stessa cosa per chi non è comandato: a 0,7
// le palle rubate passavano da 5,9 a 14,4 per squadra a partita e le espulsioni da 8,8 a 6,2; a 0,22 sono 8,0 e 8,0 (8 partite; parità: palla persa 21%, reale 20%).
export const SALTO_PALLA={ arriva:.26, nuota:.55, dietro:.35, fianco:.38, mano:.98, oltre:1.35, vuoto:.35, ruba:.7, computer:.22, bravura:.8 };
// FIANCO (v1.76, palla-a-fianco.js; fondamentali di Majoni): palla = metri fra il petto e la palla spinta davanti alla testa; mano = fin
// dove arriva il braccio teso di chi affianca (bisogna essere alla sua altezza), sotto = tanto vicino da mettere la mano sotto la palla;
// scoperta = coseno del braccio vicino sotto cui la palla è libera (poco più di metà bracciata); riesce e bravura = probabilità nel momento
// giusto a pari statistiche e quanto conta la differenza; perde = secondi senza spinta dopo un tentativo a vuoto; voglia = tentativi al
// secondo del computer nel momento giusto (v1.87: 2,2 → 1,6) e solo su chi porta la palla da almeno «attesa» secondi; fallo = quanto resta del fallo tattico cercato da chi può arrivare sulla palla.
export const FIANCO={ palla:.68, mano:1.12, sotto:.9, fianco:1.35, nuota:.8, paralleli:.5, scoperta:.2, riesce:.5, bravura:1.2, perde:.4,
  freno:.6, pausa:.35, pausaComputer:.7, anticipo:.12, attesa:1, voglia:1.6, fallo:.35, dura:3,
  spinta:{ lato:1.7, avanti:.45, su:.7, sorpreso:.55 }, salto:{ tempo:.45, su:2.0, davanti:.75 } };

// ---------- GESTI IN ACQUA (v1.84, gesti-acqua.js; fondamentali di Majoni, manuale FIN, Mistrangelo) ----------
// Stime di gioco: i manuali descrivono i gesti ma non danno frequenze.
// DRIBBLING: avversario davanti fra «da» e «a» m, entro «davanti» (coseno) dalla direzione di chi porta palla; giro = angolo fra la levetta e
// l'avversario: sotto il primo il lato lo sceglie l'acqua libera, oltre il secondo si va altrove; dura «durata» s, dopo «esito» si vede se l'avversario
// è saltato: allora resta «ferma» s senza spinta. riesce, bravura e incontro = probabilità a pari statistiche, peso della differenza e aggiunta
// se l'avversario viene incontro; persa = quando non riesce, quante volte la mano arriva sulla palla. pausa = secondi fra due gesti;
// computer = tentativi al secondo quando ha davanti un avversario solo, ad almeno «computerDa» m; saltato l'uomo va in porta ancora per «prosegue» s,
// fino a «tiro» m.
export const DRIBBLING=Object.freeze({ da:.9, a:1.9, davanti:.5, giro:[.14,1.4], durata:.85, esito:.22, spinta:1.3, fianco:1.15, ferma:.75,
  riesce:.55, bravura:.9, incontro:.15, limiti:[.15,.88], persa:.4, pausa:3, fiato:.02,
  altri:2.3, computer:.3, computerDa:1.25, prosegue:.7, tiro:4.6 });
// SFORBICIATA (Majoni: lo sbaglio è non farla quando l'avversario è alle spalle): colpo di gambe che stacca chi insegue fra «da» e «a» m.
// Più vicino di «da» le gambe lo toccherebbero: non parte (2026: colpire l'avversario è fallo grave).
export const SFORBICIATA=Object.freeze({ da:.85, a:2, dietro:-.3, durata:.5, spinta:1.3, pausa:2.5, fiato:.03, computer:.6 });
// DORSO: spinta sul dorso rispetto allo scivolamento in verticale (circa 1,9 m/s con lo scatto, a stile libero 2,6).
// STACCO (Mistrangelo: anticipato dal marcatore, il centroboa si rovescia sul dorso verso l'acqua libera e chiude al volo): dopo «attesa» s di
// anticipo si sposta di «lato» m, al massimo una volta ogni «pausa» s; il marcatore se ne accorge dopo reagisce[0] − reagisce[1] × Difesa s; si
// serve quando è staccato di «libero» m, con un rischio di intercetto sotto «rischio»; tira = secondi per chiudere al volo dopo la presa.
export const DORSO=Object.freeze({ spinta:1.35 });      // v1.87: 1,2 → 1,35, la velocità sul dorso resta quella di prima dello SCATTO più basso
export const STACCO=Object.freeze({ attesa:.5, dura:1.7, lato:1.7, pausa:12, palla:[3,8.5], profondita:[2.3,4.6], acqua:1.15, reagisce:[.4,.25],
  libero:.95, rischio:.32, tira:.5 });      // v1.87: dura 1,5 → 1,7, rischio 0,27 → 0,32: prima il passaggio partiva tardi e ne arrivava la metà
// SCIVOLAMENTO ALL'INDIETRO CON LA PALLA PROTETTA (v2.11, scivola-indietro.js; video del 26/12, dove due giocatori lo ripetono tre volte, e parole di Ale:
// «viene utilizzato per smarcarsi per effettuare un passaggio senza il pressing dell'avversario, in modo da avere più visuale»). I manuali non lo misurano:
// metri e secondi sono letti dal video, il resto sono stime di gioco misurate con strumenti/sonda-indietro.mjs.
// vicino: m entro cui chi marca è «a un braccio» (lo stesso di FINTA_MOTIVO.spazio: lì il computer non finta); addosso: più vicino di così i corpi si toccano,
// non c'è acqua per partire; davanti: coseno entro cui chi marca sta dalla parte della porta e davanti al petto (chi si è già girato di spalle protegge la
// palla con il corpo); dritto: assetto sotto cui è in verticale; porta: da quanti a quanti m dalla linea di porta (il perimetro: più sotto si tira).
// metri e durata: quanta acqua guadagna e in quanto (nel video il bacino fa 0,75 m in 1,05 s fra abbassare la palla e la scivolata, e altri 0,35-0,45 m
// mentre le gambe tornano sotto; la testa 1,3 m; deciso con Ale: circa 1 m in circa 1 s); oltre: secondi in più dopo cui smette comunque (qualcuno lo ferma).
// spinta: velocità rispetto allo scivolamento in verticale di sempre (lì circa 0,7 m/s: con 2 il bacino va a 1,3 m/s, nel video la testa 1,3 di media e 2 di
// punta; UOMO_MOVIMENTO.slancio è 1,7); frena e arriva: da che parte della strada rallenta e fino a quanto della spinta (le gambe tornano sotto il corpo);
// carota: m a cui sta il punto verso cui scivola (sotto 1 m non cerca strade intorno agli altri).
// torna: secondi per tornare dritto sopra le anche con la palla di nuovo alta, prima dei quali non passa (nota del video: subito dopo lo scivolamento si torna
// dritti con le gambe svelte e le ginocchia verso l'addome, «altrimenti il passaggio non è buono»; nel video 1,1 s, ma lì aspetta che il compagno gli torni
// sotto per ripetere); passa: secondi in cui cerca il passaggio, prima al centroboa; rischio: rischio di intercetto accettato per il centroboa.
// attesa: secondi con la palla in mano prima di pensarci (prima guarda se c'è un passaggio; con 0,5 i momenti buoni erano 65 a partita, troppi: con 1 sono
// circa 38); computer: quante volte su uno lo fa quando può (le altre resta a proteggerla: è anche il confronto della sonda; con 0,3 sono circa 13
// scivolamenti a partita, uno ogni tre attacchi schierati); pausa: secondi fra due nella stessa azione; fiato: quanto costa (come la sforbiciata).
// bordo, acqua e compagni: m liberi dal bordo, dagli altri avversari e dai compagni nel punto d'arrivo (acqua come STACCO.acqua, compagni come il dribbling).
// ruba: per quanto si moltiplica la probabilità di rubare la palla a chi scivola (0,12 è lo stesso numero di chi contrasta da dietro in regole.js: la palla
// sta dalla parte lontana, a un braccio; falli ed espulsioni restano quelli di sempre e chi marca non viene mai fermato).
export const INDIETRO=Object.freeze({ vicino:1.5, addosso:.5, davanti:.5, dritto:.4, porta:Object.freeze([3.5,10]), metri:1, durata:1, oltre:.25,
  spinta:2, frena:.6, arriva:.5, carota:.9, torna:.5, passa:.9, rischio:.3, attesa:1, computer:.3, pausa:4, fiato:.03, bordo:.7, acqua:1.15, compagni:1.3, ruba:.12 });
// SCIVOLAMENTO DI FIANCO PER IL TIRO AL VOLO (v2.13, scivolo-fianco.js; video di Ale del 26/12 con la sua indicazione: «questo è un movimento che viene usato
// per effettuare il tiro al volo. Il giocatore scivola per eludere la marcatura e poi riceve e tira»). Nel video scivola disteso di fianco per 1,3-1,9 m a
// 0,7-1,1 m/s, poi in circa mezzo secondo riporta le gambe sotto le anche, si mette dritto e alto e prende la palla 0,5-0,7 s dopo aver cominciato ad alzarsi.
// lato: metri di scivolamento; dura: secondi al massimo disteso (finisce prima se arriva a meno di «arrivo» m dal punto); spinta: quanto è più svelto dello
// scivolamento in verticale (0,9 → circa 1 m/s); aspetta: secondi in cui resta dritto ad aspettare la palla, poi torna al suo posto; stretto: metri entro cui
// l'avversario più vicino lo «marca stretto»; porta e palla: metri dalla porta e da chi ha la palla fra cui si fa; acqua: metri liberi dagli altri avversari
// nel punto d'arrivo (a metà strada bastano i due terzi); compagni: metri dai compagni; vede: quanto di fronte alla porta dev'essere il punto d'arrivo
// (distanza dalla linea di porta divisa per la distanza dalla porta, 1 = di fronte) perché la porta «si veda», insieme a una linea di tiro libera verso
// un palo: le posizioni 1 e 5 ferme sui 2 metri restano sotto; via e mano: quanto conta nella scelta del
// lato allontanarsi dal marcatore (via, per metro) e andare dalla parte del braccio che tira; versoPalla: quanto almeno la strada deve andare verso chi ha
// la palla (coseno; nel video le anche vanno verso chi passa: il marcatore resta dalla parte lontana e non taglia né il passaggio né il tiro); reagisce: il marcatore se ne accorge dopo reagisce[0] −
// reagisce[1] × Difesa s (circa 0,9 s con i difensori delle nazionali più forti: nel video il marcatore collabora e non si può misurare; con 0,6 s tornava a
// 1,1 m alla presa e il tiro al volo non c'era quasi mai, con 0,9 s è a 1,4 m); libero: metri dal marcatore sotto cui non si serve e non si tira al volo; rischio: rischio di intercetto sotto cui si serve (come
// STACCO); marcato: quanto può essere coperto (tiri.js situazioneTiro, 0-1) perché tiri al volo; tira: secondi dopo la presa entro cui tira al volo;
// pausa: secondi fra due scivolamenti della stessa squadra (e mai due nella stessa azione); voglia: in quante azioni, dopo il giro palla, ci si prova;
// eta: secondi d'azione dopo cui lo fanno i compagni di chi gioca, che non ha un giro palla da finire; resta: secondi d'azione o di tempo sotto cui non
// si comincia; ogni: secondi fra due controlli; servi: metri dal punto d'arrivo sotto cui chi ha la palla può già servirlo (nel video il passaggio parte
// mentre si alza); intesa: secondi dopo che si è alzato in cui chi ha la palla lo aspetta ancora senza farla girare; pressato: metri sotto cui un
// avversario addosso a chi ha la palla gli toglie l'attesa; precede: secondi, dal primo momento libero dopo il giro palla, in cui gli altri movimenti
// (entrate, blocchi, schemi, smarcamenti, stacco) aspettano che un compagno provi a scivolare, e solo se fuori qualcuno è marcato stretto (con 3 s i tiri
// costruiti calavano: dopo il giro restano una decina di secondi d'azione). Misure: strumenti/sonda-scivolo.mjs.
export const SCIVOLO_FIANCO=Object.freeze({ lato:1.6, dura:1.7, arrivo:.3, spinta:1.15, aspetta:1, stretto:1.7, porta:Object.freeze([4.5,8]), palla:Object.freeze([3.2,9]), acqua:1.15,
  compagni:1.6, vede:.55, via:.6, versoPalla:.25, mano:.15, reagisce:Object.freeze([1.3,.45]), libero:1, rischio:.32, marcato:.75, tira:.5, pausa:12, voglia:.8, eta:10, resta:5, ogni:.3, servi:.3, intesa:.3, pressato:1, precede:.9 });
// PASSAGGIO ROVESCIATO (Majoni «mezza rovesciata», «passaggio sul dorso»): verso chi sta dietro si lancia senza girare il corpo. Dalla v1.89
// (Ale: «Vedo troppi retro passaggi no-look che non hanno molto senso») è un gesto raro: solo in controfuga, nuotando almeno a «corsa» m/s con un
// avversario entro «pressato» m, verso un compagno oltre «angolo» gradi dal petto, entro «lontano» m e senza avversari entro «libero» m, e non
// prima di «pausa» secondi dall'ultimo della squadra. Prima bastava essere marcati: 147 a partita. errore e forza rispetto al passaggio normale.
export const ROVESCIATO=Object.freeze({ angolo:140, pressato:1.3, corsa:1.6, lontano:7, libero:1.8, pausa:120, carica:.18, frusta:.13, errore:1.25, forza:.88, nuota:.8 });
// MEZZA ROTAZIONE del centroboa (FIN 3.2.2, Mistrangelo): con il marcatore di fianco o davanti si gira con la spalla libera fra lui e la palla.
// fianco = coseno fra marcatore e porta sotto cui è «di fianco»; il marcatore resta bloccato dalla spalla per «blocca» s (rallentato a «freno»).
export const MEZZA_ROTAZIONE=Object.freeze({ da:.2, fianco:.72, durata:.5, scarto:.45, avanti:.3, blocca:.5, freno:.45, riesce:.72, forza:.4, ripensa:.8 });

// ---------- FINTE (finte.js) ----------
// FIRMA (scelta di Ale: «piccolo vantaggio»): chiudere la finta con il suo seguito tipico entro FIRMA.entro secondi spiazza un po'
// di più portiere e difensori (sorpresa del tiro, passaggio più difficile da intercettare: × intercetto).
export const FIRMA=Object.freeze({ entro:1.6, sorpresa:0.08, intercetto:0.7 });
// FINTA DI LATO (v0.59, dal video di Dénes Varga; Ale: «sposta sia il difensore che il portiere»): per «durata» secondi chi abbocca
// sposta il braccio da quella parte (muro × lontano sul lato opposto, × vicino sullo stesso); il portiere si sposta di «portiere»
// metri verso quel palo e para meno sul lato opposto (parataLontano) e un po' di più sullo stesso (parataVicino); gesto =
// rotazione del braccio di lato (solo disegno).
// Il verso di ogni finta (di lato nei due sensi o avanti e indietro) lo decide il marchio di fabbrica del giocatore (FINTA_FIRMA, v0.87;
// prima, v0.85, FINTA_LATO.quota: di lato 65 volte su 100 e sempre da destra verso sinistra). Con la levetta il giocatore sceglie il palo.
export const FINTA_LATO={ durata:1.1, portiere:0.45, lontano:0.4, vicino:1.15, parataLontano:0.35, parataVicino:0.08, gesto:0.5 };
// MARCHIO DI FABBRICA DELLA FINTA (v0.87, Ale: «la finta è quasi un marchio di fabbrica dei giocatori (ognuno ce l'ha diversa)»; «le
// finte possono essere da destra verso sinistra e da sinistra verso destra, oppure in avanti e poi indietro, con movimenti più veloci o
// più lenti e con il braccio teso o piegato», per tutte le finte). Oltre allo stile (finte.js) ogni giocatore ha la sua finta, sempre la
// stessa (dal suo id, senza il caso del gioco):
//  - verso preferito, scelto con i pesi «versi»: traverso = di lato da destra verso sinistra, attraverso il corpo (per un mancino da
//    sinistra verso destra), il più frequente; fuori = di lato dall'altra parte, verso l'esterno; avanti = avanti e indietro. Ogni finta
//    va nel suo verso «verso» volte su 100, le altre negli altri due con gli stessi pesi. Nel complesso circa 45 finte su 100 da destra
//    verso sinistra, 23 da sinistra verso destra e 32 avanti e indietro;
//  - larghezza sua (stretta e veloce o ampia e lenta): quella dello stile ± «larghezza»; a ogni finta ± varia/2 (FINTA_AMPIEZZA: sotto
//    porta più stretta, cioè più veloce);
//  - braccio teso o piegato suo, «braccio» volte su 100 (solo disegno).
// Non ci sono misure reali: sono le indicazioni di Ale.
export const FINTA_FIRMA=Object.freeze({ versi:{ traverso:0.5, avanti:0.3, fuori:0.2 }, verso:0.7, larghezza:0.25, braccio:0.85 });
// AMPIEZZA DELLE FINTE (v0.85, Ale: «in generale può essere fatta con movimenti stretti e veloci o più ampi e lenti»). A ogni finta la
// larghezza (0 stretta, 1 ampia) = quella del giocatore (v0.87, FINTA_FIRMA; v0.85: la tendenza dello stile) ± varia/2 (v0.85: 0,5);
// entro «vicino» metri dalla porta più stretta di «stretta» (da 2 m prima; Ale: «sotto porta hai meno tempo, di solito sono un po' più
// veloci che da fuori area»). I tempi base e il fattore personale sono in finta-movimento.js. Una leva più lunga richiede tempo in più in ciascuna fase.
export const FINTA_AMPIEZZA={ varia:0.2, vicino:6, stretta:0.25, preparazione:0.08, accenno:0.08, ritorno:0.08 };
// Il braccio completa il richiamo prima di un altro accenno. La breve pausa serve a distinguere i due gesti;
// il rilascio manuale può sempre interromperli. Il portiere legge il culmine effettivo del movimento.
// v0.90 (video di Ale: dopo la finta il giocatore del computer si distendeva subito a nuotare verso il suo posto con il braccio ancora
// carico, «un movimento molto veloce che sembra quasi uno spasmo; o va rallentato o va tolto»): durante la finta e finché non parte il
// gesto dopo (p.fintaPronto) chi ha la palla resta dritto e si sposta al massimo di «scivolo» metri alla volta con la bicicletta.
export const FINTA_RITMO={ attesa:0.08, scivolo:1.2 };

// ---------- FATICA E CAMBI (fisica.js, panchina.js) ----------
// STANCO = quota della velocità che resta a stamina zero (−18%), CON_PALLA = velocità con la palla (−7%), SPRINT_CONSUMO = fatica
// al secondo in sprint. v0.54: stanchezza −40% → −18%, con la palla −15% → −7%; consumo +6,5% per restare «visibilmente stanchi»
// dopo 7 vasche.
export const STANCO=0.82, CON_PALLA=0.93, SPRINT_CONSUMO=0.0098;
// PRESSING_CONSUMO = fatica al secondo di chi difende a pressing (in più di scatti e contatti; partita.js, prima scritto nel codice).
// v0.67: 0,012 → 0,008 (sonda degli scatti: anche con meno scatti i giocatori passavano un quarto del tempo sotto la soglia dei cambi).
export const PRESSING_CONSUMO=0.008;
// RIGORE (v0.84, Ale: «la palla deve partire dall'acqua e il movimento deve essere continuo, altrimenti controfallo»): chi tira il
// rigore e resta fermo a braccio caricato (carica piena) per più di «fermo» secondi commette controfallo: palla al portiere (nella
// serie finale il rigore è sbagliato). Prima si poteva tenere la carica fino a 7 s.
// Mezzo secondo vero del dito, qualunque sia il ritmo della partita (v1.57).
export const RIGORE_TIRO={ fermo:0.5*SPEED };
// CINQUE METRI (v2.29, richiesta di Ale). Nelle rilevazioni internazionali la conversione è circa il 77–80% (Lupo e altri, Int. J. Perf.
// Analysis in Sport 11(2), 2011). Tempi scritti in secondi veri e moltiplicati per SPEED: valgono qualunque sia il ritmo della partita.
// - v2.74 (Ale: «la scelta della direzione, della potenza e del tempismo deve avvenire in asincrono, altrimenti il rischio è che il giocatore rimanga
//   in alto bloccando il tiro»): si sceglie da fermi in acqua, poi il corpo fa tutto di seguito. Tenendo TIRO la forza cresce fino a «piena» s; l'anello
//   di precisione è largo all'inizio («anello» m di raggio), stretto al «culmine» («minimo») e si riapre in «riapre» s; oltre «limite» s si tira
//   fuori. Alzando il dito l'arbitro fischia e il movimento parte: «salita» s dopo la palla lascia la mano (0,82 s dal punto più basso allo stacco nei
//   due video di Ale). La mira si sposta fino a «coda» s prima dello stacco; «frusta» = durata della frustata, in secondi del gesto. In tutto 1,45 s.
//   Il computer resta basso «raccoglie» s dopo il fischio, più «ritardoTiro»: la sua palla parte 1,2-1,4 s dopo il fischio, come prima.
// - Il portiere muove un cerchio sulla porta (raggio in metri): da «cerchio» si stringe a «cerchioMinimo», circa due palloni di diametro; con
//   una buona Posizione (secondo valore) resta un po' più largo, quindi copre di più. La velocità «cursore» dipende dai Riflessi.
// - «Bicicletta»: la spinta cresce da «spinta» a 1 e il corpo sale di «rialzo» m; il verde comincia «verdePrima» s prima che la palla lasci la
//   mano e dura «verde» s secondo le gambe (Forza, Resistenza e fiato: elevazione in tiri.js); poi in «calo» s il portiere ricade. Il tuffo
//   dato presto arriva a «portata»[0] m di lato e «quota»[0] m di altezza, quello nel verde a [1]; «mano» = velocità del braccio con spinta
//   minima, piena e nel verde; chi parte nel calo parte «tardi» s dopo e con le braccia più basse di «abbassa» m. Una palla che vola
//   per almeno «lenta» s (piazzata o palombella) lascia arrivare più lontano anche chi è partito presto. Chi non conferma parte quando la
//   palla lascia la mano, con le gambe già pronte («pronto» s) ma senza la spinta in più del verde.
// - Se la palla passa dentro il cerchio la mano si corregge verso la palla a «corregge» m/s; fuori dal cerchio va dove si era scelto.
// - La CPU in porta intuisce lato e altezza guardando il braccio, con probabilità intuitoLato/intuitoAltezza secondo i Riflessi, e parte
//   «anticipo» s prima che la palla lasci la mano. La CPU che tira sceglie fra angolo alto, filo d'acqua, tiro piazzato e palomba («tiri»).
export const RIGORE_ARCADE={
  culmine:0.62*SPEED, salita:0.82*SPEED, coda:0.25*SPEED, frusta:0.18, limite:0.92*SPEED, piena:0.5*SPEED, riapre:0.24*SPEED, fuori:[0.4,0.75],
  raccoglie:0.38*SPEED,
  anello:0.55, minimo:0.08, precisione:1, stanchezza:0.8, miraLaterale:2.8, miraVerticale:1.15, miraDito:3.6,
  larghezza:1.42, alto:0.84, basso:0.14,
  cerchio:0.31, cerchioMinimo:[0.2,0.235], cursore:[2.2,4.6],
  spinta:0.45, verdePrima:0.26*SPEED, verde:[0.16*SPEED,0.38*SPEED], calo:0.3*SPEED,
  portata:[0.4,1.3], quota:[0.4,0.95], lenta:[0.165,0.215], mano:[0.6,1.1,1.15], pronto:0.04, tardi:0.1, abbassa:0.3, corregge:2.6,
  rialzo:0.13, leva:0.72, levaFerma:0.2, levaPremuta:0.45, tocco:180,
  attesa:[0.75*SPEED,1.5*SPEED], ritardoTiro:[0,0.2*SPEED],
  tiri:{ alto:0.34, basso:0.33, piazzato:0.15, palomba:0.06 },
  angoloZ:[1.08,1.3], angoloBasso:[0.14,0.25], angoloAlto:[0.65,0.8], mezzaZ:[0.55,0.85], mezzaY:[0.38,0.52], sopraZ:0.25, sopraY:[0.7,0.8],
  forte:[0.82,1], piano:[0.25,0.45],
  // v1.60: tenuta 0,25 → 0,34. Il tuffo arriva 0,09 s prima (PARATA_PORTIERE), la ricaduta resta allo stesso istante.
  // v1.63: reazione al tuffo comandato, i valori di prima (nelle azioni ora dipende di più dai Riflessi: PARATA_PORTIERE).
  reazione:[0.05,0.08],
  tenuta:0.34, ricaduta:0.25, vicino:0.45, maniAlte:0.85,
  // il corpo di chi tira parla da «leggi»[0] a «leggi»[1] s prima che la palla lasci la mano
  leggi:[0.8*SPEED,0.45*SPEED],
  intuitoLato:[0.35,0.5], intuitoAltezza:[0.5,0.6], alCentro:0.1, anticipo:[[-0.05,0.2],[0.0,0.28]] };
// SCHIERAMENTO DEL RIGORE (v0.90, Ale; regole.js setupPenalty): vicino al tiratore, sulla linea dei 6 metri, «difensori» difensori e al
// massimo «attaccanti» attaccanti; gli altri a coppie affiancate a metà campo, a «meta» m dalla linea di metà campo nella metà di chi
// tira, su corsie fino a «larghezza» m dal centro. Prima tutti sulla linea dei 6 metri.
export const RIGORE_SCHIERA=Object.freeze({ difensori:2, attaccanti:2, meta:0.6, larghezza:6 });
// TIME-OUT (v0.83, Ale: «chiamato quando si subisce un break, o negli ultimi minuti per preparare un attacco; i giocatori si
// schierano nella metà campo avversaria; l'arbitro dà la palla al portiere a metà campo, che la passa al compagno libero e torna in
// porta nuotando»). v0.94: ultimi120s con scarto±2, viaggio da evitare; ultimo timeout conservato fino60s salvo−2.
// finale = finestra dell’ultimo tempo per preparare un nuovo attacco
// per preparare l'attacco, appena riprende la palla (entro «eta» secondi dal recupero); recupero = energia recuperata nel minuto di
// time-out. Il break (tre gol di fila subiti) c'era già (regole.js).
export const TIMEOUT={ finale:120, eta:4, recupero:0.4 };
// PANCHINA (v0.32): recupero = stamina recuperata al secondo in panchina; stanco/fresco = soglie del consiglio di cambio;
// controllo = ogni quanti secondi il computer guarda la panchina; pausaComputer = secondi minimi tra due cambi del computer;
// stancoComputer = sotto questa stamina il computer cambia; stancoPozzetto = soglia del cambio dal pozzetto; velBordo, cinque,
// distZona = velocità lungo il bordo, durata del «cinque», distanza dalla zona dei cambi.
// v0.82 (Ale: «cambi volanti: non quando l'attacco è già impostato; il sostituto deve entrare da metà campo con il cinque; niente
// passaggi a un giocatore appena entrato a 20 m»; regole World Aquatics del 25/6/2025, art. 18: la zona dei cambi volanti va dalla
// linea di porta davanti alla panchina alla metà campo): distZona 3,2 → 11 m (1,5 m prima della metà campo); ingresso = dove compare
// il sostituto, a metri dalla propria linea di porta (prima sulla linea di porta); transizione = un cambio volante comincia solo nei
// primi «transizione» secondi del possesso o con la palla nella propria metà, mai ad attacco impostato né in difesa (prima il
// computer cambiava in qualunque momento: sulla v0.81, 4 partite, metà dei cambi cominciavano in difesa e il 29% ad attacco
// impostato); appena = per questi secondi dopo il cinque il sostituto riceve la palla solo quando è a «zona» m dalla porta
// d'attacco (sulla v0.81 6 passaggi di 12-24 m su 66 a chi era appena entrato, a 20-24 m dalla porta). stancoLibero/liberiMax: a
// gioco fermo con i cambi liberi (dopo un gol, nel time-out, tra i tempi) il computer cambia subito chi è sotto «stancoLibero», fino a
// «liberiMax» giocatori (prima uno alla volta, come i volanti: con i volanti solo in transizione i cambi scendevano da 24 a 11 per
// squadra a partita e i giocatori restavano più spesso sotto il 20% di energia).
// v1.20 (Ale 10/12: «passaggi a giocatori che sono appena entrati dal cambio con dei retro passaggi di metri»; sonda
// strumenti/sonda-decisioni-attacco.mjs, 8 partite: il 6% dei passaggi ad attacco arrivato andava a chi era entrato da meno di 10 s,
// anche di 6-7 m all'indietro a chi era entrato da 1,3 s): zona 10,5 → 8,5 m, cioè il sostituto riceve quando è arrivato al perimetro
// (il punto gioca a 7 m), non appena supera la metà del suo viaggio.
// v1.50 (Ale: la riserva entra in acqua dietro la linea di porta; il cambio vale col tocco delle mani fuori dall'acqua; limite a metà
// vasca, ma il cambio può avvenire fra la linea di porta e la metà campo secondo l'azione; World Aquatics 2025, art. 18): ingresso
// 2,9 m davanti alla propria linea di porta → 1,2 m dietro (la vasca prosegue 2,5 m oltre la linea); zonaMin = il cinque più vicino alla
// linea di porta (m); velUscita = velocità stimata di chi esce (m/s) per scegliere il punto del cinque: quello in cui il nuovo entrato
// arriva prima nell'azione (cinque fatto e nuotata fino alla palla).
// v1.87: velUscita 2,4 → 2,15 m/s, il nuoto vero di chi esce con lo scatto più lento: i due al cambio aspettavano fino a 1,7 s, ora 0,2
export const PANCHINA = { recupero: 0.025, stanco: 0.42, fresco: 0.7, controllo: 2, pausaComputer: 55, stancoComputer: 0.34, stancoPozzetto: 0.8, velBordo: 1.65, cinque: 0.60, distZona: 11.6, ingresso: 1.2, zonaMin: 1.5, velUscita: 2.15, transizione: 7, appena: 10, zona: 8.5, stancoLibero: 0.45, liberiMax: 2 };
// v1.50 (Ale: sulla palla fuori di lato non serve andarla a prendere: chi batte è messo nel punto di uscita, o dietro, anche il
// portiere, e la panchina gli passa la palla). taglio = secondi di palla che esce prima del taglio; il passaggio dal bordo dura
// voloMin + voloPerMetro × distanza, fino a voloMax (s). Prima il battitore nuotava fino alla palla e tornava alla corda: 3,5-5,4 s.
export const RIMESSA = { taglio: 0.6, voloMin: 0.45, voloPerMetro: 0.07, voloMax: 0.9 };

// v2.33 CONTROFALLO (Ale: «la palla venga passata principalmente al portiere e non a un compagno»; «quando viene fischiato controfallo i
// giocatori, tutti, già si muovono per impostare l'azione successiva»). portiere: fin qui (m dal punto del fallo) la palla va a lui; più
// lontano, o uscito più di «oltre» m davanti al punto, la batte chi ha subito il fallo. fermo: s in cui i due del fallo restano sul posto (prima 0,55); ripartenza: m dalla porta
// avversaria oltre i quali chi ha preso palla riparte in controfuga.
export const CONTROFALLO = { portiere:14, oltre:4, fermo:0.3, ripartenza:13 };
// v2.33 RETROPASSAGGIO AL PORTIERE (Ale: «che si possa fare un retro passaggio al portiere»; regole 2026: permesso). Chi gioca: basta puntarlo;
// vince sul compagno solo se la levetta è più vicina a lui di «scarto» gradi, entro «cono»; oltre metà campo solo se in quella direzione non
// c'è nessun altro. Computer: chi è marcato («stretto», m) nella propria metà, senza un compagno libero («libero», m), con il portiere
// smarcato («largo», m) e la linea pulita; non prima di «presa» s con la palla, una volta sola per azione e solo
// «quante» volte: di solito si porta avanti la palla o ci si prende il fallo.
export const RETROPASSAGGIO = { cono:26, scarto:6, lungo:18, metà:12.5, stretto:1.3, libero:1.6, largo:3, presa:0.7, da:3.5, a:15, rischio:0.12, quante:0.3 };

// v2.64 IL PORTIERE NUOTA E PASSA (portiere-scappa.js, settimo video del portiere). Con un avversario entro «vicino» m, dopo «attesa» s senza un compagno da
// servire, nuota «strada» m verso l'acqua libera; il punto deve dare almeno «guadagno» m in più dall'avversario, con nessuno a meno di «largo» m a metà
// strada e nessun compagno a meno di «compagni» m. porta: fra quanti m dalla sua linea resta; lato: m dal centro della porta. Finisce a «arrivo» m
// dal punto o dopo «durata» s; poi torna dritto (inclinazione sotto «dritto», al massimo «torna» s) e passa. tempo: s d'azione sotto i quali non lo fa.
export const NUOTA_PASSA = { vicino:2.2, attesa:.35, strada:2.8, guadagno:.6, largo:1.1, compagni:1.3, porta:[.8,5], lato:6, arrivo:.35, durata:2.2, dritto:.25, torna:.6, tempo:6 };

// ---------- LA REALTÀ A CUI PUNTIAMO (per squadra a partita) ----------
// voce = come la stampa `npm run taratura`; dato = dove sta nel riassunto di tests/bilancio.mjs (--salva); reale = riferimento
// (un numero o un intervallo); banda = intervallo che consideriamo a posto; numeri = i numeri qui sopra che la spostano di più.
// Fonti: Results Report dei Mondiali 2025 (World Aquatics, uomini); Lupo, Condello, Tessitore 2012 (Mondiali 2009); Lupo et al.
// 2012 (Euro League: circa 50 azioni, 37 in parità, 2 controfughe, 11 superiorità); video di Ale della finale olimpica Parigi 2024
// (v0.58-v0.61). Le azioni dei Mondiali 2009 duravano circa 21 s con 30 s di possesso (oggi 28); per le espulsioni dalla lotta al
// centro Ale indica circa il 70%.
// (/*#__PURE__*/: il gioco non la usa, così non finisce nel pacchetto che si scarica sull'iPhone)
export const REALE=/*#__PURE__*/Object.freeze([
  { voce:'tiri', dato:'tiri', reale:33, banda:[29,37], fonte:'Mondiali 2025', numeri:['COSTRUZIONE','TIRO_LIBERATO','FINE_AZIONE','PAZIENZA','SUPERIORITA'] },
  { voce:'gol', dato:'gol', reale:13.3, banda:[11,15.5], fonte:'Mondiali 2025', numeri:['PARATA_SUP','TIRO_LIBERATO','COSTRUZIONE'] },
  { voce:'tiri in gol', dato:'conversione', unita:'%', reale:40, banda:[36,44], fonte:'Mondiali 2025', numeri:['COSTRUZIONE','PARATA_SUP','TIRO_LIBERATO'] },
  { voce:'espulsioni', dato:'espulsioni', reale:11, banda:[9.5,12.5], fonte:'Mondiali 2025', numeri:['ESPULSIONI','LOTTA_FASE','CENTRO_SENZA_PALLA','CONTR_AI','ARBITRI','INTERFERENZA'] },
  { voce:'espulsioni dalla lotta al centro', dato:'espCentro', unita:'%', reale:66, banda:[60,75], fonte:'Mondiali 2025', numeri:['ESPULSIONI','LOTTA_FASE','CENTRO_SENZA_PALLA'] },
  { voce:'superiorità trasformate', dato:'superioritaTrasformate', unita:'%', reale:52, banda:[45,58], fonte:'Mondiali 2025', numeri:['SUPERIORITA','PARATA_SUP','TIRO_LIBERATO'] },
  { voce:'rigori', dato:'rigori', reale:1.8, banda:[1,2.5], fonte:'Mondiali 2025', numeri:['RIGORI','ANTICIPO'] },
  { voce:'azioni a partita', dato:'azioniTotali', reale:50, banda:[45,56], fonte:'Euro League', numeri:['FINE_AZIONE','CENTRO_ATTESA','LOTTA_FASE','RIPARTENZA'] },
  { voce:'parità: durata dell\'azione', dato:'azioni.parita.durata', unita:'s', reale:21, banda:[18,24], fonte:'Mondiali 2009', numeri:['FINE_AZIONE','CENTRO_ATTESA','LOTTA_FASE','RIPARTENZA'] },
  { voce:'parità: gol', dato:'azioni.parita.gol', unita:'%', reale:[6,19], banda:[6,19], fonte:'Mondiali 2009', numeri:['COSTRUZIONE','TIRO_LIBERATO'] },
  { voce:'parità: tiro sbagliato', dato:'azioni.parita.tiro', unita:'%', reale:32, banda:[27,37], fonte:'Mondiali 2009', numeri:['COSTRUZIONE','TIRO_LIBERATO','PAZIENZA'] },
  { voce:'parità: palla persa', dato:'azioni.parita.persa', unita:'%', reale:20, banda:[15,25], fonte:'Mondiali 2009', numeri:['INTERCETTO','LOTTA_PALLA','ERRORE_PASSAGGIO'] },
  { voce:'parità: fallo in attacco', dato:'azioni.parita.falloAttacco', unita:'%', reale:15, banda:[10,20], fonte:'Mondiali 2009', numeri:['LOTTA_PALLA','CENTRO_SENZA_PALLA','LOTTA_FASE'] },
  { voce:'parità: espulsione procurata', dato:'azioni.parita.espulsione', unita:'%', reale:22, banda:[17,27], fonte:'Mondiali 2009', numeri:['ESPULSIONI','LOTTA_FASE','CENTRO_SENZA_PALLA'] },
  { voce:'palla in mano prima del passaggio', dato:'manoPassaggio', unita:'s', reale:[0.6,1], banda:[0.6,1], fonte:'finale olimpica Parigi 2024 (video di Ale)', numeri:['CIRCOLAZIONE'] },
]);
// v0.71: tempi e presa del portiere; il contatto effettivo resta geometrico.
// Calibrazione di gioco: reazione e velocità limitano il tuffo, non garantiscono
// l'arrivo sulla palla. La palla ha raggio regolamentare in fisica-palla/parametri.
export const PARATA_PORTIERE = {
  // v1.63 (Ale: «la reattività del portiere dipende dai riflessi … se il portiere scatta sempre subito finirà per parare qualsiasi
  // cosa»): 0,05 + 0,08 → 0,04 + 0,20 s. Parte dopo circa 0,07 s chi ha Riflessi 99, 0,12 s un 78, 0,17 s un 50 (prima 0,06-0,10).
  // v1.60: salita = secondi per uscire dall'acqua (prima 0,22),
  // quotaBusto = quanto esce: fino ai fianchi, come nei fotogrammi di Serbia–Italia 2026 (prima 0,34).
  reazioneMin: 0.04,
  reazioneRiflessi: 0.2,
  salita: 0.18,
  quotaBusto: 0.44,
  inclinazione: 0.8,      // quanto il corpo si butta dal lato della palla (prima 0,55)
  reazioneStanchezza: 0.03,
  // v1.60 (Ale: «puro riflesso»): 7 → 8,5 m/s, con una partenza subito rapida (parata-portiere.js scatto).
  velocitaMano: 8.5,
  durataMinima: 0.05,
  // v1.60 (Ale: «quando parte il tiro lascia scoperta la porta»): chi legge tardi si tuffa dalla parte giusta, ma parte dopo
  // «ritardoLettura» s (quando la palla passa è al massimo a «fattoTardi» del gesto) e allunga il braccio per «arrivoTardi» della strada;
  // l'esitazione cresce da «addosso» m di lato in poi. Dal lato sbagliato (arrivo 0,45) va solo chi ha scelto prima, sul rigore.
  // v1.77 (Ale: «anche se è spiazzato dovrebbe provare a intercettare il tiro non lanciarsi al lato opposto»): chi ha creduto a una
  // finta, o si spostava dall'altra parte a più di «contropiede» m/s, si ferma («ritardo» s in più) e si tuffa verso la palla, ma il
  // braccio finisce «corto» m prima.
  ritardoLettura: 0.09,
  fattoTardi: 0.05,
  addosso: [0.25,0.6],
  arrivoTardi: 0.8,
  arrivoIngannato: 0.45,
  contropiede: 0.8,
  spiazzato: Object.freeze({ ritardo:0.09, corto:0.35 }),
  // Dopo un gol o un tiro fuori il tuffo si completa per questi secondi, poi il recupero.
  slancio: 0.14,
  presaLenta: 0.5,
  presaVeloce: 0.04,
  velocitaLenta: 10,
  velocitaVeloce: 22,
  distanzaRavvicinata: 5.5,
  tempoRavvicinato: 0.32,
  presaRavvicinata: 0.05,
  recupero: 0.28,
  restituzione: 0.3,
  // Prima0,41 assegnava direttamente la parata. Ora è solo la lettura giusta:
  // servono anche reazione, portata e impatto. Con0,41:210/240rigori in gol.
  letturaRigore: 0.7,
  // v1.60: presa a due mani se la seconda mano è entro 1,2 cm dalla palla (v2.31: 8 cm). Il portiere ora guarda sempre la palla, i palmi non sono mai
  // perfettamente alla pari (prima serviva il contatto nello stesso istante).
  secondaMano: 0.08,
  // v1.60: chi abbocca a una finta alza le braccia di scatto («su» s), le tiene alte fino a «tiene» e a «fino» è di nuovo basso.
  abbocca:Object.freeze({ su:0.1, tiene:0.5, fino:0.75 }),
  // v1.60: 1,07 → 1,02. Il portiere copre meglio la porta anche quando legge tardi, quindi legge bene un po' meno spesso.
  // v1.87: 1,02 → 1,08. Con azioni più lunghe si tira meglio e i tiri in gol salivano dal 39 al 43% (vero 40%).
  letturaBase: 1.08,
  vicino: 0.2,
  // v1.63, TIRI IMPARABILI (Ale: «finirà per parare qualsiasi cosa, anche ciò che è imparabile»): conta la strada dal corpo del
  // portiere alla palla (oltre «corpo» m, più la quota sopra «quota» m) divisa per il tempo che resta dopo la sua reazione. Fino a
  // «da» m/s ci arriva se legge bene; da «a» in su è imparabile e la probabilità scende a «resta» volte. «tetto»: anche sul tiro facile
  // nessuno è perfetto, da Riflessi 40 a 99. Prima da oltre 7,5 m parava tutto, angoli compresi. Stime di gioco, non misure.
  imparabile:Object.freeze({ corpo:0.35, quota:0.6, da:2.4, a:4.6, resta:0.06, tetto:[0.84,0.97] }),
};

// PARATA A DUE MANI (v2.31, Ale: «una vera e propria umiliazione per chi subisce e una goduria per chi para»). Prima non succedeva mai (zero su 39
// parate in tre partite). Regola di Ale: «il portiere la può bloccare o semplicemente parare a due mani con una respinta. E non tutti i tiri devono essere
// parati a due mani, perché è vero che la palla si trova un muro più grande davanti ma è anche vero che il movimento è più lento».
// Ci va chi ha letto il tiro, è fermo, ha la palla a meno di «lato» m di fianco e il tempo di arrivarci: le braccia ci mettono «lento» volte il tempo di
// una mano sola e, quando arriva la palla, devono aver fatto almeno «arrivo» della strada. Se il tempo c'è lo fa «quante» volte secondo la Posizione (40-99).
// Se no para come sempre, con una mano, la testa o il petto (Ale: «è normale che il portiere pari con la testa e a volte anche con il petto»). «avanti» = quanto le tiene davanti
// alle spalle (unità del corpo; una mano sola 0,24): più vicine, la palla gli arrivava su testa o petto prima che sui palmi.
// Bloccata o respinta: conta la velocità della palla quando arriva alle mani. «presa» = probabilità di tenerla fra le due «velocita» (m/s). I tiri veri
// partono a 80-90 km/h, qualcuno sfiora i 100 (Ale), cioè 22-28 m/s, e arrivano un po' più lenti: a quella velocità la si respinge quasi sempre.
// Nel rigore è di chi para: slancio nel verde con il cerchio a meno di «rigore.lato» m dal portiere; con la palla a meno di «rigore.centro» m dal centro
// del cerchio è più facile tenerla («rigore.aiuto»). «mostra» = secondi in cui tiene la palla bloccata davanti al petto; «frena» = velocità che gli resta.
// Stime di gioco: nessuna statistica pubblica separa le parate a due mani.
export const DUE_MANI=Object.freeze({ lato:0.6, arrivo:0.75, quante:Object.freeze([0.75,1]), lento:1.12, avanti:0.3, presa:Object.freeze([0.9,0.1]), velocita:Object.freeze([10,22]),
  rigore:Object.freeze({ lato:0.7, centro:0.16, aiuto:0.25 }), mostra:0.8, frena:0.35 });

// v1.06, LETTURA DEL PORTIERE — ipotesi progettuale, non misura scientifica.
// Due posizioni visibili distanti almeno un passo a60Hz stimano il volo.
// Questa acquisizione rientra nella reazione motoria già presente sopra.
// Occlusione3D: torso/testa derivano dalle pose numeriche e dai raggi della
// sagoma; gli occhi sono davanti al centro della testa. Il margine richiede
// che sia coperta anche una parte del pallone, non il solo raggio centrale.
export const LETTURA_PORTIERE = {
  osservazione: 1/60,
  occhioAvanti: 0.11,
  occhioSu: 0.035,
  marginePalla: 0.055,
};

// v0.71: profili di tiro richiesti da Ale. Palombella prima 4,5+d*0,15 m/s
// (8m: 1,40s/picco3,17m); ora circa 1,02s/picco2,08m con il medesimo spin.
// v1.77: con il portiere uscito oltre PALOMBELLA.portiereFuori la palla passa a «palombellaSopra» m dove sta lui (a 6,5 m gli passava a
// 1,1-1,25 m, ad altezza mano); il tempo di volo cresce solo quanto serve, mai oltre palombellaMax. Con il portiere in porta resta tesa.
// Quadrella nominale dentro il centro-palla utile della porta (±1,389m/0,789m);
// l'errore personale si aggiunge dopo, senza cambiare Precisione o Potenza.
// Rimbalzo: primo contatto 0,8–1,5m prima del portiere; risalita dalle forze
// di de Mestre già in palla.js, senza impulsi. Valori da calibrare nel gioco.
export const TRAIETTORIE_TIRO={
  palombellaVelocita:7.8,palombellaMin:0.7,palombellaMax:1.15,palombellaSopra:1.5,
  forteDa:0.8,quadrellaZ:1.12,quadrellaLarghezza:0.18,quadrellaY:0.66,quadrellaAltezza:0.10,
  rimbalzoDistanzaMin:6,rimbalzoPrimaPortiere:1.2,rimbalzoPrimaMin:0.9,rimbalzoPrimaPendenza:0.15,rimbalzoTrattoMin:2.2,
  rimbalzoImmersione:0.02,portiereDallaPorta:0.7,
};
// TRAINING CENTER (v1.71, sfide.js): dove comincia ogni tentativo e quanto dura. Posti: [metri dalla porta avversaria, spostamento
// laterale (+ = destra di chi attacca)]. In secondi di gioco. Le stelle stanno in allenamento.js.
export const ALLENAMENTO={
  attesa:[2.4,1.4],      // gioco fermo prima del via: primo tentativo (si legge che cosa fare), gli altri
  esito:1.5,             // e dopo l'esito, prima di rimettere tutti al posto
  tiratori:5,            // rigori: a turno i cinque che tirano meglio
  finta:{ secondi:8, posti:[[5.4,0],[5,2.6],[5,-2.6],[5.8,1.3],[5.8,-1.3]] },
  // Dribbling (v1.84): chi porta palla parte da «metri», l'avversario gli sta «avanti» m più vicino alla porta
  dribbling:{ secondi:9, metri:11, avanti:3.2, corsie:[0,2.2,-2.2,1.1,-1.1], chi:[6,4,5,2,3] },
  respinta:2.2,          // da soli davanti al portiere: secondi per riprendere la respinta, poi il tentativo è finito
  volo:{ secondi:8, posti:[[[6.4,-4.2],[4.4,2.6]],[[7,-1.5],[4.8,3.2]],[[5.4,-4.6],[5.4,1.8]]] },      // chi passa e chi tira, un lato e poi l'altro
  // chi tira parte da lontano; il portiere comincia già fuori dai pali e poi si muove come in partita
  palombella:{ secondi:7, posti:[[9,0],[8.6,1.8],[8.6,-1.8]], fuori:[3.2,2.6] },
  // il portiere sta ancora tornando da un palo («portiere», metri di lato): chi tira subito e dall'altra parte lo sorprende. mira = secondi dal fischio in cui
  // la levetta serve solo a mirare; dopo, chi nuota ha battuto il fallo e deve passare. v2.38: portiere da 1,15 a 1,3 m, perché il gesto dura di più: su 400
  // tiri subito al fischio ne entrano 116, come prima (con 1,15 erano 91)
  alza:{ secondi:5, mira:.7, posti:[[6.6,0],[6.5,2],[6.5,-2],[6.9,1],[6.9,-1]], portiere:[1.3,-1.3,-1.3,1.3,-1.3,1.3,1.3] },
  boa:{ secondi:8, posti:[[2.6,0,.45],[2.6,0,-.45],[2.8,1.1,-.4],[2.8,-1.1,.4],[2.4,.6,.45]] },      // metri, lato, spalla coperta dal marcatore
  contrasto:{ secondi:10, studia:.7, respiro:.6, posti:[[8.5,0],[8.2,2.6],[8.2,-2.6]], chi:[6,4,5] },      // chi porta palla tira dopo «respiro» s senza pressione
  // Palla a fianco (v1.76): si parte di lato, alla sua altezza; lui scende già stanco («fiato»: con la palla e senza energia si
  // nuota più piano, così si può raggiungere); chi porta palla tira quando arriva a «tira» metri
  fianco:{ secondi:9, metri:14.5, dietro:0, lato:1.2, fiato:.12, corsie:[0,2.4,-2.4,-1.2,1.2], tira:6.5, chi:[4,5,6,2,3] },
  uomo:{ secondi:18, palla:[4,5], espulsi:[6,4,2,5,3] },
  meno:{ secondi:18 },   // stessi posti di Uomo in più, a parti scambiate
  rientro:{ secondi:12 },// stessi posti di Controfuga
  schemi:{ secondi:20, palla:[4,6,5], difesa:[2,2,1,2,1], anticipo:6 },      // la palla parte dalla 2, dalla 3 o dalla 4; difesa 2 = pressing, 1 = zona
  centro:{ secondi:20, palla:[4,5,6], difesa:[2,2,1] },
  emme:{ secondi:20, palla:[6,4,5], vicino:5 },      // v1.83: la palla parte dal 3, dal 2 o dal 4; «vicino» = metri dalla porta in cui il gol vale 2
  // chi porta palla comincia a metà vasca; due difensori inseguono da circa 4 m e chiudono se si perde tempo (v1.76: gli altri non sono in acqua)
  controfuga:{ secondi:12, due:{ att:[[13,-2.6],[12,3.4]], dif:[[6.6,.6]] }, tre:{ att:[[13.2,0],[11.6,-5],[11.6,5]], dif:[[6.8,-1.7],[6.8,1.7]] },
    insegue:[[18.6,3.2],[18.6,-3.2]] },
  ultimo:{ secondi:20, punteggio:[9,10] },
};
