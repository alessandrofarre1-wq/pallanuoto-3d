// PORTIERE COPIATO DAL VIDEO (v1.85). Ale: «il movimento del corpo del gioco deve essere identico a quello del video», mani comprese.
// Tre movimenti letti fotogramma per fotogramma e messi sulle ossa del gioco (dati/portiere-video.js): attesa (gambe a bicicletta
// larga e braccia che remano sott'acqua, un giro ogni mezzo secondo), scivolata di lato e tuffo verso il palo.
// Solo disegno: p.J, p.ballW, posto, velocità e parata restano quelli di prima. Nella parata la mano che va sulla palla finisce
// comunque sul volume che la ferma davvero (parata-portiere.js): il corpo viene dal video, il punto d'arrivo dal gioco.
import * as THREE from 'three';
import dati from './dati/portiere-video.js';
import { VIS } from '../scala-grafica.js';
import { ball, game, ownGoalX } from '../stato.js';
import { formaDito } from './esultanza-registrata.js';
import { raggioVistaPalla } from './dimensioni-palla.js';
import { leggiClip, nodiClip } from './clip-video.js';
import { RILANCIO_PORTIERE } from './rilancio-portiere.js';
import { GIUNTURE, misuraAnca } from './giunture.js';

// Fotogrammi delle clip a 24 al secondo. attesa: quanto accelera la bicicletta quando si sposta (a 1 m/s) e secondi per entrare e uscire.
// scivolata: parte sopra «da» m/s con almeno «strada» m ancora da fare, finisce sotto «a» m/s; inizio: fra quali fotogrammi può partire
// (il più vicino alla posa del momento) e fine. Se la strada è lunga arriva una seconda spinta, da uno dei fotogrammi di «ancora».
// raccordo: secondi per passare da un movimento all'altro partendo dalla posa in cui si trova il corpo; gambe: quante volte la velocità
// vera possono andare al massimo le gambe del tuffo quando il tiro è vicinissimo.
// tuffo: a metà fra «lato»[0] e [1] metri (unità del corpo) di distanza laterale si tuffa, sotto para sul posto; partito, il tuffo non
// torna a metà strada; «inizio» =
// fotogrammi da cui può partire, «stacco» = quando parte il braccio, «disteso» = braccio in fondo su un tiro alto e su uno basso;
// «ricade» = fin dove il corpo ricade di fianco prima di rimettersi in attesa.
// specchio e sopra: si tuffa solo sulle palle che arrivano in porta a meno di tanto dal centro e dall'acqua (m); fronte: quanto può
// essere girato dal campo quando si tuffa (rad), perché lo si fa lungo la linea di porta.
// slancio e indietro: metri che il corpo disegnato può fare verso la palla o lontano da lei per averci il braccio disteso («braccio» =
// parte dell'apertura); polso: piega massima della mano (rad); tocco e mani: secondi di contatto e secondi per lasciare il punto della parata;
// anticipo: quanto il braccio è già partito mentre il portiere legge il tiro.
// testa (Ale: «attenzione a non far muovere troppo la testa», «la testa è dritta»): mai inclinata; nell'attesa guarda la palla e resta
// ferma mentre il corpo pedala; di lato e nel tuffo si gira solo in parte, con un movimento solo («gira» = rapidità).
// spalle: di quanto il busto può girarsi dal campo per seguire la palla (rad), volta: a che velocità; vede: sotto questa distanza dalla palla non cambia più
// direzione (m); raccoglie: secondi per tornare alla direzione del gioco dopo aver tenuto la palla; volge: secondi in cui il corpo intero prende il giro quando riparte a nuoto; mezzo: quanto una mano può passare la metà del petto e avanti: quanto sta davanti al petto (m); testa.palla: quanto gira in più la testa; testa.collo: quanto si piega al massimo il collo (rad).
// bacino, ginocchio, piede: quote massime nel mondo (m); nel video il bacino arriva a 16 cm sotto il pelo dell'acqua.
export const PORTIERE_VIDEO=Object.freeze({
  attesa:{ corsa:0.35, entra:0.22, esce:0.4, vicino:3.4 },
  scapole:18,
  scivolata:{ da:0.9, a:0.6, strada:0.45, inizio:[1,6], ancora:[4,9], fine:18, entra:0.12, esce:0.24, ritmo:1.6 },
  // v2.61, dai video del portiere con l'uomo in meno (29/12): quando gliene mancano almeno «strada» metri (da un palo all'altro, dal 4 all'1, dal 2 al 5) gira il busto,
  // lancia il braccio e si distende a pancia sotto con una sforbiciata; quando sta per arrivare («frena» m) raccoglie le ginocchia e torna dritto passando sulle
  // anche («torna» = quante volte la velocità del video). steso: fra questi fotogrammi scivola, più piano («scorre»), finché non è arrivato; da: da dove può partire
  lunga:{ strada:0.95, da:[7,11], steso:[18,27], scorre:0.45, frena:0.25, torna:1.3, fine:47 },
  tuffo:{ lato:[0.32,0.6], inizio:[1,5], stacco:6.5, disteso:[15,19], quota:[0.62,0.25], ricade:25, specchio:2.3, sopra:1.5, fronte:0.25, entra:0.1, esce:0.3, gambe:1.8 },
  alta:{ quota:0.48, inizio:[0,4], stacco:7, disteso:[15,11], alto:[0.8,0.5], ricade:26, entra:0.1, esce:0.25, gambe:1.8 },
  // v2.60, dai video del portiere del 29/12. due: tutte e due le mani escono insieme davanti al viso e si aprono ai lati della testa, gambe larghe che spingono.
  // bassa: affondo sull'angolo basso (sotto «quota»): corpo poco fuori, avambraccio a pelo d'acqua, l'altra mano spinge. palombella: scivola indietro e di lato e
  // la prende con la mano opposta, che passa sopra la testa: se di lato fa almeno «lato» 0, gliene resta al massimo «lato» 1 quando alza il braccio, e la palla è più
  // in alto di «quota» (sotto, il braccio opposto gli passerebbe davanti alla faccia). Numeri come per tuffo e alta.
  due:{ inizio:[3,8], stacco:10.5, disteso:[17,14], ricade:28 },
  bassa:{ sotto:0.42, inizio:[2,7], stacco:9, disteso:[20,20], ricade:33 },
  palombella:{ lato:[0.3,0.75], quota:0.72, inizio:[3,6], stacco:10, disteso:[23,20], ricade:37, gambe:2.2 },
  raccordo:{ alta:0.18, attesa:0.34, scivolata:0.26, ancora:0.24, tuffo:0.2 },
  bacino:-0.16, bacinoAttesa:-0.22, ginocchio:-0.10, piede:-0.12, slancio:0.4, indietro:0.28, braccio:0.9, polso:0.52, mani:0.3, tocco:0.08, anticipo:0.3,
  battuto:{ largo:0.6, davanti:0.4 },      // la palla che gli passa a fianco: quanto di lato, e quanto davanti al petto la può prendere
  // v2.24 (Ale, sulle azioni di partite vere: «puoi vedere […] come si comporta il portiere»): mentre l'avversario carica il tiro il portiere sale insieme al
  // suo braccio, con le braccia larghe e basse come nell'attesa, e da lì parte. Prima restava alla quota dell'attesa finché la palla non era partita (testa a
  // 10 cm sull'acqua, poi 44 nella parata). su: metri in più; sale e scende: secondi
  prepara:{ su:0.14, sale:0.25, scende:0.3 },
  spalle:0.9, volta:6, vede:0.6, raccoglie:0.2, volge:0.15, mezzo:0.1, avanti:0.3, testa:{ ferma:0.75, segue:4, palla:1.15, scivolata:0.55, tuffo:0.8, gira:9, collo:0.8 },
});
const {N,CLIP,campiona}=leggiClip(dati);
export const CLIP_PORTIERE=Object.freeze(Object.fromEntries(dati.clips.map(c=>[c.nome,c.frames])));
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);},verso=(v,meta,passo)=>v+clamp(meta-v,-passo,passo);
const qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),qc=new THREE.Quaternion(),qd=new THREE.Quaternion(),qe=new THREE.Quaternion(),qp=new THREE.Quaternion(),qg=new THREE.Quaternion(),qi=new THREE.Quaternion(),qf=new THREE.Quaternion();
const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),d=new THREE.Vector3(),e=new THREE.Vector3(),SU=new THREE.Vector3(0,1,0);
const TESTA=dati.ossa.indexOf('head'),COLLO=dati.ossa.indexOf('neck_01'),PETTO=dati.ossa.indexOf('spine_03');
const PADRE=dati.ossa.map(n=>dati.ossa.indexOf(n==='pelvis'?'':n==='spine_01'||/^thigh/.test(n)?'pelvis':n==='spine_02'?'spine_01':n==='spine_03'?'spine_02':n==='neck_01'||/^clav/.test(n)?'spine_03':n==='head'?'neck_01':n.replace(/^upperarm/,'clavicle').replace(/^lowerarm/,'upperarm').replace(/^hand/,'lowerarm').replace(/^calf/,'thigh').replace(/^foot/,'calf')));
const BASSO=new Set(['pelvis','thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r'].map(n=>dati.ossa.indexOf(n)));
const angolo=x=>Math.atan2(Math.sin(x),Math.cos(x));
const versoTesta=q=>{a.set(1,0,0).applyQuaternion(q);return Math.atan2(-a.z,a.x);};      // di quanto è girata, senza inclinazioni

// Con il modello in posa di riposo (corpo.js, dopo le esultanze): la rotazione di riposo di ogni osso nel sistema del giocatore.
export function preparaPortiereVideo(R,C){
  const nodi=nodiClip(dati,R,C);
  const dita=C.esultanzaRegistrata.nodi.filter(n=>n.dito);
  return {nodi,dita,sistema:C.esultanzaRegistrata.sistema,pose:nodi.map(()=>new THREE.Quaternion()),altra:nodi.map(()=>new THREE.Quaternion()),terza:nodi.map(()=>new THREE.Quaternion()),
    uscita:nodi.map(()=>new THREE.Quaternion()),uscitaLocale:nodi.map(()=>new THREE.Quaternion()),locale:nodi.map(()=>new THREE.Quaternion()),resto:nodi.map(()=>new THREE.Quaternion()),scarto:[0,0,0],posto:[0,0,0],
    prese:{D:new THREE.Vector3(),S:new THREE.Vector3()},
    orma:new Float32Array(6),chi:null,testaPosto:new THREE.Vector3(),nocche:C.esultanzaRegistrata.noccheMedio,...azzera({})};
}
function azzera(s){return Object.assign(s,{peso:0,modo:'attesa',clip:'attesa',fase:0,scivola:0,faseScivola:0,versoScivola:0,giroScivola:0,tuffo:0,alta:0,due:false,giroTesta:0,fronte:0,gira:0,volge:false,guarda:null,sceltaMano:null,manoLetta:false,mano:1,dalla:1,fronteTuffo:null,postoPronto:false,
  persa:null,battuto:false,faseTuffo:0,faseGambe:0,collo:0,guida:1,clipScivola:'scivolata',inizioTuffo:0,versoTuffo:0,parata:0,centro:0,tentativo:null,raccordo:0,durata:0,cambio:0,pronta:false,mani:{D:0,S:0}});}

// Il fotogramma di una clip con le gambe più vicine a quelle di adesso.
function piuVicino(s,nome,da,a,specchio,giro=false){
  let scelto=da,minimo=Infinity;
  for(let f=da;f<=a;f++){
    campiona(nome,f,s.terza,s.orma,specchio,giro);let costo=0;
    for(const k of BASSO)costo+=1-Math.abs(s.uscita[k].dot(s.terza[k]));
    if(costo<minimo){minimo=costo;scelto=f;}
  }
  return scelto;
}
// Le clip a un braccio sono registrate da un lato solo: tuffo e bassa con il sinistro, alta e palombella con il destro. Dall'altra parte si specchiano.
const specchiata=s=>s.clip==='tuffo'||s.clip==='bassa'?s.versoTuffo>0:s.versoTuffo<0;
const concordaCampo=p=>p.team.dir>0?1:-1;
function passaA(s,modo,durata){s.modo=modo;s.cambio=durata;}

// Quale movimento e a che punto: dai dati del gioco di questo istante, senza numeri casuali.
function avanza(s,p,dt,libero,braccia){
  const V=PORTIERE_VIDEO,S=V.scivolata,U=V.tuffo,W=V.raccordo,fx=Math.cos(s.fronte),fz=-Math.sin(s.fronte);
  const vl=-(p.vx||0)*fz+(p.vz||0)*fx;
  s.peso=verso(s.peso,libero?1:0,dt/(libero?V.attesa.entra:V.attesa.esce));
  const vola=s.modo==='tuffo'||s.modo==='alta';s.fase=(s.fase+dt*dati.fps*(1+V.attesa.corsa*clamp(Math.abs(vl))))%CLIP.attesa.frames;
  const t=p.tentativoPortiere,vivo=libero&&t?.attiva&&(!t.piano||t.parte!==undefined||t.fine!==undefined)?t:null,letto=vivo&&!vivo.inAttesaLettura?vivo:null,strada=-(p.stradaX||0)*fz+(p.stradaZ||0)*fx;
  if(t?.piano&&s.voloDi!==t){s.voloDi=t;s.zVolo=p.z;}
  // una palla già uscita, ferma o che si allontana dalla porta non si para: niente tuffi a vuoto
  const porta=ownGoalX(p.team),corre=(ball.vx||0)*Math.sign(porta),tempoPorta=(porta-ball.x)/(ball.vx||1),
    minaccia=ball.state==='flight'&&corre>1&&tempoPorta>0&&Math.abs(ball.z+(ball.vz||0)*tempoPorta)<V.tuffo.specchio&&ball.y+(ball.vy||0)*tempoPorta-4.9*tempoPorta*tempoPorta<V.tuffo.sopra;
  // una palombella o una palla che spiove: finché non parte verso di lei il portiere si sposta come sempre
  // Quale braccio (Ale, 24/12: «occhio al braccio destro»): il gioco sceglie la mano guardando la palla, il corpo disegnato guarda il campo. Se la
  // palla è dall'altra parte del petto va l'altro braccio, così nessun braccio passa davanti al collo. Si decide quando comincia e quando ha letto il tiro
  if(vivo&&(vivo.bersaglioLetto||vivo.bersaglio)&&(s.sceltaMano!==vivo||letto&&!s.manoLetta)){
    const B=vivo.bersaglioLetto||vivo.bersaglio,f=(p.team.dir>0?0:Math.PI)+clamp(angolo(s.fronte-(p.team.dir>0?0:Math.PI)),-U.fronte,U.fronte),cx=Math.cos(f),cz=-Math.sin(f);
    const lato=(-(B[0]-p.x)*cz+(B[2]-p.z)*cx)/VIS,sbaglia=vivo.ingannato||vivo.spiazzato,concorda=p.fx*cx+p.fz*cz>=0?1:-1;
    // palombella: da che parte si è spostato da quando la palla è partita, più quello che gli resta
    const L=V.palombella,resta=(B[2]-p.z)*concordaCampo(p)/VIS,strada=vivo.piano&&s.voloDi===vivo?(B[2]-s.zVolo)*concordaCampo(p)/VIS:0;
    s.incrocia=!vivo.dueMani&&vivo.latoMano!==0&&B[1]/VIS>L.quota&&Math.abs(strada)>L.lato[0]&&resta*Math.sign(strada)<L.lato[1]?-Math.sign(strada):0;
    s.sceltaMano=vivo;s.manoLetta=!!letto;s.mano=vivo.latoMano===0?0:sbaglia?vivo.latoMano*concorda:Math.abs(lato)>V.mezzo?Math.sign(lato):vivo.latoMano*concorda;
    if(s.incrocia)s.mano=s.incrocia;
  }
  // battuto (v1.86): il gioco sa già che non ci arriva, oppure la palla gli è passata a fianco verso la porta senza che la toccasse
  if(letto&&letto.fine===undefined&&(ball.x-p.x)*Math.sign(porta)>-.1&&corre>1&&Math.abs(ball.z-p.z)>V.battuto.largo)s.persa=letto;
  s.battuto=!!letto&&(!letto.riuscita||s.persa===letto);
  // tuffo: quanto di lato va la palla decide se si tuffa o para sul posto
  let meta=0;
  if(letto&&!letto.ricaduta){
    const B=letto.bersaglioLetto||letto.bersaglio,centrale=letto.gesto==='sopraTesta'||letto.gesto==='uscitaBassa';let lato=(-(B[0]-p.x)*fz+(B[2]-p.z)*fx)/VIS;
    // un tiro in diagonale si legge molto davanti alla porta, quasi al centro: conta anche dove gli passa a fianco, a portata di braccio (v1.86)
    let quota=B[1];      // v2.60: anche l'altezza è quella con cui gli passa a fianco: una palla che scende, letta un metro prima, sembrava a mezza altezza
    if(minaccia){const s_=Math.sign(porta),tra=(p.x-(letto.riuscita?s_*V.battuto.davanti:0)-ball.x)/ball.vx,fianco=(ball.z+(ball.vz||0)*tra-p.z)*(p.team.dir>0?1:-1)/VIS;if(fianco*s.mano>Math.abs(lato))lato=fianco;
      if(tra>0&&!letto.piano)quota=Math.min(quota,Math.max(0,ball.y+(ball.vy||0)*tra-4.9*tra*tra));}
    if(!centrale&&!letto.piano?.fuori)meta=ease((Math.abs(lato)-U.lato[0])/(U.lato[1]-U.lato[0]))*(letto.dueMani?.5:1);
    // v1.88: la palla gli è passata sopra la testa e cade dietro di lui: non è un tiro da parare con un tuffo di lato né salendo
    const scavalcato=(ball.x-p.x)*Math.sign(porta)>0&&Math.abs(ball.z-p.z)<V.battuto.largo,aperto=letto.fine===undefined&&(!scavalcato||s.tentativo===letto);
    // un tuffo solo per parata, e un altro se cambia lato prima di allungarsi
    // v2.60: quale movimento, dall'altezza della palla; la palombella con la mano opposta (il braccio che va sulla palla è sempre versoTuffo)
    const incrocia=!!s.incrocia&&s.mano===s.incrocia&&!!letto.piano;if(incrocia)meta=1;
    if(aperto&&meta>=.5&&minaccia&&(s.tentativo!==letto||s.modo==='tuffo'&&s.versoTuffo!==s.mano&&s.faseTuffo<V[s.clip].stacco)){
      s.versoTuffo=s.mano;s.tentativo=letto;s.clip=incrocia?'palombella':quota/VIS<V.bassa.sotto?'bassa':'tuffo';
      const X=V[s.clip];s.inizioTuffo=s.faseTuffo=s.faseGambe=piuVicino(s,s.clip,X.inizio[0],X.inizio[1],specchiata(s));passaA(s,'tuffo',W.tuffo);
    }
    // palla alta davanti a lui: sale in verticale spingendo con le gambe, con un braccio o con tutti e due (v1.88)
    if(aperto&&meta<.5&&minaccia&&s.tentativo!==letto&&s.modo!=='tuffo'&&letto.gesto!=='uscitaBassa'&&B[1]>V.alta.quota){
      s.due=!!letto.dueMani||s.mano===0;s.versoTuffo=s.mano||letto.latoMano||1;s.tentativo=letto;s.clip=s.due?'due':'alta';
      const X=V[s.clip];s.inizioTuffo=s.faseTuffo=s.faseGambe=piuVicino(s,s.clip,X.inizio[0],X.inizio[1],specchiata(s));passaA(s,'alta',W.alta);
    }
    if((s.modo==='tuffo'||s.modo==='alta')&&s.tentativo===letto){
      const X=V[s.clip],A=V.alta.alto,Q=U.quota,alto=s.modo==='alta'?ease((B[1]-A[1])/(A[0]-A[1])):ease((B[1]/VIS-Q[1])/(Q[0]-Q[1])),disteso=X.disteso[1]+(X.disteso[0]-X.disteso[1])*alto;
      const tempo=letto.tempoVolo-letto.voloInizio,via=letto.piano?letto.parte??Infinity:letto.reazione,durata=letto.durataBraccio*(letto.riuscita?1:1.2);
      const k=aperto?tempo<via?s.inizioTuffo+(X.stacco-s.inizioTuffo)*clamp(tempo/Math.max(.05,Number.isFinite(via)?via:.3)):X.stacco+(disteso-X.stacco)*clamp((tempo-via)/durata):0;
      s.faseTuffo=Math.max(s.faseTuffo,k);if(s.faseTuffo>=disteso-.01||!aperto)s.faseTuffo+=dt*dati.fps;      // disteso: poi il corpo ricade a velocità vera
      if(aperto&&letto.progresso>.5)s.faseTuffo=Math.min(s.faseTuffo,disteso+3);      // la palla deve ancora arrivare: braccio alto
    }else if(vola)s.faseTuffo+=dt*dati.fps;
  }else if(vola)s.faseTuffo+=dt*dati.fps;
  s.faseGambe=Math.min(s.faseTuffo,s.faseGambe+dt*dati.fps*(s.modo==='tuffo'&&V[s.clip].gambe||U.gambe));
  // toccata o passata la palla, il tuffo si completa fino al fotogramma «ricade» e poi si torna in attesa
  if((s.modo==='tuffo'||s.modo==='alta')&&(!libero||s.faseTuffo>=V[s.clip].ricade||s.faseTuffo<V[s.clip].stacco&&ball.state!=='flight')){s.fase=piuVicino(s,'attesa',0,CLIP.attesa.frames-1,false,true);passaA(s,'attesa',W.attesa);}
  // scivolata
  if(s.modo==='scivolata'){
    const G=V.lunga;
    if(!letto&&libero&&s.clipScivola!=='lunga'&&vl*s.versoScivola>S.a&&strada*s.versoScivola>=G.strada){s.clipScivola='lunga';s.faseScivola=piuVicino(s,'lunga',G.da[0],G.da[1],s.versoScivola>0);s.cambio=W.scivolata;}
    if(!letto&&libero&&s.clipScivola==='lunga'){
      const va=vl*s.versoScivola>S.a&&strada*s.versoScivola>G.frena,f=s.faseScivola;
      s.faseScivola=va&&f<=G.steso[1]?Math.min(G.steso[1],f+dt*dati.fps*(f<G.steso[0]?1:G.scorre)):f+dt*dati.fps*(f<G.steso[0]?1:G.torna);
      // riparte mentre si sta raccogliendo, o ha finito: dalla posa in cui è torna all'attesa, e da lì scivola di nuovo
      if(s.faseScivola>=G.fine||!va&&f>G.steso[1]+6&&Math.abs(vl)>S.da&&Math.abs(strada)>S.strada||vl*s.versoScivola<-S.a){s.fase=piuVicino(s,'attesa',0,CLIP.attesa.frames-1,false,true);passaA(s,'attesa',W.attesa);}
    }else if(letto||!libero||Math.abs(vl)<S.a||vl*s.versoScivola<0){s.fase=piuVicino(s,'attesa',0,CLIP.attesa.frames-1,false,true);passaA(s,'attesa',W.attesa);}
    else if((s.faseScivola+=dt*dati.fps*clamp(Math.abs(vl)/S.ritmo,.7,1.25))>=S.fine){s.faseScivola=piuVicino(s,'scivolata',S.ancora[0],S.ancora[1],s.versoScivola>0);s.cambio=W.ancora;}
  }else if(s.modo==='attesa'&&libero&&!vivo&&Math.abs(vl)>S.da&&strada*vl>0&&Math.abs(strada)>S.strada){
    const G=V.lunga,lunga=Math.abs(strada)>=G.strada;s.versoScivola=Math.sign(vl);s.clipScivola=lunga?'lunga':'scivolata';
    s.faseScivola=piuVicino(s,s.clipScivola,...(lunga?G.da:S.inizio),s.versoScivola>0);passaA(s,'scivolata',W.scivolata);
  }
  // si distende lungo la linea di porta, con il petto al campo, anche quando guarda la palla dall'altro lato
  if(s.modo==='scivolata')s.giroScivola=angolo((p.team.dir>0?0:Math.PI)-s.fronte);
  s.scivola=verso(s.scivola,s.modo==='scivolata'?1:0,dt/(s.modo==='scivolata'?S.entra:S.esce));
  const largo=s.modo==='tuffo'?1:0;s.tuffo=verso(s.tuffo,largo,dt/(largo>s.tuffo?U.entra:U.esce));
  const sale=s.modo==='alta'?1:0;s.alta=verso(s.alta,sale,dt/(sale>s.alta?V.alta.entra:V.alta.esce));
  // parata: quota e fianco delle spalle dal gioco; centro: parate addosso, sopra la testa e in uscita, disegnate dalle braccia del gioco
  s.parata=verso(s.parata,vivo?1:0,dt/(vivo?.09:.25));
  s.centro=verso(s.centro,braccia||letto&&s.modo!=='tuffo'&&s.modo!=='alta'&&s.persa!==letto&&(s.mano===letto.latoMano||letto.dueMani)&&(letto.fine===undefined?minaccia||s.centro>.5:game.time-letto.fine<V.tocco)?1:0,dt/(letto||braccia?.1:.2));
  return letto;
}

// La posa del momento nel sistema del giocatore (s.uscita) e dove stanno le spalle: il movimento in corso più quello che resta della posa di
// prima, che si scioglie in «raccordo» secondi. Ogni osso si raccorda rispetto al precedente: il ginocchio si piega e basta.
const UNO=new THREE.Quaternion();
function componi(s,p,dt,palla){
  const V=PORTIERE_VIDEO,m=s.orma,P=s.pose,fronte=s.fronte;let quota,fianco,avanti=0,giro=clamp(palla,-V.testa.palla,V.testa.palla);
  if(s.modo!=='scivolata'){campiona('attesa',s.fase,P,m,false,true);quota=m[1];fianco=(m[2]-m[5])/2;}
  if(s.modo==='scivolata'){
    campiona(s.clipScivola,s.faseScivola,P,m,s.versoScivola>0);const g=s.giroScivola||0,z=(m[2]-m[5])/2;
    giro=(versoTesta(P[TESTA])+g)*V.testa.scivolata;qf.setFromAxisAngle(SU,g);for(const q of P)q.premultiply(qf);quota=m[1];fianco=z*Math.cos(g);avanti=z*Math.sin(g);
  }
  // tuffo e parata alta: resta girato com'era alla partenza, il giocatore che intanto si volta verso la palla respinta non lo fa avvitare
  if(s.modo!=='tuffo'&&s.modo!=='alta')s.fronteTuffo=null;
  else if(s.fronteTuffo===null){const campo=p.team.dir>0?0:Math.PI;s.fronteTuffo=campo+clamp(angolo(fronte-campo),-V.tuffo.fronte,V.tuffo.fronte);}
  const g=s.fronteTuffo===null?0:angolo(s.fronteTuffo-fronte);
  if(s.modo==='alta'){
    campiona(s.clip,s.faseGambe,s.terza,m,specchiata(s));campiona(s.clip,s.faseTuffo,s.altra,m,specchiata(s));quota=m[1];fianco=s.due?0:(m[2]-m[5])/2;
    for(let k=0;k<N;k++)P[k].copy((BASSO.has(k)?s.terza:s.altra)[k]);
    qf.setFromAxisAngle(SU,g);for(const q of P)q.premultiply(qf);giro=clamp(palla,-V.testa.palla,V.testa.palla)*(1-V.testa.tuffo)+g*V.testa.tuffo;
  }
  if(s.modo==='tuffo'){
    campiona(s.clip,s.faseGambe,s.terza,m,specchiata(s));campiona(s.clip,s.faseTuffo,s.altra,m,specchiata(s));qf.setFromAxisAngle(SU,g);
    giro=versoTesta(s.altra[TESTA])*V.testa.tuffo+g;
    for(let k=0;k<N;k++)P[k].copy((BASSO.has(k)?s.terza:s.altra)[k]).premultiply(qf);
  }
  // testa sempre dritta: gira soltanto, verso la palla (il fronte del giocatore) nell'attesa, in parte dove guarda il portiere del video
  s.giroTesta+=(giro-s.giroTesta)*(1-Math.exp(-dt*V.testa.gira));
  const L=s.locale;for(let k=0;k<N;k++){L[k].copy(P[k]);if(PADRE[k]>=0)L[k].premultiply(qa.copy(P[PADRE[k]]).invert());}
  if(s.cambio>0&&s.pronta){
    for(let k=0;k<N;k++){s.resto[k].copy(s.uscitaLocale[k]).multiply(qa.copy(L[k]).invert());if(s.resto[k].w<0)s.resto[k].set(-s.resto[k].x,-s.resto[k].y,-s.resto[k].z,-s.resto[k].w);}
    s.scarto=[s.posto[0]-quota,s.posto[1]-fianco,s.posto[2]-avanti];s.raccordo=s.durata=s.cambio;
  }
  s.cambio=0;s.pronta=true;s.raccordo=Math.max(0,s.raccordo-dt);
  const w=s.raccordo>0?ease(s.raccordo/s.durata):0;
  if(w>0){for(let k=0;k<N;k++)L[k].premultiply(qa.copy(UNO).slerp(s.resto[k],w));quota+=s.scarto[0]*w;fianco+=s.scarto[1]*w;avanti+=s.scarto[2]*w;}
  const O=s.uscita;for(let k=0;k<N;k++){s.uscitaLocale[k].copy(L[k]);O[k].copy(L[k]);if(PADRE[k]>=0)O[k].premultiply(O[PADRE[k]]);}
  O[TESTA].setFromAxisAngle(SU,s.giroTesta);
  // v2.60: sulla palombella il portiere ricade sul fianco, con il petto fino a 80 gradi: la testa resta dritta finché il collo ci arriva, poi segue il petto
  s.collo=verso(s.collo,s.modo==='tuffo'&&s.clip==='palombella'?1:0,dt/V.raccordo.attesa);
  if(s.collo>0){a.copy(SU).applyQuaternion(O[PETTO]);const oltre=a.angleTo(SU)-V.testa.collo;if(oltre>0){c.crossVectors(SU,a).normalize();O[TESTA].premultiply(qd.setFromAxisAngle(c,oltre*ease(s.collo)));}}
  O[COLLO].copy(O[PETTO]).slerp(O[TESTA],.5);
  apriBraccio(O,'_l');apriBraccio(O,'_r');
  s.posto=[quota,fianco,avanti];return s.posto;
}
// Un braccio non passa dietro la schiena (Ale, 24/12): più la mano è vicina al corpo, più resta davanti.
function apriBraccio(O,lato){
  const v=lato==='_r'?1:-1,B=dati.ossa.indexOf('upperarm'+lato),A=dati.ossa.indexOf('lowerarm'+lato),M=dati.ossa.indexOf('hand'+lato);
  qa.copy(O[PETTO]).invert();
  a.set(0,0,v).applyQuaternion(O[B]).applyQuaternion(qa);
  if(a.x<-.72){b.copy(a);a.x=0;a.setLength(.694);a.x=-.72;giraVerso(O,[B,A,M],b,a);a.set(0,0,v).applyQuaternion(O[B]).applyQuaternion(qa);}
  b.set(0,0,v).applyQuaternion(O[A]).applyQuaternion(qa);
  const fuori=.19+(a.z*.3+b.z*.27)*v,minimo=(-.24*ease((fuori-.12)/.3)-a.x*.3)/.27;      // fuori: quanto la mano è larga dal centro del petto (m)
  if(b.x<minimo){const x=clamp(minimo,-1,.9);c.copy(b);b.x=0;if(b.lengthSq()<1e-6)b.set(0,-1,0);b.setLength(Math.sqrt(1-x*x));b.x=x;giraVerso(O,[A,M],c,b);}
}
// ruota le ossa indicate portando la direzione da in quella verso, date nel sistema del petto
function giraVerso(O,ossa,da,versoDove){
  qd.setFromUnitVectors(da.normalize(),versoDove.normalize());qc.copy(O[PETTO]).multiply(qd).multiply(qb.copy(O[PETTO]).invert());
  for(const k of ossa)O[k].premultiply(qc);
}

function mondo(osso,q){osso.parent.getWorldQuaternion(qp).invert();osso.quaternion.copy(qe.copy(qp).multiply(q)).normalize();}
// v2.63 (Ale: «mi sembra che la testa sia più avanti dell'asse delle spalle e quindi la schiena si chiude e si inarca»): nei movimenti presi dai video le
// clavicole del portiere erano tirate indietro di 43-46 gradi (a riposo 20, i giocatori in acqua 15-23) e le spalle finivano 10 cm dietro il collo. Oltre
// «scapole» gradi non vanno; braccia e mani tengono la direzione del video perché si orientano dopo.
const CLAVICOLA=/^clavicle_/;
function apriSchiena(osso,brac,massimo){
  d.copy(brac.position).applyQuaternion(osso.quaternion);
  const oltre=Math.atan2(-d.z,Math.hypot(d.x,d.y))-massimo*Math.PI/180;if(oltre<=0)return;
  osso.quaternion.premultiply(qd.setFromAxisAngle(SU,-Math.sign(d.x)*oltre));
}
// v2.63: il braccio non attraversa il petto più di quanto può fare una persona (guida delle giunture). Con le spalle in avanti al loro posto, sulla palla presa
// dall'altra parte succedeva per pochi gradi: il braccio intero torna di quei gradi.
const INCROCIA=GIUNTURE.spalla.incrocia*Math.PI/180;
function nonIncrocia(brac,avam,lato){
  brac.getWorldPosition(a);avam.getWorldPosition(b);b.sub(a).normalize();brac.parent.parent.getWorldQuaternion(qd);c.set(-lato,0,0).applyQuaternion(qd);
  if(b.dot(d.set(0,0,1).applyQuaternion(qd))<=0)return;
  const oltre=-Math.asin(Math.max(-1,Math.min(1,b.dot(c))))-INCROCIA;if(oltre<=0)return;
  brac.getWorldQuaternion(qi).premultiply(qd.setFromAxisAngle(b.cross(c).normalize(),oltre));mondo(brac,qi);
}
// v2.60: la punta del piede non si tira verso lo stinco più di quanto può fare una persona (guida delle giunture): succedeva quando lo stinco viene abbassato
// sotto il pelo dell'acqua e il piede resta com'era.
const PUNTA_SU=(GIUNTURE.caviglia.riposo+GIUNTURE.caviglia.su)*Math.PI/180;
function caviglia(gamba,piede,punta){
  gamba.getWorldPosition(a);piede.getWorldPosition(b);punta.getWorldPosition(c);a.subVectors(b,a).normalize();c.sub(b).normalize();
  const oltre=a.angleTo(c)-PUNTA_SU;if(oltre<=0)return;
  d.crossVectors(c,a).normalize();piede.getWorldQuaternion(qc).premultiply(qd.setFromAxisAngle(d,oltre));mondo(piede,qc);
}
// v2.60: anche l'anca resta nei limiti: nel giro di gambe dell'attesa e quando ci torna con la palla in mano coscia e stinco giravano fino a 20 gradi di troppo.
// Gira tutta la gamba attorno alla coscia. Scivolata, tuffo e parata alta restano come sono stati letti.
const ANCA_GIRA=GIUNTURE.anca.gira+2;
function anca(bacino,coscia,gamba,piede,lato,peso){
  coscia.getWorldPosition(a);gamba.getWorldPosition(b);piede.getWorldPosition(c);bacino.getWorldQuaternion(qa);
  const m=misuraAnca([qa.x,qa.y,qa.z,qa.w],lato,[a.x,a.y,a.z],[b.x,b.y,b.z],[c.x,c.y,c.z]),oltre=Math.abs(m.gira)-ANCA_GIRA;if(!(oltre>0)||m.si<=0)return;
  d.subVectors(b,a).normalize();coscia.getWorldQuaternion(qc).premultiply(qd.setFromAxisAngle(d,Math.sign(m.gira)*(lato==='D'?-1:1)*oltre*m.si*peso*Math.PI/180));mondo(coscia,qc);
}
function abbassa(osso,figlio,y){
  osso.getWorldPosition(a);figlio.getWorldPosition(b);if(b.y<=y)return false;
  const L=a.distanceTo(b),prima=b.sub(a).normalize(),dy=clamp((y-a.y)/L,-1,1),h=Math.hypot(prima.x,prima.z);
  if(h<1e-6)c.set(0,-1,0);else c.set(prima.x*Math.sqrt(1-dy*dy)/h,dy,prima.z*Math.sqrt(1-dy*dy)/h);
  qd.setFromUnitVectors(prima,c);osso.getWorldQuaternion(qc).premultiply(qd);mondo(osso,qc);return true;
}
const spalla=new THREE.Vector3(),gomito=new THREE.Vector3(),polso=new THREE.Vector3(),meta=new THREE.Vector3(),presaV=new THREE.Vector3(),palla=new THREE.Vector3();
// Il palmo sul volume che ferma la palla (come portaPalmoSullaSagoma in corpo.js): braccio e avambraccio girano il minimo, il gomito
// resta dal suo lato e la mano tiene l'orientamento del video. Restituisce quanto è vicina la palla (0-1).
function bersaglioMano(T,lato){
  const t=T.parataSagoma,sfera=t.sfere[lato===1?24:25];meta.fromArray(sfera.centro);
  if(!T.puntoPallaParata)return 0;
  palla.fromArray(T.puntoPallaParata).sub(meta);
  const dist=palla.length(),vicino=THREE.MathUtils.smoothstep(.70-dist,0,.44);
  if(dist>0&&vicino>0)meta.addScaledVector(palla,vicino*Math.min(sfera.raggio,Math.max(0,dist-raggioVistaPalla+.003))/dist);
  return THREE.MathUtils.smoothstep(.95-dist,0,.5);
}
// Il polso non si spezza (Ale, 24/12: «non è una posa naturale, guarda le mani»): la mano segue l'avambraccio e si piega al massimo di «polso».
const nocca=new THREE.Vector3();
function raddrizzaPolso(avam,mano,medio,massimo){
  avam.getWorldPosition(a);mano.getWorldPosition(b);medio.getWorldPosition(nocca);
  a.subVectors(b,a).normalize();nocca.sub(b).normalize();
  const ang=nocca.angleTo(a);if(ang<=massimo)return;
  c.crossVectors(nocca,a);if(c.lengthSq()<1e-8)return;
  qd.setFromAxisAngle(c.normalize(),ang-massimo);mano.getWorldQuaternion(qc).premultiply(qd);mondo(mano,qc);
}
// v2.60: dopo che ogni pezzo del corpo è stato reso fluido (corpo-liscio.js) la mano restava indietro rispetto all'avambraccio che scatta sul tiro: per due
// fotogrammi il polso si piegava di 45 gradi
export function polsiPortiere(C){
  const s=C.portiereVideo,O=C.ossa;if(!(s?.peso>0))return;
  raddrizzaPolso(O.avamD,O.manoD,s.nocche[0],PORTIERE_VIDEO.polso);raddrizzaPolso(O.avamS,O.manoS,s.nocche[1],PORTIERE_VIDEO.polso);
}
// Il gomito sta sotto e di fuori rispetto alla linea fra spalla e mano (Ale, 24/12: «il gomito è messo in modo innaturale»), e il braccio
// ruota su se stesso finché l'avambraccio si piega dalla parte giusta. fuori: verso l'esterno della spalla; peso: quanto conta il bersaglio.
const BRACCIO={D:dati.ossa.indexOf('upperarm_r'),S:dati.ossa.indexOf('upperarm_l')},miraV=new THREE.Vector3(),fuoriV=new THREE.Vector3(),davanti=new THREE.Vector3(),qk=new THREE.Quaternion();
function giraBraccio(brac,avam,mano,bersaglio,riposo,altra,peso){
  brac.getWorldPosition(spalla);avam.getWorldPosition(gomito);mano.getWorldPosition(polso);
  const l1=spalla.distanceTo(gomito),l2=gomito.distanceTo(polso);
  e.copy(bersaglio).sub(spalla);const dist=clamp(e.length(),.12,l1+l2-.002),dir=e.normalize();
  c.copy(gomito).sub(spalla);c.addScaledVector(dir,-c.dot(dir));if(c.lengthSq()<1e-7)c.set(0,-1,0).addScaledVector(dir,dir.y);c.normalize();
  altra.getWorldPosition(fuoriV);fuoriV.subVectors(spalla,fuoriV).normalize().multiplyScalar(.45);fuoriV.y-=1;fuoriV.addScaledVector(dir,-fuoriV.dot(dir)).normalize();
  c.lerp(fuoriV,peso);if(c.lengthSq()<1e-4)c.copy(fuoriV);c.addScaledVector(dir,-c.dot(dir)).normalize();
  const avanti=(l1*l1-l2*l2+dist*dist)/(2*dist),alto=Math.sqrt(Math.max(0,l1*l1-avanti*avanti));
  avam.getWorldQuaternion(qk);d.copy(polso).sub(gomito).normalize();
  b.copy(gomito).sub(spalla).normalize();a.copy(dir).multiplyScalar(avanti).addScaledVector(c,alto).normalize();
  qd.setFromUnitVectors(b,a);brac.getWorldQuaternion(qc).premultiply(qd);
  // giro del braccio sul suo asse: a riposo il gomito si piega in avanti
  davanti.set(1,0,0).applyQuaternion(qa.copy(qc).multiply(qb.copy(riposo).invert()));davanti.addScaledVector(a,-davanti.dot(a)).normalize();
  b.copy(c).multiplyScalar(-1);b.addScaledVector(a,-b.dot(a)).normalize();
  const giro=Math.atan2(e.crossVectors(davanti,b).dot(a),davanti.dot(b))*ease((alto/l1-.08)/.3)*peso;
  qc.premultiply(qd.setFromAxisAngle(a,giro));mondo(brac,qc);
  avam.getWorldPosition(gomito);a.copy(bersaglio).sub(spalla).setLength(dist).add(spalla).sub(gomito).normalize();
  mondo(avam,qc.copy(qk).premultiply(qd.setFromUnitVectors(d,a)));
}
// Il punto della mano segue il busto disegnato, non la direzione del gioco che gira di scatto quando la palla gli passa sopra.
function dalCorpo(R,s,v,verso_){
  R.g.getWorldPosition(a);
  if(verso_<0)return v.sub(a).applyAxisAngle(SU,-s.fronte);
  return v.applyAxisAngle(SU,s.fronte).add(a);
}
// Una mano non passa dall'altra parte del petto e non finisce dentro il corpo: sotto la testa sta davanti di almeno «avanti» metri.
// incrocia (v2.60): sulla palombella la mano opposta ci va, ma solo sopra la testa.
function davantiAlPetto(v,lato,V,quanto,incrocia=0){
  if(v.z*lato<-V.mezzo)v.z+=(-V.mezzo*lato-v.z)*quanto*(1-incrocia*ease((v.y-V.palombella.quota+.15)/.15));
  const largo=1-ease((v.z*lato-.2)/.2),sotto=1-ease((v.y-.75)/.2),x=V.avanti*largo*sotto;if(largo*sotto>0&&v.x<x)v.x+=(x-v.x)*quanto;
}
function allungaBraccio(R,C,s,lato,peso,tuffo,corpo,gomiti=peso){
  const V=PORTIERE_VIDEO,x=lato===1?'D':'S',O=C.ossa,brac=O['brac'+x],avam=O['avam'+x],mano=O['mano'+x],presa=C.prese[x],medio=s.nocche[lato===1?0:1];
  if(!presa)return;
  if(peso>.001){
    // dove deve andare il palmo: gira attorno alla spalla restando disteso, non taglia dritto verso il corpo
    presa.getWorldPosition(presaV);brac.getWorldPosition(spalla);presaV.sub(spalla);meta.sub(spalla);
    const da=presaV.length(),fino=meta.length();qd.setFromUnitVectors(presaV.normalize(),d.copy(meta).normalize());
    meta.copy(presaV).applyQuaternion(qa.copy(UNO).slerp(qd,peso)).multiplyScalar(da+(fino-da)*peso).add(spalla);presa.getWorldPosition(presaV);
    if(corpo){      // il corpo va con il braccio: si allunga verso la palla lontana e resta un passo indietro da quella vicina, a braccio disteso
      brac.getWorldPosition(spalla);avam.getWorldPosition(gomito);mano.getWorldPosition(polso);
      const portata=spalla.distanceTo(gomito)+gomito.distanceTo(polso)+presaV.distanceTo(polso);e.copy(meta).sub(spalla);
      const largo=Math.hypot(e.x,e.z),passo=q=>Math.sqrt(Math.max(0,q*q*portata*portata-e.y*e.y));
      const manca=largo>passo(.97)?Math.min(V.slancio,largo-passo(.97)):-tuffo*Math.min(V.indietro,Math.max(0,passo(V.braccio)-largo));
      if(largo>1e-4){R.g.position.x+=e.x/largo*manca*peso;R.g.position.z+=e.z/largo*manca*peso;}
      if(e.y>portata*.95)R.g.position.y+=Math.min(.12,e.y-portata*.95)*peso;
      R.g.updateWorldMatrix(true,true);
    }
    // la mano segue l'avambraccio: il palmo si sposta con lei, pochi passi bastano per arrivare sul punto
    for(let giro=0;giro<4;giro++){
      presa.getWorldPosition(presaV);mano.getWorldPosition(polso);d.copy(meta).sub(presaV).add(polso);
      giraBraccio(brac,avam,mano,miraV.copy(d),s.nodi[BRACCIO[x]].riposo,O['brac'+(lato===1?'S':'D')],gomiti);raddrizzaPolso(avam,mano,medio,V.polso);
    }
  }else raddrizzaPolso(avam,mano,medio,V.polso);
}
// v2.31: porta un palmo su un punto (mondo) con lo stesso braccio della parata, gomito in basso e polso dritto (due-mani-vista.js); gomiti (v2.62): quanto il gomito
// va in basso, 0 = resta dalla parte dov'è
export function portaPalmo(R,lato,punto,peso,gomiti=peso){ const C=R.corpo,s=C?.portiereVideo;if(!s)return;meta.copy(punto);allungaBraccio(R,C,s,lato,peso,0,false,gomiti); }
// Dita: unite e distese quando la mano rema, aperte e distese nella mano che va sulla palla (come nel video, da 28,6 s).
// fotogramma da cui la mano che va sulla palla si apre
const APRE_DITA={tuffo:9,alta:6,due:10,bassa:9,palombella:13,attesa:6};
const maniForma={chiusura:{D:{altre:0,indice:0,forma:'pugno'},S:{altre:0,indice:0,forma:'pugno'}},base:'rema',sistema:null};
const visuali={hip:'bacino',head:'testa',sR:'bracD',sL:'bracS',eR:'avamD',eL:'avamS',hR:'manoD',hL:'manoS',kR:'gambaD',kL:'gambaS',fR:'piedeD',fL:'piedeS'};

// J: le giunture disegnate (Jv), aggiornate dal modello. impegnato: ha la palla, passa o cambia; braccia: le alza su una finta (le
// disegna il gioco, le gambe restano quelle del video).
export function applicaPortiereVideo(R,p,T,J,dt,{impegnato=false,braccia=false,tiene=false,prepara=false}={}){
  const C=R.corpo,s=C?.portiereVideo;p.giroVista=0;if(!s||!p.isGK)return false;
  const chi=p.uid+'|'+p.num;if(s.chi!==chi||s.scheda!==p.scheda){azzera(s);s.chi=chi;s.scheda=p.scheda;}
  const V=PORTIERE_VIDEO,libero=!impegnato&&!p.excluded&&!p.uscendo&&(T.oriz||0)<.25&&Math.abs(p.x-ownGoalX(p.team))<V.attesa.vicino;
  // Un portiere non dà le spalle al campo (Ale, 24/12): se la palla gli finisce dietro o di fianco il busto si ferma a «spalle» e gira la testa
  // Anche quando raccoglie una palla caduta fra sé e la porta: gira il corpo intero, palla in mano compresa (p.giroVista per la palla disegnata).
  R.g.getWorldQuaternion(qg);let vero=versoTesta(qg);const campo=p.team.dir>0?0:Math.PI,vicino_=Math.abs(p.x-ownGoalX(p.team))<V.attesa.vicino;
  tiene=tiene&&vicino_&&!p.excluded&&!p.uscendo&&(T.oriz||0)<.25;
  if(tiene&&s.gira===0)s.fronte=vero+angolo(s.fronte-vero)*(s.pronta?ease(s.peso):0);
  // v1.88: riparte a nuoto verso una palla che gli è caduta alle spalle. Il corpo intero parte da dov'è e si gira a «volta»: prima, sfumando
  // il movimento del video, faceva mezzo giro in due fotogrammi
  const volgeva=s.volge;s.volge=!tiene&&vicino_&&!p.excluded&&!p.uscendo&&!impegnato&&(T.oriz||0)>.02&&!p.tentativoPortiere?.attiva&&(s.pronta||s.volge&&Math.abs(angolo(s.fronte-vero))>.02);
  s.gira=tiene?1:s.volge?Math.min(1,s.gira+dt/V.volge):volgeva&&Math.abs(angolo(s.fronte-vero))<.05?0:Math.max(0,s.gira-dt/V.raccoglie);
  const bx=ball.x-p.x,bz=ball.z-p.z,lontana=Math.hypot(bx,bz);
  // guarda la palla, da vicino (sopra la testa, addosso) tiene l'ultima direzione
  if(!s.pronta||s.guarda===null||tiene)s.guarda=vero;else if(lontana>V.vede)s.guarda=Math.atan2(-bz,bx);
  const storto=angolo(s.guarda-campo);
  if(Math.abs(storto)<2.4)s.dalla=Math.sign(storto)||1;
  // battuto in tuffo: il busto resta com'era alla partenza. La palla gli passa dietro ed è lo sguardo a seguirla, non il corpo (v1.86)
  const voluto=s.volge?vero:s.battuto&&s.fronteTuffo!==null?s.fronteTuffo:campo+(Math.abs(storto)<V.spalle?storto:V.spalle*(s.dalla||1)),manca=angolo(voluto-s.fronte);
  s.fronte=s.pronta||s.gira>0?s.fronte+clamp(manca*(1-Math.exp(-dt*14)),-V.volta*dt,V.volta*dt):voluto;
  if(s.gira>0){
    p.giroVista=angolo(s.fronte-vero)*ease(s.gira);R.g.rotateOnWorldAxis(SU,p.giroVista);R.g.updateWorldMatrix(true,true);
    R.g.getWorldQuaternion(qg);vero=versoTesta(qg);
  }
  const letto=avanza(s,p,dt,libero,braccia),peso=ease(s.peso)*(1-ease(T.oriz||0));
  if(peso<1e-4){s.pronta=false;s.mani.D=s.mani.S=0;return false;}
  const scivola=ease(s.scivola),tuffo=ease(s.tuffo),alta=ease(s.alta),alto=peso*(1-ease(s.centro)*(1-tuffo)*(1-ease((Math.abs(storto)-V.spalle)/.5))*(1-ease((Math.abs(angolo(s.fronte-vero))-.5)/.5))),parata=ease(s.parata);
  const [quota,largo,lungo]=componi(s,p,dt,angolo(s.guarda-s.fronte)),torce=s.fronte-vero,fianco=largo*Math.cos(torce)-lungo*Math.sin(torce),avanti=lungo*Math.cos(torce)+largo*Math.sin(torce);
  if(tuffo>0&&p.tentativoPortiere?.attiva){R.g.position.x+=(p.x-R.g.position.x)*tuffo;R.g.position.z+=(p.z-R.g.position.z)*tuffo;R.g.updateWorldMatrix(true,true);}
  R.g.getWorldQuaternion(qg).multiply(qf.setFromAxisAngle(SU,torce));
  const O=C.ossa;
  for(const n of s.nodi){
    const w=n.gamba?peso:alto;if(w<=0)continue;
    qa.copy(s.uscita[n.index]).multiply(n.riposo).premultiply(qg);
    n.osso.parent.getWorldQuaternion(qp).invert();qa.premultiply(qp).normalize();n.osso.quaternion.slerp(qa,w);if(CLAVICOLA.test(n.osso.name))apriSchiena(n.osso,O[n.osso.name.endsWith('_r')?'bracD':'bracS'],V.scapole);
  }
  // spalle: nell'attesa e nella scivolata alla quota del video, nella parata dove le mette il gioco; il bacino sale al massimo come nel video
  const pv=O.bacino.position,vx=(J.sL[0]+J.sR[0])/2,vy=(J.sL[1]+J.sR[1])/2,vz=(J.sL[2]+J.sR[2])/2,k=alto*(1-parata);
  pv.set(0,0,0);O.bracD.getWorldPosition(a);O.bracS.getWorldPosition(b);a.add(b).multiplyScalar(.5);C.radice.worldToLocal(a);
  pv.set(-(vz+(fianco-vz)*k)/C.scala-a.x,(vy+(quota-vy)*k)/C.scala-a.y,(vx+(avanti-vx)*k)/C.scala-a.z);
  // la testa resta ferma mentre le gambe pedalano: è il corpo che si muove sotto
  const calma=k*(1-scivola)*(1-alta)*V.testa.ferma;
  O.testa.getWorldPosition(a);R.g.worldToLocal(a);
  if(!s.postoPronto||calma<.02){s.testaPosto.copy(a);s.postoPronto=true;}else s.testaPosto.lerp(a,1-Math.exp(-dt*V.testa.segue));
  if(calma>.02){a.sub(s.testaPosto).multiplyScalar(-calma/C.scala);pv.x-=a.z;pv.y+=a.y;pv.z+=a.x;}
  // v2.24: sale con il braccio di chi tira (prepara). Partita la palla la quota in più se ne va piano mentre comincia la parata: tolta di colpo, la testa
  // scendeva di 5 cm e poi risaliva
  s.prepara=verso(s.prepara||0,prepara&&libero?1:0,dt/(prepara?V.prepara.sale:V.prepara.scende));
  const sale=V.prepara.su*ease(s.prepara)*alto;
  pv.y+=sale/VIS/C.scala;
  const limite=V.bacinoAttesa+Math.max((V.bacino-V.bacinoAttesa)*Math.max(tuffo,scivola,alta)*peso,RILANCIO_PORTIERE.quota*(T.rilancio||0))+sale;      // v2.17: chi rilancia subito dopo la presa sale già mentre la posa del video se ne va
  O.bacino.getWorldPosition(a);if(a.y>limite){a.y=limite;O.bacino.parent.worldToLocal(a);pv.copy(a);}
  // mani della parata sul volume che ferma la palla; finita la parata il braccio torna da dove si trova
  const t=T.parataSagoma&&p.tentativoPortiere?.attiva&&p.tentativoPortiere===T.parataSagoma?T.parataSagoma:null,cambia=!!t&&!t.dueMani&&s.sceltaMano===t&&s.mano===-t.latoMano,attiva=t?(cambia?s.mano:t.latoMano)||1:s.versoTuffo||1,aperta=t&&(t.fine===undefined||game.time-t.fine<V.tocco);
  const pronto=aperta&&letto&&Number.isFinite(t.reazione)?V.anticipo*ease((t.tempoVolo-t.voloInizio)/Math.max(.05,t.reazione)):0,q=aperta?Math.max(pronto,ease((t.progresso||0)/.9)):0;
  // v1.86 (Ale: «il braccio rimane bloccato e si sovrappone con il corpo e la faccia»): la mano del gioco gira con il portiere che segue la
  // palla in porta e finiva sopra la testa. Se è battuto il braccio finisce il tuffo del video e va verso la palla solo se gli è vicina.
  const cerca=!s.battuto?1:s.persa===t?0:1-Math.max(tuffo,alta);
  for(const lato of [attiva,-attiva]){
    // v2.60: nell'affondo basso l'altra mano resta giù a spingere, come nel video: non insegue la palla già parata girando la spalla oltre misura
    const x=lato===1?'D':'S',ferma=lato!==attiva&&(cambia||s.modo==='tuffo'&&s.clip==='bassa'&&!t?.dueMani);let voluto=0;
    if(t){const vicino=ferma?0:bersaglioMano(T,cambia?-lato:lato)*(aperta?1:0);voluto=ferma?0:Math.max(1-alto,vicino,letto&&(lato===attiva||t.dueMani)?q*cerca:0);if(voluto>0)dalCorpo(R,s,s.prese[x].copy(meta),-1);}
    s.mani[x]=Math.max(voluto,s.mani[x]-dt/V.mani);
    meta.copy(s.prese[x]);davantiAlPetto(meta,lato,V,1-ease(s.centro)*(1-tuffo),s.clip==='palombella'&&lato===attiva?tuffo:0);dalCorpo(R,s,meta,1);allungaBraccio(R,C,s,lato,ease(s.mani[x])*(t?1:peso),lato===attiva&&!t?.dueMani?tuffo:0,lato===attiva);nonIncrocia(O['brac'+x],O['avam'+x],lato);
  }
  s.guida=verso(s.guida,s.modo==='attesa'||(s.modo==='scivolata'?s.clipScivola==='lunga':s.clip!=='tuffo'&&s.clip!=='alta')?1:0,dt/V.raccordo.attesa);
  for(const [coscia,gamba,piede,punta] of [[O.cosciaD,O.gambaD,O.piedeD,O.puntaD],[O.cosciaS,O.gambaS,O.piedeS,O.puntaS]]){
    if(s.guida>0)anca(O.bacino,coscia,gamba,piede,coscia===O.cosciaD?'D':'S',s.guida*Math.min(1,peso*2.5));
    piede.getWorldQuaternion(qi);
    const c1=abbassa(coscia,gamba,V.ginocchio),c2=abbassa(gamba,piede,V.piede);if(c1||c2)mondo(piede,qi);
    caviglia(gamba,piede,punta);
    punta.quaternion.slerp(punta===O.puntaD?C.riposo.puntaD:C.riposo.puntaS,peso);
  }
  // mani
  maniForma.sistema=s.sistema;
  for(const n of s.dita){
    const aperta=(tuffo+alta*(1-tuffo))*(s.versoTuffo===(n.dito.lato==='D'?1:-1)||alta>0&&s.due?ease((s.faseTuffo-APRE_DITA[s.clip])/3):0);
    maniForma.base='rema';formaDito(maniForma,n,qa);
    if(aperta>0){maniForma.base='aperta';qa.slerp(formaDito(maniForma,n,qb),aperta);}
    n.osso.quaternion.slerp(qa,alto);
  }
  R.g.updateWorldMatrix(true,true);
  for(const [key,osso]of Object.entries(visuali)){O[osso].getWorldPosition(a);R.g.worldToLocal(a);J[key][0]=a.x;J[key][1]=a.y;J[key][2]=a.z;}
  C.schiena.at(-1).getWorldPosition(a);R.g.worldToLocal(a);J.chest[0]=a.x;J.chest[1]=a.y;J.chest[2]=a.z;
  return true;
}
