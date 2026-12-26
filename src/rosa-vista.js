// FORMAZIONE PRIMA DELLA PARTITA (v1.83, Ale con due foto: «guarda che casino. Ci sono le valutazioni sovrapposte al testo»). Lo stesso disegno
// dei Cambi: i sette al loro posto davanti alla porta, la panchina, gli altri; sotto ogni nome la sua valutazione. Il resto (ruoli, qualità,
// finta, tornei) si legge solo di chi si tocca. Nessuna istruzione scritta: si accende chi può prendere il suo posto.
import { CHIAVE, RUOLI, STAT_NOMI } from './dati/rose.js';
import { FINTE, firmaFinta, repertorioFinta } from './finte.js';
import { iconaMano } from './mano.js';
import { POSTINI, VASCA, disco, luogo, pulito } from './panchinaVista.js';

const ruoli = g => [g.ruolo, ...(g.ruoli || []).filter(r => r !== g.ruolo)].map(r => RUOLI[r]);
const qualita = g => `<div class="rs-qualita">${CHIAVE[g.ruolo].map(k => `<span><small>${STAT_NOMI[k]}</small><b>${g.s[k]}</b></span>`).join('')}</div>`;
// nei tornei del database: reti e assist, per i portieri le parate; chi non ha dati non ha la riga
const tornei = g => { const d = g.dati; return !d ? '' : `<p>${d.partite === 1 ? '1 partita' : `${d.partite} partite`}, ${d.parate != null ? `${d.parate} parate su ${d.tiriSubiti} tiri` : `${d.gol} gol su ${d.tiri} tiri, ${d.assist} assist`}</p>`; };
// finta personale (v0.55, v0.87): il verso preferito (per un mancino il gesto attraverso il corpo va da sinistra a destra) e il braccio
const verso = g => { const v = firmaFinta(g).verso; return v === 'avanti' ? 'avanti e indietro' : (v === 'traverso') === (g.mano !== 'S') ? 'da destra a sinistra' : 'da sinistra a destra'; };
function finta(g) {
  if (g.ruolo === 0) return '';
  const st = FINTE[repertorioFinta(g)[0]], nome = /^mezza finta/.test(st.nome) ? 'Mezza finta' : `Finta ${st.nome}`;
  return `<p class="fm-finta">${nome}, ${verso(g)}, braccio ${st.mista ? 'teso e piegato' : firmaFinta(g).piegato ? 'piegato' : 'teso'}</p>`;
}
// chi si è toccato: chi è, dove gioca, che cosa sa fare
export const dettaglio = g => `<div class="rs-chi"><div class="rs-nome"><b>${pulito(g.nomeIntero || g.nome)}${iconaMano(g.mano)}</b><strong>${g.ovr}</strong></div>`
  + `<p>${ruoli(g).join(', ')}</p>${g.notaStorica?'<p>'+pulito(g.notaStorica)+'</p>':''}${qualita(g)}${finta(g)}${tornei(g)}</div>`;
// la carta dei convocati: nome e valutazione sulla stessa riga, mai una sopra l'altra
export const carta = g => { const altri = ruoli(g).slice(1); return `<span class="rs-nome"><b>${pulito(g.nome)}${iconaMano(g.mano)}</b><strong>${g.ovr}</strong></span>${altri.length ? `<small>anche ${altri.join(', ')}</small>` : ''}${qualita(g)}`; };

const detto = (g, dove) => `${pulito(g.nomeIntero || g.nome)}, ${dove}, valutazione ${g.ovr}`;
const sotto = g => `<span class="pc-sotto">${POSTINI[g.ruolo]}<b>${g.ovr}</b></span>`;
// v: { sette, riserve, altri, titoloAltri, scelto, puo(g, i), migliore, rose: [{ chiave, nome, valore, attiva }] }
export function disegnaFormazione(box, v) {
  const luce = (g, i) => (v.scelto === g ? ' scelto' : v.scelto ? v.puo(g, i) ? ' puo' : ' no' : '') + (v.migliore === g ? ' migliore' : '');
  const rose = v.rose.length ? `<div class="rs-rose">${v.rose.map(r => `<button type="button" class="fm-rosa${r.attiva ? ' on' : ''}" aria-pressed="${r.attiva}" data-rosa="${r.chiave}"><span>${r.nome}</span><b>${r.valore}</b></button>`).join('')}</div>` : '';
  box.innerHTML = `<div class="pc-squadra">${VASCA}${v.sette.map((g, i) => `<button type="button" class="pc-g pc-campo${luce(g, i)}" data-posto="${i}" style="${luogo(i)}" aria-label="${detto(g, RUOLI[i])}">${disco(g)}<span class="pc-nome">${pulito(g.nome)}</span><b class="rs-val">${g.ovr}</b></button>`).join('')}</div>`
    + `<div class="rs-lato"><div class="rs-spazio">${v.scelto ? dettaglio(v.scelto) : `${rose}<button type="button" class="fm-ripristina" id="fmRipristina">Scelta automatica</button>`}</div>`
    + `<h3>Panchina</h3><div class="rs-lista">${v.riserve.map(g => `<button type="button" class="pc-g pc-riserva${luce(g)}" data-riserva="${g.id}" aria-label="${detto(g, RUOLI[g.ruolo])}">${disco(g)}<span class="pc-nome">${pulito(g.nome)}</span>${sotto(g)}</button>`).join('')}</div>`
    + (v.altri.length ? `<h3>${v.titoloAltri}</h3><div class="rs-lista">${v.altri.map(g => `<button type="button" class="pc-g pc-riserva rs-altro${luce(g)}" data-altro="${g.id}" aria-label="${detto(g, RUOLI[g.ruolo])}"><span class="pc-nome">${pulito(g.nome)}</span>${sotto(g)}</button>`).join('')}</div>` : '')
    + '</div>';
}
