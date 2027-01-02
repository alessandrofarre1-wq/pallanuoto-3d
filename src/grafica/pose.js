import { FINTE, FINTA_FIRMA, firmaFinta, stileFinta } from '../finte.js';
import * as THREE from 'three';
// Pose e animazioni: nuotata, posizione verticale, gesti di tiro e passaggio
import { BRV, GW, VIS, clamp, dist, rndGrafica } from '../costanti.js';
import { passoGesto } from '../ritmo.js';
import { impulsoFinta } from '../finta-movimento.js';
import { corpoFinta } from './corpo-finta.js';
import { FINTA_DIETRO } from '../taratura.js';
import { fintaSenzaMotivo } from '../finta-motivo.js';
import { aperturaUscitaPortiere, bracciaAbboccate } from '../parata-portiere.js';
import { orientaManiPortiere } from './portiere-vista.js';
import { esultaParata } from './esultanza-portiere.js';
import { aggiornaNumero, muoviCorpo, incontraPalmoCambio, allinea } from './corpo.js';
import { ordinaOssa } from './ossa-vere.js';
import { manoSullaPalla } from './palla-nel-palmo.js';
import { giunturePossibili } from './giunture-possibili.js';
import { maniFuori } from './mani-fuori.js';
import { SENZA } from '../misura.js';
import { SCORCIATOIE } from './ossa-mondo.js';
import { setSeg } from './modello.js';
import { ACQUA_MOSSA, contatto } from './scena.js';
import { evento } from './acqua-eventi.js';
import { quotaSuperficie } from './sottacqua.js';
import { allPlayers, ball, fight, game, goalX, teams } from '../stato.js';
import { infoGolInDiretta, stessaIdentitaGol, TEMPI_REPLAY } from '../replay.js';
import { preparaPrimaIntenzione, shotKind } from '../tiri.js';
import { braccioMuro, braccioVerso } from '../muro.js';
import { difensoreCentro, leggiCentro } from '../centroboa.js';
import { centroAttacco } from '../entrate.js';
import { visoGiocatore } from './espressioni.js';
import { aggiornaMani, presaFintaPolso } from './mani.js';
import { puoMuoversiSuFallo } from '../gioco-fermo.js';
import { attoVista, conservaGestoVista, frustaVista, preparaGestoVista, raccordaGestoVista, residuoProtezioneVista, rotazioneProtezioneVista, scivoloLateraleVista, smussoGestoVista, tempoFrustaVista } from './gesto-vista.js';
import { raggioVistaPalla } from './dimensioni-palla.js';
import { RAPPORTO_SCALA_PRECEDENTE as scalaAtleta } from '../scala-grafica.js';
import { raccordaCatenaTiroVista } from './tiro-vista.js';
import { applicaTiroRegistrato, gestoRilancio, COSTUME_VISTA, alzaNormale, eAlzaTira, tenutaAlzaTira, spazioAlza, ALZA_TIRA_VISTA } from './tiro-plask-vista.js';
import { RILANCIO_PORTIERE, rilancioPortiere, braccioRilancio, liberoRilancio } from './rilancio-portiere.js';
import { ESULTANZA_REGISTRATA, INDICE_SCHIAFFO, INDICE_LANCIO_ACQUA, INDICE_RICHIAMO_CURVA, applicaEsultanzaRegistrata } from './esultanza-registrata.js';
import { applicaPortiereVideo, polsiPortiere } from './portiere-video.js';
import { applicaDueMani } from './due-mani-vista.js';
import { giroPresaVista, restoGiroAllArrivo, testaGiroPresa } from './giro-vista.js';
import { applicaIndietro } from './indietro-vista.js';
import { fiancoVista, pesoSulFianco, saleDalFianco } from './scivolo-vista.js';
import { lisciaArti, ARTI_LISCI } from './arti-lisci.js';
import { CORPO_LISCIO, lisciaCorpo } from './corpo-liscio.js';
import { AFFONDO_VIDEO, DUEMANI_VIDEO, LINEA_VIDEO, MARCA_VIDEO, PALLA_VIDEO, RACCOGLIE_VIDEO, DISTURBO_VIDEO, RITORNO_VIDEO, SALTA_VIDEO, accompagnaPalla, aggiornaGiunture, attornoTesta, applicaPallaVideo, giroProtezione, gambeSotto } from './palla-video.js';
import { gestoFintaVista, muroFintaVista } from './finta-vista.js';
import { MANO_SOPRA, VARIANTI_FINTA, gambeRanaVista, varianteFinta } from './finta-varianti-vista.js';
import { posaManoFianco } from './palla-a-fianco-vista.js';
import { angoloRovesciato, bracciaSulDorso, giroRovesciato, pesoSulDorso, posaScarto, sollevaRovesciato, ROVESCIATO_VISTA } from './gesti-acqua-vista.js';
import { ACQUA_RIGORE, gestoRigore, posaRigore, preparaAlza } from './rigore-vista.js';
import { palmoFinta } from './mano-finta.js';
import { faseSchiena, gestoSchiena, GIRATA_VISTA, palmoDaGomito, posaSchiena, quotaGirata } from './schiena-vista.js';
import { chiudiSpintaCentro, lottaViva } from './lotta-vista.js';
import { applicaDuello } from './duello-video.js';
import { CRAWL, bracciaDavanti, crawl } from './bracciata-vista.js';
import { posaTuffoCambio, altezzaTuffoCambio, pesoCinque } from './cambio-volante-vista.js';
//<POSE>
export const L1=0.30, L2=0.29;
export function ik(S,H,l1,l2,hint){
  let dx=H[0]-S[0], dy=H[1]-S[1], dz=H[2]-S[2];
  let d=Math.hypot(dx,dy,dz)||0.001; dx/=d; dy/=d; dz/=d;
  d=clamp(d,Math.abs(l1-l2)+0.02,l1+l2-0.004);
  const a=(l1*l1-l2*l2+d*d)/(2*d), h=Math.sqrt(Math.max(0,l1*l1-a*a));
  const k=hint[0]*dx+hint[1]*dy+hint[2]*dz;
  let px=hint[0]-dx*k, py=hint[1]-dy*k, pz=hint[2]-dz*k, pl=Math.hypot(px,py,pz);
  if(pl<0.001){ px=0; py=-1; pz=0; pl=1; }
  return [[S[0]+dx*a+px/pl*h, S[1]+dy*a+py/pl*h, S[2]+dz*a+pz/pl*h],[S[0]+dx*d,S[1]+dy*d,S[2]+dz*d]];
}
export const add3=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const mix3=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
export const ease=k=>k*k*(3-2*k);
// traiettorie della mano (rispetto alla spalla) per i diversi gesti: K = caricamento, R = rilascio, F = chiusura.
// lift = quanto la bicicletta alza il corpo; tw0/tw1 = rotazione del busto al caricamento e al rilascio;
// ind = quanto il busto va indietro caricando e avanti rilasciando (fasi del tiro, tesi Patumi)
export const HOLD=[0.05,0.40,0.12];
export const THROW={
  shot:{K:[-0.34,0.44,0.06],R:[0.42,0.54,-0.02],F:[0.46,-0.04,-0.26],lift:0.30,tw0:-0.9,tw1:0.55,ind:1},   // tiro: corpo fuori fino al petto, busto ruotato, frustata
  pass:{K:[-0.08,0.44,0.10],R:[0.36,0.44,0.02],F:[0.40,0.14,-0.08],lift:0.10,tw0:-0.12,tw1:0.12,ind:0.25},  // passaggio: gesto corto, busto quasi fermo
  lob:{K:[-0.12,0.36,0.10],R:[0.22,0.66,0.02],F:[0.34,0.44,0.0],lift:0.16,tw0:-0.3,tw1:0.2,ind:0.4},       // palombella: spinta dal basso verso l'alto
  fake:{K:[-0.34,0.44,0.06],R:[0.12,0.58,0.06],F:[0.05,0.40,0.12],lift:0.24,tw0:-0.9,tw1:-0.15,ind:0.6},  // finta: il braccio parte e si ferma
  beduina:{K:[0.30,0.0,0.20],R:[-0.35,0.45,0.25],F:[-0.45,0.10,-0.05],lift:0.16,tw0:0.3,tw1:-1.0,ind:0},   // spalle alla porta: busto e spalla ruotano all'esterno
  sciarpa:{K:[0.30,0.02,0.18],R:[-0.16,0.36,-0.30],F:[-0.34,0.22,-0.34],lift:0.16,tw0:-0.25,tw1:0.95,ind:0}, // spalle alla porta: il braccio attraversa il corpo, colpo di polso
  rovesciata:{K:[0.28,0.12,0.30],R:[-0.30,0.30,0.34],F:[-0.46,0.12,0.30],lift:0.12,tw0:0.45,tw1:-0.6,ind:0}, // rovesciata (v0.45): palla di lato, braccio teso che frusta all'indietro verso la porta
  polso:{K:[0.02,0.46,0.10],R:[0.30,0.52,0.02],F:[0.36,0.30,-0.10],lift:0.14,tw0:-0.12,tw1:0.18,ind:0.15},     // tiro di solo polso: quasi senza caricare
  torsione:{K:[-0.34,0.44,0.06],R:[0.36,0.50,-0.20],F:[0.36,-0.02,-0.38],lift:0.30,tw0:-1.05,tw1:0.95,ind:1},   // busto verso il primo palo, chiusura in diagonale
  // controfuga (sezione 4). Colonnello: la mano forte prende la palla dall'acqua, la porta vicino alla spalla e la spinge avanti.
  colonnello:{K:[0.06,0.30,0.16],R:[0.52,0.34,0.04],F:[0.58,0.16,-0.04],lift:0.04,tw0:-0.2,tw1:0.1,ind:0},
  // Schizzo (gesto di Ale): disteso, la mano forte parte indietro a pelo d'acqua e colpisce la palla di schiaffo
  schizzo:{K:[-0.26,0.02,0.34],R:[0.46,-0.04,0.04],F:[0.56,0.02,-0.18],lift:0,tw0:-0.35,tw1:0.25,ind:0}
};
const PALLA_DAVANTI=[0.62,0.08,0];     // in nuotata la palla si spinge davanti alla testa, tra le braccia
export function computePose(p,dt,t){
  const sp=Math.hypot(p.vx,p.vz), hold=ball.holder===p;
  // Una nuova ricezione interrompe il recupero del gesto precedente: il pallone
  // torna nella mano o davanti alla testa appena il giocatore riparte a nuotare.
  const act=hold&&p.act?.done?null:p.act, J={ballHand:false,ballDavanti:0,swim:false,oriz:0,dorso:0};
  let th=null,c=0,w=0,f=0;
  let wb=0;      // wb = rotazione del busto, w = braccio: il busto parte prima e il braccio segue (catena cinetica)
  if(act){ th=THROW[act.kind]||THROW.shot; c=act.wind>0?clamp(act.t/act.wind,0,1):1;
    const fr=act.frusta||0.09, tt=act.t-act.wind;
    wb=ease(clamp(tt/Math.min(fr,0.125),0,1));                 // il busto ruota in circa 125 ms (dato riportato nella tesi)
    w=ease(clamp((tt-0.25*fr)/(0.75*fr),0,1)); f=clamp((tt-fr)/0.3,0,1); }
  else if(p.charging){ const k=shotKind(p); th=THROW[k==='beduina'||k==='sciarpa'||k==='rovesciata'?k:'shot']; c=clamp(p.chargeT/0.5,0,1); }
  // quanto il corpo è disteso (lo decide la fisica: fisica.js): 0 verticale, 1 orizzontale. Tutto sfuma tra le due pose.
  const o=p.excluded&&p.alPozzetto?0:(p.oriz||0), e=ease(o);      // l'espulso nuota fino al pozzetto, poi aspetta in verticale
  const frena=(p.orizPrec||0)>o+1e-6 ? Math.sin(Math.PI*o) : 0; p.orizPrec=o;      // sta tornando verticale: remata di freno
  if(o>0.02&&(p.comparsa||game.state==='play'||game.state==='paused'||puoMuoversiSuFallo(p))) p.phase+=dt*(3.2+sp*1.9);
  const bob=Math.sin(t*2.2+p.uid)*0.02, eg=t*5.5+p.uid;

  // ================= POSA VERTICALE: bicicletta, acqua alle spalle =================
  let lift=bob, tw=0, lean=0;
  const h=ball.holder;
  // quanto la palla è vicina alla porta di questo portiere: 0 oltre metà campo, 1 dentro i 7 metri
  const vicinaGK = p.isGK ? ease(clamp((13-Math.abs(ball.x-(-12.5*p.team.dir)))/6,0,1)) : 0;
  const gkSave = p.isGK && ball.state==='flight' && ball.kind==='shot' && ball.shooter && ball.shooter.team!==p.team;
  p.parataIn=gkSave;      // per l'evento «parata» (solo disegno)
  const defUp = !hold && !p.isGK && h && h.team!==p.team && dist(p,h)<1.7;
  const muro = defUp && (h.charging || (h.act && !h.act.done && h.act.kind!=='pass'));      // l'avversario sta tirando: braccio alto a murare
  const abbocca = p.biteUntil>game.time;
  // il centrale tra i pali con l'uomo in meno (v0.56, ia.js postiInferiorita): copre il palo lungo con il braccio di quella parte
  const cl=p.copreLungo, copre = !hold && !p.isGK && !defUp && cl && game.time-cl.t<0.3 && h && h.team!==p.team && game.state==='play';
  const copreAlto = copre && (h.charging || (h.act && !h.act.done && h.act.kind!=='pass'));
  J.alzato=muro||abbocca||copreAlto; J.marca=defUp||copre;      // per l'inclinazione disegnata (posturaVista, v0.55)
  // SALTO DI PREPARAZIONE del portiere (v0.61, replay del tiro di Mandić alle Olimpiadi): mentre l'avversario carica il tiro
  // il portiere sale fuori dall'acqua con le braccia spalancate e alte, poi si allunga sulla palla. Solo disegno.
  const gkPrep = p.isGK && !hold && !gkSave && h && h.team!==p.team && game.state==='play' &&
    (h.charging || (h.act && !h.act.done && PREPARA_GK.tiri.includes(h.act.kind))) && Math.abs(h.x+12.5*p.team.dir)<PREPARA_GK.entro;
  const uscita=p.isGK&&game.state==='play'&&!game.penalty&&ball.state==='held'?aperturaUscitaPortiere(p,h):0;
  J.portiereAperto=uscita>.05;
  if(th){ lift+=th.lift*(0.8+0.2*p.stamina)*c*(1-0.8*f); tw=(th.tw0*c*(1-wb)+th.tw1*wb)*(1-f); }      // chi è stanco esce meno dall'acqua
  else if(gkPrep) lift+=PREPARA_GK.su*(1-uscita)+.18*uscita;
  else if(p.isGK) lift+=(.10*vicinaGK-.03*(1-vicinaGK))*(1-uscita)+.18*uscita;
  else if(muro) lift+=0.2;
  else if(hold||defUp) lift+=0.06;
  if(abbocca) lift+=0.28;      // ha abboccato alla finta: salta a murare a vuoto
  // passaggio in arrivo: ci si alza e si allunga la mano verso la palla
  let presa=0, pallaL=null;
  if(!th && !hold && ball.state==='flight' && ball.kind==='pass' && ball.target===p){
    const bx=ball.x-p.x, bz=ball.z-p.z, vel=Math.hypot(ball.vx,ball.vz)||1;
    presa=ease(clamp(1-Math.hypot(bx,bz)/(vel*0.45),0,1)); lift+=0.12*presa;
    pallaL=[(bx*p.fx+bz*p.fz)/VIS, ball.y/VIS, (-bx*p.fz+bz*p.fx)/VIS];
  }
  let vHip=[-0.06,-0.6+lift,lean*0.05], vChest=[0.02,-0.06+lift,lean*0.38], vHead=[0.05,0.16+lift,lean*0.44];
  if(th&&th.ind){ const ind=(-0.08*c*(1-w)+0.10*w)*(1-f)*th.ind; vChest[0]+=ind; vHead[0]+=ind*1.3; }      // busto indietro caricando, avanti rilasciando
  let sx=0.2*Math.sin(tw), sz=0.2*Math.cos(tw);
  let vSR=add3(vChest,[sx,0,sz]), vSL=add3(vChest,[-sx,0,-sz]);
  // mani che remano sott'acqua davanti al petto
  let hR=add3(vSR,[0.27+0.06*Math.sin(eg),-0.14-lift*0.6,0.07+0.09*Math.cos(eg)]), hintR=[0,-1,0.6];
  let hL=add3(vSL,[0.27-0.06*Math.sin(eg),-0.14-lift*0.6,-0.07-0.09*Math.cos(eg)]), hintL=[0,-1,-0.6];
  // dove guardano i palmi (solo disegno, corpo.js ruota avambraccio e polso): di base remano a pelo d'acqua, palmo in giù
  let nR=[0.1*Math.cos(eg),-1,0.25], nL=[-0.1*Math.cos(eg),-1,-0.25];
  if(gkPrep){ hR=add3(vSR,PREPARA_GK.mano); hL=add3(vSL,[PREPARA_GK.mano[0],PREPARA_GK.mano[1],-PREPARA_GK.mano[2]]);
    hintR=[0,-0.3,1]; hintL=[0,-0.3,-1]; nR=[1,0.15,0.25]; nL=[1,0.15,-0.25]; }      // palmi verso il tiratore
  // palla vicina: portiere pronto, gomiti piegati e larghi, mani avanti all'altezza delle spalle con i palmi verso il tiratore
  else if(p.isGK&&!hold&&vicinaGK>0.02){ hR=mix3(hR,add3(vSR,[0.24,0.10,0.24]),vicinaGK); hL=mix3(hL,add3(vSL,[0.24,0.10,-0.24]),vicinaGK);
    hintR=[-0.2,-1,0.7]; hintL=[-0.2,-1,-0.7]; nR=mix3(nR,[1,-0.1,0.15],vicinaGK); nL=mix3(nL,[1,-0.1,-0.15],vicinaGK); }
  else if(p.cinqueUntil>game.time){ hR=add3(vSR,[0.30,0.52,0.06]); hintR=[0,-0.3,1]; nR=[1,0.1,0]; lift+=0.05; }      // cambio: il «cinque» con il compagno
  else if(muro||abbocca||(defUp&&!(p.fintaC>game.time))){
    // braccio dalla parte del palo da coprire (muro.js); alto a murare quando l'avversario tira, a metà quando lo marca
    const alto=muro||abbocca, su=alto?[0.16,0.74,0.08]:[0.28,0.34,0.05];
    if(!h||h.team===p.team||braccioMuro(p,h)==='D'){ hR=add3(vSR,[su[0],su[1],su[2]]); hintR=[0,-0.3,1]; nR=[1,0.1,0]; }
    else { hL=add3(vSL,[su[0],su[1],-su[2]]); hintL=[0,-0.3,-1]; nL=[1,0.1,0]; }
  }
  else if(copre){
    const su=copreAlto?[0.16,0.74,0.10]:[0.24,0.46,0.08];
    if(braccioVerso(p,cl.lato,h.team.dir||1)==='D'){ hR=add3(vSR,su); hintR=[0,-0.3,1]; nR=[1,0.1,0]; }
    else { hL=add3(vSL,[su[0],su[1],-su[2]]); hintL=[0,-0.3,-1]; nL=[1,0.1,0]; }
  }
  else if(p.fintaC>game.time&&!hold){ hR=add3(vSR,[0.50,0.04,-0.04]); hintR=[0,-0.6,1]; nR=[0.3,-1,0]; }      // contrasto di disturbo: la mano parte verso la palla
  // v0.55 (Ale: «tengono la palla come un vassoio»): mano DIETRO la palla, palmo rivolto in avanti e un po' in su, dita aperte;
  // la palla disegnata si appoggia sul palmo (ballVistaW), la posizione di gioco p.ballW non cambia
  else if(hold&&!th){ hR=add3(vSR,HOLD); hintR=[-0.3,-0.6,1]; J.ballHand=true; nR=[0.85,0.5,0.12]; }
  if(uscita>0){
    // In uscita chiude vicino alla superficie da entrambi i lati. I giunti
    // di destinazione coincidono con l’attesa fisica del portiere al rilascio.
    hR=mix3(hR,add3(vSR,[.30,-.04,.45]),uscita);
    hL=mix3(hL,add3(vSL,[.30,-.04,-.45]),uscita);
    nR=mix3(nR,[.90,.10,.40],uscita);nL=mix3(nL,[.90,.10,-.40],uscita);
  }
  if(presa>0.01){ const v=[pallaL[0]-vSR[0],pallaL[1]-vSR[1],pallaL[2]-vSR[2]], l=Math.hypot(v[0],v[1],v[2])||1, m=Math.min(1,0.55/l); hR=mix3(hR,add3(vSR,[v[0]*m,Math.max(0.1,v[1]*m),v[2]*m]),presa); hintR=[0,-0.4,1]; }
  if(presa>0.01) nR=mix3(nR,[pallaL[0]-vSR[0],pallaL[1]-vSR[1],pallaL[2]-vSR[2]],presa);      // palmo verso la palla in arrivo
  if(th){ hL=[vSL[0]+0.36,-0.03,vSL[2]-0.10]; hintL=[0,-1,-0.4]; nL=[0,-1,-0.2]; }      // il braccio libero fa appoggio sull'acqua (a pelo d'acqua)
  const schizzo=th===THROW.schizzo;
  if(fight.active && !th){
    // braccia vive nella lotta: il difensore spinge a mani alterne sulla schiena e sul fianco del centroboa; il centroboa rema
    // dietro di sé per tenere la posizione (la mano con la palla non cambia: da lì parte il tiro)
    const wl=t*5.2+p.uid*1.3, a1=Math.sin(wl), a2=Math.sin(wl+Math.PI);
    if(p===fight.def){ hR=hold?add3(vSR,[0.36,0.14,-0.08]):add3(vSR,[0.34+0.05*a1,0.12+0.04*a1,-0.07]); hL=add3(vSL,[0.31+0.05*a2,0.02+0.05*a2,0.09]); hintR=[0,-1,0.5]; hintL=[0,-1,-0.5]; vHip[1]+=0.06; vChest[0]+=0.06; if(!hold) nR=[1,0,-0.2]; nL=[1,0,0.2]; }      // spinge con i palmi
    else if(p===fight.boa){ hL=add3(vSL,[-0.27+0.04*a1,-0.06+0.03*a2,-0.13-0.03*a1]); hintL=[0.3,-1,-0.6]; nL=[-1,-0.4,0]; if(!hold){ hR=add3(vSR,[-0.25+0.04*a2,-0.06+0.03*a1,0.13+0.03*a2]); nR=[-1,-0.4,0]; } vHip[0]-=0.08; }      // rema all'indietro
  }
  // dorso di attesa: semi-seduti sul dorso, gambe a bicicletta, braccia larghe che remano ai lati, sguardo alla palla.
  // Lo usa chi arretra piano e chi, sul perimetro, aspetta il passaggio da un compagno lontano.
  const libero = !th && !hold && !p.isGK && !defUp && !copre && !abbocca && !p.excluded && o<0.05 && !(fight.active&&(p===fight.def||p===fight.boa));
  let vuoleDorso=false;
  if(libero){
    const indietro = sp>0.22 && (p.vx*p.fx+p.vz*p.fz) < -0.3*sp;
    vuoleDorso = indietro || (!!h && h.team===p.team && p.i>=4 && sp<0.4 && dist(p,h)>3);
  }
  p.dorsoK=(p.dorsoK||0)+((vuoleDorso?1:0)-(p.dorsoK||0))*Math.min(1,dt*3);
  const d=libero?ease(p.dorsoK):0;
  if(d>0.01){
    vHip=mix3(vHip,[0.30,-0.34+bob,0],d); vChest=mix3(vChest,[-0.12,-0.09+bob,0],d); vHead=mix3(vHead,[-0.26,0.10+bob,0],d);
    vSR=add3(vChest,[0,0,0.2]); vSL=add3(vChest,[0,0,-0.2]);
    hR=mix3(hR,add3(vSR,[0.04+0.10*Math.sin(eg),-0.03,0.50+0.04*Math.cos(eg)]),d); hL=mix3(hL,add3(vSL,[0.04-0.10*Math.sin(eg),-0.03,-0.50-0.04*Math.cos(eg)]),d);
    hintR=[-0.3,-0.4,1]; hintL=[-0.3,-0.4,-1]; J.dorso=d; nR=mix3(nR,[0.2*Math.sin(eg),-1,0.5],d); nL=mix3(nL,[-0.2*Math.sin(eg),-1,-0.5],d);
  }
  // frenata: mentre il busto si raddrizza le mani spingono l'acqua in avanti
  if(frena>0.01 && !th && !hold){ hR=mix3(hR,add3(vSR,[0.44,-0.06,0.14]),frena); hL=mix3(hL,add3(vSL,[0.44,-0.06,-0.14]),frena); }

  // ================= POSA ORIZZONTALE: stile libero da pallanuoto =================
  // corpo disteso appena sotto la superficie (schiena a pelo d'acqua), testa alta, bracciata corta e frequente con
  // recupero fuori dall'acqua a gomito alto, gambe unite con battuta veloce
  const cur=p.curva||0, ph=p.phase, rollio=Math.sin(ph)*0.06+cur*0.05;      // in curva il corpo rolla verso l'interno
  // ogni tanto, nuotando, la testa si alza un attimo per guardare l'azione
  const guarda=hold?0:ease(clamp((Math.sin(t*1.7+p.uid*2.3)-0.72)/0.2,0,1));
  const oHip=[-0.50,-0.21-0.02*guarda,0], oChest=[0,-0.07+0.03*guarda,0], oHead=[0.17-0.04*guarda,0.09+0.10*guarda,0];
  const oSR=[0,-0.07-rollio,0.19], oSL=[0,-0.07+rollio,-0.19];      // la spalla del braccio in recupero sale
  // in curva la bracciata esterna è più lunga e ampia, quella interna più corta (una remata che fa da perno)
  const bracciata=(S,a,lato)=>{ const cs=Math.cos(a), sn=Math.sin(a), corta=(hold?0.8:1)*(1-0.42*clamp(cur*lato,-0.6,1));
    return sn>0 ? [add3(S,[0.10+0.42*cs*corta,-0.34*sn,lato*0.05]),[0,-0.5,lato]]                 // trazione sott'acqua
                : [add3(S,[0.10+0.42*cs*corta,-0.16*sn,lato*(0.14+(hold?0.10:0))]),[-0.25,1,lato*0.8]]; };      // recupero fuori dall'acqua, gomito alto
  const [oHR,oHintR]=bracciata(oSR,ph,1), [oHL,oHintL]=bracciata(oSL,ph+Math.PI,-1);
  const ps=ph*3;
  J.kR=add3(oHip,[-0.40,-0.03+0.05*Math.sin(ps),0.07]);  J.fR=add3(J.kR,[-0.40,0.02+0.09*Math.sin(ps+1),0]);
  J.kL=add3(oHip,[-0.40,-0.03-0.05*Math.sin(ps),-0.07]); J.fL=add3(J.kL,[-0.40,0.02-0.09*Math.sin(ps+1),0]);

  // ================= PASSAGGIO CONTINUO TRA LE DUE =================
  J.hip=mix3(vHip,oHip,e); J.chest=mix3(vChest,oChest,e); J.head=mix3(vHead,oHead,e);
  J.sR=mix3(vSR,oSR,e); J.sL=mix3(vSL,oSL,e);
  hR=mix3(hR,oHR,e); hL=mix3(hL,oHL,e);
  if(e>0.5){ hintR=oHintR; hintL=oHintL; }
  // nuoto: in trazione il palmo spinge l'acqua indietro, nel recupero esce dall'acqua di taglio, rivolto indietro e in fuori
  const palmoNuoto=(a,lato)=>Math.sin(a)>0?[-1,-0.5,lato*0.1]:[-0.6,0.25,lato*0.75];
  if(e>0.01){ nR=mix3(nR,hold?[0.2,-1,0.1]:palmoNuoto(ph,1),e); nL=mix3(nL,hold?[0.2,-1,-0.1]:palmoNuoto(ph+Math.PI,-1),e); }
  J.oriz=e; J.swim=o>0.5;
  if(hold&&!th){ J.ballHand=true; J.ballDavanti=e; }
  if(th){
    // al rilascio del tiro classico il gomito non è del tutto disteso: circa 147° nei semi-professionisti, 157° nei
    // professionisti (dati riportati nella tesi); nella tesi a gomito più disteso corrisponde palla più veloce
    let R=th.R;
    if(th===THROW.shot){ const ang=(146.7+10.8*clamp((p.st.sht-0.7)/0.3,0,1))*Math.PI/180, d=Math.sqrt(L1*L1+L2*L2-2*L1*L2*Math.cos(ang))/Math.hypot(R[0],R[1],R[2]); R=[R[0]*d,R[1]*d,R[2]*d]; }
    let off=mix3(HOLD,th.K,c); off=mix3(off,R,w); off=mix3(off,th.F,f);
    hR=add3(J.sR,off); hintR=[-0.4,-0.6,1];
    // palmo: sotto la palla caricando, verso la porta al rilascio, in giù nella chiusura
    nR=mix3(mix3([0.85,0.5,0.1],[1,0.15,0],w),[0.3,-0.9,0],f);      // v0.55: palmo dietro la palla, non sotto
    // FIN pp.14–16: il corpo minaccia la porta, il solo braccio indirizza il passaggio.
    // La posa del mancino sarà specchiata sotto: invertiamo prima l'angolo locale.
    if(th===THROW.pass && act?.aim){
      const dx=act.aim[0]-p.x,dz=act.aim[1]-p.z;
      const avanti=dx*p.fx+dz*p.fz,lato=(-dx*p.fz+dz*p.fx)*(p.mano==='S'?-1:1);
      const ang=Math.atan2(lato,avanti)*c*(1-f),ca=Math.cos(ang),sa=Math.sin(ang);
      const ruota=v=>[v[0]*ca-v[2]*sa,v[1],v[0]*sa+v[2]*ca];
      hR=add3(J.sR,ruota(off)); nR=ruota(nR); hintR=ruota(hintR);
    }
    if(th===THROW.schizzo) nR=[1,-0.3,0];      // schiaffo: palmo dritto contro la palla
    // schizzo: la mano debole tiene la palla a pelo d'acqua davanti al corpo finché la mano forte non la colpisce
    if(schizzo&&w<1){ hL=add3(J.sL,[0.44,-0.10,0.22]); hintL=[0,-1,-0.4]; nL=[0,1,0]; }      // palmo in su, sotto la palla
    if(hold && !(act&&act.done&&act.kind!=='fake')) J.ballHand=true;
  }
  // Reazione reale al gol, registrata insieme alla diretta: il marcatore alza
  // la mano soltanto a palla in rete. Nessuna modifica a nuoto, tiro o gambe.
  if(ball.inRete&&ball.shooter===p&&game.state==='stop'&&!p.excluded&&!p.isGK&&o<0.4&&
    ball.tiroReplay?.uid===p.uid&&ball.tiroReplay.numero===p.num){
    const esulta=ease(clamp((2.6-game.timer-0.06)/0.24,0,1));
    hR=mix3(hR,add3(J.sR,[0.06,0.55,0.16]),esulta);
    hintR=mix3(hintR,[-0.4,0.1,1],esulta); nR=mix3(nR,[0.2,0.8,0.3],esulta);
  }
  [J.eR,J.hR]=ik(J.sR,hR,L1,L2,hintR); [J.eL,J.hL]=ik(J.sL,hL,L1,L2,hintL);
  J.nR=nR; J.nL=nL;
  // MANCINI (sezione 4): con la palla e nei gesti la posa è quella del destro vista allo specchio (destra e sinistra
  // scambiate), quindi la palla sta e parte dalla mano sinistra
  if(p.mano==='S' && (hold||th)) specchia(J);
  return J;
}
const COPPIE=[['sR','sL'],['eR','eL'],['hR','hL'],['kR','kL'],['fR','fL'],['nR','nL']];
function specchia(J){
  for(const [a,b] of COPPIE){ const t=J[a]; J[a]=J[b]; J[b]=t; }
  for(const k of ['hip','chest','head','sL','sR','eL','eR','hL','hR','kL','kR','fL','fR','nR','nL']) if(J[k]) J[k]=[J[k][0],J[k][1],-J[k][2]];
  J.manoS=true;
}
//</POSE>
// Girata di schiena da fuori (v2.25): il corpo lo gira girata-tiro.js, il gesto si disegna in schiena-vista.js. Fuori dal blocco qui sopra, che resta com'era.
THROW.girataTiro={K:[0.10,0.02,0.52],R:[0.46,0.02,0.24],F:[0.36,-0.10,0.24],lift:0.24,tw0:0,tw1:-0.3,ind:0};
// IL CORPO GIRA SENZA STRAPPI (v1.99, Ale 26/12: «il movimento deve essere sempre fluido»). Nel gioco il fronte parte e si ferma di colpo (da fermo a 600 gradi
// al secondo in un fotogramma) e ogni tanto gira da una parte e subito dall'altra; braccia e gambe, lontane dall'asse, lo fanno vedere come uno scatto. Il corpo
// disegnato segue quel fronte come una molla smorzata: parte piano, arriva piano, e un cambio di idea di un decimo di secondo quasi non si vede. Chi ha la palla,
// chi fa un gesto, chi aspetta un passaggio e il portiere restano sul fronte esatto del gioco, perché la mano deve essere dove il gioco mette la palla.
// molla: prontezza (1/s; a 8 rad/s il disegno resta indietro di 2*8/molla rad); esatto: secondi per passare al fronte esatto (in 0,12 s il bacino di chi nuota
// faceva uno scattino ogni volta che stava per ricevere la palla), di più in proporzione se è girato oltre «ampio» rad; vicino: metri dalla palla libera entro cui il corpo è già esatto, per raccoglierla.
export const GIRO_VISTA=Object.freeze({ molla:26, esatto:0.3, ampio:1.3, vicino:1.6 });
// CHI MARCA NON FA GIRAVOLTE (v2.46, Ale 28/12: «quella giravolta che viene fatta per non perdere la marcatura non mi convince molto […] sugli altri giocatori in difesa non la
// vedo una soluzione efficace e bella da vedere»). Il fronte del gioco gira sempre dalla parte più corta: chi si volta per nuotare un metro e poi si rimette a guardare la palla
// finiva per fare un giro intero su se stesso, passando di spalle al suo uomo. Il disegno di chi difende sceglie da che parte girare: da fermo vicino al suo uomo non gli dà mai le
// spalle (passa sempre dal suo lato), e se ha appena fatto mezzo giro da una parte torna indietro da dov'è venuto. Il fronte del gioco resta quello.
// spalle: di quanto può essere girato rispetto al suo uomo (rad), vicino: entro quanti metri, nuota: assetto oltre cui sta nuotando e guarda dove va; memoria: per quanti secondi conta
// il giro già fatto: fra le due parti vince quella con cui alla fine si è girato di meno (v2.72: contando dal punto più lontano di quei secondi); quasi: oltre questo giro in tutto (rad)
// chi ha il suo uomo passato alle spalle si volta dall'altra parte, invece di girargli attorno quasi per intero; minimo: sotto questo angolo segue il gioco; cambia: vantaggio della parte già scelta (rad);
// svelto, disteso, risposta: velocità del giro (v2.72: un po' più del gioco, 8,5 e 12 contro 7,5 e 9, così resta meno tempo di spalle).
export const GIRO_MARCA=Object.freeze({ spalle:1.83, vicino:2.2, nuota:0.5, memoria:1.74, quasi:5.6, minimo:0.3, cambia:0.35, svelto:8.5, disteso:4, risposta:12 });
const mezzoGiro=a=>Math.atan2(Math.sin(a),Math.cos(a));
function fronteMarca(p,s,meta,dt,difende){
  const G=GIRO_MARCA, prima=s.h??meta; let h=meta, passo=0, scelto=false;
  if(s.k>0&&s.largo!==undefined&&(difende&&p.fronteVoluto!=null||s.o)){
    // v2.58: mentre passa al fronte esatto (la palla è lì vicino) gira dalla stessa parte da cui giroVista chiude lo scarto. Prima qui continuava per la strada lunga: le due parti
    // si allontanavano e il corpo faceva quasi un giro intero in un quarto di secondo
    passo=mezzoGiro(meta-prima); if(Math.abs(passo)>1.5&&passo*s.largo>0)passo-=Math.sign(passo)*2*Math.PI;
    scelto=Math.abs(passo)>0.03; s.verso=0;
  }else if(difende&&p.fronteVoluto!=null){
    const o=p.mesh.corpo?.pallaVideo?.uomo, voluto=-p.fronteVoluto, corto=mezzoGiro(voluto-prima), lungo=corto-(corto>0?2:-2)*Math.PI;
    // v2.72: di quanto si sarà girato in tutto con quel giro, contando dal punto più lontano degli ultimi «memoria» secondi. Prima contava solo la somma, che sfumava
    let min=s.giro, max=s.giro; for(const [,a] of s.scia){ if(a<min) min=a; if(a>max) max=a; }
    const intero=x=>x>0?s.giro+x-min:max-s.giro-x;
    if(o&&(p.oriz||0)<G.nuota&&Math.hypot(o.x-p.x,o.z-p.z)<G.vicino){      // angoli rispetto al suo uomo, fra -180 e 180: andare dall'uno all'altro passa sempre dal davanti
      // se il gioco lo vuole di spalle lo segue finché può, poi si ferma lì di fianco
      const uomo=Math.atan2(p.z-o.z,o.x-p.x), q=mezzoGiro(prima-uomo), v=mezzoGiro(voluto-uomo), g=mezzoGiro(meta-uomo), fino=Math.abs(v)>G.spalle, segue=fino&&Math.abs(g)<=G.spalle;
      passo=(!fino?v:segue?g:(q>0?1:-1)*G.spalle)-q;
      // v2.72: se l'avversario gli è passato dietro, per averlo sempre davanti farebbe un giro quasi intero: si volta dall'altra parte
      const altro=passo-Math.sign(passo)*2*Math.PI; if(!fino&&intero(passo)>G.quasi&&intero(altro)<intero(passo)) passo=altro;
      scelto=Math.abs(passo-(segue?mezzoGiro(meta-prima):corto))>1e-6;
    }else{
      const costo=x=>Math.max(Math.abs(x),intero(x))+(x*(s.verso||0)<0?G.cambia:0);
      passo=Math.abs(corto)>G.minimo&&costo(lungo)<costo(corto)?lungo:corto; scelto=passo!==corto;
    }
    s.verso=Math.abs(corto)>G.minimo?Math.sign(passo):0;
  }else{ passo=mezzoGiro(meta-prima); s.verso=0; }
  p.fronteVoluto=null;
  if(scelto||s.o){
    const max=(G.svelto-G.disteso*(p.oriz||0)*clamp(Math.hypot(p.vx,p.vz)/1.4,0,1))*dt;
    h=prima+clamp(passo*Math.min(1,dt*G.risposta),-max,max); s.o=mezzoGiro(h-meta); if(!scelto&&Math.abs(s.o)<0.03){ s.o=0; h=meta; }
  }
  s.giro+=mezzoGiro(h-prima); s.h=h; for(const q of s.scia) q[0]-=dt; while(s.scia.length&&s.scia[0][0]<=0) s.scia.shift(); s.scia.push([G.memoria,s.giro]);
  const via=s.scia[0][1]; if(via){ s.giro-=via; for(const q of s.scia) q[1]-=via; }      // si conta dal punto più vecchio ancora ricordato: il numero non cresce per tutta la partita
  return h;
}
function giroVista(p,meta,dt,nuovo,esatto,difende){
  const s=p.giroV||(p.giroV={a:meta,v:0,k:1,m:meta,d:0,o:0,giro:0,scia:[]});
  if(nuovo||!(dt>0)||dt>0.1){ s.a=s.m=s.h=meta; s.v=0; s.d=s.o=s.giro=0; s.scia.length=0; s.k=esatto?1:0; return meta; }
  const gira=Math.atan2(Math.sin(meta-s.m),Math.cos(meta-s.m))/dt; s.m=meta;                                            // quanto gira il fronte del gioco adesso
  s.k=clamp(s.k+(esatto?dt/Math.max(1,Math.abs(s.k>0?s.largo||0:mezzoGiro(s.a-meta))/GIRO_VISTA.ampio):-dt)/GIRO_VISTA.esatto,0,1);      // v2.58: chi è girato di molto ci mette di più (mezzo giro in 0,3 s era uno strappo)
  // sul fronte esatto la molla resta attaccata al gioco, con la sua velocità (media di pochi fotogrammi): quando lo lascia riparte da lì, senza gradino
  if(s.k>=1){ s.a=s.h=meta; s.v+=(gira-s.v)*0.35; s.d=s.o=s.giro=0; s.scia.length=0; return meta; }
  const h=fronteMarca(p,s,meta,dt,difende);
  const w=GIRO_VISTA.molla, e0=Math.atan2(Math.sin(s.a-h),Math.cos(s.a-h)), c=s.v+w*e0, x=Math.exp(-w*dt);      // molla smorzata critica, passo esatto
  s.a=h+(e0+c*dt)*x; s.v=(s.v-c*w*dt)*x;
  // quanto il disegno è girato rispetto al gioco; mentre passa al fronte esatto l'angolo resta dalla sua parte anche oltre mezzo giro, se no il corpo scatterebbe dall'altra
  const scarto=mezzoGiro(s.a-meta); s.largo=s.k>0&&s.largo!==undefined?s.largo+mezzoGiro(scarto-s.largo):scarto; s.d=s.largo*(1-ease(s.k));
  return meta+s.d;
}
// GOMITO CHE GIRA CON LA MANO (v1.99, Ale 26/12: «togliere i "salti" e "tremori", il movimento deve essere sempre fluido»). Quando una posa del disegno entra
// per gradi (peso k da 0 a 1) la mano si spostava per gradi ma il gomito prendeva subito il posto della posa nuova: chi smetteva di nuotare con un braccio nel
// recupero se lo trovava sotto la spalla nel fotogramma dopo (40 cm), e chi era quasi dritto e appena inclinato aveva i gomiti che seguivano la bracciata.
// Ora il gomito gira attorno alla linea spalla-mano dalla parte dov'era a quella nuova, quanto dice k; se le due parti sono opposte passa di fuori, mai
// attraverso il busto. Le lunghezze di braccio e avambraccio restano quelle. s: +1 braccio destro, -1 sinistro.
export function gomitoGraduale(S,H,prima,dopo,k,s){
  let ax=H[0]-S[0], ay=H[1]-S[1], az=H[2]-S[2]; const d=Math.hypot(ax,ay,az); if(d<1e-4||!prima) return dopo; ax/=d; ay/=d; az/=d;
  const fuori=v=>{ const x=v[0]-S[0], y=v[1]-S[1], z=v[2]-S[2], t=x*ax+y*ay+z*az; return [x-ax*t,y-ay*t,z-az*t,t]; };
  const n=fuori(dopo), o=fuori(prima), rn=Math.hypot(n[0],n[1],n[2]), ro=Math.hypot(o[0],o[1],o[2]); if(rn<1e-4||ro<1e-4) return dopo;
  const ox=o[0]/ro, oy=o[1]/ro, oz=o[2]/ro, cx=ay*oz-az*oy, cy=az*ox-ax*oz, cz=ax*oy-ay*ox;      // c: un quarto di giro da «prima» attorno alla linea
  let giro=Math.atan2((n[0]*cx+n[1]*cy+n[2]*cz)/rn,(n[0]*ox+n[1]*oy+n[2]*oz)/rn);
  if(Math.abs(giro)>2.6&&(oz*Math.cos(giro/2)+cz*Math.sin(giro/2))*s<0) giro-=Math.sign(giro)*2*Math.PI;
  const g=giro*k, cs=Math.cos(g), sn=Math.sin(g);
  return [S[0]+ax*n[3]+(ox*cs+cx*sn)*rn, S[1]+ay*n[3]+(oy*cs+cy*sn)*rn, S[2]+az*n[3]+(oz*cs+cz*sn)*rn];
}
// MANO CHE GIRA ATTORNO ALLA SPALLA (v2.00, Ale: «il braccio … letteralmente staccato dal resto del corpo», «togliere i "salti"»). Quando una posa entra per
// gradi la mano andava in linea retta da dov'era a dove la vuole la posa nuova: da dietro a davanti passava attraverso la spalla, il braccio si piegava del
// tutto e il gomito si ribaltava. Se la linea retta passa a meno di «vicino» dalla spalla (unità del corpo; «banda» = tratto in cui la correzione entra) la
// mano gira attorno alla spalla passando di fuori: cambiano per gradi la direzione (attorno alla verticale e in altezza) e la distanza dalla spalla, che resta
// fra quella di partenza e quella di arrivo. Le altre strade restano rette, identiche a prima. Fuori dai gesti (tiro, passaggio, finta, carica).
// v2.87 (Ale: «La mano entra dentro la spalla»): vale anche per chi sta per ricevere la palla. Fino alla v2.86 quella mano andava dritta, e in 5 pose su 2030
// il polso passava a meno di 20 cm dal centro della propria spalla; la mano arriva lo stesso in tempo, perché cambia la strada e non il tempo.
export const MANO_ATTORNO=Object.freeze({ vicino:0.24, banda:0.08, asse:0.1, taglio:Math.PI*0.75 });
const attorno=(S,P,s)=>{ const x=P[0]-S[0], y=P[1]-S[1], z=(P[2]-S[2])*s, o=Math.hypot(x,z); let f=Math.atan2(z,x); if(f<-MANO_ATTORNO.taglio) f+=2*Math.PI;
  return {f,t:Math.atan2(y,o),r:Math.hypot(o,y),o}; };      // f: 0 davanti, un quarto di giro = di fuori, mezzo giro = dietro; non passa mai dietro la schiena
export function manoAttorno(S,A,B,k,s){
  const M=MANO_ATTORNO, dx=B[0]-A[0], dy=B[1]-A[1], dz=B[2]-A[2], l2=dx*dx+dy*dy+dz*dz, dritta=mix3(A,B,k); if(l2<1e-6) return dritta;
  const u=clamp(((S[0]-A[0])*dx+(S[1]-A[1])*dy+(S[2]-A[2])*dz)/l2,0,1), w=ease(clamp((M.vicino-Math.hypot(A[0]+dx*u-S[0],A[1]+dy*u-S[1],A[2]+dz*u-S[2]))/M.banda,0,1));
  if(!w) return dritta;
  const a=attorno(S,A,s), b=attorno(S,B,s), wa=ease(clamp(a.o/M.asse,0,1)), wb=ease(clamp(b.o/M.asse,0,1));      // quasi sulla verticale della spalla: il «davanti» è quello dell'altra
  const fa=b.f+(a.f-b.f)*wa, fb=a.f+(b.f-a.f)*wb, f=fa+(fb-fa)*k, t=a.t+(b.t-a.t)*k, r=a.r+(b.r-a.r)*k, c=Math.cos(t);
  return mix3(dritta,[S[0]+r*c*Math.cos(f),S[1]+r*Math.sin(t),S[2]+r*c*Math.sin(f)*s],w);
}
// RACCORDO DEI GESTI ATTORNO ALLA SPALLA (v2.00). Quando comincia o finisce un gesto (gesto-vista.js) mani e gomiti andavano in linea retta dalla posa di prima a
// quella nuova. Chi passava mentre nuotava, con la mano dietro al fianco e la palla davanti alla testa, portava la mano attraverso la propria spalla: il braccio
// non ci sta e il gomito faceva fino a 60 cm in un fotogramma. Ora, se la retta passa vicino alla spalla, la mano le gira attorno di fuori (manoAttorno) e il
// gomito gira con lei attorno alla linea spalla-mano. Le altre strade restano rette. sfuma: m di scarto dalla retta oltre i quali vale tutta la correzione;
// chiaro: sotto questa parte «di traverso» il braccio è quasi verticale e non si capisce se il gomito sta sopra o sotto: lì resta la strada retta.
export const RACCORDO_ATTORNO=Object.freeze({ sfuma:0.04, chiaro:0.2 });
// da che parte della linea spalla-mano sta il gomito: angolo attorno alla linea misurato dalla verticale (0 = sopra); w: quanto è chiaro (0 se la linea è quasi verticale)
function parteGomito(S,H,E){
  let ux=H[0]-S[0], uy=H[1]-S[1], uz=H[2]-S[2]; const d=Math.hypot(ux,uy,uz); if(d<1e-4) return null; ux/=d; uy/=d; uz/=d;
  let rx=-ux*uy, ry=1-uy*uy, rz=-uz*uy; const l=Math.hypot(rx,ry,rz); if(l<1e-3) return null; rx/=l; ry/=l; rz/=l;
  const cx=uy*rz-uz*ry, cy=uz*rx-ux*rz, cz=ux*ry-uy*rx, ex=E?E[0]-S[0]:0, ey=E?E[1]-S[1]:0, ez=E?E[2]-S[2]:0;
  return {f:Math.atan2(ex*cx+ey*cy+ez*cz,ex*rx+ey*ry+ez*rz), u:[ux,uy,uz], r:[rx,ry,rz], c:[cx,cy,cz], d, w:ease(clamp(l/RACCORDO_ATTORNO.chiaro-1,0,1))};
}
function raccordoBraccia(V,da,meta,k){
  const Q=RACCORDO_ATTORNO, M=da.attorno||(da.attorno={k:2}); if(k<M.k) M.R=M.L=null; M.k=k;      // un raccordo nuovo ricomincia da capo
  for(const [l,s] of [['R',1],['L',-1]]){
    const S=V['s'+l], r=V['h'+l], h=manoAttorno(S,da['h'+l],meta['h'+l],k,s), d=Math.hypot(h[0]-r[0],h[1]-r[1],h[2]-r[2]); if(d<1e-4){ M[l]=null; continue; }
    // il gomito gira attorno alla linea spalla-mano dalla parte in cui era a quella in cui lo vuole il gesto, mentre la linea gira con la mano
    const prima=parteGomito(da['s'+l],da['h'+l],da['e'+l]), dopo=parteGomito(meta['s'+l],meta['h'+l],meta['e'+l]), mano=ik(S,h,L1,L2,[0,-1,0])[1], ora=parteGomito(S,mano,null), q=ease(clamp(d/Q.sfuma,0,1));
    V['h'+l]=mix3(r,mano,q); if(!prima||!dopo||!ora){ M[l]=null; continue; }
    const x=(L1*L1-L2*L2+ora.d*ora.d)/(2*ora.d), y=Math.sqrt(Math.max(0,L1*L1-x*x)), dove=f=>[0,1,2].map(i=>S[i]+ora.u[i]*x+(ora.r[i]*Math.cos(f)+ora.c[i]*Math.sin(f))*y);
    let giro=Math.atan2(Math.sin(dopo.f-prima.f),Math.cos(dopo.f-prima.f));
    if(M[l]!=null) giro+=2*Math.PI*Math.round((M[l]-giro)/(2*Math.PI));      // lo stesso verso per tutto il raccordo, anche se la posa nuova si muove
    else if(Math.abs(giro)>2.6&&(dove(prima.f+giro/2)[2]-S[2])*s<0) giro-=Math.sign(giro)*2*Math.PI;      // mai attraverso il busto
    M[l]=giro; V['e'+l]=mix3(V['e'+l],dove(prima.f+giro*k),q*prima.w*dopo.w*ora.w);
  }
}
// GOMITO CHE NON SALTA (v2.00, Ale: «togliere i "salti"»). A mano ferma il gomito può stare da una parte o dall'altra della linea spalla-mano, e quando due pose
// si mescolano la scelta cambiava da un fotogramma all'altro: il gomito faceva mezzo giro (fino a 50 cm) in un sessantesimo di secondo, con la mano quasi ferma.
// Ora attorno a quella linea gira al massimo «giro» rad/s, sempre dalla parte in cui ha cominciato; sotto quella velocità resta esattamente dov'era. Nei gesti
// (tiro, passaggio, finta, carica) vale solo per il braccio libero: quello della palla («gesto») ha i suoi tempi. Non vale per il portiere, le parate e il rigore. corto: sotto questo raggio (unità del corpo) il braccio è quasi
// teso e il gomito non si vede girare; mano: uno spostamento della mano più grande di così in un fotogramma è un cambio di scena, non un movimento.
export const GOMITO_GIRO=Object.freeze({ giro:16, corto:0.07, mano:0.3, incerto:2.2 });
function gomitoSenzaSalti(p,Jv,dt,libero,gesto=null){
  const M=p.gomitoV||(p.gomitoV={}), G=GOMITO_GIRO;
  for(const l of ['R','L']){
    const S=Jv['s'+l], H=Jv['h'+l], E=Jv['e'+l], m=M[l], ora=M[l]={e:null,h:H.slice(),verso:0};
    if(!libero&&l!==gesto&&m&&dt>0&&Math.hypot(H[0]-m.h[0],H[1]-m.h[1],H[2]-m.h[2])<=G.mano){
      let ax=H[0]-S[0], ay=H[1]-S[1], az=H[2]-S[2]; const d=Math.hypot(ax,ay,az)||1; ax/=d; ay/=d; az/=d;
      const fuori=v=>{ const x=v[0]-S[0], y=v[1]-S[1], z=v[2]-S[2], t=x*ax+y*ay+z*az; return [x-ax*t,y-ay*t,z-az*t,t]; };
      const n=fuori(E), o=fuori(m.e), rn=Math.hypot(n[0],n[1],n[2]), ro=Math.hypot(o[0],o[1],o[2]);
      if(d>1e-3&&ro>1e-3){
        const ox=o[0]/ro, oy=o[1]/ro, oz=o[2]/ro, cx=ay*oz-az*oy, cy=az*ox-ax*oz, cz=ax*oy-ay*ox, max=G.giro*dt;
        // gomito quasi sulla linea spalla-mano: da che parte sta non si può dire, resta dov'era
        let giro=rn<G.corto?0:Math.atan2((n[0]*cx+n[1]*cy+n[2]*cz)/rn,(n[0]*ox+n[1]*oy+n[2]*oz)/rn);
        if(rn<G.corto||Math.abs(giro)>max){
          if(Math.abs(giro)>G.incerto&&m.verso&&Math.sign(giro)!==m.verso) giro+=m.verso*2*Math.PI;      // quasi mezzo giro: continua dalla parte in cui stava già girando
          const g=clamp(giro,-max,max), cs=Math.cos(g), sn=Math.sin(g), r=Math.max(rn,G.corto);
          E[0]=S[0]+ax*n[3]+(ox*cs+cx*sn)*r; E[1]=S[1]+ay*n[3]+(oy*cs+cy*sn)*r; E[2]=S[2]+az*n[3]+(oz*cs+cz*sn)*r; ora.verso=Math.sign(g);
          const b=p.bracciaVista?.['e'+l]; if(b){ b[0]=E[0]; b[1]=E[1]; b[2]=E[2]; }
        }
      }
    }
    ora.e=E.slice();
  }
}
// v1.09 (0,27 s dalla v1.90, prima 0,3: vale anche per chi stava arretrando): il dorso disegnato esce in «uscita» secondi ed entra al massimo in «entrata» secondi (il gioco lo fa entrare più piano,
// quindi in entrata il disegno resta identico a prima). Prima usciva in un fotogramma: il busto passava da 33° all'indietro a 27° in
// avanti in circa 0,1 s (sonda-naturalezza: 41 scatti di inclinazione al minuto).
export const DORSO_VISTA=Object.freeze({ uscita:0.27, entrata:0.25 });
const DORSO_CHIAVI=['hip','chest','head','mR','mL'];
// DORSO DISEGNATO (v1.09): il peso del dorso disegnato segue quello del gioco (T.dorso) con una velocità limitata, così il corpo esce
// dal dorso in DORSO_VISTA.uscita secondi anche quando il gioco lo spegne in un fotogramma (avversario che riceve vicino, presa,
// inizio del nuoto); chi aspetta un passaggio in arrivo esce dal dorso mentre allunga la mano. Restituisce quanto il corpo disegnato
// differisce da quello del gioco, nel sistema del giocatore e dopo il passaggio tra verticale e disteso: bacino e gambe, petto e
// spalle, testa; le mani seguono le spalle e, senza gesto, la remata larga del dorso disegnato. computePose e le giunture del gioco
// (J, p.ballW) restano quelle di prima (la regione POSE è protetta dai test): qui si usano le stesse formule del dorso e, nel dorso
// del gioco, quelle della posa verticale del giocatore libero; quando il gioco ha già spento il dorso la posa verticale si ricava da T.
// v1.28 (Ale: «chi fa fallo si allontana in dorso seduto, senza staccare gli occhi dalla palla»): mentre chi ha fatto fallo arretra
// guardando la palla (regole.js targetDopoFallo) il corpo disegnato va nel dorso di attesa, anche vicino a chi ha la palla, dove il
// gioco tiene la posa di marcatura, se si allontana davvero dalla vittima; fermo, torna verticale in DORSO_VISTA.uscita s.
function arretraDopoFallo(p){
  const a=p.allontanaFallo, v=a?.vittima;
  if(!v||p.excluded||p.isGK||game.time>a.fino) return 0;
  const dx=p.x-v.x, dz=p.z-v.z, L=Math.hypot(dx,dz)||1, via=((p.vx||0)*dx+(p.vz||0)*dz)/L, fronte=(p.fx*dx+p.fz*dz)/L;
  // il dorso cresce con la distanza (pieno da 0,9 m): le gambe che vanno avanti non finiscono tra quelle di chi ha subito il fallo
  return via>0.12&&fronte<0.3?clamp((L-0.55)/0.35,0,1):0;
}
function dorsoVista(p,T,dt,t){
  const hold=ball.holder===p, act=hold&&p.act?.done?null:p.act, th=!!(act||p.charging);
  const dg=T.dorso||0, e=T.oriz||0, q=1-e, bob=Math.sin(t*2.2+p.uid)*0.02, eg=t*5.5+p.uid;
  let presa=0, pallaL=null;      // passaggio in arrivo: ci si alza e si allunga la mano verso la palla (come in computePose)
  if(!th && !hold && ball.state==='flight' && ball.kind==='pass' && ball.target===p){
    const bx=ball.x-p.x, bz=ball.z-p.z, vel=Math.hypot(ball.vx,ball.vz)||1;
    presa=ease(clamp(1-Math.hypot(bx,bz)/(vel*0.45),0,1));
    pallaL=[(bx*p.fx+bz*p.fz)/VIS, ball.y/VIS, (-bx*p.fz+bz*p.fx)/VIS];
  }
  const dPrima=p.dorsoVista??dg, dVoluto=Math.max(dg*(1-presa),th||hold?0:Math.max(arretraDopoFallo(p),pesoSulDorso(p)*(1-presa)));      // v1.84: anche smarcamento e stacco
  const dv=dVoluto>=dPrima?Math.min(dVoluto,dPrima+dt/DORSO_VISTA.entrata):Math.max(dVoluto,dPrima-dt/DORSO_VISTA.uscita);
  p.dorsoVista=dv;
  if(Math.abs(dv-dg)<=1e-4) return null;
  const Dh=[0.30,-0.34+bob,0], Dc=[-0.12,-0.09+bob,0], Dt=[-0.26,0.10+bob,0];
  // W = (1−e) × la posa verticale prima del dorso; HR, HL = le mani prima del dorso
  let W, HR, HL;
  if(dg>0){      // nel dorso del gioco: giocatore libero, senza palla e senza gesto
    const lift=bob+0.12*presa, vC=[0.02,-0.06+lift,0], vSR=add3(vC,[0,0,0.2]), vSL=add3(vC,[0,0,-0.2]);
    W={ hip:[-0.06*q,(-0.6+lift)*q,0], chest:[vC[0]*q,vC[1]*q,0], head:[0.05*q,(0.16+lift)*q,0] };
    HR=add3(vSR,[0.27+0.06*Math.sin(eg),-0.14-lift*0.6,0.07+0.09*Math.cos(eg)]); HL=add3(vSL,[0.27-0.06*Math.sin(eg),-0.14-lift*0.6,-0.07-0.09*Math.cos(eg)]);
    if(p.cinqueUntil>game.time) HR=add3(vSR,[0.30,0.52,0.06]);
    else if(p.fintaC>game.time) HR=add3(vSR,[0.50,0.04,-0.04]);
    if(presa>0.01){ const v=[pallaL[0]-vSR[0],pallaL[1]-vSR[1],pallaL[2]-vSR[2]], l=Math.hypot(v[0],v[1],v[2])||1, m=Math.min(1,0.55/l); HR=mix3(HR,add3(vSR,[v[0]*m,Math.max(0.1,v[1]*m),v[2]*m]),presa); }
  } else {      // dorso già spento dal gioco: la posa del gioco meno la parte distesa (le stesse pose orizzontali di computePose)
    const guarda=hold?0:ease(clamp((Math.sin(t*1.7+p.uid*2.3)-0.72)/0.2,0,1));
    const O={ hip:[-0.50,-0.21-0.02*guarda,0], chest:[0,-0.07+0.03*guarda,0], head:[0.17-0.04*guarda,0.09+0.10*guarda,0] };
    W={}; for(const k of ['hip','chest','head']) W[k]=[T[k][0]-e*O[k][0],T[k][1]-e*O[k][1],T[k][2]-e*O[k][2]];
    HR=T.hR; HL=T.hL;
  }
  const delta=(D,w)=>[(dv-dg)*(q*D[0]-w[0]),(dv-dg)*(q*D[1]-w[1]),(dv-dg)*(q*D[2]-w[2])], petto=delta(Dc,W.chest);
  if(th) return { hip:delta(Dh,W.hip), chest:petto, head:delta(Dt,W.head), mR:petto, mL:petto };
  // remata larga del dorso attorno alle spalle disegnate (peso dv) meno quella del gioco (peso dg); i mancini con la palla allo specchio
  const s=(T.manoS?-1:1)*Math.sin(eg), c=Math.cos(eg);
  const remata=(H,off)=>{ const r=[0,0,0];
    for(let i=0;i<3;i++){ const cv=W.chest[i]+dv*(q*Dc[i]-W.chest[i]), cg=W.chest[i]+dg*(q*Dc[i]-W.chest[i]);
      r[i]=dv*(cv+q*(off[i]-H[i]))-dg*(cg+q*(off[i]-H[i])); }
    return r; };
  return { hip:delta(Dh,W.hip), chest:petto, head:delta(Dt,W.head),
    mR:remata(HR,[0.04+0.10*s,-0.03,0.70+0.04*c]), mL:remata(HL,[0.04-0.10*s,-0.03,-0.70-0.04*c]) };
}
export const JK=['hip','chest','head','sL','sR','eL','eR','hL','hR','kL','kR','fL','fR'];
const _mano=new THREE.Vector3(),_palmo=new THREE.Vector3();
// v2.11: distanza minima (m) fra il centro della palla che non è nella mano (sull'acqua davanti a chi nuota, o pescata) e il centro della testa disegnata
const PALLA_VISO=0.28, _testaPalla=new THREE.Vector3();
const _manoCrawl=[0,0,0], _palmoCrawl=[0,0,0], _gomitoCrawl=[0,0,0];
function colpisciAcqua(es,k,dt){
  es.noccheMedio[k].getWorldPosition(_palmo).lerp(_mano,.4);
  const {x,y,z}=_palmo, altezza=y-quotaSuperficie(x,z);
  const prima=es.palmiPrima[k], precedente=prima?.y;
  // La discesa del gesto attraversa il pelo con il centro della palma.
  // La mano in appoggio, il recupero e il raccordo dopo Salta non battono l'acqua.
  const fase=es.tempo-((es.manoS?1-k:k)===0?0:.44);
  if(!es.colpiAcqua[k] && fase>=.72 && fase<=1.08 && precedente>0 && altezza<=0 && dt>0){
    const u=precedente/(precedente-altezza), cx=prima.x+u*(x-prima.x), cz=prima.z+u*(z-prima.z);
    const cy=quotaSuperficie(cx,cz);
    // Velocità rispetto all’onda lungo la normale locale. Il getto segue la
    // componente orizzontale della palma e parte nel punto interpolato di contatto.
    const sx=(quotaSuperficie(cx+.02,cz)-quotaSuperficie(cx-.02,cz))/.04;
    const sz=(quotaSuperficie(cx,cz+.02)-quotaSuperficie(cx,cz-.02))/.04;
    const velocita=(precedente-altezza)/(dt*Math.hypot(1,sx,sz)), [min,max]=ESULTANZA_REGISTRATA.schiaffo;
    if(velocita>min){
      const dx=x-prima.x,dz=z-prima.z,d=Math.hypot(dx,dz)||1;
      const gocce=evento('colpoPalmo',cx,cy,cz,clamp((velocita-min)/(max-min),.25,1),dx/d,dz/d);
      es.colpiAcqua[k]={tempo:es.tempo-dt*(1-u),x:cx,y:cy,z:cz,velocita,gocce};
    }
  }
  (es.palmiPrima[k]??=new THREE.Vector3()).set(x,altezza,z);
}
// Il getto parte dalla palma che solleva l'acqua. La successiva remata
// di appoggio non rilancia le gocce, nemmeno attraverso pausa o replay.
function sollevaAcqua(es,k,dt){
  es.noccheMedio[k].getWorldPosition(_palmo).lerp(_mano,.4);
  const {x,y,z}=_palmo, altezza=y-quotaSuperficie(x,z), prima=es.palmiPrima[k];
  if(!es.colpiAcqua[k] && es.tempo>=.64 && es.tempo<1.23 && prima?.y<0 && altezza>=0 && dt>0){
    const u=-prima.y/(altezza-prima.y), cx=prima.x+(x-prima.x)*u, cz=prima.z+(z-prima.z)*u;
    const velocita=(altezza-prima.y)/dt, dx=(x-prima.x)/dt, dz=(z-prima.z)/dt;
    const cy=quotaSuperficie(cx,cz);
    const gocce=evento('lancioAcqua',cx,cy,cz,clamp(velocita/2.5,0,1),dx,dz);
    es.colpiAcqua[k]={tempo:es.tempo-dt*(1-u),x:cx,y:cy,z:cz,velocita,gocce};
  }
  (es.palmiPrima[k]??=new THREE.Vector3()).set(x,altezza,z);
}
const _normalePresa=new THREE.Vector3(), _scalaPresa=new THREE.Vector3(), _quaternionePresa=new THREE.Quaternion();
// POSTURA DISEGNATA IN NUOTATA (solo disegno: le giunture del gioco, da cui parte la palla, restano quelle di computePose).
// Nel crawl da pallanuoto la testa e le spalle stanno fuori dall'acqua e il corpo è inclinato: bacino e gambe scendono.
// Le giunture del corpo disegnato vengono quindi alzate di SU_NUOTO (testa e spalle a pelo d'acqua) e la parte bassa
// (bacino, ginocchia, piedi) ruota verso il basso di INCLINA_NUOTO attorno alle spalle; tutto in proporzione a quanto il
// corpo è disteso, quindi da verticale non cambia nulla e il passaggio resta continuo.
const SU_NUOTO=0.09, INCLINA_NUOTO=0.12, BASSI=['hip','kL','kR','fL','fR'];
// CORPO INCLINATO ANCHE DA VERTICALI (v0.55, Ale: «chi sta dritto in acqua è un corpo inerme, non riesce a muoversi; sei sempre
// mezzo inclinato per coprire più spazio con gambe e mani, come un polpo»): bacino e gambe vanno indietro rispetto alle spalle,
// di più per chi difende sull'uomo; quasi dritti solo per tirare, murare o parare. Smussato nel tempo. Solo disegno.
export const INCLINA_VERT={ base:0.42, marca:0.62, gesto:0.12, portiere:0.12 };
// LOTTA AL CENTRO (v0.55, Ale: «l'attaccante è di spalle alla porta e si appoggia al petto del difensore; i due spingono in direzioni
// opposte, l'attaccante all'indietro e il difensore in avanti»): con il difensore DIETRO il centroboa, il centroboa si inclina
// all'indietro verso di lui e il difensore in avanti verso il centroboa, e i busti si avvicinano fino al contatto (spostamento
// della sola parte alta verso l'avversario, LOTTA.contatto). In anticipo (difensore davanti) entrambi si inclinano l'uno verso
// l'altro. Solo disegno: posizioni e lotta del gioco invariate.
// I corpi non si compenetrano (v0.55, Ale: «va bene stare vicini ma non ci si può fondere»): la parte alta si avvicina solo fino a
// LOTTA.schiena tra i centri se l'avversario è dietro (petto contro schiena) e LOTTA.faccia se è davanti (teste e visi in mezzo).
export const PALLA_FUORI=(0.36-0.1106)*scalaAtleta+raggioVistaPalla;
export const LOTTA={ indietro:0.5, avanti:0.7, contatto:0.17, schiena:0.5, faccia:0.7 };
function lottaVista(p){
  if(!fight.active||(p!==fight.boa&&p!==fight.def)) return null;
  const o=p===fight.boa?fight.def:fight.boa; if(!o) return null;
  const dx=o.x-p.x,dz=o.z-p.z,l=Math.hypot(dx,dz)||1, av=(dx*p.fx+dz*p.fz)/l, la=(-dx*p.fz+dz*p.fx)/l;
  // ciascuno fa metà della strada fino alla distanza minima (mai oltre LOTTA.contatto): petto contro schiena se uno dei due ha
  // l'altro alle spalle, altrimenti faccia a faccia
  const dietroUno=av<0||((o.fx*-dx+o.fz*-dz)/l)<0, minimo=dietroUno?LOTTA.schiena:LOTTA.faccia;
  // chi è già mezzo disteso (difensore di traverso) ha la testa in avanti: la spinta di contatto cala con l'assetto
  const spinta=Math.min(LOTTA.contatto,Math.max(0,(l-minimo)/2))*(1-Math.max(p.oriz||0,o.oriz||0));
  // inclinazione verso l'avversario: se è davanti ci si inclina in avanti (iv positivo), se è dietro all'indietro (iv negativo)
  const verso=av>=0?1:-1, iv=verso>0?(p===fight.def?LOTTA.avanti:INCLINA_VERT.marca):-LOTTA.indietro;
  return { iv:iv*Math.abs(av)+INCLINA_VERT.base*(1-Math.abs(av)), sx:av*spinta, sz:la*spinta };
}
// regola generale: due giocatori più vicini di CORPI_MIN (centro a centro) allontanano ciascuno la propria parte alta di metà della
// differenza, nel sistema del giocatore. Così testa, spalle e braccia non si fondono anche quando il gioco li mette molto vicini.
export const CORPI_MIN=0.56, SPINTA_SMUSSO=9;      // v1.19: velocità (1/s) con cui la spinta della lotta cambia
function separaVista(p){
  let sx=0, sz=0;
  for(const q of allPlayers){ if(q===p||q.excluded) continue;
    const dx=p.x-q.x, dz=p.z-q.z, d=Math.hypot(dx,dz); if(d>=CORPI_MIN) continue;
    const u=d>1e-3?[dx/d,dz/d]:[p.fz,-p.fx], m=(CORPI_MIN-d)/2;
    sx+=(u[0]*p.fx+u[1]*p.fz)*m; sz+=(-u[0]*p.fz+u[1]*p.fx)*m; }
  return sx||sz?[sx,sz]:null;
}
function inclinazioneVerticale(p,T,dt){
  const L=lottaVista(p), sep=separaVista(p);
  // v1.19 (Ale: «molto scattose»): la spinta verso l'avversario cambia con gradualità. La distanza minima passa da LOTTA.schiena a
  // LOTTA.faccia quando uno dei due smette di avere l'altro alle spalle, e la parte alta del corpo saltava fino a 8 cm in un
  // fotogramma (sonda-lotta-vista: testa del marcatore oltre 4 cm in un fotogramma 24 volte al minuto, gli altri 1,7)
  // (la separazione tra corpi resta immediata: è quella che li tiene fuori l'uno dall'altro)
  const P=p.lottaSmussata||[0,0], ks=1-Math.exp(-dt*SPINTA_SMUSSO), Lx=P[0]+((L?L.sx:0)-P[0])*ks, Lz=P[1]+((L?L.sz:0)-P[1])*ks;
  p.lottaSmussata=L||Math.hypot(Lx,Lz)>1e-4?[Lx,Lz]:null;
  p.lottaSpinta=p.lottaSmussata||sep?[Lx*!!p.lottaSmussata+(sep?sep[0]:0),Lz*!!p.lottaSmussata+(sep?sep[1]:0)]:null;
  // Al fischio si alzano soltanto gli attori del fallo; gli altri conservano l'assetto utile al movimento.
  const tiro=ball.holder===p&&(p.charging||(p.act&&!p.act.done)), voluta=game.state!=='play'&&!puoMuoversiSuFallo(p)?0:L&&!tiro?L.iv:p.isGK?INCLINA_VERT.portiere:(T.alzato||tiro)?INCLINA_VERT.gesto:T.marca?INCLINA_VERT.marca:INCLINA_VERT.base;
  const k=1-Math.exp(-dt*6); p.inclVert=(p.inclVert??voluta)+(voluta-(p.inclVert??voluta))*k; return p.inclVert;
}
// v2.00: molla = prontezza (1/s) con cui l'assetto disegnato segue quello del gioco: 26 = circa 0,08 s di ritardo, come le giunture (16/s = 0,06 s).
// pronto: chi ha la palla, fa un gesto o sta per riceverla non può arrivare in ritardo (la mano che va incontro alla palla ha i tempi del volo): il suo assetto
// disegnato si muove proprio come quello del gioco, e la distanza che aveva nel momento in cui è diventato «pronto» si chiude da sola con prontezza «torna»
export const ASSETTO_VISTA=Object.freeze({ molla:26, torna:40 });
function assettoVista(p,e,dt,subito,pronto=false){
  const s=p.assettoV||(p.assettoV={e,v:0,r:e,vr:0,pronto});
  if(subito||!(dt>0)){ s.e=s.r=e; s.v=s.vr=0; s.pronto=pronto; return e; }
  // v: velocità dell'assetto disegnato se è libero, della sua distanza da quello del gioco se è pronto; quando cambia si converte e prosegue come andava
  if(pronto!==s.pronto){ s.v+=pronto?-s.vr:s.vr; s.pronto=pronto; }
  const w=pronto?ASSETTO_VISTA.torna:ASSETTO_VISTA.molla, d=pronto?s.e-s.r:s.e-e, b=s.v+w*d, ex=Math.exp(-w*dt);      // molla smorzata al limite, passo esatto
  s.vr=(e-s.r)/dt; s.r=e; s.e=e+(d+b*dt)*ex; s.v=(s.v-w*b*dt)*ex;
  return s.e=clamp(s.e,0,1);
}
function posturaVista(p,J,e,iv=0){
  if(e<0.001&&Math.abs(iv)<0.001&&!p.lottaSpinta) return J;
  const V=p.Jv||(p.Jv={}), su=SU_NUOTO*e, a=INCLINA_NUOTO*e-iv*(1-e), ca=Math.cos(a), sa=Math.sin(a);
  const cx=(J.sL[0]+J.sR[0])/2, cy=(J.sL[1]+J.sR[1])/2;
  for(const k of JK){ const q=J[k], v=V[k]||(V[k]=[0,0,0]); v[0]=q[0]; v[1]=q[1]+su; v[2]=q[2]; }
  for(const k of BASSI){ const q=J[k], v=V[k], dx=q[0]-cx, dy=q[1]-cy; v[0]=cx+dx*ca-dy*sa; v[1]=cy+dx*sa+dy*ca+su; }
  // lotta al centro: la parte alta va verso l'avversario fino al contatto (spalle, testa, braccia; il bacino la metà)
  const S=p.lottaSpinta;
  if(S){ for(const k of JK){ const f=k==='hip'?0.5:BASSI.includes(k)?0:1, v=V[k]; v[0]+=S[0]*f; v[2]+=S[1]*f; } }
  return V;
}
// Layer soltanto visuale: J e p.ballW conservano la posa fisica e gli stessi
// istanti di rilascio. Il gomito caricato è piegato, poi busto, braccio e polso
// accelerano in successione senza aggiungere un'attesa al comando.
export const PALMO_PALLA=[0.85,0.5,0.1];
// v0.61: alzata del tiro da fuori (unità del corpo, ×1,45 = metri: 0,12 = 17 cm in più) da ALZATA_TIRO.da metri dalla porta,
// piena dopo altri ALZATA_TIRO.rampa metri; salto di preparazione del portiere (su, mani rispetto alle spalle, entro quanti metri)
export const ALZATA_TIRO={ su:0.12, da:5, rampa:2 };
// v1.79 TIRO FINO AL COSTUME (Ale, con una sua foto del 2013: «il giocatore per tirare sale fino al costume»): chi tira a piena potenza con
// il tempo e lo spazio per farlo esce dall’acqua fino al costume, con il braccio teso indietro. «su» quanto sale in più il corpo (unità del
// corpo; il limite del bacino e il braccio sono COSTUME_VISTA in tiro-plask-vista.js), «da»/«rampa» distanza dalla porta, «spazio» metri dall’avversario più vicino fra cui passa da niente a tutto, «fiato» stamina, «potenza» carica del
// tiro di chi gioca. Chi è marcato, stanco, vicino alla porta o tira di polso resta basso come prima. Solo disegno.
export const TIRO_COSTUME=Object.freeze({ su:0.17, da:4.5, rampa:1.5, spazio:[1.0,1.7], fiato:[0.3,0.55], potenza:[0.55,0.85] });
const rampa=(v,[a,b])=>ease(clamp((v-a)/(b-a),0,1));
// quanto è lontano l'avversario che sta davanti a chi tira, lungo il tiro (m; 9 se non c'è): nell'alza e tira decide quanto si allunga il braccio
// libero e quanto ci si lascia cadere in avanti dopo lo stacco
function avversarioDavanti(p){
  let avanti=9; for(const q of allPlayers) if(q.team!==p.team&&!q.excluded&&!q.assente&&!q.isGK){ const dx=q.x-p.x, dz=q.z-p.z, lungo=dx*p.fx+dz*p.fz; if(lungo>0&&Math.abs(dx*p.fz-dz*p.fx)<0.8) avanti=Math.min(avanti,lungo); }
  return avanti;
}
// quota di TIRO_COSTUME per questo tiro: si decide alla partenza del gesto e non cambia fino alla fine
export function quotaCostume(p,a){
  if(a.costume!==undefined) return a.costume;
  if(p.isGK||a.caricaRigore!=null) return a.costume=0;      // il rigore ha il suo gesto (rigore-vista.js)
  const C=TIRO_COSTUME, porta=Math.hypot(12.5*p.team.dir-p.x,p.z); let vicino=9;
  // v2.23: nell'alza e tira si sale fino al costume anche con il difensore addosso (è lui che ha appena fatto fallo)
  if(eAlzaTira(p,a)){
    a.alzaAvanti=avversarioDavanti(p);
    return a.costume=rampa(p.stamina??1,C.fiato);      // conta solo il fiato: è un gesto solo, anche lasciando TIRO presto
  }
  if(a.alzaTira) return a.costume=0;      // v2.78: l'alza e tira di tutti gli altri è il gesto del rigore, che sale da solo
  for(const q of allPlayers) if(q.team!==p.team&&!q.excluded&&!q.assente) vicino=Math.min(vicino,Math.hypot(q.x-p.x,q.z-p.z));
  return a.costume=rampa(porta,[C.da,C.da+C.rampa])*rampa(vicino,C.spazio)*rampa(p.stamina??1,C.fiato)*(a.potenza?rampa(a.potenza,C.potenza):1);
}
// v2.17 RILANCIO DEL PORTIERE (rilancio-portiere.js): tutto il corpo sale insieme e il bacino può arrivare vicino al pelo dell'acqua; ginocchia e piedi
// restano sotto come sempre. Lo schizzo ai fianchi è quello del tiro fino al costume. Solo disegno.
function alzaRilancio(p,V,T){
  const c=rilancioPortiere(p,game.time,T.oriz||0); if(!(c>0)) return;
  const R=RILANCIO_PORTIERE, s=p.rilancioVista;
  for(const j of JK) V[j][1]+=R.su*c;
  T.rilancio=c; T.costume=Math.max(T.costume||0,c*R.quota/COSTUME_VISTA.quota);
  if(c>0.45&&s&&!s.schizzo&&s.giu===null){ s.schizzo=true; evento('costume',p.x-p.fx*0.22,0,p.z-p.fz*0.22,clamp(s.quota,0.3,1),-p.fx,-p.fz); }
}
// salita durante la carica e l’inizio della frusta, poi giù con il braccio: 0 → 1 → 0 nel tempo del gesto
export function tempoCostume(a){
  const su=Math.max(0.11,a.wind+a.frusta*0.5), giu=a.wind+a.frusta, da=a.potenza?0:Math.min(0.08,su*0.35);      // da fermo prima ci si raddrizza, poi si sale
  return ease(clamp((a.t-da)/(su-da),0,1))*(1-0.35*ease(clamp((a.t-su)/Math.max(0.01,giu-su),0,1)))*(1-ease(clamp((a.t-giu)/0.30,0,1)));
}
// TIRO IN AVANTI (v1.49, Ale): tiri verso la porta in cui il corpo, dopo il rilascio, va solo in avanti; busto = rotazione del busto
// al rilascio (rad, come il tiro normale dalla v0.55). Beduina, sciarpa e rovesciata (di spalle) hanno la loro rotazione.
export const TIRO_AVANTI=Object.freeze({ tiri:Object.freeze(['shot','torsione','polso','lob','colonnello','schizzo']), busto:0.035 });
// v1.60 (Ale: «rimane con le braccia alzate un sacco di tempo in modo innaturale»; fotogrammi di Serbia–Italia 2026): mentre
// l'avversario carica o finta il portiere resta basso, petto in avanti e mani aperte sull'acqua; sale solo quando la palla parte.
// Prima saliva subito (su 0,2) con le braccia spalancate e alte (mano 0,12 / 0,36 / 0,40) e le teneva così per tutta la carica.
export const PREPARA_GK={ su:0.15, mano:[0.22,-0.02,0.40], entro:10, tiri:['shot','torsione','polso','lob','beduina','sciarpa','rovesciata','colonnello','schizzo','girataTiro'] };
// ACCOMPAGNAMENTO dopo il rilascio (v0.55, Ale: «non gli sta dando uno schiaffo, è un accompagnamento»): la mano continua verso il
// bersaglio con il braccio quasi disteso, all'altezza del petto, palmo verso la porta e dita che puntano dove va la palla; poi
// scende piano (rientra). Prima la mano finiva sotto la spalla e attraverso il corpo con il palmo in giù. Solo disegno.
// v0.63: palombella con il gomito appena piegato (circa 155°) nell'accompagnamento; prima il braccio restava teso come un bastone
// v1.49 (Ale: «quando un giocatore tira il movimento del corpo non si deve chiudere né a destra né a sinistra … al massimo il corpo va
// in avanti»): anche nella torsione la mano accompagna in avanti come nel tiro normale (prima finiva 20 cm verso l'altra spalla).
export const ACCOMPAGNA={ shot:[0.54,0.20,-0.08], torsione:[0.54,0.20,-0.08], polso:[0.46,0.30,-0.04], pass:[0.48,0.26,-0.02], lob:[0.38,0.43,0.0] };
// passaggio di lato (v0.63): quota dell'angolo verso il compagno fatta girando il busto (opposto = dalla parte opposta al braccio che
// passa, stesso = dalla sua parte), giro massimo del busto e della testa (rad)
export const PASSAGGIO_VISTA={ opposto:0.7, stesso:0.35, max:1.1, testa:1.3 };
// La forma è scelta una volta per gesto. La traiettoria si costruisce in finta-vista.js.
const formeFinta=new WeakMap();      // una forma per ogni gesto di finta (la memoria è del disegno, non del giocatore)
export function formaFinta(p,a){
  let f=formeFinta.get(a); if(f) return f;
  // solo per i fogli di foto e le prove (strumenti/finte-forme-foglio.mjs, tests/finte-v085.mjs, tests/finta-fluida-v076.mjs): una
  // forma scelta a mano (la larghezza vale anche per i tempi, tiri.js)
  const forzata=typeof window!=='undefined'?window.__formaFinta:null;
  // v0.87: il braccio è quello del marchio di fabbrica del giocatore (firmaFinta), FINTA_FIRMA.braccio volte su 100
  const mio=firmaFinta(p.scheda).piegato;
  const st=FINTE[a.stileFinta||stileFinta(p.scheda)]||FINTE.larga;
  // v1.11: la finta mista decide il braccio a ogni finta nel gioco (a.piegato: piegato nella stretta, teso nella larga); quella di solo
  // polso resta sempre a braccio teso; negli stili descritti da Ale (braccioFisso: larga, a raffica, dietro la testa) il braccio del
  // marchio di fabbrica vale in ogni finta
  const piegato=forzata?.piegato??(st.soloPolso?false:a.piegato??(st.braccioFisso||rndGrafica()<FINTA_FIRMA.braccio?mio:!mio));
  // Fissato all'avvio: se il portatore ruota di profilo durante la finta,
  // la mano continua verso lo stesso lato del suo corpo.
  const verso=Math.sign((p.fintaLatoGesto||0)*p.fx)*(p.mano==='S'?-1:1);
  f={ largo:a.largo??forzata?.largo??.5, piegato, verso };
  // v2.10: la variante presa dai video (finta-varianti-vista.js), scelta una volta per gesto dall'atleta e da quante finte di quello stile ha già
  // mostrato. Una forma scelta a mano (strumenti e prove) resta il disegno di sempre, a meno che chieda lei una variante. Una variante che apre il
  // braccio di lato non si usa quando la finta del gioco va dall'altra parte (il portiere si sposta verso quel palo): lì resta il disegno di sempre.
  const variante=forzata?forzata.variante:varianteFinta(p.scheda,a.stileFinta||stileFinta(p.scheda),piegato);
  f.variante=VARIANTI_FINTA[variante]&&!(VARIANTI_FINTA[variante].diLato&&verso<0)?variante:null;
  a.varianteVista=f.variante;      // solo un'etichetta del disegno sul gesto (come a.angVista): la leggono prove e sonde
  formeFinta.set(a,f); return f;
}
// ricezione (v0.63): chi aspetta un passaggio gira la testa verso la palla in volo, fino a RICEZIONE_TESTA rad
export const RICEZIONE_TESTA=1.2;
// Piccolo cedimento della mano dopo la presa: il raccordo di ricezione conserva
// il moto principale; questo accenno non deve diventare un secondo caricamento.
export const RICEZIONE_VISTA=Object.freeze({durata:0.18,peso:0.35});
// fine di passaggio e palombella (v0.63): dove torna la mano, rispetto alla spalla (in acqua, di lato, come per remare)
export const FINE_LEGGERO=[0.18,-0.12,0.38];
// PESCA DELLA PALLA DALL'ACQUA (v0.63, punto 9: Mandić nel video di Ale): durata massima (s, al massimo 0,8 della carica del gesto),
// fasi (la mano arriva sulla palla, ci passa sotto, la porta su) e dove la porta: di lato, all'altezza della spalla. Dalla v2.87 chi pesca la palla
// nuotando ci tiene la mano sopra finché è in acqua (PESCA_PETTO, più sotto)
export const PESCA={ durata:0.32, arriva:0.32, sotto:0.52, spalla:[0.06,0.16,0.27] };
// v1.09: la palla lascia l'acqua per andare nella mano da quando la mano arriva sopra fino alla fine della pesca (prima solo mentre la
// mano passava sotto, un quinto della pesca: in un passaggio partito nuotando, 0,03 s, e la palla saltava di 27 cm in un fotogramma)
const pescaPalla=u=>u<PESCA.arriva?1:1-ease(clamp((u-PESCA.arriva)/(1-PESCA.arriva),0,1));
// PALLA DAVANTI AL PETTO (v2.87, Ale: «o la prende con la sinistra e poi la passa alla destra, oppure ruota il corpo verso la palla»). Chi nuota con la palla e
// passa a un compagno che ha dietro: il gioco gira il suo fronte verso il compagno subito (60° in quattro fotogrammi), ma il busto disegnato lo tengono indietro
// i movimenti dei video (palla-video.js: un corpo non si volta di colpo) e arriva in due decimi. La palla in acqua da pescare stava sul fronte del gioco:
// scappava di lato di mezzo metro a 7,5 m/s mentre il petto era ancora dritto, la mano le correva dietro attraverso il petto fino alla spalla opposta e la
// palla tornava passando dentro la testa. Ora la palla resta davanti al petto disegnato com'era quando il gesto è partito (gira solo di quanto gira la linea
// delle spalle) e il polso della mano che tira viene portato lì all'ultimo passo, sulle ossa già mosse. Il corpo resta verso la palla, la mano la prende
// davanti e il busto finisce di girare con la palla in mano.
// corta: m fra le spalle viste da sopra sotto cui il petto non dice un verso (resta l'ultimo); spenta: solo per le prove, a «vero» torna tutto com'era
// MANO SOPRA LA PALLA (Ale, 31/12, sulla foto della pesca: «La mano va sopra la palla e non sotto»). Prima la mano arrivava sopra, scendeva sotto la palla ancora
// in acqua e poi la alzava. Ora ci arriva sopra e ci resta finché la palla è sull'acqua; mentre la alza le gira attorno dalla parte di fuori (il palmo guarda
// in dentro) e finisce sotto quando la palla è già su, accanto alla spalla.
// dentro: parte dell'alzata in cui il palmo guarda in dentro;
// fuori: quanto la palla parte di lato prima di tornare indietro (0 = in linea retta, 1 = tutto); alta, sfuma: la palla che al via del gesto è ancora in mano
// sopra l'acqua (chi la stava appoggiando e cambia idea) non è da pescare: sopra «alta» m tutto resta com'era, sotto alta − sfuma vale tutta la regola nuova
// alza: da che punto della pesca la palla comincia a salire, a ora fissa (più tardi di così deve salire troppo in fretta: oltre 20 cm a fotogramma nel tiro,
// `npm run naturalezza`). La palla fa la sua strada, in acqua e poi su fino a dove la tiene la posa, che la mano ci sia o no: se la aspettasse, in un gesto
// di due decimi le correrebbe dietro. presa, presaSotto: la mano ha la palla quando il polso è a meno di «presa» m dal suo posto e, finché la palla è in
// acqua, non più basso di «presaSotto» m; passa: in quanta parte della pesca, da lì, la palla disegnata passa dalla sua strada al palmo.
// La mano va verso la palla come una molla smorzata, senza strappi (molla: quanto è svelta, 1/s; spinta: m/s² al massimo; passo: m/s al massimo): portata lì
// di colpo faceva 30 cm a fotogramma e il gomito saltava da una parte all'altra (`npm run fluido`). arco, arcoDa: finché gira attorno alla spalla la mano
// sta più alta di «arco» rad (tutto oltre «arcoDa» m di giro che manca), così scende sulla palla da sopra. polo: da che parte tende il gomito (avanti, su, di
// fuori, nel verso del petto); gira, giraSpinta, giraPasso: la molla che ce lo porta (1/s, rad/s², rad/s): il lato del gomito si porta da un fotogramma
// all'altro, perché un lato fisso non vuol dire niente quando il braccio gli è in linea (mano al fianco) e lì il gomito girava di colpo;
// giro: sotto questa distanza dalla spalla il giro della mano attorno alla spalla si conta come se fosse a questa distanza
export const PESCA_PETTO={ corta:0.12, dentro:0.4, fuori:1, alta:0.26, sfuma:0.14, alza:0.44, presa:0.08, presaSotto:0.03, passa:0.2,
  molla:45, spinta:300, passo:9, arco:0.45, arcoDa:0.35, polo:Object.freeze([0,1,0.5]), gira:30, giraSpinta:600, giraPasso:14, giro:0.30, spenta:false };
const pescaAcqua=pe=>clamp((PESCA_PETTO.alta-pe.Pl[1])/PESCA_PETTO.sfuma,0,1);
// quanto la palla è salita dall'acqua: da «alza» alla fine della pesca
const pescaSale=u=>ease(clamp((u-PESCA_PETTO.alza)/(1-PESCA_PETTO.alza),0,1));
// v2.88 IL BRACCIO DI CHI ALZA LA PALLA DAL NUOTO E LA PASSA. Mentre la alzava e la caricava il gomito finiva DIETRO la spalla e sopra la mano, con la mano
// girata per conto suo (palmo in dentro, dita in avanti): avambraccio girato oltre 110° in 29 passaggi su 30, e la palla fra la mano e la testa (Ale, sui
// fotogrammi del caricamento: «non credo che sia tanto naturale», «anche questa non ha senso»). Ora per chi passa (nel verso del petto: avanti, su, di fuori):
// - il gomito sta SOTTO la linea spalla-mano, come Ale l'ha corretto per la palla tenuta in alto: dalla parte alta del recupero (PESCA_PETTO.polo) scende di
//   lato e sotto («sotto») nella prima parte «entra» della salita della palla, e negli ultimi «lancio» secondi prima del rilascio passa avanti («guida»: il
//   gomito guida il lancio); vicino: sotto questa distanza (m) del polo dalla linea spalla-polso la parte conta meno; gira, giraPasso: la molla che ce lo
//   porta (1/s, rad/s), più svelta di quella della pesca;
// - il polso non va dietro il busto DISEGNATO (polsoDavanti: il piano per la spalla, «dietroMano» m, arrotondato in «morbido» m): la posa lo porta dietro la
//   testa come da dritti, ma chi si alza dalla nuotata ha il busto ancora inclinato in avanti e il braccio dovrebbe girare in fuori oltre il possibile
//   (fino a 150° contro i 100 di una persona); così la palla sale accanto alla testa invece che dietro;
// - la mano la decide il braccio: dita lungo l'avambraccio, palmo dalla parte naturale del gomito (avambraccio non girato), girato di non più di «palmo»
//   rad verso la palla (in giù finché l'avambraccio è disteso in avanti, verso il compagno quando è dritto in su); polso indietro di «dietro» rad a palla
//   alta (la mano sotto la palla), che si chiude in avanti («chiude» rad) negli ultimi «scatta» secondi; piano: sotto questa parte dell'avambraccio nel
//   piano del lancio il palmo resta dalla parte naturale;
// - segue: finché la palla fa la sua strada (non è ancora nel palmo) la mano si gira (di non più di «segue» rad) per tenerla nel palmo anche quando il
//   polso, che la segue come una molla, è in ritardo: se no per tre o quattro fotogrammi la palla stava sotto il polso e le dita in aria. Del tutto con
//   il polso a meno di «seguePiena» m dal centro della palla, per niente oltre «segueDa». Sempre dentro quello che una mano
//   può fare (manoPossibile: avambraccio girato di non più di «giroMax», polso di lato «lato», in avanti «avanti»; rad);
// - alzata: la palla di chi passa finisce di salire a questa parte della pesca (1,2; negli altri gesti a 1): deve arrivare fino a una mano tenuta di
//   lato, più lontano di prima, e in meno tempo frenava di colpo (la prova `naturalezza` misurava 17,9 cm di sbalzo; limite 17);
// - lascia: secondi per tornare al braccio della posa dopo che la palla è partita (il gomito gira attorno alla linea spalla-polso, il polso non si sposta).
// Il tempo resta quello di prima; la palla segue il palmo. `npm run passa-nuoto` rimette il difetto con `spento`.
export const BRACCIO_PASSA={ alzata:1.2, sotto:Object.freeze([0.2,-0.5,1]), entra:0.5, guida:Object.freeze([1,0.2,0.5]), lancio:0.12, vicino:0.08, gira:40, giraPasso:22, dietroMano:-0.04, morbido:0.04,
  palmo:1.3, piano:0.35, dietro:0.95, segue:1.1, segueDa:0.35, seguePiena:0.2, giroMax:1.45, lato:0.3, avanti:0.5, chiude:-0.2, scatta:0.06, lascia:0.14, spento:false };
const _spD=new THREE.Vector3(), _spS=new THREE.Vector3(), _ikS=new THREE.Vector3(), _ikH=new THREE.Vector3(), _ikT=new THREE.Vector3(), _ikA=new THREE.Vector3(),
  _ikB=new THREE.Vector3(), _ikN=new THREE.Vector3(), _ikPunto=new THREE.Vector3(), _ikPosa=new THREE.Vector3(), _ikOra=new THREE.Vector3(), _ikPolso=new THREE.Vector3(), _ikPolsoP=new THREE.Vector3(), _ikFw=new THREE.Vector3(), _ikFf=new THREE.Vector3(), _ikNn=new THREE.Vector3(), _ikOff=new THREE.Vector3(), _ikLoc=new THREE.Vector3(), _ikQ0=new THREE.Quaternion(), _ikQ1=new THREE.Quaternion(), _ikQT=new THREE.Quaternion(), _ikQB=new THREE.Quaternion();
// Porta il polso disegnato su un punto della vasca con il gomito dalla parte di «polo»: braccio e avambraccio si orientano come in corpo.js (asse dell'osso
// e cardine del gomito), così per lo stesso polso il gomito è sempre nello stesso posto. peso: quanto di questo braccio si prende (0 = resta com'era)
const _bvS=new THREE.Vector3(), _bvE=new THREE.Vector3(), _bvH=new THREE.Vector3(), _bvA=new THREE.Vector3(), _bvP=new THREE.Vector3(), _bvSu=new THREE.Vector3(), _bvGiu=new THREE.Vector3(), _bvC=new THREE.Vector3(), _bvQ=new THREE.Quaternion();
function braccioConPolo(C,L,punto,polo,peso){
  const O=C.ossa, B=C.bracci[L==='S'?-1:1], brac=O['brac'+L], avam=O['avam'+L], mano=O['mano'+L];
  brac.getWorldPosition(_bvS); avam.getWorldPosition(_bvE); mano.getWorldPosition(_bvH);
  const l1=_bvS.distanceTo(_bvE), l2=_bvE.distanceTo(_bvH), d=clamp(_bvS.distanceTo(punto),Math.abs(l1-l2)+0.02,l1+l2-0.004);
  _bvA.subVectors(punto,_bvS).normalize(); _bvP.copy(polo).addScaledVector(_bvA,-polo.dot(_bvA)); if(_bvP.lengthSq()<1e-6) return; _bvP.normalize();
  const av=(l1*l1-l2*l2+d*d)/(2*d), al=Math.sqrt(Math.max(0,l1*l1-av*av));
  _bvE.copy(_bvS).addScaledVector(_bvA,av).addScaledVector(_bvP,al); _bvH.copy(_bvS).addScaledVector(_bvA,d);
  _bvSu.subVectors(_bvE,_bvS).normalize(); _bvGiu.subVectors(_bvH,_bvE).normalize();
  _bvC.crossVectors(_bvSu,_bvGiu); if(_bvC.lengthSq()>4e-3) _bvC.normalize(); else _bvC.copy(B.cardine);
  _bvQ.copy(brac.quaternion); allinea(brac,B.brac.a,B.brac.r,_bvSu,_bvC); if(peso<1) brac.quaternion.copy(_bvQ.slerp(brac.quaternion,peso)); brac.updateWorldMatrix(false,true);
  _bvQ.copy(avam.quaternion); allinea(avam,B.avam.a,B.avam.r,_bvGiu,_bvP.copy(_bvC).applyAxisAngle(_bvGiu,(B.angolo||0)*0.5)); if(peso<1) avam.quaternion.copy(_bvQ.slerp(avam.quaternion,peso)); avam.updateWorldMatrix(false,true);
}
// dove sta il gomito con il polso in «punto» e il gomito dalla parte di «polo» (gli stessi conti di braccioConPolo, senza toccare le ossa)
function postoGomito(C,L,punto,polo,esce){
  const O=C.ossa; O['brac'+L].getWorldPosition(_bvS); O['avam'+L].getWorldPosition(_bvE); O['mano'+L].getWorldPosition(_bvH);
  const l1=_bvS.distanceTo(_bvE), l2=_bvE.distanceTo(_bvH), d=clamp(_bvS.distanceTo(punto),Math.abs(l1-l2)+0.02,l1+l2-0.004);
  _bvA.subVectors(punto,_bvS).normalize(); _bvP.copy(polo).addScaledVector(_bvA,-polo.dot(_bvA)); if(_bvP.lengthSq()<1e-6) return false; _bvP.normalize();
  const av=(l1*l1-l2*l2+d*d)/(2*d), al=Math.sqrt(Math.max(0,l1*l1-av*av)); esce.copy(_bvS).addScaledVector(_bvA,av).addScaledVector(_bvP,al); return true;
}
// v2.88: da che parte guarda il palmo e dove puntano le dita della mano com'è adesso (nella vasca); false se il modello non ha il posto della presa
const _vmA=new THREE.Vector3(), _vmF=new THREE.Vector3(), _vmH=new THREE.Vector3(), _vmG=new THREE.Vector3(), _vmD=new THREE.Vector3(), _vmN=new THREE.Vector3(), _vmT=new THREE.Vector3(), _vmL=new THREE.Vector3(),
  _vmQ=new THREE.Quaternion(), _vmQ1=new THREE.Quaternion(), _vmNo=new THREE.Vector3(), _vmDo=new THREE.Vector3(), _vmS=new THREE.Vector3(), _vmE=new THREE.Vector3(), _vmW=new THREE.Vector3(), _vmTau=new THREE.Vector3();
function versiMano(C,L,n,d){
  const mano=C.ossa['mano'+L], presa=C.prese?.[L];
  if(!presa||!C.normaliPrese?.[L]) return false;
  presa.getWorldQuaternion(_vmQ1); n.copy(C.normaliPrese[L]).applyQuaternion(_vmQ1).normalize();
  mano.getWorldPosition(_vmT); presa.getWorldPosition(d).sub(_vmT); d.addScaledVector(n,-d.dot(n));
  if(d.lengthSq()<1e-6) return false; d.normalize(); return true;
}
// v2.88: il verso della mano deciso dal braccio (spalla S, gomito E, polso W, nella vasca). Dita lungo l'avambraccio; il palmo parte dalla parte naturale
// (lungo il cardine del gomito: è lo zero dell'avambraccio nella guida delle giunture, giunture.js) e gira verso dove deve guardare, di non più di
// BRACCIO_PASSA.palmo: in giù con l'avambraccio disteso verso «tau», verso «tau» con l'avambraccio in su, in su con l'avambraccio all'indietro (come la
// mano che esce dall'acqua a fine bracciata). dietro: polso piegato indietro (rad; meno di zero in avanti). q0, nOra, dOra: la mano com'è (versiMano).
function manoDalBraccio(L,S,E,W,tau,dietro,q0,nOra,dOra,esce){
  const BP=BRACCIO_PASSA;
  _vmA.subVectors(E,S).normalize(); _vmF.subVectors(W,E).normalize();
  _vmH.crossVectors(_vmA,_vmF); if(_vmH.lengthSq()<4e-3) return false;
  _vmH.normalize(); if(L!=='S') _vmH.negate();
  // dove deve guardare il palmo: l'avambraccio girato di un quarto attorno all'asse di fianco a «tau»
  const a=_vmF.dot(tau), b=_vmF.y;
  _vmG.copy(tau).multiplyScalar(b); _vmG.y=-a; _vmG.addScaledVector(_vmF,-_vmG.dot(_vmF));
  const chiaro=_vmG.length();
  _vmN.copy(_vmH);
  if(chiaro>1e-4){ _vmG.multiplyScalar(1/chiaro);
    const giro=clamp(Math.atan2(_vmT.crossVectors(_vmH,_vmG).dot(_vmF),_vmH.dot(_vmG)),-BP.palmo,BP.palmo)*Math.min(1,chiaro/BP.piano);
    _vmN.applyAxisAngle(_vmF,giro); }
  const c=Math.cos(dietro), sn=Math.sin(dietro);
  _vmD.copy(_vmF).multiplyScalar(c).addScaledVector(_vmN,-sn); _vmT.copy(_vmN).multiplyScalar(c).addScaledVector(_vmF,sn); _vmN.copy(_vmT);
  _vmQ.setFromUnitVectors(nOra,_vmN); _vmT.copy(dOra).applyQuaternion(_vmQ);
  const gira=Math.atan2(_vmL.crossVectors(_vmT,_vmD).dot(_vmN),_vmT.dot(_vmD));
  esce.setFromAxisAngle(_vmN,gira).multiply(_vmQ).multiply(q0); return true;
}
// v2.88: tiene una mano girata a piacere (q, nella vasca) dentro quello che avambraccio e polso possono fare. Va chiamata subito dopo manoDalBraccio, che
// lascia l'avambraccio (_vmF) e la parte naturale del palmo (_vmH): l'avambraccio gira di non più di BRACCIO_PASSA.giroMax, il polso va di lato di non
// più di «lato», indietro fino a «dietro» più un decimo e in avanti fino ad «avanti» (rad).
function manoPossibile(q,q0,nOra,dOra){
  const BP=BRACCIO_PASSA, versi=()=>{ _vmQ.copy(q0).invert().premultiply(q); _vmN.copy(nOra).applyQuaternion(_vmQ); _vmD.copy(dOra).applyQuaternion(_vmQ); };
  // il polso avanti e indietro: per primo, perché con le dita girate all'indietro il palmo visto dall'avambraccio sembra dalla parte opposta
  const piega=()=>{ _vmT.crossVectors(_vmD,_vmN); if(_vmT.lengthSq()<1e-6) return;
    const ora=Math.atan2(-_vmF.dot(_vmN),_vmF.dot(_vmD)), manca=clamp(ora,-BP.dietro-0.1,BP.avanti)-ora;
    if(manca){ q.premultiply(_vmQ.setFromAxisAngle(_vmT.normalize(),manca)); versi(); } };
  versi(); piega();
  _vmT.copy(_vmN).addScaledVector(_vmF,-_vmN.dot(_vmF));
  if(_vmT.lengthSq()>1e-4){ const gira=Math.atan2(_vmL.crossVectors(_vmH,_vmT).dot(_vmF),_vmH.dot(_vmT)), troppo=gira-clamp(gira,-BP.giroMax,BP.giroMax);
    if(troppo){ q.premultiply(_vmQ.setFromAxisAngle(_vmF,-troppo)); versi(); } }
  _vmT.crossVectors(_vmN,_vmD);
  { const a=_vmF.dot(_vmT), b=_vmF.dot(_vmD), r=Math.hypot(a,b), lato=Math.asin(clamp(a,-1,1));
    if(Math.abs(lato)>BP.lato&&b>0&&r>1e-4){ q.premultiply(_vmQ.setFromAxisAngle(_vmN,Math.atan2(a,b)-Math.asin(clamp(Math.sin(BP.lato)*Math.sign(lato)/r,-1,1)))); versi(); } }
  piega();
}
// Il polso di chi passa non va dietro il piano del busto DISEGNATO che passa per la spalla (più di «morbido» m oltre «dietroMano»): la posa lo porta dietro
// la testa come da dritti, ma il busto di chi si alza dalla nuotata è ancora inclinato in avanti e il braccio dovrebbe girare in fuori oltre il possibile.
const _pdN=new THREE.Vector3(), _pdA=new THREE.Vector3(), _pdB=new THREE.Vector3();
function polsoDavanti(O,W,S,peso){
  const BP=BRACCIO_PASSA; if(!(peso>0)) return;
  O.bracD.getWorldPosition(_pdA); O.bracS.getWorldPosition(_pdB); _pdN.addVectors(_pdA,_pdB).multiplyScalar(0.5); _pdA.sub(_pdB);      // spalle: da sinistra a destra
  O.bacino.getWorldPosition(_pdB); _pdN.sub(_pdB);      // dal bacino al mezzo delle spalle
  _pdN.cross(_pdA); if(_pdN.lengthSq()<1e-8) return; _pdN.normalize();      // il davanti del busto
  const b=-(W.x-S.x)*_pdN.x-(W.y-S.y)*_pdN.y-(W.z-S.z)*_pdN.z-BP.dietroMano; if(b<=0) return;
  W.addScaledVector(_pdN,(b-BP.morbido*Math.tanh(b/BP.morbido))*peso);
}
// da che parte va il gomito di chi passa (BRACCIO_PASSA.sotto, poi .guida quando manca poco al rilascio), visto dalla linea spalla-polso «asse»; vale meno
// di uno quando il polo è quasi sulla linea e la parte non è definita
function poloPassa(esce,asse,cb,sb,s,atto){
  const BP=BRACCIO_PASSA, qg=atto?ease(clamp(1-(atto.wind+(atto.frusta||0)-atto.t)/BP.lancio,0,1)):1, A=BP.sotto, G=BP.guida;
  const e0=A[0]+(G[0]-A[0])*qg, e1=A[1]+(G[1]-A[1])*qg, e2=A[2]+(G[2]-A[2])*qg;
  esce.set(e0*cb+e2*s*sb,e1,-e0*sb+e2*s*cb); esce.addScaledVector(asse,-esce.dot(asse));
  const l=esce.length(); if(l>1e-5) esce.multiplyScalar(Math.min(1,l/BP.vicino)/l); return esce;
}
// il polso di chi passa: indietro quanto la palla è salita, e in avanti negli ultimi istanti prima che parta
const polsoPassa=(atto,sale)=>{ const BP=BRACCIO_PASSA, manca=atto?clamp((atto.wind+(atto.frusta||0)-atto.t)/BP.scatta,0,1):1; return BP.chiude*(1-manca)+BP.dietro*ease(sale)*manca; };
// v2.88: finita la pesca il braccio di chi passa resta quello di BRACCIO_PASSA finché la palla non parte (vivo), poi torna a quello della posa in «lascia»
// secondi. Il polso resta dov'è: girano il gomito (p.braccioPassa.g, portato dalla pesca) e la mano. Va fatto prima di mettere la palla nel palmo.
function braccioPassa(R,p,atto,dt,vivo){
  const gp=p.braccioPassa, BP=BRACCIO_PASSA, K=PESCA_PETTO, C=R.corpo, O=C?.ossa;
  if(!O||BP.spento||!gp.g){ p.braccioPassa=null; return; }
  if(!vivo) gp.peso-=dt/BP.lascia;
  if(gp.peso<=0){ p.braccioPassa=null; return; }
  const lato=gp.lato, s=lato==='S'?-1:1, mano=O['mano'+lato], ora=versoPetto(O);
  if(ora!==null){ if(gp.petto!==null) gp.A+=mezzoGiro(ora-gp.petto); gp.petto=ora; }
  const cb=Math.cos(gp.A), sb=Math.sin(gp.A), g=gp.g;
  R.g.updateWorldMatrix(true,true);
  O['brac'+lato].getWorldPosition(_vmS); O['avam'+lato].getWorldPosition(_vmE); mano.getWorldPosition(_vmW); mano.getWorldQuaternion(_ikQ0);
  const conMano=versiMano(C,lato,_vmNo,_vmDo);
  polsoDavanti(O,_vmW,_vmS,ease(clamp(gp.peso,0,1))*gp.k);
  _ikA.subVectors(_vmW,_vmS).normalize();
  _vmG.subVectors(_vmE,_vmS); _vmG.addScaledVector(_ikA,-_vmG.dot(_ikA));      // da che parte sta il gomito della posa
  _ikB.set(g[0]*cb+g[2]*sb,g[1],-g[0]*sb+g[2]*cb); _ikB.addScaledVector(_ikA,-_ikB.dot(_ikA));
  poloPassa(_ikN,_ikA,cb,sb,s,vivo?atto:null);
  const sicuro=Math.min(1,_ikN.lengthSq());
  if(_ikB.lengthSq()<1e-6){ if(sicuro<=1e-6) return; _ikB.copy(_ikN); }
  _ikB.normalize();
  if(dt>0&&sicuro>1e-6){
    const fi=Math.atan2(_ikT.crossVectors(_ikB,_ikN).dot(_ikA),_ikB.dot(_ikN));
    gp.fiv=clamp((gp.fiv||0)+clamp(BP.gira*BP.gira*fi*sicuro-2*BP.gira*(gp.fiv||0),-K.giraSpinta,K.giraSpinta)*dt,-BP.giraPasso,BP.giraPasso);
    _ikB.applyAxisAngle(_ikA,gp.fiv*dt);
  }
  gp.g=[_ikB.x*cb-_ikB.z*sb,_ikB.y,_ikB.x*sb+_ikB.z*cb];
  // tornando alla posa il gomito GIRA attorno alla linea spalla-polso fino alla parte dove lo vuole la posa, con il polso fermo al suo posto (mescolare
  // le ossa dei due bracci sposterebbe il polso); l'angolo si segue di fotogramma in fotogramma, così vicino al mezzo giro non cambia verso
  const w=ease(clamp(gp.peso,0,1));
  _ikN.copy(_ikB);
  if(w<1&&_vmG.lengthSq()>1e-6){
    _vmG.normalize(); let fi=Math.atan2(_ikT.crossVectors(_ikB,_vmG).dot(_ikA),_ikB.dot(_vmG));
    if(gp.torna!==undefined) fi=gp.torna+mezzoGiro(fi-gp.torna);
    gp.torna=fi; _ikN.applyAxisAngle(_ikA,fi*(1-w));
  }
  braccioConPolo(C,lato,_vmW,_ikN,gp.k);
  if(vivo&&atto?.aim){ const tx=atto.aim[0]-p.x, tz=atto.aim[1]-p.z, tl=Math.hypot(tx,tz); if(tl>1e-3) gp.tau=[tx/tl,tz/tl]; }
  _vmTau.set(gp.tau[0],0,gp.tau[1]);
  O['avam'+lato].getWorldPosition(_vmE); mano.getWorldPosition(_vmW);
  if(vivo) gp.polso=polsoPassa(atto,1);
  if(conMano&&manoDalBraccio(lato,_vmS,_vmE,_vmW,_vmTau,gp.polso,_ikQ0,_vmNo,_vmDo,_ikQT)) _ikQ0.slerp(_ikQT,w*gp.k);
  mano.parent.getWorldQuaternion(_ikQ1).invert(); mano.quaternion.copy(_ikQ1.multiply(_ikQ0)).normalize(); mano.updateWorldMatrix(false,true);
}
// il verso del petto disegnato attorno alla verticale (rad, come rotation.y), dalla linea delle spalle; null se le spalle sono una sopra l'altra
function versoPetto(O){
  O.bracD.getWorldPosition(_spD); O.bracS.getWorldPosition(_spS);
  const dx=_spD.x-_spS.x, dz=_spD.z-_spS.z; return Math.hypot(dx,dz)>PESCA_PETTO.corta?Math.atan2(dx,dz):null;
}
// v1.09: quando parte un gesto il gioco porta la palla da davanti alla testa alla mano in un istante, e la riporta davanti quando il
// gesto si interrompe prima del rilascio (fischio, il computer che rinuncia al passaggio); il disegno la sposta in DAVANTI_VISTA secondi
// (la palla del gioco, p.ballW, non cambia). Con la pesca del gesto la porta soltanto la pesca: la palla resta in acqua e passa alla
// mano con la curva della pesca (due spostamenti sommati la facevano accelerare e fermare di colpo). Conta solo la pesca disegnata nel
// fotogramma (T.pescaGesto): quella di un gesto interrotto resta in memoria fino al gesto dopo e non deve tenere la palla nella mano
// mentre il giocatore nuota.
export const DAVANTI_VISTA=0.15;
// PRESA DALL'ACQUA (v0.90, video di Ale: «la palla viene traslata da davanti al giocatore alla sua mano»): un passaggio che arriva
// basso (palla sotto «alta» metri, il passaggio morbido sull'acqua) a chi è dritto non vola più da sola fino alla mano già alta: la
// palla resta dov'è stata presa e la mano la raccoglie e la porta su come nella pesca, in «durata» secondi; se chi riceve riparte a
// nuotare la raccolta si interrompe e la palla va davanti alla testa. Solo disegno: la presa del gioco e p.ballW non cambiano.
export const PRESA_ACQUA=Object.freeze({ alta:0.3, durata:0.32, dritto:0.05 });      // dritto: solo chi riceve da fermo in verticale
// v1.95: chi la prende bassa e riparte subito a nuoto non la alza: la palla resta sull'acqua e la mano la accompagna davanti alla testa (prima le
// saliva fino alla faccia e poi tornava giù). entro: secondi dalla presa in cui conta come ripartenza; da: assetto da cui sta ripartendo; porta: secondi
// per portarla davanti; sfuma: secondi per tornare alla palla di sempre; viso: distanza dalla testa; lasciata: assetto fra cui la mano lascia la palla e si apre; lascia: fra cui passa alla bracciata.
export const RIPARTE_ACQUA=Object.freeze({ entro:0.4, da:0.06, porta:0.26, sfuma:0.18, viso:0.27, lasciata:[0.05,0.3], lascia:[0.45,0.85] });
// v1.96: chi ha la palla in mano e parte a nuoto la porta lui davanti alla testa: la mano la accompagna passando di fianco alla spalla e la lascia
// sull'acqua. Prima la palla si staccava da sola e scendeva sfiorando la guancia, con la mano indietro di mezzo metro. porta: secondi; scende: da che
// parte del giro comincia a scendere; lascia: fra cui la mano la lascia (parti di porta); fine: quando torna alla palla di sempre; gesto: secondi per tornare alla mano se comincia un gesto.
// v2.00: la mano lascia la palla quando la bracciata di quel braccio arriva davanti (davanti: parte del giro di braccia) o al più tardi dopo «attesa» volte porta: prima la
// lasciava a tempo, anche con il braccio ancora dietro, e la mano faceva mezzo metro in un fotogramma.
export const RIPARTE_MANO=Object.freeze({ porta:0.36, scende:0.12, lascia:[0.75,1.15], fine:1.2, gesto:0.08, assetto:0.4, davanti:0.7, attesa:3.2 });
// ESULTANZA (v0.63, punto 10): quanto si alza il corpo (unità del corpo, ×1,45 = metri), altezza della mano sopra la spalla, ampiezza
// e ritmo (colpi al secondo) del pugno agitato
export const ESULTA={ su:0.08, alto:0.48, pugno:0.07, ritmo:2.2 };
export const PALMO_ACCOMPAGNA=[0.85,-0.35,-0.1];
// palla tenuta alta (solo disegno): mano sopra il gomito, gomito in fuori all'altezza della spalla (angolo di circa 90°)
// segue: quanto in fretta il gomito disegnato va dietro a quello della bracciata (1/s), girando attorno alla linea spalla-mano (gomitoGraduale). Dalla v2.87
// dove sta il gomito in ogni punto del giro lo dice la bracciata (CRAWL in bracciata-vista.js): «prima» e «giro», che lo alzavano dietro, non servono più
export const GOMITO_NUOTO=Object.freeze({ segue:18 });
export const BRACCIA_SMUSSO={ base:14, gesto:40, svelta:8 };      // velocità di smussamento delle braccia disegnate (1/s); svelta: quanto al massimo si sposta la mano senza un gesto (m/s; 9 fino alla v1.98)
export const BOA_ACQUA=[0.40,-0.06,0.08];
export const HOLD_VISTA=[-0.02,0.42,0.21], GOMITO_FUORI=[-0.1,-0.1,1], PROTEGGI_DIST=1.8, PROTEGGI_GIRO=1.2, TESTA_GIRO=1.1;
// v1.06 (Ale: «il giocatore che tira vicino alla porta ha ancora quel movimento di rotazione prima di tirare»): quanto del giro delle
// spalle nella palla protetta (e nel busto del rigore) seguono anche bacino e gambe. Prima la torsione era registrata con il segno
// opposto al giro davvero dato alle spalle: il bacino girava il doppio dalla stessa parte (−132° con le spalle a −62°) e all'avvio del
// tiro tornava indietro di 94° in un fotogramma (tests/rotazione-tiro.mjs). Solo disegno.
export const GIRO_BACINO_VISTA=0.4;
// onda del corpo in nuotata (rad): ampiezza a piena velocità, in più quando si è trattenuti, ritardo tra spalle, bacino e gambe
export const ONDA={ nuoto:0.11, presa:0.16, ritardo:0.95 };
const CARICA_VISTA={
  shot:[-0.20,0.36,0.08],torsione:[-0.22,0.34,0.10],fake:[-0.20,0.36,0.08],
  pass:[-0.12,0.37,0.12],lob:[-0.16,0.36,0.12],polso:[0.04,0.40,0.10],
  beduina:[0.29,0.08,0.28],sciarpa:[0.27,0.09,0.30],rovesciata:[0.27,0.14,0.27],
  colonnello:[0.05,0.30,0.22],schizzo:[-0.22,0.02,0.28]
};
// v0.87: dopo la finta il braccio resta carico finché non parte il gesto dopo (p.fintaPronto, tiri.js): il disegno tiene l'ultima
// finta, già tornata alla carica, invece di tornare per un istante alla palla tenuta sopra la testa
const ultimeFinte=new WeakMap();
function attoDisegnato(p,hold){
  const a=attoVista(p,hold);
  if(!hold||game.state!=='play'||p.act&&p.act.kind!=='fake') {
    ultimeFinte.delete(p);
    return a?.kind==='fake'?null:a;
  }
  const ultima=ultimeFinte.get(p);
  if(a){
    if(ultima?.atto!==a)ultimeFinte.set(p,{atto:a,scheda:p.scheda,numero:p.num,ricevuto:p.ricevutoT});
    return a;
  }
  const stessaPresa=ultima&&ultima.scheda===p.scheda&&ultima.numero===p.num&&ultima.ricevuto===p.ricevutoT;
  if(stessaPresa&&p.fintaPronto>0&&(p.charging||game.time<p.fintaPronto)&&(p.oriz||0)<.3)return ultima.atto;
  ultimeFinte.delete(p);
  return null;
}
// Dopo «Salta» la squadra avversaria può già avere il pallone durante il fermo.
// La posa del gol termina alla consegna anche se inRete e shooter descrivono ancora l'ultimo tiro.
function tempoEsultanza(p){
  return !ball.holder&&ball.inRete&&ball.shooter===p&&game.state==='stop'&&!p.excluded&&!p.uscendo&&!p.isGK&&ball.tiroReplay?.uid===p.uid&&ball.tiroReplay.numero===p.num?2.6-game.timer:null;
}
function reazioneEsultanza(p) {
  const info=infoGolInDiretta();
  if (info) {
    if (p.excluded || p.uscendo || ball.holder===p) return null;
    const portiere=stessaIdentitaGol(p,info.portiere);
    if (!portiere && !stessaIdentitaGol(p,info)) return null;
    return {tempo:TEMPI_REPLAY.attesaGol-game.timer,gol:info.numeroGol,contestoGol:info.contestoGol,emozioneGol:info.emozioneGol,portiere};
  }
  // Supporta anche la posa isolata del marcatore nelle prove delle clip.
  const tempo=tempoEsultanza(p);
  return tempo===null ? esultaParata(p) : {tempo,gol:teams[0].score+teams[1].score};      // v1.82: il portiere dopo una parata difficile
}
const esultanzaRegistrata=p=>!!p.mesh?.corpo?.esultanzaRegistrata&&!(window.__pallanuoto&&window.__pallanuoto.senzaCorpi);
const MANO_SPALLA=.26;      // v1.87, unità del corpo: più piegato di così il braccio del modello si ribalta
const VOLO_SCENDE=0.3;      // secondi per tornare giù dopo essersi alzato a prendere al volo, se poi non tira (solo disegno)
const PARATA_RIENTRO=0.45;      // secondi per tornare dalla posa della parata a quella del gioco (solo disegno)
// di spalle alla porta (v1.90): la posa della palla in mano resta quella del gioco
function diSpalle(p){ const x=goalX(p.team)-p.x; return (x*p.fx-p.z*p.fz)/(Math.hypot(x,p.z)||1)<PALLA_VIDEO.spalle; }
// LA CATENA DEL VIDEO (v1.90, palla-video.js): che cosa sta facendo fra aspettare la palla, prenderla, tenerla e passarla. Restano al gioco:
// tiri, finte, nuoto, lotta al centro, palla in acqua, tiro al volo, passaggio rovesciato, chi dà le spalle alla porta e chi difende.
const SOPRA_TESTA=0.34;      // unità del corpo: riferimento della freccia sopra l'osso della testa (con la testa della v2.70)
const VICINO_PRESA=0.6;      // m: a questa distanza la palla è presa (fisica.js)
// v1.99: l'angolo è rispetto al corpo disegnato, che può essere un po' indietro rispetto al fronte del gioco (GIRO_VISTA): chi aspetta la palla la guarda davvero
// v2.03: e alla figura che fa il giro con la palla (giro-vista.js); lì l'angolo torna fra -π e π
const versoLocale=(p,x,z)=>{ const a=Math.atan2(-(x-p.x)*p.fz+(z-p.z)*p.fx,(x-p.x)*p.fx+(z-p.z)*p.fz)+(p.giroV?.d||0), g=p.giroPV?.g; return g||Math.abs(a)>Math.PI?mezzoGiro(a+(g||0)):a; };
// CHI DIFENDE DRITTO (v1.94, quinto video): con un avversario a portata di mano gli mette le mani addosso e si gira verso di lui; lontano da tutti e
// fermo aspetta come chi attacca. Ogni braccio che il gioco tiene alzato (muro, mano verso la palla, contrasto) resta com'è.
// v2.41: davanti: rad entro cui si distende e oltre cui si raddrizza: più di lato l'avversario non è davanti e il corpo disteso gli passerebbe accanto; resta: m di vantaggio di chi sta già marcando e di chi ha la palla; mura: quota della mano sopra la spalla oltre cui il gioco sta
// murando (0,46 e 0,74: resta dritto); il braccio a metà di chi marca il portatore (0,34) lo fa invece la posa distesa, teso fuori dall'acqua
const PRESSA=Object.freeze({ davanti:[1.4,1.8], resta:0.35, mura:0.42 });
function marcaVideo(p,T,J,atto,altro,fermo){
  if(altro||atto||p.charging||p.excluded||p.uscendo||game.penalty===p||T.gestoRigore||p.lottaVivaW>0) return null;
  const su=p.mesh.corpo?.pallaVideo, gia=su?.stato==='marca'; let o=null, od=MARCA_VIDEO.vicino[gia?1:0];
  // v2.41: resta sull'uomo che sta marcando anche se per un attimo ne passa accanto un altro, e fra due vicini sceglie quello con la palla (PRESSA.resta)
  for(const q of allPlayers){ if(q.team===p.team||q.excluded||q.assente||q.isGK) continue; const d=Math.hypot(q.x-p.x,q.z-p.z); if(d>=MARCA_VIDEO.vicino[gia?1:0]) continue;
    const conto=d-(gia&&su.uomo===q?PRESSA.resta:0)-(ball.holder===q?PRESSA.resta:0); if(conto<od){ od=conto; o=q; } }
  if(su) su.uomo=o;
  // v2.65 (Ale, 29/12: «una gamba sempre dritta anche quando si muove»): accanto al centroboa, finché si sposta piano, resta nella posa di chi marca con le gambe che lavorano, anche se per il gioco nuota
  const centro=!!o&&o===centroAttacco(o.team)&&Math.hypot(p.vx||0,p.vz||0)<MARCA_VIDEO.centro[su?.centro&&gia?1:0]; if(su) su.centro=centro;
  const [da,a]=MARCA_VIDEO.alzato, libero=s=>1-ease(clamp((J['h'+s][1]-J['s'+s][1]-da)/(a-da),0,1));
  const mani=[p.fintaC>game.time?0:libero('R'),libero('L')];
  const verso=o?versoLocale(p,o.x,o.z):0;
  // v2.41: disteso sull'avversario che ha davanti (PRESSA_VIDEO); si raddrizza quando lui carica o tira e quando il gioco gli alza un braccio
  const minaccia=p.guardiaVista?.w>0||!!o?.fiancoV||!!o&&(o.charging||!!(o.act&&!o.act.done&&o.act.kind!=='pass'))||Math.max(J.hR[1]-J.sR[1],J.hL[1]-J.sL[1])>=PRESSA.mura;
  // v2.43: chi sta tornando a dorso ed è girato finisce di girarsi, anche se l'avversario intanto carica o se ne va
  const girato=su?.ritorno>=0&&su.ritorno<RITORNO_VIDEO.girato;
  const disteso=girato||!!o&&!minaccia&&Math.abs(verso)<PRESSA.davanti[su?.disteso>.5?1:0];
  // v2.42: si butta sulla palla: l'affondo del video (AFFONDO_VIDEO) al posto della mano del gioco. v2.58 (Ale 29/12): solo al terzo tocco; i primi due disturbano con il braccio (DISTURBO_VIDEO)
  const prova=disteso&&!!o&&ball.holder===o, affondo=prova&&p.saltoPalla?.a===o?p.saltoPalla.fino:0, disturbo=prova&&!affondo&&p.fintaC>game.time?p.fintaC:0;
  if(disteso){ mani[0]=(affondo||disturbo)&&!(su?.disteso>.5)?0:1; mani[1]=1; }
  if(o?.fiancoV&&!girato) mani[0]=mani[1]=0;      // si spinge via di fianco: le mani lo lasciano subito, se no gli restano davanti mentre passa
  const linea=disteso&&!girato&&o?.mesh?lineaPassaggio(p,o,verso,su):0;
  const lui=o&&ball.holder===o?o.ballVistaW||[ball.x,ball.y,ball.z]:null;      // dov'è disegnata la palla che ha in mano: ball.x e ball.z sono il centro di chi la tiene
  // v2.46 (Ale 28/12): il giro del ritorno a dorso lo fa solo chi marca il centroboa in pressing ed è rimasto dietro di lui; gli altri dopo l'affondo si raccolgono e restano sull'uomo
  const torna=!!affondo&&p.team.defPlay!==1&&p.team.defPlay!==3&&o===centroAttacco(o.team)&&p===difensoreCentro(o)&&leggiCentro(o,p).tipo==='dietro';
  // v2.59: per disturbare e per saltare serve il braccio dalla parte della palla, anche se era alzato l'altro (1 sinistro, -1 destro, 0 la palla è davanti)
  const la=(affondo||disturbo)&&lui?versoLocale(p,lui[0],lui[2]):0, tocca=Math.abs(la)>DISTURBO_VIDEO.lato?(la>0?-1:1):0;
  return {tocca,centro:centro&&disteso,lontano:!o&&!girato&&fermo&&mani[0]+mani[1]>1.9,verso,corpo:o?.mesh.corpo?.ossa,mani,su:girato?0:Math.max(0,(J.sR[1]+J.sL[1])/2-MARCA_VIDEO.sale),disteso,minaccia:minaccia&&!girato,via:!!o?.fiancoV&&!girato,affondo,disturbo,torna,spalle:!!o&&(p.x-o.x)*(o.fx||0)+(p.z-o.z)*(o.fz||0)<0,palla:lui,suo:!!o&&ball.holder===o,linea:!!linea,braccio:linea||(o?(braccioMuro(p,o)==='S'?1:-1):0)};
}
// v2.44: il suo uomo è a un passaggio dalla palla: da che parte la vede chi difende (1 sinistra, -1 destra, 0 non è a un passaggio)
function lineaPassaggio(p,o,verso,su){
  const h=ball.holder||(ball.state==='flight'&&ball.kind==='pass'?ball.shooter:null), L=LINEA_VIDEO; if(!h||h===o||h.team!==o.team) return 0;
  const d=Math.hypot(ball.x-o.x,ball.z-o.z); if(d<L.metri[0]||d>L.metri[1]+(su?.linea>0?L.resta:0)) return 0;
  const a=versoLocale(p,ball.x,ball.z)-verso, g=Math.atan2(Math.sin(a),Math.cos(a)); return Math.abs(g)>L.lato?(g>0?-1:1):su?.lato||1;
}
// v2.44: un passaggio degli avversari passa a portata di chi difende: salta in avanti verso il punto dove passa (SALTA_VIDEO). Una volta per passaggio, solo disegno: se la palla
// è presa lo decide il gioco (fisica.js)
function saltaVideo(p){
  const s=p.mesh.corpo?.pallaVideo, Z=SALTA_VIDEO; if(!s) return null;
  const v2=(ball.vx||0)**2+(ball.vz||0)**2, vola=ball.state==='flight'&&ball.kind==='pass'&&ball.shooter?.team!==p.team&&v2>1, t=vola?((p.x-ball.x)*ball.vx+(p.z-ball.z)*ball.vz)/v2:0;
  if(s.stato==='salta'&&s.salto){
    if(s.f>=Z.fine){ s.salto.fatto=true; return null; } if(s.salto.fatto) return null;
    if(vola&&s.salto.di===ball.intercept){ s.salto.manca=Math.max(0,t); s.salto.palla=[ball.x+ball.vx*Math.max(0,t),ball.y+(ball.vy||0)*Math.max(0,t)-4.9*Math.max(0,t)**2,ball.z+ball.vz*Math.max(0,t)]; } else s.salto.manca=0;
    s.salto.verso=versoLocale(p,...s.salto.punto); return s.salto;
  }
  if(!vola||s.salto?.di===ball.intercept||t>Z.tempo[1]) return null;
  if(t<Z.tempo[0]||(p.oriz||0)>Z.dritto||game.time<p.stunUntil||s.affondo>=0&&s.affondo<AFFONDO_VIDEO.riparte) return null;
  const x=ball.x+ball.vx*t, z=ball.z+ball.vz*t, y=ball.y+(ball.vy||0)*t-4.9*t*t, d=Math.hypot(x-p.x,z-p.z), verso=versoLocale(p,x,z);
  if(d<Z.raggio[0]||d>Z.raggio[1]||y<Z.quota[0]||y>Z.quota[1]||Math.abs(verso)>Z.davanti) return null;
  // chi ha davanti lungo la strada: non gli finisce addosso
  let spazio=9, corpo=null; for(const q of allPlayers){ if(q===p||q.excluded||q.assente) continue; const a=q.x-p.x, b=q.z-p.z, lungo=(a*(x-p.x)+b*(z-p.z))/d, lato=Math.abs(a*(z-p.z)-b*(x-p.x))/d; if(lungo>0&&lungo<2.2&&lato<.6&&lungo<spazio){ spazio=lungo; corpo=q.mesh.corpo?.ossa||null; } }
  if(spazio<d+Z.libera) return null;      // fra lui e la palla c'è un altro: resta dov'è
  return s.salto={di:ball.intercept,alto:s.stato==='marca'&&s.alto*s.disteso>.3,manca:t,metri:d,punto:[x,z],palla:[x,y,z],verso,spazio,corpo,lato:s.stato==='marca'&&s.alto>.3?s.lato:Math.abs(verso)>.25?(verso>0?-1:1):p.mano==='S'?1:-1};
}
// v1.96: la palla che va dalla mano all'acqua davanti alla testa quando chi la tiene parte a nuoto (RIPARTE_MANO).
function portaDavanti(p,V,T,gestoVista,hold,e,dt){
  const C=p.mesh.corpo?.pallaVideo, b=p.ballVistaW, gesto=!!(p.act||p.charging), Q=RIPARTE_MANO;
  if(!gestoVista.riparte&&C&&b&&hold&&T.ballHand&&!p.isGK&&!gesto&&!p.pesca&&!(T.pallaInAcqua>0)&&(p.davantiPalla??1)<.4&&e>RIPARTE_ACQUA.da&&e<Q.assetto&&e>C.alza.assetto){
    const [c,sn]=fronteVista(p), dx=b[0]-p.x, dz=b[2]-p.z, Pl=[(dx*c-dz*sn)/VIS,b[1]/VIS,(dx*sn+dz*c)/VIS], x=Pl[0]-V.head[0], z=Pl[2]-V.head[2];
    gestoVista.riparte={mano:true,Pl,w:1,u:0,r:Math.hypot(x,z),a:Math.atan2(z,x)}; }
  const via=gestoVista.riparte;
  if(!via?.mano) return;
  via.u+=dt/Q.porta;
  // v2.00: la mano lascia la palla quando la bracciata di quel braccio arriva lì davanti (o dopo «attesa»), e da lì comincia a tirare l'acqua. Prima la lasciava a
  // tempo, anche con la bracciata dietro: il braccio andava a prenderla passando sopra la testa e ricadeva in un fotogramma (30 cm)
  if(!via.lascia&&via.u>=Q.lascia[0]&&(Math.cos((p.phase||0)+(T.manoS?Math.PI:0))>Q.davanti||via.u>=Q.attesa)) via.lascia=via.u;
  const lasciata=via.lascia?via.u-via.lascia:-1;
  if(gesto||e<RIPARTE_ACQUA.da/2||lasciata>Q.fine-Q.lascia[0]||T.pallaInAcqua>0) via.w-=dt/(gesto?Q.gesto:RIPARTE_ACQUA.sfuma);
  if(!hold||p.act?.done||via.w<=0) { gestoVista.riparte=null; return; }
  const q=Math.min(1,via.u), k=ease(q), giu=ease(clamp((q-Q.scende)/(1-Q.scende),0,1)), raggio=Math.max(RIPARTE_ACQUA.viso,via.r)*(1-k)+0.30*k, ang=via.a*(1-k);
  T.pescaPalla=ease(clamp(via.w,0,1)); T.pescaPl=[V.head[0]+raggio*Math.cos(ang),via.Pl[1]*(1-giu)+0.05*giu,V.head[2]+raggio*Math.sin(ang)];
  T.accompagna=T.pescaPalla*(1-ease(clamp(lasciata/(Q.lascia[1]-Q.lascia[0]),0,1)));
}
// alza il braccio per tirare al volo solo se la palla arriva alla mano: quella che scende sull'acqua il computer non la tira mai di prima (regole.js)
const attendeAlVolo=p=>preparaPrimaIntenzione(p)&&(!ball.sullAcqua||!!p.voloPronto);
const calmoPerRaccogliere=p=>Math.hypot(p.vx||0,p.vz||0)<RACCOGLIE_VIDEO.calmo&&!diSpalle(p);
// v2.42: chi si è buttato sulla palla ricade con il petto sull'acqua, davanti a sé
// v2.43: e nel ritorno a dorso il braccio che passa sopra la testa batte sull'acqua dietro, dalla sua parte
function schizzoAffondo(p,R){
  const s=R.corpo?.pallaVideo;
  if(s?.stato==='salta'&&!s.schizzo&&s.f>=SALTA_VIDEO.schizzo){ s.schizzo=true; evento('ricaduta',p.x+p.fx*.5,0,p.z+p.fz*.5,.4); }
  if(!s||s.schizzo||s.affondo<0) return;
  const torna=s.ritorno>=0; if(torna?s.ritorno<RITORNO_VIDEO.schizzo:s.affondo<AFFONDO_VIDEO.schizzo) return;
  s.schizzo=true; if(!(s.disteso>.5)) return;
  if(torna) evento('ricaduta',p.x-p.fx*.35+p.fz*s.lato*.4,0,p.z-p.fz*.35-p.fx*s.lato*.4,.3); else evento('ricaduta',p.x+p.fx*.45,0,p.z+p.fz*.45,.5);
}
// v2.43: chi difende va incontro a chi ha la palla ferma o quasi: due mani fuori dall'acqua e gambata a rana (DUEMANI_VIDEO), non a stile libero
function avvicinaVideo(p,dt){
  const o=ball.holder, Z=DUEMANI_VIDEO, s=p.mesh.corpo?.pallaVideo, gia=s?.stato==='duemani', da=s?.incontroDa||0; if(s) s.incontroDa=0;
  if(!o||o.team===p.team||o.isGK||p.isGK||o.excluded) return null;
  const x=o.x-p.x, z=o.z-p.z, d=Math.hypot(x,z), va=((p.vx||0)*x+(p.vz||0)*z)/(d||1);
  if(d>(gia?Z.a:Z.da[1])||!gia&&d<Z.da[0]||d<Z.vicino&&(p.oriz||0)<Z.nuota||va<Z.verso[gia?1:0]&&!(gia&&d<Z.vicino)||Math.hypot(o.vx||0,o.vz||0)>Z.fermo) return null;
  const verso=versoLocale(p,o.x,o.z); if(!s||Math.abs(verso)>Z.davanti*(gia?1.5:1)) return null;
  s.incontroDa=da+dt; if(!gia&&s.incontroDa<Z.attesa) return null;
  return {va:Math.max(va,0),verso,lato:braccioMuro(p,o)==='S'?1:-1};
}
function azioneVideo(p,T,J,atto,altro,dt){
  const tieneLui=ball.holder===p, rp=ball.raccordoPresa;
  const fuori=altro||p.excluded||p.uscendo||game.penalty===p||T.gestoRigore||p.lottaVivaW>0||p.pesca||T.pallaInAcqua||diSpalle(p);
  // un gesto resta fino alla fine quello con cui è cominciato: deciso al primo fotogramma
  if(atto?.kind==='pass'&&atto.catena===undefined)atto.catena=!fuori&&!atto.rovesciato&&(p.oriz||0)<PALLA_VIDEO.dritto;
  const passa=atto?.catena&&atto.aim&&!p.excluded&&!altro?{t:atto.t,lascia:atto.wind+(atto.frusta||0),verso:versoLocale(p,...atto.aim)}:null;
  const libero=!fuori&&!atto&&!p.charging, gioca=game.state==='play'||puoMuoversiSuFallo(p);
  // la presa del video è alta, davanti alla testa: una palla che scende sull'acqua (17 volte su 100) la si aspetta con le mani sull'acqua e poi si
  // raccoglie con il gesto del gioco (PRESA_ACQUA)
  const manca=Math.max(0,Math.hypot(ball.x-p.x,ball.z-p.z)-VICINO_PRESA)/Math.max(1,Math.hypot(ball.vx,ball.vz)), quota=ball.y+(ball.vy||0)*manca-4.9*manca*manca;
  const inArrivo=libero&&!tieneLui&&ball.state==='flight'&&ball.kind==='pass'&&ball.target===p&&!T.preparaAlVolo&&!attendeAlVolo(p);
  const gia=p.mesh.corpo?.pallaVideo?.stato, arriva=inArrivo&&!ball.sullAcqua&&quota>=PRESA_ACQUA.alta+(gia==='raccoglie'?.12:gia==='prende'||gia==='alta'?-.25:0);      // al limite fra alta e bassa resta la scelta già fatta (v2.36: con 10 cm di margine smetteva e ricominciava a palla in volo)
  // v1.95: la palla che arriva bassa la raccoglie come nel terzo video: allunga il braccio mentre arriva, poi la alza
  const bassa=inArrivo&&!arriva&&ball.sullAcqua?.modo!=='corsa'&&calmoPerRaccogliere(p)&&manca<RACCOGLIE_VIDEO.prima, raccolta=tieneLui&&p.raccolta===game.time;
  // chi arretra resta sul dorso, chi parte a nuoto non si ferma prima ad aspettare
  const va=Math.hypot(p.vx||0,p.vz||0), indietro=va>0.22&&(p.vx*p.fx+p.vz*p.fz)<-0.3*va;
  p.calmoVista=va<0.6&&!indietro?(p.calmoVista||0)+dt:0;
  const fermo=p.mesh.corpo?.pallaVideo?.stato?va<1:p.calmoVista>0.12;
  const attacco=(ball.holder?.team||(ball.state==='flight'?ball.lastTeam:null))===p.team;
  const eretto=gioca&&!tieneLui&&!pesoSulDorso(p)&&!pesoSulFianco(p)&&!T.preparaAlVolo, pronto=eretto&&!indietro, marca=eretto&&!attacco&&(!indietro||va<MARCA_VIDEO.arretra)?marcaVideo(p,T,J,atto,altro,fermo):null;
  const duemani=eretto&&!attacco&&libero&&!indietro?avvicinaVideo(p,dt):null;
  const salta=eretto&&!attacco&&libero?saltaVideo(p):null;
  const avanti=p.vx*p.fx+p.vz*p.fz;      // v1.92: va dove guarda, non di lato né indietro
  const restoGiro=arriva?restoGiroAllArrivo(p,manca):null;      // v2.03: chi fa il giro con la palla la prende davanti a sé; la presa si gira solo di quello che il giro non fa in tempo a fare
  // v2.07: la palla va e viene, avanzando, solo dove una finta avrebbe un motivo (finta-motivo.js): entro la distanza di tiro, verso la porta, a braccio libero
  const tiene=libero&&tieneLui&&!!T.ballHand;
  return {tiene,avanza:avanti>.7*va?avanti:0,pompa:tiene&&fintaSenzaMotivo(p)===null?1:0,protegge:T.protegge||0,giro:T.giroProtezione||0,gesto:atto&&eAlzaTira(p,atto)||tenutaAlzaTira(p,T)?ALZA_TIRA_VISTA.lascia/PALLA_VIDEO.gesto:atto?(atto.wind+(atto.frusta||0))/(atto.passo||1):p.charging?PALLA_VIDEO.carica/PALLA_VIDEO.gesto:0,
    prende:arriva?{manca,verso:restoGiro??versoLocale(p,ball.x,ball.z),quota:quota/VIS,frontale:restoGiro!==null}:null,
    raccoglie:bassa||libero&&raccolta?{manca:bassa?Math.max(.001,manca):0,verso:raccolta&&rp?versoLocale(p,rp.x,rp.z):versoLocale(p,ball.x+ball.vx*manca,ball.z+ball.vz*manca)}:null,
    palla:arriva||bassa?[ball.x,ball.y,ball.z]:tieneLui&&rp?[rp.x,rp.y,rp.z]:null,passa,
    // v2.11: chi difende lontano da tutti e arretra piano (segue la palla che si sposta) aspetta anche lui: prima a ogni fotogramma passava dal movimento di chi
    // marca a nessun movimento e viceversa, perché «fermo» guarda il movimento del fotogramma prima
    aspetta:fermo&&(attacco?pronto&&libero:!!marca?.lontano),marca:marca?.lontano?null:marca,duemani,salta,rema:Math.abs(T.scivoloVista||0),
    carica:!fuori&&tieneLui&&!!p.charging&&(!atto||atto.kind==='fake'),      // v2.14: mentre carica o finta tenendo TIRO le gambe continuano a lavorare
    alza:!altro&&(!atto||atto.kind==='pass'&&!atto.catena&&!atto.rovesciato)&&!p.charging&&!p.excluded&&!p.uscendo&&game.penalty!==p&&!T.gestoRigore&&!(p.lottaVivaW>0)&&!pesoSulDorso(p)&&!pesoSulFianco(p)};      // v1.93: anche chi passa appena smette di nuotare; v2.13: non chi è disteso di fianco
}
// v2.00: le pose delle braccia che valgono solo fin quasi a 0,7 di assetto (mani larghe «a polpo», palla tenuta alta) finivano di colpo a 0,7 con ancora un
// quarto del loro peso: la mano faceva 10 cm in un fotogramma ogni volta che un giocatore partiva a nuoto. Ora si spengono fra «da» e 0,7.
export const SFUMA_DISTESO=Object.freeze({ da:0.45, a:0.7 });
const sfumaDisteso=e=>1-ease(clamp((e-SFUMA_DISTESO.da)/(SFUMA_DISTESO.a-SFUMA_DISTESO.da),0,1));
// v2.24: l'avversario sta caricando un tiro entro la distanza a cui il portiere si prepara (le stesse condizioni di PREPARA_GK nella posa): il portiere del
// video sale con lui (portiere-video.js). Non nel rigore, che ha il suo modo
function preparaPortiere(p){
  const h=ball.holder;
  return !!h&&h.team!==p.team&&game.state==='play'&&!game.penalty&&(h.charging||(h.act&&!h.act.done&&PREPARA_GK.tiri.includes(h.act.kind)))&&Math.abs(h.x+12.5*p.team.dir)<PREPARA_GK.entro;
}
// v2.24 GUARDIA ALTA DEL DIFENSORE (solo disegno; Ale, sulle azioni di partite vere: «puoi vedere […] come si comporta il difensore»). Nelle partite vere chi
// difende davanti a chi tira sta dritto con un braccio teso in alto da quando l'avversario alza la palla, per tutto il caricamento e per tutte le finte, e lo
// abbassa solo quando la palla è passata. Nel gioco il braccio saliva tardi e ricadeva appena partita la palla: misurato in partita, allo stacco la mano era
// sopra i 35 cm in 2 tiri su 12 (in media a 11 cm). Qui il braccio sale svelto appena l'avversario carica, tira o finta, resta alto finché la palla è
// passata, ed è lo stesso braccio del muro (muro.js). Non quando l'avversario tiene soltanto la palla: provato, il braccio andava su e giù a ogni passaggio
// (21 volte al minuto). Non mentre chi ha fatto fallo si allontana in dorso.
// vicino: metri dal portatore; entro e libero: metri dalla porta entro cui può tirare (libero: con il tiro libero); verso: quanto deve essere rivolto alla
// porta; fianco: quanto il difensore può stare di lato (coseno fra lui e la porta visti da chi ha la palla); dritto: assetto oltre cui sta nuotando; acqua:
// quota di palla in acqua oltre cui non conta; tiene: di quanto si allargano tutti questi limiti a braccio già alto; sale, dopo, scende: secondi per alzarlo,
// quanto resta alto a palla partita, e per riabbassarlo; mano: dove sta la mano dalla spalla (come il muro)
export const GUARDIA_ALTA=Object.freeze({ vicino:1.7, entro:8, libero:9.5, verso:0.3, fianco:-0.2, dritto:0.3, acqua:0.5, tiene:0.25, sale:0.3, dopo:0.3, scende:0.4, mano:[0.16,0.74,0.08] });
function guardiaAlta(p,e,dt){
  const G=GUARDIA_ALTA, s=p.guardiaVista||(p.guardiaVista={w:0,braccio:1,fino:-1,squadra:null}), h=ball.holder;
  let su=false;
  if(h&&h!==p&&h.team!==p.team&&!p.isGK&&!h.isGK&&!p.excluded&&!p.uscendo&&game.state==='play'&&!p.act&&!p.charging&&!(p.lottaVivaW>0)){
    const dx=goalX(h.team)-h.x, dz=-h.z, dg=Math.hypot(dx,dz)||1, px=p.x-h.x, pz=p.z-h.z, pd=Math.hypot(px,pz), hf=Math.hypot(h.fx,h.fz)||1;
    const tira=h.charging||(h.act&&!h.act.done&&h.act.kind!=='pass');      // carica, tira o finta: è il momento del muro del gioco
    const gia=s.w>.5?G.tiene:0;      // a braccio già alto i limiti sono più larghi: non va su e giù quando la situazione è al limite
    su=tira&&pd<G.vicino+gia&&Math.abs(dx)<(h.freeThrow?G.libero:G.entro)+gia&&(h.fx*dx+h.fz*dz)/(dg*hf)>G.verso-gia&&px*dx+pz*dz>(G.fianco-gia)*pd*dg&&(h.oriz||0)<G.dritto+gia&&!(h.pallaAcquaVista>G.acqua+gia)&&!h.pesca&&!(h.lottaVivaW>0);
    // il braccio è quello che sceglie il muro in questo momento; se cambia (il difensore si è girato) il nuovo sale da capo
    if(su){ const b=braccioMuro(p,h)==='D'?1:-1; if(b!==s.braccio){ s.braccio=b; s.w=0; } s.fino=game.time+G.dopo; s.squadra=h.team; }
  }
  // a palla partita il braccio resta alto finché è passata
  const resta=su||(game.time<s.fino&&game.state==='play'&&ball.state==='flight'&&ball.kind!=='pass'&&ball.shooter?.team===s.squadra);
  s.w=clamp(s.w+(resta?dt/G.sale:-dt/G.scende),0,1);
  // non da distesi, e non mentre chi ha fatto fallo si allontana in dorso (regole 2026: si allontana senza alzare il braccio)
  const peso=ease(s.w)*(1-clamp(e*2,0,1))*(1-arretraDopoFallo(p));
  return peso>1e-3?{braccio:s.braccio,peso}:null;
}
function articolaVista(p,J,T,t,gestoVista,dt,a){
  const V=p.giuntiVista||(p.giuntiVista={});
  for(const key of JK){ const q=J[key],v=V[key]||(V[key]=[0,0,0]); v[0]=q[0]; v[1]=q[1]; v[2]=q[2]; }
  // Copie: i palmi smussati della posa originale non diventano stato della nuova animazione.
  T.nR=T.nR.slice(); T.nL=T.nL.slice();
  // v1.88: finita la parata il corpo si distende nel nuoto poco alla volta. Prima, se il portiere era già ripartito, le gambe saltavano di un
  // metro in un fotogramma: da corpo dritto (la posa della parata) a corpo disteso
  { const r=p.rientroParata;
    if(r&&!p.tentativoPortiere?.attiva){ r.w-=dt/PARATA_RIENTRO;
      if(r.w<=0||r.num!==p.num||p.excluded||game.state==='countdown') p.rientroParata=null;
      else { const u=ease(r.w); T.oriz=(T.oriz||0)*(1-u); for(const [key,q] of Object.entries(r.giunti)){ const v=V[key]; for(let i=0;i<3;i++)v[i]+=(q[i]-v[i])*u; } } } }
  const e=T.oriz||0, hold=ball.holder===p, lato=T.manoS?-1:1;
  gestoVista.protezioneDisegnata=0;      // v1.09: la rotazione della protezione davvero disegnata in questo fotogramma (gesto-vista.js)
  // v2.33: chi perde la palla mentre la tira su dall'acqua non la sta più raccogliendo. Prima quel ricordo restava fino al suo gesto dopo, anche per minuti, e gli
  // toglieva i movimenti dei video (il marcatore disteso di fianco al centroboa) e le braccia che seguono come una molla (arti-lisci.js)
  if(p.pesca&&!hold) p.pesca=null;
  // PRESA_ACQUA: alla presa di una palla bassa davanti, la pesca parte dal punto della presa (sistema del giocatore, unità del corpo)
  { const rp=ball.raccordoPresa;
    if(hold&&!p.tenevaVista&&rp&&game.time-rp.t<0.05&&rp.y<PRESA_ACQUA.alta&&!p.act&&!p.charging&&(p.oriz||0)<PRESA_ACQUA.dritto){
      const c=p.fx, sn=-p.fz, dx=rp.x-p.x, dz=rp.z-p.z, Pl=[(dx*c-dz*sn)/VIS,Math.max(0.03,rp.y/VIS),(dx*sn+dz*c)/VIS];
      if(!p.isGK&&Pl[0]>-0.3) gestoVista.riparte={t:rp.t,Pl,w:0,q:0,parte:false};
      // v1.95: chi è già nella posa del video la raccoglie come nel video; gli altri con il gesto di prima
      const V3=p.mesh.corpo?.pallaVideo;
      if((V3?.stato&&V3.peso>(V3.stato==='raccoglie'?.2:.6)||V3&&game.time-(gestoVista.ultimaPresaVolo??-9)<.055)&&(V3.stato==='prende'||V3.stato==='alta'||calmoPerRaccogliere(p))) { if(V3.stato!=='prende'&&V3.stato!=='alta') p.raccolta=game.time; }
      else if(Pl[0]>0.05) { p.pesca={t0:game.time,D:PRESA_ACQUA.durata,Pl,presa:true}; p.pescaDi=null; } }
    p.tenevaVista=hold; }
  T.polsoR=0.16+0.06*Math.sin(t*5.5+p.uid); T.polsoL=0.16-0.06*Math.sin(t*5.5+p.uid);
  // braccia morbide e distese (corpo.js, BRACCIO_MORBIDO): meno nella bracciata del crawl, che vuole il gomito alto
  T.morbidoR=T.morbidoL=1-0.75*(T.oriz||0);
  T.torsioneVista=Math.sin(p.phase)*0.06*e;
  if(!p.charging&&!p.act){ p.alzaTenuta=0; p.alzaSchizzo=false; }      // v2.23: la salita dell'alza e tira tenuto vale solo per il gesto che segue subito
  T.pronR=T.pronL=undefined;T.alzataTiro=0;T.saleVolo=0;T.costume=0;T.pendeAlza=0;T.alzaSpazio=null;T.rilancio=0;T.accompagna=0;T.preparaAlVolo=false;T.gambeFinta=null;T.fintaVelocita=0;
  portaDavanti(p,V,T,gestoVista,hold,e,dt);
  const arrivoPresa=p.isGK&&hold&&!p.act&&!p.charging&&ball.contattoPortiere?.parte==='mano'?game.time-ball.contattoPortiere.t:Infinity;
  const chiusura=arrivoPresa>=0?1-ease(clamp(arrivoPresa/.24,0,1)):0;
  const parata=p.isGK&&(!hold||chiusura>0)&&p.tentativoPortiere;
  if(parata?.attiva&&parata.gid===p.uid&&parata.num===p.num&&parata.scheda===p.scheda&&!p.excluded){
    // La stessa posa numerica muove il modello e i volumi che toccano la palla.
    // Un tentativo in ritardo non disegna più le mani già sul bersaglio.
    for(const [key,q] of Object.entries(parata.giunti)){
      const v=V[key],peso=hold?chiusura:1;
      for(let i=0;i<3;i++)v[i]+=(q[i]-v[i])*peso;
    }
    orientaManiPortiere(T,parata); p.rientroParata={giunti:parata.giunti,w:hold?chiusura:1,num:p.num};
    const urto=ball.contattoPortiere;
    if(urto?.parte==='mano'&&game.time>=urto.t&&(hold||game.time-urto.t<.15))T.puntoPallaParata=urto.punto;
    else if(!parata.inAttesaLettura&&ball.state==='flight'&&parata.fine===undefined)T.puntoPallaParata=[ball.x,ball.y,ball.z];
    if(hold){
      T.chiusuraPortiere=chiusura;T.latoPresaPortiere=urto.latoMano||parata.latoMano;
      T.ballHand=true;T.ballDavanti=0;
    }
    rotazioneProtezioneVista(gestoVista,0,dt);
    return V;
  }
  const riceve=ball.state==='flight'&&ball.target===p;      // chi sta per ricevere porta subito le braccia davanti (bracciaDavanti); dalla v2.87 anche la sua mano gira attorno alla spalla
  const braccio=(s,mano,hint,n,polso,k=1)=>{
    const suff=s>0?'R':'L', spalla=V['s'+suff];
    const h=k>0&&k<1&&!a&&!p.charging?manoAttorno(spalla,V['h'+suff],mano,k,s):mix3(V['h'+suff],mano,k), piega=ik(spalla,h,L1,L2,hint);
    V['e'+suff]=k<1?gomitoGraduale(spalla,piega[1],V['e'+suff],piega[0],k,s):piega[0]; V['h'+suff]=piega[1];
    T['n'+suff]=mix3(T['n'+suff],n,k); T['polso'+suff]=T['polso'+suff]*(1-k)+polso*k;
  };
  const attoRigore=a?.caricaRigore!=null?a:null;
  // v2.78: anche l'alza e tira di chi non è un campione è il gesto del rigore, dal primo fotogramma
  if ((game.penalty===p&&hold)||attoRigore||p.rigoreV||alzaNormale(p)) {
    return posaRigore(V,T);
  }
  // v1.60: chi abbocca a una finta scatta su con le braccia alte (stessi punti di creaAttesaPortiere) e torna subito basso.
  if(p.isGK&&!hold){ const k=bracciaAbboccate(p,game.time);
    if(k>0){ for(const key of JK) V[key][1]+=.03*k;
      for(const s of [1,-1]) braccio(s,add3(V[s>0?'sR':'sL'],[0.14,0.34,s*0.36]),[0,-0.3,s],[1,0.15,s*0.25],0.08,k); } }
  // SALTO DEL PORTIERE (v1.11, FINTA_DIETRO; Ale: «quasi bloccando la palla prima del tiro per far "saltare il portiere"»): il portiere
  // che abbocca alla finta dietro la testa esce dall'acqua fino a FINTA_DIETRO.salto metri con le braccia alte e ricade in
  // FINTA_DIETRO.aria secondi. Solo disegno: J, sagoma e parata seguono la regola del gioco (gkFinta in fisica.js).
  if(p.isGK&&!hold){ const u=(game.time-(p.saltoFinta??-9))/FINTA_DIETRO.aria;
    if(u>0&&u<1){ const k=Math.sin(Math.PI*u), su=FINTA_DIETRO.salto/VIS*k;
      for(const key of JK) V[key][1]+=su;
      for(const s of [1,-1]) braccio(s,add3(V[s>0?'sR':'sL'],[0.12,0.42,s*0.36]),[0,-0.3,s],[1,0.15,s*0.25],0.08,k); } }
  if(e>0.001){
    // Recupero a gomito alto: la mano resta più bassa del gomito e rientra di
    // taglio; sott'acqua il palmo prende e spinge, anche quando si palleggia.
    for(const s of [1,-1]){
      const a=p.phase+(s>0?0:Math.PI), sn=Math.sin(a), cs=Math.cos(a), recupera=sn<0;
      // v2.87: la bracciata è già lunga quanto il braccio, in curva si accorcia solo quella interna
      const corta=Math.min(1,(hold?0.8:1)*(1-0.42*clamp((p.curvaVista||0)*s,-0.6,1)));
      const spalla=V[s>0?'sR':'sL'];
      spalla[0]+=e*0.018*cs; spalla[1]+=e*0.025*Math.max(0,-sn)+e*0.03*cs;      // v0.55: rollio delle spalle con la bracciata
      // v2.87 (Ale: «uno che nuota a stile libero la mano la distende»): la mano fa la strada di una bracciata vera (CRAWL in bracciata-vista.js), non più un
      // cerchio piccolo attorno alla spalla; anche da che parte sta il gomito è scritto lì, punto per punto
      crawl(a/(2*Math.PI),_manoCrawl,_palmoCrawl,_gomitoCrawl);
      const mano=add3(spalla,[CRAWL.centro+(_manoCrawl[0]-CRAWL.centro)*corta,_manoCrawl[1],s*_manoCrawl[2]]);
      const hint=[_gomitoCrawl[0],_gomitoCrawl[1],s*_gomitoCrawl[2]];
      const palmo=[_palmoCrawl[0],_palmoCrawl[1],s*_palmoCrawl[2]];
      braccio(s,mano,hint,palmo,recupera?-0.10+0.12*(-sn):0.12+0.22*sn,e);
      // v1.99: a metà recupero la mano passa a due palmi dalla spalla e il gomito, che gira attorno alla linea spalla-mano, faceva uno scattino di 5 cm a ogni
      // bracciata (avanti, indietro, di lato in tre fotogrammi). Ora attorno a quella linea segue con un piccolo ritardo (segue = prontezza, 1/s)
      { const G=p.gomitoNuoto||(p.gomitoNuoto={}), key=s>0?'eR':'eL';
        if(G[key]) V[key]=gomitoGraduale(spalla,V[s>0?'hR':'hL'],G[key],V[key],1-Math.exp(-dt*GOMITO_NUOTO.segue),s);
        G[key]=V[key].slice(); }
    }
  } else if(p.gomitoNuoto) p.gomitoNuoto=null;
  T.bracciata=e>0.001?e:0;      // v2.87: quanto delle braccia è la bracciata del nuoto
  if(!p.isGK) bracciaDavanti(p,V,e,!hold&&!a&&!p.charging&&!p.excluded,dt,braccio,riceve);      // v1.97: fra in piedi e nuoto
  if(hold&&e>0.001) posaScarto(p,V,T,braccio);      // v1.84: dribbling e sforbiciata
  const kind=a?.kind||(p.charging?shotKind(p):null), th=kind?(THROW[kind]||THROW.shot):null;
  // v1.09: nel gesto con la palla protetta la rotazione della protezione si scioglie fino al rilascio (residuoProtezioneVista), per
  // tutto il gesto: prima valeva solo sotto 0,7 di assetto e un passaggio che partiva da mezzo disteso la perdeva in un fotogramma
  const residuo=th&&hold?residuoProtezioneVista(gestoVista,a,p.chargeT):0;
  if(th?!hold:(!hold||e>=0.7))rotazioneProtezioneVista(gestoVista,0,dt);
  const fr=a?.frusta||0.18, tt=a?tempoFrustaVista(a):0, carica=gestoVista.carica;
  // v1.11: nella finta dietro la testa il braccio resta a fine accenno a.ferma secondi prima del ritorno (FINTA_DIETRO)
  const ferma=a?.ferma||0, volo=a?clamp(tt/fr,0,1):0, chiude=a?clamp((tt-fr-ferma)/Math.max(0.05,(a.recupero??0.36)-ferma),0,1):0;
  const tiro=T.tiroVista=raccordaCatenaTiroVista(gestoVista,kind==='shot',carica,volo,chiude,lato,e);
  const suff=lato>0?'R':'L', locale=v=>[v[0],v[1],v[2]*lato];
  if(th) T['morbido'+suff]=0.2; else if(hold) T['morbido'+suff]=Math.min(T['morbido'+suff],0.45);
  if(!th){
    const gioca=game.state==='play'||puoMuoversiSuFallo(p);
    const scivolo=gioca&&!p.isGK&&!p.excluded&&!p.uscendo&&!(fight.active&&(fight.boa===p||fight.def===p))
      ? scivoloLateraleVista(p,e):0;
    T.scivoloVista=scivolo;
    // Anche prima del passaggio il compagno che scivola vede chi ha palla.
    // Il collo segue lo sguardo; il corpo può continuare a muoversi di lato.
    if(scivolo&&!hold&&ball.holder?.team===p.team){
      const dx=ball.holder.x-p.x,dz=ball.holder.z-p.z;
      T.testaGiro=-Math.abs(scivolo)*clamp(Math.atan2(-dx*p.fz+dz*p.fx,dx*p.fx+dz*p.fz),-.95,.95);
    }
    // Nel taglio coordinato il collo segue il portatore o la palla in volo;
    // busto e direzione fisica del nuoto restano quelli dell'avanzamento.
    if(!hold&&p.cut?.coordinata&&p.cut.guarda&&(game.state==='play'||puoMuoversiSuFallo(p))){
      const riferimento=ball.state==='flight'?ball:p.cut.guarda;
      const dx=riferimento.x-p.x,dz=riferimento.z-p.z;
      T.testaGiro=clamp(-Math.atan2(-dx*p.fz+dz*p.fx,dx*p.fx+dz*p.fz),-1.1,1.1);
    }
    // RICEZIONE (v0.63, foglio a tre lati): chi aspetta il passaggio guarda la palla che arriva (prima guardava dritto davanti a sé)
    if(!hold&&ball.state==='flight'&&ball.kind==='pass'&&ball.target===p){
      const dx=ball.x-p.x, dz=ball.z-p.z;
      // Durante l'ultima bracciata può già seguire la palla con il collo.
      // A corpo disteso resta una piccola occhiata, anche prima dell'alzata.
      T.testaGiro=clamp(-Math.atan2(-dx*p.fz+dz*p.fx,dx*p.fx+dz*p.fz),-RICEZIONE_TESTA,RICEZIONE_TESTA)*(1-.72*e);
    }
    // ESULTANZA (v0.63, punto 10): dopo il gol chi ha segnato si alza con la bicicletta e agita il pugno con il braccio alzato
    // (prima alzava solo il braccio). È quello che il replay mostra nel primo piano. Solo disegno, a gioco fermo.
    // v1.04: con il corpo vero esulta con le clip del pacchetto v12 (esultanza-registrata.js); questa resta senza corpo.
    if(e<0.4&&tempoEsultanza(p)!==null&&!esultanzaRegistrata(p)){
      const te=2.6-game.timer, k=ease(clamp((te-0.06)/0.3,0,1))*(1-e), pugno=ease(clamp((te-0.35)/0.25,0,1));
      for(const j of JK) V[j][1]+=ESULTA.su*k;
      const batte=Math.sin(Math.max(0,te-0.35)*2*Math.PI*ESULTA.ritmo)*pugno;
      // Con l'avambraccio verticale il riferimento del palmo deve restare
      // trasversale: quello quasi rivolto in alto torceva la mano nel replay.
      braccio(1,add3(V.sR,[0.08,ESULTA.alto+ESULTA.pugno*batte,0.14]),[-0.4,0.1,1],[1,0.05,0],0.04,k);
    }
    if(hold&&e<0.7){
      // v0.55 (Ale: «tengono la palla come un vassoio», «gomito girato al contrario»): palla alta come un pallanuotista, gomito
      // in fuori all'altezza della spalla, avambraccio dritto, mano DIETRO la palla con il palmo in avanti e il polso piegato
      // all'indietro (prima: palmo al cielo e gomito basso attaccato al fianco). Solo disegno: p.ballW non cambia.
      // PALLA PROTETTA (Ale: «terrei il braccio e la palla dietro la mia testa»): con un avversario vicino la palla va a braccio
      // teso dietro la testa, dalla parte opposta all'avversario (resta sul lato del braccio che la tiene)
      let o=null,od=PROTEGGI_DIST;
      for(const q of allPlayers){ if(q.team===p.team||q.excluded||q.isGK) continue; const d=Math.hypot(q.x-p.x,q.z-p.z); if(d<od){ od=d; o=q; } }
      if(p.giroPV) o=null;      // v2.03: chi sta facendo il giro con la palla la protegge girando tutto il corpo (giro-vista.js)
      // v0.55 (Ale: «posizione del braccio totalmente innaturale; il corpo e la testa devono essere girati»): per proteggere la
      // palla NON si stende il braccio dietro la schiena a busto fermo; si GIRANO spalle, busto e testa, mettendo la spalla libera
      // verso l'avversario e la palla dall'altra parte, con il braccio di lato e in alto (rotazione fino a PROTEGGI_GIRO rad)
      let k=0, obiettivoGiro=0;
      if(o){ const dx=o.x-p.x,dz=o.z-p.z,l=Math.hypot(dx,dz)||1, av=(dx*p.fx+dz*p.fz)/l, la=(-dx*p.fz+dz*p.fx)/l;
        k=clamp((PROTEGGI_DIST-od)/0.6,0,1);
        // la spalla della palla (z = lato) ruota verso la direzione opposta all'avversario
        let d=Math.atan2(-la,-av)-Math.atan2(lato,0); while(d>Math.PI) d-=2*Math.PI; while(d<-Math.PI) d+=2*Math.PI;
        T.protegge=k; obiettivoGiro=(diSpalle(p)?clamp(d,-PROTEGGI_GIRO,PROTEGGI_GIRO):giroProtezione(d*lato,PROTEGGI_GIRO,(gestoVista.protezione||0)*lato)*lato)*k*(1-e); }
      const giro=rotazioneProtezioneVista(gestoVista,obiettivoGiro,dt)*(1-ease(clamp((e-.4)/.3,0,1)));      // v1.96: si scioglie mentre si distende, prima a 0,7 spariva di colpo e busto e gambe scattavano di 15-25 gradi
      if(Math.abs(giro)>0.01){ const c=mix3(V.sL,V.sR,0.5), cs=Math.cos(giro), sn=Math.sin(giro);
        const ruota=v=>{ const x=v[0]-c[0], z=v[2]-c[2]; v[0]=c[0]+x*cs-z*sn; v[2]=c[2]+x*sn+z*cs; };
        for(const key of ['sR','sL','eR','eL','hR','hL']) ruota(V[key]); ruota(V.head);
        // le spalle girano di −giro attorno alla verticale (ruota): la torsione rispetto al bacino ha lo stesso segno (v1.06)
        T.torsioneVista=(T.torsioneVista||0)-giro*(1-GIRO_BACINO_VISTA); gestoVista.protezioneDisegnata=giro; T.giroProtezione=giro; }
      // Testa verso la porta e collo entro il proprio limite durante la rotazione.
      if(o){ const g=[goalX(p.team)-p.x,-p.z], gl=Math.hypot(g[0],g[1])||1, ga=(g[0]*p.fx+g[1]*p.fz)/gl, gz=(-g[0]*p.fz+g[1]*p.fx)/gl;
        const versoPorta=clamp(Math.atan2(gz,ga),giro-TESTA_GIRO,giro+TESTA_GIRO);
        T.testaGiro=-versoPorta*k*(1-e); }
      // CENTROBOA CON IL DIFENSORE DIETRO (v0.55, Ale: «la palla non può stare nel dorso della mano: o sta in acqua oppure il
      // giocatore per tenerla in mano si deve girare o tirare una beduina o una sciarpa»): finché non fa un gesto, la palla resta in
      // acqua davanti a lui, con la mano sopra (palmo in giù); girata, beduina e sciarpa sono i gesti che la alzano
      if(fight.active&&fight.boa===p&&fight.def){ const q=fight.def, dx=q.x-p.x, dz=q.z-p.z, l=Math.hypot(dx,dz)||1;
        if((dx*p.fx+dz*p.fz)/l<-0.3){
          braccio(lato,add3(V['s'+suff],locale(BOA_ACQUA)),locale([-0.2,-0.6,1]),locale([0.12,-1,0.05]),0.15,1-e);
          T.pallaInAcqua=1-e; return V; } }
      const R2=v=>{ const cs=Math.cos(giro), sn=Math.sin(giro); return [v[0]*cs-v[2]*sn,v[1],v[0]*sn+v[2]*cs]; };
      // v0.87 (MANO_FINTA): il palmo segue dove sta davvero la mano disegnata (per esempio mentre torna sopra la testa dalla carica
      // di una finta): dietro la testa al cielo, sopra la testa in avanti come nella v0.55 (PALMO_PALLA), davanti in giù
      const mano=R2(locale(mix3(HOLD_VISTA,[-0.06,0.38,0.30],k))), Bv=p.bracciaVista?.['h'+suff];
      const pf=palmoFinta((Bv?Bv[0]:V['s'+suff][0]+mano[0])-V.head[0]), n=R2(locale(mix3(pf.n,[0.25,0.85,0.25],k)));
      let hM=add3(V['s'+suff],mano), nM=n, hintM=R2(locale(GOMITO_FUORI)), flexM=pf.polso*(1-k)+0.1*k;
      // PRESA_ACQUA: la mano arriva sopra la palla, ci passa sotto e la porta alla posizione della palla tenuta
      // chi riparte subito a nuotare non raccoglie: la palla va davanti alla testa
      if(p.pesca?.presa&&e>0.25) p.pesca=null;
      if(p.pesca?.presa){ const pe=p.pesca, u=(game.time-pe.t0)/pe.D;
        if(u<1.35){
          const sopra=add3(pe.Pl,[-0.03,0.07,0.03*lato]), sotto=add3(pe.Pl,[-0.07,-0.05,0.04*lato]), giu=[0.3,-1,0], palmoSu=[0.2,1,0.1*lato];
          let h, nn;
          if(u<PESCA.arriva){ h=sopra; nn=giu; }
          else if(u<PESCA.sotto){ const q=ease((u-PESCA.arriva)/(PESCA.sotto-PESCA.arriva)); h=mix3(sopra,sotto,q); nn=mix3(giu,palmoSu,q); }
          else { const q=ease(clamp((u-PESCA.sotto)/(1-PESCA.sotto),0,1)); h=mix3(sotto,hM,q); nn=mix3(palmoSu,nM,q); }
          const w=1-ease(clamp((u-1)/0.35,0,1));
          hM=mix3(hM,h,w); nM=mix3(nM,nn,w); hintM=mix3(hintM,[-0.1,0.2,lato],w); flexM=flexM*(1-w)+0.1*w;
          T.pescaPalla=pescaPalla(u); T.pescaPl=pe.Pl;
        } else p.pesca=null; }
      // La presa cede verso il corpo dopo la posa di palla protetta: prima
      // questo accompagnamento era calcolato sopra e poi sovrascritto dal
      // braccio in posizione di attesa. Un nuovo gesto o la pesca prevalgono.
      if(!p.isGK&&p.ricevutoPassaggio&&!p.pesca?.presa){
        const eta=game.time-p.ricevutoT;
        if(eta>=0&&eta<RICEZIONE_VISTA.durata){
          const da=p.daChi,dx=da?da.x-p.x:p.fx,dz=da?da.z-p.z:p.fz,len=Math.hypot(dx,dz)||1;
          const avanti=(dx*p.fx+dz*p.fz)/len,fianco=(-dx*p.fz+dz*p.fx)/len;
          const assorbi=Math.sin(Math.PI*eta/RICEZIONE_VISTA.durata)*RICEZIONE_VISTA.peso*(1-e);
          hM=mix3(hM,add3(V['s'+suff],[avanti*0.31,0.30,fianco*0.25]),assorbi);
          nM=mix3(nM,[avanti,0.6,fianco],assorbi);flexM=flexM*(1-assorbi)-0.16*assorbi;
        }
      }
      braccio(lato,hM,hintM,nM,flexM,(1-e)*sfumaDisteso(e));
    }
    const via=gestoVista.riparte;
    if(via&&!via.mano){ const Q=RIPARTE_ACQUA, suo=hold&&T.ballHand&&ball.raccordoPresa?.t===via.t&&!p.act&&!p.charging&&!(T.pallaInAcqua>0);
      if(suo&&!via.parte&&e>Q.da&&game.time-via.t<Q.entro){
        // v2.07: il giro attorno alla testa parte da dove la palla è disegnata adesso, non dal punto della presa: con i movimenti dei video la mano l'ha già
        // alzata, e tornava al punto della presa in tre fotogrammi (fino a 36 cm in uno)
        const b=p.ballVistaW; if(b){ const [c,sn]=fronteVista(p), dx=b[0]-p.x, dz=b[2]-p.z; via.Pl=[(dx*c-dz*sn)/VIS,b[1]/VIS,(dx*sn+dz*c)/VIS]; }
        const x=via.Pl[0]-V.head[0], z=via.Pl[2]-V.head[2]; Object.assign(via,{parte:true,w:T.pescaPalla||0,r:Math.hypot(x,z),a:Math.atan2(z,x)}); p.pesca=null; }
      via.w=clamp(via.w+(suo&&via.parte&&e>Q.da/2&&e<.98?dt/.05:-dt/Q.sfuma),0,1);
      if(!hold||p.act||p.charging||!via.parte&&game.time-via.t>=Q.entro||via.parte&&!via.w) gestoVista.riparte=null;
      else if(via.parte){ via.q=Math.min(1,via.q+dt/Q.porta);
        const k=ease(via.q), w=ease(via.w), raggio=Math.max(Q.viso,via.r)*(1-k)+0.30*k, ang=via.a*(1-k);      // gira attorno alla testa, mai attraverso la faccia
        const dove=[V.head[0]+raggio*Math.cos(ang),via.Pl[1]*(1-k)+0.05*k,V.head[2]+raggio*Math.sin(ang)];
        T.pescaPalla=w; T.pescaPl=dove;
        const lasciata=ease(clamp((e-Q.lasciata[0])/(Q.lasciata[1]-Q.lasciata[0]),0,1));      // poi si apre di lato, pronta a tirare l'acqua: non resta davanti alla faccia
        braccio(lato,mix3(add3(dove,[-0.05,0.07,0.03*lato]),add3(V['s'+suff],[0.34,-0.13,0.2*lato]),lasciata),[-0.2,-0.3,lato],[0.3,-1,0],0.1,w*(1-ease(clamp((e-Q.lascia[0])/(Q.lascia[1]-Q.lascia[0]),0,1)))); } }
    // BRACCIA «A POLPO» (v0.55): da verticali, senza palla e senza gesti, le mani remano larghe ai lati per coprire spazio
    if(!hold&&e<0.7&&!p.isGK){
      for(const s of [1,-1]){ const sf=s>0?'R':'L', sp=V['s'+sf], h=V['h'+sf];
        // braccio già alzato (muro, marcatura, cinque): lo lascia com'è
        if(h[1]>sp[1]-0.02) continue;
        const g=Math.sin(t*3.2+p.uid+(s>0?0:1.3));
        braccio(s,add3(sp,[0.16+0.05*g,-0.13,s*(0.40+0.04*g)]),[0,-1,s*0.8],[0.1*g,-1,s*0.3],0.18,(1-e)*0.85*sfumaDisteso(e));
      }
    }
    // Nello scivolamento la mano spinge l'acqua al contrario dello spostamento,
    // poi torna di taglio vicino alla superficie. Chi riceve o ha già la palla
    // rema soltanto con la mano libera, continuando la stessa passata dopo il tocco.
    if(scivolo){
      const peso=Math.abs(scivolo), verso=Math.sign(scivolo);
      const ricevente=ball.state==='flight'&&ball.kind==='pass'&&ball.target===p;
      for(const s of [1,-1]){
        const sf=s>0?'R':'L', sp=V['s'+sf];
        if((hold||ricevente)&&s===(p.mano==='S'?-1:1))continue;
        if(!hold&&!ricevente&&V['h'+sf][1]>sp[1]-.02)continue;
        const fase=t*4.8+p.uid+(s>0?0:Math.PI), arco=Math.sin(fase), spinta=(1+Math.cos(fase))*.5;
        const h=add3(sp,[.23+.065*Math.cos(fase),-.12-.11*spinta,s*.26-verso*.15*arco]);
        braccio(s,h,[-.10,-.85,s*.65],[.16,-1+.65*spinta,-verso*.92*spinta],.12+.09*spinta,peso);
      }
    }
    const attesaVolo=attendeAlVolo(p),rp=ball.raccordoPresa;
    if(attesaVolo)gestoVista.ultimaPresaVolo=game.time;
    const presaVolo=hold&&rp&&game.time-rp.t<.045&&Math.abs(game.time-(gestoVista.ultimaPresaVolo??-9))<.055;
    if(attesaVolo||presaVolo){
      // La mano intercetta il passaggio sulla propria spalla. Al primo
      // fotogramma di possesso continua a sostenerlo nello stesso punto.
      const palla=attesaVolo?ball:rp,dx=palla.x-p.x,dz=palla.z-p.z;
      const velocita=Math.max(1,Math.hypot(ball.vx,ball.vz));
      // v2.13: a chi si alza dallo scivolamento di fianco il passaggio arriva da vicino, e l'anticipo partirebbe già a metà: sale da zero, senza saltelli
      const anticipo=saleDalFianco(p,presaVolo?1:ease(clamp(1-Math.hypot(dx,dz)/(velocita*.55),0,1)),dt);
      for(const j of JK)V[j][1]+=.22*anticipo;
      V.hip[0]+=(V.chest[0]-V.hip[0])*.85*anticipo;
      T.alzataTiro=anticipo;T.preparaAlVolo=anticipo>0;gestoVista.saleVolo=anticipo;gestoVista.scendeVolo=1;
      const s=p.mano==='S'?-1:1,sp=V[s<0?'sL':'sR'],d=Math.hypot(dx,dz)||1;
      const av=(dx*p.fx+dz*p.fz)/d,fianco=(-dx*p.fz+dz*p.fx)/d;
      const altezza=clamp(palla.y/VIS-sp[1]-.06,-.24,.57);
      braccio(s,add3(sp,[.07+.15*av,altezza,.035*s+.16*fianco]),[-.18,.08,s],[av,.40,fianco],-.12,anticipo);
      braccio(-s,add3(V[s<0?'sR':'sL'],[.20,-.16,-.28*s]),[0,-1,-s],[.1,-1,-.2*s],.18,anticipo);
    }
    // v1.93: se poi non tira al volo il corpo scende poco alla volta. Prima cadeva di 22 cm in un fotogramma, subito dopo la presa.
    else if(gestoVista.scendeVolo>0){
      gestoVista.scendeVolo=p.act?.primaIntenzione?0:Math.max(0,gestoVista.scendeVolo-dt/VOLO_SCENDE);
      const resta=gestoVista.saleVolo*ease(gestoVista.scendeVolo);T.saleVolo=resta;T.alzataTiro=resta;
      for(const j of JK)V[j][1]+=.22*resta;
      V.hip[0]+=(V.chest[0]-V.hip[0])*.85*resta;
    }
    // La posa fisica prepara la destra prima di una presa. Il mancino anticipa
    // invece la palla con la sinistra, la stessa mano che la terrà dopo il tocco.
    // v2.03: non nel giro con la palla (giro-vista.js): lì il corpo disegnato gira e la palla, per il fronte del gioco, è dietro la schiena; la mano la porta la presa del video
    if(!hold&&!T.preparaAlVolo&&!p.isGK&&p.mano==='S'&&!p.giroPV&&ball.state==='flight'&&ball.kind==='pass'&&ball.target===p){
      const dx=ball.x-p.x, dz=ball.z-p.z, velocita=Math.hypot(ball.vx,ball.vz)||1;
      const peso=ease(clamp(1-Math.hypot(dx,dz)/(velocita*.45),0,1))*(1-e);
      if(peso>0){
        const arrivo=[(dx*p.fx+dz*p.fz)/VIS,ball.y/VIS,(-dx*p.fz+dz*p.fx)/VIS];
        const normale=arrivo.map((v,i)=>v-V.sL[i]);
        braccio(-1,arrivo,[-.10,-.4,-1],normale,-.12,peso);
        braccio(1,add3(V.sR,[.20,-.14,.33]),[0,-1,.7],[.1,-1,.2],.18,peso*(1-Math.abs(scivolo)));
      }
    }
    // Solo chi ha ceduto sul lato indicato dalla finta porta la spalla e una
    // mano in quella linea; la mano opposta rema. La copertura torna gradualmente.
    const attacco=ball.holder?.team||(ball.state==='flight'?ball.lastTeam:null);
    if(attacco&&attacco!==p.team&&!p.isGK&&!p.excluded&&game.state==='play'){
      const m=muroFintaVista(p,game.time,e);
      if(m){
        const {braccio:s,avanti,fianco,peso}=m;
        for(const key of ['chest','head','sL','sR']){
          V[key][0]+=.075*avanti*peso;
          V[key][2]+=.075*fianco*peso;
        }
        const alta=V[s>0?'sR':'sL'], bassa=V[s>0?'sL':'sR'];
        braccio(s,add3(alta,[.13+.23*avanti,.45,.10*s+.29*fianco]),[-.12,.08,s],[1,.1,.25*s],.10,peso);
        braccio(-s,add3(bassa,[.20,-.17,-.32*s]),[0,-1,-s],[.1,-1,-.2*s],.18,peso);
      }
    }
    // v2.24: guardia alta davanti a chi carica, tira o finta (GUARDIA_ALTA)
    if(T.guardia){ const {braccio:g,peso}=T.guardia, M=GUARDIA_ALTA.mano; braccio(g,add3(V[g>0?'sR':'sL'],[M[0],M[1],M[2]*g]),[0,-.3,g],[1,.1,0],T[g>0?'polsoR':'polsoL']||0,peso); }
    bracciaSulDorso(p,V,T,braccio,t);      // v1.84
    posaManoFianco(p,V,T,braccio);      // v1.76: braccio teso sulla palla di chi nuota a fianco
    return V;
  }
  const finta=kind==='fake'&&a, chiudeV=finta?0:chiude;
  const ff=finta?formaFinta(p,a):null;
  const stile=finta?(a.stileFinta||stileFinta(p.scheda)):null, fp=finta?(FINTE[stile]||FINTE.larga):null;
  const caricata=mix3(HOLD_VISTA,fp?fp.vista:CARICA_VISTA[kind]||CARICA_VISTA.shot,carica);
  const gestoFinta=finta?gestoFintaVista(stile,ff,a,caricata):null;
  const busto=finta?gestoFinta.fase:ease(clamp((volo-0.02)/0.70,0,1));
  const braccioK=finta?gestoFinta.fase:ease(clamp((volo-0.14)/0.86,0,1)), polso=ease(clamp((volo-0.62)/0.38,0,1));
  const rientra=ease(clamp((chiudeV-0.55)/0.45,0,1));
  const base0=finta?-.42*fp.torsione:kind==='shot'||kind==='torsione'?-.84:kind==='beduina'||kind==='rovesciata'?.72:kind==='sciarpa'?-.72:th.tw0;
  // v1.49 (TIRO_AVANTI): nei tiri verso la porta il busto arriva al rilascio di fronte alla porta e non gira oltre; prima la torsione
  // chiudeva a 0,72 rad (41°), il polso a 0,18 e palombella, colonnello e schizzo fino a 0,25 dalla parte del braccio che tira.
  const base1=TIRO_AVANTI.tiri.includes(kind)?TIRO_AVANTI.busto:th.tw1;
  // PASSAGGIO DI LATO (v0.63, foglio a tre lati): verso il compagno il busto gira (di più se il passaggio va dalla parte opposta al
  // braccio, dove prima l'avambraccio passava davanti al viso e la mano finiva sulla faccia), la testa lo guarda e la mano lo segue
  // anche nell'accompagnamento. Le gambe e il bacino restano verso la porta. Solo disegno.
  let angPass=0, giroPass=0;
  if(kind==='pass'&&a?.aim){
    const dx=a.aim[0]-p.x, dz=a.aim[1]-p.z, av=dx*p.fx+dz*p.fz, laM=-dx*p.fz+dz*p.fx;
    angPass=Math.atan2(laM*lato,av);      // nel sistema del destro: positivo = dalla parte del braccio che passa
    // v1.96: chi ha passato e si gira per ripartire dà la schiena al compagno: il busto resta girato dalla parte in cui era, non si ribalta dall'altra
    if(!a.rovesciato){ const era=a.angVista??angPass; if(angPass-era>Math.PI)angPass-=2*Math.PI; else if(angPass-era<-Math.PI)angPass+=2*Math.PI; a.angVista=angPass; }
    if(a.rovesciato){ angPass=angoloRovesciato(angPass); sollevaRovesciato(V,e,carica*(1-rientra)); }      // v1.84
    const k=(angPass<0?PASSAGGIO_VISTA.opposto:PASSAGGIO_VISTA.stesso)*carica*(1-rientra);
    giroPass=a.rovesciato?giroRovesciato(angPass)*carica*(1-rientra):clamp(-angPass*k,-PASSAGGIO_VISTA.max,PASSAGGIO_VISTA.max);
    T.testaGiro=a.rovesciato?clamp(-angPass*lato,-ROVESCIATO_VISTA.testa,ROVESCIATO_VISTA.testa)*carica*(1-rientra):clamp(-angPass*lato,-PASSAGGIO_VISTA.testa,PASSAGGIO_VISTA.testa)*carica*(1-rientra);
  }
  // v0.99: beduina e sciarpa hanno una loro linea del tempo (schiena-vista.js): busto, braccio, palmo e polso coordinati
  const sv=gestoSchiena(kind)?posaSchiena(kind,th,faseSchiena(p,a,game.time)):null;
  if(finta) {
    T.fintaTorace=gestoFinta.torace*lato;
    T.fintaPendenza=gestoFinta.pendenza;
    T.flessioneFinta=gestoFinta.flessione;
    T.testaGiro=gestoFinta.sguardo*lato;
  }
  const twist=finta?base0*carica*lato+T.fintaTorace:sv?sv.twist*lato:((base0*carica*(1-busto)+base1*busto)*(1-ease(chiudeV))+giroPass)*lato;
  const centro=mix3(V.sL,V.sR,0.5), mezzo=Math.hypot(V.sR[0]-V.sL[0],V.sR[2]-V.sL[2])/2;
  for(const s of [1,-1]){
    const spalla=V[s>0?'sR':'sL'];
    spalla[0]=centro[0]+s*mezzo*Math.sin(twist); spalla[2]=centro[2]+s*mezzo*Math.cos(twist);
    spalla[1]+=0.018*carica*(1-chiudeV)*(s===lato?1:-0.3);
  }
  T.torsioneVista=twist*(1-e*0.6);
  const avanti=sv?sv.avanti:(-0.025*carica*(1-busto)+0.035*busto)*(1-chiudeV)+(gestoFinta?.pendenza||0)*.22;
  V.chest[0]+=avanti; V.head[0]+=avanti*0.6;
  // Il peso passa dal lato dominante arretrato al piede controlaterale avanti;
  // il core conclude la rotazione con un piccolo piegamento, restando verticale.
  V.hip[0]+=tiro.trasferimento;
  V.chest[0]+=tiro.crunch*.14; V.head[0]+=tiro.crunch*.05;
  let rilascio=th.R;
  if(kind==='shot'){
    const ang=(146.7+10.8*clamp((p.st.sht-0.7)/0.3,0,1))*Math.PI/180;
    const d=Math.sqrt(L1*L1+L2*L2-2*L1*L2*Math.cos(ang))/Math.hypot(...rilascio);
    rilascio=rilascio.map(v=>v*d);
  }
  // finta personale (finte.js): ogni giocatore ha il suo gesto (larga, a raffica, di polso, mezza, di bomba, di spalla)
  // v2.10: in una variante dai video il corpo si muove come nel video (affonda con la palla che scende, sale con la gambata a rana, la spalla della
  // palla si abbassa nella finta bassa) al posto della piccola alzata dello stile; il braccio può girare più svelto (svelto)
  const fv=finta?gestoFinta.variante:null;
  if(fv){
    // al culmine il corpo del gioco ricade di colpo (finisce la spinta del gesto, regione POSE) e continua a scendere per qualche fotogramma: la
    // variante ricorda la quota del culmine e lascia andare tutta la ricaduta lungo il ritorno (sostiene), così corpo e braccio scendono insieme
    // (misurare solo il primo gradino lasciava passare il secondo: testa e spalle giù di altri 4,5-5,2 cm in un fotogramma)
    const quota=V.hip[1]; if(!a.done||ff.culmine==null) ff.culmine=quota;
    const sostegno=Math.max(0,ff.culmine-quota)*fv.sostiene;
    for(const k of ['hip','head','chest','sR','sL']) V[k][1]+=fv.alza+sostegno;
    for(const k of ['kL','kR','fL','fR']) if(V[k]) V[k][1]+=sostegno;
    V['s'+suff][1]-=fv.spalle; V[lato>0?'sL':'sR'][1]+=fv.spalle*0.4;
    T.gambeFinta=fv.gambe; T.fintaVelocita=fv.svelto; T.affondaFinta=Math.min(T.affondaFinta,fv.alza*VIS);
    // il braccio della palla sale e scende insieme al corpo: la mano disegnata segue la posa con un piccolo ritardo (bracciaVista) e, quando al culmine
    // il corpo scende di colpo, restava in alto con il braccio stirato
    { const B=p.bracciaVista, y=V['s'+suff][1]; if(B&&ff.spallaY!=null) for(const k of ['e'+suff,'h'+suff]) if(B[k]) B[k][1]+=y-ff.spallaY; ff.spallaY=y; } }
  else if(fp&&fp.alza){ const su=fp.alza*gestoFinta.fase; for(const k of ['head','chest','sR','sL']) V[k][1]+=su; }
  // TIRO DA FUORI (v0.61, Mandić e Varga nei video di Ale): chi tira forte da lontano esce dall'acqua molto di più, quasi fino ai
  // fianchi, in circa 0,4 s. Solo il corpo disegnato: la palla parte sempre da p.ballW (il raccordo di render.js unisce i due).
  if((kind==='shot'||kind==='torsione')&&a){
    const lontano=clamp((Math.hypot(12.5*p.team.dir-p.x,p.z)-ALZATA_TIRO.da)/ALZATA_TIRO.rampa,0,1);
    const giaAlto=a.primaIntenzione==='sopraSpalla'&&a.t<.22?1-ease(a.t/.22):0;
    // v2.23: nell'alza e tira tenuto da chi gioca il corpo è già salito mentre teneva TIRO (sotto): il gesto riparte da quella quota e non da zero;
    // v2.38: e se ha lasciato prima della fine della carica continua a salire da lì
    const alza=eAlzaTira(p,a);
    if(alza&&a.alzaDa===undefined){ a.alzaDa=p.alzaTenuta||0; if(p.alzaSchizzo) a.costumeSchizzo=true; }
    const daQui=x=>alza&&a.alzaDa>0&&a.t<a.wind?a.alzaDa+(1-a.alzaDa)*x:x;
    const k=Math.max(giaAlto,lontano*daQui(carica*(1-0.7*chiude))),su=ALZATA_TIRO.su*k+.10*giaAlto;
    if(su>0) for(const j of JK) V[j][1]+=su;
    const c=giaAlto?0:quotaCostume(p,a)*(alza&&a.alzaDa>0?Math.max(daQui(tempoCostume(a)),a.alzaDa*(1-ease(clamp((a.t-a.wind-a.frusta)/0.30,0,1)))):tempoCostume(a));
    if(c>0){ for(const j of JK) V[j][1]+=TIRO_COSTUME.su*c; T.costume=c;
      // la spinta delle gambe si vede: un ventaglio d’acqua dietro il corpo, una volta sola a metà salita
      if(c>0.45&&!a.costumeSchizzo){ a.costumeSchizzo=true; evento('costume',p.x-p.fx*0.22,0,p.z-p.fz*0.22,clamp(quotaCostume(p,a),0.3,1),-p.fx,-p.fz); } }
    T.alzataTiro=Math.max(k,T.saleVolo);      // corpo.js lascia salire il bacino fin quasi al pelo dell'acqua (le gambe restano sotto)
  }
  // v2.25 GIRATA DI SCHIENA: il corpo esce fino alla vita mentre si apre il braccio della palla, con un ventaglio d'acqua dalla parte dell'altro
  if(kind==='girataTiro'&&a){
    const q=quotaGirata(sv.u)*rampa(p.stamina??1,GIRATA_VISTA.fiato);
    if(q>0){ for(const j of JK) V[j][1]+=GIRATA_VISTA.su*q; T.alzataTiro=Math.max(T.alzataTiro||0,q); T.costume=Math.max(T.costume||0,GIRATA_VISTA.costume*q); }
    if(sv.u>GIRATA_VISTA.schizzo&&!a.schizzoGirata){ a.schizzoGirata=true; const v=a.giroTiro?.verso||1; evento('costume',p.x+p.fz*v*0.35,0,p.z-p.fx*v*0.35,0.6,p.fz*v,-p.fx*v); }
  }
  // v2.23 ALZA E TIRA TENUTO: chi gioca tiene TIRO con il tiro libero (niente finte: è già il gesto). Mentre tiene, il corpo sale fino al costume
  // come nel gesto del computer; se lascia subito sale nella frusta. Solo disegno.
  if(!a&&tenutaAlzaTira(p,T)){
    const lvl=p.alzaTenuta=ease(clamp((p.chargeT||0)/ALZA_TIRA_VISTA.carica,0,1)), c=rampa(p.stamina??1,TIRO_COSTUME.fiato)*lvl;
    // la stessa salita del tiro da fuori (ALZATA_TIRO), che nel gesto arriva con la carica: qui la carica è il tasto tenuto
    const su=ALZATA_TIRO.su*lvl*(p.team?clamp((Math.hypot(12.5*p.team.dir-p.x,p.z)-ALZATA_TIRO.da)/ALZATA_TIRO.rampa,0,1):1);
    if(su>0) for(const j of JK) V[j][1]+=su;
    if(c>0){ for(const j of JK) V[j][1]+=TIRO_COSTUME.su*c; T.costume=c; T.alzataTiro=Math.max(T.alzataTiro||0,lvl);
      T.alzaSpazio=spazioAlza({alzaAvanti:avversarioDavanti(p)});      // il braccio libero si allunga già mentre tiene, quanto farà nel gesto: al rilascio non scatta
      if(c>0.45&&!p.alzaSchizzo){ p.alzaSchizzo=true; evento('costume',p.x-p.fx*0.22,0,p.z-p.fz*0.22,clamp(c,0.3,1),-p.fx,-p.fz); } }
  }
  let off=finta?gestoFinta.mano:tt>=0&&a
    ? frustaVista(gestoVista.off,caricata,rilascio,ACCOMPAGNA[kind]||th.F,tt,fr)
    : mix3(caricata,rilascio,braccioK);
  // gomito in fuori e un po' indietro durante la carica (prima indietro e in alto: con la mano davanti il braccio si girava
  // «ad ala di pollo», gomito sotto e dietro la spalla)
  let hint=mix3(mix3(GOMITO_FUORI,[-0.3,0.15,1],carica),[-0.08,0.05,1],braccioK);
  if(kind==='shot')hint=mix3(hint,[-0.12,0.95,0.68],tiro.gomito);
  if(ff?.piegato) hint=mix3(hint,[-0.25,0.35,1],carica*(1-ease(chiudeV)));      // v0.85: braccio piegato, gomito in fuori e alto
  hint=mix3(hint,[0.15,-0.7,0.8],ease(chiudeV));
  if(fv) hint=mix3(hint,fv.gomito,fv.peso);      // v2.10: gomito sotto la linea spalla-mano anche a braccio largo o alto
  // palmo: dietro la palla, in avanti e un po' in su durante la carica (prima rivolto al cielo, «a vassoio»), verso il bersaglio
  // al rilascio, in giù nella chiusura
  let n=mix3(PALMO_PALLA,kind==='beduina'||kind==='sciarpa'||kind==='rovesciata'?[-1,0.15,0.1]:[1,0.1,0],polso);
  n=mix3(n,ACCOMPAGNA[kind]?PALMO_ACCOMPAGNA:[0.15,-0.9,-0.2],ease(chiudeV));
  // MANO NELLA FINTA (v0.87, mano-finta.js): il palmo segue la mano rispetto alla testa, nel verso della finta (prima della rotazione
  // della finta di lato): al cielo dietro, in avanti sopra, in giù davanti con la palla attaccata sotto
  // Nel solo polso il braccio resta sostenuto e il metacarpo flette sul cardine anatomico del GLB.
  const manoFinta=finta?palmoFinta(off[0]-(V.head[0]-V['s'+suff][0])+gestoFinta.polso):null;
  if(manoFinta) n=manoFinta.n;
  if(kind==='pass'&&a?.aim){
    // il braccio punta al compagno fino al rientro (prima tornava dritto già nell'accompagnamento e attraversava la faccia)
    const ang=angPass*carica*(1-rientra), c=Math.cos(ang),s=Math.sin(ang);
    const ruota=v=>[v[0]*c-v[2]*s,v[1],v[0]*s+v[2]*c];
    off=ruota(off); hint=ruota(hint); n=ruota(n);
  }
  // v0.99: la chiusura di beduina e sciarpa riporta da sé la mano in acqua (niente rientro verso la posa di prima)
  if(sv){ off=sv.off; hint=sv.hint; T.testaGiro=sv.testa*lato; }
  const spalla=V['s'+suff], target=add3(spalla,locale(off));
  if(fv) target[1]=Math.max(target[1],MANO_SOPRA);      // v2.10: nella finta bassa la palla resta sopra l'acqua
  // v0.63: dopo passaggio e palombella la mano rientra in acqua di lato (FINE_LEGGERO) invece di tornare davanti al mento
  const fine=kind==='pass'||kind==='lob'?add3(spalla,locale(FINE_LEGGERO)):V['h'+suff];
  let mano=sv?target:mix3(target,fine,rientra), hintM=locale(hint), nM=locale(n);
  // v0.99: palmo dalla rotazione naturale dell'avambraccio attorno al gomito disegnato (nel sistema del destro, poi specchiato)
  if(sv){ const S0=locale(spalla), H0=locale(target), E0=ik(S0,H0,L1,L2,sv.hint)[0]; nM=locale(palmoDaGomito(S0,E0,H0,sv.pron)); }
  let flex=sv?sv.flex:manoFinta?manoFinta.polso:(-0.46*carica*(1-polso)+0.54*polso)*(1-ease(chiude))+(ACCOMPAGNA[kind]?0.38:0.20)*ease(chiude);
  // PESCA (v0.63, punto 9: Mandić nel video di Ale). Chi tira, passa o finta mentre nuota con la palla davanti alla testa prima la
  // prende dall'acqua: la mano arriva sulla palla, ci passa sotto e la porta di lato all'altezza della spalla, poi la carica di
  // sempre. La palla disegnata resta in acqua finché la mano non la raccoglie (prima saltava di colpo nella mano). Solo disegno: la
  // palla del gioco (p.ballW) e i tempi del gesto non cambiano; la pesca dura al massimo 0,8 della carica.
  const gestoId=a||(p.charging?'carica':null);
  if(gestoId!==p.pescaDi){ p.pescaDi=gestoId;
    // una pesca già cominciata continua anche se la carica del giocatore diventa un gesto (tocco breve di TIRO)
    const inCorso=p.pesca&&game.time-p.pesca.t0<p.pesca.D*1.35;
    if(!inCorso) p.pesca=gestoId&&kind!=='colonnello'&&kind!=='schizzo'&&hold&&(p.davantiVista||0)>0.5&&p.pallaDavantiLocale
      ? { t0:game.time, D:a?Math.min(PESCA.durata,(kind==='girataTiro'?0.62:0.8)*Math.max(0.05,a.wind)):PESCA.durata, Pl:p.pallaDavantiLocale.slice() } : null; }
  if(p.pesca){
    const pe=p.pesca, u=(game.time-pe.t0)/pe.D;
    if(u<1.35&&hold){
      const sopra=add3(pe.Pl,[-0.03,0.07,0.03*lato]), sotto=add3(pe.Pl,[-0.07,-0.05,0.04*lato]), su=kind==='girataTiro'?target:add3(V['s'+suff],locale(PESCA.spalla));
      const giu=[0.3,-1,0], palmoSu=[0.2,1,0.1*lato];
      let h, nn;
      // v2.87: palla e mano con il petto disegnato, mano sopra la palla (quanto più la palla è davvero sull'acqua)
      const acqua=!PESCA_PETTO.spenta&&!pe.presa&&kind!=='girataTiro'?pescaAcqua(pe):0, colPetto=acqua>0;
      if(u<PESCA.arriva){ h=sopra; nn=giu; }
      else if(u<PESCA.sotto){ const k=ease((u-PESCA.arriva)/(PESCA.sotto-PESCA.arriva)); h=mix3(sopra,sotto,k); nn=mix3(giu,palmoSu,k); }
      else { const k=ease(clamp((u-PESCA.sotto)/(1-PESCA.sotto),0,1)); h=mix3(sotto,su,k); nn=mix3(palmoSu,[0.5,0.7,0.2*lato],k); }
      if(colPetto){
        // la mano resta sopra la palla finché è in acqua, poi le gira attorno mentre la alza: palmo in giù, in dentro, in su
        const k=pescaSale(u), d=PESCA_PETTO.dentro, dentro=[0.1,0.05,-lato], fine=[0.5,0.7,0.2*lato];
        h=mix3(h,mix3(sopra,su,k),acqua); nn=mix3(nn,k<d?mix3(giu,dentro,k/d):mix3(dentro,fine,(k-d)/(1-d)),acqua);
      }
      // Su una ricezione bassa seguita subito dalla sciarpa la raccolta può
      // durare più del tiro. Cede il posto alla spazzata prima del rilascio.
      const pesoRaccolta=pe.presa&&a?.kind==='sciarpa'
        ?1-ease(clamp(a.t/(a.wind+.25*a.frusta),0,1)):1;
      const w=(1-ease(clamp((u-1)/0.35,0,1)))*pesoRaccolta;
      if(kind==='girataTiro'){
        // v2.25: nella girata la mano passa sopra la palla e la aggancia dall'altra parte, con il gomito alto e il palmo verso la porta
        const davanti=add3(pe.Pl,[0.08,0.01,0.05*lato]), k=ease(clamp((u-0.15)/(PESCA.sotto-0.15),0,1)), g=ease(clamp((u-PESCA.sotto)/(1-PESCA.sotto),0,1));
        mano=mix3(mano,u<PESCA.sotto?mix3(sopra,davanti,k):mix3(davanti,su,g),w);
        flex=flex*(1-w)+0.2*w;
      } else { mano=mix3(mano,h,w); nM=mix3(nM,nn,w); hintM=mix3(hintM,[-0.1,0.2,lato],w); flex=flex*(1-w)+0.1*w; }
      T.pescaPalla=pescaPalla(u)*pesoRaccolta; T.pescaPl=pe.Pl; T.pescaGesto=true;
      // v2.87: la palla disegnata segue la sua strada (in acqua davanti al petto, poi su fino a dove la tiene la posa: pe.via) finché la mano non l'ha
      // raggiunta (pe.preso, deciso all'ultimo passo sul braccio disegnato), poi passa al palmo: in acqua entro l'inizio della salita, per aria in
      // «passa». Se la mano non fa in tempo, la palla arriva dove la tiene la posa e il braccio ci torna a fine pesca (w): si ritrovano lì.
      if(colPetto){ T.pescaPetto=pe; T.pescaU=u; T.pescaPeso=w;
        const K=PESCA_PETTO, presa=pe.preso===undefined?1:1-ease(clamp((u-pe.preso)/Math.max(K.passa,K.alza-pe.preso),0,1));
        T.pescaPalla+=(Math.min(presa*pesoRaccolta,w)-T.pescaPalla)*acqua; }
    } else p.pesca=null;
  }
  braccio(lato,mano,hintM,nM,flex); if(kind==='girataTiro')T['pron'+suff]=sv.pron;
  // Il braccio libero sostiene il sollevamento, senza duplicare il gesto di tiro.
  if(kind!=='schizzo'){
    const libero=-lato, sl=V[libero>0?'sR':'sL'];
    const appoggio=add3(sl,[0.31,-0.14-0.035*busto,libero*0.14]);
    let palmo=[0,-1,libero*0.1];
    if(kind==='shot'){
      // Prima spazza di lato a pelo d'acqua, poi tira sotto il corpo mentre le
      // anche partono. Non ripete il movimento del braccio che lancia.
      appoggio[0]=sl[0]+.28+.08*tiro.sweep-.10*tiro.pull;
      appoggio[1]=-.025-.14*tiro.pull;
      appoggio[2]=sl[2]+libero*(.14+.20*tiro.sweep-.03*tiro.pull);
      palmo=[-.12*tiro.pull,-1,libero*(.30*tiro.sweep-.10*tiro.pull)];
    }
    if(fv){
      // v2.10 (video): il braccio libero sta disteso di lato appena sotto il pelo dell'acqua e rema per tutta la finta, anche quando il corpo sale
      const w=ease(Math.min(1,fv.peso*2.5)), rema=t*6.5+p.uid;
      appoggio[0]+=w*(-0.07+0.03*Math.sin(rema)); appoggio[2]+=libero*w*(0.13+0.03*Math.cos(rema));
      appoggio[1]=Math.min(appoggio[1],appoggio[1]*(1-w)-0.035*w);
    }
    // v2.25: nella girata di schiena il braccio libero si apre e si piega accanto alla testa (nel sistema del busto, dalla sua parte)
    if(sv?.libero){ const c=Math.cos(twist), n=Math.sin(twist), v=[sv.libero[0],sv.libero[2]*libero], su=clamp(sv.libero[1]/0.25,0,1);
      braccio(libero,[sl[0]+v[0]*c+v[1]*n,sl[1]+sv.libero[1],sl[2]-v[0]*n+v[1]*c],[-0.15,0.25-0.55*ease(clamp(sv.u/0.45,0,1))-0.5*ease(clamp((sv.u-1)/0.6,0,1)),libero],mix3([0,-1,libero*0.1],[0.7,-0.3,-0.5*libero],su),0.2,1); }
    else braccio(libero,appoggio,[0,-1,libero*0.65],palmo,0.28,(1-e*0.7)*carica*(1-rientra));
  }
  // v1.09: il resto della rotazione della protezione gira spalle, braccia e testa come nella palla protetta (stesso segno, bacino al
  // GIRO_BACINO_VISTA), fino a zero al rilascio
  if(Math.abs(residuo)>0.001){ const c=mix3(V.sL,V.sR,0.5), cs=Math.cos(residuo), sn=Math.sin(residuo);
    const ruota=v=>{ const x=v[0]-c[0], z=v[2]-c[2]; v[0]=c[0]+x*cs-z*sn; v[2]=c[2]+x*sn+z*cs; };
    const gira=v=>[v[0]*cs-v[2]*sn,v[1],v[0]*sn+v[2]*cs];
    for(const key of ['sR','sL','eR','eL','hR','hL']) ruota(V[key]); ruota(V.head);
    T.nR=gira(T.nR); T.nL=gira(T.nL);
    T.torsioneVista=(T.torsioneVista||0)-residuo*(1-GIRO_BACINO_VISTA); gestoVista.protezioneDisegnata=residuo; }
  return V;
}
// Direzione del corpo disegnato (il portiere non dà le spalle al campo, portiere-video.js): serve solo alla palla disegnata.
function fronteVista(p){const g=p.giroVista||0,c=p.fx,s=-p.fz;return g?[c*Math.cos(g)-s*Math.sin(g),s*Math.cos(g)+c*Math.sin(g)]:[c,s];}
export function updateRig(p,dt,t){
  const R=p.mesh;
  // CORPO CHE SI PIEGA. La direzione del giocatore (p.fx, p.fz) è quella di testa e spalle; petto, bacino e gambe la seguono
  // ciascuno con un piccolo ritardo, così in curva la colonna si piega verso l'interno e le gambe vengono dietro come una coda.
  // In linea retta i ritardi si annullano e il corpo resta disteso. Più la curva è stretta e veloce, più il corpo si piega.
  const ry=Math.atan2(-p.fz,p.fx), S=p.spina||(p.spina={petto:ry,bacino:ry,gambe:ry});
  const segui=(k,tau,max,S,ry)=>{ let d=S[k]-ry; while(d>Math.PI) d-=2*Math.PI; while(d<-Math.PI) d+=2*Math.PI;
    if(Math.abs(d)>2.2) d=0;                                   // spostamento improvviso (ripresa del gioco): niente piega
    d*=Math.exp(-dt/tau); d=clamp(d,-max,max); S[k]=ry+d; return d; };
  const disteso=p.excluded&&p.alPozzetto?0:(p.oriz||0), forza=0.45+0.55*clamp(Math.hypot(p.vx,p.vz)/1.4,0,1);
  const dPet=segui('petto',0.07,0.3,S,ry), dBac=segui('bacino',0.17+0.05*disteso,0.42+0.3*disteso,S,ry), dGam=segui('gambe',0.3+0.1*disteso,0.6+0.5*disteso,S,ry);
  p.piega={ petto:dPet*forza, bacino:dBac*forza, gambe:dGam*forza };
  // v1.99: il corpo disegnato gira come una molla dietro al fronte del gioco (GIRO_VISTA). Petto, bacino e gambe disegnati vengono dietro a quel giro, non al fronte
  // del gioco: se no, quando il gioco gira di colpo e il disegno no, bacino e gambe scattavano dalla parte opposta. p.piega e p.curva restano quelle del gioco.
  // Tutti e tre gli angoli: il ripristino dopo il replay passa dal quaternione e Three.js lo riscrive come
  // Euler; con la direzione oltre ±90° diventa (π, π-y, π). Impostando solo .y il corpo restava capovolto
  // e girato (v0.51, video e diagnosi di Ale su iPhone: corpo contro moto fino al 35% dopo i replay).
  const nuovaVista=!p.giuntiVista||game.state==='countdown';      // corpo mai disegnato o partita che ricomincia: anche l'ultimo passo (arti-lisci.js) riparte da capo
  const resetVista=!p.giuntiVista||game.state==='countdown'||(!p.act&&!p.charging&&game.state!=='play'&&!puoMuoversiSuFallo(p));
  // v2.03: chi fa il giro con la palla gira tutta la figura in più rispetto al gioco (giro-vista.js); petto, bacino e gambe vengono dietro come per ogni giro
  const giroPalla=p.isGK?0:giroPresaVista(p,dt,nuovaVista); if(!p.isGK) p.giroVista=giroPalla;
  const rv=giroPalla+giroVista(p,ry,dt,resetVista,ball.holder===p||!!p.act||!!p.charging||p.isGK||(ball.state==='flight'&&ball.target===p)||(!ball.holder&&Math.hypot(ball.x-p.x,ball.z-p.z)<GIRO_VISTA.vicino),
    game.state==='play'&&!!game.possTeam&&p.team!==game.possTeam&&!p.excluded&&!p.uscendo&&!(fight.active&&fight.def===p));
  const SV=resetVista||!p.spinaV?(p.spinaV={petto:rv+dPet,bacino:rv+dBac,gambe:rv+dGam}):p.spinaV;
  const vPet=segui('petto',0.07,0.3,SV,rv), vBac=segui('bacino',0.17+0.05*disteso,0.42+0.3*disteso,SV,rv), vGam=segui('gambe',0.3+0.1*disteso,0.6+0.5*disteso,SV,rv);
  // v1.96: chi si ferma di colpo contro un altro perde velocità in un istante: le gambe disegnate ci arrivano in un decimo di secondo, non in un fotogramma
  const velVista=p.velVista=(p.velVista??0)+(clamp(Math.hypot(p.vx,p.vz)/1.4,0,1)-(p.velVista??0))*(1-Math.exp(-dt/0.1)), forzaVista=0.45+0.55*velVista;
  p.curva=clamp(dBac*forza/0.5,-1,1);                          // > 0 = sta girando a destra
  // v2.00: la curva che si disegna (bracciata più corta dalla parte interna, gambe) è quella del corpo disegnato, che gira come una molla: quella del gioco
  // cambia di colpo quando il fronte del gioco scatta, e la bracciata con lei
  p.curvaVista=clamp(vBac*forzaVista/0.5,-1,1);
  const T=computePose(p,dt,t); T.curva=p.curvaVista;
  // v2.00 ASSETTO SENZA SPIGOLI (Ale: «togliere i "salti"»): quanto il corpo è disteso il gioco lo cambia a velocità costante e lo inverte di colpo (chi frena
  // per girare e riparte: su e giù più volte al secondo); il disegno lo usava così com'è per le gambe, la bracciata e l'altezza, e a ogni inversione mani e
  // gomiti cambiavano velocità di 5-8 m/s in un fotogramma. Il disegno segue lo stesso valore con una molla senza rimbalzo: stessi tempi, niente spigoli.
  T.oriz=assettoVista(p,T.oriz||0,dt,resetVista,ball.holder===p||(ball.state==='flight'&&ball.target===p)||!!p.act||!!p.charging);
  // NUOTO A SERPENTE (v0.55, Ale: «il nuoto di un pallanuotista è simile a un serpente, fluido anche perché deve divincolarsi
  // dalla presa»): a ogni bracciata un'onda scorre dalle spalle al bacino e alle gambe, ciascuno un po' in ritardo; più ampia
  // quando un avversario è addosso (contatto), anche da verticali con la bicicletta. Solo disegno: niente caso, gioco invariato.
  { const vel=velVista, presa=p.presaVista=(p.presaVista??0)+((p.contactT>0?1:0)-(p.presaVista??0))*(1-Math.exp(-dt/0.1)), ph=p.phase||0;
    const A=disteso*(ONDA.nuoto*vel+ONDA.presa*presa), Av=(1-disteso)*ONDA.presa*0.6*presa, pv=t*9+p.uid;
    const o=k=>A*Math.sin(ph-ONDA.ritardo*k)+Av*Math.sin(pv-1.1*k);
    T.piega={ petto:vPet*forzaVista+o(0)*0.35, bacino:vBac*forzaVista+o(1), gambe:vGam*forzaVista+o(2)*1.45 }; }
  const Jnuovo=!p.J;
  if(Jnuovo){ p.J={}; for(const k of JK) p.J[k]=T[k].slice(); p.dorsoS=null; }
  // v1.57: in tiri e finte l'orologio del gesto corre più della partita (tiri.js act.passo). Giunture, palmi, raccordi e braccia seguono
  // quell'orologio: con il tempo della partita il braccio restava indietro e a fine finta non era ancora tornato carico
  const dtG=dt*passoGesto(p);
  const J=p.J, k=1-Math.exp(-dtG*(p.act?34:16));
  for(const key of JK){ const a=J[key], b=T[key]; a[0]+=(b[0]-a[0])*k; a[1]+=(b[1]-a[1])*k; a[2]+=(b[2]-a[2])*k; }
  // v1.09 (DORSO_VISTA): lo spostamento del dorso disegnato è smussato come le giunture del gioco, quindi la somma delle due resta
  // continua anche quando il gioco cambia posa in un fotogramma; il disegno parte da Jd, il gioco (p.ballW) resta su J
  let Jd=J;
  { const D=dorsoVista(p,T,dtG,t);
    // giunture appena create: lo spostamento parte già intero; altrimenti parte da zero, come le giunture del gioco che lo compensano
    if(D&&!p.dorsoS){ p.dorsoS={}; for(const key of DORSO_CHIAVI) p.dorsoS[key]=Jnuovo?D[key].slice():[0,0,0]; }
    const S=p.dorsoS;
    if(S){ let resta=!!D;
      for(const key of DORSO_CHIAVI){ const a=S[key], b=D?D[key]:null;
        for(let i=0;i<3;i++){ a[i]+=((b?b[i]:0)-a[i])*k; if(Math.abs(a[i])>1e-4) resta=true; } }
      if(!resta) p.dorsoS=null;
      else {
        Jd=p.Jd||(p.Jd={});
        const somma=(key,v,f=1)=>{ const q=J[key], o=Jd[key]||(Jd[key]=[0,0,0]); o[0]=q[0]+v[0]*f; o[1]=q[1]+v[1]*f; o[2]=q[2]+v[2]*f; };
        for(const key of ['hip','kR','kL','fR','fL']) somma(key,S.hip);
        for(const key of ['chest','sR','sL']) somma(key,S.chest);
        somma('head',S.head); somma('hR',S.mR); somma('hL',S.mL);
        somma('eR',[(S.chest[0]+S.mR[0])/2,(S.chest[1]+S.mR[1])/2,(S.chest[2]+S.mR[2])/2]);
        somma('eL',[(S.chest[0]+S.mL[0])/2,(S.chest[1]+S.mL[1])/2,(S.chest[2]+S.mL[2])/2]);
      } } }
  // palmi (solo disegno): anche loro cambiano direzione con gradualità, poi corpo.js ruota avambraccio e polso
  { const N=p.palmi||(p.palmi={nR:T.nR.slice(),nL:T.nL.slice()}), kp=1-Math.exp(-dtG*(p.act?24:10));
    for(const key of ['nR','nL']){ const a=N[key], b=T[key]; a[0]+=(b[0]-a[0])*kp; a[1]+=(b[1]-a[1])*kp; a[2]+=(b[2]-a[2])*kp; }
    T.nR=N.nR; T.nL=N.nL; }
  R.g.position.set(p.x,0,p.z); R.g.rotation.set(0,rv,0);
  const atto=attoDisegnato(p,ball.holder===p);
  const gestoVista=preparaGestoVista(p,atto,ball.holder===p,game.time,dtG,t,resetVista);
  const parataCondivisa=p.isGK&&ball.holder!==p&&p.tentativoPortiere?.attiva;
  // v1.19 (LOTTA_VIVA, lotta-vista.js): la lotta al centro disegnata, dopo la posa e prima del raccordo dei gesti
  T.guardia=guardiaAlta(p,T.oriz||0,dt); if(T.guardia?.peso>.3) T.alzato=true;      // v2.24: con il braccio in guardia il busto sta dritto e la mano è aperta
  let postura=posturaVista(p,Jd,T.oriz||0,inclinazioneVerticale(p,T,dt));
  // v2.57 (corpo-finta.js): per tutta la serie di finte il corpo resta alto, senza ricadere al culmine di ognuna
  { const tiene=ball.holder===p&&!T.gestoRigore, su=p.isGK?null:corpoFinta(p,Jd.chest[0],Jd.hip[1],{finta:tiene&&atto?.kind==='fake',carica:tiene&&!!p.charging&&!p.act,accenno:impulsoFinta(atto),dt:dtG,reset:resetVista}); T.corpoFinta=!!su; T.affondaFinta=(su?.r||0)*VIS;
    // su una copia: a corpo dritto posturaVista restituisce le giunture vere del gioco, che decidono p.ballW
    if(su){ const V=p.giuntiFinta||(p.giuntiFinta={}); for(const key of JK){ const q=postura[key], v=V[key]||(V[key]=[0,0,0]); v[0]=q[0]+(BASSI.includes(key)?0:su.x); v[1]=q[1]+su.y; v[2]=q[2]; } postura=V; } }
  const vista=lottaViva(p,articolaVista(p,postura,T,t,gestoVista,dtG,atto),T,t,dt);
  chiudiSpintaCentro(p,vista,T,dt);
  if(p.isGK)alzaRilancio(p,vista,T);      // v2.17: il portiere che rilancia lungo esce dall'acqua fino al costume
  if(p.lottaOff){ R.g.position.x+=p.lottaOff[0]; R.g.position.z+=p.lottaOff[1]; }      // il corpo disegnato va verso l'avversario
  // v2.13 (scivolo-vista.js): chi scivola di fianco per il tiro al volo è disteso sul fianco, poi si rimette dritto; se nessuno scivola la posa resta quella
  const Jv=fiancoVista(p,parataCondivisa||T.gestoRigore?vista:raccordaGestoVista(gestoVista,vista,T,raccordoBraccia),T,dt,nuovaVista);
  // BRACCIA SENZA SCATTI (v0.56, Ale: «i passaggi sembrano calamitati»): le pose aggiunte solo nel disegno (palla protetta, palla in
  // acqua del centroboa, accompagnamento) cambiavano di colpo quando cambiava la situazione, e la palla in mano saltava fino a
  // 1,4 m in un fotogramma subito dopo la presa. Gomiti e mani disegnati seguono la posa con un breve smussamento (più rapido
  // durante un gesto); anche la palla che scende in acqua sotto la mano arriva con gradualità.
  // (non in nuotata: la bracciata del crawl è rapida e va lasciata intera)
  { const B=p.bracciaVista||(p.bracciaVista={}), k0=parataCondivisa?1:1-Math.exp(-dtG*smussoGestoVista(p.act,BRACCIA_SMUSSO.base,BRACCIA_SMUSSO.gesto)), kb=k0+(1-k0)*Math.max(T.distendiRigore||0,clamp((T.oriz||0)*2,0,1));
    for(const key of ['eR','eL','hR','hL']){ const v=Jv[key]; if(!v) continue; const a=B[key];
      if(!a||Math.hypot(a[0]-v[0],a[1]-v[1],a[2]-v[2])>3){ B[key]=v.slice(); continue; }
      // v1.96: nemmeno in nuotata il braccio cambia posto in un fotogramma (alzato a intercettare e poi di nuovo nella bracciata: mezzo metro)
      const dx=(v[0]-a[0])*kb, dy=(v[1]-a[1])*kb, dz=(v[2]-a[2])*kb, l=Math.hypot(dx,dy,dz), m=p.act||p.charging||p.isGK?1:Math.min(1,BRACCIA_SMUSSO.svelta*dtG/(l||1));
      a[0]+=dx*m; a[1]+=dy*m; a[2]+=dz*m; v[0]=a[0]; v[1]=a[1]; v[2]=a[2]; }
    // v1.87: nella lotta al centro la mano che dal corpo dell'altro tornava davanti attraversava la propria spalla e il braccio si
    // ribaltava (19 cm in un fotogramma al fischio): ci passa sotto, mai più vicina di MANO_SPALLA. La mano della palla resta com'è.
    if(p.lottaVivaW>0&&!atto&&!p.charging)for(const l of ['R','L']){
      if(ball.holder===p&&l===(p.mano==='S'?'L':'R'))continue;
      const S=Jv['s'+l], h=B['h'+l], x=h[0]-S[0], y=h[1]-S[1], z=h[2]-S[2], d=Math.hypot(x,y,z);
      if(d>=MANO_SPALLA) continue;
      const giu=y-(MANO_SPALLA-d), n=MANO_SPALLA/(Math.hypot(x,giu,z)||1), v=Jv['h'+l];
      h[0]=S[0]+x*n; h[1]=S[1]+giu*n; h[2]=S[2]+z*n; v[0]=h[0]; v[1]=h[1]; v[2]=h[2]; }
    p.pallaAcquaVista=(p.pallaAcquaVista||0)+((T.pallaInAcqua||0)-(p.pallaAcquaVista||0))*kb; T.pallaInAcqua=p.pallaAcquaVista; }
  gomitoSenzaSalti(p,Jv,dtG,resetVista||parataCondivisa||!!T.gestoRigore||p.isGK,p.act||p.charging?(p.mano==='S'?'L':'R'):null);
  { const tg=testaGiroPresa(p); if(tg!==null) T.testaGiro=tg;      // v2.03: nel giro con la palla la testa precede il corpo
    const k=1-Math.exp(-dt*7); p.testaGiro=(p.testaGiro||0)+((T.testaGiro||0)-(p.testaGiro||0))*k; T.testaGiro=p.testaGiro; }
  conservaGestoVista(gestoVista,Jv,T);
  let ossaDaOrdinare=false;
  if(R.corpo){ aggiornaNumero(R,p.num); if(!(window.__pallanuoto&&window.__pallanuoto.senzaCorpi)){
    const stile=T.gestoRigore?null:atto?.kind==='fake'?(atto.stileFinta||stileFinta(p.scheda)):p.charging&&!p.act?stileFinta(p.scheda):null;
    if(stile==='polsoTeso'||stile==='polso'){
      const gx=goalX(p.team),mira=atto?.aim;
      const gz=mira&&Math.abs(mira[0]-gx)<.05?clamp(mira[1],-GW,GW):0;
      const dx=gx-p.x,dz=gz-p.z,d=Math.hypot(dx,dz)||1;
      T.miraFintaX=dx/d;T.miraFintaZ=dz/d;
      T.fintaPolsoTeso=stile==='polsoTeso';
    }
    const cinque=p.cinqueCambio, tuffo=Number.isFinite(p.tuffoCambio);
    if(tuffo)posaTuffoCambio(p.tuffoCambio,Jv,T);
    if(!p.isGK)preparaAlza(R,p);
    muoviCorpo(R,Jv,T,dt,dtG,true);
    // v2.74: il rigore dai due video di Ale, fino a quando il corpo ricade in acqua; la spinta delle gambe e la palla raccolta alzano l'acqua
    if(!p.isGK&&gestoRigore(R,p,T,dt,avversarioDavanti)){ const s=p.rigoreV;
      for(let i=s.acque||0;i<ACQUA_RIGORE.length&&s.t>ACQUA_RIGORE[i][0];s.acque=++i){ const [,tipo,avanti,forza]=ACQUA_RIGORE[i], b=avanti==null&&p.ballVistaW;
        evento(tipo,b?b[0]:p.x+p.fx*avanti,0,b?b[2]:p.z+p.fz*avanti,forza,tipo==='costume'?-p.fx:0,tipo==='costume'?-p.fz:0,false); } }
    if(tuffo)altezzaTuffoCambio(p.tuffoCambio,R);
    if(cinque){
      const peso=pesoCinque(cinque.u);
      R.g.position.y+=.19*peso;R.g.updateWorldMatrix(true,false);
      incontraPalmoCambio(R,p,cinque,peso,dt);
    }
    aggiornaMani(R.corpo.mani,p,T,dtG,R.corpo); applicaTiroRegistrato(R,p,T,Jv,gestoVista,dtG);
    presaFintaPolso(R.corpo,p,T,gestoVista,stile,dtG);
    if(p.isGK)applicaPortiereVideo(R,p,T,Jv,dt,{impegnato:ball.holder===p||!!atto||p.charging||!!cinque||tuffo,tiene:ball.holder===p&&!atto&&!p.charging&&!cinque&&!tuffo,
      braccia:bracciaAbboccate(p,game.time)>0||game.time>=p.saltoFinta&&game.time-p.saltoFinta<FINTA_DIETRO.aria,prepara:preparaPortiere(p)});
    if(p.rilancioVista){ const s=p.rilancioVista; gestoRilancio(R,p,T.manoS,RILANCIO_PORTIERE.gesto,braccioRilancio(p,dt),liberoRilancio(p,dt),s.dx,s.dz); }      // v2.17: braccio indietro con la palla, mano libera avanti
    // v2.78: l'alza e tira col gesto del rigore parte dall'ultima posa disegnata, che ha già dentro il movimento di chi tiene la palla: quello si spegne subito,
    // senza la sua uscita per gradi, che tirava il corpo in giù per cinque fotogrammi e poi lo lasciava di colpo
    else { if(p.rigoreV?.alza){ if(R.corpo.pallaVideo)R.corpo.pallaVideo.chi=null; } else applicaPallaVideo(R,p,T,Jv,dt,azioneVideo(p,T,Jv,atto,!!cinque||tuffo,dt)); schizzoAffondo(p,R); if(T.accompagna>0)accompagnaPalla(R,T,Jv,T.pescaPl,T.accompagna);
      if(T.ballHand&&!p.isGK&&!atto&&!p.charging)attornoTesta(R,T,Jv,(p.guardiaPalla??0)*(1-clamp(Math.max(T.ballDavanti||0,T.pescaPalla||0)*2,0,1))); 
      applicaDuello(R,p,Jv,dt,{gesto:!!atto||!!p.charging||!!cinque||tuffo||p.pesca||T.pescaPalla>0});      // v1.98: il centroboa seduto e il marcatore di fianco
      gambeRanaVista(R,T);      // v2.10: gambata a rana nella finta fatta con l'addome
      if(p.scivoloDietro||p.scivoloV)applicaIndietro(R,p,T,Jv,dt,nuovaVista); }      // v2.11: scivolamento all'indietro con la palla protetta (indietro-vista.js)
    T.dueMani=p.isGK?applicaDueMani(R,p,Jv,dt):null;      // v2.31: la tiene davanti al petto con tutte e due le mani; se rilancia la lascia per gradi alla mano che tira
    // v2.00: ultimo passo, braccia e gambe libere seguono come una molla (arti-lisci.js). Braccia esatte per chi ha la palla o sta per riceverla, fa un gesto,
    // para o esulta; gambe esatte quando sono per intero quelle di un movimento copiato dai video. Vale anche a gioco fermo: al fischio niente scatto
    { const esatto=!!cinque||tuffo||!!reazioneEsultanza(p), C=R.corpo, video=p.isGK?C.portiereVideo?.peso>=1:C.pallaVideo?.pesoGambe>=ARTI_LISCI.video&&!(T.gambeFinta?.peso>0.001);      // v2.14: la gambata a rana della finta con l'addome resta con la molla, come quando sotto le gambe erano ferme
      if(!p.isGK)lisciaArti(R,'braccia',!esatto&&!atto&&!p.charging&&!p.pesca&&!(T.pescaPalla>0)&&!T.gestoRigore&&!T.preparaAlVolo&&ball.holder!==p&&!(ball.state==='flight'&&ball.target===p),dt,t,nuovaVista,T.bracciata>=0.999);
      // v2.78: mentre l'alza e tira col gesto del rigore entra, le gambe restano con la molla: partono dalla posa disegnata, che la molla teneva in ritardo, e
      // prese per esatte di colpo ripeterebbero quel ritardo in un fotogramma solo
      lisciaArti(R,'gambe',!esatto&&!video&&(!p.rigoreV||!!p.rigoreV.alza&&p.rigoreV.peso<.2&&!(p.rigoreV.uscita>0)),dt,t,nuovaVista);
      if(!p.isGK)gambeSotto(R); }      // v2.14: ginocchia e piedi sott'acqua anche mentre la molla insegue il tiro che parte dalla tenuta di TIRO
    const registrata=applicaEsultanzaRegistrata(R,p,T,Jv,reazioneEsultanza(p),dt)?R.corpo.esultanzaRegistrata.peso:0;      // v2.86: quanto il corpo è un'esultanza registrata
    // 2 = mano e palla devono arrivare insieme al fotogramma (il portiere si tuffa o sale, il braccio carico sta per lasciare la palla); 1 = un altro gesto
    // (anche il braccio che si alza a murare e il marcatore che cambia lato, a contatto con l'altro)
    const modoGK=p.isGK&&R.corpo.portiereVideo?.modo, sD=R.corpo.duello, alzato=T.guardia?.peso>0||!p.isGK&&(Jv.hR[1]-Jv.sR[1]>.25||Jv.hL[1]-Jv.sL[1]>.25), cambiaLato=sD?.peso>0&&(sD.stato==='anche'||sD.stato==='cambio'||sD.stato==='salto');
    const gesto=modoGK==='tuffo'||modoGK==='alta'||atto&&atto.kind!=='pass'&&atto.t>atto.wind*CORPO_LISCIO.carico||p.rigoreV?.partito?2:atto||p.charging||alzato||cambiaLato||T.gestoRigore||p.pesca||T.pescaPalla>0||modoGK==='scivolata'||ball.state==='flight'&&(p.isGK||ball.target===p)?1:0;
    lisciaCorpo(R,dt,t,{gesto,vuota:ball.holder!==p&&!p.rigoreV&&!(atto&&!atto.done)&&!p.isGK&&!(ball.state==='flight'&&ball.target===p),daCapo:nuovaVista});if(p.isGK)polsiPortiere(R.corpo);      // v2.36: l'ultimissimo passo, nessun pezzo del corpo cambia velocità di colpo (corpo-liscio.js)
    // v2.86: avambraccio e anca girano solo fin dove girano a una persona (giunture-possibili.js) e mano e avambraccio non entrano nel proprio corpo
    // (mani-fuori.js); prima della palla, che segue il palmo. La mano che tiene la palla non si tocca: ha le sue regole (più sotto, palla-nel-palmo.js);
    // le esultanze registrate restano come nel filmato (esultanza-mano.mjs). v3.00: lisciaCorpo lascia tutto il corpo aggiornato e giunturePossibili
    // pure (ogni giro aggiorna dall'osso in giù): i due passi non lo rifanno da capo. Al portiere i polsi si muovono in mezzo, e lì si rifà (ossa-mondo.js)
    { const conPalla=T.ballHand||ball.holder===p?(T.manoS?'S':'D'):null, girate=SENZA.giunture?0:giunturePossibili(R,null,conPalla,dt,nuovaVista,1-registrata,SCORCIATOIE&&!p.isGK), uscite=SENZA.mani?0:maniFuori(R,null,conPalla,dt,nuovaVista,1-registrata,SCORCIATOIE&&(!SENZA.giunture||!p.isGK)); if(girate||uscite) aggiornaGiunture(R,R.corpo,Jv); }
    ossaDaOrdinare=true; } }      // v2.85: per ultimo ordinaOssa (più sotto, dopo la palla: v2.86)
  else { const J=parataCondivisa?Jv:Jd;
    setSeg(R.torso,J.hip,J.chest); R.chest.position.set(J.chest[0],J.chest[1],J.chest[2]); R.pelvis.position.set(J.hip[0],J.hip[1],J.hip[2]);
    setSeg(R.bar,J.sL,J.sR); R.shR.position.set(J.sR[0],J.sR[1],J.sR[2]); R.shL.position.set(J.sL[0],J.sL[1],J.sL[2]);
    setSeg(R.uaR,J.sR,J.eR); setSeg(R.faR,J.eR,J.hR); setSeg(R.uaL,J.sL,J.eL); setSeg(R.faL,J.eL,J.hL);
    R.haR.position.set(J.hR[0],J.hR[1],J.hR[2]); R.haL.position.set(J.hL[0],J.hL[1],J.hL[2]);
    setSeg(R.thR,J.hip,J.kR); setSeg(R.snR,J.kR,J.fR); setSeg(R.thL,J.hip,J.kL); setSeg(R.snL,J.kL,J.fL);
    R.head.position.set(J.head[0],J.head[1],J.head[2]);
  }
  // la freccia del giocatore scelto sta sempre alla stessa altezza sopra la testa disegnata (v1.94): con i movimenti copiati dai video scendeva di 8 cm
  if(R.corpo&&!window.__pallanuoto?.senzaCorpi){ R.g.worldToLocal(R.corpo.ossa.testa.getWorldPosition(R.spr.position)); R.spr.position.y+=SOPRA_TESTA; }
  else R.spr.position.set(Jv.head[0],Jv.head[1]+0.3,Jv.head[2]);
  // posizione della palla in mano / davanti al nuotatore (coordinate mondo)
  let l=null;
  const mh=T.manoS?J.hL:J.hR;      // mancino: palla nella mano sinistra
  if(T.ballHand){ l=[mh[0]+0.02,mh[1]+0.13,mh[2]]; if(T.ballDavanti>0) l=mix3(l,PALLA_DAVANTI,T.ballDavanti); }
  if(l){ const c=p.fx, sn=-p.fz; p.ballW=[p.x+VIS*(l[0]*c+l[2]*sn), VIS*l[1], p.z+VIS*(-l[0]*sn+l[2]*c)]; } else p.ballW=null;
  // La palla disegnata tocca il palmo reale del modello, non un offset verticale
  // dal polso. La posizione fisica p.ballW usata dal lancio resta identica.
  // v2.88: il braccio di chi passa dopo la pesca (BRACCIO_PASSA), prima di mettere la palla nel palmo
  if(nuovaVista) p.braccioPassa=null;
  if(p.braccioPassa&&!T.pescaPetto) braccioPassa(R,p,atto,dt,ball.holder===p&&!!atto&&atto.kind==='pass'&&!atto.done);
  p.ballVistaW=null; if(!l) p.davantiPalla=p.guardiaPalla=undefined;
  if(!l||!T.sostegnoRigore)p.acquaRigore=null;
  if(l && R.corpo && R.corpo.ossa.manoD && !(window.__pallanuoto&&window.__pallanuoto.senzaCorpi)){
    const C=R.corpo, lato=T.manoS?'S':'D', presa=C.prese?.[lato]||(T.manoS?C.ossa.manoS:C.ossa.manoD);
    // v2.87 (PESCA_PETTO): la palla da pescare resta davanti al petto disegnato com'era alla partenza del gesto, e il polso viene portato lì
    let pettoPesca=null;
    // il posto della palla nella mano: davanti al palmo, a un raggio dalla pelle
    const postoPalmo=v=>{
      presa.getWorldPosition(v);
      if(C.normaliPrese?.[lato]){
        presa.getWorldQuaternion(_quaternionePresa); _normalePresa.copy(C.normaliPrese[lato]).applyQuaternion(_quaternionePresa).normalize();
      }else _normalePresa.set(...(T.manoS?T.nL:T.nR)).applyQuaternion(R.g.quaternion).normalize();
      presa.getWorldScale(_scalaPresa);
      return v.addScaledVector(_normalePresa,Math.max(0,raggioVistaPalla-(C.distanzeSuperficiePrese?.[lato]||0)*Math.abs(_scalaPresa.x)));
    };
    if(T.pescaPetto){
      R.g.updateWorldMatrix(true,true);
      const pe=T.pescaPetto, [cF,sF]=fronteVista(p), ora=versoPetto(C.ossa), u=T.pescaU, O=C.ossa;
      // si parte da dov'era la palla nel fotogramma prima (il fronte del gioco ha già fatto il primo scatto) e si conta di quanto gira il petto da allora
      if(pe.fig0===undefined){ const d=p.davantiVerso; pe.fig0=d?d[0]:Math.atan2(sF,cF); pe.pettoPrima=d&&d[1]!==null?d[1]:ora; pe.giro=0; }
      if(ora!==null){ if(pe.pettoPrima!==null) pe.giro+=mezzoGiro(ora-pe.pettoPrima); pe.pettoPrima=ora; }
      const A=pe.fig0+pe.giro, cb=Math.cos(A), sb=Math.sin(A), P=pe.Pl, acqua=pescaAcqua(pe), BP=BRACCIO_PASSA, passa=!BP.spento&&atto?.kind==='pass';      // v2.88: chi passa ha il braccio e la mano di BRACCIO_PASSA
      const sale=passa?ease(clamp((u-PESCA_PETTO.alza)/(BP.alzata-PESCA_PETTO.alza),0,1)):pescaSale(u);
      pettoPesca=[cb,sb];
      const k=clamp(ease(clamp(u/PESCA.arriva,0,1))*T.pescaPeso*acqua,0,1);      // per il verso della mano
      {
        // Il posto della palla nel palmo va sul posto della palla in acqua, con la mano SOPRA: palmo in giù e dita in avanti. Poi, alzandola, il palmo gira in
        // dentro e la mano raggiunge il posto che la posa le dà accanto alla spalla che tira, passando di fuori: prima di lato, poi indietro (in linea retta la
        // palla sfiorava il mento). Il verso della mano si decide qui e non si lascia al braccio che gira: se il braccio arriva da lontano (la mano era al
        // fianco, a fine trazione) il palmo finiva una volta in giù e una in su.
        const mano=O['mano'+lato], s=T.manoS?-1:1, d=PESCA_PETTO.dentro, s1=clamp(sale/d,0,1), torna=ease(clamp((sale-d)/(1-d),0,1));
        let kq=0;
        postoPalmo(_ikPosa); _ikPunto.set(p.x+VIS*(P[0]*cb+P[2]*sb),VIS*P[1],p.z+VIS*(-P[0]*sb+P[2]*cb));
        mano.getWorldPosition(_ikPolso); mano.getWorldQuaternion(_ikQ0); _ikQB.copy(_ikQ0);
        _ikFw.copy(presa.getWorldPosition(_ikOra)).sub(_ikPolso).addScaledVector(_normalePresa,-_ikOra.dot(_normalePresa)+_ikPolso.dot(_normalePresa));      // le dita: dal polso al palmo, senza la parte lungo la normale
        if(_ikFw.lengthSq()>1e-6&&passa){
          // v2.88: la mano la decide il braccio del fotogramma prima (il polso portato, pe.x, e il lato del gomito, pe.gomito); a braccio fatto si rifà
          _vmNo.copy(_normalePresa); _vmDo.copy(_ikFw).normalize();
          O['brac'+lato].getWorldPosition(_vmS);
          if(pe.x){ const x=pe.x, cE=Math.cos(x[1]), l0=x[2]*cE*Math.cos(x[0]), l2=x[2]*cE*Math.sin(x[0])*s; _vmW.set(l0*cb+l2*sb,x[2]*Math.sin(x[1]),-l0*sb+l2*cb).add(_vmS); } else _vmW.copy(_ikPolso);
          let fatto=false;
          if(pe.gomito){ _ikT.set(pe.gomito[0]*cb+pe.gomito[2]*sb,pe.gomito[1],-pe.gomito[0]*sb+pe.gomito[2]*cb); fatto=postoGomito(C,lato,_vmW,_ikT,_vmE); }
          if(!fatto) O['avam'+lato].getWorldPosition(_vmE);
          // verso dove: davanti al petto mentre la prende, verso il compagno quando è alta
          const q1=ease(sale); let tx=cb, tz=-sb;
          if(atto.aim){ const ax=atto.aim[0]-p.x, az=atto.aim[1]-p.z, al=Math.hypot(ax,az);
            if(al>1e-3){ const mx=cb*(1-q1)+ax/al*q1, mz=-sb*(1-q1)+az/al*q1, ml=Math.hypot(mx,mz); if(ml>1e-3){ tx=mx/ml; tz=mz/ml; } } }
          pe.tau=[tx,tz]; pe.polso=polsoPassa(atto,sale); _vmTau.set(tx,0,tz);
          kq=clamp(ease(clamp(u/PESCA.arriva,0,1))*acqua,0,1);
          if(manoDalBraccio(lato,_vmS,_vmE,_vmW,_vmTau,pe.polso,_ikQ0,_vmNo,_vmDo,_ikQT)) _ikQB.slerp(_ikQT,kq); else kq=0;
        }else if(_ikFw.lengthSq()>1e-6){
          const n0=0.3+(0.1-0.3)*s1, n1=-1+1.05*s1, n2=-s*s1;      // il palmo guarda in giù (un po' avanti) sulla palla in acqua, poi in dentro mentre la alza
          _ikNn.set(n0*cb+n2*sb,n1,-n0*sb+n2*cb).normalize(); _ikFf.set(cb,0,-sb).addScaledVector(_ikNn,-(cb*_ikNn.x-sb*_ikNn.z)).normalize();
          _ikQT.setFromUnitVectors(_normalePresa,_ikNn); _ikFw.normalize().applyQuaternion(_ikQT);
          const giro=Math.atan2(_ikOff.crossVectors(_ikFw,_ikFf).dot(_ikNn),_ikFw.dot(_ikFf));
          _ikQT.premultiply(_ikQ1.setFromAxisAngle(_ikNn,giro)).multiply(_ikQ0); _ikQB.slerp(_ikQT,k*(1-torna));
        }
        // il polso va dove, con la mano girata così, il posto della palla nel palmo cade sul punto voluto; poi la mano prende il suo verso
        _ikLoc.subVectors(_ikPosa,_ikPolso).applyQuaternion(_ikQ1.copy(_ikQ0).invert()); _ikOff.copy(_ikLoc).applyQuaternion(_ikQB);
        if(passa){ _ikPolsoP.copy(_ikPolso); polsoDavanti(O,_ikPolsoP,O['brac'+lato].getWorldPosition(_ikS),1); _ikPosa.copy(_ikPolsoP).add(_ikOff); }      // v2.88: a fine salita il polso è quello della posa (tenuto davanti al busto), con la mano girata così
        if(sale>0){
          const dx=_ikPosa.x-_ikPunto.x, dz=_ikPosa.z-_ikPunto.z, f=PESCA_PETTO.fuori, av=(dx*cb-dz*sb)*(sale+f*(sale*sale-sale)), fi=(dx*sb+dz*cb)*(sale+f*(sale-sale*sale));
          _ikPunto.set(_ikPunto.x+av*cb+fi*sb,_ikPunto.y+(_ikPosa.y-_ikPunto.y)*sale,_ikPunto.z-av*sb+fi*cb);
        }
        pe.via=[_ikPunto.x,_ikPunto.y,_ikPunto.z];
        // Il polso rispetto alla spalla, nel verso del petto: dov'è (f), dove deve stare (g), dove lo si disegna (pe.x). Si conta come giro attorno alla
        // spalla (0 = avanti, un quarto = di fuori, mezzo = indietro), altezza e distanza: così dal fianco alla palla la mano gira di fuori attorno alla
        // spalla, come nel recupero della bracciata (in linea retta le passava addosso: il braccio si chiudeva del tutto e il gomito girava di colpo). Ci va
        // come una molla smorzata, con spinta e passo limitati, partendo da dov'era con la velocità che aveva: portato lì di colpo, quando partiva dal fianco
        // a fine trazione, faceva 30 cm a fotogramma.
        const K=PESCA_PETTO, kp=clamp(T.pescaPeso*acqua,0,1), spalla=O['brac'+lato].getWorldPosition(_ikS);
        const sfera=(x,y,z)=>{ const fw=x*cb-z*sb, fu=(x*sb+z*cb)*s, a=Math.atan2(fu,fw); return [a<-Math.PI/2?a+2*Math.PI:a,Math.atan2(y,Math.hypot(fw,fu)),Math.hypot(x,y,z)]; };
        _ikOra.subVectors(_ikPunto,_ikOff).sub(spalla); const g=sfera(_ikOra.x,_ikOra.y,_ikOra.z);
        _ikOra.subVectors(_ikPolso,spalla); const f=sfera(_ikOra.x,_ikOra.y,_ikOra.z);
        // si parte dal braccio disegnato nel fotogramma prima, con la velocità che aveva: il braccio della posa al primo fotogramma del gesto può già
        // essere altrove
        if(!pe.x){ const d=p.davantiVerso, daPrima=q=>sfera(q[0]*cb+q[2]*sb,q[1],-q[0]*sb+q[2]*cb), x0=d?.[2]?daPrima(d[2]):f.slice(), x1=d?.[4]&&dt>0?daPrima(d[4]):null;
          const rr=Math.max(K.giro,x0[2]), ce=Math.max(0.3,Math.cos(x0[1]));
          pe.x=x0; pe.xv=x1?[(x0[0]-x1[0])*rr*ce/dt,(x0[1]-x1[1])*rr/dt,(x0[2]-x1[2])/dt]:[0,0,0];
          const vn=Math.hypot(pe.xv[0],pe.xv[1],pe.xv[2]); if(vn>K.passo) for(let i=0;i<3;i++) pe.xv[i]*=K.passo/vn;
          if(d?.[3]) pe.gomito=d[3].slice(); }
        // Una molla sola dall'inizio alla fine: la mano insegue il posto della palla, in acqua e poi lungo la salita, qualunque cosa faccia intanto il braccio
        // della posa (seguirlo passo passo, o mescolare le ossa dei due bracci mentre la palla sale, ridava gli strappi o portava la palla contro la testa).
        // Solo a fine pesca (kp) si torna al braccio della posa, osso per osso.
        const w2=K.molla*K.molla;
        const frena=(a,m)=>{ const n=Math.hypot(a[0],a[1],a[2]); return n>m?m/n:1; };
        let resto, l;
        {
          const x=pe.x, v=pe.xv, rr=Math.max(K.giro,x[2]), ce=Math.max(0.3,Math.cos(x[1]));
          if(dt>0){
            // finché le gira ancora attorno la mano sta più alta di dove deve arrivare (arco), e scende sulla palla arrivando: la prende da sopra
            const giro=(g[0]-x[0])*rr*ce, su=g[1]+K.arco*ease(clamp(Math.abs(giro)/K.arcoDa,0,1))*(1-sale);
            const a=[w2*giro-2*K.molla*v[0],w2*(su-x[1])*rr-2*K.molla*v[1],w2*(g[2]-x[2])-2*K.molla*v[2]], qa=frena(a,K.spinta);
            for(let i=0;i<3;i++) v[i]+=a[i]*qa*dt;
            const qv=frena(v,K.passo); for(let i=0;i<3;i++) v[i]*=qv;
            x[0]+=v[0]*dt/(rr*ce); x[1]=clamp(x[1]+v[1]*dt/rr,-1.45,1.45); x[2]=Math.max(0.18,x[2]+v[2]*dt);
          }
          resto=Math.hypot((g[0]-x[0])*rr*ce,(g[1]-x[1])*rr,g[2]-x[2]);
          const cE=Math.cos(x[1]); l=[x[2]*cE*Math.cos(x[0]),x[2]*Math.sin(x[1]),x[2]*cE*Math.sin(x[0])*s];
          // la mano ha la palla quando il polso è al suo posto (in acqua, e non più basso): da lì la palla passa al palmo
          if(pe.preso===undefined&&kp>0.9&&resto<K.presa&&(sale>0||(g[1]-x[1])*rr<K.presaSotto)){ pe.preso=u; pe.tardi=u>K.alza; }
        }
        const q=kp;
        if(q>0.001||passa){
          _ikOra.set(l[0]*cb+l[2]*sb,l[1],-l[0]*sb+l[2]*cb).add(spalla);
          // v2.88: per chi passa a fine pesca torna alla posa il POLSO, come punto; il gomito resta dalla sua parte finché la palla non parte (braccioPassa).
          // Mescolando osso per osso due bracci con il gomito da parti diverse il polso faceva un tuffo di 15 cm per un fotogramma.
          if(passa&&q<1) _ikOra.lerpVectors(_ikPolsoP,_ikOra,q);
          // Il gomito: da che parte sta, attorno alla linea spalla-polso, si ricorda (pe.gomito, nel verso del petto) e si porta di fotogramma in
          // fotogramma con la linea che gira; una molla lo spinge piano dalla parte del polo (in su e un po' di fuori: gomito alto, come nel recupero della
          // bracciata) e, mentre la alza, dalla parte del gomito della posa; meno quando la linea è quasi sul polo e la parte non è più definita. Preso a
          // ogni fotogramma dal polo o dal braccio della posa, o girando il braccio intero per la strada più corta, il gomito saltava da una parte all'altra.
          _ikA.subVectors(_ikOra,spalla).normalize();
          if(pe.gomito) _ikB.set(pe.gomito[0]*cb+pe.gomito[2]*sb,pe.gomito[1],-pe.gomito[0]*sb+pe.gomito[2]*cb); else O['avam'+lato].getWorldPosition(_ikB).sub(spalla);
          _ikB.addScaledVector(_ikA,-_ikB.dot(_ikA));
          const q1=passa?ease(sale):0;
          _ikN.set(K.polo[0]*cb+K.polo[2]*s*sb,K.polo[1],-K.polo[0]*sb+K.polo[2]*s*cb).normalize(); _ikN.addScaledVector(_ikA,-_ikN.dot(_ikA));
          // v2.88: chi passa porta il gomito di lato e sotto la linea spalla-mano mentre la palla sale, poi avanti a guidare il lancio
          if(q1>0){ const qs=clamp(q1/BP.entra,0,1); poloPassa(_ikT,_ikA,cb,sb,s,atto); _ikN.multiplyScalar(1-qs).addScaledVector(_ikT,qs); }
          if(sale>0&&!passa){ O['avam'+lato].getWorldPosition(_ikT).sub(spalla).normalize(); _ikT.addScaledVector(_ikA,-_ikT.dot(_ikA)); _ikN.multiplyScalar(1-sale).addScaledVector(_ikT,sale); }
          const sicuro=Math.min(1,_ikN.lengthSq());
          if(_ikB.lengthSq()<1e-6) _ikB.copy(sicuro>1e-6?_ikN:_ikT.set(0,1,0).addScaledVector(_ikA,-_ikA.y));
          _ikB.normalize();
          if(dt>0&&pe.gomito&&sicuro>1e-6){
            const fi=Math.atan2(_ikT.crossVectors(_ikB,_ikN).dot(_ikA),_ikB.dot(_ikN));
            const gr=K.gira+(BP.gira-K.gira)*q1, gpMax=K.giraPasso+(BP.giraPasso-K.giraPasso)*q1;
            pe.fiv=clamp((pe.fiv||0)+clamp(gr*gr*fi*sicuro-2*gr*(pe.fiv||0),-K.giraSpinta,K.giraSpinta)*dt,-gpMax,gpMax);
            _ikB.applyAxisAngle(_ikA,pe.fiv*dt);
          }
          pe.gomito=[_ikB.x*cb-_ikB.z*sb,_ikB.y,_ikB.x*sb+_ikB.z*cb]; _ikN.copy(_ikB);
          braccioConPolo(C,lato,_ikOra,_ikN,passa?acqua:q);
          if(passa){
            const bp=p.braccioPassa||(p.braccioPassa={}); bp.g=pe.gomito; bp.fiv=pe.fiv||0; bp.A=A; bp.petto=pe.pettoPrima; bp.lato=lato; bp.peso=1; bp.torna=undefined; bp.k=kq; bp.tau=pe.tau||[cb,-sb]; bp.polso=pe.polso||0;
            // la mano dal braccio appena fatto
            if(kq>0){ O['brac'+lato].getWorldPosition(_vmS); O['avam'+lato].getWorldPosition(_vmE); mano.getWorldPosition(_vmW); _vmTau.set(bp.tau[0],0,bp.tau[1]);
              const fatta=manoDalBraccio(lato,_vmS,_vmE,_vmW,_vmTau,bp.polso,_ikQ0,_vmNo,_vmDo,_ikQT);
              if(fatta) _ikQB.copy(_ikQ0).slerp(_ikQT,kq);
              // la palla sale per la sua strada e il polso la segue in ritardo: la mano si gira per tenerla nel palmo
              // (dentro quello che avambraccio e polso possono fare)
              _vmT.copy(_ikLoc).applyQuaternion(_ikQB); _vmL.subVectors(_ikPunto,_vmW);
              const lontana=_vmL.length();
              if(fatta&&_vmT.lengthSq()>1e-6&&lontana>1e-3&&lontana<BP.segueDa){ _vmQ.setFromUnitVectors(_vmT.normalize(),_vmL.normalize());
                const ang=2*Math.acos(clamp(Math.abs(_vmQ.w),0,1)), ks=kq*clamp(T.pescaPalla||0,0,1)*clamp((BP.segueDa-lontana)/(BP.segueDa-BP.seguePiena),0,1)*(ang>BP.segue?BP.segue/ang:1);
                if(ang>1e-4){ _ikQB.premultiply(_ikQ1.identity().slerp(_vmQ,ks)); _ikQT.copy(_ikQB); manoPossibile(_ikQT,_ikQ0,_vmNo,_vmDo); _ikQB.slerp(_ikQT,kq); } } }
          }
        }
        mano.parent.getWorldQuaternion(_ikQ1).invert(); mano.quaternion.copy(_ikQ1.multiply(_ikQB)).normalize(); mano.updateWorldMatrix(false,true);
      }
    }
    postoPalmo(_mano);
    const dg=(T.ballDavanti||0)*(1-(T.pallaAlzata||0)), dPrima=p.davantiPalla??dg, passo=dtG/DAVANTI_VISTA, dv=T.pescaGesto?0:clamp(dg,dPrima-passo,dPrima+passo), [c,sn]=fronteVista(p);
    p.davantiPalla=dv;
    if(dv>0&&!T.pescaPetto){ const O=C.ossa, m=T.manoS?'S':'D', era=p.davantiVerso, daSpalla=o=>{ o.getWorldPosition(_ikH).sub(_ikS); return [_ikH.x*c-_ikH.z*sn,_ikH.y,_ikH.x*sn+_ikH.z*c]; };
      O['brac'+m].getWorldPosition(_ikS); p.davantiVerso=[Math.atan2(sn,c),versoPetto(O),daSpalla(O['mano'+m]),daSpalla(O['avam'+m]),era?era[2]:null]; } else p.davantiVerso=null;      // v2.87: dov'è la palla davanti e com'è girato il petto, per la pesca del gesto (PESCA_PETTO)
    const avanti=Jv.head[0]+0.30, fianco=Jv.head[2];
    p.ballVistaW=[_mano.x*(1-dv)+(p.x+VIS*(avanti*c+fianco*sn))*dv,
      _mano.y*(1-dv)+VIS*0.05*dv,_mano.z*(1-dv)+(p.z+VIS*(-avanti*sn+fianco*c))*dv];
    if(T.chiusuraPortiere>0&&T.puntoPallaParata){
      const a=p.ballVistaW;
      for(let i=0;i<3;i++)a[i]+=(T.puntoPallaParata[i]-a[i])*T.chiusuraPortiere;
    }
    if(T.dueMani){ const a=p.ballVistaW; for(let i=0;i<3;i++)a[i]+=(T.dueMani.punto[i]-a[i])*T.dueMani.peso; }
    // palla in acqua sotto la mano (centroboa con il difensore dietro): galleggia, un terzo sotto il pelo
    if(T.pallaInAcqua>0){ const a=p.ballVistaW; a[1]+=(Math.max(a[1],BRV*0.35)-a[1])*T.pallaInAcqua; }
    // pesca (v0.63): finché la mano non l'ha raccolta la palla resta dov'era, in acqua davanti alla testa
    if(T.pescaPalla>0&&T.pescaPl){ const P=T.pescaPl, a=p.ballVistaW, [cb,sb]=pettoPesca||[c,sn], w=pettoPesca&&T.pescaPetto.via||[p.x+VIS*(P[0]*cb+P[2]*sb),VIS*P[1],p.z+VIS*(-P[0]*sb+P[2]*cb)];
      for(let i=0;i<3;i++) a[i]+=(w[i]-a[i])*T.pescaPalla; }
    // v2.11: la palla che sta sull'acqua davanti a chi nuota, o che la mano sta ancora pescando, non è nella mano: se la testa disegnata le arriva addosso (chi
    // si sta alzando dal nuoto ha la testa bassa e in avanti, chi riparte la raggiunge) la palla si scosta in pianta e resta a PALLA_VISO dal centro della
    // testa; proprio sotto la testa va davanti. Prima gli passava a 15-25 cm per tre o quattro fotogrammi. Chi nuota con la palla la tiene già a 33-41 cm
    // Durante un gesto (tiro, passaggio, carica) la palla va alla mano per la sua strada: lì la guardia si spegne, in 0,12 s e non di colpo
    { const libero=!p.act&&!p.charging?1:0, era=p.guardiaPalla??libero, g=p.guardiaPalla=era+clamp(libero-era,-dtG/0.12,dtG/0.12), w=clamp(Math.max(dv,T.pescaPalla||0)*2,0,1)*g;
      if(w>0&&!p.isGK){ const a=p.ballVistaW, t0=C.ossa.testa.getWorldPosition(_testaPalla), dy=a[1]-t0.y, serve=Math.sqrt(Math.max(0,PALLA_VISO*PALLA_VISO-dy*dy));
        let hx=a[0]-t0.x, hz=a[2]-t0.z; const h=Math.hypot(hx,hz);
        if(h<serve){ const spinta=0.05*(1-h/serve); hx+=spinta*c; hz-=spinta*sn; const n=serve/(Math.hypot(hx,hz)||1); a[0]+=(t0.x+hx*n-a[0])*w; a[2]+=(t0.z+hz*n-a[2])*w; } } }
  }
  // LA PALLA NON ENTRA NEGLI ALTRI CORPI (v0.55): se la palla disegnata finisce dentro la testa o il busto di un altro giocatore
  // vicino viene spinta fuori, in orizzontale, fino a toccarlo appena (raggio PALLA_FUORI dal suo asse). Solo disegno.
  // Una sfera già stretta nella mano che finta o tira non può essere
  // spinta sul lato opposto del marcatore lasciando ferma la mano.
  const presaSulGesto=T.ballHand&&!(T.ballDavanti>.01)&&!(T.pescaPalla>.01)&&
    (p.charging||atto&&!atto.done&&atto.kind!=='pass');
  if(p.ballVistaW&&!presaSulGesto){ const b=p.ballVistaW;
    for(const q of allPlayers){ if(q===p||q.excluded) continue;
      // asse del corpo e testa disegnata dell'altro (dal fotogramma più recente): la palla resta fuori da entrambi
      const h=q.Jv?.head||q.J?.head, c=q.fx, sn=-q.fz, hx=h?q.x+VIS*(h[0]*c+h[2]*sn):q.x, hz=h?q.z+VIS*(-h[0]*sn+h[2]*c):q.z, hy=h?VIS*h[1]:0.35;
      for(const [cx,cz,r,alto] of [[q.x,q.z,PALLA_FUORI,b[1]<0.75*scalaAtleta&&b[1]>-0.3*scalaAtleta],[hx,hz,PALLA_FUORI*0.9,Math.abs(b[1]-hy)<0.3*scalaAtleta]]){
        const dx=b[0]-cx, dz=b[2]-cz, d=Math.hypot(dx,dz); if(!alto||d>=r) continue;
        const ux=d>1e-3?dx:p.x-cx, uz=d>1e-3?dz:p.z-cz, ul=Math.hypot(ux,uz)||1; b[0]=cx+ux/ul*r; b[2]=cz+uz/ul*r; } } }
  // v2.86: la palla tenuta che è in aria sta nel palmo: se il disegno l'ha portata altrove è la mano ad accompagnarla (palla-nel-palmo.js).
  // v2.85: poi nessun osso di braccia e gambe resta girato su se stesso più di quello di una persona (ossa-vere.js); è l'ultimo passo, perché è quello che si
  // vede, e non sposta né le giunture né il palmo: la palla calcolata prima resta al suo posto
  if(ossaDaOrdinare){ if(!SENZA.palmo) manoSullaPalla(R,T,Jv,p,dtG,fronteVista(p),nuovaVista); if(!SENZA.ossa) ordinaOssa(R,dt,nuovaVista); }      // v2.93: ?senza=palmo,ossa (misura.js)
  // per la pesca (v0.63): quanto la palla è in acqua davanti alla testa e dove, nel sistema del giocatore. v1.09: dove la palla è
  // davvero disegnata (da mezzo disteso sta tra la mano e il punto davanti alla testa, e in nuotata la mano la spinge): la pesca parte
  // da lì e la mano va a prenderla lì (prima partiva sempre dal punto davanti alla testa e la palla saltava fino a 20 cm)
  p.davantiVista=T.ballHand?(T.ballDavanti||0)*(1-(T.pallaAlzata||0)):0;
  if(p.davantiVista>0){ const b=p.ballVistaW, [c,sn]=fronteVista(p), dx=b?b[0]-p.x:0, dz=b?b[2]-p.z:0;
    p.pallaDavantiLocale=b?[(dx*c-dz*sn)/VIS,b[1]/VIS,(dx*sn+dz*c)/VIS]:[Jv.head[0]+0.30,0.05,Jv.head[2]]; }
  // contatto con l'acqua (scena.js), dove il corpo disegnato attraversa la superficie: attorno alle spalle da fermi, attorno a
  // testa e spalle in nuotata (il resto del corpo è sotto). Più forte quanto più ci si muove: da fermi, con la sola bicicletta,
  // resta un bordo leggero; cresce quando ci si alza (tiro, parata, lotta) e con la velocità; onda davanti a chi nuota veloce.
  const sp=Math.hypot(p.vx,p.vz), vel=clamp(sp/1.6,0,1), e=T.oriz||0, [c,sn]=fronteVista(p);
  { const mx=(Jv.sL[0]+Jv.sR[0])/2*(1-e)+(Jv.head[0]+Jv.chest[0])/2*e, mz=(Jv.sL[2]+Jv.sR[2])/2*(1-e)+(Jv.head[2]+Jv.chest[2])/2*e;
    const i=p.iContatto??(p.iContatto=allPlayers.indexOf(p)), sforzo=clamp((J.chest[1]+0.06)/0.26,0,1);
    const forza=(1-e)*(0.22+0.5*sforzo+0.3*vel)+e*(0.3+0.6*vel);
    // v2.96: quanto le gambe muovono l'acqua (scena.js, ACQUA_MOSSA): poco da fermi sulle gambe, di più alzandosi e spostandosi; sale svelto e
    // scende piano, perché la schiuma resta un momento dove si è lavorato
    const A=ACQUA_MOSSA, voluto=(1-e)*(A.fermo+A.alzata*sforzo+A.spostamento*vel)+e*(A.nuoto[0]+A.nuoto[1]*vel);
    const lavoro=p.acquaMossa=clamp(p.acquaMossa===undefined?voluto:p.acquaMossa+clamp(voluto-p.acquaMossa,-A.scende*dt,A.sale*dt),0,1);
    contatto(i,p.x+VIS*(mx*c+mz*sn),p.z+VIS*(-mx*sn+mz*c),R.g.rotation.y,(0.5+0.12*e)*scalaAtleta,(0.5-0.08*e)*scalaAtleta,R.g.visible?forza:0,R.g.visible?e*vel:0,R.g.visible&&!SENZA.schiuma?lavoro:0); }
  // spruzzo quando una mano rientra in acqua (bracciata, appoggio del braccio libero nel tiro): solo disegno, niente caso.
  // v1.04: nell'esultanza registrata una mano che batte forte sull'acqua fa lo schizzo dello schiaffo
  if(R.corpo && R.corpo.ossa.manoD && !(window.__pallanuoto&&window.__pallanuoto.senzaCorpi)){
    const Y=p.maniY||(p.maniY=[0,0]), es=R.corpo.esultanzaRegistrata, [v0,v1]=ESULTANZA_REGISTRATA.schiaffo;
    [R.corpo.ossa.manoD,R.corpo.ossa.manoS].forEach((o,k)=>{ o.getWorldPosition(_mano);
      if(es?.attivo&&es.clip===INDICE_SCHIAFFO) colpisciAcqua(es,k,dt);
      else if(es?.attivo&&es.clip===INDICE_LANCIO_ACQUA) sollevaAcqua(es,k,dt);
      else if(Y[k]>0.04&&_mano.y<=0.04){ const giu=dt>0?(Y[k]-_mano.y)/dt:0;
        if(es&&es.attivo&&es.clip>=0&&es.clip!==INDICE_RICHIAMO_CURVA&&giu>v0) evento('schiaffo',_mano.x,0,_mano.z,clamp((giu-v0)/(v1-v0),0.25,1));
        else evento(T.swim?'bracciata':'appoggio',_mano.x,0,_mano.z,T.swim?clamp(0.3+sp/2.4,0.3,1):0.4,p.vx,p.vz); }
      Y[k]=_mano.y; });
  }
  // Il dorso della scia nasce dietro il corpo, per distanza percorsa. Conta
  // la velocità effettiva: una richiesta di sprint da fermo non smuove l'acqua.
  if(T.swim && sp>0.3){
    p.sciaD=(p.sciaD||0)+sp*dt;
    if(p.sciaD>=0.28){
      p.sciaD%=0.28;
      const ux=p.vx/sp, uz=p.vz/sp;
      evento('scia',p.x-ux*VIS,0,p.z-uz*VIS,clamp(sp/2.6,0,1),ux,uz);
    }
  }else p.sciaD=0;
  // v2.96: chi si sposta sulle gambe lascia dietro acqua mossa, per distanza percorsa (chi nuota ha già la scia)
  if(!T.swim && sp>0.25 && R.g.visible && !SENZA.schiuma){
    p.mossaD=(p.mossaD||0)+sp*dt;
    if(p.mossaD>=ACQUA_MOSSA.passo){ p.mossaD%=ACQUA_MOSSA.passo; evento('mossa',p.x-p.vx/sp*0.35*VIS,0,p.z-p.vz/sp*0.35*VIS,clamp(0.35+sp/2.2,0,1)); }
  }else p.mossaD=0;
  // elevazione e ricaduta del busto (tiro, parata, muro): dalla velocità con cui il petto sale o scende
  { const yP=VIS*J.chest[1], vy=p.pettoY===undefined?0:(yP-p.pettoY)/Math.max(dt,1e-3); p.pettoY=yP;
    if(vy>0.9&&!p.salito){ p.salito=true; evento('elevazione',p.x,0,p.z,clamp(vy/2.2,0.2,1)); }
    else if(vy<-0.9&&p.salito){ p.salito=false; evento('ricaduta',p.x+p.fx*(p.isGK?0:0.2),0,p.z+p.fz*(p.isGK?0:0.2),clamp(-vy/2,0.2,p.isGK?0.25:1)); }      // portiere: schizzo basso, non davanti al viso
    else if(Math.abs(vy)<0.1&&yP<0.05) p.salito=false; }
  // lotta al centro: acqua mossa tra i due corpi
  if(fight.active&&p===fight.boa){ p.lottaT=(p.lottaT||0)-dt; if(p.lottaT<=0){ p.lottaT=0.35; const d=fight.def;
    evento('lotta',(p.x+d.x)/2,0,(p.z+d.z)/2,0.6); } }
  if(p.isGK){
    // Lo spruzzo nasce dal contatto registrato, anche per la mano sinistra
    // e per un tiro che tocca l'avambraccio. Un tiro che sfila non lo genera.
    const urto=ball.contattoPortiere;
    p.parataFatta=!!urto&&game.time>=urto.t&&game.time-urto.t<.15&&(ball.toccoDifesa===p.team||ball.holder===p);
    if(p.parataFatta&&urto!==p.ultimoSpruzzoParata){
      p.ultimoSpruzzoParata=urto;
      evento('parata',...urto.punto,1,ball.vx*.25,ball.vz*.25);
    }
  }
  // espressione del viso (solo se il modello ha le forme del viso: vedi espressioni.js)
  visoGiocatore(p,dt);
}
