// L'ATTACCO LEGGE LA DIFESA (v1.83, Ale 24/12: «Attacco contro pressing, zone e zona M»). Principi dal documento di Dustin Litvak mandato da
// Ale il 23/12, a parole nostre e con i nomi del manuale FIN (docs/riferimenti/manuali-fin-e-majoni.md, sezione 6; LETTURA_DIFESA in
// taratura.js). Prima l'attacco schierato faceva le stesse cose contro ogni difesa.
// - ZONA: si entra dalla parte lontana dalla palla, dove i difensori abbassati non sono di fronte (schemi I, U e G, che liberano un uomo
//   una volta su due con la palla al 2 o al 4). Il centroboa si tira indietro, così chi lo copre ha più acqua da difendere, e chi riceve
//   avanza finché non gli escono.
// - ZONA A M: non si tira presto dal 3. Il 2 o il 4 entra e resta davanti alla porta con il centroboa, il 3 prende il suo posto (schema W,
//   «doppio centroboa»): la M non ha più nessuno da lasciare libero e si finisce da vicino.
// Vale per il computer e, quando li chiama Ale, per la sua squadra. Nessuna probabilità di gol aggiunta: cambiano solo i posti.
import { avviaSchemaParita, centroAttacco, contatoreSchemi, occupanteAttacco, postoAttacco, quanteVolte } from './entrate.js';
import { paritaPiena } from './ia.js';
import { giroCompiuto, pianoAttacco } from './ritmo-attacco.js';
import { ball, ctrl, game, goalX, other } from './stato.js';
import { LETTURA_DIFESA as L } from './taratura.js';

const disponibile=p=>p&&!p.isGK&&!p.excluded&&!p.uscendo;

// ---------- SCHEMI CONTRO LA ZONA ----------
// In ordine, secondo la zona e chi ha la palla (posto 4 = il 2, posto 5 = il 4). Con la zona 2 e la palla al 2 il centroboa è coperto
// davanti e chi gli passa accanto non si libera: restano i due incroci.
export const controZona=(n,posto)=>n===2&&posto===4?L.contro.zona2:L.contro.zona;

// ---------- DOPPIO CENTROBOA ----------
// Chi entra: il 2 o il 4 lontano dalla palla; con la palla al 3 quello dalla parte dove il centroboa non è. Torna il suo posto nello schema.
export function chiEntra(t){
  const h=ball.holder;if(!h||h.team!==t||h.isGK)return null;
  const z=h.z*t.dir,lati=z>L.lato?[5,4]:z<-L.lato?[4,5]:(centroAttacco(t)?.z??0)*t.dir>0?[5,4]:[4,5];
  return lati.find(i=>{const p=occupanteAttacco(t,i);return disponibile(p)&&p!==h&&(p!==ctrl||game.autoplay);})??null;
}
export function formaDoppio(t,dentro,side){ t.doppio={dentro,side,possT:game.possT,periodo:game.period}; }
export function doppio(t){
  const d=t.doppio;if(!d)return null;
  if(game.possTeam!==t||d.possT!==game.possT||d.periodo!==game.period||!paritaPiena(t)||!disponibile(d.dentro)||t.contro){ t.doppio=null;return null; }
  return d;
}
export const dentroDoppio=t=>doppio(t)?.dentro??null;
// Posti dell'attacco con due davanti alla porta: [metri dalla porta, metri di lato]. null = il posto di sempre (i due larghi sui 2 metri).
export function postoDoppio(p,posto){
  const d=doppio(p.team);if(!d)return null;
  if(p===d.dentro)return [L.doppio.porta[0],d.side*L.doppio.porta[1]];
  return posto===4||posto===5?[L.doppio.esterno[0],(posto===4?1:-1)*L.doppio.esterno[1]]:null;
}

// ---------- IL COMPUTER SCEGLIE ----------
// La difesa si riconosce dopo L.legge s. Contro la M un doppio centroboa per azione; contro la zona prima si fa
// girare la palla (GIRO_PALLA), poi un'entrata e, se c'è tempo, un'altra dopo L.ogni s.
// Chi ripete sempre la stessa cosa viene letto (LETTURA_SCHEMI): se la difesa l'ha appena vista due volte si cambia schema.
function letta(t){
  const o=other(t),k=o.defPlay===1?'z'+(o.zona?.n??0):o.defPlay,l=t.lettura;
  if(!l||l.k!==k||l.possT!==game.possT){ t.lettura={k,possT:game.possT,da:game.time};return false; }
  return game.time-l.da>=L.legge;
}
export function schemaControDifesa(t){
  const h=ball.holder,o=other(t),emme=o.defPlay===3;
  if(t.human&&!game.autoplay||game.state!=='play'||game.possTeam!==t||o.defPlay!==1&&!emme||!letta(t))return false;
  if(t.contro||t.blocco||t.entrataAzione||t.rotazioneCentro||t.chiamataAttacco||t.preparaEntrata||doppio(t)||t.players.some(p=>p.cut)||!paritaPiena(t)||
    ball.state!=='held'||!h||h.team!==t||h.isGK||h.freeThrow||h===centroAttacco(t)||Math.abs(goalX(t)-h.x)>L.palla||pianoAttacco(t).chiusura<L.tempo)return false;
  const c=contatoreSchemi(t),posto=postoAttacco(h);
  if(c.n>=L.massimo||game.time<c.ultimo+L.ogni||!emme&&(posto!==4&&posto!==5||!giroCompiuto(t)))return false;
  const elenco=emme?L.contro.emme:controZona(o.zona?.n,posto);
  const ordine=elenco.split('').map((id,i)=>({id,v:quanteVolte(t,id)*10+i})).sort((a,b)=>a.v-b.v);
  return ordine.some(({id})=>avviaSchemaParita(t,id,false));
}
// Contro la zona e con il doppio centroboa chi riceve avanza verso la porta finché un difensore non gli esce: obbliga chi si è abbassato a scegliere.
export function avanzaControZona(p,dGoal){
  const t=p.team,o=other(t),A=L.avanza;
  if(o.defPlay!==1&&!doppio(t)||t.contro||!paritaPiena(t)||p.freeThrow||p===centroAttacco(t)||p===dentroDoppio(t)||dGoal<A.finoA||dGoal>A.da)return null;
  const gx=goalX(t),ux=(gx-p.x)/dGoal,uz=-p.z/dGoal;
  for(const d of o.players){
    if(d.isGK||d.excluded||d.uscendo)continue;
    const dx=d.x-p.x,dz=d.z-p.z,l=Math.hypot(dx,dz);
    if(l<A.spazio&&(dx*ux+dz*uz)>0)return null;      // gli sono già usciti: si gioca da qui
  }
  return {x:p.x+ux*A.passo,z:p.z+uz*A.passo,sprint:false,slancio:true};
}
