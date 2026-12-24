// Schermata «Cambi» (dalla pausa e fra un tempo e l'altro). v1.78 (Ale: «non ha neanche senso che ci sia un wall of text … appena vedo un
// giocatore stanco, metto in pausa, vado sulla schermata dei cambi e schiaccio cambia finché non c'è più nessuno da cambiare»): la vasca con i
// sette al loro posto, il viso e la fatica; accanto a chi conviene cambiare c'è il viso di chi entrerebbe; un tasto solo fa tutti i cambi
// consigliati e poi diventa «Riprendi». Per scegliere a mano si tocca chi esce e poi chi entra: i dati compaiono solo per chi si tocca.
import { CHIAVE, STAT_NOMI } from './dati/rose.js';
import { PANCHINA, RUOLI_BREVI, annullaRichiesta, cambiConsigliati, chiediCambio, consiglioInGioco, valoreAdesso } from './panchina.js';
import { game, teams } from './stato.js';
import { annuncia } from './cronaca.js';
// i ritratti vengono dalla grafica (grafica/ritratti.js, collegati in main.js): senza grafica, come nelle prove dei numeri, resta il numero
let ritratti = { preparaVisi() {}, mostraViso: () => false };
export function collegaRitratti(r) { ritratti = r; }
let sel = null;      // giocatore in acqua scelto per uscire
// posto in vasca (percentuali): si attacca verso destra, con il telefono in verticale verso l'alto; indici come in formazione (0 portiere … 6 punto)
const POSTI = [[10, 50], [86, 50], [80, 85], [80, 15], [59, 83], [59, 17], [41, 50]];
const POSTI_VERTICALE = [[50, 88], [50, 12], [85, 21], [15, 21], [83, 46], [17, 46], [50, 61]];
const energia = s => Math.round((s ?? 1) * 100);
const tono = v => v < PANCHINA.stanco * 100 ? 'stanco' : v < 65 ? 'medio' : '';
const barra = s => { const v = energia(s); return `<span class="pc-bar ${tono(v)}"><i style="width:${v}%"></i></span>`; };
const viso = (g, cls = '') => `<span class="pc-viso ${cls}"><canvas data-viso="${g.num}" width="8" height="8"></canvas><b>${g.num}</b></span>`;
const pulito = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const VASCA = `<svg class="pc-linee" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><path d="M50 0V60" class="meta"/><path d="M92 0V60M8 0V60" class="due"/><path d="M76 0V60M24 0V60" class="sei"/></svg><svg class="pc-linee dritta" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30H100" class="meta"/><path d="M0 4.8H100M0 55.2H100" class="due"/><path d="M0 14.4H100M0 45.6H100" class="sei"/></svg><i class="pc-porta sx"></i><i class="pc-porta dx"></i>`;
const bloccato = p => p.excluded && p.pf >= 3;      // terzo fallo grave: esce comunque, entra la riserva in automatico
function pedina(p, coda, cons) {
  const g = p.scheda, q = coda.find(x => x.esce === p), c = q ? null : cons.find(x => x.p === p), e = q?.entra || c?.g, [x, y] = POSTI[p.i], [vx, vy] = POSTI_VERTICALE[p.i];
  const segno = p.excluded ? `<em class="pc-tag rosso">${bloccato(p) ? '3 falli' : 'espulso'}</em>` : p.pf >= 2 ? '<em class="pc-tag rosso">2 falli</em>' : '';
  return `<button type="button" class="pc-g pc-campo${sel === p ? ' scelto' : ''}${q ? ' cambia' : c ? ' proposta' : ''}${bloccato(p) ? ' no' : ''}" data-campo="${p.i}" style="--x:${x}%;--y:${y}%;--vx:${vx}%;--vy:${vy}%" aria-label="${pulito(g.nomeIntero || g.nome)}, energia ${energia(p.stamina)}%${q ? `, esce per ${pulito(e.nome)}` : c ? `, consigliato ${pulito(e.nome)}` : ''}">`
    + `<span class="pc-coppia">${viso(g)}${e ? viso(e, 'pc-entra') : ''}${segno}</span><span class="pc-nome">${q ? `<em>→ ${pulito(e.nome)}</em>` : pulito(g.nome)}</span>${barra(q ? e.stamina : p.stamina)}</button>`;
}
function riserva(t, g, coda, migliore) {
  const q = coda.some(x => x.entra === g), ok = sel && !g.fuori && (g.ruolo === 0) === sel.isGK && !q;
  return `<button type="button" class="pc-g pc-riserva${ok ? ' puo' : sel || g.fuori ? ' no' : ''}${ok && g === migliore ? ' migliore' : ''}" data-riserva="${g.num}" aria-label="${pulito(g.nomeIntero || g.nome)}, ${RUOLI_BREVI[g.ruolo]}, energia ${energia(g.stamina)}%">`
    + `${viso(g)}<span class="pc-nome">${pulito(g.nome)}</span><small>${g.fuori ? '3 falli' : q ? 'entra' : `${RUOLI_BREVI[g.ruolo]}${sel ? ` <b>${g.ovr}</b>` : ''}`}</small>${barra(g.stamina)}</button>`;
}
const chiave = g => CHIAVE[g.ruolo].map(k => `${STAT_NOMI[k]} ${g.s[k]}`).join(' · ');
export function disegnaPanchina() {
  const t = teams[0], box = document.getElementById('panchinaBox'); if (!box || !t.rosa) return;
  // la stamina di chi è in acqua è quella del corpo in campo
  for (const p of t.players) if (p.scheda) p.scheda.stamina = p.stamina;
  const coda = t.coda || [], cons = cambiConsigliati(t), riserve = t.rosa.filter(g => !g.inAcqua), n = cons.length;
  const stanchi = cons.every(c => /^stanco|^in panchina/.test(c.motivo)), tutti = t.players.map(p => p.scheda).concat(riserve);
  // chi può entrare, dal più adatto: stesso posto, poi chi adesso rende di più
  const vale = g => valoreAdesso(g.ovr, g.stamina) + (sel && g.ruolo === sel.scheda.ruolo ? 12 : 0);
  if (sel) riserve.sort((a, b) => ((b.ruolo === 0) === sel.isGK) - ((a.ruolo === 0) === sel.isGK) || vale(b) - vale(a));
  const migliore = sel && riserve.find(g => !g.fuori && (g.ruolo === 0) === sel.isGK && !coda.some(x => x.entra === g));
  const scelto = sel && coda.find(x => x.esce === sel);
  const testa = sel
    ? `<div class="pc-testa"><b>Esce ${pulito(sel.scheda.nomeIntero || sel.name)}</b><small>${RUOLI_BREVI[sel.scheda.ruolo]} · ${sel.ovr} · energia ${energia(sel.stamina)}%</small><small>${chiave(sel.scheda)}</small>${scelto ? `<button type="button" class="pc-x" data-annulla="${sel.i}">Lascia in acqua</button>` : ''}</div>`
    : '<div class="pc-testa"><b>Panchina</b><small>Per scegliere tu, tocca chi esce</small></div>';
  const pronti = coda.length + (t.cambio ? 1 : 0);
  const azione = n
    ? `<button type="button" class="m-cta corta pc-cons" data-tutti><span><b>${stanchi ? (n === 1 ? 'Cambia lo stanco' : 'Cambia gli stanchi') : n === 1 ? 'Fai il cambio consigliato' : 'Fai i cambi consigliati'}</b></span><em>${n}</em></button>`
    : `<button type="button" class="m-cta corta pc-riprendi" data-riprendi><span class="m-play"></span><span><b>Riprendi</b></span></button>`;
  const stato = pronti ? `${pronti === 1 ? '1 cambio pronto' : pronti + ' cambi pronti'}: ${game.cambiLiberi ? 'subito, appena riprendi' : 'al primo momento utile, quando attacchi'}` : n ? 'Nel cerchio giallo chi entrerebbe' : 'Nessuno da cambiare';
  box.innerHTML = `<div class="pc-vasca">${VASCA}${t.players.map(p => pedina(p, coda, cons)).join('')}</div>`
    + `<div class="pc-lato">${testa}<div class="pc-lista">${riserve.map(g => riserva(t, g, coda, migliore)).join('')}</div></div>`
    + `<div class="pc-azioni"><span class="${n ? 'pc-stato' : 'pc-ok'}">${stato}</span>${coda.length ? '<button type="button" class="pc-x" data-azzera>Annulla</button>' : ''}${azione}</div>`;
  box.classList.toggle('sceglie', !!sel);
  ritratti.preparaVisi(t, tutti);
  box.querySelectorAll('[data-viso]').forEach(c => { if (ritratti.mostraViso(c, t, t.rosa.find(g => g.num === +c.dataset.viso))) c.parentElement.classList.add('ritratto'); });
  const tocca = (q, fa) => box.querySelectorAll(q).forEach(b => { b.onclick = () => { if (fa(b) !== false) disegnaPanchina(); }; });
  tocca('[data-campo]', b => { const p = t.players[+b.dataset.campo]; if (bloccato(p)) return false; sel = sel === p ? null : p; });
  tocca('[data-riserva]', b => { if (!sel) return false; if (chiediCambio(t, sel, t.rosa.find(x => x.num === +b.dataset.riserva))) sel = null; });
  tocca('[data-tutti]', () => { sel = null; for (const c of cambiConsigliati(t)) chiediCambio(t, c.p, c.g); });
  tocca('[data-annulla]', b => { annullaRichiesta(t, t.players[+b.dataset.annulla]); sel = null; });
  tocca('[data-azzera]', () => { sel = null; t.coda = []; });
  tocca('[data-riprendi]', () => { document.getElementById('goBtn').click(); return false; });
}
export function azzeraScelta() { sel = null; }
// una riga per il menu di pausa: si vede subito se serve entrare nella schermata
export function riepilogoCambi() {
  const t = teams[0]; if (!t.rosa) return '';
  const n = cambiConsigliati(t).length, pronti = (t.coda || []).length;
  return n ? `${n === 1 ? '1 giocatore' : n + ' giocatori'} da cambiare` : pronti ? `${pronti === 1 ? '1 cambio pronto' : pronti + ' cambi pronti'}` : 'Nessuno da cambiare';
}

// ---------- cambio al volo durante il gioco (pulsante CAMBI o tasto B): solo il sostituto consigliato ----------
// Decisione di Ale: in partita niente elenchi, solo il cambio consigliato; premendo parte subito il cambio volante.
// Per scegliere con calma si mette in pausa («Cambi»): quei cambi partono al primo momento utile.
let ultimo = 0;
const nomeDi = p => (p.scheda && p.scheda.nomeIntero) || p.name;
const cognomeDi = g => g.nome || '';
export function consiglioAdesso() { const t = teams[0]; return t.rosa ? consiglioInGioco(t) : null; }
export function cambioRapido() {
  const t = teams[0], c = consiglioAdesso();
  if (!c) { annuncia('avviso', 'Nessun cambio consigliato', { dettaglio: 'per scegliere tu: pausa → Cambi', durata: 1.6 }); return false; }
  chiediCambio(t, c.p, c.g, true);
  annuncia('avviso', 'Cambio', { dettaglio: `esce ${nomeDi(c.p)}, entra ${c.g.nomeIntero || c.g.nome}`, durata: 1.6 });
  aggiornaPulsanteCambi(true); return true;
}
// il pulsante mostra il consiglio (aggiornato ogni mezzo secondo) o i cambi già in corso / in attesa
export function aggiornaPulsanteCambi(forza = false) {
  const b = document.getElementById('tCambi'), t = teams[0]; if (!b || !t.rosa) return;
  const now = performance.now(); if (!forza && now - ultimo < 500) return; ultimo = now;
  const C = t.cambio, coda = t.coda || [], c = C || coda.length ? null : consiglioAdesso();
  let html, stato;
  if (C) { html = `<small>cambio in corso</small><b>${cognomeDi(C.schedaUscente || C.esce.scheda || {})} → ${cognomeDi(C.entra)}</b>`; stato = 'corso'; }
  else if (coda.length) { html = `<small>${coda.length === 1 ? '1 cambio' : coda.length + ' cambi'} in attesa</small><b>${cognomeDi(coda[0].esce.scheda || {})} → ${cognomeDi(coda[0].entra)}</b>`; stato = 'corso'; }
  else if (c) { html = `<small>cambio consigliato · ${c.motivo.split(':')[0].split(' (')[0]}</small><b>${cognomeDi(c.p.scheda)} → ${cognomeDi(c.g)} <i>${RUOLI_BREVI[c.g.ruolo]} ${c.g.ovr}</i></b>`; stato = c.urgente ? 'consiglio' : 'proposta'; }
  else { html = '<b>CAMBI</b>'; stato = 'vuoto'; }
  if (b.dataset.h !== html) { b.dataset.h = html; b.querySelector('.tc-testo').innerHTML = html; b.dataset.stato = stato; }
}
