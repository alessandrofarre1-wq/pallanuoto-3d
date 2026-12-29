// Replay vero: nuoto/passaggio/ricezione/tiro/gol, poi sola riproduzione della scena.
// v1.00: la rete in diretta, l'esultanza dal vivo in primo piano (il mondo continua nel tempo regolamentare del gol), poi il
// replay a mondo fermo in tre riprese del gesto (TV, linea di tiro, dalla porta) con stacchi netti e sigla.
// Uso: node tests/replay-v048.mjs [--foto]. GPU accesa soltanto in pochi fotogrammi (primo draw del replay, esultanza e riprese).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), foto=process.argv.includes('--foto');
// Un aggiornamento HMR durante la simulazione sostituirebbe lo stato della partita.
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,watch:null}});
await server.listen();
let browser;
try{
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1.5});
  const page=await context.newPage(), errors=[];
  page.setDefaultTimeout(120000); page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    let seed=71,calls=0; window.__setSeed=n=>{seed=n;calls=0;}; window.__rngState=()=>[seed,calls];
    window.__rnd=()=>{calls++;seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0; performance.now=()=>window.__now;
    window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__frame=()=>{window.__now+=1000/60;window.__raf(window.__now);};
  });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  await page.evaluate(async()=>{
    const HL=await import('/src/highlights.js'),[S,T,F,P,R,M,J,V,W,Q,A,I,PN,RG,U]=await Promise.all(['stato','tiri','fisica','partita','regole','menu','giocatori','grafica/render','grafica/scena','replay','grafica/replay','input','panchina','replay-regia','replay-ui'].map(n=>import('/src/'+n+'.js')));
    const H=window.__pallanuoto,G=S.game,B=S.ball,dt=1/60, real=W.renderer.render;
    const need=(ok,msg)=>{if(!ok)throw new Error(msg);};
    const D=window.__replay048={HL,S,T,F,P,R,M,J,V,W,Q,A,I,PN,RG,U,H,G,B,need,gpu:false,draws:0,riprese:0};
    W.renderer.render=function(...args){
      D.draws++;need(args[1]===W.camera,'una sola camera condivisa');
      const result=D.gpu?real.apply(this,args):undefined;
      D.sondaDraw?.();return result;
    };
    H.replay.forzaRegistrazione=true;
    H.cronaca.ascoltatori.push((tipo,titolo)=>{if(tipo==='ripresa'&&titolo==='Ripresa dal centro')D.riprese++;});
    D.paint=(dd=dt)=>{window.__now+=dd*1000;W.scene.updateMatrixWorld(true);const n=D.draws;V.render(dd,window.__now);need(D.draws===n+1,'un solo renderer.render per fotogramma');};
    D.prepare=()=>{
      window.__setSeed(71);M.newMatch(); I.resetInput(); G.state='play';G.time=100;G.possT=100;G.clock=180;G.shot=28;G.autoplay=false;G.after=null;S.fight.active=false;
      for(const t of S.teams){t.human=true;t.prossimoControllo=Infinity;t.coda=[];t.cambio=null;}
      for(const p of S.allPlayers)Object.assign(p,{x:(p.i-3)*1.8,z:p.team.idx?7:-7,vx:0,vz:0,fx:p.team.dir,fz:0,oriz:0,act:null,charging:false,excluded:false,uscendo:false,stamina:1,freeThrow:false,pressatoUntil:0,stunUntil:0,pf:0,J:null,palmi:null,spina:null});
      const p=S.teams[0].players[4],c=S.teams[0].players[6];Object.assign(p,{x:8,z:0,s:{...p.s,pre:99,pot:90}});Object.assign(c,{x:3,z:-1.4});
      Object.assign(S.teams[1].players[0],{x:12,z:8});R.giveBall(c);S.setCtrl(c);D.p=p;D.c=c;D.paint();
    };
    D.step=(n=1,motion=false)=>{
      for(let i=0;i<n;i++){
        const dd=G.state==='stop'?Math.min(dt,Math.max(G.timer,1e-12)):dt;
        Q.avanzaTempoReplay(dd);
        const saltati=Q.eseguiSaltoReplay(P.update);if(saltati)I.resetInput();
        if(Q.trattieniMondoReplay()){}
        else if(G.state==='stop'||G.state==='paused')P.update(dd);
        else if(G.state==='play'){
          G.time+=dd;if(motion){F.movePlayer(D.c,1,0,false,dd);F.movePlayer(D.p,.35,0,false,dd);}
          else{F.movePlayer(D.c,0,0,false,dd);F.movePlayer(D.p,0,0,false,dd);}
          T.updateActs(dd);F.updateBall(dd);
        }
        D.paint(dd);
      }
    };
    // fotogrammi fino alla condizione (al massimo max); restituisce quanti ne sono serviti
    D.stepFino=(cond,max,msg)=>{let n=0;while(!cond()&&n<max){D.step();n++;}need(cond(),msg);return n;};
    D.modo=()=>document.getElementById('replayOverlay')?.dataset.modo;
    D.engine=()=>JSON.stringify({
      giocatori:S.allPlayers.map(p=>({uid:p.uid,num:p.num,name:p.name,x:p.x,z:p.z,vx:p.vx,vz:p.vz,fx:p.fx,fz:p.fz,stamina:p.stamina,pf:p.pf,excluded:p.excluded,act:p.act&&{kind:p.act.kind,t:p.act.t,wind:p.act.wind,done:p.act.done,potenza:p.act.potenza}})),
      palla:{...Object.fromEntries(Object.entries(B).filter(([,v])=>v===null||['number','string','boolean'].includes(typeof v))),holder:B.holder?.uid,shooter:B.shooter?.uid,target:B.target?.uid,lastTeam:B.lastTeam?.idx,toccoDifesa:B.toccoDifesa?.idx,ignora:B.ignora?.uid,intercept:[...B.intercept].map(p=>p.uid),tiro:B.tiroReplay,spruzzo:B.spruzzo},
      game:{...Object.fromEntries(Object.entries(G).filter(([,v])=>v===null||['number','string','boolean'].includes(typeof v))),possTeam:G.possTeam?.idx,penalty:G.penalty?.uid},
      punteggio:S.teams.map(t=>t.score),stat:H.v046.statPartita,rng:window.__rngState()});
    D.visual=()=>{
      const n=[];W.scene.traverse(o=>n.push([o.id,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),o.visible,o.matrix.toArray(),o.matrixWorld.toArray(),o.modelViewMatrix.toArray(),o.normalMatrix.toArray(),o.bindMatrix?.toArray(),o.bindMatrixInverse?.toArray(),o.morphTargetInfluences,o.material?.map?.id,o.isInstancedMesh?[o.count,Array.from(o.instanceMatrix.array),Object.entries(o.geometry.attributes).filter(([,a])=>a.isInstancedBufferAttribute).map(([k,a])=>[k,Array.from(a.array)])]:null]));
      return JSON.stringify({n,camera:[W.camera.position.toArray(),W.camera.quaternion.toArray(),W.camera.matrixWorld.toArray(),W.camera.matrixWorldInverse.toArray(),W.camera.projectionMatrix.toArray()],u:S.allPlayers.map(p=>Object.entries(p.mesh.corpo.u).map(([k,u])=>[k,u.value?.isTexture?u.value.id:u.value?.toArray?u.value.toArray():u.value]))});
    };
    D.hash=tex=>{let n=2166136261;for(const b of tex.image.getContext('2d').getImageData(0,0,128,128).data)n=Math.imul(n^b,16777619);return n>>>0;};
    D.capMat=p=>{let m;p.mesh.g.traverse(o=>{if(o.material?.map===p.mesh.corpo.texNum)m=o.material;});return m;};
    D.manualGoal=()=>{R.giveBall(D.p);T.doShoot(D.p,.8,false,0);R.goalScored(S.teams[0]);};
    D.prepare();
  });
  const primiPiani=await page.evaluate(()=>{
    const D=window.__replay048,{R,T,B,G,W,A}=D,misure=[];
    for(const lato of ['D','S'])for(const sfasamento of [0,1]){
      D.prepare();const p=D.p;p.mano=lato;R.giveBall(p);p.charging=true;p.chargeT=1;D.step(30);
      const centro=W.ball3d.position.clone();
      // Passaggio appena arrivato: il volo del tiro di prima deve partire
      // dal medesimo punto mostrato, anche dentro il raccordo della presa.
      B.raccordoPresa={x:centro.x+.24,y:centro.y+.14,z:centro.z-.08,t:G.time};
      D.paint(0);const prima=W.ball3d.position.clone();
      const saltoOrigineTeorica=prima.distanceTo(centro.fromArray(p.ballVistaW));
      T.doShoot(p,.85,false,0);D.paint(0);
      const salto=W.ball3d.position.distanceTo(prima);
      D.need(salto<.002,'la palla salta al tiro dopo la ricezione '+lato+': '+salto);
      // Campioni reali di carica e frusta. Al rallentatore si misura il
      // centro nel riferimento della presa durante il possesso saldo.
      D.prepare();const q=D.p;q.mano=lato;R.giveBall(q);q.charging=true;q.chargeT=1;B.raccordoPresa=null;
      D.step(36+sfasamento);const mano=q.mesh.corpo.prese[lato];
      const aggancio=mano.worldToLocal(W.ball3d.position.clone());
      window.__formaFinta={stile:'polsoTeso',lato:0};
      T.startAct(q,'fake',.12,()=>{});
      const polso=q.mesh.corpo.ossa['mano'+lato],v=W.ball3d.position,orientamento=W.ball3d.quaternion;
      const diretta=[];
      let golCampionato,conteggio=A.diagnosticaReplay().count;
      function registra(){
        D.step();
        const n=A.diagnosticaReplay().count;
        if(B.inRete&&golCampionato===undefined&&n!==conteggio)golCampionato=window.__now/1000;
        conteggio=n;
        diretta.push({t:window.__now/1000,palla:v.clone(),polso:polso.getWorldQuaternion(orientamento.clone()),volo:B.state==='flight'});
      }
      for(let f=0;f<17;f++)registra();
      delete window.__formaFinta;
      q.charging=false;T.startAct(q,'shot',.30,()=>T.doShoot(q,.85,false,0));
      const tempoPreparazione=q.act.wind+q.act.frusta;
      for(let f=0;f<160&&golCampionato===undefined;f++)registra();
      D.need(golCampionato!==undefined,'gol del tiro registrato');D.step(42);
      const info=D.Q.statoReplay().info,ev=A.diagnosticaReplay().eventi;let massimo=0,campioni=0,campioniFinta=0;
      for(let i=0;i<140;i++){
        A.disegnaClipReplay(i/140,info,()=>{
          const r=A.ultimaRegiaReplay();
          const primaDelDistacco=ev.rilascio-r.sorgente;
          const nellaFinta=primaDelDistacco>tempoPreparazione+.05&&primaDelDistacco<tempoPreparazione+.23;
          if(!nellaFinta&&(primaDelDistacco>.25||primaDelDistacco<.05))return;
          if(nellaFinta)campioniFinta++;
          const atteso=mano.localToWorld(aggancio.clone());
          massimo=Math.max(massimo,W.ball3d.position.distanceTo(atteso));campioni++;
        });
      }
      D.need(campioni>=6&&campioniFinta>=3&&massimo<.003,'presa nel replay durante finta e tiro '+lato+' '+JSON.stringify({campioni,campioniFinta,massimo}));
      // Confronto al medesimo istante di partita, incluse le ultime dita
      // sulla palla e il primo frame del volo, sui due sfasamenti del buffer a 30 Hz.
      const volo=diretta.findIndex(f=>f.volo);
      let errorePalla=0,errorePolso=0,ultimoInMano=Infinity;
      for(let f=0;f<=volo+1;f++){
        const vero=diretta[f],istante=vero.t-golCampionato+ev.gol;
        let da=0,a=A.ripreseReplay()[0].fine-1e-8;
        if(istante<A.descriviFotogrammaReplay(da).sorgente)continue;
        for(let passo=0;passo<26;passo++){
          const mezzo=(da+a)/2;
          if(A.descriviFotogrammaReplay(mezzo).sorgente<istante)da=mezzo;
          else a=mezzo;
        }
        A.disegnaClipReplay((a+da)/2,info,()=>{
          const scarto=v.distanceTo(vero.palla);
          errorePalla=Math.max(errorePalla,scarto);
          errorePolso=Math.max(errorePolso,vero.polso.angleTo(polso.getWorldQuaternion(orientamento.clone())));
          if(f===volo-1)ultimoInMano=scarto;
        });
      }
      D.need(ultimoInMano<.001&&errorePalla<.001&&errorePolso<.001,'posa della diretta nel replay '+JSON.stringify({lato,sfasamento,ultimoInMano,errorePalla,errorePolso}));
      misure.push({lato,sfasamento,saltoOrigineTeorica,salto,campioni,campioniFinta,massimo,ultimoInMano,errorePalla,errorePolso});
    }
    D.prepare();return misure;
  });
  console.log('Mano e palla tra presa, tiro e replay',JSON.stringify(primiPiani));
  const core=await page.evaluate(()=>{
    const D=window.__replay048,{S,T,F,R,Q,A,RG,G,B,need}=D;
    // Primo gol esclusivamente fisico; il nuoto precedente offre fotogrammi realmente differenti.
    const x0=D.c.x;D.step(110,true);const nuoto={dx:D.c.x-x0,oriz:D.c.oriz};
    T.startAct(D.c,'pass',.08,()=>T.doPass(D.c,D.p),[D.p.x,D.p.z]);
    for(let i=0;i<150&&B.holder!==D.p;i++)D.step();
    need(B.holder===D.p&&G.passaggi===1,'passaggio e ricezione calcolati dalla fisica');
    S.setCtrl(D.p);
    const formaAtleta=()=>['uFormaAtleta','uFisicoAtleta','uSopracciglia','uTintaSopracciglia','uIride']
      .flatMap(nome=>D.p.mesh.corpo.u[nome].value.toArray());
    const old={num:D.p.num,name:D.p.name,hash:D.hash(D.p.mesh.corpo.texNum),forma:formaAtleta()};
    T.startAct(D.p,'shot',.15,()=>T.doShoot(D.p,.85,false,0));
    for(let i=0;i<160&&S.teams[0].score===0;i++)D.step();
    need(B.inRete&&S.teams[0].score===1&&G.state==='stop','gol reale dal rilascio e dal volo della palla');
    need(nuoto.dx>1&&nuoto.oriz>.7,'movimento vero prima del gol');
    const clock=G.clock,score=S.teams.map(t=>t.score),stat=JSON.stringify(D.H.v046.statPartita),after=G.after,timerGol=G.timer;
    need(Q.statoReplay()?.fase==='diretta'&&!Q.statoReplay().esultanza&&!document.body.classList.contains('replay'),'inizio: la rete in diretta TV, senza sovrimpressioni');
    // v1.00: dagli 0,6 s l'esultanza dal vivo, nel tempo regolamentare del gol: il mondo continua, la regia stacca sul marcatore.
    D.step(70);
    const esultanza=RG.statoPresentazioneReplay();
    need(Q.statoReplay()?.fase==='diretta'&&Q.statoReplay().esultanza&&!Q.trattieniMondoReplay()&&G.timer<timerGol-1.1,'1,17 s: esultanza in diretta, il tempo del gol scorre');
    need(esultanza?.clip&&esultanza.esultanza&&esultanza.primoPiano&&!esultanza.replay,'primo piano dal vivo del marcatore, clip già fissata '+JSON.stringify(esultanza));
    need(document.body.classList.contains('replay')&&D.modo()==='gol'&&document.getElementById('replayBadge').textContent==='GOL','sovrimpressione GOL durante l’esultanza');
    // Cambio regolamentare immediato dopo gol: stesso corpo, atleta e numero diversi.
    const riserva=S.teams[0].rosa.find(g=>!g.inAcqua&&!g.fuori&&g.ruolo!==0);
    D.H.panchina.chiediCambio(S.teams[0],D.p,riserva,true);D.step(4);
    need(formaAtleta().some((v,i)=>Math.abs(v-old.forma[i])>.01),'il subentrato assume la sua fisionomia in diretta');
    need(D.p.num!==old.num&&Q.statoReplay()?.fase==='diretta'&&!RG.statoPresentazioneReplay().primoPiano&&D.modo()==='gol','marcatore sostituito: niente primo piano del nuovo entrato, torna la diretta TV');
    let passi=74+D.stepFino(()=>Q.trattieniMondoReplay(),120,'replay a mondo fermo dopo l’esultanza');
    need(Q.statoReplay().fase==='replay'&&Math.abs(Q.statoReplay().eta-Q.TEMPI_REPLAY.diretta)<1/60+1e-9&&RG.statoPresentazioneReplay().sigle===1,'2,4 s: replay preceduto dalla sigla '+JSON.stringify(RG.statoPresentazioneReplay()));
    need(document.body.classList.contains('replay')&&D.modo()==='replay'&&document.getElementById('replayBadge').textContent==='REPLAY'&&document.getElementById('replayRipresa').textContent==='1/3 · TV','badge REPLAY e prima ripresa');
    const riprese=A.ripreseReplay(),eventi=A.diagnosticaReplay().eventi;
    const tacche=[...document.querySelectorAll('.replay-tacca')].map(t=>t.hidden?null:+t.style.getPropertyValue('--inizio'));
    need(riprese.map(r=>r.vista).join()==='tv,linea,porta'&&tacche.length===2&&tacche.every((x,i)=>Math.abs(x-riprese[i+1].inizio)<1e-9),'tre riprese e due tacche nella barra '+JSON.stringify({riprese,tacche}));
    need(riprese.every(r=>r.finestra[0]<=eventi.rilascio+1e-6&&r.finestra[1]>=eventi.gol-1e-6),'ogni ripresa contiene rilascio e rete '+JSON.stringify({riprese,eventi}));
    const info=Q.statoReplay().info;need(info.numero===old.num&&info.nome===old.name&&D.p.num!==old.num,'identità al rilascio conservata dopo cambio');
    const fermo=D.engine(),timerFermo=G.timer;D.step(60);passi+=60;need(D.engine()===fermo&&G.timer===timerFermo,'il replay non recupera stamina o consuma espulsioni/cambi/cronometri');
    const engine=D.engine(),visual=D.visual(),map=D.capMat(D.p).map;let copie=0,hash=0,ballA,ballB,poseA,poseB,fxA,fxB;
    for(const progresso of [0,.7]){
      need(A.disegnaClipReplay(progresso,info,()=>{
        // Durante replay il materiale punta alla tela congelata, non a K.texNum.
        const nums=[];D.p.mesh.g.traverse(o=>{if(o.material?.map?.image?.width===128)nums.push(o.material.map);});
        const cap=nums.find(t=>t!==D.p.mesh.corpo.texNum);if(cap){copie++;if(progresso===0)hash=D.hash(cap);}
        need(formaAtleta().every((v,i)=>Math.abs(v-old.forma[i])<.00001),'il replay ripristina i tratti del marcatore uscito');
        if(progresso===0){ballA=D.W.ball3d.position.toArray();poseA=D.p.mesh.corpo.ossa.manoD.quaternion.toArray();fxA=Array.from(D.W.schiuma.instanceMatrix.array);}
        else{ballB=D.W.ball3d.position.toArray();poseB=D.p.mesh.corpo.ossa.manoD.quaternion.toArray();fxB=Array.from(D.W.schiuma.instanceMatrix.array);}
        need(D.engine()===engine,'engine e RNG fermi anche dentro draw');
      }),'clip disponibile');
      need(D.engine()===engine&&D.visual()===visual&&D.capMat(D.p).map===map&&G.after===after,'ripristino esatto dopo draw');
    }
    need(copie===2&&hash===old.hash,'numero del vecchio atleta congelato in una tela privata');
    need(JSON.stringify(ballA)!==JSON.stringify(ballB)&&JSON.stringify(poseA)!==JSON.stringify(poseB),'palla e ossa riproducono fotogrammi differenti');
    need(A.diagnosticaReplay().effettiRegistrati>=4&&JSON.stringify(fxA)!==JSON.stringify(fxB),'schiuma e spruzzi appartengono alla sequenza registrata');
    let errore=false;try{A.disegnaClipReplay(.4,info,()=>{throw new Error('draw intenzionale');});}catch(e){errore=e.message==='draw intenzionale';}
    need(errore&&D.engine()===engine&&D.visual()===visual,'finally ripristina anche quando draw lancia');
    // Le tre riprese scorrono in ordine, ognuna con la sua indicazione; la sigla chiude il replay.
    const durataMontaggio=Q.statoReplay().durataClip,passiVisti=[],etichette=[];
    need(Math.abs(riprese[0].secondi-(riprese[0].finestra[1]-riprese[0].finestra[0]))<1e-6,'inquadratura TV a velocità reale');
    let stop=passi/60;
    while(G.state==='stop'&&stop<12){
      const t=G.timer;D.step();stop+=Math.min(1/60,t);
      const pr=RG.statoPresentazioneReplay();
      if(Q.statoReplay()&&passiVisti.at(-1)!==pr.passo){passiVisti.push(pr.passo);etichette.push(document.getElementById('replayRipresa').textContent);}
    }
    need(G.state==='play'&&Math.abs(stop-(Q.TEMPI_REPLAY.diretta+durataMontaggio+1.2))<=2/60+1e-8&&G.clock===clock&&G.shot===28,'durata del gesto registrato e della moviola, cronometro di gioco invariato '+stop);
    need(passiVisti.join()==='0,1,2'&&etichette.join('|')==='1/3 · TV|2/3 · LINEA DI TIRO|3/3 · DALLA PORTA','tre riprese in ordine '+JSON.stringify({passiVisti,etichette}));
    need(RG.statoPresentazioneReplay().sigle===3&&!!document.getElementById('replaySigla')&&!document.body.classList.contains('replay'),'sigla anche alla fine e replay chiuso');
    need(JSON.stringify(S.teams.map(t=>t.score))===JSON.stringify(score)&&JSON.stringify(D.H.v046.statPartita)===stat&&D.riprese===1,'gol/statistiche non duplicati e una sola ripresa');
    return {nuoto,stop,riprese:riprese.map(r=>[r.vista,+r.inizio.toFixed(3),r.finestra.map(x=>+x.toFixed(2))]),eventi,archivio:A.diagnosticaReplay().fotogrammi,marcatore:info.nome};
  });
  console.log('✓ gol fisico, esultanza dal vivo, tre riprese, identità, ripristino e tempi',JSON.stringify(core));
  // v0.97: anche il PRIMO draw passa dalla preparazione con camera/pose del
  // replay. Le comparse registrate possono essere ormai nascoste nella partita:
  // il loro limite deve seguire la clip, non l'ultima posizione del cambio.
  const primoDraw=await page.evaluate(async()=>{
    const D=window.__replay048,L=await import('/src/grafica/limiti-disegno.js');
    D.prepare();D.W.renderer.setPixelRatio(1.5);D.W.setDpr(1.5);
    for(const t of D.S.teams){
      const p=t.players[2],g=t.rosa.find(g=>!g.inAcqua&&g.ruolo!==0);p.x=0;p.z=-9.5;
      D.H.panchina.chiediCambio(t,p,g,true);
    }
    D.G.cambiLiberi=false;D.G.state='stop';D.G.timer=10;D.G.after=null;D.P.update(1/60);D.G.state='play';
    D.p=D.S.teams[0].players[1];Object.assign(D.p,{x:10.2,z:0,fx:-1,fz:0,vx:0,vz:0});
    Object.assign(D.S.teams[1].players[0],{x:12,z:2.4});D.step(70);
    D.need(D.PN.comparseVisibili().length===2,'due cambi reali prima della clip del primo draw');
    D.T.startAct(D.c,'pass',.08,()=>D.T.doPass(D.c,D.p),[D.p.x,D.p.z]);
    for(let i=0;i<150&&D.B.holder!==D.p;i++)D.step();
    D.need(D.B.holder===D.p,'ricezione reale prima del primo draw');D.S.setCtrl(D.p);
    D.T.startAct(D.p,'beduina',.12,()=>D.T.doShoot(D.p,.85,false,0));
    for(let i=0;i<180&&D.S.teams[0].score===0;i++)D.step();
    D.need(D.B.inRete,'gol fisico prima della regressione primo draw');
    // v1.00: il replay parte dopo l'esultanza dal vivo; ci si ferma tre fotogrammi prima
    D.stepFino(()=>D.Q.statoReplay()?.eta>=D.Q.TEMPI_REPLAY.diretta-3.5/60,200,'esultanza fino quasi al replay');
    D.need(D.Q.statoReplay()?.fase==='diretta'&&!D.Q.trattieniMondoReplay(),'sonda prima di attivare la riproduzione');
    for(const t of D.S.teams)D.PN.annullaCambio(t);
    D.need(D.PN.comparseVisibili().length===0,'cambi terminati nel presente, ancora registrati nella clip');
    // Ultima sfera al presente lontana dalla posa storica: senza aggiornamento
    // durante il replay questi corpi sarebbero esclusi erroneamente dal frustum.
    for(const c of D.PN.comparsePerReplay)c.mesh.g.position.set(100,0,100);
    L.aggiornaLimitiGiocatori([],D.PN.comparsePerReplay);
    let misura=null;D.gpu=true;
    D.sondaDraw=()=>{
      if(misura||!D.Q.trattieniMondoReplay())return;
      const storiche=D.PN.comparsePerReplay.filter(c=>c.mesh.g.visible);
      D.need(storiche.length===2&&storiche.every(c=>!c.visibile),'il primo draw ricostruisce due comparse fisicamente nascoste');
      let corpi=0,vertici=0;
      for(const p of [...D.S.allPlayers,...storiche]){
        if(!p.mesh.g.visible)continue;
        p.mesh.g.traverse(m=>{
          if(!m.isSkinnedMesh)return;
          D.need(m.frustumCulled&&m.boundingSphere,'sfera disponibile nel primo draw storico');
          const s=m.boundingSphere.clone().applyMatrix4(m.matrixWorld),v=m.position.clone();
          for(let i=0;i<m.geometry.attributes.position.count;i+=599){
            m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld);
            D.need(s.containsPoint(v),'il primo draw contiene i vertici della posa storica, inclusa la comparsa');vertici++;
          }
          corpi++;
        });
      }
      const inf=D.W.renderer.info.render;
      D.need(corpi===16,'14 corpi completi e2 comparse nel primo draw');
      D.need(inf.calls>0&&inf.calls<100&&inf.triangles<150000,'budget GPU del PRIMO draw replay');
      misura={corpi,vertici,calls:inf.calls,tri:inf.triangles};D.gpu=false;
    };
    try{for(let i=0;i<8&&!misura;i++)D.step();}finally{D.sondaDraw=null;D.gpu=false;}
    D.need(!!misura,'sonda attraversata al primo draw del replay');return misura;
  });
  console.log('✓ primo draw replay, limiti storici di due comparse nascoste e budget GPU',JSON.stringify(primoDraw));
  const casi=await page.evaluate(()=>{
    const D=window.__replay048,{S,T,Q,A,RG,G,R,P,need}=D;
    const firme=[];
    for(const [tipo,attesa,rigore,x] of [['beduina','BEDUINA',false,9],['sciarpa','SCIARPA',false,9],['rovesciata','ROVESCIATA',false,9],['schizzo','SCHIZZO',false,9],['colonnello','COLONNELLO',false,9],['shot','RIGORE',true,7.5],['shot','TIRO DA FUORI',false,5]]){
      D.prepare();D.p.x=x;R.giveBall(D.p);if(rigore)G.penalty=D.p;
      D.p.act={kind:tipo,done:true,t:.4,wind:.1,frusta:.1,aim:[12.5,0]};T.doShoot(D.p,.8,false,0,{speciale:['schizzo','colonnello'].includes(tipo)?tipo:undefined});D.p.act=null;
      const info=Q.datiGolReplay(S.teams[0]);need(info.firma===attesa,'firma dal rilascio senza act: '+tipo);firme.push(info.firma);
      const avversario=Q.datiGolReplay(S.teams[1]);need(avversario.numero===null&&avversario.nome===''&&avversario.firma==='GOL','nessuna attribuzione al tiratore avversario');
    }
    // Salta già durante l'esultanza: si salta l'attesa rimasta del gol, la callback originale prepara la ripresa una volta.
    D.prepare();D.step(70);D.manualGoal();const prima=D.riprese,clock=G.clock;D.step(74);
    need(Q.statoReplay()?.esultanza&&D.modo()==='gol','Salta disponibile già nell’esultanza');
    Q.richiediSaltoReplay();
    const saltati=Q.eseguiSaltoReplay(P.update);need(saltati>1.3&&G.state==='stop'&&Math.abs(G.timer-1.2)<1e-9&&G.shot===28,'Salta usa callback originale e lascia ripresa 1,2 s');
    need(D.riprese===prima+1&&Q.eseguiSaltoReplay(P.update)===0&&S.teams[0].score===1,'Salta non ripete callback né gol');
    while(G.state==='stop')D.step();need(G.clock===clock,'Salta non consuma cronometro');
    // v1.00: Salta anche durante le riprese, a mondo fermo: resta solo l'attesa del gol non ancora giocata (circa 0,2 s).
    D.prepare();D.step(70);D.manualGoal();const primaReplay=D.riprese;
    D.stepFino(()=>Q.trattieniMondoReplay(),200,'replay prima del salto');
    need(A.ripreseReplay().map(r=>r.vista).join()==='tv','senza volo osservato la TV non inventa un dettaglio tecnico'); D.step(30);
    const rimasto=G.timer;Q.richiediSaltoReplay();const saltatiReplay=Q.eseguiSaltoReplay(P.update);
    need(rimasto>.15&&rimasto<.25&&Math.abs(saltatiReplay-rimasto)<1e-6&&G.state==='stop'&&Math.abs(G.timer-1.2)<1e-9&&D.riprese===primaReplay+1,'Salta nel replay consuma soltanto il resto dell’attesa regolamentare '+JSON.stringify({saltatiReplay,rimasto}));
    D.paint();need(!document.body.classList.contains('replay')&&!Q.trattieniMondoReplay()&&!Q.statoReplay(),'Salta chiude subito il replay');
    while(G.state==='stop')D.step();
    D.prepare();D.step(70);G.period=4;G.clock=21;D.manualGoal();
    D.stepFino(()=>RG.statoPresentazioneReplay()?.panchina,450,'panchina del gol del vantaggio nel quarto tempo');
    const ripresePrimaDelTaglio=D.riprese, secondiPrimaDelSalto=G.clock;
    Q.richiediSaltoReplay();Q.eseguiSaltoReplay(P.update);D.paint();
    need(!Q.statoReplay()&&!document.body.classList.contains('replay')&&G.clock===secondiPrimaDelSalto&&
      D.riprese===ripresePrimaDelTaglio+1&&S.teams[0].score===1,'Salta dalla panchina ripristina il gioco e conta il gol una volta sola');
    // v1.55 (Ale: «a volte può essere una variazione»): la panchina chiude anche circa un gol su tre fuori dal finale, con l’esultanza
    // piena delle riserve; la scelta viene dal gol (numero, tempo, cronometro) e non dai numeri casuali.
    let conPanchina=0,provati=0;
    for(let g=1;g<=30;g++)for(let c=10;c<480;c+=7.3){provati++;conPanchina+=RG.panchinaVariata({numeroGol:g,periodo:1+g%4,secondi:c});}
    need(conPanchina/provati>.28&&conPanchina/provati<.39,'panchina variata in circa un gol su tre '+conPanchina+'/'+provati);
    for(const voluta of [true,false]){
      D.prepare();D.step(70);G.period=2;
      const numeroGol=S.teams[0].score+S.teams[1].score+1;let c=300;
      while(RG.panchinaVariata({numeroGol,periodo:2,secondi:c})!==voluta)c=Math.round((c+.1)*10)/10;
      G.clock=c;D.manualGoal();
      if(voluta){
        D.stepFino(()=>RG.statoPresentazioneReplay()?.panchina,450,'panchina come variazione di un gol nel secondo tempo');
        need(RG.statoPresentazioneReplay().reazionePanchina==='piena','nella variazione il primo piano mostra l’esultanza piena delle riserve');
      }else{
        let vista=false;D.stepFino(()=>{vista||=!!RG.statoPresentazioneReplay()?.panchina;return !Q.statoReplay();},900,'replay senza panchina finito');
        need(!vista,'senza variazione il replay non mostra la panchina');
      }
      Q.richiediSaltoReplay();Q.eseguiSaltoReplay(P.update);D.paint();
      while(G.state==='stop')D.step();
    }
    // v2.47 (Ale 9/12): quanto replay lo sceglie chi gioca in Opzioni. Stesso gol del vantaggio a 21 secondi dalla fine, che intero ha tre riprese e la panchina.
    const misure={};
    for(const quanto of ['completo','breve','spento']){
      D.M.imposta('replay',quanto);need(localStorage.getItem('pallanuoto-replay')===quanto&&document.getElementById('selReplay').value===quanto,'la scelta si ricorda: '+quanto);
      D.prepare();R.giveBall(D.p);D.step(70);G.period=4;G.clock=21;T.startAct(D.p,'shot',.2,()=>T.doShoot(D.p,.85,false,0));
      for(let i=0;i<180&&S.teams[0].score===0;i++)D.step();need(G.state==='stop'&&S.teams[0].score===1,'gol per la scelta del replay');
      const riprese=new Set(),scritte=new Set(),r0=D.riprese,clock=G.clock;let n=0,fermo=0,festa=0,panca=false;
      while(G.state==='stop'&&n++<1200){D.step();const pr=RG.statoPresentazioneReplay();festa+=pr?.primoPiano?1:0;
        if(Q.trattieniMondoReplay()){fermo++;riprese.add(pr.panchina?'panchina':A.ultimaRegiaReplay()?.vista);scritte.add(document.getElementById('replayRipresa').textContent);panca||=pr.panchina;}}
      need(G.state==='play'&&G.clock===clock&&D.riprese===r0+1&&!document.body.classList.contains('replay'),'si riparte una volta sola: '+quanto);
      misure[quanto]={secondi:n/60,fermo:fermo/60,festa:festa/60,riprese:[...riprese].filter(Boolean),scritte:[...scritte],highlights:D.HL.elencoHighlights().length};
    }
    D.M.imposta('replay','completo');
    need(misure.completo.riprese.join()==='tv,linea,porta,panchina','completo: tre riprese e la panchina '+JSON.stringify(misure));
    need(misure.breve.riprese.join()==='linea'&&misure.breve.scritte.join()==='LINEA DI TIRO'&&misure.breve.fermo>1.5&&misure.breve.fermo<misure.completo.fermo*.6,'breve: una ripresa sola dalla linea di tiro '+JSON.stringify(misure));
    need(misure.spento.fermo===0&&Math.abs(misure.spento.secondi-3.8)<.1,'spento: dopo il gol si riparte nei tempi del regolamento '+JSON.stringify(misure));
    need(Object.values(misure).every(m=>m.festa>1.2&&m.highlights===1),'l’esultanza e gli highlights restano sempre '+JSON.stringify(misure));
    D.prepare();D.step(70);G.clock=0;D.manualGoal();D.M.endMatch();D.step(74);
    need(G.state==='over'&&document.body.classList.contains('replay')&&!RG.statoPresentazioneReplay().primoPiano,'gol sulla sirena: fascia del gol prima del risultato, senza primo piano a partita finita');
    const scoreFine=S.teams[0].score;Q.richiediSaltoReplay();Q.eseguiSaltoReplay(P.update);D.paint();
    need(G.state==='over'&&!document.body.classList.contains('replay')&&S.teams[0].score===scoreFine,'Salta finale restituisce il risultato senza ripresa o gol duplicato');
    D.prepare();D.step(70);D.manualGoal();D.step(74);G.prevState='stop';G.state='paused';const timer=G.timer;D.step(20);
    need(G.timer===timer&&!document.body.classList.contains('replay'),'pausa conserva timer e chiude presentazione');
    D.M.newMatch();D.paint();need(A.diagnosticaReplay().count===0&&!Q.statoReplay(),'nuova partita elimina archivio e sessione');
    // Senza archivio recente l'esultanza resta (è dal vivo), il replay no: la diretta prosegue.
    D.prepare();A.azzeraArchivioReplay();D.H.replay.forzaRegistrazione=false;D.manualGoal();D.step(74);
    const senza=RG.statoPresentazioneReplay();
    need(document.body.classList.contains('replay')&&D.modo()==='gol'&&senza&&!senza.clip&&senza.primoPiano,'senza archivio l’esultanza resta dal vivo '+JSON.stringify(senza));
    const timerSenza=G.timer;D.step(76);
    need(!document.body.classList.contains('replay')&&!Q.trattieniMondoReplay()&&G.timer<timerSenza-1.2&&A.diagnosticaReplay().count===0,'nessun buffer: niente replay, prosegue la diretta');
    D.H.replay.forzaRegistrazione=true;D.prepare();D.step(50);R.avviaRigoriFinali();D.paint();need(!Q.statoReplay()&&!document.body.classList.contains('replay'),'serie rigori esclusa');
    D.prepare();R.giveBall(D.p);D.step(70);T.startAct(D.p,'shot',.2,()=>T.doShoot(D.p,.85,false,0));
    for(let i=0;i<180&&S.teams[0].score===0;i++)D.step();
    need(D.B.inRete&&S.teams[0].score===1,'gol fisico prima del cambio immediato');
    const vecchio=Q.statoReplay().info,riserva=S.teams[0].rosa.find(g=>!g.inAcqua&&!g.fuori&&g.ruolo!==0);
    D.H.panchina.chiediCambio(S.teams[0],D.p,riserva,true);D.step(38);
    need(D.p.num!==vecchio.numero,'sostituzione immediata effettiva');
    const pres=RG.statoPresentazioneReplay();
    need(Q.statoReplay()?.esultanza&&pres&&!pres.esultanza&&!pres.primoPiano,'nessun primo piano dal vivo del nuovo entrato al posto del marcatore '+JSON.stringify(pres));
    A.disegnaClipReplay(1,vecchio,()=>{
      const r=A.ultimaRegiaReplay();need(!r.marcatoreIdentificato&&r.faseCamera==='porta','gli ultimi fotogrammi registrati, dopo il cambio, non attribuiscono il nuovo entrato al vecchio marcatore');
    });
    // 34 episodi senza reset del pool: identità diverse, archivio circolare e clip sostituite.
    D.prepare();const memoria=[];
    for(let e=0;e<34;e++){
      const p=S.allPlayers[e%14],g=p.team.rosa.find(g=>!g.inAcqua&&!g.fuori&&(g.ruolo===0)===p.isGK);
      if(g)D.J.vesti(p,g);G.state='play';G.after=null;
      for(let k=0;k<32;k++){p.x+=.002;D.paint(1/30);}
      need(A.preparaClipReplay(),'clip disponibile nell’episodio '+e);
      const prima=D.engine();A.disegnaClipReplay(.4,{dir:1,tiroX:8,tiroZ:0,xGol:12.5,zGol:0},()=>{});need(D.engine()===prima,'nessun RNG durante episodio '+e);
      const d=A.diagnosticaReplay();need(d.count<=127&&d.textures<=32&&d.bytes<24*1024*1024,'memoria limitata episodio '+e);memoria.push(d.bytes);
    }
    return {misure:Object.fromEntries(Object.entries(misure).map(([k,m])=>[k,[+m.secondi.toFixed(1),+m.fermo.toFixed(1)]])),firme,saltati,saltatiReplay,maxBytes:Math.max(...memoria),textures:A.diagnosticaReplay().textures};
  });
  console.log('✓ firme, skip nell’esultanza e nel replay, pausa, reset, buffer, rigori e memoria',JSON.stringify(casi));
  await page.evaluate(()=>{
    const D=window.__replay048;D.prepare();D.step(70);D.G.clock=0;D.manualGoal();D.M.endMatch();D.step(74);
    D.need(D.G.state==='over'&&D.Q.statoReplay()?.esultanza&&D.modo()==='gol','l’ultimo gol arriva alla diretta sulla sirena');
  });
  await page.waitForTimeout(1650);
  const attesaFine=await page.evaluate(()=>{
    const D=window.__replay048,s=D.Q.statoReplay();
    return {menu:document.getElementById('menu').style.display,replay:document.body.classList.contains('replay'),
      fase:s?.fase,eta:s?.eta,stato:D.G.state,nascosto:document.hidden};
  });
  assert.ok(attesaFine.menu==='none'&&attesaFine.replay,'risultato e premiazione aspettano la fine del replay '+JSON.stringify(attesaFine));
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>window.__frame());
  assert.equal(await page.evaluate(()=>window.__replay048.G.state==='over'&&!document.body.classList.contains('replay')),true,'rotazione dopo sirena chiude il replay');
  await page.waitForFunction(()=>document.getElementById('menu').style.display!=='none',null,{polling:100,timeout:2000});
  await page.setViewportSize({width:844,height:390});
  await page.evaluate(()=>{const D=window.__replay048;D.prepare();D.step(70);D.manualGoal();D.step(74);window.__timerRotazione=D.G.timer;});
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>window.__frame());
  assert.equal(await page.evaluate(()=>window.__replay048.G.timer===window.__timerRotazione&&!document.body.classList.contains('replay')),true,'rotazione sospende il mondo e chiude replay');
  // Due comparse vere del cambio, registrate prima del gol; draw GPU nell'esultanza (marcatore suddiviso) e nelle tre riprese.
  for(const [width,height] of [[844,390],[667,300]]){
    await page.setViewportSize({width,height});
    const budget=await page.evaluate(foto=>{
      const D=window.__replay048;D.prepare();D.W.renderer.setPixelRatio(1.5);D.W.setDpr(1.5);
      for(const t of D.S.teams){const p=t.players[2],g=t.rosa.find(g=>!g.inAcqua&&g.ruolo!==0);p.x=0;p.z=-9.5;D.H.panchina.chiediCambio(t,p,g,true);}
      // Possesso vicino al centro: entrambi i cambi partono al primo aggiornamento utile.
      D.G.cambiLiberi=false;D.G.state='stop';D.G.timer=10;D.G.after=null;D.P.update(1/60);D.G.state='play';
      D.p=D.S.teams[0].players[1];Object.assign(D.p,{x:10.2,z:0,fx:-1,fz:0,vx:0,vz:0});
      Object.assign(D.S.teams[1].players[0],{x:12,z:2.4});
      D.step(70);D.need(D.PN.comparsePerReplay.filter(c=>c.visibile).length===2,'due comparse reali registrate prima del gol');
      D.T.startAct(D.c,'pass',.08,()=>D.T.doPass(D.c,D.p),[D.p.x,D.p.z]);
      for(let i=0;i<150&&D.B.holder!==D.p;i++)D.step();
      D.need(D.B.holder===D.p,'passaggio reale al centroboa nel filmato');D.S.setCtrl(D.p);
      D.T.startAct(D.p,'beduina',.12,()=>D.T.doShoot(D.p,.85,false,0));
      for(let i=0;i<180&&D.S.teams[0].score===0;i++)D.step();
      D.need(D.B.inRete&&D.S.teams[0].score===1,'beduina reale in porta nel filmato');
      const out=[],info=D.Q.statoReplay().info;
      const misura=fase=>{
        const gl=D.W.renderer.getContext(),pixel=new Uint8Array(4),colori=new Set();
        for(let y=1;y<8;y++)for(let x=1;x<8;x++){
          gl.readPixels(Math.floor(gl.drawingBufferWidth*x/8),Math.floor(gl.drawingBufferHeight*y/8),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
          colori.add(Array.from(pixel).join(','));
        }
        D.need(colori.size>8,'il draw GPU contiene la piscina, non uno sfondo uniforme: '+fase);
        const r=D.A.ultimaRegiaReplay(),pr=D.RG.statoPresentazioneReplay();
        out.push({fase,calls:D.W.renderer.info.render.calls,tri:D.W.renderer.info.render.triangles,dpr:D.W.renderer.getPixelRatio(),corpi:D.S.allPlayers.filter(p=>p.mesh.g.visible&&p.mesh.corpo?.radice.visible).length,colori:colori.size,alta:fase==='esultanza'?pr.altaDefinizione:undefined});
        // Il RAF finto non ridisegna mentre Playwright cattura il DOM: conserva
        // i pixel del draw nel medesimo task, prima che WebGL svuoti il buffer.
        if(foto)Object.assign(out.at(-1),{immagine:D.W.renderer.domElement.toDataURL(),progresso:D.Q.statoReplay().progresso,info,riprese:D.A.ripreseReplay(),regia:fase==='esultanza'?null:{passo:r.passo,riprese:r.riprese,etichetta:r.etichetta}});
      };
      // v1.00, Ale: «nell'esultanza puoi utilizzare anche un modello con più triangoli»: il primo piano usa il marcatore suddiviso
      D.step(60);
      D.need(D.Q.statoReplay()?.esultanza&&D.RG.statoPresentazioneReplay()?.primoPiano,'esultanza dal vivo nel filmato');
      D.gpu=true;D.paint();misura('esultanza');D.gpu=false;
      D.need(out[0].alta===true,'primo piano dell’esultanza con il modello suddiviso');
      D.stepFino(()=>D.Q.trattieniMondoReplay(),200,'replay dopo l’esultanza');
      for(const ripresa of D.A.ripreseReplay()){
        const obiettivo=(ripresa.inizio+ripresa.fine)/2;
        const attuale=D.Q.statoReplay().progresso;
        D.gpu=false;D.step(Math.max(0,Math.ceil((obiettivo-attuale)*D.Q.statoReplay().durataClip*60)));D.gpu=true;D.paint();
        misura(D.A.ultimaRegiaReplay().vista);
      }
      D.gpu=false;return out;
    },foto);
    assert.deepEqual(budget.map(b=>b.fase),['esultanza','tv','linea','porta'],'GPU sull’esultanza e sulle tre riprese');
    for(const b of budget){assert.ok(b.calls>0&&b.calls<100,`GPU ${width}×${height} ${b.fase}: meno di100 draw (${b.calls})`);assert.ok(b.tri<150000,`GPU ${b.fase} triangoli ${b.tri}`);assert.equal(b.corpi,14);assert.equal(b.dpr,1.5);}
    console.log('✓ budget GPU',width,height,JSON.stringify(budget.map(({immagine,info,riprese,regia,...dati})=>dati)));
    if(foto){
      fs.mkdirSync(path.join(root,'docs/immagini'),{recursive:true});
      for(let i=0;i<budget.length;i++){
        await page.evaluate(async({immagine,progresso,info,riprese,regia})=>{
          const U=await import('/src/replay-ui.js');
          if(regia){U.mostraReplay(info,'replay',riprese);U.aggiornaReplay(progresso,regia);}else U.mostraReplay(info,'gol');
          const img=document.createElement('img');img.id='fotoReplay048';img.src=immagine;
          img.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none';document.body.append(img);await img.decode();
        },budget[i]);
        await page.screenshot({path:path.join(root,`docs/immagini/v100-replay-${width}x${height}-${i+1}-${budget[i].fase}.png`)});
        await page.locator('#fotoReplay048').evaluate(img=>img.remove());
      }
    }
  }
  const leggibilita=[];
  for(const [vi,[width,height,sl,sr,sb]] of [[844,390,0,0,0],[667,300,0,0,0],[667,300,44,44,21]].entries()){
    await page.setViewportSize({width,height});
    await page.evaluate(v=>{for(const [k,n] of Object.entries(v))document.documentElement.style.setProperty(k,n+'px');},{'--sl':sl,'--sr':sr,'--sb':sb});
    const misure=await page.evaluate(vi=>{
      const D=window.__replay048,risultati=[];
      const proietta=p=>{const v=p.clone().project(D.W.camera);return {x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2,z:v.z};};
      const css=getComputedStyle(document.documentElement),inset=k=>parseFloat(css.getPropertyValue(k))||0;
      const coperture=()=>['.replay-testa','.replay-marchio','.replay-fascia','#replaySalta'].map(sel=>document.querySelector(sel).getBoundingClientRect());
      // diametro in pixel di una sfera di raggio r attorno al punto, come la vede la camera
      const diametro=(centro,r)=>{const c=D.W.camera,q=proietta(centro),b=proietta(centro.clone().add(c.position.clone().set(r,0,0).applyQuaternion(c.quaternion)));return 2*Math.hypot(b.x-q.x,b.y-q.y);};
      const controlla=(etichetta,p,cop,dove)=>{
        const q=proietta(p);
        D.need(q.z>-1&&q.z<1&&q.x>=inset('--sl')+8&&q.x<=innerWidth-inset('--sr')-8&&q.y>=8&&q.y<=innerHeight-inset('--sb')-8,`${dove}: ${etichetta} fuori schermo ${JSON.stringify(q)}`);
        D.need(!cop.some(b=>q.x>b.left-5&&q.x<b.right+5&&q.y>b.top-5&&q.y<b.bottom+5),`${dove}: ${etichetta} sotto overlay ${JSON.stringify(q)}`);
      };
      const HL=12.5,HW=10;
      // v1.04: i 18 scenari passano a turno le sette esultanze registrate del pacchetto v12 (esultanza-registrata.js), ognuna in
      // almeno due schermi o direzioni diversi; tutte devono restare leggibili come l'esultanza della v1.00
      let quale=vi*6;
      for(const dir of [-1,1])for(const [nome,x,z,lob] of [['da fuori',5,0,false],['ala',10,6.2,false],['palombella',7,-2,true]]){
        const clip=window.__esultanza=(quale++)%7;
        D.prepare();D.S.teams[0].dir=dir;D.S.teams[1].dir=-dir;
        for(const p of D.S.allPlayers)Object.assign(p,{x:-dir*8,z:-9,vx:0,vz:0});
        Object.assign(D.p,{x:dir*x,z,fx:dir,fz:0,s:{...D.p.s,pre:99,pot:95},st:{...D.p.st,sht:1}});
        Object.assign(D.S.teams[1].players[0],{x:dir*12,z:-Math.sign(z||1)*2.4});
        D.R.giveBall(D.p);D.S.setCtrl(D.p);D.step(140);
        // v0.89: il portiere resta fuori posizione al tiro (nei 140 fotogrammi rientrava in porta e il gol dipendeva dal caso)
        Object.assign(D.S.teams[1].players[0],{x:dir*12,z:-Math.sign(z||1)*2.4,vx:0,vz:0});
        D.T.startAct(D.p,lob?'lob':'shot',.3,()=>D.T.doShoot(D.p,.85,lob,0));
        for(let i=0;i<240&&D.S.teams[0].score===0;i++)D.step();
        D.need(D.B.inRete&&D.S.teams[0].score===1,'scenario fisico '+nome+' dir'+dir+' '+JSON.stringify({state:D.B.state,kind:D.B.kind,x:D.B.x,y:D.B.y,z:D.B.z,save:D.B.saveChecked,score:D.S.teams[0].score}));
        // ESULTANZA dal vivo (v1.00; prima era il primo piano registrato alla fine del replay): testa e mano alzata del marcatore
        // in vista, grandi, fuori dalle sovrimpressioni, con una camera che si muove senza scatti e resta sopra l'acqua.
        const es={n:0,testa:Infinity,passo:0,giro:0,quota:Infinity,ultima:null,clip:new Set(),peso:0};
        D.sondaDraw=()=>{
          if(D.Q.statoReplay()?.fase!=='diretta'||!D.RG.statoPresentazioneReplay()?.esultanza)return;
          const c=D.W.camera,v=c.position.clone(),O=D.p.mesh.corpo.ossa,cop=coperture(),dove=`${nome} dir${dir} esultanza ${clip} f${es.n}`;
          const er=D.p.mesh.corpo.esultanzaRegistrata;es.clip.add(er?.clip);es.peso=Math.max(es.peso,er?.peso||0);
          const testa=O.testa.getWorldPosition(v.clone()),mD=O.manoD.getWorldPosition(v.clone()),mS=O.manoS.getWorldPosition(v.clone());
          controlla('testa',testa,cop,dove);controlla('mano alzata',mD.y>=mS.y?mD:mS,cop,dove);
          es.testa=Math.min(es.testa,diametro(testa,.12));es.quota=Math.min(es.quota,c.position.y);
          if(es.ultima){es.passo=Math.max(es.passo,c.position.distanceTo(es.ultima.p));es.giro=Math.max(es.giro,c.quaternion.angleTo(es.ultima.q));}
          es.ultima={p:c.position.clone(),q:c.quaternion.clone()};es.n++;
        };
        try{D.stepFino(()=>D.Q.trattieniMondoReplay(),200,'replay dopo l’esultanza '+nome);}finally{D.sondaDraw=null;}
        D.need(es.n>=100,`${nome} dir${dir}: esultanza in primo piano per quasi tutti gli 1,8 s (${es.n} fotogrammi)`);
        D.need(es.clip.size===1&&es.clip.has(clip)&&es.peso>0.99,`${nome} dir${dir}: nel primo piano il marcatore esulta davvero con la clip ${clip} (${[...es.clip]}, peso ${es.peso.toFixed(2)})`);
        D.need(es.passo<=.08&&es.giro<=.02&&es.quota>=.2,`${nome} dir${dir}: esultanza senza scatti e sopra l'acqua (passo ${es.passo.toFixed(3)} m, giro ${es.giro.toFixed(4)} rad, quota ${es.quota.toFixed(2)} m)`);
        // REPLAY: tre riprese dello stesso gesto. In ciascuna testa, mano che tira e palla restano in vista e fuori dalle
        // sovrimpressioni, la palla resta leggibile e la camera si muove senza scatti; due soli stacchi, nell'ordine.
        const info=D.Q.statoReplay().info,mano=D.p.mano==='S'?'manoS':'manoD';
        const R=[0,1,2].map(()=>({n:0,palla:Infinity,testaMin:Infinity,testaMax:0,passo:0,giro:0,prima:null,ultima:null,avanti:null,vista:''}));
        let tagli=0,prec=null,ordine='';
        for(let n=0;n<=60;n++)D.A.disegnaClipReplay(n/60,info,()=>{
          const c=D.W.camera,r=D.A.ultimaRegiaReplay(),X=R[r.passo],v=c.position.clone(),O=D.p.mesh.corpo.ossa,dove=`${nome} dir${dir} p${n}/60 ${r.vista}`;
          D.need(Number.isFinite(r.rilascio)&&Number.isFinite(r.gol)&&r.gol>r.rilascio,'rilascio e gol riconosciuti dalla sequenza reale');
          if(prec!==null&&r.passo!==prec){D.need(r.passo===prec+1,'riprese in ordine: '+dove);tagli++;}
          if(prec!==r.passo)ordine+=r.vista[0];
          D.U.aggiornaReplay(n/60,r);
          const cop=coperture(),testa=O.testa.getWorldPosition(v.clone());
          const punti=[['testa',testa],['mano',O[mano].getWorldPosition(v.clone())],['palla',D.W.ball3d.position.clone()]];
          if(r.vista==='tv')for(const y of [0,.9])for(const zz of [-1.5,1.5])punti.push(['porta',v.clone().set(dir*HL,y,zz)]);
          for(const [etichetta,p] of punti)controlla(etichetta,p,cop,dove);
          const raggio=D.W.ball3d.geometry.parameters.radius*D.W.ball3d.getWorldScale(v.clone()).x,palla=diametro(D.W.ball3d.position.clone(),raggio);
          D.need(palla>=4,'palla leggibile '+dove+': '+palla+'px');
          X.palla=Math.min(X.palla,palla);
          const dt=diametro(testa,.12);X.testaMin=Math.min(X.testaMin,dt);X.testaMax=Math.max(X.testaMax,dt);
          if(r.vista==='tv')D.need(c.position.z>0,'nella ripresa TV la camera resta sul lato della giuria (mai girata di 180°)');
          else D.need(Math.abs(c.position.x)<=HL+2.4+1e-6&&Math.abs(c.position.z)<=HW+1.6+1e-6&&c.position.y>=1.1,`${dove}: camera sopra la vasca, non sulle tribune ${JSON.stringify(c.position)}`);
          if(X.ultima){X.passo=Math.max(X.passo,c.position.distanceTo(X.ultima.p));X.giro=Math.max(X.giro,c.quaternion.angleTo(X.ultima.q));}
          if(!X.prima)X.prima={p:c.position.clone(),q:c.quaternion.clone()};
          X.ultima={p:c.position.clone(),q:c.quaternion.clone()};
          if(!X.avanti&&r.sorgente>=r.rilascio){
            X.avanti=v.clone().set(0,0,-1).applyQuaternion(c.quaternion);
            const destra=v.clone().set(1,0,0).applyQuaternion(c.quaternion);
            X.versoSchermo=Math.sign((info.xGol-info.tiroX)*destra.x+(info.zGol-info.tiroZ)*destra.z);
          }
          if(r.vista==='tv'&&r.sorgente>=r.rilascio){
            if(!X.ferma)X.ferma=c.matrixWorld.clone();
            D.need(X.ferma.elements.every((a,i)=>Math.abs(a-c.matrixWorld.elements[i])<1e-6),'TV tiene lo stesso quadro dal rilascio alla rete: '+dove);
          }
          X.vista=r.vista;X.n++;prec=r.passo;
        });
        const [tv,linea,porta]=R,giro=tv.prima.q.angleTo(tv.ultima.q);
        const intervalli=D.A.ripreseReplay();
        D.need(ordine==='tlp'&&tagli===2&&R.every((X,i)=>X.n>=Math.max(2,Math.floor(60*(intervalli[i].fine-intervalli[i].inizio)))),`${nome} dir${dir}: tre riprese TV, linea di tiro e porta con due stacchi (${ordine}, ${tagli} stacchi, ${R.map(X=>X.n)} campioni)`);
        // Da un'ala stretta la vasca può precludere una posizione: per il tiro centrale
        // entrambi i lati sono disponibili. Si deve mantenere il verso dei tre quadri.
        if(nome==='da fuori')D.need(R.every(X=>X.versoSchermo===tv.versoSchermo),`${nome} dir${dir}: il verso del tiro sullo schermo si conserva nei due stacchi (${R.map(X=>X.versoSchermo)})`);
        D.need(giro<=0.33,`${nome} dir${dir}: raccordo breve prima del tiro (${giro.toFixed(3)} rad)`);
        D.need(tv.giro<=0.16&&tv.passo<=1.6,`${nome} dir${dir}: nessuno scatto nella ripresa TV (giro max ${tv.giro.toFixed(3)} rad, passo max ${tv.passo.toFixed(2)} m)`);
        for(const X of [linea,porta])D.need(X.giro<=0.1&&X.passo<=1,`${nome} dir${dir}: nessuno scatto nella ripresa ${X.vista} (giro max ${X.giro.toFixed(3)} rad, passo max ${X.passo.toFixed(2)} m)`);
        D.need(es.testa>=2*tv.testaMax,`${nome} dir${dir}: nell'esultanza la testa è almeno il doppio che nell'azione TV (${es.testa.toFixed(1)} contro ${tv.testaMax.toFixed(1)} px)`);
        D.need(linea.testaMin>=1.5*tv.testaMin,`${nome} dir${dir}: la linea di tiro mostra il tiratore più da vicino della TV (${linea.testaMin.toFixed(1)} contro ${tv.testaMin.toFixed(1)} px)`);
        const angoli=[[tv,linea],[tv,porta],[linea,porta]].map(([a,b])=>a.avanti.angleTo(b.avanti));
        D.need(angoli.every(a=>a>=0.4),`${nome} dir${dir}: tre angolature davvero diverse al rilascio (${angoli.map(a=>a.toFixed(2))} rad)`);
        const ev=D.A.diagnosticaReplay().eventi;
        D.need(D.A.ripreseReplay().every(r=>r.finestra[0]<=ev.rilascio+1e-6&&r.finestra[1]>=ev.gol-1e-6),`${nome} dir${dir}: ogni ripresa mostra rilascio e rete`);
        risultati.push({nome,dir,esultanza:{clip,n:es.n,testa:+es.testa.toFixed(1)},riprese:R.map(X=>({vista:X.vista,verso:X.versoSchermo,n:X.n,palla:+X.palla.toFixed(2),testa:[+X.testaMin.toFixed(1),+X.testaMax.toFixed(1)],passo:+X.passo.toFixed(2),giro:+X.giro.toFixed(3)})),giroTV:+giro.toFixed(3),angoli:angoli.map(a=>+a.toFixed(2))});
      }
      window.__esultanza=null;
      return risultati;
    },vi);
    leggibilita.push({viewport:[width,height],insets:[sl,sr,sb],scenari:misure});
  }
  console.log('✓ leggibilità di esultanza e tre riprese, nessuna copertura o scatto, due direzioni',JSON.stringify(leggibilita));
  assert.deepEqual(errors,[],'nessun errore JavaScript');
  console.log('✓ replay v1.00 completo');
}finally{if(browser)await browser.close();await server.close();}
