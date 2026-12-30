// v2.62, sesto video del portiere: presa con una mano, la palla va giù in acqua davanti a lui con la mano sopra e l'altra mano la raggiunge. Prima in un
// ottavo di secondo saltava all'altra mano passando davanti alla faccia. Tiri veri da 5,2 m in quattro punti della porta, dalle due parti, disegnati nel
// gioco: si guardano palla, palmi, viso e giunture a ogni fotogramma, e il rilancio che segue. Solo disegno: possesso e partenza del rilancio sono quelli di prima.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),errori=[];
try{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(240000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ window.__caso=null;let seed=21;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return window.__caso??(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}?telecronaca=0`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async()=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),Tiri=await import('/src/tiri.js'),{leggiCorpo,misuraGiunture,fuoriGiunture}=await import('/src/grafica/giunture.js'),{ball3d}=await import('/src/grafica/scena.js');
    H.renderer.render=()=>{};H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();const g=H.game,B=H.ball,A=H.teams[0],k=H.teams[1].players[0],c=A.players[4];
    g.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;for(let i=0;i<240;i++)window.__passo();
    const d=A.dir,gx=12.5*d,V=k.mesh.g.position.clone().constructor,Q=k.mesh.g.quaternion.clone().constructor;
    const pos=o=>o.getWorldPosition(new V());
    const tiri={alto:[.72,1.2,.5],sopra:[.8,.75,.42],centro:[.5,.75,.42],basso:[.2,1.2,.36]};
    const caso=(tipo,verso,oltre=0)=>{ H.replay.interrompiReplay();Object.assign(g,{penalty:null,after:null,state:'play',possTeam:A,possT:g.time,rigoriFinali:null});H.fight.active=false;for(const t of H.teams)t.contro=null;B.tentativoPortiere=null;B.contattoPortiere=null;
      for(const p of H.allPlayers)Object.assign(p,{act:null,charging:false,girata:null,scarto:null,cut:null,stunUntil:0,excluded:false,vx:0,vz:0,oriz:0,tentativoPortiere:null,stamina:1,fakedUntil:0,fintaLato:null,abboccaT:-9,saltoFinta:-9});
      const via=()=>{let i=0;for(const p of H.allPlayers)if(p!==c&&p!==k){p.x=(p.team===A?-1:1)*-d*(1+(i%6)*.9);p.z=i<6?-8.6:8.6;p.vx=p.vz=0;if(p.act)p.act=null;i++;}};
      const e={tipo,verso,contatto:null,acqua:null,sbalzo:0,mano:0,altra:0,faccia:9,braccio:9,giunture:[],tenuta:0,lascia:null},T=[tiri[tipo][0],tiri[tipo][1]+oltre,tiri[tipo][2]];let palla=null,t0=0,lato=null,lancio=0;
      Object.assign(c,{x:gx-d*5.2,z:0,fx:d,fz:0});H.regole.giveBall(c);
      for(let f=0;f<230;f++){ via();g.shot=25;g.clock=200;c.vx=c.vz=0;c.decideT=9;if(!lancio)Object.assign(c,{x:gx-d*5.2,z:0});if(f<=40)Object.assign(k,{x:gx-d*.8,z:0,vx:0,vz:0,oriz:0});
        if(f===40){ k.fakedUntil=0;Tiri.launch(c,gx,T[0],T[1]*verso,T[2],'shot',0);Object.assign(B,{distTiro:5.2,tipoTiro:'teso',finteTiro:0,gkZ0:k.z,gkVz0:0,gkFuoriPosto:0,angoloTiro:1,liberato:false,shotPower:.7}); }
        window.__caso=f>=40&&!e.contatto?.02:null;if(e.contatto?.[1]&&g.time-t0<1)B.holdTime=.05;window.__passo();H.replay.interrompiReplay();
        const q=B.contattoPortiere;if(!e.contatto&&q){e.contatto=[q.parte,!!q.presa,!!q.dueMani];t0=g.time;}
        if(!e.contatto?.[1])continue;if(B.state!=='held'||B.holder!==k){e.lascia??=B.state==='flight'&&B.kind==='pass';break;}
        const C=k.mesh.corpo,G=k.mesh.g,s=C.dueMani,O=C.ossa;G.updateWorldMatrix(true,true);const P=ball3d.position.clone(),t=g.time-t0;
        if(palla)if(P.distanceTo(palla)>e.sbalzo){e.sbalzo=P.distanceTo(palla);e.quandoSbalzo=+t.toFixed(2);}palla=P;e.tenuta=t;
        const testa=pos(O.testa),D=C.prese.D.getWorldPosition(new V()).distanceTo(P),Si=C.prese.S.getWorldPosition(new V()).distanceTo(P);lato??=s?.una>0?'D':'S';
        if(!k.act){ e.una=s?.una;if(t>.05&&(lato==='D'?D:Si)>e.mano){e.mano=lato==='D'?D:Si;e.quandoMano=+t.toFixed(2);}if(t>.65)e.altra=Math.max(e.altra,lato==='D'?Si:D);
          e.faccia=Math.min(e.faccia,testa.distanceTo(P));if(e.acqua===null&&P.y<.16)e.acqua=t;if(t>.35)e.quota=Math.max(e.quota||0,P.y);
          for(const x of ['D','S'])for(let u=0;u<=1;u+=.125){const L=testa.distanceTo(pos(O['avam'+x]).lerp(pos(O['mano'+x]),u));if(t>.2&&L<e.braccio)e.braccio=L;} }
        for(const q of fuoriGiunture(misuraGiunture(leggiCorpo(C))))if(/spalla|gomito|avam|polso/i.test(q.quale))e.giunture.push([q.quale,+q.oltre.toFixed(1),+t.toFixed(2),k.act?.kind||'']);
      }
      window.__caso=null;return e; };
    const out=[];for(const verso of [1,-1])for(const tipo of Object.keys(tiri)){let e;for(const oltre of [0,.1,.2,-.1,.3,-.2]){e=caso(tipo,verso,oltre);if(e.contatto?.[1]&&!e.contatto[2])break;}out.push(e);}return out; });
  const cm=x=>(x*100).toFixed(0)+' cm';
  for(const e of r){
    const nome=`${e.tipo} a ${e.verso>0?'destra':'sinistra'}`,peggio=(da,a)=>e.giunture.filter(x=>x[2]>=da&&x[2]<a&&!x[3]).reduce((m,x)=>x[1]>m[1]?x:m,['nessuna',0]);
    assert.ok(e.contatto?.[1]&&!e.contatto[2]&&e.una,`${nome}: serve una presa con una mano sola (${JSON.stringify(e.contatto)})`);
    const subito=peggio(0,.1),scende=peggio(.1,.2),dopo=peggio(.2,9);
    console.log(`${nome}: in acqua dopo ${e.acqua?.toFixed(2)} s, passo più lungo ${cm(e.sbalzo)}, palmo ${cm(e.mano)}, altra mano ${cm(e.altra)}, viso–palla ${cm(e.faccia)}, viso–braccio ${cm(e.braccio)}; giunture ${subito[0]} +${subito[1]}°, ${scende[0]} +${scende[1]}°, poi ${dopo[0]} +${dopo[1]}°`);
    if(process.env.MISURA)continue;
    assert.ok(e.acqua!==null&&e.acqua<=.35,`${nome}: la palla va giù in acqua in un terzo di secondo (${e.acqua})`);
    assert.ok(e.quota<=.16,`${nome}: e resta sull'acqua (${e.quota})`);
    assert.ok(e.sbalzo<=.22,`${nome}: senza saltare da una mano all'altra (${cm(e.sbalzo)} in un fotogramma)`);
    assert.ok(e.mano<=.18,`${nome}: con la mano che l'ha presa sempre sopra (${cm(e.mano)})`);
    assert.ok(e.altra>0&&e.altra<=.18,`${nome}: poi anche l'altra mano è sulla palla (${cm(e.altra)})`);
    assert.ok(e.faccia>=.28,`${nome}: mai davanti alla faccia (${cm(e.faccia)})`);
    assert.ok(e.braccio>=.14,`${nome}: né un braccio contro il viso (${cm(e.braccio)})`);
    // nel primo decimo il braccio è ancora quello della parata, che scende da sopra la testa: lo guarda portiere-video
    assert.ok(scende[1]<=16&&dopo[1]<=6,`${nome}: giunture possibili (${scende}; ${dopo})`);
    assert.equal(e.lascia,true,`${nome}: il rilancio parte come prima`);
  }
  assert.deepEqual(errori,[]);
  console.log('Presa in acqua del portiere: tutto a posto.');
}finally{ await browser.close();await server.close(); }
process.exit(0);
