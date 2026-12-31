// ================= FISICA GIOCATORI =================
import { manUp, rif01, setteControSei } from './ia.js';
import { registraIntercetto, segna } from './statistiche.js';
import { ALZATA, ARBITRO, BRV, DIFF, DIFF_GK, GH, GW, HL, HW, LARGHEZZA_POZZETTO, clamp, dist, rnd } from './costanti.js';
import { annuncia } from './cronaca.js';
import { presaPalla, urtoAcqua, urtoLegno, urtoPortiere } from './audio.js';
import { P as VASCA } from './fisica-palla/parametri.js';
import { QUOTA_GALLEGGIA, RAGGIO, passoPalla } from './palla.js';
import { contattoPortiere } from './contatto-portiere.js';
import { avanzaTentativoPortiere, bracciaAbboccate, concludiTentativoPortiere, creaAttesaPortiere, creaTentativoPortiere, stimaArrivoPortiere } from './parata-portiere.js';
import { osservaPallaPortiere } from './lettura-portiere.js';
import { presaConDueMani, probabilitaPresa, probabilitaTentativo, tempoReazione } from './decisione-parata.js';
import { pianoPalombella, probabilitaPalombella } from './palombella-portiere.js';
import { velocitaDeviata } from './deviazione-tiro.js';
import { blockR } from './ia.js';
import { anticipoBattuto, autoBatti, controllaAutoBattuta, cornerThrow, giveBall, goalScored, goalThrow, sfondamento, sideOut } from './regole.js';
import { active, allPlayers, ball, fight, game, goalX, other, ownGoalX, teams, ctrl } from './stato.js';
import { diSchiena, preparaPrimaIntenzione, shotKind } from './tiri.js';
import { fronteGirata } from './girata-tiro.js';
import { fuoriPerCambio, zonaCambi } from './corsia-cambi.js';
import { FIRMA, FINTA_LATO, fintaLatoAttiva } from './finte.js';
import { difensoreCentro, leggiCentro, passoGirata } from './centroboa.js';
import { centroAttacco } from './entrate.js';
import { nonLaRiprende } from './palla-a-fianco.js';
import { sullAcqua } from './passaggio-acqua.js';
import { aggiornaGiro, giroDopo, giroInVolo } from './giro-ricezione.js';
import { fronteScivolo, passoScivolo, scivoloDietro } from './scivola-indietro.js';
import { fronteSulDorso, frontePassaggio, passoScarto, scartoInCorso, suDorso } from './gesti-acqua.js';
import { fronteFianco, scivoloDi, suFianco } from './scivolo-fianco.js';
import { AGGIRA, DUE_MANI, ACQUA, GIRO_RICEZIONE, USCITA_COMANDO, UOMO_MOVIMENTO, CON_PALLA, DISTANZA_CORPI, RECUPERO_LEVETTA, DOPO_TIRO, DORSO, FIANCO, MEZZA_ROTAZIONE, ROVESCIATO, GIRO_TIRO, INTERCETTO, LOTTA_FORZA, PASSO_CONTATTO, PARATA_PORTIERE, PARATA_SUP, POSIZIONE_BOA, PRESA, RIGORE_ARCADE as RA, PALLA_APPENA_PRESA, SCATTO, SCIVOLO_FIANCO, SPRINT_CONSUMO, STANCO, pesata } from './taratura.js';      // numeri del bilanciamento
export { CON_PALLA, GIRO_TIRO, INTERCETTO, PARATA_SUP, PRESA, SPRINT_CONSUMO, STANCO };
// v0.81: il centroboa che tiene la palla vicino alla porta con il marcatore dietro o al fianco resta di spalle alla porta
function centroDiSpalle(p){
  if(p.girata?.mezza||p.mezzaFino>game.time&&p.turnedUntil>game.time||p!==centroAttacco(p.team)||game.penalty===p||Math.hypot(goalX(p.team)-p.x,p.z)>=4.5||other(p.team).players.some(q=>q.excluded)) return false;
  const l=leggiCentro(p,difensoreCentro(p),p); return l.spalle||l.addosso;
}
// Senza palla si guarda la palla. v1.73, manuale FIN (Mistrangelo): il centroboa ai 2 metri aspetta di spalle alla porta, anche con la
// palla all'ala; si gira verso la palla solo quando arriva a lui.
function frontePalla(p){
  const x=ball.x-p.x,z=ball.z-p.z,gx=goalX(p.team)-p.x;
  if(game.possTeam!==p.team||p.isGK||p!==centroAttacco(p.team)||p.cut||ball.state==='flight'&&ball.target===p||Math.hypot(gx,p.z)>5||manUp(p.team))return [x,z];
  const l=Math.hypot(x,z)||1,g=Math.hypot(gx,p.z)||1,k=POSIZIONE_BOA.spalle;
  return [x/l*(1-k)-gx/g*k,z/l*(1-k)+p.z/g*k];
}
export function movePlayer(p,dx,dz,sprint,dt){
  if(p.assente) return;      // v1.76: nelle sfide chi non serve non è in acqua (sfide.js)
  if(Math.hypot(dx,dz)>.2&&p.freeThrow&&ball.holder===p&&!p.act&&!p.charging&&!(game.time<game.sfida?.mira))autoBatti(p);      // v1.72: in Alza e tira la levetta tenuta al fischio è la mira
  controllaAutoBattuta(p);
  // La girata usa lo stesso movimento e gli stessi collisori del nuoto ordinario.
  const giroTarget=passoGirata(p);
  if(giroTarget){ const gx=giroTarget.x-p.x,gz=giroTarget.z-p.z,l=Math.hypot(gx,gz)||1;dx=gx/l;dz=gz/l;sprint=false; }
  // v2.77: colonnello e schizzo si fanno nuotando distesi. Finché la palla non è partita la levetta all'indietro frena soltanto; dopo, il corpo si
  // rialza per girarsi e fino a metà alzata frena ancora: da distesi non si va con i piedi avanti (prima il corpo si rialzava a metà gesto)
  const tiroDisteso=!!p.act&&(p.act.kind==='colonnello'||p.act.kind==='schizzo'), tiroIndietro=tiroDisteso&&dx*p.fx+dz*p.fz<0;
  if(tiroIndietro&&(!p.act.done||(p.oriz||0)>.5)) dx=dz=0;
  // v1.77 (DOPO_TIRO): chi ha appena tirato finisce il gesto verso la porta, senza girarsi e senza ripartire subito a nuoto
  let dopoTiro=p.dopoTiro;
  if(dopoTiro){ dopoTiro.t+=dt; if(dopoTiro.t>DOPO_TIRO.tiene+DOPO_TIRO.raccordo||Math.abs(game.time-dopoTiro.ora)>2||ball.holder===p||p.act&&p.act!==dopoTiro.atto||p.excluded||p.cinqueCambio) dopoTiro=p.dopoTiro=null; }
  const chiudeTiro=!!dopoTiro&&dopoTiro.t<DOPO_TIRO.tiene;
  // v1.84 (gesti-acqua.js): dribbling e sforbiciata danno una spinta; chi nuota sul dorso guarda la palla; il passaggio rovesciato non gira il corpo
  const spintaScarto=passoScarto(p), scarto=scartoInCorso(p), dorso=suDorso(p), fianco=suFianco(p), rovescio=!!(p.act&&!p.act.done&&p.act.rovesciato);      // v2.13 fianco: scivola disteso di fianco (scivolo-fianco.js)
  const spintaScivolo=passoScivolo(p), scivolo=scivoloDietro(p);      // v2.11: scivolamento all'indietro con la palla protetta
  if(scarto) sprint=true;
  if(chiudeTiro) sprint=false;
  const mag=Math.hypot(dx,dz), moving=mag>0.05, swimming=mag>0.5&&!chiudeTiro;
  const hold=ball.holder===p, sp=Math.hypot(p.vx,p.vz);
  // Velocità: tra 60 e 90 di Velocità ci sono circa il 19% di differenza
  let base=1.45*1.08*(0.82+(p.s.vel-40)/59*0.36);    // andatura normale ~1.6 m/s
  const canSprint=sprint&&p.stamina>0.05&&swimming;
  if(canSprint) base*=SCATTO;                        // sprint ~2.4 m/s da fresco
  p.sprinting=canSprint;
  // v0.54 (Ale: «il giocatore con la palla che nuota è quasi fermo»): la stanchezza toglie al massimo il 18%
  // (prima il 40%, e i compagni del computer arrivavano spesso a stamina zero già nel primo minuto);
  // con la palla davanti alla testa si nuota al 93% (prima 85%).
  base*=STANCO+(1-STANCO)*p.stamina;
  if(hold) base*=CON_PALLA;
  // v1.19 (LOTTA_FORZA): nel duello al centro il più forte frena l'altro: il marcatore aggira più piano un centroboa forte, il
  // centroboa (anche nella girata) si sposta più piano contro un marcatore forte
  if(fight.active&&fight.forza){ if(p===fight.def) base*=1-LOTTA_FORZA.aggira*Math.max(0,fight.forza); else if(p===fight.boa) base*=1-LOTTA_FORZA.aggira*Math.max(0,-fight.forza); }
  if(p.charging||(p.act&&!p.act.done&&p.act.kind!=='colonnello'&&p.act.kind!=='schizzo')) base*=rovescio?ROVESCIATO.nuota:0.35;
  // Corpo verticale ↔ orizzontale: il passaggio è rapido e frequentissimo (ci si alza per ricevere, passare, tirare, guardare,
  // e si riparte subito): circa un quarto di secondo per alzarsi, un decimo in più per distendersi.
  // Il rilascio della levetta frena con una breve remata: resta una piccola inerzia, senza pattinare oltre il punto scelto.
  const lunging=p.lunge>game.time;
  // muro (sezione 3): l'avversario vicino carica il tiro → ci si alza in verticale e lo si guarda in faccia, braccio alto
  const hm=ball.holder, muroOra=!p.isGK&&hm&&hm.team!==p.team&&Math.hypot(hm.x-p.x,hm.z-p.z)<2&&(hm.charging||(hm.act&&!hm.act.done&&hm.act.kind!=='pass'&&hm.act.kind!=='fake'));
  const gesto=p.charging||(p.act&&!p.act.done&&!rovescio&&p.act.kind!=='colonnello'&&p.act.kind!=='schizzo')||muroOra||dorso||fianco;
  // chi sta per ricevere un passaggio si alza un attimo prima che la palla arrivi (e continua a scivolare)
  const primaIntenzione=preparaPrimaIntenzione(p);
  // v1.91: sul lancio in acqua in controfuga chi è scappato ci nuota sopra. Prima si raddrizzava 0,3 s prima dell'arrivo, come per una palla alla mano,
  // scendeva da 2,3 a 1,4 m/s e la palla gli scivolava via davanti
  // v2.03: chi fa il giro con la palla si alza prima (GIRO_RICEZIONE.prima), per avere il tempo di girarsi verso la palla
  aggiornaGiro(p);
  const riceve=primaIntenzione||ball.state==='flight'&&ball.kind==='pass'&&ball.target===p&&ball.sullAcqua?.modo!=='corsa'&&Math.hypot(ball.tx-ball.x,ball.tz-ball.z)<Math.hypot(ball.vx,ball.vz)*(giroInVolo(p)?GIRO_RICEZIONE.prima:0.3);
  // inversione: per tornare indietro non si fa una curva a U distesi, ci si alza, si gira sul posto e si riparte
  const cosGiro=swimming?(p.fx*dx+p.fz*dz)/mag:1;
  if(swimming&&!p.isGK&&!lunging&&!dorso&&!fianco){ if(cosGiro<-0.25){ if(!p.perno) p.pernoDa={t:game.time,x:p.fx,z:p.fz}; p.perno=true; } else if(cosGiro>0.45) p.perno=false; } else p.perno=false;
  const boaAvversario=centroAttacco(other(p.team));
  const difendeCentro=!p.isGK&&boaAvversario&&difensoreCentro(boaAvversario)===p&&!p.team.players.some(q=>q.excluded)&&game.possTeam===other(p.team)&&!boaAvversario.excluded&&
    Math.abs(ownGoalX(p.team)-boaAvversario.x)<5&&Math.hypot(p.x-boaAvversario.x,p.z-boaAvversario.z)<1.8;
  const nuotoDiretto=!p.isGK&&!giroTarget&&!difendeCentro;
  let tfx=p.fx, tfz=p.fz;
  const gestoAttivo=p.act&&!p.act.done;
  // La chiusura mantiene la mira durante la remata e il tiro preparato. Chi riparte a nuoto riprende subito il fronte.
  const staFintando=hold&&p.act?.kind==='fake'&&(!p.act.done||p.charging||p.act.combo||!swimming);
  const passaFronte=gestoAttivo&&p.act.kind==='pass'&&!p.isGK&&p!==centroAttacco(p.team)&&Math.abs(goalX(p.team)-p.x)<10;
  const riceveFronte=riceve&&!p.isGK&&(primaIntenzione||p!==centroAttacco(p.team))&&Math.abs(goalX(p.team)-p.x)<10;
  if(chiudeTiro){ tfx=dopoTiro.fx; tfz=dopoTiro.fz; }
  else if(rovescio){ tfx=p.fx; tfz=p.fz; }
  else if(p.girata?.mezza){ tfx=goalX(p.team)-p.x; tfz=-p.z; }
  else if(dorso) [tfx,tfz]=fronteSulDorso(p);
  else if(ball.holder!==p&&scivoloDi(p)) [tfx,tfz]=fronteFianco(p);      // v2.13: di fianco alla strada mentre scivola, poi verso la porta ad aspettare la palla
  else if(passaFronte) [tfx,tfz]=frontePassaggio(p);      // v1.89: chi passa guarda sempre il compagno
  // v2.03: nel giro con la palla il corpo lo gira il disegno (grafica/giro-vista.js); il fronte del gioco resta quello di prima anche se si sposta verso la palla
  else if(giroInVolo(p)||giroDopo(p)){ tfx=p.fx; tfz=p.fz; }
  else if(riceveFronte){ tfx=goalX(p.team)-p.x;tfz=-p.z; }
  // v2.11 (scivola-indietro.js): chi scivola all'indietro con la palla resta rivolto a chi lo marca: non si gira di spalle (è appena andato via da lui per
  // vedere) e non si volta dove scivola; mentre torna dritto guarda il compagno a cui pensa di passare
  else if(scivolo) [tfx,tfz]=fronteScivolo(p,scivolo);
  else if(hold&&!moving&&!gestoAttivo&&!staFintando&&!p.isGK&&game.penalty!==p&&p.pressatoUntil>game.time&&p.pressatoDa&&sp<1){
    // Una sola rotazione angolare: il blend di due vettori opposti poteva
    // lasciare fermo il corpo invece di proteggere il pallone.
    tfx=p.x-p.pressatoDa.x; tfz=p.z-p.pressatoDa.z;
  }
  else if(hold&&p.viaGirata&&!gestoAttivo){ tfx=p.x-goalX(p.team); tfz=p.z; }      // v2.25: porta via l'uomo sulla schiena, poi la girata
  // La chiusura del braccio resta visibile, ma un gesto già rilasciato non trattiene il fronte contro la levetta.
  else if(p.act?.aim&&(gestoAttivo||staFintando||!moving)){ tfx=p.act.aim[0]-p.x; tfz=p.act.aim[1]-p.z; }
  else if(p.turnedUntil>game.time&&!moving){ tfx=goalX(p.team)-p.x; tfz=-p.z; }
  else if(p.charging&&p.girataPronta){ tfx=p.fx; tfz=p.fz; }      // v2.25: un tocco farà la girata, finché non si sa resta di schiena
  else if(p.charging){ tfx=goalX(p.team)-p.x; tfz=-p.z; if(diSchiena(shotKind(p))){ tfx=-tfx; tfz=-tfz; } }
  // v1.82: chi raccoglie un passaggio dall'acqua non gira il corpo dietro agli ultimi centimetri della palla (il centroboa perderebbe le spalle alla porta)
  else if(ball.sullAcqua&&ball.target===p&&ball.state==='flight'&&Math.hypot(ball.x-p.x,ball.z-p.z)<ACQUA.fronte){ tfx=p.fx; tfz=p.fz; }
  else if(muroOra){ tfx=hm.x-p.x; tfz=hm.z-p.z; }
  else if(difendeCentro||p.guardaPalla&&!hold){ tfx=ball.x-p.x;tfz=ball.z-p.z; }
  // scivolamento in verticale (v0.53): ci si sposta di lato o all'indietro con la bicicletta guardando la palla
  // (o la porta, se la palla ce l'ha lui), non la direzione in cui si scivola
  // v0.81: il centroboa con la palla e il marcatore dietro o al fianco (CENTRO_PALLA.addosso) resta di spalle alla porta, anche
  // mentre scivola nella lotta. Prima lo scivolamento del computer lo girava sempre verso la porta (nessuna beduina) e il marcatore
  // al fianco non bastava a tenerlo di spalle
  else if(p.scivolaAI&&!swimming&&!p.isGK){ if(hold){ tfx=goalX(p.team)-p.x; tfz=-p.z; if(centroDiSpalle(p)){ tfx=-tfx; tfz=-tfz; } } else [tfx,tfz]=frontePalla(p); }
  else if((p.isGK?swimming:moving) && !giroTarget && !(p.isGK&&ball.state!=='held'&&!sprint)){ tfx=dx; tfz=dz; }
  else if(hold){ tfx=goalX(p.team)-p.x; tfz=-p.z; if(centroDiSpalle(p)){ tfx=-tfx; tfz=-tfz; } }
  else [tfx,tfz]=frontePalla(p);
  // Si decide prima dove guarda il giocatore: un gesto che guarda altrove
  // richiede la remata in verticale, non il crawl contro la direzione di marcia.
  const fronteRichiesto=Math.hypot(tfx,tfz)||1;
  const nuotoCoerente=!moving||(tfx*dx+tfz*dz)/(fronteRichiesto*mag)>0.5;
  const vuoleNuoto=swimming && !gesto && !riceve && !p.perno&&!giroTarget&&nuotoCoerente&&!giroDopo(p);      // v2.03: presa la palla finisce il giro, poi riparte
  const obliquo=difendeCentro&&!gesto&&!riceve?0.48:0;
  // v2.77: colonnello e schizzo si fanno da distesi fino in fondo, braccio che accompagna compreso, anche se si lascia la levetta. Partita la palla,
  // chi tira la levetta all'indietro si rialza per girarsi
  const assetto=obliquo|| (vuoleNuoto||tiroDisteso&&!(tiroIndietro&&p.act.done)?1:0),deltaAssetto=assetto-(p.oriz||0);
  p.oriz=clamp((p.oriz||0)+clamp(deltaAssetto,-dt/ALZATA,dt/(ALZATA+0.1)),0,1);
  // da verticale si riparte subito, ma finché il corpo non è disteso non si spinge a piena forza
  if(swimming) base*=(0.62+0.38*p.oriz)*(dorso?DORSO.spinta:fianco?SCIVOLO_FIANCO.spinta:1);
  base*=spintaScarto;
  base*=spintaScivolo;      // v2.11: la spinta delle gambe nello scivolamento all'indietro con la palla
  if(p.bloccatoSpalla>game.time) base*=MEZZA_ROTAZIONE.freno;
  const stordito=game.time+(game.rimessaLaterale?.attesa||0)<p.stunUntil;
  if(stordito)base*=0.15;
  p.contactT=(p.contactT||0)-dt;
  const giraBoa=p.giraBoa>game.time&&p!==ctrl;       // v1.73: in pressing il marcatore scivola intorno alla boa (centroboa.js)
  if(p.contactT>0&&!dorso&&!fianco) base*=giraBoa?POSIZIONE_BOA.giro.contatto:p===ctrl&&p.riprende>game.time?RECUPERO_LEVETTA.contatto:0.55;      // corpo a corpo: si fatica ad avanzare
  if(giroTarget) base=Math.max(base,1.65*(0.7+0.3*p.stamina)); // scivolamento esplosivo alla velocità normale, senza sprint
  if(lunging) base*=1.35;
  if(p.slancio) base*=UOMO_MOVIMENTO.slancio;
  if(chiudeTiro) base*=DOPO_TIRO.spinta;
  if(p.mezzaBracciata>game.time) base*=FIANCO.freno;      // v1.76: tentativo a vuoto sulla palla di chi nuota a fianco
  // La remata segue subito la direzione richiesta. Il corpo la accompagna con una piccola curva, oppure si alza per invertire.
  let ux=dx, uz=dz;
  if(swimming && !p.isGK && !lunging&&!giroTarget&&!difendeCentro){
    const o=p.oriz*0.18; ux=dx/mag*(1-o)+p.fx*o; uz=dz/mag*(1-o)+p.fz*o;
    const ul=Math.hypot(ux,uz)||1, af=dorso||fianco?1:0.72+0.28*Math.max(0,cosGiro);      // sul dorso spingono le gambe, il fronte non conta
    ux=ux/ul*mag*af; uz=uz/ul*mag*af;
  }
  const tvx=ux*base, tvz=uz*base, tsp=Math.hypot(tvx,tvz);
  // Risposta progressiva ma breve, anche sul cambio di direzione. Il portiere e il duello al centro conservano il loro passo.
  let ritmo;
  if(nuotoDiretto){
    const cambia=sp>0.3&&(p.vx*dx+p.vz*dz)<0.8*sp*mag;
    ritmo=!moving?8+(1-p.oriz):cambia?10:8.5;
  }
  else if(!moving) ritmo=0.8+0.6*(1-p.oriz);
  else if(sp>0.3 && (p.vx*dx+p.vz*dz)<-0.3*sp*mag) ritmo=2.4;
  else ritmo=tsp>sp?1.5:1.25;
  if(stordito||p.contactT>0) ritmo=Math.max(ritmo,2.6);
  if(giraBoa) ritmo=Math.max(ritmo,POSIZIONE_BOA.giro.scatto);
  if(p.isGK) ritmo=Math.max(ritmo,p.team.uscita?.p===p?USCITA_COMANDO.spinta:2.2);            // il portiere si muove di gambe, a scatti brevi; v1.91: mandato fuori parte con una spinta
  // L'esponenziale e l'integrale dello spostamento mantengono la stessa frenata a 30, 60 e 120 Hz.
  const a=nuotoDiretto?1-Math.exp(-dt*ritmo):Math.min(1,dt*ritmo),vx0=p.vx,vz0=p.vz;
  p.vx+=(tvx-p.vx)*a; p.vz+=(tvz-p.vz)*a;
  // Resistenza: un giocatore medio è visibilmente stanco dopo 6-7 vasche di sprint di fila (docs/riferimenti/tecnica.md);
  // chi ha più Resistenza si stanca meno e recupera prima
  const fRes=(pesata(p.s.res)-40)/59;
  if(canSprint) p.stamina-=dt*SPRINT_CONSUMO*(1.6-fRes); else p.stamina+=dt*(moving?0.006:0.02)*(0.6+0.8*fRes);
  if(p.contactT>0) p.stamina-=dt*0.02;
  p.stamina=clamp(p.stamina,0,1);
  p.x+=nuotoDiretto?tvx*dt+(vx0-tvx)*a/ritmo:p.vx*dt;
  p.z+=nuotoDiretto?tvz*dt+(vz0-tvz)*a/ritmo:p.vz*dt;
  // l'espulso nuota fino al pozzetto, fuori dal campo di gioco (sezione 6): può uscire dalle corde fino al bordo della vasca
  // v1.50: anche il difensore che raccoglie la palla del fallo in attacco (restituzione-controfallo.js)
  if(game.state==='stop'&&game.rimessaLaterale&&(game.rimessaLaterale.battitore===p||game.rimessaLaterale.fase==='raccogli'&&game.rimessaLaterale.raccoglitore===p)){
    p.x=clamp(p.x,-VASCA.vascaX+.25,VASCA.vascaX-.25);
    p.z=clamp(p.z,-VASCA.vascaZ+.25,VASCA.vascaZ-.25);
  }else if(p.uscendo&&ball.holder!==p&&p.team.cambio?.esce===p){
    // Solo alla zona del cambio il giocatore può oltrepassare la laterale.
    const Z=zonaCambi(p.team);
    const allImbocco=Math.abs(p.x-Z.x)<.95||p.z<-HW+.25;
    p.x=clamp(p.x,-HL+.25,HL-.25);p.z=clamp(p.z,allImbocco?Z.z-.10:-HW+.25,HW-.25);
  }else if(p.excluded||p.rientro?.varco){
    p.x=clamp(p.x,-HL-LARGHEZZA_POZZETTO,HL+LARGHEZZA_POZZETTO);
    p.z=clamp(p.z,-HW-1.6,HW-.25);
  }else{
    if(p.isGK&&!setteControSei(p.team)){
      const og=ownGoalX(p.team);p.x=p.team.dir>0?clamp(p.x,og,0):clamp(p.x,0,og);
    }else p.x=clamp(p.x,-HL+.25,HL-.25);
    p.z=clamp(p.z,-HW+.25,HW-.25);
  }
  // Rotazione continua: remata rapida in verticale e curva breve da distesi, senza scatti di orientamento.
  if(p.cinqueCambio){tfx=p.cinqueCambio.altro.x-p.x;tfz=p.cinqueCambio.altro.z-p.z;}
  const ang=Math.atan2(p.fz,p.fx), dest=Math.atan2(tfz,tfx);
  p.fronteVoluto=dorso||fianco?null:dest;      // v2.46: dove finirà di girarsi. Lo legge solo il disegno di chi marca (fronteMarca, pose.js), per scegliere da che parte girare
  let diff=dest-ang; while(diff>Math.PI) diff-=2*Math.PI; while(diff<-Math.PI) diff+=2*Math.PI;
  if(p.giroRuotaPossT===game.possT&&p.giroRuotaUntil>game.time&&p.turnedUntil>game.time&&Math.abs(diff)>Math.PI-.25&&p.giroVerso)diff=Math.abs(diff)*p.giroVerso;
  const o=p.oriz||0, veloce=clamp(sp/1.4,0,1);
  // v1.06 (GIRO_TIRO): nel tiro, gesto o carica di TIRO, il corpo si gira al massimo a GIRO_TIRO.velocita (prima 16 rad/s come ogni gesto)
  // v1.11 (FINTA_CARICA): anche per tutta la finta dentro la carica del tiro del computer (p.act.combo), ritorno compreso
  const tiroGira=gestoAttivo&&p.act.kind!=='pass'&&p.act.kind!=='fake'||staFintando||!!p.charging;
  const omega=Math.min(nuotoDiretto?(gestoAttivo?16:11-3*o*veloce):(p.act?16:7.5-4.4*o*veloce),tiroGira||chiudeTiro?GIRO_TIRO.velocita:dopoTiro?DOPO_TIRO.giro:Infinity)*dt;
  const risposta=nuotoDiretto?1-Math.exp(-dt*(gestoAttivo?14:13)):Math.min(1,dt*(p.act?14:9));
  const giro=clamp(diff*risposta,-omega,omega);
  let na=ang+giro;
  // Da distesi il fronte accompagna la velocità effettiva. Il pivot e i gesti
  // possono completare la rotazione appena si torna verticali; niente crawl
  // all'indietro né pallone dietro al corpo durante la frenata.
  if(!p.isGK&&!dopoTiro&&p.oriz>0.5&&Math.hypot(p.vx,p.vz)>0.3){
    const avanzamento=Math.atan2(p.vz,p.vx);
    const scarto=Math.atan2(Math.sin(na-avanzamento),Math.cos(na-avanzamento));
    const voluto=avanzamento+clamp(scarto,-Math.PI/3,Math.PI/3);
    // Il rientro nel settore ±60° resta continuo: massimo16rad/s, con lo stesso tetto GIRO_TIRO
    // durante tiro/carica. Il secondo raccordo non deve scavalcare il limite applicato sopra.
    const resto=Math.atan2(Math.sin(voluto-ang),Math.cos(voluto-ang)), passo=Math.min(16,tiroGira?GIRO_TIRO.velocita:Infinity)*dt;
    na=ang+clamp(resto,-passo,passo);
  }
  { const g=fronteGirata(p); if(g!==null) na=g; }      // v2.25: nella girata di schiena il corpo segue il gesto (girata-tiro.js)
  p.fx=Math.cos(na); p.fz=Math.sin(na);
}
// Appoggio in acqua. Una forte sovrapposizione può coinvolgere più corpi
// nella stessa remata: il limite di spostamento è per atleta e fotogramma.
const margineContatto=[];
export function separate(fermi=null,dt=1/60){
  const ps=allPlayers.filter(active);
  for(let i=0;i<ps.length;i++)margineContatto[i]=PASSO_CONTATTO*Math.max(0,dt);
  for(let i=0;i<ps.length;i++) for(let j=i+1;j<ps.length;j++){
    // distanza minima tra due corpi: tra avversari c'è contatto, tra compagni un po' di spazio in più (meno ammassi)
    const a=ps[i], b=ps[j], opp=a.team!==b.team, R=opp?DISTANZA_CORPI.avversari:DISTANZA_CORPI.compagni;
    const dx=b.x-a.x, dz=b.z-a.z, d=Math.hypot(dx,dz);
    if(d>=R) continue;
    const fa=fermi?.has(a),fb=fermi?.has(b);if(fa&&fb)continue;
    // v1.19 (LOTTA_FORZA): tra il centroboa e il suo marcatore il più forte cede meno posizione nel contatto (prima metà e metà)
    const duello=opp&&fight.active&&fight.forza?(fight.boa===a&&fight.def===b?1:fight.boa===b&&fight.def===a?-1:0):0;
    const quota=duello?0.5*(1-LOTTA_FORZA.posizione*fight.forza*duello):0.5;
    const quotaA=fa?0:fb?1:quota,quotaB=1-quotaA;
    let spazio=R-d;
    if(quotaA>0)spazio=Math.min(spazio,margineContatto[i]/quotaA);
    if(quotaB>0)spazio=Math.min(spazio,margineContatto[j]/quotaB);
    const pa=spazio*quotaA,pb=spazio*quotaB;
    // Se i centri coincidono non esiste ancora una normale geometrica.
    // Il fronte di chi arriva dà una direzione coerente anche da fermi.
    const nx=d>1e-8?dx/d:a.fx,nz=d>1e-8?dz/d:a.fz;
    a.x-=nx*pa;a.z-=nz*pa;b.x+=nx*pb;b.z+=nz*pb;
    margineContatto[i]=Math.max(0,margineContatto[i]-pa);
    margineContatto[j]=Math.max(0,margineContatto[j]-pb);
    if(opp){   // un avversario davanti fa resistenza: si perde la velocità verso di lui e si deve girargli attorno
      // chi ha la palla e nuota dritto addosso al difensore fa fallo in attacco (sfondamento); si decide una volta per contatto
      if(game.state==='play'&&(ball.holder===a||ball.holder===b)&&!(fight.active&&(fight.boa===a||fight.boa===b))){
        const c=ball.holder, d=c===a?b:a, sx=c===a?nx:-nx, sz=c===a?nz:-nz;      // (sx,sz): da chi ha palla verso il difensore
        if(!(c.sfondaT>game.time)&&!c.act&&!d.isGK){
          c.sfondaT=game.time+1.2;
          const vc=c.vx*sx+c.vz*sz, vd=-(d.vx*sx+d.vz*sz), fronte=c.fx*sx+c.fz*sz;
          // conta la velocità verso il difensore, il fatto di guardarlo in faccia e che il difensore non gli venga addosso
          const p=clamp((vc-0.9)/1.3,0,1)*clamp((fronte-0.6)/0.3,0,1)*(vd>0.4?0.3:1)*0.55*ARBITRO;
          if(p>0&&rnd()<p){ sfondamento(c,d); return; }
        }
      }
      const va=a.vx*nx+a.vz*nz; if(va>0){ a.vx-=nx*va*0.9; a.vz-=nz*va*0.9; }
      const vb=-(b.vx*nx+b.vz*nz); if(vb>0){ b.vx+=nx*vb*0.9; b.vz+=nz*vb*0.9; }
      a.contactT=b.contactT=0.25;
    }
  }
}

// ================= PALLA =================
// La palla si muove con la fisica di palla.js; qui si applicano le regole: parata, muro, intercetto, ricezione, gol, fuori.
const _giocatori=[];
function passo(dt,corpiAttivi){
  // i corpi dei giocatori fanno rimbalzare solo la palla vagante (su tiri e passaggi decidono parata, muro e intercetto)
  for(let i=0;i<allPlayers.length;i++){ const p=allPlayers[i], g=_giocatori[i]||(_giocatori[i]={x:0,z:0,attivo:false});
    g.x=p.x; g.z=p.z; g.attivo=corpiAttivi&&!p.excluded&&!fuoriPerCambio(p)&&p!==ball.shooter&&p!==ball.ignora&&
      !(p.isGK&&ball.daTiro&&ball.tentativoPortiere?.attiva); }
  const inVoloSopraAcqua=ball.state==='flight'&&ball.y>=RAGGIO;
  const e=passoPalla(ball,dt,_giocatori);
  if(inVoloSopraAcqua&&e.acqua)urtoAcqua(e.acqua.forza,e.acqua.radente);
  if(e.acqua) ball.spruzzo={ forza:e.acqua.forza, schizzo:e.acqua.tipo==='schizzo'||e.acqua.radente };      // lo disegna render.js
  return e;
}
// palla uscita dalla linea di fondo (art. 12-13): tiro d'angolo se l'ha toccata per ultimo un difensore (portiere compreso),
// altrimenti rimessa del portiere
// Regolamento World Aquatics 18/02/2026, art. 13-14: tiro d'angolo se l'ultimo a toccarla è il PORTIERE della difesa (anche per
// caso) o un difensore che l'ha lanciata lui oltre la linea (v0.57, Ale: «un mio passaggio al portiere è uscito dal fondo e si è
// ripreso con la palla al mio portiere: è cambio possesso»); un TIRO deviato da un difensore di movimento (il muro) dà invece la
// rimessa del portiere (art. 13.1.2.2.3: prima nel gioco era angolo)
function fuoriDalFondo(att){
  const def=other(att);
  if((ball.toccoDifesa===def&&ball.toccoPortiere)||ball.lastTeam===def) cornerThrow(att); else goalThrow(def,'Fuori! Rimessa dal portiere');
}
// la palla ha passato la linea di porta in questo passo? (px = posizione prima del passo)
function lineaDiPorta(px,py=ball.y,pz=ball.z){
  for(const t of teams){
    const gx=goalX(t);
    if((px-gx)*(ball.x-gx)>0 || px===ball.x || Math.abs(px)>HL) continue;      // conta solo se arriva dal campo
    const u=clamp((gx-px)/(ball.x-px),0,1), y=py+(ball.y-py)*u, z=pz+(ball.z-pz)*u;
    const dentro=Math.abs(z)<GW+0.04 && y<GH+0.04 && y>-0.3;
    return { att:t, dentro };
  }
  return null;
}
// presa del passaggio: distanza massima dal corpo e altezza massima della palla (PRESA in taratura.js)
// v1.34: la palla in volo va verso la porta attaccata da «t» e passerebbe la linea tra i pali e sotto la traversa
function versoLaRete(t){
  const gx=goalX(t), vx=ball.vx*t.dir; if(vx<=0.05) return false;
  const tt=(gx-ball.x)*t.dir/vx; if(tt<0||tt>1.5) return false;
  const z=ball.z+ball.vz*tt, y=ball.y+ball.vy*tt-4.9*tt*tt;
  return Math.abs(z)<GW+0.1&&y<GH+0.1;
}
// Alla sirena può ancora entrare un tiro che, appena posato sull'acqua,
// avanza verso lo specchio. Usa la stessa lettura della respinta in porta.
export function tiroInCorsoAllaSirena(){
  return ball.daTiro&&(ball.state==='flight'||ball.state==='free'&&ball.shooter&&versoLaRete(ball.shooter.team));
}
function distSegmento(x,z,ax,az,bx,bz){ const dx=bx-ax, dz=bz-az, L2=dx*dx+dz*dz; const u=L2>1e-9?clamp(((x-ax)*dx+(z-az)*dz)/L2,0,1):0; return Math.hypot(x-ax-u*dx,z-az-u*dz); }
// finta e portiere: dritta = para un quarto in meno (come prima); di lato (v0.59) = para molto meno sul lato opposto, un po' di più
// sullo stesso lato
function gkFinta(gk,zOsservata){
  const fl=fintaLatoAttiva(gk);
  if(fl) return Math.sign(zOsservata||0)===fl?-FINTA_LATO.parataVicino:FINTA_LATO.parataLontano;
  return gk.fakedUntil>game.time?gk.fintaParata??0.25:0;      // v1.11: 0,4 dopo la finta dietro la testa (FINTA_DIETRO)
}

// PORTIERE DEL RIGORE ARCADE (v1.18, rigore-arcade.js; Ale: «studia meglio la posizione del portiere tra mani basse e alte, è una
// questione di riflessi: se alza le mani troppo presto non riesce a muoversi verso il punto in cui dovrebbe impattare la palla, se si
// muove troppo tardi semplicemente non para; può parare basso o alto, sopra la testa o negli angoli, e se intuisce l'angolo anche a
// due mani»). Vale per il portiere di Ale e per quello del computer, con gli stessi numeri (RIGORE_ARCADE):
// - attesa con le mani basse sull'acqua: il portiere può ancora spingersi di lato;
// - Il tuffo verso il punto scelto parte dopo la sua reazione (Riflessi, fiato) e porta le mani nel punto scelto alla velocità di
//   braccio dei portieri (PARATA_PORTIERE), alzandosi dall'acqua; se parte prima che la palla lasci la mano ha intuito l'angolo e ci
//   può usare due mani su una palla meno angolata;
// - disteso resta al massimo RA.tenuta secondi, poi ricade con le mani alte vicino al corpo: da lì non arriva più negli angoli.
// È lo stesso gesto fisico della parata: un tentativo «riuscito» verso quel punto, con il proprio orologio anche prima del tiro, che
// ferma solo la palla che incontra davvero. Sta prima di tempoPortieri perché tests/portiere-lettura-v106.mjs esegue il testo da lì a
// toccoPortiere: nel ramo comune del portiere queste funzioni si chiamano solo per un tentativo arcade.
const voloDi=t=>t?.inizioTuffo!=null?{flightT:tempoPortieri-t.inizioTuffo}:ball;
const tuffoArcade=(t,extra)=>Object.assign(t,{arcade:true,inizioTuffo:tempoPortieri,oraGioco:game.time,revisione:null},extra);
// stimaArrivoPortiere mira il punto a 0,25 s con la gravità: si alza il punto di partenza di quanto scenderebbe
const fermo=(x,y,z)=>({x,y:y+0.5*9.81*0.25*0.25,z,vx:0,vy:0,vz:0,flightT:0});
export function maniBassePortiere(gk){
  const t=tuffoArcade(creaAttesaPortiere(gk,fermo(gk.x,0,gk.z),{time:tempoPortieri,basse:true}));
  gk.tentativoPortiere=t; gk.tuffoArcade=null; return t;
}
// v2.29: velocita = quanto spingono le gambe nel momento dello slancio, ritardo = chi parte mentre ricade, tenuta = quanto resta disteso
export function tuffaPortiere(gk,[x,y,z],{dueMani:consentiDueMani=false,largoDueMani=0,centro=null,preparazione=0,velocita=1,ritardo=0,tenuta=RA.tenuta}={}){
  const precedente=gk.tentativoPortiere?.attiva?gk.tentativoPortiere:null;
  const t=tuffoArcade(creaTentativoPortiere(gk,fermo(x,y,z),{probabilita:1,caso:consentiDueMani?rnd():0,consentiDueMani,largoDueMani,time:tempoPortieri,precedente,tempi:RA.reazione,osservazioneAssorbita:preparazione}),{tuffo:true,zPartenza:gk.z,tenuta,centro});
  t.durataBraccio/=velocita; t.reazione+=ritardo;
  gk.tentativoPortiere=t; gk.tuffoArcade=t; return t;
}
function ricadutaPortiere(gk,t){
  const [bx,,bz]=t.bersaglio, z=gk.z+clamp(bz-gk.z,-RA.vicino,RA.vicino);
  const r=tuffoArcade(creaTentativoPortiere(gk,fermo(bx,RA.maniAlte,z),{probabilita:1,caso:0,time:tempoPortieri,precedente:t,ricaduta:true}),
    {tuffo:true,reazione:0});
  r.durataBraccio=Math.max(r.durataBraccio,RA.ricaduta);
  gk.tentativoPortiere=r; gk.tuffoArcade=r; if(ball.tentativoPortiere===t) ball.tentativoPortiere=r;
  return r;
}
const disteso=t=>t.tuffo&&!t.ricaduta&&tempoPortieri-t.inizioTuffo>t.reazione+t.durataBraccio+(t.tenuta??RA.tenuta);
let tempoPortieri=0; // avanza con la fisica, anche nel recupero dopo gol; fermo in pausa/replay
function portiereSulTiro(dt){
  const att=ball.shooter?.team;
  const valido=ball.state==='flight'&&ball.daTiro&&att&&(ball.kind==='shot'||ball.kind==='rebound');
  const gk=valido?other(att).players[0]:null;
  const arriva=gk&&!gk.excluded&&!gk.uscendo&&ball.vx*att.dir>0&&Math.abs(ball.x)<HL+RAGGIO;
  for(const t of teams){const q=t.players[0],p=q.tentativoPortiere;
    if(!arriva||q!==gk)q.letturaPallaPortiere=null;
    // rigore arcade: attesa a mani basse e tuffo contano il proprio tempo finché la palla non arriva
    if(p?.arcade&&p.attiva&&game.arcade?.gk===q&&!(arriva&&q===gk)){
      const volo=voloDi(p);
      if(p.tuffo&&!p.ricaduta&&ball.holder===game.arcade.s&&ball.state==='held'){
        // La gambata sposta il corpo lungo la linea dopo la reazione. Il
        // settore resta quello scelto anche se il tiratore cambia lato.
        const u=Math.min(1,Math.max(0,(volo.flightT-p.reazione)/Math.max(.26,p.durataBraccio)));
        const passo=Math.min(.38,Math.abs(p.bersaglio[2]-p.zPartenza)*.34)*(u*u*(3-2*u));
        q.z=p.zPartenza+Math.sign(p.bersaglio[2]-p.zPartenza)*passo;
      }
      avanzaTentativoPortiere(p,q,volo,tempoPortieri);if(disteso(p))ricadutaPortiere(q,p);continue;
    }
    if(p?.attiva&&(!arriva||q!==gk)){
      concludiTentativoPortiere(p,tempoPortieri,{slancio:!p.arcade&&!ball.toccoPortiere});avanzaTentativoPortiere(p,q,p.arcade?voloDi(p):ball,tempoPortieri);
    }
  }
  if(!arriva)return gk&&gk.tentativoPortiere?.attiva?gk:null;
  // Sul rigore il bersaglio scelto guida le mani. Il contatto fisico col pallone decide la parata.
  if(gk.portiereManuale){
    if(gk.tuffoArcade?.attiva){if(disteso(gk.tuffoArcade))ricadutaPortiere(gk,gk.tuffoArcade);ball.tentativoPortiere=gk.tuffoArcade;return gk;}
    let a=ball.tentativoPortiere;
    if(!a?.attiva||a.gid!==gk.uid||a.revisione!==ball.revisioneTiro){
      a=creaAttesaPortiere(gk,ball,{time:tempoPortieri,precedente:gk.tentativoPortiere?.attiva?gk.tentativoPortiere:null});
      a.revisione=ball.revisioneTiro;a.oraGioco=game.time;ball.tentativoPortiere=a;gk.tentativoPortiere=a;
    }
    return gk;
  }
  let t=ball.tentativoPortiere;
  if(!t?.attiva||t.gid!==gk.uid||t.num!==gk.num||t.scheda!==gk.scheda||t.revisione!==ball.revisioneTiro||game.time<t.oraGioco){
    const precedente=gk.tentativoPortiere?.attiva?gk.tentativoPortiere:null;
    gk.letturaPallaPortiere=null;
    t=creaAttesaPortiere(gk,ball,{time:tempoPortieri,precedente,portatore:ball.rigore?null:ball.shooter,alte:ball.rigore?0:bracciaAbboccate(gk,game.time)});t.revisione=ball.revisioneTiro;
    t.oraGioco=game.time;
    // Anche senza vedere la traiettoria il portiere ha un corpo: i tiri
    // ravvicinati possono incontrarlo prima che inizi il gesto volontario.
    for(let i=0;i<t.sfere.length;i++){
      const c=t.sfere[i].centro,prima=precedente?.sfere[i]?.centro;
      if(prima){c[0]=prima[0];c[1]=prima[1];c[2]=prima[2];}
      else {c[0]-=(gk.vx||0)*dt;c[2]-=(gk.vz||0)*dt;}
    }
    ball.tentativoPortiere=t;gk.tentativoPortiere=t;
  }
  if(t.inAttesaLettura){
    const osservazione=osservaPallaPortiere(gk,ball,allPlayers,gk.letturaPallaPortiere,game.time);
    gk.letturaPallaPortiere=osservazione;
    const lettura=osservazione.lettura;
    if(!lettura)return gk;
    const precedente=t,previsione=stimaArrivoPortiere(gk,lettura),finta=gkFinta(gk,previsione.bersaglio[2]);
    const lob=Math.hypot(lettura.vx,lettura.vz)<12&&(lettura.vy>1.3||lettura.y>1.5);
    // v1.77: sulla palombella conta se la mano arriva dove scende la palla, non un sorteggio con penalità.
    const piano=lob&&!ball.rigore?pianoPalombella(gk,lettura,{posizione:clamp((pesata(gk.s.pos)-40)/59,0,1),stamina:gk.stamina,
      attesa:Math.max(0,tempoReazione(rif01(gk),gk.stamina)+clamp(finta,0,.15)-(lettura.osservazioneAssorbita||0))}):null;
    const prob=piano?probabilitaPalombella(piano,{sbaglio:Math.max(0,finta)+(ball.sorpresa||0)*.5,difficolta:gk.team.human?1:DIFF_GK()}):probabilitaTentativo({riflessi:rif01(gk),stamina:gk.stamina,tempoVolo:lettura.flightT+previsione.residuo,
      distanzaTiro:ball.distTiro||6,angolo:ball.angoloTiro??1,marcato:ball.marcato||0,
      daFermo:!!ball.daFermo,dopoCambio:!!ball.dopoCambio,liberato:!!ball.liberato,
      tipoTiro:ball.tipoTiro,parataSuperiorita:PARATA_SUP,zPalla:previsione.bersaglio[2],yPalla:previsione.bersaglio[1],
      zPrima:ball.gkZ0??gk.z,vzPrima:ball.gkVz0||0,forza:ball.shotPower??.7,lob,
      finta,schizzo:!!ball.skipped,sorpresa:ball.sorpresa||0,difficolta:gk.team.human?1:DIFF_GK(),
      rigore:!!ball.rigore,fuoriPosto:ball.gkFuoriPosto||0});
    // Il sorteggio sceglie il lato letto, mai una presa. La durata viene
    // limitata sul gesto effettivo, incluso il raccordo se legge il lato errato.
    // v1.77 (Ale: «anche se è spiazzato dovrebbe provare a intercettare il tiro, non lanciarsi al lato opposto»): chi ha creduto a una
    // finta o si stava spostando dall'altra parte si ferma e torna verso la palla, in ritardo e corto. Il lato lo sceglie prima solo sul rigore.
    const versoPalla=Math.sign(previsione.bersaglio[2]-gk.z);
    const ingannato=!!ball.rigore,spiazzato=!ingannato&&(finta>0||!!ball.firma||(ball.gkVz0||0)*versoPalla<-PARATA_PORTIERE.contropiede);
    t=creaTentativoPortiere(gk,lettura,{probabilita:prob,ingannato,spiazzato,caso:rnd(),time:tempoPortieri,precedente,lob,consentiDueMani:!(ball.rigore&&game.arcade),
      osservazioneAssorbita:lettura.osservazioneAssorbita,
      ritardoFinta:Math.max(0,finta)*.2+(ball.deviataInPorta?.08:0)});
    t.revisione=ball.revisioneTiro;
    t.oraGioco=game.time;
    // Anche al cambio di traiettoria conserviamo il punto di partenza del
    // movimento: lo sweep deve vedere il portiere spostarsi, non teletrasportarlo.
    for(let i=0;i<t.sfere.length;i++){
      const c=t.sfere[i].centro,prima=precedente?.sfere[i]?.centro;
      if(prima){c[0]=prima[0];c[1]=prima[1];c[2]=prima[2];}
      else {c[0]-=(gk.vx||0)*dt;c[2]-=(gk.vz||0)*dt;}
    }
    ball.tentativoPortiere=t;gk.tentativoPortiere=t;
    if(!ball.costoTentativoPortiere){
      gk.stamina=Math.max(0,gk.stamina-.035*(1.5-(pesata(gk.s.res)-40)/59));ball.costoTentativoPortiere=true;
    }
  }
  return gk;
}

function toccoPortiere(gk,prima,px,py,pz,dt){
  const t=ball.tentativoPortiere;
  if(!t?.attiva||!avanzaTentativoPortiere(t,gk,voloDi(t),tempoPortieri))return false;
  const hit=contattoPortiere([px,py,pz],[ball.x,ball.y,ball.z],RAGGIO,t.sferePrima,t.sfere);
  if(!hit)return false;
  const att=ball.shooter.team,def=gk.team,gx=goalX(att),dx=ball.x-px;
  const linea=dx?(gx-px)/dx:Infinity;
  if(linea>=0&&linea<=1&&hit.t>linea+1e-8)return false; // una palla già entrata non si para
  const v=Math.hypot(ball.vx,ball.vy,ball.vz),n=hit.normale;
  const normale=ball.vx*n[0]+ball.vy*n[1]+ball.vz*n[2];
  urtoPortiere(-normale,hit.parte);
  ball.x=hit.punto[0]+n[0]*.001;ball.y=hit.punto[1]+n[1]*.001;ball.z=hit.punto[2]+n[2]*.001;
  ball.saveChecked=true;ball.afterShot=true;ball.toccoDifesa=def;ball.toccoPortiere=true;ball.ignora=gk;
  ball.raccordoVista=null;
  ball.contattoPortiere={chi:gk.uid,parte:hit.parte,latoMano:hit.indice===24?1:hit.indice===25?-1:0,t:game.time,punto:hit.punto.slice(),normale:n.slice(),velocita:v};
  // Due mani effettivamente a contatto (v2.31, DUE_MANI): bloccata o respinta secondo la velocità; nel rigore aiuta il cerchio centrato sulla palla.
  const altraMano=t.dueMani&&hit.parte==='mano'?(hit.indice===24?25:24):0;
  let dueMani=false;
  if(altraMano){
    const a=t.sferePrima[altraMano],b=t.sfere[altraMano],u=hit.t;
    const dx=hit.punto[0]-a.centro[0]-u*(b.centro[0]-a.centro[0]);
    const dy=hit.punto[1]-a.centro[1]-u*(b.centro[1]-a.centro[1]);
    const dz=hit.punto[2]-a.centro[2]-u*(b.centro[2]-a.centro[2]);
    const r=RAGGIO+a.raggio+u*(b.raggio-a.raggio);
    dueMani=dx*dx+dy*dy+dz*dz<=(r+PARATA_PORTIERE.secondaMano)**2;
  }
  const centrata=t.centro&&Math.hypot(hit.punto[2]-t.centro.z,hit.punto[1]-t.centro.y)<=DUE_MANI.rigore.centro;
  ball.contattoPortiere.dueMani=dueMani;
  if(dueMani&&t.latoMano)ball.contattoPortiere.latoMano=t.latoMano;      // toccano tutte e due: conta quella dalla parte della palla
  const presa=dueMani?presaConDueMani(v)+(centrata?DUE_MANI.rigore.aiuto:0):probabilitaPresa({parte:hit.parte,velocita:v,distanza:ball.distTiro||6,tempoVolo:prima+dt*hit.t});
  if(presa>0&&rnd()<presa){
    ball.parataDaRegistrare={att,portiere:gk,dettaglio:dueMani?'a due mani!':undefined};
    ball.contattoPortiere.presa=true;ball.raccordoPresa={x:ball.x,y:ball.y,z:ball.z,t:game.time};giveBall(gk);
    if(dueMani){gk.vx*=DUE_MANI.frena;gk.vz*=DUE_MANI.frena;}      // la palla in mano lo ferma: prima scivolava ancora un metro e mezzo
    concludiTentativoPortiere(t,tempoPortieri);return true;
  }
  if(normale<0){const k=(1+PARATA_PORTIERE.restituzione)*normale;ball.vx-=k*n[0];ball.vy-=k*n[1];ball.vz-=k*n[2];}
  ball.vy=Math.max(.25,ball.vy);ball.wx*=.4;ball.wz*=.4;ball.kind='rebound';ball.pickupCD=.18;
  ball.parataDaRegistrare={att,portiere:gk,dettaglio:dueMani?'respinta a due mani':'respinta'};
  concludiTentativoPortiere(t,tempoPortieri);return true;
}

function deviaMuro(p){
  let nx=ball.x-p.x,nz=ball.z-p.z;
  const ny=clamp((ball.y-.75)*.5,-.25,.25);
  if(Math.hypot(nx,ny,nz)<.05){nx=-ball.vx;nz=-ball.vz;}
  const v=velocitaDeviata([ball.vx-p.vx,ball.vy,ball.vz-p.vz],[nx,ny,nz]);
  ball.vx=v[0]+p.vx;ball.vy=v[1];ball.vz=v[2]+p.vz;
  ball.kind='rebound';ball.toccoDifesa=p.team;ball.toccoPortiere=false;ball.ignora=p;
  ball.wx*=.5;ball.wz*=.5;ball.pickupCD=.15;ball.afterShot=true;
  ball.revisioneTiro=(ball.revisioneTiro||0)+1;ball.deviataInPorta=true;
  if(ball.shooter&&ball.vx*ball.shooter.team.dir>0){
    const t=Math.max(0,(goalX(ball.shooter.team)-ball.x)/ball.vx);
    ball.crossZ=ball.z+ball.vz*t;
  }
  segna(p,'muri');
  annuncia('parata','Muro!',{p});
}

export function updateBall(dt){
  tempoPortieri+=dt;
  const gkSulTiro=portiereSulTiro(dt);
  if(ball.state==='held'){
    const p=ball.holder; ball.holdTime+=dt; ball.x=p.x; ball.z=p.z; ball.y=BRV;
    ball.vx=ball.vy=ball.vz=0; ball.wx=ball.wy=ball.wz=0; ball.inRete=false;
    return;
  }
  if(ball.state==='dead'){
    // dopo il gol la palla finisce davvero in fondo alla rete, che la smorza
    if(ball.inRete){ const f=Math.exp(-3*dt); ball.vx*=f; ball.vz*=f; passo(dt,false); return; }
    // palla uscita: finisce il suo volo (pareti della vasca comprese) finché il gioco riparte
    if(ball.inUscita){ passo(dt,false); return; }
    ball.x+=ball.vx*dt; ball.z+=ball.vz*dt; ball.vx*=Math.exp(-2*dt); ball.vz*=Math.exp(-2*dt);
    ball.y+=(QUOTA_GALLEGGIA-ball.y)*Math.min(1,dt*6); return;      // palla ferma: galleggia
  }
  ball.pickupCD-=dt;
  if(ball.state==='flight'){
    const px=ball.x, py=ball.y, pz=ball.z, voloPrima=ball.flightT;
    const velocitaUrto=Math.hypot(ball.vx,ball.vy,ball.vz);
    const e=passo(dt,ball.kind==='rebound'); ball.flightT+=dt;
    // Pali e traversa: annuncio e rumore partono soltanto dall'urto fisico.
    if(ball.daTiro){
      const legno=e.urti.find(u=>u==='palo'||u==='traversa');
      if(legno && Math.abs(Math.abs(ball.x)-HL)<0.5){
        ball.kind='rebound'; ball.afterShot=true;
        if(tempoPortieri-(ball.ultimoSuonoLegno??-Infinity)>0.08){ urtoLegno(velocitaUrto,legno); ball.ultimoSuonoLegno=tempoPortieri; }
        annuncia('legno',legno==='palo'?'Palo!':'Traversa!',{p:ball.shooter});
      }
    }
    if(gkSulTiro&&toccoPortiere(gkSulTiro,voloPrima,px,py,pz,dt))return;
    if(gkSulTiro&&(px-gkSulTiro.x)*(ball.x-gkSulTiro.x)<=0)ball.saveChecked=true;
    // linea di porta: gol se passa tra i pali e sotto la traversa (anche dopo aver toccato un legno), altrimenti fuori
    // (v0.57) vale anche per passaggi e rimbalzi: prima un passaggio oltre la linea di fondo restava in gioco fino a 1,2 m oltre
    // la linea e i giocatori lo inseguivano dentro la porta
    { const l=lineaDiPorta(px,py,pz);
      if(l){
        if(l.dentro){ ball.inRete=true; goalScored(l.att); return; }
        fuoriDalFondo(l.att); return;
      }
    }
    // v1.82: un passaggio arrivato sull'acqua lo prende chi ci arriva prima; se nessuno ci va diventa una palla vagante
    if(ball.sullAcqua&&ball.kind==='pass'&&(e.inAcqua||e.acqua)) ball.sullAcqua.toccata=true;
    if(sullAcqua()){
      let primo=null,meno=9;
      for(const p of allPlayers){ if(p.excluded||fuoriPerCambio(p)||game.time<p.stunUntil||nonLaRiprende(p)||p===ball.shooter&&ball.flightT<ball.sullAcqua.volo+0.6) continue;
        const d=distSegmento(p.x,p.z,px,pz,ball.x,ball.z); if(d<(p.isGK?PRESA.portiere:p===ball.target?PRESA.raggio+0.1:PRESA.raggio)&&d<meno){ meno=d; primo=p; } }
      if(primo){
        ball.raccordoPresa={x:ball.x,y:ball.y,z:ball.z,t:game.time};
        if(primo.team!==ball.lastTeam){ registraIntercetto(primo,ball.shooter); giveBall(primo); annuncia('possesso','Intercetto!',{p:primo}); return; }
        const ab=primo===ball.target&&ball.anticipoBattuto; presaPalla(velocitaUrto); giveBall(primo); if(ab) anticipoBattuto(ab,primo); return;
      }
      if(ball.flightT>ball.sullAcqua.volo+2.5||ball.target?.excluded) ball.state='free';
    }
    // intercetti, muri e ricezione
    if(ball.y<1.35){
      const tiroEffettivo=ball.kind==='shot'||ball.kind==='rebound'&&ball.deviataInPorta&&!ball.toccoPortiere&&ball.shooter&&ball.vx*ball.shooter.team.dir>0;
      for(const p of allPlayers){
        if(p.excluded||fuoriPerCambio(p)) continue;
        const hd=Math.hypot(p.x-ball.x,p.z-ball.z);
        if(p.team!==ball.lastTeam && !p.isGK && game.time>=p.stunUntil && hd<blockR(p) && (ball.kind!=='pass'||!ball.target||hd<Math.hypot(ball.target.x-ball.x,ball.target.z-ball.z)) && ball.flightT>0.12 && !ball.intercept.has(p)){
          ball.intercept.add(p);
          // il muro copre un palo (muro.js: primo palo se il tiratore è di lato, lato del braccio di tiro se è centrale)
          // e lascia l'altro al portiere
          const primoPalo=tiroEffettivo&&ball.shooter&&Math.sign(ball.crossZ||0)===(ball.paloCoperto||0);
          // sulle diagonali (palo lontano) serve il braccio alto al momento giusto: dipende dalla Difesa; una finta appena
          // riuscita lo abbassa per un attimo; il polso non dà il tempo di alzarlo; chi tira più alto passa sopra
          const dif01=(pesata(p.s.dif)-40)/59, braccioAlto=0.2+0.7*dif01;
          const finta=ball.shooter&&ball.shooter.fakeUntil>game.time?0.45:1;
          // (v0.56) il centrale tra i pali con l'uomo in meno copre il palo lungo: sul tiro da quella parte il braccio è già alto
          const cl=p.copreLungo, lungoCoperto=tiroEffettivo&&cl&&game.time-cl.t<0.3&&Math.sign(ball.crossZ||0)===cl.lato;
          // finta di lato (v0.59): chi ha abboccato ha il braccio verso quel palo; sul lato opposto mura molto meno
          const fl=tiroEffettivo?fintaLatoAttiva(p):0, fintaL=fl?(Math.sign(ball.crossZ||0)===fl?FINTA_LATO.vicino:FINTA_LATO.lontano):1;
          const muro=(primoPalo||lungoCoperto?0.42:0.34*braccioAlto)*fintaL*finta*(ball.aggirato?AGGIRA.muro:1)*(1-2*(ball.sorpresa||0))*(1.3-0.6*(ball.elevazione||0.5));
          // intercetto: è da qui che nasce la maggior parte delle palle rubate. Un passaggio lungo e lento dà il tempo di leggerlo;
          // conta la Difesa di chi anticipa contro il Passaggio di chi l'ha fatto
          // v0.45: nelle partite vere circa un'azione in parità su cinque finisce con la palla persa (Mondiali 2009): il pressing chiude
          // le linee di passaggio, e il passaggio verso il centroboa marcato è il più rischioso
          // v0.55: dopo una finta riuscita i difensori hanno abboccato e leggono peggio lo scarico
          const dopoFinta=(ball.kind==='pass'&&ball.dopoFinta?0.6:1)*(ball.kind==='pass'&&ball.firma?FIRMA.intercetto:1);
          // v0.60 (taratura): palle perse in parità 8% contro circa 20% delle partite vere; base 0,09 → 0,12, passaggio lungo 0,3 → 0,36
          const versoBoa=ball.target&&ball.target===centroAttacco(ball.target.team)&&Math.abs(goalX(ball.target.team)-ball.target.x)<5&&!manUp(ball.target.team);
          const letto=(INTERCETTO.base+INTERCETTO.lungo*clamp((ball.flightT-0.2)/0.7,0,1)+(ball.shooter?(pesata(p.s.dif)-pesata(ball.shooter.s.pas))/59*0.12:0))*(p.team.defPlay===2?1.15:1)*(versoBoa?1.3:1)*dopoFinta*(p!==ctrl&&game.time-(game.possT||0)<PALLA_APPENA_PRESA.secondi?PALLA_APPENA_PRESA.linea:1);
          const pr=(tiroEffettivo?muro:clamp(letto,0.04,0.5))*(0.6+0.6*p.st.def)*(p.team.human?1:DIFF());
          if(rnd()<pr){
            if(tiroEffettivo){
              // muro: la palla rimbalza sul braccio alzato e resta in gioco
              deviaMuro(p);
            }
            else { ball.raccordoPresa={x:ball.x,y:ball.y,z:ball.z,t:game.time}; registraIntercetto(p,ball.shooter); giveBall(p); annuncia('possesso','Intercetto!',{p}); }
            return;
          }
        }
        // PRESA (v0.56, Ale: «i passaggi sembrano calamitati»): la palla si prende solo quando passa a portata della mano
        // (PRESA.raggio dal corpo, sul tratto percorso in questo fotogramma), non più entro 0,85 m dal centro del corpo, che
        // faceva saltare la palla disegnata di circa un metro verso la mano. Il passaggio che passa più lontano non si
        // ferma: va avanti, cade in acqua e diventa una palla vagante
        if(ball.kind==='pass' && !ball.sullAcqua && p===ball.target && ball.flightT>0.15 && ball.y<PRESA.alto && distSegmento(p.x,p.z,px,pz,ball.x,ball.z)<(p.isGK?PRESA.portiere:PRESA.raggio)){
          // Su un tiro preparato il passaggio deve arrivare al lato della
          // mano. La normale presa a 55 cm dal corpo, sull'altro fianco,
          // poteva anticipare di due o tre fotogrammi l'arrivo al tiratore.
          let frazione=1;
          if(preparaPrimaIntenzione(p)){
            const lato=p.mano==='S'?-1:1,dx=p.x+.09*p.fx-.13*p.fz*lato-ball.x,dz=p.z+.09*p.fz+.13*p.fx*lato-ball.z;
            const passo=Math.hypot(ball.x-px,ball.z-pz);
            if(passo>.001){
              const ancora=(dx*(ball.x-px)+dz*(ball.z-pz))/passo-.15;
              if(ancora>0)continue;
              // Il contatto può cadere tra due frame: il pallone non deve
              // oltrepassare il palmo e tornargli indietro al frame seguente.
              frazione=clamp(1+ancora/passo,0,1);
            }
          }
          ball.raccordoPresa={x:px+(ball.x-px)*frazione,y:py+(ball.y-py)*frazione,z:pz+(ball.z-pz)*frazione,t:game.time};
          const ab=ball.anticipoBattuto; presaPalla(velocitaUrto); giveBall(p); if(ab) anticipoBattuto(ab,p); return; }
        // v1.34 (RESPINTA): la respinta in volo (portiere, legni, muro) si prende quando passa a portata di mano, da tutte e due le
        // squadre; prima la poteva prendere solo la difesa (intercetto) e l'attacco doveva aspettare che cadesse in acqua
        // (l'attaccante non ferma una palla che sta entrando in porta: palo o respinta che va dentro restano gol)
        if(ball.kind==='rebound'&&ball.afterShot&&!p.isGK&&ball.pickupCD<=0&&game.time>=p.stunUntil&&ball.y<PRESA.alto&&
          !(p.team===ball.shooter?.team&&versoLaRete(p.team))&&distSegmento(p.x,p.z,px,pz,ball.x,ball.z)<PRESA.raggio){
          ball.raccordoPresa={x:ball.x,y:ball.y,z:ball.z,t:game.time}; giveBall(p); return; }
      }
    }
    // acqua (palla.js calcola le forze; qui solo la regola): la palla che esce dall'acqua dopo averla toccata ha fatto uno
    // schizzo e resta in volo (il portiere la legge peggio); quella che resta in acqua e rallenta diventa vagante
    if(e.acqua && e.acqua.tipo==='schizzo'){ if((ball.schizzi=(ball.schizzi||0)+1)<=2 && ball.kind==='shot'){ ball.skipped=true;ball.revisioneTiro=(ball.revisioneTiro||0)+1;ball.deviataInPorta=true;ball.rimbalzoOsservato={x:ball.x,y:ball.y,z:ball.z,t:game.time}; } }
    else if(e.inAcqua && ball.vy<=0.5 && ball.flightT>0.1 && Math.hypot(ball.vx,ball.vz)<4 && !sullAcqua()){ ball.state='free'; ball.pickupCD=0.1; }
    if(ball.state==='flight' && Math.abs(ball.z)>HW+0.2){ sideOut(); return; }
    if(ball.state==='flight' && Math.abs(ball.x)>HL+1.2){ ball.state='free'; ball.vx*=0.2; ball.vz*=0.2; }
  }
  if(ball.state==='free'){
    const px=ball.x,py=ball.y,pz=ball.z;
    passo(dt,true);
    if(Math.abs(ball.z)>HW+0.2){ sideOut(); return; }
    // una palla vagante che rotola in porta dopo un tiro è gol; se esce dal fondo è rimessa
    if(ball.daTiro){ const l=lineaDiPorta(px,py,pz); if(l&&l.dentro){ ball.inRete=true; goalScored(l.att); return; } }
    if(Math.abs(ball.x)>HL){
      const defT=teams.find(t=>Math.sign(ownGoalX(t))===Math.sign(ball.x));
      fuoriDalFondo(other(defT)); return;
    }
    if(ball.pickupCD<=0){
      let best=null,bd=1e9;
      for(const p of allPlayers){ if(p.excluded||fuoriPerCambio(p)||game.time<p.stunUntil||nonLaRiprende(p)) continue; const d=dist(p,ball); const r=p.isGK?0.95:0.6; if(d<r&&d<bd){bd=d;best=p;} }
      if(best) giveBall(best);
    }
  }
}
