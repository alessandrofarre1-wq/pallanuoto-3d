// LA CATENA COPIATA DAL VIDEO (v1.90). Ale: «il movimento del corpo del gioco deve essere identico a quello del video» e «devi legare questo
// movimento con gli altri che sono raccolti nel video … legandoli tra loro avrai dei movimenti fluidi e naturali». Dal primo video, sempre lo
// stesso giocatore letto fotogramma per fotogramma (dati/palla-video.js):
//   aspetta → prende → tiene (fronte da libero, protetta con un avversario vicino) → passa → aspetta
// - aspetta: seduto nell'acqua, mani avanti che remano, gambe a bicicletta;
// - prende: la mano esce verso la palla, la tocca alta davanti alla testa e torna indietro con lei mentre il petto gira;
// - tiene: mano sotto la palla con le dita all'indietro, polso che si piega solo all'indietro, mano libera distesa sull'acqua;
// - avanza (v1.92, quarto video): chi va verso la porta con la palla in mano. Una forbice di gambe ogni mezzo secondo, la mano libera che tira
//   l'acqua davanti e la palla che va e viene insieme alla spinta. Si mescola con la palla tenuta secondo quanto va avanti;
// - passa: sale con le gambe, lascia la palla sopra la testa, la mano accompagna, si piega in giù e rientra in acqua;
// - marca (v1.94, quinto video, un altro giocatore): chi difende dritto, le due mani avanti sull'avversario e il corpo girato verso di lui. Una
//   gamba si stende verso il fondo mentre l'altra si raccoglie dietro. Il braccio alzato a murare o verso la palla resta quello del gioco;
// - raccoglie (v1.95, terzo video, di fronte): la palla che arriva bassa. La spalla va avanti e la mano arriva sopra la palla sull'acqua, le gira
//   sotto, il gomito fa la L e la palla sale sopra la spalla mentre una gamba si raccoglie e l'altra spinge. Poi la tiene;
// - alta (v1.96, quarto video, di lato): la palla che arriva alta dalla parte della mano. Sale con le gambe finché il costume è al pelo dell'acqua, il
//   braccio esce a gomito alto e si allunga, tocca la palla teso, la porta sopra la spalla e il corpo riscende. Da davanti vale prende, ma sale anche lì.
// - pressa (v2.41, primo video della difesa del 28/12): la posizione di base di chi difende sull'uomo. Il corpo è quasi disteso con le anche alte, una mano sta
//   sulla spalla dell'avversario e, quando lui ha la palla, l'altro braccio esce teso dall'acqua a chiudere passaggio e tiro. Se lui carica il tiro le anche
//   scendono e il corpo si raddrizza (marca), poi tornano su.
// Solo disegno: p.J, p.ballW, presa, tempi e lancio non cambiano. La palla disegnata sta sul palmo del modello (pose.js), quindi segue il
// braccio del video. Tiri, finte, nuoto e lotta al centro restano quelli del gioco.
import { GIUNTURE } from './giunture.js';
import * as THREE from 'three';
import dati from './dati/palla-video.js';
import { aMeta, leggiClip, nodiClip } from './clip-video.js';
import { scalaStatura } from '../aspetto.js';
import { limiteBacinoTiro } from './tiro-plask-vista.js';
import { preparaAlza, tempoAlza, applicaAlza, ricordaAlza } from './alza-video.js';

// entra ed esce: secondi per prendere e lasciare la posa del video; gesto: parte del gesto entro cui si scioglie, prima che la palla lasci la
// mano; carica: secondi quando tiene premuto TIRO; gambe: le gambe cambiano con più calma; spinta: ma per spingere in un gesto tornano subito sotto; volo: come
// gesto, per chi non aveva ancora la palla ferma in mano (tiro al volo, passaggio al volo): la mano deve arretrare presto; dritto: assetto oltre il quale nuota (la posa del video è solo in verticale); segue: rapidità
// fra palla libera e protetta; gira: rad/s con cui la figura segue l'avversario; fase: quanto la clip protetta è avanti rispetto a quella di
// fronte, a pari gambe; petto: di quanto il petto è girato dalla parte della palla nelle due clip (rad); corsa: gambe più rapide se si sposta;
// incerto: con l'avversario dalla parte della palla entro 10 gradi non cambia lato; spalle: chi è girato di spalle alla porta (coseno sotto
// questo, per esempio il centroboa) tiene la posa del gioco, perché nel video il giocatore ha la porta davanti.
export const PALLA_VIDEO=Object.freeze({ entra:0.3, esce:0.165, gesto:0.85, carica:0.9, gambe:0.35, spinta:0.22, volo:0.6, dritto:0.4, segue:4, gira:2.5, incerto:2.97, spalle:-0.35, fase:-0.35, petto:{ fronte:0.17, protetta:0.73 }, corsa:0.3, raggio:0.12 });
const {CLIP,campiona,indice}=leggiClip(dati);
export const CLIP_PALLA=Object.freeze(Object.fromEntries(dati.clips.map(c=>[c.nome,c.frames])));
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);},verso=(v,meta,passo)=>v+clamp(meta-v,-passo,passo);
const qPende=new THREE.Quaternion(),avantiPende=new THREE.Vector3(),qa=new THREE.Quaternion(),qg=new THREE.Quaternion(),qp=new THREE.Quaternion(),qt=new THREE.Quaternion(),qf=new THREE.Quaternion(),qd=new THREE.Quaternion(),qb=new THREE.Quaternion(),qr=new THREE.Quaternion(),spostamento=new THREE.Vector3(),BRACCIO=/^(upperarm|lowerarm|hand)_/;
const a=new THREE.Vector3(),b=new THREE.Vector3(),SU=new THREE.Vector3(0,1,0),TESTA=indice('head'),COLLO=indice('neck_01');
const giroMarca=v=>{const M=MARCA_VIDEO,[da,a]=M.dietro;return clamp(v,-M.gira,M.gira)*(1-ease((Math.abs(v)-da)/(a-da)));};
const visuali={hip:'bacino',head:'testa',sR:'bracD',sL:'bracS',eR:'avamD',eL:'avamS',hR:'manoD',hL:'manoS',kR:'gambaD',kL:'gambaS',fR:'piedeD',fL:'piedeS'};

// Quanto gira il petto (rad, verso la palla) secondo dove sta l'avversario. d: di quanto dovrebbe girare la spalla della palla per finire
// dalla parte opposta a lui (0 = è dal lato libero, 90 gradi = è davanti, negativo = è dietro). Davanti come nel video.
// prima: il giro già disegnato. Con l'avversario proprio dalla parte della palla girare di qua o di là è uguale: per pochi gradi si resta dove si è.
export function giroProtezione(d,massimo,prima=0){
  if(Math.abs(d)>PALLA_VIDEO.incerto&&prima*d<0&&Math.abs(prima)>.1)d=-d;
  return d<0?Math.max(d,-massimo):d<Math.PI/2?d*PALLA_VIDEO.petto.protetta/(Math.PI/2):Math.min(massimo,PALLA_VIDEO.petto.protetta+d-Math.PI/2);
}
// Chi avanza: da: m/s in avanti da cui comincia a cambiare; pieno: quando è tutto quello del video; passo: velocità del pallanuotista nel video;
// segue: rapidità con cui cambia; fase: quanto la clip è avanti rispetto a quella di fronte, a pari gambe; ritmo: quanto può andare più piano o più svelto.
// v2.07 (Ale, video del 26/12: «fintano a metà campo senza motivo», «finta portando la palla davanti alla testa ma non ha alcun senso»):
// la palla che va e viene di chi avanza si legge come una finta (34 cm ogni mezzo secondo, 184 volte a partita contro 41 finte vere, 94
// volte lontano dalla porta o con un avversario a un braccio). Il braccio della palla fa quel movimento solo dove una finta ha un motivo
// («pompa», da pose.js con la regola del gioco, finta-motivo.js); altrove resta quello della palla tenuta o protetta, mentre gambe, busto
// e mano libera avanzano come nel video.
export const AVANZA_VIDEO=Object.freeze({ da:0.25, pieno:0.45, passo:0.54, segue:3.2, fase:0.37, ritmo:[0.8,1.15] });
// prende: secondi prima del tocco in cui comincia (con un volo più corto parte da più avanti), quanto si gira verso la palla (rad) e di quanto
// la mano può lasciare la posa del video per andarle incontro (m); entra e dritto: chi arriva a nuoto comincia già mentre si alza, così la mano
// ha il tempo di salire dall'acqua alla palla. passa: quanto la figura gira verso il compagno (rad), quanto del resto lo fa il
// braccio, rad/s. svelta (v2.05): con un passaggio corto la posa entra nel tempo che manca all'arrivo, ma non in meno di così (s); stringe: secondi in cui chi smette di prenderla in alto mentre si alza ridà le gambe al movimento con cui si alza. mescola: secondi per passare da un movimento all'altro. ritmo: secondi di video per secondo di gioco.
export const CATENA_VIDEO=Object.freeze({ tocco:11, lascia:8.5, ritmo:1.1,
  prende:{ prima:0.42, entra:0.26, svelta:0.1, stringe:0.25, dritto:0.7, breve:0.2, nuota:0.95, gira:1.5, velocita:4, mano:0.34, vicino:0.16, dopo:5 }, passa:{ gira:1.15, braccio:0.6, velocita:5, avvio:0.2, pieno:0.4 },
  mescola:{ aspetta:0.28, prende:0.14, alta:0.16, raccoglie:0.16, tiene:0.24, passa:0.16, marca:0.3, duemani:0.3, salta:0.2 } });
// Chi difende: vicino: metri entro cui mette le mani sull'avversario e oltre cui le toglie; arretra: m/s all'indietro entro cui marca ancora, più svelto va sul dorso; gira e velocita: quanto si volta verso di lui (rad, rad/s); dietro: se è
// alle sue spalle (rad) non si volta: il corpo resta verso la palla;
// alzato: di quanto la mano del gioco sta sopra la spalla (da metà a niente del video, unità del corpo); mani: secondi per cambiare un braccio;
// tocca: metri fra la mano e il corpo dell'avversario entro cui ci arriva tutta e oltre cui lascia stare; corpo: quanto sta il polso dal centro del busto di lui (m); arriva: prontezza della molla che ce la porta (1/s; fino alla v1.99 una velocità fissa di 2,2 m/s);
// centro (v2.65): m/s entro cui chi marca il centroboa resta in questa posa anche se nuota, e oltre cui la lascia;
// sale: da quanto sopra il petto il corpo che salta a murare si alza anche nella posa del video.
// gomito (v2.00): rad/s con cui il gomito del braccio che marca può girare attorno alla linea spalla-mano (vedi portaPolso).
// v2.05: «tocca» da 0,36-0,6 a 0,5-0,75 m. Con l'avversario davanti a meno di un metro le mani gli arrivavano addosso una volta su tre o su quattro (36% nella
// partita di prova della v2.03, 24% in quella della v2.05, che dopo lo scatto d'inizio va in un altro modo): adesso arrivano anche da un po' più lontano.
export const MARCA_VIDEO=Object.freeze({ vicino:[1.5,1.9], arretra:1, gira:1.1, velocita:6, dietro:[1.6,2.3], alzato:[-0.10,0.08], mani:0.18, tocca:[0.5,0.75], corpo:0.27, arriva:16, sale:0.02, gomito:9, centro:[1.2,1.5] });
// CHI DIFENDE DISTESO (v2.41), secondi se non detto. scende: per distendersi (le anche risalgono con gli addominali, piano); sale: per raddrizzarsi quando
// l'avversario carica o tira; lascia: per raddrizzarsi negli altri casi; attesa: da quanto l'avversario deve avere la palla perché il braccio esca (un passaggio
// di prima non lo fa alzare e abbassare); alza, resta, abbassa: per alzare il braccio, quanto resta alto dopo che la palla se n'è andata, per riabbassarlo;
// fase: di quanto il giro di gambe è avanti rispetto a quello di chi sta dritto, dallo stesso lato e a specchio; cambia: da quanto il braccio giusto deve essere
// l'altro prima di cambiarlo (come passa dall'altra parte: LINEA_VIDEO); velocita e gira: rad/s con cui un corpo disteso si volta e di quanto può restare girato
// rispetto al gioco (rad), da fermo e quando è già a nuoto; nuota: assetto oltre cui nuota (chi è disteso si sposta così com'è finché non parte davvero); esce: per lasciare la posa;
// sfuma (v2.72): per lasciarla quando chi marcava il centroboa smette mentre nuota; piede (v2.72): quota più alta di un piede disteso (m dal pelo dell'acqua); sporge:
// quanto le spalle stanno indietro (avversario troppo vicino) o avanti perché la mano arrivi (m); svelto: prontezza (1/s); braccio: quanto arriva lontano la
// mano dalle spalle (m); spalla: quanto sta il polso dalla spalla dell'avversario (m);
// palmo: quanto il suo braccio sta da quelli dell'avversario, che remano davanti (m), e basso: quanto può salire la mano per farlo (m sull'acqua);
// spinto: di quanto finisce indietro quando l'altro si spinge via di fianco (m), scivola: con che prontezza (1/s), molla: in quanto toglie le mani (s);
// collo: quanto si raddrizza il collo di chi è disteso (0-1), così la testa resta fuori dall'acqua anche con il braccio alto o su un fianco; solleva: quanto salgono le spalle con il braccio tutto alto (m; con un braccio su il
// punto fra le spalle sale rispetto al petto, e tenendolo fermo scendeva tutto il resto) e di quanto si alza il busto (rad), così gambe e piedi restano alla loro quota;
// piuSu (v2.63): metri in più per chi è disteso, qualunque sia il braccio alto: con le spalle più larghe la testa stava un centimetro più bassa;
// dorso: secondi per distendersi in avanti quando si parte dal dorso (il busto gira di quasi 80 gradi).
export const PRESSA_VIDEO=Object.freeze({ scende:0.55, sale:0.28, lascia:0.6, attesa:0.3, alza:0.32, resta:0.25, abbassa:0.4, fase:[0.37,0.92], cambia:0.4, velocita:3.2, gira:[1.9,1], nuota:0.8, esce:0.32, sfuma:0.3, piede:-0.12, sporge:[-0.25,0.3], svelto:5, palmo:0.2, basso:0.12, spinto:-0.56, scivola:12, molla:0.08, braccio:0.6, spalla:0.17, dorso:0.45, collo:0.85, solleva:[0.025,0.08], piuSu:0.012 });
// L'AFFONDO SULLA PALLA (v2.42, terzo video della difesa): chi è disteso e prova a rubarla raccoglie le ginocchia, sale con una gambata a rana e il braccio teso alla palla,
// ricade in avanti, si raccoglie e torna disteso. entra: secondi per entrare nel movimento; ritmo: quante volte più svelto del video fino a «cade» e poi
// (nel video dura 2,7 s); riparte: un'altra prova conta solo da questo fotogramma in poi, prima sta ancora ricadendo; fine, esce: a che fotogramma finisce e in quanti si
// scioglie nella posa distesa; tende: fotogrammi in cui la mano va alla palla (comincia, ci arriva, la lascia, ha finito); mano: di quanto può lasciare il video per
// arrivarci (m); palla: quanto resta dal centro della palla (m); segue: prontezza della mano (1/s); va: fotogrammi in cui il corpo va avanti e torna; braccio,
// sporge, svelto: come in PRESSA_VIDEO mentre va avanti; fase: il giro di gambe della posa distesa da cui riprende; schizzo: fotogramma in cui ricade
// sull'acqua; appoggio: di quanto la mano sull'avversario sta sotto la sua spalla mentre il corpo sale (m): più su gli finiva sul viso; testa: quanto il braccio
// resta lontano dal centro della sua testa (m).
export const AFFONDO_VIDEO=Object.freeze({ entra:0.12, ritmo:[1.5,2.3], cade:18, riparte:42, fine:62, esce:14, tende:[3,11,18,25], mano:0.4, palla:0.2, segue:22, va:[4,14,26,50], braccio:0.36, sporge:0.6, svelto:11, fase:0.58, schizzo:19, appoggio:0.1, testa:0.24 });
// IL DISTURBO (v2.58, Ale 29/12: «il comando CONTRASTA fa alzare solo il braccio»): ai primi due tocchi il corpo resta disteso com'è; il braccio fuori dall'acqua si alza, scende teso verso
// la palla e torna. Tempi in secondi dal tocco: entra: quando il braccio è alzato; scende: da quando a quando va verso la palla; esce: da quando a quando torna alla posa distesa. Un altro
// tocco lo fa ripartire da dov'è. su e basso: quanto è alto il braccio (rad sull'orizzonte) quando si alza e, fra il minimo e il massimo, quando va verso la palla; teso: quota della lunghezza
// del braccio; mano: di quanto può lasciare la posa distesa (m); segue: prontezza della mano (1/s). dentro: quanto il braccio può andare verso l'altra spalla
// (seno dell'angolo dalla direzione in cui guarda), faccia: quanto resta lontano dal centro della propria testa (m): con la palla dal lato opposto gli passava davanti al viso.
// v2.59: lato: rad oltre cui la palla è davvero da una parte; se il braccio alto era l'altro, al tocco si scambiano in «scambia» secondi e resta su quello finché marca chi ha la palla.
export const DISTURBO_VIDEO=Object.freeze({ entra:0.12, scende:[0.15,0.28], esce:[0.32,0.62], su:1.4, basso:[0.35,0.7], teso:0.98, mano:0.6, segue:26, dentro:0.12, faccia:0.27, lato:0.12, scambia:0.48 });
const avanti=new THREE.Vector3(),dentro=new THREE.Vector3();
// (nel sistema del corpo x è avanti e z è a destra) La direzione dalla spalla alla palla, girata quanto basta perché il braccio resti dal suo lato
function dalSuoLato(R,sf,verso,quanto){
  verso.y=0;const n=verso.length()||1;avanti.set(1,0,0).applyQuaternion(R.g.quaternion);avanti.y=0;avanti.normalize();const m=sf==='S'?-1:1;dentro.set(avanti.z*m,0,-avanti.x*m);
  const k=verso.dot(dentro)/n;if(k>quanto)verso.copy(avanti).multiplyScalar(Math.sqrt(1-quanto*quanto)).addScaledVector(dentro,quanto).multiplyScalar(n);return verso;
}
// IL RITORNO A DORSO (v2.43, settimo video della difesa; dalla v2.46 solo per chi marca il centroboa in pressing ed è rimasto dietro di lui, s.torna): se l'avversario la protegge con le spalle, o la mano non ci arriva, chi difende torna indietro con una
// bracciata a dorso, raccoglie le ginocchia e si gira tutto fino a ritrovarselo davanti. da: fotogramma dell'affondo in cui si decide; oltre: a quanti metri dalla
// palla deve restare la mano perché torni (più vicino si raccoglie e resta lì, v2.42); entra: secondi per passarci dall'affondo; ritmo: quante volte più svelto del video (Ale: «dovrebbe essere più veloce») mentre il braccio passa sopra l'acqua e poi, parte: fra quali fotogrammi accelera; fretta: quanto accelera ancora se nel gioco sta già ripartendo a nuoto; girato: fino a che
// fotogramma è di spalle o di fianco: il gioco non lo interrompe; fine, esce: come in AFFONDO_VIDEO; indietro: quanto si allontana (m) e in che fotogrammi va e torna;
// svelto: prontezza (1/s); capo: di quanti gradi è girata la testa a ogni fotogramma: resta indietro all'inizio e arriva prima delle spalle; riparte: da qui conta
// un'altra prova; schizzo: fotogramma in cui il braccio batte sull'acqua.
export const RITORNO_VIDEO=Object.freeze({ da:20, oltre:0.75, entra:0.26, ritmo:[1.1,2.2], parte:[9,19], fretta:0.25, girato:40, fine:54, esce:12, indietro:[-0.3,2,14,34,52], svelto:6, riparte:46, schizzo:6, fase:0.42,
  capo:Object.freeze([[0,0],[8,8],[12,28],[15,48],[18,76],[21,110],[24,150],[27,195],[30,240],[33,282],[36,318],[39,345],[43,360]].map(Object.freeze)) });
// LE DUE MANI FUORI DALL'ACQUA (v2.43, quarto video della difesa): chi si avvicina a chi ha la palla lo fa con la gambata a rana e le mani in vista, un braccio avanti e
// l'altro alto: così non è fallo. da, a: metri dall'avversario entro cui comincia e oltre cui smette; attesa: da quanti secondi gli va incontro; vicino: più vicino di così lo prende la posa distesa; verso: m/s con cui
// gli va incontro per cominciare e per continuare; davanti: rad entro cui lo ha davanti; fermo: m/s oltre cui l'avversario sta nuotando via; nuota: assetto sotto cui
// può distendersi su di lui; strada: metri di una gambata; ritmo: quante volte il video, almeno e al massimo; esce: secondi in cui la posa torna a seguire il nuoto del gioco.
export const DUEMANI_VIDEO=Object.freeze({ da:[1.9,3], a:3.4, attesa:0.1, vicino:1.45, verso:[0.8,0.35], davanti:0.7, fermo:1, nuota:0.6, strada:1.1, ritmo:[0.7,1.6], entra:0.26, esce:0.4 });
// SI SPOSTA DA DISTESO (v2.45, secondo video della difesa): chi difende va avanti, indietro e di lato restando nella posizione di base, con le anche alte. Di lato la coscia
// dalla parte in cui va è più aperta e più alta dell'altra (clip sposta). da, pieno: m/s da cui si vede e con cui è tutto così; entra: secondi per
// arrivarci e per cambiare verso; nuota: fra quale e quale assetto la lascia perché sta ripartendo a nuoto; fase: di quanto quel giro di gambe è avanti rispetto a quello di chi sta fermo; busto: di quanto si distende andando di lato, avanti e
// indietro (rad): nel video è a 45 gradi da fermo, 30 in avanti, meno di 20 indietro; cosce: di quanta parte
// dell'angolo che manca scendono verso il fondo: le anche salgono, le gambe restano sotto di lui (di lato no: sono quelle del video); bacino: quanto il bacino va con le
// gambe del video quando va di lato; su: di quanto salgono le spalle (m per rad), se no la
// testa scenderebbe verso l'acqua.
export const SPOSTA_VIDEO=Object.freeze({ da:0.1, pieno:0.5, entra:0.22, nuota:Object.freeze([0.2,0.4]), fase:0.69, busto:Object.freeze({ lato:0.2, avanti:0.22, dietro:0.42 }), cosce:0.4, bacino:0.6, su:0.05 });
// LA LINEA DEL PASSAGGIO (v2.44, sesto video della difesa): il suo uomo non ha la palla ma è a un passaggio. Una mano resta sulla sua spalla, l'altro braccio sale dalla parte
// della palla e il corpo si gira su un fianco con le anche verso la palla. metri: fra quanti metri dal suo uomo deve essere la palla; resta: quanto più lontano può andare
// quando il braccio è già alto; lato: rad oltre cui la palla è davvero da una parte; fianco: di quanto si gira sul fianco (rad); verso: di quanto si volta verso la palla
// (rad); entra: secondi per girarsi; passa: secondi per andare dall'altra parte passando con le anche, ginocchia: fotogramma del ritorno a dorso in cui sono raccolte, larghe e
// vicine alla pancia, raccoglie: quanto le raccoglie a metà passaggio; sopra: a che altezza la mano che scende va verso la sua spalla (m), sopra le braccia di lui; segue: 1/s, quanto è pronta a starci; posa: fra quale parte del passaggio e quale si appoggia.
export const LINEA_VIDEO=Object.freeze({ metri:[1.5,7], resta:1, lato:0.25, fianco:0.3, verso:0.05, entra:0.4, passa:0.55, ginocchia:12, raccoglie:1, sopra:0.08, segue:40, posa:[0.2,0.6] });
// IL SALTO IN AVANTI (v2.44, quinto video della difesa): la palla passa a portata di chi difende dritto o disteso e lui esce in avanti verso il punto dove passa, con una gambata
// a rana e un braccio alto. raggio: metri fra lui e quel punto; tempo: secondi che mancano alla palla per arrivarci (meno: è tardi, di più: aspetta); quota: altezza della palla
// lì (m); davanti: rad entro cui ce l'ha davanti; dritto: assetto oltre cui sta nuotando; picco: fotogramma in cui è tutto disteso, quando la palla arriva; ritmo: quante volte
// più svelto del video, almeno e al massimo, per esserci in tempo; cade: e poi mentre ricade; fine: fotogramma in cui torna alla posa di prima; mano: a che altezza arriva la mano
// nel video (m), sale: quanto può salire di più se la palla è più alta (m), svelto: a che velocità (m/s); arriva: metri dalle spalle a cui arriva la mano; avanti: di quanto al
// massimo va avanti (m), prontezza: 1/s; va: fotogrammi in cui va avanti e poi torna; spazio: metri che lascia fra sé e chi ha davanti, libera: metri liberi che servono oltre la palla; tende: fotogrammi in cui la mano va
// alla palla (comincia, ci arriva, la lascia, ha finito), presa: di quanto può lasciare il video per arrivarci (m); velocita e gira: come si volta (rad/s, rad); schizzo:
// fotogramma in cui ricade sull'acqua; mani: secondi per lasciare l'avversario; tiene: chi ha già il braccio alto non lo abbassa per rialzarlo, prende quello del salto fra questi fotogrammi.
export const SALTA_VIDEO=Object.freeze({ raggio:[0.25,1.8], tempo:[0.2,0.42], quota:[0.25,1.8], davanti:1.35, dritto:0.35, picco:10.5, ritmo:[1,2.2], cade:1.5, fine:17.5, mano:0.62, sale:0.22, svelto:1.8,
  arriva:0.5, avanti:0.6, prontezza:12, va:[1,8,12,18], spazio:0.75, libera:0.3, tende:[4,9,11,14], presa:0.3, velocita:7, gira:1.35, schizzo:15.5, mani:0.12, tiene:[7,10] });
// Raccoglie la palla dall'acqua: tocco: fotogramma in cui la mano è sulla palla; prima: secondi prima che arrivi in cui allunga il braccio; calmo:
// m/s oltre cui non la alza (sta ripartendo a nuoto: la palla resta davanti alla testa); braccio: da che parte sta la mano nel video (rad, dalla sua
// parte); gira e velocita: quanto porta avanti la spalla per arrivarci (rad, rad/s); mano: di quanto la mano può lasciare il video per arrivare sulla palla (m);
// girato e frena: oltre quanto è girato (rad) la palla sale più piano; riparte: assetto oltre cui sta ripartendo a nuoto.
export const RACCOGLIE_VIDEO=Object.freeze({ tocco:2.5, prima:0.36, calmo:0.75, braccio:0.85, gira:1.5, velocita:5, mano:0.4, vicino:0.16, dopo:4, girato:0.35, frena:0.9, riparte:0.05 });
// Prende la palla in alto: tocco: fotogramma in cui la mano la tocca; prima: secondi prima che arrivi in cui comincia; lato: da quanto di fianco, dalla
// parte della mano, vale questo movimento e non prende (rad), incerto: margine per non cambiare idea, deciso: secondi prima dell'arrivo in cui non
// la cambia più; braccio: da che parte sta la mano nel video (rad); arto: quanto del resto lo fa il braccio, il resto il corpo (rad), gira e velocita
// come prende; mano: a che altezza arriva il palmo nel video (unità del corpo), sale: di quanto il corpo può stare più su o più giù perché ci arrivi,
// svelto: con che velocità (al secondo).
export const ALTA_VIDEO=Object.freeze({ tocco:14, prima:0.52, lato:0.8, incerto:0.25, deciso:0.3, braccio:2.37, arto:0.5, gira:1.5, velocita:4, vicino:0.16, dopo:5, mano:0.34, palmo:{ alta:0.88, prende:0.64 }, sale:{ alta:[-0.2,0.05], prende:[0,0.2] }, svelto:1.3 });
const PRESE={prende:1,alta:1,raccoglie:1};
export function preparaPallaVideo(R,C){
  const nodi=nodiClip(dati,R,C);
  for(const nodo of nodi)if(/^hand_/.test(nodo.nome)){const l=nodo.nome.at(-1);nodo.avam=indice('lowerarm_'+l);nodo.lato=l==='l'?0:1;}
  const q=()=>nodi.map(()=>new THREE.Quaternion());
  return {alza:preparaAlza(nodi),nodi,pose:q(),altra:q(),terza:q(),disteso:0,alto:0,suo:0,via:9,lato:1,latoDa:0,avantiPressa:0,affondo:-1,affondoPeso:0,affondoDi:0,disturbo:-1,disturboDi:0,perPalla:0,toccoDi:0,ritorno:-1,arrivata:9,anuoto:0,linea:0,passaLato:false,salto:null,saltaAlto:false,incontroDa:0,affondoMano:new THREE.Vector3(),da:q(),gioco:q(),fisse:q(),viva:1,mondo:q(),strada:nodi.map(()=>new THREE.Quaternion(0,0,0,0)),orma:new Float32Array(6),orma2:new Float32Array(6),orma3:new Float32Array(6),vaLato:0,vaAvanti:0,daOrma:new Float32Array(6),
    chi:null,scheda:null,stato:null,f:0,mix:1,psi:0,resto:0,peso:0,gambe:0,anche:0,protetta:0,avanti:0,pompa:1,fase:0,mani:[1,1],tocca:[new THREE.Vector3(),new THREE.Vector3()],toccaV:[new THREE.Vector3(),new THREE.Vector3()],gomiti:[{asse:new THREE.Vector3(),vivo:false},{asse:new THREE.Vector3(),vivo:false}],su:0,sale:0,quota:0,rema:0,collo:0};
}
// Mescola due pose. La mano si mescola rispetto al suo avambraccio: ognuno per la sua strada, a metà il polso si piegava fino a 140 gradi.
const mani=[new THREE.Quaternion(),new THREE.Quaternion()];
export function mescola(s,altra,k){
  for(const nodo of s.nodi)if(nodo.avam>=0)mani[nodo.lato].copy(s.pose[nodo.avam]).invert().multiply(s.pose[nodo.index]).slerp(qd.copy(altra[nodo.avam]).invert().multiply(altra[nodo.index]),k);
  for(const nodo of s.nodi)if(!(nodo.avam>=0))s.pose[nodo.index].slerp(altra[nodo.index],k);
  for(const nodo of s.nodi)if(nodo.avam>=0)s.pose[nodo.index].copy(s.pose[nodo.avam]).multiply(mani[nodo.lato]);
}
// v2.07: nella posa «altra» il braccio della palla (clavicola, braccio, avambraccio e mano dalla parte «buona») torna per «k» quello della posa
// corrente; la mano rispetto al suo avambraccio, come in mescola.
const BRACCIO_PALLA=/^(clavicle|upperarm|lowerarm|hand)_/;
export function tieniBraccio(s,altra,buona,k,fonte=s.pose){      // fonte: da dove viene il braccio (di solito la posa corrente)
  for(const nodo of s.nodi)if(nodo.avam>=0&&nodo.nome.endsWith(buona))mani[nodo.lato].copy(altra[nodo.avam]).invert().multiply(altra[nodo.index]).slerp(qd.copy(fonte[nodo.avam]).invert().multiply(fonte[nodo.index]),k);
  for(const nodo of s.nodi)if(!(nodo.avam>=0)&&nodo.nome.endsWith(buona)&&BRACCIO_PALLA.test(nodo.nome))altra[nodo.index].slerp(fonte[nodo.index],k);
  for(const nodo of s.nodi)if(nodo.avam>=0&&nodo.nome.endsWith(buona))altra[nodo.index].copy(altra[nodo.avam]).multiply(mani[nodo.lato]);
}
// CHI DIFENDE DISTESO (v2.41): sopra alla posa di chi sta dritto, a pari gambe, quella del corpo disteso. s.lato: da che parte è il braccio alto (1 sinistro, -1 destro).
// Finché il braccio è giù sta avanti come l'altro (lo stesso braccio del video, a specchio)
const AVANTI=new THREE.Vector3(1,0,0);
// v2.48 le gambe di chi finta spostandosi (gambeVerso): da, pieno: m/s fra cui entrano (chi finta va a 0,2-0,3); entra: in quanti secondi; appoggio, lavora: quanto la
// gamba dietro è distesa e di quanto continua a lavorare; indietro: di quanto va indietro dalla verticale (rad); largo: e di fianco; fianco: di quanto le gambe vanno
// dalla parte del braccio che tira (rad); fase: quando la gamba dietro è più distesa; forbice: quanta sforbiciata andando avanti
export const FINTA_GAMBE=Object.freeze({ da:0.06, pieno:0.2, entra:0.3, appoggio:0.68, lavora:0.22, indietro:0.55, largo:0.12, fianco:0.2, fase:0, forbice:0.6 });
const fasePressa=(s,specchio)=>PRESSA_VIDEO.fase[(s.lato<0)!==specchio?1:0];
// il busto della posa «altra» si alza (rad, meno di zero si distende); braccia e gambe restano girate com'erano
const DESTRA=new THREE.Vector3(0,0,1),TRONCO=/^(pelvis|spine_|clavicle_)/;
function inclinaBusto(s,quanto){if(quanto){qf.setFromAxisAngle(DESTRA,quanto);for(const nodo of s.nodi)if(TRONCO.test(nodo.nome))s.altra[nodo.index].premultiply(qf);}}
// v2.45: da che parte sta andando rispetto alla figura che si vede: s.vaLato (1 tutto verso la sua destra) e s.vaAvanti (-1 tutto indietro)
function versoDove(R,s,p,dt,Z=SPOSTA_VIDEO){
  R.g.getWorldQuaternion(qf);u1.set(p.vx||0,0,p.vz||0).applyQuaternion(qf.invert());
  const c=Math.cos(s.psi),n=Math.sin(s.psi),v=Math.hypot(u1.x,u1.z),k=ease(clamp((v-Z.da)/(Z.pieno-Z.da)))*(1-ease(((p.oriz||0)-SPOSTA_VIDEO.nuota[0])/(SPOSTA_VIDEO.nuota[1]-SPOSTA_VIDEO.nuota[0])))/(v||1);
  s.vaLato=verso(s.vaLato,(u1.z*c-u1.x*n)*k,dt/Z.entra);s.vaAvanti=verso(s.vaAvanti,(u1.x*c+u1.z*n)*k,dt/Z.entra);
}
// la gamba di quel lato scende verso il fondo per la parte k dell'angolo che le manca: gira tutta intera, il ginocchio resta piegato com'era
const GIU=new THREE.Vector3(0,-1,0);
function scendeGamba(s,lato,k){
  const coscia=s.nodi.find(n=>n.nome==='thigh'+lato);if(!(k>0)||!coscia)return;
  u1.copy(GIU).applyQuaternion(s.altra[coscia.index]);const angolo=Math.acos(clamp(u1.dot(GIU),-1,1));u1.cross(GIU);if(u1.lengthSq()<1e-6)return;
  qd.setFromAxisAngle(u1.normalize(),angolo*k);for(const nodo of s.nodi)if(nodo.gamba&&nodo.nome.endsWith(lato))s.altra[nodo.index].premultiply(qd);
}
// v2.48, video delle finte spostandosi nelle quattro direzioni: chi finta andando indietro tiene la gamba dietro (quella dalla parte del braccio che tira)
// lunga, in basso e indietro, e ci si appoggia; quella davanti lavora con il ginocchio alto. Andando dalla parte del braccio che tira le due gambe vanno un po'
// da quella parte. Avanti c'è già la sforbiciata (AVANZA_VIDEO), qui piena anche alla velocità di chi finta
const LUNGA=new THREE.Vector3();
function gambeVerso(s,lato){
  const Z=FINTA_GAMBE,di=ease(Math.max(0,-s.vaAvanti)),fuori=ease(Math.max(0,s.vaLato*lato)),dietro=lato>0?'_r':'_l';
  if(di>0){
    const k=di*(Z.appoggio+Z.lavora*Math.cos(2*Math.PI*(s.fase+Z.fase)));LUNGA.set(-Math.sin(Z.indietro),-Math.cos(Z.indietro),lato*Z.largo).normalize();
    for(const [osso,resto] of [['thigh',['calf','foot','ball']],['calf',['foot','ball']]]){
      const n=s.nodi.find(x=>x.nome===osso+dietro);if(!n)continue;
      u1.copy(GIU).applyQuaternion(s.pose[n.index]);const angolo=u1.angleTo(LUNGA);u2.crossVectors(u1,LUNGA);if(u2.lengthSq()<1e-6)continue;
      qd.setFromAxisAngle(u2.normalize(),angolo*k);for(const x of s.nodi)if(x===n||x.gamba&&resto.some(r=>x.nome===r+dietro))s.pose[x.index].premultiply(qd);
    }
  }
  if(fuori>0){qd.setFromAxisAngle(AVANTI,-lato*Z.fianco*fuori);for(const n of s.nodi)if(n.gamba)s.pose[n.index].premultiply(qd);}
}
function sposta(s,giro){
  const Z=SPOSTA_VIDEO,w=ease(Math.abs(s.vaLato)),av=Math.max(0,s.vaAvanti),di=Math.max(0,-s.vaAvanti),B=Z.busto;if(!(w+av+di>0))return;
  const giu=B.lato*w+B.avanti*av+B.dietro*di;inclinaBusto(s,-giu);s.orma2[1]+=Z.su*giu;
  if(w>0)campiona('sposta',(giro+Z.fase)*CLIP.sposta.frames,s.terza,s.orma3,s.vaLato<0,true);
  if(w>0)for(const nodo of s.nodi)if(nodo.gamba||nodo.nome==='pelvis')s.altra[nodo.index].slerp(s.terza[nodo.index],nodo.gamba?w:w*Z.bacino);
  for(const l of ['_l','_r'])scendeGamba(s,l,Z.cosce*Math.max(av,di)*(1-w));
}
function distendi(s,k,specchio){
  const f=(s.fase+fasePressa(s,specchio))*CLIP.pressa.frames,su=ease(s.alto);
  if(su<1)campiona('pressa',f,s.terza,s.orma2,s.lato>0,true);
  campiona('pressa',f,s.altra,s.orma2,s.lato<0,true);
  if(su<1)tieniBraccio(s,s.altra,s.lato>0?'_l':'_r',1-su,s.terza);
  // v2.44: con le anche verso la palla: tutto il corpo gira su un fianco, la spalla del braccio alto più su
  if(s.linea>0){qf.setFromAxisAngle(AVANTI,LINEA_VIDEO.fianco*s.lato*ease(s.linea));const giu=s.lato>0?'_r':'_l';for(const nodo of s.nodi)if(!(nodo.nome.endsWith(giu)&&BRACCIO.test(nodo.nome)))s.altra[nodo.index].premultiply(qf);}      // il braccio che tiene l'avversario resta dov'è
  s.orma2[1]+=PRESSA_VIDEO.piuSu+PRESSA_VIDEO.solleva[0]*su;inclinaBusto(s,PRESSA_VIDEO.solleva[1]*su);sposta(s,s.fase+fasePressa(s,specchio));
  mescola(s,s.altra,k);for(let i=0;i<6;i++)s.orma[i]+=(s.orma2[i]-s.orma[i])*k;
}
// Un corpo disteso non si volta di colpo quando il gioco gira il giocatore: i piedi stanno a un metro dalle spalle. La figura resta girata com'era e poi va verso l'avversario
// a PRESSA_VIDEO.velocita (s.psi è l'angolo fra il fronte del gioco e la figura)
const avantiFigura=new THREE.Vector3();
function fermaGiro(R,s,k,assetto){
  R.g.getWorldQuaternion(qf);avantiFigura.set(1,0,0).applyQuaternion(qf);const ora=Math.atan2(-avantiFigura.z,avantiFigura.x),prima=s.fronte;s.fronte=ora;
  const [m0,m1]=PRESSA_VIDEO.gira,max=m0+(m1-m0)*clamp(assetto,0,1);if(prima!==undefined&&k>0)s.psi=clamp(s.psi+Math.atan2(Math.sin(ora-prima),Math.cos(ora-prima))*k,-max,max);
}
// quanto è disteso, da quanto l'avversario ha la palla e da che parte sale il braccio
function posaPressa(s,marca,dt){
  const P=PRESSA_VIDEO;s.disteso=verso(s.disteso,marca.disteso?1:0,dt/(marca.disteso?P.scende:marca.minaccia?P.sale:P.lascia));
  const L=LINEA_VIDEO,esce=marca.suo||marca.linea;s.linea=verso(s.linea,marca.linea&&s.alto>0?1:0,dt/L.entra);
  s.suo=esce?s.suo+dt:0;s.via=esce?0:s.via+dt;const su=s.suo>P.attesa||!!marca.disturbo||s.alto>0&&s.via<P.resta;s.alto=verso(s.alto,su?1:0,dt/(su?P.alza:P.abbassa));
  // v2.59: a ogni tocco decide la palla, senza aspettare; poi quel braccio resta alto finché l'avversario ce l'ha
  const tocco=marca.affondo||marca.disturbo;if(!marca.suo)s.perPalla=0;else if(tocco&&tocco!==s.toccoDi&&s.affondo<0&&marca.tocca)s.perPalla=marca.tocca;s.toccoDi=tocco||s.toccoDi;
  const braccio=s.perPalla||marca.braccio,subito=!!s.perPalla&&!!tocco;
  s.latoDa=braccio&&braccio!==s.lato?s.latoDa+dt:0;
  if(s.latoDa>(subito?0:P.cambia)&&s.mix===1&&s.affondo<0){
    if(s.disteso>0){for(let i=0;i<s.pose.length;i++)s.da[i].copy(s.pose[i]);s.daOrma.set(s.orma);s.mix=0;s.durata=subito?DISTURBO_VIDEO.scambia:L.passa;s.passaLato=true;}
    s.lato=braccio;s.latoDa=0;
  }
}
// v2.44: chi cambia lato passa con le anche: a metà strada le ginocchia sono raccolte, larghe e vicine alla pancia (la posa raccolta di chi torna a dorso, sui due lati insieme)
function raccogliPassando(s){
  const L=LINEA_VIDEO,k=L.raccoglie*Math.sin(Math.PI*s.mix)*ease(s.disteso);if(!(k>0))return;
  campiona('ritorno',L.ginocchia,s.altra,s.orma2,false);campiona('ritorno',L.ginocchia,s.terza,s.orma2,true);
  const bacino=s.nodi.find(n=>n.nome==='pelvis').index;      // le gambe si raccolgono rispetto al bacino com'è adesso
  qf.copy(s.pose[bacino]).multiply(qa.copy(s.altra[bacino]).invert());qd.copy(s.pose[bacino]).multiply(qa.copy(s.terza[bacino]).invert());
  for(const nodo of s.nodi)if(nodo.gamba)s.pose[nodo.index].slerp(s.altra[nodo.index].premultiply(qf).slerp(s.terza[nodo.index].premultiply(qd),.5),k);
}
// A che punto è l'affondo: comincia quando chi è disteso prova a rubare la palla (marca.affondo cambia a ogni prova) e finisce da solo. s.affondo: fotogramma, -1 se non c'è
const rampa=(f,a,b)=>ease(clamp((f-a)/(b-a)));
function posaAffondo(s,marca,dt,nuota=0){
  const A=AFFONDO_VIDEO,nuova=!!marca?.affondo&&marca.affondo!==s.affondoDi;if(nuova)s.affondoDi=marca.affondo;
  if(nuova&&marca.palla&&s.disteso>.5&&(s.affondo<0||(s.ritorno<0?s.affondo>A.riparte:s.ritorno>RITORNO_VIDEO.riparte))){
    if(s.affondo>=0)daQuiAffondo(s,A.entra);
    s.affondo=0;s.ritorno=-1;s.schizzo=false;s.arrivata=9;s.torna=!!marca.torna;
  }
  if(s.affondo<0)return;
  // v2.43: la palla è protetta o troppo lontana: torna a dorso e si gira
  const Z=RITORNO_VIDEO;
  if(s.torna&&s.ritorno<0&&s.affondo>=Z.da&&s.affondo<A.riparte&&(marca?.spalle||s.arrivata>Z.oltre)){daQuiAffondo(s,Z.entra);s.ritorno=0;s.schizzo=false;s.affondo=A.riparte;}
  if(s.ritorno>=0){
    s.ritorno+=dt*dati.fps*(Z.ritmo[0]+(Z.ritmo[1]-Z.ritmo[0])*rampa(s.ritorno,Z.parte[0],Z.parte[1]))*(1+Z.fretta*clamp(nuota));s.fase=Z.fase;
    if(s.ritorno>=Z.fine){s.affondo=s.ritorno=-1;s.affondoPeso=0;}else s.affondoPeso=1-rampa(s.ritorno,Z.fine-Z.esce,Z.fine);
    return;
  }
  s.affondo+=dt*dati.fps*A.ritmo[s.affondo<A.cade?0:1];s.fase=A.fase;
  if(s.affondo>=A.fine){s.affondo=-1;s.affondoPeso=0;return;}
  s.affondoPeso=Math.min(rampa(s.affondo,0,A.entra*dati.fps*A.ritmo[0]),1-rampa(s.affondo,A.fine-A.esce,A.fine));
}
// il movimento che viene dopo parte dalla figura che si vede: la posa distesa con sopra l'affondo (o il ritorno) a cui era arrivata
function daQuiAffondo(s,durata){
  const orma=s.orma.slice();for(let i=0;i<s.pose.length;i++)s.altra[i].copy(s.pose[i]);affonda(s);
  for(let i=0;i<s.pose.length;i++){s.da[i].copy(s.pose[i]);s.pose[i].copy(s.altra[i]);}
  s.daOrma.set(s.orma);s.orma.set(orma);s.mix=0;s.durata=durata;s.passaLato=false;
}
// sopra alla posa distesa; la mano sull'avversario resta quella
function affonda(s){
  const torna=s.ritorno>=0;campiona(torna?'ritorno':'affondo',torna?s.ritorno:s.affondo,s.terza,s.orma2,s.lato<0);
  const k=s.affondoPeso*ease(s.disteso);if(!torna)tieniBraccio(s,s.terza,s.lato>0?'_r':'_l',1);
  mescola(s,s.terza,k);for(let i=0;i<6;i++)s.orma[i]+=(s.orma2[i]-s.orma[i])*k;
}
// Il giro di gambe riparte dal punto più simile a quello in cui sono: cambiando movimento le gambe non saltano.
function faseVicina(s,nome,specchio){
  let meglio=0,punti=-Infinity;const n=CLIP[nome].frames;
  for(let f=0;f<n;f++){campiona(nome,f,s.altra,s.orma2,specchio,true);let v=0;for(const nodo of s.nodi)if(nodo.gamba)v+=Math.abs(s.altra[nodo.index].dot(s.pose[nodo.index]));if(v>punti){punti=v;meglio=f/n;}}
  return meglio;
}
// v2.43: di quanto è girata la testa mentre torna a dorso (rad, verso la sua sinistra; a specchio dall'altra parte)
function capoRitorno(s){
  const T=RITORNO_VIDEO.capo,f=s.ritorno;if(f<0)return 0;let i=1;while(i<T.length-1&&T[i][0]<f)i++;
  const [f0,a0]=T[i-1],[f1,a1]=T[i];const a=a0+(a1-a0)*clamp((f-f0)/(f1-f0));const giro=(a>180?a-360:a)*Math.PI/180*s.lato-s.psi*rampa(f,2,12)*(1-rampa(f,32,44));      // s.psi: la figura è girata rispetto al gioco, la testa sta sulle spalle
  return Math.atan2(Math.sin(giro),Math.cos(giro));      // oltre mezzo giro è lo stesso angolo dall'altra parte: alla fine torna a zero
}
const direzioneMondo=new THREE.Quaternion(),spalla=new THREE.Vector3(),gomito=new THREE.Vector3(),polso=new THREE.Vector3(),asse=new THREE.Vector3(),nuovoGomito=new THREE.Vector3(),meta=new THREE.Vector3(),u1=new THREE.Vector3(),u2=new THREE.Vector3();
export function giraMondo(osso,rot){osso.getWorldQuaternion(qa).premultiply(rot);osso.parent.getWorldQuaternion(qp).invert();osso.quaternion.copy(qp.multiply(qa)).normalize();osso.updateWorldMatrix(false,true);}
// Porta il polso verso il punto (mondo) piegando gomito e spalla dal loro lato; la mano gira con l'avambraccio, quindi il polso resta quello del video.
// memoria (v2.00): quando il braccio è quasi in linea con il punto, da che parte sta il gomito non è definito e cambiava da un fotogramma all'altro (30 cm in un
// fotogramma). Con la memoria {asse, vivo, rif, passo} il gomito gira attorno alla linea spalla-punto al massimo di «passo» rad per fotogramma rispetto a dov'era
// (ricordato nel sistema di «rif», il giocatore) e, se la parte non è chiara (meno di GOMITO_PORTATO.corto), resta dov'era. Risponde «vero» finché il gomito non
// ha raggiunto la parte che vorrebbe la posa: chi chiama continua a chiamarla, anche senza spostare il polso, finché risponde «falso».
export const GOMITO_PORTATO=Object.freeze({ corto:0.04 });
const primaAsse=new THREE.Vector3(),qm=new THREE.Quaternion();
export function portaPolso(O,s,punto,memoria=null){
  const brac=O['brac'+s],avam=O['avam'+s],mano=O['mano'+s];
  brac.getWorldPosition(spalla);avam.getWorldPosition(gomito);mano.getWorldPosition(polso);
  const l1=gomito.distanceTo(spalla),l2=polso.distanceTo(gomito),ora=polso.distanceTo(spalla);meta.copy(punto).sub(spalla);
  const d=clamp(meta.length(),Math.min(ora,.45*(l1+l2)),Math.max(ora,.985*(l1+l2)));meta.normalize();
  asse.copy(gomito).sub(spalla);asse.addScaledVector(meta,-asse.dot(meta));const chiaro=asse.length();let indietro=false;
  if(chiaro>=1e-4)asse.multiplyScalar(1/chiaro);
  if(memoria?.vivo){
    primaAsse.copy(memoria.asse).applyQuaternion(memoria.rif.getWorldQuaternion(qm));primaAsse.addScaledVector(meta,-primaAsse.dot(meta));
    if(primaAsse.lengthSq()>1e-6){
      primaAsse.normalize();const incerto=chiaro<GOMITO_PORTATO.corto,voluto=incerto?0:Math.atan2(meta.dot(u1.crossVectors(primaAsse,asse)),primaAsse.dot(asse)),giro=clamp(voluto,-memoria.passo,memoria.passo);
      asse.copy(primaAsse).multiplyScalar(Math.cos(giro)).addScaledVector(u1.crossVectors(meta,primaAsse),Math.sin(giro));indietro=incerto||Math.abs(voluto-giro)>1e-3;
    }else if(chiaro<1e-4)return false;
  }else if(chiaro<1e-4)return false;
  if(memoria){memoria.asse.copy(asse).applyQuaternion(memoria.rif.getWorldQuaternion(qm).invert());memoria.vivo=true;}
  const x=(l1*l1-l2*l2+d*d)/(2*d),y=Math.sqrt(Math.max(0,l1*l1-x*x));nuovoGomito.copy(spalla).addScaledVector(meta,x).addScaledVector(asse,y);
  u1.copy(gomito).sub(spalla).normalize();u2.copy(nuovoGomito).sub(spalla).normalize();giraMondo(brac,direzioneMondo.setFromUnitVectors(u1,u2));
  avam.getWorldPosition(gomito);mano.getWorldPosition(polso);u1.copy(polso).sub(gomito).normalize();u2.copy(spalla).addScaledVector(meta,d).sub(gomito).normalize();giraMondo(avam,direzioneMondo.setFromUnitVectors(u1,u2));
  return indietro;
}
export function aggiornaGiunture(R,C,J){
  for(const [key,osso]of Object.entries(visuali)){C.ossa[osso].getWorldPosition(a);R.g.worldToLocal(a);J[key][0]=a.x;J[key][1]=a.y;J[key][2]=a.z;}
  C.schiena.at(-1).getWorldPosition(a);R.g.worldToLocal(a);J.chest[0]=a.x;J.chest[1]=a.y;J.chest[2]=a.z;
}
// La mano resta sulla palla che sta portando (v1.96): punto nel sistema del giocatore, k quanto (0-1).
export function accompagnaPalla(R,T,J,punto,k){
  const C=R.corpo,sf=T.manoS?'S':'D',presa=C?.prese?.[sf];if(!presa)return;R.g.updateWorldMatrix(true,true);
  const braccio=C.ossa['brac'+sf],avam=C.ossa['avam'+sf];qf.copy(braccio.quaternion);qr.copy(avam.quaternion);
  for(let i=0;i<2;i++){      // la seconda volta corregge il polso, che si è girato insieme al braccio
    presa.getWorldPosition(a);C.ossa['mano'+sf].getWorldPosition(b);R.g.localToWorld(spostamento.fromArray(punto)).sub(a);const d=spostamento.length();spostamento.multiplyScalar(Math.max(0,d-PALLA_VIDEO.raggio)/(d||1));
    portaPolso(C.ossa,sf,b.add(spostamento));R.g.updateWorldMatrix(true,true);
  }
  // la lascia girando il braccio, non tirando la mano in linea retta: passerebbe attraverso la spalla
  if(k<1){braccio.quaternion.copy(qf.slerp(braccio.quaternion,k));avam.quaternion.copy(qr.slerp(avam.quaternion,k));R.g.updateWorldMatrix(true,true);}
  aggiornaGiunture(R,C,J);
}
// v2.59: la palla raccolta proprio sotto la testa, o alzata da chi smette di nuotare, saliva attraverso la faccia (il suo centro a 13 cm da quello della testa). Finché è a meno di
// VISO metri la mano che la tiene la porta in fuori, in pianta; se è proprio sotto, avanti e dalla parte della mano. Più la palla è alta o bassa meno serve, quindi il giro
// comincia e finisce da solo. k: 0 durante un gesto e con la palla sull'acqua; quando la mano la sta appena prendendo da sotto cresce mentre la alza
const VISO=0.34,palla1=new THREE.Vector3();
export function attornoTesta(R,T,J,k){
  const C=R.corpo,sf=T.manoS?'S':'D',presa=C?.prese?.[sf],normale=C?.normaliPrese?.[sf],s=C?.pallaVideo;if(!presa||!normale)return;
  if(s?.stato==='raccoglie')k*=clamp((s.f-RACCOGLIE_VIDEO.tocco)/1.5,0,1);
  if(!(k>0))return;R.g.updateWorldMatrix(true,true);
  palla1.copy(normale).applyQuaternion(presa.getWorldQuaternion(qf)).setLength(PALLA_VIDEO.raggio).add(presa.getWorldPosition(a));C.ossa.testa.getWorldPosition(u1);
  const dy=palla1.y-u1.y,serve=Math.sqrt(Math.max(0,VISO*VISO-dy*dy));u2.set(palla1.x-u1.x,0,palla1.z-u1.z);const h=u2.length();if(h>=serve)return;
  avanti.set(1,0,0).applyQuaternion(R.g.getWorldQuaternion(qf));avanti.y=0;avanti.normalize();const m=T.manoS?-1:1,v=1-h/serve;dentro.set(-avanti.z*m,0,avanti.x*m);      // dentro: qui in fuori, dalla parte della mano
  u2.addScaledVector(avanti,.06*v).addScaledVector(dentro,.08*v).setLength(serve);
  C.ossa['mano'+sf].getWorldPosition(b);b.x+=(u1.x+u2.x-palla1.x)*k;b.z+=(u1.z+u2.z-palla1.z)*k;portaPolso(C.ossa,sf,b);R.g.updateWorldMatrix(true,true);aggiornaGiunture(R,C,J);
}
// J: le giunture disegnate (Jv), aggiornate dal modello. L'azione la decide pose.js:
// tiene: ha la palla in mano e non sta facendo un gesto; avanza: m/s con cui va dove guarda (0 se va di lato); protegge: quanto è vicino l'avversario (0-1); giro: di quanto il petto del gioco è
// girato per proteggere (rad, positivo verso la sua destra); gesto: secondi fra l'inizio di un gesto del gioco e il distacco della palla;
// prende: {manca, verso, quota} secondi all'arrivo della palla, da che parte arriva (rad) e a che altezza (unità del corpo); palla: dove la mano la incontra (mondo) o null;
// raccoglie: {manca, verso} come prende, per la palla che arriva bassa sull'acqua (manca 0: l'ha presa adesso);
// passa: {t, lascia, verso} secondi dall'inizio del gesto, quando lascia la palla e da che parte sta il compagno; aspetta: è dritto e non fa altro;
// marca: {verso, corpo, mani, su} da che parte sta l'avversario (rad, 0 se è lontano) e le ossa del suo modello, quanto ogni braccio (destro, sinistro) è libero di fare quello del
// video (0: lo tiene il gioco, alzato a murare) e di quanto il gioco alza il corpo per murare;
// rema: quanto la mano libera sta spingendo l'acqua di lato (0-1, gioco); alza: può alzarsi dal nuoto come nel video.
// GAMBE NELLA CARICA (v2.14). Mentre lavorano solo le gambe il bacino è quello della carica, più alto di quello di chi tiene la palla (fino al pelo
// dell'acqua nel tiro fino al costume): ginocchio e piede non salgono più su di così (m dal pelo dell'acqua), come nelle altre pose del tiro; scioglie: di
// quanto si alza il limite mentre entra e mentre le gambe passano a un altro movimento con la palla (m), così non c'è uno scatto nemmeno lì.
export const GAMBE_CARICA=Object.freeze({ ginocchio:-0.33, piede:-0.53, scioglie:0.5 });
// v2.41: il braccio che chi difende tiene sull'avversario non finisce dentro i suoi, che remano lì davanti: se fra l'avambraccio o la mano e un avambraccio o
// una mano di lui restano meno di PRESSA_VIDEO.palmo metri, la mano si scosta di quanto manca, più che altro in su (gli scivola sopra). Cambia «sposta».
const puntoMio=new THREE.Vector3(),trattoA=new THREE.Vector3(),trattoB=new THREE.Vector3(),scosta=new THREE.Vector3(),LUNGO_BRACCIO=[1.45,1,.6];
function scansaMani(avam,polso,Q,sposta,k){
  const L=PRESSA_VIDEO.palmo;
  for(const l of ['D','S']){
    if(!Q['avam'+l]||!Q['mano'+l])continue;
    for(const f of LUNGO_BRACCIO){      // la mano, il polso, metà avambraccio: quanto più è vicino al gomito, tanto più la mano deve spostarsi
      avam.getWorldPosition(trattoA);puntoMio.subVectors(polso,trattoA).multiplyScalar(f).add(trattoA).addScaledVector(sposta,Math.min(1,f));
      Q['avam'+l].getWorldPosition(trattoA);Q['mano'+l].getWorldPosition(trattoB).sub(trattoA).multiplyScalar(1.5);      // dal gomito alla punta delle dita
      scosta.subVectors(puntoMio,trattoA);scosta.addScaledVector(trattoB,-clamp(scosta.dot(trattoB)/(trattoB.lengthSq()||1),0,1));const d=scosta.length();if(d>=L)continue;
      trattoB.copy(scosta).multiplyScalar(d>1e-3?1/d:0);trattoB.y+=0.4;trattoB.normalize();const m=scosta.dot(trattoB),t=-m+Math.sqrt(Math.max(0,m*m+L*L-d*d));      // fin dove è lontano L
      sposta.addScaledVector(trattoB,t*k/Math.min(1,f));
    }
  }
  sposta.y=Math.min(sposta.y,Math.max(0,PRESSA_VIDEO.basso-polso.y));      // resta sulla spalla, non sale oltre questi metri sull'acqua
}
const g1=new THREE.Vector3(),g2=new THREE.Vector3(),g3=new THREE.Vector3(),qs=new THREE.Quaternion(),qw=new THREE.Quaternion();
// gira l'osso quanto basta perché la sua estremità non stia più su di y: senza cambiare da che parte punta in pianta
function tieniSotto(osso,figlio,limite,recupero=0){
  osso.getWorldPosition(g1);figlio.getWorldPosition(g2);if(g2.y<=limite && !recupero)return false;
  const L=g1.distanceTo(g2),y=Math.min(limite,g2.y-L*recupero);
  const old=g2.sub(g1).normalize(),dy=clamp((y-g1.y)/L,-1,1),h=Math.hypot(old.x,old.z),k=Math.sqrt(1-dy*dy);
  if(h<1e-6)g3.set(0,-1,0);else g3.set(old.x*k/h,dy,old.z*k/h);
  qs.setFromUnitVectors(old,g3);osso.getWorldQuaternion(qw).premultiply(qs);
  osso.parent.getWorldQuaternion(qp).invert();osso.quaternion.copy(qp.multiply(qw)).normalize();osso.updateWorldMatrix(false,true);return true;
}
// v2.38: mentre le gambe passano da un giro all'altro (protetta → di fronte) il piede, mescolato per conto suo, si tirava verso lo stinco fino a 40° oltre la
// guida (giunture.js, caviglia): torna indietro di quello che avanza
function cavigliaGuida(gamba,piede,punta){
  gamba.getWorldPosition(g1);piede.getWorldPosition(g2);punta.getWorldPosition(g3);
  g1.subVectors(g2,g1).normalize();g3.sub(g2).normalize();
  const G=GIUNTURE.caviglia,troppo=g1.angleTo(g3)-(G.riposo+G.su)*Math.PI/180;if(!(troppo>0))return;
  g2.crossVectors(g3,g1);if(g2.lengthSq()<1e-8)return;
  piede.getWorldQuaternion(qw).premultiply(qs.setFromAxisAngle(g2.normalize(),troppo));
  piede.parent.getWorldQuaternion(qp).invert();piede.quaternion.copy(qp.multiply(qw)).normalize();piede.updateWorldMatrix(false,true);
}
// Si chiama due volte per fotogramma: qui, perché la posa chiesta sia già quella giusta, e in fondo al disegno (pose.js), dopo la molla delle gambe libere
// (arti-lisci.js), che mentre il bacino sale nel tiro resta indietro di qualche centimetro.
export function gambeSotto(R,sullaClip=false){
  const C=R.corpo,s=C.pallaVideo,O=C.ossa;if(!s||!(s.sotto>0))return;
  const G=GAMBE_CARICA,su=(1-ease(s.sotto))*G.scioglie;
  // La clip muove braccia e bacino alla quota della palla. Un femore e
  // una tibia più corti distendono la gambata un po' più verso il fondo:
  // altrimenti il piede resta contro il limite per buona parte del ciclo.
  const recupero=sullaClip ? Math.max(0,1/scalaStatura(R.profiloVoluto)-1)*ease(s.sotto)*s.pesoGambe : 0;
  for(const l of ['D','S']){
    tieniSotto(O['coscia'+l],O['gamba'+l],G.ginocchio+su,recupero);
    tieniSotto(O['gamba'+l],O['piede'+l],G.piede+su,recupero);
    if(O['punta'+l])cavigliaGuida(O['gamba'+l],O['piede'+l],O['punta'+l]);
  }
}
export function applicaPallaVideo(R,p,T,J,dt,{tiene=false,avanza=0,pompa=1,protegge=0,giro=0,gesto=0,prende=null,raccoglie=null,palla=null,passa=null,aspetta=false,marca=null,rema=0,alza=false,carica=false,duemani=null,salta=null}={}){
  const C=R.corpo,s=C?.pallaVideo,V=PALLA_VIDEO,K=CATENA_VIDEO,W=RACCOGLIE_VIDEO,A=ALTA_VIDEO;if(!s||p.isGK)return false;
  const chi=p.uid+'|'+p.num;if(s.chi!==chi||s.scheda!==p.scheda){s.chi=chi;s.scheda=p.scheda;s.peso=s.gambe=s.anche=0;s.soloGambe=false;s.sotto=0;s.collo=0;s.vaLato=s.vaAvanti=0;s.alza.peso=0;s.alza.attiva=s.alza.nuotava=s.alza.dritta=false;s.alza.vecchio=9;s.alza.passo=0;s.stato=null;s.breve=s.arrivava=false;s.sale=s.cede=0;s.disteso=s.alto=s.suo=s.avantiPressa=s.linea=0;s.passaLato=false;s.salto=null;s.affondo=s.ritorno=-1;s.anuoto=0;s.affondoPeso=0;s.disturbo=-1;s.via=9;s.fase=(p.uid*.37)%1;for(const v of s.tocca)v.set(0,0,0);for(const v of s.toccaV)v.set(0,0,0);s.gomiti[0].vivo=s.gomiti[1].vivo=false;}
  const lato=p.mano==='S'?-1:1;
  // da che parte arriva la palla alta: di fianco dalla parte della mano la prende come nel quarto video, da davanti come nel primo
  let presa='prende',fianco=0;
  if(prende){
    fianco=prende.verso*lato;if(fianco<-2.3)fianco+=2*Math.PI;const gia=s.stato==='alta';
    presa=prende.frontale?'prende':(gia||s.stato==='prende')&&prende.manca<A.deciso?s.stato:fianco>A.lato-(gia?A.incerto:0)?'alta':'prende';      // v2.03 frontale: si sta girando verso la palla (giro-vista.js)
    if(presa==='alta'&&!gia&&prende.manca>A.prima)prende=null;else s.quota=prende.quota;
  }
  // v2.13: chi nuota e riceve un passaggio corto (la palla arriva in meno di K.prende.breve secondi) comincia la presa già mentre si alza, da K.prende.nuota
  // di assetto: prima aspettava di essere quasi dritto e la mano saliva dall'acqua alla palla in quattro fotogrammi (20 m/s)
  // (si decide a ogni passaggio: chi ha già cominciato la presa da dritto resta com'è; finita la presa, o sparita la posa, si riparte da capo)
  const inPresa=(s.stato==='prende'||s.stato==='alta')&&s.peso>0;s.breve=prende?!!s.arrivava&&!!s.breve||!inPresa&&prende.manca<K.prende.breve:inPresa&&!!s.breve;s.arrivava=!!prende;
  const giraAncora=s.ritorno>=0&&s.ritorno<RITORNO_VIDEO.girato,assetto=x=>x==='duemani'||x==='salta'||x==='marca'&&giraAncora?9:x==='prende'||x==='alta'?(s.breve?K.prende.nuota:K.prende.dritto):x==='marca'?marca?.centro?9:V.dritto+(marca?.via?0:(PRESSA_VIDEO.nuota-V.dritto)*ease(s.disteso)):V.dritto,dritto=(p.oriz||0)<assetto(salta?'salta':duemani?'duemani':prende?'prende':marca&&(s.stato==='marca'||marca.centro)?'marca':'');      // chi smette di nuotare prende la posa quando è quasi dritto, non mentre si alza
  // quale movimento: quelli cominciati si finiscono (la mano che accompagna la palla, la palla presa che va indietro) se il gioco non chiede altro
  // v2.14 (video delle finte fatte spostandosi: le gambe lavorano sempre, più svelte mentre si finta): chi carica il tiro o tiene TIRO per fintare continua il
  // giro di gambe di chi tiene la palla; braccia, busto e bacino restano quelli della carica. Prima le gambe restavano ferme nella posa registrata del tiro
  // per tutta la tenuta (2 cm di movimento in più di un secondo)
  const soloGambe=carica&&dritto&&!salta&&!passa&&!prende&&!raccoglie&&!tiene&&!aspetta&&!marca;
  let stato=!dritto?null:salta?'salta':duemani?'duemani':passa?'passa':prende?presa:raccoglie?'raccoglie':tiene?(PRESE[s.stato]&&s.f<CLIP[s.stato].frames-1?s.stato:'tiene'):aspetta||marca?(s.stato==='passa'&&s.f<CLIP.passa.frames-1?'passa':marca?'marca':'aspetta'):soloGambe?'tiene':null;
  const attivo=!!stato,corpo=attivo&&!soloGambe;
  if(attivo&&stato!==s.stato){
    const nuovo=s.peso===0&&!s.soloGambe||!s.stato;      // dalle sole gambe si mescola come da ogni altro movimento: le gambe non saltano
    if(!nuovo){for(let i=0;i<s.pose.length;i++)s.da[i].copy(s.pose[i]);s.daOrma.set(s.orma);}
    s.passaLato=false;s.mix=nuovo?1:0;s.durata=stato==='marca'&&s.stato==='duemani'?DUEMANI_VIDEO.esce:K.mescola[stato];if(nuovo){s.psi=s.resto=0;s.parte=!T.preparaAlVolo&&!(T.saleVolo>0);if(!s.parte)s.viva=1;}
    if(stato==='tiene'||stato==='aspetta'||stato==='marca'){if(stato==='tiene'){s.protetta=protegge;s.avanti=0;s.pompa=pompa;s.vaLato=s.vaAvanti=0;}if(stato==='marca'){s.affondo=s.ritorno=-1;s.affondoPeso=0;s.disteso=marca.disteso?1:0;s.alto=s.suo=s.latoDa=s.linea=s.perPalla=0;s.via=9;if(s.stato==='duemani'&&!nuovo){s.alto=1;s.suo=PRESSA_VIDEO.attesa+.01;}else if(marca.braccio&&!(s.stato==='salta'&&!nuovo))s.lato=marca.braccio;s.daDorso=marca.disteso?clamp(p.dorsoVista||0):0;}
      if(!nuovo)s.fase=stato==='marca'&&s.disteso?faseVicina(s,'pressa',s.lato<0)-fasePressa(s,lato<0):faseVicina(s,stato!=='tiene'?stato:protegge>.5?'protetta':'fronte',lato<0)-(stato==='tiene'&&protegge>.5?V.fase:0);}
    else if(stato==='duemani'){if(!nuovo)s.fase=faseVicina(s,'duemani',duemani.lato>0);s.lato=duemani.lato;}
    else{s.f=0;if(stato==='salta'){s.lato=salta.lato;s.schizzo=false;s.saltaAlto=salta.alto;}}
    s.stato=stato;
  }
  // il limite entra con le sole gambe e se ne va piano quando comincia un altro movimento; nel tiro che parte resta finché le gambe non sono tornate al tiro
  s.soloGambe=soloGambe;s.sotto=soloGambe?verso(s.sotto||0,1,dt/V.spinta):attivo||!(s.gambe>0)?verso(s.sotto||0,0,dt/V.spinta):s.sotto||0;
  // v2.05: con un passaggio corto la posa della presa entra più svelta, quanto serve per essere intera quando la palla arriva (prima, con la palla in volo per
  // 0,12-0,15 s, alla presa era a metà e la mano restava a 0,4-0,8 m dalla palla), ma mai in meno di K.prende.svelta secondi: il corpo non scatta
  const svelta=attivo&&prende&&PRESE[stato]?Math.min(dt/K.prende.svelta,(1-s.peso)*dt/Math.max(prende.manca,dt)):0;
  s.peso=verso(s.peso,corpo?1:0,Math.max(svelta,dt/(corpo?PRESE[stato]?K.prende.entra:stato==='marca'?V.entra+(PRESSA_VIDEO.dorso-V.entra)*(s.daDorso||0):V.entra:gesto?clamp(gesto*(s.stato==='tiene'?V.gesto:V.volo),V.esce,1):s.stato==='marca'?V.esce+(PRESSA_VIDEO.esce-V.esce)*ease(s.disteso):s.stato==='duemani'?DUEMANI_VIDEO.esce:V.esce)));
  s.anche=verso(s.anche,corpo?1:0,dt/V.gambe);s.gambe=verso(s.gambe,attivo?1:0,dt/(!attivo&&gesto?V.spinta:V.gambe));
  // v2.43: chi arriva a due mani, o si sta girando dopo il dorso, sta in quella posa anche se nel gioco nuota; quando si distende sull'uomo la posa torna un po' alla volta a dipendere da quanto nuota
  s.anuoto=(s.stato==='duemani'&&duemani||s.stato==='salta'&&salta)&&corpo||s.stato==='marca'&&giraAncora&&s.peso>0?1:verso(s.anuoto,0,dt/DUEMANI_VIDEO.esce);
  // v2.72: chi marca il centroboa resta disteso anche mentre nuota: quando smette, quella posa se ne va un po' alla volta. Prima spariva in un fotogramma e la testa scendeva di 10-20 cm
  s.eraCentro=marca?.centro?1:verso(s.eraCentro||0,0,dt/PRESSA_VIDEO.sfuma);
  const nuota=Math.max(1-ease((T.oriz||0)/assetto(s.stato)),ease(s.anuoto),s.stato==='marca'?ease(s.eraCentro):0);
  const peso=ease(s.peso)*nuota,pesoGambe=ease(s.gambe)*nuota,pesoAnche=ease(s.anche)*nuota;
  // v2.36: chi si alza dal nuoto per prendere la palla muove le braccia da subito, insieme al corpo che si raddrizza. Prima aspettavano che fosse quasi dritto e
  // poi la mano saliva dall'acqua alla palla in tre o quattro fotogrammi (20-25 m/s)
  s.alzata=verso(s.alzata??assetto(s.stato),s.stato==='prende'||s.stato==='alta'?1:assetto(s.stato),dt/V.entra);
  const pesoBraccia=Math.max(ease(Math.min(s.peso,clamp(1-(T.oriz||0)/s.alzata))),ease(s.peso)*ease(s.anuoto));
  // chi smette di nuotare si alza come nel video (v1.93): busto e gambe, sotto a quello che fanno le braccia
  const L=s.alza;R.g.getWorldQuaternion(L.base).multiply(qf.setFromAxisAngle(SU,-s.psi*peso));
  L.giroAtteso=p.giroPV?p.giroPV.dir:0;      // v2.03: il giro con la palla (giro-vista.js) dice alle gambe da che parte si gira
  // chi si alza per prenderla in alto ha già le gambe di quel movimento; chi riparte le lascia subito. v2.05: se smette di prenderla prima di essere
  // dritto (il passaggio non è più per lui) le ridà un po' alla volta: in un fotogramma il corpo scendeva di 8-11 cm
  // v2.43: chi arriva a due mani o si sta ancora girando dopo il dorso ha già le sue gambe: la partenza a nuoto gli torceva la schiena
  const senzaAlza=s.anuoto>0&&(s.anuoto>=1||s.peso>=1);if(senzaAlza&&(T.oriz||0)<.4)L.nuotava=false;      // v2.43: è arrivato a gambate: non si alza più dal nuoto, nemmeno in ritardo
  const tempo=tempoAlza(L,T.oriz||0,alza&&!senzaAlza,dt,CLIP,campiona,dati.fps),cede=s.stato==='alta'&&L.nome==='alza'?pesoGambe:0;
  s.cede=cede>=(s.cede||0)||L.nome!=='alza'?cede:Math.max(cede,s.cede-dt/K.prende.stringe);
  const pesoAlza=tempo*(1-s.cede);
  s.pesoGambe=pesoGambe;                // v2.00: per arti-lisci.js (le gambe mosse per intero da un movimento del video restano esatte)
  if(peso<1e-4&&pesoGambe<1e-4&&pesoAnche<1e-4){
    if(!attivo)s.stato=null;for(const q of s.strada)q.set(0,0,0,0);s.gomiti[0].vivo=s.gomiti[1].vivo=false;if(!pesoAlza){ricordaAlza(L);return false;}
    applicaAlza(R,C,L,pesoAlza,campiona);aggiornaGiunture(R,C,J);return true;
  }
  const passo=dt*dati.fps*K.ritmo,mov=s.stato;
  if(mov==='prende'||mov==='alta'){
    const Z=mov==='alta'?A:K,prima=mov==='alta'?A.prima:K.prende.prima;
    if(prende)s.f=Math.max(s.f,Z.tocco-Math.min(prima,Math.max(0,prende.manca))*dati.fps*K.ritmo);
    else s.f=Math.min(CLIP[mov].frames-1,Math.max(s.f,Z.tocco)+passo);
    campiona(mov,s.f,s.pose,s.orma,lato<0);
  }else if(mov==='raccoglie'){
    if(raccoglie?.manca>0)s.f=Math.max(s.f,W.tocco*(1-Math.min(1,raccoglie.manca/W.prima)));
    else{      // mentre la alza la spalla torna indietro: se è ancora girato aspetta un po', così la palla non passa davanti alla faccia; chi riparte a nuoto non la alza
      const fine=(p.oriz||0)>W.riparte?W.tocco+1:CLIP.raccoglie.frames-1;
      s.f=Math.max(s.f,W.tocco);if(!raccoglie&&s.f<fine)s.f=Math.min(fine,s.f+passo*(1-W.frena*clamp(Math.abs(s.psi)-W.girato)));
    }
    campiona('raccoglie',s.f,s.pose,s.orma,lato<0);
  }else if(mov==='duemani'){
    const Z=DUEMANI_VIDEO;s.fase=(s.fase+dt*dati.fps/CLIP.duemani.frames*clamp((duemani?.va||0)/Z.strada,...Z.ritmo))%1;campiona('duemani',s.fase*CLIP.duemani.frames,s.pose,s.orma,s.lato>0,true);
  }else if(mov==='salta'){
    // arriva tutto disteso quando ci arriva la palla, poi ricade
    const Z=SALTA_VIDEO,ritmo=s.f<Z.picco?clamp((Z.picco-s.f)/(Math.max(salta?.manca||0,.01)*dati.fps),...Z.ritmo):Z.cade;
    s.f=Math.min(CLIP.salta.frames-1,s.f+dt*dati.fps*ritmo);campiona('salta',s.f,s.pose,s.orma,s.lato<0);
    if(s.saltaAlto){const [x,y]=Z.tiene,k=1-rampa(s.f,x,y);if(k>0){campiona('salta',y,s.altra,s.orma2,s.lato<0);tieniBraccio(s,s.pose,s.lato>0?'_l':'_r',k,s.altra);}}
  }else if(mov==='passa'){
    if(passa&&passa.t<passa.lascia){
      const f=K.lascia-Math.min(K.lascia,(passa.lascia-passa.t)*dati.fps*K.ritmo);
      // v2.11: un passaggio annullato al rilascio e rifatto subito da capo torna indietro nel movimento: si mescola dalla posa di adesso, come a ogni cambio di
      // movimento (prima il corpo tornava all'inizio del gesto in un fotogramma: il bacino cadeva di 17 cm, 10 m/s)
      if(f<s.f-1.5){for(let i=0;i<s.pose.length;i++)s.da[i].copy(s.pose[i]);s.daOrma.set(s.orma);s.mix=0;s.durata=K.mescola.passa;}
      s.f=f;
    }
    else s.f=Math.min(CLIP.passa.frames-1,Math.max(s.f,K.lascia)+passo);
    campiona('passa',s.f,s.pose,s.orma,lato<0);
  }else{
    const corsa=1+V.corsa*clamp(Math.hypot(p.vx||0,p.vz||0));
    if(mov==='aspetta'||mov==='marca'){
      if(mov==='marca'&&marca&&corpo){posaPressa(s,marca,dt);versoDove(R,s,p,dt);}      // chi riparte a nuoto lo fa da disteso: non si raddrizza prima
      const k=mov==='marca'?ease(s.disteso):0,n=CLIP[mov].frames;s.fase=(s.fase+dt*dati.fps/(n+(CLIP.pressa.frames-n)*k)*corsa)%1;campiona(mov,s.fase*n,s.pose,s.orma,lato<0,true);
      if(k>0)distendi(s,k,lato<0);
      if(mov==='marca'&&marca&&corpo)posaAffondo(s,marca,dt,p.oriz||0);if(s.affondo>=0&&k>0)affonda(s);else if(s.affondo>=0&&!(k>0))s.affondo=s.ritorno=-1;
    }
    else{
      const Z=AVANZA_VIDEO;
      if(tiene){s.protetta=verso(s.protetta,protegge,dt*V.segue);s.avanti=verso(s.avanti,clamp((avanza-Z.da)/(Z.pieno-Z.da)),dt*Z.segue);s.pompa=verso(s.pompa,pompa,dt*Z.segue);}
      else if(soloGambe&&s.peso===0){s.protetta=verso(s.protetta,0,dt*V.segue);s.avanti=verso(s.avanti,FINTA_GAMBE.forbice*clamp((avanza-FINTA_GAMBE.da)/(FINTA_GAMBE.pieno-FINTA_GAMBE.da)),dt*Z.segue);}      // v2.14: sciolti braccia e busto, gambe di fronte (a forbice se va avanti)
      if(soloGambe&&s.peso===0)versoDove(R,s,p,dt,FINTA_GAMBE);else{s.vaLato=verso(s.vaLato,0,dt/FINTA_GAMBE.entra);s.vaAvanti=verso(s.vaAvanti,0,dt/FINTA_GAMBE.entra);}      // v2.48
      const k=ease(s.protetta),w=ease(s.avanti),n=CLIP.fronte.frames+(CLIP.protetta.frames-CLIP.fronte.frames)*k;
      s.fase=(s.fase+dt*dati.fps*(corsa/n*(1-w)+clamp(avanza/Z.passo,...Z.ritmo)/CLIP.avanza.frames*w))%1;campiona('fronte',s.fase*CLIP.fronte.frames,s.pose,s.orma,lato<0,true);
      if(k>0){
        campiona('protetta',(s.fase+V.fase)*CLIP.protetta.frames,s.altra,s.orma2,lato<0,true);
        mescola(s,s.altra,k);
        for(let i=0;i<6;i++)s.orma[i]+=(s.orma2[i]-s.orma[i])*k;
      }
      if(w>0){
        campiona('avanza',(s.fase+Z.fase)*CLIP.avanza.frames,s.altra,s.orma2,lato<0,true);
        if(s.pompa<1)tieniBraccio(s,s.altra,lato>0?'_r':'_l',1-ease(s.pompa));      // v2.07: senza un motivo per fintare la palla resta tenuta
        mescola(s,s.altra,w);
        for(let i=0;i<6;i++)s.orma[i]+=(s.orma2[i]-s.orma[i])*w;
      }
      gambeVerso(s,lato);
    }
  }
  if(s.mix<1){
    s.mix=Math.min(1,s.mix+dt/s.durata);const k=ease(s.mix);
    mescola(s,s.da,1-k);
    for(let i=0;i<6;i++)s.orma[i]+=(s.daOrma[i]-s.orma[i])*(1-k);
    if(s.passaLato&&mov==='marca'&&s.affondo<0)raccogliPassando(s);
  }
  // Il corpo intero gira: verso la palla che arriva, verso il compagno a cui passa, oppure finché il petto è dove lo vuole la protezione; da
  // libero resta com'è nel video. Quando parte un gesto del gioco resta dov'è: la posa si scioglie senza che la figura giri di colpo.
  if(attivo){
    const k=ease(s.protetta),protetto=(giro-(V.petto.fronte+(V.petto.protetta-V.petto.fronte)*k)*lato)*k;
    const arto=clamp((fianco-A.braccio)*.5,-A.arto,A.arto),dove=mov==='passa'?(passa?clamp(passa.verso,-K.passa.gira,K.passa.gira):0):mov==='alta'&&prende?clamp(fianco-A.braccio-arto,-A.gira,A.gira)*lato:mov==='raccoglie'&&raccoglie?clamp(raccoglie.verso-W.braccio*lato,-W.gira,W.gira):PRESE[mov]?(prende?clamp(prende.verso,-K.prende.gira,K.prende.gira):protegge>0?(giro-V.petto.protetta*lato)*ease(protegge):0):soloGambe?(s.peso>0?s.psi:0):mov==='tiene'?protetto:mov==='marca'&&marca?giroMarca(marca.verso)-LINEA_VIDEO.verso*s.lato*ease(s.linea)*ease(s.disteso):mov==='salta'?(salta?clamp(salta.verso,-SALTA_VIDEO.gira,SALTA_VIDEO.gira):s.psi):mov==='duemani'&&duemani?clamp(duemani.verso,-MARCA_VIDEO.gira,MARCA_VIDEO.gira):0;
    if(soloGambe){if(s.gambe<=dt/V.gambe+1e-6&&s.peso===0)s.psi=0;}      // v2.14: la figura resta com'è finché braccia e busto si sciolgono, poi le gambe tornano sotto il petto della carica
    else if(s.peso===0||s.peso<=dt/Math.min(V.entra,K.prende.entra)+1e-6&&s.mix===1)s.psi=mov==='tiene'?dove:s.psi;
    // v2.59: chi passa comincia a girarsi piano: prima il busto partiva da fermo già alla velocità piena e i gomiti facevano 6-7 cm nel primo fotogramma
    const parte=mov==='passa'&&passa?K.passa.avvio+(1-K.passa.avvio)*clamp(s.mix/K.passa.pieno):1;
    const max=(mov==='passa'&&passa?K.passa.velocita*parte:mov==='prende'&&prende?K.prende.velocita:mov==='alta'&&prende?A.velocita:mov==='raccoglie'?W.velocita:mov==='salta'?SALTA_VIDEO.velocita:mov==='marca'?MARCA_VIDEO.velocita+(PRESSA_VIDEO.velocita-MARCA_VIDEO.velocita)*ease(s.disteso):V.gira)*dt;
    fermaGiro(R,s,mov==='salta'?1:mov==='marca'?Math.max(ease(s.disteso),s.affondo<0?0:s.affondoPeso*Math.min(1,s.disteso*4)):0,T.oriz||0);s.psi+=clamp((dove-s.psi)*(1-Math.exp(-dt*14)),-max,max);
    s.resto+=clamp((passa&&mov==='passa'?clamp(passa.verso-s.psi,-K.passa.braccio,K.passa.braccio):mov==='alta'?prende?arto*lato:s.resto:0)-s.resto,-V.gira*2*dt*parte,V.gira*2*dt*parte);
  }
  for(const i of [0,1])s.mani[i]=verso(s.mani[i],marca&&mov==='marca'?marca.mani[i]:1,dt/(marca?.via?PRESSA_VIDEO.molla:mov==='salta'?SALTA_VIDEO.mani:MARCA_VIDEO.mani));
  // la mano libera che spinge di lato resta del gioco; chi marca le tiene tutte e due sull'avversario
  s.rema=verso(s.rema,mov==='marca'?0:rema,dt/MARCA_VIDEO.mani);
  s.su=mov==='marca'&&marca?marca.su:verso(s.su,0,dt);
  // v1.96: sale quanto serve perché la mano arrivi alla palla, poi riscende
  const [giu,alto]=A.sale[mov]||[0,0],tocca=mov==='alta'?A.tocco:K.tocco;
  if(mov==='salta')s.sale=verso(s.sale,salta?clamp(salta.palla[1]-SALTA_VIDEO.mano,0,SALTA_VIDEO.sale)*rampa(s.f,1,SALTA_VIDEO.picco)*(1-rampa(s.f,11,16)):0,SALTA_VIDEO.svelto*dt);
  else s.sale=verso(s.sale,clamp(s.quota-(A.palmo[mov]||0),giu,alto)*ease((s.f-tocca+10)/9)*(1-ease((s.f-tocca-2)/9)),A.svelto*dt);
  const O=C.ossa;O.testa.getWorldQuaternion(qt);R.g.getWorldQuaternion(qg);const base=qb.copy(qg);qg.multiply(qf.setFromAxisAngle(SU,-s.psi));qr.copy(base).multiply(qf.setFromAxisAngle(SU,-s.psi-s.resto*(mov==='passa'?ease((s.f-3)/4)*(1-ease((s.f-13)/9)):mov==='alta'?ease((s.f-3)/8)*(1-ease((s.f-A.tocco-1)/6)):0)));
  const prima=[J.sL,J.sR],libera=lato>0?'_l':'_r',buona=lato>0?'_r':'_l';
  // si mescolano le direzioni nel mondo, non quelle rispetto all'osso prima: con il bacino del gioco che si gira di colpo quando perde la
  // palla, il braccio prendeva per un fotogramma la strada opposta. E ogni osso tiene la stessa strada finché la posa entra o esce: fra due
  // direzioni lontane quasi mezzo giro la più corta cambia da un fotogramma all'altro
  R.g.updateWorldMatrix(true,true);
  for(const nodo of s.nodi)nodo.osso.getWorldQuaternion(s.gioco[nodo.index]);
  // v2.36: un movimento che entra parte dalle braccia che si vedevano, tenute ferme (`fisse`, rispetto alla figura). Prima partiva dalla posa del nuoto, che
  // intanto continuava a cambiare: la differenza passava il mezzo giro e il braccio faceva il giro lungo in tre fotogrammi. Chi smette torna alla posa di adesso.
  // Non chi aspettava la palla per tirarla al volo: il braccio è già alzato e parte subito, da fermo la palla gli passava a 29 cm dal centro della testa
  if(s.parte){s.parte=false;s.viva=0;qf.copy(base).invert();for(const nodo of s.nodi)if(BRACCIO.test(nodo.nome))s.fisse[nodo.index].copy(qf).multiply(s.gioco[nodo.index]);}
  else s.viva=corpo&&pesoBraccia<1?s.viva:corpo?1:verso(s.viva,1,dt/V.esce);
  // Il braccio lasciato al gioco (`mani` a 0: quello alzato a murare) è sempre quello di adesso
  if(s.viva<1)for(const nodo of s.nodi)if(BRACCIO.test(nodo.nome)){const gioco=s.gioco[nodo.index];qa.copy(gioco);gioco.copy(base).multiply(s.fisse[nodo.index]).slerp(qa,Math.max(ease(s.viva),1-ease(s.mani[nodo.nome.endsWith('_r')?0:1])));}
  // v2.23: nell'alza e tira tutto il corpo è inclinato di fianco attorno alla linea del tiro (tiro-plask-vista.js). Le gambe del video qui si scrivono
  // rispetto alla vasca: senza questo restavano dritte sotto un bacino inclinato di 40° e l'anca si apriva fino a 50° oltre la guida delle giunture
  const pende=T.pendeAlza||0;if(pende)qPende.setFromAxisAngle(avantiPende.set(p.fx||1,0,p.fz||0).normalize(),pende);
  for(const nodo of s.nodi){
    if(nodo.index===TESTA||nodo.index===COLLO)continue;
    const braccio=BRACCIO.test(nodo.nome),peg=nodo.gamba?pesoGambe:nodo.nome==='pelvis'?pesoAnche:braccio?pesoBraccia*ease(s.mani[nodo.nome.endsWith('_r')?0:1])*(nodo.nome.endsWith(libera)?1-s.rema:1):peso;
    if(nodo.avam>=0){      // la mano segue l'avambraccio appena mosso: fra le due pose il polso resta fra i loro due angoli
      const av=s.nodi.find(x=>x.index===nodo.avam);qa.copy(s.pose[nodo.avam]).multiply(av.riposo).invert().multiply(qf.copy(s.pose[nodo.index]).multiply(nodo.riposo));
      nodo.osso.quaternion.copy(aMeta(s.strada[nodo.index],nodo.osso.quaternion,qa,peg)).normalize();continue;
    }
    qa.copy(s.pose[nodo.index]).multiply(nodo.riposo).premultiply(braccio&&nodo.nome.endsWith(buona)?qr:qg);if(pende&&nodo.gamba)qa.premultiply(qPende);
    nodo.osso.parent.getWorldQuaternion(qp).invert();
    nodo.osso.quaternion.copy(qp).multiply(aMeta(s.strada[nodo.index],s.gioco[nodo.index],qa,peg)).normalize();
  }
  // v2.44: con il braccio alto o su un fianco le spalle restano a pelo d'acqua ma la testa scendeva di 3 cm: il collo si raddrizza, come fa chi nuota a testa alta
  s.collo=verso(s.collo,mov==='marca'?ease(s.disteso)*(1-(s.affondo<0?0:s.affondoPeso)):0,dt/PRESSA_VIDEO.scende);const sulCollo=PRESSA_VIDEO.collo*ease(s.collo)*peso,collo=O.testa.parent;      // piano: gli altri movimenti non raddrizzano il collo
  if(sulCollo>0){R.g.updateWorldMatrix(true,true);u1.subVectors(O.testa.getWorldPosition(a),collo.getWorldPosition(b)).normalize();u2.copy(u1).lerp(SU,sulCollo).normalize();giraMondo(collo,direzioneMondo.setFromUnitVectors(u1,u2));}
  // la testa resta dritta e guarda dove guardava: la porta con un avversario vicino, la palla che arriva, il compagno a cui passa
  O.testa.parent.getWorldQuaternion(qp).invert();if(s.ritorno>=0)qt.premultiply(qf.setFromAxisAngle(SU,capoRitorno(s)*peso));O.testa.quaternion.copy(qp.multiply(qt)).normalize();
  // spalle alla quota del video, sopra al punto dov'erano
  const pv=O.bacino.position,vx=(prima[0][0]+prima[1][0])/2,vy=(prima[0][1]+prima[1][1])/2,vz=(prima[0][2]+prima[1][2])/2;
  pv.set(0,0,0);O.bracD.getWorldPosition(a);O.bracS.getWorldPosition(b);a.add(b).multiplyScalar(.5);C.radice.worldToLocal(a);
  // v2.41: chi è disteso sull'avversario va con le spalle fin dove la mano gli arriva, e non gli finisce addosso (PRESSA_VIDEO.sporge)
  let sporge=0,pronta=PRESSA_VIDEO.svelto;const A2=AFFONDO_VIDEO;
  if(mov==='marca'&&marca?.corpo&&s.disteso>0){
    const P=PRESSA_VIDEO,Q=marca.corpo;u1.addVectors(Q.bracD.getWorldPosition(meta),Q.bracS.getWorldPosition(asse)).multiplyScalar(.5);R.g.worldToLocal(u1);
    const va=s.affondo<0||s.ritorno>=0?0:rampa(s.affondo,A2.va[0],A2.va[1])*(1-rampa(s.affondo,A2.va[2],A2.va[3]));      // v2.42: nell'affondo va avanti con tutto il corpo
    sporge=clamp((u1.x-vx)*Math.cos(s.psi)+(u1.z-vz)*Math.sin(s.psi)-P.braccio-(A2.braccio-P.braccio)*va-P.spalla,P.sporge[0],P.sporge[1]+(A2.sporge-P.sporge[1])*va)*ease(s.disteso);pronta+=(A2.svelto-pronta)*va;
    if(marca.via&&s.ritorno<0){sporge=P.spinto;pronta=P.scivola;}
    if(s.ritorno>=0){const Z=RITORNO_VIDEO,[m,f0,f1,f2,f3]=Z.indietro,w=rampa(s.ritorno,f0,f1)*(1-rampa(s.ritorno,f2,f3));sporge+=(m-sporge)*w;pronta=Z.svelto;}
  }
  // v2.44: chi salta a intercettare va avanti quanto serve perché la mano arrivi dove passa la palla, senza finire addosso a chi ha davanti
  if(mov==='salta'&&salta){const Z=SALTA_VIDEO;sporge=clamp(Math.min(salta.metri-Z.arriva,salta.spazio-Z.spazio),0,Z.avanti)*rampa(s.f,Z.va[0],Z.va[1])*(1-rampa(s.f,Z.va[2],Z.va[3]));pronta=Z.prontezza;}
  s.avantiPressa+=(sporge-s.avantiPressa)*(1-Math.exp(-dt*pronta));if(Math.abs(s.avantiPressa)<1e-4)s.avantiPressa=0;
  const px=vx+Math.cos(s.psi)*s.avantiPressa*peso,pz=vz+Math.sin(s.psi)*s.avantiPressa*peso;      // x avanti, z a destra
  pv.set(-pz/C.scala-a.x,(vy+(s.orma[1]+s.su+s.sale-vy)*peso)/C.scala-a.y,px/C.scala-a.z);
  // v2.57: all'inizio di una finta, mentre la posa del video esce, vale di nuovo il limite del bacino del gioco (limiteBacinoTiro). Prima arrivava solo a posa finita, e il corpo scendeva di
  // 4-5 cm in un fotogramma
  if(T.corpoFinta&&peso<1){const max=limiteBacinoTiro(T);O.bacino.getWorldPosition(b);if(b.y>max){b.y-=(b.y-max)*(1-peso);O.bacino.parent.worldToLocal(b);pv.copy(b);}}
  O.puntaD?.quaternion.slerp(C.riposo.puntaD,pesoGambe);O.puntaS?.quaternion.slerp(C.riposo.puntaS,pesoGambe);
  R.g.updateWorldMatrix(true,true);
  gambeSotto(R,true);      // v2.14: ginocchia e piedi sotto i limiti del tiro mentre lavorano solo le gambe
  // v2.72: chi è disteso di lato con le anche a pelo d'acqua e il braccio tutto alto poteva arrivare con un piede a 6 cm: si ferma ai 12 del video
  if(mov==='marca'&&s.disteso>0)for(const l of ['D','S'])tieniSotto(O['gamba'+l],O['piede'+l],PRESSA_VIDEO.piede+(1-pesoGambe*ease(s.disteso))*.3,0);
  if(pesoAlza)applicaAlza(R,C,L,pesoAlza,campiona);else ricordaAlza(L);
  // chi marca: le mani arrivano sul busto dell'avversario, nel punto più vicino a dove le porta il video
  const lascia=mov==='salta'?1-ease(s.mix):1;      // v2.44: chi salta stacca le mani dall'avversario mentre raccoglie le gambe
  for(const i of [0,1]){
    const sf=i?'S':'D',Q=mov==='marca'&&marca?.corpo,T1=s.tocca[i];spostamento.set(0,0,0);if(!Q&&T1.lengthSq()<1e-6&&!s.gomiti[i].vivo){s.toccaV[i].set(0,0,0);continue;}
    O['mano'+sf].getWorldPosition(b);
    if(Q){
      const M=MARCA_VIDEO;Q.bacino.getWorldPosition(u1);u2.addVectors(Q.bracD.getWorldPosition(meta),Q.bracS.getWorldPosition(asse)).multiplyScalar(.5);
      asse.subVectors(u2,u1);u1.addScaledVector(asse,clamp(meta.subVectors(b,u1).dot(asse)/(asse.lengthSq()||1)));
      // v2.41: chi è disteso mette la mano sulla spalla più vicina, non sul busto
      const kd=ease(s.disteso);if(kd>0){Q.bracD.getWorldPosition(meta);Q.bracS.getWorldPosition(asse);u1.lerp(meta.distanceToSquared(b)<asse.distanceToSquared(b)?meta:asse,kd);u1.y-=AFFONDO_VIDEO.appoggio*Math.max(0,s.affondoPeso)*kd;}
      spostamento.subVectors(u1,b);const d=spostamento.length(),x=Math.max(0,d-M.corpo-(PRESSA_VIDEO.spalla-M.corpo)*kd);spostamento.multiplyScalar(d>1e-3?x/d*(1-ease((x-M.tocca[0])/(M.tocca[1]-M.tocca[0]))):0);
      if(marca.via)spostamento.set(0,0,0);if(kd>0)scansaMani(O['avam'+sf],b,Q,spostamento,kd);
      if(s.passaLato&&s.mix<1)spostamento.y=Math.max(spostamento.y,(LINEA_VIDEO.sopra-b.y)*kd);      // v2.44: mentre cambia lato la mano nuova arriva da sopra, non da sotto il suo braccio
    }
    // v2.00: la mano va sull'avversario come una molla smorzata (MARCA_VIDEO.arriva, 1/s): prima ci andava a velocità fissa, partendo e fermandosi di colpo
    const alta=mov==='marca'&&(i?1:-1)===s.lato?ease(s.alto)*ease(s.disteso):0,tiene1=peso*ease(s.mani[i])*(1-alta)*(s.ritorno<0?1:1-s.affondoPeso)*lascia*(s.passaLato&&s.mix<1?rampa(s.mix,...LINEA_VIDEO.posa):1),G=s.gomiti[i],V1=s.toccaV[i],w=s.passaLato&&s.mix<1?LINEA_VIDEO.segue:MARCA_VIDEO.arriva,ex=Math.exp(-w*dt);
    spostamento.multiplyScalar(tiene1);T1.sub(spostamento);u1.copy(V1).addScaledVector(T1,w);V1.addScaledVector(u1,-w*dt).multiplyScalar(ex);T1.addScaledVector(u1,dt).multiplyScalar(ex).add(spostamento);
    if(T1.length()>tiene1*.6)T1.setLength(tiene1*.6);
    // v2.00: il gomito gira attorno alla linea spalla-mano con un limite (portaPolso): finita la spinta della mano continua finché ha raggiunto la posa. Il limite
    // si allenta, a spinta finita, quando la posa del video esce o il braccio torna al gioco, così non trattiene il braccio che poi nuota o si alza
    const spinta=T1.lengthSq()>1e-6;
    if(spinta||G.vivo){G.rif=R.g;G.passo=MARCA_VIDEO.gomito*dt/(spinta&&lascia===1?1:Math.max(tiene1*tiene1,1e-3));if(!portaPolso(O,sf,spinta?b.add(T1):b,G)&&!spinta)G.vivo=false;R.g.updateWorldMatrix(true,true);}
  }
  // v2.42: nell'affondo la mano alta va alla palla dov'è davvero, senza passarci dentro
  {
    const F=s.affondo,M=s.affondoMano,D=A2.tende,sf=s.lato>0?'S':'D';spostamento.set(0,0,0);
    if(mov==='salta'&&salta){
      const Z=SALTA_VIDEO,k=peso*rampa(s.f,Z.tende[0],Z.tende[1])*(1-rampa(s.f,Z.tende[2],Z.tende[3]));
      if(k>0){O['mano'+sf].getWorldPosition(b);O['brac'+sf].getWorldPosition(a);u1.fromArray(salta.palla);u2.copy(u1).sub(a).setLength(A2.palla);spostamento.copy(u1).sub(u2).sub(b);if(spostamento.length()>Z.presa)spostamento.setLength(Z.presa);spostamento.multiplyScalar(k);}
    }
    if(mov==='marca'&&F>=0&&marca?.palla){
      const k=s.ritorno>=0?0:peso*ease(s.disteso)*rampa(F,D[0],D[1])*(1-rampa(F,D[2],D[3]));O['mano'+sf].getWorldPosition(b);O['brac'+sf].getWorldPosition(a);
      if(k>0){u1.fromArray(marca.palla);u2.copy(u1).sub(a).setLength(A2.palla);spostamento.copy(u1).sub(u2).sub(b);if(spostamento.length()>A2.mano)spostamento.setLength(A2.mano);spostamento.multiplyScalar(k);}
    }
    // v2.58: ai primi due tocchi solo il braccio va verso la palla, il corpo resta disteso
    const Y=DISTURBO_VIDEO;if(marca?.disturbo&&marca.disturbo!==s.disturboDi){s.disturboDi=marca.disturbo;if(marca.palla)s.disturbo=0;}
    if(s.disturbo>=0){s.disturbo+=dt;if(s.disturbo>=Y.esce[1]||mov!=='marca'||F>=0||!marca?.palla)s.disturbo=-1;}
    const D1=s.disturbo,disturba=D1>=0?rampa(D1,0,Y.entra)*(1-rampa(D1,Y.esce[0],Y.esce[1])):0;
    if(disturba>0){
      O['mano'+sf].getWorldPosition(b);O['brac'+sf].getWorldPosition(a);O['avam'+sf].getWorldPosition(u1);const braccio=(u1.distanceTo(a)+u1.distanceTo(b))*Y.teso;
      u1.fromArray(marca.palla).sub(a);const alt=u1.y,lontana=Math.hypot(u1.x,u1.z);dalSuoLato(R,sf,u1,Y.dentro);const piano=Math.hypot(u1.x,u1.z)||1,verso1=clamp(Math.atan2(alt,lontana||1),Y.basso[0],Y.basso[1]),alza=Y.su+(verso1-Y.su)*rampa(D1,Y.scende[0],Y.scende[1]);
      spostamento.set(u1.x/piano*Math.cos(alza),Math.sin(alza),u1.z/piano*Math.cos(alza)).multiplyScalar(braccio).add(a).sub(b);
      if(spostamento.length()>Y.mano)spostamento.setLength(Y.mano);spostamento.multiplyScalar(disturba*peso*ease(s.disteso)*ease(s.alto));
    }
    M.lerp(spostamento,1-Math.exp(-dt*(disturba>0?Y.segue:A2.segue)));
    const vicino=mov==='marca'&&(F>=0||disturba>0)?marca?.corpo:mov==='salta'?salta?.corpo:null;
    if(vicino){      // e il braccio passa accanto alla testa dell'avversario, non dentro
      O['mano'+sf].getWorldPosition(b);b.add(M);O['brac'+sf].getWorldPosition(a);vicino.testa.getWorldPosition(u1);u2.subVectors(b,a);
      const t=clamp(meta.subVectors(u1,a).dot(u2)/(u2.lengthSq()||1),.35,1);u2.multiplyScalar(t).add(a).sub(u1);const d=u2.length();if(d<A2.testa&&d>1e-4)M.addScaledVector(u2,(A2.testa-d)/d/t*.5*(mov==='salta'?1:Math.max(disturba,s.affondoPeso))*peso);
    }
    if(mov==='marca'&&(F>=0||disturba>0)){      // e non passa davanti alla propria faccia
      O['mano'+sf].getWorldPosition(b);b.add(M);O['brac'+sf].getWorldPosition(a);O.testa.getWorldPosition(u1);u2.subVectors(b,a);
      const t=clamp(meta.subVectors(u1,a).dot(u2)/(u2.lengthSq()||1),.35,1);u2.multiplyScalar(t).add(a).sub(u1);const d=u2.length();if(d<Y.faccia&&d>1e-4)M.addScaledVector(u2,(Y.faccia-d)/d/t*Math.max(disturba,s.affondoPeso)*peso);
    }
    if(M.lengthSq()>1e-6){O['mano'+sf].getWorldPosition(b);portaPolso(O,sf,b.add(M));R.g.updateWorldMatrix(true,true);}else M.set(0,0,0);
    if(mov==='marca'&&F>=0&&s.ritorno<0&&marca?.palla)s.arrivata=Math.min(s.arrivata,O['mano'+sf].getWorldPosition(b).distanceTo(u1.fromArray(marca.palla)));      // v2.43: quanto vicino alla palla è arrivata la mano
  }
  // la mano va incontro alla palla: nel video arriva sempre da davanti, nel gioco da ogni parte
  s.incontro=0;
  // il punto della presa lo ricorda il movimento, nel sistema del giocatore: quello del gioco sparisce dopo un decimo di secondo, prima che la mano abbia finito
  if(!PRESE[mov])s.punto=null;
  else if(prende||raccoglie){if(palla){R.g.updateWorldMatrix(true,false);R.g.worldToLocal(a.fromArray(palla));s.punto=a.toArray();}}
  if(PRESE[mov]&&s.punto){
    const Z=mov==='raccoglie'?W:mov==='alta'?A:K.prende,arriva=prende||raccoglie,k=peso*(arriva?ease(1-arriva.manca/Z.vicino):1-ease((s.f-(Z.tocco??K.tocco))/Z.dopo)),sf=lato<0?'S':'D',presa=C.prese?.[sf];s.incontro=k;
    if(k>0&&presa){
      presa.getWorldPosition(a);O['mano'+sf].getWorldPosition(b);R.g.localToWorld(spostamento.fromArray(s.punto)).sub(a);const d=spostamento.length();spostamento.multiplyScalar(Math.max(0,d-V.raggio)/(d||1));
      if(spostamento.length()>Z.mano)spostamento.setLength(Z.mano);portaPolso(O,sf,b.addScaledVector(spostamento,k));R.g.updateWorldMatrix(true,true);
    }
  }
  aggiornaGiunture(R,C,J);
  return true;
}
