// TRAINING CENTER (v1.71, Ale: «training center con delle sfide», divise «in tecnica e tattica»; «parti con le sei sfide»; v1.72:
// «procedi con le altre sfide»; v1.76: Palla a fianco; v1.83: Contro la zona M, «può nascere anche la sfida contro la M»;
// v1.84: Dribbling). Qui ci sono
// solo l'elenco, i punti, le stelle e i record: nessun disegno e nessun numero casuale. Le scene in campo, con le regole della partita
// vera, stanno in sfide.js; le schermate e il salvataggio in allenamento-vista.js. Distanze e tempi: ALLENAMENTO in taratura.js.
// stelle: i punti che servono per una, due e tre stelle (misurati con strumenti/sonda-sfide.mjs).
import { ALLENAMENTO as A } from './taratura.js';

export const SFIDE=Object.freeze([
  { id:'rigori', gruppo:'tecnica', nome:'Rigori', cosa:'Dieci tiri dai 5 metri', obiettivo:'Tieni TIRO, mira e rilascia con l’anello stretto', tentativi:10, massimo:10, stelle:[5,7,9] },
  { id:'porta', gruppo:'tecnica', nome:'In porta', cosa:'Una parata vale 1, 2 se è a due mani', obiettivo:'Leggi il busto, tuffati sul verde', tentativi:10, massimo:20, stelle:[3,6,9], punti:true },
  { id:'finta', gruppo:'tecnica', nome:'Finta e tiro', cosa:'Tu contro il portiere, dieci volte', obiettivo:'Un gol vale 1, 2 se il portiere ha abboccato', tentativi:10, massimo:20, stelle:[6,10,14], punti:true },
  { id:'dribbling', gruppo:'tecnica', nome:'Dribbling', cosa:'Con il dribbling il gol vale 2', obiettivo:'Vai verso di lui, poi SPRINT da un lato', tentativi:10, massimo:20, stelle:[2,5,9], punti:true },
  { id:'volo', gruppo:'tecnica', nome:'Tiro al volo', cosa:'Un gol vale 1, 2 se tiri al volo', obiettivo:'PASSA, poi TIRO mentre la palla arriva', tentativi:10, massimo:20, stelle:[7,11,15], punti:true },
  { id:'palombella', gruppo:'tecnica', nome:'Palombella', cosa:'Un gol vale 1, 2 se scavalchi il portiere', obiettivo:'Avvicinati: PALOMB. quando il portiere è uscito', tentativi:10, massimo:20, stelle:[5,9,13], punti:true },
  { id:'alza', gruppo:'tecnica', nome:'Alza e tira', cosa:'Dieci tiri liberi da fuori dei 6 metri', obiettivo:'Al fischio TIRO subito: il portiere sta tornando a posto', tentativi:10, massimo:10, stelle:[2,4,6] },
  { id:'boa', gruppo:'tecnica', nome:'Beduina e sciarpa', cosa:'Un gol vale 2, un’espulsione 1', obiettivo:'Spalle alla porta: TIRO prima che ti chiuda', tentativi:10, massimo:20, stelle:[7,11,15], punti:true },
  { id:'contrasto', gruppo:'tecnica', nome:'Contrasto', cosa:'Vale 1 se non tira, 2 se rubi la palla', obiettivo:'CONTRASTA con calma: tre tocchi di fila sono fallo', tentativi:10, massimo:20, stelle:[5,8,12], punti:true, difendi:true },
  { id:'fianco', gruppo:'tecnica', nome:'Palla a fianco', cosa:'Vale 1 se non tira, 2 se rubi la palla', obiettivo:'Nuota alla sua altezza: CONTRASTA quando si accende d’oro', tentativi:10, massimo:20, stelle:[6,11,15], punti:true, difendi:true },
  { id:'uomo', gruppo:'tattica', nome:'Uomo in più', cosa:'Cinque superiorità di 18 secondi', obiettivo:'Segna prima che rientri l’espulso', tentativi:5, massimo:5, stelle:[2,3,4] },
  { id:'meno', gruppo:'tattica', nome:'Uomo in meno', cosa:'Cinque inferiorità di 18 secondi', obiettivo:'Resisti finché rientra l’espulso', tentativi:5, massimo:5, stelle:[1,2,3], difendi:true },
  { id:'controfuga', gruppo:'tattica', nome:'Controfuga', cosa:'Tre volte 2 contro 1, tre volte 3 contro 2', obiettivo:'Segna prima che rientrino', tentativi:6, massimo:6, stelle:[2,3,5] },
  { id:'rientro', gruppo:'tattica', nome:'Rientro in difesa', cosa:'Tre volte 1 contro 2, tre volte 2 contro 3', obiettivo:'Non farli segnare: i compagni rientrano', tentativi:6, massimo:6, stelle:[2,3,4], difendi:true },
  { id:'schemi', gruppo:'tattica', nome:'Schemi', cosa:'Un gol vale 1, 2 se nasce dallo schema', obiettivo:'Scegli uno schema e servi chi si libera', tentativi:5, massimo:10, stelle:[1,3,5], punti:true },
  { id:'centro', gruppo:'tattica', nome:'Palla alla boa', cosa:'Gol passando dalla boa 2, espulsione 1', obiettivo:'Servi il centroboa quando è libero', tentativi:6, massimo:12, stelle:[4,6,9], punti:true },
  { id:'emme', gruppo:'tattica', nome:'Contro la zona M', cosa:'Gol da vicino 2, da lontano o espulsione 1', obiettivo:'Chiama il doppio centroboa, poi fai girare la palla', tentativi:6, massimo:12, stelle:[2,4,6], punti:true },
  { id:'ultimo', gruppo:'tattica', nome:'Ultimo attacco', cosa:'Sotto di un gol, 20 secondi, cinque volte', obiettivo:'Pareggia prima della sirena', tentativi:5, massimo:5, stelle:[1,2,3] },
].map(s=>Object.freeze({ ...s, stelle:Object.freeze(s.stelle) })));
export const GRUPPI=Object.freeze([['tecnica','Tecnica'],['tattica','Tattica']]);
export const trovaSfida=id=>SFIDE.find(s=>s.id===id)||null;

export const stelleDi=(s,punti)=>s.stelle.filter(x=>punti>=x).length;
/** Quanti punti mancano alla stella successiva; 0 quando ci sono tutte e tre. */
export const mancaAllaProssima=(s,punti)=>Math.max(0,(s.stelle[stelleDi(s,punti)]??punti)-punti);
/** Il risultato a parole: «7 su 10», per Finta e tiro «12 punti su 20». */
export const risultato=(s,punti)=>s.punti?`${punti} ${punti===1?'punto':'punti'} su ${s.massimo}`:`${punti} su ${s.massimo}`;

/** Il portiere è saltato su una finta di questo tentativo (abboccaT lo scrive il gioco, regole.js doFake). */
export const portiereAbbocca=(S,portiere)=>(portiere?.abboccaT||0)>=S.t0;
// Quanto vale un gol e che cosa scrivere accanto, sfida per sfida (S: che cosa si è fatto nel tentativo, sfide.js guarda).
const GOL={
  finta:(S,portiere)=>portiereAbbocca(S,portiere)?[2]:[1,'senza finta'],
  volo:S=>S.gesto?.volo?[2,'al volo']:[1,'non al volo'],
  dribbling:S=>S.saltato?[2]:[1,'senza dribbling'],
  palombella:S=>S.gesto?.lob?[2]:[1,'senza palombella'],
  boa:()=>[2],
  schemi:S=>S.schema?[2,'dallo schema']:[1,'senza schema'],
  centro:S=>S.dallaBoa?[2]:[0,'non è passata dalla boa'],
  emme:S=>S.gesto?.metri<A.emme.vicino?[2]:[1,'da lontano'],
};
/** v2.31: quanto vale un rigore della serie in «Rigori» (chi tira) e in «In porta» (chi para; con due mani, bloccata o respinta, il doppio). */
export const valoreRigore=(id,r)=>id==='porta'?r.gol?0:r.dueMani?2:1:+r.gol;
export const valoreGol=(S,portiere)=>GOL[S.id]?.(S,portiere)[0]??1;
/** Al posto del punteggio della partita, la scritta «GOL!» dice quanto vale nella sfida (regole.js, goalScored). */
export function esitoGolSfida(S,portiere,squadra=0){
  if(!S||S.fase!=='gioco') return null;
  if(squadra===1) return 'gol subito';
  if(trovaSfida(S.id).punti){ const [n,perche]=GOL[S.id](S,portiere); return [`${n} ${n===1?'punto':'punti'}`,perche].filter(Boolean).join(' · '); }
  return S.id==='ultimo'?'pareggio!':`${S.punti+1} su ${S.totale}`;
}

export const VERSIONE=1;
export const provaVuota=()=>({ versione:VERSIONE, sfide:{} });
const intero=n=>Number.isInteger(n)&&n>=0;
/** Un salvataggio rovinato o di un'altra versione non blocca il gioco; una sfida sconosciuta o con numeri impossibili si lascia perdere. */
export function salvatoValido(v){
  const r=provaVuota();
  if(!v||v.versione!==VERSIONE||!v.sfide||typeof v.sfide!=='object') return r;
  for(const s of SFIDE){ const x=v.sfide[s.id]; if(x&&intero(x.record)&&x.record<=s.massimo&&intero(x.volte)&&x.volte>0) r.sfide[s.id]={ record:x.record, volte:x.volte, quando:x.quando||null }; }
  return r;
}
/** Una sfida finita: { salvato, stelle, record (è il nuovo primato), prima (il primato di prima, null alla prima volta), manca }. */
export function aggiungiProva(vecchio,{ id, punti, quando=null }){
  const s=trovaSfida(id), salvato=structuredClone(vecchio), x=salvato.sfide[id], prima=x?.record??null;
  const record=prima===null?punti>0:punti>prima;
  salvato.sfide[id]={ record:Math.max(prima??0,punti), volte:(x?.volte||0)+1, quando:record||!x?quando:x.quando };
  return { salvato, stelle:stelleDi(s,punti), record, prima, manca:mancaAllaProssima(s,punti) };
}
/** Tutte le stelle guadagnate, contate sui record. */
export const stelleTotali=salvato=>SFIDE.reduce((n,s)=>n+(salvato.sfide[s.id]?stelleDi(s,salvato.sfide[s.id].record):0),0);
