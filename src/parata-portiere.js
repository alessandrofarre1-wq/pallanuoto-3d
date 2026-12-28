// Sagoma e tentativo del portiere: stessi punti per urti e disegno.
// Nessuna lettura del rig, della qualità grafica o del caso: il sorteggio è un input.
import { G, HL, VIS } from './costanti.js';
import { DUE_MANI, PARATA_PORTIERE as P, PALOMBELLA_PORTIERE as L, pesata } from './taratura.js';
import { pianoPalombella } from './palombella-portiere.js';
import { tempoReazione } from './decisione-parata.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ease=x=>{const q=clamp(x,0,1);return q*q*(3-2*q);};
// v1.60: spinta e arrivo brevi, in mezzo velocità piena. La punta è 1,25 volte la media (con «ease» era 1,5): stessa mano, prima sulla palla.
const scatto=x=>{const q=clamp(x,0,1),a=.15,b=.25,v=1/(1-(a+b)/2);
  return q<a?v*q*q/(2*a):q<1-b?v*(q-a/2):1-v*(1-q)*(1-q)/(2*b);};
const GIUNTI=['hip','chest','head','sR','sL','eR','eL','hR','hL'];
const TORACE=[.25,.65,1];
const OSSA_BRACCIA=[['sR','eR'],['sL','eL'],['eR','hR'],['eL','hL']];
const CATENE_BRACCIA=[['sR','hR','eR',1],['sL','hL','eL',-1]];
const PRONTO={hip:[-.06,Math.max(-.22/VIS,-.5),0],chest:[.02,.04,0],head:[.05,.26,0],
  sR:[.02,.04,.2],sL:[.02,.04,-.2],hR:[.26,.14,.44],hL:[.26,.14,-.44]};
const nuovoVettore=()=>[0,0,0];
const punto=(v,x,y,z)=>{v[0]=x;v[1]=y;v[2]=z;return v;};
// Raggi tarati sul rig precedente aVIS1,45: seguono il corpo, non la porta.
const nuovaSfera=(parte,raggio)=>({centro:nuovoVettore(),raggio:raggio*VIS/1.45,parte});
const nuoveSfere=()=>[
  ...Array.from({length:3},()=>nuovaSfera('torace',.23)),nuovaSfera('testa',.19),
  ...Array.from({length:10},()=>nuovaSfera('braccio',.07)),
  ...Array.from({length:10},()=>nuovaSfera('braccio',.08)),
  nuovaSfera('mano',.085),nuovaSfera('mano',.085)
];
const copiaGiunti=J=>Object.fromEntries(GIUNTI.map(k=>[k,J[k].slice()]));

// Stessa catena a due segmenti delle pose, con estensione limitata prima del gomito.
// Il risultato è numerico e non dipende da un osso Three.js già aggiornato.
function braccio(S,H,E,lato){
  let x=H[0]-S[0],y=H[1]-S[1],z=H[2]-S[2],d=Math.hypot(x,y,z)||.001;
  x/=d;y/=d;z/=d;d=clamp(d,.03,.586);
  const a=(.30*.30-.29*.29+d*d)/(2*d),h=Math.sqrt(Math.max(0,.30*.30-a*a));
  const k=-.3*y+lato*z;let px=-x*k,py=-.3-y*k,pz=lato-z*k;
  let n=Math.hypot(px,py,pz);if(n<.001){px=0;py=-1;pz=0;n=1;}
  punto(E,S[0]+x*a+px/n*h,S[1]+y*a+py/n*h,S[2]+z*a+pz/n*h);
  punto(H,S[0]+x*d,S[1]+y*d,S[2]+z*d);
}
function orientamento(gk){
  const n=Math.hypot(gk.fx||0,gk.fz||0);
  return n>1e-9?[gk.fx/n,gk.fz/n]:[-(gk.team?.dir||1),0];
}
// v1.60: di solito aspetta con le mani basse. Chi abbocca a una finta scatta su con le braccia alte e poi torna basso (P.abbocca,
// da gk.abboccaT in regole.js doFake): è il momento in cui si può tirare sotto il braccio (varianti-tiro.js). 0 = basse, 1 = alte.
export function bracciaAbboccate(gk,ora){
  const u=ora-(gk.abboccaT??-9),A=P.abbocca;
  return u<0||u>=A.fino?0:ease(u/A.su)*(1-ease((u-A.tiene)/(A.fino-A.tiene)));
}
// Il portiere può abbassare e aprire i palmi solo quando è già uscito davvero
// dai pali, davanti a un portatore vicino. Non contiene informazioni sul tiro.
export function aperturaUscitaPortiere(gk,portatore){
  if(!portatore||portatore.team===gk.team||portatore.isGK)return 0;
  const dir=gk.team?.dir;
  if(!dir)return 0;
  const avanti=HL+dir*gk.x,dx=(portatore.x-gk.x)*dir;
  if(dx<=0)return 0;
  return ease((avanti-.95)/.85)*ease((8-Math.hypot(dx,portatore.z-gk.z))/3.5);
}
function mondo(out,v,gk,c,s){
  return punto(out,gk.x+VIS*(v[0]*c-v[2]*s),VIS*v[1],gk.z+VIS*(v[0]*s+v[2]*c));
}
function aggiornaSagoma(t,gk){
  const c=t.fx,s=t.fz,J=t.giunti,S=t.sfere;
  const A=t._a,B=t._b;
  for(let i=0;i<3;i++){
    const k=TORACE[i];
    punto(A,J.hip[0]+(J.chest[0]-J.hip[0])*k,J.hip[1]+(J.chest[1]-J.hip[1])*k,J.hip[2]+(J.chest[2]-J.hip[2])*k);
    mondo(S[i].centro,A,gk,c,s);
  }
  mondo(S[3].centro,J.head,gk,c,s);S[3].centro[1]+=.03*VIS/1.45;
  let idx=4;
  for(const [da,a] of OSSA_BRACCIA){
    mondo(A,J[da],gk,c,s);mondo(B,J[a],gk,c,s);
    for(let i=0;i<5;i++){
      const u=i/4;
      punto(S[idx++].centro,A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u,A[2]+(B[2]-A[2])*u);
    }
  }
  mondo(S[24].centro,J.hR,gk,c,s);mondo(S[25].centro,J.hL,gk,c,s);
}
const durataGesto=t=>t.durataBraccio*(t.riuscita?1:1.2);
// Quando parte il braccio: subito dopo la reazione; sulla palombella (v1.77) in tempo per trovarsi pronto quando la palla arriva.
const partenza=t=>t.piano?t.parte??Math.max(t.reazione,t.arrivo-durataGesto(t)-L.anticipo):t.reazione;
const letturaGk=gk=>({posizione:clamp((pesata(gk.s?.pos??70)-40)/59,0,1),stamina:clamp(gk.stamina??1,0,1)});
// v1.77: la palombella si guarda per tutto il volo. Finché il braccio è giù sceglie il punto migliore; poi il corpo resta lì e la mano
// continua a seguire la palla.
const MANI=new Set(['hR','hL']),GOMITI=new Set(['eR','eL']);
function seguiPalombella(t,gk,B){
  const tempo=Math.max(0,(B.flightT||0)-t.voloInizio);
  if(t.parte===undefined&&tempo>=partenza(t))t.parte=tempo;
  const piano=pianoPalombella(gk,B,{...letturaGk(gk),attesa:Math.max(0,t.reazione-tempo),corpoX:t.parte===undefined?null:t.piano.corpoX});
  if(!piano)return;
  if(t.parte===undefined)t.arretra=Math.max(t.arretra,piano.arretra);
  t.piano=piano;t.arrivo=tempo+piano.t;punto(t.bersaglio,piano.x,piano.y,piano.z);t.bersaglioLetto=t.riuscita?null:t.bersaglio;
}
function disegnaTentativo(t,gk,B){
  const tempo=Math.max(0,(B.flightT||0)-t.voloInizio),n=Math.hypot(gk.fx||0,gk.fz||0);
  const c=n>1e-9?gk.fx/n:-(gk.team?.dir||1),s=n>1e-9?gk.fz/n:0;t.fx=c;t.fz=s;
  if(t.inAttesaLettura){
    const su=t.rialzo||0;      // v2.29, solo nel rigore: la gambata alza il busto, le mani restano sull'acqua
    for(const key of GIUNTI)for(let i=0;i<3;i++)t.giunti[key][i]=t.giuntiInizio[key][i]+(i===1&&su?su*(MANI.has(key)?.25:GOMITI.has(key)?.6:1):0);
    if(t.rialzo!==undefined)t.lift=t.liftAttesa+su;
    aggiornaSagoma(t,gk);return;
  }
  // Un'anticipazione sbagliata porta peso e braccio sul lato letto male:
  // rallentare soltanto verso il bersaglio giusto copriva ancora le quadrelle.
  // La sagoma rimane sempre un ostacolo, anche quando il portiere è spiazzato.
  // Congelare il bersaglio letto evita di invertirlo di nuovo mentre scivola.
  // v1.28 (Ale: «sulla palomba il portiere si sposta completamente dalla traiettoria, ma non deve essere così»): la palombella si
  // vede salire, non c'è un lato da indovinare. Chi non ci arriva torna verso la palla e allunga il braccio, ma resta corto
  // (lo stesso arrivo ridotto del tentativo sbagliato); prima andava dal lato opposto come su un tiro letto male.
  // v1.60 (Ale: «quando parte il tiro lascia scoperta la porta»): dal lato opposto va solo chi è stato ingannato. Chi legge tardi si
  // butta dalla parte della palla, ma parte dopo e non ci arriva.
  if(!t.riuscita&&!t.bersaglioLetto){
    const lato=t.lob||!t.ingannato?0:-(t.bersaglio[0]-gk.x)*s+(t.bersaglio[2]-gk.z)*c;
    // v1.77: lo spiazzato va dalla parte della palla, ma il suo tuffo finisce prima («corto» m).
    const manca=t.spiazzato?-Math.sign(-(t.bersaglio[0]-gk.x)*s+(t.bersaglio[2]-gk.z)*c)*P.spiazzato.corto:-2*lato;
    t.bersaglioLetto=[t.bersaglio[0]-manca*s,t.bersaglio[1],t.bersaglio[2]+manca*c];
  }
  const bersaglio=t.riuscita?t.bersaglio:t.bersaglioLetto;
  const dx=bersaglio[0]-gk.x,dz=bersaglio[2]-gk.z;
  const lz=clamp((-dx*s+dz*c)/VIS,-1.25/VIS,1.25/VIS),ly=clamp(bersaglio[1],.12,1.5)/VIS;
  // Anche una risposta fortunata richiede un tempo fisico per muovere il braccio.
  const durata=durataGesto(t);
  const via=partenza(t),q=scatto((tempo-via)/durata),arrivo=q*(t.riuscita?1:t.piano?(t.piano.fuori?0:L.corto):t.ingannato||t.lob?P.arrivoIngannato:P.arrivoTardi);
  const alto=t.gesto==='sopraTesta'||t.gesto==='alto',basso=t.gesto==='basso'||t.gesto==='uscitaBassa';
  const salita=ease((tempo-(t.piano?Math.max(t.reazione*.4,via-P.salita*.6):t.reazione*.4))/P.salita);
  const quotaBusto=t.quotaBusto-(t.piano?L.basso/VIS*t.arretra:0);
  const lift=t.liftInizio+(quotaBusto-t.liftInizio)*salita+(alto?.055:basso?-.105:0)*arrivo;
  const lean=t.leanInizio*(1-ease(tempo/.18))+clamp(lz/.7,-1,1)*arrivo*P.inclinazione,J=t.giunti;
  t.progresso=arrivo;t.lift=lift;t.lean=lean;
  punto(J.hip,-.06,Math.max(-.22/VIS,-.6+lift),lean*.05);
  punto(J.chest,.02,-.06+lift,lean*.38);punto(J.head,.05,.16+lift,lean*.44);
  punto(J.sR,J.chest[0],J.chest[1],J.chest[2]+.2);
  punto(J.sL,J.chest[0],J.chest[1],J.chest[2]-.2);
  if(t.giuntiInizio){
    const k=ease(tempo/.08);
    for(const key of ['hip','chest','head','sR','sL'])for(let i=0;i<3;i++)J[key][i]=t.giuntiInizio[key][i]+(J[key][i]-t.giuntiInizio[key][i])*k;
  }
  const due=t.dueMani||t.ricaduta,uscita=t.gesto==='uscitaBassa';
  for(const [spalla,mano,gomito,lato] of CATENE_BRACCIA){
    const S=J[spalla],H=J[mano],attiva=lato===t.latoMano||due;
    const k=arrivo,z=attiva?lz+(due?.09*lato:0):S[2]+.40*lato;
    const inizio=t.giuntiInizio,px=inizio?inizio[mano][0]-inizio[spalla][0]:.14,
      py=inizio?inizio[mano][1]-inizio[spalla][1]:.34,pz=inizio?inizio[mano][2]-inizio[spalla][2]:.36*lato;
    const avanti=attiva?(uscita?.46:t.piano?clamp((dx*c+dz*s)/VIS,.02,.42):t.dueMani?DUE_MANI.avanti:.24):(uscita?.32:.12),quota=attiva?ly:Math.min(S[1]-.06,.14);
    punto(H,S[0]+px+(avanti-S[0]-px)*k,S[1]+py+(quota-S[1]-py)*k,S[2]+pz+(z-S[2]-pz)*k);
    braccio(S,H,J[gomito],lato);
  }
  aggiornaSagoma(t,gk);
}
function copiaSfere(da,a){
  for(let i=0;i<da.length;i++){
    const d=da[i],b=a[i];punto(b.centro,d.centro[0],d.centro[1],d.centro[2]);b.raggio=d.raggio;
  }
}
// L'IK e l'inclinazione del busto curvano il percorso: la sola distanza fra
// estremi sottostimerebbe la velocità. Una breve stima numerica al lancio allunga
// la durata finché anche quel percorso rispetta il limite, senza dipendere dai
// fotogrammi che verranno disegnati. Nel passo ordinario non c'è questa scansione.
function limitaVelocita(t,gk,B){
  const prova={...B},margine=P.velocitaMano*.95;
  for(let giro=0;giro<4;giro++){
    // Dopo questi raccordi le mani sono ferme: includere mezzo secondo anche
    // per un gesto breve diluiva i picchi dell'IK in corde di oltre 5 ms.
    const fine=Math.max(.18,t.reazione*.4+P.salita,partenza(t)+durataGesto(t)),dt=fine/96;
    prova.flightT=t.voloInizio;disegnaTentativo(t,gk,prova);
    const r=t.sfere[24].centro.slice(),l=t.sfere[25].centro.slice(),picchi=[];let massimo=0;
    for(let i=1;i<=96;i++){
      prova.flightT=t.voloInizio+i*dt;disegnaTentativo(t,gk,prova);
      let velocita=0;
      for(const [idx,prima] of [[24,r],[25,l]]){
        const v=t.sfere[idx].centro;
        velocita=Math.max(velocita,Math.hypot(v[0]-prima[0],v[1]-prima[1],v[2]-prima[2])/dt);
        punto(prima,v[0],v[1],v[2]);
      }
      massimo=Math.max(massimo,velocita);picchi.push({i,velocita});
    }
    // Raffina soltanto i tre intervalli più veloci e i loro vicini: il cambio
    // di direzione del palmo può essere più rapido della corda iniziale.
    // Al massimo 178 pose per giro, tutte al lancio e mai nel passo fisico.
    const intervalli=new Set();
    for(const {i} of picchi.sort((a,b)=>b.velocita-a.velocita).slice(0,3)){
      for(let j=Math.max(1,i-1);j<=Math.min(96,i+1);j++)intervalli.add(j);
    }
    for(const i of intervalli){
      prova.flightT=t.voloInizio+(i-1)*dt;disegnaTentativo(t,gk,prova);
      punto(r,...t.sfere[24].centro);punto(l,...t.sfere[25].centro);
      for(let j=1;j<=8;j++){
        prova.flightT=t.voloInizio+(i-1+j/8)*dt;disegnaTentativo(t,gk,prova);
        for(const [idx,prima] of [[24,r],[25,l]]){
          const v=t.sfere[idx].centro;
          massimo=Math.max(massimo,Math.hypot(v[0]-prima[0],v[1]-prima[1],v[2]-prima[2])*8/dt);
          punto(prima,v[0],v[1],v[2]);
        }
      }
    }
    t.velocitaMassimaStimata=massimo;
    if(massimo<=margine)break;
    t.durataBraccio*=massimo/margine*1.02;
  }
}

export function stimaArrivoPortiere(gk,B,fronte=.35){
  const [c,s]=orientamento(gk),vel=(B.vx||0)*c+(B.vz||0)*s;
  const distanza=(gk.x+c*fronte-B.x)*c+(gk.z+s*fronte-B.z)*s;
  const residuo=vel<-.001?clamp(distanza/vel,.001,1.5):.25;
  return {residuo,bersaglio:[B.x+(B.vx||0)*residuo,B.y+(B.vy||0)*residuo-G*.5*residuo*residuo,B.z+(B.vz||0)*residuo]};
}
// In partita B è lo snapshot ricostruito dalle due osservazioni visibili,
// non la palla viva con velocità e destinazione note al simulatore.
export function creaTentativoPortiere(gk,B,{probabilita,caso,time,ritardoFinta=0,precedente=null,osservazioneAssorbita=0,lob=false,consentiDueMani=true,largoDueMani=0,ricaduta=false,ingannato=true,spiazzato=false,tempi}){
  let {residuo,bersaglio}=stimaArrivoPortiere(gk,B);
  const rif=clamp((pesata(gk.s?.rif??70)-40)/59,0,1),stamina=clamp(gk.stamina??1,0,1);
  const valido=precedente?.attiva&&precedente.gid===gk.uid&&precedente.num===gk.num&&precedente.scheda===gk.scheda&&
    time>=precedente.time&&time-precedente.time<=.5;
  const [c,s]=orientamento(gk),apertura=valido?precedente.aperturaUscita||0:0;
  const velocitaFrontale=(B.vx||0)*c+(B.vz||0)*s;
  const passo=clamp((residuo-.07)*2.5,0,.8)*apertura;
  const anticipata=apertura>.2&&velocitaFrontale<-.5?stimaArrivoPortiere(gk,B,.52+passo):null;
  // La discesa effettivamente vista basta per attaccare la palla prima del
  // contatto con l'acqua. Non distinguiamo uno schizzo programmato da un tiro basso.
  const successo=caso<clamp(probabilita||0,0,1);
  const uscita=successo&&anticipata&&B.vy-G*anticipata.residuo<-.3&&anticipata.bersaglio[1]>.025&&anticipata.bersaglio[1]<.37&&
    Math.abs(-(anticipata.bersaglio[0]-gk.x)*s+(anticipata.bersaglio[2]-gk.z)*c)<1.02;
  if(uscita)({residuo,bersaglio}=anticipata);
  const reazione=Math.max(0,tempoReazione(rif,stamina,tempi)+clamp(ritardoFinta,0,.15)-Math.max(0,osservazioneAssorbita));
  const piano=lob?pianoPalombella(gk,B,{...letturaGk(gk),attesa:reazione}):null;
  if(piano){residuo=piano.t;bersaglio=[piano.x,piano.y,piano.z];}
  // Sulla palombella il lato è quello che resta da coprire con la mano dopo essersi spostato con il corpo.
  const corpoX=piano?piano.corpoX:gk.x,corpoZ=piano?piano.corpoZ:gk.z;
  const laterale=-(bersaglio[0]-corpoX)*s+(bersaglio[2]-corpoZ)*c,distLato=Math.abs(laterale);
  const gesto=ricaduta?'ricaduta':uscita?'uscitaBassa':bersaglio[1]>.59&&distLato<.30?'sopraTesta':
    bersaglio[1]>.55?'alto':bersaglio[1]<.30?'basso':'laterale';
  // v1.60: sulla palla addosso anche chi è stato ingannato resta davanti alla palla, non si toglie dalla porta.
  ingannato=ingannato&&distLato>P.addosso[1];spiazzato=spiazzato&&!successo&&!lob&&distLato>P.addosso[1];
  const latoMano=distLato<.035?(gk.mano==='S'?-1:1):Math.sign(laterale)*(successo||lob||!ingannato?1:-1);
  const velocitaLaterale=-(gk.vx||0)*s+(gk.vz||0)*c;
  const stabile=Math.abs(velocitaLaterale)<.95&&ritardoFinta<.055&&stamina>.40;
  // v2.31 (Ale: «una goduria per chi para»): va con tutte e due le mani chi è dietro la palla, fermo e con il tempo per farlo; più spesso chi ha più
  // Posizione. Nel rigore lo decide chi para: slancio nel verde con il cerchio non troppo verso il palo («largoDueMani»).
  const dueMani=!ricaduta&&consentiDueMani&&successo&&!uscita&&(largoDueMani?distLato<largoDueMani:distLato<DUE_MANI.lato&&stabile&&
    caso/probabilita<DUE_MANI.quante[0]+(DUE_MANI.quante[1]-DUE_MANI.quante[0])*clamp((pesata(gk.s?.pos??70)-40)/59,0,1));
  const t={gid:gk.uid,num:gk.num,scheda:gk.scheda,attiva:true,time,timeInizio:time,tempoVolo:Math.max(0,B.flightT||0),
    probabilita:clamp(Number.isFinite(probabilita)?probabilita:0,0,1),riuscita:caso<clamp(Number.isFinite(probabilita)?probabilita:0,0,1),lob:!!lob,ingannato:!!ingannato,spiazzato:!!spiazzato,
    gesto,latoMano,dueMani,ricaduta,passoUscita:uscita?passo:0,aperturaUscita:apertura,xUscita:valido?precedente.xUscita:gk.x,
    arrivoStimato:Math.max(0,B.flightT||0)+residuo,
    // L'acquisizione visiva fa già parte della risposta: il tiro libero non
    // paga una seconda reazione dopo il campione iniziale a60Hz.
    reazione,
    durataBraccio:P.durataMinima,
    // Sopra la testa si sale quanto serve: la palla va presa con le mani, non con il viso. Da vicino manca il tempo e il corpo fa muro.
    quotaBusto:ricaduta?.16:gesto==='sopraTesta'&&residuo>.28?clamp((bersaglio[1]-.36)/VIS-.16,.2,P.quotaBusto+.04):P.quotaBusto,
    liftInizio:valido?precedente.lift:.18,leanInizio:valido?precedente.lean:0,
    giuntiInizio:valido?copiaGiunti(precedente.giunti):null,
    bersaglio,
    giunti:Object.fromEntries(GIUNTI.map(k=>[k,nuovoVettore()])),sfere:nuoveSfere(),sferePrima:nuoveSfere(),_a:nuovoVettore(),_b:nuovoVettore()};
  Object.defineProperty(t,'voloInizio',{value:Math.max(0,B.flightT||0),enumerable:true});
  if(piano){t.piano=piano;t.arretra=piano.arretra;t.arrivo=piano.t;t.bersaglio=bersaglio.slice();if(!t.riuscita)t.bersaglioLetto=t.bersaglio;}
  // La durata dipende dalla strada da percorrere e dalla velocità massima,
  // mai dal poco tempo rimasto prima dell'arrivo del pallone.
  disegnaTentativo(t,gk,{...B,flightT:t.voloInizio});
  if(!t.giuntiInizio)t.giuntiInizio=copiaGiunti(t.giunti);
  const mani=[t.giunti.hR.slice(),t.giunti.hL.slice()],riuscita=t.riuscita;
  t.riuscita=true;disegnaTentativo(t,gk,{...B,flightT:t.voloInizio+10});
  const strada=Math.max(...['hR','hL'].map((k,i)=>Math.hypot(...t.giunti[k].map((v,j)=>v-mani[i][j]))))*VIS;
  t.durataBraccio=Math.max(P.durataMinima,1.25*strada/P.velocitaMano)*(dueMani?DUE_MANI.lento:1);t.riuscita=riuscita;
  // Chi legge tardi esita: quando la palla passa ha fatto al massimo «fattoTardi» del gesto, anche su un tiro lento.
  // Sulla palla addosso non c'è un lato da leggere: resta il riflesso.
  if(t.spiazzato)t.reazione+=P.spiazzato.ritardo;
  else if(!riuscita&&!t.lob&&!t.ingannato){
    const esita=clamp((distLato-P.addosso[0])/(P.addosso[1]-P.addosso[0]),0,1);
    t.reazione+=esita*Math.max(P.ritardoLettura,residuo-P.fattoTardi*durataGesto(t)-t.reazione);
  }
  limitaVelocita(t,gk,B);
  // v2.31: con due mani solo se fanno in tempo ad arrivare; altrimenti para come sa, con una mano o con il corpo
  if(dueMani&&!largoDueMani&&residuo<partenza(t)+DUE_MANI.arrivo*durataGesto(t))
    return creaTentativoPortiere(gk,B,{probabilita,caso,time,ritardoFinta,precedente,osservazioneAssorbita,lob,consentiDueMani:false,ricaduta,ingannato:arguments[2].ingannato,spiazzato:arguments[2].spiazzato,tempi});
  disegnaTentativo(t,gk,B);copiaSfere(t.sfere,t.sferePrima);return t;
}

// Sagoma pronta anche senza aver ancora visto la traiettoria: il corpo resta
// fisico, ma non sceglie un lato. L'attesa non passa dalla scansione del gesto
// con reazione infinita e tutti i suoi punti rimangono numeri finiti.
// basse (v1.18, rigore arcade): portiere in attesa con le mani basse sull'acqua, più giù nell'acqua, pronto a spingersi di lato.
export function creaAttesaPortiere(gk,B,{time,precedente=null,basse=false,portatore=null,alte=0}){
  const [c,s]=orientamento(gk);
  const valido=!basse&&precedente?.attiva&&precedente.gid===gk.uid&&precedente.num===gk.num&&precedente.scheda===gk.scheda;
  const apertura=basse?0:valido?precedente.aperturaUscita||0:aperturaUscitaPortiere(gk,portatore);
  const J=valido?copiaGiunti(precedente.giunti):Object.fromEntries(GIUNTI.map(k=>[k,nuovoVettore()]));
  if(basse){
    punto(J.hip,-.06,Math.max(-.26/VIS,-.45),0);punto(J.chest,.02,.05,0);punto(J.head,.05,.27,0);
    for(const lato of [1,-1]){
      const S=J[lato>0?'sR':'sL'],H=J[lato>0?'hR':'hL'];
      punto(S,.02,.05,.2*lato);punto(H,.18,.015,.46*lato);
    }
    braccio(J.sR,J.hR,J.eR,1);braccio(J.sL,J.hL,J.eL,-1);
  } else if(!valido){
    // v1.60 (fotogrammi di Serbia–Italia 2026): prima del tiro mani basse e aperte sull'acqua, petto in avanti. Prima erano alte.
    // Alte solo per chi ha appena abboccato a una finta (bracciaAbboccate).
    const m=(da,a)=>da+(a-da)*alte;
    punto(J.hip,-.06,Math.max(-.22/VIS,m(-.50,-.42)),0);punto(J.chest,m(.05,.02),m(.11,.12),0);punto(J.head,m(.10,.05),.34,0);
    for(const lato of [1,-1]){
      const S=J[lato>0?'sR':'sL'],H=J[lato>0?'hR':'hL'];
      punto(S,J.chest[0],J.chest[1],.2*lato);
      punto(H,S[0]+m(.22+.08*apertura,.14+.16*apertura),S[1]+m(-.04,.34-.38*apertura),S[2]+(m(.40,.36)+m(.05,.09)*apertura)*lato);
    }
    braccio(J.sR,J.hR,J.eR,1);braccio(J.sL,J.hL,J.eL,-1);
  }
  const t={gid:gk.uid,num:gk.num,scheda:gk.scheda,attiva:true,time,timeInizio:time,
    tempoVolo:Math.max(0,B.flightT||0),inAttesaLettura:true,riuscita:true,probabilita:0,reazione:Infinity,
    gesto:apertura>.2?'uscitaBassa':null,aperturaUscita:apertura,xUscita:gk.x,dueMani:false,latoMano:0,
    bersaglio:null,progresso:0,lift:basse?.1:valido?precedente.lift:.18,      // la stessa quota di testa e petto qui sopra: con 0,14 il primo gesto lo abbassava di 3-4 cm
    lean:valido?precedente.lean:0,
    fx:c,fz:s,giunti:J,giuntiInizio:copiaGiunti(J),sfere:nuoveSfere(),sferePrima:nuoveSfere(),_a:nuovoVettore(),_b:nuovoVettore()};
  Object.defineProperty(t,'voloInizio',{value:Math.max(0,B.flightT||0),enumerable:true});
  aggiornaSagoma(t,gk);copiaSfere(t.sfere,t.sferePrima);return t;
}

// slancio (v1.60): palla passata senza toccarlo. Il tuffo si completa per P.slancio s, poi il recupero; prima si fermava a metà.
export function concludiTentativoPortiere(t,time,{slancio=false}={}){
  if(!t?.attiva)return false;
  if(t.fine!==undefined)return true;
  t.fine=time;t.slancio=slancio&&!t.inAttesaLettura?P.slancio:0;t.tempoFine=Math.max(0,t.tempoVolo-t.voloInizio);t.giuntiFine=copiaGiunti(t.giunti);t.liftFine=t.lift;t.leanFine=t.lean;t.progressoFine=t.progresso;return true;
}
function disegnaRecupero(t,gk,time){
  if(t.slancio){
    const passati=Math.max(0,time-t.fine),fine=passati>=t.slancio;
    disegnaTentativo(t,gk,{flightT:t.voloInizio+t.tempoFine+Math.min(passati,t.slancio)});
    if(!fine)return;
    t.fine+=t.slancio;t.slancio=0;t.giuntiFine=copiaGiunti(t.giunti);t.liftFine=t.lift;t.leanFine=t.lean;t.progressoFine=t.progresso;
  }
  const elapsed=Math.max(0,time-t.fine),finito=elapsed>=P.recupero-1e-8,k=finito?1:ease(elapsed/P.recupero),J=t.giunti;
  const n=Math.hypot(gk.fx||0,gk.fz||0);
  t.fx=n>1e-9?gk.fx/n:-(gk.team?.dir||1);t.fz=n>1e-9?gk.fz/n:0;
  for(const key of Object.keys(PRONTO))for(let i=0;i<3;i++)J[key][i]=t.giuntiFine[key][i]+(PRONTO[key][i]-t.giuntiFine[key][i])*k;
  braccio(J.sR,J.hR,J.eR,1);braccio(J.sL,J.hL,J.eL,-1);
  t.lift=t.liftFine+(.1-t.liftFine)*k;t.lean=t.leanFine*(1-k);t.progresso=t.progressoFine*(1-k);
  aggiornaSagoma(t,gk);if(finito)t.attiva=false;
}

// Chiamare una volta per passo fisico DOPO l'avanzamento della palla. Le sfere
// precedenti conservano anche il movimento del portiere fra due fotogrammi.
export function avanzaTentativoPortiere(t,gk,B,time){
  const volo=Math.max(0,B.flightT||0);
  if(!t.attiva||gk.excluded||gk.uid!==t.gid||gk.num!==t.num||gk.scheda!==t.scheda||time<t.time-1e-8||
    t.fine===undefined&&volo<t.tempoVolo-1e-8){t.attiva=false;return false;}
  copiaSfere(t.sfere,t.sferePrima);
  if(t.fine!==undefined)disegnaRecupero(t,gk,time);else {if(t.piano&&!t.inAttesaLettura&&Number.isFinite(B.vx))seguiPalombella(t,gk,B);disegnaTentativo(t,gk,B);}
  t.time=time;t.tempoVolo=volo;return true;
}
