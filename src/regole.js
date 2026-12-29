import { osservaPresa } from './attesa-tribuna.js';
import { datiGolReplay, segnalaGolReplay } from './replay.js';
import { emettiSegnale, haOsservatori } from './telecronaca/segnali.js';
import { dettaglioGolTecnico, snapshotPlayer } from './telecronaca/contesto.js';
import { confermaSottoBraccio } from './varianti-tiro.js';
// ================= REGOLE / FASI =================
import { CONTRO, chiLasciare, chiamaUomo, manUp, markTarget, scegliDifesa, setteControSei, uomoDi } from './ia.js';
import { postiUomoDi, siglaUomo } from './uomo-in-piu.js';
import { elevazione, startAct } from './tiri.js';
import { riservaPer, vesti } from './giocatori.js';
import { annullaCambio } from './panchina.js';
import { imboccoPozzetto, sceltaRientro } from './pozzetto.js';
import { annullaAzione, apriAzione, azioneAperta, chiudiAzione, difensoriDavanti, registraEspulsione, registraFallo, registraGol, registraPallaRubata, registraParata, registraRigore, registraTimeout, segna } from './statistiche.js';
import { boatoGol, fischioControfallo, whistle } from './audio.js';
import { golDaFinale } from './finale.js';
import { autoSwitch, resetTap } from './controllo.js';
import { ARBITRO, BRV, DIFF, EXCL_TIME, FORM, HL, HW, KICK_Z, SHOT_CLOCK, SHOT_RESET, clamp, dist, rnd } from './costanti.js';
import { annuncia } from './cronaca.js';
import { FINTA_LATO, fintaDi } from './finte.js';
import { closestTo } from './ia.js';
import { rumble } from './input.js';
import { allPlayers, ball, ctrl, fight, game, goalX, other, ownGoalX, setCtrl, teams } from './stato.js';
import { creaSerieRigori, preparaRigoreFinale as preparaTiroSerie, registraRigoreFinale } from './rigoriFinali.js';
import { CHIAMATE, avvisoChiamata, chiamaAttacco, offertaChiamate } from './chiamate-attacco.js';
import { esitoGolSfida } from './allenamento.js';
import { attivaEmergenza, chiudiEmergenza } from './emergenza-boa.js';
import { aggiornaGiocoFermo, puoMuoversiSuFallo } from './gioco-fermo.js';
import { postoAttacco, resetDisposizioneTattica } from './entrate.js';
import { preparaEspulsoAlTempo } from './espulsioni-tempi.js';
import { puntoBattuta, scegliBattitore, scegliBattitoreLaterale } from './rimessa-laterale.js';
import { scegliRaccoglitore, scegliRicevente } from './restituzione-controfallo.js';
import { schemaSquadra } from './schemi.js';
import { formazioneScatto, stessaFormazioneScatto } from './scatto-inizio.js';
import { leggiRigore } from './decisione-rigore.js';
import { affiancato, chiudiDirottata, pallaScoperta, provaFianco } from './palla-a-fianco.js';
import { giroAllaPresa } from './giro-ricezione.js';
import { scivoloDietro } from './scivola-indietro.js';
import { ANTICIPO, ARBITRI, CONTROFALLO, ESPULSIONI, FINTA_DIETRO, INDIETRO, INTERFERENZA, RIGORE_SCHIERA, RIGORE_TIRO, RIGORI, SALTO_PALLA, TIMEOUT, pesata } from './taratura.js';      // numeri del bilanciamento
export { RIGORE_TIRO };
export { battiScadenza } from './scadenza-possesso.js';
export { ANTICIPO, ARBITRI, ESPULSIONI, INTERFERENZA, RIGORI };
const serieAttiva = () => game.rigoriFinali && !game.rigoriFinali.terminati;
// L'autobattuta riapre il nuoto, non un tiro diretto. Il vincolo appartiene
// all'atleta e a quel possesso: una sostituzione non lo eredita.
const autoBattutaValida=p=>{
  const a=p?.autobattuta;
  return !!a&&a.scheda===p.scheda&&a.numero===p.num&&a.possT===game.possT&&a.periodo===game.period;
};
export const tiroLiberoVietato=p=>!!p&&(autoBattutaValida(p)||p.freeThrow&&Math.abs(goalX(p.team)-p.x)<6);
export function autoBatti(p){
  if(!p?.freeThrow||p.excluded||game.state!=='play'||game.penalty||ball.state!=='held'||ball.holder!==p)return false;
  p.freeThrow=false;p.autoBattutaT=game.time;
  p.autobattuta={scheda:p.scheda,numero:p.num,possT:game.possT,periodo:game.period,verificaA:game.time+.18,verificata:false};
  return true;
}
export function controllaAutoBattuta(p){
  const a=p?.autobattuta;
  if(game.state!=='play'||ball.holder!==p||!autoBattutaValida(p)||a.verificata||game.time<a.verificaA)return false;
  return controllaInterferenza(p);
}
// Prima il fischio spostava il difensore di 90 cm in un solo fotogramma.
// Ora conserva le coordinate e raggiunge un punto vicino col normale nuoto.
// Il giocatore controllato può sempre scegliere da sé dove muoversi.
// v1.06 (proposta della v0.99 accettata da Ale): chi ha fatto fallo nuota via già durante il fischio, anche il difensore comandato da
// Ale quando non usa la levetta (ctrlFermo); prima restava fermo nel fischio e alla ripartenza era ancora addosso a chi batteva.
export function targetDopoFallo(p,ctrlFermo=false){
  const a=p?.allontanaFallo;
  if(!a)return null;
  if(!(game.state==='play'||puoMuoversiSuFallo(p))||p===ctrl&&!ctrlFermo)return null;
  if(game.time>a.fino||p.excluded||p.uscendo||a.vittima.excluded||a.scheda!==a.vittima.scheda||
    a.possT!==game.possT||ball.holder!==a.vittima||dist(p,a.vittima)>=1.15&&!a.vittima.freeThrow){p.allontanaFallo=null;return null;}
  // v1.28 (Ale: «si gira a stile per allontanarsi: un giocatore vero si allontana in dorso seduto, non deve staccare gli occhi dalla
  // palla»): si arretra con la bicicletta guardando la palla (partita.js muoviVerso, disegno in pose.js dorsoVista)
  return {x:a.x,z:a.z,sprint:false,indietro:true};
}
export function preparaAllontanamento(d,c){
  const dx=d.x-c.x,dz=d.z-c.z,L=Math.hypot(dx,dz),ux=L?dx/L:d.team.dir,uz=L?dz/L:0;
  const passo=Math.max(0,1.2-L),candidati=[[ux,uz],[-uz,ux],[uz,-ux]];
  let punto=null,spazio=-Infinity;
  for(const [x,z] of candidati){
    const q={x:clamp(d.x+x*passo,-HL+.3,HL-.3),z:clamp(d.z+z*passo,-HW+.3,HW-.3)},s=dist(q,c);
    if(s>spazio){punto=q;spazio=s;}
  }
  d.allontanaFallo={...punto,vittima:c,scheda:c.scheda,possT:game.possT,t0:game.time,distanza:L,fino:game.time+4};
}
export function deadBall(t,fn,fermi=null,rimessa=null){
  game.state='stop'; game.timer=t; game.after=fn||null; game.rimessaLaterale=rimessa; game.intervalloDopoStop=false;
  game.fermoFallo=fermi?[...new Set(fermi.filter(Boolean))]:null;
  aggiornaGiocoFermo(0,false,game.fermoFallo||allPlayers,!!rimessa);
  if(ball.state==='held'||!ball.daTiro)for(const p of allPlayers)if(p.tentativoPortiere)p.tentativoPortiere.attiva=false;
}
// gioco fermo per palla fuori: se la palla si sta ancora muovendo (tiro fuori, deviazione del portiere, rimbalzo sul palo)
// continua il suo volo con la fisica vera finché non riparte il gioco, così si vede uscire; se è quasi ferma, si ferma
function fermaOVola(){
  ball.state='dead'; ball.inUscita=Math.hypot(ball.vx,ball.vy,ball.vz)>1.5;
  if(!ball.inUscita){ ball.vx=ball.vy=ball.vz=0; }
}
// Le due squadre devono essere già ricollocate prima di ricostruire gli uomini (anche nelle sfide del training center, sfide.js).
export function riallineaRiferimenti(){
  for(const p of allPlayers){const a=uomoDi(p);p.lagX=a.x;p.lagZ=a.z;if(p.tentativoPortiere)p.tentativoPortiere.attiva=false;}
  ball.tentativoPortiere=null;
}
// Un cambio fra i tempi può sostituire l'atleta dentro lo stesso posto.
// Si ricolloca soltanto prima del fischio, e solo se la formazione è cambiata.
export function aggiornaFormazioneScatto(forza=false){
  if(!forza&&game.state!=='countdown')return false;
  let cambiata=false;
  for(const t of teams){
    const prossima=formazioneScatto(t,ownGoalX(t),KICK_Z),precedente=t.scattoInizio;
    if(!forza&&stessaFormazioneScatto(precedente,prossima))continue;
    t.scattoInizio=prossima;cambiata=true;
    for(const {p,x,z} of prossima.posizioni)Object.assign(p,{x,z,vx:0,vz:0,fx:t.dir,fz:0});
    if(t===teams[0]&&(forza||precedente?.nuotatore!==prossima.nuotatore||ctrl===prossima.nuotatore))setCtrl(prossima.nuotatore);
  }
  if(cambiata)riallineaRiferimenti();
  return cambiata;
}
export function kickoff(){
  for(const p of allPlayers)if(p.tentativoPortiere)p.tentativoPortiere.attiva=false;
  ball.tentativoPortiere=null;ball.parataDaRegistrare=null;
  game.fermoFallo=null; game.rimessaLaterale=null; game.rigoreDifferito=null;
  aggiornaGiocoFermo(0,true);
  for(const t of teams){ resetDisposizioneTattica(t); chiudiEmergenza(t); }
  // Prima le sanzioni residue e gli eventuali subentri, poi il più veloce
  // disponibile al centro della propria linea; portiere sul lato.
  for(const t of teams) for(const p of t.players){
    if(preparaEspulsoAlTempo(p))continue;
    if(p.excluded)reenter(p,true);
    p.excluded=false; p.vx=p.vz=0; p.charging=false; p.cut=null; p.act=null;
    p.rientro=null;
    p.fx=t.dir; p.fz=0;
  }
  aggiornaFormazioneScatto(true);
  Object.assign(ball,{state:'free',inUscita:false,holder:null,x:0,z:0,y:BRV,vx:0,vy:0,vz:0,pickupCD:0,lastTeam:null,
    kind:null,target:null,shooter:null,afterShot:false,daTiro:false,inRete:false,ignora:null,toccoDifesa:null,toccoPortiere:false,
    raccordoPresa:null,raccordoVista:null});
  ball.intercept.clear();
  game.possTeam=null; game.shot=SHOT_CLOCK; game.penalty=null; game.scattando=true;
  game.state='countdown'; game.timer=3;
}
export function placeHalves(){
  aggiornaGiocoFermo(0,true);
  for(const t of teams) resetDisposizioneTattica(t);
  for(const t of teams) for(const p of t.players){
    if(p.excluded) continue;
    p.vx=p.vz=0; p.charging=false; p.act=null;
    if(p.isGK){ p.x=ownGoalX(t)+t.dir*0.7; p.z=0; }
    else { const f=FORM[p.i]; p.x=-t.dir*(1.5+f[0]*0.9); p.z=f[1]*t.dir; }
    p.fx=t.dir; p.fz=0;
  }
  riallineaRiferimenti();
}
// Il contatto del portiere può ancora mandare la palla in rete. Il tabellino e
// gli osservatori ricevono lo stesso esito quando qualcuno la prende o il tiro termina.
export function confermaParata(){
  const tocco=ball.parataDaRegistrare;
  if(!tocco)return;
  ball.parataDaRegistrare=null;
  if(ball.inRete||ball.parataRegistrata)return;
  ball.parataRegistrata=true;
  registraParata(tocco.att,tocco.portiere);
  // v2.31: la palla bloccata con due mani ha il suo nome nella notifica; la respinta a due mani lo dice accanto
  annuncia('parata','Parata!',{p:tocco.portiere,dettaglio:tocco.dettaglio,extra:{esitoConfermato:true,nome:tocco.dettaglio==='a due mani!'?'Parata a due mani!':null}});
}
export function giveBall(p,ripresaPosizionale=false){
  const scattoOsservato=haOsservatori()&&!!game.scattando;
  game.scattando=false;
  if(serieAttiva() && game.rigoriFinali.fase==='tiro' && game.rigoriFinali.tiro){
    if(p.team.idx!==game.rigoriFinali.tiro.squadra || p.num!==game.rigoriFinali.tiro.num || ball.daTiro){
      concludiRigoreFinale(false,p.isGK?'parata':'respinta'); return;
    }
    ball.state='held'; ball.holder=p; ball.holdTime=0; ball.kind=null; ball.target=null; ball.lastTeam=p.team;
    ball.afterShot=false; ball.inUscita=false; ball.inRete=false; ball.toccoDifesa=null; ball.toccoPortiere=false; ball.ignora=null;
    game.possTeam=p.team; resetTap(); return;
  }
  const changed = game.possTeam!==p.team; if(changed) chiudiAzione('persa');
  const nuovaRipresa=ball.state==='dead';
  const daPassaggio = ball.kind==='pass' && ball.state==='flight' && !changed;
  const rubataAFianco=chiudiDirottata(p);      // v1.76: palla dirottata nuotando a fianco e ripresa da chi difende
  const ricezione=daPassaggio&&ball.target===p?{p,shooter:ball.shooter,revisione:ball.revisioneTiro}:null;
  ball.state='held'; ball.inUscita=false; ball.toccoDifesa=null; ball.toccoPortiere=false; ball.ignora=null; ball.holder=p; ball.holdTime=0; ball.kind=null; ball.target=null; ball.lastTeam=p.team;
  confermaParata();
  // quando e come è arrivata la palla: un tiro subito dopo un passaggio che ha cambiato lato trova il portiere fuori posto
  p.ricevutoT=game.time; p.ricevutoCambio=!!ball.cambioLato; p.ricevutoPassaggio=daPassaggio; if(!daPassaggio) p.ricevutoCambio=false;
  p.assistDa=daPassaggio?ball.shooter:null;      // chi gli ha passato davvero la palla (assist, statistiche.js)
  giroAllaPresa(p,!!ricezione);      // v2.03: da qui finisce il giro con la palla (giro-ricezione.js)
  p.decideT=0.4+rnd()*0.4; p.alVolo=rnd()<(ball.cambioLato||ball.dopoFinta?0.8:0.4)&&!ball.sullAcqua; p.ricevutoDopoFinta=!!ball.dopoFinta&&daPassaggio; ball.cambioLato=false; ball.dopoFinta=false; p.ricevutoInEntrata=!!p.cut&&daPassaggio; p.cut=null; p.act=null; p.fakeCount=0; p.ultimaFintaT=-9; p.servizioFintaT=null; p.ultimaFintaStile=null; p.ultimoLatoFinta=0; p.fintaPronto=0; p.fakeUsed=false; p.shootNext=false; p.fakeUntil=0; p.scaricoDopoFinta=false;
  ball.sullAcqua=null;
  // La ricezione di un altro atleta chiude il vincolo dell'autobattuta. Se chi
  // l'ha battuta riprende da sé una palla persa, deve ancora servire un compagno.
  for(const q of allPlayers){
    q.freeThrow=false;
    if(q.team!==p.team&&q.colpi?.length)q.colpi.length=0; // nuova presa: il pressing riparte sul ricevente
    if(q!==p||changed||nuovaRipresa||daPassaggio&&ball.shooter!==p)q.autobattuta=null;
  }
  // v1.13: espulsione fischiata con la palla in volo (exclude): chi la riceve batte il tiro libero; un intercetto lo annulla
  { const tl=ball.tiroLiberoPer; ball.tiroLiberoPer=null; if(tl&&tl===p.team&&daPassaggio) p.freeThrow=true; }
  osservaPresa(ricezione,goalX(p.team),game.time);
  resetTap(ricezione);
  if(changed){
    game.possTeam=p.team; game.shot=SHOT_CLOCK;
    game.passaggi=0; game.cambiLato=0;      // passaggi e cambi di lato di questa azione (per le statistiche)
    for(const q of allPlayers) q.cut=null;
    for(const q of p.team.players) if(q.excluded){
      if(q.alPozzetto){
        const definitiva=q.pf>=3;
        reenter(q);
        if(!definitiva && haOsservatori()) emettiSegnale('reentry_after_recovery',{player:snapshotPlayer(q)});
      }else q.puoRientrare=true;
    }   // art. 9.3c: rientra dal pozzetto (appena ci arriva)
    game.possT=game.time;
    // controfuga organizzata (ia.js): v0.54, indicazione di Ale, dopo OGNI recupero lontano dalla porta avversaria la squadra
    // riparte subito con una delle due aperture (prima era solo con una probabilità che dipendeva dalla nazionale, STILE_VELOCE)
    { const schema=rnd()<0.5?'base':'apertura2'; p.team.contro=!ripresaPosizionale&&Math.abs(goalX(p.team)-p.x)>13?{t0:game.time,fino:game.time+CONTRO.durata,schema}:null; }
    // le squadre guidate dal computer scelgono lo schema a ogni cambio di possesso
    const att=p.team, dif=other(att);
    if(!att.human){ att.atkPlay=[0,0,1,1,3][Math.floor(rnd()*5)]; att.cross=rnd()<0.2; att.nextDrive=game.time+3+rnd()*4; }
    if(!dif.human) dif.defPlay=scegliDifesa(dif,att);      // il computer riparte sempre dal pressing (la zona arriva a metà azione)
    chiudiEmergenza(dif);      // v1.17: ogni difesa riparte dalla tattica scelta nella scheda Tattica (emergenza-boa.js)
    dif.lasciato=(dif.defPlay===1||dif.defPlay===3)?chiLasciare(dif):null;
    if(ripresaPosizionale)att.fugaFino=0;
    else if(att.defPlay===3) att.fugaFino=game.time+5;                      // dalla zona a M si riparte subito in controfuga
    chiudiEmergenza(att);      // anche dalla zona a M di emergenza
    // 7 contro 6 nell'ultimo minuto: prima il time-out per prepararlo
    if(setteControSei(att)&&!att.setteAnnunciato){ att.setteAnnunciato=true; att.vuoleTimeout=true; annuncia('info','7 contro 6',{squadra:att,dettaglio:'portiere in attacco'}); }
    if(att.human) att.nextDrive=game.time+6+rnd()*4;
  } else if(ball.afterShot){ game.shot=SHOT_RESET; }                  // art. 8.12a
  if(!azioneAperta()) apriAzione(p.team);      // nuova azione: cambio di possesso o rimbalzo ripreso dopo un tiro
  p.daRespinta=!changed&&ball.afterShot?game.time:-9;      // v1.34 (RESPINTA, ia.js sullaRespinta): respinta ripresa dall'attacco
  ball.afterShot=false;
  if(p.team!==teams[0]) autoSwitch(p);
  if(haOsservatori())emettiSegnale('ball_received',{receiver:snapshotPlayer(p),wasSprint:scattoOsservato,
    changed,passRevision:ricezione?.revisione??null});
  if(rubataAFianco) annuncia('possesso','Palla rubata!',{p});
}
export function reenter(p,keepPos){
  const dalPozzetto=p.alPozzetto&&!keepPos;
  p.excluded=false; p.alPozzetto=false; p.puoRientrare=false;
  if(p.pf>=3) substitute(p);
  // Dopo il gol anche chi era ancora in viaggio si schiera per la ripresa.
  if(!keepPos&&!dalPozzetto){Object.assign(p,imboccoPozzetto(p.team)); p.vx=p.vz=0;}
  p.lagX=p.x; p.lagZ=p.z;
  sceltaRientro(p);
  p.rientro.varco=dalPozzetto;
}
export function substitute(p){   // terzo fallo personale: entra un cambio dalla panchina (art. 16.2)
  const t=p.team, g=riservaPer(p); t.subs++;
  if(t.cambio&&t.cambio.esce===p) annullaCambio(t);
  if(p.scheda){ p.scheda.fuori=true; p.scheda.pf=p.pf; p.scheda.stamina=p.stamina; }
  if(g){ vesti(p,g); p.pf=g.pf||0; p.stamina=g.stamina??1; } else { p.pf=0; p.stamina=1; }
}
export function cornerThrow(att){   // art. 13
  confermaParata();
  if(serieAttiva()){ concludiRigoreFinale(false,'parata'); return; }
  whistle(0.25); annuncia('ripresa',"Tiro d'angolo",{squadra:att});
  const side=ball.z>=0?1:-1;
  fermaOVola(); ball.afterShot=false;
  deadBall(ball.inUscita?1.4:1.1,()=>{
    const wi = side*att.dir>0 ? 2 : 3;
    const w = att.players.find(q=>!q.excluded&&q.i===wi) || closestTo(att,ball);
    w.x=goalX(att)-att.dir*2; w.z=side*(HW-0.5); w.vx=w.vz=0;
    giveBall(w); game.possTeam=att; game.shot=SHOT_RESET;
  });
}
// ANTICIPO BATTUTO (v0.55, Ale: «se si gioca pressing il difensore del boa deve stare tra la palla e il centroboa; se la palla
// dovesse passare e arrivare davanti al centroboa sarebbe rigore»): il passaggio è arrivato al centroboa con il suo difensore in
// anticipo, che ora è dietro di lui davanti alla porta: rigore, espulsione o palla libera (ANTICIPO in taratura.js).
export function anticipoBattuto(d,boa){
  if(game.state!=='play'||ball.holder!==boa||d.excluded||Math.hypot(goalX(boa.team)-boa.x,boa.z)>ANTICIPO.distanza) return;
  // Battere l'anticipo è un vantaggio tecnico, non un'infrazione. L'eventuale
  // intervento successivo passa dal contrasto reale e dalle condizioni comuni.
  boa.anticipoSuperatoT=game.time;
}
export function penalty(d,c,motivo){       // art. 10.2 (motivo: solo per la notifica)
  const lettura=leggiRigore(d,c,{porta:ownGoalX(d.team),palla:ball,difendenti:d.team.players});
  if(!lettura.possibile||game.penalty||game.rigoreDifferito)return false;
  if(lettura.differito){
    game.rigoreDifferito={d,c,motivo,t0:game.time,score:c.team.score};
    return true;
  }
  assegnaRigore(d,c,motivo); return true;
}
function assegnaRigore(d,c,motivo){
  const a=c.act&&!c.act.done&&c.act.kind!=='pass'&&c.act.kind!=='fake'?c.act:null;      // per le misure (statistiche.js)
  if(c.team!==d.team) segna(c,'conquistate');
  chiudiAzione('rigore'); whistle(0.6); d.pf++; registraRigore(c.team,(a?(a.t<a.wind?'nella carica del tiro':'nel tiro'):'con la palla')+(motivo?' · '+motivo:''));
  annuncia('rigore',`Rigore per ${c.team.short}`,{p:c,dettaglio:`fallo di ${d.team.short} #${d.num}${motivo?' · '+motivo:''}`});
  ball.state='dead'; ball.holder=null; ball.x=c.x; ball.z=c.z; ball.y=BRV; ball.vx=ball.vy=ball.vz=0;
  const t=c.team;
  deadBall(1.8,()=>{ if(d.pf>=3) substitute(d); setupPenalty(t); });
}
// Un tiro già iniziato deve poter entrare: niente fischio che cancelli il gol.
export function risolviRigoreDifferito(){
  const r=game.rigoreDifferito;if(!r)return;
  if(r.c.team.score!==r.score||game.state==='over'||game.state==='menu'){
    game.rigoreDifferito=null;return;
  }
  if(game.time-r.t0<2.5&&((r.c.act&&!r.c.act.done)||
    (ball.state==='flight'&&ball.shooter===r.c&&(ball.kind==='shot'||ball.kind==='rebound'))))return;
  game.rigoreDifferito=null;
  assegnaRigore(r.d,r.c,r.motivo||'tiro ostacolato da dietro');
}
// RIGORE (v0.90, Ale: «a fianco al tiratore rimangono 2 uomini della squadra avversaria pronti a recuperare palla e al massimo altri due
// della squadra che sta attaccando, gli altri giocatori stanno in mezzo al campo rispettando le posizioni, perché se il tiratore sbaglia
// si può partire subito in controfuga»): sulla linea dei 6 metri, ad almeno 3 metri da chi tira, i RIGORE_SCHIERA.difensori
// difensori più vicini al dischetto (dentro) e al massimo RIGORE_SCHIERA.attaccanti attaccanti (fuori), uno per lato; gli altri a metà
// campo a coppie, affiancati sulla stessa corsia, appena nella metà campo di chi tira. Nella serie finale nessuno vicino al
// tiratore. Prima tutti in fila sulla linea dei 6 metri.
export function setupPenalty(t,tiratore){    // tiro dai 5 metri
  game.rigoreDifferito=null; game.fermoFallo=null;
  const gx=goalX(t), ot=other(t), R=RIGORE_SCHIERA;
  let s=tiratore||null; if(!s) for(const q of t.players){ if(q.excluded||q.isGK) continue; if(!s||q.st.sht>s.st.sht) s=q; }
  if(!s) return;
  aggiornaGiocoFermo(0,true);
  const dischetto={ x:gx-t.dir*5, z:0 }, vicino=(a,b)=>Math.hypot(a.x-dischetto.x,a.z-dischetto.z)-Math.hypot(b.x-dischetto.x,b.z-dischetto.z);
  const serie=!!game.rigoriFinali;
  const dif=ot.players.filter(q=>!q.excluded&&!q.isGK).sort(vicino), att=t.players.filter(q=>!q.excluded&&!q.isGK&&q!==s).sort(vicino);
  const dVicini=serie?[]:dif.slice(0,R.difensori), aVicini=serie?[]:att.slice(0,R.attaccanti);
  for(const q of allPlayers){
    if(q.excluded) continue;
    q.vx=q.vz=0; q.cut=null; q.act=null; q.charging=false; q.chargeT=0;
    if(q===s){ q.x=gx-t.dir*5; q.z=0; q.fx=t.dir; q.fz=0; }
    else if(q===ot.players[0]){ q.x=gx; q.z=0; q.fx=-t.dir; q.fz=0; }
  }
  const metti=(q,x,z)=>{ q.x=x; q.z=z; q.fx=t.dir; q.fz=0; q.lagX=q.x; q.lagZ=q.z; };
  // vicino al tiratore, sulla linea dei 6 metri: i difensori dentro (a 3 m), gli attaccanti fuori (a 3,95 m), uno per lato
  dVicini.forEach((q,k)=>metti(q,gx-t.dir*6,(k%2?-1:1)*(3+0.95*Math.floor(k/2)*2)));
  aVicini.forEach((q,k)=>metti(q,gx-t.dir*6,(k%2?-1:1)*(3.95+0.95*Math.floor(k/2)*2)));
  // gli altri a metà campo, a coppie affiancate per corsia, appena nella metà campo di chi tira: se il rigore è sbagliato la squadra
  // che difende parte subito in controfuga e chi ha tirato rientra
  const aMezzo=att.filter(q=>!aVicini.includes(q)), dMezzo=dif.filter(q=>!dVicini.includes(q)), n=Math.max(aMezzo.length,dMezzo.length);
  const corsia=k=>n<=1?0:-R.larghezza+2*R.larghezza*k/(n-1);
  aMezzo.sort((a,b)=>a.z-b.z).forEach((q,k)=>metti(q,-t.dir*R.meta,corsia(k)));
  dMezzo.sort((a,b)=>a.z-b.z).forEach((q,k)=>metti(q,-t.dir*R.meta,corsia(k)+0.8));
  // Il pallone è già al dischetto. Il raccordo visivo della precedente
  // ricezione e l'autobattuta finirebbero per muoverlo anche a tempo fermo.
  ball.raccordoPresa=null; s.autoBattutaT=null;
  ball.daTiro=false;
  // v1.41: il tiro di rigore non è una nuova azione (l'azione che lo ha procurato è già chiusa con l'esito «rigore»); prima giveBall
  // ne apriva una di 1,8 s, in parità, che contava come azione in più e come gol o tiro sbagliato della parità
  const aperta=azioneAperta();
  giveBall(s); game.possTeam=t; game.penalty=s; game.penT=0; s.fermoRigore=0;
  if(!aperta) annullaAzione();
  // v1.18: il rigore della squadra di Ale si gioca con il mirino e l'avviso lo dà rigore-arcade.js
  if(t.human) setCtrl(s);
}

function azzeraGestiRigori(){
  aggiornaGiocoFermo(0,true);
  resetTap();
  // Il tempo della partita resta fermo nella serie: i vantaggi di una finta precedente
  // non devono quindi sopravvivere a tutti i rigori. Falli e stanchezza restano quelli reali.
  for(const p of allPlayers) Object.assign(p,{
    vx:0,vz:0,cut:null,act:null,charging:false,chargeT:0,qte:null,qteDopo:0,
    fakeUntil:0,fakedUntil:0,turnedUntil:0,pressatoUntil:0,fintaFino:0,biteUntil:0,
    pressatoDa:null,aggrT:0,lunge:0,perno:false,fakeUsed:false,fakeCount:0,fintaPronto:0,voloPronto:false,
    effettoTiro:null,tiroVista:null,appoggio:null,
  });
}
export function avviaRigoriFinali(){
  const tiratori=teams.map(t=>{
    annullaCambio(t); t.coda=[];
    for(const p of t.players) if(p.scheda) { p.scheda.pf=p.pf; p.scheda.stamina=p.stamina; }
    const candidati=t.players.filter(p=>!p.isGK&&!p.excluded&&p.pf<3&&!p.scheda?.fuori);
    // Se un'espulsione era ancora in corso, si possono scegliere riserve eleggibili usando i corpi già presenti.
    for(const p of t.players.filter(p=>!p.isGK&&!candidati.includes(p))){
      if(candidati.length>=5) break;
      const g=t.rosa?.filter(q=>q.ruolo!==0&&!q.inAcqua&&!q.fuori&&(q.pf||0)<3)
        .sort((a,b)=>(b.s.pre+b.s.pot)-(a.s.pre+a.s.pot))[0];
      if(g){ vesti(p,g); p.pf=g.pf||0; p.stamina=g.stamina??1; p.excluded=false; candidati.push(p); }
      else if(p.pf<3&&!p.scheda?.fuori){ p.excluded=false; candidati.push(p); } // fine tempo: termina l'espulsione temporanea
    }
    return candidati.sort((a,b)=>b.st.sht-a.st.sht||a.num-b.num).slice(0,5).map(p=>({num:p.num,nome:p.name}));
  });
  game.rigoriFinali=creaSerieRigori(tiratori,rnd()<0.5?0:1);
  game.clock=0; game.penalty=null; game.penT=0; game.after=null; game.cambiLiberi=false; game.state='play';
  fight.active=false;
  azzeraGestiRigori();
  ball.state='dead'; ball.holder=null; ball.vx=ball.vy=ball.vz=0; ball.inRete=false; ball.inUscita=false;
  annuncia('rigore','Serie di rigori',{dettaglio:'Cinque tiri per squadra, poi oltranza · TIRO per caricare e rilasciare',durata:2});
}

export function preparaProssimoRigoreFinale(){
  const tiro=preparaTiroSerie(game.rigoriFinali); if(!tiro) return;
  const t=teams[tiro.squadra], p=t.players.find(q=>q.num===tiro.num&&!q.isGK);
  azzeraGestiRigori();
  setupPenalty(t,p); game.state='play'; game.after=null;
  const sola=game.rigoriFinali.sola;      // v1.71: training center, tira una squadra sola
  annuncia('rigore',sola?`Rigore ${tiro.indice} di ${sola.totale}`:`Rigore ${tiro.indice}${tiro.indice>5?' · oltranza':''}`,{
    p,dettaglio:sola?'':`${p.name} · serie ${game.rigoriFinali.gol[0]} – ${game.rigoriFinali.gol[1]}`,durata:sola?1.4:2});
}

// v0.84 (Ale: «rigore: la palla deve partire dall'acqua e il movimento deve essere continuo, altrimenti controfallo»): chi resta fermo
// a braccio caricato oltre RIGORE_TIRO.fermo secondi commette controfallo: tiro libero al portiere avversario
export function controfalloRigore(s){
  if(game.penalty!==s||ball.holder!==s) return false;
  const d=other(s.team), gk=d.players[0].excluded ? closestTo(d,{x:ownGoalX(d),z:0}) : d.players[0];
  game.penalty=null; s.charging=false; s.chargeT=0; s.act=null; s.fermoRigore=0;
  chiudiAzione('persa');
  annunciaControfallo(s,'Controfallo','si è fermato con il braccio carico','braccio fermo');
  restituisciSuControfallo(s,null,gk);
  return true;
}
// v1.13 ALZA E TIRA (spunto G, ALZA_TIRA in taratura.js): chi tira direttamente da un tiro libero fuori dai 6 m lo fa in un solo
// movimento; fermo a braccio carico è controfallo: palla agli avversari, tiro libero dal punto della palla (come falloSenzaPalla).
export function controfalloTiroLibero(p){
  if(ball.holder!==p||game.state!=='play'||game.penalty) return false;
  p.charging=false; p.chargeT=0; p.act=null; p.freeThrow=false;
  chiudiAzione('falloAttacco'); registraFallo(p.team);
  annunciaControfallo(p,'Controfallo','tiro libero: si è fermato con il braccio carico','braccio fermo');
  restituisciSuControfallo(p);
  return true;
}
export function concludiRigoreFinale(gol,esito){
  const serie=game.rigoriFinali;
  if(!serie || !registraRigoreFinale(serie,gol,esito)) return false;
  if(!gol)confermaParata();
  const dueMani=!gol&&esito==='parata'&&!!ball.contattoPortiere?.dueMani; serie.tentativi.at(-1).dueMani=dueMani;      // v2.31: nella sfida «In porta» vale 2
  const tiro=serie.tentativi.at(-1), p=teams[tiro.squadra].players.find(q=>q.num===tiro.num);
  game.penalty=null; game.after=null; game.state='play';
  ball.state='dead'; ball.holder=null; ball.inUscita=false;
  if(!gol){ ball.vx=ball.vy=ball.vz=0; ball.inRete=false; }
  for(const q of allPlayers){ q.act=null; q.charging=false; q.chargeT=0; }
  whistle(gol?0.35:0.18);
  const parato=serie.sola&&!gol&&esito==='parata';
  annuncia('rigore',gol?serie.sola?'Gol':'Gol ai rigori':parato?dueMani?'Parato a due mani':'Parato':esito==='tempo'?'Rigore non eseguito':esito==='controfallo'?'Controfallo':'Rigore non trasformato',{
    p,dettaglio:serie.sola?(esito==='tempo'?'Sette secondi scaduti':esito==='controfallo'?'movimento interrotto':''):`${esito==='tempo'?'Sette secondi scaduti · ':esito==='controfallo'?'movimento interrotto · ':''}serie ${serie.gol[0]} – ${serie.gol[1]}${serie.terminati?' · vince '+teams[serie.vincitore].short:''}`,durata:1.8});
  return true;
}
export function sideOut(){        // WA 18/02/2026, 12.3.1: tiro libero contro l'ultimo tocco; 12.3.1.1: muro su tiro alla difesa
  confermaParata();
  if(serieAttiva()){ concludiRigoreFinale(false,'fuori'); return; }
  // lastTeam conserva chi ha lanciato: una respinta non gli assegna un nuovo possesso.
  const ultimo=ball.toccoDifesa||ball.lastTeam, muro=ball.daTiro&&ball.toccoDifesa&&!ball.toccoPortiere;
  const t=muro?ultimo:ultimo?other(ultimo):teams[0], punto=puntoBattuta(ball);
  const ripresa18=t===game.possTeam&&ball.toccoDifesa&&ultimo!==t; // 9.10.3: tocco difensivo e attacco che conserva palla
  whistle(0.22); annuncia('ripresa','Palla fuori',{squadra:t,dettaglio:`rimessa ${t.short}`});
  ball.holder=null; fermaOVola(); ball.afterShot=false;
  // v1.50: batte il più vicino al punto di uscita, anche il portiere; lo si mette sul punto e la panchina gli passa la palla.
  const rimessa={squadra:t,punto,battitore:scegliBattitoreLaterale(t,punto),raccolta:false,attesa:0,taglio:null};
  deadBall(.3,()=>{
    const r=rimessa.battitore;
    ball.raccordoPresa={x:ball.x,y:ball.y,z:ball.z,t:game.time};
    giveBall(r); if(ripresa18)game.shot=SHOT_RESET;
    r.freeThrow=true;t.contro=null;
  },null,rimessa);
}
// Il diritto al tiro libero non equivale al possesso della palla. La lotta e
// l'infrazione sono già state registrate dal chiamante; qui si cura la
// restituzione a gioco fermo, senza contabilizzarla come passaggio o furto.
// v1.50 (Ale): al fischio chi ha la palla la lascia; il difensore più vicino alla palla la raccoglie e la passa a chi ha subito il
// fallo oppure al portiere, che batte il tiro libero (restituzione-controfallo.js). Se il più vicino è proprio chi batte, la prende
// e batte lui. Prima era l'attaccante a ripassarla al punto del fallo o a un difensore dietro la sua linea.
// v1.56 (Ale: «non si capiscono molto bene i controfallo»), v1.58 («non con claim rossi in mezzo allo schermo»): due fischi, la
// stessa riga del fallo con chi, il motivo in due parole («breve») e a chi va la palla, e il pallone del tabellone che passa
// all'altra squadra (hud.js). «dettaglio» = la frase intera, nel registro. «palla» = squadra che batte.
export function annunciaControfallo(p,titolo,dettaglio,breve=''){
  fischioControfallo(); segna(p,'falliAttacco');
  annuncia('fallo',titolo,{p,dettaglio,extra:{palla:other(p.team),breve}});
}
export function restituisciSuControfallo(autore,vittima=null,designato=null){
  const squadra=other(autore.team),origine=ball.state==='held'?ball.holder:null;
  const r={tipo:'controfallo',squadra,punto:{x:clamp(autore.x,-HL+.3,HL-.3),z:clamp(autore.z,-HW+.3,HW-.3)},
    origine,vittima,designato,fermi:[autore,vittima].filter(Boolean),fase:'raccogli',attesa:0,raccolta:false,
    lancia:(q,meta)=>{ startAct(q,'pass',.23,()=>{},[meta.x,meta.z]); return q.act; }};
  r.raccoglitore=scegliRaccoglitore(r,ball);
  r.battitore=scegliRicevente(r);
  if(!r.raccoglitore||r.raccoglitore===r.battitore)r.fase='recupera';
  // v2.33: la controfuga di chi ha preso palla comincia al fischio (bersagliDopoControfallo in ia.js), non alla ripresa
  for(const q of allPlayers)q.cut=null;
  squadra.apre=null;squadra.contro=Math.abs(goalX(squadra)-r.punto.x)>CONTROFALLO.ripartenza?{t0:game.time,fino:game.time+CONTRO.durata,schema:rnd()<.5?'base':'apertura2'}:null;
  fight.active=false;
  ball.afterShot=false;ball.daTiro=false;ball.inRete=false;ball.tiroLiberoPer=null;ball.parataDaRegistrare=null;
  if(origine){ origine.act=null; origine.charging=false; origine.chargeT=0; }
  ball.inUscita=ball.state==='flight'||Math.hypot(ball.vx,ball.vy,ball.vz)>.1;
  ball.state='dead';ball.holder=null;ball.kind=null;ball.target=null;
  deadBall(.9,()=>{
    const p=r.battitore;
    ball.raccordoPresa={x:ball.x,y:ball.y,z:ball.z,t:game.time};
    // Il passaggio al portiere è già la battuta: riceve a gioco aperto. Chi la batte da sé ha il tiro libero.
    const contro=squadra.contro;
    giveBall(p,true);p.freeThrow=!r.lanciatore;
    if(contro&&!manUp(squadra)){ Object.assign(contro,{t0:game.time,fino:game.time+CONTRO.durata}); squadra.contro=contro; if(squadra.apre)squadra.apre.possT=game.possT; if(squadra.defPlay===3)squadra.fugaFino=game.time+5; }
  },r.fermi,r);
  const trattenuti=[...new Set([...r.fermi,origine].filter(Boolean))];
  aggiornaGiocoFermo(0,false,trattenuti);
}
// Sfondamento (fallo in attacco, art. 8): chi ha la palla nuota dritto addosso a un difensore fermo o che arretra.
// Sfondamento: palla alla difesa, tiro libero dal punto del contatto.
export function sfondamento(c,d){
  chiudiAzione('falloAttacco'); registraFallo(c.team);
  annunciaControfallo(c,'Fallo in attacco','ha nuotato addosso al difensore','addosso al difensore');
  c.stunUntil=game.time+0.6; c.vx*=0.2; c.vz*=0.2;
  restituisciSuControfallo(c,d);
}
export function areaFoul(q){      // art. 8.2.8: attaccante nell'area di porta davanti alla linea della palla
  const def=other(q.team); chiudiAzione('falloAttacco');
  annunciaControfallo(q,'Fallo in attacco','era nei 2 metri prima della palla','dentro i 2 metri');
  restituisciSuControfallo(q,null,def.players[0]);
}
// v1.17 (spunto D di Ale): il menu tra i tempi e al time-out si apre solo a chi gioca davvero (non nelle partite del computer da solo)
export const menuTempiAttivo=()=>!!teams[0].human&&!game.autoplay;
export function timeout(t){       // art. 5: due time-out a squadra, solo in possesso di palla; si riparte da metà campo
  if(t.timeouts<=0||game.state!=='play'||game.penalty||game.possTeam!==t||!ball.holder||ball.holder.team!==t) return false;
  t.timeouts--; whistle(0.7); registraTimeout(t); game.cambiLiberi=true;      // nel time-out i cambi sono liberi
  annuncia('timeout','Time-out',{squadra:t,dettaglio:`${t.name} · ne resta${t.timeouts===1?'':'no'} ${t.timeouts}`});
  if(menuTempiAttivo()) game.menuTempi={tipo:'timeout',squadra:t};      // v1.17: anche nel time-out del computer (menu.js)
  ball.state='dead'; ball.holder=null; ball.vx=ball.vy=ball.vz=0;
  deadBall(2.6,()=>{
    for(const q of allPlayers){ q.stamina=Math.min(1,q.stamina+TIMEOUT.recupero); q.cut=null; }
    schieraTimeout(t);
  });
  return true;
}
// v0.83 (Ale): ripresa del time-out come nelle partite vere. L'arbitro dà la palla al portiere a metà campo (nella propria metà); i
// compagni sono già schierati ai posti d'attacco nella metà campo avversaria e i difensori sul loro uomo. Il portiere passa al compagno
// libero e torna in porta nuotando (gkTarget). Prima ripartiva il punto a metà campo con tutti nella propria metà, come a inizio tempo.
export function schieraTimeout(t){
  const d=other(t), gk=t.players[0], r=gk.excluded ? scegliBattitore(t,{x:0,z:0}) : gk;
  aggiornaGiocoFermo(0,true);
  for(const q of teams)resetDisposizioneTattica(q);
  for(const p of allPlayers)if(!p.excluded&&!p.uscendo){
    p.rientro=null;p.girata=null;p.cut=null;p.act=null;p.fx=p.team.dir;p.fz=0;
  }
  const portiereDifesa=d.players[0];
  if(!portiereDifesa.excluded){portiereDifesa.x=ownGoalX(d)+d.dir*.7;portiereDifesa.z=0;}
  r.x=-t.dir*0.4; r.z=0; r.vx=r.vz=0;
  Object.assign(ball,{x:r.x,z:r.z,y:BRV,inRete:false,raccordoPresa:null,raccordoVista:null});
  giveBall(r); r.freeThrow=true; t.contro=null;
  const schema=schemaSquadra(t), sup=manUp(t);
  for(const p of t.players){
    if(p===r||p.isGK||p.excluded||p.uscendo)continue;
    const posti=sup?postiUomoDi(t,p,schema.superiorita,game.time):schema.attacco;
    const [profondita,lato]=posti[(sup?p.i:postoAttacco(p))-1];
    p.x=goalX(t)-t.dir*profondita;p.z=lato*t.dir;p.fx=t.dir;p.fz=0;
  }
  // i difensori tra il loro uomo e la propria porta, a un metro da lui (markTarget qui leggerebbe un rientro: la palla è a metà campo)
  const ogx=ownGoalX(d);
  for(const p of d.players){
    if(p.isGK||p.excluded||p.uscendo) continue;
    const a=uomoDi(p); if(!a||a.excluded){ const tg=markTarget(p); p.x=tg.x; p.z=tg.z; continue; }
    const vx=ogx-a.x, vz=-a.z, l=Math.hypot(vx,vz)||1;
    p.x=a.x+vx/l; p.z=a.z+vz/l; p.fx=-vx/l; p.fz=-vz/l;
  }
  riallineaRiferimenti();
}
export function callPlay(i){
  if(!Number.isInteger(i)||i<0||i>3) return;
  const t=teams[0];
  // uomo in più (v0.44): 1-3 chiamano gli schemi scelti nella sezione «Uomo in più», 4 torna al 4-2 della strategia
  if(game.possTeam===t&&manUp(t)){
    const sc=chiamaUomo(t,i<3?i:-1);
    annuncia('avviso',`6c5: ${siglaUomo(sc)}`,{durata:1.6});
    return;
  }
  // v1.17 (spunto C di Ale): attacco e difesa si scelgono solo nella scheda Tattica; in difesa il primo tasto prende la difesa di
  // emergenza quando il tasto compare. v1.28: in parità i primi tre tasti chiamano le tre chiamate mostrate in quel possesso (a
  // rotazione, chiamate-attacco.js chiamateInRotazione), il quarto il blocco; prima erano fissi su A, B, C e P.
  if(game.possTeam===t){
    const opzione=i===3?CHIAMATE.P:offertaChiamate(t)[i];
    if(opzione&&!opzione.disabilitata&&chiamaAttacco(t,opzione.id))
      annuncia('avviso',`${opzione.nome}: ${avvisoChiamata(opzione.id)}`,{durata:1.4,registro:false});
  } else if(i===0) attivaEmergenza(t);
}
export function goalScored(t){
  ball.parataDaRegistrare=null;
  if(serieAttiva()){ concludiRigoreFinale(true,'gol'); return; }
  t.score++; whistle(0.6); rumble(350,1);
  const motivoLiberatoria=registraGol(t,ball); game.cambiLiberi=true;      // dopo un gol i cambi sono liberi
  if(ball.shooter&&ball.shooter.team===t&&ball.shooter.scheda) ball.shooter.scheda.gol=(ball.shooter.scheda.gol||0)+1;      // gol del giocatore (panchina)
  // parziale: tre gol subiti di fila fanno chiamare il time-out all'allenatore del computer
  { const sub=other(t); t.parzialeSubito=0; sub.parzialeSubito=(sub.parzialeSubito||0)+1; if(sub.parzialeSubito>=3) sub.vuoleTimeout=true; }
  // Anche l'ultimo passo, con il portiere sulla linea, può contenere l'attraversamento.
  if(ball.inRete&&ball.tracciaSottoBraccio)confermaSottoBraccio(ball);
  const replayGol=datiGolReplay(t,motivoLiberatoria);
  annuncia('gol','Gol',{p:ball.shooter,squadra:t,dettaglio:dettaglioGolTecnico(ball,t),extra:{contestoGol:replayGol.contestoGol,emozioneGol:replayGol.emozioneGol,motivoLiberatoria,...(game.sfida&&{esito:esitoGolSfida(game.sfida,other(t).players[0],t.idx)})}});
  ball.state='dead';      // la palla prosegue fino in fondo alla rete (fisica.js)
  const conceding=other(t);
  deadBall(2.6,()=>{
    placeHalves();
    for(const p of allPlayers) if(p.excluded) reenter(p);        // art. 9.3b
    const r=conceding.players[6]; r.x=-conceding.dir*0.4; r.z=0;
    giveBall(r); game.possTeam=conceding; game.shot=SHOT_CLOCK;
    annuncia('ripresa','Ripresa dal centro',{squadra:conceding,registro:false});
    deadBall(1.2,null);
  });
  segnalaGolReplay(replayGol,game.after); boatoGol(golDaFinale(game,t,conceding)?1.3:1);
}
export function goalThrow(defTeam,text){
  confermaParata();
  if(serieAttiva()){ concludiRigoreFinale(false,'fuori'); return; }
  whistle(0.25); annuncia('ripresa',text||'Rimessa dal portiere',{squadra:defTeam});
  fermaOVola(); if(!ball.inUscita){ ball.y=BRV; ball.x=clamp(ball.x,-HL-0.5,HL+0.5); }
  deadBall(ball.inUscita?1.4:1.0,()=>{ giveBall(defTeam.players[0]); });
}
export function exclude(d,c,motivo,origine){      // c e motivo: solo per la notifica; origine: «centro» (lotta), «fuga» (fallo tattico), altro
  chiudiAzione(d.team===game.possTeam?'falloAttacco':'espulsione');
  whistle(0.5); d.pf++; rumble(220,0.8); registraEspulsione(d,origine,motivo);
  if(c&&c.team!==d.team&&motivo!=='espulsioni simultanee') segna(c,'conquistate');
  // tre espulsioni subite in due minuti: time-out per ridare calma e attenzione in marcatura
  { const T=d.team; T.espulsioniT=(T.espulsioniT||[]).filter(x=>game.time-x<120); T.espulsioniT.push(game.time); if(T.espulsioniT.length>=3){ T.vuoleTimeout=true; T.espulsioniT=[]; } }
  // l'espulso non sparisce: nuota fino al pozzetto (angolo lontano dalla giuria, vicino alla propria porta) mentre si gioca;
  // rientra solo da lì (pozzetto.js)
  d.excluded=true; d.exclUntil=game.time+EXCL_TIME; d.charging=false; d.cut=null; d.act=null; d.alPozzetto=false; d.puoRientrare=false; d.valutatoPozzetto=false;
  // v1.13 (Ale, spunto F: «un giocatore che ha subito fallo da espulsione può tirare in porta anche dentro i due metri e fare gol. Per
  // me dovrebbe passarla a un compagno»): dopo l'espulsione chi ha la palla batte un tiro libero, come dopo il fallo semplice (foul):
  // il gesto in corso si ferma e dentro i 6 m deve passare (tiroLiberoVietato), per Ale e per il computer. Prima exclude() non lo
  // segnava: il tiro in carica partiva e dentro i 6 m si poteva tirare direttamente.
  { const h=ball.state==='held'?ball.holder:null;
    if(h&&h.team!==d.team&&!game.penalty){ h.act=null; h.charging=false; h.chargeT=0; h.freeThrow=true; h.autobattuta=null; h.decideT=Math.max(h.decideT||0,0.25); h.pressatoUntil=0; h.pressatoDa=null; }
    // con la palla in volo in un passaggio della squadra che subisce il fallo, il tiro libero lo batte chi la riceve (giveBall)
    else if(!h&&!game.penalty&&ball.state==='flight'&&ball.kind==='pass'&&ball.shooter&&ball.shooter.team!==d.team) ball.tiroLiberoPer=ball.shooter.team; }
  { const inCampo=t=>t.players.filter(q=>!q.excluded&&!q.isGK).length, a=inCampo(other(d.team)), b=inCampo(d.team);
    annuncia('espulsione','Espulsione',{p:d,extra:{origine,simultanea:motivo==='espulsioni simultanee',
      aiDueMetri:origine==='centro' && !!c && c.team!==d.team && Math.abs(goalX(c.team)-c.x)<=2 && Math.abs(c.z)<=2.5},dettaglio:[c?`fallo su ${c.team.short} #${c.num}`:motivo||'', a>b?`${other(d.team).short} in superiorità ${a} c ${b}`:'',
      d.pf>=3?'3° fallo grave: definitiva':`${EXCL_TIME}"`].filter(Boolean).join(' · ')}); }
  game.shot=Math.max(game.shot,SHOT_RESET);                           // art. 8.12c
  if(d.team.doubleP===d) d.team.doubleP=null;
  if(ctrl===d) autoSwitch(ball.holder||ball);
}
export function foul(d,c){     // fallo semplice: il gioco si ferma e l'attacco batte il tiro libero (artt. 8, 11)
  // REGOLA DEL VANTAGGIO (WP 7.3): niente fischio se il fallo semplice toglierebbe il vantaggio a chi attacca in controfuga
  if(c.team===game.possTeam&&ball.holder===c&&azioneAperta()?.tipo==='controfuga'&&Math.abs(goalX(c.team)-c.x)<12&&difensoriDavanti(c)<=1){
    d.stunUntil=game.time+0.6; c.vx*=0.85; c.vz*=0.85; annuncia('avviso','Vantaggio',{durata:0.9}); return;
  }
  c.falloDa=d; c.falloT=game.time;      // chi ha fatto fallo deve allontanarsi di 1 m prima di alzare il braccio (interferenza, regole 2026 parte sesta 10.1.1.3)
  whistle(0.22); rumble(120,0.5); registraFallo(d.team);
  preparaAllontanamento(d,c);
  c.act=null; c.charging=false; c.chargeT=0; c.freeThrow=true; c.autobattuta=null;c.decideT=0.25;
  c.giroPresa=null;      // v2.03: il fischio chiude anche il giro con la palla (il tempo è fermo nel fischio: alla ripresa chi batte aspettava ancora la fine del giro)
  // v1.13: la pressione del contrasto (CONTRASTO.pressione) finisce con il fischio. Il tempo è fermo nel fischio e chi batteva restava
  // «pressato» alla ripresa: niente tiro (startAct lo rifiuta), quindi niente alza e tira (sonda: 2 tiri su 90 riprese con la linea libera)
  c.pressatoUntil=0; c.pressatoDa=null;
  for(const q of d.team.players)if(q.colpi?.length)q.colpi.length=0; // il fischio chiude anche i contrasti dei compagni
  annuncia('fallo','Fallo',{p:d,extra:{battitoreUid:c.uid},dettaglio:`tiro libero ${c.team.short}`});
  // v1.06: nel fischio si ferma solo chi ha subito il fallo; chi l'ha fatto si allontana (targetDopoFallo). Prima si fermavano tutti e
  // due (v0.94) e l'autore non poteva liberare chi batteva: 8,3 espulsioni per interferenza a squadra a partita nella v0.98 (0 nella v0.92).
  deadBall(0.8,null,[c]);
  aggiornaGiocoFermo(0,false,[d]);   // al fischio anche l'autore si arresta (slancio, contrasto e gesto finiscono), poi nuota via
}
// Contrasto. L'obiettivo del difensore è RUBARE PALLA SENZA FARE FALLO: il fallo è la conseguenza di un contrasto sbagliato.
// Da dove si arriva: davanti o di lato si può mettere la mano sulla palla; da dietro si finisce addosso all'attaccante.
export function latoContrasto(d,c){
  const dx=d.x-c.x, dz=d.z-c.z, l=Math.hypot(dx,dz)||1, cs=(dx*c.fx+dz*c.fz)/l;
  return cs>0.35 ? 'davanti' : cs>-0.45 ? 'lato' : 'dietro';
}
// Com'è tenuta la palla: in palleggio davanti alla testa (nuotando) o appoggiata sull'acqua è esposta; alzata in mano per
// tirare o passare non si può prendere senza toccare il braccio.
export function pallaEsposta(c){
  if(c.charging||(c.act&&!c.act.done)) return 'alzata';
  return (c.oriz||0)>0.5 ? 'palleggio' : 'appoggiata';
}
// l'attaccante avrebbe probabilmente segnato? (dentro i 6 metri, rivolto alla porta, senza altri difensori davanti)
function probabileGol(d,c){
  return leggiRigore(d,c,{porta:ownGoalX(d.team),palla:ball,difendenti:d.team.players}).possibile;
}
// o.voluto = CONTRASTO tenuto premuto: fallo semplice cercato apposta per fermare l'azione (scelta tattica normale)
// Esiti: 'rubata', 'niente' (l'attaccante la protegge), 'fallo', 'espulsione', 'rigore'; false se il contrasto non parte.
// CONTRASTO A TRE LIVELLI (richiesta di Ale, stile NBA 2K), uguale per il giocatore e per il computer:
//  1-2 pressioni = DISTURBO: il difensore finge di entrare; l'attaccante sotto pressione non può tirare per circa un secondo e si
//      gira a proteggere la palla (di spalle al difensore); resta una piccola probabilità di rubarla (contrasto pulito);
//  3 pressioni in 1,5 s = il difensore INSISTE. v2.58 (Ale 29/12): si butta sulla palla (SALTO_PALLA in taratura.js) e l'esito arriva quando ci arriva la mano:
//      se è messo bene la ruba, altrimenti è fallo (con il rischio di espulsione o rigore del fallo voluto). Prima era fallo subito, quasi sempre.
// v1.77 (respiro): la pressione resta continua se fra un contrasto e il successivo passa al massimo «respiro» s dalla fine dell'effetto. Chi
// contrastava ogni 1,2 s lasciava un decimo di vuoto e il conto ripartiva sempre: un'ala chiusa teneva palla fino a 6,5 s senza prendersi
// il fallo (SBLOCCO.fallo).
const PORTATA=d=>d===ctrl?1.35:1.15;      // a che distanza si arriva a contrastare (m)
export const CONTRASTO={ finestra:1.5, fallo:3, pressione:1.1, respiro:0.25 };
export function contrasto(d,c){
  if(d.excluded||game.time<d.stunUntil||d.saltoPalla) return false;
  d.colpi=(d.colpi||[]).filter(t=>game.time-t<CONTRASTO.finestra); d.colpi.push(game.time);
  d.fintaC=game.time+0.35;                                     // la mano parte verso la palla (solo disegno)
  if(d.colpi.length>=CONTRASTO.fallo){
    d.colpi=[]; if(dist(d,c)>PORTATA(d)) return false;
    d.saltoPalla={a:c,fino:game.time+SALTO_PALLA.arriva,bene:messoBene(d,c)};
    d.fintaC=d.saltoPalla.fino; c.pressatoUntil=Math.max(c.pressatoUntil||0,d.saltoPalla.fino); c.pressatoDa=d;
    return 'salto';
  }
  if(c.pressatoDa!==d||!(c.pressatoUntil+CONTRASTO.respiro>game.time)) c.pressatoDal=game.time;      // v1.20: inizio della pressione continua (SBLOCCO.fallo in ia.js)
  c.pressatoUntil=game.time+CONTRASTO.pressione; c.pressatoDa=d;
  return provaFianco(d,c)??tackle(d,c,{soloRuba:true});      // v1.76: chi nuota a fianco cerca la palla con il braccio teso
}
// MESSO BENE (v2.58): la mano arriva alla palla dov'è davvero, cioè dove si vede. Chi è fermo e ha un avversario addosso la tiene indietro dalla parte della sua mano: ci si arriva
// da quel lato, non da davanti (in mezzo c'è il corpo). Chi nuota ce l'ha davanti alla testa: ci si arriva da davanti; nuotandogli a fianco, quando il suo braccio vicino è indietro
// (v1.76). Mai da dietro, né sulla palla alzata.
export function messoBene(d,c){
  const lato=latoContrasto(d,c), palla=pallaEsposta(c); if(lato==='dietro'||palla==='alzata'||scivoloDietro(c)) return false;
  const f=affiancato(d,c); if(f) return pallaScoperta(c,f);
  const S=SALTO_PALLA, m=c.mano==='S'?-1:1, [a,l]=palla==='palleggio'?[S.nuota,0]:[-S.dietro,S.fianco*m], dx=d.x-c.x, dz=d.z-c.z;
  return Math.hypot(dx*c.fx+dz*c.fz-a,-dx*c.fz+dz*c.fx-l)<S.mano;
}
// Dopo due tocchi, adesso, il terzo ruberebbe la palla: bordo oro su CONTRASTA e anello sulla palla, come nuotando a fianco (v1.76).
export const momentoSalto=(d,c)=>!!c&&!c.isGK&&c.team!==d.team&&game.state==='play'&&!game.penalty&&!c.freeThrow&&!d.saltoPalla&&!(game.time<d.stunUntil)&&dist(d,c)<=1.35&&
  (d.colpi||[]).filter(t=>game.time-t<CONTRASTO.finestra-.1).length===CONTRASTO.fallo-1&&messoBene(d,c);
// La mano arriva sulla palla: rubata, fallo, oppure a vuoto se l'avversario intanto l'ha data via o è scappato.
export function chiudiSalto(d){
  const s=d.saltoPalla; if(!s||game.time<s.fino) return null;
  d.saltoPalla=null; const c=s.a;
  if(ball.holder===d||d.excluded) return null;
  if(ball.holder!==c||c.freeThrow||game.penalty||dist(d,c)>SALTO_PALLA.oltre){ d.stunUntil=Math.max(d.stunUntil||0,game.time+SALTO_PALLA.vuoto); return 'vuoto'; }
  // chi era messo bene quando ha toccato la terza volta (tasto oro) lo resta, anche se in questo quarto di secondo l'altro comincia a passarla
  d.tackleCD=0; return tackle(d,c,{fallo:true,salto:true,bene:s.bene||messoBene(d,c)});
}
// Da dove nascono le espulsioni (indicazione di Ale, 13/11/2026): circa il 70% dalla lotta tra centroboa e marcatore, il resto da
// falli tattici o interventi irruenti (moltiplicatori ESPULSIONI in taratura.js, tarati sui Mondiali 2025).
// Regole d'arbitraggio aggiunte nella v0.45 (manuale arbitri FINA 2019-21): fallo su chi palleggia e interferenza sul tiro libero
// (ARBITRI in taratura.js).
// FALLO TATTICO (v1.74, World Aquatics 2026 art. 10.1.5): un fallo fatto solo per fermare un'azione d'attacco è espulsione. Vale nella
// ripartenza, quando davanti a chi porta palla resta al massimo un difensore; lo stesso metro per il computer e per chi gioca.
const FALLO_TATTICO={ dietro:0.8, lato:0.5, davanti:0.2 };
export const contropiedeAperto=c=>game.time-(game.possT||0)<11&&difensoriDavanti(c)<=1&&Math.abs(goalX(c.team)-c.x)>6.5;
export function tackle(d,c,o){
  o=o||{};
  if(d.tackleCD>0||d.excluded||game.time<d.stunUntil) return false;
  const press=d.team.defPlay===2;
  d.tackleCD = d===ctrl ? 0.45 : 0.9+rnd()*0.8;
  if(dist(d,c)>(o.salto?SALTO_PALLA.oltre:PORTATA(d))) return false;
  const lato=latoContrasto(d,c), palla=pallaEsposta(c), gol=probabileGol(d,c);
  // Disciplina: chi ne ha poca sbaglia più spesso il contrasto e commette più falli gravi
  const fDis=1.5-(pesata(d.s.dis)-40)/59, sev=fDis*ARBITRO;
  const tattico=o.origine==='fuga'||!!o.fallo&&o.origine!=='centro'&&contropiedeAperto(c);
  const grave=()=>{ if(gol&&rnd()<(lato==='dietro'?RIGORI.dietro:RIGORI.altri)){ penalty(d,c); return 'rigore'; }
    if(tattico){ if(rnd()<FALLO_TATTICO[lato]*sev){ exclude(d,c,undefined,'fuga'); return 'espulsione'; } return null; }
    // chi palleggia NON tiene la palla (WP 22.8, manuale arbitri FINA): chi lo ferma con un fallo viene espulso, soprattutto in controfuga
    if(palla==='palleggio'&&rnd()<ARBITRI.palleggio*sev){ exclude(d,c,'fallo su chi palleggia',azioneAperta()?.tipo==='controfuga'?'fuga':o.origine); return 'espulsione'; }
    if(rnd()<(lato==='dietro'?0.55:lato==='lato'?0.24:0.12)*(palla==='alzata'?1.3:1)*(press?1:0.85)*sev*ESPULSIONI.contrasto){ exclude(d,c,undefined,o.origine); return 'espulsione'; }
    return null; };
  if(o.voluto){
    // fallo voluto: ferma il gioco; da dietro o su chi è in posizione di tiro si rischia l'espulsione (o il rigore)
    const inTiro=Math.abs(ownGoalX(d.team)-c.x)<7.5&&palla==='alzata';
    if(gol&&rnd()<RIGORI.voluto){ penalty(d,c); return 'rigore'; }
    if(rnd()<(tattico?FALLO_TATTICO[lato]:(lato==='dietro'?0.42:inTiro?0.36:0.07))*sev){ exclude(d,c,undefined,o.origine); return 'espulsione'; }      // in controfuga il fallo per fermare l'azione è quasi sempre espulsione (FALLO_TATTICO)
    foul(d,c); return 'fallo';
  }
  // Difesa del difensore contro la capacità dell'attaccante di proteggere palla (Forza e Passaggio)
  const diff=(pesata(d.s.dif)-pesata((c.s.frz+c.s.pas)/2))/59*(d.team.human?1:DIFF());
  // Chi protegge la palla (corpo in mezzo: difensore alle spalle, o palla tenuta lontana) non si deruba quasi mai.
  // Si ruba soprattutto il palleggio preso di lato in controfuga e la palla tenuta troppo a lungo sotto pressione.
  const aLungo=clamp((ball.holdTime-3)/3,0,1);
  // v2.11 (scivola-indietro.js): chi scivola all'indietro tiene la palla a braccio teso dalla parte lontana, con il corpo e il braccio libero in mezzo:
  // rubargliela è difficile come a chi ha il difensore alle spalle (INDIETRO.ruba). Falli ed espulsioni restano quelli di chi contrasta da davanti
  const lontana=scivoloDietro(c)?INDIETRO.ruba:1;
  const pRuba=clamp(0.021*(lato==='davanti'?1:lato==='lato'?1.1:0.12)*(palla==='palleggio'?(lato==='lato'?2.4:1.5):palla==='appoggiata'?0.8+1.6*aLungo:0.2)
    *clamp(1+1.4*diff,0.45,1.8)*(press?1.2:1)*(o.stealMul||1)*lontana,0.004,0.4);
  const pFallo=clamp(0.27*(lato==='dietro'?1.9:lato==='lato'?1:0.75)*(palla==='alzata'?1.6:1)*(0.6+0.4*fDis)*(press?1.2:1),0.05,0.7);
  const r=rnd(), ruba=o.bene?clamp((d===ctrl?SALTO_PALLA.ruba:SALTO_PALLA.computer)*clamp(1+SALTO_PALLA.bravura*diff,.45,1.4),.08,.95):pRuba;
  if(r<ruba){
    const P=o.salto&&(c.ballVistaW||c.ballW);      // la palla disegnata arriva nella mano da dov'era (solo disegno, RACCORDO_PRESA)
    registraPallaRubata(d,c); giveBall(d); if(P&&ball.holder===d) ball.raccordoPresa={x:P[0],y:P[1],z:P[2],t:game.time};
    annuncia('possesso','Palla rubata!',{p:d}); return 'rubata'; }
  if(o.soloRuba) return 'disturbo';      // disturbo: niente fallo, solo pressione
  if(o.fallo||r<pRuba+pFallo){ const g=grave(); if(g) return g; foul(d,c); return 'fallo'; }      // fallo: insistendo (contrasto) è sicuro
  // niente: l'attaccante copre la palla con il corpo e il difensore resta un attimo fuori tempo
  d.stunUntil=game.time+0.25;
  if(d===ctrl) annuncia('avviso','Palla protetta',{durata:0.8});
  return null;
}
// finta di tiro: i difensori vicini possono abboccare (e restare fuori tempo) oppure andare addosso al tiratore
export function doFake(p,{continua=false}={}){
  const t=p.team, ot=other(t), dG=Math.hypot(goalX(t)-p.x,p.z), lato=p.fintaLatoGesto||0;
  // la finta riesce se il tiratore resta alto e stabile sulle gambe
  const q=(0.7+0.3*p.st.sht)*(0.65+0.6*elevazione(p))*Math.pow(0.5,p.fakeCount||0)*(dG<9?1:0.4);
  p.fakeCount=(p.fakeCount||0)+1;
  let bit=0;
  for(const d of ot.players){
    if(d.excluded||d.isGK||d===ctrl) continue;
    const dd=dist(d,p); if(dd>2.4) continue;
    const pb=clamp(0.6*q-(dd<1.0?0.25:0)-0.15*d.st.def*(d.team.human?1:DIFF())+(d.team.defPlay===1?0.1:0),0.05,0.8);
    if(rnd()<pb){
      // finta di lato: chi abbocca non resta fermo, sposta il braccio verso quel palo (v0.59); finta dritta: resta fermo come prima
      if(lato){ d.biteUntil=game.time+0.7; d.fintaLato={lato,fino:game.time+FINTA_LATO.durata}; }
      else { d.stunUntil=game.time+0.9; d.biteUntil=game.time+0.7; }
      bit++; }
    else if(dd<1.5){ d.tackleCD=0; if(tackle(d,p,{stealMul:1.8})) return; }
  }
  const gk=ot.players[0];
  // v1.11 (FINTA_DIETRO, Ale: «quasi bloccando la palla prima del tiro per far "saltare il portiere"»): la finta con la palla dietro la
  // testa fa abboccare il portiere più spesso; chi abbocca salta (gk.saltoFinta, solo disegno) e per meno tempo para molto meno
  const dietro=!!fintaDi(p).salto;
  if(dG<9 && !gk.excluded && rnd()<0.45*q*(dietro?FINTA_DIETRO.portiere:1)){
    gk.fakedUntil=game.time+(dietro?FINTA_DIETRO.durata:1.1); gk.fintaParata=dietro?FINTA_DIETRO.parata:0.25; gk.abboccaT=game.time; if(dietro) gk.saltoFinta=game.time;
    if(lato) gk.fintaLato={lato,fino:game.time+FINTA_LATO.durata}; bit++; }
  if(bit) p.fakeUntil=game.time+1.3;
  p.ultimaFintaStile=p.act?.stileFinta;
  p.ultimaFintaT=game.time;      // per la firma (finte.js): il seguito tipico entro poco spiazza di più
  if(bit||!continua){ const f=fintaDi(p); annuncia('avviso',bit?`Finta ${f.nome}${lato?' di lato':''} riuscita!`:`Finta ${f.nome}`,{durata:0.8}); }
}

// INTERFERENZA sul tiro libero (WP 20.2 e 22.5, v0.45): chi ha commesso il fallo deve allontanarsi di circa 1 m prima di alzare il
// braccio; se resta addosso a chi batte il tiro libero viene espulso. Chiamata quando chi ha subito il fallo rimette in gioco.
export function controllaInterferenza(c){
  const auto=autoBattutaValida(c);
  if(auto)c.autobattuta.verificata=true;
  const d=c.falloDa; if(!d||!c.freeThrow&&!auto||game.time-(c.falloT||0)>4||d.excluded) return false;
  c.falloDa=null;
  const a=d.allontanaFallo,dx=d.x-c.x,dz=d.z-c.z,L=Math.hypot(dx,dz)||1;
  const disturba=!!(d.charging||d.act||d.J?.alzato||d.lunge>game.time||(d.colpi||[]).some(t=>t>(a?.t0??c.falloT??0)));
  // v1.06: chi sta davvero arretrando non interferisce, anche dopo il fischio (prima solo entro 0,6 s dal fallo, cioè mai: il fischio
  // dura 0,8 s). Nessuna immunità a muro, contrasto, slancio o gesto; il difensore comandato da Ale non ha l'immunità (v0.94), conta
  // solo se ostacola davvero (sotto).
  const siAllontana=a?.vittima===c&&a.possT===game.possT&&d!==ctrl&&!disturba&&L>a.distanza+.02&&((d.vx||0)*dx+(d.vz||0)*dz)/L>.03;
  if(siAllontana)return false;
  // v1.06 (regole World Aquatics 2026, parte sesta, 10.1.1 e 12.7.2.1: interferire con il tiro libero; non è fallo allontanarsi senza
  // ritardo e senza alzare il braccio): espulsione solo se entro 1 m ostacola davvero la battuta: davanti a chi batte nella direzione
  // del gioco (passaggio, tiro o nuotata con la palla), a contatto, con il braccio alzato, un contrasto o uno slancio. Prima bastava
  // essere entro 1 m, anche dietro o di fianco. Dietro, fermo e con il braccio giù l'arbitro lascia giocare (proposta della v0.99
  // accettata da Ale): la regola scritta chiede comunque di allontanarsi di 1 m.
  if(L>=1.0) return false;
  const gx=goalX(c.team), mira=c.act?.aim, v=Math.hypot(c.vx||0,c.vz||0);
  const fx=mira?mira[0]-c.x:v>.3?c.vx:gx-c.x, fz=mira?mira[1]-c.z:v>.3?c.vz:-c.z, fl=Math.hypot(fx,fz)||1;
  const davanti=(dx*fx+dz*fz)/(L*fl)>INTERFERENZA.davanti, addosso=L<INTERFERENZA.contatto;
  if(!(davanti||addosso||disturba)) return false;
  if(rnd()<ARBITRI.interferenza*ARBITRO){ exclude(d,c,'interferenza sul tiro libero','altro'); return true; }
  return false;
}

// fallo in attacco di un giocatore senza palla (blocco irregolare, spinta del centroboa lontano dalla palla): palla alla difesa,
// tiro libero al punto del fallo o dietro la sua linea.
export function falloSenzaPalla(a,d,dettaglio){
  chiudiAzione('falloAttacco'); registraFallo(a.team);
  annunciaControfallo(a,'Fallo in attacco',dettaglio,'blocco irregolare');
  restituisciSuControfallo(a,d);
}
