import { attendiFineBattuta } from './telecronaca/voce-intervallo.js';
import { miraComandoZ } from './tiro-comando.js';
// ================= CICLO DI GIOCO =================
import { sirena, whistle } from './audio.js';
import { aiutoGuida, humanControl, updateCtrl } from './controllo.js';
import { DIFF, GW, HL, HW, PERIOD_LEN, clamp, dist, rnd } from './costanti.js';
import { movePlayer, separate, tiroInCorsoAllaSirena, updateBall } from './fisica.js';
import { annuncia } from './cronaca.js';
import { aggiornaDifesa, aggiornaSchemi, bersagliDopoControfallo, pos01, rif01, aiCarrier, aiTarget, intensitaContrastoFinale, steer, uomoDi } from './ia.js';
import { inp, pollInput, pressed, released } from './input.js';
import { fightOn, updateFight } from './lotta.js';
import { apriMenuTempi, endMatch } from './menu.js';
import { richiediHighlights } from './highlights.js';
import { aggiornaEmergenza } from './emergenza-boa.js';
import { aggiornaUscita } from './uscita-portiere.js';
import { aggiornaArcade, chiudiArcade, rigoreArcade, seguiArcade, tempoRigoreFinale } from './rigore-arcade.js';
import { RIGORE_TIRO, menuTempiAttivo, aggiornaFormazioneScatto, areaFoul, avviaRigoriFinali, callPlay, chiudiSalto, confermaParata, concludiRigoreFinale, contrasto, contropiedeAperto, controfalloRigore, deadBall, kickoff, latoContrasto, pallaEsposta, preparaProssimoRigoreFinale, reenter, risolviRigoreDifferito, tackle, targetDopoFallo, timeout } from './regole.js';
import { affiancato, pallaScoperta } from './palla-a-fianco.js';
import { aggiornaPallaRimessa, rimessaDallaPanchina, scegliBattitoreLaterale } from './rimessa-laterale.js';
import { aggiornaRestituzione, fermoAlControfallo, guidatoDallaRestituzione, lasciaLaPalla, liberaLaStrada } from './restituzione-controfallo.js';
import { aggiornaRecuperoScadenza, fischiaScadenza, possessoScaduto, scegliRecuperanteScadenza, spazioPerLaRaccolta } from './scadenza-possesso.js';
import { scegliBattutaScadenza } from './battuta-scadenza.js';
import { aggiornaScatto } from './espulsioni-tempi.js';
import { aggiornaAzione, annullaAzione } from './statistiche.js';
import { allPlayers, ball, ctrl, game, goalX, other, setCtrl, teams } from './stato.js';
import { doShoot, startAct, updateActs, updateRecuperi } from './tiri.js';
import { aggiornaPanchina, entraDallaPanchina, obiettivoUscita } from './panchina.js';
import { imboccoPozzetto, obiettivoEspulso, obiettivoRientro, recuperoPozzetto } from './pozzetto.js';
import { aggiornaGiocoFermo } from './gioco-fermo.js';
import { muoviPortiere, portiereANuoto } from './portiere-movimento.js';
import { CONTR_AI, FIANCO, PALLA_APPENA_PRESA, PRESSING_CONSUMO, pesata } from './taratura.js';      // contrasto del computer (sezione 2) e fatica del pressing: numeri del bilanciamento
export { CONTR_AI, PRESSING_CONSUMO };
const GUARDA_PALLA=3;      // m dal posto: da più lontano ci arriva a nuoto
// Stessa risposta di nuoto e scivolamento nel gioco vivo e durante un tiro libero.
function muoviVerso(p,tg,dt){
  const dx=tg.x-p.x, dz=tg.z-p.z, d=Math.hypot(dx,dz);
  let mx=0,mz=0; if(d>0.12){ const s=Math.min(1,d/0.8); mx=dx/d*s; mz=dz/d*s; }
  if(d>1.0 && !tg.gk){ const st=steer(p,dx/d,dz/d,d); mx=st[0]; mz=st[1]; }
  // Anticipa l'arresto soltanto per la breve distanza di frenata effettiva.
  if(!tg.gk && !tg.sprint && d<Math.hypot(p.vx,p.vz)/8 && p.vx*dx+p.vz*dz>0){ mx=0; mz=0; }
  // SCIVOLAMENTO IN VERTICALE (v0.53, richiesta di Ale): gli spostamenti brevi si fanno restando dritti con la bicicletta,
  // in qualunque direzione, senza distendersi a crawl. Sotto 1,8 m si scivola, oltre 2,8 m si torna a nuotare (in mezzo resta la
  // scelta di prima, così non si alterna a ogni fotogramma). Ampiezza 0,48: sotto la soglia del nuoto di movePlayer (0,5).
  // chi difende su chi ha la palla non scivola: deve poter chiudere il tiro con la sua velocità piena
  const suPortatore=ball.holder&&ball.holder.team!==p.team&&uomoDi(p)===ball.holder;
  // v1.28: chi ha fatto fallo arretra sempre così («indietro», regole.js targetDopoFallo), anche se marcava chi ha la palla: prima
  // quella regola lo faceva girare a stile libero, di spalle alla palla
  if(!tg.gk&&!tg.sprint&&!tg.deciso&&!p.uscendo&&!p.excluded&&(!suPortatore||tg.indietro)){      // «deciso»: cambio di fase dell'uomo in più o difesa su un entrante che nuota
    if(d<1.8||tg.indietro) p.scivolaAI=true; else if(d>2.8) p.scivolaAI=false;
    if(p.scivolaAI){ const k=Math.hypot(mx,mz); if(k>0.48){ mx*=0.48/k; mz*=0.48/k; } }
  } else p.scivolaAI=false;
  // v0.67: chi è lontano dal suo posto (oltre 4 m) scatta da solo, tranne nelle transizioni quando il posto dice «nuota» (SCATTI):
  // prima la regola dei 4 m faceva scattare tutti in ripartenza e in rientro fino a stamina 0,35, la soglia dei cambi
  const aNuoto=!!tg.gk&&portiereANuoto(p,tg,d);      // v2.05: il portiere lontano dal suo posto nuota, non scivola in piedi
  const sprint = tg.gk ? aNuoto : ((tg.sprint && d>0.6) || (!tg.nuota && d>4 && p.stamina>0.35));
  if(tg.gk&&!aNuoto&&muoviPortiere(p,tg,dt))return;
  if(tg.gk&&!aNuoto){ // lontano dai pali torna a nuoto; spostamento laterale del portiere: di posizione (lento o svelto secondo Posizione) oppure in tuffo (Riflessi); stanco è più lento
    const fresco=0.75+0.25*p.stamina, sp=(tg.tuffo ? 1.6+2.2*rif01(p) : 1.1+1.3*pos01(p))*fresco; p.z+=clamp(tg.z-p.z,-sp*dt,sp*dt); mz=0;
    if(tg.avanti){p.x+=clamp(dx,-sp*dt,sp*dt);mx=0;}
  }
  // v1.62: chi raddoppia davanti alla boa si sposta senza perdere di vista la palla (zona-emme.js)
  p.guardaPalla=!!tg.guarda&&d<GUARDA_PALLA;
  p.slancio=!!tg.slancio&&p.scivolaAI;      // v1.77: con l'uomo in più chi ha la palla si sposta in verticale con una spinta di gambe
  movePlayer(p,mx,mz,sprint,dt);
  p.guardaPalla=p.slancio=false;
}

// Il permesso di rientro è immediato. Il corpo supera le corde a nuoto prima
// di riprendere la consegna o i comandi ordinari.
function attraversaVarco(p,dt){
  if(!p.rientro?.varco)return false;
  const q=imboccoPozzetto(p.team);
  if((p.x-q.x)*p.team.dir>=-.45&&p.z>=q.z-.25){p.rientro.varco=false;return false;}
  muoviVerso(p,{...q,sprint:true},dt);
  return true;
}

function aggiornaRimessaLaterale(r,dt){
  r.attesa+=dt;
  const controfallo=r.tipo==='controfallo';
  const scadenza=r.tipo==='scadenza';
  if(!controfallo&&!scadenza&&(!r.battitore||r.battitore.excluded||r.battitore.uscendo)){
    r.battitore=scegliBattitoreLaterale(r.squadra,r.punto);r.raccolta=false;r.taglio=null;
  }
  if(scadenza&&!r.raccolta)aggiornaPallaRimessa(r,ball,dt,updateBall);
  if(scadenza)scegliRecuperanteScadenza(r);
  // Chi ha perso palla ha tempo di rientrare tra il proprio uomo e la porta.
  // Durante la raccolta la levetta resta disponibile, i contrasti e i tiri no.
  const manuale=p=>p===ctrl&&p.team.human&&!game.autoplay&&Math.hypot(inp.x,inp.z)>.1;
  const fermi=controfallo?new Set(allPlayers.filter(p=>fermoAlControfallo(r,p))):null;
  const posti=controfallo?bersagliDopoControfallo(r,dt):null;      // v2.33: tutti ripartono al fischio
  for(const p of allPlayers){
    if(fermi?.has(p)){
      // Il portatore conclude solo il gesto della restituzione. La remata
      // neutra orienta il corpo e alza il busto senza spostarlo dal fischio.
      movePlayer(p,0,0,false,dt);continue;
    }
    if(p===r.battitore||controfallo&&guidatoDallaRestituzione(r,p))continue;
    const lascia=controfallo&&!manuale(p)?lasciaLaPalla(r,p,ball)||liberaLaStrada(r,p):null;
    if(lascia){muoviVerso(p,lascia,dt);continue;}
    if(manuale(p)&&!p.uscendo&&!p.excluded){movePlayer(p,inp.x,inp.z,inp.sprint,dt);continue;}
    if(p.uscendo){muoviVerso(p,obiettivoUscita(p),dt);continue;}
    if(p.excluded){const tg=obiettivoEspulso(p);if(tg)muoviVerso(p,tg,dt);continue;}
    if(attraversaVarco(p,dt))continue;
    const libera=scadenza?spazioPerLaRaccolta(r,p):null;
    if(libera){muoviVerso(p,libera,dt);continue;}
    if(posti?.get(p)){muoviVerso(p,posti.get(p),dt);continue;}
    if(p.team!==r.squadra&&!p.isGK){
      const a=uomoDi(p),gx=goalX(r.squadra);
      if(a&&!a.excluded){
        const d=Math.hypot(gx-a.x,a.z)||1;
        muoviVerso(p,{x:clamp(a.x+(gx-a.x)/d,-HL+.5,HL-.5),z:clamp(a.z-a.z/d,-HW+1,HW-1),nuota:true},dt);
        continue;
      }
    }
    movePlayer(p,0,0,false,dt);
  }
  separate(scadenza&&r.raccolta||r.taglio?new Set([r.battitore]):fermi,dt);
  const muoviBattitore=(p,meta,sulPosto=false)=>{
    if(sulPosto)movePlayer(p,0,0,false,dt);
    else if(manuale(p))movePlayer(p,inp.x,inp.z,inp.sprint,dt);
    else muoviVerso(p,{x:meta.x,z:meta.z,deciso:true},dt);
  };
  if(scadenza){aggiornaRecuperoScadenza(r,dt,muoviBattitore,scegliBattutaScadenza);return false;}
  if(controfallo)return aggiornaRestituzione(r,ball,dt,()=>aggiornaPallaRimessa(r,ball,dt,updateBall),muoviBattitore);
  return rimessaDallaPanchina(r,ball,dt,muoviBattitore,()=>aggiornaPallaRimessa(r,ball,dt,updateBall));
}

function aggiornaMovimentiSuFallo(dt){
  const fermi=new Set(game.fermoFallo);
  aggiornaGiocoFermo(dt,false,game.fermoFallo);
  // Il cronometro è fermo, la lettura dei movimenti no: senza aggiornare i
  // riferimenti i marcatori inseguirebbero ancora le posizioni pre-fischio.
  for(const t of teams){t.postiT=t.rallT=t.centroT=-1;}
  for(const p of allPlayers){
    if(fermi.has(p)||p.excluded||game.time<p.stunUntil)continue;
    const a=uomoDi(p),k=Math.min(1,dt*(2+2*p.st.def*(p.team.human?1:DIFF()))*(p.team.defPlay===3?1.4:1));
    p.lagX+=(a.x-p.lagX)*k;p.lagZ+=(a.z-p.lagZ)*k;
  }
  for(const p of allPlayers){
    if(fermi.has(p))continue;
    if(p.excluded){
      const tg=obiettivoEspulso(p);
      if(tg)muoviVerso(p,tg,dt);
      else {movePlayer(p,0,0,false,dt);recuperoPozzetto(p,dt);}
      // Il pozzetto resta raggiungibile, ma la sanzione usa solo tempo effettivo.
      continue;
    }
    if(attraversaVarco(p,dt))continue;
    if(p===ctrl){
      // v1.06: senza levetta il difensore di Ale che ha fatto fallo si allontana da solo durante il fischio
      const via=Math.hypot(inp.x||0,inp.z||0)<0.2?targetDopoFallo(p,true):null;
      if(via){ muoviVerso(p,via,dt); continue; }
      const g=aiutoGuida(p,inp.x,inp.z);movePlayer(p,g[0],g[1],inp.sprint,dt);continue;
    }
    // Niente contrasti, passaggi o tiri nuovi prima della ripresa: continuano solo
    // il taglio/appoggio/rientro e la risposta alla nuova squadra in possesso.
    let tg=aiTarget(p);
    if(p.uscendo&&ball.holder!==p)tg=obiettivoUscita(p);
    tg=obiettivoRientro(p)||tg;
    if(tg)muoviVerso(p,tg,dt);else movePlayer(p,0,0,false,dt);
  }
  separate(fermi,dt);
}

export function aggiornaRigoriFinali(dt){
  const serie=game.rigoriFinali;
  if(serie.fase==='attesa'){
    if(game.arcade) seguiArcade(dt);
    aggiornaGiocoFermo(dt);
    if(ball.state==='dead') updateBall(dt);
    serie.attesa-=dt;
    if(serie.attesa<=0){ if(serie.terminati){ if(!game.sfida) endMatch(); } else preparaProssimoRigoreFinale(); }
    return;
  }
  const s=game.penalty;
  if(!s){ concludiRigoreFinale(false,'fuori'); return; }
  serie.tempoTiro+=dt; game.penT=serie.tempoTiro;
  updateActs(dt);
  seguiArcade(dt);      // v1.18: rigore con il mirino anche nella serie finale (rigore-arcade.js)
  if(serie.fase!=='tiro') return;
  // Solo il gesto e il volo della palla avanzano: cronometri, espulsioni, cambi e recupero restano fermi.
  for(const p of allPlayers){ p.vx=p.vz=0; p.oriz=Math.max(0,(p.oriz||0)-dt/0.25); }
  if(ball.holder===s){
    if(rigoreArcade(s)){
      const esito=aggiornaArcade(dt,{scaduto:'perso'});
      if(esito){ s.fermoRigore=0; concludiRigoreFinale(false,esito); chiudiArcade(); return; }
    } else if(s.team.human&&!game.autoplay){
      setCtrl(s);
      if(inp.shoot){ s.charging=true; s.chargeT=Math.min(0.9,s.chargeT+dt); }
      // v0.84: fermo a braccio carico = controfallo (RIGORE_TIRO); anche nella serie finale
      s.fermoRigore=s.charging&&s.chargeT>=0.9&&inp.shoot?(s.fermoRigore||0)+dt:0;
      if(!s.act&&s.fermoRigore>RIGORE_TIRO.fermo){ s.fermoRigore=0; concludiRigoreFinale(false,'controfallo'); return; }
      if(!s.act&&s.charging&&released('shoot')){
        const pw=clamp(s.chargeT/0.9,0.5,1), az=Math.abs(inp.z)>0.3?inp.z:null;
        startAct(s,'shot',0,()=>doShoot(s,pw,false,az),null,miraComandoZ(az));
      }
      if(tempoRigoreFinale(s,game.penT)){ concludiRigoreFinale(false,'tempo'); return; }
    } else if(game.penT>1.3&&!s.act) startAct(s,'shot',0.3,()=>doShoot(s,0.8+rnd()*0.2,false,null));
  }
  updateBall(dt);
  if(serie.fase!=='tiro') return;
  // Lascia valido il palo-gol e una deviazione diretta in rete; chiude solo quando la palla torna verso il campo.
  if((ball.kind==='rebound'&&ball.vx*s.team.dir<0&&Math.abs(ball.x)<Math.abs(goalX(s.team))-0.2)||
    (ball.state==='free'&&Math.hypot(ball.vx,ball.vz)<1)||game.penT>=11)
    concludiRigoreFinale(false,ball.saveChecked?'parata':'fuori');
}
// La sirena di periodo viene prima di una nuova battuta o di un time-out.
// Il tiro già in aria e l'eventuale rigore differito conservano il loro esito.
function chiudiPeriodoSeFinito(){
  if(game.sfida)return false;      // v1.71: la sirena dell'Ultimo attacco la fischia sfide.js
  if(game.clock>0||game.state!=='play'||game.rigoreDifferito||tiroInCorsoAllaSirena())return false;
  confermaParata();
  game.clock=0; whistle(0.9); sirena(true); annullaAzione();      // l'azione interrotta dalla sirena non ha un esito
  if(game.period<4){
    annuncia('fine',`Fine ${game.period}° tempo`,{dettaglio:`${teams[0].short} ${teams[0].score} - ${teams[1].score} ${teams[1].short}`});
    ball.state='dead';
    // v1.17 (spunto D di Ale): tra un tempo e l'altro si apre il menu con statistiche, cambi e tattica; il conto alla rovescia
    // parte quando si riprende
    // v1.59: prima del menu si rivedono le azioni migliori del tempo appena finito (highlights.js)
    deadBall(2.5,()=>{
      const finito=game.period; game.period++; game.clock=PERIOD_LEN; entraDallaPanchina(); kickoff();
      if(menuTempiAttivo()){ game.menuTempi={tipo:'tempo'}; richiediHighlights('tempo',finito); }
    });
    game.intervalloDopoStop=true;
  } else if(game.torneoMatch&&teams[0].score===teams[1].score) avviaRigoriFinali();
  else endMatch();
  return true;
}
// v1.71: un passo di gioco e poi, solo nel training center, uno sguardo a com'è finito il tentativo (sfide.js).
export function update(dt){ passo(dt); game.sfida?.osserva(); }
function passo(dt){
  pollInput();
  if(game.state==='menu'||game.state==='paused') return;
  if(game.menuTempi&&apriMenuTempi()) return;      // v1.17: menu tra i tempi e al time-out (menu.js)
  if(game.arcade?.fase==='volo'&&game.state!=='play'&&!game.rigoriFinali) chiudiArcade();      // v1.18: gol o fischio dopo il rigore
  risolviRigoreDifferito();
  if(game.state==='over'){ aggiornaGiocoFermo(dt); return; }
  if(game.rigoriFinali){ aggiornaRigoriFinali(dt); return; }
  if(game.state==='countdown'){
    aggiornaGiocoFermo(dt);
    game.timer-=dt;
    const n=Math.ceil(game.timer);
    if(n>0&&n!==game.contoVisto){ game.contoVisto=n; annuncia('conto',`${game.period}° tempo · ${n}`,{durata:0.9}); }
    aggiornaPanchina(dt,true);      // tra i tempi i cambi sono liberi
    aggiornaFormazioneScatto();      // un subentro può cambiare il nuotatore più veloce
    if(game.timer<=0){ game.state='play'; game.contoVisto=0; whistle(0.5); annuncia('ripresa','Via!',{dettaglio:`inizio ${game.period}° tempo`,durata:1}); }
    return;
  }
  if(game.state==='stop'){
    const rimessa=game.rimessaLaterale;
    const pronta=rimessa?aggiornaRimessaLaterale(rimessa,dt):true;
    if(!rimessa){if(game.fermoFallo?.length)aggiornaMovimentiSuFallo(dt);else aggiornaGiocoFermo(dt);}
    if(ball.inRete) updateRecuperi(dt);
    aggiornaPanchina(dt,!!game.cambiLiberi);      // dopo un gol o nel time-out i cambi si fanno subito; su un fallo il cambio volante continua
    if(!rimessa&&ball.state==='dead')updateBall(dt);
    game.timer=Math.max(0,game.timer-dt);
    if(game.timer<=0&&pronta){
      const riprendi=game.after;
      if(game.intervalloDopoStop && riprendi && menuTempiAttivo() && attendiFineBattuta(riprendi)) return;
      game.intervalloDopoStop=false;
      game.after=null; game.rimessaLaterale=null; game.fermoFallo=null;
      game.state='play'; game.cambiLiberi=false;
      riprendi?.();
    }
    return;
  }
  // --- gioco attivo ---
  // L'ultimo passo deve terminare sulla sirena, anche a un FPS basso: un
  // gesto che avrebbe rilasciato nel resto del fotogramma non è ancora un tiro.
  if(!game.penalty&&!game.scattando){
    if(possessoScaduto()){fischiaScadenza();return;}
    if(game.clock>0)dt=Math.min(dt,game.clock);
    if(game.possTeam&&!ball.afterShot&&game.shot>0)dt=Math.min(dt,game.shot);
  }
  game.time+=dt;
  for(let i=0;i<4;i++) if(pressed('p'+(i+1))) callPlay(i);
  updateActs(dt);
  if(game.state!=='play') return;
  seguiArcade(dt);      // v1.18: rigore con il mirino (rigore-arcade.js)
  if(game.penalty){
    const s=game.penalty;
    if(ball.holder!==s) game.penalty=null;
    else {
      game.penT+=dt;
      for(const p of allPlayers) if(!p.excluded) movePlayer(p,0,0,false,dt);
      if(rigoreArcade(s)){
        aggiornaArcade(dt,{scaduto:'tira'});      // v2.29: il movimento non si ferma mai, quindi niente controfallo
      } else if(s.team.human){
        setCtrl(s);
        if(inp.shoot){ s.charging=true; s.chargeT=Math.min(0.9,s.chargeT+dt); }
        // v0.84 (Ale): il rigore è un movimento continuo: fermo a braccio carico oltre RIGORE_TIRO.fermo = controfallo
        s.fermoRigore=s.charging&&s.chargeT>=0.9&&inp.shoot?(s.fermoRigore||0)+dt:0;
        if(!s.act&&s.fermoRigore>RIGORE_TIRO.fermo){ controfalloRigore(s); return; }
        if(!s.act&&((s.charging&&released('shoot'))||game.penT>7)){
          const pw=clamp(s.chargeT/0.9,0.5,1), az=Math.abs(inp.z)>0.3?inp.z:null;
          startAct(s,'shot',0,()=>doShoot(s,pw,false,az),null,miraComandoZ(az));
        }
      } else if(game.penT>1.3&&!s.act) startAct(s,'shot',0.3,()=>doShoot(s,0.8+rnd()*0.2,false,null));
      updateBall(dt);
      return;
    }
  }
  if(!aggiornaScatto(dt))game.clock=Math.max(0,game.clock-dt);
  if(game.possTeam && !ball.afterShot) game.shot=Math.max(0,game.shot-dt);     // dopo un tiro respinto il cronometro riparte solo quando qualcuno riprende palla
  if(chiudiPeriodoSeFinito())return;
  // Si sono già conclusi i soli gesti rilasciati in tempo. A palla ancora
  // in mano non si può chiedere time-out o ottenere un fallo dopo la sirena.
  if(ball.state==='held'&&possessoScaduto()){fischiaScadenza();return;}
  if(game.clock>0&&pressed('to')) { timeout(teams[0]); if(game.state!=='play') return; }
  // rientro espulsi
  // espulsi: nuotano al pozzetto, lì recuperano; rientrano solo dal pozzetto (fine del tempo o palla riconquistata)
  for(const p of allPlayers) if(p.excluded){
    const o=obiettivoEspulso(p);
    if(o){ const dx=o.x-p.x, dz=o.z-p.z, d=Math.hypot(dx,dz)||1; movePlayer(p,dx/d,dz/d,o.sprint,dt); }
    else { movePlayer(p,0,0,false,dt); p.fx=0; p.fz=1; recuperoPozzetto(p,dt); }
    if(p.alPozzetto && (game.time>=p.exclUntil || p.puoRientrare)){
      const presto=game.time<p.exclUntil, definitiva=p.pf>=3;
      reenter(p);
      annuncia('info','Rientro',{p,dettaglio:presto?'palla riconquistata':'fine espulsione',extra:{sostitutoDiEspulso:definitiva}});
    }
  }
  // ritardo di reazione dei marcatori
  for(const p of allPlayers){
    if(p.excluded||game.time<p.stunUntil) continue;      // chi ha abboccato a una finta resta indietro
    const a=uomoDi(p), k=Math.min(1,dt*(2+2*p.st.def*(p.team.human?1:DIFF()))*(p.team.defPlay===3?1.4:1));      // zona a M: scalate più rapide
    p.lagX+=(a.x-p.lagX)*k; p.lagZ+=(a.z-p.lagZ)*k;
  }
  // Un solo controller coordina entrata, liberazione dello spazio e copertura.
  for(const t of teams) aggiornaSchemi(t);
  for(const t of teams) aggiornaDifesa(t,dt);
  aggiornaPanchina(dt);      // stamina delle riserve e cambi volanti (panchina.js)
  // Un tuffo sul rigore è comandato da chi gioca. Durante il volo anche
  // il busto deve seguire la scelta, come già fanno le braccia.
  const duello=game.arcade, portiereInVolo=duello?.fase==='volo'&&duello.ruolo==='parata'?duello.gk:null;
  if(!portiereInVolo)updateCtrl();
  for(const p of allPlayers){
    if(p.excluded) continue;
    if(game.sfida?.fermi?.has(p)&&p!==ctrl){ movePlayer(p,0,0,false,dt); continue; }      // v1.71: «Finta e tiro», uno contro il portiere
    p.tackleCD-=dt;
    if(p.saltoPalla){ chiudiSalto(p); if(game.state!=='play') return; }      // v2.58: la mano arriva sulla palla
    if(attraversaVarco(p,dt))continue;
    if(p===portiereInVolo){muoviVerso(p,aiTarget(p),dt);continue;}
    if(p===ctrl){
      humanControl(p,dt);
      if(game.state!=='play') return;
      const h=ball.holder;
      if(p.lunge>game.time && h && h.team!==p.team){
        const dx=h.x-p.x, dz=h.z-p.z, d=Math.hypot(dx,dz)||1;
        if(d<=1.3){
          p.lunge=0;contrasto(p,h);if(game.state!=='play')return;
          // Dopo la rubata il vecchio portatore non è più il bersaglio:
          // riprende subito la direzione richiesta, senza uno slancio residuo contro di lui.
          if(ball.holder!==h){const g=aiutoGuida(p,inp.x,inp.z);movePlayer(p,g[0],g[1],inp.sprint,dt);continue;}
        }
        movePlayer(p,dx/d,dz/d,true,dt);
      } else if(game.scattando&&ball.state==='free'&&p===p.team.scattoInizio?.nuotatore&&Math.hypot(inp.x,inp.z)<.05){
        // Partenza naturale a levetta ferma; una direzione manuale prevale subito.
        p.lunge=0;muoviVerso(p,aiTarget(p),dt);
      } else { p.lunge=0; const g=aiutoGuida(p,inp.x,inp.z); movePlayer(p,g[0],g[1],inp.sprint,dt); }
      continue;
    }
    let tg;
    if(ball.holder===p && !p.team.human){ aiCarrier(p,dt); tg=p.target; }
    else tg=aiTarget(p);
    if(game.state!=='play')return;
    if(ball.holder===p && p.team.human && p!==ctrl){ aiCarrier(p,dt); if(game.state!=='play')return; tg=p.target; }
    if(p.uscendo && ball.holder!==p) tg=obiettivoUscita(p);      // cambio volante: va alla zona dei cambi
    { const r=obiettivoRientro(p); if(r) tg=r; }      // appena rientrato dal pozzetto: controfuga o difesa sul portatore
    // Chi taglia troppo presto sotto i 2 m rientra nuotando: nessuno spostamento
    // istantaneo dei compagni per correggere la posizione rispetto alla palla.
    if(!p.isGK&&!p.uscendo&&!game.penalty&&game.possTeam===p.team&&ball.state==='held'&&ball.holder!==p){
      const gx=goalX(p.team),qd=Math.abs(gx-p.x),bd=Math.abs(gx-ball.x);
      if(qd<2&&Math.abs(p.z)<GW+2&&qd<bd-0.3) tg={x:gx-p.team.dir*2.15,z:p.z,sprint:true};
    }
    if(!tg){ movePlayer(p,0,0,false,dt); continue; }
    muoviVerso(p,tg,dt);
    if(p.team.defPlay===2 && game.possTeam===other(p.team) && !p.isGK) p.stamina=Math.max(0,p.stamina-dt*PRESSING_CONSUMO);  // il pressing stanca (taratura.js)
    // pressing e contrasti dei difensori controllati dall'IA
    if(ball.holder && ball.holder.team!==p.team && !p.isGK && !ball.holder.isGK){
      // La difesa ha già ripreso la copertura. Finché il libero non è battuto non
      // tenta di rubarlo; l’autore del fallo completa il suo arretramento.
      if(ball.holder.freeThrow||p.allontanaFallo?.vittima===ball.holder||fightOn(p,ball.holder)) continue;
      const marking = uomoDi(p)===ball.holder;
      if((marking||dist(p,ball.holder)<0.9) && dist(p,ball.holder)<1.0){
        // il computer difende con la stessa logica: prova a rubare quando la palla è esposta e non arriva da dietro; chi ha poca
        // Disciplina ci prova anche quando non dovrebbe; in controfuga, superato, spende il fallo per fermare l'azione
        const c=ball.holder, lato=latoContrasto(p,c), palla=pallaEsposta(c), dis=(pesata(p.s.dis)-40)/59;
        const fuga=contropiedeAperto(c), respiro=game.time-(game.possT||0)<PALLA_APPENA_PRESA.secondi?PALLA_APPENA_PRESA.contrasto:1;      // v1.87
        // v1.76 (Majoni): chi gli nuota a fianco, alla sua altezza, cerca la palla nel momento giusto della bracciata, non il corpo
        const fianco=affiancato(p,c);
        if(fuga && rnd()<dt*(fianco?FIANCO.fallo:1)*(1.2+1.2*(pesata(p.s.dif)-40)/59)) tackle(p,c,{voluto:true,origine:'fuga'});
        else if(fianco&&pallaScoperta(c,fianco)){ if(ball.holdTime>FIANCO.attesa&&rnd()<dt*FIANCO.voglia*(.5+(pesata(p.s.dif)-40)/59)&&(p.colpi||[]).filter(t=>game.time-t<1.5).length<2) contrasto(p,c); }
        else {
          const voglia=(lato==='dietro'?0.25+0.9*(1-dis):1)*(palla==='alzata'?0.3+0.8*(1-dis):palla==='palleggio'?1.4:1);
          // stessa regola del giocatore: disturbo a tocchi; il terzo tocco ravvicinato è fallo, e il computer insiste di rado
          // (di più chi ha poca Disciplina)
          const recenti=(p.colpi||[]).filter(t=>game.time-t<1.5).length;
          const finale=intensitaContrastoFinale(p,c,lato,palla);
          // (tarato sulla v0.28: circa 30 falli e 12-13 espulsioni per squadra a partita, come prima del contrasto a tocchi)
          if(rnd()<dt*respiro*CONTR_AI.ritmo*finale.ritmo*(recenti>=1?CONTR_AI.insiste:1)*voglia*(p.team.defPlay===2?1.2:1) && (recenti<2 || rnd()<CONTR_AI.fallo+finale.fallo+CONTR_AI.indisciplina*(1-dis))) contrasto(p,c);
        }
      }
      if(game.state!=='play') return;
    }
  }
  separate(null,dt);
  if(game.state!=='play')return;
  updateFight(dt);
  aggiornaUscita(teams[0]);        // v1.91: tasto per mandare fuori il portiere sul passaggio in acqua in controfuga
  aggiornaEmergenza(teams[0]);      // v1.17: tasto della difesa di emergenza quando il centroboa passa davanti (solo lettura)
  if(game.state!=='play') return;
  // area di porta (art. 8.2.8): dalla linea di porta ai 2 metri, fino a 2 m oltre ciascun palo. La regola vale SOLO qui dentro:
  // un'ala fuori dall'area ma dentro i 2 metri può ricevere e tirare.
  for(const t of teams){
    if(game.possTeam!==t) continue;
    const gx=goalX(t), bd=Math.abs(gx-ball.x);
    for(const q of t.players){
      const qd=Math.abs(gx-q.x);
      if(q.excluded||q.isGK||ball.holder===q||ball.state==='flight'||!(qd<2&&Math.abs(q.z)<GW+2&&qd<bd-0.3)){ q.areaT=0; continue; }
      q.areaT=(q.areaT||0)+dt;
      if(q.areaT>1.2){ q.areaT=0; areaFoul(q); return; }
    }
  }
  // palla tenuta: segue il giocatore
  updateBall(dt);
  if(game.state!=='play') return;
  aggiornaAzione(dt);
  if(possessoScaduto()){fischiaScadenza();return;}
  chiudiPeriodoSeFinito();
}
