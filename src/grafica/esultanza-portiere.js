// ESULTANZA DEL PORTIERE DOPO UNA PARATA (v1.82, scelta da Ale il 24/12). Dopo una parata difficile il portiere si gode il momento con le due
// esultanze registrate per lui (pugno e urlo, oppure braccia larghe), che prima si vedevano solo sui gol decisivi. Solo quando il pericolo è
// passato: palla a un compagno o gioco fermo, lui senza palla e fermo tra i pali; se gli avversari la riprendono smette subito.
// Solo disegno: legge la partita e non la cambia. Quanto vale una parata lo dice il punteggio degli highlights (highlights-regia.js).
import { ball, fight, game } from '../stato.js';
import { ascoltatori } from '../cronaca.js';

// valore: da quanto vale una parata per esultare (circa una su quattro, tre volte a partita in due), urlo: da quanto vale il pugno; ritardo: s dopo la parata; entro: s
// entro cui il pericolo deve passare; durata: s di esultanza; lontana: m a cui deve essere la palla; minaccia: m entro cui un avversario
// con la palla è un pericolo. v2.31 (Ale: «ha anche senso far esultare il portiere una volta che la palla è al sicuro»): un tiro vero bloccato con due mani
// (oltre «forte» m/s) si festeggia sempre, con il pugno, appena l'ha passata a un compagno: per questo ha «bloccata» s invece di «entro»
export const ESULTA_PARATA=Object.freeze({ valore:60, urlo:72, serie:75, ritardo:0.25, entro:4, bloccata:8, forte:9, durata:2.1, lontana:3, minaccia:9 });

ascoltatori.push((tipo,_testo,n)=>{
  if(tipo==='parata'&&n?.extra?.esitoConfermato&&n.p?.isGK&&ball.contattoPortiere)
    n.p.parataDaFesteggiare={ contatto:ball.contattoPortiere, t:game.time, da:null, serie:!!(game.rigoriFinali||game.sfida) };
});
const impegnato=p=>p.excluded||p.uscendo||p.charging||p.act&&!p.act.done||ball.holder===p||!!p.tentativoPortiere?.attiva||ball.inRete;
const vicina=p=>Math.hypot(ball.x-p.x,ball.z-p.z)<ESULTA_PARATA.lontana;
// un avversario con la palla davanti alla porta: anche a gioco fermo non è il momento
const minaccia=p=>!!ball.holder&&ball.holder.team!==p.team&&Math.hypot(ball.x-p.x,ball.z-p.z)<ESULTA_PARATA.minaccia;
// si comincia quando il pericolo è passato: palla in mano a un compagno, oppure gioco fermo
function tranquillo(p){
  if(impegnato(p)||(p.oriz||0)>0.3) return false;
  if(game.rigoriFinali||game.sfida&&game.sfida.fase!=='gioco') return true;
  if(game.state==='stop') return !minaccia(p);
  return game.state==='play'&&!fight.active&&ball.holder?.team===p.team&&!vicina(p);
}
// si smette prima del tempo se la palla torna agli avversari o vicino a lui, o se deve nuotare
const pericolo=p=>impegnato(p)||!game.rigoriFinali&&!game.sfida&&minaccia(p)||(p.oriz||0)>0.7||game.state==='play'&&!game.rigoriFinali&&!game.sfida&&(ball.holder&&ball.holder.team!==p.team||vicina(p)||ball.kind==='shot'&&ball.state==='flight');
// { tempo, gol, contestoGol, portiere } per applicaEsultanzaRegistrata, oppure null
export function esultaParata(p){
  const E=ESULTA_PARATA, f=p.parataDaFesteggiare; if(!f||!p.isGK) return null;
  const presa=f.contatto?.dueMani&&f.contatto.presa&&f.contatto.velocita>E.forte;
  if(presa&&game.rigoriFinali){ p.parataDaFesteggiare=null; return null; }      // la palla è ancora fra le sue mani: la alza (due-mani-vista.js)
  const v=Math.max(presa?E.urlo:0,f.serie?E.serie:p.grandeParata&&p.grandeParata.contatto===f.contatto?p.grandeParata.valore:0);
  if(v<E.valore||game.time<f.t) { p.parataDaFesteggiare=null; return null; }
  if(f.da===null){
    if(game.time-f.t>(presa?E.bloccata:E.entro)){ p.parataDaFesteggiare=null; return null; }
    if(game.time-f.t<E.ritardo||!tranquillo(p)) return null;
    f.da=game.time;
  }
  if(game.time-f.da>E.durata||pericolo(p)){ p.parataDaFesteggiare=null; return null; }
  return { tempo:game.time-f.da, gol:'parata'+f.t, contestoGol:v>=E.urlo?'decisivo':'ordinario', portiere:true, parata:true };
}
