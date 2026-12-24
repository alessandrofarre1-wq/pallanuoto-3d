// Chiamate in parità: si sceglie il movimento, il passaggio resta del giocatore.
// Il tocco non cambia la strategia salvata né la difesa della squadra.
import { ball, game, goalX, other } from './stato.js';
import { centroAttacco, chiamataAttuale, chiamaEntrata, occupanteAttacco, postoAttacco, quanteVolte, sceltaBlocco, sceltaSchema } from './entrate.js';
import { controZona } from './lettura-difesa.js';
import { liberatoDalloSchema, occasioneBoa } from './tiri.js';
import { ENTRATE_REATTIVE as E, LETTURA_DIFESA, SCHEMI_PARITA as SPa } from './taratura.js';

export const CHIAMATE={
  A:{id:'A',nome:'Taglio 3 → 5',breve:'3 → 5',tipo:'Taglio',avviso:'passa la palla al 2',descrizione:'Il 3 passa la palla al 2 e nuota verso la porta, dalla parte del 5. Passa a lui se si libera, oppure al 5 che si alza.'},
  B:{id:'B',nome:'Taglio 3 → 1',breve:'3 → 1',tipo:'Taglio',avviso:'passa la palla al 4',descrizione:'Il 3 passa la palla al 4 e nuota verso la porta, dalla parte dell’1. Riesce meglio con un mancino o con un tiratore molto abile.'},
  C:{id:'C',nome:'Entrata 2 al palo',breve:'2 al palo',tipo:'Entrata',avviso:'passa la palla al 3',descrizione:'Il 2 passa la palla al 3 e nuota verso il palo. Un compagno copre il posto che ha lasciato.'},
  P:{id:'P',nome:'Blocco e uscita',breve:'Blocco',tipo:'Uscita',descrizione:'L’1 o il 5 blocca il difensore del compagno vicino. Poi scegli tu a chi passare: a chi va verso il palo o a chi esce a ricevere.'},
  // v1.28 e v1.65: partono subito al tocco, senza il passaggio che apre A, B e C
  U:{id:'U',nome:'Uscita del centro',breve:'Centro',pillola:'Uscita centro',tipo:'Uscita',avviso:'servi chi entra al centro',descrizione:'Il centroboa esce e si incrocia con l’1 o con il 5, quello lontano dalla palla, che entra al centro al suo posto. Passagli la palla appena si sono incrociati.'},
  T:{id:'T',nome:'Incrocio 1-5',breve:'1-5',pillola:'Incrocio 1-5',tipo:'Incrocio',avviso:'servi chi sbuca dall’altra parte',descrizione:'L’1 e il 5 si scambiano il lato davanti alla porta e i loro marcatori si intralciano. Passa la palla a chi resta libero.'},
  I:{id:'I',nome:'Incrocio 1-2',breve:'1-2',pillola:'Incrocio 1-2',tipo:'Incrocio',avviso:'servi chi esce libero dall’incrocio',descrizione:'Dalla parte lontana dalla palla due compagni si scambiano il posto passandosi accanto: uno entra e l’altro esce. Passa la palla a chi resta libero.'},
  G:{id:'G',nome:'Rotazione 1-5-6',breve:'1-5-6',tipo:'Rotazione',avviso:'servi chi entra al centro o il centroboa al palo',descrizione:'L’1 o il 5, quello dalla parte della palla, entra al centro. Il centroboa si sposta al palo lontano e l’altro compagno sale. Passa la palla al primo che si libera.'},
  V:{id:'V',nome:'Taglia e torna',breve:'E torna',pillola:'Taglia e torna',tipo:'Finto taglio',avviso:'servi l’esterno quando torna fuori',descrizione:'Un compagno finge di nuotare verso la porta, si ferma e torna fuori a ricevere per il tiro.'},
  // v1.83 (lettura-difesa.js): si offre solo contro la M
  W:{id:'W',nome:'Doppio centroboa',breve:'Centroboa',pillola:'Doppio centroboa',tipo:'Doppio',avviso:'servi uno dei due davanti alla porta',descrizione:'Contro la zona M entra il 2 o il 4 e resta davanti alla porta con il centroboa. Il 3 prende il suo posto. Fai girare la palla e servi uno dei due al centro.'},
};
export const avvisoChiamata=id=>CHIAMATE[id].avviso||'aspetta il blocco, poi scegli chi riceve';
const disponibile=p=>p&&!p.excluded&&!p.uscendo&&!p.isGK;
const pari=t=>!t.players.some(p=>p.excluded)&&!other(t).players.some(p=>p.excluded);

export function opzioniChiamata(t){
  if(!t?.human||game.autoplay||game.possTeam!==t||!pari(t))return [];
  const punto=occupanteAttacco(t,6),destro=occupanteAttacco(t,4),sinistro=occupanteAttacco(t,5);
  const ids=[];
  if(disponibile(punto)&&disponibile(destro))ids.push('A','C');
  if(disponibile(punto)&&disponibile(sinistro))ids.push('B');
  if(sceltaBlocco(t))ids.push('P');
  for(const id of ['W','U','T','I','G','V'])if(sceltaSchema(t,id))ids.push(id);
  return [...ordineLettura(t),'P'].filter(id=>ids.includes(id)).map(id=>CHIAMATE[id]);
}
// v1.65 «IL MOMENTO GIUSTO» (Ale: «se uno schema viene chiamato nel momento giusto ... le probabilità di fare gol aumentano»): la palla è
// dove lo schema rende di più (a un esterno, Pos. 2 o 4, per U, T, I e G; in mano a chi apre per A, B e C; contro la zona per V) e la difesa non lo ha
// appena visto. Il bottone ha il bordo oro; gli altri si possono chiamare lo stesso.
export function momentoGiusto(t,id){
  const h=ball.holder,emme=other(t).defPlay===3,largo=!!h&&[4,5].includes(postoAttacco(h))&&Math.abs(h.z)>=SPa.dalLato;
  if(!h||h.team!==t||h.isGK||id==='P'||quanteVolte(t,id))return false;
  if(id==='W')return emme;      // v1.83: c'è solo contro la M
  if(id==='V')return emme;
  if(emme)return id==='T'&&!largo;
  if(other(t).defPlay===1&&largo&&controZona(other(t).zona?.n,postoAttacco(h)).includes(id))return true;
  if(other(t).defPlay===1&&'TUG'.includes(id))return false;      // v1.83: contro la zona quelli misurati utili da qui (lettura-difesa.js)
  if(id==='A'||id==='B')return postoAttacco(h)===6;
  if(id==='C')return postoAttacco(h)===4;
  return largo;
}
// La zona invita prima a cercare il palo, il pressing il taglio incrociato.
// È un ordine di lettura: corridoio e vantaggio restano verificati in campo. v1.65: contro la M per ora serve soprattutto «taglia e
// torna» (la zona ha già un uomo su ogni linea di passaggio); contro pressing e uomo «taglia e torna» non libera nessuno e non si offre.
const LETTURE={ 1:['I','U','G','C','T','A','V','B'], 3:['W','V','C','T','I','A','B','G','U'] },CONTRO_UOMO=['A','U','T','B','I','G','C'];
const ordineLettura=t=>LETTURE[other(t).defPlay]||CONTRO_UOMO;
// Tre proposte a rotazione per possesso (il blocco P resta sul quarto tasto: libera un uomo solo una volta su venti). Durante la scelta ogni posto conserva
// il suo schema, tappabile solo finché il movimento è praticabile.
export function chiamateInRotazione(t,possibili=opzioniChiamata(t)){
  if(!possibili.length){
    if(t.rotazioneChiamate)t.rotazioneChiamate.aperta=false;
    return [];
  }
  const r=t.rotazioneChiamate??={coda:ordineLettura(t),scelte:[]};
  if(r.possT!==game.possT||r.periodo!==game.period)
    Object.assign(r,{possT:game.possT,periodo:game.period,scelte:[],aperta:false});
  const lecite=new Set(possibili.map(c=>c.id));
  if(!r.aperta){
    const scelte=r.scelte.filter(id=>lecite.has(id));
    const nuove=r.coda.filter(id=>lecite.has(id)&&!scelte.includes(id)).slice(0,SPa.offerte-scelte.length);
    let prossima=0;
    const posti=r.scelte.map(id=>lecite.has(id)?id:nuove[prossima++]);
    r.scelte=posti.concat(nuove.slice(prossima)).filter(Boolean);
    r.coda=r.coda.filter(id=>!nuove.includes(id)).concat(nuove);
    // v1.83: contro la zona e contro la M uno dei tre è sempre uno schema che serve lì, quello visto meno. Solo quando le proposte si aprono:
    // finché si possono toccare ognuna resta al suo posto, anche se la difesa cambia
    const servono=other(t).defPlay===3?LETTURA_DIFESA.contro.emme:other(t).defPlay===1?LETTURA_DIFESA.contro.zona:'';
    if(servono&&!r.scelte.some(id=>servono.includes(id))){
      const utile=[...servono].filter(id=>lecite.has(id)).sort((a,b)=>quanteVolte(t,a)-quanteVolte(t,b))[0];
      if(utile)r.scelte[0]=utile;
    }
    r.aperta=true;
  }
  return r.scelte.map(id=>lecite.has(id)?CHIAMATE[id]:{...CHIAMATE[id],disabilitata:true});
}
export function boaServibileAdesso(t){
  const h=ball.holder,b=centroAttacco(t);
  return !!h&&h.team===t&&occasioneBoa(h,b);
}
export function offertaChiamate(t){
  chiamataAttuale(t);
  const visibile=game.state==='play'&&!game.penalty&&!game.rigoriFinali&&game.time-game.possT>=5.5&&game.shot>4&&
    ball.state==='held'&&ball.holder?.team===t&&!ball.holder.isGK&&
    !t.entrataAzione&&!t.rotazioneCentro&&!t.players.some(p=>p.cut)&&!t.chiamataAttacco&&
    !(t.chiamataPossesso?.possT===game.possT&&t.chiamataPossesso.periodo===game.period)&&!boaServibileAdesso(t);
  return chiamateInRotazione(t,visibile?opzioniChiamata(t):[]);
}
export function chiamaAttacco(t,id){
  return opzioniChiamata(t).some(c=>c.id===id)&&chiamaEntrata(t,id);
}
export function etichettaChiamata(t){
  const c=chiamataAttuale(t),tipo=c?.tipo||t.entrataAzione?.chiamata||t.blocco?.chiamata;
  if(!tipo)return null;
  const breve=CHIAMATE[tipo].pillola||CHIAMATE[tipo].breve;
  if(tipo==='P')return c?`${breve} · prepara il blocco`:`${breve} · scegli chi riceve`;
  if(!c)return `${breve} · ${ball.holder?.team===t&&liberatoDalloSchema(ball.holder)?'passa ora':'in azione'}`;
  if(ball.holder?.team===t&&Math.abs(goalX(t)-ball.holder.x)>E.attacco)return `Avanza · ${breve}`;
  if(ball.holder===c.p)return `${breve} · passa al ${tipo==='A'?2:tipo==='B'?4:3}`;
  return `${breve} · passa al ${tipo==='C'?2:3}`;
}
