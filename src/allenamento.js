// TRAINING CENTER (v1.71, Ale: «training center con delle sfide», divise «in tecnica e tattica»; «parti con le sei sfide»). Qui ci sono
// solo l'elenco, i punti, le stelle e i record: nessun disegno e nessun numero casuale. Le scene in campo, con le regole della partita
// vera, stanno in sfide.js; le schermate e il salvataggio in allenamento-vista.js. Distanze e tempi: ALLENAMENTO in taratura.js.
// stelle: i punti che servono per una, due e tre stelle (misurati con strumenti/sonda-sfide.mjs).
export const SFIDE=Object.freeze([
  { id:'rigori', gruppo:'tecnica', nome:'Rigori', cosa:'Dieci tiri dai 5 metri', obiettivo:'Segna più rigori che puoi', tentativi:10, massimo:10, stelle:[5,7,9] },
  { id:'porta', gruppo:'tecnica', nome:'In porta', cosa:'Dieci rigori da parare', obiettivo:'Non farli segnare', tentativi:10, massimo:10, stelle:[2,3,5] },
  { id:'finta', gruppo:'tecnica', nome:'Finta e tiro', cosa:'Tu contro il portiere, dieci volte', obiettivo:'Un gol vale 1, 2 se il portiere ha abboccato', tentativi:10, massimo:20, stelle:[6,10,14], punti:true },
  { id:'uomo', gruppo:'tattica', nome:'Uomo in più', cosa:'Cinque superiorità di 18 secondi', obiettivo:'Segna prima che rientri l’espulso', tentativi:5, massimo:5, stelle:[2,3,4] },
  { id:'controfuga', gruppo:'tattica', nome:'Controfuga', cosa:'Tre volte 2 contro 1, tre volte 3 contro 2', obiettivo:'Segna prima che rientrino', tentativi:6, massimo:6, stelle:[2,3,5] },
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
/** Al posto del punteggio della partita, la scritta «GOL!» dice quanto vale nella sfida (regole.js, goalScored). */
export function esitoGolSfida(S,portiere){
  if(!S||S.fase!=='gioco') return null;
  if(trovaSfida(S.id).punti) return portiereAbbocca(S,portiere)?'2 punti':'1 punto · senza finta';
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
