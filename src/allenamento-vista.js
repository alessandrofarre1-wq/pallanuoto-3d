// IL TRAINING CENTER A SCHERMO (v1.71): la scelta della sfida, l'esito con le stelle e il salvataggio dei record sul telefono.
// Elenco e conti in allenamento.js, il gioco in sfide.js. Un tocco sulla sfida e si è già in acqua.
import { GRUPPI, SFIDE, aggiungiProva, risultato, salvatoValido, stelleDi, stelleTotali, trovaSfida } from './allenamento.js';
import { $ } from './hud.js';

const CHIAVE='pallanuoto-allenamento-v1';
const leggi=()=>{ try{ return JSON.parse(localStorage.getItem(CHIAVE)); }catch{ return null; } };
let salvato=salvatoValido(leggi()), ultima=null;
export const allenamentoSalvato=()=>salvato;

const STELLA='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9Z"/></svg>';
const stelle=(n,classe='')=>`<span class="sf-stelle ${classe}" role="img" aria-label="${n} ${n===1?'stella':'stelle'} su 3">${[0,1,2].map(i=>`<i class="${i<n?'presa':''}">${STELLA}</i>`).join('')}</span>`;
function carta(s){
  const x=salvato.sfide[s.id], n=x?stelleDi(s,x.record):0, prossima=s.stelle[n];
  return `<button type="button" class="sf-sfida" data-sfida="${s.id}"><span class="sf-testa"><b>${s.nome}</b>${stelle(n)}</span><span class="sf-cosa">${s.cosa}</span>
    <span class="sf-record">${x?`Record <strong>${risultato(s,x.record)}</strong>`:'Mai provata'}${prossima?` · ${n+1}ª stella a ${prossima}`:' · tutte le stelle'}</span></button>`;
}
// Uscendo da una sfida l'elenco si riapre su quella, senza doverla ricercare fra quindici.
let giocata=null;
export const ricordaSfida=id=>{ giocata=id; };
/** La scelta: Tecnica e Tattica. */
export function disegnaAllenamento(){
  $('allenamentoBox').innerHTML=`<p class="soprattitolo">${SFIDE.length} SFIDE · ${stelleTotali(salvato)} STELLE SU ${SFIDE.length*3}</p><h1 class="titolo-sezione">METTITI ALLA PROVA.</h1>
    <div class="sf-gruppi">${GRUPPI.map(([g,nome])=>`<section><h3>${nome}</h3><div class="sf-elenco">${SFIDE.filter(s=>s.gruppo===g).map(carta).join('')}</div></section>`).join('')}</div>`;
  if(giocata) $('allenamentoBox').querySelector(`[data-sfida="${giocata}"]`)?.scrollIntoView({ block:'center' });
  giocata=null;
}
/** Una sfida finita: aggiorna il record, salva e prepara la schermata dell'esito. */
export function registraProva({ id, punti, esiti }){
  const r=aggiungiProva(salvato,{ id, punti, quando:new Date().toISOString() }); salvato=r.salvato;
  try{ localStorage.setItem(CHIAVE,JSON.stringify(salvato)); }catch{ /* senza memoria i record valgono finché il gioco è aperto */ }
  ultima={ ...r, id, punti, esiti }; return ultima;
}
export function disegnaEsitoSfida(){
  if(!ultima) return;
  const s=trovaSfida(ultima.id), n=ultima.stelle;
  const riga=ultima.record?(ultima.prima===null?'Il tuo primo record':`Nuovo record! Prima era ${ultima.prima}`):salvato.sfide[s.id].record?`Il tuo record è ${salvato.sfide[s.id].record}`:'Ancora nessun record';
  const manca=n<3?`${ultima.manca===1?'Ne manca':'Ne mancano'} ${ultima.manca} per la ${n+1}ª stella`:'Tutte e tre le stelle';
  $('esitoSfida').innerHTML=`<p class="soprattitolo">TRAINING CENTER · ${s.nome.toUpperCase()}</p>${stelle(n,'grandi')}
    <div class="sf-esito">${risultato(s,ultima.punti)}</div><p class="sf-riga${ultima.record?' primato':''}">${riga}</p><p class="sf-manca">${manca}</p>`;
}
export const ultimaSfida=()=>ultima?.id||null;
