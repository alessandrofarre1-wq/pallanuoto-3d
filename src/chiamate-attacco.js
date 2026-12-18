// Chiamate in parità: si sceglie il movimento, il passaggio resta del giocatore.
// Il tocco non cambia la strategia salvata né la difesa della squadra.
import { ball, game, goalX, other } from './stato.js';
import { centroAttacco, chiamataAttuale, chiamaEntrata, latoTecnico, occupanteAttacco, sceltaBlocco, sceltaTaglioAla, sceltaUscitaCentro } from './entrate.js';
import { occasioneBoa } from './tiri.js';
import { ENTRATE_REATTIVE as E, SCHEMI_PARITA as SPa } from './taratura.js';

export const CHIAMATE={
  A:{id:'A',nome:'Taglio 3 → 5',breve:'3 → 5',tipo:'Taglio',descrizione:'La Pos. 3 serve la 2 e taglia verso la 5. Leggi il tagliante o l’ala che sale.'},
  B:{id:'B',nome:'Taglio 3 → 1',breve:'3 → 1',tipo:'Taglio',descrizione:'La Pos. 3 serve la 4 e taglia verso la 1. Lato adatto a mancini o tiratori molto abili.'},
  C:{id:'C',nome:'Entrata 2 al palo',breve:'2 al palo',tipo:'Entrata',descrizione:'La Pos. 2 serve la 3 e attacca il palo; un compagno copre lo spazio lasciato.'},
  P:{id:'P',nome:'Blocco e uscita',breve:'Blocco',tipo:'Uscita',descrizione:'L’ala prepara un blocco per l’esterno del suo lato. Poi scegli il tagliante verso il palo oppure il compagno che esce a ricevere. I numeri indicano i posti attuali, non le calotte.'},
  // v1.28 (scelti da Ale): partono subito al tocco, senza il passaggio che apre A, B e C
  U:{id:'U',nome:'Uscita del centro',breve:'Centro',pillola:'Uscita centro',tipo:'Uscita',descrizione:'Il centroboa si allarga verso la palla e si porta dietro il marcatore; l’ala del lato debole entra al centro. Servi chi entra o il centro che esce.'},
  T:{id:'T',nome:'Taglio dell’ala',breve:'Ala',pillola:'Taglio ala',tipo:'Taglio',descrizione:'L’ala lontana dalla palla taglia lungo i 2 metri verso il palo, alle spalle della difesa. Servila mentre arriva.'},
};
export const avvisoChiamata=id=>id==='P'?'aspetta il blocco, poi scegli chi riceve':id==='U'?'servi chi entra al centro':id==='T'?'servi l’ala che taglia':'prepara l’appoggio';
const disponibile=p=>p&&!p.excluded&&!p.uscendo&&!p.isGK;
const pari=t=>!t.players.some(p=>p.excluded)&&!other(t).players.some(p=>p.excluded);

export function opzioniChiamata(t){
  if(!t?.human||game.autoplay||game.possTeam!==t||!pari(t))return [];
  const punto=occupanteAttacco(t,6),destro=occupanteAttacco(t,4),sinistro=occupanteAttacco(t,5),ala=occupanteAttacco(t,2);
  const ids=[];
  if(disponibile(punto)&&disponibile(destro))ids.push('A','C');
  if(disponibile(punto)&&disponibile(sinistro)&&disponibile(ala)&&latoTecnico(punto,ala))ids.push('B');
  if(sceltaBlocco(t))ids.push('P');
  if(sceltaUscitaCentro(t))ids.push('U');
  if(sceltaTaglioAla(t))ids.push('T');
  return ordineLettura(t).filter(id=>ids.includes(id)).map(id=>CHIAMATE[id]);
}
// La zona invita prima a cercare il palo, il pressing il taglio incrociato.
// È un ordine di lettura: corridoio e vantaggio restano verificati in campo.
const ordineLettura=t=>other(t).defPlay===2?['A','B','C','P','U','T']:['C','A','P','B','T','U'];
// v1.28 (Ale: gli schemi a uomini pari «vanno messi a disposizione a rotazione», «3 alla volta, di quelli che si possono chiamare in
// quel momento»): le chiamate stanno in una coda (all'inizio nell'ordine di lettura); a ogni possesso si mostrano le prime
// SCHEMI_PARITA.offerte che si possono chiamare e passano in fondo alla coda. Nello stesso possesso restano le stesse; se una non si può
// più chiamare la sostituisce la prossima della coda. Prima comparivano tutte quelle possibili, sempre le stesse tre o quattro.
export function chiamateInRotazione(t){
  const possibili=opzioniChiamata(t);if(!possibili.length)return [];
  const r=t.rotazioneChiamate??={coda:ordineLettura(t),possT:null,periodo:null,scelte:[]};
  if(r.possT!==game.possT||r.periodo!==game.period)Object.assign(r,{possT:game.possT,periodo:game.period,scelte:[]});
  const ids=possibili.map(c=>c.id),mostrate=r.scelte.filter(id=>ids.includes(id)).slice(0,SPa.offerte);
  for(const id of [...r.coda]){
    if(mostrate.length>=SPa.offerte)break;
    if(ids.includes(id)&&!mostrate.includes(id)){mostrate.push(id);r.scelte.push(id);r.coda=[...r.coda.filter(x=>x!==id),id];}
  }
  return possibili.filter(c=>mostrate.includes(c.id));
}
export function boaServibileAdesso(t){
  const h=ball.holder,b=centroAttacco(t);
  return !!h&&h.team===t&&occasioneBoa(h,b);
}
export function offertaChiamate(t){
  chiamataAttuale(t);
  if(game.state!=='play'||game.penalty||game.rigoriFinali||game.time-game.possT<5.5||game.shot<=4||
    ball.state!=='held'||ball.holder?.team!==t||ball.holder.isGK||
    t.entrataAzione||t.rotazioneCentro||t.players.some(p=>p.cut)||t.chiamataAttacco||
    t.chiamataPossesso?.possT===game.possT&&t.chiamataPossesso.periodo===game.period||boaServibileAdesso(t))return [];
  return chiamateInRotazione(t);
}
export function chiamaAttacco(t,id){
  return opzioniChiamata(t).some(c=>c.id===id)&&chiamaEntrata(t,id);
}
export function etichettaChiamata(t){
  const c=chiamataAttuale(t),tipo=c?.tipo||t.entrataAzione?.chiamata||t.blocco?.chiamata;
  if(!tipo)return null;
  const breve=CHIAMATE[tipo].pillola||CHIAMATE[tipo].breve;
  if(tipo==='P')return c?`${breve} · prepara il blocco`:`${breve} · scegli chi riceve`;
  if(!c)return `${breve} · in azione`;
  if(ball.holder?.team===t&&Math.abs(goalX(t)-ball.holder.x)>E.attacco)return `Avanza · ${breve}`;
  if(ball.holder===c.p)return `${breve} · appoggia alla ${tipo==='A'?2:tipo==='B'?4:3}`;
  return `${breve} · servi la ${tipo==='C'?2:3}`;
}
