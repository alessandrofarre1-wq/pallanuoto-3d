// v1.82, 2 contro 2 in ripartenza (scelto da Ale il 24/12). Moduli veri del gioco, senza browser: quando si riconosce, i due si allargano e
// poi si incrociano, tira chi vede la porta, si torna alla ripartenza normale quando rientrano gli altri. Uso: npm run due-contro-due
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode({});
globalThis.window=globalThis;
let seme=9;window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
const {ball:B,game:G,teams,setCtrl,goalX}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const {giveBall}=await import('../src/regole.js');
const {update}=await import('../src/partita.js');
const {attackTarget}=await import('../src/ia.js');
const {dueControDue,postoDue,sceltaDue,valoreTiro}=await import('../src/due-contro-due.js');
const {DUE_CONTRO_DUE:N}=await import('../src/taratura.js');
applicaSquadre('ITA','HUN');
const MARCA=[0,6,3,2,5,4,1];let casi=0;
// h e m davanti (metri dalla porta, di lato), ognuno con il suo difensore fra lui e la porta; tutti gli altri più indietro
function scena(dir,{h=[9.5,2],m=[8.5,-1.5],terzo=3.6,terzoDifende=null,umano=false}={}){
  const [A,D]=teams;A.dir=dir;D.dir=-dir;const gx=goalX(A);setCtrl(null);
  Object.assign(G,{state:'play',time:G.time+60,period:2,clock:200,shot:24,after:null,penalty:null,rigoriFinali:null,arcade:null,possTeam:A,autoplay:!umano,fermoFallo:null,rimessaLaterale:null,liberoT:0,sfida:null});
  for(const t of teams){applicaSchema(t,copiaSchema('arco'));Object.assign(t,{human:umano&&t===A,contro:null,apre:null,occupantiAttacco:null,entrataAzione:null,rotazioneCentro:null,blocco:null,copertura:null,uomo:null,dueDue:null,cambio:null,coda:[],defPlay:2,prossimoControllo:G.time+60});
    for(const q of t.players)Object.assign(q,{vx:0,vz:0,fx:t.dir,fz:0,oriz:0,stamina:.9,excluded:false,uscendo:false,act:null,charging:false,chargeT:0,cut:null,stunUntil:0,pressatoUntil:0,contactT:0,tackleCD:.5,colpi:[],freeThrow:false,fakeUntil:0,fakeCount:0,fakeUsed:false,girata:null,decideT:0});}
  const metti=(q,d,z,v=1.5)=>Object.assign(q,{x:gx-dir*d,z:z*dir,vx:dir*v,lagX:gx-dir*d,lagZ:z*dir});
  const difende=(i,d,z)=>metti(D.players[MARCA[i]],d-1.3,z*.85);
  metti(A.players[4],...h);difende(4,...h);metti(A.players[3],...m);difende(3,...m);
  [1,2,5,6].forEach((i,j)=>{const d=Math.max(h[0],m[0])+terzo+j*1.2,z=[-4,4,0,5][j];metti(A.players[i],d,z);metti(D.players[MARCA[i]],(j===0&&terzoDifende!==null?h[0]+terzoDifende:d-.2),z*.8);});
  metti(A.players[0],24.2,0,0);metti(D.players[0],.7,0,0);
  G.possTeam=D;giveBall(A.players[4]);G.possTeam=A;G.possT=G.time-3;B.holdTime=.4;A.contro={t0:G.time,fino:G.time+9,schema:'base'};
  return {A,D,gx,p:A.players[4],m:A.players[3],metti};
}
for(const dir of [1,-1]){
  // Si riconosce solo quando sono davvero due contro due
  { const {A,p,m}=scena(dir),a=dueControDue(A);assert.ok(a,'due contro due');assert.ok(a.due.includes(p)&&a.due.includes(m));casi++; }
  { const {A}=scena(dir,{terzo:.6});assert.ok(!dueControDue(A),'con il terzo vicino è una ripartenza normale');casi++; }
  { const {A}=scena(dir,{terzoDifende:.5});assert.ok(!dueControDue(A),'con un terzo difensore vicino no');casi++; }
  { const {A}=scena(dir);A.contro=null;assert.ok(!dueControDue(A),'ad attacco schierato no');casi++; }
  { const {A,D}=scena(dir);D.players[MARCA[1]].excluded=true;assert.ok(!dueControDue(A),'con l’uomo in più si gioca l’uomo in più');casi++; }
  // Prima si allargano, uno per parte; vicino alla porta si incrociano: si scambiano il lato e chi è senza palla passa davanti
  { const {A,p,m,gx,metti}=scena(dir),a=dueControDue(A),u=postoDue(p,a),v=postoDue(m,a);
    assert.ok(u.z*v.z<0,'uno per parte');assert.ok(Math.abs(v.z)>2,'il compagno largo');assert.ok(Math.abs(gx-u.x)<Math.abs(gx-p.x)&&u.sprint,'chi ha la palla punta la porta');
    metti(p,N.incrocia-.3,2);metti(m,6.4,-2);const u2=postoDue(p,a),v2=postoDue(m,a);assert.ok(a.incrocio&&u2.z*u.z<0&&v2.z*v.z<0,'incrocio: i lati si scambiano');
    assert.ok(Math.abs(gx-v2.x)<Math.abs(gx-u2.x),'chi è senza palla passa più vicino alla porta');
    assert.ok(Math.abs(gx-v2.x)>=2,'mai senza palla entro i 2 metri (regole 2026)');
    G.time+=.02;const q=attackTarget(m);assert.ok(Math.abs(q.x-postoDue(m,a).x)<1e-6,'il computer nuota proprio lì');casi++; }
  // Tira chi vede la porta
  { const {A,D,p,m,gx,metti}=scena(dir),a=dueControDue(A);metti(p,5,1);metti(m,4.6,-1.6);
    metti(a.dif[0],4,1*.8);metti(a.dif[1],3.6,-1.2);assert.equal(valoreTiro(p),0,'con il difensore davanti non è un tiro');assert.notEqual(sceltaDue(p,a),'tiro');
    metti(a.dif[0],4.4,3.4);metti(a.dif[1],3.4,-1);assert.equal(sceltaDue(p,a),'tiro','la porta è libera: tira');
    metti(a.dif[0],4,.75);metti(a.dif[1],5.8,-2.9);assert.ok(valoreTiro(m)>valoreTiro(p));assert.equal(sceltaDue(p,a),'passa','il compagno ha superato il suo: la dà a lui');
    p.pressatoUntil=G.time+1;metti(a.dif[0],4.4,3.4);metti(a.dif[1],3.4,-1);assert.notEqual(sceltaDue(p,a),'tiro','trattenuto non tira');assert.ok(D&&gx);casi++; }
  // Finisce quando rientrano gli altri, quando si perde palla, quando scade il tempo
  { const {A,D,metti}=scena(dir);assert.ok(dueControDue(A));metti(D.players[MARCA[1]],4,0);G.time+=.02;assert.ok(!dueControDue(A),'un terzo difensore è rientrato');casi++; }
  { const {A,D}=scena(dir);assert.ok(dueControDue(A));giveBall(D.players[0]);G.time+=.02;assert.ok(!dueControDue(A),'palla persa');casi++; }
  { const {A}=scena(dir);assert.ok(dueControDue(A));G.time+=N.durata+.1;assert.ok(!dueControDue(A),'tempo finito');casi++;
    G.time+=.1;assert.ok(!dueControDue(A),'una volta per azione');casi++; }
}
// Giocate vere del computer dall'inizio alla fine: quasi sempre nasce un tiro, un fallo grave o il gol, non un ritorno indietro.
{ let conclusi=0,persi=0,niente=0;const N2=240;      // v2.58: 240 e non 24, con 24 il risultato andava da 10 a 14 secondo i semi (su 960: v2.57 70%, v2.58 63%)
  for(let k=0;k<N2;k++){ const l=k%2?1:-1,{A,D}=scena(k%4<2?1:-1,{h:[9+.12*(k%9),l*(1+.35*(k%7))],m:[8+.15*(k%11),-l*(1+.3*(k%5))]});
    const s0=A.score,t0=G.time;let fine=null;
    for(let i=0;i<60*8&&!fine;i++){ update(1/60);
      if(A.score>s0||B.state==='flight'&&B.kind==='shot'&&B.shooter?.team===A||G.penalty||D.players.some(q=>q.excluded))fine='conclusa';else if(G.possTeam===D)fine='persa'; }
    if(fine==='conclusa')conclusi++;else if(fine)persi++;else niente++;assert.ok(G.time>t0); }
  assert.ok(conclusi/N2>=.45,`due contro due concluso ${conclusi} volte su ${N2} (persi ${persi}, niente ${niente})`);casi++;
  console.log(`giocate intere: concluse ${conclusi}/${N2}, palla persa ${persi}, niente entro 8 s ${niente}`); }
console.log(`PASS due contro due: ${casi} casi (riconoscimento, larghezza, incrocio, chi tira, fine)`);
