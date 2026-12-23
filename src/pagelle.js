// PAGELLE E MIGLIORE IN ACQUA (v1.67, Ale: «a fine partita un voto a ogni giocatore e il migliore premiato con la sua azione più
// bella»). Il voto è quello di voto.js, lo stesso della carriera. Legge il
// tabellino personale tenuto da statistiche.js (scheda.tab) e quello della panchina (gol, tiri, falli gravi, minuti). Solo lettura:
// nessun numero casuale e nessun effetto sulla partita.
import { game, teams } from './stato.js';
import { PERIOD_LEN } from './costanti.js';
import { VOTO, punteggioPartita, votoPartita } from './voto.js';

const n=v=>v||0;
const VOCI=['assist','recuperi','muri','conquistate','perse','falliAttacco','parate','subiti'];
/** Tutto quello che un atleta (scheda g della squadra t) ha fatto in questa partita. */
export function prestazioneDi(t,g){
  const inAcqua=t.players.find(p=>p.scheda===g), tab=g.tab||{};
  // i falli gravi stanno sul corpo in vasca finché l'atleta non esce (panchina.js li copia nella scheda solo al cambio)
  return { gol:n(g.gol), tiri:n(g.tiriP), falli:Math.max(n(g.pf),n(inAcqua?.pf)), minuti:n(g.minuti), durata:PERIOD_LEN, ...Object.fromEntries(VOCI.map(k=>[k,n(tab[k])])) };
}
export const haAgito=q=>VOCI.some(k=>q[k])||!!(q.gol||q.tiri||q.falli);

// chi ha vinto la serie di rigori ha vinto la partita
function esitoDi(k,rigori){
  if(rigori?.terminati) return rigori.vincitore===k?1:-1;
  return Math.sign(teams[k].score-teams[1-k].score);
}
/** Pagelle delle due squadre (dal voto più alto) e migliore in acqua. Fotografia: resta giusta anche quando le rose cambiano. */
export function pagelle(rigori=game.rigoriFinali){
  const intera=4*PERIOD_LEN/60;
  const squadre=teams.map((t,k)=>{
    const esito=esitoDi(k,rigori), righe=(t.rosa||[]).filter(g=>g.minuti>0||g.inAcqua).map(g=>{
      const q=prestazioneDi(t,g), breve=q.minuti<intera*VOTO.senzaVoto&&!haAgito(q);
      return { id:g.id, num:g.num, nome:g.nome||'', ruolo:g.ruolo, squadra:k, sigla:t.short, codice:t.codice, prestazione:q,
        voto:breve?null:votoPartita(q,esito,g.ruolo), punti:punteggioPartita(q,esito,g.ruolo) };
    });
    righe.sort((a,b)=>(b.voto!=null)-(a.voto!=null)||b.punti-a.punti||a.num-b.num);
    return { codice:t.codice, sigla:t.short, nome:t.name, esito, righe };
  });
  const tutti=squadre.flatMap(s=>s.righe).filter(r=>r.voto!=null);
  // a pari voto pieno: chi ha vinto, poi i gol, le parate e il tempo in acqua
  tutti.sort((a,b)=>b.punti-a.punti||squadre[b.squadra].esito-squadre[a.squadra].esito||b.prestazione.gol-a.prestazione.gol
    ||b.prestazione.parate-a.prestazione.parate||b.prestazione.minuti-a.prestazione.minuti);
  return { squadre, classifica:tutti, migliore:tutti[0]||null };
}
/** I migliori fino a questo momento: highlights.js conserva la loro azione più bella per la premiazione. */
export const candidatiMigliore=(quanti=3)=>pagelle().classifica.slice(0,quanti);

const quanti=(x,uno,piu)=>x?`${x} ${x===1?uno:piu}`:'';
/** Le cose più importanti in poche parole: «3 gol · 1 assist · 2 recuperi». */
export function riassunto(r,massimo=3){
  const q=r.prestazione;
  return [quanti(q.parate,'parata','parate'),quanti(q.gol,'gol','gol'),quanti(q.assist,'assist','assist'),quanti(q.recuperi,'recupero','recuperi'),
    quanti(q.conquistate,'espulsione guadagnata','espulsioni guadagnate'),quanti(q.muri,'muro','muri')].filter(Boolean).slice(0,massimo).join(' · ');
}
