// Strategie dell'allenatore: dati condivisi da editor e IA, senza dipendenze dalla scena.
import { FORM, FORM_UP } from './costanti.js';

const KEY='pallanuoto-schema-v041', KEY_PERSONALE='pallanuoto-schema-personale';
const clone = value => JSON.parse(JSON.stringify(value));
const base = FORM.slice(1).map(p=>[...p]), up=FORM_UP.slice(1).map(p=>[...p]);
// Numeri di posizione richiesti da Ale, guardando la porta avversaria.
// Sono etichette: indici dei giocatori, coordinate e numero di calotta restano distinti.
// Il 4–2 nominale usa già 2,1 m sui pali (vincolo area di porta) e 5,2 m fuori.
export const POSIZIONI_PARITA=Object.freeze([null,6,1,5,2,4,3]);
export const POSIZIONI_SUPERIORITA=Object.freeze([null,5,1,4,2,3,6]);
// v1.81 (Ale: «le posizioni "Mezzo" "Punto" che cosa sono? … non ti devi inventare le cose»): i posti si chiamano con il numero, come nel
// manuale FIN («ritorna a zona da posizione −2»). Accanto c'è soltanto dove stanno in acqua, guardando la porta avversaria.
const NOMI_PARITA=['','Centroboa','A destra, sui 2 metri','A sinistra, sui 2 metri','A destra, fuori','A sinistra, fuori','Al centro, fuori'];
const NOMI_SUPERIORITA=['','Palo destro','A destra, sui 2 metri','A sinistra, sui 2 metri','A destra, sui 5 metri','A sinistra, sui 5 metri','Palo sinistro'];
export function numeroPosizione(i,superiorita=false){
  return (superiorita?POSIZIONI_SUPERIORITA:POSIZIONI_PARITA)[i]??null;
}
export function nomePosizione(i,superiorita=false){
  const numero=numeroPosizione(i,superiorita);
  return numero===null?'Posto non assegnato':`Posizione ${numero} · ${(superiorita?NOMI_SUPERIORITA:NOMI_PARITA)[i]}`;
}
export const PERIMETRO=Object.freeze([2,4,6,5,3]);
// v1.81 (Ale: «"Arco e appoggi" cosa vuol dire?»): nomi presi da Ale («giro palla») e dal manuale FIN (entrate, incroci, passaggio al
// centroboa); la descrizione dice con frasi intere che cosa fa la squadra in acqua. «pali» resta per i piani già salvati e non si propone più:
// in parità era il giro palla con più cambi di lato, che ora si sceglie in «Modifica il piano».
export const SCHEMI_PRESET=[
  {id:'arco',nome:'Giro palla',descrizione:'La palla gira fra gli esterni finché si libera il centroboa o si apre un tiro.',attacco:clone(base),superiorita:clone(up),difesa:2,aiuti:[4,5],entrata:0,passaggi:'vicini'},
  {id:'entrata',nome:'Entrata del 2',descrizione:'Il 2 nuota verso la porta per ricevere vicino al palo.',attacco:clone(base),superiorita:clone(up),difesa:2,aiuti:[4,5],entrata:4,passaggi:'equilibrati'},
  {id:'incrocio',nome:'Incrocio 2-4',descrizione:'Il 2 e il 4 si scambiano il lato, poi il 4 nuota verso la porta.',attacco:base.map((p,i)=>[p[0],i===3||i===4?-p[1]:p[1]]),superiorita:clone(up),difesa:2,aiuti:[4,5],entrata:5,passaggi:'equilibrati'},
  {id:'boa',nome:'Palla al centroboa',descrizione:'Gli esterni si allargano e servono il centroboa appena possono.',attacco:base.map((p,i)=>i===0?[2.6,0]:[Math.min(10,p[0]*1.08),p[1]*1.1]),superiorita:clone(up),difesa:1,aiuti:[4,5],entrata:0,passaggi:'equilibrati'},
  {id:'pali',nome:'Giro palla da un lato all’altro',descrizione:'La palla passa spesso da un lato all’altro per spostare la difesa.',attacco:clone(base),superiorita:clone(up),difesa:3,aiuti:[2,3,4,5],entrata:0,passaggi:'rapidi'},
  {id:'falso-centro',nome:'Il 3 fa il centroboa',descrizione:'Il 3 va davanti alla porta. Se lo marca il più forte, lascia il posto al centroboa.',attacco:base.map((p,i)=>[...base[i===0?5:i===5?0:i]]),superiorita:clone(up),difesa:2,aiuti:[4,5],entrata:0,passaggi:'equilibrati'}
];
// nomi dei piani fino alla v1.80: chi ne ha modificato uno senza cambiargli nome lo ritrova come «Il mio piano»
const NOMI_VECCHI=['Arco e appoggi','Entrata e copertura','Incrocio dei lati','Centro e scarico','Pali in movimento','Falso centro','La mia strategia'];
export const NOME_PERSONALE='Il mio piano';

function posizioni(value){
  if(!Array.isArray(value)||value.length!==6) return null;
  const result=[];
  for(const p of value){
    if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)) return null;
    const z=Math.max(-8.8,Math.min(8.8,p[1]));
    // Posizioni iniziali fuori dall'area di porta. L'IA può poi avanzare dietro la palla.
    const d=Math.max(Math.abs(z)<3.58?2.1:1,Math.min(10,p[0]));
    result.push([Math.round(d*100)/100,Math.round(z*100)/100]);
  }
  return result;
}
export function validaSchema(input){
  if(!input||typeof input!=='object') return null;
  const attacco=posizioni(input.attacco),superiorita=posizioni(input.superiorita);
  if(!attacco||!superiorita||!Number.isInteger(input.difesa)||input.difesa<0||input.difesa>3||
    !Number.isInteger(input.entrata)||input.entrata<0||input.entrata>6||
    !['vicini','equilibrati','rapidi'].includes(input.passaggi)||!Array.isArray(input.aiuti)||
    !input.aiuti.every(i=>Number.isInteger(i)&&i>=1&&i<=6)) return null;
  const preset=SCHEMI_PRESET.find(p=>p.id===input.id);
  let nome=typeof input.nome==='string'?input.nome.trim().slice(0,40):'';
  if(!nome) return null;
  if(preset) nome=preset.nome; else if(NOMI_VECCHI.includes(nome)) nome=NOME_PERSONALE;
  return {id:typeof input.id==='string'?input.id.slice(0,40):'personale',nome,
    descrizione:preset?preset.descrizione:typeof input.descrizione==='string'?input.descrizione.slice(0,240):'',
    attacco,superiorita,difesa:input.difesa,aiuti:[...new Set(input.aiuti)],entrata:input.entrata,passaggi:input.passaggi,
    // v1.17 (spunto C di Ale): difesa di emergenza quando il centroboa avversario passa davanti al suo marcatore: zona a M (3) o
    // rientro (1, la zona «aiuta e torna»: un compagno rientra sul centro). Le strategie salvate prima non l'hanno: zona a M.
    emergenza:input.emergenza===1?1:3,
    // v1.75: quale zona del manuale (1-4) quando si difende a zona; 0 = la sceglie il gioco secondo i tiratori avversari (zona-mista.js)
    zona:[1,2,3,4].includes(input.zona)?input.zona:0};
}
export function copiaSchema(idOrSchema='arco'){
  const source=typeof idOrSchema==='string'?SCHEMI_PRESET.find(s=>s.id===idOrSchema):idOrSchema;
  return source?validaSchema(source):null;
}
export function caricaSchema(){
  try{ const s=validaSchema(JSON.parse(localStorage.getItem(KEY))); if(s) return s; }catch{ /* storage non disponibile */ }
  return copiaSchema('arco');
}
export function salvaSchema(schema){
  const s=validaSchema(schema); if(!s) return false;
  try{
    localStorage.setItem(KEY,JSON.stringify(s));
    if(s.id==='personale') localStorage.setItem(KEY_PERSONALE,JSON.stringify(s));
    return true;
  }catch{ return false; }
}
// v1.81: il piano fatto da Ale resta da parte anche quando se ne sceglie uno già pronto. Null se non ne ha mai fatto uno.
export function caricaPersonale(){
  for(const chiave of [KEY,KEY_PERSONALE]) try{ const s=validaSchema(JSON.parse(localStorage.getItem(chiave))); if(s?.id==='personale') return s; }catch{ /* storage non disponibile */ }
  return null;
}
// «Annulla le modifiche»: torna il piano personale che c'era quando si è aperta la scheda (o nessuno).
export function ripristinaPersonale(schema){
  try{ if(schema) localStorage.setItem(KEY_PERSONALE,JSON.stringify(schema)); else localStorage.removeItem(KEY_PERSONALE); }catch{ /* storage non disponibile */ }
}
export function applicaSchema(team,schema){
  const s=validaSchema(schema); if(!team||!s) return false;
  team.schema=s; team.atkPlay=s.id==='boa'?3:s.id==='incrocio'?2:s.entrata?1:0; team.defPlay=s.difesa; team.emergenza=s.emergenza; team.zonaScelta=s.zona;
  team.cross=s.id==='incrocio'; team.schemaStato=null; team.aiutoStato=null; team.copertura=null; team.postiAssegnati=null; team.postiT=-1;
  for(const p of team.players||[]){ p.cut=null; p.appoggio=null; }
  return true;
}
export const schemaSquadra = team => team.schema||SCHEMI_PRESET[0];
// L'arco è aperto: le due ali non sono vicine passando attraverso la porta.
export function viciniPerimetro(a,b,superiorita=false){
  const ordine=superiorita?[2,4,5,3]:PERIMETRO;
  const ia=ordine.indexOf(a),ib=ordine.indexOf(b);
  return ia>=0&&ib>=0&&Math.abs(ia-ib)===1;
}
