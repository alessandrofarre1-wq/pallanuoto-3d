// v1.34 (Ale 18/12: «Portiere: seconda parata e uscite. Tiri nuovi: tap-in»). Che cosa succede sotto porta dopo un tiro:
// 1. sul tiro i due attaccanti più vicini alla porta (entro RESPINTA.raggio) vanno davanti alla porta per la respinta, gli altri no;
// 2. sulla palla vagante davanti alla porta il portiere esce solo se ci arriva prima dell'attaccante più vicino; se no resta in porta;
// 3. la respinta in volo che passa a portata di mano la prende anche l'attacco (prima solo la difesa), ma l'attaccante non ferma
//    la palla che sta entrando in porta;
// 4. chi riprende la respinta vicino alla porta con una linea libera tira subito (motivo «respinta»); entro RESPINTA.tapIn è un
//    tap-in: palla toccata verso la porta senza forza (10-12 m/s), lontano dal portiere;
// 5. il giocatore di Ale con TIRO tenuto mentre la respinta gli arriva vicino fa il tap-in al volo.
// Le scene sono preparate; le decisioni le prendono le funzioni vere del gioco.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { RESPINTA } from '../src/taratura.js';

const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const pg=await browser.newPage({viewport:{width:844,height:390}}),errori=[];
  pg.on('pageerror',e=>errori.push(e.message));
  await pg.addInitScript(()=>{
    let seed=134,ora=0;
    window.__rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
    performance.now=()=>ora;window.requestAnimationFrame=fn=>{window.__raf=fn;return 1;};
    window.__passo=()=>{ora+=1000/60;window.__raf(ora);};
  });
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:120000,polling:100});
  const out=await pg.evaluate(async R0=>{
    const [S,T,R,P,Q,I,V,IA]=await Promise.all(['stato','tiri','regole','partita','schemi','input','replay','ia'].map(n=>import('/src/'+n+'.js')));
    const H=window.__pallanuoto,G=S.game,B=S.ball,dt=1/60;H.renderer.render=()=>{};let n=0;
    H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();
    function setup(dir,{umano=false}={}){
      I.resetInput();V.interrompiReplay();for(const k in I.touch.btn)I.touch.btn[k]=false;
      Object.assign(G,{state:'play',time:300+(++n)*30,passaggi:3,period:2,clock:300,shot:20,autoplay:!umano,penalty:null,rigoriFinali:null,after:null,
        fermoFallo:null,rigoreDifferito:null,possTeam:S.teams[0]});
      G.possT=G.time-9;S.setCtrl(null);
      const [t,o]=S.teams;t.dir=dir;o.dir=-dir;
      for(const team of S.teams){Q.applicaSchema(team,Q.copiaSchema('arco'));
        Object.assign(team,{human:false,accoppiamenti:null,occupantiAttacco:null,entrataAzione:null,rotazioneCentro:null,preparaEntrata:null,entrataDopo:Infinity,
          schemaStato:null,contro:null,coda:[],cambio:null,prossimoControllo:Infinity,timeouts:0,adattamentoEntrata:null,scambio:null,appoggioChiesto:null,
          vuoleTimeout:false,atkPlay:0,nextDrive:Infinity,cross:false,giroSchemi:0});}
      t.human=umano;
      for(const p of S.allPlayers)Object.assign(p,{vx:0,vz:0,fx:p.team.dir,fz:0,act:null,charging:false,chargeT:0,excluded:false,uscendo:false,freeThrow:false,
        girata:null,turnedUntil:0,pressatoUntil:0,pressatoDa:null,stunUntil:0,cut:null,appoggio:null,tackleCD:9,colpi:[],rientro:null,lunge:0,stamina:1,
        sblocco:null,motivoTiro:null,motivoFallo:null,pressatoDal:null,ricevutoPassaggio:false,decideT:0.3,reazioneT:0,daRespinta:-9,voloPronto:false,voloTocco:-9});
      S.fight.active=false;
      // attacco schierato; il 2 più vicino alla porta (a 4,3 m), ogni difensore a 1 m dal suo uomo verso la porta
      const gx=S.goalX(t),posti=[null,[2.6,0],[3.5,2.5],[1.8,-5.6],[5.5,4.4],[5.5,-4.4],[7,0]];
      for(let i=1;i<=6;i++){
        const a=t.players[i],d=o.players[i];Object.assign(a,{x:gx-dir*posti[i][0],z:posti[i][1]*dir});
        const ux=gx-a.x,uz=-a.z,ul=Math.hypot(ux,uz);Object.assign(d,{x:a.x+ux/ul,z:a.z+uz/ul,fx:-dir});
      }
      for(const team of S.teams)Object.assign(team.players[0],{x:S.ownGoalX(team)+team.dir*.7,z:0});
      return {t,o,gx,gk:o.players[0]};
    }
    const consegna=(p,hold=0)=>{R.giveBall(p);B.x=p.x;B.z=p.z;B.holdTime=hold;};
    // palla respinta in volo (come dopo una parata: toccoPortiere in fisica.js) tirata da «tiratore»
    const respinta=(tiratore,x,y,z,vx,vy,vz)=>{
      Object.assign(B,{state:'flight',holder:null,kind:'rebound',afterShot:true,daTiro:true,shooter:tiratore,lastTeam:tiratore.team,pickupCD:0,
        x,y,z,vx,vy,vz,wx:0,wy:0,wz:0,flightT:.3,target:null,ignora:null,inRete:false,rigore:false,tentativoPortiere:null});
    };
    const out={crash:[],portiere:[],presa:[],rete:[],seconda:[],umano:[]};
    for(const dir of [1,-1]){
      // 1. CRASH: tira il 6 da 7 m; vanno sulla respinta l'1 (2,6 m) e il 2 (4,3 m), non gli altri
      { const {t,gx}=setup(dir),s=t.players[6];consegna(s,1);T.doShoot(s,1,false,null);
        const bersagli=t.players.filter(q=>!q.isGK&&q!==s).map(q=>{const r=IA.aiTarget(q);
          const crash=!!(r&&r.sprint&&Math.abs(r.x-(gx-dir*R0.davanti))<1e-6);return {i:q.i,crash,dPorta:+Math.hypot(gx-q.x,q.z).toFixed(1),z:r?.z};});
        out.crash.push({dir,bersagli,volo:B.state==='flight'&&B.kind==='shot'}); }
      // 2. PORTIERE SULLA PALLA VAGANTE davanti alla porta: l'1 è a 0,6 m dalla palla (il portiere a 2,4 m) → resta in porta;
      //    con l'attaccante lontano (oltre 4 m) ci va
      for(const vicino of [true,false]){
        const {t,o,gx,gk}=setup(dir),a=t.players[1];
        Object.assign(B,{state:'free',holder:null,kind:'rebound',afterShot:true,shooter:t.players[6],lastTeam:t,x:gx-dir*3,y:.11,z:1.2,vx:0,vy:0,vz:0,pickupCD:0});
        Object.assign(a,vicino?{x:B.x-dir*.6,z:1.2}:{x:B.x-dir*4.5,z:1.2});
        for(const q of S.allPlayers)if(!q.isGK&&q!==a&&Math.hypot(q.x-B.x,q.z-B.z)<5)q.x=gx-dir*9;      // nessun altro vicino alla palla
        G.time+=.01;const r=IA.aiTarget(gk);
        const vaSullaPalla=!!(r&&r.sprint&&Math.hypot(r.x-B.x,r.z-B.z)<.5);
        out.portiere.push({dir,vicino,vaSullaPalla,dPortiere:+Math.hypot(gk.x-B.x,gk.z-B.z).toFixed(1),dAttaccante:+Math.hypot(a.x-B.x,a.z-B.z).toFixed(1)}); }
      // 3. PRESA DELLA RESPINTA IN VOLO: la palla torna verso l'1 a mezz'aria, a 0,3 m di lato
      { const {t,o,gx,gk}=setup(dir),a=t.players[1];Object.assign(gk,{stunUntil:G.time+5});Object.assign(o.players[1],{z:a.z+1.6});
        respinta(t.players[6],gx-dir*1.4,.7,.3,-dir*5,.6,0);
        let f=0;for(;f<40&&B.state==='flight';f++){P.update(dt);V.interrompiReplay();}
        out.presa.push({dir,chi:B.holder===a?'attaccante':B.holder?(B.holder.team===t?'compagno':'difesa'):B.state,frame:f,
          daRespinta:B.holder===a?+(G.time-a.daRespinta).toFixed(2):null,inVolo:B.raccordoPresa?.y>.2}); }
      // 3b. ...ma la respinta che entra in porta (portiere fuori causa) non la ferma l'attaccante davanti alla rete
      // (a 0,45 m dalla linea della palla: a portata di mano, fuori dal corpo che la farebbe rimbalzare)
      { const {t,o,gx,gk}=setup(dir),a=t.players[1];Object.assign(gk,{z:-3.2,stunUntil:G.time+5});Object.assign(a,{x:gx-dir*1,z:.05});
        for(const q of o.players)if(!q.isGK)q.x=gx-dir*9;
        const prima=t.score;respinta(t.players[6],gx-dir*2.2,.6,.5,dir*7,.5,0);
        let f=0,presa=false;for(;f<60&&G.state==='play';f++){P.update(dt);V.interrompiReplay();if(B.holder===a)presa=true;}
        out.rete.push({dir,presa,gol:t.score-prima}); }
      // 4. SECONDA CONCLUSIONE: l'1 ha appena ripreso la respinta (a 3,5 m e a 1,8 m), il suo marcatore a 1,2 m di lato
      for(const d of [3.5,1.8]){
        const {t,o,gx}=setup(dir),a=t.players[1],m=o.players[1];
        Object.assign(a,{x:gx-dir*d,z:.4*dir});Object.assign(m,{x:a.x+dir*.2,z:a.z+1.2*dir});
        B.afterShot=true;B.shooter=t.players[6];consegna(a);
        const t0=G.time,rev=B.revisioneTiro;let atto=null,f=0;
        for(;f<60;f++){P.update(dt);V.interrompiReplay();if(!atto&&a.act&&!a.act.done)atto={tipo:a.act.kind,motivo:a.motivoTiro};
          if(B.revisioneTiro!==rev||G.state!=='play'||B.holder!==a)break;}
        const v=Math.hypot(B.vx,B.vy,B.vz);
        out.seconda.push({dir,d,daRespinta:a.daRespinta===t0,gesto:B.shooter===a&&B.state==='flight'?B.kind:B.holder===a?null:'persa',dopo:+(G.time-t0).toFixed(2),
          atto,tipo:B.tiroReplay?.tipo,velocita:+v.toFixed(1),zPorta:B.state==='flight'?+(B.z+B.vz*Math.abs((gx-B.x)/(B.vx||1))).toFixed(2):null,zPortiere:+o.players[0].z.toFixed(2)}); }
      // 5. TAP-IN DEL GIOCATORE DI ALE: TIRO tenuto mentre la respinta gli arriva (a 1,6 m dalla porta)
      { const {t,o,gx,gk}=setup(dir,{umano:true}),a=t.players[1];Object.assign(gk,{stunUntil:G.time+5});Object.assign(o.players[1],{z:a.z+1.6});Object.assign(a,{x:gx-dir*1.6,z:.3});S.setCtrl(a);
        respinta(t.players[6],gx-dir*.6,.7,.3,-dir*4,.8,0);I.touch.btn.shoot=true;
        const rev=B.revisioneTiro;let f=0,presa=false;
        for(;f<50;f++){P.update(dt);V.interrompiReplay();if(B.holder===a)presa=true;if(B.revisioneTiro!==rev)break;}
        I.touch.btn.shoot=false;
        out.umano.push({dir,presa,tiro:B.revisioneTiro!==rev&&B.shooter===a,tipo:B.tiroReplay?.tipo,velocita:+Math.hypot(B.vx,B.vy,B.vz).toFixed(1)}); }
    }
    return out;
  },{davanti:RESPINTA.davanti});
  console.log(JSON.stringify(out));
  assert.deepEqual(errori,[],'nessun errore nella pagina');
  for(const c of out.crash){
    assert.ok(c.volo,'il tiro è partito');
    const su=c.bersagli.filter(x=>x.crash).map(x=>x.i).sort();
    assert.deepEqual(su,[1,2],`verso ${c.dir}: vanno sulla respinta i due più vicini alla porta (${JSON.stringify(c.bersagli)})`);
    for(const x of c.bersagli.filter(x=>x.crash)) assert.ok(Math.abs(x.z)<=RESPINTA.lato+1e-9,'davanti alla porta, entro i pali allargati');
  }
  for(const c of out.portiere)
    assert.equal(c.vaSullaPalla,!c.vicino,`verso ${c.dir}: portiere a ${c.dPortiere} m, attaccante a ${c.dAttaccante} m → ${c.vicino?'resta in porta':'esce sulla palla'}`);
  for(const c of out.presa){
    assert.equal(c.chi,'attaccante',`verso ${c.dir}: l'attaccante prende la respinta in volo (${JSON.stringify(c)})`);
    assert.ok(c.inVolo,'presa a mezz\'aria, non dopo che è caduta in acqua');
  }
  for(const c of out.rete){
    assert.equal(c.presa,false,`verso ${c.dir}: l'attaccante non ferma la palla che entra in porta`);
    assert.equal(c.gol,1,`verso ${c.dir}: la respinta che entra è gol`);
  }
  for(const c of out.seconda){
    assert.ok(c.daRespinta,'la presa conta come respinta ripresa');
    assert.equal(c.gesto,'shot',`verso ${c.dir}, a ${c.d} m: tira subito (${JSON.stringify(c)})`);
    assert.equal(c.atto?.motivo,'respinta','motivo del tiro: respinta');
    // reazione, carica (polso 0,20 s dalla v2.26, tap-in 0,04 s) e frusta: la palla parte entro 0,6 s (prima il centroboa in lotta passava o la perdeva)
    assert.ok(c.dopo<=0.6,`la palla parte entro 0,6 s (${c.dopo} s)`);
    if(c.d<RESPINTA.tapIn){
      assert.equal(c.tipo,'tapin','vicinissimo è un tap-in');
      assert.ok(c.velocita<=13&&c.velocita>=8,`tap-in senza forza, 8-13 m/s (${c.velocita})`);
      assert.ok(Math.sign(c.zPorta)!==Math.sign(c.zPortiere)||Math.abs(c.zPortiere)<.05,'lontano dal portiere');
    } else assert.notEqual(c.tipo,'tapin','a 3,5 m è un tiro vero');
  }
  for(const c of out.umano){
    assert.ok(c.presa&&c.tiro,`verso ${c.dir}: il giocatore di Ale prende la respinta e tira al volo (${JSON.stringify(c)})`);
    assert.equal(c.tipo,'tapin','al volo a 1,6 m è un tap-in');
    assert.ok(c.velocita<=13,`tap-in al volo senza forza (${c.velocita} m/s)`);
  }
  console.log('PASS sotto porta v1.34: crash dei due più vicini, portiere che resta in porta se arriva dopo, presa della respinta in volo '+
    '(non sulla palla che entra), seconda conclusione e tap-in, tap-in al volo del giocatore di Ale; entrambi i versi');
}finally{await browser.close();await server.close();}
