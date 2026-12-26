// v2.03, giro con la palla (video di Ale del 26/12). Ale: «di solito è un movimento che viene fatto da chi riceve o dal portiere o dal compagno per andare
// in controfuga - aumenta la precisione del passaggio perché se il giocatore non si gira rischia di non vederla». Gioco vero con la palla vera: chi nuota
// verso la porta e riceve alla mano una palla che arriva da dietro si alza al lancio, si gira a guardarla, la prende in alto, finisce il giro dalla stessa
// parte e riparte a nuoto. Si controlla quando lo fa e quando no, che la prenda sempre, che il giro disegnato sia continuo (mai indietro, mai uno scatto),
// che la mano arrivi sulla palla, che la palla non passi sulla testa, e che il disegno non cambi il gioco. Poi chi gioca: finisce il giro prima di passare
// o tirare, va incontro alla palla comunque tenga la levetta, e il tiro al volo chiesto subito annulla il giro. Uso: npm run giro-ricezione [-- --no-build]
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),errori=[];
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(400000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=21;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__seme=v=>{seed=v;};
    window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async()=>{
    const H=window.__pallanuoto,G=H.game,B=H.ball,[A,D]=H.teams;H.renderer.render=()=>{};
    const {render}=await import('/src/grafica/render.js'),{movePlayer,updateBall}=await import('/src/fisica.js'),{doPass,updateActs}=await import('/src/tiri.js');
    const {giroPossibile}=await import('/src/giro-ricezione.js'),{GIRO_RICEZIONE}=await import('/src/taratura.js'),{GIRO_PRESA_VISTA}=await import('/src/grafica/giro-vista.js');
    const {azzeraGara}=await import('/src/azzera-gara.js'),{aiCarrier}=await import('/src/ia.js');
    const I=await import('/src/input.js'),{humanControl,aiutoGuida,resetTap}=await import('/src/controllo.js'),St=await import('/src/stato.js'),{foul}=await import('/src/regole.js');
    const V3=H.allPlayers[0].mesh.g.position.constructor,w=o=>o.getWorldPosition(new V3()),giro=a=>Math.atan2(Math.sin(a),Math.cos(a));
    // tutti lontani; chi riceve nuota verso la porta, chi passa dietro (o davanti), un difensore sulla sua strada (se no la palla andrebbe in acqua davanti a lui)
    function scena(o){
      const {dir,mano,lato,da}=o,gx=12.5*dir,m=A.players[4],p=da==='portiere'?A.players[0]:A.players[6],dif=D.players[3];
      A.dir=dir;D.dir=-dir;H.__setCtrl(null);H.replay.interrompiReplay();H.fight.active=false;
      Object.assign(G,{state:'play',time:G.time+60,period:1,clock:200,shot:24,after:null,penalty:null,possTeam:A,autoplay:!o.umano,sfida:null,fermoFallo:null,rimessaLaterale:null});
      G.possT=G.time-(o.schierati?20:2);
      for(const t of H.teams){ t.human=t===A&&!!o.umano;t.contro=null;
        for(const q of t.players)Object.assign(q,{x:-11*dir,z:t===A?8.5:-8.5,fx:t.dir,fz:0,vx:0,vz:0,act:null,cut:null,charging:false,chargeT:0,oriz:0,orizPrec:0,phase:0,contactT:0,excluded:false,
          uscendo:false,freeThrow:false,voloPronto:false,stamina:1,stunUntil:0,fakeUntil:0,girata:null,J:null,palmi:null,giuntiVista:null,bracciaVista:null,spina:null,pesca:null,fintaPronto:0,
          giroPresa:null,giroPV:null,giroVista:0,ricevutoT:-9}); }
      Object.assign(m,{x:o.vicino?gx-dir*7:(o.lungo?1:-3)*dir,z:(da==='portiere'?4:2)*lato,fx:dir,fz:0,vx:o.fermo?0:dir*1.5,vz:0,oriz:o.fermo?0:1,orizPrec:o.fermo?0:1,mano,scheda:{...m.scheda}});
      if(da==='portiere')Object.assign(p,{x:-gx+dir,z:.4*lato}); else Object.assign(p,o.davanti?{x:m.x+6.5*dir,z:m.z+2.5*lato}:{x:m.x-(o.corto?3.2:6.5)*dir,z:m.z-(o.proprioDietro?0:2.5)*lato});
      if(!o.senzaDifensore)Object.assign(dif,{x:m.x+dir*3.5,z:m.z*.8});
      // un compagno libero più avanti: a chi gioca serve per passare, al computer per il lancio lungo in ripartenza
      if(o.umano||o.contro)Object.assign(A.players[2],{x:m.x+8*dir,z:-m.z});
      if(o.contro)A.contro={t0:G.time,fino:G.time+20,schema:'base'};
      resetTap();Object.assign(I.inp,{x:0,z:0,sprint:false,toccoSprint:false,pass:false,shoot:false,legacyShoot:false,lob:false,cmd:false});Object.assign(I.prev,I.inp);
      H.regole.giveBall(p);B.holdTime=.9;
      return {m,p,gx};
    }
    // il gioco va avanti da solo: chi riceve nuota verso la porta, poi verso il punto dove arriva la palla (come fa il computer), poi di nuovo verso la porta
    function prova(o,fps=60,disegna=true){
      window.__seme(21);      // ogni prova con lo stesso caso: si possono confrontare
      const {m,p,gx}=scena(o),dt=1/fps,C=m.mesh.corpo,sf=m.mano==='S'?'S':'D',serie=[],gioco=[];
      // come muoviVerso di partita.js: verso il punto, sempre più piano negli ultimi 0,8 m
      const verso=(x,z,h=dt)=>{ const dx=x-m.x,dz=z-m.z,d=Math.hypot(dx,dz),s=d>.12?Math.min(1,d/.8)/d:0;movePlayer(m,dx*s,dz*s,d>.6,h); };
      for(let n=0;n<fps*.5;n++){ G.time+=dt;if(o.fermo)movePlayer(m,0,0,false,dt);else verso(gx,0);if(disegna)render(dt,G.time*1000); }
      const possibile=giroPossibile(p,m,Math.hypot(p.x-m.x,p.z-m.z)/13);
      doPass(p,m);
      const e={o,fps,possibile,verso:m.giroPresa?.verso||0,volo:m.giroPresa?m.giroPresa.arrivo-G.time:Math.hypot(B.tx-B.x,B.tz-B.z)/Math.hypot(B.vx,B.vz),teso:B.tipoPassaggio==='teso'&&!B.sullAcqua,
        acqua:!!B.sullAcqua,presa:-1,dritto:-1,nuota:-1,finito:-1,ricordo:-1,agisce:-1,lancio:-1,taglio:-1,gesto:'',scarto:false,annullato:false,voloPronto:false,voloCompagno:false,fasi:''};
      let prima=null,pallaPrima=null;
      for(let n=0;n<fps*3.2;n++){
        const passo=o.lento?.includes(n)?.11:dt,dopoPresa=e.presa>=0?n-e.presa:-1;      // un fotogramma lento: il gioco conta al massimo un decimo di secondo vero per 1,1
        G.time+=passo;
        if(o.intercetta===n)H.regole.giveBall(D.players[3]);      // un difensore la prende a metà volo
        if(o.umano){      // chi gioca, come in partita.js: prima i comandi, poi la levetta (con l'aiuto verso la palla)
          Object.assign(I.prev,I.inp);I.inp.toccoSprint=false;
          if(o.leva&&e.presa<0)Object.assign(I.inp,{x:o.leva[0]*o.dir,z:o.leva[1]*o.lato,sprint:true});      // levetta tenuta per tutto il volo: verso la porta, in diagonale, di lato
          if(e.presa>=0&&o.leva)Object.assign(I.inp,{x:0,z:0,sprint:false});
          // i tasti: fotogrammi dopo la presa (PASSA, comando avanzato e SPRINT sono tocchi; TIRO è tenuto da tiroDa a tiroA) o dopo il lancio (voloDa, voloA)
          const tra=(a,b)=>a!==undefined&&dopoPresa>=a&&dopoPresa<(b??a+1);
          I.inp.pass=tra(o.passaA);I.inp.cmd=tra(o.cmdA);if(tra(o.passaA)||tra(o.cmdA))Object.assign(I.inp,{x:o.dir,z:0});
          // SPRINT con la levetta in diagonale e un avversario a 1,4 m davanti: fuori dal giro qui parte il dribbling
          if(tra(o.sprintA)){ Object.assign(D.players[3],{x:m.x+o.dir*1.4,z:m.z});Object.assign(I.inp,{sprint:true,toccoSprint:true,x:.8*o.dir,z:.6}); } else if(o.sprintA!==undefined)I.inp.sprint=false;
          I.inp.shoot=I.inp.legacyShoot=tra(o.tiroDa,o.tiroA??Infinity)||(o.voloDa!==undefined&&n>=o.voloDa&&n<(o.voloA??Infinity));
          if(tra(o.falloA)){ e.primaDelFallo=!!m.giroPresa;foul(D.players[3],m);e.dopoIlFallo=!!m.giroPresa;e.stato=G.state;break; }
          // dopo il passaggio il comando va a chi riceve, come in partita
          const chi=e.lancio>=0&&St.ctrl?St.ctrl:m;
          humanControl(chi,passo);
          if(chi===m){ const g=aiutoGuida(m,I.inp.x,I.inp.z);movePlayer(m,g[0],g[1],!!I.inp.sprint,passo); } else { movePlayer(m,0,0,false,passo);if(chi.voloPronto)e.voloCompagno=true; }
          updateActs(passo);      // i gesti vanno avanti come nella partita
          if(e.taglio<0&&A.players.some(q=>q.cut))e.taglio=n;
        }
        else if(B.state==='flight'&&B.target===m)verso(B.tx,B.tz,passo);
        else if(o.computer&&B.holder===m){      // decide il computer: quando fa qualcosa con la palla?
          if(o.fretta==='azione')G.shot=1;if(o.fretta==='tempo')G.clock=1;
          aiCarrier(m,passo);verso(m.target?.x??gx,m.target?.z??0,passo); }
        else verso(gx,0,passo);
        if(e.presa<0)e.voloPronto=!!m.voloPronto;
        if(m.giroPresa?.annullato)e.annullato=true;
        if(m.scarto)e.scarto=true;
        if(e.presa>=0&&e.agisce<0&&(m.act&&!m.act.done||m.charging)){e.agisce=n;e.gesto=m.charging?'carica':m.act.kind;}
        updateBall(passo);
        if(e.presa<0&&B.holder===m){e.presa=n;if(o.senzaAttesa)m.giroPresa=null;}      // senzaAttesa: come se la regola non ci fosse
        if(e.presa<0&&B.state!=='flight'&&o.intercetta===undefined){e.persa=B.state;break;}
        if(e.presa>=0&&e.lancio<0&&B.state==='flight'&&B.shooter===m)e.lancio=n;
        if(e.presa>=0&&e.dritto<0&&(m.oriz||0)>.2)e.dritto=n;
        if(e.presa>=0&&e.nuota<0&&(m.oriz||0)>.8)e.nuota=n;
        if(e.ricordo<0&&e.verso&&!m.giroPresa)e.ricordo=n;
        gioco.push([m.x,m.z,m.oriz||0,m.fx,m.fz]);
        if(!disegna)continue;
        // senzaGiro: si disegna tutto tranne il giro, per vedere che il gioco resta lo stesso
        const tiene=m.giroPresa;if(o.senzaGiro){m.giroPresa=null;m.giroPV=null;}
        render(passo,G.time*1000);
        if(o.senzaGiro)m.giroPresa=tiene;
        if(o.fermo0===n){ const g0=m.giroPV?m.giroPV.g:null;render(0,G.time*1000);e.fermo=[g0,m.giroPV?m.giroPV.g:null]; }      // un fotogramma a gioco fermo
        m.mesh.g.updateWorldMatrix(true,true);
        const O=C.ossa,bacino=w(O.bacino),testa=w(O.testa),palmo=w(C.prese[sf]),palla=H.ball3d.position.clone(),g=m.giroPV?m.giroPV.g:null;
        const arti=['piedeD','piedeS','manoD','manoS'].map(k=>w(O[k]).sub(bacino));
        // dove sta la palla rispetto al fronte disegnato (0 = davanti); ry: da che parte è girata la figura disegnata, gy: da che parte guarda il gioco
        const gy=Math.atan2(-m.fz,m.fx),fronte=gy+(g||0),alla=Math.atan2(-(B.z-m.z),B.x-m.x);
        const q={n,g,ry:m.mesh.g.rotation.y,gy,fase:m.giroPV?.fase||'',oriz:+(m.oriz||0).toFixed(2),mano:palmo.distanceTo(palla),palmoY:palmo.y,testaY:testa.y,faccia:palla.distanceTo(testa),vista:Math.abs(giro(alla-fronte)),
          vel:prima?Math.max(...arti.map((x,k)=>x.distanceTo(prima.arti[k])/passo)):0,stato:C.pallaVideo?.stato||'',arti,
          salto:pallaPrima?palla.distanceTo(pallaPrima)-Math.hypot(B.vx,B.vy,B.vz)*passo:0,passo};
        if(q.fase&&!e.fasi.endsWith(q.fase))e.fasi+=(e.fasi?' ':'')+q.fase;
        if(e.finito<0&&(e.presa>=0||o.intercetta!==undefined&&n>o.intercetta)&&g===null)e.finito=n;
        serie.push(q);prima=q;pallaPrima=palla;
      }
      e.resta=!!m.giroPresa;e.restaVista=!!m.giroPV;e.fronteFinale=Math.abs(giro(m.mesh.g.rotation.y-Math.atan2(-m.fz,m.fx)));e.gioco=gioco;
      e.serie=serie.map(q=>({...q,arti:0}));
      return e;
    }
    const casi=[],controlli=[];
    for(const da of ['portiere','compagno'])for(const dir of [1,-1])for(const mano of ['D','S'])for(const lato of [1,-1])casi.push(prova({da,dir,mano,lato}));
    const dietro=[1,-1].flatMap(lato=>['D','S'].map(mano=>prova({da:'compagno',dir:1,mano,lato,proprioDietro:true})));
    const tempi=[30,120].map(fps=>prova({da:'portiere',dir:1,mano:'D',lato:1},fps));
    // il computer in ripartenza, con un compagno libero più avanti da lanciare: finisce il giro prima di passare; senza la regola passerebbe prima; a tempo
    // quasi scaduto (dell'azione o del periodo) non aspetta
    const computer=[{},{senzaAttesa:true},{fretta:'azione'},{fretta:'tempo'}].map(x=>{ const e=prova({da:'compagno',dir:1,mano:'D',lato:1,computer:true,contro:true,...x},60,false);
      return {...x,presa:e.presa,agisce:e.agisce,gesto:e.gesto,verso:e.verso}; });
    // il giro è solo disegno: disegnando tutto tranne il giro chi riceve fa la stessa strada, dal lancio a quando è ripartito. La palla non si confronta:
    // parte dalla mano disegnata di chi passa (p.ballW) e cambia di qualche centimetro anche fra due prove uguali
    const senza=prova({da:'portiere',dir:1,mano:'D',lato:1,senzaGiro:true}),con=casi[0];
    for(const [nome,o] of [['davanti',{davanti:true}],['fermo',{fermo:true}],['vicino alla porta',{vicino:true}],['attacco schierato',{schierati:true}],['volo corto',{corto:true}],['palla in acqua',{senzaDifensore:true}]])
      controlli.push({nome,...prova({da:'compagno',dir:1,mano:'D',lato:1,...o}),gioco:0,serie:0});
    // lancio lungo, palla intercettata, fotogrammi lenti e gioco fermo
    const leggero=e=>({...e,gioco:0});
    const lungo=leggero(prova({da:'portiere',dir:1,mano:'D',lato:1,lungo:true}));
    const intercetto=leggero(prova({da:'portiere',dir:1,mano:'D',lato:1,intercetta:21}));
    const lento=leggero(prova({da:'portiere',dir:1,mano:'D',lato:1,lento:[30,55],fermo0:50}));
    // chi gioca
    const gioca=x=>leggero(prova({da:'compagno',dir:1,mano:'D',lato:1,umano:true,...x}));
    const umano={ passa:gioca({passaA:2,sprintA:5}), tiro:gioca({tiroDa:2}),
      passaTiro:gioca({passaA:2,tiroDa:8}), tiroPassa:gioca({tiroDa:2,passaA:12}), passaVolo:gioca({passaA:2,tiroDa:8,tiroA:11}),
      entrata:gioca({cmdA:2}), fallo:gioca({falloA:3}),
      subito:gioca({voloDa:1,voloA:4}), tardi:gioca({voloDa:18}), primaDelLimite:gioca({voloDa:6,voloA:9}), dopoIlLimite:gioca({voloDa:10,voloA:13}),
      leva:['portiere','compagno','lungo'].flatMap(da=>[[1,0],[.7,.7],[.7,-.7],[0,1],[0,-1]].flatMap(leva=>[1,-1].map(lato=>{ const e=prova({da:da==='lungo'?'portiere':da,lungo:da==='lungo',dir:lato,mano:'D',lato,umano:true,leva},60,false);
        return {da,leva,lato,verso:e.verso,volo:+e.volo.toFixed(2),presa:e.presa,persa:e.persa||''}; }))) };
    // quando la regola dice di no, uno per uno: si parte dal caso buono e si cambia una cosa sola
    const {m,p}=scena({da:'compagno',dir:1,mano:'D',lato:1}),base=giroPossibile(p,m,.6),no={},angoli={};
    const prova1=(nome,cambia,rimetti)=>{ cambia();no[nome]=giroPossibile(p,m,.6);rimetti(); };
    prova1('portiere',()=>{m.isGK=true;},()=>{m.isGK=false;});
    prova1('espulso',()=>{m.excluded=true;},()=>{m.excluded=false;});
    prova1('sta uscendo',()=>{m.uscendo=true;},()=>{m.uscendo=false;});
    prova1('tiro libero',()=>{m.freeThrow=true;},()=>{m.freeThrow=false;});
    prova1('gioco fermo',()=>{G.state='fermo';},()=>{G.state='play';});
    prova1('nuota di lato',()=>{m.vx=0;m.vz=1.5;},()=>{m.vx=1.5;m.vz=0;});
    prova1('nuota verso la sua porta',()=>{m.vx=-1.5;},()=>{m.vx=1.5;});
    prova1('non è disteso',()=>{m.oriz=.3;},()=>{m.oriz=1;});
    prova1('attacco schierato',()=>{G.possT=G.time-GIRO_RICEZIONE.eta-1;},()=>{G.possT=G.time-2;});
    prova1('azione quasi finita',()=>{G.shot=.6+GIRO_RICEZIONE.dopo+GIRO_RICEZIONE.fretta-.1;},()=>{G.shot=24;});
    prova1('tempo quasi finito',()=>{G.clock=.6+GIRO_RICEZIONE.dopo+GIRO_RICEZIONE.fretta-.1;},()=>{G.clock=200;});
    const sufficiente=(()=>{ G.shot=.6+GIRO_RICEZIONE.dopo+GIRO_RICEZIONE.fretta+.1;const v=giroPossibile(p,m,.6);G.shot=24;return v; })();
    // da dove arriva la palla: chi passa a 6 m, a un angolo dato dal fronte di chi riceve
    const px=p.x,pz=p.z;
    for(const a of [GIRO_RICEZIONE.dietro-.15,GIRO_RICEZIONE.dietro+.15,-GIRO_RICEZIONE.dietro+.15,-GIRO_RICEZIONE.dietro-.15,GIRO_RICEZIONE.proprioDietro+.1,-GIRO_RICEZIONE.proprioDietro-.1]){
      p.x=m.x+6*Math.cos(a);p.z=m.z+6*Math.sin(a);angoli[a.toFixed(2)]=giroPossibile(p,m,.6); }
    p.x=px;p.z=pz;
    m.giroPresa={verso:1,t0:0,arrivo:1,fino:null};m.giroPV={g:1,v:0,dir:1,meta:null,fase:'va',t0:0,testa:0};azzeraGara();const ricordo=!m.giroPresa&&!m.giroPV;
    const lunghezza=Math.min(senza.gioco.length,con.gioco.length);
    return {casi:casi.map(leggero),dietro:dietro.map(leggero),tempi:tempi.map(leggero),uguale:senza.presa===con.presa?Math.max(...con.gioco.slice(0,lunghezza).map((a,i)=>Math.max(...a.map((x,k)=>Math.abs(x-senza.gioco[i][k]))))):9,lunghezza,
      senzaGiro:Math.max(0,...senza.serie.map(q=>Math.abs(q.g||0))),controlli,computer,lungo,intercetto,lento,umano,base,no,sufficiente,angoli,ricordo,R:GIRO_RICEZIONE,V:GIRO_PRESA_VISTA};
  });
  const n=(x,k=2)=>(+x).toFixed(k),{R,V}=r,mani=[],DUE=2*Math.PI,ang=a=>Math.atan2(Math.sin(a),Math.cos(a)),mediana=(v,q=.5)=>[...v].sort((a,b)=>a-b)[Math.min(v.length-1,Math.floor(v.length*q))];
  // la figura disegnata: di quanto gira a ogni fotogramma, nel verso del giro (rad)
  const passi=(s,verso)=>s.slice(1).map((q,i)=>({n:q.n,d:ang(q.ry-s[i].ry)*verso,passo:q.passo}));
  // il giro disegnato: sempre dalla stessa parte, mai indietro, mai uno scatto, un giro intero. Si misura sul numero del giro e sulla figura disegnata
  function giroContinuo(e,nome,finoA){
    const s=e.serie,dt=1/e.fps,giri=s.filter(q=>q.g!==null),verso=-e.verso;let passo=0,indietro=0,spinta=0,vPrec=giri[0].g*verso/giri[0].passo;      // prima del primo fotogramma era fermo
    for(let i=1;i<giri.length;i++){ const d=(giri[i].g-giri[i-1].g)*verso,v=d/giri[i].passo;passo=Math.max(passo,v);indietro=Math.min(indietro,d);
      if(giri[i].n===giri[i-1].n+1&&giri[i].passo<=dt*1.01)spinta=Math.max(spinta,Math.abs(v-vPrec)/dt);vPrec=v; }
    const massimo=Math.max(...giri.map(q=>q.g*verso));
    assert.ok(indietro>-.002,`${nome}: il giro non torna indietro (${n(indietro,3)} rad)`);
    assert.ok(passo<=V.gira*1.02,`${nome}: nessuno scatto nel giro (${n(passo,1)} rad/s, al massimo ${V.gira})`);
    assert.ok(spinta<=V.spinta*1.05,`${nome}: il giro parte e si ferma piano (${n(spinta,0)} rad/s², al massimo ${V.spinta})`);
    // la figura: finché il gioco tiene fermo il fronte (fino a finoA) gira solo per il giro; dopo si aggiunge il gioco che la porta verso dove nuota
    const fig=passi(s.filter(q=>q.n<=finoA),verso),poi=passi(s.filter(q=>q.n>=finoA),verso);
    const figIndietro=Math.min(0,...fig.map(x=>x.d)),figPasso=Math.max(0,...fig.map(x=>x.d/x.passo)),figTotale=fig.reduce((a,x)=>a+x.d,0),figPoi=Math.max(0,...poi.map(x=>Math.abs(x.d)/x.passo));
    assert.ok(figIndietro>-.004,`${nome}: la figura disegnata non torna indietro (${n(figIndietro,3)} rad)`);
    assert.ok(figPasso<=V.gira*1.03,`${nome}: la figura disegnata gira senza scatti (${n(figPasso,1)} rad/s)`);
    assert.ok(figPoi<=V.gira*1.03+6,`${nome}: nessuno scatto della figura nemmeno dopo (${n(figPoi,1)} rad/s)`);
    return {massimo,figTotale,figPasso,figPoi};
  }
  // 1. quando sì: dal portiere e dal compagno, verso le due porte, destri e mancini, dai due lati
  for(const e of [...r.casi,...r.dietro,...r.tempi]){
    const o=e.o,nome=`${o.da} dir ${o.dir} mano ${o.mano} lato ${o.lato}${o.proprioDietro?' proprio dietro':''} a ${e.fps} fps`,s=e.serie,f=e.fps,dt=1/f;
    assert.ok(e.teso&&e.verso!==0&&e.possibile===e.verso,`${nome}: passaggio teso alla mano con il giro (${e.teso}, ${e.verso}, ${e.possibile})`);
    // gira dalla parte da cui arriva la palla; se è proprio dietro, dalla parte del braccio che prende
    assert.equal(e.verso,o.proprioDietro?(o.mano==='S'?-1:1):-o.dir*o.lato,`${nome}: verso del giro`);
    assert.ok(e.presa>=0&&!e.persa,`${nome}: la prende (${e.persa||''})`);
    const alla=s.find(q=>q.n===e.presa),dopo=s.filter(q=>q.n>=e.presa&&q.n<=e.presa+Math.round(.35*f));
    // si alza subito e resta dritto fino a finire il giro, poi riparte a nuoto
    const t3=s.find(q=>q.n===Math.round(.3*f));
    assert.ok(e.volo<.45||t3.oriz<.3,`${nome}: si alza al lancio (assetto ${t3.oriz} dopo 0,3 s)`);
    assert.ok(alla.oriz<.05,`${nome}: dritto alla presa (${alla.oriz})`);
    assert.ok((e.dritto-e.presa)*dt>=R.dopo-.03,`${nome}: resta dritto ${n((e.dritto-e.presa)*dt)} s dopo la presa`);
    assert.ok(e.nuota>0&&(e.nuota-e.presa)*dt<R.dopo+.5,`${nome}: riparte a nuoto ${n((e.nuota-e.presa)*dt)} s dopo la presa`);
    assert.ok(!e.resta&&!e.restaVista&&e.ricordo>0&&e.finito>0,`${nome}: finito il giro non resta niente`);
    const fin=e.presa+Math.round(R.dopo*f),G=giroContinuo(e,nome,fin);
    assert.ok(G.massimo>DUE-.03&&G.massimo<DUE+.02,`${nome}: un giro intero (${n(G.massimo)} rad)`);
    assert.ok(G.figTotale>DUE-.4&&G.figTotale<DUE+.05,`${nome}: la figura disegnata fa quasi tutto il giro prima di ripartire (${n(G.figTotale)} rad)`);
    assert.ok(e.fronteFinale<.25,`${nome}: alla fine guarda dove guarda il gioco (${n(e.fronteFinale)} rad)`);
    // quando riparte a nuoto il giro è quasi finito (mancano meno di 20 gradi), e poco dopo lo è del tutto
    const riparte=s.find(q=>q.n===fin),manca=riparte.g===null?0:DUE+riparte.g*e.verso;
    assert.ok(manca<.35&&(e.finito-e.presa)*dt<R.dopo+.35,`${nome}: quando riparte mancano ${n(manca)} rad, giro finito ${n((e.finito-e.presa)*dt)} s dopo la presa`);
    // alla presa guarda la palla, e la mano ci arriva in alto
    assert.ok(alla.vista<.75,`${nome}: alla presa ha la palla davanti (${n(alla.vista)} rad)`);
    const mano=Math.min(...dopo.map(q=>q.mano)),tardi=s.find(q=>q.n===e.presa+Math.round(.12*f));
    assert.ok(alla.mano<.45&&tardi.mano<.16&&mano<.14,`${nome}: la mano arriva sulla palla (${n(alla.mano)} alla presa, ${n(tardi.mano)} dopo 0,12 s, poi ${n(mano)})`);
    assert.ok(alla.palmoY>alla.testaY-.05,`${nome}: la prende in alto (mano ${n(alla.palmoY)}, testa ${n(alla.testaY)})`);
    mani.push(alla.mano);
    // regole d'oro di Ale: niente scatti di mani e piedi, la palla non passa dentro la testa
    const vel=Math.max(...s.filter(q=>q.n<=e.nuota).map(q=>q.vel)),faccia=Math.min(...s.filter(q=>q.n>=e.presa&&q.n<=e.finito).map(q=>q.faccia));
    assert.ok(vel<16,`${nome}: mani e piedi senza scatti (${n(vel,1)} m/s)`);
    assert.ok(faccia>.24,`${nome}: la palla non entra nella testa (${n(faccia)} m dal centro)`);
    e.riga=`${nome}: volo ${n(e.volo)} s, mano a ${n(alla.mano)} m alla presa e ${n(tardi.mano)} dopo 0,12 s, a ${n(alla.palmoY-alla.testaY)} m dalla cima della testa, palla davanti entro ${n(alla.vista)} rad, giro finito ${n((e.finito-e.presa)*dt)} s dopo, nuota dopo ${n((e.nuota-e.presa)*dt)} s, arti ${n(vel,1)} m/s, palla a ${n(faccia)} dalla testa, figura ${n(G.figPasso,1)} e poi ${n(G.figPoi,1)} rad/s`;
  }
  for(const e of [...r.casi,...r.dietro,...r.tempi])console.log(e.riga);
  console.log(`mano alla presa: mediana ${n(mediana(mani))} m, otto su dieci entro ${n(mediana(mani,.8))} m`);
  assert.ok(mediana(mani)<.37&&mediana(mani,.8)<.41,`la mano è vicina alla palla già alla presa (mediana ${n(mediana(mani))}, otto su dieci entro ${n(mediana(mani,.8))} m)`);
  // 2. lancio lungo: finché nuota disteso non gira; palla intercettata: il giro si chiude senza scatti; fotogramma lento o gioco fermo: il giro non si perde
  { const e=r.lungo,s=e.serie,disteso=Math.max(0,...s.filter(q=>q.oriz>.6&&q.n<e.presa).map(q=>Math.abs(q.g||0))),fin=e.presa+Math.round(R.dopo*e.fps);
    assert.ok(e.volo>R.prima+.05&&e.verso&&e.presa>0,`lancio lungo: volo di ${n(e.volo)} s con il giro, presa ${e.presa>0}`);
    assert.ok(disteso<.3,`lancio lungo: finché nuota disteso non gira (${n(disteso)} rad)`);
    const G=giroContinuo(e,'lancio lungo',fin);
    assert.ok(G.massimo>DUE-.03&&G.massimo<DUE+.02&&!e.resta&&!e.restaVista,`lancio lungo: un giro intero (${n(G.massimo)} rad)`);
    console.log(`lancio lungo: volo ${n(e.volo)} s, da disteso gira ${n(disteso)} rad, giro intero ${n(G.massimo)} rad`); }
  { const e=r.intercetto,s=e.serie,giri=s.filter(q=>q.g!==null),quando=s.find(q=>q.n===e.o.intercetta),massimo=Math.max(...giri.map(q=>Math.abs(q.g)));
    let passo=0;for(let i=1;i<giri.length;i++)passo=Math.max(passo,Math.abs(giri[i].g-giri[i-1].g)*e.fps);
    const figura=Math.max(...passi(s,1).map(x=>Math.abs(x.d)/x.passo));
    assert.ok(e.verso&&e.presa<0&&quando.g!==null&&Math.abs(quando.g)>.3,`palla intercettata: stava già girando (${n(quando.g||0)} rad)`);
    assert.ok(e.ricordo>0&&e.ricordo<=e.o.intercetta+1&&!e.resta&&!e.restaVista&&e.finito>0,`palla intercettata: il giro si dimentica subito (fotogramma ${e.ricordo}) e alla fine non resta niente`);
    assert.ok(passo<=V.gira*1.02&&figura<=V.gira*1.03+6,`palla intercettata: si chiude senza scatti (${n(passo,1)} rad/s, la figura ${n(figura,1)})`);
    assert.ok(e.fronteFinale<.25,`palla intercettata: alla fine guarda dove guarda il gioco (${n(e.fronteFinale)} rad)`);
    console.log(`palla intercettata a ${n(quando.g)} rad: fasi ${e.fasi}, al massimo ${n(massimo)} rad e ${n(passo,1)} rad/s, chiuso ${n((e.finito-e.o.intercetta)/e.fps)} s dopo`); }
  { const e=r.lento,s=e.serie,fin=e.presa+Math.round(R.dopo*e.fps);
    for(const k of e.o.lento){ const q=s.find(x=>x.n===k),prima=s.find(x=>x.n===k-1);
      assert.ok(q.g!==null&&prima.g!==null&&Math.abs(q.g-prima.g)<=V.gira*.1*1.02,`fotogramma lento (${k}): il giro continua senza scatto (${n(prima.g??0)} → ${n(q.g??0)} rad)`); }
    assert.ok(e.fermo&&e.fermo[0]!==null&&e.fermo[0]===e.fermo[1],`a gioco fermo il giro resta com'è (${e.fermo})`);
    const G=giroContinuo(e,'fotogramma lento',fin);
    assert.ok(e.presa>0&&G.massimo>DUE-.03&&G.massimo<DUE+.02&&!e.resta&&!e.restaVista,`fotogramma lento: la prende e fa un giro intero (${n(G.massimo)} rad)`);
    console.log(`fotogrammi lenti e gioco fermo: giro intero ${n(G.massimo)} rad, al massimo ${n(G.figPasso,1)} rad/s`); }
  // 3. il computer
  { const [calmo,libero,azione,tempo]=r.computer,dopo=e=>(e.agisce-e.presa)/60;
    for(const e of r.computer)assert.ok(e.verso&&e.presa>0&&e.agisce>=0,`il computer in ripartenza riceve con il giro e poi fa qualcosa (${JSON.stringify(e)})`);
    assert.ok(dopo(calmo)>=R.dopo-.02,`il computer finisce il giro prima di passare o tirare (${n(dopo(calmo))} s dopo la presa)`);
    assert.ok(dopo(libero)<dopo(calmo)-.15,`senza la regola avrebbe passato prima: la prova distingue (${n(dopo(libero))} contro ${n(dopo(calmo))} s)`);
    assert.ok(dopo(azione)<R.dopo-.1&&dopo(tempo)<R.dopo-.1,`a tempo quasi scaduto, dell'azione o del periodo, il computer non aspetta la fine del giro (${n(dopo(azione))} e ${n(dopo(tempo))} s dopo la presa)`);
    console.log(`il computer (${calmo.gesto}) ${n(dopo(calmo))} s dopo la presa; senza la regola ${n(dopo(libero))}; ad azione quasi finita ${n(dopo(azione))}, a tempo quasi finito ${n(dopo(tempo))}`); }
  // 4. chi gioca
  { const U=r.umano,f=60,dopo=e=>(e.agisce-e.presa)/f;
    // PASSA toccato subito dopo la presa (e poi SPRINT con la levetta verso la porta): il passaggio parte a giro finito, senza dribbling in mezzo
    { const e=U.passa,s=e.serie,lancio=s.find(q=>q.n===e.lancio),fronte=lancio?Math.abs(ang(lancio.ry-lancio.gy)):9;
      assert.ok(e.verso&&e.presa>0&&e.gesto==='pass'&&e.lancio>0,`chi gioca: PASSA toccato durante il giro fa partire il passaggio (${e.gesto}, lancio ${e.lancio})`);
      assert.ok(dopo(e)>=R.dopo-.02&&dopo(e)<R.dopo+.08,`chi gioca: il passaggio comincia a giro finito (${n(dopo(e))} s dopo la presa)`);
      assert.ok(!e.scarto,'chi gioca: nessun dribbling mentre finisce il giro');
      assert.ok(fronte<.45&&lancio.salto<.15,`chi gioca: al lancio la figura guarda dove guarda il gioco (${n(fronte)} rad) e la palla parte dalla mano (${n(lancio.salto)} m)`);
      const G=giroContinuo(e,'chi gioca, passaggio',e.presa+Math.round(R.dopo*f));
      console.log(`chi gioca: PASSA toccato 0,03 s dopo la presa, il passaggio comincia ${n(dopo(e))} s dopo e la palla parte ${n((e.lancio-e.presa)/f)} s dopo, figura a ${n(fronte)} rad dal gioco, palla a ${n(lancio.salto)} m dalla mano, giro ${n(G.massimo)} rad`); }
    { const e=U.tiro;
      assert.ok(e.verso&&e.presa>0&&e.agisce>0&&e.gesto==='carica'&&dopo(e)>=R.dopo-.02&&dopo(e)<R.dopo+.08,`chi gioca: TIRO premuto e tenuto durante il giro comincia a caricare a giro finito (${e.gesto} ${n(dopo(e))} s dopo la presa)`);
      console.log(`chi gioca: TIRO tenuto durante il giro, ${e.gesto} ${n(dopo(e))} s dopo la presa`); }
    // PASSA e TIRO insieme, nei due ordini: vince il passaggio, come fuori dal giro
    for(const [nome,e] of [['PASSA e poi TIRO tenuto',U.passaTiro],['TIRO tenuto e poi PASSA',U.tiroPassa]])
      assert.ok(e.verso&&e.presa>0&&e.gesto==='pass'&&e.lancio>0&&dopo(e)>=R.dopo-.02&&dopo(e)<R.dopo+.08,`chi gioca: ${nome} durante il giro, parte il passaggio (${e.gesto} ${n(dopo(e))} s dopo la presa, lancio ${e.lancio})`);
    // PASSA e poi un tocco di TIRO: tiro al volo di chi riceve, come quando il passaggio è già in corso; senza il tocco no
    assert.ok(U.passaVolo.gesto==='pass'&&U.passaVolo.lancio>0&&U.passaVolo.voloCompagno,`chi gioca: PASSA e poi TIRO toccato durante il giro arma il tiro al volo di chi riceve (${U.passaVolo.gesto}, ${U.passaVolo.voloCompagno})`);
    assert.ok(U.passa.lancio>0&&!U.passa.voloCompagno,'chi gioca: senza toccare TIRO chi riceve non tira al volo');
    // il comando avanzato fa entrare il compagno subito, senza aspettare la fine del giro
    assert.ok(U.entrata.verso&&U.entrata.presa>0&&U.entrata.taglio>=0&&(U.entrata.taglio-U.entrata.presa)/f<.1,`chi gioca: il comando avanzato durante il giro fa entrare il compagno subito (${n((U.entrata.taglio-U.entrata.presa)/f)} s dopo la presa)`);
    // il fischio di un fallo chiude il giro
    assert.ok(U.fallo.primaDelFallo&&!U.fallo.dopoIlFallo&&U.fallo.stato!=='play',`chi gioca: il fallo subito durante il giro lo chiude (prima ${U.fallo.primaDelFallo}, dopo ${U.fallo.dopoIlFallo}, gioco ${U.fallo.stato})`);
    console.log(`chi gioca: PASSA con TIRO tenuto ${n(dopo(U.passaTiro))} e ${n(dopo(U.tiroPassa))} s dopo la presa; tiro al volo di chi riceve ${U.passaVolo.voloCompagno}; entrata ${n((U.entrata.taglio-U.entrata.presa)/f)} s dopo la presa; fallo: giro chiuso`);
    // TIRO subito dopo il lancio: niente giro, tiro al volo; più tardi: il giro resta e il tiro al volo non si arma
    { const e=U.subito,giro=Math.max(0,...e.serie.map(q=>Math.abs(q.g||0)));
      assert.ok(e.verso&&e.annullato&&e.presa>0&&e.voloPronto&&giro<.05&&!e.restaVista,`chi gioca: il tiro al volo chiesto subito annulla il giro (annullato ${e.annullato}, pronto ${e.voloPronto}, giro ${n(giro)} rad)`);
      assert.ok(e.agisce>=0&&dopo(e)<.1&&e.gesto!=='pass',`chi gioca: e tira al volo (${e.gesto} ${n(dopo(e))} s dopo la presa)`);
      console.log(`chi gioca: TIRO subito dopo il lancio, niente giro e ${e.gesto} ${n(dopo(e))} s dopo la presa`); }
    { const e=U.tardi,G=giroContinuo(e,'chi gioca, tiro al volo chiesto tardi',e.presa+Math.round(R.dopo*f));
      assert.ok(e.verso&&!e.annullato&&e.presa>0&&!e.voloPronto&&G.massimo>DUE-.03,`chi gioca: il tiro al volo chiesto tardi non si arma e il giro resta (pronto ${e.voloPronto}, giro ${n(G.massimo)} rad)`);
      assert.ok(e.agisce<0,`chi gioca: TIRO tenuto da prima della presa non fa partire niente, nemmeno a giro finito (${e.gesto} ${n(dopo(e))} s)`); }
    // il limite: entro «volante» secondi dal lancio annulla, dopo no
    assert.ok(U.primaDelLimite.annullato&&U.primaDelLimite.voloPronto&&!U.dopoIlLimite.annullato&&!U.dopoIlLimite.voloPronto,
      `chi gioca: TIRO ${n(7/f)} s dopo il lancio annulla il giro, ${n(11/f)} s dopo no (limite ${R.volante} s: ${U.primaDelLimite.annullato} ${U.dopoIlLimite.annullato})`);
    for(const e of U.leva)assert.ok(e.verso&&e.presa>0,`chi gioca: con la levetta tenuta e SPRINT per tutto il volo la prende lo stesso (${JSON.stringify(e)})`);
    console.log(`chi gioca: levetta tenuta (verso la porta, in diagonale, di lato) e SPRINT nel volo, prese ${U.leva.filter(e=>e.presa>0).length} su ${U.leva.length}`); }
  // 5. quando no
  for(const e of r.controlli){ console.log(`senza giro, ${e.nome}: verso ${e.verso}, presa ${e.presa>=0}${e.acqua?', palla in acqua':''}`);
    assert.ok(e.verso===0&&(e.possibile===0||e.acqua),`${e.nome}: niente giro`);assert.ok(e.presa>=0||e.acqua,`${e.nome}: la prende lo stesso`); }      // la palla in acqua si va a prendere nuotando: non è di questa prova
  assert.ok(r.controlli.find(e=>e.nome==='palla in acqua').acqua,'il controllo della palla in acqua è davvero un passaggio in acqua');
  assert.ok(r.base!==0&&r.sufficiente===r.base,`il caso buono fa il giro, anche con il tempo appena sufficiente (${r.base}, ${r.sufficiente})`);
  for(const [nome,v] of Object.entries(r.no))assert.equal(v,0,`niente giro: ${nome}`);
  { const d=R.dietro,pd=R.proprioDietro,a=k=>r.angoli[k.toFixed(2)];
    assert.ok(a(d-.15)===0&&a(-d+.15)===0,`palla che arriva di fianco, appena prima di «dietro»: niente giro (${JSON.stringify(r.angoli)})`);
    assert.ok(a(d+.15)===1&&a(-d-.15)===-1,`palla che arriva appena dietro: giro dalla parte della palla (${JSON.stringify(r.angoli)})`);
    assert.ok(a(pd+.1)===1&&a(-pd-.1)===1,`palla proprio dietro: giro dalla parte del braccio che prende (${JSON.stringify(r.angoli)})`);
    console.log(`niente giro: ${Object.keys(r.no).join(', ')}; soglia «dietro» ${d} rad`); }
  // 6. il giro è solo disegno, e una gara nuova lo dimentica
  assert.ok(r.senzaGiro===0&&r.uguale<1e-9&&r.lunghezza>150,`il giro disegnato non cambia il gioco: disegnando tutto tranne il giro, chi riceve prende la palla nello stesso momento e fa la stessa strada (${r.lunghezza} fotogrammi, differenza ${r.uguale}, giro ${r.senzaGiro})`);
  console.log(`solo disegno: stessa presa e stessa strada per ${r.lunghezza} fotogrammi`);
  assert.ok(r.ricordo,'una gara nuova dimentica il giro rimasto a metà, nel gioco e nel disegno');
  assert.deepEqual(errori,[]);console.log('OK IL GIRO CON LA PALLA');
}finally{await browser.close();await server.close();}
