// La scelta viene letta solo dopo che il battitore ha raccolto la palla.
// undefined = ancora fermo, null = autobattuta, compagno = passaggio.
import { dist } from './costanti.js';
import { camera } from './grafica/scena.js';
import { direzioneSulCampo } from './grafica/direzione-camera.js';
import { inp, inputEpoch, pressed, prev, released } from './input.js';
import { game } from './stato.js';
import { PASSAGGI, RITMO_ATTACCO } from './taratura.js';
import { humanPassTarget, laneClear, openness, passLaneRisk } from './tiri.js';

function appoggioLibero(p) {
  let vicino = null, metri = PASSAGGI.lungo;
  for (const q of p.team.players) {
    if (q === p || q.excluded || q.uscendo || q.rientro?.varco) continue;
    const d = dist(p, q);
    if (d < 1.2 || d > metri || openness(q) < PASSAGGI.libero) continue;
    if (!laneClear(p, q.x, q.z, p.team, .55) || passLaneRisk(p, q) >= RITMO_ATTACCO.rischioPassaggio) continue;
    vicino = q; metri = d;
  }
  return vicino;
}

export function bersaglioBattutaScadenza(p, ix = inp.x, iz = inp.z) {
  if (Math.hypot(ix, iz) < .3) {
    const appoggio = appoggioLibero(p);
    if (appoggio) return appoggio;
  }
  const m = humanPassTarget(p, ix, iz, { camera });
  return m && !m.rientro?.varco ? m : null;
}

export function scegliBattutaScadenza(r) {
  const p = r.battitore, dallaPresa = r.attesa - r.prontaDa;
  if (!p.team.human || game.autoplay)
    return dallaPresa >= .35 ? appoggioLibero(p) : undefined;

  // Per il movimento conta il gesto sullo schermo: la camera può ancora
  // ruotare mentre una leva già inclinata resta nella stessa posizione.
  const x = inp.schermoX ?? inp.x, y = inp.schermoY ?? inp.z;
  if (!r.comandi || r.comandi.epoch !== inputEpoch)
    r.comandi = { x: prev.schermoX ?? prev.x ?? 0, y: prev.schermoY ?? prev.z ?? 0, epoch: inputEpoch, tastoD: false };
  const c = r.comandi;
  if (pressed('desktopPass')) c.tastoD = true;
  if (pressed('pass') || (c.tastoD && released('desktopPass'))) {
    c.tastoD = false;
    let mira = inp;
    if (released('desktopPass') && !x && !y && Math.hypot(prev.schermoX, prev.schermoY) >= .3)
      mira = camera ? direzioneSulCampo(camera, prev.schermoX, prev.schermoY, {}) : prev;
    const compagno = bersaglioBattutaScadenza(p, mira.x, mira.z);
    if (compagno) return compagno;
  }
  // Chi ha iniziato a mirare con D può completare il passaggio al rilascio.
  // Il limite parte dalla presa, anche se il tasto resta premuto o viene ripetuto.
  if (dallaPresa >= (c.tastoD && inp.desktopPass ? 4 : 3)) return null;
  if (inp.desktopPass) return;
  const modulo = Math.hypot(x, y), iniziale = Math.hypot(c.x, c.y);
  if (modulo < .18) { c.x = 0; c.y = 0; }
  // Serve una nuova spinta o un cambio chiaro di direzione (oltre 45°).
  if (modulo >= .32 && (iniziale < .32 || x*c.x + y*c.y < .7071*modulo*iniziale)) return null;
}
