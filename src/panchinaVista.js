// Schermata «Cambi» (dalla pausa e fra un tempo e l'altro). v1.78 (Ale: «appena vedo un giocatore stanco, metto in pausa, vado sulla schermata
// dei cambi e schiaccio cambia finché non c'è più nessuno da cambiare»): la vasca con i sette al loro posto e un tasto solo che fa tutti i cambi
// consigliati e poi diventa «Riprendi». v1.81 (Ale: «tutti i giocatori sono uguali … userei una forma semplificata», «puoi usare
// semplicemente il semicerchio con il portiere un po' indietro. Così … puoi inserire le info utili a capire
// se il cambio ha senso»): ogni giocatore è un tondo con il suo numero; l'anello è l'energia che resta, i tre puntini i falli gravi, nell'angolo
// il voto della partita fin qui, quello delle pagelle, e accanto ai falli la valutazione dell'atleta, come in panchina (v1.83). Si può partire da chi esce o da chi entra: resta acceso solo chi va bene.
import { PANCHINA, RUOLI_BREVI, annullaRichiesta, cambiConsigliati, chiediCambio, consiglioInGioco, valoreAdesso } from './panchina.js';
import { game, teams } from './stato.js';
import { nonAncora } from './giocatori.js';
import { annuncia } from './cronaca.js';
import { haAgito, prestazioneDi } from './pagelle.js';
import { votoPartita, votoTesto } from './voto.js';
let esce = null, entra = null;      // scelta a mano: il giocatore in acqua (corpo) oppure la riserva (scheda)
// a semicerchio davanti alla porta da attaccare, che sta in alto, con il portiere più indietro (percentuali; con il telefono in
// orizzontale l'arco è più largo); indici come in formazione (0 portiere … 6 = posizione 3)
const POSTI = [[50, 85], [50, 17], [89, 18], [11, 18], [73, 45], [27, 45], [50, 53]];
const POSTI_VERTICALE = [[50, 88], [50, 15], [84, 15], [16, 15], [79, 44], [21, 44], [50, 61]];
export const luogo = i => { const [x, y] = POSTI[i], [vx, vy] = POSTI_VERTICALE[i]; return `--x:${x}%;--y:${y}%;--vx:${vx}%;--vy:${vy}%`; };
const energia = s => Math.round((s ?? 1) * 100);
const tono = v => v < PANCHINA.stanco * 100 ? 'stanco' : v < 65 ? 'medio' : '';
export const pulito = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const GIRO = 2 * Math.PI * 45;
// v1.83: il tondo della formazione prima della partita, senza energia (sono tutti freschi)
export const disco = g => `<span class="pc-viso"><svg class="pc-tondo${g.ruolo === 0 ? ' portiere' : ''}" viewBox="0 0 100 100" aria-hidden="true"><circle class="pc-disco" cx="50" cy="50" r="46"/><text x="50" y="51">${g.num}</text></svg></span>`;
// un tondo con il numero, bianco come sulla lavagna della tattica e rosso per il portiere; intorno l'energia, che si svuota in senso orario
function tondo(g, stamina, cls = '') {
  const v = energia(stamina);
  return `<span class="pc-viso ${cls}"><svg class="pc-tondo ${tono(v)}${g.ruolo === 0 ? ' portiere' : ''}" viewBox="0 0 100 100" aria-hidden="true"><circle class="pc-fondo" cx="50" cy="50" r="45"/>`
    + `<circle class="pc-energia" cx="50" cy="50" r="45" stroke-dasharray="${(GIRO * v / 100).toFixed(1)} ${GIRO.toFixed(1)}"/><circle class="pc-disco" cx="50" cy="50" r="37"/><text x="50" y="51">${g.num}</text></svg></span>`;
}
// tre puntini, uno per fallo grave: al terzo si esce; accanto, a chi è fuori per un'espulsione, i secondi che mancano
const falli = (n, fuori = 0) => `<span class="pc-falli" role="img" aria-label="${n} falli gravi su 3">${[1, 2, 3].map(k => `<i${k <= n ? ' class="si"' : ''}></i>`).join('')}${fuori ? `<b>${fuori}″</b>` : ''}</span>`;
// il voto fin qui (senza il risultato, che c'è solo alla fine); chi non ha ancora fatto niente non ce l'ha
export function votoAdesso(t, g) { const q = prestazioneDi(t, g); return haAgito(q) ? votoPartita(q, 0, g.ruolo) : null; }
function voto(t, g) { const v = votoAdesso(t, g); return v == null ? '' : `<em class="pc-voto${v >= 7 ? ' bene' : v <= 5 ? ' male' : ''}" aria-label="voto ${votoTesto(v)}">${votoTesto(v)}</em>`; }
export const VASCA = '<svg class="pc-linee" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 13H100" class="due"/><path d="M0 39H100" class="sei"/></svg><i class="pc-porta"></i>';
// dove gioca una riserva: lo stesso semicerchio in piccolo, con il suo posto acceso
export const POSTINI = POSTI.map((_, i) => `<svg class="pc-posto" viewBox="0 0 100 74" role="img" aria-label="${RUOLI_BREVI[i]}">${POSTI.map(([x, y], k) => `<circle cx="${x}" cy="${y * .74}" r="${k === i ? 10 : 6}"${k === i ? ' class="qui"' : ''}/>`).join('')}</svg>`);
const bloccato = p => p.excluded && p.pf >= 3;      // terzo fallo grave: esce comunque, entra la riserva in automatico
const adatti = (p, g) => !g.fuori && !nonAncora(g) && !bloccato(p) && (g.ruolo === 0) === p.isGK;
function pedina(t, p, coda, cons, migliore) {
  const g = p.scheda, q = coda.find(x => x.esce === p), c = q ? null : cons.find(x => x.p === p), e = q?.entra || c?.g;
  const luce = entra ? !q && adatti(p, entra) ? ' puo' : ' no' : bloccato(p) || esce && esce !== p ? ' no' : '';
  return `<button type="button" class="pc-g pc-campo${esce === p ? ' scelto' : ''}${q ? ' cambia' : c ? ' proposta' : ''}${luce}${entra && p === migliore ? ' migliore' : ''}" data-campo="${p.i}" style="${luogo(p.i)}" aria-label="${pulito(g.nomeIntero || g.nome)}, energia ${energia(p.stamina)}%${q ? `, esce per ${pulito(e.nome)}` : c ? `, consigliato ${pulito(e.nome)}` : ''}">`
    + `<span class="pc-coppia">${tondo(g, p.stamina)}${e ? tondo(e, e.stamina, 'pc-entra') : ''}${voto(t, q ? e : g)}</span><span class="pc-nome">${pulito(q ? e.nome : g.nome)}</span><span class="pc-sotto">${falli(q ? e.pf || 0 : p.pf, p.excluded && !bloccato(p) ? Math.max(1, Math.ceil(p.exclUntil - game.time)) : 0)}<b aria-label="valutazione ${(q ? e : g).ovr}">${(q ? e : g).ovr}</b></span></button>`;
}
function riserva(t, g, coda, migliore) {
  const q = coda.some(x => x.entra === g), ok = esce && !q && adatti(esce, g);
  return `<button type="button" class="pc-g pc-riserva${ok ? ' puo' : esce || g.fuori || nonAncora(g) || q || entra && entra !== g ? ' no' : ''}${entra === g ? ' scelto' : ''}${ok && g === migliore ? ' migliore' : ''}" data-riserva="${g.num}" aria-label="${pulito(g.nomeIntero || g.nome)}, ${RUOLI_BREVI[g.ruolo]}, energia ${energia(g.stamina)}%">`
    + `<span class="pc-coppia">${tondo(g, g.stamina)}${voto(t, g)}</span><span class="pc-nome">${pulito(g.nome)}</span>${g.fuori || g.pf ? falli(g.fuori ? 3 : g.pf) : `<span class="pc-falli">${nonAncora(g) ? `<b>dal ${g.dalTempo}° tempo</b>` : ''}</span>`}<span class="pc-sotto">${POSTINI[g.ruolo]}<b>${g.ovr}</b></span></button>`;
}
export function disegnaPanchina() {
  const t = teams[0], box = document.getElementById('panchinaBox'); if (!box || !t.rosa) return;
  // la stamina di chi è in acqua è quella del corpo in campo
  for (const p of t.players) if (p.scheda) p.scheda.stamina = p.stamina;
  const coda = t.coda || [], cons = cambiConsigliati(t), riserve = t.rosa.filter(g => !g.inAcqua), n = cons.length;
  // chi va meglio, da una parte e dall'altra: stesso posto, poi chi adesso rende di più (o di meno, se deve uscire)
  const vale = g => valoreAdesso(g.ovr, g.stamina) + (esce && g.ruolo === esce.scheda.ruolo ? 12 : 0);
  if (esce) riserve.sort((a, b) => adatti(esce, b) - adatti(esce, a) || vale(b) - vale(a));
  const migliore = esce && (cons.find(c => c.p === esce)?.g || riserve.find(g => adatti(esce, g) && !coda.some(x => x.entra === g)));
  const daTogliere = entra && t.players.filter(p => adatti(p, entra) && !coda.some(x => x.esce === p))
    .sort((a, b) => (b.scheda.ruolo === entra.ruolo) - (a.scheda.ruolo === entra.ruolo) || valoreAdesso(a.ovr, a.stamina) - valoreAdesso(b.ovr, b.stamina))[0];
  const chi = esce ? esce.scheda : entra;
  const testa = `<div class="pc-testa">${chi ? `<b>${pulito(chi.nomeIntero || chi.nome)}</b><strong>${chi.ovr}</strong>` : '<b>Panchina</b>'}</div>`;
  const azione = n
    ? `<button type="button" class="m-cta corta pc-cons" data-tutti><span><b>${n === 1 ? 'Cambio consigliato' : 'Cambi consigliati'}</b></span><em>${n}</em></button>`
    : `<button type="button" class="m-cta corta pc-riprendi" data-riprendi><span class="m-play"></span><span><b>Riprendi</b></span></button>`;
  box.innerHTML = `<div class="pc-squadra">${VASCA}${t.players.map(p => pedina(t, p, coda, cons, daTogliere)).join('')}</div>`
    + `<div class="pc-lato">${testa}<div class="pc-lista">${riserve.map(g => riserva(t, g, coda, migliore)).join('')}</div></div>`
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
    const g = t.rosa.find(x => x.num === +b.dataset.riserva); if (g.fuori || nonAncora(g) || coda.some(x => x.entra === g)) return false;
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
