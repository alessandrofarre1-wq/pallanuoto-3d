// OSSA VERE (v2.85; Ale, 31/12: «fallo per tutte le ossa, così evitiamo che tutte le parti del corpo si muovano in modo innaturale e che il corpo si
// deformi»; «La mano entra dentro la spalla»; «Prima sistema le ossa e le giunture, in modo che qualsiasi movimento sia eseguito naturalmente»).
// Senza browser: lo scheletro vero del modello (pallanuotista.glb) messo in pose note, poi l'ultimo passo sul modello (src/grafica/ossa-vere.js).
// 1) una posa che una persona fa passa com'è; 2) una posa che non può fare torna nei limiti della guida delle giunture con mano e piede dove erano;
// 3) la mano che la posa mette dentro il petto ne esce; 4) il gomito che nella posa salta dall'altra parte in un fotogramma ci arriva per gradi;
// 5) un gesto svelto e continuo non viene rallentato; 6) il palmo non fa mai più di mezzo giro e non si ribalta in un fotogramma.
// Uso: npm run ossa-vere
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import * as THREE from 'three';
import {GIUNTURE,misuraGiunture,fuoriGiunture,leggiCorpo} from '../src/grafica/giunture.js';
import {OSSA_VERE,preparaOssa,ordinaOssa,corpoDentro,misureOssa} from '../src/grafica/ossa-vere.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),b=fs.readFileSync(path.join(root,'src/grafica/modelli/pallanuotista.glb')),N=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString()).nodes;
const idx=Object.fromEntries(N.map((x,i)=>[x.name,i])),V=THREE.Vector3,Q=THREE.Quaternion,DT=1/60,GR=180/Math.PI,X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1);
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
const PUNTI=['avamD','manoD','avamS','manoS','gambaD','piedeD','gambaS','piedeS'],PUNTE=['manoD','manoS','piedeD','piedeS'],MEZZI=['avamD','avamS','gambaD','gambaS'],foto=F=>Object.fromEntries(PUNTI.map(k=>[k,dove(F,k)]));
const scarto=(a,c,quali=PUNTI)=>Math.max(...quali.map(k=>a[k].distanceTo(c[k])));
const fuori=F=>fuoriGiunture(misuraGiunture(leggiCorpo(F.corpo))),nomi=L=>L.map(f=>f.quale+' +'+f.oltre).join(', ')||'niente';
const passo=(F,dt=0,daCapo=true)=>{ordinaOssa(F,dt,daCapo);F.g.updateMatrixWorld(true);};
const errori=[],verifica=(c,m)=>{if(!c)errori.push(m);},cm=x=>(x*100).toFixed(1)+' cm';

// 1) pose che una persona fa: il passo le lascia come sono
const BUONE={
  'posa a T':{},
  'bicicletta a gambe larghe':{thigh_r:[giro(X,-80),giro(Z,-50)],thigh_l:[giro(X,-80),giro(Z,50)],calf_r:[giro(X,95)],calf_l:[giro(X,95)]},
  'ginocchia raccolte e larghe':{thigh_r:[giro(X,-70),giro(Z,-55)],thigh_l:[giro(X,-70),giro(Z,55)],calf_r:[giro(X,120)],calf_l:[giro(X,120)]},
  'braccio destro dritto sopra la testa':{upperarm_r:[giro(Z,-90)]},
  'caricamento del tiro':{upperarm_r:[giro(Z,-15),giro(Y,-20)],lowerarm_r:[giro(Y,75)],hand_r:[giro(Z,25)]},
  'braccia basse lungo i fianchi, gomiti piegati avanti':{upperarm_r:[giro(Z,85)],upperarm_l:[giro(Z,-85)],lowerarm_r:[giro(Y,90)],lowerarm_l:[giro(Y,-90)]},
  'seduto':{thigh_r:[giro(X,-95)],thigh_l:[giro(X,-95)],calf_r:[giro(X,90)],calf_l:[giro(X,90)]},
};
for(const [n,R] of Object.entries(BUONE)){
  const F=figura();posa(F,R);const prima=foto(F),m0=verso(F,'manoD');passo(F);
  // un arto teso non ha un gomito o un ginocchio da tenere fermo: lì si guardano solo mano e piede
  const piegati=MEZZI.filter((k,i)=>misureOssa(F.corpo)[i].piega>12),s=scarto(prima,foto(F),[...PUNTE,...piegati]),a=m0.angleTo(verso(F,'manoD'))*GR;
  verifica(s<.015&&a<3,`«${n}» è una posa che si può fare ma il passo la cambia: gomiti, ginocchia, mani o piedi spostati di ${cm(s)}, mano girata di ${a.toFixed(1)}°`);
  verifica(!fuori(F).length,`«${n}» dopo il passo ha una giuntura fuori: ${nomi(fuori(F))}`);
}

// 2) pose che una persona NON può fare: dopo il passo quella giuntura è nei limiti, con mano e piede dove li voleva la posa
const NO=[
  ['ginocchio piegato in avanti',{calf_r:[giro(X,-50)]},'ancaGiraD',['piedeD']],
  ['stinco di lato, all’infuori',{thigh_l:[giro(X,-30)],calf_l:[giro(Z,70)]},'ancaGiraS',['piedeS']],
  ['gomito piegato al contrario',{upperarm_r:[giro(Z,60)],lowerarm_r:[giro(Y,-70)]},'spallaGiraD',['manoD']],
  ['palmo girato di un giro intero',{lowerarm_r:[giro(Y,90)],hand_r:[giro(X,-100)]},'avambraccioD',['manoD']],
  ['polso rovesciato sul dorso',{hand_r:[giro(Y,-115)]},'polsoDorsoD',['manoD','avamD']],
  ['polso piegato di lato',{hand_l:[giro(Z,60)]},'polsoLatoS',['manoS','avamS']],
  ['testa girata oltre la spalla',{head:[giro(Y,125)]},'colloGira',PUNTE],
  ['testa rovesciata indietro',{neck_01:[giro(X,-55)],head:[giro(X,-55)]},'colloPiega',PUNTE],
  ['busto avvitato sul bacino',{spine_01:[giro(Y,28)],spine_02:[giro(Y,28)],spine_03:[giro(Y,28)]},'schienaGira',['manoD','manoS']],
  ['schiena piegata indietro a ponte',{spine_01:[giro(X,-25)],spine_02:[giro(X,-25)],spine_03:[giro(X,-25)]},'schienaPiega',['manoD','manoS']],
  ['punta del piede contro lo stinco',{foot_r:[giro(X,-60)]},'cavigliaD',['piedeD']],
];
for(const [n,R,quale,fermi] of NO){
  const F=figura();posa(F,R);const era=fuori(F),prima=foto(F);
  verifica(era.some(f=>f.quale===quale),`«${n}»: la posa di prova non è fuori dove dovrebbe (${quale}); la guida segna ${nomi(era)}`);
  passo(F);const ora=fuori(F),s=scarto(prima,foto(F),fermi);
  verifica(!ora.some(f=>f.quale===quale),`«${n}»: dopo il passo ${quale} è ancora fuori (${nomi(ora)})`);
  verifica(s<.012,`«${n}»: per rientrare il passo ha spostato ${fermi.join(', ')} di ${cm(s)}`);
}

// 3) la mano dentro il petto: esce, e il braccio resta attaccato (stesse ossa, stessa lunghezza)
{
  const F=figura(),R={upperarm_r:[giro(Y,60)],lowerarm_r:[giro(Y,150)]};posa(F,R);
  const dentro0=corpoDentro(F.corpo)[0],l1=dove(F,'bracD').distanceTo(dove(F,'avamD')),l2=dove(F,'avamD').distanceTo(dove(F,'manoD'));passo(F);
  const dentro1=corpoDentro(F.corpo)[0],m1=dove(F,'bracD').distanceTo(dove(F,'avamD')),m2=dove(F,'avamD').distanceTo(dove(F,'manoD'));
  verifica(dentro0>.03,`la posa di prova doveva avere la mano dentro il petto: è dentro di ${cm(dentro0)}`);
  verifica(dentro1<.01,`la mano dentro il petto (${cm(dentro0)}) dopo il passo è ancora dentro di ${cm(dentro1)}`);
  verifica(Math.abs(m1-l1)<.002&&Math.abs(m2-l2)<.002,`per uscire dal petto il braccio ha cambiato lunghezza: ${cm(l1)}+${cm(l2)} → ${cm(m1)}+${cm(m2)}`);
  // e il braccio teso lungo il fianco, che il corpo lo sfiora soltanto, non si muove
  const B=figura();posa(B,{upperarm_l:[giro(Z,-80)]});const prima=foto(B);passo(B);
  verifica(scarto(prima,foto(B),['manoS','avamS'])<.01,`il braccio teso lungo il fianco viene spostato di ${cm(scarto(prima,foto(B),['manoS','avamS']))}`);
}

// gira il gomito destro attorno alla linea spalla-mano, lasciando la mano dov'è (quello che fa una posa che «si ribalta»)
function ribalta(F,gradi){
  const O=F.corpo.ossa,S=dove(F,'bracD'),E=dove(F,'avamD'),H=dove(F,'manoD'),asse=H.clone().sub(S).normalize(),q=new Q().setFromAxisAngle(asse,gradi/GR);
  const E2=E.clone().sub(S).applyQuaternion(q).add(S),punta=(o,da,a,nuovo)=>{const arco=new Q().setFromUnitVectors(a.clone().sub(da).normalize(),nuovo.clone().normalize()),w=o.getWorldQuaternion(new Q()),p=o.parent.getWorldQuaternion(new Q());
    o.quaternion.copy(p.invert().multiply(arco.multiply(w)));F.g.updateMatrixWorld(true);};
  const mano=verso(F,'manoD');punta(O.bracD,S,E,E2.clone().sub(S));punta(O.avamD,dove(F,'avamD'),dove(F,'manoD'),H.clone().sub(dove(F,'avamD')));
  O.manoD.quaternion.copy(O.avamD.getWorldQuaternion(new Q()).invert().multiply(mano));F.g.updateMatrixWorld(true);
}
// 4) il gomito che nella posa salta dall'altra parte in un fotogramma: disegnato, ci arriva per gradi e in meno di mezzo secondo
{
  const F=figura(),R={upperarm_r:[giro(Z,50)],lowerarm_r:[giro(Y,90)]},gomiti=[];let salto=0;
  for(let f=0;f<60;f++){
    posa(F,R);const era=dove(F,'avamD');if(f>=20){ribalta(F,70);if(f===20)salto=era.distanceTo(dove(F,'avamD'));}
    passo(F,DT,f===0);gomiti.push(dove(F,'avamD'));
  }
  const passi=gomiti.slice(1).map((p,i)=>p.distanceTo(gomiti[i])),max=Math.max(...passi);
  posa(F,R);ribalta(F,70);const G2=figura();posa(G2,R);ribalta(G2,70);passo(G2);const arrivo=gomiti[59].distanceTo(dove(G2,'avamD'));
  verifica(salto>.12,`la posa di prova doveva far saltare il gomito: salta di ${cm(salto)}`);
  verifica(max<salto*.4,`il gomito che nella posa salta di ${cm(salto)} in un fotogramma, disegnato fa ancora un passo di ${cm(max)}`);
  verifica(arrivo<.02,`dopo due terzi di secondo il gomito non è ancora arrivato: manca ${cm(arrivo)}`);
}

// 5) un gesto svelto e continuo che una persona fa non viene rallentato
{
  const F=figura();let peggio=0,fuoriMax=0;
  for(let f=0;f<120;f++){
    const a=Math.sin(f*DT*9),R={upperarm_r:[giro(Z,35+30*a),giro(Y,15*a)],lowerarm_r:[giro(Y,70+30*Math.cos(f*DT*9))]};
    posa(F,R);const prima=foto(F);passo(F,DT,f===0);peggio=Math.max(peggio,scarto(prima,foto(F),['avamD','manoD']));fuoriMax=Math.max(fuoriMax,fuori(F).length);
  }
  verifica(peggio<.02,`un gesto svelto e continuo viene cambiato: gomito o mano fino a ${cm(peggio)} da dove li mette la posa`);
  verifica(!fuoriMax,'il gesto di prova doveva stare nei limiti della guida');
}

// 6) il palmo: la posa lo fa girare di un giro intero; disegnato non passa mai il mezzo giro e non si ribalta in un fotogramma
{
  const F=figura();let oltre=0,scatto=0,prima=null;
  for(let f=0;f<150;f++){
    posa(F,{upperarm_r:[giro(Z,60)],lowerarm_r:[giro(Y,90)],hand_r:[giro(X,-360*Math.min(1,f/90))]});passo(F,DT,f===0);
    const m=misuraGiunture(leggiCorpo(F.corpo)),q=verso(F,'manoD');oltre=Math.max(oltre,Math.abs(m.avambraccioD)-GIUNTURE.avambraccio.gira);
    if(prima)scatto=Math.max(scatto,prima.angleTo(q)*GR);prima=q;
  }
  verifica(oltre<=GIUNTURE.margine,`il palmo passa il mezzo giro di ${oltre.toFixed(1)}° (margine ${GIUNTURE.margine})`);
  verifica(scatto<30,`la mano si gira di ${scatto.toFixed(1)}° in un fotogramma`);
}
verifica(OSSA_VERE.braccio.palmo[1]-OSSA_VERE.braccio.palmo[0]===2*GIUNTURE.avambraccio.gira,'il mezzo giro del palmo non è più quello della guida delle giunture: aggiornare ossa-vere.js o docs/riferimenti/giunture.md');
if(errori.length){console.error('ERRORI:\n - '+errori.join('\n - '));process.exit(1);}
console.log(`OK ossa vere: ${Object.keys(BUONE).length} pose possibili passano intatte, ${NO.length} impossibili tornano nei limiti con mano e piede fermi, la mano esce dal petto, niente ribaltamenti`);
