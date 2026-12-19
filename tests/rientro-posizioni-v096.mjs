// IA, nuoto, regole e ciclo partita reali in Node; solo grafica, cronaca e
// periferiche sono sostituite. Non serve Chromium e non si caricano modelli.
// --ia-prima=/tmp/ia-prima.js esegue le stesse scene sul sorgente precedente.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { avviaMotoreNode } from './motore-node.mjs';

const arg=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
const esiti=[],misure=[];
avviaMotoreNode({'ia.js':arg('ia-prima')});
let caso=.999;
globalThis.window=globalThis;window.__rnd=()=>caso;
const S=await import('../src/stato.js'),C=await import('../src/costanti.js');
const J=await import('../src/giocatori.js'),A=await import('../src/ia.js'),E=await import('../src/entrate.js');
const Q=await import('../src/schemi.js'),R=await import('../src/regole.js'),F=await import('../src/fisica.js');
const T=await import('../src/tiri.js'),P=await import('../src/partita.js'),N=await import('../src/panchina.js');
const ST=await import('../src/statistiche.js'),I=await import('../src/input.js');
const G=S.game,B=S.ball,dt=1/60;
const verifica=(ok,nome,dati)=>esiti.push({nome,ok:!!ok,...dati&&{dati}});
const distanza=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const posizioni=()=>S.allPlayers.map(p=>[p.x,p.z]);
const identiche=prima=>prima.every(([x,z],i)=>S.allPlayers[i].x===x&&S.allPlayers[i].z===z);
const profondita=(t,p)=>(S.goalX(t)-p.x)*t.dir;
const vicino=(a,b)=>Math.abs(a-b)<1e-9;
const ordini=[
  {nome:'iniziale',posti:[1,2,3,4,5,6]},
  {nome:'ala-punto',posti:[1,6,3,4,5,2]},
  {nome:'ali-mezzi',posti:[1,4,5,2,3,6]},
  {nome:'rotazione',posti:[1,5,4,6,2,3]},
];
function prepara(idx,dir,ordine=ordini[1]){
  J.applicaSquadre('ITA','HUN');ST.azzeraStatistiche();caso=.999;
  Object.assign(G,{state:'play',time:200,possT:185,possTeam:S.teams[idx],autoplay:true,period:1,clock:180,shot:13,
    passaggi:3,penalty:null,rigoriFinali:null,rigoreDifferito:null,fermoFallo:null,scattando:false,after:null});
  S.setCtrl(null);Object.assign(S.fight,{active:false,boa:null,def:null});
  Object.assign(I.inp,{x:0,z:0,sprint:false});
  const t=S.teams[idx],o=S.other(t);t.dir=dir;o.dir=-dir;
  for(const team of S.teams){
    Q.applicaSchema(team,Q.copiaSchema('arco'));E.resetDisposizioneTattica(team);
    Object.assign(team,{human:false,contro:null,defPlay:2,atkPlay:0,coda:[],cambio:null,timeouts:0,
      prossimoControllo:Infinity,entrataDopo:Infinity,fugaFino:0,
      schemaStato:{possT:G.possT,schema:team.schema,next:Infinity,entrata:0}});
    for(const p of team.players){
      Object.assign(p,{excluded:false,uscendo:false,act:null,charging:false,cut:null,girata:null,stamina:1,
        stunUntil:0,pressatoUntil:0,pressatoDa:null,freeThrow:false,decideT:99,reazioneT:0,
        contactT:0,turnedUntil:0,rientro:null,lunge:0,perno:false,scivolaAI:false,
        fakeUntil:0,fakedUntil:0,fintaPronto:0,fintaFino:0,fintaLato:null,ultimaFintaT:-1e9,
        tackleCD:99,colpi:[],areaT:0,oriz:0,orizPrec:0,vx:0,vz:0,fx:team.dir,fz:0,
        ballW:null,ballVistaW:null,tentativoPortiere:null});
      const f=C.FORM[p.i];
      p.x=p.isGK?S.ownGoalX(team)+team.dir*.7:S.goalX(team)-team.dir*f[0];
      p.z=p.isGK?0:f[1]*team.dir;
    }
  }
  E.occupaPosti(t,ordine.posti.map((i,j)=>[j+1,t.players[i]]));
  for(let posto=1;posto<=6;posto++){
    const p=E.occupanteAttacco(t,posto),[d,z]=t.schema.attacco[posto-1];
    p.x=S.goalX(t)-dir*d;p.z=z*dir;
  }
  for(const p of S.allPlayers){const a=A.uomoDi(p);p.lagX=a.x;p.lagZ=a.z;}
  Object.assign(B,{state:'flight',kind:'pass',holder:null,target:null,shooter:E.centroAttacco(t),lastTeam:t,
    x:S.goalX(t)-dir*4,y:.6,z:0,vx:dir*8,vy:0,vz:0,wx:0,wy:0,wz:0,flightT:0,
    rigore:false,afterShot:false,daTiro:false,inRete:false,inUscita:false,pickupCD:99,
    parataRegistrata:false,parataDaRegistrare:null,contattoPortiere:null,tentativoPortiere:null,intercept:new Set()});
  ST.apriAzione(t);
  return {t,o,dir};
}
function scelta(s,etichetta){
  const {t,dir}=s,prima=posizioni();
  const normali=t.players.map(p=>A.attackTarget(p));
  B.kind='shot';
  const rientri=t.players.map(p=>A.attackTarget(p));
  for(let posto=1;posto<=6;posto++){
    const p=E.occupanteAttacco(t,posto),tg=rientri[p.i],rientra=posto>=4;
    verifica(rientra?vicino(profondita(t,tg),posto===6?15:12.5)&&vicino(tg.z,p.z*.6)&&tg.sprint:
      vicino(tg.x,normali[p.i].x)&&vicino(tg.z,normali[p.i].z),`${etichetta}: posto ${posto}`,{atleta:p.i,target:tg});
  }
  verifica(identiche(prima),`${etichetta}: le decisioni non spostano i corpi`);
  verifica(vicino(rientri[0].x,normali[0].x)&&vicino(rientri[0].z,normali[0].z),`${etichetta}: portiere conservato`);
  B.rigore=true;
  verifica(t.players.every(p=>{const tg=A.attackTarget(p);return vicino(tg.x,normali[p.i].x)&&vicino(tg.z,normali[p.i].z);}),`${etichetta}: rigore escluso`);
  B.rigore=false;
  for(const posto of [4,5,6]){
    const p=E.occupanteAttacco(t,posto);B.shooter=p;
    const tg=A.attackTarget(p);
    verifica(vicino(tg.x,normali[p.i].x)&&vicino(tg.z,normali[p.i].z),`${etichetta}: tiratore dal posto ${posto} conservato`);
  }
  misure.push({scena:etichetta,dir,posti:t.players.slice(1).map(p=>E.postoAttacco(p)),rientri:rientri.slice(1)});
}
// Non basta lo scambio ala/punto: i due mezzi e le due squadre devono seguire
// i posti occupati, senza alterare la scelta del tiratore o il rigore.
for(const idx of [0,1])for(const dir of [1,-1])for(const ordine of ordini){
  scelta(prepara(idx,dir,ordine),`${idx}/${dir}/${ordine.nome}`);
}
// L'espulsione conserva la mappa della parità, ma il 6 contro 5 assegna i
// posti dello schema per indice. La vecchia ala/punto non deve sovrascriverli.
for(const idx of [0,1])for(const dir of [1,-1])for(const ordine of ordini.slice(1)){
  const {t,o}=prepara(idx,dir,ordine),mappa=t.occupantiAttacco,prima=posizioni();
  o.players[4].excluded=true;
  const normali=t.players.map(p=>A.attackTarget(p));B.kind='shot';
  for(const p of t.players.slice(1)){
    const tg=A.attackTarget(p),rientra=p.i>=4;
    verifica(rientra?vicino(profondita(t,tg),p.i===6?15:12.5)&&vicino(tg.z,p.z*.6)&&tg.sprint:
      vicino(tg.x,normali[p.i].x)&&vicino(tg.z,normali[p.i].z),
    `${idx}/${dir}/${ordine.nome}: 6 contro 5 atleta ${p.i}`,{postoParita:E.postoAttacco(p),target:tg});
  }
  verifica(A.manUp(t)&&t.occupantiAttacco===mappa&&t.players.some(p=>!p.isGK&&E.postoAttacco(p)!==p.i),
    `${idx}/${dir}/${ordine.nome}: mappa della parità riassegnata ancora presente`);
  verifica(identiche(prima),`${idx}/${dir}/${ordine.nome}: superiorità senza ricollocare i corpi`);
}
// La stessa riassegnazione passa anche dal coordinatore vero della ripartenza.
for(const idx of [0,1])for(const dir of [1,-1]){
  const s=prepara(idx,dir,ordini[0]),{t}=s,punto=t.players[2],ala=t.players[6];
  [punto.x,ala.x]=[ala.x,punto.x];[punto.z,ala.z]=[ala.z,punto.z];
  const prima=posizioni();A.assegnaPostiRipartenza(t);
  verifica(E.postoAttacco(punto)===6&&E.postoAttacco(ala)===2,`${idx}/${dir}: ripartenza assegna i nuovi posti`);
  verifica(identiche(prima),`${idx}/${dir}: riassegnazione senza teletrasporto`);
  scelta(s,`${idx}/${dir}/ripartenza`);
}
// La panchina cambia la scheda dentro lo stesso corpo. L'incarico tattico
// resta assegnato al punto attuale anche con numero, nome e abilità diversi.
for(const idx of [0,1])for(const dir of [1,-1]){
  const s=prepara(idx,dir),{t}=s,p=E.occupanteAttacco(t,6),vecchia=p.scheda;
  const riserva=J.riservaPer(p),prima=posizioni(),uid=p.uid;
  N.chiediCambio(t,p,riserva,true);N.aggiornaPanchina(dt,true);
  verifica(p.scheda!==vecchia&&p.scheda===riserva&&p.uid===uid&&E.postoAttacco(p)===6,`${idx}/${dir}: identità sostituita nel punto attuale`);
  verifica(identiche(prima),`${idx}/${dir}: cambio libero senza ricollocare i corpi`);
  scelta(s,`${idx}/${dir}/sostituto`);
}
// Un tiro reale resta in volo abbastanza da vedere partire il punto. Il
// controllo umano dà il comando opposto, attraverso partita.update.
for(const dir of [1,-1])for(const umano of [false,true]){
  const {t}=prepara(0,dir),punto=E.occupanteAttacco(t,6),shooter=E.centroAttacco(t);
  for(const d of S.other(t).players)if(!d.isGK){d.x=-dir*7;d.z=(d.i-3)*2;}
  const prima={x:punto.x,z:punto.z},origine=posizioni();
  if(umano){G.autoplay=false;t.human=true;S.setCtrl(punto);I.inp.x=dir;}
  shooter.ballW=[shooter.x,.8,shooter.z];
  T.launch(shooter,S.goalX(t),2.5,8,1,'shot',0);
  let maxPasso=0;
  for(let n=0;n<18;n++){
    const vecchie=posizioni();P.update(dt);
    maxPasso=Math.max(maxPasso,...S.allPlayers.map((p,i)=>distanza(p,{x:vecchie[i][0],z:vecchie[i][1]})));
  }
  const avanzamento=(punto.x-prima.x)*dir;
  verifica(G.state==='play'&&B.state==='flight'&&B.kind==='shot',`${dir}/${umano}: tiro reale ancora in volo`);
  verifica(umano?avanzamento>.15&&S.ctrl===punto:avanzamento<-.2,`${dir}/${umano}: ${umano?'levetta umana prevale':'punto riassegnato rientra nuotando'}`,{avanzamento});
  verifica(maxPasso<.08,`${dir}/${umano}: nessun salto nel ciclo partita`,{maxPasso});
  verifica(origine.some(([x,z],i)=>S.allPlayers[i].x!==x||S.allPlayers[i].z!==z),`${dir}/${umano}: movimento effettivo`);
  misure.push({scena:'nuoto',dir,umano,avanzamento,maxPasso});
}
// Respinta vera sul muro: dopo il contatto termina il rientro preventivo sul
// tiro. I recuperi conservano le coordinate e aprono la difesa dalla posizione
// raggiunta, senza rimettere gli atleti nei vecchi posti.
for(const idx of [0,1])for(const dir of [1,-1]){
  const {t,o}=prepara(idx,dir),punto=E.occupanteAttacco(t,6),shooter=t.players[3],muro=o.players[4];
  for(const p of S.allPlayers){if(p!==shooter&&p!==muro){p.x=-dir*6;p.z=p.isGK?8:(p.i-3)*2;}}
  Object.assign(shooter,{x:dir*4.5,z:0,ballW:[dir*4.5,.6,0]});
  Object.assign(muro,{x:dir*7,z:0});
  T.launch(shooter,dir*9.5,.6,0,.35,'shot',0);caso=0;
  let frame=0;
  while(B.kind==='shot'&&G.state==='play'&&frame++<35){G.time+=dt;F.updateBall(dt);}
  verifica(B.kind==='rebound'&&B.toccoDifesa===o,`${idx}/${dir}: il tiro viene respinto dal muro`);
  const prima=posizioni(),tg=A.attackTarget(punto);
  verifica(!vicino(profondita(t,tg),15),`${idx}/${dir}: sulla respinta finisce il rientro da tiro`);
  verifica(identiche(prima),`${idx}/${dir}: leggere la respinta non ricolloca i corpi`);
  const mappa=t.occupantiAttacco;R.giveBall(muro);
  verifica(G.possTeam===o&&t.occupantiAttacco===mappa&&identiche(prima),`${idx}/${dir}: nuovo possesso conserva mappa e coordinate`);
  const difesa=A.aiTarget(punto);
  verifica(Number.isFinite(difesa.x+difesa.z)&&!vicino(profondita(t,difesa),15)&&identiche(prima),`${idx}/${dir}: difende dalle coordinate raggiunte`);
  misure.push({scena:'respinta',idx,dir,frame,bersaglioRespinta:tg,bersaglioDifesa:difesa});
}
// Due corsie occupate in controfuga. Le distanze sono dalla linea di porta attaccata.
function preparaDue(dir, lato=1){
  const {t,o}=prepara(1,dir),h=t.players[2],appoggio=t.players[3];
  const libero=o.players[2],compagno=o.players[3],gx=S.goalX(t);
  const metti=(p,d,z)=>Object.assign(p,{x:gx-dir*d,z:dir*lato*z});
  for(const p of S.allPlayers)if(!p.isGK)metti(p,19+p.i*.4,(p.i-3)*2);
  metti(h,11,3.8);metti(appoggio,10,-3.4);metti(libero,8.5,.4);
  Object.assign(B,{state:'held',kind:null,holder:h,target:null,lastTeam:t,x:h.x,z:h.z});
  G.possT=G.time-3;
  const bersaglio=p=>{const b=A.aiTarget(p);return {d:(gx-b.x)*dir,z:b.z*dir*lato};};
  return {t,o,h,appoggio,libero,compagno,metti,bersaglio};
}
for(const dir of [1,-1])for(const lato of [1,-1]){
  const {appoggio,libero,compagno,metti,bersaglio}=preparaDue(dir,lato);
  const vicinoPalla=b=>b.z>2.65&&b.d<10.5, copreAppoggio=b=>b.z< -1.6&&b.d<=10.2;
  const leggi=(nome,ok)=>{
    G.time+=dt;
    const prima=posizioni(),a=bersaglio(libero),b=bersaglio(compagno);
    verifica(ok(a,b)&&identiche(prima),`${dir}/${lato}: ${nome}`,{libero:a,compagno:b});
    return a;
  };
  const centrale=a=>Math.abs(a.z)<1.1&&a.d<10&&a.d>=6.5;
  const senzaAiuto=leggi('il solo difensore protegge l’interno fra le due corsie',centrale);
  metti(compagno,11.8,3.7);
  leggi('chi insegue da dietro non sostituisce il difensore già davanti',centrale);
  metti(compagno,10,-8.7);
  leggi('un giocatore largo sul bordo non copre il ricevitore',centrale);
  metti(compagno,12,-3.1);
  leggi('compagno ancora dietro: raggiunge il ricevitore mentre il libero temporeggia',(a,b)=>centrale(a)&&copreAppoggio(b));
  metti(compagno,9.3,-3);
  for(const key of ['excluded','uscendo','stunUntil']){
    compagno[key]=key==='stunUntil'?G.time+3:true;
    leggi('compagno non disponibile: '+key,centrale);
    compagno[key]=key==='stunUntil'?0:false;
  }
  const conAiuto=leggi('compagno rientrato sul ricevitore: il libero prende il portatore',(a,b)=>vicinoPalla(a)&&copreAppoggio(b));
  metti(compagno,10.4,3.6);
  leggi('compagno rientrato sul portatore: il libero copre il ricevitore',(a,b)=>copreAppoggio(a)&&vicinoPalla(b));
  metti(compagno,20,3);metti(appoggio,14,-3.4);
  const uno=leggi('uno contro uno: il portatore si contrasta ancora sulla linea di porta',vicinoPalla);
  metti(appoggio,10,3.1);
  leggi('due attaccanti nella stessa corsia non aprono la diagonale',vicinoPalla);
  metti(appoggio,10,-3.4);appoggio.uscendo=true;
  leggi('chi nuota al cambio non è un secondo attaccante',vicinoPalla);
  misure.push({scena:'due contro uno',dir,lato,senzaAiuto,conAiuto,uno});
}
// Il ricevitore è nove metri avanti. Un secondo difensore vicino alla
// palla può già rallentarla pur essendo lontano dal punto d'intercetto.
for(const dir of [1,-1])for(const lato of [1,-1]){
  const {h,appoggio,libero,compagno,metti,bersaglio}=preparaDue(dir,lato);
  metti(h,13.5,0);metti(appoggio,4.5,3.5);metti(libero,3.2,2.4);
  Object.assign(B,{x:h.x,z:h.z});
  for(const coperto of [false,true]){
    metti(compagno,coperto?12.3:15.5,.4);G.time+=dt;
    const a=bersaglio(libero),b=bersaglio(compagno);
    verifica(coperto?a.z>2.7&&a.d<4.5&&b.d>10:Math.abs(a.z)<2,
      `${dir}/${lato}: diagonale lunga con ${coperto?'portatore già coperto':'compagno ancora dietro'}`,{libero:a,compagno:b});
  }
}
// I due difensori nuotano davvero sui bersagli scelti nel ciclo partita;
// si misura l'istante della consegna e dove si trova allora il rientrante.
for(const dir of [1,-1]){
  const {h,appoggio,libero,compagno,metti,bersaglio}=preparaDue(dir);
  metti(compagno,9,-6.45);
  const iniziale=bersaglio(libero);
  let frame=0,distAlCambio=null,passoMax=0;
  while(frame<120&&G.state==='play'&&B.holder===h){
    const prima={x:compagno.x,z:compagno.z};P.update(dt);frame++;
    passoMax=Math.max(passoMax,distanza(compagno,prima));
    const b=bersaglio(libero);
    if(Math.abs(b.z-h.z*dir)<.9){distAlCambio=distanza(compagno,appoggio);break;}
  }
  verifica(Math.abs(iniziale.z)<1.1&&frame>2&&distAlCambio!==null&&distAlCambio<2.8&&passoMax<.09,
    `${dir}: la consegna avviene dopo il rientro a nuoto del compagno`,{frame,distAlCambio,passoMax});
  misure.push({scena:'consegna a nuoto',dir,frame,distAlCambio,passoMax});
}
// Passaggio fisico fra i due attaccanti e prima ricezione, con il difensore
// ancora solo. L'assenza del portatore nei fotogrammi di volo non libera il centro.
for(const dir of [1,-1]){
  const {h,appoggio,libero,bersaglio}=preparaDue(dir);
  const iniziale=bersaglio(libero);
  h.ballW=[h.x,.78,h.z];T.doPass(h,appoggio);
  let frame=0,scarto=0;
  while(B.state==='flight'&&frame++<90){
    G.time+=dt;
    const b=bersaglio(libero);
    scarto=Math.max(scarto,Math.hypot(b.d-iniziale.d,b.z-iniziale.z));
    F.updateBall(dt);
  }
  G.time+=dt;
  const arrivo=bersaglio(libero);
  verifica(frame>12&&B.holder===appoggio,`${dir}: servizio reale ricevuto dal secondo attaccante`,{frame});
  verifica(scarto<.4&&Math.abs(arrivo.z)<1.1,`${dir}: posizione interna durante il passaggio e al cambio di portatore`,{scarto,arrivo});
  misure.push({scena:'passaggio nel due contro uno',dir,frame,scarto,arrivo});
}
for(const dir of [1,-1]){
  const {o,libero}=preparaDue(dir);
  G.autoplay=false;o.human=true;S.setCtrl(libero);I.inp.z=-dir;
  const prima=libero.z;
  for(let n=0;n<12;n++)P.update(dt);
  verifica(S.ctrl===libero&&(libero.z-prima)*dir<-.08,`${dir}: la levetta guida il difensore sul lato scelto`,{spostamento:(libero.z-prima)*dir});
}
const falliti=esiti.filter(e=>!e.ok),report={totale:esiti.length,passati:esiti.length-falliti.length,falliti,misure};
if(arg('salva'))fs.writeFileSync(arg('salva'),JSON.stringify(report,null,2)+'\n');
for(const e of falliti)console.error('FAIL '+e.nome+(e.dati?' '+JSON.stringify(e.dati):''));
console.log(`Rientro posizioni v0.96: ${report.passati}/${report.totale} PASS; 24 disposizioni in parità, 12 in superiorità, 4 sequenze di nuoto, 4 respinte, 4 disposizioni due contro uno, 2 consegne a nuoto e 2 passaggi in transizione.`);
if(!process.argv.includes('--diagnosi'))assert.equal(falliti.length,0,'rientro dal posto attuale e controlli conservati');
