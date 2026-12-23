// v1.77. Ale: «un gol di palomba. Tiro parabilissimo e il portiere non para anche se sta sul palo corretto» e «anche se è spiazzato dovrebbe
// provare a intercettare il tiro, non lanciarsi al lato opposto». Il portiere segue la palombella fino alla mano; chi sta fra i pali prende
// quella che gli arriva a portata, chi è uscito davvero può essere scavalcato. Spiazzato, va comunque dalla parte della palla.
import assert from 'node:assert/strict';
import { tiro } from './tiro-portiere-node.mjs';
const { creaTentativoPortiere, avanzaTentativoPortiere, creaAttesaPortiere } = await import('../src/parata-portiere.js');
const { contattoPortiere } = await import('../src/contatto-portiere.js');
const { pianoPalombella, portataMano, probabilitaPalombella, passoPalombella } = await import('../src/palombella-portiere.js');
const { muoviPortiere } = await import('../src/portiere-movimento.js');
const { profiloTraiettoria } = await import('../src/profili-traiettorie.js');
const { PALOMBELLA, TRAIETTORIE_TIRO } = await import('../src/taratura.js');
const { G, GH, GW, HL } = await import('../src/costanti.js');
const { ball, teams } = await import('../src/stato.js');
const dt = 1 / 60;

// UNA PALOMBELLA VERA CONTRO LA SAGOMA: parabola da «d» m verso il punto [y,z] della porta, portiere a «fuori» m dalla linea.
function palombella({ dir = 1, d = 7, da = 0, z, y = .55, fuori, gz = 0, T = null, sorte = .3 }) {
  const gk = teams[1].players[0]; teams[1].dir = -dir; Object.assign(ball, { holder: null, state: 'flight' });
  Object.assign(gk, { x: dir * (HL - fuori), z: gz, vx: 0, vz: 0, fx: -dir, fz: 0, stamina: 1, tentativoPortiere: null }); gk.s = { ...gk.s, rif: 75, pos: 75 };
  const x0 = dir * (HL - d), t = T ?? profiloTraiettoria({ x: x0, y: .8, z: da, gx: dir * HL, ay: y, az: z, velocita: 20, lob: true, gkX: gk.x }).t;
  const v = { x: (dir * HL - x0) / t, y: (y - .8) / t + G * t / 2, z: (z - da) / t };
  const B = u => ({ x: x0 + v.x * u, y: .8 + v.y * u - G * u * u / 2, z: da + v.z * u, vx: v.x, vy: v.y - G * u, vz: v.z, flightT: u });
  const piano = pianoPalombella(gk, B(dt), { posizione: .6, stamina: 1, attesa: .1 }), prob = probabilitaPalombella(piano);
  const tent = creaTentativoPortiere(gk, B(dt), { probabilita: prob, caso: sorte, time: 10, precedente: creaAttesaPortiere(gk, B(0), { time: 10 - dt }), lob: true });
  let presa = false, vicino = 9;
  for (let i = 2; i * dt < t && !presa; i++) {
    const p = tent.piano;
    muoviPortiere(gk, { x: p.corpoX, z: p.corpoZ, gk: true, tiro: true, palombella: passoPalombella(.6, 1) }, dt);
    avanzaTentativoPortiere(tent, gk, B(i * dt), 10 + i * dt);
    const a = B((i - 1) * dt), b = B(i * dt);
    presa = !!contattoPortiere([a.x, a.y, a.z], [b.x, b.y, b.z], .1106, tent.sferePrima, tent.sfere);
    for (const k of [24, 25]) { const c = tent.sfere[k].centro; vicino = Math.min(vicino, Math.hypot(c[0] - b.x, c[1] - b.y, c[2] - b.z)); }
  }
  return { presa, vicino, prob, tent, gk };
}
let prese = 0, tutte = 0;
for (const dir of [1, -1]) for (const d of [5, 7, 8.5]) for (const lato of [1, -1]) for (const z of [0, .5, 1, 1.3]) {
  // sul palo giusto: il portiere è già dalla parte della palla
  const r = palombella({ dir, d, z: z * lato, da: lato * 1.5, fuori: .8, gz: Math.min(.7, z) * lato }); tutte++; prese += r.presa;
  assert.ok(r.prob > .7, `a portata: quasi sicura (${r.prob.toFixed(2)} da ${d} m, palla a ${z} m)`);
}
assert.equal(prese, tutte, `dal palo giusto le prende tutte quando non sbaglia (${prese}/${tutte})`);
// Scavalcare un portiere uscito di 3 m si può: la palla gli passa sopra la mano. Con lui in porta la traiettoria resta quella tesa.
let sopra = 0;
for (const dir of [1, -1]) for (const z of [-.9, .9]) for (const d of [6.5, 8.5]) if (!palombella({ dir, d, z, fuori: 3, sorte: .99 }).presa) sopra++;
assert.ok(sopra >= 7, `con il portiere a 3 m dalla porta la palombella passa (${sopra}/8)`);
const vola = gkX => profiloTraiettoria({ x: HL - 6.5, y: .5, z: 0, gx: HL, ay: .55, az: .8, velocita: 20, lob: true, gkX });
const quota = (p, x) => { const u = (x - HL + 6.5) / 6.5; return .5 + .05 * u + G / 2 * p.t * p.t * u * (1 - u); };
assert.equal(vola(HL - 1).t, vola(undefined).t, 'portiere in porta: tesa come prima');
assert.ok(quota(vola(HL - 2.5), HL - 2.5) > 1.45 && vola(HL - 2.5).t <= TRAIETTORIE_TIRO.palombellaMax, 'portiere uscito: gli passa sopra la mano');
assert.ok(PALOMBELLA.portiereFuori >= 1.5);
// Il palo lontano resta difficile, e quella che va fuori la guarda uscire.
assert.ok(palombella({ z: -1.35, da: 0, fuori: 1.1, gz: 1.2, d: 5 }).prob < .5, 'dal palo sbagliato all’altro non ci arriva sempre');
assert.equal(palombella({ z: GW + .9, da: 0, fuori: .8, d: 7 }).prob, 0); assert.equal(palombella({ z: 0, y: GH + .8, fuori: .8, d: 7 }).prob, 0);
assert.ok(portataMano(.5) > .9 && portataMano(1.6) < 0 && portataMano(1.2, 1) < portataMano(1.2, 0), 'chi arretra arriva meno in alto');

// SPIAZZATO: si stava spostando dall'altra parte quando parte il tiro. Mai un passo in più dal lato sbagliato, e prende meno che da fermo.
let ferme = 0, spiazzate = 0, n = 0;
for (const rif of [60, 78, 92]) for (const [pz, py] of [[1.3, .72], [1.3, .13], [.95, .45]]) for (const dist of [5, 6.5, 8]) for (let i = 0; i < 8; i++) {
  const lato = i & 1, verso = i & 2 ? 1 : -1, a = tiro(rif, dist, lato, 21, .7, [pz, py], verso), b = tiro(rif, dist, lato, 21, .7, [pz, py], verso, { contro: 1.2 });
  n++; ferme += a.parata; spiazzate += b.parata;
  assert.ok(b.contrario > -.12, `spiazzato: non si butta dall’altra parte (${b.contrario.toFixed(2)} m, Riflessi ${rif}, da ${dist} m)`);
  assert.ok(b.corpo > -.1 && b.mano > .1, `la mano va verso la palla (${b.mano.toFixed(2)} m)`);
}
assert.ok(spiazzate <= ferme, `spiazzato ne prende meno (${spiazzate} contro ${ferme})`);
console.log(`PASS portiere v1.77: ${tutte} palombelle a portata prese dal palo giusto, ${sopra}/8 passano con il portiere a 3 m; spiazzato va sempre verso la palla (${spiazzate}/${n} parate, da fermo ${ferme}/${n})`);
