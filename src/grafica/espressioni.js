// ESPRESSIONI DEL VISO (solo disegno: non tocca mai il gioco e non usa numeri casuali).
// Il modello può avere delle forme alternative del viso (morph target, fatte in Blender: strumenti/blender/scheletro.py,
// funzioni interno_bocca ed espressioni) e una bocca che si apre, con interno e denti. Dalla v1.04 bocca, denti, quattro forme
// della bocca e la luce di tutte le forme vengono dal pacchetto v12 di Ale (strumenti/viso-v12.mjs): la bocca si apre al
// massimo a 0,75 (BOCCA_MAX: il pacchetto avverte che a 1 gli angoli della bocca si rovinano). Qui un piccolo controller mescola le forme
// per ottenere sette espressioni, con passaggi morbidi e ritorno al viso neutro. Se il modello non ha le forme (o ne ha solo
// alcune) si usano solo quelle che il file .glb contiene davvero, lette al caricamento; senza forme non succede nulla.
import { ball, game, fight, teams, goalX } from '../stato.js';
import { TEMPI_REPLAY } from '../replay.js';
import { NOMI_CLIP_ESULTANZA } from './esultanza-registrata.js';
import { mimicaEsultanza, preparaMimica } from './mimica-esultanza.js';

// ricetta di ogni espressione: peso (0-1) di ciascuna forma del viso. Come nel foglio delle espressioni del concept di Ale,
// ogni espressione muove TUTTO il viso (sopracciglia, occhi, guance, naso, bocca, mento), non solo la bocca.
// Forme: _d / _s = lato destro / sinistro del personaggio.
export const ESPRESSIONI = {
  focus:        { sopracciglia_giu: 0.75, sopracciglia_aggrottate: 0.35, occhi_stretti: 0.3, labbra_strette: 0.7, mento_su: 0.6, bocca_giu: 0.25 },     // determinato
  effort:       { sopracciglia_aggrottate: 0.8, sopracciglia_giu: 0.3, occhi_stretti: 0.85, naso_arricciato: 0.6, guance_su: 0.6, labbro_su: 0.55,
                  bocca_larga: 0.9, bocca_aperta: 0.06 },                                                                                         // sforzo: denti stretti
  anger:        { sopracciglia_aggrottate: 1, sopracciglia_giu: 0.5, occhi_stretti: 0.55, naso_arricciato: 1, guance_su: 0.5, bocca_aperta: 0.75,
                  labbro_su: 1, bocca_larga: 0.35, bocca_giu: 0.35 },                                                                            // rabbia: l'urlo
  euphoria:     { bocca_aperta: 0.75, labbro_su: 0.7, bocca_larga: 0.55, sorriso_d: 0.85, sorriso_s: 0.85, guance_su: 0.9, sopracciglia_su: 1,
                  occhi_stretti: 0.25 },                                                                                                          // euforia: l'urlo del gol
  celebrate:    { sorriso_d: 1, sorriso_s: 1, guance_su: 0.8, labbro_su: 0.6, bocca_aperta: 0.4, bocca_larga: 0.6, sopracciglia_su: 0.55,
                  occhi_stretti: 0.25 },                                                                                                          // sorriso largo
  wink:         { occhio_chiuso_s: 1, sorriso_d: 1, sorriso_s: 0.25, guance_su: 0.4, sopracciglia_su: 0.3, labbro_su: 0.35, bocca_aperta: 0.1 },  // occhiolino
  disappointed: { sopracciglia_su_interno: 1, bocca_giu: 1, mento_su: 0.6, occhio_chiuso_d: 0.2, occhio_chiuso_s: 0.2 },                         // delusione
};
export const BOCCA_MAX = 0.75;      // apertura massima della bocca (viso v12)
const ENTRA = 7, ESCE = 4;      // velocità dei passaggi (per secondo): si entra un po' più in fretta di quanto si esca

// da chiamare una volta per corpo: trova le forme che il modello ha davvero. null = nessuna espressione disponibile.
export function preparaViso(maglia) {
  const D = maglia && maglia.morphTargetDictionary;
  if (!D || !maglia.morphTargetInfluences) return null;
  const forme = Object.keys(D);
  const ricette = {};
  for (const [nome, r] of Object.entries(ESPRESSIONI)) {
    const usabili = Object.entries(r).filter(([f]) => f in D);
    if (usabili.length) ricette[nome] = usabili.map(([f, w]) => [D[f], Math.min(f === 'bocca_aperta' ? BOCCA_MAX : 1, Math.max(0, w))]);
  }
  if (!Object.keys(ricette).length) return null;
  const pesi = maglia.morphTargetInfluences; pesi.fill(0);
  return { pesi, ricette, forme, indici:D, mimica:preparaMimica(D), voluti:new Float32Array(pesi.length),
    attuale:null, esultava:false, uscitaGol:0 };
}

function raccorda(V, dt, entra, esce) {
  const su=1-Math.exp(-entra*dt), giu=1-Math.exp(-esce*dt);
  for (let i=0;i<V.pesi.length;i++) {
    const a=V.pesi[i], b=V.voluti[i];
    V.pesi[i]=Math.min(1,Math.max(0,a+(b-a)*(b>a?su:giu)));
  }
}

// porta il viso verso l'espressione «nome» (null = neutro) con l'intensità data (0-1), in modo morbido
export function aggiornaViso(V, nome, intensita, dt) {
  if (!V) return;
  V.attuale = nome && V.ricette[nome] ? nome : null;
  V.voluti.fill(0);
  if (V.attuale) { const k = Math.min(1, Math.max(0, intensita)); for (const [i, w] of V.ricette[V.attuale]) V.voluti[i] = w * k; }
  raccorda(V,dt,ENTRA,V.uscitaGol>0?24:ESCE);
}

// MOMENTI: espressioni a tempo, avviate da cambiamenti di stato che il gioco ha già (nessuna regola nuova)
const momento = new WeakMap();      // giocatore → { nome, k, fino, resta }; resta: secondi disegnati, perché nella serie dei rigori game.time è fermo
const segna = (p, nome, k, durata, gol=false) => { if (p) momento.set(p, { nome, k, fino: game.time + durata, resta: durata * 1.3, gol }); };
const fermoDelGol = () => game.state==='stop' && ball.inRete && !ball.holder;
let golPrima = false; const esclusoPrima = new WeakMap();

// Una respinta può finire in rete. Il tabellino conferma la parata solo
// quando il tiro è concluso, prima che cambi l'identità di chi ha tirato.
export function reazioneAllaParata(tipo, testo, evento) {
  if (tipo!=='parata' || !evento?.extra?.esitoConfermato || !evento.p?.isGK) return;
  const portiere=evento.p, tiratore=ball.shooter;
  segna(portiere,'focus',1,1.6);      // resta concentrato (Ale, 24/12: «non ho capito perché il portiere sorride»); la gioia è nell'esultanza vera
  if (tiratore && tiratore.team!==portiere.team) segna(tiratore,'disappointed',.9,1.8);
}
function osserva(p) {
  // gol: palla appena entrata in rete → euforia per chi ha segnato e (un po' meno) per i compagni, delusione per gli altri
  const gol=fermoDelGol();
  if (gol && !golPrima) {
    const segnano = teams.find(t => Math.sign(goalX(t)) === Math.sign(ball.x));
    for (const t of teams) for (const q of t.players) {
      if (t === segnano) segna(q, 'celebrate', q === ball.shooter ? .46 : .34, TEMPI_REPLAY.attesaGol, true);
      else segna(q, 'disappointed', q.isGK ? .79 : .56, TEMPI_REPLAY.attesaGol, true);
    }
  }
  golPrima = gol;
  // espulsione appena fischiata: rabbia
  const escl = !!p.excluded;
  if (escl && !esclusoPrima.get(p)) segna(p, 'anger', 1, 3.5);
  esclusoPrima.set(p, escl);
}

// quale espressione adesso: prima i momenti, poi gli stati continui
//  - sforzo: gesto di tiro o passaggio in corso (p.act), tiro in carica (p.charging), lotta al centro (fight), sprint (p.sprinting)
//  - occhiolino: chi ha appena fatto una finta riuscita (p.fakeUntil)
//  - concentrazione (determinato): chi ha la palla, e il portiere quando la palla è a meno di 8 m dalla sua porta, quando para e nei rigori
//  - dopo il gol, finché la partita non riprende: esultanza lieve per chi ha segnato, delusione per gli altri
export function espressioneDi(p) {
  if (!p || !p.team) return [null, 0];
  const m = momento.get(p);
  if (m?.gol) {
    if (fermoDelGol()) {
      // Durante lo stop scorre il conto alla ripresa; il tempo dei gesti normali rimane fermo.
      const fase=Math.max(0,Math.min(1,1-game.timer/TEMPI_REPLAY.attesaGol));
      return [m.nome,m.k*Math.sin(Math.PI*fase)];
    }
    momento.delete(p);
  }
  else if (m && game.time < m.fino && m.resta > 0) return [m.nome, m.k];
  if (p.isGK && (game.penalty || p.tentativoPortiere?.attiva)) return ['focus', 1];      // in porta mai denti in vista: sembrano un sorriso
  if (game.state !== 'play') return [null, 0];
  if (p.fakeUntil > game.time) return ['wink', 1];      // finta riuscita (regole.js): occhiolino
  if ((p.act && !p.act.done) || p.charging) return ['effort', 1];
  if (fight.active && (fight.boa === p || fight.def === p)) return ['effort', 0.8];
  if (p.sprinting) return ['effort', 0.6];
  if (ball.holder === p) return ['focus', 1];
  if (p.isGK && Math.abs(ball.x + goalX(p.team)) < 8) return ['focus', 0.8];
  return [null, 0];
}

// per il ciclo di disegno: aggiorna il viso del giocatore secondo il gioco
export function visoGiocatore(p, dt) {
  const V = p.mesh && p.mesh.corpo && p.mesh.corpo.viso; if (!V) return;
  osserva(p);
  const m=momento.get(p); if (m) m.resta-=dt;
  const es=p.mesh.corpo.esultanzaRegistrata;
  if (es?.attivo && (es.parata || !ball.holder && game.state==='stop') && !p.excluded && !p.uscendo) {
    const clip=NOMI_CLIP_ESULTANZA[es.clip];
    if (mimicaEsultanza(V,clip,es)) {
      V.attuale=clip;
      V.esultava=true;
      raccorda(V,dt,34,32);
      return;
    }
  }
  if (V.esultava) V.uscitaGol=.30;
  V.esultava=false;
  const [nome, k] = espressioneDi(p);
  aggiornaViso(V, nome, k, dt);
  V.uscitaGol=Math.max(0,V.uscitaGol-dt);
}
