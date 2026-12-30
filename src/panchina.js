// ================= PANCHINA E CAMBI VOLANTI (sezione 5, v0.32) =================
// Lista della partita (v0.86: 14, regole World Aquatics 2026): 7 in acqua e 7 riserve. Ogni giocatore della rosa ha la sua stamina: chi è in panchina recupera, chi entra porta
// in acqua quella che ha. Regole World Aquatics (con le modifiche di giugno 2025):
// - il cambio volante si fa senza fermare il gioco: chi esce raggiunge la zona dei cambi della propria squadra (sul bordo,
//   nella propria metà) e il sostituto entra dopo il «cinque»; nei pozzetti (rientro degli espulsi) il cinque non serve più;
// - durante i time-out, tra i tempi e dopo un gol i cambi sono liberi (qui: immediati).
// Lato della vasca: il tavolo della giuria è sul lato vicino alla telecamera (z positivo); panchine, zona dei cambi e pozzetti
// sono sul lato lontano (z negativo). Qui si gestiscono le comparse in acqua dei due cambi. Le riserve sedute seguono la rosa in grafica/riserve-panchina.js.
import { HW, clamp, dist } from './costanti.js';
import { P as VASCA } from './fisica-palla/parametri.js';
import { annuncia } from './cronaca.js';
import { colora, nonAncora, riservaPer, vesti } from './giocatori.js';
import { makePlayerMesh } from './grafica/modello.js';
import { valoriMotore } from './dati/rose.js';
import { ball, ctrl, game, ownGoalX, setCtrl, teams } from './stato.js';
import { puntoPozzetto } from './pozzetto.js';
import { PANCHINA } from './taratura.js';      // soglie e tempi dei cambi: numeri del bilanciamento
import { registraEntranteCambio } from './difesa-cambi.js';
import { attesaCorsia, corsiaZ, imbocco, lineaCambio, puntoIngresso, xZona, zonaCambi } from './corsia-cambi.js';
export { PANCHINA, puntoIngresso, zonaCambi };
// chi entra o esce: un corpo in più per squadra, visibile solo durante il cambio
const comparse = teams.map((t, k) => {
  const m = makePlayerMesh(20 + k, t, true); m.g.visible = false;
  return { uid: 900 + k, team: t, i: 9, isGK: false, mesh: m, x: 0, z: 0, vx: 0, vz: 0, fx: 1, fz: 0, oriz: 0, stamina: 1, phase: 0,
    act: null, excluded: false, pf: 0, mano: 'D', num: 0, s: null, st: null, comparsa: true, visibile: false };
});
// Soli riferimenti visuali: il replay deve poter registrare anche chi è momentaneamente nascosto.
export const comparsePerReplay = Object.freeze(comparse.slice());
export const comparseVisibili = () => comparse.filter(c => c.visibile);
function mostra(c, g, punto) {
  c.num = g.num; c.name = g.nome; c.mano = g.mano; c.scheda=g; c.isGK=g.ruolo===0; c.s = g.s; c.st = valoriMotore(g.s); c.x = punto.x; c.z = punto.z; c.vx = c.vz = 0;
  colora(c.mesh, c.team, c.isGK, g.num, g); c.visibile = true; c.mesh.g.visible = true; c.J = null; c.palmi = null; c.spina = null;
}
function nascondi(c) { c.visibile = false; c.mesh.g.visible = false; }
function guarda(c,dx,dz,dt){
  if(Math.hypot(dx,dz)<1e-6)return;
  const a=Math.atan2(c.fz,c.fx),v=Math.atan2(dz,dx)-a;
  const ang=a+clamp(Math.atan2(Math.sin(v),Math.cos(v)),-dt*5,dt*5);
  c.fx=Math.cos(ang);c.fz=Math.sin(ang);
}
// Il riservista fuori campo ha la stessa fase del crawl degli altri. Frenata
// e raddrizzamento cominciano prima del punto d'attesa.
function vaVerso(c,punto,dt){
  const dx=punto.x-c.x,dz=punto.z-c.z,d=Math.hypot(dx,dz);
  const velocita=Math.min(PANCHINA.velBordo,d*3),k=1-Math.exp(-dt*7);
  const ux=d>0?dx/d:0,uz=d>0?dz/d:0;
  c.vx+=(ux*velocita-c.vx)*k;c.vz+=(uz*velocita-c.vz)*k;
  const passo=Math.hypot(c.vx,c.vz)*dt;
  if(passo>=d){c.x=punto.x;c.z=punto.z;c.vx=c.vz=0;}
  else{c.x+=c.vx*dt;c.z+=c.vz*dt;}
  const v=Math.hypot(c.vx,c.vz);
  if(d>.14)guarda(c,dx,dz,dt);
  c.oriz+=(clamp((v-.18)/.9,0,.9)-c.oriz)*(1-Math.exp(-dt*5));
  return Math.hypot(punto.x-c.x,punto.z-c.z)<.06;

}
function resetGesti(c){
  c.tuffoCambio=null;c.cinqueCambio=null;c.cinqueUntil=0;
}

// la riserva più adatta per far rifiatare p: stesso ruolo se possibile, la più fresca
export function suggerimento(p, escluse) {
  if (p.isGK || !p.scheda || (p.excluded && (!p.alPozzetto || p.pf >= 3))) return null;
  const g = riservaPer(p, escluse);
  // l'espulso nel pozzetto si cambia più volentieri: non costa nulla (niente cinque, la squadra è già in inferiorità)
  return g && (g.stamina ?? 1) >= PANCHINA.fresco && p.stamina < (p.excluded ? PANCHINA.stancoPozzetto : PANCHINA.stanco + 0.08) ? g : null;
}
// chiede un cambio volante (per la squadra del giocatore: dalla schermata Panchina in pausa)
// subito = cambio al volo dal pulsante CAMBI (parte adesso); altrimenti (dalla pausa) si aspetta il primo momento utile
export function chiediCambio(t, p, g, subito = false) {
  if (!p || !g || g.inAcqua || g.fuori || nonAncora(g) || (g.ruolo === 0) !== p.isGK) return false;
  t.coda = (t.coda || []).filter(x => x.esce !== p && x.entra !== g);
  t.coda.push({ esce: p, entra: g, attesa: !subito });
  return true;
}
// primo momento utile per un cambio volante (oltre a gol, time-out e intervalli, che lo rendono immediato): chi esce non ha la palla,
// è lontano dall'azione e la sua squadra ATTACCA. Mai mentre si difende (richiesta di Ale, 15/11/2026: chi esce lascerebbe la squadra
// in inferiorità proprio quando deve difendere). v0.82 (Ale: «non quando l'attacco è già impostato»): solo nella transizione, cioè nei
// primi PANCHINA.transizione secondi del possesso o con la palla ancora nella propria metà. Vale per il giocatore e per il computer.
export function momentoUtile(t, p) {
  if (ball.holder === p || dist(p, ball) < 6) return false;
  if (game.possTeam !== t) return false;
  return game.time - (game.possT || 0) < PANCHINA.transizione || (ball.x - ownGoalX(t)) * t.dir < 12.5;
}
// consiglio da mostrare sul pulsante CAMBI durante il gioco (richiesta di Ale, 15/11/2026): niente nei primi 90 s di partita,
// solo per chi in questo momento può uscire (squadra in attacco o gioco fermo dopo gol/time-out, lontano dalla palla)
export const CONSIGLIO_DOPO = 90;
export function consiglioInGioco(t) {
  if (game.time < CONSIGLIO_DOPO) return null;
  return consigli(t, 3).find(c => game.cambiLiberi || momentoUtile(t, c.p)) || null;
}
export function annullaRichiesta(t, p) { t.coda = (t.coda || []).filter(x => x.esce !== p); }
export function annullaCambio(t) {
  const C = t.cambio; if (!C) return;
  C.esce.uscendo = false; resetGesti(C.esce); resetGesti(comparse[t.idx]); nascondi(comparse[t.idx]); t.cambio = null;
}
// scambio vero e proprio: chi esce lascia la sua stamina e i suoi falli alla scheda, chi entra prende quelli della sua
function scambia(t, p, g, dalPozzetto) {
  const vecchio = p.scheda;
  vecchio.stamina = p.stamina; vecchio.pf = p.pf;
  vesti(p, g); p.stamina = g.stamina ?? 1; p.pf = g.pf || 0; p.uscendo = false; p.cut = null; p.girata = null; p.act = null; p.charging = false;
  annuncia('info', 'Cambio', { squadra: t, dettaglio: `entra #${g.num} ${g.nome}, esce #${vecchio.num}${dalPozzetto ? ' · dal pozzetto' : ''}`, durata: 1.6 });
  return vecchio;
}
// cambio dal pozzetto (sezione 6): l'espulso esce dall'acqua e il compagno entra lì, senza cinque; l'espulsione continua
// (chi entra rientra in campo quando finisce)
function cambioPozzetto(t, p, g) {
  const vecchio = scambia(t, p, g, true), c = comparse[t.idx], P = puntoPozzetto(t);
  mostra(c, vecchio, { x: P.x - t.dir * 0.5, z: P.z - 0.3 });
  t.cambio = { esce:p, entra:g, schedaUscente:vecchio, fase:'pozzetto', t0:game.time };
}
// v1.50 (Ale: il cambio può avvenire fra la metà campo e la linea di porta, «dipende da cosa è meglio per l'azione»): il punto del
// cinque si sceglie all'inizio del cambio, ogni mezzo metro fra PANCHINA.zonaMin e PANCHINA.distZona dalla propria linea di porta. È
// quello in cui chi entra arriva prima nell'azione: tuffo dietro la linea di porta e corsia fino al punto, chi esce che nuota fino al
// punto (il cinque aspetta il più lento), poi la nuotata fino all'altezza della palla.
export function scegliZonaCambio(t, p) {
  const og = ownGoalX(t), ingresso = puntoIngresso(t), zz = lineaCambio - .38, azione = clamp((ball.x - og) * t.dir, 0, 25);
  let migliore = xZona(t, PANCHINA.distZona), costo = Infinity;
  for (let m = PANCHINA.zonaMin; m <= PANCHINA.distZona + 1e-6; m += .5) {
    const x = xZona(t, m), entra = .85 + Math.abs(x - ingresso.x) / PANCHINA.velBordo;
    const esce = Math.hypot(p.x - x, p.z - zz) / PANCHINA.velUscita;
    // v1.87: a parità di tempo il punto dove i due arrivano insieme, così nessuno aspetta fermo
    const c = Math.max(entra, esce) + Math.abs(azione - m) / PANCHINA.velUscita + Math.abs(entra - esce) * .15;
    if (c < costo - 1e-9) { costo = c; migliore = x; }
  }
  return migliore;
}
function inizia(t, p, g, liberi) {
  if (liberi) { scambia(t, p, g); return; }      // dopo un gol, nel time-out e tra i tempi il cambio è libero e immediato
  t.cambio = { esce:p, entra:g, schedaUscente:p.scheda, fase:'esce', tratto:'tuffo', trascorso:0, t0:game.time, zonaX:scegliZonaCambio(t, p) };
  p.uscendo = true;
  if (ctrl === p) { const altro = t.players.filter(q => q !== p && !q.excluded && !q.isGK && !q.uscendo).sort((a, b) => dist(a, ball) - dist(b, ball))[0]; if (altro) setCtrl(altro); }
  const c=comparse[t.idx];mostra(c,g,puntoIngresso(t));resetGesti(c);
  c.fx=0;c.fz=1;c.oriz=0;c.tuffoCambio=0;
}
// il computer cambia chi è stanco quando è lontano dalla palla e non la sta giocando
function cambiDelComputer(t) {
  // l'espulso arrivato al pozzetto si valuta subito (il cambio da lì non costa nulla); gli altri a intervalli
  const inPozzetto = t.players.some(p => p.excluded && p.alPozzetto && p.pf < 3 && !p.valutatoPozzetto);
  if (t.cambio || (t.coda && t.coda.length) || (!inPozzetto && game.time < (t.prossimoControllo || 0))) return;
  for (const p of t.players) if (p.excluded && p.alPozzetto) p.valutatoPozzetto = true;
  t.prossimoControllo = game.time + PANCHINA.controllo;
  let best = null;
  for (const p of t.players) {
    const pozzetto = p.excluded && p.alPozzetto && p.pf < 3;      // dal pozzetto il cambio non costa nulla
    if (p.isGK || (p.excluded && !pozzetto) || ball.holder === p || (!pozzetto && dist(p, ball) < 5) || p.stamina > (pozzetto ? PANCHINA.stancoPozzetto : PANCHINA.stancoComputer + (p.i === 1 || p.i === 6 ? 0.1 : 0))) continue;      // centroboa e suo marcatore ruotano di più (16,3 contro 18,3 min, Melchiorri 2020)
    const g = suggerimento(p); if (!g) continue;
    if (!best || pozzetto || p.stamina < best.p.stamina) best = { p, g };
    if (pozzetto) break;
  }
  // un cambio alla volta, con almeno PANCHINA.pausaComputer secondi tra uno e l'altro (come una panchina vera); v0.82: aspetta il
  // momento utile (transizione in attacco), come i cambi del giocatore; prima partiva subito, anche in difesa
  if (best) { t.coda = [{ esce: best.p, entra: best.g, attesa: !(best.p.excluded && best.p.alPozzetto) }]; t.prossimoControllo = game.time + PANCHINA.pausaComputer; }
}
// v0.82: a gioco fermo con i cambi liberi il computer cambia subito tutti gli stanchi (fino a PANCHINA.liberiMax), come fanno le
// panchine vere dopo un gol o nel time-out; i cambi volanti restano per la transizione
function cambiLiberiDelComputer(t) {
  if (t.cambio || (t.coda && t.coda.length)) return;
  const usate = new Set();
  const stanchi = t.players.filter(p => !p.isGK && !p.excluded && p.scheda && p.stamina < PANCHINA.stancoLibero).sort((a, b) => a.stamina - b.stamina);
  for (const p of stanchi.slice(0, PANCHINA.liberiMax)) {
    const g = riservaPer(p, usate); if (!g || (g.stamina ?? 1) < PANCHINA.fresco) continue;
    usate.add(g); scambia(t, p, g);
  }
}
// v2.66 (carriera): all'inizio del tempo scelto dall'allenatore l'atleta che partiva dalla panchina entra al posto di chi fa il suo ruolo;
// se quello è nel pozzetto entra per un altro del reparto. Si chiama quando il tempo nuovo è già cominciato, a gioco fermo.
export function entraDallaPanchina() {
  for (const t of teams) for (const g of t.rosa || []) {
    if (!g.dalTempo || g.dalTempo > game.period || g.entrato) continue;
    g.entrato = true; if (g.inAcqua || g.fuori) continue;
    const p = [t.players[g.ruolo], ...t.players.filter(q => q.isGK === (g.ruolo === 0) && q.i !== g.ruolo)].find(q => !q.excluded); if (!p) continue;
    if (t.cambio?.esce === p || t.cambio?.entra === g) annullaCambio(t);
    t.coda = (t.coda || []).filter(x => x.esce !== p && x.entra !== g);
    scambia(t, p, g);
  }
}
// a ogni fotogramma di gioco
export function aggiornaPanchina(dt, liberi = false) {
  for (const t of teams) {
    if (!t.rosa) continue;
    for (const g of t.rosa) if (!g.inAcqua) g.stamina = Math.min(1, (g.stamina ?? 1) + dt * PANCHINA.recupero);
    // minuti in acqua (v0.45, Melchiorri et al. 2020: in media 17,4 su 32, da 2,3 a 31,6): contano solo a gioco in corso
    if (game.state === 'play') for (const g of t.rosa) if (g.inAcqua) g.minuti = (g.minuti || 0) + dt / 60;
    if (!t.human || game.autoplay) { if (liberi) cambiLiberiDelComputer(t); cambiDelComputer(t); }
    if (!t.cambio && t.coda && t.coda.length) {
      const r = t.coda[0], valido = t.players.includes(r.esce) && !r.entra.inAcqua && !r.entra.fuori;
      if (!valido || (r.esce.excluded && r.esce.pf >= 3)) t.coda.shift();
      else if (r.esce.excluded) { if (r.esce.alPozzetto) { t.coda.shift(); cambioPozzetto(t, r.esce, r.entra); } }      // aspetta che arrivi al pozzetto
      else if ((r.esce!==ball.holder||liberi)&&r.esce!==game.rimessaLaterale?.battitore && !(game.rimessaLaterale?.fase==='prepara'&&r.esce===game.rimessaLaterale.lanciatore)&&!(game.rimessaLaterale?.fase==='raccogli'&&r.esce===game.rimessaLaterale.raccoglitore) && (!r.attesa || liberi || momentoUtile(t, r.esce))) { t.coda.shift(); inizia(t, r.esce, r.entra, liberi); }      // dalla pausa: al primo momento utile
    }
    const C = t.cambio; if (!C) continue;
    const c = comparse[t.idx], p = C.esce, Z = zonaCambi(t);
    if (C.fase === 'pozzetto') {      // chi è uscito dal pozzetto resta un attimo a bordo vasca e sparisce
      if (game.time - C.t0 > 1.4 || game.state !== 'play') { nascondi(c); t.cambio = null; }
      continue;
    }
    if (p.excluded) { annullaCambio(t); continue; }
    if(liberi&&C.fase!=='uscita'&&p.z>=-HW+.25){
      scambia(t,p,C.entra);annullaCambio(t);continue;
    }
    if(C.fase==='esce'){
      if(C.tratto==='tuffo'){
        C.trascorso+=dt;
        const u=Math.min(1,C.trascorso/.85),via=puntoIngresso(t);
        const percorso=u*u*(3-2*u);
        const riemerge=clamp((u-.60)/.4,0,1);
        c.oriz=.75*riemerge*riemerge*(3-2*riemerge);
        c.tuffoCambio=u;c.z=via.z+(corsiaZ-via.z)*percorso;c.vz=(corsiaZ-via.z)*6*u*(1-u)/.85;
        if(u>=1){C.tratto='corsia';c.tuffoCambio=null;c.oriz=.75;}
      }else if(C.tratto==='corsia'){
        if(vaVerso(c,attesaCorsia(t),dt))C.tratto='attesa';
      }else{
        c.vx=c.vz=0;c.oriz*=Math.exp(-dt*7);guarda(c,p.x-c.x,p.z-c.z,dt);
        if(ball.holder!==p&&p.z<lineaCambio&&dist(p,Z)<.24&&dist(p,c)<.88){
          C.fase='cinque';C.trascorso=0;C.contattoMani=false;
          const punto={x:(p.x+c.x)/2,y:.55,z:(p.z+c.z)/2};
          for(const [a,b] of [[p,c],[c,p]]){
            const lato=-(b.x-a.x)*a.fz+(b.z-a.z)*a.fx;
            a.cinqueCambio={altro:b,punto,mano:lato>=0?1:-1,u:0};
          }
        }
      }
    }else if(C.fase==='cinque'){
      // Un arrivo interrotto non trasferisce il posto al sostituto.
      if(ball.holder===p||p.z>=lineaCambio||dist(p,c)>.96){
        p.cinqueCambio=c.cinqueCambio=null;C.fase='esce';C.tratto='attesa';continue;
      }
      const dx=c.x-p.x,dz=c.z-p.z,d=Math.hypot(dx,dz);
      guarda(c,-dx,-dz,dt);
      // Alla battuta entrambi devono poter raggiungere lo stesso punto e
      // aver completato la rotazione. Vale anche senza il renderer.
      const pronti=d<=.88&&d>.36&&(p.fx*dx+p.fz*dz)>.65*d&&(-c.fx*dx-c.fz*dz)>.65*d;
      C.trascorso+=dt;
      if(!C.contattoMani&&C.trascorso>=PANCHINA.cinque*.52){
        if(pronti)C.contattoMani=true;
        else C.trascorso=PANCHINA.cinque*.5;
      }
      const u=Math.min(1,C.trascorso/PANCHINA.cinque),punto=p.cinqueCambio.punto;
      punto.x=(p.x+c.x)/2;punto.z=(p.z+c.z)/2;
      p.cinqueCambio.u=c.cinqueCambio.u=u;
      if(u>=1&&C.contattoMani){p.cinqueCambio=c.cinqueCambio=null;C.fase='entra';C.tratto='apre';}
    }else if(C.fase==='entra'){
      const ingresso=imbocco(t);
      if(C.tratto==='apre'){
        // Prima libera la spalla sul lato della propria panchina: un tragitto
        // diagonale diretto verso il campo passerebbe attraverso l'uscente.
        if(vaVerso(c,{x:ingresso.x,z:corsiaZ},dt))C.tratto='attraversa';
      }else if(vaVerso(c,ingresso,dt)){
        // Le due persone conservano i loro due punti. Solo lo slot con cui
        // il motore identifica il posto in campo cambia proprietario.
        const moto=['x','z','fx','fz','vx','vz','oriz','phase','J','Jd','dorsoS','palmi','spina','bracciaVista','giuntiVista'];
        const uscita=moto.map(k=>p[k]),entrata=moto.map(k=>c[k]);
        const vecchio=scambia(t,p,C.entra);
        mostra(c,vecchio,p);
        moto.forEach((k,i)=>{p[k]=entrata[i];c[k]=uscita[i];});
        registraEntranteCambio(p);C.fase='uscita';C.tratto='rientroCorsia';
      }
    }else if(C.fase==='uscita'){
      // v1.50: chi è uscito risale sul bordo davanti al punto del cinque (prima tornava al tuffo, che ora è dietro la linea di porta)
      if(C.tratto==='rientroCorsia'){
        if(vaVerso(c,attesaCorsia(t),dt))C.tratto='bordo';
      }else if(vaVerso(c,{x:attesaCorsia(t).x,z:-VASCA.vascaZ+.22},dt)){
        nascondi(c);t.cambio=null;
      }
    }
  }
}
// dove deve andare chi sta uscendo (al posto del suo compito in campo)
export function obiettivoUscita(p) { const Z = zonaCambi(p.team); return { x: Z.x, z: Z.z, sprint: true }; }

// ---------- consigli per il giocatore (barra dei cambi e schermata Cambi) ----------
// Tre motivi, con il più urgente per primo: è stanco; in panchina c'è chi adesso renderebbe di più (valutazione pesata
// sulla stamina); sta giocando una partita storta (tanti tiri senza gol) o ha 2 falli gravi e rischia di uscire per sempre.
export const RUOLI_BREVI = ['Portiere', 'Centroboa', 'Posizione 1', 'Posizione 5', 'Posizione 2', 'Posizione 4', 'Difensore'];
export const valoreAdesso = (ovr, stamina) => ovr * (0.8 + 0.2 * (stamina ?? 1));
function migliorRiserva(t, p, usate) {
  let best = null, bv = -1e9;
  for (const g of t.rosa) {
    if (g.inAcqua || g.fuori || nonAncora(g) || usate.has(g) || (g.ruolo === 0) !== p.isGK) continue;
    // stesso ruolo prima di tutto; poi lo stesso tipo (ala con ala, mezzo con mezzo, centroboa e punto tra loro); poi gli altri
    const a = g.ruolo, b = p.scheda.ruolo, tipoR = r => r === 1 || r === 6 ? 'c' : r === 2 || r === 3 ? 'a' : 'm';
    const v = valoreAdesso(g.ovr, g.stamina) + (a === b ? 12 : tipoR(a) === tipoR(b) ? 7 : 0);
    if (v > bv) { bv = v; best = g; }
  }
  return best;
}
export function consigli(t, max = 3) {
  const usate = new Set([...(t.coda || []).map(x => x.entra), ...(t.cambio ? [t.cambio.entra] : [])]);
  const occupato = p => (t.coda || []).some(x => x.esce === p) || (t.cambio && t.cambio.esce === p);
  const cand = [];
  for (const p of t.players) {
    if (p.isGK || !p.scheda || occupato(p) || (p.excluded && (p.pf >= 3 || !p.alPozzetto))) continue;
    const g = migliorRiserva(t, p, usate); if (!g) continue;
    const ora = valoreAdesso(p.ovr, p.stamina), dopo = valoreAdesso(g.ovr, g.stamina), sc = p.scheda;
    let motivo = null, peso = 0, urgente = false;
    if (p.stamina < 0.5 && dopo > ora - 4) { motivo = `stanco (${Math.round(p.stamina * 100)}%)`; peso = 60 + (0.5 - p.stamina) * 100; urgente = true; }
    else if (p.pf >= 2) { motivo = '2 falli gravi: al terzo esce per sempre'; peso = 40; urgente = true; }
    else if ((sc.tiriP || 0) >= 4 && !(sc.gol)) { motivo = `partita storta (0 gol su ${sc.tiriP} tiri)`; peso = 30; }
    // «rende di più» solo quando la differenza nasce dalla stanchezza, non dalla formazione scelta
    else if (p.stamina < 0.85 && dopo > ora + 3) { motivo = "in panchina c'è chi ora rende di più"; peso = 10 + dopo - ora; }
    if (motivo) cand.push({ p, g, motivo, peso, urgente });      // urgente = stanco o 2 falli gravi: il pulsante in gioco diventa dorato
  }
  cand.sort((a, b) => b.peso - a.peso);
  const out = [], prese = new Set();
  for (const c of cand) { let g = c.g; if (prese.has(g)) { g = migliorRiserva(t, c.p, new Set([...usate, ...prese])); if (!g) continue; } prese.add(g); out.push({ ...c, g }); if (out.length >= max) break; }
  return out;
}
// v1.78 (Ale: «schiaccio cambia finché non c'è più nessuno da cambiare»): tutti i cambi consigliati in una volta sola. Ogni cambio scelto
// libera o occupa una riserva, quindi si ripete finché ne resta qualcuno. Chi «rende di più» senza che nessuno sia stanco o a rischio entra
// solo nel suo tipo di posto (ala con ala, mezzo con mezzo, centroboa e punto): un centroboa non finisce all'ala per pochi punti.
const tipoPosto = r => r === 1 || r === 6 ? 'c' : r === 2 || r === 3 ? 'a' : 'm';
export function cambiConsigliati(t) {
  const vera = t.coda, out = [];
  try {
    t.coda = [...(vera || [])];
    for (let giro = 0; giro < 6; giro++) {
      const nuovi = consigli(t, 6).filter(c => c.urgente || tipoPosto(c.p.scheda.ruolo) === tipoPosto(c.g.ruolo)); if (!nuovi.length) break;
      for (const c of nuovi) { out.push(c); t.coda.push({ esce: c.p, entra: c.g }); }
    }
  } finally { t.coda = vera; }
  return out;
}
