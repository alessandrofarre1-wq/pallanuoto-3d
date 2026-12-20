// Posizioni vere di gioco in metri, con scelte del motore nei due sensi di attacco.
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode();
globalThis.window=globalThis;
let estrazione=.95;
window.__rnd=()=>estrazione;
const S=await import('../src/stato.js'),A=await import('../src/ia.js'),R=await import('../src/regole.js');
const E=await import('../src/entrate.js'),ST=await import('../src/statistiche.js'),P=await import('../src/ritmo-attacco.js');
const Q=await import('../src/schemi.js'),T=await import('../src/tiri.js'),J=await import('../src/giocatori.js'),L=await import('../src/lotta.js');
const {game:G,ball:B}=S,risultati=[];
const distanza=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const misura=(nome,ok,m)=>risultati.push({nome,ok:!!ok,misura:m});
for(const dir of [1,-1]){
  const t=S.teams[0],o=S.teams[1],gx=12.5*dir;
  const metti=(p,prof,z)=>Object.assign(p,{x:gx-dir*prof,z:z*dir,vx:0,vz:0});
  function prepara(){
    J.applicaSquadre('ITA','HUN');ST.azzeraStatistiche();S.fight.active=false;
    t.dir=dir;o.dir=-dir;
    Object.assign(G,{autoplay:true,time:(G.time||0)+30,possTeam:t,state:'play',period:1,clock:80,shot:20,passaggi:4,penalty:null});
    S.setCtrl(null);G.possT=G.time-7;
    for(const squadra of S.teams){
      Q.applicaSchema(squadra,Q.copiaSchema('arco'));E.resetDisposizioneTattica(squadra);
      Object.assign(squadra,{cambio:null,human:false,contro:null,defPlay:0,entrataDopo:Infinity,appoggioChiesto:null});
      for(const p of squadra.players){
        Object.assign(p,{cut:null,act:null,excluded:false,uscendo:false,contactT:0,stamina:1,stunUntil:0,decideT:99,pressatoUntil:0});
        metti(p,15+p.i*.5,-6);
      }
    }
    metti(o.players[0],.4,0);
    const [e,b,h]=[t.players[4],t.players[2],t.players[6]];
    metti(h,7,-2);metti(e,2.2,-2);metti(b,5.8,3.1);R.giveBall(h);ST.apriAzione(t);
    const blocco=t.blocco={chi:b,su:o.players[4],entrante:e,punto:{x:b.x,z:b.z},
      uscita:{x:gx-dir*4.15,z:dir*3.1},possT:G.possT,t0:G.time-.6,fino:G.time+2.2,fase:'sosta',uscitaDa:G.time};
    return {e,b,h,blocco};
  }
  {
    const {b,blocco}=prepara(),vicino=t.players[3];
    metti(vicino,6.35,3.1);const prima=distanza(b,vicino);
    A.aggiornaSchemi(t);
    const dopo=distanza(blocco.uscita,vicino);
    misura(dir+' uscita dal contatto iniziale',!blocco.uscitaChiusa&&dopo>=1.05&&dopo>prima,{prima,dopo});
  }
  {
    const {h,b,blocco}=prepara();
    A.aggiornaSchemi(t);
    const prima={...blocco.uscita};
    Object.assign(h,prima);G.time+=.21;
    A.aggiornaSchemi(t);
    misura(dir+' portatore sullo scarico: cambia traiettoria o copre il posto',distanza(h,blocco.uscita)>=1.05, {prima:distanza(h,prima),dopo:distanza(h,blocco.uscita)});
    misura(dir+' nessun teletrasporto',distanza(b,{x:gx-dir*5.8,z:3.1*dir})===0);
  }
  {
    const {b,h,blocco}=prepara();
    Object.assign(B,{state:'flight',kind:'pass',holder:null,target:h});
    A.aggiornaSchemi(t);
    const attende=blocco.uscitaChiusa&&distanza(b,blocco.uscita)===0;
    R.giveBall(h);G.time+=.21;A.aggiornaSchemi(t);
    misura(dir+' rilegge alla presa dopo il passaggio',attende&&!blocco.uscitaChiusa&&distanza(b,blocco.uscita)>1,{metri:distanza(b,blocco.uscita)});
  }
  {
    const {blocco}=prepara();o.players[1].excluded=true;
    A.aggiornaSchemi(t);misura(dir+' superiorità usa il suo schema',t.blocco!==blocco);
  }
  // Geometria osservata nel seme 57, primo tempo a 1:56. L'ala ha un
  // corridoio fisico, ma il difensore vicino può ancora intercettare.
  for(const risposta of ['scarica','si richiude','pressing appena iniziato']){
    prepara();
    const centro=t.players[1],ala=t.players[2],d=o.players[4];
    const inAcqua=(p,[x,z])=>Object.assign(p,{x:-x*dir,z:-z*dir,vx:0,vz:0});
    [[-9.43,.93],[-10.66,-6.64],[-6.42,4.71],[-7.22,-4.32],[-5.5,.03],[-10.46,7.03]].forEach((q,i)=>inAcqua(t.players[i+1],q));
    [[-10.85,.46],[-10.71,5.87],[-7.13,4.34],[-11.17,-5.16],[-8.66,.72],[-6.3,-.09],[-7.93,-3.85]].forEach((q,i)=>inAcqua(o.players[i],q));
    R.giveBall(centro);Object.assign(B,{x:centro.x,z:centro.z,holdTime:risposta==='pressing appena iniziato'?1:3.1});
    Object.assign(centro,{fx:.97*dir,fz:-.25*dir,pressatoDa:d,pressatoUntil:G.time+.8,act:null,turnedUntil:0});
    Object.assign(S.fight,{active:true,boa:centro,def:d,decT:0,holdT:B.holdTime,v:-.69});
    const rischio=T.passLaneRisk(centro,ala),disponibile=T.bestPassTarget(centro,false);
    L.boaHold(centro,d,1/60);
    const preparaPassaggio=centro.act?.kind==='pass';
    if(risposta==='si richiude')Object.assign(o.players[3],{x:(ala.x+centro.x)/2,z:(ala.z+centro.z)/2});
    for(let i=0;i<60&&centro.act&&!centro.act.done;i++){G.time+=1/60;T.updateActs(1/60);}
    const lanciato=B.state==='flight'&&B.kind==='pass'&&B.target===ala;
    misura(dir+' boa '+risposta,!disponibile&&rischio>.30&&rischio<.42&&
      (risposta==='scarica'?preparaPassaggio&&lanciato:risposta==='si richiude'?preparaPassaggio&&!lanciato:!preparaPassaggio&&!lanciato),
      {rischio,opzione:disponibile?.i,preparaPassaggio,lanciato,appoggio:t.appoggioChiesto?.chi?.i});
  }
  // Nei primi secondi del giro: un centro ben piazzato deve poter concludere.
  // La squadra continua a costruire se l'unico passaggio interno è chiuso.
  for(const mano of ['D','S']){
    const {h}=prepara(),boa=E.centroAttacco(t),dif=E.difensoreEntrata(boa);
    t.blocco=null;metti(h,6,0);metti(boa,2.6,.1);metti(dif,1.3,.1);
    metti(o.players[0],.1,-.8);boa.fx=-dir;boa.fz=0;boa.mano=mano;
    for(const q of t.players)if(![boa,h].includes(q)&&!q.isGK)metti(q,10,7);
    R.giveBall(h);ST.apriAzione(t);ST.azioneAperta().t0=G.time;S.setCtrl(null);
    const presa=T.occasioneBoa(h,boa,true), servizio=T.bestPassTarget(h,false);
    misura(dir+' '+mano+' spalla protetta prima del giro',presa&&servizio===boa,servizio?.i);
    metti(dif,3.8,.1);
    misura(dir+' '+mano+' anticipo toglie il servizio precoce',presa&&!P.giroCompiuto(t)&&
      !T.occasioneBoa(h,boa,true)&&T.bestPassTarget(h,false)!==boa);
    metti(dif,1.25,-.5);
    R.giveBall(boa);Object.assign(B,{x:boa.x,z:boa.z,holdTime:1.1});
    Object.assign(boa,{fx:-dir,fz:0,ricevutoDopoFinta:false,act:null,turnedUntil:0,girata:null});
    Object.assign(S.fight,{active:true,boa,def:dif,decT:0,holdT:1.1,v:.5,forza:0});
    G.autoplay=false;t.human=true;S.setCtrl(boa);L.boaHold(boa,dif,1/60);
    misura(dir+' '+mano+' la scelta manuale resta aperta',!boa.act&&!boa.girata&&B.holder===boa);
    G.autoplay=true;t.human=false;S.setCtrl(null);
    const giroInCorso=!P.giroCompiuto(t);
    L.boaHold(boa,dif,1/60);
    misura(dir+' '+mano+' dopo 1 s protegge ancora la palla',B.holder===boa&&!boa.act&&!boa.girata);
    S.fight.decT=0;estrazione=.05;L.boaHold(boa,dif,1/60);estrazione=.95;
    const gesto=boa.act?.kind;
    for(let i=0;i<60&&boa.act&&!boa.act.done;i++){G.time+=1/60;T.updateActs(1/60);}
    misura(dir+' '+mano+' uno contro uno durante il giro: tiro dalla presa',giroInCorso&&
      T.diSchiena(gesto)&&B.state==='flight'&&B.kind==='shot'&&B.shooter===boa,{gesto,stato:B.state});
  }
  for(const motivo of ['arretra marcato','rientra libero','dai e vai','portatore contrastato','ripartenza']){
    const {b:p,h:q}=prepara(),d=o.players[3];metti(p,6,2);metti(q,7,-2);metti(d,6.7,2);
    R.giveBall(p);T.doPass(p,q);assert.equal(B.target,q);G.time+=.4;R.giveBall(q);
    metti(p,motivo==='dai e vai'?4.5:7.6,2);
    if(motivo!=='rientra libero')metti(d,motivo==='dai e vai'?5.2:8.3,2);
    else metti(d,4.8,2);
    if(motivo==='ripartenza')t.contro={t0:G.time};
    if(motivo==='portatore contrastato')q.pressatoUntil=G.time+.5;
    const costo=P.penalitaRitorno(q,p,{press:motivo==='portatore contrastato'?1:3,spazio:T.openness(p)});
    misura(dir+' '+motivo,motivo==='arretra marcato'?costo>0:costo===0,costo);
  }
}
for(const r of risultati)if(!r.ok||process.argv.includes('--dettagli'))console.log(r.ok?'PASS':'FAIL',r.nome,r.misura??'');
assert.ok(risultati.every(r=>r.ok),'letture del blocco e della circolazione');
console.log('PASS blocco, circolazione e scarico del centroboa:',risultati.length,'casi nei due versi');
