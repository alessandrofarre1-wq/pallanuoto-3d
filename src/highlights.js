import { attendiFineBattuta } from './telecronaca/voce-intervallo.js';
import { emettiSegnale } from './telecronaca/segnali.js';
// HIGHLIGHTS (v1.59, Ale: «Sarebbe bello avere alla fine di ogni tempo un replay con gli highlights (tipo i gol, le parate più
// spettacolari, i "quasi" gol)»). Qui stanno le scelte: quali azioni valgono, quante se ne tengono e in che ordine si rivedono.
// Le immagini le conserva grafica/replay-deposito.js, le mostra highlights-regia.js. Solo osservazione: non consuma numeri casuali e
// non cambia tiri, regole o cronometri. Durante gli highlights il mondo è fermo, come nel replay del gol.
import { game } from './stato.js';
import { GH, GW } from './costanti.js';
import { candidatiMigliore } from './pagelle.js';

export const HIGHLIGHTS=Object.freeze({
  // azioni tenute da parte in un tempo e in tutta la partita, e quante se ne rivedono al massimo
  tempo:Object.freeze({gol:4,altre:2}), partita:Object.freeze({gol:3,altre:2}), massimo:5,
  // sotto questo punteggio una parata o un tiro fuori è ordinaria amministrazione
  soglia:50,
  // un tiro fuori è un «quasi gol» se passa a meno di tanto dal palo o dalla traversa (m)
  quasi:0.45,
  // secondi fra il fischio finale e la sigla; durata della sigla prima dello stacco; dissolvenza fra due azioni
  attesaFine:1.3, sigla:0.3, stacco:0.24,
});

const entro=(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a)));
// Quanto conta il momento della partita: finale, risultato in bilico
function momento(f){
  const scarto=Math.abs(f.scarto??9), finale=f.periodo===4;
  return (scarto<=1?6:0)+(finale&&scarto<=1?8:0)+(finale&&f.secondi<=30&&scarto<=1?10:0);
}
const GESTI=new Set(['BEDUINA','SCHIZZO','COLONNELLO','ROVESCIATA','SCIARPA','SOTTO BRACCIO','CONTROTEMPO']);

// Quanto merita un'azione. f: fatti fotografati al momento (tipo, distanza, velocita, volo, tuffo, altezza, palo, ...).
export function valutaAzione(f){
  const m=momento(f);
  if(f.tipo==='gol') return 60+m+(f.contesto==='decisivo'?14:f.contesto==='pareggio'?12:0)+(GESTI.has(f.firma)?16:0)
    +(f.firma==='RIGORE'?-12:0)+(f.palombella?14:0)+12*entro(f.distanza??0,5,9)+(f.legno?10:0);
  if(f.tipo==='parata') return 30+m+(f.rigore?26:0)+(f.doppia?14:0)
    +16*entro(f.tuffo??0,0.35,1.3)                 // quanto ha dovuto spostarsi il portiere
    +14*entro(0.75-(f.volo??1),0,0.45)             // tempo di reazione corto
    +10*entro(f.velocita??0,12,20)
    +10*entro(f.laterale??0,0.7,1.35)              // palla vicina al palo
    +6*entro(f.altezza??0,0.45,0.8)                // sotto la traversa
    +(f.dueMani?(f.trattenuta?26:8)*entro(f.velocita??0,7,14):0);      // v2.31: a due mani, e molto di più se la blocca
  if(f.tipo==='palo'||f.tipo==='traversa') return 54+m+8*entro(f.velocita??0,12,20)+6*entro(f.distanza??0,5,9);
  if(f.tipo==='quasi') return 40+m+18*(1-entro(f.scartoPorta??1,0,HIGHLIGHTS.quasi))+6*entro(f.velocita??0,12,20);
  return 0;
}
// Distanza dalla porta di un pallone che attraversa la linea di fondo fuori dai pali; null se è entrato o è un tiro lontano
export function scartoDallaPorta(y,z){
  const d=Math.hypot(Math.max(0,Math.abs(z)-GW),Math.max(0,y-GH));
  return d>0&&d<=HIGHLIGHTS.quasi?d:null;
}

const gruppo=a=>a.fatti.tipo==='gol'?'gol':'altre';
const meglio=(a,b)=>b.valore-a.valore||a.ordine-b.ordine;
// Le migliori per gruppo. L'ordine finale è quello della partita.
export function scegliMigliori(azioni,limiti,massimo=Infinity){
  const scelte=['gol','altre'].flatMap(g=>azioni.filter(a=>gruppo(a)===g).sort(meglio).slice(0,limiti[g]));
  while(scelte.length>massimo){
    // con troppi gol si rinuncia al meno bello: parate e pali danno varietà al filmato
    const gol=scelte.filter(a=>gruppo(a)==='gol').sort(meglio);
    scelte.splice(scelte.indexOf(gol.length?gol.at(-1):scelte.slice().sort(meglio).at(-1)),1);
  }
  return scelte.sort((a,b)=>a.ordine-b.ordine);
}

let azioni=[], ordine=0, libera=()=>{}, sequenza=null, richiesta=null;
export function registraLiberatore(f){ libera=f; }
function togli(a){ azioni=azioni.filter(x=>x!==a); libera(a); }

// Vale la pena filmare quest'azione? Si chiede prima di copiare le immagini.
export function meritaHighlight(fatti,valore=valutaAzione(fatti)){
  if(fatti.tipo!=='gol'&&valore<HIGHLIGHTS.soglia) return false;
  const g=fatti.tipo==='gol'?'gol':'altre', pari=azioni.filter(a=>a.periodo===fatti.periodo&&gruppo(a)===g);
  return pari.length<HIGHLIGHTS.tempo[g]||valore>Math.min(...pari.map(a=>a.valore));
}
export function aggiungiHighlight({fatti,info,clip,confermata=true}){
  const a={fatti,info,clip,confermata,valore:valutaAzione(fatti),periodo:fatti.periodo,ordine:ordine++}, g=gruppo(a);
  azioni.push(a);
  const pari=azioni.filter(x=>x.periodo===a.periodo&&gruppo(x)===g).sort(meglio);
  for(const x of pari.slice(HIGHLIGHTS.tempo[g])) togli(x);
  return azioni.includes(a)?a:null;
}
export function scartaHighlight(a){ if(azioni.includes(a)) togli(a); }
export function azzeraHighlights(){ for(const a of azioni) libera(a); azioni=[]; ordine=0; sequenza=null; richiesta=null; }
export const elencoHighlights=()=>azioni.slice();

const buone=()=>azioni.filter(a=>a.confermata&&a.clip.valida);
// v1.67: l'azione più bella di un giocatore, un gol o una parata (g: { sigla, num } da pagelle.js)
const DA_PREMIO=new Set(['gol','parata']);
const piuBella=g=>buone().filter(a=>DA_PREMIO.has(a.fatti.tipo)&&a.fascia?.squadra===g.sigla&&a.fascia.numero===g.num).sort(meglio)[0]||null;
// A fine tempo si rivede il tempo appena finito; a fine partita il meglio di tutta la gara. Lo chiede chi conduce la partita
// (partita.js, menu.js) e solo se gioca una persona: le partite simulate non cambiano.
// v1.67: a fine partita l'ultima azione è quella del migliore in acqua (migliore: riga di pagelle.js), se ce n'è una sua da rivedere.
export function richiediHighlights(tipo,periodo=game.period,migliore=null){
  richiesta=null;
  const premio=tipo==='partita'&&migliore?piuBella(migliore):null;
  const scelte=tipo==='partita'?scegliMigliori(buone().filter(a=>a!==premio),HIGHLIGHTS.partita,HIGHLIGHTS.massimo-(premio?1:0)):
    scegliMigliori(buone().filter(a=>a.periodo===periodo),HIGHLIGHTS.tempo,HIGHLIGHTS.massimo);
  if(premio) scelte.push(premio);
  if(scelte.length) richiesta={tipo,periodo,azioni:scelte,premio:premio?migliore:null,attesa:tipo==='partita'?HIGHLIGHTS.attesaFine:0,pazienza:20};
  return !!richiesta;
}
// Dopo un tempo restano solo le azioni che possono finire negli highlights della partita, compresa la più bella di chi per ora è fra i
// tre migliori in acqua: al massimo otto, la memoria non cresce.
function sfoltisci(){
  const tenute=new Set([...scegliMigliori(buone(),HIGHLIGHTS.partita),...candidatiMigliore().map(piuBella)]);
  for(const a of azioni.slice()) if(!tenute.has(a)) togli(a);
}

// ---------- riproduzione ----------
export const highlightsAttivi=()=>!!sequenza;
export const highlightsInCorso=()=>!!(sequenza||richiesta);
// Fra un tempo e l'altro il mondo aspetta la fine del filmato: poi si apre il menu dell'intervallo.
export const trattieniMondoHighlights=()=>!!sequenza||richiesta?.tipo==='tempo';
export const sequenzaHighlights=()=>sequenza;
// Per la telecronaca: legge soltanto.
export const osservaHighlights=()=>sequenza?{id:`${sequenza.id}:${sequenza.indice}`,tipo:sequenza.tipo}:null;

// occupato: c'è ancora il replay di un gol sulla sirena. Restituisce true quando la sequenza parte adesso.
let progressivo=0;
export function avanzaHighlights(dt,occupato=false){
  if(sequenza){ sequenza.eta+=dt; if(['menu','paused'].includes(game.state)) sequenza.salta=true; return false; }
  if(!richiesta) return false;
  if(['menu','paused'].includes(game.state)||(richiesta.tipo==='partita')!==(game.state==='over')){ richiesta=null; return false; }
  if(occupato&&(richiesta.pazienza-=dt)>0) return false;
  richiesta.attesa-=dt;
  if(richiesta.attesa>0) return false;
  if(richiesta.tipo==='partita' && attendiFineBattuta(richiesta)) return false;
  sequenza={id:++progressivo,...richiesta,indice:-1,eta:0,salta:false}; richiesta=null;
  return true;
}
export function chiudiHighlights(){
  const finita=sequenza; sequenza=null; richiesta=null;
  if(finita) sfoltisci();
}
export function saltaHighlights(){
  if(!sequenza)return false;
  if(!sequenza.salta){sequenza.salta=true;emettiSegnale('user_replay_skip');}
  return true;
}
