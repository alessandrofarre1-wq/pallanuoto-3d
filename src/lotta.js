// ================= LOTTA AL CENTRO (centroboa contro il suo marcatore) =================
import { ARBITRO } from './costanti.js';
import { DIFF, GW, clamp, dist, rnd } from './costanti.js';
import { spawnFoam } from './grafica/scena.js';
import { annuncia } from './cronaca.js';
import { aiShoot, scaricoCentro } from './ia.js';
import { inp } from './input.js';
import { annunciaControfallo, ESPULSIONI, restituisciSuControfallo, exclude, foul, giveBall, tackle, tiroLiberoVietato } from './regole.js';
import { ball, ctrl, fight, game, goalX, other } from './stato.js';
import { diSchiena, elevazione, laneClear, shotKind } from './tiri.js';
import { avviaGirata, boaFrontePorta, difensoreCentro, girataAncoraAperta, leggiCentro, mezzaPossibile } from './centroboa.js';
import { centroAttacco, specialistaBoa } from './entrate.js';
import { fineGiro, pianoAttacco } from './ritmo-attacco.js';
import { azioneAperta, chiudiAzione, segna } from './statistiche.js';
import { CENTRO_PALLA, CENTRO_SENZA_PALLA, FINE_AZIONE, GIRO_PALLA, LOTTA_FASE, LOTTA_FORZA, LOTTA_PALLA, MEZZA_ROTAZIONE, SBLOCCO, pesata } from './taratura.js';      // numeri del bilanciamento
export { CENTRO_PALLA, CENTRO_SENZA_PALLA, LOTTA_FASE, LOTTA_FORZA, LOTTA_PALLA };
export const boaDef = t => difensoreCentro(centroAttacco(t));
// FORZA NEL DUELLO (v1.19, LOTTA_FORZA in taratura.js): spinta 0-1 di ciascuno (Forza, peso, equilibrio, specialità) e vantaggio
// del centroboa tra −1 (marcatore più forte) e 1. La posizione resta quella dei corpi (leggiCentro); la forza pesa sugli esiti.
const difensoreCentrale = d => d.scheda ? d.scheda.ruolo===6 : d.i===6;
function spinta(p,specialista){
  const F=LOTTA_FORZA, fresco=0.55+0.45*(p.stamina??1);
  return F.forza*clamp((pesata(p.s?.frz??75)-40)/59,0,1)*fresco+F.peso*clamp(((p.scheda?.peso??95)-85)/30,0,1)*fresco+
    F.equilibrio*clamp(elevazione(p),0,1)+(specialista?F.specialista:0);
}
export const forzaDuello = (b,d) => clamp((spinta(b,specialistaBoa(b))-spinta(d,difensoreCentrale(d)))*LOTTA_FORZA.scala,-1,1);
export function fightOn(a,b){
  // Fronte porta il duello è diventato una normale occasione di tiro: il marcatore
  // deve poter contrastare davvero, anche durante la preparazione del gesto.
  return fight.active&&((fight.boa===a&&fight.def===b)||(fight.boa===b&&fight.def===a))&&!boaFrontePorta(fight.boa);
}
export function updateFight(dt){
  const at=game.possTeam;
  fight.active=false;
  fight.stato='libero';fight.ricevibile=false;fight.apertura=0;fight.forza=0;
  if(!at||game.penalty) return;
  // Il boa è un uomo al palo nel 4–2; quel compito non è il duello del 6 contro 6.
  if(other(at).players.some(p=>p.excluded)) return;
  const boa=centroAttacco(at), def=boaDef(at);
  if(!boa||!def||boa.excluded||def.excluded||game.time<def.stunUntil) return;
  const gx=goalX(at);
  if(Math.abs(gx-boa.x)>5||Math.abs(boa.z)>3.2||dist(boa,def)>1.8) return;
  if(ball.holder&&ball.holder!==boa&&Math.abs(gx-ball.x)<1.5) return;
  if(fight.boa!==boa||fight.possT!==game.possT){ fight.holdT=0;fight.decT=0;fight.possT=game.possT; }
  fight.active=true; fight.boa=boa; fight.def=def;
  const lettura=leggiCentro(boa,def,ball.holder===boa?boa:ball);
  fight.v=lettura.vantaggio;fight.apertura=lettura.apertura;fight.ricevibile=lettura.ricevibile;fight.forza=clamp(forzaDuello(boa,def)-LOTTA_FORZA.solito,-1,1);      // rispetto al duello solito: la media resta tarata
  fight.stato=boa.girata?'girata':boa.turnedUntil>game.time?'fronte':lettura.tipo;
  fight.lato=lettura.lato;
  boa.stamina=Math.max(0,boa.stamina-dt*(ctrl===boa&&inp.sprint?0.05:0.02));
  def.stamina=Math.max(0,def.stamina-dt*(ctrl===def&&inp.sprint?0.05:0.02));
  if(dist(boa,def)<1.12) boa.contactT=def.contactT=0.25;
  fight.foamT-=dt; if(fight.foamT<=0){ fight.foamT=0.18; spawnFoam((boa.x+def.x)/2+(rnd()-0.5)*0.6,(boa.z+def.z)/2+(rnd()-0.5)*0.6,0.18+rnd()*0.12,0.7); }
  if(ball.holder===boa) boaHold(boa,def,dt); else { fight.holdT=0; lottaSenzaPalla(boa,def,lettura,dt); }
}
// aggressività del marcatore del centroboa: il giocatore la alza premendo CONTRASTO; il computer la alza in pressing
const aggressivita=d=>d===ctrl ? (d.aggrT>game.time?1.6:0.35) : (d.team.defPlay===2?1.05:0.85)*(0.85+0.3*DIFF());
// ARBITRO AL CENTRO SENZA PALLA (v0.45, manuale arbitri FINA 2019-21, WP 22.8-22.10 e «General observations»): il centroboa
// procura la maggior parte delle espulsioni lottando per la posizione PRIMA di ricevere (Lupo et al. 2012: in Euro League 8 delle
// 10 espulsioni o rigori procurati in parità sono del centroboa). Trattenere, affondare o tirare indietro chi NON ha la palla è
// espulsione; affondarlo mentre la palla gli sta arrivando è sempre espulsione; un fallo semplice è possibile quando non c'è
// minaccia immediata; la spinta all'indietro del centroboa è fallo in attacco (contro-fallo).
// LA LOTTA CRESCE CON L'AZIONE (v0.56): nei primi secondi di un'azione in parità la squadra si sta schierando, espulsioni e falli
// al centro crescono fino al pieno (LOTTA_FASE in taratura.js)
// v1.41 (GIRO_PALLA): durante il giro di palla dell'attacco schierato del computer la lotta resta al minimo; dopo il giro cresce fino
// al pieno in GIRO_PALLA.lotta s, non prima di LOTTA_FASE.da (ritmo-attacco.js fineGiro). Senza giro (squadra di Ale, transizione)
// resta la rampa di prima
function faseLotta(t,pallaAlCentro=false){ const az=azioneAperta(); if(!az||az.t!==t||az.tipo!=='parita') return 1; const e=game.time-az.t0, g=pallaAlCentro?0:fineGiro(t);
  if(g==null) return LOTTA_FASE.minimo;
  const da=Math.max(LOTTA_FASE.da,g), a=g>0?Math.min(LOTTA_FASE.a,da+GIRO_PALLA.lotta):LOTTA_FASE.a;
  return clamp(LOTTA_FASE.minimo+(1-LOTTA_FASE.minimo)*(e-da)/Math.max(0.1,a-da),LOTTA_FASE.minimo,1); }
function lottaSenzaPalla(b,d,lettura,dt){
  const h=ball.holder, inArrivo=ball.state==='flight'&&ball.kind==='pass'&&ball.target===b;
  if(!(inArrivo||(h&&h.team===b.team&&h!==b))||dist(b,d)>1.15||game.state!=='play') return;
  const ag=aggressivita(d), sev=Math.pow(ARBITRO,1.5)*(1.5-(pesata(d.s.dis)-40)/59);
  const posizione=lettura.ricevibile?1:0.35+0.4*Math.max(0,fight.v);      // chi ha preso posizione davanti al difensore lo obbliga a trattenere
  const fz=fight.forza||0, F=LOTTA_FORZA;      // v1.19: il centroboa più forte costringe a trattenerlo e spinge meno all'indietro
  const fl=faseLotta(b.team,inArrivo&&dist(ball,b)<CENTRO_PALLA.addosso), C=CENTRO_SENZA_PALLA, rE=(inArrivo?C.inArrivo:C.espulsione)*posizione*ag*sev*(ESPULSIONI.centro/7)*fl*(1+F.espulsione*fz), rF=C.fallo*ag*(1-posizione*0.5)*fl, rO=C.contro*(1+Math.max(0,-fight.v))*fl*(1-F.contro*fz);
  const r=rnd();
  if(r<rE*dt){ if(h&&h.team===b.team) h.freeThrow=true; exclude(d,b,inArrivo?'affonda il centroboa sul passaggio':'trattiene il centroboa','centro'); return; }
  if(!inArrivo&&r<(rE+rF)*dt&&h){ foul(d,h); return; }      // fallo semplice al centro: nessuna minaccia immediata, tiro libero
  if(!inArrivo&&r<(rE+rF+rO)*dt){ spintaAlCentro(b,d); return; }
}
export function boaHold(b,d,dt){
  fight.holdT+=dt;
  if(b.act) return;
  const vietato=tiroLiberoVietato(b);
  if(b.girata){
    // Durante l'aggiramento il marcatore può scivolare al fianco: se la boa
    // ha già mosso il corpo e vede lo specchio, può concludere da lì.
    const g=b.girata;
    if(g.mezza)return;      // v1.84: la mezza rotazione si finisce, poi si tira fronte alla porta
    if(!vietato&&(b===ctrl||Math.hypot(b.x-g.x0,b.z-g.z0)<=.25||!boaFrontePorta(b)))return;
    b.girata=null;
  }
  if(b.turnedUntil>game.time&&!girataAncoraAperta(b,d)){b.turnedUntil=0;b.giroRuotaUntil=0;}
  const fronte=boaFrontePorta(b);
  if(fronte||b.turnedUntil>game.time){
    // La finestra nasce dall'aggiramento fisico. Il rigore richiede un contrasto effettivo,
    // con le condizioni regolamentari comuni, non l'esito casuale della girata.
    if(d===ctrl&&d.aggrT>game.time&&dist(b,d)<1.15){ tackle(d,b,{fallo:true,origine:'centro'});return; }
    // v0.81: girato con il marcatore ancora nella lotta gli serve un attimo per alzarsi e tirare (CENTRO_PALLA.girarsi): se intanto
    // il marcatore rientra tra lui e la porta si torna alla lotta
    const pronto=ball.holdTime>=(dist(b,d)<CENTRO_PALLA.addosso?CENTRO_PALLA.girarsi:.12);
    if(b!==ctrl&&vietato){scaricaRipresa(b,dt);return;}
    if(b!==ctrl&&!vietato&&b.pressatoUntil<=game.time&&fronte&&pronto){
      b.motivoTiro=fronte?'boa fronte porta':'girata'; aiShoot(b,0.75,false);
    }
    // v1.20 (SBLOCCO.centro): girato verso la porta ma contrastato non può tirare; prima aspettava che il contrasto finisse (fino a
    // 16 s con un difensore che contrasta di continuo), ora scarica
    else if(b!==ctrl&&b.pressatoUntil>game.time&&ball.holdTime>=SBLOCCO.centro) scaricaRipresa(b,dt);
    return;
  }
  const v=fight.v;
  // aggressività del marcatore: il giocatore la alza premendo CONTRASTO
  const ag=aggressivita(d);
  // Restano i contatti del duello; un semplice cambio di postura non assegna rigori.
  const sev=Math.pow(ARBITRO,1.5);
  // v1.19 (LOTTA_FORZA): la forza del centroboa contro quella del marcatore pesa su espulsioni, falli in attacco e palle rubate
  const fz=fight.forza||0, F=LOTTA_FORZA;
  // La circolazione modera la lotta lontano dalla palla. Qui il centro ha già
  // controllato: il duello ha gli stessi tempi di un ingresso a giro compiuto.
  const L=LOTTA_PALLA, fl=faseLotta(b.team,true), rE=Math.max(0.12,L.espulsione+L.vantaggio*v)*ESPULSIONI.centro*ag*(1.5-(pesata(d.s.dis)-40)/59)*sev*fl*(1+F.espulsione*fz), rF=L.fallo*ag*fl, rO=(L.contro+L.controSpinta*Math.max(0,-v))*fl*(1-F.contro*fz), rS=(L.ruba+L.rubaSpinta*Math.max(0,-v))*(d===ctrl&&d.aggrT>game.time?1.5:1)*(1-F.ruba*fz);
  if(fight.holdT>0.35&&dist(b,d)<1.15){
    const r=rnd();
    if(r<rE*dt){
      // espulsioni simultanee (WP 22.15): rare (Mondiali 2025: 0,29 a partita su circa 22 espulsioni, circa 1,3%); 18 s a tutti e due,
      // il tempo dell'azione NON si azzera, tiro libero alla squadra che aveva la palla
      if(rnd()<0.015){ simultanea(b,d); return; }
      exclude(d,b,'guadagnata dal centroboa','centro'); return; }
    // simulazione (WP 21.16): fallo semplice contro chi simula; ripetuta, cartellino giallo alla squadra e poi espulsione
    if(v<-0.2&&b!==ctrl&&r>1-0.03*dt*(1.5-(pesata(b.s.dis)-40)/59)*ARBITRO){ simulazione(b); return; }
    if(r<(rE+rF)*dt){ foul(d,b); return; }
    if(r<(rE+rF+rO)*dt){ spintaAlCentro(b,d); return; }
    if(r<(rE+rF+rO+rS)*dt){ segna(d,'recuperi'); segna(b,'perse'); giveBall(d); annuncia('possesso','Palla rubata al centroboa',{p:d}); return; }
  }
  if(b===ctrl) return;
  if(vietato){scaricaRipresa(b,dt);return;}
  // Quando finiscono i secondi utili si conclude di spalle: una nuova girata
  // o lo scarico potrebbero consumare tutto il tempo rimasto prima della sirena.
  if(pianoAttacco(b.team).chiusura<=FINE_AZIONE.secondi&&ball.holdTime>=.3&&b.pressatoUntil<=game.time&&b.stunUntil<=game.time){
    b.motivoTiro='fine azione centroboa';aiShoot(b,.75,false);return;
  }
  // L'uscita del pallone si legge dalla spalla impegnata. Un difensore
  // schiacciato sulla schiena non chiude automaticamente entrambi i pali.
  // v1.84: marcatore di fianco o davanti, mezza rotazione appena la palla è sotto controllo
  if(fight.holdT>MEZZA_ROTAZIONE.da&&b.pressatoUntil<=game.time&&b.stunUntil<=game.time&&!(b.mezzaRipensa>game.time)&&mezzaPossibile(b,d)&&girata(b,d,true)) return;
  fight.decT-=dt; if(fight.decT>0) return;
  fight.decT=0.45+rnd()*0.4;
  const C=CENTRO_PALLA, stretto=b.pressatoUntil>game.time||b.stunUntil>game.time;
  if(fight.holdT<C.tiroDa)return;
  const gesto=shotKind(b), aperto=!stretto&&diSchiena(gesto)&&varcoDiSpalle(b,gesto);
  const duelloLungo=fight.holdT>=C.scarico;
  if(aperto&&(duelloLungo||rnd()<C.tiro)){
    b.motivoTiro='centroboa';aiShoot(b,.6+rnd()*.3,false);return;
  }
  if(!stretto&&fight.holdT>C.girataDa&&(!aperto||rnd()<C.girata*(1+F.girata*fz))&&girata(b,d))return;
  if(!aperto&&duelloLungo)scaricoCentro(b);
}
function varcoDiSpalle(b,gesto){
  const lato=(b.mano==='S'?-1:1)*(gesto==='beduina'?1:-1);
  const spalla={x:b.x-b.fz*lato*.45,z:b.z+b.fx*lato*.45};
  const porta=goalX(b.team);
  return laneClear(spalla,porta,GW*.8,b.team,.45)||laneClear(spalla,porta,-GW*.8,b.team,.45);
}
function scaricaRipresa(b,dt){
  fight.decT-=dt;if(fight.decT>0)return;
  fight.decT=.2;
  scaricoCentro(b);
}
export function girata(b,d,soloMezza=false){
  if(!avviaGirata(b,d,soloMezza)) return false;
  annuncia('info','Girata: cerca lo spazio',{p:b});
  return true;
}
function spintaAlCentro(b,d){
  const conPalla=ball.holder===b;
  const dx=d.x-b.x,dz=d.z-b.z,r=Math.hypot(dx,dz)||1;
  for(const p of [b,d]){
    const altro=p===b?d:b;
    p.spintaCentroVista={altro,autore:p===b,conPalla,identita:p.scheda,avversario:altro.scheda,
      ux:dx/r,uz:dz/r,periodo:game.period,istante:game.time,eta:0};
  }
  offFoul(b,'Fallo in attacco',`il centroboa ha spinto il #${d.num}${conPalla?'':' lontano dalla palla'}`,d);
}
export function offFoul(b,titolo='Fallo in attacco',dettaglio='ha spinto il difensore',difensore=boaDef(b.team),breve='spinta'){
  chiudiAzione('falloAttacco');
  annunciaControfallo(b,titolo,dettaglio,breve);
  restituisciSuControfallo(b,difensore);
}

// due espulsi insieme: il centroboa e il suo marcatore (v0.45)
export function simultanea(b,d){
  const shot=game.shot, t=b.team;
  exclude(d,b,'espulsioni simultanee','centro'); exclude(b,d,'espulsioni simultanee','altro'); game.shot=shot;
  const r=t.players.filter(q=>q!==b&&!q.excluded&&!q.isGK).sort((x,y)=>dist(x,ball)-dist(y,ball))[0];
  if(r){ giveBall(r); r.freeThrow=true; }
  annuncia('info','Espulsioni simultanee',{squadra:t,dettaglio:'18" a tutti e due, il tempo dell\'azione continua'});
}
// simulazione del centroboa (v0.45): la prima volta fallo semplice contro; la seconda cartellino giallo alla squadra; dopo il giallo,
// chi simula ancora viene espulso (comportamento antisportivo ripetuto, WP 22.13)
export function simulazione(b){
  const t=b.team; t.simulazioni=(t.simulazioni||0)+1;
  if(t.simulazioni>=3){ exclude(b,null,'simulazione ripetuta dopo il giallo','altro'); restituisciSuControfallo(b,boaDef(t)); return; }
  offFoul(b,'Simulazione',t.simulazioni===2?'ha simulato ancora: cartellino giallo':'il centroboa ha simulato un fallo',boaDef(t),t.simulazioni===2?'simulazione, giallo':'simulazione');
  if(t.simulazioni===2) annuncia('info','Cartellino giallo',{squadra:t,dettaglio:'per simulazioni ripetute'});
}
