// OSSA VERE (v2.85; Ale, 31/12: «fallo per tutte le ossa, così evitiamo che tutte le parti del corpo si muovano in modo innaturale e che il corpo si
// deformi»; «Sembra uno straccio strizzato»; «Prima sistema le ossa e le giunture, in modo che qualsiasi movimento sia eseguito naturalmente»).
// Senza browser: lo scheletro vero del modello (pallanuotista.glb) messo in pose note, poi l'ultimo passo sul modello (src/grafica/ossa-vere.js).
// 1) il passo non sposta nessuna giuntura e non gira mano, piede, testa, collo e bacino: né nelle pose che una persona fa né in quelle che non può fare;
// 2) una posa che una persona fa esce identica a come entra: nessun osso viene toccato;
// 3) mentre la posa fa girare su se stesso l'osso sopra (omero, coscia) per il giro intero, l'osso resta com'è nella posa finché è quanto può una
//    spalla o un'anca, poi si ferma al limite; quello che avanza lo prende l'osso sotto, che resta dov'era finché è nel suo limite;
// 4) non c'è un punto in cui l'osso salta da un limite all'altro: vicino all'esatto contrario torna verso il mezzo;
// 5) se è la posa a saltare in un fotogramma l'osso ci arriva in un decimo di secondo, e un gesto svelto e continuo passa senza ritardo;
// 6) l'osso sotto (avambraccio, stinco) girato oltre il suo limite si ferma lì, e quello che avanza resta a polso e caviglia, com'è nella posa;
// 7) nessun osso arriva al mezzo giro pieno, dove la pelle non saprebbe più da che parte è girato; i limiti non sono più stretti della guida delle giunture.
// Uso: npm run ossa-vere
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import * as THREE from 'three';
import {GIUNTURE} from '../src/grafica/giunture.js';
import {OSSA_VERE,preparaOssa,ordinaOssa,misureOssa,SPENTE} from '../src/grafica/ossa-vere.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),b=fs.readFileSync(path.join(root,'src/grafica/modelli/pallanuotista.glb')),N=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString()).nodes;
const idx=Object.fromEntries(N.map((x,i)=>[x.name,i])),V=THREE.Vector3,Q=THREE.Quaternion,DT=1/60,GR=180/Math.PI,X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1),K=OSSA_VERE;
const NOMI={bacino:'pelvis',collo:'neck_01',testa:'head',bracD:'upperarm_r',avamD:'lowerarm_r',manoD:'hand_r',bracS:'upperarm_l',avamS:'lowerarm_l',manoS:'hand_l',
  cosciaD:'thigh_r',gambaD:'calf_r',piedeD:'foot_r',puntaD:'ball_r',cosciaS:'thigh_l',gambaS:'calf_l',piedeS:'foot_l',puntaS:'ball_l'};
// lo scheletro del modello a riposo (posa a T, palmi avanti), come lo prepara corpo.js
function figura(){
  const tutte={},crea=i=>{const n=N[i],o=new THREE.Bone();o.name=n.name;if(n.translation)o.position.fromArray(n.translation);tutte[n.name]=o;(n.children||[]).forEach(c=>o.add(crea(c)));return o;};
  const radice=new THREE.Group();radice.position.y=-1.25;radice.add(crea(idx.pelvis));radice.updateMatrixWorld(true);      // in acqua: il bacino 30 cm sotto il pelo
  const ossa={};for(const k in NOMI)ossa[k]=tutte[NOMI[k]];
  const corpo={radice,ossa,schiena:['spine_01','spine_02','spine_03'].map(n=>tutte[n])};corpo.vere=preparaOssa(corpo,[0,0,1]);
  return {g:radice,corpo,tutte};
}
const giro=(asse,gradi)=>new Q().setFromAxisAngle(asse,gradi/GR);
// posa: {nome dell'osso nel modello: [rotazioni una dopo l'altra]}; il resto è la posa a T
function posa(F,R={}){for(const n in F.tutte){const o=F.tutte[n];o.quaternion.identity();for(const q of R[n]||[])o.quaternion.multiply(q);}F.g.updateMatrixWorld(true);}
const dove=(F,k)=>F.corpo.ossa[k].getWorldPosition(new V()),verso=(F,k)=>F.corpo.ossa[k].getWorldQuaternion(new Q());
const FERMI=['bacino','collo','testa','manoD','manoS','piedeD','piedeS','puntaD','puntaS'];
const foto=F=>({dove:Object.fromEntries(Object.keys(NOMI).map(k=>[k,dove(F,k)])),verso:Object.fromEntries(FERMI.map(k=>[k,verso(F,k)]))});
const spostato=(a,c)=>Math.max(...Object.keys(NOMI).map(k=>a.dove[k].distanceTo(c.dove[k]))),girato=(a,c)=>Math.max(...FERMI.map(k=>a.verso[k].angleTo(c.verso[k])*GR));
const passo=(F,dt=0,daCapo=true)=>{ordinaOssa(F,dt,daCapo);F.g.updateMatrixWorld(true);};
const mezzoGiro=g=>g-360*Math.round(g/360);
// quanto un osso è girato su se stesso rispetto a quello a cui è attaccato, gradi: la parte della sua rotazione attorno al proprio asse (verso `figlio`),
// misurata sulle ossa senza passare dalle misure del passo. È quello che la pelle distribuisce lungo l'osso
const suSe=(F,k,figlio)=>{const O=F.corpo.ossa,q=O[k].quaternion,a=O[figlio].position.clone().normalize();return mezzoGiro(2*Math.atan2(q.x*a.x+q.y*a.y+q.z*a.z,q.w)*GR);};
// il polso: quanto la mano è girata attorno all'avambraccio rispetto all'avambraccio stesso
const polso=(F,l)=>{const O=F.corpo.ossa,q=O['mano'+l].quaternion,a=O['mano'+l].position.clone().normalize();return mezzoGiro(2*Math.atan2(q.x*a.x+q.y*a.y+q.z*a.z,q.w)*GR);};
const errori=[],verifica=(c,m)=>{if(!c)errori.push(m);},g1=x=>x.toFixed(1)+'°';

const BUONE={
  'posa a T':{},
  'bicicletta a gambe larghe':{thigh_r:[giro(X,-80),giro(Z,-50)],thigh_l:[giro(X,-80),giro(Z,50)],calf_r:[giro(X,95)],calf_l:[giro(X,95)]},
  'ginocchia raccolte e larghe':{thigh_r:[giro(X,-70),giro(Z,-55)],thigh_l:[giro(X,-70),giro(Z,55)],calf_r:[giro(X,120)],calf_l:[giro(X,120)]},
  'braccio destro dritto sopra la testa':{upperarm_r:[giro(Z,-90)]},
  'caricamento del tiro':{upperarm_r:[giro(Z,-15),giro(Y,-20)],lowerarm_r:[giro(Y,75)],hand_r:[giro(Z,25)]},
  'braccia basse lungo i fianchi, gomiti piegati avanti':{upperarm_r:[giro(Z,85)],upperarm_l:[giro(Z,-85)],lowerarm_r:[giro(Y,90)],lowerarm_l:[giro(Y,-90)]},
  'seduto':{thigh_r:[giro(X,-95)],thigh_l:[giro(X,-95)],calf_r:[giro(X,90)],calf_l:[giro(X,90)]},
};
const IMPOSSIBILI={
  'ginocchio piegato in avanti':{calf_r:[giro(X,-50)]},
  'stinco di lato, all’infuori':{thigh_l:[giro(X,-30)],calf_l:[giro(Z,70)]},
  'gomito piegato al contrario':{upperarm_r:[giro(Z,60)],lowerarm_r:[giro(Y,-70)]},
  'palmo girato di un giro intero':{lowerarm_r:[giro(Y,90)],hand_r:[giro(X,-100)]},
  'polso rovesciato sul dorso':{hand_r:[giro(Y,-115)]},
  'testa girata oltre la spalla':{head:[giro(Y,125)]},
  'busto avvitato sul bacino':{spine_01:[giro(Y,28)],spine_02:[giro(Y,28)],spine_03:[giro(Y,28)]},
  'mano dentro il petto':{upperarm_r:[giro(Y,60)],lowerarm_r:[giro(Y,150)]},
};
const ARTI=[['bracD','avamD','manoD'],['bracS','avamS','manoS'],['cosciaD','gambaD','piedeD'],['cosciaS','gambaS','piedeS']];

// 1) niente si sposta: il passo decide solo quanto le ossa lunghe sono girate su se stesse
for(const [n,R] of Object.entries({...BUONE,...IMPOSSIBILI})){
  const F=figura();posa(F,R);const prima=foto(F);passo(F);const dopo=foto(F),s=spostato(prima,dopo),a=girato(prima,dopo);
  verifica(s<1e-5&&a<.01,`«${n}»: il passo sposta una giuntura di ${(s*1000).toFixed(2)} mm o gira mano, piede, testa, collo o bacino di ${a.toFixed(3)}°`);
  for(let i=0;i<4;i++){
    const [su,giu,fine]=ARTI[i],M=misureOssa(F.corpo)[i];if(!M)continue;
    verifica(Math.abs(Math.abs(suSe(F,su,giu))-Math.abs(mezzoGiro(M.su)))<1,`«${n}», ${su}: il passo dice che è girato di ${g1(M.su)} ma sulle ossa si misura ${g1(suSe(F,su,giu))}`);
    // non è la stessa misura al grado: nel modello a riposo ginocchio e gomito sono appena piegati fuori dal loro piano, e la misura sulle ossa e quella
    // del passo contano da due zeri diversi di qualche grado
    verifica(Math.abs(Math.abs(suSe(F,giu,fine))-Math.abs(mezzoGiro(M.giu)))<(i>1?10:3),`«${n}», ${giu}: il passo dice che è girato di ${g1(M.giu)} ma sulle ossa si misura ${g1(suSe(F,giu,fine))}`);
  }
}
{ // spento, non tocca niente
  const F=figura();posa(F,IMPOSSIBILI['gomito piegato al contrario']);const q=F.corpo.ossa.bracD.quaternion.clone();SPENTE.si=true;passo(F);SPENTE.si=false;
  verifica(q.angleTo(F.corpo.ossa.bracD.quaternion)===0,'il passo spento tocca le ossa');
}

// 2) una posa che una persona fa esce identica a come entra
for(const [n,R] of Object.entries(BUONE)){
  const F=figura();posa(F,R);const prima=Object.fromEntries(Object.entries(F.tutte).map(([k,o])=>[k,o.quaternion.clone()]));passo(F);
  let max=0,quale='';for(const k in F.tutte){const a=prima[k].angleTo(F.tutte[k].quaternion)*GR;if(a>max){max=a;quale=k;}}
  verifica(max<1e-4,`«${n}»: è una posa che una persona fa, ma il passo gira ${quale} di ${max.toFixed(4)}°`);
  misureOssa(F.corpo).forEach((M,i)=>verifica(M&&!M.toccato,`«${n}», ${ARTI[i][0]}: il passo dice di averlo toccato (${M&&g1(M.posaSu)} → ${M&&g1(M.su)}, sotto ${M&&g1(M.posaGiu)} → ${M&&g1(M.giu)})`));
}

// quello che deve uscire dal limite: dentro il giro chiesto, oltre fermo al limite, a meno di `rampa` dall'esatto contrario verso il mezzo
const limite=(x,centro,mezzo)=>{const d=mezzoGiro(x-centro),a=Math.abs(d);return centro+(a<=mezzo?d:Math.sign(d)*mezzo*Math.min(1,(180-a)/K.rampa));};
const dentro=(x,centro,mezzo,margine=.5)=>Math.abs(mezzoGiro(x-centro))<mezzo-margine;
// 3) e 4) l'osso sopra per il giro intero, a gomito e ginocchio piegati a squadra
// dove sta di solito l'omero secondo dove punta il braccio (rispetto all'osso che lo porta): la stessa regola del passo, rifatta qui
const centroOmero=F=>{const O=F.corpo.ossa,C=K.braccio.centro,y=dove(F,'avamD').sub(dove(F,'bracD')).normalize().applyQuaternion(O.bracD.parent.getWorldQuaternion(new Q()).invert()).y,su=Math.max(0,y);
  return Math.max(C.min,Math.min(C.max,C.base+C.giu*Math.max(0,-y)+C.su*su*su));};
for(const [cosa,i,R,A] of [
  ['omero',0,t=>({upperarm_r:[giro(X,t)],lowerarm_r:[giro(Y,90)]}),K.braccio],
  ['coscia',2,t=>({thigh_r:[giro(Y,t)],calf_r:[giro(X,90)]}),K.gamba]]){
  const F=figura(),[su,giu,fine]=ARTI[i],giri=[];let uguali=0,fermi=0,passati=0,sottoFermo=0,maxSu=0,maxGiu=0;
  for(let t=0;t<=360;t+=3){
    posa(F,R(t));const centro=i?0:centroOmero(F),qGiu=verso(F,giu),qSu=verso(F,su);passo(F);const M=misureOssa(F.corpo)[i],atteso=Math.max(A.fondo??-999,limite(M.posaSu,centro,A.mezzo));
    verifica(Math.abs(mezzoGiro(M.su-atteso))<.01,`${cosa}, la posa lo gira di ${g1(M.posaSu)}: doveva uscire a ${g1(atteso)}, esce a ${g1(M.su)}`);
    giri.push(M.su);maxSu=Math.max(maxSu,Math.abs(suSe(F,su,giu)));maxGiu=Math.max(maxGiu,Math.abs(suSe(F,giu,fine)));
    if(dentro(M.posaSu,centro,A.mezzo)){uguali++;verifica(qSu.angleTo(verso(F,su))*GR<1e-3,`${cosa} girato di ${g1(M.posaSu)}, quanto può una persona: il passo lo sposta di ${(qSu.angleTo(verso(F,su))*GR).toFixed(3)}°`);}
    else if(Math.abs(Math.abs(mezzoGiro(M.su-centro))-A.mezzo)<.01)fermi++;else passati++;
    // l'osso sotto si prende quello che l'osso sopra non ha fatto: finché è nel suo limite resta dov'era nella posa
    if(dentro(M.posaGiu,A.sotto.centro,A.sotto.mezzo)){verifica(qGiu.angleTo(verso(F,giu))*GR<1e-3,`${cosa} oltre il limite (${g1(M.posaSu)}): l'osso sotto poteva restare dov'era e il passo lo gira di ${(qGiu.angleTo(verso(F,giu))*GR).toFixed(3)}°`);if(M.toccato)sottoFermo++;}
  }
  const max=Math.max(...giri.slice(1).map((g,k)=>Math.abs(mezzoGiro(g-giri[k]))));
  verifica(uguali>=2*A.mezzo/3-4&&fermi>10&&passati>=4&&sottoFermo>10,`${cosa}: la prova doveva passare dal giro buono (${uguali} pose), dal limite (${fermi}), dall'esatto contrario (${passati}) e dall'osso sotto che resta dov'era (${sottoFermo})`);
  verifica(max<=3*Math.max(1,A.mezzo/K.rampa)+.3,`${cosa}: mentre la posa gira di 3° l'osso fa un passo di ${g1(max)}: salta da un limite all'altro`);
  // 7) mai al mezzo giro pieno, dove la pelle non sa più da che parte è girato
  verifica(maxSu<175&&maxGiu<175,`${cosa}: sulle ossa si misura un giro di ${g1(maxSu)} sopra e ${g1(maxGiu)} sotto: al mezzo giro la pelle si ribalta`);
}

// 5) la posa che salta in un fotogramma, e il gesto svelto che deve passare com'è
{
  const F=figura(),R=t=>({upperarm_r:[giro(X,t)],lowerarm_r:[giro(Y,90)]}),giri=[];let arrivo=-1;
  for(let f=0;f<30;f++){posa(F,R(f<10?-50:60));passo(F,DT,f===0);const M=misureOssa(F.corpo)[0];giri.push(M.su);if(f>=10&&arrivo<0&&!M.toccato)arrivo=f-10;}
  const max=Math.max(...giri.slice(1).map((g,k)=>Math.abs(g-giri[k])));
  verifica(max<=K.giri*DT+.1&&max>20,`l'omero che nella posa salta di 110° in un fotogramma: l'osso fa un passo di ${g1(max)} (limite ${g1(K.giri*DT)})`);
  verifica(arrivo>=2&&arrivo<=5,`dopo il salto l'osso torna quello della posa in ${arrivo} fotogrammi (da 2 a 5)`);
  let toccati=0;
  for(let f=0;f<=6;f++){posa(F,R(-55+20*f));passo(F,DT,f===0);if(misureOssa(F.corpo)[0].toccato)toccati++;}
  verifica(toccati===0,`un gesto che gira l'omero di 20° a fotogramma, dentro i limiti, deve passare com'è: toccato in ${toccati} fotogrammi`);
  // attraverso l'esatto contrario, a 20° a fotogramma: l'osso passa per il mezzo senza superare la sua velocità
  const passi=[];let era=null;
  for(let f=0;f<=18;f++){posa(F,R(20*f));passo(F,DT,f===0);const g=misureOssa(F.corpo)[0].su;if(era!==null)passi.push(Math.abs(mezzoGiro(g-era)));era=g;}
  verifica(Math.max(...passi)<=K.giri*DT+.1,`la posa che fa il giro intero a 20° a fotogramma: l'omero fa un passo di ${g1(Math.max(...passi))} (limite ${g1(K.giri*DT)})`);
}

// 6) l'osso sotto oltre il suo limite: si ferma lì, il resto resta a polso e caviglia
for(const [cosa,i,R,A] of [
  ['avambraccio',0,t=>({lowerarm_r:[giro(Y,90),giro(X,t)]}),K.braccio],
  ['stinco',2,t=>({calf_r:[giro(X,90),giro(Y,t)]}),K.gamba]]){
  const F=figura(),[su,giu,fine]=ARTI[i],S=A.sotto,giri=[];let uguali=0,fermi=0,maxGiu=0;
  for(let t=0;t<=360;t+=3){
    posa(F,R(t));const qGiu=verso(F,giu),qFine=verso(F,fine);passo(F);const M=misureOssa(F.corpo)[i],atteso=limite(M.posaGiu,S.centro,S.mezzo);
    verifica(Math.abs(mezzoGiro(M.giu-atteso))<.01,`${cosa}, la posa lo gira di ${g1(M.posaGiu)}: doveva uscire a ${g1(atteso)}, esce a ${g1(M.giu)}`);
    verifica(qFine.angleTo(verso(F,fine))*GR<.01,`${cosa} girato di ${g1(M.posaGiu)}: ${fine} non resta com'è nella posa`);
    giri.push(M.giu);maxGiu=Math.max(maxGiu,Math.abs(suSe(F,giu,fine)));
    if(dentro(M.posaGiu,S.centro,S.mezzo)){uguali++;verifica(qGiu.angleTo(verso(F,giu))*GR<1e-3,`${cosa} girato di ${g1(M.posaGiu)}, quanto può una persona: il passo lo sposta`);}
    else if(Math.abs(Math.abs(mezzoGiro(M.giu-S.centro))-S.mezzo)<.01){
      // quello che l'osso non fa resta fra lui e la mano (o il piede): la posa lì aveva zero
      fermi++;const resta=Math.abs(i?mezzoGiro(2*Math.atan2(F.corpo.ossa[fine].quaternion.y,F.corpo.ossa[fine].quaternion.w)*GR):polso(F,'D')),manca=Math.abs(mezzoGiro(M.posaGiu-M.giu));
      verifica(Math.abs(resta-manca)<3,`${cosa} fermo al limite: alla posa mancano ${g1(manca)} ma fra l'osso e ${fine} ne restano ${g1(resta)}`);
    }
  }
  const max=Math.max(...giri.slice(1).map((g,k)=>Math.abs(mezzoGiro(g-giri[k]))));
  verifica(uguali>=2*S.mezzo/3-4&&fermi>10,`${cosa}: la prova doveva passare dal giro buono (${uguali} pose) e dal limite (${fermi})`);
  verifica(max<=3*Math.max(1,S.mezzo/K.rampa)+.3,`${cosa}: mentre la posa gira di 3° l'osso fa un passo di ${g1(max)}: salta da un limite all'altro`);
  verifica(maxGiu<175,`${cosa}: sulle ossa si misura un giro di ${g1(maxGiu)}: al mezzo giro la pelle si ribalta`);
}

// 7) i limiti del passo non sono mai più stretti di quelli della guida delle giunture: quello che la guida lascia fare il passo non lo tocca
verifica(K.braccio.mezzo>=GIUNTURE.spalla.gira&&K.gamba.mezzo>=GIUNTURE.anca.gira&&K.braccio.sotto.mezzo>=GIUNTURE.avambraccio.gira,'un limite del passo sulle ossa è più stretto della guida delle giunture (src/grafica/giunture.js)');
verifica(K.braccio.sotto.centro+K.braccio.sotto.mezzo<175&&K.braccio.centro.max+K.braccio.mezzo<175&&K.braccio.fondo>-175,'un limite del braccio arriva al mezzo giro pieno, dove la pelle si ribalta');

if(errori.length){console.error('ERRORI ossa vere:\n - '+errori.slice(0,40).join('\n - ')+(errori.length>40?`\n … e altri ${errori.length-40}`:''));process.exit(1);}
console.log(`OK ossa vere: ${Object.keys(BUONE).length+Object.keys(IMPOSSIBILI).length} pose restano dove sono, quelle che una persona fa escono identiche, oltre il limite l'osso si ferma e passa il resto all'osso sotto, senza salti`);
