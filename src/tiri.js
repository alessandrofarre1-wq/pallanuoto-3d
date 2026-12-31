import { registraTiroReplay } from './replay.js';
import { emettiSegnale, haOsservatori } from './telecronaca/segnali.js';
import { snapshotPlayer, snapshotShot } from './telecronaca/contesto.js';
import { Vector3 } from 'three';
import { direzioneSulloSchermo } from './grafica/direzione-camera.js';
// ================= PASSAGGI E TIRI =================
import { azioneAperta, registraTiro, tipoDiTiro } from './statistiche.js';
import { dentroDoppio } from './lettura-difesa.js';
import { faseSmarcamento } from './smarcamento.js';
import { staccoDi, staccoServibile, vaRovesciato } from './gesti-acqua.js';
import { scivoloDi, scivoloServibile } from './scivolo-fianco.js';
import { giroCompiuto, penalitaRitorno, premioGiro, registraCircolazione } from './ritmo-attacco.js';
import { aggiraMuro, paloAggira, staccoAggira } from './aggira-muro.js';
import { AGGIRA, ALZA_TIRA, CARICHE, FINTA_DIETRO, GIRATA_TIRO, PASSAGGI_SCOPO, POSIZIONE_BOA, RESPINTA, RITMO_ATTACCO } from './taratura.js';
import { controllaInterferenza, tiroLiberoVietato } from './regole.js';
import { annuncia } from './cronaca.js';
import { FINTA_AMPIEZZA, FINTA_RITMO, FINTE, FIRMA, firma, firmaFinta, scegliFinta, stileFinta, versoFinta } from './finte.js';
import { FINTA_MOVIMENTO, cadenzaFinta } from './finta-movimento.js';
import { ALZATA, GESTO, clamp, dist, gauss, rnd } from './costanti.js';
import { aperturaNonPronta, contropiede, manUp, paloUomo, postoPortiere, setteControSei, viciniUomo } from './ia.js';
import { faseUomo } from './uomo-in-piu.js';
import { premioUomo } from './uomo-in-piu-movimento.js';
import { difensoreCentro, leggiCentro } from './centroboa.js';
import { numeroPosizione, schemaSquadra, viciniPerimetro } from './schemi.js';
import { centroAttacco, destinatarioEntrata, passaggioChiamato, postoAttacco, registraPassaggioEntrata, uscitaInCorso } from './entrate.js';
import { velocitaDiLancio } from './palla.js';
import { sostitutoLontano } from './difesa-cambi.js';
import { uomoAlTre } from './zona-emme.js';
import { latoTiroAlPortiere } from './tiro-comando.js';
import { profiloTraiettoria } from './profili-traiettorie.js';
import { bracciaAbboccate } from './parata-portiere.js';
import { confermaSottoBraccio, finestraControtempo, miraSottoBraccio, osservaScivolamento, pausaControtempo } from './varianti-tiro.js';
import { ACQUA, CENTRO_ATTESA, RETROPASSAGGIO, ENTRATA, ERRORE_PASSAGGIO, GIRO_RICEZIONE, GIRO_TIRO, LETTURA_DIFESA, MIRA, OCCASIONE_PALESE, PALOMBELLA, PASSAGGI, PRESA, ROVESCIATO, SMARCAMENTO, ZONA_EMME, SERVIZIO_BOA as S, TRAIETTORIE_TIRO as T, pesata } from './taratura.js';      // numeri del bilanciamento
export { ERRORE_PASSAGGIO };
import { paloCoperto } from './muro.js';
import { sceltaInAcqua } from './passaggio-acqua.js';
import { avviaGiro, giroPossibile } from './giro-ricezione.js';
import { P } from './fisica-palla/parametri.js';
import { alzaDaCampione } from './estro.js';
import { allPlayers, ball, game, goalX, other, setCtrl, teams } from './stato.js';
const ultimaFinta = new WeakMap();
export function startAct(p,kind,wind,fn,aim,miraTiroZ=null){
  if(kind!=='pass'&&kind!=='fake'&&game.penalty!==p&&tiroLiberoVietato(p))return false;
  // sotto pressione (contrasto di disturbo) non si tira: si può solo passare o proteggere la palla; il rigore no
  if(kind!=='pass'&&kind!=='fake'&&p.pressatoUntil>game.time&&game.penalty!==p) return false;
  const gx=goalX(p.team);
  if(!aim) aim = (diSchiena(kind)||kind==='fake'&&diSchiena(shotKind(p))) ? [2*p.x-gx,2*p.z] : [gx,0];
  // chi sta ancora nuotando disteso deve prima raddrizzarsi: piccolo ritardo (non per il colonnello, che si tira in nuotata)
  // (il gesto parte anche mentre il corpo sta ancora scivolando: si aspetta solo il tempo di alzarsi)
  // v1.57 (GESTO): wind, frusta e recupero sono secondi del gesto, che in tiri e finte corre più del gioco; alzata e giro del corpo
  // restano al ritmo della partita, quindi qui valgono di più
  const passo=kind==='pass'?1:GESTO;
  const rovesciato=kind==='pass'&&vaRovesciato(p,aim);      // v1.84: verso chi sta dietro si lancia senza raddrizzarsi e senza girarsi
  if(rovesciato){ wind=Math.max(wind,ROVESCIATO.carica); p.team.rovesciatoT=game.time; }
  else if(kind!=='colonnello'&&kind!=='schizzo'&&kind!=='girataTiro') wind+=(kind==='pass'?0.4:1)*ALZATA*(p.oriz||0)*passo;
  // v1.06 (GIRO_TIRO, Ale: «il giocatore che tira vicino alla porta ha ancora quel movimento di rotazione prima di tirare»): nel tiro il
  // corpo si gira verso il bersaglio a velocità naturale (fisica.js) e la carica aspetta il giro oltre GIRO_TIRO.libero, che fa il busto
  // nel gesto. Prima chi era di spalle vicino alla porta si girava di 180° in 0,2 s e tirava.
  if(kind!=='pass'&&kind!=='fake'&&kind!=='girataTiro'){ const ax=aim[0]-p.x, az=aim[1]-p.z, l=Math.hypot(ax,az)||1;
    wind=Math.max(wind,(Math.acos(clamp((p.fx*ax+p.fz*az)/l,-1,1))-GIRO_TIRO.libero)/GIRO_TIRO.velocita*passo); }
  // "frusta" = tempo dal braccio caricato al rilascio. Dati riportati nella tesi Patumi (Melchiorri 2015): 166 ms per i
  // professionisti, 189 ms per i semi-professionisti: chi tira meglio rilascia prima. Passaggio e finta sono gesti più corti.
  // FINTE (v0.85, Ale: «avanti e indietro ma, più frequentemente, da destra verso sinistra; movimenti stretti e veloci o più ampi e
  // lenti»). La leva e la larghezza della finta determinano la durata di preparazione, accenno e ritorno.
  // Davanti alla porta la finta si stringe. Dalla v0.87 larghezza e verso vengono dal marchio di
  // fabbrica del giocatore (firmaFinta, versoFinta, FINTA_FIRMA): di lato da destra verso sinistra attraverso il corpo (per un mancino
  // al contrario), di lato verso l'esterno, oppure avanti e indietro (lato 0); con la levetta il giocatore sceglie il palo.
  // Il gesto successivo parte solo a braccio tornato carico più FINTA_RITMO.attesa (p.fintaPronto: ia.js aiCarrier, controllo.js).
  let largo=null, recupero=0.36, ferma=0, piegato, stile, cadenza=1;
  if(kind==='fake'){
    const A=FINTA_AMPIEZZA, forzata=typeof window!=='undefined'?window.__formaFinta:null;      // forma scelta a mano: solo strumenti e prove
    const vicino=clamp((A.vicino-Math.hypot(gx-p.x,p.z))/2,0,1);
    stile=Object.hasOwn(FINTE,forzata?.stile)?forzata.stile:scegliFinta(p,spazioMovimento(p),Math.min(game.shot,game.clock));
    const st=FINTE[stile], principale=stileFinta(p.scheda), firmaGiocatore=firmaFinta(p.scheda);
    let base=st.largo+(firmaGiocatore.largo-FINTE[principale].largo);
    if(stile!==principale) piegato=st.piegato>=.5;
    // v1.11 (stile «mista», Ale: «chi mischia i due movimenti»): una finta larga e lenta a braccio teso, la successiva stretta e veloce a
    // braccio piegato, e così via; la prima del possesso a caso
    if(st.mista){ p.mistaLarga=(p.fakeCount||0)?!p.mistaLarga:rnd()<0.5; base=st.mista[p.mistaLarga?1:0]; piegato=!p.mistaLarga; }
    largo=forzata?.largo??clamp(base+(rnd()-0.5)*A.varia-A.stretta*vicino,0,1);
    cadenza=cadenzaFinta(stile,p.mistaLarga);
    wind=Math.max(wind,(FINTA_MOVIMENTO.anticipazione+A.preparazione*largo)*cadenza);
    // v1.11 (stile «dietro la testa», FINTA_DIETRO): a fine accenno la palla resta quasi ferma «ferma» secondi, poi il ritorno
    if(st.ferma) ferma=FINTA_DIETRO.ferma;
    recupero=(FINTA_MOVIMENTO.recupero+A.ritorno*largo)*cadenza+ferma;
  }
  const frusta = kind==='fake'?(FINTA_MOVIMENTO.frusta+FINTA_AMPIEZZA.accenno*largo)*cadenza:kind==='pass' ? (rovesciato?ROVESCIATO.frusta:0.09) : kind==='polso' ? (wind>=CARICHE.respinta?0.15:0.11) : 0.189-0.023*clamp((p.st.sht-0.7)/0.3,0,1);
  let pronto;
  if(kind==='fake'){
    // strumenti e prove possono fissare anche il lato (window.__formaFinta.lato: 0 avanti e indietro, 1 di lato attraverso il corpo,
    // −1 di lato verso l'esterno); in partita non c'è
    const traverso=(p.mano==='S'?1:-1)*p.team.dir, latoForzato=typeof window!=='undefined'?window.__formaFinta?.lato:undefined;
    const verso=p.fintaLatoVoluto?null:latoForzato!==undefined?(latoForzato>0?'traverso':latoForzato<0?'fuori':'avanti'):versoFinta(p.scheda,rnd(),stile);
    const lato=p.fintaLatoVoluto||(verso==='traverso'?traverso:verso==='fuori'?-traverso:0);
    p.fintaLatoGesto=lato; p.fintaLatoVoluto=0; if(lato) p.ultimoLatoFinta=lato;
    pronto=wind+frusta+recupero+FINTA_RITMO.attesa; p.fintaPronto=game.time+pronto/passo;
  }
  // Sia il comando TIRO sia il computer possono interrompere una finta propria
  // durante il ritorno. Il cronometro deve lasciare tempo per l'intero rilascio.
  const ultima = ultimaFinta.get(p);
  const ordinario = (kind==='shot'||kind==='polso') && !p.freeThrow && !game.penalty && !p.isGK;
  const arrestoCarica = ordinario && ball.holder===p && p.fakeCount>0 &&
    Math.hypot(gx-p.x,p.z)<=9 && Math.min(game.shot,game.clock)>wind+frusta+.15
    ? pausaControtempo(ultima, game.time-p.ultimaFintaT) : 0;
  wind+=arrestoCarica;
  // Con un tocco breve il tiratore deve ancora alzare la palla dai cinque metri.
  const suRigore=kind==='shot'&&game.penalty===p;
  const caricaRigore=suRigore?(game.arcade?.s===p?game.arcade.tenuto:(p.chargeT||0)+(p.fermoRigore||0)):null;
  if(suRigore)wind=Math.max(wind,.56*(1-Math.min(1,caricaRigore/.65)));
  // v2.23: tiro diretto di chi ha il tiro libero = alza e tira. v2.78: i campioni con estro con il gesto difficile e il suo punto di stacco (puntoStacco),
  // gli altri con il movimento del rigore e la palla che parte dalla mano come in ogni tiro
  const alzaTira=!!p.freeThrow&&!p.isGK&&caricaRigore==null&&(kind==='shot'||kind==='torsione');
  p.act={t:0,passo,kind,wind,frusta,caricaRigore,recupero,largo,ferma,piegato,stileFinta:stile,pronto,fn,aim,rovesciato,done:false,arrestoCarica,potenza:p.charging?Math.min(1,p.chargeT/0.9):0,
    alzaTira,alzaCampione:alzaTira&&alzaDaCampione(p),
    // v2.27: dopo le finte, con un uomo davanti, il braccio gli gira attorno largo e basso (aggira-muro.js)
    aggira:kind==='shot'&&!p.freeThrow&&!p.isGK&&!suRigore&&wind>=CARICHE.tenuta&&aggiraMuro(p)}; p.charging=false; p.chargeT=0;
  if(kind==='fake')ultimaFinta.set(p,p.act);
  else if(ultima)ultimaFinta.delete(p);
  // La mira appartiene al gesto, distinta da aim che orienta tutto il busto.
  // Una finta, uno scarico o un tiro privo di scelta direzionale restano neutri.
  p.act.miraTiroZ=kind==='fake'||kind==='pass'?null:miraTiroZ;
  p.act.latoTiroZ=p.act.miraTiroZ==null?null:latoTiroAlPortiere(p,other(p.team).players[0],gx,p.act.miraTiroZ);
  if(diSchiena(kind)) p.tiriDiSchiena=(p.tiriDiSchiena||0)+1;
}
// Il tiratore sul perimetro prepara la presa alla quota del pallone in arrivo.
// Guarda la porta anche se in distinta è il centroboa uscito dai 2 m.
export function preparaPrimaIntenzione(p){
  if(ball.state!=='flight'||ball.kind!=='pass'||ball.target!==p||p.isGK||ball.sullAcqua?.modo==='corsa')return false;      // v1.91: sul lancio in acqua si nuota
  const d=Math.hypot(goalX(p.team)-p.x,p.z);
  if(d<RESPINTA.tapIn||d>=10)return false;
  if(!p.voloPronto){
    if(p.team.human&&!game.autoplay)return false;
    const entrata=p.team.entrataAzione;
    if(!ball.cambioLato&&!ball.dopoFinta&&!manUp(p.team)&&!(entrata?.allargata&&entrata.ala===p)&&!scivoloDi(p))return false;      // v2.13: anche chi si è appena alzato dallo scivolamento di fianco
  }
  return d>=4.5||!diSchiena(shotKind(p));
}
// Sotto porta si può deviare il pallone con un tocco breve. Dal perimetro
// la presa ammortizza l'arrivo e prepara un tiro sopra la spalla: anche se
// si tira di prima, la mano e le gambe hanno il tempo di caricare la frusta.
export function avviaTiroAlVolo(p,potenza,aimZ=null,miraTiroZ=null){
  const distanza=Math.hypot(goalX(p.team)-p.x,p.z);
  const tipo=shotKind(p),tocco=distanza<RESPINTA.tapIn&&!diSchiena(tipo);
  const presa=ball.raccordoPresa;
  const bassa=presa&&game.time-presa.t<.25&&presa.y<.3;
  const carica=tocco?.03:diSchiena(tipo)?.08:bassa?.18:.12;
  if(startAct(p,tocco?'polso':tipo,carica,()=>doShoot(p,potenza,false,aimZ,{volo:true}),null,miraTiroZ)===false)return false;
  p.act.primaIntenzione=tocco?'deviazione':diSchiena(tipo)?'schiena':'sopraSpalla';
  return true;
}
// tiri del centroboa spalle alla porta
export const diSchiena = kind => kind==='beduina'||kind==='sciarpa'||kind==='rovesciata';
// gesto che sta lasciando la palla: l'interferenza fischiata in quell'istante toglie p.act, ma la palla parte lo stesso da quel gesto
let rilascio=null;
export function updateActs(dt){
  for(const t of teams){
    const gk=t.players[0];
    if(gk && gk.isGK)osservaScivolamento(gk,game.time);
  }
  if(ball.tracciaSottoBraccio)confermaSottoBraccio(ball);
  for(const p of allPlayers){
    const a=p.act; if(!a) continue;
    a.t+=dt*(a.passo||1);
    if(!a.done && a.t>=a.wind+a.frusta){ a.done=true; if(ball.holder===p && game.state==='play'){controllaInterferenza(p);rilascio={p,a};try{a.fn();}finally{rilascio=null;}} }
    // v1.11 (FINTA_CARICA, ia.js): nella finta dentro la carica il tiro parte da solo a metà del ritorno del braccio, senza una nuova
    // decisione; se nel frattempo il tiro non è più possibile (pressione, possesso perso) il computer torna a decidere
    const poi=a.poi;
    if(poi&&a.done&&!poi.fatto&&p.act===a&&a.t>=a.wind+a.frusta+poi.dopo){ poi.fatto=true;
      if(ball.holder===p&&game.state==='play'){ p.act=null; p.fintaPronto=0; poi.via(); continue; } }
    if(a.t>a.wind+a.frusta+(a.recupero??0.36)) p.act=null;
  }
}
// La chiusura già rilasciata continua nella pausa regolamentare. Nessuna
// callback, nuova azione o tempo di gioco: il playback non chiama il motore.
export function updateRecuperi(dt){
  for(const p of allPlayers){
    const a=p.act; if(!a?.done) continue;
    a.t+=dt*(a.passo||1);
    if(a.t>a.wind+a.frusta+(a.recupero??0.36)) p.act=null;
  }
}
// DA DOVE PARTE LA PALLA. Di norma dalla mano della posa (p.ballW). Nell'alza e tira dei campioni (v2.23, v2.78) dal punto in cui la mano disegnata la lascia:
// alto, ma dalla parte opposta al braccio, perché tutto il corpo è inclinato da quella parte (v2.38; ALZA_TIRA.stacco in taratura.js).
export function puntoStacco(p){
  const W=p.ballW,a=p.act||(rilascio?.p===p?rilascio.a:null);
  if(W&&a?.giroTiro){      // v2.25: nella girata di schiena esce di lato, a braccio teso (GIRATA_TIRO.stacco)
    const G=GIRATA_TIRO.stacco,x=goalX(p.team)-p.x,l=Math.hypot(x,p.z)||1,gx=x/l,gz=-p.z/l,v=a.giroTiro.verso;
    return [p.x+gx*G.avanti+gz*v*G.fuori,G.su,p.z+gz*G.avanti-gx*v*G.fuori];
  }
  if(W&&a?.aggira) return staccoAggira(p);
  if(!W||!a?.alzaCampione||a.kind==='pass')return W||null;
  const S=ALZA_TIRA.stacco,f=clamp(((p.stamina??1)-S.fiato[0])/(S.fiato[1]-S.fiato[0]),0,1);
  const l=Math.hypot(p.fx,p.fz)||1,fx=p.fx/l,fz=p.fz/l,fuori=(p.mano==='S'?-1:1)*S.fuori;
  return [W[0]+fx*S.avanti-fz*fuori,S.su[0]+S.su[1]*f,W[2]+fz*S.avanti+fx*fuori];
}
export function launch(p,tx,ty,tz,t,kind,giriVoluti){
  ball.tiroReplay=null; ball.raccordoPresa=null;
  ball.varianteTiro=null; ball.aggirato=false; ball.sottoBraccioConfermato=false; ball.tracciaSottoBraccio=null;
  ball.tentativoPortiere=null; ball.contattoPortiere=null; ball.parataRegistrata=false; ball.parataDaRegistrare=null;
  ball.costoTentativoPortiere=false; ball.deviataInPorta=false;
  ball.revisioneTiro=(ball.revisioneTiro||0)+1;
  ball.state='flight'; ball.holder=null; ball.kind=kind; ball.shooter=p; ball.lastTeam=p.team;
  const W=kind==='pass'?p.ballW:puntoStacco(p);
  if(W){ ball.x=W[0]; ball.y=Math.max(0.3,W[1]); ball.z=W[2]; }
  else { ball.x=p.x+p.fx*0.25; ball.z=p.z+p.fz*0.25; ball.y=1.0; }
  const vista=p.ballVistaW;
  ball.raccordoVista=vista?.every(Number.isFinite)?{origine:[ball.x,ball.y,ball.z],x:vista[0]-ball.x,y:vista[1]-ball.y,z:vista[2]-ball.z,durata:Math.min(0.08,Math.max(1/60,t*0.25))}:null;
  // velocità e rotazione di partenza: la palla gira all'indietro (di più nella palombella) e la mira tiene conto dell'aria
  const giri = Number.isFinite(giriVoluti)?giriVoluti:kind==='pass' ? P.giriPassaggio : ty>0.55 ? P.giriPalombella : P.giriTiro;
  const L=velocitaDiLancio(ball.x,ball.y,ball.z,tx,ty,tz,t,giri);
  ball.vx=L.vx; ball.vy=L.vy; ball.vz=L.vz; ball.wx=L.wx; ball.wy=L.wy; ball.wz=L.wz;
  ball.flightT=0; ball.intercept=new Set(); ball.saveChecked=false; ball.pickupCD=0.3; ball.tipoPassaggio=null; ball.sullAcqua=null; ball.levettaMira=null;
  ball.skip=false; ball.skipped=false; ball.schizzi=0; ball.daTiro=kind==='shot'; ball.inRete=false; ball.toccoDifesa=null; ball.toccoPortiere=false; ball.ignora=null;
  p.charging=false; p.chargeT=0;
  if(kind==='pass'&&haOsservatori())emettiSegnale('pass_released',Object.freeze({
    shooter:snapshotPlayer(p),revision:ball.revisioneTiro}));
}
// OCCASIONE PALESE (v0.91, OCCASIONE_PALESE in taratura.js): libero davanti alla porta, vicino, con un buon angolo, nessun difensore di
// movimento entro «spazio» m (il portiere entro «portiere» m) e la traiettoria verso la porta libera
export function liberoDavanti(m,O=OCCASIONE_PALESE){
  if(!m||m.isGK||m.excluded||m.uscendo) return false;
  const t=m.team, gx=goalX(t), dg=Math.hypot(gx-m.x,m.z);
  if(dg>O.distanza||Math.abs(gx-m.x)/Math.max(0.1,dg)<O.angolo) return false;
  for(const o of other(t).players){ if(o.excluded) continue; if(dist(o,m)<(o.isGK?OCCASIONE_PALESE.portiere:O.spazio)) return false; }      // portiere uscito addosso: non è libero
  return laneClear(m,gx,0,t,O.corridoio);
}
export function laneClear(a,bx,bz,team,rad=0.6){
  const dx=bx-a.x, dz=bz-a.z, L2=dx*dx+dz*dz||1;
  for(const o of other(team).players){
    if(o.excluded||o.isGK) continue;
    let u=((o.x-a.x)*dx+(o.z-a.z)*dz)/L2; if(u<0.05||u>0.95) continue;
    const px=a.x+u*dx, pz=a.z+u*dz; if(Math.hypot(o.x-px,o.z-pz)<rad) return false;
  }
  return true;
}
export function openness(m){ let best=99; for(const o of other(m.team).players){ if(o.excluded) continue; best=Math.min(best,dist(o,m)); } return best; }
// v0.66: chi entra (taglio) è pronto a ricevere quando è vicino alla porta (ENTRATA.vicino) e il difensore più vicino gli è alle
// spalle di almeno ENTRATA.vantaggio metri o ad almeno ENTRATA.libero metri; prima la palla gli arrivava appena partito
export function entrataPronta(m){
  if(!m.cut||m.isGK) return false;
  const linea=(goalX(m.team)-ball.x)*m.team.dir,md=(goalX(m.team)-m.x)*m.team.dir;
  if(Math.abs(m.z)<3.58&&md<2&&md<linea-0.05)return false;
  const gx=goalX(m.team), dg=Math.hypot(gx-m.x,m.z); if(dg>ENTRATA.vicino) return false;
  let d=null, dd=99; for(const o of other(m.team).players){ if(o.excluded||o.isGK) continue; const k=dist(o,m); if(k<dd){ dd=k; d=o; } }
  return !d||dd>ENTRATA.libero||Math.hypot(gx-d.x,d.z)>dg+ENTRATA.vantaggio;
}
// Corridoio al tempo di arrivo: una diagonale lunga dà al difensore il tempo di entrarci.
// Il rischio guida le scelte; intercetti e traiettoria restano quelli della fisica di gioco.
// v1.19 (consegna, punto 09): il tempo di volo è quello del passaggio che partirebbe davvero (tempoVoloPassaggio: teso 11-15,5 m/s,
// morbido 6,5-9 m/s, morbido alla boa marcata). Prima una sola velocità, 8,5 + 3,5 × Passaggio (circa 10,9 m/s), contro i 14,6 m/s
// veri dei tesi e gli 8,3 dei morbidi (mediane su 654 passaggi in 3 partite, strumenti/sonda-rischio-passaggi.mjs).
export function passLaneRisk(p,m){
  const dx=m.x-p.x,dz=m.z-p.z,L2=dx*dx+dz*dz,L=Math.sqrt(L2);
  if(L<0.1) return 1;
  const speed=p.st?L/tempoVoloPassaggio(p,m):8.5+3.5*0.7; let risk=0;
  for(const o of other(p.team).players){
    if(o.excluded||game.time<o.stunUntil) continue;
    const u=((o.x-p.x)*dx+(o.z-p.z)*dz)/L2;
    if(u<0.06||u>0.96) continue;
    const time=u*L/speed,anticipa=Math.min(time,0.35)*0.65;
    const ox=o.x+(o.vx||0)*anticipa,oz=o.z+(o.vz||0)*anticipa;
    const clearance=Math.hypot(ox-p.x-u*dx,oz-p.z-u*dz);
    const reach=0.52+Math.min(0.55,time*1.4);
    risk=Math.max(risk,clamp((reach-clearance)/reach,0,1));
  }
  return risk;
}
// che tipo di tiro parte in questa situazione
// 0-1: quanto il giocatore riesce ad alzarsi e a restare stabile sulle gambe (Forza, Resistenza, stanchezza)
export const elevazione = p => ((pesata(p.s.frz)-40)/59*0.5+(pesata(p.s.res)-40)/59*0.5)*(0.55+0.45*p.stamina);
export function shotKind(p){
  if(game.penalty===p) return 'shot';
  // Centroboa spalle alla porta: la beduina esce dal lato del braccio, la
  // sciarpa attraversa il corpo. Decide lo spazio reale, non i tiri precedenti.
  if(Math.hypot(goalX(p.team)-p.x,p.z)<4.5){
    const def=centroAttacco(p.team)===p?difensoreCentro(p):other(p.team).players.filter(q=>!q.excluded&&!q.isGK).sort((a,b)=>dist(a,p)-dist(b,p))[0];
    const lettura=leggiCentro(p,def,p),dx=goalX(p.team)-p.x,dz=-p.z;
    const fronte=(p.fx*dx+p.fz*dz)/(Math.hypot(dx,dz)||1);
    if((lettura.spalle||lettura.addosso)&&fronte<-.2){
      const mano=p.mano==='S'?-1:1,f=Math.hypot(p.fx,p.fz)||1,nx=-p.fz/f*mano,nz=p.fx/f*mano;
      const portaDalBraccio=(dx*nx+dz*nz)/(Math.hypot(dx,dz)||1);
      // Il marcatore assegnato tiene la boa di schiena. Anche chi raddoppia
      // può chiudere un fianco: su ciascun lato conta il corpo più vicino alla
      // linea della mano, senza sommare due marcatori nello stesso varco.
      let esterno=0,interno=0;
      for(const q of other(p.team).players){
        if(q.isGK||q.excluded||q.uscendo)continue;
        const x=q.x-p.x,z=q.z-p.z,r=Math.hypot(x,z);
        if(r>=1.65||r<.001)continue;
        const copertura=(x*nx+z*nz)/r*(1-r/1.65);
        esterno=Math.max(esterno,copertura);interno=Math.max(interno,-copertura);
      }
      return portaDalBraccio+interno>=esterno?'beduina':'sciarpa';
    }
  }
  // colonnello e schizzo: solo in controfuga, con il tasto a comparsa (controfuga.js)
  return 'shot';
}
// v0.64 (taratura): in parità il vantaggio di dare la palla al centroboa cresce con i secondi d'azione (CENTRO_ATTESA)
function attesaCentro(t,sup){ if(sup) return 1; const az=azioneAperta(); if(!az||az.t!==t||az.tipo!=='parita') return 1;
  return clamp((game.time-az.t0-CENTRO_ATTESA.da)/(CENTRO_ATTESA.a-CENTRO_ATTESA.da),0,1); }
const spazioMovimento = m => {
  let spazio=99;
  for(const d of other(m.team).players)if(!d.isGK&&!d.excluded&&!d.uscendo)spazio=Math.min(spazio,dist(d,m));
  return spazio;
};
const spazioDavantiBoa = m => {
  const dx=goalX(m.team)-m.x,dz=-m.z,L=Math.hypot(dx,dz)||1;let spazio=99;
  for(const d of other(m.team).players){
    if(d.isGK||d.excluded||d.uscendo||((d.x-m.x)*dx+(d.z-m.z)*dz)/L<-S.dietroNonCopre)continue;
    spazio=Math.min(spazio,dist(d,m));
  }
  return spazio;
};
// Una boa davvero liberata non deve aspettare il bonus temporale della costruzione.
// Il marcatore e la linea di servizio sono due letture diverse: gli aiuti e il
// portiere restano nel rischio della traiettoria, anche se il proprio uomo è battuto.
export function occasioneBoa(p,m=centroAttacco(p.team),presaDiPosizione=false){
  if(game.state!=='play'||game.possTeam!==p.team||ball.state!=='held'||ball.holder!==p||manUp(p.team)||
    p.isGK||!m||m===p||m.isGK||m.excluded||m.uscendo||m!==centroAttacco(p.team)&&m!==dentroDoppio(p.team)||dist(p,m)>S.passaggio||uscitaInCorso(m))return false;
  const gx=goalX(p.team),dg=Math.hypot(gx-m.x,m.z),prof=(gx-m.x)*p.team.dir,linea=(gx-p.x)*p.team.dir;
  if(dg>S.porta||prof<0||Math.abs(m.z)<S.areaLaterale&&prof<2&&prof<linea-S.lineaPalla||m.cut&&!entrataPronta(m))return false;
  const def=difensoreCentro(m),lettura=leggiCentro(m,def,p);
  if(!lettura.ricevibile||!laneClear(p,m.x,m.z,p.team,S.corridoio)||passLaneRisk(p,m)>S.rischio)return false;
  const gk=other(p.team).players[0];
  if(gk&&!gk.excluded&&!gk.uscendo){
    const dx=m.x-gk.x,dz=m.z-gk.z,verso=dx*(gk.vx||0)+dz*(gk.vz||0),tempo=Math.max(S.voloMinimo,tempoVoloPassaggio(p,m));      // v1.19: volo vero (morbido alla boa marcata)
    const portata=PRESA.portiere+S.portiereMargine+(verso>0?Math.min(S.portiereAnticipo,Math.hypot(gk.vx||0,gk.vz||0)*tempo):0);
    if(Math.hypot(dx,dz)<portata)return false;
  }
  if(spazioMovimento(m)>S.spazio)return true;
  // La linea di servizio è stata controllata sopra. Se il marcatore è dietro
  // o sul fianco opposto alla ricezione, la boa può proteggere la presa.
  const spallaProtetta=lettura.spalle&&lettura.apertura>.75||lettura.tipo==='lato'&&lettura.apertura>.85;
  if(presaDiPosizione&&spallaProtetta&&
    !other(p.team).players.some(d=>d!==def&&!d.isGK&&!d.excluded&&!d.uscendo&&dist(d,m)<1.45))return true;
  const fronte=((m.fx||0)*(gx-m.x)-(m.fz||0)*m.z)/(dg*(Math.hypot(m.fx||0,m.fz||0)||1));
  const vantaggio=def?(m.x-def.x)*p.team.dir:99;
  if(fronte<S.fronte||vantaggio<ENTRATA.vantaggio)return false;
  return !other(p.team).players.some(d=>d!==def&&!d.isGK&&!d.excluded&&!d.uscendo&&dist(d,m)<S.spazio);
}
export function bestPassTarget(p,variabile=true,{assistita=false,escludi=null}={}){
  let best=null,bs=-1e9; const sup=manUp(p.team),schema=schemaSquadra(p.team),gx=goalX(p.team),press=openness(p);
  const c=!sup&&!assistita&&(!p.team.human||game.autoplay)?p.team.chiamataAttacco:null;
  const preparaP=c?.tipo==='P'&&c.possT===game.possT&&c.periodo===game.period&&game.time<=c.preparaFino;
  const blocco=!sup&&!assistita&&(!p.team.human||game.autoplay)?p.team.blocco:null;
  // v1.61: contro la M, a fine azione, la palla non torna al 3 (zona-emme.js treNonTira)
  const senzaTre=!sup&&!assistita&&(!p.team.human||game.autoplay)&&other(p.team).defPlay===3&&!p.team.contro&&game.shot<ZONA_EMME.scarico&&game.clock>game.shot?uomoAlTre(p.team):null;
  for(const m of p.team.players){
    if(m===p||m===escludi||m===senzaTre||m.excluded||m.uscendo||(m.isGK&&!setteControSei(p.team))) continue;
    if(!assistita&&aperturaNonPronta(p,m)) continue;      // v1.74: chi apre al centro nuota senza palla finché non è davanti alla porta o staccato
    if(sostitutoLontano(m)) continue;      // v0.82: il sostituto appena entrato da metà campo riceve quando arriva in attacco
    const d=dist(p,m); if(d<1.2) continue;
    const dg=Math.hypot(gx-m.x,m.z),risk=passLaneRisk(p,m),linea=laneClear(p,m.x,m.z,p.team,0.55);
    if(!assistita&&(!p.team.human||game.autoplay)&&(!linea||risk>=RITMO_ATTACCO.rischioPassaggio))continue;
    const interno=(!sup&&(centroAttacco(p.team)===m||dentroDoppio(p.team)===m))||(sup&&paloUomo(m));
    const cercaSpalla=interno&&!sup&&!assistita&&!p.isGK&&(!p.team.human||game.autoplay)&&dg<4.5;
    const boaChiara=!sup&&interno&&occasioneBoa(p,m,cercaSpalla);
    // Durante il giro il centro ai due metri si serve per un vantaggio reale.
    // Una semplice sponda marcata lascia il pallone sul perimetro.
    if(cercaSpalla&&!boaChiara&&!giroCompiuto(p.team))continue;
    // Il portiere può intercettare (controllato sopra); la sua distanza dalla
    // propria porta non equivale però a una marcatura dell'uomo sul centro.
    const aperto=boaChiara?spazioDavantiBoa(m):openness(m);
    // v0.66: a chi sta entrando la palla va solo quando è pronto (vicino alla porta e davanti al suo difensore)
    const taglio=!!m.cut&&entrataPronta(m);
    // v0.91: il compagno libero davanti alla porta (OCCASIONE_PALESE) è la prima scelta, anche se non è vicino nella circolazione
    const palese=linea&&risk<OCCASIONE_PALESE.rischio&&liberoDavanti(m);
    // Non disfare il blocco per un semplice appoggio a chi lo sta ancora
    // preparando. Un'occasione già aperta prevale comunque sullo schema.
    if(preparaP&&(m===c.p||m===c.m)&&!palese&&!boaChiara)continue;
    if(blocco?.possT===game.possT&&game.time<=blocco.fino&&m===blocco.chi&&!palese&&!boaChiara)continue;
    const stacca=!assistita&&!sup?faseSmarcamento(m):0;if(stacca===1&&!palese)continue;      // v1.83: mentre finge di entrare non si serve
    if(uscitaInCorso(m)&&!palese)continue;      // v1.28: il centroboa che si allarga nell'uscita del centro è un'esca
    if(m.cut&&!palese&&(!taglio||!linea||risk>0.25)) continue;
    if(interno){
      const def=!sup?difensoreCentro(m):other(p.team).players.filter(q=>!q.excluded&&!q.isGK).sort((a,b)=>dist(a,m)-dist(b,m))[0];
      if(!leggiCentro(m,def,p).ricevibile||!linea||risk>0.3) continue;
    }
    const vicino=sup?viciniUomo(p.team,p.i,m.i):viciniPerimetro(postoAttacco(p),postoAttacco(m),false),perimetro=!interno&&!p.isGK&&!(sup?paloUomo(p):centroAttacco(p.team)===p);
    if(perimetro&&!vicino&&!taglio&&!palese){
      const gk=other(p.team).players[0];
      const fuoriPosto=Math.abs(gk.z-postoPortiere(gk.team,m.x,m.z));
      const guadagno=aperto>2&&(aperto>Math.min(press,3)+0.8||fuoriPosto>0.65||dg<Math.hypot(gx-p.x,p.z)-1.8);
      // Uno skip coperto non diventa conveniente per un bonus di posizione o un numero casuale.
      if(!linea||risk>0.18||!guadagno) continue;
    }
    let s=Math.min(aperto,3)*1.2-dg*0.14-d*0.07-risk*6+(linea?0.8:-2.8)+(palese?4:0);
    if(vicino) s+=schema.passaggi==='vicini'?2.4:schema.passaggi==='equilibrati'?1.7:1.25;
    if(interno) s+=(1.6+(schema.id==='boa'&&!sup?0.8:0))*(boaChiara||assistita&&!p.isGK?1:attesaCentro(p.team,sup));
    // v0.81: l'ingresso classico al centroboa marcato dietro o al fianco (CENTRO_ATTESA.ingresso)
    if(interno&&!sup&&!boaChiara){ const l=leggiCentro(m,difensoreCentro(m),p); if(l.ricevibile&&(l.tipo==='dietro'||l.tipo==='lato')) s+=CENTRO_ATTESA.ingresso*attesaCentro(p.team,sup); }
    if(stacca===2) s+=SMARCAMENTO.premio;
    if(taglio) s+=4.5;      // l'entrata riuscita è l'occasione migliore: la palla va lì
    // uomo in più: la fase in corso dello schema chiamato indica a chi dare la palla
    if(sup&&faseUomo(p.team)?.palla===m.i) s+=1.8;
    if(sup) s+=premioUomo(p,m);      // v1.77: conta il tiro che trova chi riceve
    // Una ricezione che libera un tiro ravvicinato prevale sul semplice appoggio laterale.
    const occasione=aperto>2.1&&dg<8.5&&Math.abs(gx-m.x)/Math.max(0.1,dg)>0.5&&
      (dg<Math.hypot(gx-p.x,p.z)-1||sup&&Math.sign(m.z)!==Math.sign(p.z));
    if(occasione&&linea&&risk<0.18) s+=2.6;
    // Un ritorno può essere la risposta corretta alla difesa: si limita solo il ping-pong senza progresso.
    if(!sup&&!assistita&&(!p.team.human||game.autoplay)) s-=penalitaRitorno(p,m,{interno,palese,taglio,occasione:occasione&&linea&&risk<0.18,press,spazio:aperto});
    if(!sup&&!assistita&&(!p.team.human||game.autoplay)&&!p.isGK) s-=costoScopo(p,m,{interno,palese,taglio,aperto,dg,press});
    if(!sup&&!assistita&&(!p.team.human||game.autoplay)&&!interno&&!taglio) s+=premioGiro(p,m)+latoAperto(p,m);      // v1.41 (GIRO_PALLA): la palla gira
    if(variabile) s+=(rnd()-0.5)*clamp((99-pesata(p.s.vis))/59,0,1)*0.8;
    if(s>bs){ bs=s; best=m; }
  }
  return best;
}
// PASSAGGI CON UNO SCOPO (v1.20, PASSAGGI_SCOPO in taratura.js; Ale: «se la passano tra 1 e 2 o 4 e 5, senza provocare nessuna
// reazione sulla difesa»; «retro passaggi di metri»). Ad attacco schierato: l'ala che da dove si trova non può tirare né servire il
// centroboa (quando chi passa non può farlo lui e l'azione è pronta per la palla al centro) è un vicolo cieco (le resta solo ridarla
// indietro), anche quando chi passa è contrastato: il divieto di ridarla subito a chi
// l'ha passata (penalitaRitorno) spingeva il 4 verso il 5 e il 2 verso l'1, unici vicini rimasti; chi è oltre il perimetro riceve solo se
// non c'è altro (tranne per chi esce da un contrasto). Non conta per il centroboa, l'uomo libero davanti, il taglio pronto e in transizione.
function alaVicolo(p,m,aperto,dg){
  const t=p.team, gx=goalX(t), PS=PASSAGGI_SCOPO, posto=numeroPosizione(postoAttacco(m));
  if(posto!==1&&posto!==5) return false;
  const tiro=aperto>PS.tiroSpazio&&Math.abs(gx-m.x)/Math.max(0.1,dg)>PS.tiroAngolo;
  const c=centroAttacco(t), dc=c&&difensoreCentro(c);
  const servizio=!!c&&c!==m&&c!==p&&!c.excluded&&attesaCentro(t,false)>=PS.boa&&leggiCentro(c,dc,m).ricevibile&&!leggiCentro(c,dc,p).ricevibile;
  return !tiro&&!servizio;
}
// IL LATO CHE LA BOA APRE (v1.73, manuale FIN, Mistrangelo: con il marcatore da una parte «gli esterni portano la palla» dall'altra):
// ad azione costruita il compagno da cui la boa si serve vale di più, se da chi ha la palla il marcatore la copre.
function latoAperto(p,m){
  const t=p.team,c=centroAttacco(t);
  if(p.isGK||m.isGK||!c||c===p||c===m||c.excluded||c.uscendo||c.cut||contropiede(t)||attesaCentro(t,false)<PASSAGGI_SCOPO.boa||Math.hypot(goalX(t)-c.x,c.z)>S.porta)return 0;
  const d=difensoreCentro(c),da=leggiCentro(c,d,m);
  return da.ricevibile&&laneClear(m,c.x,c.z,t,S.corridoio)?POSIZIONE_BOA.lato*clamp(da.apertura-leggiCentro(c,d,p).apertura,0,1):0;
}
function costoScopo(p,m,{interno,palese,taglio,aperto,dg,press}){
  const t=p.team, gx=goalX(t), PS=PASSAGGI_SCOPO;
  if(interno||palese||taglio||Math.abs(gx-p.x)>9||contropiede(t)) return 0;
  const contrastato=press<RITMO_ATTACCO.pressione&&p.pressatoUntil>game.time;
  let costo=alaVicolo(p,m,aperto,dg)?PS.vicolo:0;
  const fuori=Math.abs(gx-m.x)-PS.lontano;
  if(fuori>0&&!contrastato&&Math.abs(gx-m.x)>Math.abs(gx-p.x)) costo+=fuori*PS.indietro;
  return costo;
}
// v1.20: il passaggio scelto è un vicolo cieco (l'ala che da lì non tira né serve il centroboa)? Contro il pressing a uomo era spesso
// l'unica linea libera e la palla ci andava lo stesso (sonda, 2 partite: 56 dei 69 passaggi tra 1-2 e 4-5 dalla circolazione): chi ha
// la palla allora la tiene, si sposta e chiama il compagno (ia.js, SBLOCCO) o si prende il fallo, fino a SBLOCCO.forza s.
export function passaggioVicolo(p,m){
  const t=p.team, gx=goalX(t);
  if(!m||manUp(t)||p.isGK||m.isGK||(t.human&&!game.autoplay)||Math.abs(gx-p.x)>9||contropiede(t)||centroAttacco(t)===m||m.cut&&entrataPronta(m)) return false;
  if(laneClear(p,m.x,m.z,t,0.55)&&passLaneRisk(p,m)<OCCASIONE_PALESE.rischio&&liberoDavanti(m)) return false;
  return alaVicolo(p,m,openness(m),Math.hypot(gx-m.x,m.z));
}
const passanteVista=new Vector3(),riceventeVista=new Vector3();
// La stessa mira sul telefono copre angoli diversi in acqua nelle viste da
// fondo e di lato. Misura in metri quanto il raggio passa vicino alla boa.
function distanzaDallaMira(p,m,dx,dz,camera){
  if(camera){
    const e=camera.matrixWorld.elements;
    // Tangente alla retta sullo schermo: destra e basso negli assi della camera.
    // Togliendo la componente verticale lungo la linea di vista otteniamo la
    // stessa retta sul piano y=0,2 m usato per proiettare i destinatari.
    const verticale=e[1]*dx-e[5]*dz;
    const k=verticale/(.2-e[13]);
    const tx=e[0]*dx-e[4]*dz-k*(p.x-e[12]);
    dz=e[2]*dx-e[6]*dz-k*(p.z-e[14]); dx=tx;
  }
  return Math.abs((m.x-p.x)*dz-(m.z-p.z)*dx)/Math.hypot(dx,dz);
}
const passabileUmano=(a,m,taglio)=>!m.excluded&&!m.uscendo&&(!taglio||entrataPronta(m))&&
  laneClear(a,m.x,m.z,a.team,.55)&&passLaneRisk(a,m)<.25&&openness(m)>1.1;
// v1.65: il compagno che lo schema in corso ha appena liberato (anello oro sull'acqua e «passa ora» nella scheda dello schema)
// v1.83: con il doppio centroboa è quello dei due che si può servire adesso, altrimenti l'esterno che la M ha lasciato libero vicino alla porta
export const liberatoDalloSchema=p=>{
  const s=p&&(staccoServibile(p)||scivoloServibile(p));if(s)return s;      // v1.84: il centroboa che si è staccato sul dorso; v2.13: chi si è alzato dallo scivolamento di fianco
  const a=p?.team.entrataAzione;if(!p||!a?.mosse&&!p.team.doppio)return null;
  return a?.mosse&&destinatarioEntrata(p,passabileUmano)||((a?.doppio||dentroDoppio(p.team))&&servibileDoppio(p))||null;
};
function servibileDoppio(p){
  const t=p.team,due=[dentroDoppio(t),centroAttacco(t)].filter(q=>q&&q!==p&&occasioneBoa(p,q,true)).sort((a,b)=>spazioDavantiBoa(b)-spazioDavantiBoa(a))[0];
  return due||t.players.filter(q=>q!==p&&[4,5].includes(postoAttacco(q))&&Math.hypot(goalX(t)-q.x,q.z)<LETTURA_DIFESA.doppio.tiro&&passabileUmano(p,q,false)&&
    openness(q)>LETTURA_DIFESA.doppio.libero&&laneClear(q,goalX(t),0,t,.5)).sort((a,b)=>openness(b)-openness(a))[0]||null;
}
export function humanPassTarget(p,ix,iz,{camera=null}={}){
  const il=Math.hypot(ix,iz);
  if(il<0.3)return passaggioChiamato(p,passabileUmano)||destinatarioEntrata(p,passabileUmano)||staccoServibile(p)||scivoloServibile(p)||p.team.doppio&&liberatoDalloSchema(p)||bestPassTarget(p,false,{assistita:true});
  const gx=goalX(p.team), versoPorta=((gx-p.x)*ix+(-p.z)*iz)/((Math.hypot(gx-p.x,p.z)||1)*il), inAttacco=Math.abs(gx-p.x)<RETROPASSAGGIO.metà;
  let miraX=ix/il,miraZ=iz/il;
  if(camera){
    // input.js ruota la levetta sul piano dell'acqua per il nuoto. Qui si
    // ricostruisce il comando sullo schermo: è lì che il giocatore punta il
    // compagno, con profondità e prospettiva compresse dalla camera reale.
    direzioneSulloSchermo(camera,ix,iz,passanteVista);
    miraX=passanteVista.x/il;miraZ=passanteVista.z/il;
    passanteVista.set(p.x,.2,p.z).project(camera);
  }
  let best=null, bs=-1e9, portiere=null, angoloPortiere=9, angoloBest=0, distanzaBest=0;
  const vicini=[],sup=manUp(p.team),centro=sup?null:centroAttacco(p.team);
  for(const m of p.team.players){
    if(m===p||m.excluded||m.uscendo) continue;
    const dx=m.x-p.x, dz=m.z-p.z, d=Math.hypot(dx,dz)||1;
    let c=(dx*ix+dz*iz)/(d*il);
    if(camera){
      riceventeVista.set(m.x,.2,m.z).project(camera);
      const sx=(riceventeVista.x-passanteVista.x)*camera.aspect,sz=passanteVista.y-riceventeVista.y,sl=Math.hypot(sx,sz);
      if(sl<1e-6)continue;
      c=(sx*miraX+sz*miraZ)/sl;
    }
    if(c<0.35) continue;
    // v2.33 (Ale: «che si possa fare un retro passaggio al portiere»): si sceglie puntandolo, come un compagno (RETROPASSAGGIO)
    if(m.isGK&&!setteControSei(p.team)){ angoloPortiere=Math.acos(clamp(c,-1,1)); if(angoloPortiere<RETROPASSAGGIO.cono*Math.PI/180&&d<=RETROPASSAGGIO.lungo) portiere=m; continue; }
    const boa=centro===m||(sup&&paloUomo(m));
    // v0.79 (Ale: «troppi passaggi sbagliati»): conta la direzione della levetta (MIRA_PASSAGGIO). Prima un compagno più vicino o
    // più libero spostato di 25-30°, o il centroboa entro 60° verso la porta, vinceva su quello puntato
    const s=c*MIRA_PASSAGGIO.direzione - d*MIRA_PASSAGGIO.distanza + (MIRA_PASSAGGIO.libero&&laneClear(p,m.x,m.z,p.team)?MIRA_PASSAGGIO.libero:0) + (boa&&versoPorta>0.55&&c>MIRA_PASSAGGIO.boaCono?MIRA_PASSAGGIO.boa:0);
    if(s>bs){ bs=s; best=m; angoloBest=Math.acos(clamp(c,-1,1)); distanzaBest=d; }
    vicini.push({m,d,angolo:Math.acos(clamp(c,-1,1)),centro:centro===m});
  }
  // Due compagni quasi in fila non si distinguono con il solo coseno: una
  // piccola imprecisione della levetta spediva la palla oltre la boa fino
  // all'ala opposta. Nel solo cono ambiguo si serve il compagno più vicino.
  // Non è una precedenza alla boa: vale per ogni atleta e non sostituisce
  // un puntamento chiaramente distinto, neppure per evitare un intercetto.
  if(portiere&&!inAttacco&&best&&angoloPortiere<angoloBest-RETROPASSAGGIO.scarto*Math.PI/180) return portiere;
  if(best){
    // v1.19 (consegna, punto 09): per il centroboa in parità il cono è più largo (conoBoa, scartoBoa). Con 10° la boa puntata con
    // ±10° di errore riceveva il 77% delle volte e un compagno in fila dietro di lui la rubava nel 33% (strumenti/sonda-mira-boa.mjs,
    // 2 partite); allargare il cono a tutti peggiorava la mira esatta sugli altri, e oltre 11° per la boa la prova mira-passaggi (mira
    // esatta almeno 90%) scendeva a 90-87%: dall'ala la boa sta quasi sulla linea dell'ala opposta. Con 11°/9° e la mira precisa
    // protetta: boa servita l'85%, rubata il 21%, mira esatta sugli altri 88% come prima.
    // Chi punta con precisione il compagno dietro la boa (entro precisoBoa) lo serve: cono e scarto della boa crescono da quelli di
    // tutti ai suoi solo quando la mira si allontana dal compagno puntato (prova mira-passaggi: mira esatta almeno 90%).
    const M=MIRA_PASSAGGIO, k=M.precisoBoa>0?clamp(angoloBest/M.precisoBoa,0,1):1;
    const conoBoa=M.conoVicino+(M.conoBoa-M.conoVicino)*k, scartoBoa=M.scartoVicino+(M.scartoBoa-M.scartoVicino)*k;
    const ambigui=vicini.filter(q=>{
      if(distanzaBest-q.d<M.metriVicino) return false;
      if(q.angolo<=(q.centro?conoBoa:M.conoVicino)&&q.angolo<=angoloBest+(q.centro?scartoBoa:M.scartoVicino)&&q.d<=distanzaBest/M.rapportoVicino) return true;
      // Anche se il compagno dietro è soltanto due metri oltre la boa, si
      // può mirare allo spazio dove la boa raccoglie la palla. Un puntamento
      // preciso sul compagno lontano resta una scelta esplicita di cambiare lato.
      return q.centro&&q.angolo<=angoloBest+scartoBoa&&
        Math.hypot(gx-q.m.x,q.m.z)<6&&distanzaDallaMira(p,q.m,miraX,miraZ,camera)<=M.presaBoa&&
        distanzaDallaMira(p,best,miraX,miraZ,camera)>M.spalla;
    });
    if(ambigui.length){ ambigui.sort((a,b)=>a.d-b.d||a.angolo-b.angolo); best=ambigui[0].m; }
  }
  return best||portiere||bestPassTarget(p,false);
}
// errore dei passaggi (v0.57, Ale: «l'errore può capitare ma deve essere verosimile»): ERRORE_PASSAGGIO in taratura.js
export const PASSAGGIO_ALTEZZA=0.95, BOA_DAVANTI=0.55;
export { PASSAGGI };
// v0.79: peso della direzione della levetta, della distanza e della linea libera nella scelta del compagno (humanPassTarget)
// Misura su 379 scene vere d'attacco schierato, mira con ±10° di errore: prima (c×4, distanza 0,07, linea libera 0,5, centroboa
// +1,2 entro 60° verso la porta) il compagno puntato riceveva nel 54% dei casi e il 31% dei passaggi finiva al centroboa senza
// volerlo; contando solo la direzione 79% e 6% (quando due compagni sono quasi in fila decide il più allineato). La precedenza
// al centroboa della v0.55 è superata: il centro si serve puntandolo.
export const MIRA_PASSAGGIO={ direzione:10, distanza:0.01, libero:0, boa:0, boaCono:1,
  conoVicino:10*Math.PI/180, scartoVicino:8*Math.PI/180, rapportoVicino:1.5, metriVicino:2, conoBoa:11*Math.PI/180, scartoBoa:9*Math.PI/180,
  precisoBoa:4*Math.PI/180, presaBoa:.7, spalla:.32 };
// v0.79 (Ale): che passaggio fare, morbido sull'acqua o alto e teso (PASSAGGI in taratura.js). d = lunghezza del passaggio
export function tipoPassaggio(p,m,d){
  if(manUp(p.team)) return 'teso';                                          // uomo in più
  if(Math.min(game.shot,game.clock)<=PASSAGGI.ultimi) return 'teso';          // vale anche prima della fine del periodo
  if(d>PASSAGGI.lungo) return 'teso';                                        // cambio di zona
  if(Math.abs(p.z-m.z)>PASSAGGI.lato&&Math.sign(p.z||1)!==Math.sign(m.z||1)) return 'teso';      // cambio di lato
  if(Math.abs(goalX(p.team)-p.x)>PASSAGGI.transizione) return 'teso';        // transizione: palla veloce in avanti
  if(!laneClear(p,m.x,m.z,p.team,PASSAGGI.corridoio)) return 'teso';         // un avversario vicino alla linea
  // compagno libero in posizione di tiro: alla mano, per tirare subito (anche il centroboa che si è liberato, v0.55)
  if(Math.hypot(goalX(p.team)-m.x,m.z)<PASSAGGI.tiro&&!other(p.team).players.some(o=>!o.excluded&&!o.isGK&&dist(o,m)<PASSAGGI.libero)) return 'teso';
  return 'morbido';
}
export function tempoVoloPassaggio(p,m){
  const d=dist(p,m);
  const boa=!manUp(p.team)&&centroAttacco(p.team)===m&&Math.hypot(goalX(m.team)-m.x,m.z)<6;
  const morbido=tipoPassaggio(p,m,d)==='morbido'||boa&&leggiCentro(m,difensoreCentro(m),p).tipo!=='libero';
  return Math.max(boa&&morbido?0.3:0.25,d/(morbido?PASSAGGI.morbido[0]+PASSAGGI.morbido[1]*p.st.pas:11+4.5*p.st.pas));
}
export function doPass(p,m){
  if(!m) return;
  // v0.55 (Ale: «ad alti livelli il palleggio è alto, teso e veloce»): 11-15,5 m/s (prima 8,5-12) e arrivo alla mano alzata
  // di chi riceve (PASSAGGIO_ALTEZZA, prima 0,45 m: la palla scendeva verso l'acqua)
  // v0.79 (Ale): due modi di passare, morbido sull'acqua vicino al compagno o alto e teso alla mano (tipoPassaggio, PASSAGGI)
  const rovesciato=!!p.act?.rovesciato, stacco=staccoDi(m)||scivoloDi(m);      // v1.84: rovesciato, più lento e meno preciso; al centroboa sul dorso alla mano, per il tiro al volo; v2.13: anche a chi scivola di fianco
  const tipo=stacco?'teso':tipoPassaggio(p,m,dist(p,m)), morbido=tipo==='morbido';
  const acqua=stacco||rovesciato?null:sceltaInAcqua(p,m);      // v1.82 (Ale): in acqua nell'impostazione tranquilla e davanti a chi scappa in controfuga
  const spd=(acqua?acqua.v:morbido?PASSAGGI.morbido[0]+PASSAGGI.morbido[1]*p.st.pas:11+4.5*p.st.pas)*(rovesciato?ROVESCIATO.forza:1);
  let tx=m.x, tz=m.z; let t=dist(p,m)/spd;
  // v2.03: chi farà il giro con la palla (giro-ricezione.js) si alza al lancio e rallenta subito: la mira lo aspetta più indietro (GIRO_RICEZIONE.anticipo)
  const giro=tipo==='teso'&&!acqua&&!rovesciato&&!stacco?giroPossibile(p,m,t):0, conta=giro?GIRO_RICEZIONE.anticipo:0.8;
  tx+=m.vx*t*conta; tz+=m.vz*t*conta;
  if(morbido){ const ux=p.x-tx, uz=p.z-tz, l=Math.hypot(ux,uz)||1; tx+=ux/l*PASSAGGI.davanti; tz+=uz/l*PASSAGGI.davanti; }      // sull'acqua davanti a lui
  if(acqua){ const ux=p.x-acqua.x, uz=p.z-acqua.z, l=Math.hypot(ux,uz)||1; tx=acqua.x+ux/l*acqua.scivola; tz=acqua.z+uz/l*acqua.scivola; }      // cade prima e scivola fino a lui
  const d=Math.hypot(tx-p.x,tz-p.z); t=Math.max(0.25,d/spd);
  // v0.56 (taratura, palla persa 9% contro circa 20% delle partite vere): il passaggio fatto con un avversario addosso o da
  // distesi è meno preciso (ERRORE_PASSAGGIO); con la presa alla mano (fisica.js) quello che passa lontano finisce in acqua
  let press=99; for(const o of other(p.team).players){ if(!o.excluded) press=Math.min(press,dist(o,p)); }
  const err=(0.2+(1-p.stamina)*0.5)*(1.25-p.st.pas)*(0.3+d*0.05)*ERRORE_PASSAGGIO.base*
    (1+ERRORE_PASSAGGIO.pressione*clamp((1.6-press)/1.6,0,1))*(1+ERRORE_PASSAGGIO.disteso*(p.oriz||0))*(acqua?acqua.modo==='corsa'?ACQUA.corsa.errore:PASSAGGI.errore:morbido?PASSAGGI.errore:1)*(rovesciato?ROVESCIATO.errore:1);
  { const L=ERRORE_PASSAGGIO.limite, g=()=>clamp(gauss(),-L,L); tx+=g()*err; tz+=g()*err; }
  // PALLA AL CENTROBOA (v0.55, Ale: «al centroboa la palla va sempre data davanti e in acqua; poi lui la prende e si gira e tira
  // con una frustata oppure fa una beduina; se gli arriva in mano al volo è perché si è liberato del difensore»): con il marcatore
  // addosso il passaggio arriva basso, in acqua, BOA_DAVANTI m davanti a lui verso chi passa, e un po' più lento; in mano (alto,
  // al volo) solo se si è liberato. Se il difensore era in anticipo (tra palla e centroboa) e la palla passa, resta dietro di lui:
  // vantaggio da sfruttare: la ricezione da sola non assegna rigori o espulsioni.
  let ty=acqua?0.06:morbido?PASSAGGI.altezza:PASSAGGIO_ALTEZZA, anticipo=null, tipoFinale=acqua?'acqua':tipo, inAcqua=acqua;
  if(!stacco&&!manUp(p.team)&&centroAttacco(p.team)===m&&!m.isGK&&Math.hypot(goalX(m.team)-m.x,m.z)<6){
    const def=difensoreCentro(m), lett=leggiCentro(m,def,p);
    if(lett.tipo!=='libero'){      // libero = difensore a più di 1,8 m (leggiCentro): si è liberato
      const ux=p.x-m.x, uz=p.z-m.z, l=Math.hypot(ux,uz)||1; tx=m.x+ux/l*ACQUA.boa.scivola; tz=m.z+uz/l*ACQUA.boa.scivola; ty=0.06; inAcqua={modo:'boa',x:m.x,z:m.z};      // v1.82: la prende dall'acqua, non in volo
      // v0.79 (Ale: al centroboa si passa morbido sull'acqua): velocità del passaggio morbido
      t=Math.max(0.3,Math.hypot(tx-p.x,tz-p.z)/(PASSAGGI.morbido[0]+PASSAGGI.morbido[1]*p.st.pas)); tipoFinale='morbido';
    }
    if(lett.tipo==='anticipo'&&def) anticipo=def;
  }
  registraPassaggioEntrata(p,m);
  registraCircolazione(p,m,openness(p));
  launch(p,tx,ty,tz,t,'pass'); ball.tipoPassaggio=tipoFinale; ball.anticipoBattuto=anticipo; ball.target=m; ball.tx=inAcqua?.x??tx; ball.tz=inAcqua?.z??tz; ball.sullAcqua=inAcqua&&{modo:inAcqua.modo,volo:t,toccata:false}; ball.dopoFinta=p.fakeUntil>game.time||game.time<(p.fintaFino||0); ball.firma=firma(p,'pass'); if(ball.firma) p.ultimaFintaT=-9;
  game.passaggi=(game.passaggi||0)+1; if(Math.abs(p.z-m.z)>5&&Math.sign(p.z||1)!==Math.sign(m.z||1)) game.cambiLato=(game.cambiLato||0)+1;
  m.daChi=p; ball.cambioLato=Math.abs(p.z-m.z)>5&&Math.sign(p.z||1)!==Math.sign(m.z||1);      // passaggio da un lato all'altro: chi riceve può tirare al volo
  avviaGiro(m,giro,t);      // v2.03: chi nuota e la riceve da dietro si gira a prenderla
  if(p.team===teams[0]){ setCtrl(m);
    // v0.55: suggerimento per il tiro al volo quando il compagno riceve vicino alla porta
    if(p.team.human&&!m.isGK&&!inAcqua&&Math.hypot(goalX(m.team)-m.x,m.z)<8) annuncia('avviso','Tocca TIRO: al volo',{durata:0.9}); }
  // Le entrate sono coordinate da aggiornaSchemi: nessun taglio casuale in conflitto con l'editor.
}
// Situazione di chi sta per tirare (usata dal tiro e dalle scelte del computer):
// marcato 0-1 = difensore vicino, tra lui e la porta, con il braccio alto; liberato = palla appena ricevuta su passaggio e
// nessuno entro 1,8 m; dopoCambio = palla arrivata da un passaggio che ha cambiato lato, meno di un secondo e mezzo fa;
// daFermo = palla tenuta a lungo (difesa e portiere hanno avuto il tempo di piazzarsi)
export function situazioneTiro(p){
  const t=p.team, gx=goalX(t), dP=Math.hypot(gx-p.x,p.z)||1; let marcato=0, vicino=99;
  for(const o of other(t).players){
    if(o.excluded||o.isGK||game.time<o.stunUntil) continue;
    const dd=dist(o,p); vicino=Math.min(vicino,dd); if(dd>2) continue;
    const cs=((o.x-p.x)*(gx-p.x)+(o.z-p.z)*(-p.z))/((dd||1)*dP);
    if(cs>0.4) marcato=Math.max(marcato,clamp((2-dd)/1.1,0,1)*clamp((cs-0.4)/0.4,0,1));
  }
  const da=game.time-(p.ricevutoT||0)-(p.act?p.act.t/(p.act.passo||1):0);      // tempo tra la ricezione e l'inizio del gesto
  return { marcato, vicino, liberato:!!p.ricevutoPassaggio&&da<1.5&&vicino>1.8, dopoCambio:!!p.ricevutoCambio&&da<1.5, daFermo:da>2.5 };
}
// errore di mira secondo la Precisione (numeri MIRA in taratura.js; controllo in npm run statistiche: dallo stesso punto Precisione 90
// mette nello specchio circa il doppio dei tiri di Precisione 60)
const mira = pre => pre>=90 ? MIRA.base-(pre-90)/9*MIRA.sopra : MIRA.base+Math.pow((90-pre)/30,MIRA.curva)*MIRA.scala;
// o = variante: polso (tiro di solo polso, poco caricato), dopoFinta, torsione (finta di busto sul primo palo e chiusura in diagonale), volo
export function doShoot(p,power,lob,aimZ,o){
  if(game.penalty!==p&&(tiroLiberoVietato(p)||p.pressatoUntil>game.time)){
    p.act=null;p.charging=false;p.chargeT=0;return false;
  }
  // misura (v0.59, solo con window.__logTiri nelle sonde): perché e dopo quanto tempo d'azione tira il computer
  if(typeof window!=='undefined'&&window.__logTiri){ const az=azioneAperta(); window.__logTiri.push({m:p.motivoTiro||(p.team.human?'giocatore':'altro'),t:az?game.time-az.t0:-1,tipo:az?.tipo||'-',d:Math.hypot(goalX(p.team)-p.x,p.z),g:p.act?p.act.kind:'shot',boa:p===centroAttacco(p.team)}); }      // v0.79: anche il gesto (g) e se tira il centro (boa)
  p.motivoTiro=null;
  o=o||{};
  const tipoAzione=tipoDiTiro(p,ball);
  const t=p.team, gx=goalX(t), gk=other(t).players[0];
  // TAP-IN (v1.34, RESPINTA): vicinissimo alla porta, sulla respinta ripresa o al volo, la palla si tocca subito verso la porta,
  // lontano dal portiere: senza quadrella né rimbalzo e senza forza (metà della velocità massima, 10-12 m/s invece di 17-25)
  o.tapIn=!lob&&!o.mira&&game.penalty!==p&&Math.hypot(gx-p.x,p.z)<RESPINTA.tapIn&&!diSchiena(p.act?.kind)&&(!!o.tapIn||!!o.volo||game.time-(p.daRespinta??-9)<RESPINTA.finestra);
  if(o.tapIn) power=0;
  // La quadrella resta dentro l'ingombro utile della porta prima dell'errore
  // personale; la direzione manuale conserva la stessa scala e priorità.
  // Su rigore la potenza non impone sempre la stessa quadrella alta: restano
  // disponibili bersagli bassi e alti, con la medesima velocità e precisione.
  const forte=game.penalty!==p&&!lob&&power>=T.forteDa&&!o.speciale&&!o.polso&&!o.torsione&&!o.tapIn&&!o.girata;
  // o.mira (v1.18, rigore arcade): punto già deciso sulla linea di porta, errore compreso (l'anello del mirino, rigore-arcade.js)
  const aggira=!!p.act?.aggira&&!lob&&!o.mira&&!o.tapIn&&!o.volo;      // v2.27: attorno al braccio del difensore, con il rimbalzo
  let az = o.mira ? o.mira.z : aimZ!=null ? clamp(aimZ*1.28,-1.28,1.28) : aggira ? paloAggira(p)*(0.85+rnd()*0.38) : -Math.sign(gk.z||(rnd()-0.5))*(forte?T.quadrellaZ+rnd()*T.quadrellaLarghezza:0.85+rnd()*0.38);
  let ay = o.mira ? o.mira.y : lob ? 0.55 : forte?T.quadrellaY+rnd()*T.quadrellaAltezza:0.15+rnd()*0.55;
  // TIRO BASSO CHE RIMBALZA (Berlino 2018: in parità i tiri bassi e quelli che toccano l'acqua davanti alla porta rendono di più;
  // il tiro alto senza rimbalzo segna il 31%): il computer lo sceglie una volta su cinque nei tiri classici in parità
  if(o.girata) ay=GIRATA_TIRO.basso[0]+rnd()*(GIRATA_TIRO.basso[1]-GIRATA_TIRO.basso[0]);      // v2.25: palla bassa accanto a chi marca
  else if(aggira){ ay=P.raggioUrti-T.rimbalzoImmersione; o.rimbalzo=true; }
  else if(!lob&&aimZ==null&&!o.speciale&&!o.tapIn&&!game.penalty&&!manUp(p.team)&&rnd()<0.2) { ay=P.raggioUrti-T.rimbalzoImmersione; o.rimbalzo=true; }
  else if(o.rimbalzo&&!lob)ay=P.raggioUrti-T.rimbalzoImmersione;
  const d=Math.hypot(gx-p.x,az-p.z);
  let press=99; for(const o of other(t).players){ if(!o.excluded&&!o.isGK&&game.time>=o.stunUntil) press=Math.min(press,dist(o,p)); }
  // un tiro marcato stretto è molto meno preciso: gli schemi servono a liberare il tiratore
  // Precisione: tra 60 e 90 l'errore di mira cala di quasi quattro volte (dallo stesso punto, circa il doppio dei tiri nello specchio).
  // Dalla tesi: la precisione NON dipende dalla velocità del tiro (nessuna correlazione), quindi tirare forte non costa mira;
  // il tiro classico è più preciso di beduina, sciarpa e colonnello.
  const tipo=p.act?p.act.kind:'shot', classico=tipo==='shot'||tipo==='lob'||tipo==='polso'||tipo==='torsione';
  // elevazione: quanto il tiratore esce dall'acqua dipende da gambe (Forza), fiato (Resistenza) e stanchezza;
  // più è alto, meno il difensore vicino gli sporca il tiro
  const elev=elevazione(p);
  // QUANTO È LIBERO CHI TIRA. Un difensore davanti con il braccio alto (tra il tiratore e la porta) rende il tiro molto più
  // difficile; chi tira subito dopo aver ricevuto, senza nessuno addosso, è stato "liberato" dal passaggio e tira meglio.
  const dPorta=Math.hypot(gx-p.x,p.z), q=situazioneTiro(p);
  const chiuso=o.girata?GIRATA_TIRO.chiuso:aggira?AGGIRA.chiuso:1;
  const errBase=(1+0.75*q.marcato*chiuso)*(q.liberato?0.8:1)*(1+Math.max(0,dPorta-7)*0.3)*1.08*0.27*MIRA.globale*(1+(1-p.stamina)*1.3)*(o.girata?GIRATA_TIRO.errore:classico?1:1.3)*mira(p.s.pre)*(1+clamp(1.4-press,0,1)*0.9*(1.45-0.9*elev)*chiuso)*(o.volo?1.15:1)*(p.fakeUntil>game.time?0.65:1);
  // Mano: dal lato destro della vasca tira meglio un mancino, dal sinistro un destro (angolo migliore sulla porta)
  // MIRA CONTRO FORZA (Berlino 2018: in parità i gol sono stati tirati in media più piano dei tiri sbagliati): oltre l'80% della
  // forza la mira peggiora un poco (fino a +35% di errore al massimo); il rigore è escluso
  const sforzo=game.penalty===p?1:1+0.35*clamp((power-0.8)/0.2,0,1);
  const lato=Math.abs(p.z)>1.5?Math.sign(p.z*t.dir):0, mano=lato===0?1:((p.mano==='S')===(lato>0)?0.92:1.2);
  // PALOMBELLA (v0.88, Ale: «non è detto che sia gol per forza»): il pallonetto è un gesto di misura, più difficile del tiro teso:
  // errore di lato × PALOMBELLA.errore e in lunghezza (troppo lunga sopra la traversa, troppo corta in mano al portiere che rientra)
  // con il fattore PALOMBELLA.erroreAlto al posto di 0,35. Prima con il portiere fuori dai pali entrava quasi sempre.
  // Velocità al rilascio, 22,8 ± 2,4 m/s a tutta forza per il tiro classico.
  const vMax=(22.8+(p.s.pot-75)*0.16)*(classico?1:o.girata?GIRATA_TIRO.forza:tipo==='colonnello'?0.9:tipo==='schizzo'?0.82:0.85);
  const spd = vMax*(0.5+0.5*power)*(0.75+0.25*p.stamina)*(o.torsione?0.92:1);
  const W0=puntoStacco(p),origine=W0?{x:W0[0],y:Math.max(0.3,W0[1]),z:W0[2]}:{x:p.x+p.fx*0.25,y:1,z:p.z+p.fz*0.25};
  const gestoOrdinario=(tipo==='shot'||tipo==='polso') && !lob && !game.penalty && !o.mira && !o.volo && !o.speciale && !o.torsione && !o.tapIn;      // v1.34: il tap-in non è un tiro teso
  const tiroTeso=gestoOrdinario && !o.rimbalzo;
  const inAzione=p.act && ball.holder===p && !p.freeThrow && !p.isGK && !gk.excluded;
  let variante=null,lettura=null;
  if(tiroTeso && inAzione && dPorta<=9){
    lettura=finestraControtempo(gk,game.time,origine,gx,az,aimZ!=null,spd);
    // Il movimento del portiere può liberare un palo ancora coperto da un difensore.
    if(lettura && aimZ==null && lettura.az!==az && !laneClear(origine,gx,lettura.az,t,.7))lettura=null;
    if(lettura){
      az=lettura.az;
      if(lettura.variante==='controtempoRicaduta')ay=Math.max(ay,.70);
      variante=lettura.variante;
    }else if(!p.act.arrestoCarica && q.marcato<.35 && press>1.3 && power>=.4){
      const varco=miraSottoBraccio(gk,origine,gx,az,spd,aimZ!=null,bracciaAbboccate(gk,game.time));
      if(varco && (aimZ!=null || varco.az===az || laneClear(origine,gx,varco.az,t,.7))){
        az=varco.az; ay=varco.ay; variante='sottoBraccio';
      }
    }
  }
  // La carica ha già rallentato e ripreso: anche una conclusione bassa
  // a rimbalzo conserva quel ritmo, con la normale traiettoria scelta.
  if(gestoOrdinario && inAzione && p.act.arrestoCarica>0)variante='controtempoRitmo';
  // Solo il seguito del gesto può mostrare una scelta compiuta al distacco.
  // Sul rigore arcade o.mira include già l'errore del mirino: il polso
  // conserva esclusivamente il bersaglio indicato dal giocatore o dal computer.
  if(p.act && !o.mira && (tipo==='shot'||tipo==='polso'||tipo==='torsione')){
    const latoNominale=latoTiroAlPortiere(origine,gk,gx,az);
    if(latoNominale!==p.act.latoTiroZ)p.act.latoRilascioZ=latoNominale;
  }
  const eLob=lob?PALOMBELLA.errore:1;
  if(!o.mira){ az+=gauss()*errBase*mano*sforzo*(0.45+d*0.09)*eLob; ay+=gauss()*errBase*mano*sforzo*(o.rimbalzo?0.15:lob?PALOMBELLA.erroreAlto:0.35)*eLob; }
  if(lettura && variante!=='controtempoRitmo'){
    const u=(gk.x-origine.x)/(gx-origine.x), latoPalla=origine.z+u*(az-origine.z)-gk.z;
    if(variante==='controtempoLato' && latoPalla*lettura.lato<=0)variante=null;
    // Un errore che manda il tiro basso contro il busto non sfrutta la ricaduta.
    if(variante==='controtempoRicaduta' && ay<.52)variante=null;
  }
  // tiro a schizzo (sezione 4): schiaffo dalla superficie, palla bassa e tesa (sostituisce il vecchio tiro che rimbalzava
  // apposta prima della porta)
  if(o.speciale==='schizzo') ay=clamp(0.12+(ay-0.15)*0.45,0.08,0.5);
  if(p.act) p.act.potenza=power;
  p.effettoTiro={tipo,forza:power,inizio:game.time};
  if(!p.isGK){ const s=diSchiena(p.act?.kind||tipo),l=Math.hypot(gx-p.x,az-p.z)||1; p.dopoTiro={t:0,ora:game.time,atto:p.act||null,fx:s?p.fx:(gx-p.x)/l,fz:s?p.fz:(az-p.z)/l}; }      // v1.77: il corpo resta lì (fisica.js, DOPO_TIRO)
  const profilo=profiloTraiettoria({...origine,gx,ay,az,velocita:spd,lob,rimbalzo:!!o.rimbalzo,gkX:gk.x});
  launch(p,profilo.tx,profilo.ty,profilo.tz,profilo.t,'shot',profilo.giri);
  ball.varianteTiro=variante; ball.aggirato=aggira;
  if(tiroTeso){
    ball.tracciaSottoBraccio={revisione:ball.revisioneTiro,dir:t.dir,punto:[ball.x,ball.y,ball.z]};
  }
  if(o.speciale==='schizzo') ball.y=Math.min(ball.y,0.32);      // parte dal pelo dell'acqua
  ball.shotPower=lob?0.3:power; ball.lob=lob; ball.crossZ=az; ball.paloCoperto=paloCoperto(p); ball.rigore=game.penalty===p;
  ball.tipoTiro=tipoAzione; registraTiro(p,tipoAzione);
  // dove si trova il portiere nel momento in cui parte il tiro: è da qui che dipende soprattutto la parata
  ball.gkZ0=gk.z; ball.gkFuoriPosto=Math.abs(gk.z-postoPortiere(gk.team,p.x,p.z));
  ball.gkVz0=gk.vz; ball.rimbalzo=profilo.rimbalzo;      // portiere ancora in movimento di lato al momento del tiro (Berlino 2018)
  // v1.60: nel tiro a rimbalzo il volo misurato finisce sull'acqua, davanti al portiere: la palla disegnata esce dalla mano nello stesso
  // tempo di un tiro teso, non di fretta (solo disegno).
  if(profilo.rimbalzo&&ball.raccordoVista)ball.raccordoVista.durata=.08;
  // sorpresa per portiere e muro: il polso parte senza caricare (ancora di più dopo una finta); con la torsione il portiere
  // si sposta verso il primo palo e la palla va sull'altro
  ball.sorpresa = o.girata ? GIRATA_TIRO.sorpresa : o.tapIn ? 0.1 : o.polso ? (o.dopoFinta?0.26:0.15) : o.torsione ? 0.08 : o.volo ? 0.06 : o.speciale==='schizzo' ? 0.14 : o.speciale==='colonnello' ? 0.1 : 0;
  // FIRMA (v0.55, finte.js): la finta personale chiusa con il suo seguito tipico spiazza un po' di più portiere e muro
  { const seguito=lob?'lob':o.tapIn?null:o.polso?'polso':o.volo||o.speciale?null:'shot'; ball.firma=!!seguito&&firma(p,seguito); if(ball.firma){ ball.sorpresa+=FIRMA.sorpresa; p.ultimaFintaT=-9; } }
  ball.elevazione=elev;
  // per il portiere: tiro da lontano o da poco angolo = più tempo e meno porta; tiro "da fermo" con tutti piazzati = facile da
  // leggere; tiro subito dopo un cambio di lato della palla = portiere ancora in viaggio
  registraTiroReplay(p,{tipo:o.tapIn?'tapin':o.speciale||tipo,distanza:dPorta,rigore:ball.rigore});
  ball.distTiro=dPorta; ball.angoloTiro=Math.abs(gx-p.x)/Math.max(0.5,dPorta); ball.marcato=q.marcato; ball.liberato=q.liberato;
  ball.dopoCambio=q.dopoCambio; ball.daFermo=q.daFermo&&!o.polso&&!o.torsione;
  if(o.torsione) ball.gkZ0-=Math.sign(az||1)*0.4;
  p.stamina=Math.max(0,p.stamina-0.04);
  if(haOsservatori())emettiSegnale('shot_released',Object.freeze({shooter:snapshotPlayer(p),shot:snapshotShot(ball),alVolo:o.volo===true}));
}
