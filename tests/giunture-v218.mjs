// v2.18, la guida delle giunture (Ale, 27/12: «una guida che ti indichi quali sono i movimenti che le giunture di un corpo umano non possono fare»).
// Senza browser: lo scheletro vero del modello (pallanuotista.glb) messo in pose note. Le pose che una persona fa (posa a T, bicicletta a gambe larghe, braccio
// sopra la testa, caricamento del tiro, nuoto a testa alta) devono passare; quelle che non può fare (ginocchio e gomito piegati al contrario, spaccata, coscia
// dietro, braccio dietro la schiena, testa girata oltre la spalla, busto avvitato, polso rovesciato) devono essere segnate, ognuna alla sua giuntura.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {GIUNTURE,misuraGiunture,fuoriGiunture} from '../src/grafica/giunture.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),b=fs.readFileSync(path.join(root,'src/grafica/modelli/pallanuotista.glb')),N=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString()).nodes;
const padre={};N.forEach((x,i)=>(x.children||[]).forEach(c=>padre[c]=i));const idx=Object.fromEntries(N.map((x,i)=>[x.name,i]));
const NOMI={bacino:'pelvis',collo:'neck_01',testa:'head',bracD:'upperarm_r',avamD:'lowerarm_r',manoD:'hand_r',bracS:'upperarm_l',avamS:'lowerarm_l',manoS:'hand_l',
  cosciaD:'thigh_r',gambaD:'calf_r',piedeD:'foot_r',puntaD:'ball_r',cosciaS:'thigh_l',gambaS:'calf_l',piedeS:'foot_l',puntaS:'ball_l'};
const mul=(a,c)=>[a[3]*c[0]+a[0]*c[3]+a[1]*c[2]-a[2]*c[1],a[3]*c[1]-a[0]*c[2]+a[1]*c[3]+a[2]*c[0],a[3]*c[2]+a[0]*c[1]-a[1]*c[0]+a[2]*c[3],a[3]*c[3]-a[0]*c[0]-a[1]*c[1]-a[2]*c[2]];
const giro=(asse,gradi)=>{const h=gradi*Math.PI/360,s=Math.sin(h);return [asse[0]*s,asse[1]*s,asse[2]*s,Math.cos(h)];},X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
const ruota=([x,y,z,w],v)=>{const cr=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]],t=cr([x,y,z],v),u=cr([x,y,z],t);return v.map((k,i)=>k+2*(w*t[i]+u[i]));};
// posa: {nome dell'osso nel modello: [rotazioni una dopo l'altra]}; il resto è la posa a T
function posa(R={}){
  const mondo={},vai=i=>{if(mondo[i])return mondo[i];const x=N[i],p=padre[i]!==undefined&&N[padre[i]].name!=='Scheletro'&&idx[N[padre[i]].name]!==undefined?vai(padre[i]):{p:[0,0,0],q:[0,0,0,1]};
    const loc=(R[x.name]||[]).reduce((a,c)=>mul(a,c),[0,0,0,1]),t=ruota(p.q,x.translation||[0,0,0]);return mondo[i]={p:[p.p[0]+t[0],p.p[1]+t[1],p.p[2]+t[2]],q:mul(p.q,loc)};};
  const pos={},q=n=>vai(idx[n]).q;for(const k in NOMI)pos[k]=vai(idx[NOMI[k]]).p;
  return {pos,quat:{bacino:q('pelvis'),petto:q('spine_03'),testa:q('head'),manoD:q('hand_r'),manoS:q('hand_l')}};
}
const errori=[],verifica=(c,m)=>{if(!c)errori.push(m);};
const fuori=R=>fuoriGiunture(misuraGiunture(posa(R))),nomi=F=>F.map(f=>f.quale+' +'+f.oltre).join(', ')||'niente';
// 1) pose che una persona fa: nessuna giuntura segnata
const BUONE={
  'posa a T':{},
  'bicicletta a gambe larghe':{thigh_r:[giro(Z,-50),giro(X,-80)],thigh_l:[giro(Z,50),giro(X,-80)],calf_r:[giro(X,95)],calf_l:[giro(X,95)]},
  'gambata a rana, talloni raccolti e piedi larghi':{thigh_r:[giro(X,-50),giro(Z,-20),giro(Y,35)],thigh_l:[giro(X,-50),giro(Z,20),giro(Y,-35)],calf_r:[giro(X,135)],calf_l:[giro(X,135)],foot_r:[giro(X,-20)],foot_l:[giro(X,-20)]},
  'ginocchia raccolte e larghe':{thigh_r:[giro(X,-70),giro(Z,-55)],thigh_l:[giro(X,-70),giro(Z,55)],calf_r:[giro(X,120)],calf_l:[giro(X,120)]},
  'braccio destro dritto sopra la testa':{upperarm_r:[giro(Z,-90)]},
  'caricamento del tiro':{upperarm_r:[giro(Z,-15),giro(Y,-20)],lowerarm_r:[giro(Y,75)],hand_r:[giro(Z,25)]},
  'braccia basse lungo i fianchi, gomiti piegati avanti':{upperarm_r:[giro(Z,85)],upperarm_l:[giro(Z,-85)],lowerarm_r:[giro(Y,90)],lowerarm_l:[giro(Y,-90)]},
  'nuoto a testa alta':{spine_01:[giro(X,-8)],spine_02:[giro(X,-8)],spine_03:[giro(X,-8)],neck_01:[giro(X,-30)],head:[giro(X,-30)],thigh_r:[giro(X,20)],thigh_l:[giro(X,-25)],foot_r:[giro(X,55)],foot_l:[giro(X,55)]},
  'seduto, busto in avanti e girato':{thigh_r:[giro(X,-95)],thigh_l:[giro(X,-95)],calf_r:[giro(X,90)],calf_l:[giro(X,90)],spine_01:[giro(X,20),giro(Y,13)],spine_02:[giro(X,20),giro(Y,13)],spine_03:[giro(X,20),giro(Y,13)],head:[giro(Y,60)]},
};
for(const [n,R] of Object.entries(BUONE)){const F=fuori(R);verifica(!F.length,`«${n}» è una posa che si può fare, ma la guida segna: ${nomi(F)}`);}
// 2) pose che una persona NON può fare: la guida segna proprio quella giuntura
const NO=[
  ['ginocchio piegato in avanti',{calf_r:[giro(X,-50)]},'ancaGiraD'],
  ['stinco di lato, all’infuori',{calf_l:[giro(Z,70)]},'ancaGiraS'],
  ['tallone oltre il sedere',{calf_r:[giro(X,172)]},'ginocchioD'],
  ['spaccata di lato a gamba distesa',{thigh_l:[giro(Z,80)]},'ancaApreS'],
  ['coscia dietro la schiena',{thigh_r:[giro(X,65)]},'ancaIndietroD'],
  ['ginocchio oltre il petto',{thigh_l:[giro(X,-150)],calf_l:[giro(X,90)]},'ancaAvantiS'],
  ['gambe incrociate oltre l’altra anca',{thigh_r:[giro(Z,55)]},'ancaChiudeD'],
  ['gambe incrociate, una sopra l’altra',{thigh_r:[giro(Z,25)],thigh_l:[giro(Z,-25)]},'gambeIncrociate'],
  ['gomito piegato al contrario',{upperarm_r:[giro(Z,60)],lowerarm_r:[giro(Y,-70)]},'spallaGiraD'],
  ['mano dentro la spalla',{lowerarm_l:[giro(Y,-172)]},'gomitoS'],
  ['braccio dietro la schiena all’altezza della spalla',{upperarm_r:[giro(Y,-70)]},'spallaDietroD'],
  ['braccio attraverso il petto oltre l’altra spalla',{upperarm_l:[giro(Y,-150)]},'spallaIncrociaS'],
  ['palmo girato di un giro intero',{lowerarm_r:[giro(Y,90)],hand_r:[giro(X,-100)]},'avambraccioD'],
  ['polso rovesciato sul dorso',{hand_r:[giro(Y,-115)]},'polsoDorsoD'],
  ['polso piegato di lato',{hand_l:[giro(Z,60)]},'polsoLatoS'],
  ['testa girata oltre la spalla',{head:[giro(Y,125)]},'colloGira'],
  ['testa rovesciata indietro',{neck_01:[giro(X,-55)],head:[giro(X,-55)]},'colloPiega'],
  ['orecchio sotto la spalla',{head:[giro(Z,80)]},'colloPiega'],
  ['busto avvitato sul bacino',{spine_01:[giro(Y,28)],spine_02:[giro(Y,28)],spine_03:[giro(Y,28)]},'schienaGira'],
  ['schiena piegata indietro a ponte',{spine_01:[giro(X,-25)],spine_02:[giro(X,-25)],spine_03:[giro(X,-25)]},'schienaPiega'],
  ['punta del piede contro lo stinco',{foot_r:[giro(X,-60)]},'cavigliaD'],
];
for(const [n,R,quale] of NO){const F=fuori(R);verifica(F.some(f=>f.quale===quale),`«${n}» non si può fare, ma la guida non segna ${quale} (segna: ${nomi(F)})`);}
// 3) i numeri: la posa a T misura quello che è (braccia larghe a 90, gomiti e ginocchia distesi, palmi avanti = avambraccio tutto in fuori quando si vede)
const T=misuraGiunture(posa()),P=misuraGiunture(posa({thigh_r:[giro(X,-90)],calf_r:[giro(X,90)],upperarm_l:[giro(Z,-85)],lowerarm_l:[giro(Y,-90)]}));
verifica(Math.abs(T.spallaAltoD-90)<4&&Math.abs(T.spallaAltoS-90)<4&&T.gomitoD<5&&T.ginocchioS<8&&Math.abs(T.cavigliaD)<3&&T.colloPiega<2&&T.schienaPiega<2,`posa a T misurata male: ${JSON.stringify(T)}`);
verifica(Math.abs(P.ancaD-90)<5&&Math.abs(P.ancaVersoD)<8&&Math.abs(P.ginocchioD-90)<6&&Math.abs(P.ancaGiraD)<8&&Math.abs(P.gomitoS-90)<3&&Math.abs(P.spallaGiraS)<8&&Math.abs(P.avambraccioS+90)<8,`seduto con il gomito piegato misurato male: ${JSON.stringify(P)}`);
verifica(GIUNTURE.margine===5&&GIUNTURE.ginocchio.piega===150&&GIUNTURE.anca.verso[5][1]===65,'i limiti della guida sono cambiati: aggiornare docs/riferimenti/giunture.md e questa prova');
if(errori.length){console.error('ERRORI:\n - '+errori.join('\n - '));process.exit(1);}
console.log(`OK guida delle giunture: ${Object.keys(BUONE).length} pose possibili passano, ${NO.length} pose impossibili segnate alla giuntura giusta`);
