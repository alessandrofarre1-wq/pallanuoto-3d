// I RECORD A SCHERMO (v1.69): le novità nella schermata finale, la sezione «Record» della Bacheca e il salvataggio sul telefono.
// I conti sono in record.js.
import { bandiera } from './dati/bandiere.js';
import { RECORD, aggiungiPartita, classificaMarcatori, recordValidi } from './record.js';

const CHIAVE='pallanuoto-record-v1';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const leggi=()=>{ try{ return JSON.parse(localStorage.getItem(CHIAVE)); }catch{ return null; } };
let record=recordValidi(leggi());
export const recordAttuali=()=>record;
/** Una partita finita: aggiorna, salva e restituisce le novità da mostrare. */
export function registraRecord(g){
  const r=aggiungiPartita(record,g); record=r.record;
  try{ localStorage.setItem(CHIAVE,JSON.stringify(record)); }catch{ /* senza memoria i record valgono finché il gioco è aperto */ }
  return r.novita;
}

const volte=(n,uno,piu)=>`${n} ${n===1?uno:piu}`;
const testi={
  rivincita:(n,nome)=>['Rivincita!',`${nome(n.avversaria)} ti aveva battuto ${n.volte>1?`${n.volte} volte`:`${n.subiti}-${n.fatti}${n.rigori?' ai rigori':''}`}`],
  gol:n=>['Record di gol in una partita',`${n.nome} ne segna ${n.quanti}, prima erano ${n.prima}`],
  parate:n=>['Record di parate in una partita',`${n.nome} ne fa ${n.quanti}, prima erano ${n.prima}`],
  serie:n=>[`${n.quanti} vittorie di fila`,n.record?'Il tuo record':'La serie continua'],
  scarto:n=>['La tua vittoria più larga',`${volte(n.quanti,'gol','gol')} di scarto, prima erano ${n.prima}`],
  marcatore:n=>['Nuovo miglior marcatore',`${n.nome}, ${volte(n.quanti,'gol','gol')} in tutte le tue partite`],
};
/** Le novità della partita, al massimo due: un tocco apre la sezione Record. */
export function rigaNovita(novita,nome){
  if(!novita?.length) return '';
  return `<button type="button" class="rc-novita" data-record>${novita.slice(0,RECORD.novita).map(n=>{ const [titolo,testo]=testi[n.tipo](n,nome); return `<span><b>${esc(titolo)}</b><em>${esc(testo)}</em></span>`; }).join('')}<i aria-hidden="true">›</i></button>`;
}
const quando=g=>new Date(g.quando).toLocaleDateString('it-IT',{day:'numeric',month:'short',year:'numeric'});
const tempo=s=>s%60?`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`:String(s/60);
const riga=(titolo,valore,chi,gara,nome)=>`<div class="rc-riga"><strong>${valore}</strong><span><small>${titolo}</small><b>${chi}</b>${gara?`<em>${nome(gara.mia)} – ${nome(gara.avversaria)} ${gara.fatti}-${gara.subiti} · ${quando(gara)} · tempi da ${tempo(gara.tempo)} min</em>`:''}</span></div>`;
/** La sezione «Record» della Bacheca. nome: dal codice della squadra al nome. */
export function disegnaRecord(contenitore,nome){
  const r=record, M=classificaMarcatori(r), nm=c=>esc(nome(c));
  if(!r.gare){ contenitore.innerHTML='<div class="bacheca-vuota"><h2>Ancora nessun record.</h2><p>Finisci una partita: qui trovi vittorie di fila, gol, parate, i tuoi marcatori e le squadre da battere.</p></div>'; return; }
  const da=r.rivincite.map(x=>`<div class="rc-sfida">${bandiera(x.avversaria)}<span><b>${nm(x.avversaria)}</b><em>${x.volte>1?`Ti ha battuto ${x.volte} volte, l’ultima `:'Ti ha battuto '}${x.subiti}-${x.fatti}${x.rigori?' ai rigori':''}</em></span><button type="button" data-rivincita="${esc(x.avversaria)}" data-mia="${esc(x.mia)}">Rivincita</button></div>`).join('');
  contenitore.innerHTML=`<div class="rc-conti"><span><b>${r.gare}</b>${r.gare===1?'partita':'partite'}</span><span><b>${r.vinte}</b>${r.vinte===1?'vinta':'vinte'}</span><span><b>${r.pari}</b>${r.pari===1?'pareggiata':'pareggiate'}</span><span><b>${r.perse}</b>${r.perse===1?'persa':'perse'}</span></div>
    <div class="rc-colonne"><section><h3>Primati</h3>
      ${riga('Vittorie di fila',r.serieMigliore,r.serie?`Adesso sei a ${r.serie}`:'Nessuna serie in corso')}
      ${r.gol?riga('Gol in una partita',r.gol.quanti,esc(r.gol.nome),r.gol,nm):''}
      ${r.parate?riga('Parate in una partita',r.parate.quanti,esc(r.parate.nome),r.parate,nm):''}
      ${r.scarto?riga('Vittoria più larga',`+${r.scarto.quanti}`,`Contro ${nm(r.scarto.avversaria)}`,r.scarto,nm):''}</section>
    <section><h3>Marcatori</h3>${M.length?`<ol class="rc-marcatori">${M.map(m=>`<li>${bandiera(m.squadra)}<span><b>${esc(m.nome)}</b><em>${volte(m.gare,'partita','partite')}</em></span><strong>${m.gol}</strong></li>`).join('')}</ol>`:'<p class="rc-vuoto">Nessun gol, per ora.</p>'}
    <h3>Da battere</h3>${da||'<p class="rc-vuoto">Nessuna squadra: hai battuto chi ti aveva superato.</p>'}</section></div>`;
}
