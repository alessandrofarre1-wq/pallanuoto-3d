// FINTE DAI VIDEO (v2.10, Ale 26/12: «Per quanto riguarda le finte, prendile da questi video: ce ne sono di diversi tipi quindi si può creare la giusta
// variabilità»). Quattro modi di mostrare la palla letti sul pallanuotista ripreso di fronte e da vicino nel video delle finte varie (corpo intero, sopra
// e sotto l'acqua). Sono varianti del disegno dentro gli stili che ci sono già: stessi tempi, stesso effetto su portiere e difensori, nessun nome sullo
// schermo. Solo disegno: la palla del gioco (p.ballW), i tempi del gesto e il caso della partita non cambiano.
//   giro:  il braccio si apre di lato a circa 40° sopra l'acqua, sale in verticale e ripiega dietro la testa: l'andata e il ritorno non fanno la stessa
//          strada (0,29-0,71 s del video, dieci di fila);
//   bassa: braccio teso di lato quasi orizzontale, palla appena sopra l'acqua e spalle che scendono, poi risale largo (7,33-7,67 s);
//   corta: gomito piegato, la palla scende davanti alla spalla che tira all'altezza del mento e torna subito su (7,17-7,25, 8,00 e 8,75 s);
//   rana:  la finta fatta con l'addome: la palla scende davanti alla spalla mentre il corpo affonda e le ginocchia si raccolgono larghe, poi gambata a
//          rana, il corpo sale e il braccio va in verticale (9,35-9,98 s, tre di fila).
// Che cosa resta del gioco: i tempi (Ale: finte «veloci ma non troppo»), la posizione di carica da cui ogni finta parte e a cui torna, il palmo secondo
// le regole di Ale (mano-finta.js: al cielo dietro la testa, in giù davanti; le dita nel video non si leggono), la bicicletta svelta a ginocchia alte.
import * as THREE from 'three';
import { abitudine } from '../abitudine.js';

// Dove sta la mano rispetto alla spalla che tira, in unità del braccio del gioco (0,58 = braccio teso): x verso la porta, y su, z dalla parte del braccio.
// Nel video la ripresa è di fronte: altezza e lato si misurano (la palla, 22 cm, fa da metro), la profondità si capisce solo da quanto è grande la palla.
export const PUNTI_FINTA=Object.freeze({
  aperto:[-0.05,0.385,0.425],   // braccio teso di lato, 42° sopra l'orizzontale: palla a 0,7 m dalla testa e 0,27 m sopra il suo centro
  sopra:[-0.20,0.52,0.12],      // braccio quasi verticale, palla sopra la testa e un po' indietro: di qui ripiega dietro la testa
  basso:[-0.03,-0.05,0.565],    // teso di lato all'altezza dell'acqua: la posizione più bassa della serie
  largo:[-0.04,0.27,0.50],      // risalita dalla bassa: braccio ancora largo, 30° sopra l'orizzontale
  davanti:[0.13,0.17,0.22],     // gomito piegato, palla davanti alla spalla all'altezza del mento (più grande nel quadro: verso la porta), fuori dal viso
  giu:[0.08,0.22,0.16],         // la stessa tirata giù, più corta, quando è il corpo a fare la finta
  su:[0.02,0.565,0.09]          // braccio in verticale sopra la spalla, mano dietro la palla: il corpo è salito con la gambata
});
// Una variante: «va» e «torna» sono i punti per cui passa la mano all'andata (fino al culmine del gioco, wind + frusta) e al ritorno (recupero); il
// primo e l'ultimo punto sono sempre la carica dello stile. tempo: secondi di gesto che servono a farla intera (un gesto più corto la stringe verso la
// carica: la mano non corre più di così); gomito: da che parte si piega (sotto la linea spalla-mano, mai davanti al viso); palmo: quanto la mano conta
// come «dietro la testa» anche se è di lato (nel video sta sotto la palla, polso piegato all'indietro); busto: giro del petto (rad), avanti: busto in
// avanti (rad), spalle: quanto scende la spalla della palla (unità), giu/su: quanto il corpo affonda e sale (unità: 0,08 = 9 cm), gambe: gambata a rana;
// svelto: quanto può girare al massimo il braccio disegnato (rad al secondo di gesto). Le finte di sempre hanno 3,3-3,9 (tiro-plask-vista.js: lasciano
// al polso il tempo di girarsi quando la mano passa davanti al viso) e nelle più larghe il braccio resta indietro; qui fa più strada negli stessi tempi
// e la mano resta dietro o di lato alla testa (il polso tiene il suo passo di sempre). Nel video il braccio va a circa 8,4 rad/s; il limite della prova
// finta-fluida è 9,6.
export const VARIANTI_FINTA=Object.freeze({
  giro:  { va:[],         torna:['sopra'], culmine:'aperto',  tempo:0.74, diLato:true, gomito:[-0.25,-1,0.15], palmo:0.20, busto:-0.05, avanti:0,    spalle:0.012, giu:0,     su:0.012, svelto:7.5 },
  bassa: { va:['largo'],  torna:['largo'], culmine:'basso',   tempo:0.74, diLato:true, gomito:[-0.30,-1,0.10], palmo:0.20, busto:-0.07, avanti:0,    spalle:0.055, giu:0.055, su:0,     svelto:7.5 },
  corta: { va:[],         torna:[],        culmine:'davanti', tempo:0.44,              gomito:[0.05,-1,0.55],  palmo:0,    busto:0.05,  avanti:0.07, spalle:0,     giu:0.035, su:0,     svelto:6 },
  rana:  { va:['giu'],    torna:[],        culmine:'su',      tempo:0.74,              gomito:[-0.05,-1,0.50], palmo:0,    busto:0,     avanti:0.06, spalle:0,     giu:0.085, su:0.02,  svelto:6, gambe:true }
});
// MANO_SOPRA: la mano della palla non scende sotto questa quota sull'acqua (unità): nella finta bassa la palla resta appena sopra l'acqua anche quando
// il corpo, al culmine, torna giù.
export const MANO_SOPRA=0.07;
// Quali varianti può mostrare ogni stile, oltre al suo disegno di sempre (null). Larga e bomba hanno il braccio lungo; raffica e la metà stretta della
// mista il gomito piegato; la mezza finta «si alza» come la finta con l'addome. Di polso, di spalla, solo polso e dietro la testa restano come sono:
// nei video non ci sono finte di solo polso o di sola spalla, e quella dietro la testa ha un effetto suo sul portiere legato a come si vede.
const PER_STILE=Object.freeze({
  larga:['giro',null,'bassa'], bomba:['rana',null,'bassa'], mezza:['corta',null,'rana'], raffica:['corta',null],
  mistaLarga:['giro',null,'bassa'], mistaStretta:['corta',null]
});
export const variantiDi=(stile,piegato)=>PER_STILE[stile==='mista'?(piegato?'mistaStretta':'mistaLarga'):stile]||null;
// Scelta senza caso: ogni atleta comincia da un punto suo dell'elenco (dal suo id, come il marchio di fabbrica) e a ogni finta di quello stile passa
// alla voce dopo. Atleti diversi cominciano diversi e la stessa variante non capita due volte di fila. Il conto è del disegno: non entra nella partita.
const conti=new WeakMap();
export function varianteFinta(scheda,stile,piegato){
  const lista=variantiDi(stile,piegato); if(!lista||!scheda) return null;
  const chiave=stile==='mista'?(piegato?'mistaStretta':'mistaLarga'):stile;
  let inizio=0; for(let i=1;i<lista.length;i++) if(!abitudine(scheda,'variante-finta|'+chiave,i/lista.length)) inizio=i;
  let c=conti.get(scheda); if(!c) conti.set(scheda,c={});
  const n=c[chiave]||0; c[chiave]=n+1;
  return lista[(inizio+n)%lista.length];
}
const norma=v=>Math.hypot(v[0],v[1],v[2]);
const ease=u=>{ u=Math.max(0,Math.min(1,u)); return u*u*(3-2*u); };
// Strada della mano da un punto all'altro passando per un terzo: una curva sola, senza spigoli. La distanza dalla spalla si decide a parte (una parabola
// per le tre distanze): così il braccio gira attorno alla spalla restando lungo com'è nei tre punti, invece di accorciarsi a metà strada, e non arriva
// mai del tutto teso (RAGGIO: braccio teso del gioco, ik in pose.js), dove il gomito disegnato diventa nervoso. Senza un punto di passaggio si passa a
// metà fra i due, un poco più in alto (su).
const RAGGIO=0.586;
function strada(da,per,a,s,su){
  const r0=Math.min(norma(da),RAGGIO), r1=Math.min(norma(a),RAGGIO);
  if(!per){ const m=da.map((v,k)=>v/(norma(da)||1)+a[k]/(norma(a)||1)), l=norma(m)||1, q=m.map((v,k)=>v/l*(r0+r1)/2+(k===1?su:k===2?0.02:0)), n=norma(q)||1;
    per=q.map(v=>v/n*(r0+r1)/2); }
  const u=1-s, m=da.map((v,k)=>u*u*v+2*u*s*(2*per[k]-(v+a[k])/2)+s*s*a[k]);
  const lung=r0*u*(1-2*s)+norma(per)*4*s*u+r1*s*(2*s-1), l=norma(m)||1;
  return m.map(v=>v*lung/l);
}
// RIENTRO: la mano è di nuovo in carica a questa parte del recupero. Il resto serve al braccio disegnato, che segue la posa con un piccolo ritardo, per
// essere fermo quando il gesto finisce: così la finta dopo, il tiro o il passaggio partono dalla carica e non da un braccio ancora in viaggio.
export const RIENTRO_VARIANTE=0.8;
// CADUTA_DOLCE: al culmine il corpo del gioco ricade di colpo (la spinta delle gambe del gesto finisce lì); nelle varianti la ricaduta si distende su
// questa parte del ritorno, come nel video, dove il corpo scende insieme al braccio.
export const CADUTA_DOLCE=0.6;
// CADUTA_TEMPO: in una finta corta (a raffica, mezza, mista) quella parte del ritorno dura cinque o sei fotogrammi e la ricaduta tornava brusca: sotto
// questi secondi di gesto la ricaduta prende una parte più lunga del ritorno, fino a tutto.
export const CADUTA_TEMPO=0.5;
// La finta di questo istante. carica: dove sta la mano a braccio carico (lo stile); u: 0 → 1 lungo l'andata (fino al culmine del gioco) oppure lungo il
// ritorno; ritorno: vero dopo il culmine; durata: secondi di gesto dell'intera finta; verso: da che parte va la finta del gioco (+1 dalla parte del
// braccio, −1 dall'altra, 0 dritta): le varianti a gomito piegato si spostano un poco da quella parte, come le finte di sempre.
export function gestoVarianteVista(nome,carica,u,ritorno,durata,verso=0){
  const g=VARIANTI_FINTA[nome], P=PUNTI_FINTA, quanto=Math.max(0.6,Math.min(1,durata/g.tempo));
  const culmine=P[g.culmine], s=ritorno?ease(u/RIENTRO_VARIANTE):ease(u), peso=ritorno?1-s:s;
  const per=P[(ritorno?g.torna:g.va)[0]], da=ritorno?culmine:carica, a=ritorno?carica:culmine;
  const m=strada(da,per,a,s,ritorno?0.07:0.03);
  // un gesto corto resta più vicino alla carica: stessa forma, meno strada
  const mano=m.map((v,k)=>carica[k]+(v-carica[k])*quanto);
  if(!g.diLato&&!g.gambe) mano[2]+=verso*0.05*peso;
  // corpo: affonda a metà andata e sale al culmine (rana), oppure scende insieme alla palla (bassa, corta); torna con il braccio
  // (il corpo del gioco scende da sé appena passato il culmine: l'affondo della variante finisce nel primo quarto del ritorno, se no la bocca va sott'acqua)
  const mezzo=Math.sin(Math.PI*s)**2, tiene=ritorno?1-ease(u/0.25):1;
  const alza=g.gambe ? (ritorno?g.su*peso:-g.giu*mezzo+g.su*ease((s-0.5)/0.5)) : g.su*peso-g.giu*peso*tiene;
  // gambata a rana: le ginocchia si raccolgono larghe nella prima metà dell'andata, gli stinchi frustano in fuori e in giù nella seconda; al ritorno le
  // gambe tornano alla bicicletta
  const gambe=g.gambe?{ peso:ritorno?1-ease((s-0.1)/0.6):ease(s/0.35), spinta:ritorno?1:ease((s-0.45)/0.5) }:null;
  const tratto=Math.max(CADUTA_DOLCE,Math.min(1,CADUTA_TEMPO/durata));
  return { mano, quanto, peso, sostiene:ritorno?1-ease(u/tratto):0, svelto:g.svelto, gomito:g.gomito, palmo:-g.palmo*peso, torace:g.busto*peso, pendenza:(g.gambe&&!ritorno?g.avanti*mezzo:g.gambe?0:g.avanti*peso)*quanto,
    spalle:g.spalle*peso*quanto, alza:alza*quanto, gambe };
}
// GAMBATA A RANA (finta con l'addome). Direzioni di coscia e stinco nel sistema del giocatore (x verso la porta, y su, z in fuori dalla parte di quella
// gamba). raccolta: ginocchia larghe (cosce in fuori e in giù di circa 45°, come nel video a 9,35-9,45 s) e talloni che si avvicinano sotto il corpo;
// spinta: gli stinchi si distendono in giù; distesa: gambe quasi sotto il corpo, ginocchio ancora piegato di 30° e stinco indietro. Nel video gli
// stinchi frustano in fuori e le gambe finiscono a V rovesciata di 40-45° per parte: qui i piedi restano sotto le ginocchia o più dentro, perché le due
// gambe non vanno mai tutte e due in fuori (regola di Ale); le cosce non sono mai più larghe che nella bicicletta del gioco.
export const RANA_VISTA=Object.freeze({ raccoltaCoscia:[0.46,-0.60,0.66], raccoltaStinco:[-0.35,-0.80,-0.35], frustaStinco:[-0.25,-0.93,0.05], distesaCoscia:[0.22,-0.90,0.30], distesaStinco:[-0.26,-0.95,0.06] });
const _a=new THREE.Vector3(), _b=new THREE.Vector3(), _d=new THREE.Vector3(), _q=new THREE.Quaternion(), _qp=new THREE.Quaternion(), _qd=new THREE.Quaternion(), _qg=new THREE.Quaternion();
// gira l'osso verso la direzione data (nel mondo) per la parte «peso»
function punta(osso,figlio,dir,peso){
  osso.getWorldPosition(_a); figlio.getWorldPosition(_b); _b.sub(_a).normalize();
  _qd.setFromUnitVectors(_b,dir); osso.getWorldQuaternion(_q); osso.parent.getWorldQuaternion(_qp);
  osso.quaternion.slerp(_q.premultiply(_qd).premultiply(_qp.invert()),peso);
}
// Sulle ossa, dopo la bicicletta (o la posa registrata di chi tiene TIRO) e prima dell'ultimo passo che liscia gli arti: le due gambe lavorano insieme.
export function gambeRanaVista(R,T){
  const g=T.gambeFinta, O=R.corpo?.ossa; if(!g||!(g.peso>0.001)||!O?.cosciaD) return;
  const G=RANA_VISTA, s=g.spinta, u=1-s;
  R.g.updateWorldMatrix(true,true); R.g.getWorldQuaternion(_qg);
  for(const lato of [1,-1]){
    const coscia=lato>0?O.cosciaD:O.cosciaS, gamba=lato>0?O.gambaD:O.gambaS, piede=lato>0?O.piedeD:O.piedeS;
    _d.set(G.raccoltaCoscia[0]*u+G.distesaCoscia[0]*s,G.raccoltaCoscia[1]*u+G.distesaCoscia[1]*s,lato*(G.raccoltaCoscia[2]*u+G.distesaCoscia[2]*s)).normalize().applyQuaternion(_qg);
    punta(coscia,gamba,_d,g.peso);
    const c=k=>2*G.frustaStinco[k]-(G.raccoltaStinco[k]+G.distesaStinco[k])/2, st=k=>u*u*G.raccoltaStinco[k]+2*u*s*c(k)+s*s*G.distesaStinco[k];
    _d.set(st(0),st(1),lato*st(2)).normalize().applyQuaternion(_qg);
    punta(gamba,piede,_d,g.peso);
  }
}
