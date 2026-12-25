// v1.84 (Ale: «Gesti nuovi: dribbling, stacco sul dorso, passaggio rovesciato, sforbiciata e nuove rotazioni del centroboa»). Moduli veri del
// gioco, senza browser: quando parte ogni gesto, che cosa fa e quando non deve partire. Uso: npm run gesti-acqua
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode({});
globalThis.window=globalThis;
let seme=7;window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
const {ball:B,fight,game:G,teams,setCtrl,goalX,allPlayers}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const {giveBall}=await import('../src/regole.js');
const {movePlayer}=await import('../src/fisica.js');
const E=await import('../src/entrate.js');
const A=await import('../src/gesti-acqua.js');
const C=await import('../src/centroboa.js');
const T=await import('../src/tiri.js');
const {update}=await import('../src/partita.js');
const {DRIBBLING:D,SFORBICIATA:F,STACCO:S,ROVESCIATO:R,MEZZA_ROTAZIONE:M,PASSAGGI}=await import('../src/taratura.js');
applicaSquadre('ITA','HUN');
const [att,dif]=teams,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),passo=1/60;
// tutti fermi e lontani; chi serve si mette al suo posto: [metri dalla porta, lato]
function vasca({dir=1,seme:s=1,umano=false}={}){
  seme=s*7919+13;att.dir=dir;dif.dir=-dir;
  Object.assign(G,{state:'play',time:Math.max(300,G.time)+60,period:1,clock:180,shot:22,passaggi:6,after:null,penalty:null,rigoriFinali:null,rigoreDifferito:null,fermoFallo:null,arcade:null,possTeam:att,autoplay:!umano,sfida:null,rimessaLaterale:null});
  G.possT=G.time-6;att.human=umano;dif.human=false;fight.active=false;
  for(const t of teams){applicaSchema(t,copiaSchema('arco'));E.resetDisposizioneTattica(t);Object.assign(t,{coda:[],cambio:null,prossimoControllo:Infinity,contro:null,timeouts:0,stacco:null,anticipatoDal:undefined,smarca:null,entrataAzione:null,blocco:null,schemaStato:{possT:G.possT,schema:t.schema,next:Infinity,entrata:0}});}
  for(const p of allPlayers)Object.assign(p,{excluded:false,uscendo:false,act:null,charging:false,chargeT:0,cut:null,girata:null,scarto:null,mezzaRipensa:0,bloccatoSpalla:0,perno:false,pernoDa:null,oriz:0,stamina:.9,pressatoUntil:0,pressatoDa:null,stunUntil:0,tackleCD:9,
    colpi:[],freeThrow:false,turnedUntil:0,ricevutoPassaggio:false,alVolo:false,decideT:9,reazioneT:9,ricevutoT:G.time,mezzaBracciata:0,contactT:0,fx:p.team.dir,fz:0,vx:0,vz:0,x:-dir*(5+(p.i%4)),z:p.team===att?-9+p.i*.1:9-p.i*.1});
  Object.assign(dif.players[0],{x:11.8*dir,z:0});setCtrl(null);
}
const metti=(p,[m,z],verso=1,v=0)=>Object.assign(p,{x:goalX(att)-m*att.dir,z:z*att.dir,fx:att.dir*verso,fz:0,vx:att.dir*verso*v,vz:0,oriz:v>1?1:0});
const palla=p=>{giveBall(p);Object.assign(B,{state:'held',holder:p,x:p.x,z:p.z,holdTime:.5});p.tackleCD=9;p.act=null;};
const angolo=(ax,az,bx,bz)=>Math.acos(Math.max(-1,Math.min(1,(ax*bx+az*bz)/(Math.hypot(ax,az)*Math.hypot(bx,bz)))))*180/Math.PI;

// ---------- dribbling e sforbiciata: quando partono ----------
for(const dir of [1,-1]){
  const c=att.players[4],q=dif.players[6];
  const scena=([m,z]=[8.5,0],altro=null,v=2)=>{vasca({dir});metti(c,[10,0],1,v);metti(q,[m,z],-1);if(altro)metti(dif.players[5],altro,1,2);palla(c);};
  scena();assert.equal(A.iniziaScarto(c,dir,.7),'dribbling','avversario davanti: dribbling');
  const lato=k=>{scena();A.iniziaScarto(c,dir,k*.7);const g=A.guidaScarto(c);return Math.sign(g[1]);};
  assert.equal(lato(1),1,'dal lato della levetta');assert.equal(lato(-1),-1);
  scena([8.5,3*0],null);metti(dif.players[5],[8,-1.6],-1);assert.equal(A.iniziaScarto(c,dir,0),'dribbling');assert.equal(Math.sign(A.guidaScarto(c)[1]*dir),1,'levetta dritta: passa dove non c’è l’altro avversario');
  scena();assert.equal(A.iniziaScarto(c,-dir,0),null,'levetta indietro: niente');assert.equal(A.iniziaScarto(c,0,0),null,'levetta ferma: niente');
  scena([5,0]);assert.equal(A.iniziaScarto(c,dir,0),null,'avversario lontano: solo lo scatto');
  scena([11.4,.1]);metti(q,[11.4,.1],1,2);assert.equal(A.iniziaScarto(c,dir,0),'sforbiciata','avversario alle spalle: sforbiciata');
  scena();metti(q,[10.6,.1],1,2);assert.equal(A.iniziaScarto(c,dir,0),null,'troppo vicino: le gambe lo toccherebbero (fallo grave nel 2026)');
  scena();c.freeThrow=true;assert.equal(A.iniziaScarto(c,dir,.7),null,'sul fallo no');
  scena();c.pressatoUntil=G.time+1;assert.equal(A.iniziaScarto(c,dir,.7),null,'appena contrastato no');
  scena();assert.ok(A.iniziaScarto(c,dir,.7));G.time+=1.2;assert.equal(A.iniziaScarto(c,dir,.7),null,'uno ogni '+D.pausa+' secondi');G.time+=D.pausa;assert.ok(A.iniziaScarto(c,dir,.7));
}
// ---------- dribbling: come finisce ----------
{
  const c=att.players[4],q=dif.players[6];let volte=0,riusciti=0,superati=0,persi=0,rallentati=0,salvi=0;
  for(let k=0;k<160;k++){
    const dir=k%2?1:-1;vasca({dir,seme:k+1,umano:true});metti(c,[9,0],1,2.2);metti(q,[7.4,0],-1);palla(c);setCtrl(c);
    if(!A.iniziaScarto(c,dir,k%4<2?.7:-.7))continue;volte++;const s=c.scarto;let oltre=false,perso=false;
    for(let f=0;f<60;f++){ const g=A.guidaScarto(c,dir,k%4<2?.7:-.7)||[dir,0];movePlayer(c,g[0],g[1],true,passo);G.time+=passo;if(B.holder!==c)perso=true;if((c.x-q.x)*dir>.2)oltre=true; }
    if(s.riesce){riusciti++;superati+=oltre;assert.ok(!perso&&q.stunUntil>G.time-1);}else{persi+=perso;rallentati+=!perso;assert.ok(!(q.stunUntil>s.t0),'chi non abbocca resta pronto');}
    salvi++;
  }
  console.log(`dribbling: riesce ${(riusciti/volte*100).toFixed(0)}% (${volte} prove), avversario superato in ${superati} su ${riusciti}; quando non riesce palla persa ${persi}, frenato ${rallentati}`);
  assert.ok(riusciti/volte>.3&&riusciti/volte<.75);assert.ok(superati/riusciti>.9,'chi riesce passa davvero');assert.ok(persi>5&&rallentati>persi,'qualche volta si perde la palla');
  // le statistiche contano; il giocatore guidato non viene mai bloccato
  vasca();metti(c,[9,0]);metti(q,[7.4,0],-1);const forte={...c,s:{...c.s,vel:95,pas:95}},lento={...c,s:{...c.s,vel:50,pas:50}};
  assert.ok(A.probabilitaDribbling(forte,q)>A.probabilitaDribbling(lento,q)+.2);assert.ok(A.probabilitaDribbling(c,{...q,s:{...q.s,dif:95}})<A.probabilitaDribbling(c,{...q,s:{...q.s,dif:50}})-.1);
  for(let k=0;k<20;k++){vasca({seme:k+1,umano:true});metti(c,[9,0],1,2.2);metti(q,[7.4,0],-1);palla(c);setCtrl(q);A.iniziaScarto(c,1,.7);for(let f=0;f<20;f++){movePlayer(c,1,.7,true,passo);G.time+=passo;}assert.ok(!(q.stunUntil>G.time),'chi guida Ale resta libero di muoversi');}
}
{ // la sforbiciata stacca chi insegue, senza toccarlo
  const corri=con=>{vasca();const c=att.players[4],q=dif.players[6];metti(c,[12,0],1,2.4);metti(q,[13,.05],1,2.4);palla(c);if(con)A.iniziaScarto(c,1,0);let min=9;for(let f=0;f<48;f++){movePlayer(c,1,0,true,passo);movePlayer(q,1,0,true,passo);G.time+=passo;min=Math.min(min,dist(c,q));}return {d:dist(c,q),min};};
  const senza=corri(false),con=corri(true);console.log(`sforbiciata: dopo 0,8 s l'avversario è a ${con.d.toFixed(2)} m (senza ${senza.d.toFixed(2)})`);
  assert.ok(con.d>senza.d+.2);assert.ok(con.min>=F.da-.05);
}
// ---------- passaggio rovesciato ----------
// v1.89 (Ale: «Vedo troppi retro passaggi no-look che non hanno molto senso»): solo in controfuga, nuotando con l'avversario addosso, verso chi
// arriva libero da dietro, e non più di uno ogni due minuti. In tutti gli altri casi chi passa si gira e ha il compagno davanti agli occhi.
for(const dir of [1,-1]){
  const c=att.players[4],m=att.players[5],lancia=(posto,v,avv,o={})=>{vasca({dir});att.contro=o.contro===false?null:{t0:G.time,fino:G.time+9,schema:'base'};att.rovesciatoT=undefined;metti(c,[8,0],1,v);metti(m,posto);if(avv)metti(dif.players[6],avv,-1);if(o.copre)metti(dif.players[5],o.copre,1);palla(c);T.startAct(c,'pass',.08,()=>T.doPass(c,m),[m.x,m.z]);return c.act;};
  const vicino=[7.1,.3]; assert.ok(lancia([12,1],2.2,vicino).rovesciato,'in controfuga, marcato, a chi arriva libero da dietro');assert.equal(c.act.wind,R.carica,'carica più lunga di un passaggio da dritto');
  assert.ok(!lancia([12,1],2.2,vicino,{contro:false}).rovesciato,'ad attacco schierato si gira e guarda');assert.ok(!lancia([12,1],2.2).rovesciato,'senza nessuno addosso si gira');
  assert.ok(!lancia([12,1],0,vicino).rovesciato,'da fermo si gira');assert.ok(!lancia([12,1],2.2,vicino,{copre:[12.6,1.6]}).rovesciato,'non a chi è marcato');
  assert.ok(!lancia([8,4],2.2,vicino).rovesciato,'di fianco è il passaggio di sempre');assert.ok(!lancia([5,1],2.2,vicino).rovesciato,'in avanti pure');assert.ok(!lancia([17,1],2.2,vicino).rovesciato,'troppo lontano');
  lancia([12,1],2.2,vicino);const fx=c.fx,fz=c.fz;assert.ok(!A.vaRovesciato(c,[m.x,m.z]),'uno ogni due minuti');let f=0;while(B.state==='held'&&f++<60){movePlayer(c,dir,0,true,passo);G.time+=passo;T.updateActs(passo);}
  assert.ok(angolo(fx,fz,c.fx,c.fz)<5&&c.oriz>.8,'il corpo non si gira e non si raddrizza');assert.ok(B.state==='flight'&&B.target===m&&(B.vx*dir)<0,'la palla va indietro, al compagno');
}
// chi passa guarda: al rilascio il compagno è entro PASSAGGI.guarda gradi dal petto (più il margine del giro ancora in corso), da fermo e nuotando
{ let max=0; for(const dir of [1,-1])for(const [chi,posto] of [[[2.4,5.4],[5.6,3.9]],[[2.4,-5.4],[5.6,-3.9]],[[6,0],[9,1.5]],[[5.6,3.9],[7.2,0]],[[3,1],[7,-1]]])for(const v of [0,2])for(const avv of [null,.9]){
  const c=att.players[4],m=att.players[5];vasca({dir});att.contro=null;metti(c,chi,1,v);metti(m,posto);if(avv)metti(dif.players[6],[chi[0]-avv,chi[1]],-1);palla(c);T.startAct(c,'pass',.08,()=>T.doPass(c,m),[m.x,m.z]);
  let f=0;while(B.state==='held'&&f++<60){movePlayer(c,v?dir:0,0,!!v,passo);G.time+=passo;T.updateActs(passo);}
  assert.equal(B.state,'flight');const a=angolo(c.fx,c.fz,m.x-c.x,m.z-c.z);max=Math.max(max,a);assert.ok(a<PASSAGGI.guarda+20,`compagno davanti agli occhi: ${a.toFixed(0)}° da ${chi} a ${posto}, ${v} m/s`); }
  console.log(`passaggi verso chi sta dietro: al rilascio il compagno è al massimo a ${max.toFixed(0)}° dal petto`); }
// ---------- stacco sul dorso del centroboa ----------
{
  let partiti=0,serviti=0,presi=0,alVolo=0,staccati=0,guarda=0,frames=0;const N=40;
  for(let k=0;k<N;k++){
    const dir=k%2?1:-1;vasca({dir,seme:k+1});dif.defPlay=2;
    const posti={1:[2.6,0],2:[2.2,-5],3:[2.2,5],4:[5.6,-3.6],5:[5.6,3.6],6:[7,0]};for(const [i,q] of Object.entries(posti))metti(att.players[i],q);metti(att.players[0],[24.3,0]);
    const b=E.centroAttacco(att),d=C.difensoreCentro(b);
    for(const q of dif.players)if(!q.isGK&&q!==d){const u=att.players.filter(p=>p!==b&&!p.isGK)[dif.players.filter(x=>!x.isGK&&x!==d).indexOf(q)];metti(q,[Math.abs(goalX(att)-u.x)-1.3,u.z*att.dir*.85],-1);}
    b.fx=-dir;metti(d,[3.55,0],-1);d.fx=-dir;Object.assign(att,{entrataDopo:G.time+9});G.passaggi=0;const h=att.players[k%4<2?5:4];palla(h);for(const p of allPlayers)Object.assign(p,{decideT:1.2,reazioneT:0,tackleCD:2});for(const q of dif.players)if(!q.isGK&&q!==d)q.stunUntil=G.time+9;      // conta solo il duello al centro
    let s=null,preso=false,tiro=false,largo=0;
    for(let f=0;f<60*4;f++){
      update(passo);if(G.possTeam!==att&&B.kind!=='shot'||G.penalty||G.state!=='play'&&!tiro)break;if(att.stacco&&!s){s=att.stacco;partiti++;}
      if(!s)continue;if(A.staccoDi(s.p)){frames++;const v=A.fronteSulDorso(s.p);guarda+=s.p.fx*(B.x-s.p.x)+s.p.fz*(B.z-s.p.z)>0;assert.ok(v.every(Number.isFinite)&&s.p.oriz<.5);largo=Math.max(largo,dist(s.p,s.def));}
      if(B.kind==='pass'&&B.state==='flight'&&B.target===s.p&&!s.visto){s.visto=true;serviti++;}
      if(s.visto&&B.holder===s.p&&!preso){preso=true;presi++;s.preso=G.time;}
      if(preso&&!tiro&&B.kind==='shot'&&B.shooter===s.p){tiro=true;alVolo+=G.time-s.preso<.9;}
    }
    staccati+=largo>S.libero;
  }
  console.log(`stacco sul dorso: ${partiti} azioni su ${N}, staccato dal marcatore in ${staccati}, servito ${serviti}, preso ${presi}, chiuso subito ${alVolo}; guarda la palla ${(guarda/frames*100).toFixed(0)}% del tempo`);
  assert.ok(partiti>=N*.4,'parte: '+partiti);assert.ok(staccati/partiti>.6,'si stacca davvero');assert.ok(presi>=4&&presi/serviti>.6);assert.ok(alVolo/presi>.5,'chiude al volo');assert.ok(guarda/frames>.85);
}
{ // non parte: marcatore dietro, centroboa guidato da Ale, uomo in più
  const prova=f=>{vasca({umano:true});const b=E.occupanteAttacco(att,1),d=C.difensoreCentro(b)||dif.players[6];metti(b,[2.6,0],-1);metti(d,[3.5,0],-1);palla(att.players[5]);metti(att.players[5],[5.6,3.6]);f?.(b,d);for(let k=0;k<90;k++){G.time+=passo;B.holdTime=.5;A.aggiornaStacco(att);}return !!att.stacco;};
  assert.ok(prova(),'anticipato: parte');assert.ok(!prova((b,d)=>metti(d,[1.7,0],1)),'marcatore dietro: no');assert.ok(!prova(b=>setCtrl(b)),'il centroboa di chi gioca lo muove chi gioca');
  assert.ok(!prova(()=>{Object.assign(dif.players[2],{excluded:true,exclUntil:G.time+18});}),'con l’uomo in più no');
}
// ---------- mezza rotazione del centroboa ----------
for(const dir of [1,-1])for(const lato of [1,-1]){
  const b=E.centroAttacco(att),d=dif.players[6],scena=posto=>{vasca({dir,seme:3});metti(b,[2.6,0],-1);metti(d,posto,1);palla(b);b.pressatoUntil=0;Object.assign(fight,{active:true,boa:b,def:d,forza:1,v:0});};
  scena([1.7,0]);assert.equal(C.mezzaPossibile(b,d),null,'marcatore fra lui e la porta: no');
  scena([2.7,.92*lato]);const m=C.mezzaPossibile(b,d);assert.ok(m,'marcatore di fianco: sì');assert.ok((m.z-b.z)*(d.z-b.z)<0,'si gira dalla parte opposta, con la spalla libera in mezzo');
  let n=0;while(!b.girata&&n++<30){b.mezzaRipensa=0;C.avviaGirata(b,d);}assert.ok(b.girata?.mezza);
  for(let f=0;f<40&&b.girata;f++){movePlayer(b,0,0,false,passo);G.time+=passo;}
  const g=[goalX(att)-b.x,-b.z];assert.ok(!b.girata&&b.turnedUntil>G.time&&angolo(b.fx,b.fz,g[0],g[1])<25,'in mezzo secondo è fronte alla porta');
}
assert.ok([D,F,S,R,M].every(Object.isFrozen));
console.log('PASS gesti in acqua: dribbling, sforbiciata, passaggio rovesciato, stacco sul dorso, mezza rotazione');
