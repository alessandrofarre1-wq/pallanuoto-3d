// v2.07: la finta del computer ha sempre un motivo (FINTA_MOTIVO in taratura.js, finta-motivo.js).
// Ale, dal video del 26/12: «a volte i giocatori fintano a metà campo senza motivo».
// La finta è la minaccia di un tiro: il computer la comincia solo entro la distanza di tiro (8 m), con il corpo verso la porta (69°), a
// braccio libero (nessun avversario di movimento entro 1,5 m, non sotto contrasto) e con qualcuno da spostare (un difensore davanti a
// distanza da muro o il portiere con una linea libera). Con un avversario a un braccio la palla si protegge o si passa.
// 1. In partita (computer contro computer, motore vero senza grafica): ogni finta comincia dove ha un motivo; le finte restano e portano
//    al tiro (v1.13: il tiro fintato è frequente); «finta e poi passa» resta raro.
// 2. La regola, caso per caso (fintaSenzaMotivo): lontano, addosso, sotto contrasto, girato, angolo, nessuno da spostare.
// 3. Chi è comandato dal giocatore finta quando vuole: controllo.js non passa dalla regola.
// Uso: node tests/finte-motivo-v207.mjs [--tempi=24] [--stampa]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode();
const opzione = k => process.argv.find(s => s.startsWith('--' + k + '='))?.slice(k.length + 3);
// v2.13: 24 tempi invece di 6. Con sei tempi le finte sono una decina e bastava una partita che va in un altro modo per scendere sotto la soglia
// (3 in 6 tempi con lo scivolamento di fianco, 30 in 24: la media vera è 1,25 per tempo); le soglie per tempo restano quelle
// v2.31: 48 tempi e ognuno da capo. Prima i cronometri del tempo precedente restavano negli atleti e i conti cambiavano di un quarto da una prova
// all'altra senza che il gioco fosse cambiato. Misurato così il gioco dà 1,14 finte per tempo e il 7,6% di tiri fintati (144 tempi, v2.29-v2.32):
// le soglie sono quei valori meno l'oscillazione di 48 tempi
const tempi = Number(opzione('tempi') || 48), stampa = process.argv.includes('--stampa');
globalThis.window = globalThis;
let seme = 203;
window.__rnd = () => { seme = (seme + 0x6d2b79f5) | 0; let r = Math.imul(seme ^ (seme >>> 15), 1 | seme); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
const { game: G, teams, ball: B, goalX, other, allPlayers, setCtrl } = await import('../src/stato.js');
const { applicaSquadre } = await import('../src/giocatori.js');
const { azzeraStatistiche } = await import('../src/statistiche.js');
const { resetDisposizioneTattica } = await import('../src/entrate.js');
const { applicaSchema, copiaSchema } = await import('../src/schemi.js');
const { kickoff } = await import('../src/regole.js');
const { update } = await import('../src/partita.js');
const { azzeraGara } = await import('../src/azzera-gara.js');

// I numeri della regola, scritti qui a mano: la prova non li legge dal gioco che deve controllare (in fondo si confrontano con taratura.js)
const REGOLA = { lontano: 8, spazio: 1.5, giro: 1.2 };
const TOLLERANZA = 0.06;      // la finta comincia dentro il passo di gioco: a fine fotogramma i corpi si sono mossi di qualche centimetro
const misura = p => {
  const t = p.team, ax = goalX(t) - p.x, az = -p.z, d = Math.hypot(ax, az) || 1;
  let vicino = 99; for (const o of other(t).players) if (!o.excluded && !o.isGK) vicino = Math.min(vicino, Math.hypot(o.x - p.x, o.z - p.z));
  return { d, vicino, giro: Math.acos(Math.max(-1, Math.min(1, (p.fx * ax + p.fz * az) / d))) };
};

// ---- 1. In partita
const finte = [], tiri = []; let passaggiDopoFinta = 0;
for (let k = 0; k < tempi; k++) {
  seme = 203 + k * 7;
  applicaSquadre(k % 2 ? 'ESP' : 'ITA', k % 2 ? 'SRB' : 'HUN');
  azzeraGara();      // v2.31: ogni tempo comincia pulito, come una partita vera; prima restavano i tempi di quello di prima
  for (const t of teams) { Object.assign(t, { human: false, score: 0, defPlay: [2, 0, 1][k % 3], atkPlay: 0, timeouts: 2, coda: [], cambio: null }); resetDisposizioneTattica(t); applicaSchema(t, copiaSchema('arco')); }
  Object.assign(G, { period: 1, clock: 180, shot: 28, time: 0, possT: 0, possTeam: null, autoplay: true }); setCtrl(null);
  azzeraStatistiche(); kickoff();
  const visti = new Map(); let ultimoTiro = null;
  for (let f = 0; f < 60 * 450 && G.period === 1 && G.clock > 0; f++) {
    const prima = new Map(allPlayers.map(p => [p, misura(p)]));
    update(1 / 60);
    for (const p of allPlayers) {
      const a = p.act;
      if (a?.kind === 'fake' && visti.get(p) !== a) {
        visti.set(p, a);
        // le due misure, prima e dopo il passo: la decisione è presa in mezzo
        const m0 = prima.get(p), m1 = misura(p), m = { d: Math.min(m0.d, m1.d), vicino: Math.max(m0.vicino, m1.vicino), giro: Math.min(m0.giro, m1.giro) };
        finte.push({ tempo: k, t: +G.time.toFixed(2), chi: p.team.short + ' #' + p.num, ...m, serie: !!a.combo, p, possT: G.possT, poi: null });
      }
    }
    if (B.state === 'flight' && B.shooter && B.revisioneTiro !== ultimoTiro) {
      ultimoTiro = B.revisioneTiro;
      const ultima = finte.findLast(x => x.p === B.shooter && x.possT === G.possT && x.tempo === k && !x.poi);
      if (B.kind === 'shot' || B.kind === 'lob') { tiri.push({ fintato: !!ultima }); if (ultima) ultima.poi = 'tiro'; }
      else if (B.kind === 'pass' && ultima) { ultima.poi = 'passaggio'; passaggiDopoFinta++; }
    }
  }
}
const cm = x => x.toFixed(2);
if (stampa) for (const x of finte) console.log(`tempo ${x.tempo} ${x.t}s ${x.chi}: porta ${cm(x.d)} m, avversario ${cm(x.vicino)} m, giro ${(x.giro * 180 / Math.PI).toFixed(0)}°${x.serie ? ', nella carica' : ''} → ${x.poi || '-'}`);
const lontane = finte.filter(x => x.d > REGOLA.lontano + TOLLERANZA), addosso = finte.filter(x => x.vicino < REGOLA.spazio - TOLLERANZA), girate = finte.filter(x => x.giro > REGOLA.giro + 0.05);
const fintati = tiri.filter(x => x.fintato).length, conTiro = finte.filter(x => x.poi === 'tiro').length;
console.log(`${tempi} tempi di 3 minuti: ${finte.length} finte del computer (${(finte.length / tempi * 4).toFixed(1)} ogni 4 tempi), ${tiri.length} tiri di cui ${fintati} dopo una finta (${(100 * fintati / Math.max(1, tiri.length)).toFixed(0)}%); dopo la finta ${conTiro} tiri e ${passaggiDopoFinta} passaggi`);
console.log(`  oltre ${REGOLA.lontano} m dalla porta: ${lontane.length}; con un avversario entro ${REGOLA.spazio} m: ${addosso.length}; girati oltre 69°: ${girate.length}; la più lontana ${cm(Math.max(...finte.map(x => x.d)))} m, l'avversario più vicino ${cm(Math.min(...finte.map(x => x.vicino)))} m`);
const elenco = q => q.slice(0, 4).map(x => `${x.chi} a ${cm(x.d)} m dalla porta, avversario a ${cm(x.vicino)} m, giro ${(x.giro * 180 / Math.PI).toFixed(0)}°`).join('; ');
assert.equal(lontane.length, 0, `nessuna finta oltre ${REGOLA.lontano} m dalla porta: ${elenco(lontane)}`);
assert.equal(addosso.length, 0, `nessuna finta con un avversario a un braccio (${REGOLA.spazio} m): ${elenco(addosso)}`);
assert.equal(girate.length, 0, `nessuna finta con il corpo girato via dalla porta: ${elenco(girate)}`);
assert.ok(finte.length >= tempi * .75, `le finte restano: almeno tre ogni quattro tempi (${finte.length} in ${tempi} tempi)`);
assert.ok(fintati / Math.max(1, tiri.length) >= 0.05, `il tiro fintato resta frequente: ${fintati} tiri su ${tiri.length} dopo una finta`);
assert.ok(conTiro >= passaggiDopoFinta, `dopo la finta si tira più spesso di quanto si passa: ${conTiro} tiri, ${passaggiDopoFinta} passaggi`);

// ---- 2. La regola, caso per caso
const { FINTA_MOTIVO, FINTA_CARICA, FINTA_SCARICO } = await import('../src/taratura.js');
const { fintaSenzaMotivo, fintaHaMotivo, chiSpostaLaFinta } = await import('../src/finta-motivo.js');
applicaSquadre('ITA', 'HUN');
const [t, d] = teams; t.dir = 1; d.dir = -1; G.time = 100; G.state = 'play';
const h = t.players[4], portiere = d.players[0], dif = d.players[1];
function scena({ x = 6, z = 2.6, verso = null, difensore = null, pressato = false, portiereFuori = false, muro = [] } = {}) {
  for (const p of allPlayers) Object.assign(p, { excluded: false, uscendo: false, act: null, pressatoUntil: 0, x: -6 - p.i * 0.8, z: p.team === t ? -8 : 8, fx: p.team.dir, fz: 0 });
  Object.assign(portiere, { x: 11.8, z: 0, excluded: portiereFuori });
  const ax = 12.5 - x, az = -z, l = Math.hypot(ax, az), ux = ax / l, uz = az / l;
  const dove = ([avanti, lato]) => ({ x: x + ux * avanti - uz * lato, z: z + uz * avanti + ux * lato });
  const giro = verso ?? 0, cs = Math.cos(giro), sn = Math.sin(giro);
  Object.assign(h, { x, z, fx: ux * cs - uz * sn, fz: ux * sn + uz * cs, pressatoUntil: pressato ? G.time + 1 : 0 });
  if (difensore) Object.assign(dif, dove(difensore));
  muro.forEach((m, i) => Object.assign(d.players[2 + i], dove(m)));
  return h;
}
const casi = [
  ['libero a 7 m, di fronte: si minaccia il portiere', {}, null, 'portiere'],
  ['difensore 2,5 m davanti, a distanza da muro', { difensore: [2.5, 0.3] }, null, 'muro'],
  ['a metà campo (11 m dalla porta)', { x: 1.5, z: 0 }, 'lontano'],
  ['a 8,5 m dalla porta', { x: 4, z: 0 }, 'lontano'],
  ['a 7,9 m dalla porta', { x: 4.6, z: 0 }, null, 'portiere'],
  ['difensore a 1,2 m davanti', { difensore: [1.2, 0] }, 'addosso'],
  ['difensore a 1 m alle spalle (il caso del video, secondo 40)', { difensore: [-1, 0] }, 'addosso'],
  ['difensore a 1,3 m di fianco', { difensore: [0, 1.3] }, 'addosso'],
  ['difensore a 1,6 m davanti: è il muro da spostare', { difensore: [1.6, 0] }, null, 'muro'],
  ['sotto contrasto', { pressato: true }, 'pressato'],
  ['girato di 90° rispetto alla porta', { verso: Math.PI / 2 }, 'girato'],
  ['girato di 60°: ancora verso la porta', { verso: Math.PI / 3 }, null, 'portiere'],
  ['porta vuota e nessuno davanti: si tira', { portiereFuori: true }, 'nessuno'],
  ['cinque difensori a 4 m chiudono ogni linea', { muro: [[4, 0], [4, 0.9], [4, -0.9], [4, 1.8], [4, -1.8]] }, 'nessuno'],
];
for (const [nome, s, atteso, chi] of casi) {
  const p = scena(s);
  assert.equal(fintaSenzaMotivo(p), atteso, nome);
  assert.equal(fintaHaMotivo(p), atteso === null, nome);
  if (chi) assert.equal(chiSpostaLaFinta(p), chi, nome + ': chi si sposta');
}
// la finta che non viene da una scelta di tiro (prima dello scarico) vuole anche la porta in vista: l'ala sui 2 metri no
const ala = scena({ x: 10.5, z: 4.4 });
assert.equal(fintaSenzaMotivo(ala), null, "l'ala che ha deciso di tirare può fintare");
assert.equal(fintaSenzaMotivo(ala, { vista: true }), 'angolo', "l'ala sui 2 metri che deve solo passare non finta");
assert.equal(fintaSenzaMotivo(scena(), { vista: true }), null, 'dal perimetro, di fronte, la finta prima dello scarico resta');
assert.equal(fintaHaMotivo(portiere), false, 'il portiere non finta');
console.log(`la regola, ${casi.length + 4} casi: lontano, addosso, sotto contrasto, girato, angolo, nessuno da spostare`);

// ---- 3. Numeri e confini
assert.deepEqual({ lontano: FINTA_MOTIVO.lontano, spazio: FINTA_MOTIVO.spazio, giro: FINTA_MOTIVO.giro }, REGOLA, 'i numeri della regola sono quelli di taratura.js');
assert.ok(FINTA_CARICA.lontano === FINTA_MOTIVO.lontano && FINTA_CARICA.spazio === FINTA_MOTIVO.spazio && FINTA_CARICA.giro === FINTA_MOTIVO.giro, 'la finta nella carica usa la stessa distanza, lo stesso spazio e lo stesso giro');
assert.equal(FINTA_SCARICO, 0.15, '«finta e poi passa» resta raro (v1.13)');
const sorgente = nome => fs.readFileSync(new URL('../src/' + nome, import.meta.url), 'utf8');
assert.ok(!/finta-motivo|fintaHaMotivo|fintaSenzaMotivo/.test(sorgente('controllo.js')), 'chi è comandato dal giocatore finta quando vuole: controllo.js non passa dalla regola');
// ogni finta che il computer comincia in ia.js passa dalla regola: sei avvii, cinque con la regola; il sesto è la preparazione della palombella
// dentro aiShoot, che nessuno chiama più (in partita non parte mai) e che traiettorie-v071 prova così com'è
const ia = sorgente('ia.js');
assert.equal((ia.match(/startAct\(p,'fake'/g) || []).length, 6, 'le finte che il computer comincia in ia.js sono sei: una nuova deve passare dalla regola');
assert.equal((ia.match(/fintaHaMotivo\(p/g) || []).length, 5, 'cinque passano da fintaHaMotivo: nella carica, 1 contro 0, separata, prima dello scarico, da libero');
console.log('PASS la finta del computer ha un motivo');
