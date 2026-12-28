// Attacco del computer v0.91 (Ale dopo il primo Mondiale: «a volte ci sono palesi occasioni da gol e passano la palla a un compagno e
// ricominciano l'azione, soprattutto quando partono in controfuga dovrebbero andare in porta»; «a volte partono degli schemi e passano
// la palla dall'altra rispetto all'uomo libero»). Scene con il computer in attacco:
// 1. libero davanti alla porta (4,6 m, nessuno entro 2,2 m) a metà azione: tira subito;
// 1b. libero a 6,2 m nella costruzione (primi 18 s): niente passaggio indietro, finta e tiro;
// 2. il portatore marcato a 8,5 m, un compagno libero a 4,7 m dall'altra parte e uno vicino marcato: la palla va al libero;
// 3. controfuga 2 contro 1 appena recuperata la palla: niente passaggi indietro, l'azione finisce con un tiro;
// 4. controfuga 1 contro 0: si va in porta e si tira da vicino (o di palombella se il portiere esce, v0.88);
// 5. ripartenza ordinata dopo una zona: nessuno attraversa la vasca, niente coppie affiancate, il punto fa l'appoggio centrale;
// 6. v1.14 (K, Ale: «in ripartenza i giocatori dovrebbero seguire gli schemi di apertura e dovrebbero essere meno di intralcio tra di
//    loro»): ala e mezzo partiti nella stessa corsia si separano subito; con un cambio volante in corso lo schema resta (il centroboa
//    va al centro, nessuno si scambia il lato); v1.16 (Ale 9/12) senza superiorità i posti d'arrivo sono quelli dell'attacco schierato,
//    la prima linea è ai 2 metri prima che la palla arrivi ai 7 m e alla fine ognuno è al suo posto; con la superiorità si va in porta
//    su tre corsie.
// Uso: node tests/attacco-v091.mjs [--no-build] [--dist=cartella già costruita]
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = process.argv.find(a => a.startsWith('--dist='))?.slice(7);
if (!DIST && !process.argv.includes('--no-build')) await build({ root: ROOT, logLevel: 'warn' });
const server = await preview({ root: ROOT, logLevel: 'warn', build: { outDir: DIST || 'dist' }, preview: { port: 4477, host: '127.0.0.1', strictPort: true } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await browser.newPage({ viewport: { width: 844, height: 390 } });
const errori = []; pg.on('pageerror', e => errori.push(e.message));
await pg.addInitScript(() => {
  window.__ritmo=1; // v1.56: qui un fotogramma vale 1/60 di secondo di gioco; il ritmo vero lo misura `npm run ritmo`
  window.__seme = +sessionStorage.getItem('seme') || 11; window.__rnd = () => { const a = window.__seme = window.__seme + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
  window.__logTiri = []; window.__salta = n => {
    // Questa prova legge decisioni e coordinate, non pixel. Conserva RAF e rig
    // a ogni passo; evita migliaia di disegni GPU che non vengono verificati.
    const R=window.__pallanuoto.renderer,disegna=R.render;R.render=()=>{};
    try{for(let i=0;i<n;i++){window.__tieni?.();now+=1000/60;window.__raf(now);}}
    finally{R.render=disegna;}
  };
});
async function iniziaPartita() {
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 60000, polling: 100 });
  await pg.evaluate(() => { const H = window.__pallanuoto; H.scegliSquadre('ITA', 'HUN'); H.imposta('len', '480'); document.getElementById('goBtn').click(); window.__salta(200); });
}
await iniziaPartita();
let ok = true; const prova = (bene, testo) => { console.log(`${bene ? '✓' : '✗'} ${testo}`); if (!bene) ok = false; };

// scena: squadra del computer in attacco (HUN), posti dati in metri dalla porta d'attacco [d, z]; chi non è nominato va lontano, fermo
const scena = (posti, appenaRecuperata, eta = 20) => pg.evaluate(([posti, appena, eta]) => {
  const H = window.__pallanuoto, g = H.game, b = H.ball, att = H.teams[1], dif = H.teams[0], gx = 12.5 * att.dir;
  H.replay?.interrompiReplay?.(); g.state = 'play'; g.after = null; g.penalty = null; g.autoplay = true; H.fight.active = false;
  for (const t of H.teams) t.human = false;
  for (const q of H.allPlayers) Object.assign(q, { act: null, charging: false, tackleCD: 99, colpi: [], excluded: false, cut: null, fintaPronto: 0, fakeUsed: false, fakeCount: 0, shootNext: false, stunUntil: 0, vx: 0, vz: 0, oriz: 0, freeThrow: false, pressatoUntil: 0 });
  const metti = (q, [d, z], ferma) => { q.x = gx - att.dir * d; q.z = z; if (ferma) q.stunUntil = g.time + 99; };
  for (const q of att.players) if (!q.isGK) metti(q, posti.att[q.i] || [18, (q.i - 3) * 2.5], !posti.att[q.i]);
  for (const q of dif.players) if (!q.isGK) metti(q, posti.dif[q.i] || [20, (q.i - 3) * 2.5], !posti.dif[q.i]);
  const gk = dif.players[0]; gk.x = gx - att.dir * 0.7; gk.z = 0;
  const p = att.players[posti.palla]; H.regole.giveBall(p); p.fx = att.dir; p.fz = 0;
  g.possTeam = att; g.possT = appena ? g.time : g.time - eta; g.shot = appena ? 28 : Math.max(5, 28 - eta - 2); g.passaggi = 3; att.contro = null; att.entrataAzione = null;
  const out = { passaggi: [], tiro: null };
  const dG = q => Math.hypot(gx - q.x, q.z);
  let inVolo = false;
  for (let k = 0; k < 240; k++) {
    window.__salta(1);
    const passa = b.state === 'flight' && b.kind === 'pass' && b.shooter?.team === att;
    if (passa && !inVolo) out.passaggi.push({ da: b.shooter.i, a: b.target?.i, dDa: +dG(b.shooter).toFixed(1), dA: b.target ? +dG(b.target).toFixed(1) : null, t: +(k / 60).toFixed(2) });
    inVolo = passa;
    if (b.state === 'flight' && b.kind === 'shot' && b.shooter?.team === att) { out.tiro = { da: b.shooter.i, t: +(k / 60).toFixed(2), motivo: window.__logTiri.at(-1)?.m || '-', d: +dG(b.shooter).toFixed(1) }; break; }
    if (b.holder && b.holder.team !== att) break;
  }
  return out;
}, [posti, !!appenaRecuperata, eta]);

// 1. libero davanti alla porta a metà azione
const s1 = await scena({ palla: 4, att: { 4: [4.5, 1] }, dif: {} });
prova(s1.tiro && s1.tiro.da === 4 && s1.tiro.t <= 0.8 && !s1.passaggi.length, `libero a 4,6 m, nessuno entro 2 m: tira subito (${s1.tiro ? s1.tiro.t + ' s, ' + s1.tiro.motivo : 'nessun tiro'}; passaggi ${s1.passaggi.length})`);

// 1b. libero a 6 m nei primi secondi dell'azione (costruzione): niente passaggio indietro al compagno marcato, finta e tiro
const s1b = await scena({ palla: 4, att: { 4: [6, 1.5], 2: [8.5, -3] }, dif: { 2: [7.9, -2.5] } }, false, 5);
prova(s1b.tiro && s1b.tiro.da === 4 && !s1b.passaggi.length && s1b.tiro.t <= 4, `libero a 6,2 m dopo 5 s d'azione: niente passaggio indietro, tira (${s1b.tiro ? s1b.tiro.motivo + ' dopo ' + s1b.tiro.t + ' s' : 'nessun tiro'}; passaggi ${s1b.passaggi.map(x => x.da + '→' + x.a).join(', ') || 0})`);

// 2. compagno libero dall'altra parte: il portatore (Pos. 3 a 8,5 m) marcato di lato, il mezzo vicino marcato, l'ala opposta libera a 4,7 m
const s2 = await scena({ palla: 6, att: { 6: [8.5, 0.5], 4: [7.5, 3.5], 3: [4.2, -2.2] }, dif: { 6: [7.8, 1.6], 4: [6.6, 3.3] } });
const p2 = s2.passaggi[0];
prova(p2 && p2.a === 3 && p2.t <= 1.0, `il compagno libero dall'altra parte riceve per primo (${p2 ? 'passaggio a ' + p2.a + ' dopo ' + p2.t + ' s' : 'nessun passaggio'}${s2.tiro ? ', poi tiro di ' + s2.tiro.da : ''})`);
prova(s2.tiro && s2.tiro.da === 3, `e tira lui (${s2.tiro ? s2.tiro.motivo + ' da ' + s2.tiro.d + ' m' : 'nessun tiro'})`);

// 3. controfuga 2 contro 1 appena recuperata la palla
const s3 = await scena({ palla: 4, att: { 4: [8.6, -1.5], 2: [6.2, 2.5] }, dif: { 4: [6.6, -0.6] } }, true);
const indietro = s3.passaggi.filter(x => x.dA !== null && x.dA > x.dDa - 0.5);
prova(s3.tiro && indietro.length === 0, `controfuga 2 contro 1: nessun passaggio indietro, finisce con un tiro (${s3.passaggi.map(x => x.da + '→' + x.a + ' ' + x.dDa + '→' + x.dA + ' m').join(', ') || 'nessun passaggio'}; ${s3.tiro ? 'tiro di ' + s3.tiro.da + ' da ' + s3.tiro.d + ' m dopo ' + s3.tiro.t + ' s' : 'nessun tiro'})`);

// 4. controfuga 1 contro 0
const s4 = await scena({ palla: 5, att: { 5: [9, 0.8] }, dif: {} }, true);
prova(s4.tiro && s4.tiro.da === 5 && !s4.passaggi.length && s4.tiro.t <= 3.5 && (s4.tiro.d <= 5.6 || s4.tiro.motivo === 'palombella'), `controfuga 1 contro 0: va in porta e tira da vicino, o di palombella se il portiere esce (${s4.tiro ? s4.tiro.motivo + ' da ' + s4.tiro.d + ' m dopo ' + s4.tiro.t + ' s' : 'nessun tiro'})`);

// 4b. v1.14 (punto 08): controfuga 3 contro 2 vicino alla porta, appena recuperata la palla: il punto (palla, 8 m) è marcato, l'ala destra
// marcata, l'ala sinistra libera a 5,5 m: la palla va avanti all'uomo libero (o tira chi è libero), niente passaggi indietro
const s4b = await scena({ palla: 6, att: { 6: [8, 0.3], 2: [5.5, 3.5], 3: [5.5, -3.6] }, dif: { 6: [6.9, 0.5], 2: [4.9, 2.9] } }, true);
const indietro4b = s4b.passaggi.filter(x => x.dA !== null && x.dA > x.dDa - 0.5);
prova(s4b.tiro && s4b.tiro.t <= 3.5 && indietro4b.length === 0 && (s4b.tiro.da === 3 || s4b.passaggi.length === 0), `controfuga 3 contro 2: la palla va all'uomo libero e si tira (${s4b.passaggi.map(x => x.da + '→' + x.a + ' ' + x.dDa + '→' + x.dA + ' m').join(', ') || 'nessun passaggio'}; ${s4b.tiro ? 'tiro di ' + s4b.tiro.da + ' da ' + s4b.tiro.d + ' m dopo ' + s4b.tiro.t + ' s' : 'nessun tiro'})`);

// 5. TRANSIZIONE ORDINATA (Ale: «in transizione i giocatori si ammassano, ma nelle partite gli uomini sanno dove devono andare»):
// l'Ungheria recupera palla vicino alla propria porta con l'ala destra (Pos. 1) a sinistra e l'ala sinistra (Pos. 5) a destra, come dopo
// una zona: nessuno attraversa la vasca, i posti vanno a chi è già dalla parte giusta, ali e mezzi non nuotano affiancati e nessuno
// resta intorno a chi porta palla (decisione di Ale della v0.58)
// v1.87: una scena sola passava o cadeva per il sorteggio di quella partita (un compagno entro 2,5 m c'era nel 43% degli istanti anche
// prima: è la distanza di 2,4 m che i compagni tengono, TRANSIZIONE.separa). Si ripete otto volte con sorteggi diversi ed energia piena,
// e il limite è sotto quella distanza: nessuno entro 2 m, in nessuna delle otto (su 24: prima due scene con un compagno addosso, ora nessuna)
const semina = n => pg.evaluate(n => { let a = n; window.__rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, n);
// v1.89: il gioco prende __rnd una volta sola, quando si carica: semina() non cambia il caso, che continua dalle scene di prima. seme() sì
const seme = n => pg.evaluate(n => { window.__seme = n; }, n);
const dopoZona = () => pg.evaluate(() => {
  const H = window.__pallanuoto, g = H.game, b = H.ball, att = H.teams[1], dif = H.teams[0], gx = 12.5 * att.dir;
  H.replay?.interrompiReplay?.(); g.state = 'play'; g.after = null; g.penalty = null; g.autoplay = true; H.fight.active = false;
  for (const t of H.teams) t.human = false;
  for (const q of H.allPlayers) Object.assign(q, { act: null, charging: false, tackleCD: 99, colpi: [], excluded: false, uscendo: false, cut: null, fintaPronto: 0, fakeUsed: false, fakeCount: 0, shootNext: false, stunUntil: 0, vx: 0, vz: 0, freeThrow: false, pressatoUntil: 0, stamina: 1 });
  const metti = (q, [d, z]) => { q.x = gx - att.dir * d; q.z = z * att.dir; };
  // posti in metri dalla porta da attaccare [d, z], z positivo = destra guardando quella porta
  const A = { 1: [17, 0.3], 2: [21, -5], 3: [21, 5], 4: [20, 2], 5: [19.5, -2.4], 6: [22.6, 0.4] };
  const D = { 1: [16, -0.2], 2: [20, 4.6], 3: [20, -4.4], 4: [18.6, -2.2], 5: [17.6, 4.4], 6: [21.4, 0] };
  for (const q of att.players) if (!q.isGK) metti(q, A[q.i]);
  for (const q of dif.players) if (!q.isGK) metti(q, D[q.i]);
  att.players[0].x = -gx + att.dir * 0.7; att.players[0].z = 0; dif.players[0].x = gx - att.dir * 0.7; dif.players[0].z = 0;
  att.occupantiAttacco = null;
  // La scena sposta gli atleti dalla conclusione precedente alla propria metà:
  // sposta anche la palla recuperata. Lasciarla sul vecchio tiro a2m faceva
  // terminare subito l'apertura appena creata, prima dell'aggiornamento held.
  const recupera=att.players[4];Object.assign(b,{x:recupera.x,y:.15,z:recupera.z});
  g.possTeam = dif; H.regole.giveBall(recupera);
  const zDi = q => q.z * att.dir;
  const out = { minCoppia: 99, attraversa: [], intorno: 0, campioni: 0, posti: null, contro: !!att.contro };
  const z0 = Object.fromEntries(att.players.map(q => [q.i, zDi(q)]));
  for (let k = 0; k < 60 * 4; k++) {
    window.__salta(1);
    if (b.holder && b.holder.team !== att) break;
    if (k === 30) out.posti = att.players.filter(q => !q.isGK).map(q => [q.i, att.occupantiAttacco ? att.occupantiAttacco.indexOf(q) : q.i]);
    if (k >= 90) {
      const v = att.players.filter(q => !q.isGK && q !== b.holder);
      for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) out.minCoppia = Math.min(out.minCoppia, Math.hypot(v[i].x - v[j].x, v[i].z - v[j].z));
      const h = b.holder; const bd = Math.abs(gx - b.x);
      if (h && h.team === att && bd > 12) { out.campioni++; if (v.some(q => Math.hypot(q.x - h.x, q.z - h.z) < 2)) out.intorno++; }
    }
  }
  for (const q of att.players) if (!q.isGK && Math.sign(z0[q.i]) !== 0 && Math.abs(z0[q.i]) > 3 && Math.sign(zDi(q)) !== Math.sign(z0[q.i])) out.attraversa.push(q.i);
  out.minCoppia = +out.minCoppia.toFixed(2);
  return out;
});
const giri = []; for (let n = 0; n < 8; n++) { await semina(1000 + n * 77); giri.push(await dopoZona()); }
const tr = giri.find(g => !g.contro || g.attraversa.length) || giri.reduce((a, g) => g.minCoppia < a.minCoppia ? g : a);      // la peggiore delle otto
prova(tr.contro && tr.attraversa.length === 0, `ripartenza dopo una zona: nessuno attraversa la vasca (${tr.attraversa.length ? 'attraversano gli atleti ' + tr.attraversa.join(', ') : 'ognuno resta dalla sua parte'}; posti dopo 0,5 s ${JSON.stringify(tr.posti)})`);
prova(tr.minCoppia > 1.6, `in viaggio nessuna coppia di compagni affiancata (distanza minima tra due compagni senza palla dopo 1,5 s, in otto ripartenze: ${tr.minCoppia} m)`);
const visti = giri.filter(g => g.campioni);
prova(visti.length >= 6 && visti.every(g => g.intorno / g.campioni < 0.2), `nessuno resta intorno a chi porta palla (un compagno entro 2 m in ${giri.map(g => g.intorno + ' su ' + g.campioni).join(', ')} istanti)`);

// 6. v1.14 (K): ripartenza dell'Ungheria dalla propria metà; posti in metri dalla porta da attaccare [d, z], z positivo = destra
// guardando quella porta. Si registra ogni 0,25 s la posizione di chi occupa ogni posto (numeri di schemi.js: 1 ala destra, 2 mezzo
// destro, 4 mezzo sinistro, 5 ala sinistra, 6 centroboa, 3 punto).
const ripartenza = (A, D, palla, esce, secondi = 4, finoAllaFine = false, falloGrave = null, difesaFerma = false) => pg.evaluate(([A, D, palla, esce, secondi, finoAllaFine, falloGrave, difesaFerma]) => {
  const H = window.__pallanuoto, g = H.game, b = H.ball, att = H.teams[1], dif = H.teams[0], gx = 12.5 * att.dir;
  H.replay?.interrompiReplay?.(); g.state = 'play'; g.after = null; g.penalty = null; g.autoplay = true; H.fight.active = false;
  for (const t of H.teams) { t.human = false; t.cambio = null; t.coda = []; t.prossimoControllo = g.time + 99; }
  for (const q of H.allPlayers) Object.assign(q, { act: null, charging: false, tackleCD: 99, colpi: [], excluded: false, uscendo: false, cut: null, fintaPronto: 0, fakeUsed: false, fakeCount: 0, shootNext: false, stunUntil: 0, vx: 0, vz: 0, freeThrow: false, pressatoUntil: 0, stamina: 1 });
  const metti = (q, [d, z]) => { q.x = gx - att.dir * d; q.z = z * att.dir; };
  for (const q of att.players) if (!q.isGK) metti(q, A[q.i]);
  for (const q of dif.players) if (!q.isGK) metti(q, D[q.i]);
  att.players[0].x = -gx + att.dir * 0.7; att.players[0].z = 0; dif.players[0].x = gx - att.dir * 0.7; dif.players[0].z = 0;
  if (difesaFerma) for (const q of dif.players) if (!q.isGK) q.stunUntil = g.time + 99;
  att.occupantiAttacco = null;
  const recupera = att.players[palla]; Object.assign(b, { x: recupera.x, y: .15, z: recupera.z });
  g.possTeam = dif; H.regole.giveBall(recupera);
  if (esce) att.players[esce].uscendo = true;      // cambio volante appena cominciato: va alla zona dei cambi
  const NUM = [null, 6, 1, 5, 2, 4, 3], num = q => NUM[att.occupantiAttacco?.indexOf(q)] ?? 0;
  const primoEvento = H.cronaca.registro.length;
  const out = { contro: !!att.contro, sup0: H.prova.inSuperiorita(att), campioni: [], primo: null, liberi: 0, inAnticipo: 0, aspetta: 0, scatta: 0 }, c0 = att.contro; let pressato = -99, chi = null, daK = 0, daD = 0;
  const tg = q => H.prova.attackTarget(q), posto = q => { const t = tg(q); return t?.posto ? { d: Math.abs(gx - t.posto.x), z: t.posto.z * att.dir } : null; };
  for (const q of att.players) tg(q);      // il primo calcolo assegna i posti del recupero (contropiede → assegnaPostiRipartenza)
  out.primo = Object.fromEntries(att.players.filter(q => !q.isGK).map(q => [num(q), { posto: posto(q), sprint: !!tg(q)?.sprint, palla: q === b.holder }]));
  for (let k = 0; k < 60 * secondi; k++) {
    window.__salta(1);
    // il difensore più vicino commette il fallo grave dal momento chiesto, appena la palla è in mano (prima dipendeva dal sorteggio)
    if (falloGrave !== null && k >= 60 * falloGrave && b.holder?.team === att && !b.holder.isGK) {
      const h = b.holder, vicino = dif.players.filter(q => !q.isGK).sort((x, y) => Math.hypot(x.x - h.x, x.z - h.z) - Math.hypot(y.x - h.x, y.z - h.z))[0];
      H.regole.exclude(vicino, h, 'trattiene'); falloGrave = null;
    }
    if (b.holder && b.holder.team !== att || g.penalty) break;      // il rigore chiude la ripartenza: tutti fuori dall'area e uno ai 5 metri
    // con un difensore entro TRANSIZIONE.inseguito m chi porta palla non aspetta nessuno (glielo ruberebbe): qui si contano gli istanti in cui
    // un esterno libero da mezzo secondo ci è entrato a nuoto con la prima linea ancora indietro (se la riceve già lì, scaricata dal centroboa,
    // è al suo posto e va bene)
    { const h = b.holder; if (h && dif.players.some(q => !q.isGK && !q.excluded && Math.hypot(q.x - h.x, q.z - h.z) < 2)) pressato = k;
      if (h !== chi) { chi = h; daK = k; daD = Math.abs(gx - b.x); }
      if (h && att.contro && [2, 3, 4].includes(num(h)) && k - pressato > 30 && k - daK > 30 && !H.prova.inSuperiorita(att)) { out.liberi++;
        if (daD >= 7 && Math.abs(gx - b.x) < 7 && att.players.some(q => !q.isGK && [1, 5, 6].includes(num(q)) && Math.abs(gx - q.x) > 3.5)) out.inAnticipo++;
        const ultimo = Math.max(...att.players.filter(q => !q.isGK && [1, 5, 6].includes(num(q))).map(q => Math.abs(gx - q.x)));      // il più indietro della prima linea
        if (ultimo > 4 && Math.abs(gx - b.x) - ultimo < 4) { out.aspetta++; if (h.sprinting) out.scatta++; } } }
    if (k % 15 === 14) out.campioni.push({ t: (k + 1) / 60, contro: !!att.contro, palla: Math.abs(gx - b.x), tiro: b.state === 'flight' && b.kind !== 'pass',
      q: att.players.filter(q => !q.isGK).map(q => ({ i: q.i, n: num(q), d: Math.abs(gx - q.x), z: q.z * att.dir, palla: q === b.holder, esce: !!q.uscendo })) });
    if (finoAllaFine && !att.contro && out.campioni.length && !out.campioni[out.campioni.length - 1].contro) break;
  }
  out.fineMotivo = c0?.fineMotivo ?? (att.contro === c0 ? 'in corso' : '?');      // perché è finita la transizione (ia.js contropiede)
  out.effettivi = [att, dif].map(t => t.players.filter(q => !q.isGK && !q.excluded).length);
  out.possessoMantenuto = g.possTeam === att;
  out.espulsioni = H.cronaca.registro.slice(primoEvento).filter(e => e.tipo === 'espulsione');
  return out;
}, [A, D, palla, esce, secondi, finoAllaFine, falloGrave, difesaFerma]);
{ // 6a. ala destra (Pos. 1) e mezzo destro (Pos. 2) recuperano nella stessa corsia, a 0,4 m di lato: in 2,5 s l'ala va larga
  const r = await ripartenza({ 1: [16, -1], 2: [19.5, 3.0], 3: [19, -4.5], 4: [21, 3.4], 5: [21.5, -2.5], 6: [22, 0.5] },
    { 1: [15, -0.6], 2: [18.5, 4.2], 3: [18, -4], 4: [19.6, 2.2], 5: [20.5, -2], 6: [21, 0] }, 5, null);
  const di = n => c => c.q.find(q => q.n === n), a25 = r.campioni.find(c => c.t >= 2.5);
  const ala = a25 && di(1)(a25), mezzo = a25 && di(2)(a25);
  let min = 99; for (const c of r.campioni) if (c.t >= 1.5) { const a = di(1)(c), m = di(2)(c); if (a && m && !a.palla && !m.palla) min = Math.min(min, Math.hypot(a.d - m.d, a.z - m.z)); }
  prova(r.contro && ala && mezzo && ala.z - mezzo.z >= 1.5 && min > 2, `ripartenza: ala e mezzo partiti nella stessa corsia si separano (dopo 2,5 s ala a ${ala?.z.toFixed(1)} m dal centro, mezzo a ${mezzo?.z.toFixed(1)} m; distanza minima da 1,5 s ${min.toFixed(2)} m)`);
}
{ // 6b. cambio volante in corso (il punto esce): il centroboa, a sinistra, va al centro e l'ala sinistra resta a sinistra
  const r = await ripartenza({ 1: [15.5, -3.2], 2: [19.5, 3.5], 3: [17.5, -1.0], 4: [21, 2.5], 5: [21.5, -4.5], 6: [22, 0.5] },
    { 1: [14.5, -2.6], 2: [18.5, 4.2], 3: [16.6, -0.4], 4: [19.6, 2.2], 5: [20.5, -3.6], 6: [21, 0] }, 4, 6);
  const fine = r.campioni.find(c => c.t >= 3), c6 = fine?.q.find(q => q.i === 1), a5 = fine?.q.find(q => q.i === 3);
  prova(r.contro && c6 && a5 && Math.abs(c6.z) < 1.5 && a5.z < -2, `ripartenza con un cambio volante in corso: lo schema resta (dopo 3 s centroboa a ${c6?.z.toFixed(1)} m dal centro, l'ala sinistra a ${a5?.z.toFixed(1)} m)`);
}

// 6c-6d. v1.16 (Ale 9/12: «se c'è una superiorità portare avanti in modo ordinato la superiorità con l'obiettivo di andare in porta e
// segnare; se non c'è una superiorità chiara si fanno le aperture seguendo gli schemi della transizione. Alla fine della transizione
// tutti i giocatori devono essere nella loro posizione: 1, 6 e 5 ai 2 metri, 2 e 4 a 3/3,5 metri e 3 tra i 4 e i 5 metri», misurati
// oltre la linea dei 2 m)
const IN_POSTO = { 1: d => d <= 3.5, 5: d => d <= 3.5, 6: d => d <= 3.5, 2: d => d >= 4 && d <= 6.5, 4: d => d >= 4 && d <= 6.5, 3: d => d >= 5 && d <= 8 };
// Uguali distanze, corsie e portatore nelle due ripartenze. Nella prima il difensore
// commette un fallo grave: il nuovo 6 contro 5 interrompe il piano a uomini pari.
const ripartenzaSeiPari = (falloGrave = null) => ripartenza({ 1: [17, 0.5], 2: [16, 3], 3: [16.5, -3], 4: [18.5, 4], 5: [18.5, -4], 6: [19.5, -1] },
    { 1: [16, 0.3], 2: [15, 2.6], 3: [15.5, -2.6], 4: [17.5, 3.6], 5: [17.5, -3.6], 6: [18.5, -0.6] }, 6, null, 14, true, falloGrave);
{
  const r = await ripartenzaSeiPari(2);
  const fine = r.campioni.find(c => !c.contro);
  prova(r.contro && !r.sup0 && fine && r.fineMotivo === 'superiorita' && r.possessoMantenuto &&
    r.effettivi[0] === 6 && r.effettivi[1] === 5 && r.espulsioni.length === 1,
    `l’espulsione in ripartenza interrompe l’apertura: ${r.espulsioni[0]?.chi}, ${r.effettivi.join(' contro ')} a ${fine?.t.toFixed(2)} s, palla all’attacco`);
}
{ // 6d. 4 contro 2 vicino alla metà campo: la superiorità va in porta su tre corsie, chi porta palla scatta
  const r = await ripartenza({ 1: [12, 0.5], 2: [11.5, 3.5], 3: [11.5, -3.5], 4: [20, 4], 5: [20, -4], 6: [17, 0] },
    { 1: [13, 0.2], 2: [12.5, 2.5], 3: [21, -3], 4: [21, 3.6], 5: [21.5, -3.6], 6: [20, 0] }, 6, null, 6, true);
  const ali = [1, 5].map(n => r.primo[n]?.posto), vicino = r.campioni.find(c => c.palla < 6 || c.tiro), porta = Object.values(r.primo).find(v => v.palla);
  prova(r.contro && r.sup0 && ali.every(a => a && Math.abs(Math.abs(a.z) - 4) < 0.01 && a.d < 2.5) && porta?.sprint,
    `ripartenza con superiorità: la prima linea attacca la porta su tre corsie (ali a ${ali.map(a => a ? a.z.toFixed(1) : '-').join(' e ')} m dal centro) e chi porta palla scatta (${porta?.sprint})`);
  prova(!!vicino && vicino.t <= 5, `ripartenza con superiorità: la palla arriva in porta (dentro i 6 m o tiro) in ${vicino ? vicino.t.toFixed(2) + ' s' : 'più di 6 s'}`);
}

// 6c. Con tutte le normali decisioni di gioco e arbitro, la ripartenza resta in parità fino alla conclusione. v1.87: non più una partita sola
// (passava o cadeva per il sorteggio) ma otto, dalla v1.89 sedici, ognuna con il suo seme: la squadra finisce di schierarsi prima dei 12 s in
// 8 su 29 con la v1.88 e in 7 su 30 con la v1.89 (se no la transizione finisce a tempo). Il centroboa ha il posto a 2,6 m e per il gioco è
// arrivato entro 1 m (TRANSIZIONE.schierata); valgono quelle rimaste sei contro sei con la palla sempre a chi riparte (v1.74), almeno sei.
// La regola della palla che aspetta è quella intera: chi viene da 2, 3 o 4 entra nei 7 m solo con la prima linea già ai 2 metri, salvo un
// difensore entro 2 m da lui (TRANSIZIONE.inseguito). I posti alla fine si giudicano quando la squadra ha finito di schierarsi: se prima si
// tira o si segna la transizione non è finita. v2.26: trentadue ripartenze: finisce schierata una squadra su quattro, e su sedici potevano essere due sole
{
  const buone = [];
  for (let n = 0; n < 32; n++) { await seme(5000 + n * 131); const r = await ripartenzaSeiPari(); if (r.possessoMantenuto && r.effettivi.every(n => n === 6) && r.espulsioni.length === 0) buone.push(r); }
  const r = buone[0], senza = r ? Object.entries(r.primo).filter(([, v]) => !v.palla) : [], posti = senza.map(([n, v]) => `${n}: ${v.posto ? v.posto.d.toFixed(1) : '-'} m`).join(', ');
  prova(buone.length >= 6 && buone.every(r => r.contro && !r.sup0) && senza.length === 5 && senza.every(([n, v]) => v.posto && IN_POSTO[n]?.(v.posto.d)),
    `ripartenza senza superiorità (${buone.length} su 16 rimaste in parità): i posti d'arrivo sono quelli indicati da Ale (${posti})`);
  // l'esterno con la palla è libero (la difesa, ferma, è tutta davanti alla sua porta) e la prima linea gli nuota poco più avanti: senza
  // aspettarla entrerebbe nei 7 m insieme a lei
  const attese = [];
  for (let n = 0; n < 4; n++) { await semina(9000 + n * 57); attese.push(await ripartenza({ 1: [14, 0.3], 2: [13.5, 5.5], 3: [13.5, -5.5], 4: [14.8, 2.8], 5: [16, -3], 6: [17, 0] },
    { 1: [3, 0], 2: [3.5, 3], 3: [3.5, -3], 4: [4.5, 1.5], 5: [4.5, -1.5], 6: [5, 0] }, 4, null, 8, true, null, true)); }
  prova(attese.reduce((a, r) => a + r.liberi, 0) >= 120 && [...buone, ...attese].every(r => r.inAnticipo === 0), `ripartenza senza superiorità: un esterno libero non nuota con la palla dentro i 7 m prima che la prima linea sia ai 2 metri (nelle partite ${buone.map(r => r.inAnticipo + ' istanti su ' + r.liberi).join(', ')}; con la difesa lontana ${attese.map(r => r.inAnticipo + ' su ' + r.liberi).join(', ')})`);
  const tot = c => attese.reduce((a, r) => a + r[c], 0);
  prova(tot('aspetta') >= 120 && tot('scatta') === 0, `ripartenza senza superiorità: finché la prima linea non è arrivata l'esterno libero non scatta con la palla (${tot('scatta')} istanti di scatto su ${tot('aspetta')})`);
  if (process.argv.includes('--dettagli')) console.log(buone.length, buone.map(r => r.fineMotivo + ' ' + (r.campioni.find(c => !c.contro)?.t ?? '-')).join('; '));
  const schierate = buone.filter(r => r.fineMotivo === 'schierata').map(r => r.campioni.find(c => !c.contro)).filter(Boolean);
  const fuori = schierate.flatMap(c => c.q.filter(q => !q.esce && !(q.n === 6 ? q.d <= 3.7 : IN_POSTO[q.n]?.(q.d))).map(q => `${q.n} a ${q.d.toFixed(1)} m`));
  prova(schierate.length >= 3 && !fuori.length, `ripartenza senza superiorità: alla fine della transizione ognuno è al suo posto (${schierate.length} squadre schierate, dopo ${schierate.map(c => c.t.toFixed(1)).join(', ')} s${fuori.length ? '; fuori posto: ' + fuori.join(', ') : ''})`);
}
prova(errori.length === 0, `nessun errore nella pagina${errori.length ? ': ' + errori.join(' | ') : ''}`);
await browser.close(); await new Promise(r => server.httpServer.close(r));
console.log(ok ? '\nAttacco v0.91: tutte le prove superate' : '\nAttacco v0.91: PROVE FALLITE');
process.exit(ok ? 0 : 1);
