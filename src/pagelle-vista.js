// LE PAGELLE A SCHERMO (v1.67): il riquadro del migliore in acqua nella schermata finale e la pagina «Pagelle» con le due squadre.
// Solo disegno: i voti arrivano già pronti da pagelle.js.
import { bandiera } from './dati/bandiere.js';
import { riassunto } from './pagelle.js';
import { votoTesto } from './voto.js';

const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/** Riquadro del migliore: calottina, nome, cosa ha fatto e voto. */
export function riquadroMigliore(p){
  const r=p?.migliore; if(!r) return '';
  return `<div class="pg-migliore"><span class="pg-stella" aria-hidden="true">★</span>${bandiera(r.codice)}<span class="pg-chi"><small>Migliore in acqua</small><b>#${r.num} ${esc(r.nome)}</b><em>${esc(riassunto(r))}</em></span><strong class="pg-voto">${votoTesto(r.voto)}</strong></div>`;
}
const cella=v=>`<td>${v||''}</td>`;
function riga(r,p,mio){
  const q=r.prestazione, primo=r===p.migliore, classe=[primo?'pg-primo':'',mio!=null&&r.id===mio?'pg-mio':''].filter(Boolean).join(' ');
  // il portiere ha le parate al posto di gol e assist
  const fatti=r.ruolo===0?`<td colspan="2" class="pg-parate">${q.parate} ${q.parate===1?'parata':'parate'}</td>`:cella(q.gol)+cella(q.assist);
  return `<tr${classe?` class="${classe}"`:''}><td class="pg-num">${r.num}</td><th scope="row">${esc(r.nome)}${primo?' <i aria-label="migliore in acqua">★</i>':''}</th>${fatti}${cella(q.recuperi)}<td class="pg-v">${votoTesto(r.voto)}</td></tr>`;
}
/** Le due squadre, dal voto più alto. mio: id dell'atleta della carriera, in evidenza. */
export function disegnaPagelle(contenitore,p,mio=null){
  if(!p){ contenitore.innerHTML=''; return; }
  contenitore.innerHTML=`${riquadroMigliore(p)}<div class="pg-squadre">${p.squadre.map(s=>`<table class="pg-tabella"><colgroup><col class="pg-c1"><col><col class="pg-c2"><col class="pg-c2"><col class="pg-c2"><col class="pg-c2"></colgroup><thead><tr><th colspan="2" scope="col">${bandiera(s.codice)} ${esc(s.nome)}</th><th scope="col">Gol</th><th scope="col">Assist</th><th scope="col">Recuperi</th><th scope="col">Voto</th></tr></thead><tbody>${s.righe.map(r=>riga(r,p,mio)).join('')}</tbody></table>`).join('')}</div>
    <details class="pg-info"><summary>Come si calcola il voto</summary><p>Si parte da 6. Alzano il voto gol, assist, recuperi, muri, espulsioni guadagnate, parate e la vittoria. Lo abbassano falli gravi, falli in attacco, palle perse, tiri sbagliati e, per il portiere, i gol subiti.</p></details>`;
}
