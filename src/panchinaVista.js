// Schermata «Cambi» (dalla pausa e fra un tempo e l'altro). v1.78 (Ale: «appena vedo un giocatore stanco, metto in pausa, vado sulla schermata
// dei cambi e schiaccio cambia finché non c'è più nessuno da cambiare»): la vasca con i sette al loro posto e un tasto solo che fa tutti i
// cambi consigliati e poi diventa «Riprendi». v1.81 (Ale: «tutti i giocatori sono uguali … userei una forma semplificata e non 3D», «si deve
// capire in modo intuitivo e non perché le spieghi»): ogni giocatore è la sua calotta con il numero, l'anello è l'energia che resta, i puntini
// rossi i falli gravi. Si può partire da chi esce o da chi entra: resta acceso solo chi va bene. Nessuna istruzione scritta.
import { PANCHINA, RUOLI_BREVI, annullaRichiesta, cambiConsigliati, chiediCambio, consiglioInGioco, valoreAdesso } from './panchina.js';
import { teams } from './stato.js';
import { annuncia } from './cronaca.js';
let esce = null, entra = null;      // scelta a mano: il giocatore in acqua (corpo) oppure la riserva (scheda)
// posto in vasca (percentuali): si attacca verso destra, con il telefono in verticale verso l'alto; indici come in formazione (0 portiere … 6 = posizione 3)
const POSTI = [[10, 50], [86, 50], [80, 85], [80, 15], [59, 83], [59, 17], [41, 50]];
const POSTI_VERTICALE = [[50, 88], [50, 12], [85, 21], [15, 21], [83, 46], [17, 46], [50, 61]];
const luogo = i => { const [x, y] = POSTI[i], [vx, vy] = POSTI_VERTICALE[i]; return `--x:${x}%;--y:${y}%;--vx:${vx}%;--vy:${vy}%`; };
const POZZETTO = '--x:8%;--y:86%;--vx:85%;--vy:88%';      // l'espulso si vede dov'è: nell'angolo dietro la sua linea di porta
const energia = s => Math.round((s ?? 1) * 100);
const tono = v => v < PANCHINA.stanco * 100 ? 'stanco' : v < 65 ? 'medio' : '';
const pulito = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const GIRO = 2 * Math.PI * 45;
// la calotta vista di fronte: cuffia, paraorecchie con i fori e numero; intorno l'energia, che si svuota in senso orario
function calotta(g, stamina, cls = '') {
  const v = energia(stamina), orecchio = x => `<circle class="pc-orecchio" cx="${x}" cy="62" r="10"/><path class="pc-fori" d="M${x - 4} 59h0M${x + 4} 59h0M${x} 66h0"/>`;
  return `<span class="pc-viso ${cls}"><svg class="pc-calotta ${tono(v)}${g.ruolo === 0 ? ' portiere' : ''}" viewBox="0 0 100 100" aria-hidden="true"><circle class="pc-fondo" cx="50" cy="50" r="45"/>`
    + `<circle class="pc-energia" cx="50" cy="50" r="45" stroke-dasharray="${(GIRO * v / 100).toFixed(1)} ${GIRO.toFixed(1)}"/>`
    + `<path class="pc-cuffia" d="M20 64C12 34 29 19 50 19S88 34 80 64Q50 74 20 64Z"/>${orecchio(20)}${orecchio(80)}<text x="50" y="46">${g.num}</text></svg></span>`;
}
const falli = n => n ? `<span class="pc-falli" aria-label="${n} falli gravi">${'<i></i>'.repeat(Math.min(3, n))}</span>` : '';
const VASCA = `<svg class="pc-linee" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><path d="M50 0V60" class="meta"/><path d="M92 0V60M8 0V60" class="due"/><path d="M76 0V60M24 0V60" class="sei"/></svg><svg class="pc-linee dritta" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30H100" class="meta"/><path d="M0 4.8H100M0 55.2H100" class="due"/><path d="M0 14.4H100M0 45.6H100" class="sei"/></svg><i class="pc-porta sx"></i><i class="pc-porta dx"></i><i class="pc-pozzetto"></i>`;
const bloccato = p => p.excluded && p.pf >= 3;      // terzo fallo grave: esce comunque, entra la riserva in automatico
const adatti = (p, g) => !g.fuori && !bloccato(p) && (g.ruolo === 0) === p.isGK;
function pedina(p, coda, cons, migliore) {
  const g = p.scheda, q = coda.find(x => x.esce === p), c = q ? null : cons.find(x => x.p === p), e = q?.entra || c?.g;
  const luce = entra ? !q && adatti(p, entra) ? ' puo' : ' no' : bloccato(p) || esce && esce !== p ? ' no' : '';
  return `<button type="button" class="pc-g pc-campo${esce === p ? ' scelto' : ''}${q ? ' cambia' : c ? ' proposta' : ''}${luce}${entra && p === migliore ? ' migliore' : ''}" data-campo="${p.i}" style="${p.excluded ? POZZETTO : luogo(p.i)}" aria-label="${pulito(g.nomeIntero || g.nome)}, energia ${energia(p.stamina)}%${q ? `, esce per ${pulito(e.nome)}` : c ? `, consigliato ${pulito(e.nome)}` : ''}">`
    + `<span class="pc-coppia">${calotta(g, p.stamina)}${e ? calotta(e, e.stamina, 'pc-entra') : ''}${falli(q ? e.pf : p.pf)}</span><span class="pc-nome">${pulito(q ? e.nome : g.nome)}</span></button>`;
}
function riserva(g, coda, migliore) {
  const q = coda.some(x => x.entra === g), ok = esce && !q && adatti(esce, g);
  return `<button type="button" class="pc-g pc-riserva${ok ? ' puo' : esce || g.fuori || q || entra && entra !== g ? ' no' : ''}${entra === g ? ' scelto' : ''}${ok && g === migliore ? ' migliore' : ''}" data-riserva="${g.num}" aria-label="${pulito(g.nomeIntero || g.nome)}, ${RUOLI_BREVI[g.ruolo]}, energia ${energia(g.stamina)}%">`
    + `<span class="pc-coppia">${calotta(g, g.stamina)}${falli(g.fuori ? 3 : g.pf)}</span><span class="pc-nome">${pulito(g.nome)}</span><span class="pc-sotto"><span class="pc-posto" style="${luogo(g.ruolo)}" title="${RUOLI_BREVI[g.ruolo]}"><i></i></span><b>${g.ovr}</b></span></button>`;
}
export function disegnaPanchina() {
  const t = teams[0], box = document.getElementById('panchinaBox'); if (!box || !t.rosa) return;
  // la stamina di chi è in acqua è quella del corpo in campo
  for (const p of t.players) if (p.scheda) p.scheda.stamina = p.stamina;
  const coda = t.coda || [], cons = cambiConsigliati(t), riserve = t.rosa.filter(g => !g.inAcqua), n = cons.length;
  const stanchi = cons.every(c => /^stanco|^in panchina/.test(c.motivo));
  // chi va meglio, da una parte e dall'altra: stesso posto, poi chi adesso rende di più (o di meno, se deve uscire)
  const vale = g => valoreAdesso(g.ovr, g.stamina) + (esce && g.ruolo === esce.scheda.ruolo ? 12 : 0);
  if (esce) riserve.sort((a, b) => adatti(esce, b) - adatti(esce, a) || vale(b) - vale(a));
  const migliore = esce && (cons.find(c => c.p === esce)?.g || riserve.find(g => adatti(esce, g) && !coda.some(x => x.entra === g)));
  const daTogliere = entra && t.players.filter(p => adatti(p, entra) && !coda.some(x => x.esce === p))
    .sort((a, b) => (b.scheda.ruolo === entra.ruolo) - (a.scheda.ruolo === entra.ruolo) || valoreAdesso(a.ovr, a.stamina) - valoreAdesso(b.ovr, b.stamina))[0];
  const chi = esce ? esce.scheda : entra;
  const testa = `<div class="pc-testa">${chi ? `<b>${pulito(chi.nomeIntero || chi.nome)}</b><strong>${chi.ovr}</strong>` : '<b>Panchina</b>'}</div>`;
  const azione = n
    ? `<button type="button" class="m-cta corta pc-cons" data-tutti><span><b>${stanchi ? (n === 1 ? 'Cambia lo stanco' : 'Cambia gli stanchi') : n === 1 ? 'Fai il cambio consigliato' : 'Fai i cambi consigliati'}</b></span><em>${n}</em></button>`
    : `<button type="button" class="m-cta corta pc-riprendi" data-riprendi><span class="m-play"></span><span><b>Riprendi</b></span></button>`;
  box.innerHTML = `<div class="pc-vasca">${VASCA}${t.players.map(p => pedina(p, coda, cons, daTogliere)).join('')}</div>`
    + `<div class="pc-lato">${testa}<div class="pc-lista">${riserve.map(g => riserva(g, coda, migliore)).join('')}</div></div>`
    + `<div class="pc-azioni">${coda.length ? '<button type="button" class="azione-secondaria" data-azzera>Annulla</button>' : ''}${azione}</div>`;
  const tocca = (q, fa) => box.querySelectorAll(q).forEach(b => { b.onclick = () => { if (fa(b) !== false) disegnaPanchina(); }; });
  const scambia = (p, g) => { if (chiediCambio(t, p, g)) esce = entra = null; };
  tocca('[data-campo]', b => {
    const p = t.players[+b.dataset.campo]; if (bloccato(p)) return false;
    if (coda.some(x => x.esce === p)) { annullaRichiesta(t, p); esce = entra = null; return; }      // toccare un cambio già pronto lo toglie
    if (entra) { if (adatti(p, entra)) scambia(p, entra); return; }
    esce = esce === p ? null : p;
  });
  tocca('[data-riserva]', b => {
    const g = t.rosa.find(x => x.num === +b.dataset.riserva); if (g.fuori || coda.some(x => x.entra === g)) return false;
    if (esce) { if (adatti(esce, g)) scambia(esce, g); return; }
    entra = entra === g ? null : g;
  });
  tocca('[data-tutti]', () => { esce = entra = null; for (const c of cambiConsigliati(t)) chiediCambio(t, c.p, c.g); });
  tocca('[data-azzera]', () => { esce = entra = null; t.coda = []; });
  tocca('[data-riprendi]', () => { document.getElementById('goBtn').click(); return false; });
}
export function azzeraScelta() { esce = entra = null; }
// v1.81: quanti cambi convengono adesso lo dice un numero accanto a «Cambi» (0 = niente numero)
export const quantiCambi=()=>teams[0].rosa?cambiConsigliati(teams[0]).length:0;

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
