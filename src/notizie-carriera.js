// NOTIZIE DELLA CARRIERA (v2.79, Ale 29/12: «news durante la stagione»). Solo fatti che la carriera salvata contiene già: risultati e
// classifica, convocazioni, infortuni, mercato e quello che fa l'atleta. Niente è inventato e niente si salva: ricaricare non cambia
// l'elenco e una carriera cominciata prima ha già le sue notizie. Una notizia è una riga da disegnare, non una frase:
// { settimana, sopra, partita | squadra | da + a | testo, destra, nuova }. Si vedono quelle fino alla prossima gara dell'atleta.
import { COMPETIZIONI, classificaGirone, nomeFase } from './tornei.js';
import { COMPETIZIONI_CARRIERA, gareStagione, prossimaPartita, settimana, squadraDi } from './carriera.js';

export const NOTIZIE=Object.freeze({
  daGiornata:4,                                  // prima la classifica dice poco
  fasce:Object.freeze([1,4,8]),                  // primo posto, obiettivo delle prime quattro, play-off scudetto
  diFila:Object.freeze([3,5,8,10,13,16,20]),     // vittorie o sconfitte consecutive del club
  gol:3, parate:12, voto:8,                      // la gara dell'atleta che fa notizia
  traguardi:Object.freeze({ gol:[10,20,30,40,50,60], parate:[50,100,150,200,250] }),
  inVista:3, nuove:6,                            // nel centro carriera: almeno tre, tutte le nuove fino a sei
});

const completata=p=>Number.isInteger(p.golCasa)&&Number.isInteger(p.golOspite);
const vince=p=>p.golCasa===p.golOspite?(p.rigoriCasa>p.rigoriOspite?p.casa:p.ospite):(p.golCasa>p.golOspite?p.casa:p.ospite);
const DEL_CLUB=new Set(['a1','champions']);
const virgola=v=>String(Math.round(v*10)/10).replace('.',',');
const settimane=n=>`${n} ${n===1?'settimana':'settimane'}`;
/** Dove si è giocato: competizione e giornata, oppure la fase. */
export function dove(tipo,p){
  const C=COMPETIZIONI[tipo]?.nome||tipo;
  if(p.fase==='campionato') return `${C} · giornata ${p.turno}`;
  if(p.fase?.startsWith('playoff_')) return `${C} · ${nomeFase(p.fase)} · gara ${p.turno}`;
  return `${C} · ${nomeFase(p.fase)}`;
}
const postoTesto=(tipo,posto)=>posto===1?(tipo==='a1'?'Scudetto':tipo==='champions'?'Campione d’Europa':'Oro'):!DEL_CLUB.has(tipo)&&posto<=3?(posto===2?'Argento':'Bronzo'):`${posto}° posto`;

// Serie A1, giornata per giornata: la prima contro la seconda, la prima che perde, chi va in testa, il club dell'atleta che cambia fascia
function campionato(c,N){
  const t=c.competizioni.a1, P=t.partite.filter(p=>p.fase==='campionato'), ultima=P.reduce((m,p)=>Math.max(m,p.turno),0), F=NOTIZIE.fasce;
  let prima=null, fasciaMia=null, tabella=null;
  for(let g=1;g<=ultima;g++){
    const giornata=P.filter(p=>p.turno===g); if(!giornata.every(completata)) break;
    const dopo=classificaGirone({ ...t, partite:P.filter(p=>p.turno<=g) },'A1').map(r=>r.codice);
    const posto=dopo.indexOf(c.club)+1, fascia=F.findIndex(s=>posto<=s)<0?F.length:F.findIndex(s=>posto<=s);
    if(g>=NOTIZIE.daGiornata){
      const w=settimana('a1',giornata[0]), sopra=`Serie A1 · giornata ${g}`, [uno,due]=tabella;
      for(const p of giornata){
        const fra=[p.casa,p.ospite];
        if(fra.includes(uno)&&fra.includes(due)) N.push({ settimana:w, ordine:1, sopra:`${sopra} · prima contro seconda`, partita:p });
        else if(fra.includes(uno)&&vince(p)!==uno) N.push({ settimana:w, ordine:1, sopra:`${sopra} · perde la prima`, partita:p });
      }
      const inizio=g===NOTIZIE.daGiornata;
      if(inizio||dopo[0]!==prima) N.push({ settimana:w, ordine:2, sopra, squadra:dopo[0], destra:'1° posto' });
      if(posto>1&&(inizio||fascia!==fasciaMia)) N.push({ settimana:w, ordine:3, sopra, squadra:c.club, destra:`${inizio?'':fascia<fasciaMia?'▲ ':'▼ '}${posto}° posto` });
    }
    prima=dopo[0]; fasciaMia=fascia; tabella=dopo;
  }
}
// Ogni competizione: la fase raggiunta dalla squadra dell'atleta (con l'avversaria, se è a eliminazione), il posto finale e chi ha vinto
function cammino(c,tipo,N){
  const t=c.competizioni[tipo], k=squadraDi(c,tipo), nome=COMPETIZIONI[tipo].nome, w=p=>settimana(tipo,p);
  const mie=t.partite.filter(p=>(p.casa===k||p.ospite===k)&&p.fase!=='piazzamenti');
  let fase=mie[0]?.fase, fin=null;
  for(const p of mie){
    if(p.fase!==fase&&fin!=null){
      fase=p.fase;
      N.push({ settimana:fin+.01, ordine:4, sopra:`${nome} · ${nomeFase(fase)}`, ...(p.girone?{ squadra:k }:{ partita:p }), destra:'' });
    }
    if(completata(p)) fin=Math.max(fin??0,w(p)); else break;
  }
  const posto=t.piazzamenti?.[k];
  if(posto!=null&&fin!=null) N.push({ settimana:fin+.02, ordine:5, sopra:nome, squadra:k, destra:postoTesto(tipo,posto) });
  if(t.faseAttiva==='concluso'&&t.campione&&t.campione!==k){
    const fine=t.partite.filter(p=>completata(p)&&p.fase!=='piazzamenti').reduce((m,p)=>Math.max(m,w(p)),0);
    N.push({ settimana:fine+.03, ordine:6, sopra:nome, squadra:t.campione, destra:postoTesto(tipo,1) });
  }
}
// Il club: vittorie e sconfitte di fila fra campionato e coppa
function serieClub(c,G,N){
  let segno=0, n=0;
  for(const g of G){
    if(!DEL_CLUB.has(g.tipo)||!completata(g.partita)) continue;
    const s=vince(g.partita)===c.club?1:-1; n=s===segno?n+1:1; segno=s;
    if(NOTIZIE.diFila.includes(n)) N.push({ settimana:g.settimana, ordine:7, sopra:dove(g.tipo,g.partita), squadra:c.club, destra:`${n} ${s>0?'vittorie':'sconfitte'} di fila` });
  }
}
// L'atleta: il posto in squadra quando cambia, la chiamata in nazionale, le gare e i traguardi che fanno notizia, il rientro
function atleta(c,G,N){
  const portiere=c.atleta.ruolo===0, voce=portiere?'parate':'gol', T=NOTIZIE.traguardi[voce], obiettivo=c.obiettivi?.find(o=>o.id===voce);
  const mai=!portiere&&c.storico.every(s=>s.anno===c.anno||!s.gol);      // a stagione finita lo storico ha già anche questa
  let presenza=null, somma=0, fermo=false;
  const chiamati=new Set();
  for(const g of G){
    const p=g.partita, riga=destra=>N.push({ settimana:g.settimana, ordine:8, sopra:dove(g.tipo,p), partita:p, destra });
    if(!DEL_CLUB.has(g.tipo)&&!chiamati.has(g.tipo)&&c.chiamate?.[g.tipo]){
      chiamati.add(g.tipo);
      N.push({ settimana:g.settimana-.02, ordine:8, sopra:COMPETIZIONI[g.tipo].nome, squadra:c.nazionale, destra:c.chiamate[g.tipo]==='si'?'Convocato':'Non convocato' });
    }
    if(!completata(p)) break;
    if(p.presenza==='infortunato'){ fermo=true; continue; }
    if(DEL_CLUB.has(g.tipo)&&p.presenza&&p.presenza!==presenza){
      presenza=p.presenza; riga({ titolare:'Titolare', panchina:'In panchina', fuori:'Non convocato' }[presenza]);
    }
    if(fermo&&p.presenza!=='fuori'){ fermo=false; riga('Rientro'); }
    if(p.voto==null) continue;
    const mio=p.prestazione?.[voce]||0, fatti=[];
    if(mio>=NOTIZIE[voce]) fatti.push(`${mio} ${voce}`);
    if(p.voto>=NOTIZIE.voto) fatti.push(`voto ${virgola(p.voto)}`);
    if(fatti.length) riga(fatti.join(' · '));
    if(mai&&!somma&&mio) riga('Primo gol in carriera');
    for(const n of T) if(somma<n&&somma+mio>=n) riga(`${n} ${voce} in stagione`);
    if(obiettivo&&somma<obiettivo.soglia&&somma+mio>=obiettivo.soglia) N.push({ settimana:g.settimana, ordine:9, sopra:'Obiettivo raggiunto', testo:obiettivo.testo, destra:'✓' });
    somma+=mio;
  }
}
// Infortuni e mercato: quello che la carriera ha già scritto
function fuoriVasca(c,N){
  for(const i of c.infortuni||[]) N.push({ settimana:i.da+.03, ordine:10, sopra:i.ricaduta?'Ricaduta':'Infortunio', testo:i.nome, destra:settimane(i.settimane) });
  for(const t of c.trasferimenti||[]) if(t.anno===c.anno) N.push({ settimana:0, ordine:11, sopra:'Mercato', da:t.da, a:t.a, cartellino:t.cartellino||0 });
}

/** Le notizie della stagione, dalla più recente: quelle fino alla prossima gara dell'atleta (tutte a stagione finita). «nuova» è una
 *  notizia arrivata con l'ultima gara giocata o simulata (carriera.js, notizieDa). */
export function notizieCarriera(c){
  if(!c?.competizioni) return [];
  const N=[], fino=prossimaPartita(c)?.settimana??Infinity, G=gareStagione(c);
  if(c.competizioni.a1) campionato(c,N);
  for(const tipo of COMPETIZIONI_CARRIERA) if(c.competizioni[tipo]) cammino(c,tipo,N);
  serieClub(c,G,N); atleta(c,G,N); fuoriVasca(c,N);
  const da=c.notizieDa;
  return N.filter(n=>n.settimana<fino).map((n,i)=>({ ...n, i, nuova:da!=null&&n.settimana>=da-.05 }))
    .sort((a,b)=>b.settimana-a.settimana||b.ordine-a.ordine||b.i-a.i).map(({ i, ordine, ...n })=>n);
}
/** Quelle da tenere sempre in vista nel centro carriera: tutte le nuove (fino a sei), e comunque le ultime tre. */
export function notizieInVista(L){
  const nuove=L.filter(n=>n.nuova).length;
  return L.slice(0,Math.max(Math.min(nuove,NOTIZIE.nuove),Math.min(L.length,NOTIZIE.inVista)));
}
